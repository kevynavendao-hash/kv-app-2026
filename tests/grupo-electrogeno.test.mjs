import assert from 'node:assert/strict';
import test from 'node:test';
import * as GE from '../grupo-electrogeno.js';
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('pérdida por altura y temperatura', () => {
  near(GE.factorSitio({ h: 2000, T: 45 }).f, 0.9 * 0.97);
  assert.equal(GE.factorSitio({ h: 800, T: 35 }).f, 1);
  near(GE.factorSitio({ h: 3000, T: 50, manual: 20 }).f, 0.8);
  // base en condiciones ISO 8528-1
  near(GE.factorSitio({ h: 610, T: 30, hBase: 110, TBase: 25 }).f, 0.95 * 0.97);
});

test('partida del motor: la caída llega justo al límite con los kVA mínimos', () => {
  const m = GE.kvaPartida({ PkW: 30, kIa: 7, partida: 'directa' });
  near(m.Sn, 30 / (0.9 * 0.85));
  const S = GE.kvaParaCaida({ Sst: m.Sst, Xd: 0.25, dMax: 0.15 });
  near(GE.caidaPartida({ Sst: m.Sst, Sgen: S, Xd: 0.25 }), 0.15);
  // estrella-triángulo y partidor suave bajan los kVA de partida
  near(GE.kvaPartida({ PkW: 30, partida: 'yd' }).Sst, m.Sst / 3);
  near(GE.kvaPartida({ PkW: 30, partida: 'suave', limiteSuave: 3.5 }).Sst, m.Sn * 3.5);
});

test('ejemplo: edificio de 120 kW con bomba de 15 kW', () => {
  const r = GE.grupoElectrogeno({ P: 120, fp: 0.85, margen: 10, regimen: 'esp', clase: 'G2', h: 600, T: 32,
    motor: { PkW: 15, partida: 'directa' }, Xd: 0.2, grupoRIC: 1, tToma: 10, ruido: 75, dRef: 7, dRec: 20, zona: 'II' });
  near(r.kW, 132); near(r.kVAcarga, 165);
  assert.equal(r.Sgen, 175); assert.equal(r.manda, 'carga');
  assert.ok(r.cumpleCaida && r.dU < 0.2);
  assert.ok(r.ric08.automatica && r.ric08.cumpleTiempo && !r.ric08.ups);
  near(r.litrosRIC, 0.27 * 140 * 2);
  near(r.ruido.Lrec, 75 - 20 * Math.log10(20 / 7));
  assert.equal(r.ruido.cumpleNoche, false);
  near(GE.ruidoA({ L: 75, d1: 7, d2: r.ruido.dNoche }), 45);
});

test('la partida del motor puede mandar en el tamaño', () => {
  const r = GE.grupoElectrogeno({ P: 20, fp: 0.9, clase: 'G3', motor: { PkW: 30, partida: 'directa' }, Xd: 0.25 });
  assert.equal(r.manda, 'motor');
  assert.ok(r.dU <= 0.15 + 1e-9);
  const suave = GE.grupoElectrogeno({ P: 20, fp: 0.9, clase: 'G3', motor: { PkW: 30, partida: 'suave', limiteSuave: 3 }, Xd: 0.25 });
  assert.ok(suave.Sgen < r.Sgen);
});

test('régimen, horas, media de 24 h y factor de potencia', () => {
  assert.equal(GE.grupoElectrogeno({ P: 50, regimen: 'esp', horas: 300 }).excedeHoras, true);
  assert.equal(GE.grupoElectrogeno({ P: 50, regimen: 'ltp', horas: 300 }).excedeHoras, false);
  const prp = GE.grupoElectrogeno({ P: 100, regimen: 'prp', media: 90 });
  near(prp.kW, 100 * 0.9 / 0.7); assert.equal(prp.manda, 'media');
  // con cos φ 0,7 los kVA mandan sobre los kW
  const fp = GE.grupoElectrogeno({ P: 100, fp: 0.7 });
  near(fp.kVAcarga, 100 / 0.7); assert.equal(fp.manda, 'fp');
});

test('RIC N°08: grupo 2 pide UPS y el tiempo de toma de carga del grupo 1', () => {
  assert.equal(GE.grupoElectrogeno({ P: 30, grupoRIC: 2 }).ric08.ups, true);
  assert.equal(GE.grupoElectrogeno({ P: 30, grupoRIC: 1, tToma: 20 }).ric08.cumpleTiempo, false);
  assert.equal(GE.grupoElectrogeno({ P: 30, grupoRIC: 0, tToma: 60 }).ric08.cumpleTiempo, true);
  assert.equal(GE.grupoElectrogeno({ P: 30, grupoRIC: 'no' }).ric08, null);
  // en emergencia la autonomía es al menos 120 min (8.8.2)
  assert.equal(GE.grupoElectrogeno({ P: 30, grupoRIC: 1, autonomia: 1 }).autonomia, 2);
});
