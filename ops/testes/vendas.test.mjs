import test from 'node:test';
import assert from 'node:assert/strict';
import { resumoNoites, juntarNoites, porDiaDaSemana, compararNoites, semanaAnterior } from '../agentes/vendas.js';

// pedidos sintéticos (horário UTC; BRT = UTC-3)
const P = (id, quando, total, extra = {}) => ({ id, created_at: quando, total: String(total), status: 'FINALIZED', service_type: 'DELIVERY', payment_status: 'PAID', assigned_payment: { payment_method_code: 'pix' }, ...extra });

test('madrugada conta na noite anterior e cancelado fica fora do faturamento', () => {
  const orders = { orders: [
    P(1, '2026-12-12T22:00:00Z', 50), // sáb 19h BRT
    P(2, '2026-12-13T03:30:00Z', 70), // dom 0h30 BRT -> noite de sábado
    P(3, '2026-12-12T23:00:00Z', 40, { status: 'CANCELLED' }),
    P(4, '2026-12-12T23:10:00Z', 30, { service_type: 'TAKEAWAY', assigned_payment: { payment_method_code: 'cash' } }),
  ] };
  const [n] = resumoNoites({ orders });
  assert.equal(n.noite, '2026-12-12'); assert.equal(n.dia, 6);
  assert.equal(n.pedidos, 3); assert.equal(n.fat, 150); assert.equal(n.ticket, 50);
  assert.equal(n.cancelados, 1); assert.equal(n.valorCancelado, 40);
  assert.equal(n.entrega, 2); assert.equal(n.retirada, 1);
  assert.deepEqual(n.formas, { Pix: 120, Dinheiro: 30 });
  assert.equal(n.primeiro, '19:00'); assert.equal(n.ultimo, '00:30');
  assert.equal(n.cortada, false);
});

test('com 300 pedidos, a noite mais antiga sai marcada como cortada', () => {
  const lista = [];
  for (let i = 0; i < 300; i++) lista.push(P(i, i < 10 ? '2026-12-10T23:00:00Z' : '2026-12-11T23:00:00Z', 10));
  const ns = resumoNoites({ orders: { orders: lista }, history: { interacoes: [{ createdAt: '2026-12-09T23:00:00Z', identificador: 'x', perguntaCliente: 'oi' }] } });
  assert.equal(ns.find((x) => x.noite === '2026-12-10').cortada, true);
  assert.equal(ns.find((x) => x.noite === '2026-12-11').cortada, false);
  assert.equal(ns.find((x) => x.noite === '2026-12-09').foraDoAlcance, true);
});

test('juntar: noite cortada ou fora do alcance não apaga a versão completa guardada', () => {
  const guardadas = [{ noite: '2026-12-06', pedidos: 60, fat: 3000 }, { noite: '2026-12-05', pedidos: 40, fat: 2000 }];
  const novas = [{ noite: '2026-12-06', pedidos: 44, fat: 2554, cortada: true }, { noite: '2026-12-05', pedidos: 0, fat: 0, foraDoAlcance: true }, { noite: '2026-12-07', pedidos: 5, fat: 100 }];
  const j = juntarNoites(guardadas, novas);
  assert.deepEqual(j.map((x) => [x.noite, x.pedidos]), [['2026-12-05', 40], ['2026-12-06', 60], ['2026-12-07', 5]]);
  // noite completa nova substitui a guardada
  assert.equal(juntarNoites(guardadas, [{ noite: '2026-12-06', pedidos: 61, fat: 3100 }])[1].pedidos, 61);
});

test('dia da semana: melhor, pior, fechados e aviso de pouco dado', () => {
  const ns = [
    { noite: '2026-12-11', dia: 5, pedidos: 30, fat: 2000 }, { noite: '2026-12-18', dia: 5, pedidos: 50, fat: 3600 },
    { noite: '2026-12-12', dia: 6, pedidos: 60, fat: 4700 }, { noite: '2026-12-10', dia: 4, pedidos: 20, fat: 1500 },
    { noite: '2026-12-06', dia: 0, pedidos: 44, fat: 2554, cortada: true },
  ];
  const s = porDiaDaSemana(ns);
  assert.equal(s.melhor.nome, 'Sáb'); assert.equal(s.pior.nome, 'Qui');
  assert.equal(s.dias[5].fatMedio, 2800); assert.equal(s.dias[5].noites, 2);
  assert.ok(s.fechados.includes('Dom'), 'noite cortada não conta');
  assert.equal(s.poucoDado, true); assert.equal(s.noitesUsadas, 4);
});

test('comparar e semana anterior', () => {
  const a = { noite: '2026-12-11', fat: 2000, pedidos: 40 }, b = { noite: '2026-12-18', fat: 3000, pedidos: 30 };
  const c = compararNoites(a, b);
  assert.deepEqual(c.fat, { a: 2000, b: 3000, dif: 1000, pct: 50 });
  assert.equal(c.pedidos.pct, -25);
  assert.equal(compararNoites({ fat: 0 }, b).fat.pct, null);
  assert.equal(semanaAnterior([a, b], '2026-12-18'), a);
  assert.equal(semanaAnterior([{ ...a, cortada: true }, b], '2026-12-18'), null);
});
