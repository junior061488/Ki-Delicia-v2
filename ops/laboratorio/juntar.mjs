/* Junta o resultado do robô atual com o da cópia corrigida (e o replay das conversas reais) em laboratorio.json.
   Uso: node laboratorio/juntar.mjs <antes.json> <depois.json> [replay.json] */
import { readFileSync, writeFileSync } from 'node:fs';
const [a, d, rp] = process.argv.slice(2).map((f) => f && JSON.parse(readFileSync(f, 'utf8')));
const depois = new Map(d.cenarios.map((c) => [c.grupo + '|' + c.nome, c]));
for (const c of a.cenarios) { const x = depois.get(c.grupo + '|' + c.nome); c.comCorrecao = x ? x.passou : null; }
a.depois = { total: d.total, passaram: d.passaram, quebrouComCorrecao: a.cenarios.filter((c) => c.passou && c.comCorrecao === false).map((c) => c.nome) };
if (rp) a.replay = rp;
a.resumo = `${a.passaram} de ${a.total} cenários passam no robô de hoje; com as correções preparadas (ainda não publicadas), ${d.passaram} de ${d.total}. Cada cenário rodou ${a.repeticoes} vezes numa cópia do robô sem internet: nenhum pedido real, nenhuma mensagem enviada. A IA foi simulada respondendo certo, para testar o resto do robô.` + (rp ? ` Além disso, as ${rp.msgs} mensagens reais de ${rp.conversas} conversas foram reproduzidas na cópia: ${rp.erros} erro(s), ${rp.defeitos} texto(s) com defeito.` : '');
writeFileSync(new URL('./laboratorio.json', import.meta.url), JSON.stringify(a, null, 1));
console.log(a.resumo, a.depois.quebrouComCorrecao);
