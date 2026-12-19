// Monta o pacote do worker do painel (kr-…) em painel/dist/ — arquivos planos, prontos para enviar.
import { mkdirSync, copyFileSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const ops = join(aqui, '..');
const dist = join(aqui, 'dist');
const backup = join(ops, 'backup-producao', 'kr-painel-robo-20261219');
rmSync(dist, { recursive: true, force: true }); mkdirSync(dist);
const copiar = (de, para) => copyFileSync(de, join(dist, para));
copiar(join(aqui, 'worker.js'), 'worker.js');
for (const f of ['analise.js', 'base.js', 'equipe.js', 'vigilante.js', 'vendas.js']) copiar(join(ops, 'agentes', f), 'm-' + f + '.txt');
copiar(join(aqui, 'central.html'), 'central.html.txt');
copiar(join(aqui, 'suite.css.txt'), 'suite.css.txt');
copiar(join(aqui, 'suite.js.txt'), 'suite.js.txt');
for (const f of ['icone.svg.txt', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'sw.js.txt', 'manifest.json.txt']) copiar(join(backup, f), f);
const lab = join(ops, 'laboratorio', 'laboratorio.json');
writeFileSync(join(dist, 'laboratorio.json.txt'), existsSync(lab) ? readFileSync(lab, 'utf8') : JSON.stringify({ cenarios: [], repeticoes: 0, data: null, resumo: 'O laboratório ainda não rodou.' }));
console.log('pacote em', dist);
