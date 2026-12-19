// Testes dos agentes operacionais: node --test ops/testes/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepararDados, Barramento, ehFrustracao, intencaoDe, itensDoResumo, totalDoResumo, mascarar, ehTeste } from '../agentes/base.js';
import { vigilante, notaSessao, miolo } from '../agentes/vigilante.js';
import { AGENTES, rodarEquipe, conversao, auditoria, vendas } from '../agentes/equipe.js';

const MOLD = (t) => `🟠 *KI DELÍCIA*\n━━━━━━━━━━━━━━━━━━\n${t}\n━━━━━━━━━━━━━━━━━━\n🧡 *Sabor que conquista!*`;
let relogio = Date.parse('2026-12-12T22:00:00Z');
function msg(id, cliente, robo, extra = {}) {
  relogio += 60e3;
  return { identificador: id, remetenteNome: extra.nome || id, perguntaCliente: cliente, respostaRobo: robo ? MOLD(robo) : '', acaoRobo: extra.acao || 'conversa', etapaRobo: extra.etapa || 'Atendimento Livre / Pronto', tipo: extra.tipo || 'robo', silencioso: !robo, tempoRespostaMs: extra.ms ?? 1500, estadoSnapshot: extra.est || { itensNoCarrinho: [], totalCarrinho: 0 }, createdAt: new Date(relogio).toISOString() };
}
const rodar = (interacoes, orders = [], agentes = [vigilante]) => {
  const d = prepararDados({ history: { interacoes }, orders: { orders }, agora: new Date(relogio + 3600e3) });
  return new Barramento(d).rodar(agentes);
};
const codigos = (bus, id = 'vigilante') => bus.ler(id).achados.map((a) => a.codigo);

test('classificador de irritação: pega irritação real, ignora pergunta e pedido normais', () => {
  for (const t of ['??', 'Cadê meu pedido', 'Vcs vão mandar minha pizza ou não?', 'Tá errado', 'Bacon e maionese não veio', 'Absurdo isso']) assert.ok(ehFrustracao(t), t);
  for (const t of ['Olá Demora em média quanto tempo ?', 'Quero 1 pizza grande e 1 coca', 'Boa noite', 'Quero cancelar a coca e por guaraná no lugar, pode ser?'.repeat(4), 'ok obrigado']) assert.ok(!ehFrustracao(t), t);
});

test('intenção: chave pix sim, resumo do site com a palavra Pix não', () => {
  assert.equal(intencaoDe('Manda a chave pix'), 'pix');
  assert.equal(intencaoDe('🔗 Ki-Delícia ... | 👋 Venho de https://ki-delicia-17.ola.click\nPagamento: Pix'), '');
  assert.equal(intencaoDe('📷 Enviou uma foto'), '');
});

test('resumo do site: lê itens, adicionais e total', () => {
  const txt = '📝 Produtos\nX1 Pizza 2 Sabores  R$ 58,00\n    +1 Media 6 fatias R$ 50,00\n    +1 Borda Catupiry R$ 8,00\nX2 Coca-Cola - Lata R$ 12,00\n\nSubtotal: R$ 70,00\nDelivery: R$ 3,00\nTotal: R$ 73,00';
  const it = itensDoResumo(txt);
  assert.equal(it.length, 2);
  assert.equal(it[1].qtd, 2);
  assert.equal(it[0].extras.length, 2);
  assert.equal(totalDoResumo(txt), 73);
});

test('vigilante: loop quando o cliente muda a mensagem e o robô repete', () => {
  const bus = rodar([
    msg('A', 'Delivery', 'Qual é o nome de quem vai receber?'),
    msg('A', 'Geraldo Rua das Flores 10 Bairro Centro', 'Qual é o nome de quem vai receber?'),
    msg('A', 'Manda a chave pix', 'Qual é o nome de quem vai receber?'),
  ]);
  assert.ok(codigos(bus).includes('loop'));
  assert.ok(codigos(bus).includes('ignorada'));
});

test('vigilante: mesma mensagem reenviada (link do site 2x) NÃO é loop', () => {
  const link = '🔗 Ki-Delícia | 👋 Venho de https://ki-delicia-17.ola.click?x=1';
  const bus = rodar([msg('B', link, 'Pedido confirmado com sucesso!'), msg('B', link, 'Pedido confirmado com sucesso!')]);
  assert.ok(!codigos(bus).includes('loop'));
});

