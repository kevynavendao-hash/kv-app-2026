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

test('cortocircuito por barra IEC 60909: ip, Ik mínima y protecciones', () => {
  const d = structuredClone(T.EJEMPLO_ARBOL);
  Object.assign(d.nodos.find((n) => n.id === 'c1'), { In: 10, curva: 'C', icu: 6 });
  Object.assign(d.nodos.find((n) => n.id === 'c4'), { In: 16, curva: 'D', icu: 10 });
  const r = T.calcularArbol(d);
  const tg = r.res.tg;
  assert.ok(tg.ip > Math.SQRT2 * tg.Ik && tg.ip < 2 * Math.SQRT2 * tg.Ik, 'κ entre 1 y 2');
  for (const x of Object.values(r.res)) assert.ok(x.IkMin < x.Ik, 'la mínima es menor que la máxima');
  assert.equal(r.res.c1.prot.corteOk, false, '6 kA no corta 6,1 kA de la barra');
  assert.equal(r.res.c1.prot.magneticoOk, true);
  assert.equal(r.res.c4.prot.magneticoOk, false, 'curva D 16 A necesita 320 A');
  assert.deepEqual(r.protMal.sort(), ['c1', 'c4']);
  assert.equal(T.kappa(0, 1), 2);
});

test('unilineal desde el árbol: un recuadro por tablero y un círculo por circuito', async () => {
  const { unilinealArbol } = await import('../unilineal-arbol.js');
  const d = structuredClone(T.EJEMPLO_ARBOL);
  d.nodos.find((n) => n.id === 'c1').dif = 30;
  const svg = unilinealArbol(d, T.calcularArbol(d));
  assert.match(svg, /^<svg/);
  assert.equal((svg.match(/stroke-dasharray="12 3 2 3"/g) || []).length, 2);
  assert.equal((svg.match(/r="11" fill="none"/g) || []).length, 4);
  assert.match(svg, /30 mA/);
  assert.ok(!/undefined|NaN/.test(svg));
});
