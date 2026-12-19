/* KiDelícia Ops — base comum dos agentes.
   Tudo aqui é leitura e cálculo: nenhum agente envia mensagem, muda pedido ou mexe no robô.
   Entrada: o JSON de /admin/history e /admin/orders do robô (worker "kidelicia"). */

export const FUSO_MS = -3 * 3600e3; // Brasília (sem horário de verão)
export const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Converte data ISO (ou "AAAA-MM-DD HH:MM:SS" sem fuso, que a OlaClick às vezes manda) para Date em UTC. */
export function data(s) {
  if (s instanceof Date) return s;
  if (typeof s === 'number') return new Date(s);
  let t = String(s || '');
  if (t && !/[zZ]|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(' ', 'T') + 'Z';
  const d = new Date(t);
  return isNaN(d) ? null : d;
}
/** Date "deslocada" para Brasília: use getUTCHours/getUTCDay nela. */
export const brt = (s) => { const d = data(s); return d ? new Date(d.getTime() + FUSO_MS) : null; };
/** Noite de trabalho: madrugada até 6h conta como a noite anterior. */
export const noite = (s) => { const d = data(s); return d ? new Date(d.getTime() + FUSO_MS - 6 * 3600e3).toISOString().slice(0, 10) : ''; };
export const ymd = (s) => { const d = brt(s); return d ? d.toISOString().slice(0, 10) : ''; };
export const hhmm = (s) => { const d = brt(s); return d ? d.toISOString().slice(11, 16) : ''; };

export const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export const reais = (v) => 'R$ ' + (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
export const soma = (arr, f = (x) => x) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
export const media = (arr) => (arr.length ? soma(arr) / arr.length : 0);
export function quantil(arr, q) {
  if (!arr.length) return 0;
  const a = [...arr].sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(q * a.length))];
}
export const contar = (arr) => arr.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
export const cortar = (t, n = 140) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
/** Esconde o meio do telefone nas evidências (o painel é privado, mas o relatório pode ser compartilhado). */
export function mascarar(id) {
  const d = String(id || '').replace(/\D/g, '');
  if (d.length < 8) return String(id || '').slice(0, 24);
  return d.slice(0, 4) + '•••' + d.slice(-3);
}

