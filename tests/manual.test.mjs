import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MANUAL, GRUPOS_MANUAL, buscarManual, seccionAyuda, pantallasDe, normal } from '../manual.js';

const appSrc = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
// Ids de las secciones del inicio y de sus pantallas, leídos de SECCIONES_INICIO en app.js
const bloque = appSrc.slice(appSrc.indexOf('const SECCIONES_INICIO'), appSrc.indexOf('const ABIERTAS'));
const seccionesInicio = [...bloque.matchAll(/\{ id: '([a-z-]+)', titulo/g)].map((m) => m[1]);
const idsPantallas = [...bloque.matchAll(/ids: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]));

test('cada sección del manual tiene id único, título, ícono y texto', () => {
  const ids = MANUAL.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of MANUAL) { assert.ok(s.titulo && s.icon && s.html.length > 100, s.id); }
});

test('el índice incluye todas las secciones y solo secciones que existen', () => {
  const enIndice = GRUPOS_MANUAL.flatMap((g) => g.ids);
  assert.deepEqual([...enIndice].sort(), MANUAL.map((s) => s.id).sort());
});

test('los enlaces internos del manual apuntan a secciones que existen', () => {
  const ids = new Set(MANUAL.map((s) => s.id));
  for (const s of MANUAL) for (const m of s.html.matchAll(/#\/ayuda\?s=([a-z-]+)/g)) assert.ok(ids.has(m[1]), `${s.id} → ${m[1]}`);
});

test('cada sección del inicio tiene su parte en el manual', () => {
  assert.ok(seccionesInicio.length >= 8);
  const porRutas = new Set(MANUAL.flatMap((s) => s.rutas || []));
  for (const id of seccionesInicio) {
    const tramo = bloque.slice(bloque.indexOf(`{ id: '${id}'`)).split(/\n  \{ id: '/)[0];
    const ids = [...tramo.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]).filter((x) => x !== id);
    assert.ok(MANUAL.some((s) => s.inicio === id) || ids.every((x) => porRutas.has(x)), id);
  }
});

test('el botón ? de cada pantalla del inicio lleva a una sección que la explica', () => {
  assert.ok(idsPantallas.length > 50);
  const grupoDe = (id) => [...bloque.split(/\{ id: '/).slice(1)].find((b) => b.includes(`'${id}'`))?.split("'")[0] || '';
  for (const id of idsPantallas) {
    const sec = seccionAyuda(id, grupoDe(id));
    assert.notEqual(sec, 'primeros-pasos', `${id} no tiene ayuda`);
  }
});

test('ayuda contextual de pantallas sin tarjeta y subpantallas', () => {
  assert.equal(seccionAyuda(''), 'primeros-pasos');
  assert.equal(seccionAyuda('ajustes'), 'ajustes');
  assert.equal(seccionAyuda('respaldo'), 'respaldo');
  assert.equal(seccionAyuda('historial'), 'historial');
  assert.equal(seccionAyuda('cotizaciones/perfil'), 'ajustes');
  assert.equal(seccionAyuda('cotizaciones/abc123'), 'cotizaciones');
  assert.equal(seccionAyuda('compras/revisar'), 'compras');
  assert.equal(seccionAyuda('verificacion/xyz'), 'informes');
  assert.equal(seccionAyuda('caida', 'calculadoras'), 'calculadoras');
  assert.equal(seccionAyuda('plc', 'automatizacion'), 'automatizacion');
  assert.equal(seccionAyuda('no-existe'), 'primeros-pasos');
});

test('el buscador encuentra los flujos principales, sin importar tildes', () => {
  const primero = (q) => buscarManual(q)[0]?.id;
  assert.equal(primero('respaldo'), 'respaldo');
  assert.equal(primero('escanear factura'), 'compras');
  assert.equal(primero('cotizacion'), 'cotizaciones');
  assert.equal(primero('bodega'), 'bodega');
  assert.equal(primero('memoria de calculo'), 'memoria');
  assert.ok(buscarManual('PDF').some((r) => r.id === 'pdf'));
  assert.deepEqual(buscarManual('zzzxxyy'), []);
  assert.deepEqual(buscarManual(' '), []);
  assert.equal(normal('Cotización  RÁPIDA'), 'cotizacion rapida');
});

test('las listas de pantallas se arman con los títulos de la app y entran en la búsqueda', () => {
  const grupos = [{ id: 'automatizacion', titulo: 'x', grupos: [{ titulo: 'PLC', ids: ['plc', 'nueva-pantalla'] }] }];
  const pantallas = new Map([['plc', { titulo: 'Sistemas PLC', sub: 'Ladder' }], ['nueva-pantalla', { titulo: 'Símbolos eléctricos', sub: 'Dibujos IEC' }]]);
  const b = pantallasDe('automatizacion', grupos, pantallas);
  assert.equal(b[0].items.length, 2);
  assert.equal(buscarManual('simbolos electricos', grupos, pantallas)[0].id, 'automatizacion');
});

test('el manual queda guardado para usarse sin internet', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("'./manual.js'"));
  assert.ok(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes('id="ayuda"'));
});
