import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as MV from '../malla-vista.js';
import * as M from '../memoria.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} ± ${tol}`);

test('la geometría cuenta los mismos conductores y largo que la memoria', () => {
  const g = MV.geometriaMalla({ A: '20', B: '20', s: '5', he: '0,6' });
  assert.equal(g.xs.length, 5); assert.equal(g.ys.length, 5);
  assert.equal(g.L, M.largoMalla({ A: 20, B: 20, s: 5 }));
  assert.equal(g.dx, 5); assert.equal(g.ajustada, false);
  // Lado que no es múltiplo de la retícula: mismos conductores que largoMalla, repartidos parejo
  const h = MV.geometriaMalla({ A: 22, B: 10, s: 5 });
  assert.equal(h.L, M.largoMalla({ A: 22, B: 10, s: 5 }));
  assert.equal(h.xs[h.xs.length - 1], 22); assert.equal(h.ajustada, true);
  assert.equal(MV.geometriaMalla({ A: 0, B: 10, s: 5 }), null);
});

test('barras en el perímetro: primero las esquinas, luego repartidas sin repetir', () => {
  const g = MV.geometriaMalla({ A: 20, B: 10, s: 5, nB: 4, Lr: 3 });
  const esq = g.barras.map((b) => `${b.x},${b.y}`).sort();
  assert.deepEqual(esq, ['0,0', '0,10', '20,0', '20,10']);
  const h = MV.geometriaMalla({ A: 20, B: 10, s: 5, nB: 8, Lr: 3 });
  assert.equal(h.barras.length, 8);
  assert.equal(new Set(h.barras.map((b) => `${b.x},${b.y}`)).size, 8);
  for (const b of h.barras) assert.ok(b.x === 0 || b.x === 20 || b.y === 0 || b.y === 10);
  // Sin largo no hay barras
  assert.equal(MV.geometriaMalla({ A: 20, B: 10, s: 5, nB: 4, Lr: 0 }).barras.length, 0);
  // Repartidas dentro
  assert.equal(MV.geometriaMalla({ A: 20, B: 10, s: 5, nB: 5, Lr: 3, perimetro: false }).barras.length, 5);
});

test('planta y 3D: SVG con todas las líneas, cotas y barras', () => {
  const g = MV.geometriaMalla({ A: 20, B: 20, s: 5, nB: 4, Lr: 3 });
  const p = MV.aSVG(MV.escenaPlanta(g));
  assert.equal((p.match(/class="mv-malla"/g) || []).length, 10);
  assert.equal((p.match(/class="mv-barra"/g) || []).length, 4);
  assert.match(p, /A = 20 m/); assert.match(p, /B = 20 m/); assert.match(p, />5 m</);
  const v = MV.aSVG(MV.escena3D(g, { ...MV.CAMARA_INICIAL, giro: 70, alt: 50, zoom: 2 }));
  assert.equal((v.match(/class="mv-malla"/g) || []).length, 10);
  assert.equal((v.match(/<line[^>]*class="mv-barra"/g) || []).length, 4);
  assert.match(v, /h = 0,6 m/); assert.match(v, /barra 3 m/); assert.match(v, /Nivel de suelo/);
  assert.doesNotMatch(v, /NaN/); assert.doesNotMatch(p, /NaN/);
  // Vista desde arriba: la malla 3D se ve cuadrada
  const top = MV.escena3D(g, { giro: 0, alt: 90, zoom: 1, px: 0, py: 0 }).fig.filter((f) => f.c === 'malla');
  const ancho = Math.max(...top.map((f) => Math.max(f.x1, f.x2))) - Math.min(...top.map((f) => Math.min(f.x1, f.x2)));
  const alto = Math.max(...top.map((f) => Math.max(f.y1, f.y2))) - Math.min(...top.map((f) => Math.min(f.y1, f.y2)));
  near(ancho, alto, 1e-6);
});

test('mallas muy grandes se dibujan con menos líneas', () => {
  const g = MV.geometriaMalla({ A: 300, B: 300, s: 1 });
  const f = MV.escenaPlanta(g).fig.filter((x) => x.c === 'malla');
  assert.ok(f.length <= 2 * 121);
});

test('Schwarz con barras baja la resistencia y sin barras queda igual', () => {
  const base = { rho: 400, A: 70, B: 70, he: 0.5, Sc: 78.5, L: 1540 };
  const r0 = M.schwarz(base);
  const r = M.schwarz({ ...base, nB: 20, Lr: 7.5, dB: 0.02 });
  assert.equal(r0.R, r0.R1);
  near(r.R1, r0.R, 1e-12);
  assert.ok(r.R < r.R1 && r.R < r.R2);
  // (R1·R2 − Rm²) / (R1 + R2 − 2Rm) con los valores calculados a mano
  near(r.R2, 4.475, 0.01); near(r.Rm, 2.61, 0.01); near(r.R, 2.87, 0.01);
  // En la memoria: las barras entran solo si hay cantidad
  const t = { electrodo: 'malla', A: '20', B: '20', he: '0.6', ret: '5', rhoManual: '100', Sc: '25' };
  const sin = M.tierra(t); const con = M.tierra({ ...t, nB: '4', Lr: '3' });
  assert.equal(sin.sw.R2, undefined); assert.ok(con.sw.R < sin.sw.R); assert.equal(con.nB, 4);
});
