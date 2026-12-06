import assert from 'node:assert/strict';
import test from 'node:test';
import * as FU from '../fundamentos.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('lista de resistencias con prefijos y coma decimal', () => {
  assert.deepEqual(FU.leerLista('100, 220; 4,7k 2M2 1k5'), [100, 220, 4700, 2200000, 1500]);
  assert.equal(FU.leerValor('abc'), null);
});

test('serie y paralelo con divisor de tensión y corriente', () => {
  const s = FU.serieParalelo({ R: [100, 220, 330], modo: 'serie', V: 13 });
  near(s.Req, 650); near(s.I, 0.02); near(s.ramas[1].V, 4.4);
  near(s.ramas.reduce((a, r) => a + r.V, 0), 13, 1e-9);
  const p = FU.serieParalelo({ R: [100, 100], modo: 'paralelo', V: 10 });
  near(p.Req, 50); near(p.I, 0.2); near(p.ramas[0].I, 0.1);
});

test('código de colores: leer y buscar', () => {
  assert.deepEqual(FU.colorAValor({ b1: 'Amarillo', b2: 'Violeta', mult: 'Rojo', tol: 'Dorado' }), { R: 4700, tol: 5 });
  assert.equal(FU.colorAValor({ bandas: 5, b1: 'Café', b2: 'Negro', b3: 'Negro', mult: 'Café', tol: 'Café' }).R, 1000);
  assert.deepEqual(FU.valorAColor(4700).colores, ['Amarillo', 'Violeta', 'Rojo']);
  assert.deepEqual(FU.valorAColor(0.47).colores, ['Amarillo', 'Violeta', 'Plateado']);
  assert.deepEqual(FU.valorAColor(1000, 5).colores, ['Café', 'Negro', 'Negro', 'Café']);
  assert.equal(FU.comercial(4600), 4700); assert.equal(FU.comercial(5000, FU.E24), 5100);
});

test('RLC serie: bobina de 127 mH y 30 Ω a 50 Hz', () => {
  const r = FU.rlc({ R: 30, L: 0.127, f: 50, V: 220 });
  near(r.XL, 39.9, 0.05); near(r.Z, Math.hypot(30, r.XL), 1e-9); near(r.fp, 30 / r.Z, 1e-9);
  assert.equal(r.tipo, 'inductivo'); near(r.P, r.I * r.I * 30, 1e-6);
});

test('RLC: resonancia y paralelo', () => {
  const L = 0.1; const C = 1 / ((2 * Math.PI * 50) ** 2 * L);
  const r = FU.rlc({ R: 10, L, C, f: 50, V: 10 });
  near(r.f0, 50, 1e-6); near(r.Z, 10, 1e-6); assert.equal(r.tipo, 'resistivo');
  const p = FU.rlc({ R: 100, L: 0, C: 0, conexion: 'paralelo', V: 10 });
  near(p.Z, 100); near(p.IR, 0.1);
});

test('onda senoidal de 220 V', () => {
  const o = FU.onda({ Vrms: 220, f: 50 });
  near(o.Vp, 311.13, 0.01); near(o.T, 20);
});

test('estrella y triángulo', () => {
  assert.deepEqual(FU.deltaAEstrella([30, 30, 30]), [10, 10, 10]);
  const d = FU.estrellaADelta(FU.deltaAEstrella([10, 20, 30]));
  near(d[0], 10, 1e-9); near(d[1], 20, 1e-9); near(d[2], 30, 1e-9);
  const y = FU.cargaTrifasica({ VL: 380, Z: 22, conexion: 'estrella' });
  const t = FU.cargaTrifasica({ VL: 380, Z: 22, conexion: 'triangulo' });
  near(y.If, 380 / Math.sqrt(3) / 22); near(t.P / y.P, 3, 1e-9);
});
