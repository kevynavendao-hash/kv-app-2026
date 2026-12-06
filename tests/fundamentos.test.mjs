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

test('circuito mixto: lectura, armado y reducción paso a paso', async () => {
  const a = FU.leerMixto('100 + (220 // 330)');
  assert.equal(FU.textoArbol(a), 'R1 + (R2 ∥ R3)');
  assert.ok(Math.abs(FU.reqArbol(a) - 232) < 1e-9);
  const r = FU.resolverArbol(a, 12);
  assert.ok(Math.abs(r.ramas[1].V - r.ramas[2].V) < 1e-12); // paralelo: misma tensión
  assert.ok(Math.abs(r.ramas[0].V + r.ramas[1].V - 12) < 1e-9); // malla
  assert.ok(Math.abs(r.ramas[0].I - r.ramas[1].I - r.ramas[2].I) < 1e-12); // nodo
  assert.deepEqual(FU.pasosReq(a).map((p) => [p.tipo, p.nombre, Math.round(p.v)]), [['paralelo', 'Ra', 132], ['serie', 'Rb', 232]]);
  assert.ok(FU.leerMixto('100 + (').error);
  assert.ok(FU.leerMixto('10 + x').error);
  assert.equal(FU.textoArbol(FU.leerMixto('1k | 1k ∥ 2,2k')), 'R1 ∥ R2 ∥ R3');

  let e = FU.editarArbol(null, 'serie', 0, 100);
  e = FU.editarArbol(e.arbol, 'serie', 1, 220);
  e = FU.editarArbol(e.arbol, 'paralelo', 2, 330);
  assert.equal(FU.arbolATexto(e.arbol), '100 + (220 // 330)');
  assert.equal(e.sel, 3);
  e = FU.editarArbol(e.arbol, 'paralelo', 0, 4700);
  assert.equal(FU.arbolATexto(e.arbol), '(100 + (220 // 330)) // 4,7k');
  e = FU.editarArbol(e.arbol, 'quitar', 4);
  assert.equal(FU.arbolATexto(e.arbol), '100 + (220 // 330)');
  e = FU.editarArbol(e.arbol, 'quitar', 3);
  assert.equal(FU.arbolATexto(e.arbol), '100 + 220');
  e = FU.editarArbol(e.arbol, 'cambiar', 1, 47);
  assert.equal(FU.arbolATexto(e.arbol), '47 + 220');
  // el texto que escribe el armador se vuelve a leer igual
  assert.ok(Math.abs(FU.reqArbol(FU.leerMixto(FU.arbolATexto(e.arbol))) - 267) < 1e-9);
});

test('esquema del circuito', async () => {
  const { circuitoSVG } = await import('../circuito-svg.js');
  const svg = circuitoSVG(FU.leerMixto('100 + (220 // 330) + 1k'), { tipo: 'cc', texto: '12 V' });
  assert.match(svg, /<svg class="simb"/);
  assert.doesNotMatch(svg, /NaN|undefined/);
  assert.equal((svg.match(/<rect x="[\d.]+" y="[\d.]+" width="40" height="14"/g) || []).length, 4);
});

test('condensadores y bobinas en el armador', () => {
  const a = FU.leerMixto('10 + (22 // 33)');
  near(FU.reqArbol(a, 'C'), 1 / (1 / 10 + 1 / 55), 1e-9); // en paralelo se suman, en serie los inversos
  near(FU.reqArbol(a, 'L'), 10 + (22 * 33) / 55, 1e-9);
  const c = FU.resolverArbol(a, 12, 'C');
  near(c.ramas[0].Q, c.ramas[1].Q + c.ramas[2].Q, 1e-9); // la carga del condensador en serie llega a los del paralelo
  near(c.ramas[0].V + c.ramas[1].V, 12, 1e-9);
  near(c.Q, c.Req * 12, 1e-9);
  assert.deepEqual(FU.pasosReq(a, 'C').map((p) => [p.nombre, Math.round(p.v * 1000) / 1000]), [['Ca', 55], ['Cb', 8.462]]);
  const l = FU.resolverArbol(FU.leerMixto('100 + 100'), 220, 'L');
  near(l.XL, 2 * Math.PI * 50 * 0.2, 1e-9);
  near(l.ramas[0].V, 110, 1e-9);
});

test('red armada: nodos, Kirchhoff y Thévenin', () => {
  const red = [
    { tipo: 'V', a: 'A', b: 'tierra', valor: 12 }, { tipo: 'R', a: 'A', b: 'B', valor: 2 },
    { tipo: 'R', a: 'B', b: 'tierra', valor: 8 }, { tipo: 'R', a: 'B', b: 'C', valor: 4 }, { tipo: 'V', a: 'C', b: 'tierra', valor: 6 },
  ];
  const r = FU.resolverRed(red, { x: 'B', y: 'tierra' });
  const d = FU.dosFuentes({ V1: 12, V2: 6, R1: 2, R2: 4, R3: 8 });
  near(r.V.B, d.VA, 1e-9);
  near(r.ramas[2].I, d.I3, 1e-9);
  for (const n of r.lck) near(n.suma, 0, 1e-9);
  near(r.ramas.reduce((s, e) => s + (e.tipo === 'R' ? -e.P : e.P), 0), 0, 1e-9); // balance de potencias
  // Thévenin sin la carga = el de la fórmula
  const sin = FU.resolverRed(red.filter((_, i) => i !== 2), { x: 'B', y: 'tierra' });
  near(sin.thev.Vth, 10, 1e-9); near(sin.thev.Rth, 4 / 3, 1e-9);
  // Fuente de corriente: 2 A sobre 5 Ω → 10 V; Norton = 2 A
  const n = FU.resolverRed([{ tipo: 'I', a: 'A', b: 'tierra', valor: 2 }, { tipo: 'R', a: 'A', b: 'tierra', valor: 5 }], { x: 'A', y: 'tierra' });
  near(n.V.A, 10, 1e-9); near(n.thev.IN, 2, 1e-9);
  assert.ok(FU.resolverRed([{ tipo: 'R', a: 'A', b: 'B', valor: 5 }]).error); // sin referencia
  assert.ok(FU.resolverRed([{ tipo: 'V', a: 'A', b: 'tierra', valor: 5 }, { tipo: 'V', a: 'A', b: 'tierra', valor: 6 }]).error); // fuentes en paralelo
});
