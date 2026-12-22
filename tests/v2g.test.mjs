// Cargadores que inyectan a la red (V2G): RIC N°15 (2024), sección 17, y norma técnica de Netbilling.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as V from '../v2g.js';
import { AJUSTES_RI_MT } from '../declarar.js';
import { calcsV2G } from '../calcs-v2g.js';
import { seccionAyuda, buscarManual } from '../manual.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
const fmt = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (x) => { const n = parseFloat(String(x).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const [calc] = calcsV2G({ fmt, ref: (t) => t });
const valores = (raw) => Object.fromEntries(calc.fields.map((f) => [f.id, f.type === 'seg' ? raw[f.id] ?? f.def : num(raw[f.id] ?? f.def ?? '')]));
const html = (o) => calc.calc(valores({ ...calc.ejemplo, ...o }));
const texto = (o) => html(o).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ');

test('ajustes de la protección RI: los mismos de la app para el TE4 en media tensión', () => {
  assert.deepEqual(V.AJUSTES_MT.map((a) => a.t), AJUSTES_RI_MT.map(([t]) => t));
  V.AJUSTES_MT.forEach((a, i) => assert.equal(num(AJUSTES_RI_MT[i][1]), a.s, a.t));
  // Baja tensión (NT Netbilling, tabla 2): 0,8 · 1,1 · 1,15 Vn y 47,5 a 51,5 Hz
  assert.deepEqual(V.AJUSTES_BT.map((a) => a.k ?? a.hz), [0.8, 1.1, 1.15, 47.5, 51.5]);
});

test('lo que exige la sección 17 depende del empalme, del lugar del interruptor y del servicio', () => {
  const p = (o) => V.exigenciasV2G(o).map(([, n]) => n);
  assert.deepEqual(p(), ['16.4.10', '17.3', '17.5', '17.6', '17.7', '17.8']);
  assert.deepEqual(p({ red: 'MT', acopleAparte: true, publico: true }), ['16.4.10', '17.3', '17.5', '17.6', '17.7', '17.8', '17.9', '17.10', '18.3.1']);
  const t = V.exigenciasV2G({ red: 'MT', medidaBT: true }).find(([, n]) => n === '17.9')[0];
  assert.match(t, /no está obligada a medir en media tensión/);
  const e = V.exigenciasV2G().map(([x]) => x).join(' ');
  assert.match(e, /IEC 62909-2, la UL 9741 o una equivalente/); // las tres opciones del 16.4.10
  assert.match(e, /ROCOF, Vector Shift u otro método equivalente/); // 17.5
  assert.match(e, /2 segundos como máximo/);
});

test('capacidad instalada: la suma de todos los cargadores que inyectan y de la otra generación', () => {
  const uno = V.revisarV2G({ red: 'BT', sistema: 'mono', n: 1, kW: 7.4, empalmeKw: 9.2, pctTrafo: 12 });
  near(uno.eg, 7.4); assert.equal(uno.plan.caso, 1); assert.equal(uno.plan.dias, 5); assert.deepEqual(uno.fallas, []);
  // Dos cargadores en un empalme monofásico: 14,8 kW, sobre el límite de 10 kW y sobre el empalme
  const dos = V.revisarV2G({ red: 'BT', sistema: 'mono', n: 2, kW: 7.4, empalmeKw: 9.2 });
  near(dos.eg, 14.8); assert.deepEqual(dos.fallas, ['mono', 'empalme']); assert.equal(dos.plan.dias, 20);
  const tri = V.revisarV2G({ red: 'BT', sistema: 'tri', n: 2, kW: 11, otra: 5, empalmeKw: 40 });
  near(tri.eg, 27); assert.equal(tri.simetrico, true); assert.equal(tri.medidorSMMC, false); assert.deepEqual(tri.fallas, []);
  assert.equal(V.revisarV2G({ kW: 0 }), null);
});

test('límites: 10 kW justos no caben en monofásico y la inyección es menor que el empalme', () => {
  assert.deepEqual(V.revisarV2G({ red: 'BT', sistema: 'mono', n: 1, kW: 10, empalmeKw: 20 }).fallas, ['mono']);
  assert.deepEqual(V.revisarV2G({ red: 'BT', sistema: 'mono', n: 1, kW: 9.9, empalmeKw: 20 }).fallas, []);
  // Igual a la capacidad del empalme: solo la acepta el proceso expeditivo («menor o igual»)
  assert.deepEqual(V.revisarV2G({ red: 'BT', sistema: 'tri', n: 1, kW: 22, empalmeKw: 22 }).fallas, ['empalme']);
  assert.deepEqual(V.revisarV2G({ red: 'BT', sistema: 'mono', n: 1, kW: 8.8, empalmeKw: 8.8, pctTrafo: 10 }).fallas, []);
});

test('equipo limitador: baja la inyección, no la capacidad instalada', () => {
  const r = V.revisarV2G({ red: 'MT', n: 4, kW: 50, otra: 60, limite: 200, empalmeKw: 250 });
  near(r.eg, 260); near(r.iny, 200); assert.equal(r.limitado, true); assert.equal(r.medidorSMMC, true); assert.deepEqual(r.fallas, []);
  assert.equal(r.plan.dias, 20); // la capacidad instalada pasa la del empalme: no es el plazo de 5 ni de 10 días
  assert.equal(V.revisarV2G({ red: 'MT', n: 1, kW: 50, limite: 80 }).limitado, false); // un límite mayor no cambia nada
  assert.ok(V.revisarV2G({ red: 'MT', n: 8, kW: 50, empalmeKw: 1000 }).plan.avisos.some((a) => /300 kW/.test(a)));
});

test('ejemplo de la casa: 7,4 kW, 5 días hábiles y ajustes en volts', () => {
  const t = texto({});
  assert.match(t, /7,4 kW de capacidad instalada/);
  assert.match(t, /5 días hábiles, por el proceso expeditivo/);
  assert.match(t, /Caída de tensión V< 0,8 Vn 176 V/); assert.match(t, /V> 1,1 Vn 242 V/); assert.match(t, /V>> 1,15 Vn 253 V/);
  assert.match(t, /Instalador clase A o B/);
  assert.match(texto({ sistema: 'tri' }), /242 V \/ 418 V/); // 1,1 × 380 V entre fases
  assert.doesNotMatch(t, /NaN|undefined|Infinity/);
});

test('media tensión: la tabla sale en kV y agrega la medida en baja y el disparo transferido', () => {
  const t = texto({ red: 'MT', n: '4', kW: '50', otra: '60', empalmeKw: '250', medidaBT: 'si', acople: 'aparte', publico: 'si', limite: '200' });
  assert.match(t, /V < 0,5 Vn menos de 6,6 kV 0,16 s/); assert.match(t, /1,1 Vn < V < 1,2 Vn 14,52 a 15,84 kV 1 s/);
  assert.match(t, /\(17\.9\)/); assert.match(t, /\(17\.10\)/); assert.match(t, /\(18\.3\.1\)/);
  assert.match(t, /Inyección con el limitador 200 kW/);
  assert.doesNotMatch(t, /NaN|undefined|Infinity/);
});

test('sobre 300 kW el reglamento no alcanza: no da un plazo y lo dice', () => {
  const t = texto({ red: 'MT', n: '8', kW: '50', empalmeKw: '500' });
  assert.match(t, /sin plazo: pasa de 300 kW/); assert.match(t, /DS N°57\/2019 \(17\.1\), y ese reglamento es para clientes regulados con hasta 300 kW/);
  assert.doesNotMatch(t, /10 días hábiles si cabe|Habrá que manifestar/);
  assert.match(texto({ red: 'MT', n: '6', kW: '50', empalmeKw: '500' }), /10 días hábiles si cabe/); // 300 kW justos sí calzan
});

test('dice qué hacer si no cabe, y deja como pendiente lo que la norma no resuelve', () => {
  const t = texto({ n: '2' });
  assert.match(t, /empalme trifásico/); assert.match(t, /equipo limitador/);
  assert.match(t, /Por confirmar con la SEC \(OIRS\):.*no dicen cómo se combinan el TE6 y el TE4/);
  assert.match(t, /Criterio: el cargador se declara con el TE6 y la inyección con el TE4/);
  // La NT Netbilling no trae números de artículo en su texto: se cita por título, capítulo o tabla
  assert.doesNotMatch(t, /NT Netbilling, art/);
  assert.equal(calc.calc(valores({ ...calc.ejemplo, kW: '' })), null);
});

test('está registrada en la app, el inicio, los enlaces, el manual y el modo sin conexión', () => {
  const leer = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const app = leer('app.js');
  assert.match(app, /\.\.\.calcsV2G\(/); assert.match(app, /'ev-cargador', 'v2g', 'it-medico'/);
  assert.ok((app.match(/href="#\/v2g"/g) || []).length >= 2);
  assert.match(leer('guias-ui.js'), /href="#\/v2g"/);
  for (const f of ['v2g.js', 'calcs-v2g.js']) assert.ok(leer('sw.js').includes(`'./${f}'`), f);
  assert.equal(seccionAyuda('v2g', 'calculadoras'), 'v2g');
  assert.ok(buscarManual('v2g').some((s) => s.id === 'v2g'));
});
