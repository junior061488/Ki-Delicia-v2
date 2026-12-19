/* Painel do robô KiDelícia (worker kr-…): endereço próprio e privado.
   - /painel e /painel/* (clássico): repassados ao robô sem mudança, como antes.
   - /painel/central: painel novo (Robô, Vigilante, Equipe de agentes). Usa o MESMO login do painel clássico
     (o cookie do robô, caminho /painel). Só lê dados; as ações usam as mesmas ações do painel clássico.
   Nada aqui manda mensagem para cliente. */
import SUITE_CSS from './suite.css.txt';
import SUITE_JS from './suite.js.txt';
import MANIFESTO from './manifest.json.txt';
import ICONE_SVG from './icone.svg.txt';
import ICONE_180 from './icone-180.png';
import ICONE_192 from './icone-192.png';
import ICONE_512 from './icone-512.png';
import SW_JS from './sw.js.txt';
import CENTRAL_HTML from './central.html.txt';
import LAB_JSON from './laboratorio.json.txt';
import M_ANALISE from './m-analise.js.txt';
import M_BASE from './m-base.js.txt';
import M_EQUIPE from './m-equipe.js.txt';
import M_VIGILANTE from './m-vigilante.js.txt';
import M_VENDAS from './m-vendas.js.txt';
const MOTOR = { 'analise.js': M_ANALISE, 'base.js': M_BASE, 'equipe.js': M_EQUIPE, 'vigilante.js': M_VIGILANTE, 'vendas.js': M_VENDAS };

const ROBO = 'https://kidelicia.jg061488.workers.dev';
const SUITE = {
  '/suite.css': [SUITE_CSS, 'text/css; charset=utf-8'], '/suite.js': [SUITE_JS, 'text/javascript; charset=utf-8'],
  '/manifest.webmanifest': [MANIFESTO, 'application/manifest+json'], '/icone.svg': [ICONE_SVG, 'image/svg+xml'],
  '/icone-180.png': [ICONE_180, 'image/png'], '/icone-192.png': [ICONE_192, 'image/png'], '/icone-512.png': [ICONE_512, 'image/png'], '/favicon.ico': [ICONE_192, 'image/png'], '/sw.js': [SW_JS, 'text/javascript; charset=utf-8'],
};
const suite = (p) => SUITE[p] ? new Response(SUITE[p][0], { headers: { 'content-type': SUITE[p][1], 'cache-control': p === '/sw.js' ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } }) : null;
const HEAD_SUITE = '<link rel="manifest" href="/manifest.webmanifest">\n<link rel="icon" href="/icone.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icone-180.png">\n<meta name="theme-color" content="#121214">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Robô">\n<link rel="stylesheet" href="/suite.css">\n<script src="/suite.js" data-app="robo" data-sair="/painel/sair" defer></script>\n';
const SEG = { 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG } });

