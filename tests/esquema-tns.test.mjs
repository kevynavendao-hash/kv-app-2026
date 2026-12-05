import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import * as C from '../calc.js';
import * as M from '../memoria.js';
import * as V from '../verificacion.js';
import { construir, buscar } from '../buscador.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('TN-S: Zs × Ia ≤ UL (RIC N°05 8.7.6.2)', () => {
  const aut = C.verificarTN({ Zs: 1.2, Ia: 160, UL: 50 }); // C16: disparo instantáneo 10 × 16 A
  near(aut.Ut, 192); near(aut.ZsMax, 0.3125, 0.001); assert.equal(aut.cumple, false);
  const dif = C.verificarTN({ Zs: 1.2, Ia: 0.03, UL: 50 });
  near(dif.ZsMax, 1666.67, 0.1); assert.equal(dif.cumple, true);
  near(dif.Ipcc, 194.33);
});

test('memoria: tierra de servicio hasta 80 Ω solo con neutralización (RIC N°06 6.2)', () => {
  const base = { electrodo: 'pica', Le: '1.5', rhoManual: '90' }; // R = 60 Ω
  const s20 = M.tierra(base).criterios.find((c) => c.id === 'servicio');
  assert.equal(s20.max, 20); assert.equal(s20.cumple, false);
  const s80 = M.tierra({ ...base, cond62: true }).criterios.find((c) => c.id === 'servicio');
  assert.equal(s80.max, 80); assert.equal(s80.cumple, true);
});

test('informe de verificación inicial parte en TN-S y revisa la unión N–T.P.', () => {
  assert.equal(V.nuevoInforme('inicial').datos.esquema, 'TN-S');
  const items = V.PLANTILLAS.inicial.flatMap((s) => s.items.map((i) => i[0]));
  assert.ok(items.some((t) => /Esquema TN-S/.test(t)));
  assert.ok(V.PLANTILLAS.spt.flatMap((s) => s.items.map((i) => i[1])).some((r) => /8\.7\.6\.6/.test(r)));
});

test('buscador encuentra el esquema TN-S de viviendas (RIC N°10 5.2 f)', () => {
  const idx = construir(JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url))));
  const r = buscar(idx, '¿Qué esquema de tierra lleva una vivienda?', 3);
  assert.equal(`${r[0].pliego} ${r[0].punto}`, 'RIC N°10 5.2');
  assert.match(r[0].texto, /TN-S/);
});
