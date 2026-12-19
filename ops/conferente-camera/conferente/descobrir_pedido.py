"""Mostra como a Olá Click manda um pedido (sem dados pessoais) e o que o
conferente entende dele:  python -m conferente.descobrir_pedido"""
from __future__ import annotations

import json

from .config import PASTA_DADOS, carregar
from .olaclick import LeitorOlaClick, itens_do_pedido, mesa_do_pedido

PESSOAIS = {"name", "phone", "email", "address", "customer", "client", "document", "cpf", "latitude",
            "longitude", "street", "number", "complement", "reference", "neighborhood", "zip"}


def anonimizar(v, chave=""):
    if isinstance(v, dict):
        return {k: anonimizar(x, k) for k, x in v.items()}
    if isinstance(v, list):
        return [anonimizar(x, chave) for x in v[:5]]
    if any(p in chave.lower() for p in PESSOAIS) and chave.lower() not in ("name", "product_name"):
        return "•••"
    return v


def main():
    cfg = carregar()
    l = LeitorOlaClick(cfg.olaclick)
    pedidos = l.pedidos_do_dia()
    print(f"{len(pedidos)} pedidos hoje.")
    if not pedidos:
        pedidos = l._get("/orders?sort=-created_at&per_page=3").get("data", [])
    if not pedidos:
        print("Nenhum pedido para mostrar.")
        return
    p = pedidos[0]
    if not itens_do_pedido(p):
        p = {**p, **l.detalhe(str(p.get("id")))}
    limpo = anonimizar(p)
    destino = PASTA_DADOS / "exemplo-pedido.json"
    PASTA_DADOS.mkdir(exist_ok=True)
    destino.write_text(json.dumps(limpo, ensure_ascii=False, indent=2), "utf-8")
    print(json.dumps(limpo, ensure_ascii=False, indent=2)[:4000])
    print("\n--- O conferente entendeu ---")
    print("Mesa:", mesa_do_pedido(p) or "(não achei)")
    for it in itens_do_pedido(p):
        print(f"  {it['quantidade']}x {it['nome']}")
    print(f"\nSalvo em {destino}. Se os itens ou a mesa vieram errados, mande esse arquivo pro Claude.")


if __name__ == "__main__":
    main()
