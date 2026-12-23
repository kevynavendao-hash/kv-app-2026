import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as TX from '../transmisor.js';
import { rtdR, rtdT } from '../automatizacion.js';
import { refsAutomatizacion } from '../automatizacion-ui.js';

// Bornes leídos otra vez de las figuras de cada hoja de datos, sin pasar por transmisor.js.
// tc y mv: 'más|menos'. PT100: 'rojos|blancos', y el puente si la figura lo pide.
const HOJAS = {
  novus: { lazo: '2|1', tc: '4|5', mv: '4|5', rtd2: '4|5 puente 3-4', rtd3: '3,4|5', rtd4: '3,4|5,6' },
  tmt71: { lazo: '1|2', tc: '5|6', mv: '5|6', rtd2: '6|4', rtd3: '6,5|4', rtd4: '6,5|4,3' },
  tmt180: { lazo: '1|2', rtd2: '6|3', rtd3: '6,5|3', rtd4: '6,5|4,3' },
  wika: { lazo: '+|−', tc: '1|4', mv: '1|4', rtd2: '3|2', rtd3: '3,4|2', rtd4: '3,4|1,2' },
  pr5333: { lazo: '1|2', rtd2: '3|6 puente 3-4', rtd3: '3,4|6' },
};
const enTexto = (c) => (c.mas ? `${c.mas}|${c.menos}` : `${c.rojo}|${c.blanco}${c.puente ? ` puente ${c.puente.join('-')}` : ''}`);
const casos = TX.TRANSMISORES.flatMap((t) => TX.sensoresDe(t).map((s) => [t, s]));

test('Los bornes de cada modelo son los de su hoja de datos', () => {
  assert.deepEqual(TX.TRANSMISORES.map((t) => t.id).sort(), Object.keys(HOJAS).sort());
  for (const t of TX.TRANSMISORES) {
    const { lazo, ...sensores } = HOJAS[t.id];
    assert.equal(`${t.lazo.mas}|${t.lazo.menos}`, lazo, t.id);
    assert.deepEqual(Object.fromEntries(Object.entries(t.con).map(([s, c]) => [s, enTexto(c)])), sensores, t.id);
    assert.match(t.hoja.url, /^https:\/\//);
  }
  assert.equal(casos.length, 20);
});

test('Ningún borne recibe dos cables distintos y los del lazo no se mezclan con los del sensor', () => {
  for (const [t, s] of casos) {
    const c = t.con[s]; const quien = `${t.id} ${s}`;
    const cables = c.mas ? [c.mas, c.menos] : [...c.rojo, ...c.blanco];
    assert.equal(new Set(cables).size, cables.length, quien);
    if (!c.mas) assert.equal(cables.length, Number(s.slice(-1)), quien); // tantos cables como hilos
    for (const b of cables) assert.ok(t.orden.includes(b), `${quien}: ${b}`);
    for (const b of Object.values(t.lazo)) assert.ok(!t.orden.includes(b), `${quien}: ${b} es del lazo`);
    // El puente une el borne de un cable con uno que quedaría libre
    if (c.puente) assert.equal(c.puente.filter((b) => cables.includes(b)).length, 1, quien);
    // Entre conectados y libres están todos los bornes del sensor
    const usados = new Set([...cables, ...(c.puente || [])]);
    assert.deepEqual([...usados, ...TX.libresTx(t, s)].sort(), t.orden.filter(Boolean).sort(), quien);
  }
});

// Lee el dibujo: dónde está cada borne y dónde termina cada cable
function leerSVG(svg) {
  const bornes = {};
  for (const [, x, y, n] of svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="11" class="(?:bo|li)"\/><text [^>]*>([^<]+)<\/text>/g)) bornes[n] = [Number(x), Number(y)];
  const llega = (clase) => {
    const fines = [];
    for (const [, d] of svg.matchAll(new RegExp(`<path d="([^"]+)" class="${clase}"/>`, 'g'))) {
      const [, x0, y0] = d.match(/^M([\d.]+) ([\d.]+)/).map(Number);
      let x = x0; let y = y0;
      for (const [, op, a, b] of d.slice(1).matchAll(/([HVL])([\d.]+)(?: ([\d.]+))?/g)) { if (op === 'H') x = Number(a); else if (op === 'V') y = Number(a); else { x = Number(a); y = Number(b); } }
      fines.push([[x0, y0], [x, y]]);
    }
    return fines;
  };
  const en = ([x, y]) => Object.keys(bornes).filter((n) => Math.abs(bornes[n][0] - x) < 0.1 && Math.abs(Math.abs(bornes[n][1] - y) - 11) < 0.1);
  return { bornes, cables: (clase) => llega(clase).flatMap((puntas) => puntas.flatMap(en)).sort() };
}

test('En el dibujo cada cable termina en el borne que corresponde', () => {
  for (const [t, s] of casos) {
    const c = t.con[s]; const quien = `${t.id} ${s}`;
    const svg = TX.svgTransmisor(t, s); const { bornes, cables } = leerSVG(svg);
    assert.doesNotMatch(svg, /NaN|undefined|null/, quien);
    assert.deepEqual(Object.keys(bornes).sort(), [...t.orden.filter(Boolean), t.lazo.mas, t.lazo.menos].sort(), quien);
    if (c.mas) assert.deepEqual([...cables('po'), ...cables('ne')].sort(), [c.mas, c.menos].sort(), quien);
    else {
      assert.deepEqual(cables('ro'), [...c.rojo].sort(), quien);
      assert.deepEqual(cables('bl'), [...c.blanco].sort(), quien);
    }
    assert.equal(/class="pu"/.test(svg), !!c.puente, quien);
    // Lazo: la fuente (izquierda) entra al borne + y el borne − sale hacia la entrada (derecha)
    assert.ok(bornes[t.lazo.mas][0] < bornes[t.lazo.menos][0], quien);
    assert.deepEqual(cables('lz'), [t.lazo.mas, t.lazo.menos].sort(), quien);
  }
});

