import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularTableros, memoriaVacia } from '../memoria.js';
import * as LL from '../llevar.js';
import { parsearCargas } from '../calidad.js';
import * as F from '../fallas-casa.js';

const memo = () => {
  const m = memoriaVacia();
  m.tableros[0].circuitos = [
    { id: 'a', nombre: 'Alumbrado', fases: '1', centros: '10', W: '22', fp: '1', cant: '1' },
    { id: 'b', nombre: 'Enchufes', fases: '1', centros: '1', W: '1100', fp: '1', cant: '2' },
    { id: 'c', nombre: 'Bomba', fases: '3', centros: '1', W: '3000', fp: '0.8', eta: '1', cant: '1' },
  ];
  m.tableros.push({ id: 'sub', nombre: 'T.D. casino', desde: 'tg', fases: '1', fd: '1', L: '10', metodo: 'B1', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', circuitos: [{ id: 'd', nombre: 'Hervidor', fases: '1', centros: '1', W: '2200', fp: '1', cant: '1' }] });
  return m;
};

test('balance desde un tablero de la memoria: monofásicos en A, trifásicos aparte', () => {
  const tab = calcularTableros(memo());
  const tg = tab.tableros.find((t) => t.id === 'tg');
  const b = LL.balanceDesdeTablero(tg, tab);
  assert.equal(b.n, 4);
  const cs = parsearCargas(b.cargas);
  assert.deepEqual(cs.map((c) => c.nombre), ['Alumbrado', 'Enchufes (1 de 2)', 'Enchufes (2 de 2)', 'T.D. casino']);
  assert.ok(Math.abs(cs[0].A - 1) < 0.01); // 220 W a 220 V
  assert.ok(Math.abs(cs[1].A - 5) < 0.01);
  assert.ok(Math.abs(cs[3].A - 10) < 0.01);
  assert.equal(b.tri, '3');
  assert.equal(b.fp, '0,8');
  assert.equal(b.V, '220');
  // Un tablero monofásico no se balancea
  assert.equal(LL.balanceDesdeTablero(tab.tableros.find((t) => t.id === 'sub'), tab), null);
  assert.deepEqual(LL.tablerosParaBalance(tab).map((t) => t.id), ['tg']);
});

test('grupo electrógeno y RIC N°14 desde la memoria', () => {
  const tab = calcularTableros(memo());
  const g = LL.grupoDesdeMemoria(tab);
  assert.equal(g.P, String(Math.round(tab.P / 100) / 10).replace('.', ','));
  assert.equal(g.V, '380');
  assert.ok(Number(g.fp.replace(',', '.')) < 1);
  const r = LL.ric14DesdeMemoria(tab);
  assert.ok(Number(r.dvAlim.replace(',', '.')) >= 0);
  assert.equal(LL.grupoDesdeMemoria({ P: 0 }), null);
});

test('informe de diagnóstico: síntomas y pasos marcados en la guía', () => {
  const f = F.FALLAS_CASA[0];
  const otro = F.FALLAS_CASA[1];
  const marc = { [`${f.id}-0`]: true, [`${f.id}-2`]: true, [`${otro.id}-1`]: false };
  const d = F.nuevoDiagnostico({ marc, tension: { esquema: 'TN-S', V0: '221', Vc: '182', Ipe: '4' } }, new Date(2026, 11, 7));
  assert.deepEqual(d.sintomas, [f.id]);
  assert.equal(d.fecha, '2026-12-07');
  assert.equal(d.conTension, true);
  const rev = F.revisadoDiagnostico(d);
  assert.equal(rev[0].pasos.length, 2);
  assert.equal(rev[0].pasos[1], f.pasos[2]);
  const r = F.analizarTensionInforme(d.tension);
  assert.equal(r.nivel, 'falla');
  assert.equal(r.sospecha, 'neutro-acometida');
  assert.equal(F.diagnosticoVacio(F.nuevoDiagnostico()), true);
  assert.equal(F.diagnosticoVacio(d), false);
  assert.equal(F.tensionParaInforme({ V0: '220' }), null);
});
