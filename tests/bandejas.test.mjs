import test from 'node:test';
import assert from 'node:assert/strict';
import * as BJ from '../bandejas.js';

test('lee cables por sección y por diámetro', () => {
  const { cables, errores } = BJ.leerCables('3x50; 2 Ø24; 1×25; abc', 'fuerza');
  assert.deepEqual(cables.map((c) => [c.n, c.S, c.D]), [[3, 50, 13.6], [2, null, 24], [1, 25, 10.9]]);
  assert.deepEqual(errores, ['abc']);
  assert.equal(BJ.leerCables('2x7', 'fuerza').errores.length, 1, 'sección que no está en la tabla');
});

test('bandeja: 40 % del área y bandeja sugerida', () => {
  const { cables } = BJ.leerCables('10x50');
  const r = BJ.canalizacion({ tipo: 'bandeja', ancho: 100, alto: 50, cables });
  const area = 10 * Math.PI * 6.8 ** 2;
  assert.ok(Math.abs(r.area - area) < 1e-9);
  assert.ok(Math.abs(r.pct - (area / 5000) * 100) < 1e-9);
  assert.equal(r.cumple, false);
  assert.ok(r.sugerida.ancho * r.sugerida.alto * 0.4 >= area);
});

test('escalerilla: capas y ancho', () => {
  const { cables } = BJ.leerCables('10x50');
  const r1 = BJ.canalizacion({ tipo: 'escalerilla', ancho: 200, cables });
  assert.equal(r1.capas, 1);
  const r2 = BJ.canalizacion({ tipo: 'escalerilla', ancho: 100, cables });
  assert.equal(r2.capas, 2);
  const r3 = BJ.canalizacion({ tipo: 'escalerilla', ancho: 50, cables });
  assert.equal(r3.cumple, false);
  assert.equal(r1.sugerida1, 150);
  assert.equal(r1.sugerida2, 100);
  assert.equal(r1.minSeccion, 4);
});
