import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../memoria.js';
import * as R from '../memoria-ric.js';

const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);

test('tipo de instalación: se deduce de las casillas antiguas y del origen', () => {
  assert.equal(R.tipoDe({}), 'industrial');
  assert.equal(R.tipoDe({ origen: 'instalacion' }), 'vivienda');
  assert.equal(R.tipoDe({ exigencias: { edificio: true } }), 'edificio');
  assert.equal(R.tipoDe({ tipo: 'asistencial' }), 'asistencial');
  assert.deepEqual(R.exigenciasDe({ tipo: 'reunion', sistemas: { mt: true } }), { edificio: false, reunion: true, explosivo: false, mt: true });
  assert.ok(R.pliegosAplicables({ tipo: 'asistencial', sistemas: { ev: true } }).includes('RIC N°11'));
  assert.ok(R.pliegosAplicables({ tipo: 'asistencial', sistemas: { ev: true } }).includes('RIC N°15'));
});

test('contenido exigido: sobre 20 kW pide selectividad, iluminación y la puesta a tierra completa', () => {
  const m = M.ejemploTaller();
  const v = R.contenidoExigido(m, M.calcularMemoria(m));
  const ids = v.items.map((x) => x.id);
  for (const id of ['desc', 'ubic', 'suministro', 'dist', 'pdc', 'selectividad', 'ilum', 'pt-registro', 'pt-curva', 'pt-rpt', 'cubic', 'ivi']) assert.ok(ids.includes(id), id);
  assert.ok(v.obligatoria && v.sobre20);
  assert.equal(v.items.find((x) => x.id === 'pt-rpt').estado, 'ok');
  assert.equal(v.items.find((x) => x.id === 'ivi').estado, 'adjunto');
});

test('contenido exigido: vivienda chica no pide selectividad; edificio pide shaft; asistencial pide listado de emergencia', () => {
  const m = M.memoriaVacia(); m.tipo = 'vivienda';
  m.tableros[0].circuitos = [{ id: 'a', nombre: 'Alumbrado', cant: '1', centros: '10', W: '20', fp: '1', eta: '1', fases: '1' }];
  let ids = R.contenidoExigido(m, M.calcularMemoria(m)).items.map((x) => x.id);
  assert.ok(!ids.includes('selectividad') && !ids.includes('shaft') && !ids.includes('emerg'));
  m.tipo = 'edificio'; ids = R.contenidoExigido(m, M.calcularMemoria(m)).items.map((x) => x.id);
  assert.ok(ids.includes('shaft'));
  m.tipo = 'asistencial'; ids = R.contenidoExigido(m, M.calcularMemoria(m)).items.map((x) => x.id);
  assert.ok(ids.includes('asist') && ids.includes('emerg') && ids.includes('alumbrado-emerg'));
  m.tipo = 'vivienda'; m.sistemas = { mt: true }; ids = R.contenidoExigido(m, M.calcularMemoria(m)).items.map((x) => x.id);
  assert.ok(ids.includes('selectividad'), 'empalme en MT pide selectividad aunque sea chica');
});

test('Ik en cada tablero: el de entrada es la del cortocircuito y baja aguas abajo', () => {
  const m = M.ejemploTaller();
  const r = M.calcularMemoria(m);
  const ik = R.ikTableros(r);
  cerca(ik.tg.Ik, r.cc.Ik3, 1e-9);
  // T.D.A.1: 9 m de 4 mm² desde el T.G. → R suma 0,018 · 9 / 4 = 40,5 mΩ y X 0,08 · 9 = 0,72 mΩ
  cerca(ik.tda1.R, r.cc.R + 40.5, 1e-6);
  cerca(ik.tda1.X, r.cc.X + 0.72, 1e-6);
  assert.ok(ik.tdc.Ik < ik.tda1.Ik && ik.tda1.Ik < ik.tg.Ik);
  assert.equal(ik.tg.pdcMin, 10); // 6,36 kA → 10 kA
  assert.equal(ik.tg.cumplePdc, true); // 25 kA proyectado
});

test('selectividad entre tableros: mismo disyuntor arriba y abajo no es selectivo', () => {
  const m = M.ejemploTaller();
  const sel = R.selectividadTableros(M.calcularMemoria(m));
  const tdf = sel.find((x) => x.abajo === 'T.D.F.');
  assert.equal(tdf.s.tipo, 'nula');
  assert.equal(sel.find((x) => x.abajo === 'T.D.A.3').s.tipo, 'total');
});

