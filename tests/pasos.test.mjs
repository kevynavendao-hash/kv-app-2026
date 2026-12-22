import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../memoria.js';
import * as R from '../memoria-ric.js';
import * as P from '../pasos.js';
import * as PP from '../puente-proyecto.js';
import * as CC from '../cortocircuito.js';
import * as SL from '../selectividad.js';

const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);
const SQ3 = Math.sqrt(3);
const tierraTaller = () => { const t = M.ejemploTaller().tierra; return { med: t.med, capas: t.capas, rpt: t.rpt, rptC: t.rptC, rptD: '8.5' }; };

// Proyecto mínimo: empalme trifásico de 380 V con 5 kA, un T.G. a 20 m en 10 mm² y un circuito
function mini({ Ik = '5', L = '20', S = '10', Id = '', curva = 'C', circ = {} } = {}) {
  const m = M.memoriaVacia();
  m.cc = { modo: 'empalme', fases: '3', IkEmp: Ik, c: '1.05', tramos: [{ id: 'x', nombre: 'Alimentador T.G.', L, S, x: '0.08' }] };
  m.tableros[0] = { ...m.tableros[0], L, Id, curva, circuitos: [{ id: 'c1', nombre: 'Enchufes', cant: '1', centros: '10', W: '150', fp: '1', eta: '1', fases: '1', L: '30', S: '2.5', In: '16', curva: 'C', ...circ }] };
  return m;
}

test('Ik mínima: caso resuelto a mano con empalme de 5 kA y 20 m en 10 mm²', () => {
  const m = mini();
  const r = M.calcularMemoria(m);
  // Máxima (memoria): X red = 1,05 · 380 / (√3 · 5) = 46,07 mΩ; R cable = 0,018 · 20 / 10 = 36 mΩ; X cable = 1,6 mΩ
  const Xr = (1.05 * 380) / (SQ3 * 5);
  cerca(r.cc.Ik3, (1.05 * 380) / (SQ3 * Math.hypot(36, Xr + 1.6)), 1e-6);
  cerca(r.cc.Ik3, 3.856, 0.002);
  // Mínima: bucle con el cable de ida y vuelta y caliente: R = 2 · 0,0225 · 20 / 10 = 90 mΩ, X = 46,07 + 3,2 mΩ
  const z = P.bucleTableros(r).tg;
  cerca(z.R, 90, 1e-9); cerca(z.X, Xr + 3.2, 1e-9);
  const p = P.proteccionesTableros(m, r)[0];
  cerca(p.IkMin, (0.95 * 380 / SQ3) / Math.hypot(90, Xr + 3.2), 1e-9);
  cerca(p.IkMin, 2.031, 0.002);
  // Circuito de 30 m en 2,5 mm²: se suman 2 · 0,0225 · 30 / 2,5 = 540 mΩ y 2 · 0,08 · 30 = 4,8 mΩ
  const c = p.circuitos[0];
  cerca(c.IkMin, (0.95 * 380 / SQ3) / Math.hypot(90 + 540, Xr + 3.2 + 4.8), 1e-9);
  assert.equal(c.In, 16); assert.equal(c.disparo, 160); assert.equal(c.magnetico, true);
  assert.equal(c.tLim, 0.4); assert.equal(c.corteOk, true);
});

test('Ik mínima con transformador: T.G. del ejemplo del taller (630 kVA, red de 6,6 kV y 16 kA)', () => {
  const m = M.ejemploTaller();
  const r = M.calcularMemoria(m);
  // Zt = 0,04 · 400² / 630 kVA = 10,159 mΩ; Rt = 7600 / (3 · 909,3²) = 3,064 mΩ; Xred = 400² / (√3 · 6,6 · 16 MVA) = 0,875 mΩ
  const Zt = 0.04 * 400 * 400 / 630e3 * 1e3; const I2 = 630e3 / (SQ3 * 400);
  const Rt = 7600 / (3 * I2 * I2) * 1e3; const Xt = Math.sqrt(Zt * Zt - Rt * Rt); const Xred = 400 * 400 / (SQ3 * 6.6e3 * 16e3) * 1e3;
  // Tramos: 50 m en 35 mm² (x 0,1) y 32 m en 120 mm², ida y vuelta con ρ 0,0225
  const R = Rt + 2 * 0.0225 * (50 / 35 + 32 / 120) * 1e3; const X = Xred + Xt + 2 * (0.1 * 50 + 0.08 * 32);
  const p = P.proteccionesTableros(m, r).find((x) => x.nombre === 'T.G.');
  cerca(p.IkMin, (0.95 * 400 / SQ3) / Math.hypot(R, X), 1e-6);
  cerca(p.IkMin, 2.631, 0.002);
});

