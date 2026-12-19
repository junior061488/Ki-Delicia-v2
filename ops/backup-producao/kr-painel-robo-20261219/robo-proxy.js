/* Painel do robô KiDelícia em endereço próprio e privado.
   Só repassa as páginas /painel do robô (que já pedem a senha do painel). Nada mais passa. */
/* ---------- suíte KiDelícia: faixa do topo, ícones e "instalar como app" ---------- */
import SUITE_CSS from './suite.css.txt';
import SUITE_JS from './suite.js.txt';
import MANIFESTO from './manifest.json.txt';
import ICONE_SVG from './icone.svg.txt';
import ICONE_180 from './icone-180.png';
import ICONE_192 from './icone-192.png';
import ICONE_512 from './icone-512.png';
import SW_JS from './sw.js.txt';
const SUITE = {
  '/suite.css': [SUITE_CSS, 'text/css; charset=utf-8'], '/suite.js': [SUITE_JS, 'text/javascript; charset=utf-8'],
  '/manifest.webmanifest': [MANIFESTO, 'application/manifest+json'], '/icone.svg': [ICONE_SVG, 'image/svg+xml'],
  '/icone-180.png': [ICONE_180, 'image/png'], '/icone-192.png': [ICONE_192, 'image/png'], '/icone-512.png': [ICONE_512, 'image/png'], '/favicon.ico': [ICONE_192, 'image/png'], '/sw.js': [SW_JS, 'text/javascript; charset=utf-8'],
};
const suite = p => SUITE[p] ? new Response(SUITE[p][0], { headers: { 'content-type': SUITE[p][1], 'cache-control': p === '/sw.js' ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } }) : null;
const HEAD_SUITE = '<link rel="manifest" href="/manifest.webmanifest">\n<link rel="icon" href="/icone.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icone-180.png">\n<meta name="theme-color" content="#121214">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Robô">\n<link rel="stylesheet" href="/suite.css">\n<script src="/suite.js" data-app="robo" data-sair="/painel/sair" defer></script>\n';
const SEG = { 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000' };
/* "Para hoje" no painel: média desse dia da semana e o pico, tirados dos pedidos do site. Só números somados. */
async function paraHoje(env) {
  const r = await env.ROBO.fetch(new Request('https://kidelicia.jg061488.workers.dev/admin/orders', { headers: { 'user-agent': 'kidelicia-painel-site' } }));
  if (!r.ok) return '';
  const brt = s => { let t = String(s); if (!/[zZ]|[+-]\d\d:?\d\d$/.test(t)) t = t.replace(' ', 'T') + 'Z'; return new Date(Date.parse(t) - 3 * 3600e3); };
  const dias = {}, horas = {};
  for (const o of (await r.json()).orders || []) {
    if (o.status === 'CANCELLED') continue; const d = brt(o.created_at);
    const k = d.toISOString().slice(0, 10); const x = dias[k] ||= { w: new Date(k + 'T12:00:00Z').getUTCDay(), n: 0, v: 0 };
    x.n++; x.v += parseFloat(o.total || 0); horas[d.getUTCHours()] = (horas[d.getUTCHours()] || 0) + 1;
  }
  const hoje = new Date(Date.now() - 9 * 3600e3).getUTCDay(); // horário de Brasília menos 6h: a madrugada conta como a noite anterior
  const ds = Object.values(dias).filter(x => x.w === hoje); if (!ds.length) return '';
  const n = Math.round(ds.reduce((a, x) => a + x.n, 0) / ds.length), v = Math.round(ds.reduce((a, x) => a + x.v, 0) / ds.length);
  const pico = +Object.entries(horas).sort((a, b) => b[1] - a[1])[0]?.[0];
  const NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  return `Para hoje (${NOME[hoje]}): em média <b>${n} pedidos</b> e <b>R$&nbsp;${v.toLocaleString('pt-BR')}</b> nessa noite.` + (Number.isFinite(pico) ? ` Pico às ${pico}h: mande o WhatsApp e o post até as ${pico - 2}h.` : '');
}
const CSS_HOJE = '<style>.kd-hoje{margin:12px auto 0;max-width:1168px;width:calc(100% - 24px);padding:10px 14px;border-radius:14px;background:linear-gradient(90deg,#fff3ea,#fff);border:1px solid #fbd5bf;border-left:4px solid #f2541b;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#3b2a20}.kd-hoje b{color:#c2410c}[data-tema=escuro] .kd-hoje{background:linear-gradient(90deg,#2a1a10,#18181b);border-color:#4a2a18;border-left-color:#f2541b;color:#ededef}[data-tema=escuro] .kd-hoje b{color:#fb8a4c}</style>';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    { const r = suite(url.pathname); if (r) return r; }
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain', ...SEG } });
    if (url.pathname === '/' ) return new Response(null, { status: 302, headers: { Location: '/painel', ...SEG } });
    if (url.pathname !== '/painel' && !url.pathname.startsWith('/painel/')) return new Response('não encontrado', { status: 404, headers: SEG });
    const alvo = new URL(url.pathname + url.search, 'https://kidelicia.jg061488.workers.dev');
    const h = new Headers(req.headers); h.delete('host');
    const r = await env.ROBO.fetch(new Request(alvo, { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : req.body, redirect: 'manual' }));
    const out = new Headers(r.headers);
    const loc = out.get('location'); if (loc) out.set('location', loc.replace('https://kidelicia.jg061488.workers.dev', ''));
    for (const [k, v] of Object.entries(SEG)) out.set(k, v);
    const resp = new Response(r.body, { status: r.status, headers: out });
    if (!(out.get('content-type') || '').includes('text/html')) return resp;
    if (url.pathname === '/painel' && req.method === 'GET' && r.status === 200) {
      const html = await r.text();
      let faixa = '';
      if (!html.includes('Senha do painel')) { try { const t = await paraHoje(env); if (t) faixa = `<div class="kd-hoje" role="note">${t}</div>`; } catch {} }
      out.delete('content-length');
      return new HTMLRewriter().on('head', { element(e) { e.append(HEAD_SUITE + (faixa ? CSS_HOJE : ''), { html: true }); } })
        .on('body', { element(e) { if (faixa) e.prepend(faixa, { html: true }); } })
        .transform(new Response(html, { status: r.status, headers: out }));
    }
    return new HTMLRewriter().on('head', { element(e) { e.append(HEAD_SUITE, { html: true }); } }).transform(resp);
  },
};
