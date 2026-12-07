import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../tableros.js';
import { caidaTension, RHO_CAIDA_CU } from '../calc.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('árbol de tableros: demanda, caída acumulada y cortocircuito', () => {
  const r = T.calcularArbol(T.EJEMPLO_ARBOL);
  const st1 = r.res.st1; const tg = r.res.tg;
  // demanda del subtablero: (5,5 + 3) × 0,8 kW; la del general suma sus circuitos y el subtablero
  near(st1.P, 8.5 * 0.8);
  near(tg.P, 1.2 + 2.5 + 6.8);
  // la caída de un circuito se suma a la de los tramos anteriores
  near(r.res.c4.total, tg.caida + st1.caida + r.res.c4.caida);
  const c = caidaTension({ sistema: 'mono', V: 380 / Math.sqrt(3), I: r.res.c4.I, L: 20, S: 2.5, fp: r.res.c4.fp, rho: RHO_CAIDA_CU, X: 0.08 });
  near(r.res.c4.caida, c.pct);
  // el cortocircuito baja a medida que se aleja del empalme y nunca supera el del empalme
  assert.ok(tg.Ik < 10 * 1.05 && st1.Ik < tg.Ik);
  assert.equal(tg.icu, 10);
  assert.equal(r.peor.id, 'c4');
  assert.deepEqual(r.fallas, []);
});

test('árbol de tableros: límites y edición', () => {
  const d = structuredClone(T.EJEMPLO_ARBOL);
  Object.assign(d.nodos.find((n) => n.id === 'st1'), { S: 1.5, L: 120 }); // subalimentador largo y delgado
  const r = T.calcularArbol(d);
  assert.ok(r.fallas.includes('st1'));
  assert.ok(!r.res.st1.ok && r.res.st1.limite === 3 && r.res.c4.limite === 5);
  const menos = T.quitarNodo(d.nodos, 'st1');
  assert.deepEqual(menos.map((n) => n.id), ['tg', 'c1', 'c2']);
  assert.equal(T.nuevoId(d.nodos, 'c'), 'c5');
  assert.deepEqual(T.ordenArbol(d.nodos).map((n) => n.id), ['tg', 'c1', 'c2', 'st1', 'c3', 'c4']);
});
