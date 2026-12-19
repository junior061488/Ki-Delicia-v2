"""O 'cérebro' do conferente: junta câmera, visão, Olá Click e avisos.

Fica separado da parte de rede/câmera para poder ser testado com vídeo
simulado e pedidos falsos.
"""
from __future__ import annotations

import json
import logging
import queue
import shutil
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

import cv2
import numpy as np

from .avisos import Avisos, montar_texto
from .casamento import Conferencia, Pendente
from .config import PASTA_DADOS, Config
from .olaclick import FUSO_SP, LeitorOlaClick
from .visao import Visao
from .zonas import DetectorZona, Evento

log = logging.getLogger("motor")


def montar_tira(ev: Evento, altura: int = 240) -> np.ndarray:
    """Junta as fotos do evento lado a lado (antes → durante → depois)."""
    fotos = [q for _, q in ev.fotos] or [np.zeros((altura, altura, 3), np.uint8)]
    escolhidas = fotos if len(fotos) <= 4 else [fotos[0], fotos[len(fotos) // 3],
                                                fotos[2 * len(fotos) // 3], fotos[-1]]
    redim = [cv2.resize(f, (int(f.shape[1] * altura / f.shape[0]), altura)) for f in escolhidas]
    return np.hstack(redim)


class Motor:
    def __init__(self, cfg: Config, leitor: LeitorOlaClick, visao: Visao, avisos: Avisos,
                 pasta: Path = PASTA_DADOS, visao_em_paralelo: bool = True):
        self.cfg = cfg
        self.leitor = leitor
        self.visao = visao
        self.avisos = avisos
        self.pasta = Path(pasta)
        (self.pasta / "fotos").mkdir(parents=True, exist_ok=True)
        self.detectores = [DetectorZona(z) for z in cfg.zonas]
        self.conferencia = Conferencia(cfg.espera_s, cfg.antecedencia_s)
        self._resultados: queue.Queue = queue.Queue()
        self._pool = ThreadPoolExecutor(max_workers=2) if visao_em_paralelo else None
        self._proxima_leitura = 0.0
        self.eventos_recentes: list[dict] = []
        self.ultimo_quadro = None
        self.inicio = time.time()
        self.camera_conectada = False
        self.treino = None  # conferente/treino.py: o dono marca certo/errado no painel

    def trocar_zonas(self, zonas: list[dict]):
        from .config import Zona
        self.cfg.zonas = [Zona(z["nome"], [tuple(p) for p in z["pontos"]],
                               z.get("o_que_conferir", "tudo"), float(z.get("sensibilidade", 0.06)))
                          for z in zonas]
        self.detectores = [DetectorZona(z) for z in self.cfg.zonas]
        log.info("Zonas atualizadas: %s", ", ".join(z.nome for z in self.cfg.zonas))

    # ---------- câmera ----------
    def passo_quadro(self, quadro: np.ndarray, agora: float | None = None):
        agora = agora or time.time()
        self.ultimo_quadro = quadro
        for det in self.detectores:
            ev = det.processar(quadro, agora)
            if ev:
                self._evento_terminou(ev)

    def _evento_terminou(self, ev: Evento):
        foto = self._salvar_foto(ev)
        log.info("Movimento em %s (%.1fs). Perguntando à visão…", ev.zona.nome, ev.duracao)
        if self._pool:
            fut = self._pool.submit(self.visao.analisar, ev)
            fut.add_done_callback(lambda f: self._resultados.put((ev, foto, _resultado(f))))
        else:
            self._resultados.put((ev, foto, self.visao.analisar(ev)))

    def _salvar_foto(self, ev: Evento) -> str:
        dt = datetime.fromtimestamp(ev.inicio, FUSO_SP)
        pasta = self.pasta / "fotos" / dt.strftime("%Y-%m-%d")
        pasta.mkdir(parents=True, exist_ok=True)
        caminho = pasta / f"{dt.strftime('%H%M%S')}_{ev.zona.nome}.jpg"
        cv2.imwrite(str(caminho), montar_tira(ev), [cv2.IMWRITE_JPEG_QUALITY, 82])
        return str(caminho)

    # ---------- resultados da visão ----------
    def _processar_resultados(self):
        while True:
            try:
                ev, foto, analise = self._resultados.get_nowait()
            except queue.Empty:
                return
            novos = self.conferencia.registrar(ev.inicio, ev.zona.nome, ev.zona.o_que_conferir,
                                               analise, foto)
            reg = {"hora": ev.inicio, "zona": ev.zona.nome, "duracao": round(ev.duracao, 1),
                   "analise": analise, "foto": foto, "aguardando": [p.nome for p in novos]}
            self.eventos_recentes.append(reg)
            self.eventos_recentes = self.eventos_recentes[-100:]
            self._gravar("eventos", reg)
            if analise.get("retirou"):
                log.info("Câmera viu sair: %s", ", ".join(
                    f"{i['quantidade']}x {i['nome']}" for i in analise["itens"]))

    # ---------- Olá Click + conferência ----------
    def passo_conferencia(self, agora: float | None = None):
        agora = agora or time.time()
        self._processar_resultados()
        if agora >= self._proxima_leitura:
            self._proxima_leitura = agora + self.leitor.intervalo
            novos = self.leitor.atualizar(agora)
            for l in novos:
                self._gravar("lancamentos", {"hora": l.hora, "nome": l.nome, "qtd": l.quantidade,
                                             "mesa": l.mesa, "pedido": l.pedido_id})
        alertas = self.conferencia.conferir(self.leitor.lancamentos, agora)
        for p in self.conferencia.historico[-20:]:
            if p.situacao == "lancado" and not p.extra.get("gravado"):
                p.extra["gravado"] = True
                self._gravar("conferidos", _pend_dict(p))
        self._avisar(alertas)

    def _avisar(self, alertas: list[Pendente]):
        grupos: dict[tuple, list[Pendente]] = {}
        for p in alertas:
            grupos.setdefault((p.hora_evento, p.zona), []).append(p)
        for grupo in grupos.values():
            texto = montar_texto(grupo, int(self.cfg.espera_s // 60))
            canais = self.avisos.enviar(texto, grupo[0].foto)
            for p in grupo:
                p.extra["canais"] = canais
                self._gravar("alertas", _pend_dict(p))

    # ---------- utilidades ----------
    def _gravar(self, tipo: str, dado: dict):
        dia = datetime.now(FUSO_SP).strftime("%Y-%m-%d")
        with open(self.pasta / f"{tipo}-{dia}.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(dado, ensure_ascii=False, default=str) + "\n")

    def limpar_antigos(self, dias: int = 7):
        limite = time.time() - dias * 86400
        for p in (self.pasta / "fotos").iterdir():
            if p.is_dir() and p.stat().st_mtime < limite:
                shutil.rmtree(p, ignore_errors=True)

    def marcar_treino(self, pid: int, certo: bool, nota: str = "") -> dict:
        if not self.treino:
            raise ValueError("treino desligado")
        c = self.conferencia
        p = next((x for x in [*c.historico, *c.pendentes] if x.id == pid), None)
        if not p:
            raise ValueError("aviso não encontrado")
        p.extra["treino"] = "certo" if certo else "errado"
        return self.treino.marcar(_pend_dict(p), certo, nota)

    def estado(self) -> dict:
        c = self.conferencia
        hoje = [p for p in c.historico if p.hora_evento >= time.time() - 18 * 3600]
        return {
            "rodando_desde": self.inicio,
            "olaclick": {"ultima_leitura": self.leitor.ultima_leitura, "erro": self.leitor.ultimo_erro,
                         "pedidos_hoje": self.leitor.pedidos_hoje,
                         "lancamentos": [{"hora": l.hora, "nome": l.nome, "qtd": l.quantidade,
                                          "mesa": l.mesa} for l in self.leitor.lancamentos[-40:]]},
            "zonas": [{"nome": d.zona.nome, "nivel": round(d.ultimo_nivel, 3),
                       "sensibilidade": d.zona.sensibilidade, "em_evento": d.evento is not None,
                       "pontos": d.zona.pontos, "o_que_conferir": d.zona.o_que_conferir}
                      for d in self.detectores],
            "aguardando": [_pend_dict(p) for p in c.pendentes],
            "historico": [_pend_dict(p) for p in hoje[-80:]],
            "eventos": self.eventos_recentes[-30:],
            "avisos": self.avisos.enviados[-30:],
            "totais": {"conferidos": sum(p.situacao == "lancado" for p in hoje),
                       "alertas": sum(p.situacao == "alerta" for p in hoje),
                       "ignorados": sum(p.situacao == "ignorado" for p in hoje)},
            "modo_teste": self.cfg.modo_teste,
            "camera_conectada": self.camera_conectada,
            "treino": self.treino.resumo() if self.treino else None,
        }


def _resultado(fut):
    try:
        return fut.result()
    except Exception as e:  # nunca deixa a thread derrubar o programa
        return {"retirou": None, "itens": [], "confianca": 0, "descricao": f"erro: {e}"}


def _pend_dict(p: Pendente) -> dict:
    lan = p.resolvido_por
    return {"id": p.id, "hora_evento": p.hora_evento, "prazo": p.prazo, "zona": p.zona, "nome": p.nome,
            "categoria": p.categoria, "situacao": p.situacao, "foto": p.foto, "descricao": p.descricao,
            "confianca": p.confianca,
            "lancamento": ({"nome": lan.nome, "mesa": lan.mesa, "hora": lan.hora} if lan else None),
            "motivo": p.extra.get("motivo", ""), "treino": p.extra.get("treino", "")}
