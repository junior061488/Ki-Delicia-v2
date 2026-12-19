/* Análise completa para o painel: roda a equipe de agentes sobre "tudo" ou uma noite e devolve o que a tela precisa. */
import { prepararDados, Barramento, noite as noiteDe, cortar } from './base.js';
import { AGENTES, montarRelatorio } from './equipe.js';

/** Roda a equipe de agentes sobre o período pedido: "tudo" ou uma noite (AAAA-MM-DD; a madrugada conta na noite anterior). */
export function analisar({ history, orders, status }, noite = 'tudo', agora = new Date()) {
  const t0 = Date.now();
  const todasNoites = [...new Set((history.interacoes || []).map((m) => noiteDe(m.createdAt)).concat((orders.orders || []).map((o) => noiteDe(o.created_at))))].filter(Boolean).sort().reverse();
  let h = history, o = orders;
  if (noite !== 'tudo') {
    h = { ...history, interacoes: (history.interacoes || []).filter((m) => noiteDe(m.createdAt) === noite), siteOrders: (history.siteOrders || []).filter((x) => noiteDe(x.dataPedido || x.criadoEm) === noite) };
    o = { ...orders, orders: (orders.orders || []).filter((x) => noiteDe(x.created_at) === noite) };
  }
  const d = prepararDados({ history: h, orders: o, agora });
  const bus = new Barramento(d).rodar(AGENTES);
  const rel = montarRelatorio(d, bus);
  const conversas = d.sessoes.map((s) => ({
    id: s.cliente, nome: s.nome, inicio: s.inicio, fim: s.fim, noite: noiteDe(s.inicio),
    msgs: s.msgs.map((m) => ({ t: m.createdAt, c: cortar(m.perguntaCliente, 600), r: cortar(m.respostaRobo, 900), a: m.acaoRobo, e: m.etapaRobo, k: m.tipo || '', ms: m.tempoRespostaMs || 0, id: m.workerMsgId || '' })),
  }));
  const pedidos = d.pedidos.map((x) => ({ n: x.daily_id, st: x.status, sv: x.service_type, v: x._valor, pg: x.payment_status, f: x.assigned_payment?.payment_method_code || '', cli: x.client?.name || '', t: x._d.toISOString(), noite: x._noite, src: x.source }));
  const atual = d.sessoesRobo.map((x) => ({ id: x.identificador, nome: x.clienteNome || x.remetenteNome, humano: !!x.atendimentoHumano, etapa: x.estadoDescricao, total: x.totalAtual, ult: cortar(x.ultimaMensagemCliente, 140), t: x.updatedAt }));
  const ultima = (history.interacoes || []).reduce((a, m) => (!a || m.createdAt > a.createdAt ? m : a), null);
  return {
    geradoEm: rel.geradoEm, ms: Date.now() - t0, noite, noites: todasNoites,
    robo: { status: status?.status || 'sem resposta', modelo: status?.modelo || '', correcoes: status?.totalCorrecoes ?? d.correcoes.length, pausadoAgora: ultima?.acaoRobo === 'robo_pausado_global', ultimaMsg: ultima?.createdAt || null, olaclick: orders.ok !== false, erroOla: orders.erro || '' },
    relatorio: { ...rel, relatorios: enxugar(rel.relatorios) },
    conversas, pedidos, atual, correcoes: d.correcoes.map((c) => ({ texto: c.correcaoDono, pergunta: c.perguntaCliente || '', em: c.criadoEm || '' })),
  };
}

function enxugar(rels) {
  const out = {};
  for (const [k, r] of Object.entries(rels)) { const { notas, ...resto } = r; out[k] = resto; if (notas) out[k].notas = notas.map((n) => ({ c: n.cliente, i: n.inicio, n: n.nota, m: n.motivos, f: n.finalizou })); }
  return out;
}

