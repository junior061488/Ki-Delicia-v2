/* Vendas por noite e por dia da semana, para a tela "Vendas" do painel.
   Lê os pedidos da OlaClick e o histórico do robô (sem IA, sem rede) e devolve um resumo por noite de trabalho.
   A OlaClick só entrega os últimos 300 pedidos: a noite mais antiga pode estar cortada, e isso vai marcado.
   O painel junta esses resumos com os que já guardou no aparelho, para a comparação crescer com o tempo. */
import { data, noite as noiteDe, brt, DIAS, ehTeste } from './base.js';

const FORMA = { pix: 'Pix', cash: 'Dinheiro', card: 'Cartão', credit_card: 'Cartão', debit_card: 'Cartão' };
const r2 = (v) => Math.round(v * 100) / 100;

/** Um resumo por noite (AAAA-MM-DD; a madrugada conta na noite anterior). */
export function resumoNoites({ history = {}, orders = {} } = {}) {
  const lista = orders.orders || [];
  const cortada = lista.length >= 300;
  const noites = new Map();
  const N = (n) => {
    if (!noites.has(n)) {
      const d = new Date(n + 'T12:00:00Z');
      noites.set(n, { noite: n, dia: d.getUTCDay(), pedidos: 0, fat: 0, cancelados: 0, valorCancelado: 0, entrega: 0, retirada: 0, local: 0,
        formas: {}, horas: {}, primeiro: null, ultimo: null, site: 0, whatsapp: 0, atendimentos: 0, mensagens: 0, semPagamento: 0 });
    }
    return noites.get(n);
  };
  for (const o of lista) {
    const d = data(o.created_at); if (!d) continue;
    const x = N(noiteDe(d)); const v = parseFloat(o.total || 0) || 0;
    if (o.status === 'CANCELLED') { x.cancelados++; x.valorCancelado += v; continue; }
    x.pedidos++; x.fat += v;
    if (o.service_type === 'DELIVERY') x.entrega++; else if (o.service_type === 'TAKEAWAY') x.retirada++; else x.local++;
    const f = FORMA[o.assigned_payment?.payment_method_code] || 'Sem forma'; x.formas[f] = r2((x.formas[f] || 0) + v);
    if (o.payment_status !== 'PAID' && o.status === 'FINALIZED') x.semPagamento++;
    const h = brt(d).getUTCHours(); x.horas[h] = (x.horas[h] || 0) + 1;
    const hm = brt(d).toISOString().slice(11, 16);
    // horário "da noite": madrugada (0h–5h) vem depois das 23h
    const chave = (h < 6 ? 24 + h : h) * 60 + +hm.slice(3);
    if (!x.primeiro || chave < x.primeiro.k) x.primeiro = { k: chave, hm };
    if (!x.ultimo || chave > x.ultimo.k) x.ultimo = { k: chave, hm };
  }
  // conversas do WhatsApp (sem testes): clientes diferentes por noite e mensagens
  const porNoite = new Map();
  for (const m of history.interacoes || []) {
    if (!m?.createdAt || m.tipo === 'equipe' || ehTeste(m)) continue;
    const n = noiteDe(m.createdAt); const s = porNoite.get(n) || { ids: new Set(), msgs: 0, site: new Set() };
    s.ids.add(m.identificador); s.msgs++;
    if (/ola\.click|venho de https?:/i.test(m.perguntaCliente || '')) s.site.add(m.identificador);
    porNoite.set(n, s);
  }
  for (const [n, s] of porNoite) { const x = N(n); x.atendimentos = s.ids.size; x.mensagens = s.msgs; x.site = s.site.size; }
  const ordem = [...noites.keys()].sort();
  const maisAntiga = ordem.find((n) => noites.get(n).pedidos > 0);
  return ordem.map((n) => {
    const x = noites.get(n);
    return { ...x, fat: r2(x.fat), valorCancelado: r2(x.valorCancelado), ticket: x.pedidos ? r2(x.fat / x.pedidos) : 0,
      pico: Object.entries(x.horas).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      primeiro: x.primeiro?.hm || null, ultimo: x.ultimo?.hm || null,
      cortada: cortada && n === maisAntiga, // pedidos antes do 300º não vieram
      foraDoAlcance: cortada && (!maisAntiga || n < maisAntiga), // antes do corte: sem dados de pedido
      semPedidos: x.pedidos === 0 };
  });
}

/** Junta resumos guardados com os novos. O novo vale mais, exceto quando veio incompleto
    (noite cortada pelo limite de 300 ou fora do alcance) e o guardado tem mais pedidos. */
export function juntarNoites(guardadas = [], novas = []) {
  const m = new Map(guardadas.map((x) => [x.noite, x]));
  const incompleta = (x) => x.cortada || x.foraDoAlcance;
  for (const x of novas) {
    const g = m.get(x.noite);
    if (g && incompleta(x) && (g.pedidos > x.pedidos || (!incompleta(g) && g.pedidos >= x.pedidos))) continue;
    m.set(x.noite, x);
  }
  return [...m.values()].sort((a, b) => a.noite.localeCompare(b.noite));
}

/** Médias por dia da semana (só noites com pedido e não cortadas), melhor e pior dia. */
export function porDiaDaSemana(noites) {
  const boas = noites.filter((x) => x.pedidos > 0 && !x.cortada && !x.foraDoAlcance);
  const dias = DIAS.map((nome, dia) => {
    const ns = boas.filter((x) => x.dia === dia);
    const fat = ns.reduce((s, x) => s + x.fat, 0), ped = ns.reduce((s, x) => s + x.pedidos, 0);
    return { dia, nome, noites: ns.length, fatMedio: ns.length ? r2(fat / ns.length) : 0, pedidosMedio: ns.length ? Math.round((ped / ns.length) * 10) / 10 : 0,
      ticket: ped ? r2(fat / ped) : 0, melhorNoite: ns.slice().sort((a, b) => b.fat - a.fat)[0]?.noite || null, fatTotal: r2(fat) };
  });
  const abertos = dias.filter((d) => d.noites);
  const ord = abertos.slice().sort((a, b) => b.fatMedio - a.fatMedio);
  return { dias, melhor: ord[0] || null, pior: ord.length > 1 ? ord[ord.length - 1] : null, fechados: dias.filter((d) => !d.noites).map((d) => d.nome),
    noitesUsadas: boas.length, poucoDado: abertos.some((d) => d.noites < 3) };
}

/** Compara duas noites: diferença absoluta e em % de cada número. */
export function compararNoites(a, b) {
  const campos = ['fat', 'pedidos', 'ticket', 'entrega', 'retirada', 'cancelados', 'atendimentos', 'mensagens', 'site', 'semPagamento'];
  const out = {};
  for (const c of campos) { const va = Number(a?.[c] || 0), vb = Number(b?.[c] || 0); out[c] = { a: va, b: vb, dif: r2(vb - va), pct: va ? Math.round(((vb - va) / va) * 1000) / 10 : null }; }
  return out;
}

/** Mesma noite da semana anterior (para "sexta vs sexta passada"). */
export function semanaAnterior(noites, n) {
  const d = new Date(n + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 7);
  const alvo = d.toISOString().slice(0, 10);
  return noites.find((x) => x.noite === alvo && x.pedidos > 0 && !x.cortada) || null;
}
