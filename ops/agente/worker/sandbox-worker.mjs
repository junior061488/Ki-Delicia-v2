import assert from 'node:assert/strict';
const W = (await import(process.argv[2])).default;
const agora = Date.now(), min = m => new Date(agora - m * 60e3).toISOString();
let olaOrders = [], agentePedidos = [], computadorLigado = true, chamadas = [];
globalThis.fetch = async (u, o = {}) => {
  u = String(u);
  if (u.includes('olaclick')) return new Response(JSON.stringify({ data: olaOrders }));
  if (u.includes('vercel.app/api/painel')) {
    if (!computadorLigado) return new Response('Bad gateway', { status: 502 });
    const q = new URL(u).searchParams; const m = q.get('m'); const args = JSON.parse(Buffer.from(q.get('a'), 'base64url').toString());
    chamadas.push([m, args]);
    if (m === 'estado') return new Response(JSON.stringify({ r: { pedidos: agentePedidos, config: {} } }));
    if (m === 'avisar-pedido') { const p = agentePedidos.find(x => x.numero === args[0].numero); p.status = 'saiu'; return new Response(JSON.stringify({ r: { ok: true } })); }
    return new Response(JSON.stringify({ r: null }));
  }
  throw new Error('rede real bloqueada no teste: ' + u);
};
const mem = new Map(); const KV = { get: async k => mem.get(k) ?? null, put: async (k, v) => { mem.set(k, v); } };
const env = { AVISOS: KV, OLA_CLICK_TOKEN: 'fake', AGENTE_CHAVE: 'fake', SENHA: 'x' };
const rodar = async (e = env) => { const ps = []; await W.scheduled({ cron: '*/2 0-4,21-23 * * *' }, e, { waitUntil: p => ps.push(p) }); await Promise.all(ps); };

olaOrders = [{ id: 11, status: 'PREPARING', service_type: 'DELIVERY', created_at: min(30), updated_at: min(2), client: { phone_number: '31999990001' } }];
agentePedidos = [{ numero: 3, status: 'novo', telefone: '5531999990001@c.us', em: min(31) }];
await rodar();
assert.equal(chamadas.length, 0, 'sem pedido saindo: nem acorda o computador');

olaOrders[0].status = 'ON_THE_WAY';
computadorLigado = false; await rodar();
assert.equal(mem.get('kidelicia:agenteAvisoSaida:v1'), undefined, 'computador fora: não marca');
computadorLigado = true; await rodar();
assert.deepEqual(chamadas.map(c => c[0]), ['estado', 'avisar-pedido']);
assert.deepEqual(chamadas[1][1], [{ numero: 3, tipo: 'saiu' }]);
chamadas = []; await rodar(); await rodar();
assert.equal(chamadas.length, 0, 'não repete');
const des = { ...env, VIGIA_ENTREGA: 'desligado' }; olaOrders.push({ id: 12, status: 'ON_THE_WAY', created_at: min(10), updated_at: min(1), client: { phone_number: '31999990002' } });
agentePedidos.push({ numero: 4, status: 'pronto', telefone: '31999990002', em: min(11) });
await rodar(des); assert.equal(chamadas.length, 0, 'desligado não faz nada');
await rodar(); assert.deepEqual(chamadas.map(c => c[1][0]?.numero).filter(Boolean), [4]);
console.log('OK sandbox do worker: 6 cenários; log =', mem.get('kidelicia:agenteAvisoSaida:log:v1').slice(0, 120));