/* "Para hoje" no painel clássico (igual à versão anterior) */
async function paraHoje(env) {
  const r = await env.ROBO.fetch(new Request(ROBO + '/admin/orders', { headers: { 'user-agent': 'kidelicia-painel-site' } }));
  if (!r.ok) return '';
  const brt = (s) => { let t = String(s); if (!/[zZ]|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(' ', 'T') + 'Z'; return new Date(Date.parse(t) - 3 * 3600e3); };
  const dias = {}, horas = {};
  for (const o of (await r.json()).orders || []) {
    if (o.status === 'CANCELLED') continue; const d = brt(o.created_at);
    const k = d.toISOString().slice(0, 10); const x = dias[k] ||= { w: new Date(k + 'T12:00:00Z').getUTCDay(), n: 0, v: 0 };
    x.n++; x.v += parseFloat(o.total || 0); horas[d.getUTCHours()] = (horas[d.getUTCHours()] || 0) + 1;
  }
  const hoje = new Date(Date.now() - 9 * 3600e3).getUTCDay();
  const ds = Object.values(dias).filter((x) => x.w === hoje); if (!ds.length) return '';
  const n = Math.round(ds.reduce((a, x) => a + x.n, 0) / ds.length), v = Math.round(ds.reduce((a, x) => a + x.v, 0) / ds.length);
  const pico = +Object.entries(horas).sort((a, b) => b[1] - a[1])[0]?.[0];
  const NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  return `Para hoje (${NOME[hoje]}): em média <b>${n} pedidos</b> e <b>R$&nbsp;${v.toLocaleString('pt-BR')}</b> nessa noite.` + (Number.isFinite(pico) ? ` Pico às ${pico}h: mande o WhatsApp e o post até as ${pico - 2}h.` : '');
}
const CSS_HOJE = '<style>.kd-hoje{margin:12px auto 0;max-width:1168px;width:calc(100% - 24px);padding:10px 14px;border-radius:14px;background:linear-gradient(90deg,#fff3ea,#fff);border:1px solid #fbd5bf;border-left:4px solid #f2541b;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#3b2a20}.kd-hoje b{color:#c2410c}[data-tema=escuro] .kd-hoje{background:linear-gradient(90deg,#2a1a10,#18181b);border-color:#4a2a18;border-left-color:#f2541b;color:#ededef}[data-tema=escuro] .kd-hoje b{color:#fb8a4c}.kd-novo{display:block;margin:10px auto 0;max-width:1168px;width:calc(100% - 24px);text-align:center;padding:9px 14px;border-radius:12px;background:#1c2321;color:#fff;font:600 14px/1.3 system-ui,sans-serif;text-decoration:none}</style>';

/* ---------- login: reaproveita o do painel clássico ---------- */
const sessoes = new Map(); // cookie -> validade (cache por isolate)
async function logado(req, env) {
  const ck = (req.headers.get('cookie') || '').match(/(?:^|;\s*)kd_painel=([^;]+)/)?.[1];
  if (!ck) return false;
  const v = sessoes.get(ck);
  if (v && v > Date.now()) return true;
  // Ação vazia no painel clássico: não faz nada; responde 303 se o cookie vale, ou a tela de senha se não.
  const r = await env.ROBO.fetch(new Request(ROBO + '/painel/acao', {
    method: 'POST', redirect: 'manual',
    headers: { cookie: 'kd_painel=' + ck, 'content-type': 'application/x-www-form-urlencoded' },
    body: 'acao=&volta=%2Fpainel%2Fcentral%2Fok',
  }));
  const ok = r.status === 303;
  if (ok) { sessoes.set(ck, Date.now() + 10 * 60e3); if (sessoes.size > 50) sessoes.delete(sessoes.keys().next().value); }
  return ok;
}
const telaEntrar = (erro = '') => new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Entrar · Robô KiDelícia</title>${HEAD_SUITE}
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ECEFEA;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1C2321}form{width:min(360px,92vw);background:#fff;border:1px solid #d5dad3;border-radius:18px;padding:26px;display:grid;gap:12px}h1{margin:0;font-size:22px}p{margin:0;color:#56605c;font-size:14px}input{font:inherit;padding:12px 14px;border:1px solid #c9cfc7;border-radius:12px}button{font:inherit;font-weight:700;padding:12px;border:0;border-radius:12px;background:#1C2321;color:#fff;cursor:pointer}.e{color:#C8361D;font-weight:600}</style></head><body>
<form method="post" action="/painel/entrar?volta=central"><h1>Painel do robô</h1><p>Use a mesma senha do painel do robô.</p>${erro ? `<p class="e">${erro}</p>` : ''}<input type="password" name="senha" autocomplete="current-password" placeholder="Senha do painel" required autofocus><button>Entrar</button></form></body></html>`, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEG } });

/* ---------- dados para o painel novo ----------
   O worker só junta as três respostas do robô em um JSON, sem interpretar (quase nenhum uso de CPU).
   A equipe de agentes roda no navegador, com os módulos servidos em /painel/central/js/. */
async function lerRoboTexto(env, caminho) {
  const r = await env.ROBO.fetch(new Request(ROBO + caminho, { headers: { 'user-agent': 'kidelicia-central' } }));
  if (!r.ok) throw new Error(`robô ${caminho}: HTTP ${r.status}`);
  const t = (await r.text()).trim();
  if (!t.startsWith('{')) throw new Error(`robô ${caminho}: resposta inesperada`);
  return t;
}
let BRUTO = { ate: 0, v: null };
async function lerBruto(env, forcar) {
  if (!forcar && BRUTO.v && BRUTO.ate > Date.now()) return BRUTO.v;
  const [history, orders, status] = await Promise.all([
    lerRoboTexto(env, '/admin/history'),
    lerRoboTexto(env, '/admin/orders').catch((e) => JSON.stringify({ ok: false, orders: [], erro: String(e.message || e) })),
    lerRoboTexto(env, '/admin/status').catch(() => 'null'),
  ]);
  BRUTO = { ate: Date.now() + 60e3, v: `{"history":${history},"orders":${orders},"status":${status}}` };
  return BRUTO.v;
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;
    { const r = suite(p); if (r) return r; }
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain', ...SEG } });
    if (p === '/') return new Response(null, { status: 302, headers: { Location: '/painel/central', ...SEG } });

    /* ----- painel novo ----- */
    if (p === '/painel/central/ok') return json({ ok: url.searchParams.get('ok') || '', erro: url.searchParams.get('erro') || '' });
    if (p === '/painel/central' || p.startsWith('/painel/central/')) {
      if (!(await logado(req, env))) return p.includes('/api/') ? json({ erro: 'faça login' }, 401) : telaEntrar();
      try {
        if (p === '/painel/central' || p === '/painel/central/') return new Response(CENTRAL_HTML.replace('<!--SUITE-->', HEAD_SUITE), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'", ...SEG } });
        if (p === '/painel/central/api/bruto') return new Response(await lerBruto(env, url.searchParams.has('forcar')), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
        if (p.startsWith('/painel/central/js/') && MOTOR[p.slice(19)]) return new Response(MOTOR[p.slice(19)], { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache', ...SEG } });
        if (p === '/painel/central/api/laboratorio') return new Response(LAB_JSON, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
        return new Response('não encontrado', { status: 404, headers: SEG });
      } catch (e) { return json({ erro: String(e?.message || e) }, 502); }
    }

    /* ----- painel clássico: repassa ao robô como antes ----- */
    if (p !== '/painel' && !p.startsWith('/painel/')) return new Response('não encontrado', { status: 404, headers: SEG });
    const alvo = new URL(p + url.search, ROBO);
    const h = new Headers(req.headers); h.delete('host');
    const r = await env.ROBO.fetch(new Request(alvo, { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : req.body, redirect: 'manual' }));
    const out = new Headers(r.headers);
    let loc = out.get('location');
    if (loc) { loc = loc.replace(ROBO, ''); if (p === '/painel/entrar' && url.searchParams.get('volta') === 'central' && r.status === 303) loc = '/painel/central'; out.set('location', loc); }
    for (const [k, v] of Object.entries(SEG)) out.set(k, v);
    if (p === '/painel/entrar' && url.searchParams.get('volta') === 'central' && r.status === 200) return telaEntrar('Senha incorreta. Tente de novo.');
    const resp = new Response(r.body, { status: r.status, headers: out });
    if (!(out.get('content-type') || '').includes('text/html')) return resp;
    if (p === '/painel' && req.method === 'GET' && r.status === 200) {
      const html = await r.text();
      let faixa = '';
      if (!html.includes('Senha do painel')) {
        faixa = '<a class="kd-novo" href="/painel/central">Abrir o painel novo: Robô, Vigilante e equipe de agentes</a>';
        try { const t = await paraHoje(env); if (t) faixa += `<div class="kd-hoje" role="note">${t}</div>`; } catch {}
      }
      out.delete('content-length');
      return new HTMLRewriter().on('head', { element(e) { e.append(HEAD_SUITE + CSS_HOJE, { html: true }); } })
        .on('body', { element(e) { if (faixa) e.prepend(faixa, { html: true }); } })
        .transform(new Response(html, { status: r.status, headers: out }));
    }
    out.delete('content-length');
    return new HTMLRewriter().on('head', { element(e) { e.append(HEAD_SUITE, { html: true }); } }).transform(new Response(r.body, { status: r.status, headers: out }));
  },
};
