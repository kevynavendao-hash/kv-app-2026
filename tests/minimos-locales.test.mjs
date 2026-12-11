import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularInstalacion, minimosRecinto, luxRecinto, estimarCentros, enchufesLocalComercial } from '../instalacion.js';
import { qhLux, qhRecintos } from '../que-hacer.js';

// Caso de un local comercial: sala de ventas 65 m², bodega 12 m² y baño 3 m²
const local = (rec) => ({ tipo: 'comercio', sistema: 'mono', canalizaciones: ['embutido'], largoAlimentador: 15, largoCircuito: 15, equipos: [], recintos: rec });
const kevyn = () => local([
  { tipo: 'local', area: 65, centros: 12, wCentro: 36 },
  { tipo: 'bodega', area: 12, centros: 2, wCentro: 36, enchufes: 1 },
  { tipo: 'bano', area: 3, centros: 1, wCentro: 10, enchufes: 0 },
]);

test('fuera de vivienda no hay cantidad mínima de centros: se pide un nivel de iluminación (RIC N°10, 5.3 y anexo 10.1)', () => {
  for (const tipo of ['local', 'bodega', 'bano']) assert.equal(minimosRecinto('comercio', { tipo, area: 10 }).centros, null);
  assert.equal(luxRecinto('comercio', 'local').Em, 300); // anexo 10.1, 4.1: área de ventas
  assert.equal(luxRecinto('comercio', 'bodega').Em, 100); // 1.4: almacenes
  assert.equal(luxRecinto('comercio', 'bano').Em, 200); // 1.2: cuartos de baño
  assert.match(luxRecinto('comercio', 'local').ref, /RIC N°10, 5\.3 y anexo 10\.1, 4\.1/);
  assert.equal(luxRecinto('oficina', 'oficina').Em, 500); // 3: escritura, lectura
  assert.equal(luxRecinto('reunion', 'sala'), null); // 5.2: comedor de restaurante sin valor fijo
  assert.equal(luxRecinto('vivienda', 'living'), null); // en vivienda manda 5.2.3
});

test('vivienda sigue con sus mínimos de centros y enchufes (RIC N°10, 5.2.3)', () => {
  const m = minimosRecinto('vivienda', { tipo: 'living', area: 18 });
  assert.deepEqual([m.centros, m.enchufes], [2, 3]);
  assert.equal(minimosRecinto('vivienda', { tipo: 'bano', area: 4 }).enchufes, null);
  assert.equal(minimosRecinto('vivienda', { tipo: 'bano', area: 4 }).centros, 1);
});

test('enchufes del local comercial: 1 por cada 15 m² o fracción del local completo, mínimo 3', () => {
  assert.equal(enchufesLocalComercial(20), 3);
  assert.equal(enchufesLocalComercial(45), 3);
  assert.equal(enchufesLocalComercial(75), 5);
  assert.equal(enchufesLocalComercial(80), 6);
});

test('caso del local: 6 enchufes para 80 m², la sala y la bodega llegan al nivel y el baño queda corto', () => {
  const r = calcularInstalacion(kevyn());
  assert.deepEqual(r.enchufesLocal, { area: 80, req: 6, tiene: 6, ok: true, ref: 'RIC N°10, 5.3' });
  const [sala, bodega, bano] = r.recintos;
  assert.equal(sala.nE, 5); // en blanco: 1 por cada 15 m² de la sala
  assert.ok(sala.lux.EmEst >= 300 && !sala.luxBajo);
  assert.ok(bodega.lux.EmEst >= 100 && !bodega.luxBajo);
  assert.ok(bano.luxBajo && bano.lux.EmEst < 200);
  assert.ok(r.recintos.every((x) => !x.bajoMin.length));
  const html = qhLux(r.recintos);
  assert.match(html, /Baño/);
  assert.match(html, /pide 200 lx/);
  assert.match(html, /3 luminarias de 10 W/);
});

test('sin centros indicados se estiman por lux en vez de quedar en 0', () => {
  const r = calcularInstalacion(local([{ tipo: 'local', area: 65 }, { tipo: 'bodega', area: 12 }]));
  const [sala, bodega] = r.recintos;
  assert.ok(sala.nC >= 10 && sala.centrosEstimados);
  assert.ok(bodega.nC >= 1);
  assert.ok(r.circuitos.some((c) => c.tipo === 'Iluminación'));
  assert.ok(r.avisos.some((a) => /no fija una cantidad de centros, sino 300 lx/.test(a)));
  // La potencia sigue los 100 W por centro cuando no se conoce (RIC N°10, 5.1.4.5)
  assert.equal(sala.wC, 100);
  assert.equal(estimarCentros('comercio', { tipo: 'local', area: 65 }).N, sala.nC);
});

test('local corto de enchufes: se completa en la sala en blanco, o se avisa si todo está indicado', () => {
  const r1 = calcularInstalacion(local([{ tipo: 'local', area: 20 }]));
  assert.equal(r1.recintos[0].nE, 3); // 20 m² sugiere 2, el local completo pide 3
  assert.ok(r1.enchufesLocal.ok);
  const r2 = calcularInstalacion(local([{ tipo: 'local', area: 50, enchufes: 2 }, { tipo: 'bodega', area: 30, enchufes: 0 }]));
  assert.equal(r2.enchufesLocal.req, 6);
  assert.equal(r2.enchufesLocal.ok, false);
  assert.ok(r2.avisos.some((a) => /necesita al menos 6/.test(a)));
  assert.match(qhRecintos(r2.recintos, (x) => x, r2.enchufesLocal), /Local completo<\/b>: agrega 4 enchufes/);
});
