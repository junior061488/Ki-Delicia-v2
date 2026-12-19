"""Leitura da câmera iCSee (Xiongmai) por RTSP, com reconexão automática.

As câmeras iCSee não têm um único formato de endereço: varia com o firmware.
Por isso `enderecos_candidatos` gera os formatos mais comuns e o programa
testa um por um até achar o que abre.
"""
from __future__ import annotations

import logging
import os
import threading
import time
from urllib.parse import quote

log = logging.getLogger("camera")

# Abre RTSP por TCP (mais estável em Wi-Fi) e com tempo-limite curto.
os.environ.setdefault("OPENCV_FFMPEG_CAPTURE_OPTIONS", "rtsp_transport;tcp|stimeout;5000000")


def enderecos_candidatos(ip: str, usuario: str, senha: str, porta: int = 554, stream: int = 1) -> list[str]:
    u, s = usuario, senha
    uq, sq = quote(usuario, safe=""), quote(senha, safe="")
    base = f"rtsp://{ip}:{porta}"
    return [
        # Formato clássico Xiongmai/iCSee
        f"{base}/user={u}&password={s}&channel=1&stream={stream}.sdp?real_stream",
        f"{base}/user={u}&password={s}&channel=1&stream={stream}.sdp",
        f"{base}/user={u}_password={s}_channel=1_stream={stream}.sdp?real_stream",
        f"{base}/user={u}&password={s}&channel=0&stream={stream}.sdp",
        # Formato ONVIF/genérico com usuário na URL
        f"rtsp://{uq}:{sq}@{ip}:{porta}/onvif{stream + 1}",
        f"rtsp://{uq}:{sq}@{ip}:{porta}/live/ch00_{stream}",
        f"rtsp://{uq}:{sq}@{ip}:{porta}/stream{stream + 1}",
        f"rtsp://{uq}:{sq}@{ip}:{porta}/11" if stream == 0 else f"rtsp://{uq}:{sq}@{ip}:{porta}/12",
    ]


def esconder_senha(url: str, senha: str) -> str:
    return url.replace(senha, "****") if senha else url


def abrir(url: str, tempo_limite: float = 8.0):
    """Abre um endereço e confirma que chega imagem. Devolve o VideoCapture ou None."""
    import cv2

    cap = cv2.VideoCapture(url, cv2.CAP_FFMPEG)
    inicio = time.time()
    while time.time() - inicio < tempo_limite:
        if cap.isOpened():
            ok, quadro = cap.read()
            if ok and quadro is not None:
                return cap
        time.sleep(0.3)
    cap.release()
    return None


def descobrir_endereco(cfg_camera: dict) -> str | None:
    if cfg_camera.get("url_manual"):
        return cfg_camera["url_manual"]
    senha = cfg_camera.get("senha", "")
    for url in enderecos_candidatos(
        cfg_camera["ip"], cfg_camera.get("usuario", "admin"), senha,
        int(cfg_camera.get("porta", 554)), int(cfg_camera.get("stream", 1)),
    ):
        log.info("Testando %s", esconder_senha(url, senha))
        cap = abrir(url)
        if cap is not None:
            cap.release()
            log.info("Funcionou: %s", esconder_senha(url, senha))
            return url
    return None


class LeitorCamera:
    """Lê a câmera numa thread separada e guarda sempre o quadro mais recente.

    Assim o programa nunca fica atrasado em relação ao vídeo ao vivo.
    """

    def __init__(self, url: str, senha: str = ""):
        self.url = url
        self.senha = senha
        self._quadro = None
        self._hora = 0.0
        self._trava = threading.Lock()
        self._parar = threading.Event()
        self._thread = threading.Thread(target=self._rodar, daemon=True, name="camera")
        self.conectada = False

    def iniciar(self):
        self._thread.start()
        return self

    def parar(self):
        self._parar.set()

    def quadro(self):
        with self._trava:
            return self._quadro, self._hora

    def _rodar(self):
        espera = 2.0
        while not self._parar.is_set():
            cap = abrir(self.url)
            if cap is None:
                self.conectada = False
                log.warning("Câmera não respondeu (%s). Tentando de novo em %.0fs.",
                            esconder_senha(self.url, self.senha), espera)
                time.sleep(espera)
                espera = min(espera * 2, 60)
                continue
            self.conectada = True
            espera = 2.0
            log.info("Câmera conectada.")
            falhas = 0
            arquivo = not self.url.lower().startswith(("rtsp", "http"))
            fps_arquivo = (cap.get(5) or 10) if arquivo else 0  # 5 = CAP_PROP_FPS
            while not self._parar.is_set():
                if arquivo:  # vídeo gravado: toca no tempo real, não o mais rápido possível
                    time.sleep(1.0 / fps_arquivo)
                ok, q = cap.read()
                if not ok or q is None:
                    falhas += 1
                    if falhas > 25 or arquivo:
                        log.warning("Câmera parou de mandar imagem. Reconectando.")
                        break
                    time.sleep(0.05)
                    continue
                falhas = 0
                with self._trava:
                    self._quadro, self._hora = q, time.time()
            cap.release()
            self.conectada = False