/* ---------- classificadores de mensagem do cliente ---------- */
export const MIDIA = /^(📷|🎥|🎤|📄|💟|\[comprovante|\[mensagem recebida\]|🖼|📎)/i;
export const ehMidia = (t) => MIDIA.test(String(t || '').trim());
export const ehComprovante = (t) => /comprovante|\.pdf|pix.*(enviad|pago|feito)|paguei|transferi/i.test(String(t || ''));
export const ehLinkSite = (t) => /ola\.click|venho de https?:/i.test(String(t || ''));
export const ehSaudacao = (t) => /^(oi+|ol[aá]|boa (noite|tarde)|bom dia|opa|e a[ií]|oi+ boa noite)[!. ]*$/i.test(nrm(t));
export const ehRecomecar = (t) => nrm(t) === 'recomecar';
// Irritação: marcas fortes valem sempre; marcas fracas (demora, errado, faltou...) só em mensagem curta que não é pedido.
const FRUSTRA_FORTE = /(\?\?|cad[eê](?![a-z])|n[aã]o quero (conversar|falar)|(vai|v[aã]o) mandar.{0,25}ou n[aã]o|absurdo|ningu[eé]m (responde|atende)|palha[cç]ada|desrespeito|p[eé]ssim|horr[ií]vel|nunca mais|at[eé] agora nada|esperando (h[aá]|faz|desde)|que demora|t[oô] esperando)/i;
const FRUSTRA_FRACA = /(demorando|atrasad|errad[oa]|faltou|n[aã]o veio|veio frio|chegou frio|quero cancelar|vou cancelar|reclama)/i;
export const ehFrustracao = (t) => {
  const s = String(t || '');
  if (FRUSTRA_FORTE.test(s)) return true;
  return s.length < 160 && FRUSTRA_FRACA.test(s) && !/^(quero|queria|gostaria|me v[eê]|manda)\b/i.test(nrm(s));
};
export const pedeHumano = (t) => /(atendente|humano|falar com (algu[eé]m|uma pessoa|voc[eê]s|o dono)|pessoa de verdade|fala comigo)/i.test(String(t || ''));
export const ehBebida = (t) => /(coca|guaran[aá]|fanta|sprite|refri|suco|[aá]gua|cerveja|skol|brahma|heineken|lata|2l|2 ?litros|600 ?ml|1 ?l\b|kuat|pepsi|mineiro|h2oh|itubaina|cabar[eé])/i.test(String(t || ''));

/** Intenções que exigem uma resposta específica: se o robô devolve a mesma frase de antes, ele ignorou o cliente. */
export const INTENCOES = [
  ['pix', /(chave|manda|passa|qual).{0,12}pix|pix\??$/i],
  ['endereco', /(rua|avenida|av\.?|bairro|n[uú]mero|casa|apto|perto d)/i],
  ['cancelar', /cancel/i],
  ['humano', /(atendente|humano|falar com|fala comigo)/i],
  ['tempo', /(demora|quanto tempo|j[aá] saiu|cad[eê]|vai chegar|t[aá] pronto|previs)/i],
  ['preco', /(quanto (custa|é|fica|t[aá])|valor|pre[cç]o)/i],
  ['troco', /troco/i],
  ['horario', /(abre|fecha|hor[aá]rio|aberto|funciona)/i],
];
export function intencaoDe(t) {
  const s = String(t || '');
  if (s.length > 220 || ehLinkSite(s) || ehMidia(s)) return '';
  for (const [nome, re] of INTENCOES) if (re.test(s)) return nome;
  return '';
}

/* ---------- preparar dados ---------- */
/** Junta history + orders num formato único que todos os agentes usam. */
/** Conversa de teste (equipe/Claude testando o robô): não entra nas métricas. */
export function ehTeste(x, extras = []) {
  const id = String(x.identificador || '');
  const nome = String(x.estadoSnapshot?.nome || x.remetenteNome || '');
  return /teste|claude|simula/i.test(nome) || /^\+?55_?0{2}/.test(id) || /teste|sandbox/i.test(id) || extras.includes(id);
}

export function prepararDados({ history = {}, orders = {}, agora = new Date(), numerosTeste = [] } = {}) {
  const todas = [...(history.interacoes || [])].filter((x) => x && x.createdAt);
  const idsTeste = new Set(todas.filter((x) => ehTeste(x, numerosTeste)).map((x) => x.identificador));
  const interacoes = todas
    .filter((x) => !idsTeste.has(x.identificador))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const conversas = new Map();
  for (const x of interacoes) {
    const id = x.identificador || x.remetenteTelefone || '?';
    if (!conversas.has(id)) conversas.set(id, { id, nome: '', msgs: [] });
    const c = conversas.get(id);
    c.msgs.push(x);
    const nome = x.estadoSnapshot?.nome || (x.remetenteNome && !/^\+?\d|^\+55/.test(x.remetenteNome) ? x.remetenteNome : '');
    if (nome) c.nome = nome;
  }
  // Uma "sessão" de atendimento = mensagens do mesmo cliente com menos de 3h de intervalo.
  const sessoes = [];
  for (const c of conversas.values()) {
    let atual = null;
    for (const m of c.msgs) {
      const t = data(m.createdAt).getTime();
      if (!atual || t - atual.fim > 3 * 3600e3) {
        atual = { cliente: c.id, nome: c.nome, inicio: t, fim: t, msgs: [] };
        sessoes.push(atual);
      }
      atual.msgs.push(m);
      atual.fim = t;
    }
  }
  const pedidos = (orders.orders || []).map((o) => ({ ...o, _d: data(o.created_at), _noite: noite(o.created_at), _valor: parseFloat(o.total || 0) || 0 }))
    .filter((o) => o._d)
    .sort((a, b) => a._d - b._d);
  const site = [];
  const vistos = new Set();
  for (const s of history.siteOrders || []) {
    const k = s.codigoPedido + '|' + (s.telefone || s.identificador);
    if (vistos.has(k)) continue;
    vistos.add(k);
    site.push({ ...s, _d: data(s.dataPedido || s.criadoEm || s.createdAt), itens: itensDoResumo(s.resumoOriginal || '') });
  }
  const listaOrders = orders.orders || [];
  return {
    agora: data(agora),
    testesIgnorados: idsTeste.size,
    // A OlaClick devolve no máximo 300 pedidos: antes do mais antigo, não sabemos.
    pedidosDesde: pedidos[0]?._d || null,
    pedidosTruncados: listaOrders.length >= 300,
    interacoes,
    conversas: [...conversas.values()],
    sessoes,
    pedidos,
    pedidosSite: site,
    sessoesRobo: history.sessions || [],
    correcoes: history.corrections || [],
    datas: history.dates || [],
  };
}

/** Lê "X2 Coca-Cola - Lata R$ 12,00" e os adicionais "+1 Borda..." do resumo que o site manda no WhatsApp. */
export function itensDoResumo(txt) {
  const parte = String(txt).split(/Produtos/i).slice(1).join(' ').split(/Subtotal/i)[0] || '';
  const itens = [];
  for (const ln of parte.split(/\r?\n/)) {
    const m = ln.match(/^\s*X(\d+)\s+(.+?)\s+R\$\s*([\d.,]+)\s*$/);
    if (m) { itens.push({ qtd: +m[1], nome: m[2].replace(/\s+/g, ' ').trim(), valor: parseFloat(m[3].replace(/\./g, '').replace(',', '.')) || 0, extras: [] }); continue; }
    const e = ln.match(/^\s*\+(\d+)\s+(.+?)(?:\s+R\$\s*([\d.,]+))?\s*$/);
    if (e && itens.length) itens[itens.length - 1].extras.push({ qtd: +e[1], nome: e[2].trim(), valor: e[3] ? parseFloat(e[3].replace(/\./g, '').replace(',', '.')) : 0 });
  }
  return itens;
}
export function totalDoResumo(txt) {
  const m = String(txt).match(/\bTotal:\s*R\$\s*([\d.,]+)/i);
  return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : null;
}

/* ---------- achados e barramento ---------- */
const PESO = { critica: 4, alta: 3, media: 2, baixa: 1 };
let seq = 0;
/** Um achado é a unidade de comunicação entre os agentes e com o dono. */
export function achado(agente, o) {
  return {
    id: `${agente}-${o.codigo || 'x'}-${++seq}`,
    agente,
    codigo: o.codigo || '',
    tipo: o.tipo || 'alerta', // alerta | oportunidade | melhoria | info
    severidade: o.severidade || 'media', // critica | alta | media | baixa
    titulo: o.titulo,
    detalhe: o.detalhe || '',
    evidencias: (o.evidencias || []).slice(0, 6),
    sugestao: o.sugestao || '',
    impacto: o.impacto || null, // { reais, pedidos, clientes, texto }
    automatizavel: !!o.automatizavel,
    contagem: o.contagem ?? null,
    para: o.para || [], // agentes que devem olhar isto (comunicação)
  };
}
export const pesoAchado = (a) => (PESO[a.severidade] || 1) * 10 + (a.impacto?.reais ? Math.min(9, Math.log10(1 + a.impacto.reais) * 2) : 0);

/**
 * Barramento: roda os agentes em ordem, guarda o que cada um publicou e entrega a quem pedir.
 * Um agente pode ler o relatório de outro (bus.ler('vigilante')) e mandar recados (bus.recado(...)).
 */
export class Barramento {
  constructor(dados) { this.dados = dados; this.relatorios = {}; this.recados = []; this.ordem = []; }
  ler(id) { return this.relatorios[id] || null; }
  achados(filtro = () => true) { return Object.values(this.relatorios).flatMap((r) => r.achados || []).filter(filtro); }
  recado(de, para, texto, ref = null) { this.recados.push({ de, para, texto, ref, em: new Date().toISOString() }); }
  recadosPara(id) { return this.recados.filter((r) => r.para === id || r.para === '*'); }
  rodar(agentes) {
    for (const ag of agentes) {
      const t0 = Date.now();
      let rel;
      try {
        rel = ag.rodar(this.dados, this) || {};
        rel.ok = true;
      } catch (e) {
        rel = { ok: false, erro: String(e?.stack || e).slice(0, 400), achados: [], metricas: {} };
      }
      rel.agente = ag.id;
      rel.ms = Date.now() - t0;
      rel.achados = (rel.achados || []).sort((a, b) => pesoAchado(b) - pesoAchado(a));
      for (const a of rel.achados) for (const p of a.para || []) this.recado(ag.id, p, a.titulo, a.id);
      this.relatorios[ag.id] = rel;
      this.ordem.push(ag.id);
    }
    return this;
  }
}