test('tiempo de desconexión en TN: 0,4 s en todos los tramos (RIC N°05, 8.7.6.2 y tabla 5.1)', () => {
  assert.equal(P.T_DESCONEXION, 0.4);
  // Los 5 s de la IEC 60364-4-41 (alimentadores y circuitos de más de 32 A) no están en el RIC: solo se explican
  assert.equal(P.soloCumpleIEC(2, 63, true), true);
  assert.equal(P.soloCumpleIEC(2, 40, false), true);
  assert.equal(P.soloCumpleIEC(2, 32, false), false);
  assert.equal(P.soloCumpleIEC(0.3, 63, true), false);
  assert.equal(P.soloCumpleIEC(6, 63, true), false);
  // C16 con 200 A: sobre 10 × In abre en la zona magnética (0,1 s); con 100 A solo el térmico
  assert.equal(P.tiempoDespeje({ In: 16, curva: 'C' }, 200), SL.T_INST_MAX_MCB);
  assert.ok(P.tiempoDespeje({ In: 16, curva: 'C' }, 100) > 0.4);
  // Caja moldeada de 250 A con Im = 2.500 A (10 × In): a 3.000 A (+20 %) es instantáneo
  cerca(P.tiempoDespeje({ tipo: 'mccb', In: 250, Im: 2500 }, 3000), 0.05, 1e-9);
  assert.equal(P.disparoMagnetico({ tipo: 'mccb', In: 250, Im: 2500 }), 3000);
  assert.equal(P.disparoMagnetico({ In: 16, curva: 'B' }), 80);
});

test('protección que no abre a tiempo: circuito largo de 1,5 mm² con C16', () => {
  const m = mini({ circ: { L: '120', S: '1.5' } });
  const r = M.calcularMemoria(m);
  const c = P.proteccionesTableros(m, r)[0].circuitos[0];
  assert.ok(c.IkMin * 1000 < 160);
  assert.equal(c.corteOk, false);
  // Y además In = 16 A > Iz de 1,5 mm²
  assert.equal(c.sobrecargaOk, c.Iz >= 16);
  const e = P.estadoPasos(m, r).find((x) => x.id === 'prot');
  assert.equal(e.estado, 'nocumple');
  assert.ok(e.problemas.some((x) => x.includes('Enchufes') && x.includes('tarda')));
  // En esquema TT el tiempo queda como dato (lo protege el diferencial)
  m.suministro = { esquema: 'TT' };
  assert.equal(P.proteccionesTableros(m, r)[0].circuitos[0].corteOk, null);
});

test('selectividad de la memoria: el Im de caja moldeada se guarda en A y las curvas lo usan como múltiplo de In', () => {
  assert.deepEqual(R.paraCurvas({ tipo: 'mccb', In: 250, Ir: 250, Im: 2000 }), { tipo: 'mccb', In: 250, Ir: 250, Im: 8 });
  assert.deepEqual(R.paraCurvas({ tipo: 'mcb', In: 16, curva: 'C' }), { tipo: 'mcb', In: 16, curva: 'C' });
  const m = M.ejemploTaller();
  const r = M.calcularMemoria(m);
  const s = R.selectividadTableros(r).find((x) => x.arriba === 'T.G.' && x.abajo === 'T.D.F.');
  // Caja moldeada de 250 A arriba con Im = 10 × In: su magnético empieza en 0,8 · 2.500 = 2.000 A, no en 320 kA
  assert.equal(s.A.tipo, 'mccb');
  assert.ok(SL.umbralRapido(R.paraCurvas(s.A))[0] === 2000);
});

test('estado de los pasos: el ejemplo del local comercial pasa todos los pasos', () => {
  const m = P.ejemploLocal(tierraTaller());
  const r = M.calcularMemoria(m);
  const est = P.estadoPasos(m, r);
  assert.equal(est.length, 8);
  for (const e of est) {
    assert.deepEqual(e.problemas, [], `${e.id}: ${e.problemas.join(' ')}`);
    assert.deepEqual(e.faltan.map((x) => x.id), [], e.id);
    assert.equal(e.estado, 'listo', e.id);
  }
  // La Ik del T.G. sale del empalme y de su propio alimentador, que el ejemplo ya puso como tramo
  assert.equal(P.tramoRaizFalta(m, r), null);
  assert.equal(m.cc.tramos[0].S, String(r.tab.tableros.find((t) => t.raiz).alim.S));
});

