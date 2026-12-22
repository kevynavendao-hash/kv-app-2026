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
  const e = EV.exigenciasIRVE({ modo: 3, ubicacion: 'exterior', servicio: 'publico', Ptotal: 22 });
  assert.equal(e.ip, 'IP54'); assert.ok(e.dps); assert.ok(e.termografia); assert.equal(e.lux, 20);
  assert.equal(EV.exigenciasIRVE({ ubicacion: 'exterior', servicio: 'vivienda' }).ip, 'IP44');
  assert.equal(EV.exigenciasIRVE({ ubicacion: 'exterior', servicio: 'edificio' }).ip, 'IP44');
});
test('IRVE: conectores y modos según el servicio (RIC N°15, sección 14)', () => {
  const x = (d) => EV.exigenciasIRVE({ ubicacion: 'exterior', ...d });
  // Recarga pública: Tipo 2 sin cable en modo 3 y FF en modo 4; la lista amplia es solo para lo privado
  assert.match(x({ modo: 3, servicio: 'publico' }).conector, /Tipo 2 sin cable.*14\.3\.4/);
  assert.match(x({ modo: 4, servicio: 'publico' }).conector, /FF \(CCS tipo 2\).*14\.3\.5/);
  assert.match(x({ modo: 3, servicio: 'privado' }).conector, /GB\/T AC \(14\.1\.5\.1\)/);
  assert.match(x({ modo: 4, servicio: 'edificio' }).conector, /14\.2\.5\.2/);
  assert.equal(x({ modo: 3, servicio: 'publico' }).parada, '16.3.9');
  assert.equal(x({ modo: 4, servicio: 'publico' }).parada, '16.4.11');
  assert.equal(x({ modo: 4, servicio: 'privado', Ptotal: 150 }).sgcRemoto, '16.4.7');
  assert.equal(x({ modo: 4, servicio: 'privado' }).instalador, 'clase A o B');
  assert.match(x({ modo: 3, servicio: 'edificio' }).extra.join(' '), /\(SGC\).*\(SPA\).*7\.3/);
  // Modo 2 prohibido en recarga pública; modo 1 hasta 10 A
  assert.match(EV.modoNoPermitido({ modo: 2, servicio: 'publico' }), /14\.3\.3/);
  assert.match(EV.modoNoPermitido({ modo: 1, servicio: 'vivienda', In: 16 }), /10 A/);
  assert.equal(EV.modoNoPermitido({ modo: 1, servicio: 'edificio', In: 10 }), null);
  assert.equal(EV.modoNoPermitido({ modo: 2, servicio: 'vivienda', In: 16 }), null);
});
test('IRVE: el tablero existente se revisa según la potencia de la instalación (13.2.3)', () => {
  assert.equal(EV.exigenciasIRVE({ Ptotal: 7.4 }).termografia, null); // sin el dato, depende
  assert.equal(EV.exigenciasIRVE({ Ptotal: 7.4, Pexist: 2 }).termografia, false);
  assert.equal(EV.exigenciasIRVE({ Ptotal: 7.4, Pexist: 6 }).termografia, true);
  assert.equal(EV.exigenciasIRVE({ Ptotal: 22 }).termografia, true);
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
test('BESS: exigencias por lugar, ventilación y capacidad (RGR N°06, 7 a 9)', () => {
  const x = (d) => BESS.exigenciasUbicacion({ quimica: 'litio', kWh: 10, ...d });
  const puntos = (l) => l.map((a) => a.p).join(' ');
  for (const u of Object.keys(BESS.UBICACIONES)) for (const quimica of ['litio', 'plomo']) for (const kWh of [0, 10, 25, 60]) {
    const r = x({ ubicacion: u, quimica, kWh });
    for (const a of [...r.avisos, ...r.comunes, ...r.mayor, ...r.restringidas]) assert.match(a.p, /^(7|8|9|15)\.\d/, a.t);
    assert.equal(r.mayor.length > 0, quimica === 'litio' ? kWh > 20 : kWh > 40, `${u} ${quimica} ${kWh}`);
  }
  // Pared con zona habitable al otro lado (8.6.6) y bodegas o garajes (8.6.5)
  assert.match(puntos(x({ ubicacion: 'exterior' }).avisos), /8\.6\.6/);
  assert.match(puntos(x({ ubicacion: 'anexa' }).avisos), /8\.6\.5 y 8\.5\.6/);
  assert.match(x({ ubicacion: 'sala', quimica: 'plomo' }).avisos.find((a) => /8\.7\.5/.test(a.p)).t, /RF120/);
  // 20 y 40 kWh justos quedan fuera del 7.10 («superior a»)
  assert.equal(x({ ubicacion: 'sala', kWh: 20 }).mayor.length, 0);
  assert.equal(x({ ubicacion: 'sala', quimica: 'plomo', kWh: 40 }).mayor.length, 0);
});
test('BESS: apertura mínima del plomo ácido sin instrucciones del fabricante (RGR N°06, 7.9)', () => {
  assert.deepEqual([5, 14.4, 14.5, 28.8, 30, 40].map((k) => BESS.aberturaMinima(k).cm2), [22, 22, 44, 44, 60, 60]);
  assert.equal(BESS.aberturaMinima(41), null);
  assert.equal(BESS.aberturaMinima(0), null);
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
