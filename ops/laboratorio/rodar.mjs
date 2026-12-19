/* Roda a bateria de cenários contra uma cópia do robô e grava laboratorio.json (o que a aba "Testes" do painel mostra).
   Uso: node laboratorio/rodar.mjs <worker-do-robo.js> [repetições=3] [saída=laboratorio/laboratorio.json] [rótulo]
   Nada sai da máquina: ver sandbox.mjs. */
import { writeFileSync } from 'node:fs';
import { carregarRobo, Conversa } from './sandbox.mjs';
import { CENARIOS, checarTurnos, limpo } from './cenarios.mjs';

const [arquivo, rep = '3', saida = new URL('./laboratorio.json', import.meta.url).pathname, rotulo = 'robô em produção (cópia)'] = process.argv.slice(2);
if (!arquivo) { console.error('uso: node rodar.mjs <worker.js> [repetições] [saída] [rótulo]'); process.exit(2); }
const REP = Math.max(1, Number(rep) || 3);
console.warn = () => {}; // o robô avisa "fallback do cardápio" a cada cardápio: esperado aqui
const robo = await carregarRobo(arquivo);

const normal = (r) => limpo(r).replace(/SIM-\d+|\d{4}-\d\d-\d\d|\d\d:\d\d/g, '#');
const res = [];
let k = 0;
for (const cen of CENARIOS) {
  const rodadas = [];
  for (let i = 0; i < REP; i++) {
    const c = new Conversa(robo, { cliente: `55339${String(90000 + ++k).padStart(6, '0')}@s.whatsapp.net` });
    for (const [msg, op = {}] of cen.passos) await c.enviar(msg, op);
    let falha = '';
    try { falha = cen.checar(c) || ''; } catch (e) { falha = 'A verificação quebrou: ' + e.message; }
    const gerais = checarTurnos(c);
    rodadas.push({ falha: [falha, ...gerais].filter(Boolean).join(' '), conversa: c.turnos.map((t) => ({ c: t.cliente || (t.estado && '[mídia/arquivo]') || '', r: t.silencioso ? '(robô em silêncio)' : limpo(t.robo) })), assinatura: c.turnos.map((t) => normal(t.robo)).join('|'), ms: c.turnos.reduce((a, t) => a + t.ms, 0) });
  }
  const estavel = new Set(rodadas.map((r) => r.assinatura)).size === 1;
  const falhou = rodadas.filter((r) => r.falha);
  const ex = falhou[0] || rodadas[0];
  res.push({
    grupo: cen.grupo, nome: cen.nome, gravidade: cen.gravidade, passou: !falhou.length && estavel,
    falha: falhou.length ? `${falhou.length === REP ? 'Em todas as' : `Em ${falhou.length} de`} ${REP} repetições: ${ex.falha}` : estavel ? '' : 'As repetições deram respostas diferentes para a mesma conversa.',
    correcao: cen.correcao || '', repeticoesFalhas: falhou.length, estavel, ms: Math.round(rodadas.reduce((a, r) => a + r.ms, 0) / REP), conversa: ex.conversa,
  });
}
const ok = res.filter((r) => r.passou).length;
const saidaJson = { data: new Date().toISOString(), repeticoes: REP, robo: rotulo, total: res.length, passaram: ok,
  resumo: `${ok} de ${res.length} cenários passaram, cada um repetido ${REP} vezes, numa cópia do robô sem acesso à internet (nenhum pedido real, nenhuma mensagem enviada). A IA foi simulada respondendo certo, para testar o resto do robô.`,
  cenarios: res };
writeFileSync(saida, JSON.stringify(saidaJson, null, 1));
console.log(saidaJson.resumo);
for (const r of res) if (!r.passou) console.log(`✗ [${r.grupo}] ${r.nome}: ${r.falha.slice(0, 260)}`);
