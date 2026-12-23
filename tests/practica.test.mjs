// Modo práctica: niveles, revisión de las respuestas, dibujos, avance y pantalla.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../practica-motor.js';
import * as D from '../practica-dibujos.js';
import { HILOS } from '../esquemas-svg.js';
import { RUTAS, rutaPorId, nivelPorId } from '../practica.js';
import { ESCENAS, escena } from '../practica-escenas.js';
import * as V1 from '../practica-vivienda-1.js';
import * as V2 from '../practica-vivienda-2.js';
import * as I1 from '../practica-instrumentacion-1.js';
import * as I2 from '../practica-instrumentacion-2.js';
import * as MI1 from '../practica-mineria-1.js';
import * as MI2 from '../practica-mineria-2.js';
import * as G1 from '../practica-generacion-1.js';
import * as G2 from '../practica-generacion-2.js';
import { ZONAS } from '../zonas.js';
import { ESQUEMAS } from '../esquemas.js';
import { CLAVES as CLAVES_RESPALDO } from '../respaldo.js';
import { MANUAL, seccionAyuda } from '../manual.js';

const RAIZ = new URL('../', import.meta.url);
const leer = (f) => fs.readFileSync(new URL(f, RAIZ), 'utf8');
const niveles = RUTAS.flatMap((r) => r.niveles);
const etapas = niveles.flatMap((n) => n.etapas.map((et, i) => [`${n.id}.${i + 1}`, et]));
const etapa = (id) => etapas.find(([x]) => x === id)[1];
const c = (a, b, k) => ({ a, b, k });
const mal = (id, r) => etapa(id).revisar(r).filter((p) => !p.ok && !p.aviso).map((p) => p.titulo);
const avisos = (id, r) => etapa(id).revisar(r).filter((p) => !p.ok && p.aviso).map((p) => p.titulo);

const CITA = /(?:RIC N°\d\d|RGR N°\d\d\/\d{4}), (?:tabla )?\d/;
const ETIQUETA = /^(?:Criterio|Analogía|En la app): /;
const CAMPOS = { montar: ['huecos'], ubicar: ['piezas', 'lugares'], cablear: ['bornes', 'hilos'], ajustar: ['controles', 'inicial'], ordenar: ['tarjetas'], medir: ['puntos', 'ops', 'leer'], maniobrar: ['mandos', 'estado'] };

test('Hay cuatro rutas de 10 niveles y cada nivel está completo', () => {
  assert.deepEqual(RUTAS.map((r) => [r.id, r.niveles.length]), [['vivienda', 10], ['instrumentacion', 10], ['mineria', 10], ['generacion', 10]]);
  assert.equal(new Set(niveles.map((n) => n.id)).size, 40);
  assert.equal(new Set(niveles.map((n) => n.titulo)).size, 40);
  for (const n of niveles) {
    for (const k of ['titulo', 'sub', 'pieza', 'orden']) assert.ok(n[k], `${n.id}: falta ${k}`);
    assert.ok(n.datos.length >= 2 && n.datos.every((d) => d.length === 2), n.id);
    assert.ok(n.etapas.length >= 1 && n.etapas.length <= 3, n.id);
    assert.equal(nivelPorId(n.id).nivel, n);
  }
  for (const [id, et] of etapas) {
    for (const k of ['titulo', 'pide', 'boton', 'logro', 'dibujo', 'solucion', 'revisar', ...CAMPOS[et.tipo]]) assert.ok(et[k], `${id}: falta ${k}`);
    assert.ok(et.pistas.length >= 2, `${id}: pocas pistas`);
  }
  assert.equal(new Set(etapas.map(([, et]) => et.tipo)).size, 7, 'hay un tipo de etapa sin usar');
  assert.equal(nivelPorId('v11'), null); assert.equal(rutaPorId('taller'), null);
});

test('Lo que deja cada nivel cita pliego y punto, lleva etiqueta o dice que el RIC no lo trata', () => {
  for (const n of niveles) {
    assert.ok(n.aprendiste.length >= 3, n.id);
    const fuera = n.aprendiste.some((t) => /^El RIC no trata /.test(t));
    for (const t of n.aprendiste) assert.ok(CITA.test(t) || ETIQUETA.test(t) || fuera, `${n.id}: «${t}»`);
  }
});

// ---------- Respuestas ----------
const producto = (xs) => xs.reduce((a, b) => a.flatMap((x) => b.map((y) => [...x, y])), [[]]);
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
// Todas las respuestas posibles de una etapa. En las maniobras, las secuencias de hasta cinco pasos, sin los movimientos que
// la propia etapa impide. En los cableados, la solución con un cambio: un cable menos, uno movido, uno
// de otro color o uno de más.
function respuestas(et) {
  const obj = (xs, valores) => producto(xs.map(valores)).map((v) => Object.fromEntries(xs.map((x, i) => [x.id, v[i]])));
  if (et.tipo === 'montar') return obj(et.huecos, (h) => h.ops.map((o) => o.id));
  if (et.tipo === 'ubicar') return obj(et.piezas, () => et.lugares.map((l) => l.id)).filter((r) => !et.cabe || et.lugares.every((l) => Object.values(r).filter((x) => x === l.id).length <= et.cabe));
  if (et.tipo === 'ajustar') return obj(et.controles, (x) => (x.t === 'lista' ? x.ops.map(([v]) => v) : Array.from({ length: Math.round((x.max - x.min) / x.paso) + 1 }, (_, i) => Math.round((x.min + i * x.paso) * 10) / 10)));
  if (et.tipo === 'ordenar') return perms(et.tarjetas.map((t) => t.id));
  if (et.tipo === 'medir') return et.ops.flatMap((o) => (et.modos || [[]]).map(([modo]) => ({ dx: o.id, ...(modo ? { modo } : {}) })));
  if (et.tipo === 'maniobrar') { let xs = [[]]; return [1, 2, 3, 4, 5].flatMap(() => { xs = xs.flatMap((x) => et.mandos.filter((m) => !et.impide?.(x, m.id)).map((m) => [...x, m.id])); return xs; }); }
  const s = et.solucion; const bs = Object.keys(et.bornes); const out = [s];
  s.forEach((x, i) => {
    const resto = s.filter((_, j) => j !== i); out.push(resto);
    for (const k of et.hilos) out.push([...resto, { ...x, k }]);
    for (const b of bs) { if (b !== x.a) out.push([...resto, { ...x, b }]); if (b !== x.b) out.push([...resto, { ...x, a: b }]); }
  });
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (!M.hayCable(s, bs[i], bs[j])) for (const k of et.hilos) out.push([...s, c(bs[i], bs[j], k)]);
  return out;
}
// Cuántas de esas respuestas pasan, y cuántas de ellas sin ningún aviso. Si un cambio mueve estos números, hay que mirar
// qué respuesta empezó a pasar o dejó de pasar.
const PASAN = {
  'v1.1': [2, 2], 'v1.2': [1, 1], 'v2.1': [6, 6], 'v2.2': [11, 11], 'v3.1': [4, 2], 'v3.2': [14, 8], 'v4.1': [2, 1], 'v4.2': [14, 14], 'v5.1': [1, 1], 'v5.2': [25, 25],
  'v6.1': [108, 108], 'v6.2': [28, 28], 'v7.1': [8, 4], 'v7.2': [1, 1], 'v8.1': [18, 18], 'v8.2': [2, 1], 'v9.1': [2, 1], 'v9.2': [1, 1], 'v10.1': [1, 1], 'v10.2': [1, 1], 'v10.3': [1, 1],
  'i1.1': [1, 1], 'i1.2': [1, 1], 'i2.1': [39, 16], 'i2.2': [1, 1], 'i3.1': [1, 1], 'i3.2': [1, 1], 'i4.1': [5, 3], 'i5.1': [1, 1], 'i5.2': [10, 10], 'i6.1': [1, 1], 'i6.2': [36, 12],
  'i7.1': [1, 1], 'i7.2': [26, 16], 'i8.1': [1, 1], 'i8.2': [1, 1], 'i9.1': [61, 61], 'i10.1': [1, 1], 'i10.2': [1, 1],
  'm1.1': [1, 1], 'm1.2': [2, 1], 'm2.1': [1, 1], 'm2.2': [2, 2], 'm2.3': [24, 24], 'm3.1': [22, 20], 'm3.2': [30, 26], 'm4.1': [1, 1], 'm4.2': [40, 10], 'm5.1': [9, 9], 'm5.2': [1, 1],
  'm6.1': [4, 4], 'm6.2': [3, 3], 'm7.1': [24, 24], 'm7.2': [2, 1], 'm8.1': [30, 16], 'm8.2': [2, 2], 'm9.1': [1, 1], 'm9.2': [1, 1], 'm10.1': [125, 125], 'm10.2': [4, 4],
  'g1.1': [144, 1], 'g1.2': [85, 30], 'g2.1': [22, 22], 'g2.2': [168, 3], 'g3.1': [1, 1], 'g3.2': [2, 2], 'g4.1': [4, 2], 'g4.2': [27, 27], 'g5.1': [1, 1], 'g5.2': [8, 4],
  'g6.1': [1, 1], 'g6.2': [9, 4], 'g7.1': [6, 1], 'g7.2': [14, 3], 'g8.1': [1, 1], 'g8.2': [1, 1], 'g9.1': [26, 26], 'g9.2': [84, 42], 'g10.1': [34, 34], 'g10.2': [1, 1],
};

