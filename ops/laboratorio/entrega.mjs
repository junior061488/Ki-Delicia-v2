/* Testes do aviso de entrega (uso: node laboratorio/entrega.mjs <robo.js>).
   Tudo simulado: OlaClick, celular do dono e WhatsApp são falsos. Nomes e telefones inventados. */
import { carregarRobo, Conversa } from './sandbox.mjs';
import { limpo } from './cenarios.mjs';

const robo = await carregarRobo(process.argv[2]);
const ADD = (...itens) => ({ acao: 'adicionar_produto', texto: '', itens });
const INICIO = [['oi'], ['quero pedir por aqui', { ia: { acao: 'conversar', texto: 'Claro! O que vai querer hoje?' } }]];
const ENTREGA = [...INICIO, ['uma pizza grande de calabresa', { ia: ADD({ produto: 'Pizza Calabresa', variante: 'Grande', quantidade: 1 }) }], ['só isso'], ['entrega'], ['Maria Teste'], ['Rua das Flores 100, Centro'], ['33 99999-0001'], ['pix'], ['pode confirmar']];
const RETIRADA = [...INICIO, ['quero um x-tudo', { ia: ADD({ produto: 'X-Tudo', quantidade: 1 }) }], ['só isso'], ['vou buscar'], ['João Teste'], ['33 98888-0001'], ['pix'], ['pode confirmar']];
const agora = () => new Date().toISOString();
const ped = (c, status, extra = {}) => { const id = c.turnos.at(-1).estado?.pedidoId; return [{ id, daily_id: 901, status, service_type: 'DELIVERY', created_at: agora(), client: { id: 'x', name: 'Maria Teste' }, ...extra }]; };
async function fazer(c, passos) { for (const [t, o] of passos) await c.enviar(t, o || {}); if (!c.turnos.at(-1).estado?.pedidoId) throw new Error('pedido não foi criado no começo do teste'); }

const CASOS = [
  ['"cadê meu pedido" com pedido na cozinha', async (c) => {
    await fazer(c, ENTREGA); c.olaPedidos = ped(c, 'PREPARING');
    const t = await c.enviar('cadê meu pedido?'); const r = limpo(t.robo);
    if (!/sendo preparado/i.test(r) || !/#901/.test(r)) return 'Resposta: ' + r;
    if (t.estado?.aguardando?.tipo === 'detalhe_reclamacao') return 'Tratou como reclamação.';
  }],
  ['"já saiu?" com entregador a caminho', async (c) => {
    await fazer(c, ENTREGA); c.olaPedidos = ped(c, 'DRIVER_ON_THE_WAY_TO_DESTINATION');
    const r = limpo((await c.enviar('ja saiu?')).robo); if (!/saiu para entrega/i.test(r)) return 'Resposta: ' + r;
  }],
  ['"ainda não chegou" com pedido marcado como entregue', async (c) => {
    await fazer(c, ENTREGA); c.olaPedidos = ped(c, 'DELIVERED'); const a0 = c.alertas.length;
    const t = await c.enviar('meu pedido ainda nao chegou'); const r = limpo(t.robo);
    if (!/aparece como entregue/i.test(r)) return 'Resposta: ' + r;
    if (t.estado?.aguardando?.tipo !== 'detalhe_reclamacao') return 'Não abriu atendimento de reclamação.';
    if (c.alertas.length === a0) return 'Não avisou o dono.';
  }],
  ['Reclamação forte continua indo para a equipe', async (c) => {
    await fazer(c, ENTREGA); c.olaPedidos = ped(c, 'DELIVERED');
    const t = await c.enviar('a pizza veio fria, pessimo'); if (t.estado?.aguardando?.tipo !== 'detalhe_reclamacao') return 'Resposta: ' + limpo(t.robo);
  }],
  ['OlaClick fora do ar: mantém o atendimento de antes', async (c) => {
    await fazer(c, ENTREGA); c.olaPedidos = null;
    const t = await c.enviar('cadê meu pedido?'); if (!limpo(t.robo)) return 'Ficou sem resposta.';
    if (t.erro) return t.erro.slice(0, 200);
  }],
  ['Cliente sem pedido no robô: mantém o atendimento de antes', async (c) => {
    c.olaPedidos = [];
    await c.enviar('oi'); const t = await c.enviar('cadê meu pedido?'); if (!limpo(t.robo) || t.erro) return 'Resposta: ' + limpo(t.robo) + t.erro;
  }],
  ['Retirada pronta: "posso buscar?"', async (c) => {
    await fazer(c, RETIRADA); c.olaPedidos = ped(c, 'READY', { service_type: 'TAKEAWAY' });
    const r = limpo((await c.enviar('ja posso buscar?')).robo); if (!/pode vir buscar/i.test(r)) return 'Resposta: ' + r;
  }],
  ['Vigia: pedido saiu -> 1 alerta com botão de WhatsApp, sem repetir', async (c) => {
    await fazer(c, ENTREGA); c.olaPedidos = ped(c, 'DRIVER_ON_THE_WAY_TO_DESTINATION');
    const a = await c.agendado(); if (a.length !== 1 || !/saiu para entrega/.test(a[0])) return 'Alertas: ' + JSON.stringify(a);
    const b = c.alertasBrutos.at(-1); const url = b.actions?.[0]?.url || '';
    if (!/^https:\/\/wa\.me\/5533999990001\?text=/.test(url)) return 'Botão: ' + url;
    if (!/saiu%20para%20entrega/.test(url)) return 'Mensagem pronta errada: ' + decodeURIComponent(url);
    const a2 = await c.agendado(); if (a2.length) return 'Repetiu o alerta: ' + JSON.stringify(a2);
  }],
  ['Vigia: pedido do site sem conversa -> alerta sem botão', async (c) => {
    c.olaPedidos = [{ id: 'SITE-1', daily_id: 55, status: 'DRIVER_ON_THE_WAY_TO_DESTINATION', service_type: 'DELIVERY', created_at: agora(), client: { id: 'y', name: 'Cliente Site' } }];
    const a = await c.agendado(); if (a.length !== 1) return 'Alertas: ' + JSON.stringify(a);
    if ((c.alertasBrutos.at(-1).actions || []).length) return 'Botão sem telefone.';
  }],
  ['Vigia: pedido na cozinha ou antigo não gera alerta', async (c) => {
    c.olaPedidos = [{ id: 'A', status: 'PREPARING', created_at: agora() }, { id: 'B', status: 'DRIVER_ON_THE_WAY_TO_DESTINATION', created_at: new Date(Date.now() - 9 * 3600e3).toISOString() }];
    const a = await c.agendado(); if (a.length) return 'Alertas: ' + JSON.stringify(a);
  }],
  ['Vigia: OlaClick fora do ar não quebra', async (c) => { c.olaPedidos = null; const a = await c.agendado(); if (a.length) return 'Alertas: ' + JSON.stringify(a); }],
];
let ok = 0;
for (const [nome, f] of CASOS) {
  const c = new Conversa(robo, { cliente: '5533999990001@s.whatsapp.net', nome: 'Maria Teste' });
  let falha; try { falha = await f(c); } catch (e) { falha = 'erro: ' + (e.message || e); }
  console.log(falha ? '✗' : '✓', nome, falha ? '\n    ' + falha : ''); if (!falha) ok++;
}
console.log(`\n${ok}/${CASOS.length} passaram`); process.exitCode = ok === CASOS.length ? 0 : 1;