test('revisar: si cambia una carga después de guardar, los pasos siguientes ya guardados quedan para revisar', () => {
  const m = P.ejemploLocal(tierraTaller());
  let r = M.calcularMemoria(m);
  for (const p of P.PASOS) P.guardarPaso(m, r, p.id, '2026-12-09T00:00:00Z');
  assert.ok(P.estadoPasos(m, r).every((e) => e.estado === 'ok'));
  // Se agrega una máquina de 2 kW al tablero de fuerza
  m.tableros.find((t) => t.id === 'tdf').circuitos.push({ id: 'h2', nombre: 'Máquina', cant: '1', centros: '1', W: '2000', fp: '1', eta: '1', fases: '3', L: '10', S: '4', In: '16', curva: 'C' });
  r = M.calcularMemoria(m);
  const est = Object.fromEntries(P.estadoPasos(m, r).map((e) => [e.id, e.estado]));
  assert.equal(est.suministro, 'ok');
  assert.equal(est.cargas, 'revisar');
  assert.equal(est.conductores, 'revisar');
  assert.equal(est.fp, 'revisar');
  assert.equal(est.prot, 'revisar'); // un circuito más que revisar con su Ik mínima
  assert.equal(est.cc, 'ok'); // las secciones de los alimentadores no cambiaron: la Ik de cada barra es la misma
  assert.equal(est.tierra, 'ok');
  // Al volver a guardar el paso queda al día
  P.guardarPaso(m, r, 'cargas');
  assert.equal(P.estadoPasos(m, r).find((e) => e.id === 'cargas').estado, 'ok');
});

test('tramo hasta el tablero general: se avisa y se completa con su alimentador', () => {
  const m = mini();
  m.cc.tramos = [{ id: 'red', nombre: 'Red a empalme', L: '5', S: '35', x: '0.08' }];
  let r = M.calcularMemoria(m);
  const f = P.tramoRaizFalta(m, r);
  assert.equal(f.L, 20); assert.equal(f.S, r.tab.tableros[0].alim.S);
  assert.ok(P.estadoPasos(m, r).find((e) => e.id === 'cc').avisos.length === 1);
  assert.equal(P.usarTramoRaiz(m, r), true);
  assert.equal(m.cc.tramos.length, 2);
  r = M.calcularMemoria(m);
  assert.equal(P.tramoRaizFalta(m, r), null);
});

test('unilineal desde la memoria: mismos números que las tablas', () => {
  const m = P.ejemploLocal(tierraTaller());
  const r = M.calcularMemoria(m);
  const u = P.unilinealDesdeMemoria(m, r);
  const tabs = u.d.nodos.filter((x) => x.tipo === 'tablero');
  assert.equal(tabs.length, 4);
  assert.equal(u.d.nodos.filter((x) => x.tipo === 'circuito').length, 9);
  const tg = r.tab.tableros.find((t) => t.raiz);
  assert.equal(u.r.res.tg.Ik, R.ikTableros(r).tg.Ik);
  cerca(u.r.res.tg.total, tg.pctAcum, 1e-12);
  assert.equal(tabs.find((x) => x.id === 'tg').In, 63);
  assert.equal(u.d.fuente.Ik, 5);
});

test('unilineal del taller: sin «0 mm² · 0 m» ni «curva caja moldeada», y cada subtablero con su nombre', async () => {
  const { unilinealArbol } = await import('../unilineal-arbol.js');
  const m = M.ejemploTaller();
  const r = M.calcularMemoria(m);
  const u = P.unilinealDesdeMemoria(m, r);
  const svg = unilinealArbol(u.d, u.r, { origen: 'la memoria de cálculo', escala: 1 });
  assert.ok(!/×0 mm²|· 0 m\b/.test(svg), 'circuito sin sección dibujado como 0 mm²');
  assert.ok(!/curva caja moldeada/.test(svg));
  assert.ok(/sección por definir/.test(svg));
  for (const nom of ['T.D.A.1', 'T.D.A.2', 'T.D.A.3', 'T.D.F.']) assert.ok(svg.includes(`>${nom}<`), `falta el rótulo ${nom}`);
  // Circuitos sin largo: no se inventa una caída de 0 %
  const sinLargo = u.d.nodos.find((x) => x.tipo === 'circuito' && !(x.L > 0));
  assert.equal(u.r.res[sinLargo.id].total, null);
});