test('vigilante: cliente no vácuo com robô pausado; com equipe respondendo não é vácuo', () => {
  let bus = rodar([msg('C', 'Boa noite, quero uma pizza', '', { acao: 'robo_pausado_global' }), msg('C', 'Manda uma coca também', '', { acao: 'robo_pausado_global' })]);
  assert.ok(codigos(bus).includes('vacuo'));
  bus = rodar([msg('D', 'Boa noite, quero uma pizza', '', { acao: 'robo_pausado_global' }), msg('D', 'Já anotei!', '', { tipo: 'equipe', acao: 'equipe_respondeu' })]);
  assert.ok(!codigos(bus).includes('vacuo'));
});

test('vigilante: irritado sem resposta humana vira crítico com 3+', () => {
  const bus = rodar([msg('E', 'Cadê meu pedido??', 'Sua mensagem já foi registrada.'), msg('F', 'Absurdo, ninguém responde', 'Sua mensagem já foi registrada.'), msg('G', 'Vão mandar ou não?', 'Sua mensagem já foi registrada.')]);
  const a = bus.ler('vigilante').achados.find((x) => x.codigo === 'irritado');
  assert.equal(a.severidade, 'critica');
});

test('vigilante: total da mensagem diferente do carrinho; Subtotal não confunde', () => {
  const est = { itensNoCarrinho: [{ nome: 'Pizza', quantidade: 1, subtotal: 60 }], totalCarrinho: 63 };
  let bus = rodar([msg('H', 'sim', '📋 *RESUMO*\nSubtotal: R$ 60,00\nEntrega: R$ 3,00\n*TOTAL: R$ 63,00*', { est })]);
  assert.ok(!codigos(bus).includes('total'), 'total certo não pode alarmar');
  bus = rodar([msg('H', 'sim', '📋 *RESUMO*\nSubtotal: R$ 60,00\n*TOTAL: R$ 83,00*', { est })]);
  assert.ok(codigos(bus).includes('total'));
});

test('vigilante: endereço gravado como nome no resumo', () => {
  const bus = rodar([msg('I', 'troco pra 70', '📋 *RESUMO DO PEDIDO*\n\nNome: Rua Soldado Francisco, 85\nTelefone: 33999496767\n*TOTAL: R$ 63,00*')]);
  assert.ok(codigos(bus).includes('dados'));
});

test('nota da sessão cai com repetição e irritação, sobe com pedido feito', () => {
  const ruim = notaSessao({ msgs: [msg('J', 'oi', 'Bem-vindo'), msg('J', 'quero pizza', 'Bem-vindo'), msg('J', 'cadê??', 'Bem-vindo')] });
  const boa = notaSessao({ msgs: [msg('K', 'oi', 'Bem-vindo'), msg('K', 'sim', 'Pedido confirmado', { acao: 'pedido_finalizado' })] });
  assert.ok(ruim.nota < 70, 'nota ruim: ' + ruim.nota);
  assert.ok(boa.nota >= 95);
});

test('conversas de teste ficam fora das métricas', () => {
  assert.ok(ehTeste({ identificador: 'x', remetenteNome: 'Teste Claude' }));
  const bus = rodar([msg('T1', 'cadê??', 'oi', { nome: 'Teste Claude' })]);
  assert.equal(bus.ler('vigilante').metricas.atendimentos, 0);
});

test('mascarar telefone', () => { assert.equal(mascarar('+55_33_99817-5706'), '5533•••706'); });

test('conversão: carrinho abandonado com valor', () => {
  const est = { itensNoCarrinho: [{ nome: 'Pizza Calabresa', quantidade: 1, subtotal: 60 }], totalCarrinho: 60 };
  const bus = rodar([msg('L', 'quero uma pizza calabresa', 'Adicionei', { acao: 'mais_produtos', est }), msg('L', 'deixa eu ver', 'Deseja mais algo?', { est })], [], [vigilante, conversao]);
  const a = bus.ler('conversao').achados.find((x) => x.codigo === 'abandono');
  assert.ok(a);
  assert.equal(bus.ler('conversao').metricas.valorAbandonado, 60);
});

test('auditoria: pedido aberto antigo e finalizado sem pagamento', () => {
  const base = { client: { id: 'c1', name: 'Ana' }, service_type: 'DELIVERY', total: '50', assigned_payment: { payment_method_code: 'pix' } };
  const orders = [
    { ...base, id: 1, daily_id: 1, status: 'PREPARING', payment_status: 'UNPAID', created_at: new Date(relogio - 8 * 3600e3).toISOString() },
    { ...base, id: 2, daily_id: 2, status: 'FINALIZED', payment_status: 'UNPAID', created_at: new Date(relogio - 2 * 3600e3).toISOString() },
  ];
  const bus = rodar([], orders, [auditoria]);
  const cs = codigos(bus, 'auditoria');
  assert.ok(cs.includes('parado'));
  assert.ok(cs.includes('naopago'));
});

