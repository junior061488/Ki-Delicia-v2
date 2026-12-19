// Testes dos agentes novos: Entregas, Cancelamentos e Previsão.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepararDados, Barramento } from '../agentes/base.js';
import { entregas, cancelamentos, previsao } from '../agentes/equipe.js';

const P = (n, quando, extra = {}) => ({ id: 'o' + n, daily_id: n, status: 'FINALIZED', service_type: 'DELIVERY', total: '50', created_at: quando, updated_at: quando, client: { id: 'c' + n, name: 'Cliente ' + n }, ...extra });
const rodar = (orders, agora, ag) => new Barramento(prepararDados({ history: { interacoes: [] }, orders: { orders }, agora: new Date(agora) })).rodar([ag]).ler(ag.id);

test('entregas: pedido parado na cozinha e na rua; pedido normal não', () => {
  const agora = '2026-12-19T00:30:00Z'; // 21h30 em Brasília
  const r = rodar([
    P(1, '2026-12-18T23:20:00Z', { status: 'PREPARING' }),                        // 70 min na cozinha
    P(2, '2026-12-19T00:00:00Z', { status: 'PREPARING' }),                        // 30 min: normal
    P(3, '2026-12-18T23:00:00Z', { status: 'DRIVER_ON_THE_WAY_TO_DESTINATION', updated_at: '2026-12-18T23:15:00Z' }), // 75 min na rua
    P(4, '2026-12-18T23:00:00Z'),
  ], agora, entregas);
  assert.equal(r.metricas.parados, 2);
  assert.equal(r.metricas.abertos, 3);
  assert.match(r.achados[0].evidencias.map((e) => e.nota).join(' '), /#3 · saiu há 75 min.*#1 · preparando há 70 min/);
});

test('entregas: pedido de noite passada ainda aberto vira lembrete, não alarme', () => {
  const r = rodar([P(9, '2026-12-12T23:00:00Z', { status: 'PREPARING' })], '2026-12-19T00:30:00Z', entregas);
  assert.equal(r.metricas.parados, 0);
  assert.equal(r.metricas.antigosAbertos, 1);
  assert.equal(r.achados[0].codigo, 'semfechar');
});

test('cancelamentos: taxa, valor e alerta acima de 8%', () => {
  const orders = [...Array(9)].map((_, i) => P(i, '2026-12-18T23:00:00Z')).concat([P(20, '2026-12-18T23:30:00Z', { status: 'CANCELLED', total: '80' })]);
  const r = rodar(orders, '2026-12-19T03:00:00Z', cancelamentos);
  assert.equal(r.metricas.cancelados, 1);
  assert.equal(r.metricas.taxa, 10);
  assert.equal(r.metricas.valor, 80);
  assert.equal(r.achados[0].severidade, 'alta');
});

test('previsão: usa o mesmo dia da semana e diz quando é pouco dado', () => {
  // sábados 05/12 e 12/12 com 2 e 4 pedidos; "agora" é madrugada de sábado 19/12 (a próxima noite é sábado)
  const orders = [P(1, '2026-12-05T23:00:00Z'), P(2, '2026-12-05T23:10:00Z'), ...[3, 4, 5, 6].map((n) => P(n, '2026-12-12T23:00:00Z')), P(7, '2026-12-11T23:00:00Z')];
  const r = rodar(orders, '2026-12-19T04:00:00Z', previsao);
  assert.equal(r.metricas.dia, 'Sáb');
  assert.equal(r.metricas.pedidos, 3);
  assert.equal(r.metricas.faturamento, 150);
  assert.match(r.achados[0].detalhe, /pouco dado/);
});
