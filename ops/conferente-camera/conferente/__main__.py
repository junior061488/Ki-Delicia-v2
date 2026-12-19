"""Inicia o conferente:  python -m conferente   (ou dê dois cliques em INICIAR.bat)"""
from __future__ import annotations

import argparse
import logging
import time
import webbrowser
from logging.handlers import RotatingFileHandler

from . import painel_local
from .avisos import Avisos
from .camera import LeitorCamera, descobrir_endereco
from .config import PASTA_DADOS, carregar
from .treino import Treino
from .motor import Motor
from .olaclick import LeitorOlaClick
from .visao import Visao


def configurar_log():
    PASTA_DADOS.mkdir(exist_ok=True)
    fmt = logging.Formatter("%(asctime)s %(levelname)-7s %(name)s: %(message)s", "%d/%m %H:%M:%S")
    raiz = logging.getLogger()
    raiz.setLevel(logging.INFO)
    tela = logging.StreamHandler()
    tela.setFormatter(fmt)
    arq = RotatingFileHandler(PASTA_DADOS / "conferente.log", maxBytes=2_000_000, backupCount=3, encoding="utf-8")
    arq.setFormatter(fmt)
    raiz.addHandler(tela)
    raiz.addHandler(arq)


def main():
    ap = argparse.ArgumentParser(description="Conferente KiDelícia: câmera × mesas da Olá Click")
    ap.add_argument("--config", default=None)
    ap.add_argument("--video", default=None, help="usar um arquivo de vídeo no lugar da câmera (teste)")
    ap.add_argument("--sem-navegador", action="store_true")
    args = ap.parse_args()

    configurar_log()
    log = logging.getLogger("conferente")
    cfg = carregar(args.config)
    log.info("Modo teste: %s | zonas: %s", cfg.modo_teste, ", ".join(z.nome for z in cfg.zonas))

    leitor = LeitorOlaClick(cfg.olaclick)
    if not leitor.token:
        log.warning("Sem token da Olá Click: não vou conseguir conferir as mesas.")
    treino = Treino(PASTA_DADOS)
    visao = Visao(cfg.visao, leitor.cardapio() if leitor.token else [], treino)
    motor = Motor(cfg, leitor, visao, Avisos(cfg.aviso))
    motor.treino = treino

    painel = cfg.camera.get("painel_porta", 8090)
    painel_local.iniciar(motor, painel, apenas_local=not cfg.camera.get("painel_na_rede", False))
    if not args.sem_navegador:
        webbrowser.open(f"http://localhost:{painel}")

    if args.video:
        url, senha = args.video, ""
    else:
        url = descobrir_endereco(cfg.camera)
        senha = cfg.camera.get("senha", "")
        if not url:
            log.error("Não consegui abrir a câmera em nenhum formato. Confira IP, usuário e senha "
                      "(rode TESTAR-CAMERA.bat). Vou continuar tentando o primeiro formato.")
            from .camera import enderecos_candidatos
            url = enderecos_candidatos(cfg.camera["ip"], cfg.camera.get("usuario", "admin"), senha)[0]
    cam = LeitorCamera(url, senha).iniciar()

    passo = 1.0 / float(cfg.camera.get("fps_analise", 5))
    ultimo_quadro_hora = 0.0
    ultima_limpeza = 0.0
    log.info("Conferente rodando. Feche esta janela para parar.")
    try:
        while True:
            inicio = time.time()
            q, h = cam.quadro()
            motor.camera_conectada = cam.conectada
            if q is not None and h != ultimo_quadro_hora:
                ultimo_quadro_hora = h
                motor.passo_quadro(q, h)
            motor.passo_conferencia(inicio)
            if inicio - ultima_limpeza > 6 * 3600:
                ultima_limpeza = inicio
                motor.limpar_antigos(dias=7)
            time.sleep(max(0.0, passo - (time.time() - inicio)))
    except KeyboardInterrupt:
        log.info("Parando.")
        cam.parar()


if __name__ == "__main__":
    main()