test('La tabla de conexiones dice lo mismo que los datos', () => {
  const novus = TX.transmisorPorId('novus');
  assert.deepEqual(TX.conexionesSensor(novus, 'rtd2'), [['Rojo', '4'], ['Blanco', '5'], ['Puente', '3 con 4']]);
  assert.deepEqual(TX.conexionesSensor(novus, 'rtd3'), [['Los dos rojos', '3 y 4'], ['Blanco', '5']]);
  assert.deepEqual(TX.conexionesSensor(novus, 'tc'), [['Positivo (+) de la termocupla', '4'], ['Negativo (−) de la termocupla', '5']]);
  assert.deepEqual(TX.conexionesLazo(novus)[0], ['Fuente +', '2 (+)']);
  assert.deepEqual(TX.conexionesLazo(TX.transmisorPorId('wika')).slice(0, 2), [['Fuente +', '+'], ['Entrada analógica +', '−']]);
  assert.deepEqual(TX.libresTx(novus, 'rtd3'), ['6']);
  for (const [t, s] of casos) {
    const html = TX.htmlConexion(t, s);
    assert.doesNotMatch(html, /NaN|undefined|null/, `${t.id} ${s}`);
    assert.ok(html.includes(t.hoja.url), t.id);
  }
});

test('Carga máxima del lazo con la fórmula de cada hoja', () => {
  const con24 = Object.fromEntries(TX.TRANSMISORES.map((t) => [t.id, TX.cargaMax(t, 24) && Math.round(TX.cargaMax(t, 24))]));
  assert.deepEqual(con24, { novus: 700, tmt71: null, tmt180: 636, wika: 587, pr5333: 696 });
  assert.match(TX.htmlConexion(TX.transmisorPorId('tmt71'), 'tc'), /La hoja no trae la fórmula/);
});

test('Si el modelo no acepta el sensor elegido, muestra la PT100 de 3 hilos', () => {
  assert.equal(TX.sensorValido(TX.transmisorPorId('tmt180'), 'tc'), 'rtd3');
  assert.equal(TX.sensorValido(TX.transmisorPorId('pr5333'), 'rtd4'), 'rtd3');
  assert.equal(TX.sensorValido(TX.transmisorPorId('wika'), 'tc'), 'tc');
  for (const t of TX.TRANSMISORES) assert.ok(t.con.rtd3, t.id);
  assert.deepEqual(TX.TRANSMISORES.map(TX.queAcepta), ['', '', 'solo PT100', '', 'solo PT100 de 2 y 3 hilos']);
});

const ficha = refsAutomatizacion({ ref: (t) => `<p class="ref">${t}</p>` }).find((r) => r.id === 'transmisor-temp').html();

test('La ficha dice que el RIC no trata esta conexión y marca lo que no es texto literal', () => {
  assert.match(ficha, /El RIC no trata cómo se conecta un transmisor, una termocupla ni un lazo de 4-20 mA/);
  // Lo que el RIC exige no se presenta como buena práctica
  assert.match(ficha, /El RIC exige el corte de energía y el ensayo funcional/);
  assert.match(ficha, /5 reglas de oro antes de tocar los cables \(RIC N°17, 6\.3\.1 y 6\.3\.2\)/);
  assert.match(ficha, /ensayo funcional que pide el RIC N°19, 7\.11\.1/);
  const reglas = TX.RIC_TRANSMISOR.flatMap((g) => g.reglas);
  for (const r of reglas) assert.match(r, /\(RIC N°\d\d, \d+\.\d/, r.slice(0, 60));
  // El pliego habla de comunicaciones, no de control: va como analogía. Lo del cable verde es criterio
  assert.ok(reglas.filter((r) => /comunicaciones/.test(r)).every((r) => /^<span class="zs-tag ana">Analogía<\/span>/.test(r)));
  assert.ok(reglas.some((r) => /5\.33\)\. <span class="zs-tag cri">Criterio<\/span>/.test(r)));
  assert.doesNotMatch(ficha, /undefined|NaN/);
});

test('Los valores de la PT100 que da la ficha salen de la IEC 60751', () => {
  assert.match(ficha, new RegExp(`cerca de ${Math.round(rtdR(20))} Ω a 20 °C`));
  assert.match(ficha, new RegExp(`${rtdT(101, 100).toFixed(1).replace('.', ',')} °C por cada ohm`));
});

test('Colores: el negativo es blanco en IEC y rojo en ANSI, y las cubiertas verdes son las que nombra el criterio', () => {
  const verdes = TX.COLORES_TC.flatMap((c) => [c.iec[0] === 'verde' && `${c.tipo} IEC`, c.cubierta[0] === 'verde' && `${c.tipo} ANSI`]).filter(Boolean);
  assert.deepEqual(verdes, ['K IEC', 'R y S ANSI']);
  assert.match(ficha, /tipo K con código IEC y el de tipos R y S con código ANSI llevan cubierta verde/);
  assert.match(ficha, /El negativo es blanco en el código IEC 60584-3 y rojo en el ANSI MC96\.1/);
});

test('La ficha está en el inicio y funciona sin internet', () => {
  assert.match(fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'), /ids: \['senal-analogica', 'lazo-corriente', 'sensor-temp', 'transmisor-temp', 'isa'\]/);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /'\.\/transmisor\.js'/);
});
