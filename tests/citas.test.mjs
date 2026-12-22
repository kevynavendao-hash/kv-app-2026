// Toda cita «RIC N°XX, punto» que aparece en la app debe existir en el pliego. ric-index.json trae los puntos de los
// 19 pliegos, sacados del texto de los PDF.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const RAIZ = new URL('../', import.meta.url);
const leer = (f) => fs.readFileSync(new URL(f, RAIZ), 'utf8');

// Puntos que existen, pero que el índice no trae separados: su número se comprobó en la página del PDF.
const VISTOS = {
  'RIC N°09': ['6.5.7.8.3'],
  'RIC N°10': ['5.2.1', '5.2.2', '5.2.4'], // numeración automática, no sale en el texto
  'RIC N°12': ['12.2.2.4.7'],
  'RIC N°18': ['6.1.1.2', ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `6.2.3.2.${i}`)],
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
