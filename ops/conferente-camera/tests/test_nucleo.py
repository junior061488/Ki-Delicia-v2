import numpy as np
import pytest

from conferente.casamento import Conferencia, categoria_do_nome, parecido
from conferente.config import Config, Zona
from conferente.olaclick import LeitorOlaClick, itens_do_pedido, mesa_do_pedido
from conferente.zonas import DetectorZona

T0 = 1_800_000_000.0


# ---------------- Olá Click ----------------
def pedido(pid, itens, mesa="Mesa 4", status="PENDING"):
    return {"id": pid, "status": status, "table": {"name": mesa}, "created_at": "2026-12-18T20:00:00-03:00",
            "items": [{"name": n, "quantity": q} for n, q in itens]}


def test_itens_em_formatos_diferentes():
    p = {"products": [{"product": {"name": "Coca-Cola"}, "variant_name": "2L", "qty": "2"},
                      {"title": "Pizza Calabresa", "combo_items": [{"name": "Guaraná lata", "quantity": 1}]}]}
    nomes = {(i["nome"], i["quantidade"]) for i in itens_do_pedido(p)}
    assert ("Coca-Cola 2L", 2) in nomes
    assert ("Pizza Calabresa", 1) in nomes
    assert ("Guaraná lata", 1) in nomes


def test_mesa():
    assert mesa_do_pedido({"table_name": "Mesa 7"}) == "Mesa 7"
    assert mesa_do_pedido({"table": {"number": 3}}) == "3"
    assert mesa_do_pedido({"order_title": "Mesa 9 - João"}) == "Mesa 9 - João"


def test_diferenca_entre_leituras_vira_lancamento():
    l = LeitorOlaClick({"token": "x"})
    l.processar_pedidos([pedido("A", [("Pizza", 1)])], T0)
    l._primeira = False
    novos = l.processar_pedidos([pedido("A", [("Pizza", 1), ("Coca lata", 2)])], T0 + 60)
    assert [(n.nome, n.quantidade, n.hora, n.mesa) for n in novos] == [("Coca lata", 2, T0 + 60, "Mesa 4")]
    # mesma leitura de novo: nada novo
    assert l.processar_pedidos([pedido("A", [("Pizza", 1), ("Coca lata", 2)])], T0 + 80) == []


def test_pedido_cancelado_ignorado():
    l = LeitorOlaClick({"token": "x"})
    assert l.processar_pedidos([pedido("B", [("Coca", 1)], status="CANCELLED")], T0) == []


# ---------------- casamento ----------------
def test_nomes():
    assert categoria_do_nome("Coca-Cola 2 litros") == "bebida"
    assert categoria_do_nome("Pizza Portuguesa G") == "comida"
    assert parecido("Coca-Cola lata", "Coca Cola Lata 350ml") >= 0.6
    assert parecido("Coca-Cola lata", "Coca-Cola 2L") < 0.5


class L:  # lançamento simples para os testes
    def __init__(self, hora, nome, q=1, mesa="Mesa 1"):
        from conferente.olaclick import Lancamento
        self.obj = Lancamento(hora, nome, q, "p", mesa)


def analise(*itens, conf=0.9):
    return {"retirou": True, "confianca": conf, "descricao": "",
            "itens": [{"nome": n, "categoria": categoria_do_nome(n), "quantidade": q} for n, q in itens]}


def test_lancado_depois_do_evento_confere():
    c = Conferencia(espera_s=480, antecedencia_s=900)
    c.registrar(T0, "geladeira", "bebida", analise(("Coca-Cola lata", 1)))
    lan = [L(T0 + 120, "Coca Cola Lata").obj]
    assert c.conferir(lan, T0 + 130) == []
    assert c.historico[-1].situacao == "lancado"
    assert c.historico[-1].resolvido_por.mesa == "Mesa 1"


def test_lancado_antes_do_evento_tambem_confere():
    c = Conferencia(espera_s=480, antecedencia_s=900)
    c.registrar(T0, "geladeira", "bebida", analise(("Guaraná 2L", 1)))
    assert c.conferir([L(T0 - 300, "Guaraná Antarctica 2 Litros").obj], T0 + 10) == []


def test_esquecido_vira_alerta_so_depois_do_prazo():
    c = Conferencia(espera_s=480, antecedencia_s=900)
    c.registrar(T0, "geladeira", "bebida", analise(("Coca-Cola lata", 2)))
    assert c.conferir([], T0 + 100) == []           # ainda no prazo
    alertas = c.conferir([L(T0 + 200, "Pizza Calabresa").obj], T0 + 481)
    assert len(alertas) == 2 and all(a.situacao == "alerta" for a in alertas)


def test_um_lancamento_nao_serve_para_dois_itens():
    c = Conferencia(espera_s=480, antecedencia_s=900)
    c.registrar(T0, "geladeira", "bebida", analise(("Coca lata", 2)))
    alertas = c.conferir([L(T0 + 60, "Coca lata", q=1).obj], T0 + 500)
    assert len(alertas) == 1


def test_camera_generica_aceita_qualquer_bebida():
    c = Conferencia()
    c.registrar(T0, "geladeira", "bebida", analise(("refrigerante", 1)))
    assert c.conferir([L(T0 + 30, "Fanta Laranja lata").obj], T0 + 40) == []


def test_tamanho_errado_nao_confere():
    c = Conferencia(espera_s=60)
    c.registrar(T0, "geladeira", "bebida", analise(("Coca-Cola 2L", 1)))
    assert len(c.conferir([L(T0 + 30, "Coca-Cola lata").obj], T0 + 61)) == 1


def test_pouca_certeza_nao_alerta():
    c = Conferencia(espera_s=60)
    c.registrar(T0, "geladeira", "bebida", analise(("Coca", 1), conf=0.2))
    assert c.conferir([], T0 + 100) == []
    assert c.historico[-1].situacao == "ignorado"


def test_sem_visao_confere_por_categoria():
    c = Conferencia(espera_s=60)
    c.registrar(T0, "geladeira", "bebida", {"retirou": None, "itens": [], "confianca": 0})
    assert c.conferir([L(T0 + 10, "Pizza").obj], T0 + 20) == []
    assert c.conferir([L(T0 + 30, "Suco de laranja").obj], T0 + 40) == []


# ---------------- zonas ----------------
def quadros(n, com_objeto):
    for i in range(n):
        q = np.full((240, 320, 3), 90, np.uint8)
        q[::7, ::5] = 110  # textura fixa
        if com_objeto(i):
            q[40:200, 20:110] = 230  # "porta aberta / braço" dentro da zona
        yield q


def test_evento_de_movimento():
    z = Zona("geladeira", [(0.0, 0.0), (0.4, 0.0), (0.4, 1.0), (0.0, 1.0)], "bebida", 0.06)
    d = DetectorZona(z, silencio_s=1.0)
    eventos = []
    t = T0
    for q in quadros(60, lambda i: 15 <= i < 30):  # 5 fps: objeto 3s
        t += 0.2
        ev = d.processar(q, t)
        if ev:
            eventos.append(ev)
    assert len(eventos) == 1
    assert 2.5 <= eventos[0].fim - eventos[0].inicio <= 5
    assert 2 <= len(eventos[0].fotos) <= 8


def test_movimento_fora_da_zona_nao_conta():
    z = Zona("geladeira", [(0.7, 0.0), (1.0, 0.0), (1.0, 1.0), (0.7, 1.0)], "bebida", 0.06)
    d = DetectorZona(z, silencio_s=1.0)
    t = T0
    for q in quadros(60, lambda i: 15 <= i < 30):
        t += 0.2
        assert d.processar(q, t) is None
