"""Envio dos avisos (WhatsApp e outros)."""
from __future__ import annotations

import base64
import logging
from collections import Counter
from datetime import datetime
from pathlib import Path

import requests

from .casamento import Pendente
from .olaclick import FUSO_SP

log = logging.getLogger("avisos")


def montar_texto(grupo: list[Pendente], espera_min: int) -> str:
    p0 = grupo[0]
    hora = datetime.fromtimestamp(p0.hora_evento, FUSO_SP).strftime("%H:%M")
    cont = Counter(p.nome for p in grupo)
    itens = ", ".join(f"{q}x {n}" if q > 1 else n for n, q in cont.items())
    linhas = [
        "⚠️ *Conferente KiDelícia*",
        f"{hora} · {p0.zona}: saiu *{itens}* e não apareceu lançamento em nenhuma mesa "
        f"em {max(1, espera_min)} min.",
    ]
    if p0.descricao:
        linhas.append(f"Câmera: {p0.descricao}")
    linhas.append("Confira se alguém esqueceu de lançar.")
    return "\n".join(linhas)


def dentro_do_horario(cfg: dict, agora: datetime | None = None) -> bool:
    agora = agora or datetime.now(FUSO_SP)
    ini = cfg.get("hora_inicio", "00:00")
    fim = cfg.get("hora_fim", "23:59")
    h = agora.strftime("%H:%M")
    return ini <= h <= fim if ini <= fim else (h >= ini or h <= fim)


class Avisos:
    def __init__(self, cfg: dict, http: requests.Session | None = None):
        self.cfg = cfg
        self.http = http or requests.Session()
        self.enviados: list[dict] = []

    def enviar(self, texto: str, foto: str = "") -> list[str]:
        """Manda para todos os canais. Devolve a lista de canais que deram certo."""
        registro = {"hora": datetime.now(FUSO_SP).isoformat(timespec="seconds"), "texto": texto,
                    "foto": foto, "canais": []}
        if self.cfg.get("modo_teste", True):
            log.warning("[MODO TESTE: nada enviado]\n%s", texto)
            registro["canais"] = ["teste"]
            self.enviados.append(registro)
            return ["teste"]
        if not dentro_do_horario(self.cfg):
            log.info("Fora do horário de avisos; só registrei.")
            registro["canais"] = ["fora_do_horario"]
            self.enviados.append(registro)
            return []
        ok = []
        for canal in self.cfg.get("canais", ["callmebot"]):
            try:
                getattr(self, f"_{canal}")(self.cfg.get(canal, {}), texto, foto)
                ok.append(canal)
            except Exception as e:
                log.error("Aviso por %s falhou: %s", canal, e)
        registro["canais"] = ok
        self.enviados.append(registro)
        self.enviados = self.enviados[-200:]
        return ok

    # --- canais ---
    def _callmebot(self, c: dict, texto: str, foto: str):
        # Grátis, só texto, só para o seu próprio número (ativação no LEIA-ME).
        r = self.http.get("https://api.callmebot.com/whatsapp.php", timeout=20,
                          params={"phone": c["telefone"], "text": texto, "apikey": c["apikey"]})
        if r.status_code != 200 or "invalid" in r.text.lower():
            raise RuntimeError(f"CallMeBot HTTP {r.status_code}: {r.text[:150]}")

    def _evolution(self, c: dict, texto: str, foto: str):
        # Evolution API (ou compatível): WhatsApp com foto.
        if foto and Path(foto).exists():
            corpo = {"number": c["telefone"], "mediatype": "image", "mimetype": "image/jpeg",
                     "caption": texto, "fileName": Path(foto).name,
                     "media": base64.b64encode(Path(foto).read_bytes()).decode()}
            url = c["url"]
        else:
            corpo = {"number": c["telefone"], "text": texto}
            url = c["url"].replace("sendMedia", "sendText")
        r = self.http.post(url, json=corpo, headers={"apikey": c["apikey"]}, timeout=30)
        r.raise_for_status()

    def _telegram(self, c: dict, texto: str, foto: str):
        base = f"https://api.telegram.org/bot{c['token']}"
        if foto and Path(foto).exists():
            with open(foto, "rb") as f:
                r = self.http.post(f"{base}/sendPhoto", data={"chat_id": c["chat_id"], "caption": texto},
                                   files={"photo": f}, timeout=30)
        else:
            r = self.http.post(f"{base}/sendMessage", data={"chat_id": c["chat_id"], "text": texto}, timeout=20)
        r.raise_for_status()

    def _ntfy(self, c: dict, texto: str, foto: str):
        url = f"{c.get('servidor', 'https://ntfy.sh').rstrip('/')}/{c['topico']}"
        cab = {"Title": "Conferente KiDelicia", "Priority": "high", "Tags": "warning"}
        if foto and Path(foto).exists():
            cab["Message"] = texto.replace("\n", " ").replace("*", "").encode("latin-1", "ignore").decode("latin-1").strip()
            cab["Filename"] = Path(foto).name
            r = self.http.put(url, data=Path(foto).read_bytes(), headers=cab, timeout=30)
        else:
            r = self.http.post(url, data=texto.encode(), headers=cab, timeout=20)
        r.raise_for_status()