test('vendas: pedidos sem bebida', () => {
  const s = (txt) => ({ codigoPedido: Math.random(), telefone: '1', resumoOriginal: '📝 Produtos\n' + txt + '\nSubtotal: R$ 1,00', dataPedido: new Date(relogio).toISOString() });
  const d = prepararDados({ history: { interacoes: [], siteOrders: [s('X1 Pizza Calabresa  R$ 60,00'), s('X1 X-Bacon  R$ 29,00'), s('X1 Pizza Bacon  R$ 60,00\nX1 Coca-Cola 2L  R$ 18,00')] }, orders: { orders: [] }, agora: new Date(relogio) });
  const bus = new Barramento(d).rodar([vendas]);
  assert.equal(bus.ler('vendas').metricas.pctSemBebida, 66.7);
});

test('equipe inteira roda sem erro com dados vazios e produz relatório', () => {
  const r = rodarEquipe({ history: {}, orders: {} });
  assert.equal(r.agentes.length, AGENTES.length);
  assert.ok(r.agentes.every((a) => a.ok), JSON.stringify(r.agentes.filter((a) => !a.ok)));
  const sup = r.relatorios.supervisor;
  assert.ok(sup.achados.some((a) => a.codigo === 'semolaclick'));
});

test('um agente que quebra não derruba os outros; o supervisor avisa', () => {
  const quebrado = { id: 'quebrado', rodar() { throw new Error('boom'); } };
  const sup = AGENTES.find((a) => a.id === 'supervisor');
  const bus = rodar([msg('M', 'oi', 'Bem-vindo')], [], [vigilante, quebrado, sup]);
  assert.equal(bus.ler('quebrado').ok, false);
  assert.ok(bus.ler('supervisor').achados.some((a) => a.codigo === 'falha'));
});

test('miolo ignora a moldura do robô', () => { assert.equal(miolo(MOLD('Olá')), miolo(MOLD('olá'))); });

/* ---- detectores novos (achados do laboratório) ---- */
test('vigilante: número da casa usado como número do pedido do site', () => {
  const t0 = Date.parse('2026-12-18T23:00:00Z');
  const msgs = [{ workerMsgId: 'a', tipo: 'robo', identificador: '553399990001', perguntaCliente: 'Venho de https://ki-delicia-17.ola.click\nBR-123456\nEndereço: Rua X #779 - centro\nTotal: R$ 90,00', respostaRobo: 'Identificamos o seu pedido feito pelo site\n• *Pedido:* #779\n• *Total:* R$ 90,00', acaoRobo: 'conversa', createdAt: new Date(t0).toISOString() }];
  const d = prepararDados({ history: { interacoes: msgs }, orders: { orders: [] }, agora: new Date(t0 + 3600e3) });
  const r = new Barramento(d).rodar([vigilante]);
  assert.ok(r.achados().some((a) => a.codigo === 'numero_site'));
});
test('vigilante: código interno como número do pedido e atendente recusado', () => {
  const t0 = Date.parse('2026-12-18T23:00:00Z');
  const msgs = [
    { workerMsgId: 'a', tipo: 'robo', identificador: '553399990001', perguntaCliente: 'pode confirmar', respostaRobo: 'Pedido confirmado com sucesso!\nNúmero do pedido: *a37c6cdb-ccd5-47d9-8d26-e7ae59f81560*', acaoRobo: 'pedido_finalizado', createdAt: new Date(t0).toISOString() },
    { workerMsgId: 'b', tipo: 'robo', identificador: '553399990002', perguntaCliente: 'Passe para um atendente', respostaRobo: 'Compreendo! Como sou o atendente virtual da KiDelícia, posso ajudar.', acaoRobo: 'conversa', createdAt: new Date(t0 + 60e3).toISOString() },
  ];
  const d = prepararDados({ history: { interacoes: msgs }, orders: { orders: [] }, agora: new Date(t0 + 3600e3) });
  const cods = new Barramento(d).rodar([vigilante]).achados().map((a) => a.codigo);
  assert.ok(cods.includes('numero_zap'), cods.join());
  assert.ok(cods.includes('recusou_humano'), cods.join());
});
