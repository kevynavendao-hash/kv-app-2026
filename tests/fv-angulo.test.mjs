import assert from 'node:assert/strict';
import test from 'node:test';
import * as FV from '../fv.js';
import * as MF from '../modelos-fv.js';

test('ángulo: Santiago da cerca de 32° y el orden de pérdidas tiene sentido', () => {
  const r = FV.analisisAngulo({ lat: 33.45, hsp: 5 });
  assert.ok(r.optimo > 30 && r.optimo < 34, `óptimo ${r.optimo}`);
  assert.ok(r.lorenzo.perdida < 1, 'Lorenzo pierde menos de 1 %');
  assert.ok(r.perdidaHorizontal > 9 && r.perdidaHorizontal < 14, `horizontal ${r.perdidaHorizontal}`);
  assert.ok(r.invierno > r.optimo && r.verano < r.optimo);
  const [n, ne, e, se, s] = r.porOrientacion.map((x) => x.perdida);
  assert.ok(n < 0.5 && n < ne && ne < e && e < se && se < s);
  assert.equal(r.caso, null);
});

test('ángulo: el caso del techo y la latitud', () => {
  const r = FV.analisisAngulo({ lat: 33.45, hsp: 5, beta: 20, az: 45 });
  assert.equal(r.caso.beta, 20);
  assert.ok(r.caso.perdida > 2 && r.caso.perdida < 10);
  assert.ok(r.caso.factor > 1);
  // Más al sur, más inclinación
  assert.ok(FV.inclinacionOptima({ lat: 53.16, hsp: 2.6 }).beta > FV.inclinacionOptima({ lat: 18.48, hsp: 5.6 }).beta);
  // Este y oeste son simétricos
  const este = FV.radiacionPlano({ lat: 33.45, hsp: 5, beta: 30, az: 90 }).plano;
  const oeste = FV.radiacionPlano({ lat: 33.45, hsp: 5, beta: 30, az: 270 }).plano;
  assert.ok(Math.abs(este - oeste) / este < 0.001);
});

test('ángulo: utilidades de orientación y pendiente', () => {
  assert.equal(FV.azimutDe('NE'), 45);
  assert.equal(FV.azimutDe('otra', -45), 315);
  assert.equal(FV.nombreOrientacion(270), 'Oeste');
  assert.ok(Math.abs(FV.gradosDesdePct(100) - 45) < 1e-9);
  assert.equal(FV.hspCercana(33.4), 5.0);
});

test('modelos: lista común, aplicar, guardar propios y borrar', () => {
  const state = {};
  const ops = MF.opcionesModelo(state, 'inversor', 'tri');
  assert.equal(ops[0][0], '');
  assert.ok(ops.every(([id]) => !id || MF.buscarModelo(state, 'inversor', id).fase === 'tri'));
  const dest = {};
  assert.ok(MF.aplicarModelo(state, 'panel', 'ja-jam72s30-550', dest, { mapa: { area: 'areaPanel' } }));
  assert.equal(dest.Wp, '550');
  assert.ok(dest.areaPanel && !('area' in dest));
  assert.match(MF.guardarModelo(state, 'panel', '', dest).error, /nombre/);
  assert.match(MF.guardarModelo(state, 'panel', 'X', { Wp: '400' }).error, /Faltan/);
  const g = MF.guardarModelo(state, 'panel', 'Mi panel', { Wp: '450', Voc: '41,2', Vmp: '34,5', Isc: '13,9' });
  assert.ok(g.id.startsWith('u:'));
  assert.equal(MF.buscarModelo(state, 'panel', g.id).Voc, 41.2);
  assert.equal(MF.opcionesModelo(state, 'panel')[1][1], '⭐ Mi panel');
  // Mismo nombre actualiza, no duplica
  MF.guardarModelo(state, 'panel', 'mi panel', { Wp: '455', Voc: '41,2', Vmp: '34,5', Isc: '13,9' });
  assert.equal(MF.propios(state, 'panel').length, 1);
  assert.ok(MF.borrarModelo(state, 'panel', g.id));
  assert.equal(MF.propios(state, 'panel').length, 0);
});

test('inversor: corriente de trabajo (Impp) y cortocircuito por MPPT', () => {
  // Panel JA Solar JAM72S30-550 con Growatt MIN 6000TL-X (13,5 A y 16,9 A por MPPT, fichas de los fabricantes)
  const base = { Wp: 550, Voc: 49.9, Vmp: 41.96, Isc: 14, Imp: 13.11, coefVoc: -0.275, coefP: -0.35, Tmin: -5, Tcel: 70, Ns: 6, nMppt: 2, Pac: 6, Vmax: 550, mpptMin: 80, mpptMax: 550, ImaxMppt: 13.5, IscMppt: 16.9 };
  const r1 = FV.verificarInversor({ ...base, Np: 1 });
  assert.equal(r1.ok.operacion, true);
  assert.equal(r1.ok.corriente, true);
  const r2 = FV.verificarInversor({ ...base, Np: 2 });
  assert.equal(r2.ok.operacion, false); // 26,2 A > 13,5 A: recorta
  assert.equal(r2.ok.corriente, false); // 28 A > 16,9 A
  const r3 = FV.verificarInversor({ ...base, Np: 1, Imp: null });
  assert.equal(r3.ok.operacion, null);
});

test('fvInstalacion: la inclinación y la orientación cambian la radiación y los paneles', () => {
  const base = { kWhMes: 600, ciudad: 'Santiago', sistema: 'mono', Ldc: 20, Lac: 15 };
  const h = FV.fvInstalacion(base);
  const opt = FV.fvInstalacion({ ...base, incl: 32, az: 0 });
  const sur = FV.fvInstalacion({ ...base, incl: 30, az: 180 });
  assert.equal(h.plano, null);
  assert.ok(opt.hsp > h.hsp && opt.dim.n <= h.dim.n);
  assert.ok(opt.plano.perdida < 0.5);
  assert.ok(sur.hsp < h.hsp && sur.dim.n > h.dim.n);
  assert.ok(FV.fvInstalacion({ ...base, ciudad: null, hsp: 5, incl: 30 }).faltan[0].includes('latitud'));
});

test('leerMensual: lee los 12 meses del Explorador Solar, diarios o mensuales', () => {
  assert.equal(FV.leerMensual(''), null);
  assert.ok(FV.leerMensual('5; 6; 7').error.includes('3 valores'));
  const d = FV.leerMensual('7,9; 7,1; 5,8; 4,1; 2,8; 2,2; 2,5; 3,3; 4,6; 6,0; 7,3; 7,9');
  assert.equal(d.unidad, 'dia');
  assert.equal(d.mesMin, 'junio');
  assert.equal(d.min, 2.2);
  assert.ok(d.prom > 5 && d.prom < 5.4);
  // Totales mensuales (kWh/m² mes) se pasan a diarios
  const m = FV.leerMensual(d.dia.map((x, i) => (x * FV.DIAS_MES[i]).toFixed(2)).join(' '));
  assert.equal(m.unidad, 'mes');
  assert.ok(Math.abs(m.prom - d.prom) < 0.01);
});

test('fvInstalacion: la radiación sobre los paneles se usa directo, sin ciudad', () => {
  const r = FV.fvInstalacion({ kWhMes: 600, ciudad: null, hspPlano: 5.5, incl: 30, sistema: 'mono', Ldc: 20, Lac: 15 });
  assert.equal(r.faltan, undefined);
  assert.equal(r.hsp, 5.5);
});
