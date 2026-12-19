from conferente.avisos import Avisos
from conferente.config import Config, Zona
from conferente.motor import Motor
from conferente.olaclick import LeitorOlaClick
from tests.test_nucleo import T0, pedido, quadros


class VisaoFalsa:
    def __init__(self, itens):
        self.itens = itens

    def analisar(self, ev):
        return {"retirou": True, "confianca": 0.9, "descricao": "garçom pegou refrigerante",
                "itens": [{"nome": n, "categoria": "bebida", "quantidade": q} for n, q in self.itens]}


class OlaFalsa(LeitorOlaClick):
    def __init__(self):
        super().__init__({"token": "x", "intervalo_segundos": 20})
        self.pedidos = [pedido("A", [("Pizza Calabresa", 1)])]

    def pedidos_do_dia(self):
        return self.pedidos


def montar(tmp_path, itens):
    cfg = Config(casamento={"espera_minutos": 5, "antecedencia_minutos": 10},
                 aviso={"modo_teste": True},
                 zonas=[Zona("geladeira", [(0, 0), (0.4, 0), (0.4, 1), (0, 1)], "bebida", 0.06)])
    ola = OlaFalsa()
    m = Motor(cfg, ola, VisaoFalsa(itens), Avisos(cfg.aviso), pasta=tmp_path, visao_em_paralelo=False)
    return m, ola


def rodar(m, t_ini, segundos, com_objeto=lambda i: False):
    t = t_ini
    for i, q in enumerate(quadros(int(segundos * 5), com_objeto)):
        t += 0.2
        m.passo_quadro(q, t)
        if i % 5 == 0:
            m.passo_conferencia(t)
    return t


def test_esqueceu_de_lancar_gera_aviso(tmp_path):
    m, ola = montar(tmp_path, [("Coca-Cola lata", 1)])
    t = rodar(m, T0, 12, lambda i: 15 <= i < 30)
    assert len(m.conferencia.pendentes) == 1
    rodar(m, T0 + 400, 2)  # passou o prazo de 5 min sem lançamento
    assert len(m.avisos.enviados) == 1
    assert "Coca-Cola lata" in m.avisos.enviados[0]["texto"]
    assert list(tmp_path.glob("fotos/*/*.jpg"))
    assert list(tmp_path.glob("alertas-*.jsonl"))


def test_lancou_na_mesa_nao_avisa(tmp_path):
    m, ola = montar(tmp_path, [("Coca-Cola lata", 1)])
    rodar(m, T0, 12, lambda i: 15 <= i < 30)
    ola.pedidos = [pedido("A", [("Pizza Calabresa", 1), ("Coca Cola Lata 350ml", 1)], mesa="Mesa 6")]
    rodar(m, T0 + 100, 30)
    rodar(m, T0 + 400, 2)
    assert m.avisos.enviados == []
    est = m.estado()
    assert est["totais"]["conferidos"] == 1
    assert est["historico"][-1]["lancamento"]["mesa"] == "Mesa 6"