test('esfuerzo en barras: IEC 60865 simplificado', () => {
  const b = R.esfuerzoBarras({ Ik: 20, R: 5, X: 15, b: 60, e: 10, a: 100, l: 500 });
  cerca(b.kappa, 1.02 + 0.98 * Math.exp(-1), 1e-9);
  cerca(b.ip, b.kappa * Math.SQRT2 * 20, 1e-9);
  cerca(b.F, 0.2 * (Math.sqrt(3) / 2) * b.ip ** 2 * 5, 1e-6);
  cerca(b.sigma, (0.73 * b.F * 500) / (8 * 1000), 1e-6);
  assert.equal(b.cumple, true);
  // Tablero sobre 500 A aparece en la lista de barras
  const m = M.ejemploTaller(); m.tableros[0].Id = '630';
  const r = M.calcularMemoria(m);
  assert.equal(R.barrasTableros(r).length, 1);
  assert.ok(R.contenidoExigido(m, r).items.some((x) => x.id === 'barras' && x.estado === 'falta'));
});

test('resistencia de puesta a tierra medida: valor al 61,8 % y meseta', () => {
  const r = R.medicionRPT({ filas: [{ d: '10', R: '4' }, { d: '40', R: '5' }, { d: '60', R: '5.2' }, { d: '75', R: '5.4' }, { d: '90', R: '9' }], dC: '100', D: '15' });
  cerca(r.R, 5.2 + (0.2 * 1.8) / 15, 1e-9);
  cerca(r.r72, 5.2 + (0.2 * 12) / 15, 1e-9);
  assert.equal(r.meseta, true);
  assert.equal(r.Dmin, 90);
  assert.equal(r.cumpleDist, true);
  assert.equal(R.medicionRPT({ filas: [{ d: '5', R: '1' }] , dC: 50 }).R, null);
});

test('Wenner: es Schlumberger con n = 1 (ρa = 2π · a · R)', () => {
  const ti = M.tierra({ metodo: 'wenner', med: [{ n: '', a: '2', R: '10' }] });
  cerca(ti.med[0].rho, 2 * Math.PI * 2 * 10, 1e-9);
  cerca(ti.med[0].L, 3, 1e-9);
});

test('distancias de seguridad según el tipo y los sistemas', () => {
  const base = R.distanciasSeguridad({ tipo: 'industrial' }).map((x) => x.id);
  assert.ok(base.includes('trabajo') && !base.includes('banos') && !base.includes('se-pasillo'));
  const ed = R.distanciasSeguridad({ tipo: 'edificio', sistemas: { mt: true } }).map((x) => x.id);
  assert.ok(ed.includes('banos') && ed.includes('empalmes') && ed.includes('se-pasillo'));
  assert.ok(R.distanciasSeguridad({ tipo: 'explosivo' }).some((x) => x.id === 'zonas'));
});

test('cubicación: tableros, conductores por sección, ductos y malla', () => {
  const m = M.ejemploTaller();
  const l = R.cubicacion(m, M.calcularMemoria(m));
  assert.ok(l.some((x) => x.item === 'Tablero T.G.'));
  // Alimentador del T.G.: 32 m × 5 conductores × 1,1 = 176 m de 120 mm²
  assert.equal(l.find((x) => x.item.startsWith('Conductor de cobre 120 mm²')).cant, 176);
  assert.equal(l.find((x) => x.item.startsWith('Uniones exotérmicas')).cant, 121);
  m.cubicacion = [{ item: 'Luminaria LED 150 W', unidad: 'c/u', cant: '15' }];
  m.cubicacionAuto = false;
  assert.deepEqual(R.cubicacion(m, M.calcularMemoria(m)), [{ item: 'Luminaria LED 150 W', unidad: 'c/u', cant: 15, auto: false }]);
});

test('iluminación por recinto y emergencia con grupo electrógeno', () => {
  const m = M.ejemploTaller();
  const il = R.iluminacionRecintos(m.iluminacion);
  assert.equal(il.length, 2);
  assert.ok(il.every((x) => x.cumple));
  const e = R.emergenciaDe({ emergencia: { fuente: 'grupo', kW: '40', grupo: '1' } }, M.calcularMemoria(m));
  assert.ok(e.ge.Sgen >= 50);
  assert.ok(e.ge.litrosRIC > 0);
});
