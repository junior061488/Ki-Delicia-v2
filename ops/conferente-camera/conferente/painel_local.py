"""Painel no navegador do PC da pizzaria: http://localhost:8090

Mostra a câmera ao vivo com as zonas, o que está aguardando lançamento,
o que foi conferido e os avisos. Também serve para desenhar as zonas.
"""
from __future__ import annotations

import json
import logging
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import cv2
import numpy as np

from .config import PASTA_DADOS

log = logging.getLogger("painel")
HTML = (Path(__file__).parent / "painel.html").read_text(encoding="utf-8")


def desenhar_zonas(quadro, zonas: list[dict]):
    q = quadro.copy()
    a, l = q.shape[:2]
    for z in zonas:
        pts = np.array([[int(x * l), int(y * a)] for x, y in z["pontos"]], np.int32)
        cor = (26, 96, 242) if z.get("em_evento") else (80, 200, 80)
        cv2.polylines(q, [pts], True, cor, 2)
        cv2.putText(q, z["nome"], tuple(pts[0] + [6, 22]), cv2.FONT_HERSHEY_SIMPLEX, 0.6, cor, 2)
    return q


def iniciar(motor, porta: int = 8090, apenas_local: bool = False):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _enviar(self, corpo: bytes, tipo: str, status: int = 200):
            self.send_response(status)
            self.send_header("Content-Type", tipo)
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(corpo)

        def do_GET(self):
            u = urlparse(self.path)
            if u.path == "/":
                return self._enviar(HTML.encode(), "text/html; charset=utf-8")
            if u.path == "/api/estado":
                est = motor.estado()
                return self._enviar(json.dumps(est, default=str).encode(), "application/json")
            if u.path in ("/ao-vivo.jpg", "/limpo.jpg"):
                q = motor.ultimo_quadro
                if q is None:
                    q = np.zeros((360, 640, 3), np.uint8)
                    cv2.putText(q, "Sem imagem da camera", (150, 180), cv2.FONT_HERSHEY_SIMPLEX, 0.9,
                                (200, 200, 200), 2)
                elif u.path == "/ao-vivo.jpg":
                    q = desenhar_zonas(q, motor.estado()["zonas"])
                ok, buf = cv2.imencode(".jpg", q, [cv2.IMWRITE_JPEG_QUALITY, 75])
                return self._enviar(buf.tobytes(), "image/jpeg")
            if u.path == "/foto":
                c = parse_qs(u.query).get("c", [""])[0]
                p = Path(c).resolve()
                if p.suffix == ".jpg" and PASTA_DADOS.resolve() in p.parents and p.exists():
                    return self._enviar(p.read_bytes(), "image/jpeg")
                return self._enviar(b"nao encontrada", "text/plain", 404)
            return self._enviar(b"nao encontrado", "text/plain", 404)

        def do_POST(self):
            if urlparse(self.path).path == "/api/treino":
                n = int(self.headers.get("Content-Length", 0))
                try:
                    b = json.loads(self.rfile.read(n) or b"{}")
                    reg = motor.marcar_treino(int(b["id"]), bool(b["certo"]), str(b.get("nota", "")))
                    return self._enviar(json.dumps({"ok": True, "registro": reg}, ensure_ascii=False).encode(), "application/json")
                except Exception as e:
                    return self._enviar(json.dumps({"ok": False, "erro": str(e)}).encode(), "application/json", 400)
            if urlparse(self.path).path != "/api/zonas":
                return self._enviar(b"{}", "application/json", 404)
            n = int(self.headers.get("Content-Length", 0))
            try:
                zonas = json.loads(self.rfile.read(n))
                for z in zonas:
                    assert z["nome"] and len(z["pontos"]) >= 3
                    z["sensibilidade"] = float(z.get("sensibilidade", 0.06))
            except Exception as e:
                return self._enviar(json.dumps({"ok": False, "erro": str(e)}).encode(), "application/json", 400)
            PASTA_DADOS.mkdir(exist_ok=True)
            (PASTA_DADOS / "zonas.json").write_text(json.dumps(zonas, ensure_ascii=False, indent=1), "utf-8")
            motor.trocar_zonas(zonas)
            return self._enviar(b'{"ok": true}', "application/json")

    host = "127.0.0.1" if apenas_local else "0.0.0.0"
    srv = ThreadingHTTPServer((host, porta), H)
    threading.Thread(target=srv.serve_forever, daemon=True, name="painel").start()
    log.info("Painel aberto em http://localhost:%d", porta)
    return srv
