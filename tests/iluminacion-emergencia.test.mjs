import assert from 'node:assert/strict';
import test from 'node:test';
import * as AE from '../iluminacion-emergencia.js';
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('iluminancia de un equipo lambertiano', () => {
  const I0 = AE.intensidad({ phi: 100 * Math.PI, fm: 1 }); // 100 cd
  near(I0, 100);
  near(AE.iluminancia({ x: 0, y: 0, lums: [[0, 0]], h: 2, I0 }), 100 / 4); // E = I0 / h²
  near(AE.iluminancia({ x: 2, y: 0, lums: [[0, 0]], h: 2, I0 }), (100 * 4) / 64); // cos³: I0 · h² / d⁴
});

test('vía de evacuación: 1 lux en el eje con equipos en los extremos', () => {
  const r = AE.viaEvacuacion({ L: 30, h: 2.5, phi: 200, fm: 0.8, E: 1 });
  assert.equal(r.n, 5); near(r.s, 7.5);
  assert.ok(r.Emin >= 1 && r.uniformidad <= 40);
  // con un equipo menos no alcanza
  const I0 = AE.intensidad({ phi: 200, fm: 0.8 });
  const lums = [0, 10, 20, 30].map((x) => [x, 0]);
  assert.ok(AE.iluminancia({ x: 5, y: 0, lums, h: 2.5, I0 }) < 1);
});

test('antipánico 0,5 lux sin la franja de 0,5 m y trabajo riesgoso 10 % con mínimo 15 lux', () => {
  const a = AE.alumbradoEmergencia({ zona: 'antipanico', L: 20, W: 12, phi: 200, h: 3 });
  assert.equal(a.E, 0.5); assert.ok(a.r.Emin >= 0.5 && a.r.n >= 1);
  const r = AE.alumbradoEmergencia({ zona: 'riesgo', L: 10, W: 8, phi: 1500, h: 3, En: 100 });
  assert.equal(r.E, 15); assert.ok(r.r.Emin >= 15 && r.r.uniformidad <= 10);
  assert.equal(AE.alumbradoEmergencia({ zona: 'riesgo', L: 10, W: 8, phi: 1500, h: 3, En: 400 }).E, 40);
});

test('autonomía, montaje, puntos 10.7 y señal de salida', () => {
  assert.equal(AE.alumbradoEmergencia({ recinto: 'pisos', zona: 'evacuacion', L: 10, phi: 200 }).autonomia, 2);
  assert.equal(AE.alumbradoEmergencia({ recinto: 'general', zona: 'evacuacion', L: 10, phi: 200 }).autonomia, 1);
  assert.equal(AE.alumbradoEmergencia({ zona: 'evacuacion', L: 10, phi: 200, h: 1.8 }).bajo2m, true);
  const p = AE.alumbradoEmergencia({ zona: 'evacuacion', L: 10, phi: 200, nExt: 2, nPuertas: 1, nTab: 1 });
  assert.equal(p.nPuntos, 4);
  assert.equal(AE.alumbradoEmergencia({ zona: 'evacuacion', L: 10, phi: 60, h: 3 }).cumplePuntos5, false);
  near(AE.distanciaSenal({ p: 0.15 }), 30); near(AE.distanciaSenal({ p: 0.15, interna: false }), 15);
});
