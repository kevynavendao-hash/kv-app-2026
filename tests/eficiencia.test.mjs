import assert from 'node:assert/strict';
import test from 'node:test';
import * as EF from '../eficiencia.js';

test('exenciones del RIC N°14 (2.3)', () => {
  assert.equal(EF.aplicaRIC14({ uso: 'oficinas', sup: 2000 }).aplica, false);
  assert.equal(EF.aplicaRIC14({ uso: 'oficinas', sup: 3000 }).aplica, true);
  assert.equal(EF.aplicaRIC14({ uso: 'comercial', sup: 2000 }).aplica, true);
  const r = EF.aplicaRIC14({ uso: 'residencial', sup: 6000, supVivienda: 80, pisos: 4 });
  assert.ok(r.aplica && r.viviendaExenta && r.comunExento);
  assert.equal(EF.aplicaRIC14({ uso: 'residencial', sup: 6000, pisos: 12, supComun: 1500 }).comunExento, false);
});

test('caída, sensores, estacionamientos, rieles y medición', () => {
  const r = EF.ric14({ uso: 'oficinas', sup: 4800, dvAlim: 2.4, dvRamal: 2.6, supCtrl: 900, supEst: 1500, rieles: 24, clima: true, ascensor: false });
  assert.equal(r.caida.cumpleAlim, false); assert.equal(r.caida.cumpleRamal, true);
  assert.equal(r.sensores, 5); assert.equal(r.zonasEst, 5); assert.equal(r.Priel, 2400);
  assert.equal(r.pruebas, 'todos');
  assert.ok(r.medicion.some((m) => m.id === 'clima') && !r.medicion.some((m) => m.id === 'ascensor'));
  assert.equal(EF.ric14({ sup: 5000, supCtrl: 1800 }).pruebas, 'muestra');
});
