"""Casa o que a câmera viu sair com o que foi lançado na Olá Click."""
from __future__ import annotations

import itertools
import time
from dataclasses import dataclass, field

from .olaclick import Lancamento, normalizar

PALAVRAS_BEBIDA = {
    "coca", "cola", "guarana", "antarctica", "fanta", "sprite", "pepsi", "kuat", "schweppes", "h2oh",
    "refri", "refrigerante", "suco", "del", "valle", "agua", "cerveja", "heineken", "skol", "brahma",
    "budweiser", "original", "amstel", "stella", "lata", "litro", "litros", "2l", "1l", "1 5l", "600ml",
    "350ml", "ml", "long", "neck", "energetico", "monster", "redbull", "red", "bull", "cha", "mate",
    "tonica", "gas", "bebida", "dolly", "mineirinho", "itubaina", "soda", "limonada",
}
PALAVRAS_COMIDA = {
    "pizza", "brotinho", "broto", "calzone", "lanche", "hamburguer", "burger", "x", "misto", "porcao",
    "batata", "frita", "pastel", "esfiha", "sobremesa", "bolo", "trufa", "combo", "hot", "dog",
    "salgado", "coxinha", "mussarela", "calabresa", "frango", "portuguesa", "marguerita",
}
SINONIMOS = {
    "coca cola": "coca", "cocacola": "coca", "refrigerante": "refri", "guarana antarctica": "guarana",
    "2 litros": "2l", "2lt": "2l", "2 l": "2l", "1 litro": "1l", "lata 350ml": "lata", "350 ml": "lata",
    "600 ml": "600ml", "agua mineral": "agua", "x burguer": "hamburguer", "x burger": "hamburguer",
}
GENERICOS = {"refri", "bebida", "lata", "garrafa", "pizza", "lanche", "comida", "produto", "item", "porcao"}
_ids = itertools.count(1)


def _tokens(nome: str) -> set[str]:
    n = normalizar(nome)
    for de, para in SINONIMOS.items():
        n = n.replace(de, para)
    return {t for t in n.split() if t not in {"de", "da", "do", "com", "e", "a", "o", "un", "und"}}


def categoria_do_nome(nome: str) -> str:
    t = _tokens(nome)
    if t & PALAVRAS_BEBIDA:
        return "bebida"
    if t & PALAVRAS_COMIDA:
        return "comida"
    return "outro"


def parecido(nome_camera: str, nome_sistema: str) -> float:
    """0 a 1: quanto os nomes parecem o mesmo produto."""
    a, b = _tokens(nome_camera), _tokens(nome_sistema)
    if not a or not b:
        return 0.0
    comuns = a & b
    if not comuns:
        return 0.0
    # tamanhos diferentes (lata x 2l) derrubam a nota
    tamanhos = {"lata", "2l", "1l", "600ml", "long", "1 5l"}
    ta, tb = a & tamanhos, b & tamanhos
    nota = len(comuns) / min(len(a), len(b))
    if ta and tb and not (ta & tb):
        nota *= 0.4
    return min(1.0, nota)


@dataclass
class Pendente:
    id: int
    hora_evento: float
    prazo: float
    zona: str
    nome: str
    categoria: str
    foto: str = ""
    descricao: str = ""
    confianca: float = 0.0
    resolvido_por: Lancamento | None = None
    situacao: str = "aguardando"  # aguardando | lancado | alerta | ignorado
    resolvido_em: float = 0.0
    extra: dict = field(default_factory=dict)


class Conferencia:
    def __init__(self, espera_s: float = 480, antecedencia_s: float = 900, confianca_min: float = 0.45):
        self.espera_s = espera_s
        self.antecedencia_s = antecedencia_s
        self.confianca_min = confianca_min
        self.pendentes: list[Pendente] = []
        self.historico: list[Pendente] = []

    def registrar(self, hora_evento: float, zona: str, o_que_conferir: str, analise: dict,
                  foto: str = "") -> list[Pendente]:
        """Transforma a análise da câmera em itens 'aguardando lançamento'."""
        novos = []
        if analise.get("retirou") is None:
            # visão indisponível: confere de forma genérica pela zona
            cat = "bebida" if o_que_conferir == "bebida" else "qualquer"
            novos.append(self._novo(hora_evento, zona, "produto (sem visão)", cat, foto, analise))
        elif analise.get("retirou"):
            for it in analise["itens"]:
                cat = it.get("categoria") or categoria_do_nome(it["nome"])
                if o_que_conferir in ("bebida", "comida") and cat not in (o_que_conferir, "outro"):
                    continue
                for _ in range(min(int(it.get("quantidade", 1)), 12)):
                    novos.append(self._novo(hora_evento, zona, it["nome"], cat, foto, analise))
        for p in novos:
            if analise.get("retirou") and analise.get("confianca", 0) < self.confianca_min:
                p.situacao = "ignorado"
                p.extra["motivo"] = "visão com pouca certeza"
                self.historico.append(p)
            else:
                self.pendentes.append(p)
        return novos

    def _novo(self, hora, zona, nome, cat, foto, analise) -> Pendente:
        return Pendente(id=next(_ids), hora_evento=hora, prazo=hora + self.espera_s, zona=zona,
                        nome=nome, categoria=cat, foto=foto,
                        descricao=analise.get("descricao", ""), confianca=analise.get("confianca", 0))

    def _nota(self, p: Pendente, lan: Lancamento) -> float:
        cat_lan = categoria_do_nome(lan.nome)
        if p.categoria == "qualquer":
            return 0.35
        if p.categoria in ("bebida", "comida") and cat_lan not in (p.categoria, "outro"):
            return 0.0
        nota = parecido(p.nome, lan.nome)
        if nota == 0 and (_tokens(p.nome) <= GENERICOS or p.nome.startswith("produto")):
            # câmera só viu "um refri": aceita qualquer bebida lançada
            nota = 0.35 if cat_lan == p.categoria else 0.0
        return nota

    def conferir(self, lancamentos: list[Lancamento], agora: float | None = None) -> list[Pendente]:
        """Tenta casar pendentes. Devolve os que estouraram o prazo (viram alerta)."""
        agora = agora or time.time()
        alertas = []
        # os mais antigos primeiro, para não "roubar" lançamento de outro
        for p in sorted(self.pendentes, key=lambda x: x.hora_evento):
            melhor, melhor_nota = None, 0.0
            for lan in lancamentos:
                if lan.livre <= 0:
                    continue
                if not (p.hora_evento - self.antecedencia_s <= lan.hora <= p.prazo):
                    continue
                nota = self._nota(p, lan)
                # desempate: o lançamento mais perto do horário do evento
                nota -= abs(lan.hora - p.hora_evento) / 1e6
                if nota > melhor_nota and nota >= 0.3:
                    melhor, melhor_nota = lan, nota
            if melhor:
                melhor.usado += 1
                p.resolvido_por = melhor
                p.situacao = "lancado"
                p.resolvido_em = agora
            elif agora >= p.prazo:
                p.situacao = "alerta"
                p.resolvido_em = agora
                alertas.append(p)
        feitos = [p for p in self.pendentes if p.situacao != "aguardando"]
        self.historico.extend(feitos)
        self.historico = self.historico[-500:]
        self.pendentes = [p for p in self.pendentes if p.situacao == "aguardando"]
        return alertas
