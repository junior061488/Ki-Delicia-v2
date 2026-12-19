"""Pergunta ao Gemini o que aconteceu num evento (o que foi retirado/entregue)."""
from __future__ import annotations

import base64
import json
import logging

import cv2
import requests

from .zonas import Evento, recorte_da_zona

log = logging.getLogger("visao")

URL = "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"

INSTRUCAO = """Você é o conferente de uma pizzaria e lanchonete (KiDelícia).
Estas fotos são de uma câmera de segurança, em ordem de tempo, mostrando a área "{zona}".
Diga se um funcionário RETIROU algum produto para levar a um cliente (bebida da geladeira,
pizza/lanche/porção do balcão).

Regras:
- Só conte o que dá para ver saindo da área nas mãos de alguém. Não chute.
- Reposição (colocar produtos DENTRO da geladeira), limpeza, ou só abrir e fechar sem tirar nada: retirou = false.
- Se der para ler a marca/tamanho (ex: Coca-Cola 2L, Guaraná lata), use esse nome.
- Se houver cardápio abaixo, use o nome do cardápio que mais se parece.
- categoria: "bebida", "comida" ou "outro".
{cardapio}{licoes}
Responda só JSON neste formato:
{{"retirou": true|false, "itens": [{{"nome": "...", "categoria": "bebida", "quantidade": 1}}],
 "confianca": 0.0-1.0, "descricao": "frase curta do que aconteceu"}}"""


def _jpeg_b64(img, largura_max: int = 640) -> str:
    a, l = img.shape[:2]
    if l > largura_max:
        img = cv2.resize(img, (largura_max, int(a * largura_max / l)))
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buf.tobytes()).decode()


class Visao:
    def __init__(self, cfg_visao: dict, cardapio: list[str] | None = None, treino=None):
        self.treino = treino  # correções do dono viram lições na pergunta (conferente/treino.py)
        self.chave = cfg_visao.get("gemini_chave", "")
        self.modelos = [cfg_visao.get("modelo", "gemini-2.5-flash"), *cfg_visao.get("modelos_reserva", [])]
        self.cardapio = cardapio or []

    def analisar(self, ev: Evento) -> dict:
        if not self.chave:
            return {"retirou": None, "itens": [], "confianca": 0,
                    "descricao": "Sem chave do Gemini: não deu para ver o que foi retirado."}
        cardapio = ""
        if self.cardapio:
            cardapio = "\nCardápio: " + "; ".join(self.cardapio[:150]) + "\n"
        partes = [{"text": INSTRUCAO.format(zona=ev.zona.nome, cardapio=cardapio, licoes=texto_licoes(self.treino, ev.zona.nome))}]
        for _, q in ev.fotos:
            partes.append({"inline_data": {"mime_type": "image/jpeg",
                                           "data": _jpeg_b64(recorte_da_zona(q, ev.zona))}})
        corpo = {"contents": [{"role": "user", "parts": partes}],
                 "generationConfig": {"responseMimeType": "application/json", "temperature": 0.1}}
        ultimo_erro = ""
        for modelo in self.modelos:
            try:
                r = requests.post(URL.format(modelo=modelo), json=corpo, timeout=30,
                                  headers={"x-goog-api-key": self.chave})
                if r.status_code != 200:
                    ultimo_erro = f"{modelo}: HTTP {r.status_code} {r.text[:200]}"
                    log.warning("Gemini falhou: %s", ultimo_erro)
                    continue
                texto = r.json()["candidates"][0]["content"]["parts"][0]["text"]
                return normalizar_resposta(json.loads(texto))
            except Exception as e:  # rede, JSON inválido etc.
                ultimo_erro = f"{modelo}: {e}"
                log.warning("Gemini falhou: %s", ultimo_erro)
        return {"retirou": None, "itens": [], "confianca": 0,
                "descricao": f"Visão indisponível ({ultimo_erro[:120]})."}


def normalizar_resposta(d: dict) -> dict:
    itens = []
    for it in d.get("itens") or []:
        try:
            qtd = max(1, int(it.get("quantidade", 1)))
        except (TypeError, ValueError):
            qtd = 1
        nome = str(it.get("nome", "")).strip()
        if nome:
            itens.append({"nome": nome, "categoria": str(it.get("categoria", "outro")).lower(),
                          "quantidade": qtd})
    try:
        conf = float(d.get("confianca", 0))
    except (TypeError, ValueError):
        conf = 0.0
    return {"retirou": bool(d.get("retirou")) and bool(itens), "itens": itens,
            "confianca": conf, "descricao": str(d.get("descricao", ""))[:300]}


def texto_licoes(treino, zona: str) -> str:
    if not treino:
        return ""
    frases = treino.licoes(zona)
    if not frases:
        return ""
    return ("\nCorreções que o dono já fez nesta câmera (não repita esses enganos):\n" + "\n".join(frases) + "\n")
