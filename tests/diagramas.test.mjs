import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as DG from '../diagramas.js';
import { calcsElectrodos } from '../calcs-electrodos.js';
import { calcularPartida } from '../partidas.js';

// Regla del proyecto (CLAUDE.md): cada nota de un diagrama cita pliego y punto o va marcada como
// Analogía, Criterio o En la app.
const notas = (html) => [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
const citaOEtiqueta = (li) => /\d+\.\d+|anexo \d|tabla \d|130\.\d/.test(li) || /zs-tag (ana|cri|app)/.test(li);
const revisarNotas = (html, nombre) => {
  const ls = notas(html);
  assert.ok(ls.length > 0, `${nombre}: sin notas`);
  for (const li of ls) assert.ok(citaOEtiqueta(li), `${nombre}: nota sin cita ni etiqueta: ${li.slice(0, 90)}`);
};

test('zanja: 0,45 m peatonal y 0,80 m vehicular hasta la parte superior del ducto (RIC N°04, 7.9.7.2)', () => {
  assert.match(DG.svgZanja({ transito: 'peatonal', dMm: 32 }), /0,45 m mín\./);
  assert.match(DG.svgZanja({ transito: 'vehicular', dMm: 63 }), /0,8 m mín\./);
  assert.match(DG.svgZanja({ transito: 'directo' }), /1 m mín\..*20 a 30 cm|20 a 30 cm[\s\S]*1 m mín\./);
  const html = DG.diagramaZanja({ transito: 'peatonal', dMm: 32 });
  for (const p of ['7.9.7.2', '7.9.7.12', '7.9.7.3', '7.9.7.1', '7.9.9.1', '7.9.9.2', '7.9.9.4', '7.9.7.8', '7.9.7.9', '7.9.7.10']) assert.ok(html.includes(p), p);
  assert.match(html, /0,30 m/); assert.match(html, /mortero coloreado 0,10 m/); assert.match(html, /cinta de peligro eléctrico/);
  revisarNotas(html, 'zanja');
  revisarNotas(DG.diagramaZanja({ transito: 'directo' }), 'zanja directa');
  assert.match(DG.diagramaZanja({ transito: 'directo' }), /7\.9\.3\.1 c\)/);
});

test('corte del ducto: los conductores quedan dentro y sin traslaparse', () => {
  const D = 20 * 0.82; const ds = [3.7, 3.7, 3.7, 3.7, 3.7, 3.7, 3, 3, 3];
  const { puestos, fuera } = DG.acomodarConductores(D, ds);
  assert.equal(fuera, 0); assert.equal(puestos.length, ds.length);
  for (const p of puestos) assert.ok(Math.hypot(p.x, p.y) <= D / 2 - p.r + 1e-6);
  for (let i = 0; i < puestos.length; i++) for (let j = i + 1; j < puestos.length; j++) {
    const a = puestos[i]; const b = puestos[j];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 1e-6);
  }
  // si no caben, lo dice
  assert.ok(DG.acomodarConductores(10, [6, 6, 6]).fuera > 0);
  assert.match(DG.svgCorteDucto({ Dint: 16, conductores: [{ cantidad: 3, diametro: 3.7 }], pct: 16, limite: 33 }), /límite 33 %/);
  assert.equal(DG.svgCorteDucto({ Dint: 0, conductores: [] }), '');
});

test('TN-S: unión N–PE en el tablero principal, bajadas independientes y diferencial aguas abajo (RIC N°05, 6.4.3 y 8.7.6.6)', () => {
  const tns = DG.diagramaEsquemaTierra({ esquema: 'tns' });
  assert.match(tns, /unión N–PE/); assert.match(tns, /bajadas independientes/); assert.match(tns, /30 mA máx/);
  for (const p of ['6.4.3', '8.7.6.6', '6.4.2', '8.7.6.3', '5.2 f']) assert.ok(tns.includes(p), p);
  revisarNotas(tns, 'TN-S');
  const tt = DG.diagramaEsquemaTierra({ esquema: 'tt' });
  assert.match(tt, /RA/); assert.doesNotMatch(tt, /unión N–PE/);
  for (const p of ['6.5.1', '6.5.2', '8.7.7.3', '8.7.7.4', '8.7.7.1']) assert.ok(tt.includes(p), p);
  revisarNotas(tt, 'TT');
});

