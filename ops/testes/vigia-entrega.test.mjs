import test from 'node:test';
import assert from 'node:assert/strict';
import { planejarAvisos, fimDoTelefone, faseDoStatus } from '../agente/vigia-entrega.js';

const AGORA = Date.parse('2026-12-19T00:30:00Z');
const min = (m) => new Date(AGORA - m * 60e3).toISOString();
const O = (id, extra = {}) => ({ id, status: 'ON_THE_WAY', service_type: 'DELIVERY', created_at: min(40), updated_at: min(3), daily_number: id % 100, client: { phone_number: '+55 31 99876-' + String(1000 + id).slice(-4) }, ...extra });
const A = (numero, tel, extra = {}) => ({ numero, nome: 'Cliente ' + numero, status: 'novo', telefone: tel, em: min(45), ...extra });

test('telefone casa com e sem 55 e com @c.us', () => {
  assert.equal(fimDoTelefone('+55 (31) 99876-1001'), '98761001');
  assert.equal(fimDoTelefone('5531998761001@c.us'), '98761001');
  assert.equal(fimDoTelefone('123'), '');
  assert.equal(faseDoStatus('ON_THE_WAY'), 'saiu');
});

test('pedido saiu no OlaClick -> agente avisa o cliente certo, uma vez', () => {
  const ola = [O(1), O(2, { status: 'PREPARING' })];
  const ag = [A(7, '5531998761001@c.us'), A(8, '31998761002')];
  const r = planejarAvisos(ola, ag, new Set(), AGORA);
  assert.deepEqual(r.avisar.map((x) => x.numero), [7]);
  assert.deepEqual(r.marcar, ['1']);
  // segunda rodada: já marcado -> nada
  const r2 = planejarAvisos(ola, ag, new Set(r.marcar), AGORA);
  assert.equal(r2.avisar.length, 0);
});

test('não repete quando o agente já está em saiu/entregue (alguém clicou o botão)', () => {
  const r = planejarAvisos([O(1)], [A(7, '31998761001', { status: 'saiu' })], new Set(), AGORA);
  assert.equal(r.avisar.length, 0);
  assert.deepEqual(r.marcar, ['1']);
});

test('pedido antigo (mudou há mais de 25 min) não dispara: evita avisar atrasado depois de ligar', () => {
  const r = planejarAvisos([O(1, { updated_at: min(60) })], [A(7, '31998761001')], new Set(), AGORA);
  assert.equal(r.avisar.length, 0);
  assert.equal(r.marcar.length, 0);
});

test('retirada, cancelado e sem par não mandam nada', () => {
  const ola = [O(1, { service_type: 'TAKEAWAY' }), O(2), O(3)];
  const ag = [A(8, '31998761002', { status: 'cancelado' })];
  const r = planejarAvisos(ola, ag, new Set(), AGORA);
  assert.equal(r.avisar.length, 0);
  assert.deepEqual(r.semPar.sort(), ['2', '3']);
});

test('mesmo cliente com 2 pedidos no dia: pega o mais recente ainda não avisado', () => {
  const ag = [A(5, '31998761001', { status: 'entregue', em: min(300) }), A(9, '31998761001', { em: min(30) })];
  const r = planejarAvisos([O(1)], ag, new Set(), AGORA);
  assert.deepEqual(r.avisar.map((x) => x.numero), [9]);
});

test('casa pelo id do OlaClick quando o agente guarda', () => {
  const r = planejarAvisos([O(1, { client: {} })], [A(4, '', { olaId: '1' })], new Set(), AGORA);
  assert.deepEqual(r.avisar.map((x) => x.numero), [4]);
});

test('limite de 5 por rodada; o resto fica para a próxima', () => {
  const ola = Array.from({ length: 8 }, (_, i) => O(i + 1));
  const ag = ola.map((o, i) => A(100 + i, o.client.phone_number));
  const r = planejarAvisos(ola, ag, new Set(), AGORA);
  assert.equal(r.avisar.length, 5);
  assert.equal(r.marcar.length, 5);
  const r2 = planejarAvisos(ola, ag.map((p, i) => (i < 5 ? { ...p, status: 'saiu' } : p)), new Set(r.marcar), AGORA);
  assert.equal(r2.avisar.length, 3);
});
