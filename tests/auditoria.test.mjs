import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularInstalacion, minimosRecinto } from '../instalacion.js';
import { dimensionarConductor } from '../calc.js';
import { difsMinimos } from '../partidas.js';
import { diferencialRecarga } from '../ev.js';

const casa = (recintos) => calcularInstalacion({ tipo: 'vivienda', sistema: 'mono', recintos, equipos: [], largoAlimentador: 20, canalizaciones: ['embutido'] });

test('vivienda con 3 circuitos: ningún diferencial cubre toda la instalación (RIC N°10, 5.1.3.7)', () => {
  const r = casa([{ tipo: 'living', area: 12 }, { tipo: 'dormitorio', area: 9 }, { tipo: 'cocina', area: 6 }]);
  assert.equal(r.circuitos.length, 3);
  assert.ok(r.diferenciales.length >= 2);
  for (const d of r.diferenciales) assert.ok(d.circuitos.length < r.circuitos.length && d.circuitos.length <= 3);
});

test('diferenciales mínimos en partidas', () => {
  assert.deepEqual([1, 2, 3, 4, 6, 7].map(difsMinimos), [1, 2, 2, 2, 2, 3]);
});

test('sala de clases: mínimo 3 enchufes triples (RIC N°11, 4.3.3) y diferencial propio por circuito de enchufes (4.3.5)', () => {
  assert.equal(minimosRecinto('reunion', { tipo: 'aula', area: 60 }).enchufes, 3);
  const r = calcularInstalacion({ tipo: 'reunion', sistema: 'mono', recintos: [{ tipo: 'aula', area: 50 }, { tipo: 'aula', area: 50 }, { tipo: 'pasillo', area: 20, centros: 4 }], equipos: [], largoAlimentador: 20, canalizaciones: ['embutido'] });
  for (const d of r.diferenciales) if (d.circuitos.some((c) => c.partes.some((x) => x.clase === 'ench'))) assert.equal(d.circuitos.length, 1);
});

test('oficina: el baño no lleva enchufes por perímetro', () => {
  assert.equal(minimosRecinto('oficina', { tipo: 'bano', area: 4 }).enchufes, null); // el RIC no fija enchufes para el baño
  assert.equal(minimosRecinto('oficina', { tipo: 'oficina', area: 20 }).enchufes, Math.ceil((4 * Math.sqrt(20)) / 6));
});

test('circuito de enchufes: sección mínima 2,5 mm² (RIC N°04, 5.4)', () => {
  const p = { sistema: 'mono', I: 5, V: 220, L: 5, fp: 1, pctMax: 3, tipo: 70, metodo: 'B1', temp: 30, nConductores: 2, rho: 0.018 };
  assert.equal(dimensionarConductor({ ...p, uso: 'circuito' }).S, 1.5);
  assert.equal(dimensionarConductor({ ...p, uso: 'enchufes' }).S, 2.5);
});

test('cargador modo 4 sobre 100 kW: 300 mA es lo máximo permitido', () => {
  assert.match(diferencialRecarga({ modo: 4, Ptotal: 150 }).txt, /hasta 300 mA/);
});