test('electrodo: barras separadas como mínimo 2 × L, camarilla y unión de 16 mm² (RIC N°06, 8.3.2 y 5.15)', () => {
  assert.match(DG.svgCorteElectrodo({ forma: 'linea', n: 3, L: 3, s: 3, h: 0.6 }), /Muy juntas/);
  assert.doesNotMatch(DG.svgCorteElectrodo({ forma: 'linea', n: 3, L: 3, s: 6, h: 0.6 }), /Muy juntas/);
  const html = DG.diagramaElectrodo({ forma: 'linea', n: 2, L: 3, s: 6, h: 0.6 });
  assert.match(html, /8\.3\.2/); assert.match(html, /5\.15/); assert.match(html, /16 mm²/); assert.match(html, /160 mm/);
  revisarNotas(html, 'electrodo');
  // conductor horizontal: entre 0,5 y 1,0 m según la figura del anexo 6.2
  assert.match(DG.svgCorteElectrodo({ forma: 'cruz', h: 0.6 }), /cumple/);
  assert.match(DG.svgCorteElectrodo({ forma: 'cruz', h: 0.3 }), /fuera de 0,5 a 1,0 m/);
  const cond = DG.diagramaElectrodo({ forma: 'cruz', h: 0.6 });
  assert.match(cond, /anexo 6\.2/); revisarNotas(cond, 'conductor');
});

test('calculadora de electrodos: «Muy juntas» si la separación es menor que el doble del largo (RIC N°06, 8.3.2)', () => {
  const [calc] = calcsElectrodos({ fmt: (x) => String(x), ok: (c, a = 'Cumple', b = 'No cumple') => (c ? a : b), ref: (x) => x });
  const base = { forma: 'linea', suelo: 'uniforme', rho: 100, n: 3, L: 3, dBarra: 16, h: 0.6 };
  assert.match(calc.calc({ ...base, s: 4 }), /Muy juntas/); // antes pasaba con s ≥ L
  assert.doesNotMatch(calc.calc({ ...base, s: 6 }), /Muy juntas/);
  assert.match(calc.calc({ ...base, s: 6 }), /Corte lateral/);
});

test('empalme: semicírculo de 15 m, cajas entre 0,80 y 2,10 m y 1,10 m libres (RIC N°01)', () => {
  const html = DG.diagramaEmpalme();
  for (const p of ['7.2', '7.3', 'anexo 1.1', '7.8.4', '7.9.1', 'anexo 1.2', '7.8.8', '7.15', '7.23']) assert.ok(html.includes(p), p);
  assert.match(html, /15 m/); assert.match(html, /0,80 m mín\./); assert.match(html, /2,10 m máx\./); assert.match(html, /1,10 m libres/); assert.match(html, /1,50 m mín\./);
  revisarNotas(html, 'empalme');
});

test('distancias de aproximación: límites de la tabla 130.4(E)(a) dibujados (NFPA 70E)', () => {
  const html = DG.diagramaDistancias({ fijo: 1.0, restringido: 0.3, movil: 3.0 });
  assert.match(html, /limitado 1 m/); assert.match(html, /restringido 0,3 m/); assert.match(html, /3 m/);
  revisarNotas(html, 'distancias');
  assert.match(DG.svgDistancias({ fijo: 1.0, restringido: 0, evitarContacto: true }), /evitar contacto/);
  assert.equal(DG.diagramaDistancias({ noEspecificado: true }), '');
});

test('partida de zanja entrega los datos del dibujo', () => {
  const r = calcularPartida('zanja', { largo: '30', zona: 'vehicular', n: '2', W: '50' });
  assert.equal(r.diagrama.tipo, 'zanja'); assert.equal(r.diagrama.transito, 'vehicular'); assert.ok(r.diagrama.dMm >= 25);
});

test('los diagramas funcionan sin conexión y están conectados a sus pantallas', () => {
  assert.match(fs.readFileSync('sw.js', 'utf8'), /'\.\/diagramas\.js'/);
  assert.match(fs.readFileSync('app.js', 'utf8'), /DG\.diagramaZanja/);
  assert.match(fs.readFileSync('app.js', 'utf8'), /DG\.diagramaEsquemaTierra\(\{ esquema: 'tt' \}\)/);
  assert.match(fs.readFileSync('guias-ui.js', 'utf8'), /diagramaEmpalme\(\)/);
  assert.match(fs.readFileSync('seguridad-ui.js', 'utf8'), /diagramaDistancias\(l\)/);
  assert.match(fs.readFileSync('partidas-ui.js', 'utf8'), /diagramaZanja\(r\.diagrama\)/);
});
