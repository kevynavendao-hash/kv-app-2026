import assert from 'node:assert/strict';
import test from 'node:test';
import * as EV from '../ev.js';
import * as BESS from '../bess.js';
import { exigenciasFV } from '../fv.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('cargador 7,4 kW: protección a 1,10 · In y mínimo 2,5 mm²', () => {
  const r = EV.circuitoRecarga({ modo: 3, In: 32, sistema: 'mono' });
  near(r.Iajuste, 35.2);
  assert.equal(r.Iprot, 40);
  assert.equal(r.polos, 2);
  assert.ok(r.S >= 6 && r.Iz >= 40);
  assert.equal(r.dif.tipo, 'B');
});
test('cargador con RDC-DD integrado: diferencial tipo A 30 mA', () => {
  const r = EV.circuitoRecarga({ modo: 3, In: 16, sistema: 'tri', protDCIntegrada: true });
  assert.equal(r.dif.tipo, 'A'); assert.equal(r.dif.mA, 30); assert.equal(r.polos, 4); assert.equal(r.aislacion, '0,6/1 kV');
});
test('sobre 100 kW se permite 300 mA', () => assert.equal(EV.diferencialRecarga({ modo: 4, Ptotal: 150 }).mA, 300));
test('modo 2: protección de al menos 16 A', () => assert.equal(EV.circuitoRecarga({ modo: 2, In: 10, sistema: 'mono' }).Iprot, 16));
test('modo 1: protección de 10 A', () => assert.equal(EV.circuitoRecarga({ modo: 1, In: 8, sistema: 'mono' }).Iprot, 10));
test('caída larga sube la sección', () => {
  const r = EV.circuitoRecarga({ modo: 3, In: 32, sistema: 'mono', L: 60 });
  assert.ok(r.caida.pct <= 3); assert.equal(r.limita, 'caida');
});
test('demanda IRVE sin SGC es factor 1', () => near(EV.demandaIRVE({ kWSave: 44.4 }).demanda, 44.4));
test('demanda IRVE privada con SGC (tabla 15.1)', () => {
  const d = EV.demandaIRVE({ tipo: 'privado', kWSave: 150, sgc: true, fGestion: 0.5 });
  near(d.demanda, 10 + 110 * 0.5 + 30 * 0.3); near(d.instalada, 75);
});
test('alimentador IRVE mínimo 4 mm²', () => assert.equal(EV.alimentadorIRVE({ kW: 3, sistema: 'mono' }).S, 4));
test('exigencias IRVE', () => {
  const e = EV.exigenciasIRVE({ modo: 3, ubicacion: 'exterior', vivienda: false, publico: true, Ptotal: 22 });
  assert.equal(e.ip, 'IP54'); assert.ok(e.dps); assert.ok(e.termografia); assert.equal(e.lux, 20);
  assert.equal(EV.exigenciasIRVE({ ubicacion: 'exterior', vivienda: true }).ip, 'IP44');
});

test('BESS: clase de tensión (REX 33.038, punto 5.9)', () => {
  assert.equal(BESS.claseTension(48).id, 'mbt');
  assert.equal(BESS.claseTension(100).id, 'bt');
  assert.equal(BESS.claseTension(400).id, 'at');
});
test('BESS dentro de la vivienda: solo litio hasta 20 kWh', () => {
  assert.ok(BESS.exigenciasUbicacion({ ubicacion: 'interior', quimica: 'litio', kWh: 10 }).permitido);
  assert.ok(!BESS.exigenciasUbicacion({ ubicacion: 'interior', quimica: 'litio', kWh: 25 }).permitido);
  assert.ok(!BESS.exigenciasUbicacion({ ubicacion: 'interior', quimica: 'plomo', kWh: 5 }).permitido);
  assert.ok(BESS.exigenciasUbicacion({ ubicacion: 'caseta', quimica: 'plomo', kWh: 100 }).permitido);
});
test('BESS energía utilizable', () => { near(BESS.resumenBESS({ quimica: 'litio', kWh: 10 }).util, 9); near(BESS.resumenBESS({ quimica: 'plomo', kWh: 10 }).util, 8); });
test('módulos en paralelo (anexo D 4.1)', () => {
  const m = BESS.modulosParalelo({ Pnom: 5000, Ppeak: 10000, Vbanco: 51.2, Idc: 100, Idp: 200 });
  near(m.Inom, 97.66); assert.equal(m.nNom, 1); assert.equal(m.n, 1);
  assert.equal(BESS.modulosParalelo({ Pnom: 8000, Vbanco: 48, Idc: 100 }).n, 2);
});
test('carga plomo: 2 · I10 y tensiones del banco', () => {
  const c = BESS.cargaPlomo({ C10: 200, nSerie: 4, Vabs: 14.4, Vflot: 13.6 });
  assert.equal(c.Imax, 40); near(c.Vabs, 57.6); near(c.Vflot, 54.4);
});
test('ventilación plomo (anexo C)', () => {
  const v = BESS.ventilacionPlomo({ nCeldas: 24, C10: 200, Igas: 8 });
  near(v.Q, 49 * 0.42e-3 * 1.095 * 5 * 24 * 8 * 200 * 1e-3, 1e-6);
  near(v.A, v.Q * 27.78, 0.05);
});
test('Modbus: varios inversores sobre 20 kW', () => {
  assert.ok(exigenciasFV({ P: 15, Pac: 5, nInv: 5 }).modbus);
  assert.ok(!exigenciasFV({ P: 5, Pac: 5 }).modbus);
  assert.ok(exigenciasFV({ P: 6, Pac: 6 }).modbus);
});

test('modos 1, 2 y 4: diferencial «al menos tipo A» (RIC N°15, 12.5.2, 12.5.3 y 12.5.6), no solo tipo A', () => {
  for (const modo of [1, 2, 4]) assert.match(EV.diferencialRecarga({ modo }).txt, /al menos tipo A/);
  assert.doesNotMatch(EV.diferencialRecarga({ modo: 4 }).txt, /30 mA como mínimo/);
});
