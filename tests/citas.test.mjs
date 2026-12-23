// Toda cita «RIC N°XX, punto» que aparece en la app debe existir en el pliego. ric-index.json trae los puntos de los
// 19 pliegos, sacados del texto de los PDF.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ZONAS } from '../zonas.js';
import { SALAS_IT } from '../it-medico.js';
import { exigenciasV2G } from '../v2g.js';

const RAIZ = new URL('../', import.meta.url);
const leer = (f) => fs.readFileSync(new URL(f, RAIZ), 'utf8');

// Puntos que existen, pero que el índice no trae separados: su número se comprobó en la página del PDF.
const VISTOS = {
  'RIC N°02': ['6.6.4.2', '6.7.5'],
  'RIC N°04': ['7.10.4.1', '7.11.10.1'],
  'RIC N°09': ['6.5.7.8.3'],
  'RIC N°10': ['5.2.1', '5.2.2', '5.2.4', '5.2.5', '5.3.9'], // numeración automática, no sale en el texto
  'RIC N°11': ['5.8.4.1', '5.8.4.2', '17.4.2.6.1'],
  'RIC N°12': ['12.2.2.4.3', '12.2.2.4.6', '12.2.2.4.7'],
  'RIC N°14': ['5.9.2.1.1', '5.9.2.1.2', '5.9.2.1.3'],
  'RIC N°18': ['6.1.1.2', ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `6.2.3.2.${i}`)],
  'RIC N°19': ['7.1.3.6', '7.1.3.7', '7.1.3.9', '7.1.3.10', '7.3.1.1'],
};
// Citas de otro pliego entre paréntesis, justo después de nombrar uno
const DE_OTRO = { 'RIC N°02': ['16.4.2.1', '6.4.9'], 'RIC N°04': ['17.3.3'] }; // son del RIC N°11, N°13 y N°11

const puntos = new Map();
for (const { p, n } of JSON.parse(leer('ric-index.json')).chunks) {
  if (!puntos.has(p)) puntos.set(p, new Set());
  puntos.get(p).add(String(n).replace(/[).]+$/, ''));
}
const existe = (pliego, n) => [...puntos.get(pliego)].some((x) => x === n || x.startsWith(`${n}.`))
  || [VISTOS, DE_OTRO].some((l) => l[pliego]?.includes(n));

const CITA = /(RIC N°\d\d)((?:[,:;]? ?\(?(?:puntos? |sección |secciones |tablas? |anexos? |y |e |a |o |figura |capítulo |cap\. )*\d+(?:\.\d+)+(?: ?[a-z]{1,2}\))?)+)/g;
const NUMERO = /(tablas?|anexos?|figuras?|puntos?|secci[oó]n(?:es)?|cap[íi]tulo)?\s*(\d+(?:\.\d+)+)/g;

test('Todos los puntos del RIC que cita la app existen en su pliego', () => {
  const archivos = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.js')).concat('faq-sec.json');
  const malas = [];
  let citas = 0;
  for (const f of archivos) {
    for (const [, pliego, lista] of leer(f).matchAll(CITA)) {
      let esPunto = true; // las tablas, los anexos y las figuras no están en el índice
      for (const [, tipo, n] of lista.matchAll(NUMERO)) {
        if (tipo) esPunto = !/tabla|anexo|figura/.test(tipo);
        if (!esPunto) continue;
        citas++;
        if (!existe(pliego, n)) malas.push(`${f}: ${pliego} ${n}`);
      }
    }
  }
  assert.ok(citas > 1000, `solo se encontraron ${citas} citas`);
  assert.deepEqual(malas, []);
});

// Citas sin pliego, como «(8.15.1)»: valen para el pliego principal de la ficha o la calculadora, o para otro que el
// mismo texto nombre antes. Devuelve los puntos que no existen en ninguno.
const CORTE = /RIC N°|RGR|DS N°|UNE|IEC|NT |NFPA|Ley/;
function sueltas(texto, principal, niveles = 1) {
  const malas = [];
  const numero = new RegExp(`(tablas?|anexos?|figuras?|notas?)?\\s*(\\d+(?:\\.\\d+){${niveles},})`, 'g');
  for (const m of texto.matchAll(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
    const pliegos = [principal, ...[...texto.slice(0, m.index).matchAll(/RIC N°\d\d/g)].map((x) => x[0])];
    let esPunto = true;
    for (const [, tipo, n] of m[1].split(CORTE)[0].matchAll(numero)) {
      if (tipo) esPunto = false; // «figuras 11.6.2, 11.6.4 y 11.6.6»
      if (esPunto && !pliegos.some((p) => existe(p, n))) malas.push(`${principal} ${n} en «${texto.slice(Math.max(0, m.index - 60), m.index + 20)}»`);
    }
  }
  return malas;
}

test('Las citas sin pliego de las fichas de zonas existen en el pliego de la ficha', () => {
  const malas = [];
  for (const z of ZONAS) {
    const principal = z.ref.match(/RIC N°\d\d/)[0];
    for (const t of [z.aplica, ...(z.reglas || []), ...z.zonas.flatMap((x) => [x.donde, ...x.permite])]) malas.push(...sueltas(t, principal).map((x) => `${z.id}: ${x}`));
  }
  assert.deepEqual(malas, []);
  assert.equal(sueltas('Algo que no existe (8.99.1).', 'RIC N°11').length, 1); // la revisión sí detecta un punto falso
});

test('Las citas sin pliego de las calculadoras del grupo de motores, V2G y sistema IT existen', () => {
  const malas = [];
  for (const [f, p, niveles] of [['calcs-grupo.js', 'RIC N°07', 2], ['calcs-medico.js', 'RIC N°11', 2], ['calcs-v2g.js', 'RIC N°15', 1]]) {
    for (const linea of leer(f).split('\n')) malas.push(...sueltas(linea, p, niveles).map((x) => `${f}: ${x}`));
  }
  for (const red of ['BT', 'MT']) for (const medidaBT of [true, false]) {
    for (const [, n] of exigenciasV2G({ red, medidaBT, acopleAparte: true, publico: true })) if (!existe('RIC N°15', n)) malas.push(`v2g.js: RIC N°15 ${n}`);
  }
  for (const [k, s] of Object.entries(SALAS_IT)) for (const [n] of s.ref.replace(/anexo [\d.]+/, '').matchAll(/\d+(?:\.\d+)+/g)) if (!existe('RIC N°11', n)) malas.push(`it-medico.js, ${k}: RIC N°11 ${n}`);
  assert.deepEqual(malas, []);
});