test('La solución de cada etapa pasa sin avisos y la pantalla vacía no pasa', () => {
  for (const [id, et] of etapas) {
    const ps = et.revisar(et.solucion);
    assert.deepEqual(ps.filter((p) => !p.ok).map((p) => p.titulo), [], id);
    const r = M.respuestaInicial(et);
    assert.ok(M.falta(et, r) || !M.aprueba(et.revisar(r)), `${id}: pasa sin hacer nada`);
    assert.equal(M.falta(et, et.tipo === 'medir' ? { ...et.solucion, pares: [{}] } : et.solucion), '', id);
  }
});

test('Cada respuesta equivocada dice qué pasa y qué regla lo evita', () => {
  assert.deepEqual(Object.keys(PASAN), etapas.map(([id]) => id));
  let total = 0;
  for (const [id, et] of etapas) {
    let pasan = 0; let limpias = 0; const textos = new Set();
    for (const r of respuestas(et)) {
      const ps = et.revisar(r); total++;
      if (M.aprueba(ps)) { pasan++; if (ps.every((p) => p.ok)) limpias++; assert.ok(!ps.some((p) => p.omite), `${id}: pasa sin revisar todo con ${JSON.stringify(r)}`); }
      for (const p of ps) { textos.add(p.titulo); if (!p.ok) { assert.ok(p.pasa, `${id}: «${p.titulo}» no dice qué pasa con ${JSON.stringify(r)}`); textos.add(p.pasa); } if (p.regla) textos.add(p.regla); }
      for (const p of ps) assert.ok(CITA.test(p.regla) || ETIQUETA.test(p.regla), `${id}: «${p.titulo}» sin cita ni etiqueta: ${p.regla}`);
    }
    assert.deepEqual([pasan, limpias], PASAN[id], `${id}: cambió la cantidad de respuestas que pasan`);
    for (const t of textos) assert.doesNotMatch(t, /NaN|undefined|null|\[object|Infinity|—|[Bb]uena práctica/, id);
  }
  assert.ok(total > 10000, `solo se probaron ${total}`);
});

test('Las alternativas que también cumplen pasan, con aviso si se pueden mejorar', () => {
  const pasa = (id, r, aviso = []) => { assert.deepEqual(mal(id, r), [], id); assert.deepEqual(avisos(id, r), aviso, id); };
  pasa('v1.1', { aut: '25', duc: '32', cab: '6' });
  pasa('v2.1', { n: '3', s: 4 });
  pasa('v3.1', { gen: '2p25', dif: 'b30', ilu: '10', enc: '16' });
  pasa('v4.1', { alt: '1.1', cab: '2.5', caj: 'caja' }, ['El cable tiene la sección justa']);
  pasa('v7.1', { enc: 'F', int: 'E', ext: 'G' });
  pasa('i4.1', { fte: '24', sec: '1.5', hart: '250', tub: 'sola' }, ['El lazo lleva solo la resistencia que necesita']);
  // El neutro de la bajada va en blanco, como la tierra de servicio, y los enchufes se pueden alimentar en estrella
  pasa('v2.2', [c('bn', 'el', 'N'), c('bt', 'el', 'PE'), c('bn', 'bt', 'N')]);
  pasa('v6.2', ['a', 'b'].flatMap((t) => [c('F', `${t}L`, 'F'), c('N', `${t}N`, 'N'), c('PE', `${t}T`, 'PE')]));
});

test('Lo que no se alcanzó a revisar no aparece como bueno', () => {
  const buenos = (id, r) => etapa(id).revisar(r).filter((p) => p.ok && !p.omite).map((p) => p.titulo);
  // Con la acción al revés la frecuencia se escapa: no se puede decir que quedó quieta ni que volvió a tiempo
  assert.deepEqual(buenos('g9.1', { acc: 'dir', kp: 2.5, ti: 4 }), []);
  assert.deepEqual(buenos('g9.1', { acc: 'inv', kp: 8, ti: 1 }), ['El regulador corrige hacia el lado correcto']);
  assert.deepEqual(buenos('v4.1', { alt: '1.1', cab: '1', caj: 'caja' }), ['El interruptor queda a la altura correcta', 'La luminaria está sujeta a su caja']);
  // Sin tierra en los marcos no se puede decir que la tierra sigue al sacar un panel
  assert.ok(!buenos('g4.2', etapa('g4.2').solucion.filter((x) => x.k !== 'PE')).includes('Si sacas un panel, los otros siguen a tierra'));
});

test('Los cableados peligrosos o confusos no pasan inadvertidos', () => {
  const sol = (id) => etapa(id).solucion;
  // El interruptor en el neutro prende y apaga, pero deja la fase en la luminaria
  assert.deepEqual(mal('v4.2', [c('F', 'lL', 'F'), c('N', 'sL', 'N'), c('s1', 'lN', 'R'), c('PE', 'lPE', 'PE')]), ['El interruptor corta la fase']);
  // Fase y neutro cruzados en un enchufe: el RIC no fija el lado, así que se avisa y no se reprueba
  const cruzado = [c('F', 'aL', 'F'), c('N', 'aN', 'N'), c('PE', 'aT', 'PE'), c('F', 'bN', 'F'), c('N', 'bL', 'N'), c('PE', 'bT', 'PE')];
  assert.deepEqual(mal('v6.2', cruzado), []); assert.deepEqual(avisos('v6.2', cruzado), ['Fase y neutro quedan al mismo lado en los dos']);
  // Un puente entre las dos barras de neutro deja ciego al diferencial
  assert.equal(mal('v2.2', [...sol('v2.2'), c('bn', 'dn', 'N')]).length, 1);
  // Entrada del PLC en corto: el transmisor funciona, pero el PLC lee 0
  const corto = [c('fp', 'q1', 'P'), c('q2', 'tp', 'P'), c('tm', 'fm', 'S'), c('ap', 'am', 'S'), c('am', 'fm', 'M'), c('sc', 'sp', 'PE'), c('sp', 'pe', 'PE')];
  assert.ok(mal('i2.1', corto).length);
  // Entrada al revés y entrada arriba del transmisor
  assert.ok(mal('i2.1', [c('fp', 'q1', 'P'), c('q2', 'tp', 'P'), c('tm', 'am', 'S'), c('ap', 'fm', 'M'), c('sp', 'pe', 'PE')]).length);
  assert.ok(mal('i2.1', [c('fp', 'q1', 'P'), c('q2', 'ap', 'P'), c('am', 'tp', 'S'), c('tm', 'fm', 'M'), c('sp', 'pe', 'PE')]).length);
  // En 24 V CC el RIC no fija colores: funciona, pero se avisa
  const color = sol('i2.1').map((x) => (x.k === 'M' ? { ...x, k: 'P' } : x));
  assert.deepEqual(mal('i2.1', color), []); assert.deepEqual(avisos('i2.1', color), ['Cada cable se reconoce por su color']);
});

test('Los datos de los niveles salen de las mismas cuentas de la app', () => {
  // RIC N°04, tabla 4.4, 70 °C y 30 °C: 4 mm² a la vista (B1) y 1,5 y 2,5 mm² embutidos (A1)
  assert.deepEqual([V1.iz(4), V1.iz(1.5, 'A1'), V1.iz(2.5, 'A1'), V1.iz(4, 'A1')], [28, 14, 18, 24]);
  const cerca = (x, y, d = 0.02) => assert.ok(Math.abs(x - y) <= d, `${x} ≠ ${y}`);
  // Demanda RIC N°03, tabla 3.1: 3 + 0,35 × 5 = 4,75 kW. Caídas: 2 · L · I · 0,0225 / S sobre 220 V, sin la reactancia
  cerca(V1.I_DEM, 4750 / 220); cerca(V1.caidaAlim(4), ((2 * 18 * 21.59 * 0.0225) / 4 / 220) * 100); cerca(V2.caidaPatio(4), ((2 * 40 * 10 * 0.0225) / 4 / 220) * 100);
  assert.ok(V1.caidaAlim(2.5) > 3 && V2.caidaTotal9(2.5) > 5 && V2.caidaTotal9(4) < 5);
  // Una barra no baja de 20 Ω y dos separadas 3 m sí
  assert.ok(V1.rTierra(1, 3) > 20 && V1.rTierra(2, 3) < 20);
  // RIC N°10, 5.2.2 b: un enchufe por cada 8 m de perímetro o fracción
  assert.deepEqual(V2.PIEZAS6.map((p) => [V2.perimetro(p), V2.enchufesMin(p)]), [[18, 3], [12.4, 2], [V2.perimetro(V2.PIEZAS6[2]), 3]]);
  // Lazo del cerro: 24 V, 12 V para el transmisor, 250 Ω y 2.400 m de cobre
  cerca(I1.R4({ sec: '1', hart: '0' }).cable, 42, 0.5); assert.ok(I1.imax4({ fte: '24', sec: '1', hart: '0' }) > 21.5 && I1.imax4({ fte: '24', sec: '0.5', hart: '250' }) < 21.5);
  // 4 m de agua son 39,2 kPa. Con el sensor 1 m más abajo, el rango va de 9,8 a 49 kPa
  assert.deepEqual([etapa('i3.1').solucion.urv, etapa('i3.2').solucion.lrv, etapa('i3.2').solucion.urv], [39.2, 9.8, 49]);
  cerca(I1.lectura3({ lrv: 9.8, urv: 49 }, 2, 1).mA, 12);
  assert.deepEqual(M.corrienteLazo({ pide: 21.5, Vfuente: 24, Vmin: 12, R: 250 }), { Imax: 48, I: 21.5, alcanza: true });
  assert.equal(M.corrienteLazo({ pide: 21.5, Vfuente: 12, Vmin: 12, R: 250 }).I, 0);
});

test('La falla segura del pozo y el controlador responden como deben', () => {
  const casos = [{ agua: true, cable: true }, { agua: false, cable: true }, { agua: false, cable: false }];
  assert.deepEqual(casos.map((x) => I2.bomba7({ con: 'nc', log: 'para0' }, x).anda), [true, false, false]);
  assert.equal(I2.bomba7({ con: 'na', log: 'para1' }, casos[2]).anda, true, 'con el contacto NA un cable cortado no se nota');
  assert.deepEqual(I2.sinAire({ lv: 'FC', fv: 'FO', xv: 'FC' }), { lv: false, fv: true, xv: false });
  // PI: con poca ganancia se asienta; con mucha y un integral corto, oscila
  const mide = (r) => I2.respuesta9(r).cambio;
  assert.ok(mide(etapa('i9.1').solucion).sobrepaso <= 15 && mide(etapa('i9.1').solucion).asienta <= 25);
  assert.ok(mide({ kp: 80, ti: 2 }).cruces > 4 && mide({ kp: 80, ti: 2 }).asienta === Infinity);
});

test('Los datos de la mina salen de su plano y de las cuentas de la app', () => {
  const cerca = (x, y, d = 0.02) => assert.ok(Math.abs(x - y) <= d, `${x} ≠ ${y}`);
  // Plano a escala, una unidad por metro: la explanada del portal y la quebrada del sur son la única combinación que cumple
  const d = MI1.distancias1({ se: 'B', pv: 'E' });
  assert.ok(d.portal <= 90 && d.linea >= 60 && d.se >= 100); cerca(d.portal, Math.hypot(352 - 296, 150 - 108));
  // Motor de la correa: 30 000 / (√3 · 380 · 0,87 · 0,92) = 57 A, y el térmico hasta 1,15 veces. Bomba: 22 000 / (√3 · 380 · 0,86 · 0,92) = 42,2 A
  assert.deepEqual([MI1.In5, MI1.maxTermico5], [57, 65]); cerca(MI2.In8, 22000 / (Math.sqrt(3) * 380 * 0.86 * 0.92));
  // Caída trifásica a 250 m: con 25 mm² se pasa del 3 % y con 35 mm² no
  assert.ok(MI2.caida8(250, '25').pct > 3 && MI2.caida8(250, '35').pct < 3);
  // Neutro con resistencia: 577 V entre la suma de la resistencia y la tierra del chasis no pasan de los amperes que muestra cada opción
  for (const [rn, I] of Object.entries(MI1.RN3)) assert.ok(Math.abs(577.4 / (Number(rn) + MI1.RED3.Rtierra) - I) / I < 0.08, `${rn} Ω`);
  assert.ok(MI1.chasis3('115') <= 24 && MI1.chasis3('58') <= 24 && MI1.chasis3('23') > 24);
  // RIC N°11, 13.6.3: 50 Ω por cada volt entre fase y tierra
  assert.equal(MI2.umbral7(220), 11); assert.equal(MI2.umbral7(1000 / Math.sqrt(3)).toFixed(1), '28.9');
  // Al 62 % el instrumento marca la resistencia de verdad. Más cerca de la subestación marca menos y cerca de la estaca C, más
  for (const n of [1, 4, 8]) cerca(MI2.lee10({ n, c: 30, p: 61.8 }), MI2.real10(n), 0.03 * MI2.real10(n));
  assert.ok(MI2.lee10({ n: 3, c: 10, p: 40 }) < 4.8 && MI2.real10(3) > 4.8, 'una medida mal tomada puede esconder una tierra mala');
});

test('Los aparatos de la mina responden como deben', () => {
  const sol = (id) => etapa(id).solucion; const con = (id, x) => [...sol(id), x];
  // Relé de chequeo de tierra: nota que se cortó la tierra solo si la señal vuelve por el chasis
  assert.equal(MI1.estado2(sol('m2.3')).energizado, true); assert.equal(MI1.estado2(sol('m2.3'), { corte: true }).energizado, false);
  const enLaPuerta = sol('m2.3').map((x) => (x.a === 'jc' && x.b === 'jt' ? c('sc', 'st', 'C') : x));
  assert.equal(MI1.estado2(enLaPuerta, { corte: true }).energizado, true); assert.deepEqual(mal('m2.3', enLaPuerta), ['Si la tierra se corta, el relé se da cuenta']);
  assert.deepEqual(mal('m2.3', con('m2.3', c('st', 'jc', 'C'))), ['Si la tierra se corta, el relé se da cuenta']);
  // La tierra que llega al chasis solo por el chequeo no vale, ni un cable de chequeo con color de fase
  assert.deepEqual(mal('m2.3', sol('m2.3').map((x) => (x.a === 'st' ? c('st', 'jc', 'PE') : x))), ['El chasis del jumbo está a tierra']);
  assert.deepEqual(mal('m2.3', sol('m2.3').map((x) => (x.a === 'sc' ? { ...x, k: 'F1' } : x))), ['Cada conductor lleva su color']);
  // Neutro con resistencia: 5 A de falla, fuente apagada si se corta, y falla grande si el neutro va directo
  assert.equal(MI1.estado3(sol('m3.1'), { falla: true }).I, 5); assert.equal(MI1.estado3(sol('m3.1'), { falla: true, corte: true }).apaga, true);
  assert.ok(MI1.estado3([c('x0', 'bt', 'N')], { falla: true }).I > 1000); assert.equal(MI1.estado3([], { falla: true }).I, 0);
  // Cadena de la correa: se detiene con el cordón o con el desvío, y espera la marcha para volver a partir
  let m = { anda: true }; const toca = (v) => { m = MI1.mueve4(m, v, sol('m4.2')); return m.anda; };
  assert.deepEqual(['cordon', 'cordon', 'marcha', 'desvio', 'marcha', 'desvio', 'marcha'].map(toca), [false, false, true, false, false, false, true]);
  // Polo 2 quemado: llegan las tres fases, y la lectura alta está entre L2 y T2
  assert.deepEqual([['L1', 'L2'], ['L2', 'L3'], ['L1', 'L3'], ['L1', 'T1'], ['L3', 'T3']].map(([a, b]) => MI1.leer5(a, b)), ['380 V', '380 V', '380 V', '0,1 V', '0,1 V']);
  assert.equal(MI1.leer5('L2', 'T2'), '329 V');
});

test('Al bloquear la correa importa el orden, y el candado no deja mover el seccionador', () => {
  const et = etapa('m6.1'); const v = (r) => MI2.aislar6(r).v;
  assert.match(et.impide(['q1', 's1', 'ca'], 's1'), /candado no deja/); assert.equal(et.impide(['q1', 's1'], 's1'), ''); assert.equal(et.impide(['q1', 's1', 'ca'], 'q1'), '');
  assert.deepEqual(v(['q1', 's1', 'ca', 's1']), { q1: false, s1: false, ca: true, cp: false, pm: false, q2: true });
  assert.deepEqual(mal('m6.1', ['s1', 'q1', 'ca', 'pm', 'cp']), ['El seccionador se movió sin corriente']);
  assert.deepEqual(mal('m6.1', ['q1', 's1', 'pm', 'ca', 'cp']), ['Se comprobó que la correa no parte']);
  assert.deepEqual(mal('m6.1', ['cp', 'q1', 's1', 'ca', 'pm']), ['El contrapeso está trabado']);
  assert.deepEqual(mal('m6.1', ['q1', 'q2', 's1', 'ca', 'pm', 'cp']), ['La bomba de drenaje sigue funcionando']);
});

test('El respaldo del hospital sale de las mismas cuentas de la app', () => {
  const cerca = (x, y, d = 0.02) => assert.ok(Math.abs(x - y) <= d, `${x} ≠ ${y}`);
  // 60 kVA · 0,8 · 0,27 = 12,96 L/h a plena carga, y con los 24 kW del hospital la mitad
  const e = G1.grupo1({ kva: 60, litros: 60 }); cerca(e.plena, 12.96); cerca(e.hPlena, 60 / 12.96); cerca(e.hReal, 60 / (24 * 0.27));
  assert.ok(e.dU <= 0.2 && G1.grupo1({ kva: 50, litros: 60 }).dU > 0.2, 'la bomba decide el tamaño del grupo');
  // Transferencia: con cualquiera de los dos cerrado, el otro no entra. Un enclavamiento a medias no vale
  const sol = etapa('g2.1').solucion; const sin = (a, b) => sol.filter((x) => !M.mismoCable(x, a, b));
  const { normal, sinRed, vuelve, prueba, pegado } = G1.casos2(sol);
  assert.deepEqual([normal, sinRed, vuelve, prueba, pegado].map((x) => [x.kr, x.kg]), [[true, false], [false, true], [false, true], [true, false], [true, false]]);
  assert.deepEqual(mal('g2.1', [...sin('cr', 'g21'), c('cr', 'ra1', 'C')]), ['La red y el grupo nunca entran juntos']);
  assert.ok(mal('g2.1', [...sin('cg', 'r21'), c('cg', 'ga1', 'C')]).includes('Si KR se queda pegado, KG no entra'));
  assert.ok(mal('g2.1', [...sol, c('cr', 'cg', 'C')]).length, 'puente entre las dos fuentes de control');
  // RIC N°08, 8.14: parte bajo 0,6 Vn por 0,5 s y vuelve sobre 0,85 Vn. Una sola partida en toda la tormenta
  assert.deepEqual(etapa('g2.2').solucion, { baja: 60, espera: 0.5, alta: 85 }); assert.equal(G1.repite2(etapa('g2.2').solucion).partidas.length, 1);
  assert.ok(G1.repite2({ baja: 90, espera: 0, alta: 70 }).partidas.length > 1); assert.equal(G1.repite2({ baja: 50, espera: 2, alta: 85 }).partidas.length, 0);
  // Banco de la UPS: en reposo parece sano y con carga un bloque se hunde y arrastra al banco bajo el 85 % de 48 V
  const suma = (xs) => xs.reduce((a, b) => a + b, 0); assert.ok(suma(G1.BANCO3.rep) > 50 && suma(G1.BANCO3.car) < G1.MINIMO3); cerca(G1.MINIMO3, 40.8);
});

test('Los paneles y el banco de la escuela salen de las mismas cuentas de la app', () => {
  const cerca = (x, y, d = 0.02) => assert.ok(Math.abs(x - y) <= d, `${x} ≠ ${y}`);
  // Voc a −10 °C: 49,6 · (1 + 0,28 % · 35) = 54,5 V por panel. Con 10 y 11 paneles cabe en 600 V y con 12 no
  cerca(G1.serie4({ n: 10, cable: 'f6' }).Voc, 10 * 49.6 * (1 + 0.0028 * 35), 0.1);
  assert.ok(G1.serie4({ n: 11, cable: 'f6' }).Voc < G1.INV4.Vmax && G1.serie4({ n: 12, cable: 'f6' }).Voc > G1.INV4.Vmax);
  // Corriente continua: el conductor lleva 1,25 veces la de cortocircuito, con la ganancia por la nieve
  assert.ok(G1.serie4({ n: 10, cable: 'f4' }).Iz >= G1.serie4({ n: 10, cable: 'f4' }).Imin);
  const noche = (x) => G2.noche6({ ...etapa('g6.2').solucion, ...x });
  assert.equal(noche({}).muere, null); assert.ok(noche({}).fin >= etapa('g6.2').solucion.min); assert.ok(noche({ res: 70 }).muere && noche({ car: 'todo' }).muere);
});

test('La central de pasada responde como debe', () => {
  const cerca = (x, y, d = 0.02) => assert.ok(Math.abs(x - y) <= d, `${x} ≠ ${y}`);
  // Golpe de ariete (Michaud): 2 · L · V / (g · t), más los 60 m de caída
  for (const t of [1, 3, 6]) cerca(G2.cierre7({ t, vol: 'con', tub: '10' }).p, 60 + (2 * 350 * 2) / (9.81 * t), 0.2);
  assert.ok(G2.cierre7({ t: 1, vol: 'con', tub: '10' }).p > 100 && G2.cierre7({ t: 6, vol: 'sin', tub: '10' }).n > G2.CAIDA7.nMax);
  // Purga: con la raíz cerrada el barro no sale, y sin poner la mantención la lectura cuenta como voto
  assert.equal(G2.purga8(['man', 'rai', 'pur']).barro, true); assert.equal(G2.purga8(['man', 'pur']).barro, false); assert.equal(G2.purga8(['pur']).voto, true);
  assert.deepEqual(mal('g8.2', ['man', 'pur', 'pur', 'com']), ['El voto de C volvió a contar']);
  assert.deepEqual(mal('g8.2', ['man', 'pur', 'pur', 'man']), ['Se comparó antes de devolverlo']);
  // Regulador: con la acción al revés la turbina se embala, con mucha ganancia oscila y con la solución vuelve sola
  const sol = G2.regula9(etapa('g9.1').solucion); assert.ok(sol.tarda <= 15 && sol.cruces <= 1);
  assert.ok(G2.regula9({ acc: 'dir', kp: 2.5, ti: 4 }).pico > 60); assert.ok(G2.regula9({ acc: 'inv', kp: 6, ti: 1 }).cruces > 4);
  // Sincronismo: el interruptor demora 0,1 s, así que con 0,2 Hz de diferencia la aguja avanza 7 grados
  cerca(G2.sincro9({ v: 380, f: 50.2, a: '-15' }).fi, -15 + 360 * 0.2 * 0.1, 0.01); assert.equal(G2.sincro9({ v: 380, f: 50, a: '0' }).ok, false);
  // Dos de tres: con cada combinación de fallas, el solenoide queda con energía solo si hay menos de dos
  for (const m of [[], ['a'], ['b'], ['c'], ['a', 'b'], ['a', 'c'], ['b', 'c'], ['a', 'b', 'c']]) assert.equal(G2.voto10(etapa('g10.1').solucion, m).kt, m.length < 2, m.join());
  const serie = [c('a14', 'b21', 'P'), c('b24', 'c21', 'P'), c('c24', 't1', 'P')]; assert.deepEqual(mal('g10.1', serie), ['Un transmisor malo no la detiene']);
  assert.deepEqual(mal('g10.1', ['a', 'b', 'c'].map((k) => c(`${k}14`, 't1', 'P'))), ['Si dos piden parar, se detiene']);
});

// ---------- Dibujos ----------
test('Todos los dibujos salen completos, vacíos, resueltos y con fallas', () => {
  const revisa = (id, d) => {
    assert.ok(d.h > 100 && d.h < 400, `${id}: alto ${d.h}`); assert.ok(d.alt.length >= 40, `${id}: «${d.alt}»`);
    assert.doesNotMatch(d.cuerpo + d.alt, /NaN|undefined|null|\[object|Infinity/, id);
    for (const t of ['g', 'text']) assert.equal(d.cuerpo.split(`<${t}`).filter((x) => /^[ >]/.test(x)).length, d.cuerpo.split(`</${t}>`).length - 1, `${id}: <${t}> sin cerrar`);
  };
  for (const [id, et] of etapas) {
    const todas = respuestas(et); const muestra = todas.filter((_, i) => i % Math.ceil(todas.length / 25) === 0);
    for (const r of [M.respuestaInicial(et), et.solucion, ...muestra]) for (const op of [{}, { viva: true, mandos: et.mandos0 || {} }, { viva: true, hecho: true, pistas: 1, mandos: {} }]) revisa(id, et.dibujo(r, op));
  }
});

// ---------- Movimiento ----------
const conCables = (et, r, op) => et.dibujo(r, op).cuerpo + (et.bornes ? D.cables(et.bornes, r, op.viva ? { vivos: et.vivos?.(r, op.mandos), senales: et.senales?.(r, op.mandos) } : {}) : '');
// Los cables por donde se ve pasar algo, escritos como circula: «F>aL» va del borne F al aL
const pasaPor = (id, m = {}, que = 'vivos', cs = etapa(id).solucion) => etapa(id)[que](cs, m).map((i) => { const x = cs[i < 0 ? ~i : i]; return i < 0 ? `${x.b}>${x.a}` : `${x.a}>${x.b}`; }).join(' ');

test('Al fallar, el dibujo muestra lo que pasa', () => {
  for (const [id, et] of etapas) {
    const mandos = et.mandos0 || {}; const malas = respuestas(et).filter((r) => !M.aprueba(et.revisar(r)));
    for (const r of malas.filter((_, i) => i % Math.ceil(malas.length / 40) === 0)) assert.notEqual(conCables(et, r, { viva: true, mandos }), conCables(et, r, { mandos }), `${id}: ${JSON.stringify(r)}`);
  }
});

test('La corriente se ve solo por donde pasa y en su sentido', () => {
  const cs = [c('f', 'x', 'F'), c('n', 'y', 'N'), c('x', 'z', 'F')]; const red = { f: 220, n: 0 };
  assert.deepEqual(M.corrientes(cs, red, [['x', 'y', 100]]), [0, ~1]); assert.deepEqual(M.corrientes(cs, red, []), []); // un cable con tensión y sin carga queda quieto
  assert.deepEqual(M.corrientes(cs, { n: 0 }, [['n', 'f', 1, 50], ['x', 'y', 100]]), [0, ~1]); // un panel empuja del − al +
  // Escalera: usa un solo viajero cada vez, y ninguno con la luz apagada
  assert.equal(pasaPor('v5.2'), 'F>aL a1>b1 bL>lL lN>N'); assert.equal(pasaPor('v5.2', { a: true, b: true }), 'F>aL a2>b2 bL>lL lN>N'); assert.equal(pasaPor('v5.2', { a: true }), '');
  assert.equal(pasaPor('i2.1'), 'fp>q1 q2>tp tm>ap am>fm'); assert.equal(pasaPor('g4.2'), 'p1>ip p2>n1 p3>n2 in>n3'); assert.equal(pasaPor('g4.2', { saca: true }), '');
  // La falla del jumbo vuelve al neutro por la resistencia. Con la central, solo lleva corriente la pareja que sigue bien
  assert.equal(pasaPor('m3.1', { falla: true }), 'r1>x0 bt>r2'); assert.equal(pasaPor('m3.1'), '');
  assert.equal(pasaPor('g2.1'), 'cr>g21 g22>ra1 ra2>n'); assert.equal(pasaPor('g10.1', { a: true }), 'b14>c21 c24>t1'); assert.equal(pasaPor('g10.1', { a: true, b: true }), '');
  // En servicio normal, por la protección no pasa corriente
  for (const [id, et] of etapas) if (et.vivos) for (const i of et.vivos(et.solucion, {})) assert.notEqual(et.solucion[i < 0 ? ~i : i].k, 'PE', id);
});

test('La señal del relé de chequeo da la vuelta completa, y se corta con la tierra', () => {
  const sol = etapa('m2.3').solucion; const corto = [...sol.filter((x) => x.k !== 'C'), c('sc', 'st', 'C')];
  assert.equal(pasaPor('m2.3', {}, 'senales'), 'jt>st sc>jc jc>jt'); assert.equal(pasaPor('m2.3', { corte: true }, 'senales'), '');
  for (const corte of [false, true]) assert.equal(pasaPor('m2.3', { corte }, 'senales', corto), 'sc>st'); // unida en la subestación, vuelve igual aunque la tierra se corte
});

test('Con la acción equivocada, los estanques se vacían o rebalsan a la vista', () => {
  const ve = (ent, sal) => etapa('i8.2').dibujo({ ent, sal }, { viva: true }).cuerpo.match(/Se vacía|Rebalsa|Vuelve a 60 %/g).sort();
  const { ent, sal } = etapa('i8.2').solucion; const otra = (x) => (x === 'directa' ? 'inversa' : 'directa');
  assert.deepEqual(ve(ent, sal), ['Vuelve a 60 %', 'Vuelve a 60 %']); assert.deepEqual(ve(otra(ent), otra(sal)), ['Rebalsa', 'Se vacía']);
});

test('Las líneas que se mueven calzan al repetirse, y se quedan quietas si el teléfono lo pide', () => {
  const css = leer('styles.css'); assert.match(css, /@keyframes pr-corre\{to\{stroke-dashoffset:-16\}\}/);
  const revisa = (id, s) => { for (const [x, d] of s.matchAll(/stroke-dasharray="([^"]+)" class="pr-corre"/g)) assert.equal(16 % d.split(' ').reduce((q, v) => q + Number(v), 0), 0, `${id}: ${x}`); };
  for (const [id, et] of etapas) for (const r of [M.respuestaInicial(et), et.solucion]) for (const op of [{}, { viva: true, mandos: et.mandos0 || {} }, { viva: true, hecho: true, mandos: {} }]) revisa(id, conCables(et, r, op));
  for (const ruta of RUTAS) for (let i = 0; i <= 10; i++) revisa(ruta.id, escena(ruta.escena, ruta.niveles.slice(0, i).map((n) => n.id), 10).cuerpo);
  const quietas = css.match(/@media \(prefers-reduced-motion:reduce\)\{(\.pr-[^{]+)\{animation:none\}/)[1].split(',');
  const mueven = [...css.matchAll(/^([^{}@\n]*\.pr-[^{}\n]*)\{[^}]*animation:pr-/gm)].flatMap(([, ks]) => ks.split(','));
  assert.ok(mueven.length >= 10); for (const k of mueven) assert.ok(quietas.includes(k), `${k} se sigue moviendo`);
});

test('Un aviso con letras late sin dejar de leerse, y al fallar nada tapa el dibujo', () => {
  const css = leer('styles.css');
  assert.match(D.late(D.etiqueta(100, 100, 'Se recalienta')), /^<g class="pr-avisa">/); assert.match(D.late(D.chispa(100, 100, 1)), /^<g class="pr-late">/);
  assert.ok(Number(css.match(/@keyframes pr-avisa\{from\{opacity:([\d.]+)\}/)[1]) >= 0.6);
  assert.match(css, /\.pr-fig\.falla \.pr-z:not\(:hover\) \.pr-f\{stroke-opacity:0\}/);
});

test('Lo que se toca queda dentro del dibujo y se puede apretar con el dedo', () => {
  for (const [id, et] of etapas) {
    const { h } = et.dibujo(et.solucion, {});
    for (const x of [...(et.huecos || []), ...(et.lugares || []).filter((l) => l.caja)]) {
      const [a, b, w, alto] = x.caja; assert.ok(a >= 0 && b >= 0 && a + w <= 400 && b + alto <= h, `${id}: ${x.n} se sale`);
      assert.ok(w >= 40 && alto >= 30, `${id}: ${x.n} es muy chico`);
    }
    const ps = [...Object.values(et.bornes || et.puntos || {}), ...(et.lugares || []).filter((l) => !l.caja), ...(et.mandos || []).filter((m) => m.x)];
    ps.forEach((p, i) => {
      assert.ok(p.x >= 9 && p.x <= 391 && p.y >= 9 && p.y <= h - 9, `${id}: ${p.n} se sale`);
      for (const q of ps.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 32, `${id}: ${p.n} y ${q.n} están muy juntos`);
    });
  }
});

test('La escena suma una pieza con cada nivel y tiene la marca de los diez', () => {
  for (const ruta of RUTAS) {
    const ids = ruta.niveles.map((n) => n.id);
    for (const k of ['marcas', 'focos']) assert.deepEqual(Object.keys(ESCENAS[ruta.escena][k]).sort(), [...ids].sort());
    const vistas = ids.map((_, i) => escena(ruta.escena, ids.slice(0, i), 10).cuerpo).concat(escena(ruta.escena, ids, 10).cuerpo);
    assert.equal(new Set(vistas).size, 11, `${ruta.id}: un nivel no cambia la escena`);
    for (const v of vistas) assert.doesNotMatch(v, /NaN|undefined|null/);
  }
});

test('En las cuatro escenas la pieza recién ganada cae en su lugar', () => {
  for (const ruta of RUTAS) {
    const ids = ruta.niveles.map((n) => n.id);
    ids.forEach((id, i) => assert.match(escena(ruta.escena, ids.slice(0, i + 1), 10, id).cuerpo, /class="pr-nueva"/, id));
    assert.doesNotMatch(escena(ruta.escena, ids, 10).cuerpo, /pr-nueva/);
  }
});

test('Las marcas de los niveles quedan dentro de la escena y se pueden tocar por separado', () => {
  for (const [id, e] of Object.entries(ESCENAS)) {
    const ps = Object.entries(e.marcas);
    ps.forEach(([n, [x, y]], i) => {
      assert.ok(x >= 14 && x <= 386 && y >= 14 && y <= e.h - 14, `${id}: ${n} se sale`);
      for (const [m, [a, b]] of ps.slice(i + 1)) assert.ok(Math.hypot(x - a, y - b) >= 34, `${id}: ${n} y ${m} están muy juntas`);
    });
  }
});

// ---------- Avance ----------
test('Un nivel da 3, 2 o 1 estrellas y se guarda la mejor marca', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(M.estrellasPor), [3, 2, 2, 1, 1]);
  let a = M.leerAvance(null); assert.deepEqual(a, { niveles: {}, todos: false, ruta: '' });
  a = M.anotarNivel(a, 'v1', 2); assert.deepEqual(a.niveles.v1, { e: 2, v: 1 });
  a = M.anotarNivel(a, 'v1', 8); assert.deepEqual(a.niveles.v1, { e: 2, v: 2 });
  a = M.anotarNivel(a, 'v1', 0); assert.deepEqual(a.niveles.v1, { e: 3, v: 3 });
  assert.equal(M.estrellasDe(a, RUTAS[0].niveles), 3); assert.equal(M.hechosDe(a, RUTAS[0].niveles), 1);
});

test('Los niveles se abren en orden, salvo que la persona los abra todos', () => {
  const ns = RUTAS[0].niveles; const ver = (a) => ns.slice(0, 4).map((_, i) => M.estadoNivel(a, ns, i));
  const a = M.anotarNivel(M.leerAvance(null), 'v1', 0);
  assert.deepEqual(ver(M.leerAvance(null)), ['abierto', 'cerrado', 'cerrado', 'cerrado']);
  assert.deepEqual(ver(a), ['hecho', 'abierto', 'cerrado', 'cerrado']);
  assert.deepEqual(ver({ ...a, todos: true }), ['hecho', 'abierto', 'abierto', 'abierto']);
});

test('Un avance dañado o un teléfono que no guarda no rompen nada', () => {
  const vacio = { niveles: {}, todos: false, ruta: '' };
  for (const x of ['', 'no es json', '[]', '7', 'null', '{"niveles":3}']) assert.deepEqual(M.leerAvance({ getItem: () => x }), vacio, x);
  assert.equal(M.guardarAvance({ setItem() { throw new Error('lleno'); } }, vacio), false);
  assert.equal(M.guardarAvance(null, vacio), false);
});

test('Los textos se arman bien dentro de una frase', () => {
  assert.equal(M.enLista(['a']), 'a'); assert.equal(M.enLista(['a', 'b', 'c']), 'a, b y c');
  assert.equal(M.minus('El general corta'), 'el general corta'); assert.equal(M.minus('LV-101, entrada'), 'LV-101, entrada'); assert.equal(M.minus('A la vista'), 'a la vista');
  assert.match(M.falta(etapa('v1.1'), { aut: '25' }), /^Te falta elegir: ducto del medidor al tablero y conductores del alimentador\.$/);
});

// ---------- Pantalla ----------
// Un DOM mínimo: alcanza para tocar la pantalla de un nivel sin navegador
const guardado = new Map();
globalThis.window = { localStorage: { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)) }, scrollTo() {}, scrollY: 0 };
globalThis.document = { activeElement: null, addEventListener() {} };
globalThis.CSS = { escape: (x) => x };
const { rutaPractica } = await import('../practica-ui.js');
function pantalla(sub) {
  const oye = {}; const nada = () => ({ addEventListener() {}, classList: { toggle() {} }, focus() {}, scrollIntoView() {}, setAttribute() {}, innerHTML: '', textContent: '' });
  const etapaEl = { ...nada(), addEventListener: (t, f) => { oye[t] = f; }, contains: () => true, querySelector: () => null, querySelectorAll: () => [] };
  const app = { innerHTML: '', querySelector: (s) => (s === '#pr-etapa' ? etapaEl : nada()) };
  rutaPractica(app, sub, { setTitle: (t) => { app.titulo = t; } });
  return {
    // Lo que se lee en la etapa, con los espacios que no cortan línea como espacios comunes
    app, lee: () => etapaEl.innerHTML.replace(/\u00a0/g, ' '),
    crudo: () => etapaEl.innerHTML,
    toca(k) {
      const el = etapaEl.innerHTML.match(new RegExp(`<[^>]*data-k="${k}"[^>]*>`))?.[0]; assert.ok(el, `${sub}: no está «${k}» en la pantalla`);
      const dato = (d) => el.match(new RegExp(`data-${d}="([^"]*)"`))?.[1];
      oye.click({ target: { closest: () => ({ dataset: { t: dato('t'), v: dato('v') } }) } });
    },
    mueve: (id, v) => oye.input({ target: { dataset: { c: id }, value: String(v), setAttribute() {} } }),
  };
}
function responde(p, et, r) {
  if (et.tipo === 'montar') for (const h of et.huecos) { p.toca(`z-hueco-${h.id}`); p.toca(`op-${r[h.id]}`); }
  if (et.tipo === 'ubicar') for (const x of et.piezas) { if (et.piezas.length > 1) p.toca(`pieza-${x.id}`); p.toca(`z-lugar-${r[x.id]}`); }
  if (et.tipo === 'cablear') for (const x of r) { if (et.hilos.length > 1) p.toca(`hilo-${x.k}`); p.toca(`z-borne-${x.a}`); p.toca(`z-borne-${x.b}`); }
  if (et.tipo === 'ajustar') for (const x of et.controles) { if (x.t === 'lista') p.toca(`c-${x.id}-${r[x.id]}`); else p.mueve(x.id, r[x.id]); }
  if (et.tipo === 'ordenar') for (const id of r) p.toca(`tarjeta-${id}`);
  if (et.tipo === 'maniobrar') for (const id of r) p.toca(`z-mover-${id}`);
  if (et.tipo === 'medir') { if (r.modo) p.toca(`modo-${r.modo}`); const [a, b] = Object.keys(et.puntos); p.toca(`z-punto-${a}`); if (!et.uno) p.toca(`z-punto-${b}`); p.toca(`dx-${r.dx}`); }
}

test('Los 40 niveles se resuelven desde la pantalla, de principio a fin', () => {
  guardado.clear();
  for (const ruta of RUTAS) {
    for (const [i, n] of ruta.niveles.entries()) {
      const p = pantalla(n.id); assert.equal(p.app.titulo, `Nivel ${i + 1} de ${ruta.nombre}`);
      for (const et of n.etapas) {
        responde(p, et, et.solucion); p.toca('marcha');
        assert.match(p.lee(), />Funciona</, `${n.id}: ${et.titulo}`); assert.ok(p.lee().includes(et.logro.replace(/"/g, '&quot;')), `${n.id}: falta «${et.logro}»`);
        assert.doesNotMatch(p.lee(), /NaN|undefined|\[object/, n.id);
        for (const m of et.mandos || []) if (et.tipo === 'cablear') p.toca(`mando-${m.id}`);
        p.toca('ir');
      }
      assert.match(p.app.innerHTML, /terminado/); assert.match(p.app.innerHTML, /A la primera y sin pistas/);
    }
    const hub = pantalla(ruta.id).app.innerHTML; assert.match(hub, /10 de 10 niveles/); assert.match(hub, /30 de 30 estrellas/); assert.match(hub, /Terminaste la ruta/);
  }
  const { niveles: hechos, ruta } = JSON.parse(guardado.get(M.CLAVE_AVANCE));
  assert.equal(Object.keys(hechos).length, 40); assert.ok(Object.values(hechos).every((x) => x.e === 3)); assert.equal(ruta, 'generacion');
});

test('La pantalla cuenta los tropiezos, da pistas y muestra cómo va después de dos fallas', () => {
  guardado.clear();
  const n = nivelPorId('v1').nivel; const [et] = n.etapas; const p = pantalla('v1');
  p.toca('marcha'); assert.match(p.lee(), /Te falta elegir: automático del empalme/);
  assert.match(p.app.innerHTML, /8\u00a0kW/, 'el número queda junto a su unidad');
  p.toca('pista'); assert.match(p.lee(), /<b>Pista<\/b>/);
  responde(p, et, { aut: '16', duc: '20', cab: '2.5' });
  for (let i = 0; i < 2; i++) { assert.doesNotMatch(p.lee(), /data-k="solucion"/); p.toca('marcha'); assert.match(p.lee(), /No se cumple: el empalme alcanza para la casa/); assert.match(p.crudo(), /RIC\u00a0N°10, 5\.2\.1/); p.toca('ir'); }
  p.toca('solucion'); p.toca('marcha'); p.toca('ir'); responde(p, n.etapas[1], n.etapas[1].solucion); p.toca('marcha'); p.toca('ir');
  assert.match(p.app.innerHTML, /Con 6 tropiezos/); assert.deepEqual(JSON.parse(guardado.get(M.CLAVE_AVANCE)).niveles, { v1: { e: 1, v: 1 } });
  // Un nivel cerrado lo dice y ofrece el que sigue
  const cerrado = pantalla('v5').app.innerHTML; assert.match(cerrado, /se abre cuando terminas el anterior/); assert.match(cerrado, /#\/practica\/v2/);
  // Un nivel que no existe lleva al índice
  assert.match(pantalla('v99').app.innerHTML, /Los 10 niveles/);
});

test('Los instrumentos ya puestos se leen tocando cada uno, y al fallar el dibujo se marca en rojo', () => {
  guardado.clear(); guardado.set(M.CLAVE_AVANCE, JSON.stringify({ niveles: {}, todos: true, ruta: 'generacion' }));
  const p = pantalla('g8'); assert.match(p.lee(), /Toca un instrumento del dibujo para leerlo/);
  p.toca('marcha'); assert.match(p.lee(), /Todavía no lees ningún instrumento/);
  p.toca('z-punto-tc'); assert.match(p.lee(), /LT-201C: <b>48 %<\/b>/); p.toca('z-punto-reg'); assert.match(p.lee(), /Regla: <b>1,24 m de 2, que es 62 %<\/b>/);
  p.toca('dx-ab'); assert.doesNotMatch(p.lee(), /pr-fig falla/); p.toca('marcha'); assert.match(p.lee(), /class="pr-fig falla"/); assert.match(p.lee(), /No se cumple: encontraste el equipo y la causa/);
  p.toca('ir'); assert.doesNotMatch(p.lee(), /pr-fig falla/); p.toca('dx-toma'); p.toca('marcha'); assert.match(p.lee(), />Funciona</); assert.doesNotMatch(p.lee(), /pr-fig falla/);
  // Lo que no se alcanzó a revisar tampoco sale en la lista de lo que está bien
  const q = pantalla('g9'); responde(q, etapa('g9.1'), { acc: 'dir', kp: 2.5, ti: 4 }); q.toca('marcha');
  assert.match(q.lee(), /1 cosa por corregir/); assert.doesNotMatch(q.lee(), /pr-det/);
});

// ---------- En la app ----------
test('Los enlaces de cada nivel llevan a pantallas que existen', () => {
  const pantallas = new Set();
  for (const f of fs.readdirSync(RAIZ).filter((x) => x === 'app.js' || x.startsWith('calcs-') || x.endsWith('-ui.js'))) for (const m of leer(f).matchAll(/id: '([a-z0-9-]+)',(?: grupo: '[a-z-]+',)? icon:/g)) pantallas.add(m[1]);
  const comandos = leer('comandos.js');
  for (const n of niveles) {
    assert.ok(n.enlaces.length, n.id);
    for (const [ruta, texto] of n.enlaces) {
      const [id, sub] = ruta.split('/'); assert.ok(pantallas.has(id) && texto, `${n.id}: ${ruta}`);
      if (id === 'zonas') assert.ok(ZONAS.some((z) => z.id === sub), ruta);
      if (id === 'esquemas') assert.ok(ESQUEMAS.some((e) => e.id === sub), ruta);
      if (id === 'comandos') assert.ok(comandos.includes(`id: '${sub}'`), ruta);
    }
  }
});

test('El modo práctica está en el inicio, el manual, el respaldo y el modo sin conexión', () => {
  const app = leer('app.js'); const sw = leer('sw.js');
  assert.match(app, /id: 'practica', icon:/); assert.match(app, /ids: \['practica'\]/); assert.match(app, /rutaPractica\(app/);
  for (const f of fs.readdirSync(RAIZ).filter((x) => /^practica.*\.js$/.test(x))) assert.ok(sw.includes(`'./${f}'`), `${f} no queda guardado para usar sin conexión`);
  assert.ok(CLAVES_RESPALDO[M.CLAVE_AVANCE]);
  assert.equal(seccionAyuda('practica'), 'practica'); assert.equal(seccionAyuda('practica/v1'), 'practica');
  const html = MANUAL.find((s) => s.id === 'practica').html;
  for (const t of ['Vivienda', 'Instrumentación', 'Minería', 'Generación', 'Pista', 'Muéstrame cómo va', 'Abrir todos los niveles', 'Criterio']) assert.ok(html.includes(t), t);
});

test('Los cables de la práctica llevan los mismos colores que los esquemas', () => {
  assert.equal(D.HILOS, HILOS);
  for (const [id, et] of etapas) for (const k of et.hilos || []) assert.ok(HILOS[k]?.n && HILOS[k]?.c, `${id}: ${k}`);
});
