import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../electrodos.js';

const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('una barra: Dwight coincide con ρ/L de la tabla 6.4 en una barra de 3 m', () => {
  const R = E.rBarra({ rho: 100, L: 3, a: 0.008 });
  cerca(R, 33.49, 0.01);
  cerca(R, 100 / 3, 0.5);
});

test('barras en paralelo: bajan la resistencia y rinden menos mientras más juntas', () => {
  const base = { forma: 'linea', rho: 100, L: 3, dBarra: 16 };
  const r2 = E.electrodo({ ...base, n: 2, s: 6 });
  const r4 = E.electrodo({ ...base, n: 4, s: 6 });
  const r4j = E.electrodo({ ...base, n: 4, s: 3 });
  assert.ok(r4.R < r2.R && r2.R < r2.R1);
  assert.ok(r4j.R > r4.R && r4j.eficiencia < r4.eficiencia);
  // Dos barras lejanas: R → R1 / 2
  cerca(E.electrodo({ ...base, n: 2, s: 500 }).R, r2.R1 / 2, 0.05);
  // Simetría: en un anillo todas las barras llevan la misma corriente
  const c = E.electrodo({ ...base, forma: 'circulo', n: 6, s: 6 });
  assert.ok(Math.max(...c.I) - Math.min(...c.I) < 1e-9);
  assert.equal(E.barrasParaLlegar({ ...base, s: 6 }, 10).n, 4);
});

test('conductores horizontales: más brazos, menos resistencia', () => {
  const d = { rho: 100, Lb: 10, dCond: 8, h: 0.6 };
  const R = Object.fromEntries(['recto', 'L', 'estrella3', 'cruz', 'anillo'].map((f) => [f, E.electrodo({ ...d, forma: f }).R]));
  assert.ok(R.cruz < R.estrella3 && R.estrella3 < R.L && R.L < R.recto);
  // Anillo de 10 m de diámetro, cerca de la malla equivalente de Laurent (ρ/4r ≈ 5 Ω)
  cerca(R.anillo, 6.44, 0.05);
  // Recto: parecido a Sunde ρ/(πL)·(ln(2L/√(2ah)) − 1)
  const sunde = (100 / (Math.PI * 10)) * (Math.log(20 / Math.sqrt(2 * 0.004 * 0.6)) - 1);
  assert.ok(Math.abs(R.recto - sunde) / sunde < 0.25);
});

test('suelo de capas', () => {
  const capas = E.leerCapas('300 2; 60 10; 1200');
  assert.deepEqual(capas, [{ rho: 300, h: 2 }, { rho: 60, h: 10 }, { rho: 1200 }]);
  assert.equal(E.leerCapas('300; 60'), null, 'falta un espesor');
  assert.equal(E.leerCapas('300 2; ∞')[1].rho, Infinity);
  // Barra de 3 m desde 0,6 m: 1,4 m en 300 y 1,6 m en 60 → 3 / (1,4/300 + 1,6/60)
  const b = E.rhoBarra({ capas, z0: 0.6, L: 3 });
  cerca(b.rho, 3 / (1.4 / 300 + 1.6 / 60), 1e-9);
  // Un suelo uniforme escrito como capas da lo mismo que la resistividad sola
  const u = E.electrodo({ forma: 'anillo', capas: E.leerCapas('100 5; 100'), Lb: 10, h: 0.6 });
  cerca(u.R, E.electrodo({ forma: 'anillo', rho: 100, Lb: 10, h: 0.6 }).R, 1e-6);
});