test('puente: traer un circuito a Caída de tensión y agregar una ampliación al proyecto', () => {
  const state = { memoria: P.ejemploLocal(tierraTaller()) };
  const ops = PP.opcionesTraer('caida', state);
  assert.ok(ops.some(([k]) => k === 't:tg'));
  const r = PP.traer('caida', state, 'c:tdf:0');
  assert.equal(r.valores.sistema, 'tri'); assert.equal(r.valores.tramo, 'total'); assert.equal(r.valores.S, '4'); assert.equal(r.valores.L, '10');
  // Ampliación: 220 V, 10 A, FP 0,9 → 1.980 W monofásico
  const antes = state.memoria.tableros.find((t) => t.id === 'tda').circuitos.length;
  const a = PP.llevar('caida', state, { sistema: 'mono', V: 220, I: 10, fp: 0.9, L: 25, S: 2.5 }, 'tda', 'Hervidor');
  assert.equal(a.ok, true); cerca(a.W, 1980, 1e-9);
  const t = state.memoria.tableros.find((x) => x.id === 'tda');
  assert.equal(t.circuitos.length, antes + 1);
  assert.equal(t.circuitos.at(-1).W, '1980'); assert.equal(t.circuitos.at(-1).fases, '1');
  const tri = PP.llevar('caida', state, { sistema: 'tri', V: 380, I: 10, fp: 1, L: 5, S: 2.5 }, 'tdf');
  cerca(tri.W, SQ3 * 3800, 1);
  assert.ok(PP.llevar('caida', state, { sistema: 'mono', V: 220, I: 0 }, 'tda').error);
});

test('puente: Cortocircuito en un punto traído del proyecto da la misma Ik máxima y mínima', () => {
  const state = { memoria: P.ejemploLocal(tierraTaller()) };
  const m = state.memoria; const r = M.calcularMemoria(m);
  const t = PP.traer('cortocircuito', state, 'c:tda:0');
  const z = t.valores.barra.split(';').map((x) => Number(x.trim().replace(',', '.')));
  const src = { R: z[0], X: z[1], tri: true, U: 380, U0: 380 / SQ3 };
  const pc = CC.cortocircuitoPunto({ src, srcMin: { R: z[2], X: z[3] }, alim: { L: 0 }, circ: { L: 30, S: 1.5 }, curva: 'C', In: 10 });
  const p = P.proteccionesTableros(m, r).find((x) => x.id === 'tda');
  cerca(pc.IkTab, p.Ik, 0.001);
  cerca(pc.IkMin, p.circuitos[0].IkMin, 0.001);
  // Sin srcMin el bucle de la fuente es su impedancia por fase (como antes)
  const sin = CC.cortocircuitoPunto({ src, alim: { L: 0 }, circ: { L: 30, S: 1.5 } });
  assert.ok(sin.IkMin > pc.IkMin);
});

test('puente: selectividad trae el par de tableros con sus curvas y la Ik', () => {
  const state = { memoria: M.ejemploTaller() };
  const ops = PP.opcionesTraer('selectividad', state);
  const k = ops.find(([, l]) => l.startsWith('T.G.') && l.includes('T.D.F.'))[0];
  const r = PP.traer('selectividad', state, k);
  assert.equal(r.valores.tipoA, 'mccb'); assert.equal(r.valores.ImA, '10'); assert.equal(r.valores.InA, '250');
  assert.ok(Number(r.valores.Ik.replace(',', '.')) > 0);
  assert.deepEqual(PP.opcionesTraer('caida', {}), []);
});

test('entradas de cada paso: muestran lo que viene de los anteriores', () => {
  const m = P.ejemploLocal(tierraTaller());
  const r = M.calcularMemoria(m);
  assert.match(P.entradas('cc', m, r)[0][1], /Ik 5 kA en el empalme/);
  assert.equal(P.entradas('conductores', m, r).length, 4);
  assert.match(P.entradas('prot', m, r)[0][1], /Ib .* In 63 A/);
  assert.equal(P.pasoDeItem('pt-capas'), 'tierra');
  assert.equal(P.pasoDeItem('laminas'), 'cierre');
});
