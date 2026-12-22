import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../verificacion.js';
import { GUIAS_MEDICION, GUIAS_TIPO } from '../guias-medicion.js';

test('Aislación FV según la tabla 2 de la RGR N°02 (Voc STC × 1,25)', () => {
  assert.equal(V.ensayoAislacionFV(''), null);
  assert.deepEqual(V.ensayoAislacionFV(90), { sistema: 112.5, tension: 250, min: 0.5 });
  assert.deepEqual(V.ensayoAislacionFV(100), { sistema: 125, tension: 500, min: 1 });
  assert.deepEqual(V.ensayoAislacionFV('400'), { sistema: 500, tension: 500, min: 1 });
  assert.deepEqual(V.ensayoAislacionFV('410,5'), { sistema: 513.1, tension: 1000, min: 1 });
});

test('Evaluación de un string', () => {
  const ok = V.evaluarString({ voc: '412', vocEsp: '420', pol: 'ok', aPos: '40', aNeg: '35' }, 420);
  assert.equal(ok.cumple, true); assert.equal(ok.tension, 1000);
  const mal = V.evaluarString({ voc: '380', vocEsp: '420', pol: 'no', aPos: '0,8', aNeg: '20' }, 420);
  assert.deepEqual(mal.malos.sort(), ['aPos', 'pol', 'voc']);
  assert.deepEqual(V.evaluarString({ voc: '1010' }, 800).malos, ['voc']);
  // Método 2: solo cuenta la lectura con + y − en cortocircuito
  assert.deepEqual(V.evaluarString({ aCorto: '0,4', aPos: '0,1' }, 80, '2').malos, ['aCorto']);
  assert.equal(V.evaluarString({ aCorto: '0,6' }, 80, '2').cumple, true);
  assert.equal(V.evaluarString({}, 400).cumple, null);
});

test('Informe FV conectada a la red (RGR N°02, punto 24)', () => {
  const inf = V.nuevoInforme('fvRed', { hoy: '2026-12-05' });
  assert.equal(V.TIPOS_INFORME.fvRed.pliego, 'RGR N°02/2024');
  const items = inf.secciones.flatMap((s) => s.items);
  assert.ok(items.length >= 30);
  // Todo sale del punto 24, salvo el tablero donde se conecta, que también se verifica (19.4 y 19.5)
  assert.ok(items.every((it) => /^RGR N°02 (24|19\.[45]\.\d)/.test(it.ref)));
  assert.ok(items.some((it) => /anti-isla/.test(it.texto)));
  items.forEach((it) => { it.estado = 'ok'; });
  assert.match(V.conclusionSugerida(inf), /punto 24/);
  inf.datos.tReconexion = '30';
  assert.match(V.conclusionSugerida(inf), /NO cumple: 1 medición/);
  inf.datos.tReconexion = '65'; inf.datos.vocStc = '400';
  inf.datos.strings.push({ aPos: '0,5', aNeg: '50' });
  assert.match(V.conclusionSugerida(inf), /NO cumple/);
  assert.deepEqual(V.evaluarTiemposFV({ tReconexion: '60', tLimitacion: '6' }), { reconexion: true, limitacion: false });
});

test('Informe de electromovilidad (RIC N°15)', () => {
  const inf = V.nuevoInforme('irve', { hoy: '2026-12-05' });
  assert.equal(inf.datos.modo, '3');
  assert.ok(Array.isArray(inf.datos.mediciones));
  assert.equal(V.difIRVE('3', 'A').ok, false);
  assert.equal(V.difIRVE('3', 'A6').ok, true);
  assert.equal(V.difIRVE('3', 'B').ok, true);
  assert.equal(V.difIRVE('2', 'A').ok, true);
  inf.secciones.flatMap((s) => s.items).forEach((it) => { it.estado = 'ok'; });
  assert.match(V.conclusionSugerida(inf), /TE6/);
  inf.datos.difTipo = 'A';
  assert.match(V.conclusionSugerida(inf), /NO cumple/);
  inf.datos.difTipo = 'B'; inf.datos.mediciones.push({ prot: 'C32', aFT: '0,2' });
  assert.match(V.conclusionSugerida(inf), /NO cumple: 1 medición/);
});

test('FV aislada antigua sin strings sigue funcionando', () => {
  const inf = V.nuevoInforme('fvAislada', { hoy: '2026-12-05' });
  delete inf.datos.strings;
  inf.secciones.flatMap((s) => s.items).forEach((it) => { it.estado = 'ok'; });
  assert.match(V.conclusionSugerida(inf), /ITG RIC N°9\.1/);
});

test('Guías de medición: cada tipo de informe tiene las suyas', () => {
  for (const tipo of Object.keys(V.TIPOS_INFORME)) {
    assert.ok(GUIAS_TIPO[tipo]?.length, tipo);
    for (const k of GUIAS_TIPO[tipo]) {
      const G = GUIAS_MEDICION[k];
      assert.ok(G, `${tipo}: ${k}`);
      assert.ok(G.titulo && G.ref && G.equipo && G.criterio && G.pasos.length >= 2, k);
    }
  }
  assert.match(GUIAS_MEDICION.aislacionFV.criterio, /250 V y mínimo 0,5 MΩ/);
  assert.match(GUIAS_MEDICION.aislacion.criterio, /0,5 MΩ a 500 V/);
});
