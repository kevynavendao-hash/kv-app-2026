// Preguntas RIC muestra el texto del pliego tal cual: ric-index.json no puede perder líneas ni traer pies de página.
// Los textos esperados se copiaron de los PDF.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const { chunks } = JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url), 'utf8'));
const texto = (p, n) => chunks.filter((c) => c.p === p && c.n === n).map((c) => c.x).join(' ');

test('los puntos que citan otro pliego salen completos', () => {
  const casos = [
    ['RIC N°04', '7.1.6', 'se debe tener presente el punto 7 del Pliego Técnico Normativo RIC N°5, a fin de evitar la aparición de niveles de tensión peligrosos.'],
    ['RIC N°04', '5.27', '7.10, 7.11, 7.12 y 7.13 de este pliego, respectivamente.'],
    ['RIC N°11', '22.4.3', 'cumplirán lo indicado en el punto 8.6.2 del Pliego Técnico Normativo RIC N°05. Para el resto de los casos, se seguirán los requisitos'],
    ['RIC N°11', '19.5.3', 'Independiente de lo indicado en el punto 7.9.7.10 del Pliego Técnico Normativo RIC N°4'],
    ['RIC N°15', '7.6', 'La unidad de medida del empalme, a la cual se refiere el Pliego Técnico Normativo N°01'],
    ['RIC N°15', '14.4.11', 'cumpliendo el punto 14.4.10. El enchufe industrial'],
    ['RIC N°08', '8.1', 'indicadas en el punto 7.1. de este pliego.'],
  ];
  for (const [p, n, frase] of casos) assert.ok(texto(p, n).includes(frase), `${p} ${n}: ${texto(p, n)}`);
});

test('se conservan los puntos que parten con una cifra o en minúscula', () => {
  assert.match(texto('RIC N°11', '12.4.9.1'), /^2 m para líneas eléctricas/);
  assert.match(texto('RIC N°11', '12.4.9.2'), /^15 m para líneas eléctricas/);
  assert.match(texto('RGR N°04', '22.5.10'), /^ensayo de rotación/);
});

test('cada pliego conserva las citas a otros pliegos, sin pies de página', () => {
  const menciones = chunks.reduce((s, c) => s + (c.x.match(/pliegos? técnicos? normativos?/gi) || []).length, 0);
  assert.ok(menciones >= 270, `solo quedan ${menciones} menciones`);
  const pies = chunks.filter((c) => /P á g i n a|Página ?\d+ ?\||SEC - División/.test(c.x)).map((c) => `${c.p} ${c.n}`);
  assert.deepEqual(pies, []);
});

test('la ITG RIC N°9.1 (FV aisladas) también conserva las citas a los pliegos', () => {
  const extra = JSON.parse(fs.readFileSync(new URL('../normas-extra.json', import.meta.url), 'utf8')).chunks;
  const itg = (n) => extra.filter((c) => c.p === 'ITG RIC N°9.1' && c.n === n).map((c) => c.x).join(' ');
  assert.ok(itg('11.24').endsWith('deberá ajustarse a lo indicado en el Pliego Técnico Normativo RIC N°04 del DS N°8/2020 del Ministerio de Energía.'));
  assert.ok(itg('15.6').includes('requerimientos de seguridad y valores establecidos en el Pliego Técnico Normativo RIC N°06'));
  assert.ok(!extra.some((c) => c.p === 'ITG RIC N°9.1' && /COMBUSTIBLES – Unidad de/.test(c.x)), 'pie de página dentro de un punto');
  assert.ok(itg('18.3.18').includes('protección cumplen con el Pliego Técnico Normativo RIC N°06'));
});

test('los pliegos RPTD conservan sus citas y sus cifras, y no quedan pies de página', () => {
  const extra = JSON.parse(fs.readFileSync(new URL('../normas-extra.json', import.meta.url), 'utf8')).chunks;
  const rptd = (p, n) => extra.filter((c) => c.p === p && c.n === n).map((c) => c.x).join(' ');
  assert.ok(rptd('RPTD N°05', '8.2').includes('niveles de aislamiento, señalado en el punto 5.6 del Pliego Técnico Normativo – RPTD N° 07'));
  assert.ok(rptd('RPTD N°08', '5.1').includes('capacidad mayor de 10 MVA, deberán estar a no menos de 6 m'));
  assert.deepEqual([...chunks, ...extra].filter((c) => /COMBUSTIBLES – U/i.test(c.x)).map((c) => `${c.p} ${c.n}`), []);
});
