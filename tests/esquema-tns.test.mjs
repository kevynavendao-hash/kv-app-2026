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

test('Zs máxima con automático según RIC N°19 tabla 19.2.1', () => {
  near(C.zsMaxAutomatico({ curva: 'C', In: 16 }).ZsMax, 1.375); // tabla: 1,4
  near(C.zsMaxAutomatico({ curva: 'B', In: 10 }).ZsMax, 4.4);
  near(C.zsMaxAutomatico({ curva: 'D', In: 63 }).ZsMax, 0.1746, 0.001); // tabla: 0,17
  assert.equal(C.zsMaxAutomatico({ curva: 'K', In: 16 }), null);
});

test('verificación inicial evalúa Zs en TN-S con la protección del circuito', () => {
  assert.deepEqual(V.leerProteccion('C16'), { curva: 'C', In: 16 });
  assert.deepEqual(V.leerProteccion('2x25 C'), { curva: 'C', In: 25 });
  assert.equal(V.leerProteccion('diferencial'), null);
  assert.ok(V.evaluarCircuito({ prot: 'C16', zs: '1,8' }, '500', 'TN-S').malos.includes('zs'));
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '1,2' }, '500', 'TN-S').cumple, true);
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '1,8' }, '500', 'TT').cumple, true);
  // RIC N°19: 7.6.6.4 (doble protección diferencial, hasta 80 Ω) y anexo 19.2 (TT, inferior a 80 Ω)
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '1,8' }, '500', 'TN-S', true).cumple, true);
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '80' }, '500', 'TN-S', true).cumple, true);
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '81' }, '500', 'TN-S', true).cumple, false);
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '80' }, '500', 'TT').cumple, false);
  assert.equal(V.evaluarCircuito({ prot: 'C16', zs: '300' }, '500', 'IT').cumple, true);
});

test('la pinza no vale para la recepción inicial de una puesta a tierra (RIC N°06, anexo 6.3, 3)', () => {
  assert.match(V.avisoMetodoSPT('Pinza (sin estacas)'), /recepción inicial/);
  assert.match(V.avisoMetodoSPT('Wenner (resistividad)'), /resistividad/);
  assert.equal(V.avisoMetodoSPT('Caída de potencial (62%)'), '');
  // Calibración: 24 meses (11.4), pero 1 año al medir la puesta a tierra (anexo 6.3)
  assert.equal(V.calibracionVigente('2025-06-01', '2026-12-01'), true);
  assert.equal(V.calibracionVigente('2025-06-01', '2026-12-01', 1), false);
  assert.equal(V.calibracionVigente('2025-12-01', '2026-12-01', 1), true);
});
