import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as INI from '../inicio.js';
import { seccionAyuda } from '../manual.js';
import { CLAVES } from '../respaldo.js';

const raiz = new URL('..', import.meta.url);
const appSrc = fs.readFileSync(new URL('app.js', raiz), 'utf8');
// SECCIONES_INICIO de app.js, leído como datos (sin cargar la app, que necesita el navegador)
const bloque = appSrc.slice(appSrc.indexOf('const SECCIONES_INICIO = '), appSrc.indexOf('// Fin de SECCIONES_INICIO'));
const SECCIONES = new Function(`${bloque}; return SECCIONES_INICIO;`)();

const memoria = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('cada sección de la app está en una sola pestaña y cada pestaña tiene contenido', () => {
  const enPestanas = INI.PESTANAS.flatMap((p) => p.secciones);
  assert.equal(new Set(enPestanas).size, enPestanas.length, 'sección repetida en dos pestañas');
  assert.deepEqual([...enPestanas].sort(), SECCIONES.map((s) => s.id).sort());
  for (const p of INI.PESTANAS.filter((x) => x.id !== 'inicio')) assert.ok(p.secciones.length, p.id);
  assert.equal(INI.PESTANAS.length, 5);
});

test('ninguna pantalla se repite entre secciones y las tablas rápidas quedan en Norma', () => {
  const ids = SECCIONES.flatMap(INI.idsDe);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length > 100, `solo ${ids.length} pantallas`);
  for (const id of ['ip', 'colores', 'awg', 'tuberias']) assert.equal(INI.pestanaDePantalla(id, SECCIONES).id, 'norma', id);
  assert.equal(INI.pestanaDePantalla('caida', SECCIONES).id, 'calcular');
  assert.equal(INI.pestanaDePantalla('zonas', SECCIONES).id, 'terreno');
  assert.equal(INI.pestanaDePantalla('bodega', SECCIONES).id, 'negocio');
  assert.equal(INI.pestanaDePantalla('no-existe', SECCIONES), null);
});

test('rutas de las pestañas: no chocan con pantallas y el botón ? lleva a su parte del manual', () => {
  const ids = new Set(SECCIONES.flatMap(INI.idsDe));
  for (const p of INI.PESTANAS) assert.ok(!ids.has(p.ruta), p.ruta);
  assert.equal(INI.pestanaDeRuta('').id, 'inicio');
  assert.equal(INI.pestanaDeRuta('calcular').id, 'calcular');
  assert.equal(INI.pestanaDeRuta('caida'), null);
  assert.equal(seccionAyuda(''), 'primeros-pasos');
  assert.equal(seccionAyuda('calcular'), 'calculadoras');
  assert.equal(seccionAyuda('terreno'), 'terreno');
  assert.equal(seccionAyuda('norma'), 'normativa');
  assert.equal(seccionAyuda('negocio'), 'negocio');
  assert.equal(seccionAyuda('ip', 'normativa'), 'normativa');
});

test('Calcular: un filtro por grupo de calculadoras y uno por cada otra sección', () => {
  const calc = INI.pestanaDeRuta('calcular');
  const chips = INI.chipsDe(calc, SECCIONES);
  const txt = chips.map((c) => c.txt);
  assert.deepEqual(txt, ['Proyectar', 'Básicos', 'Conductores', 'Protecciones', 'Calidad', 'Tierra', 'Respaldo', 'Otras', 'Solar', 'Motores', 'Automatización']);
  const tierra = INI.bloquesDe(calc, SECCIONES).filter((b) => b.chip === chips.find((c) => c.txt === 'Tierra').id);
  assert.deepEqual(tierra.flatMap((b) => b.ids), ['tierra', 'electrodos', 'sev', 'paso-contacto']);
  // Automatización tiene tres grupos pero un solo filtro
  assert.equal(INI.bloquesDe(calc, SECCIONES).filter((b) => b.chip === 'automatizacion').length, 3);
  assert.equal(INI.sinEmoji('⚙️ Motores y transformadores'), 'Motores y transformadores');
  assert.equal(INI.sinEmoji('Básicos'), 'Básicos');
});

test('filtro por nombre: sin tildes, todas las palabras y también en la descripción', () => {
  const p = { titulo: 'Caída de tensión', sub: 'RIC N°03 · 3% y 5%' };
  assert.ok(INI.calzaFiltro(p, 'caida'));
  assert.ok(INI.calzaFiltro(p, 'CAÍDA tension'));
  assert.ok(INI.calzaFiltro(p, 'ric n°03'));
  assert.ok(!INI.calzaFiltro(p, 'caida motor'));
  assert.ok(INI.calzaFiltro(p, '  '));
  assert.ok(INI.calzaFiltro({ titulo: 'Bodega', sub: '<span class="warn">⚠️ 2 materiales</span>' }, 'materiales'));
});

test('favoritos: parte con los de defecto, se agregan, se quitan y se guardan', () => {
  const st = memoria();
  let d = INI.leerInicio(st);
  assert.deepEqual(d.fav, INI.FAV_DEFECTO);
  d = INI.alternarFavorito(d, 'motor');
  assert.ok(INI.esFavorito(d, 'motor'));
  d = INI.alternarFavorito(d, 'caida');
  assert.ok(!INI.esFavorito(d, 'caida'));
  INI.guardarInicio(st, d);
  assert.deepEqual(INI.leerInicio(st).fav, ['conductor', 'proteccion', 'tierra', 'motor']);
  // Sin favoritos queda vacío (no vuelven los de defecto)
  INI.guardarInicio(st, { ...d, fav: [] });
  assert.deepEqual(INI.leerInicio(st).fav, []);
});

test('recientes: lo último primero, sin repetir y con máximo', () => {
  let d = INI.leerInicio(memoria());
  for (const id of ['a', 'b', 'c', 'a']) d = INI.anotarReciente(d, id);
  assert.deepEqual(d.rec, ['a', 'c', 'b']);
  for (let i = 0; i < 20; i++) d = INI.anotarReciente(d, `x${i}`);
  assert.equal(d.rec.length, INI.MAX_RECIENTES);
  assert.equal(d.rec[0], 'x19');
});

test('datos dañados no rompen el inicio y entran en el respaldo', () => {
  const st = memoria();
  st.setItem(INI.CLAVE_INICIO, '{no es json');
  assert.deepEqual(INI.leerInicio(st), { fav: INI.FAV_DEFECTO, rec: [], chip: '' });
  st.setItem(INI.CLAVE_INICIO, JSON.stringify({ fav: ['caida', 3], rec: 'x', chip: 7 }));
  assert.deepEqual(INI.leerInicio(st), { fav: ['caida'], rec: [], chip: '' });
  assert.ok(CLAVES[INI.CLAVE_INICIO]);
});

test('la barra de arriba tiene la estrella de favoritos, ya no el botón de historial, y la app nueva está en la caché', () => {
  const html = fs.readFileSync(new URL('index.html', raiz), 'utf8');
  assert.match(html, /id="fav"/);
  assert.doesNotMatch(html, /id="hist"/);
  assert.match(fs.readFileSync(new URL('sw.js', raiz), 'utf8'), /'\.\/inicio\.js'/);
  assert.match(appSrc, /href="#\/historial"/);
});
