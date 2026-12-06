import assert from 'node:assert/strict';
import test from 'node:test';
import * as IL from '../iluminacion.js';
import * as TR from '../transformador.js';
import * as CC from '../cortocircuito.js';
import * as MT from '../mantenimiento.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('iluminación: índice del local y factor de utilización', () => {
  near(IL.indiceLocal({ a: 8, b: 6, h: 1.75 }), 48 / (1.75 * 14), 1e-9);
  near(IL.factorUtilizacion(1), 0.52, 1e-9);
  near(IL.factorUtilizacion(1.125), (0.52 + 0.57) / 2, 1e-9);
  near(IL.factorUtilizacion(2, 'medio'), 0.66 * 0.88, 1e-9);
  assert.equal(IL.factorUtilizacion(0), null);
});

test('iluminación: oficina de 8 × 6 m a 500 lux con paneles de 3.600 lm', () => {
  const r = IL.lumenes({ a: 8, b: 6, hTecho: 2.6, hTrabajo: 0.85, Em: 500, flujo: 3600, potencia: 36, fm: 0.8 });
  near(r.h, 1.75); near(r.k, 1.959, 0.001);
  near(r.flujoTotal, (500 * 48) / (r.CU * 0.8), 1e-6);
  assert.equal(r.Nmin, Math.ceil(r.flujoTotal / 3600));
  assert.ok(r.N >= r.Nmin && r.EmReal >= 500);
  assert.equal(r.dist.nA * r.dist.nB, r.N);
  near(r.veei, (r.P * 100) / (48 * r.EmReal), 1e-9);
  near(r.eficacia, 100);
});

test('iluminación: niveles del anexo 10.1', () => {
  assert.equal(IL.recinto('ofi-escritura').Em, 500);
  assert.equal(IL.recinto('edu-aula').Em, 300);
  assert.equal(IL.recinto('circ-pasillo').Em, 100);
  assert.ok(IL.recinto('viv-living').orientativo);
  assert.equal(IL.lumenes({ a: 5, b: 4, hTecho: 0.8, hTrabajo: 0.85, Em: 300, flujo: 1000 }), null);
});

test('transformador: corrientes de placa de 150 kVA 12.000/400 V', () => {
  const p = TR.placa({ tri: true, S: 150, V1: 12000, V2: 400, ucc: 4 });
  near(p.a, 30); near(p.I1, 7.217, 0.001); near(p.I2, 216.5, 0.1); near(p.Ik2, 5412.6, 0.5);
  near(TR.placa({ tri: false, S: 5, V1: 220, V2: 24 }).I2, 208.33, 0.01);
});

test('transformador: ensayos de vacío y cortocircuito monofásicos', () => {
  const v = TR.ensayoVacio({ V0: 220, I0: 0.5, P0: 33 });
  near(v.fp0, 0.3); near(v.Rfe, 220 * 220 / 33); near(v.Xm, 220 / (0.5 * Math.sqrt(1 - 0.09)), 0.01);
  const c = TR.ensayoCortocircuito({ Vcc: 20, Icc: 10, Pcc: 120, Vn: 500, In: 10 });
  near(c.ucc, 4); near(c.Zeq, 2); near(c.Req, 1.2); near(c.Xeq, 1.6); near(c.fpcc, 0.6);
  // ensayo a media corriente: las pérdidas suben con el cuadrado
  near(TR.ensayoCortocircuito({ Vcc: 10, Icc: 5, Pcc: 30, Vn: 500, In: 10 }).PcuN, 120);
});

test('transformador: rendimiento y carga óptima', () => {
  const r = TR.rendimiento({ S: 100, P0: 300, Pcu: 1200, carga: 1, fp: 1, ucc: 4 });
  near(r.eta, (100000 / 101500) * 100, 1e-6);
  near(r.cOpt, 0.5);
  near(r.eps, 1.2, 1e-9); // con fp 1 solo la parte resistiva: uR = 1,2 %
});

test('cortocircuito: empalme trifásico de 5 kA con alimentador y circuito', () => {
  const src = CC.fuente({ modo: 'empalme', tri: true, Ik: 5, U: 380 });
  // sin cables la Ik en el tablero es la del empalme
  near(CC.cortocircuitoPunto({ src }).IkTab, 5, 1e-6);
  const r = CC.cortocircuitoPunto({ src, alim: { L: 25, S: 16 }, circ: { L: 35, S: 2.5 }, curva: 'C', In: 16, Icu: 6 });
  assert.ok(r.IkTab < 5 && r.IkTab > 3);
  assert.equal(r.rupturaOk, true);
  assert.equal(r.disparo, 160);
  assert.ok(r.IkMin * 1000 > 160 && r.magneticoOk);
  assert.ok(r.LmaxCirc > 35);
  // en el largo máximo la corriente mínima es justo la de disparo
  const enLimite = CC.cortocircuitoPunto({ src, alim: { L: 25, S: 16 }, circ: { L: r.LmaxCirc, S: 2.5 }, curva: 'C', In: 16 });
  near(enLimite.IkMin * 1000, 160, 0.5);
});

test('cortocircuito: transformador de 630 kVA, ucc 4 %, sin cables', () => {
  const src = CC.fuente({ modo: 'trafo', S: 630, ucc: 4, U: 400 });
  const r = CC.cortocircuitoPunto({ src, Icu: 10 });
  near(r.IkTab, (1.05 * 909.3) / 0.04 / 1000, 0.05); // ≈ 23,9 kA
  assert.equal(r.rupturaOk, false);
});

test('cortocircuito: monofásico usa el bucle de ida y vuelta', () => {
  const src = CC.fuente({ modo: 'empalme', tri: false, Ik: 3, U: 220 });
  const r = CC.cortocircuitoPunto({ src, circ: { L: 30, S: 2.5 }, curva: 'B', In: 10 });
  near(r.IkTab, 3, 1e-6);
  assert.ok(r.IkMin < 0.6);
});

test('termografía: prioridad NETA', () => {
  assert.equal(MT.prioridadTermografia({ T: 41.5, Tref: 41 }).estado, 'Normal');
  assert.equal(MT.prioridadTermografia({ T: 43, Tref: 41 }).nivel, 4);
  assert.equal(MT.prioridadTermografia({ T: 50, Tref: 41 }).nivel, 3);
  assert.equal(MT.prioridadTermografia({ T: 68, Tref: 41 }).nivel, 1);
  assert.equal(MT.prioridadTermografia({ T: 55, Tref: 25, comparacion: 'ambiente' }).nivel, 2);
  assert.equal(MT.prioridadTermografia({ T: 70, Tref: 25, comparacion: 'ambiente' }).nivel, 1);
  near(MT.corregirCarga({ dT: 10, Imedida: 20, Inominal: 40 }), 40);
});

test('plan de mantenimiento: cada tarea tiene frecuencia y tipo válidos', () => {
  for (const p of Object.values(MT.PLANES)) {
    assert.ok(p.tareas.length >= 5 && p.ref);
    for (const [f, t, txt] of p.tareas) { assert.ok(f in MT.FRECUENCIAS, txt); assert.ok(t in MT.TIPOS_TAREA, txt); }
  }
});
