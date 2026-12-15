import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MANUAL, GRUPOS_MANUAL, buscarManual, seccionAyuda, pantallasDe, normal } from '../manual.js';

const appSrc = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
// Ids de las secciones del inicio y de sus pantallas, leídos de SECCIONES_INICIO en app.js
const bloque = appSrc.slice(appSrc.indexOf('const SECCIONES_INICIO'), appSrc.indexOf('// Fin de SECCIONES_INICIO'));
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
  for (const s of MANUAL) for (const m of s.html.matchAll(/#\/ayuda\?s=([a-z0-9-]+)/g)) assert.ok(ids.has(m[1]), `${s.id} → ${m[1]}`);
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

test('funciones nuevas (1.31 a 1.34) tienen su parte en el manual', () => {
  const primero = (q) => buscarManual(q)[0]?.id;
  assert.equal(primero('thevenin'), 'circuitos');
  assert.equal(primero('superposicion'), 'circuitos');
  assert.equal(primero('dahlander'), 'motores');
  assert.equal(primero('placa de bornes'), 'motores');
  assert.equal(primero('arbol de tableros'), 'arbol-tableros');
  assert.equal(primero('orellana'), 'sev');
  for (const id of ['leyes', 'kirchhoff', 'serie-paralelo', 'joule', 'faraday']) assert.equal(seccionAyuda(id, 'calculadoras'), 'circuitos', id);
  assert.equal(seccionAyuda('caida', 'calculadoras'), 'calculadoras');
  assert.equal(seccionAyuda('motor-conexiones', 'motores'), 'motores');
});

test('los ejemplos numéricos del manual salen de las calculadoras de la app', async () => {
  const FU = await import('../fundamentos.js');
  const { PLACAS } = await import('../bornes.js');
  const txt = MANUAL.map((s) => s.html).join(' ');
  const c = (x, d) => x.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
  // Serie y paralelo: 100 + (220 // 330)
  const m = FU.resolverArbol(FU.leerMixto('100 + (220 // 330)'), 12, 'R');
  assert.equal(Math.round(m.Req), 232);
  assert.ok(txt.includes('132 Ω en el paralelo y 232 Ω en total'));
  // Dos fuentes y una carga
  const d = FU.dosFuentes({ V1: 12, R1: 2, V2: 6, R2: 4, R3: 8 });
  assert.ok(txt.includes(`nodo A queda en ${c(d.VA, 3)} V`));
  assert.ok(txt.includes(`la carga lleva ${c(d.I3, 3)} A`));
  assert.ok(d.P.V2 < 0 && txt.includes(`recibe ${c(-d.P.V2, 3)} W`));
  assert.ok(txt.includes(`${c(d.Vth, 0)} V con ${c(d.Rth, 3)} Ω`));
  // El circuito de ejemplo armado da lo mismo en el nodo B
  const red = [{ tipo: 'V', a: 'A', b: 'tierra', valor: 12 }, { tipo: 'R', a: 'A', b: 'B', valor: 2 }, { tipo: 'R', a: 'B', b: 'tierra', valor: 8 }, { tipo: 'R', a: 'B', b: 'C', valor: 4 }, { tipo: 'V', a: 'C', b: 'tierra', valor: 6 }];
  assert.ok(Math.abs(FU.resolverRed(red, { x: 'B', y: 'tierra' }).V.B - d.VA) < 1e-9);
  // Joule y Faraday
  const j = FU.joule({ modo: 'union', I: 20, Rm: 50, horas: 8, precio: 180 });
  assert.equal(j.P, 20); assert.equal(j.kWhMes, 4.8);
  assert.ok(txt.includes('disipa 20 W; con 8 horas de uso al día pierde 4,8 kWh al mes'));
  const f = FU.faraday({ modo: 'espiras', V: 220, f: 50, Acm2: 10, B: 1.2 });
  assert.ok(txt.includes(`dan ${f.N} espiras`));
  // Placas de bornes: puentes y bornes libres como los dibuja la app
  const e = (id) => PLACAS.flatMap((p) => p.esquemas).find((x) => x.id === id);
  assert.deepEqual(e('dpc-baja').libres, ['2U', '2V', '2W']);
  assert.deepEqual(e('dpc-alta').puentes.flat().filter((x, i, a) => a.indexOf(x) === i).sort(), ['1U', '1V', '1W']);
  assert.deepEqual(e('dpp-baja').puentes.flat().filter((x, i, a) => a.indexOf(x) === i).sort(), ['2U', '2V', '2W']);
  assert.deepEqual(e('dpp-alta').libres, ['1U', '1V', '1W']);
  assert.deepEqual(e('triangulo').puentes, [['W2', 'U1'], ['U2', 'V1'], ['V2', 'W1']]);
});

test('el manual cubre lo agregado de la 1.35 a la 1.48', () => {
  const primero = (q) => buscarManual(q)[0]?.id;
  assert.equal(primero('que hay de nuevo'), 'novedades');
  const cumpla = buscarManual('que hacer para que cumpla').slice(0, 2).map((r) => r.id);
  assert.ok(cumpla.includes('calculadoras') && !cumpla.includes('novedades'), cumpla.join());
  assert.equal(primero('energia de arco'), 'seguridad');
  assert.ok(buscarManual('bloqueo').some((r) => r.id === 'seguridad'));
  assert.ok(buscarManual('curva patron').some((r) => r.id === 'sev'));
  assert.ok(buscarManual('poder de corte').some((r) => r.id === 'memoria'));
  assert.ok(buscarManual('cubicacion').some((r) => r.id === 'memoria'));
  assert.ok(buscarManual('grafico del sondeo').some((r) => r.id === 'memoria'));
  assert.ok(buscarManual('reactancia').some((r) => r.id === 'memoria'));
  const pdf = MANUAL.find((s) => s.id === 'pdf').html;
  for (const t of ['SEV', 'bloqueo', 'diagnóstico']) assert.ok(pdf.includes(t), t);
  const resp = MANUAL.find((s) => s.id === 'respaldo').html;
  for (const t of ['permisos de trabajo', 'mantenciones', 'calendario']) assert.ok(resp.includes(t), t);
});

test('la sección de novedades enlaza a secciones que existen y nombra la versión actual', () => {
  const v = JSON.parse(fs.readFileSync(new URL('../version.json', import.meta.url), 'utf8')).version;
  const nov = MANUAL.find((s) => s.id === 'novedades');
  assert.ok(nov.titulo.includes(v.split('.').slice(0, 2).join('.')));
  assert.ok([...nov.html.matchAll(/#\/ayuda\?s=/g)].length >= 10);
});
