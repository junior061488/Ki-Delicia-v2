"""Testa a câmera e salva uma foto:  python -m conferente.testar_camera"""
from __future__ import annotations

import logging

import cv2

from .camera import abrir, descobrir_endereco, esconder_senha
from .config import PASTA_DADOS, carregar


def main():
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    cfg = carregar()
    print(f"Procurando a câmera em {cfg.camera.get('ip')}…")
    url = descobrir_endereco(cfg.camera)
    if not url:
        print("\nNão abriu em nenhum formato. Confira:\n"
              " 1) O PC e a câmera estão na mesma rede (mesmo Wi-Fi/roteador)?\n"
              " 2) O IP está certo? No app iCSee: câmera > Configurações > Sobre/Rede.\n"
              " 3) Usuário/senha: no iCSee é 'admin' e a senha do dispositivo (pode ser vazia).\n"
              " 4) Teste no VLC: Mídia > Abrir fluxo de rede, com o endereço do LEIA-ME.")
        return
    cap = abrir(url)
    ok, q = cap.read()
    cap.release()
    PASTA_DADOS.mkdir(exist_ok=True)
    destino = PASTA_DADOS / "teste-camera.jpg"
    cv2.imwrite(str(destino), q)
    print(f"\nFUNCIONOU! Endereço: {esconder_senha(url, cfg.camera.get('senha', ''))}")
    print(f"Foto salva em {destino}  ({q.shape[1]}x{q.shape[0]})")
    print("Dica: cole esse endereço em url_manual no config.toml para abrir mais rápido.")


if __name__ == "__main__":
    main()
