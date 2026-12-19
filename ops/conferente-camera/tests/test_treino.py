"""Treino da câmera: marcações viram lições na pergunta ao Gemini."""
import numpy as np

from conferente.treino import Treino
from conferente.visao import INSTRUCAO, texto_licoes


def test_erros_viram_licoes_e_ultima_marcacao_vale(tmp_path):
    t = Treino(tmp_path)
    p = {"id": 1, "zona": "geladeira", "nome": "Coca-Cola lata", "situacao": "alerta", "descricao": "pegou 1 Coca lata"}
    t.marcar(p, False, "era reposição")
    t.marcar({**p, "id": 2, "nome": "Guaraná 2L"}, True)
    lic = t.licoes("geladeira")
    assert any("era reposição" in l for l in lic)
    assert t.resumo() == {"marcados": 2, "certos": 1, "errados": 1, "acerto": 50}
    t.marcar(p, True)  # o dono mudou de ideia: vale a última
    assert t.resumo()["errados"] == 0


def test_licoes_so_da_zona_e_entram_no_prompt(tmp_path):
    t = Treino(tmp_path)
    t.marcar({"id": 1, "zona": "balcao", "nome": "Pizza", "descricao": "saiu pizza"}, False, "era a caixa vazia")
    assert texto_licoes(t, "geladeira") == ""
    txt = texto_licoes(t, "balcao")
    assert "caixa vazia" in txt
    prompt = INSTRUCAO.format(zona="balcao", cardapio="", licoes=txt)
    assert "não repita esses enganos" in prompt and "{" not in prompt.split("Responda")[0]


def test_sem_treino_prompt_igual(tmp_path):
    assert texto_licoes(None, "x") == ""


def test_motor_marca_aviso(tmp_path):
    from conferente.casamento import Pendente
    from conferente.motor import Motor

    class C:  # config mínima
        zonas = []; espera_s = 480; antecedencia_s = 900; modo_teste = True
    class L:
        intervalo = 20; lancamentos = []; ultima_leitura = 0; ultimo_erro = ""; pedidos_hoje = 0
        def atualizar(self, agora): return []
    class A:
        enviados = []
        def enviar(self, t, f): return []
    m = Motor(C(), L(), None, A(), pasta=tmp_path, visao_em_paralelo=False)
    m.treino = Treino(tmp_path)
    m.conferencia.historico.append(Pendente(id=7, hora_evento=0, prazo=0, zona="geladeira", nome="Coca", categoria="bebida", situacao="alerta"))
    m.marcar_treino(7, False, "funcionário pegou para ele")
    assert m.estado()["treino"]["errados"] == 1
    assert m.conferencia.historico[-1].extra["treino"] == "errado"
