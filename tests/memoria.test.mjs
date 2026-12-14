import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from '../memoria.js';
import { calcularInstalacion, CANALIZACIONES } from '../instalacion.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('número con coma, vacío e infinito', () => {
  assert.equal(M.n('0,95'), 0.95); assert.equal(M.n('', 3), 3); assert.equal(M.n('∞'), Infinity); assert.equal(M.n('abc', 1), 1);
});

test('circuito de motor usa P/η', () => {
  const r = M.cargaCircuito({ centros: 1, W: 7500, fp: 0.85, eta: 0.88, fases: 3 }, { V: 380, Vf: 220 });
  near(r.P, 7500 / 0.88); near(r.I, 7500 / 0.88 / (Math.sqrt(3) * 380 * 0.85)); near(r.Q, r.P * Math.tan(Math.acos(0.85)));
});

test('circuito monofásico: 20 × 90 W a FP 0,95 = 8,61 A', () => {
  const r = M.cargaCircuito({ centros: 20, W: 90, fp: 0.95, fases: 1 }, { V: 380, Vf: 220 });
  near(r.I, 8.61);
});

test('caída monofásica usa 2 y trifásica √3', () => {
  near(M.caida({ tri: false, I: 10, L: 20, S: 2.5, rho: 0.018, U: 220 }).dV, 2 * 10 * 0.018 * 20 / 2.5);
  near(M.caida({ tri: true, I: 10, L: 20, S: 2.5, rho: 0.018, U: 380 }).dV, Math.sqrt(3) * 10 * 0.018 * 20 / 2.5);
});

test('factor de potencia y banco de la memoria (P y Q de la memoria)', () => {
  const r = M.factorPotencia({ P: 121700, Q: 80402.71, fpObj: 0.95, V: 380, f: 50 });
  near(r.fp, 0.834, 0.001);
  near(r.Qc / 1000, 40.4, 0.05);
  // Con Qc = 41.789,62 VAr la memoria obtiene 307,07 µF por fase en triángulo
  const C = 41789.62 / (3 * 380 ** 2 * 100 * Math.PI) * 1e6;
  near(C, 307.07, 0.05);
  near(r.Cest, r.Ctri * 3, 0.001);
});

test('ejemplo taller: P absorbida 136,5 kW y FP 0,861', () => {
  const r = M.calcularTableros(M.ejemploTaller());
  near(r.Pinst / 1000, 136.5, 0.2);
  near(r.Qinst / 1000, 80.6, 0.2);
  near(r.fp.fp, 0.861, 0.001);
});

test('alimentador: Ic = 1,25·In, disyuntor siguiente y sección por tabla 4.4', () => {
  // In = 177 A → Ic = 221 A → 250 A. En método E (90 °C) 250 A pide 95 mm² (278 A).
  const P = 177 * Math.sqrt(3) * 380 * 0.95;
  const a = M.alimentador({ P, Q: P * Math.tan(Math.acos(0.95)), V: 380, metodo: 'E', tipo: 90, temp: 30 });
  near(a.In, 177, 0.01); near(a.Ic, 221.25); assert.equal(a.Id, 250); assert.equal(a.S, 95);
  // Con factor de agrupamiento 0,8 la It sube a 312,5 A → 120 mm²
  const b = M.alimentador({ P, Q: P * Math.tan(Math.acos(0.95)), V: 380, metodo: 'E', tipo: 90, temp: 30, fa: 0.8 });
  near(b.It, 312.5); assert.equal(b.S, 120);
});

test('alimentador sube la sección si la caída pasa del límite', () => {
  const P = 30 * Math.sqrt(3) * 380;
  const a = M.alimentador({ P, Q: 0, V: 380, L: 200, metodo: 'B1', tipo: 90, temp: 30, rho: 0.018, pctMax: 3 });
  assert.ok(a.porCaida); assert.ok(a.pct <= 3); assert.ok(a.S > a.Scap);
});

test('serie AWG solo usa calibres AWG', () => {
  const a = M.alimentador({ P: 20000, Q: 0, V: 380, metodo: 'B1', tipo: 90, temp: 30, serie: 'awg' });
  assert.ok(a.S in { 2.08: 1, 3.31: 1, 5.26: 1, 8.37: 1, 13.3: 1, 21.1: 1, 26.7: 1, 33.6: 1 });
});

test('tablero alimentado desde otro suma su demanda y acumula la caída', () => {
  const m = {
    tableros: [
      { id: 'a', nombre: 'TG', desde: '', fases: '3', L: '30', metodo: 'B1', circuitos: [] },
      { id: 'b', nombre: 'TD', desde: 'a', fases: '3', fd: '0.5', L: '20', metodo: 'B1', circuitos: [{ centros: '1', W: '10000', fp: '1', fases: '3', L: '10', S: '2.5' }] },
    ],
  };
  const r = M.calcularTableros(m);
  const tg = r.tableros.find((t) => t.id === 'a'); const td = r.tableros.find((t) => t.id === 'b');
  near(td.Pd, 5000); near(tg.Pd, 5000);
  near(td.pctAcum, tg.alim.pct + td.alim.pct, 1e-9);
  near(td.circ[0].pctTotal, td.pctAcum + td.circ[0].caida.pct, 1e-9);
});

test('ciclo entre tableros no se cuelga', () => {
  const r = M.calcularTableros({ tableros: [{ id: 'a', desde: 'b', circuitos: [] }, { id: 'b', desde: 'a', circuitos: [] }] });
  assert.equal(r.tableros.length, 2);
});

test('cortocircuito de la memoria corregido: 5,3 kA', () => {
  const tramos = [{ L: 50, S: 35, x: 0.1 }, { L: 32, S: 53.5, x: 0.09 }];
  const r = M.cortocircuito({ Ured: 6.6, Ikred: 16, Str: 630, ucc: 4, Pcu: 7600, U2: 400, c: 1, tramos });
  near(r.Xred, 0.875, 0.001); near(r.Zt, 10.16); near(r.Rt, 3.06); near(r.Xt, 9.69);
  near(r.R, 39.54); near(r.X, 18.44); near(r.Z, 43.63); near(r.Ik3, 5.29);
  near(M.cortocircuito({ Ured: 6.6, Ikred: 16, Str: 630, ucc: 4, Pcu: 7600, U2: 400, c: 1.05, tramos }).Ik3, 5.56);
});

test('bandeja: RV-K 50 de 15,6 mm ocupa 191,1 mm²', () => {
  const r = M.bandeja({ ancho: 300, alto: 100, cables: [{ D: 15.6, n: 1 }] });
  near(r.ocupada, 191.13); near(r.limite, 12000); assert.ok(r.cumple);
});

test('Schlumberger: ρ = π·n·(n+1)·a·R', () => {
  const r = M.schlumberger([{ n: 0.5, a: 1, R: 51.6 }, { n: 50, a: 1, R: 0.13 }]);
  near(r[0].rho, 121.6, 0.1); near(r[1].rho, 1041.4, 0.1);
});

test('Burgsdorf-Yakobs sin redondear: ρeq = 263,7 Ω·m', () => {
  const r = M.burgsdorfYakobs({ S: 100, he: 1, capas: [{ E: 0.33, rho: 21.2 }, { E: 0.99, rho: 106 }, { E: 0.33, rho: 424 }, { rho: '∞' }] });
  near(r.r, 5.64); near(r.r0, 5.55); near(r.q, 8.66);
  near(r.filas[0].F, 0.0496, 0.0001); near(r.filas[2].F, 0.2368, 0.0001); assert.equal(r.filas[3].F, 1);
  near(r.rhoEq, 263.73);
});

test('Onderdonk: K = 6,96 exotérmica y mínimo 25 mm²', () => {
  const r = M.onderdonk({ I: 6100, t: 0.5, union: 'exotermica' });
  near(r.K, 6.96); near(r.Smin, 15.22, 0.02); assert.equal(r.Snorm, 25);
  near(M.onderdonk({ I: 1, union: 'bronce' }).K, 9.12); near(M.onderdonk({ I: 1, union: 'apernada' }).K, 11.56);
});

test('Schwarz: malla 10 × 10 con retícula de 1 m', () => {
  const L = M.largoMalla({ A: 10, B: 10, s: 1 });
  assert.equal(L, 220);
  const r = M.schwarz({ rho: 239.55, A: 10, B: 10, he: 1, Sc: 26.7, L });
  near(r.K1, 1.156, 0.0001); near(r.K2, 4.75, 0.0001); near(r.d, 0.00583, 0.00001); near(r.R, 10.17);
});

test('memoria completa del ejemplo', () => {
  const r = M.calcularMemoria(M.ejemploTaller());
  // El tramo empalme → T.G. del cortocircuito usa la misma sección que calcula el alimentador del T.G. (120 mm²)
  assert.equal(M.calcularTableros(M.ejemploTaller()).tableros[0].alim.S, 120);
  near(r.cc.Ik3, 6.36); near(r.ti.rho, 327.77); near(r.ti.sw.R, 13.91);
  assert.deepEqual(r.ti.criterios.map((c) => c.id), ['servicio']); assert.ok(r.ti.criterios[0].cumple);
  const m = M.ejemploTaller(); m.tierra.subestacion = true; m.tierra.I0 = '0.3';
  assert.deepEqual(M.calcularMemoria(m).ti.criterios.map((c) => [c.id, c.cumple]), [['servicio', true], ['subestacion', false], ['proteccion', true]]);
  assert.ok(r.bd.cumple);
  assert.equal(r.tab.tableros.length, 6);
});

test('alimentador con factor 1 y disyuntor elegido', () => {
  const P = 30 * 220;
  const a = M.alimentador({ P, Q: 0, tri: false, Vf: 220, metodo: 'A1', tipo: 90, kc: 1, IdFijo: 32 });
  near(a.Ic, 30); assert.equal(a.Id, 32); assert.ok(a.IdManual); assert.ok(!a.IdBajo); assert.equal(a.IdAuto, 32);
  const b = M.alimentador({ P, Q: 0, tri: false, Vf: 220, metodo: 'A1', tipo: 90, kc: 1.25, IdFijo: 32 });
  assert.ok(b.IdBajo);
});

test('cortocircuito desde la Ik del empalme', () => {
  const t = M.cortocircuitoEmpalme({ Ik: 10, U: 380, tri: true, c: 1, tramos: [] });
  near(t.Ik3, 10, 1e-9); near(t.Zup, 380 / (Math.sqrt(3) * 10), 1e-6);
  // Monofásico: cables ida y vuelta
  const m = M.cortocircuitoEmpalme({ Ik: 5, U: 220, tri: false, c: 1, tramos: [{ L: 20, S: 6, x: 0 }] });
  near(m.cables[0].R, 2 * 0.018 * 20 / 6 * 1000, 1e-6);
  near(m.Ik3, 220 / Math.hypot(2 * 0.018 * 20 / 6 * 1000, 220 / 5), 1e-6);
});

test('barra de tierra: R = ρ / L y criterio de protección', () => {
  const r = M.tierra({ electrodo: 'pica', rhoManual: '50', Le: '1,5', I0: '0.03', VS: '50' });
  near(r.R, 33.33); assert.deepEqual(r.criterios.map((c) => [c.id, c.cumple]), [['servicio', false], ['proteccion', true]]);
  assert.equal(r.ond, null); assert.equal(r.by, null);
});

test('memoria desde Nueva instalación: casa monofásica', () => {
  const p = {
    tipo: 'vivienda', sistema: 'mono', canalizaciones: ['embutido'], canalAlimentador: 'embutido', largoAlimentador: 20, largoCircuito: 18, temp: 30,
    recintos: [{ tipo: 'living', area: 18, wCentro: 15 }, { tipo: 'cocina', area: 9, wCentro: 15 }, { tipo: 'dormitorio', area: 12, wCentro: 12 }],
    equipos: [{ nombre: 'Horno eléctrico', W: 2500 }, { nombre: 'Bomba', W: 1500, motor: true }],
  };
  const r = calcularInstalacion(p);
  const m = M.memoriaDesdeInstalacion(p, r, null, { tipo: 'Casa habitación', canal: CANALIZACIONES });
  assert.equal(m.tableros.length, 1);
  assert.equal(m.tableros[0].circuitos.length, r.circuitos.length);
  assert.equal(m.tableros[0].Id, String(r.InGeneral));
  assert.equal(m.datos.banco, false);
  assert.equal(m.cc.modo, 'empalme');
  assert.equal(m.tierra.electrodo, 'pica');
  assert.equal(m.canalizaciones.length, r.circuitos.length + 1);
  const res = M.calcularMemoria(m);
  const tg = res.tab.tableros[0];
  // La demanda coincide con la del asistente
  near(tg.Pd / 1000, r.kWdem, 0.01);
  assert.equal(tg.alim.Id, r.InGeneral);
  assert.equal(tg.alim.S, r.alimentador.Smm);
  // Cada circuito trae su largo y su sección para la caída
  assert.ok(tg.circ.every((c) => c.caida && c.pctTotal > 0));
  // Bomba con motor: FP 0,85 y factor 1,25 en el alimentador
  assert.equal(m.tableros[0].kc, '1.25');
  assert.ok(m.tableros[0].circuitos.some((c) => c.fp === '0.85'));
});

test('RIC N°18: cuándo se exige memoria explicativa', () => {
  const casa = M.exigenciasRIC18({ kW: 8.5 });
  assert.equal(casa.memoria, false); assert.equal(casa.imagenes, false);
  const grande = M.exigenciasRIC18({ kW: 12 });
  assert.equal(grande.memoria, true); assert.deepEqual(grande.motivos.map((x) => x.ref), ['6.2.1.1']); assert.equal(grande.adicionales, false);
  assert.equal(M.exigenciasRIC18({ kW: 25 }).adicionales, true);
  assert.deepEqual(M.exigenciasRIC18({ kW: 3, edificio: true, reunion: true, explosivo: true, mt: true }).motivos.map((x) => x.ref), ['6.2.1.2', '6.2.1.3', '6.2.1.3', '6.2.1.4']);
  assert.equal(M.exigenciasRIC18({ kW: 3, mt: true }).adicionales, true);
  assert.equal(M.exigenciasRIC18({ kW: 10 }).memoria, false);
});

test('caída con cos φ y reactancia (IEC 60364-5-52, anexo G)', () => {
  const r = M.caida({ tri: true, I: 100, L: 50, S: 25, rho: 0.0225, U: 380, fp: 0.85, x: 0.08 });
  const sen = Math.sqrt(1 - 0.85 ** 2);
  near(r.dV, Math.sqrt(3) * 100 * 50 * (0.0225 / 25 * 0.85 + 0.08e-3 * sen), 1e-9);
  near(r.dR + r.dX, r.dV, 1e-12);
  // con cos φ = 1 la reactancia no pesa
  near(M.caida({ tri: false, I: 10, L: 20, S: 2.5, rho: 0.0225, U: 220, fp: 1, x: 0.08 }).dV, 2 * 10 * 20 * 0.0225 / 2.5, 1e-12);
});

test('la memoria y la calculadora dan la misma caída', async () => {
  const C = await import('../calc.js');
  const m = { datos: { ...M.DATOS_DEFECTO }, tableros: [{ id: 't1', nombre: 'TG', fases: '3', L: '40', metodo: 'B1', tipo: '90', circuitos: [{ id: 'c1', nombre: 'Motor', fases: 3, W: 7500, eta: 0.88, fp: 0.85, L: '35', S: '4' }] }] };
  const tg = M.calcularTableros(m).tableros[0];
  const c = tg.circ[0];
  const ref = C.caidaTension({ sistema: 'tri', V: 380, I: c.I, L: 35, S: 4, fp: 0.85, rho: C.RHO_CAIDA_CU, X: C.X_CAIDA });
  near(c.caida.pct, ref.pct, 1e-9);
  assert.equal(M.datosDe({}).rho, 0.0225);
  assert.equal(M.datosDe({}).x, 0.08);
});

test('sección por caída con reactancia', async () => {
  const C = await import('../calc.js');
  const p = { sistema: 'tri', V: 380, I: 120, L: 150, fp: 0.8, rho: 0.0225, X: 0.08, pctMax: 3, lista: C.SECCIONES_MM2 };
  const s = C.seccionPorCaida(p);
  // la sección mínima da exactamente el 3 %
  near(C.caidaTension({ ...p, S: s.Smin }).pct, 3, 1e-9);
  assert.ok(C.caidaTension({ ...p, S: s.Snorm }).pct <= 3);
  // sin reactancia pide menos sección
  assert.ok(C.seccionPorCaida({ ...p, X: 0 }).Smin < s.Smin);
  // si la reactancia sola pasa el límite, ninguna sección alcanza
  const lejos = C.seccionPorCaida({ ...p, L: 3000 });
  assert.equal(lejos.Snorm, null); assert.ok(lejos.porReactancia);
});

test('con subestación, paso y contacto piden la corriente de falla en MT', () => {
  const m = M.ejemploTaller();
  m.tierra.subestacion = true; m.tierra.If = '';
  const ti = M.calcularMemoria(m).ti;
  assert.equal(ti.pc, null);
  assert.equal(ti.faltaIfMT, true);
  assert.ok(ti.ond); // Onderdonk sigue con la Ik3 como aproximación, con aviso
  m.tierra.If = '1.2';
  const t2 = M.calcularMemoria(m).ti;
  assert.ok(t2.pc); assert.equal(t2.faltaIfMT, false);
});

test('con RIC N°14 el alimentador se limita a 2 % y cada ramal a 3 %', () => {
  const base = M.ejemploTaller();
  const sin = M.calcularMemoria(base).tab.tableros;
  base.datos.ric14 = true;
  const con = M.calcularMemoria(base).tab.tableros;
  assert.ok(con.every((t) => t.limAlim === 2));
  assert.ok(con.every((t) => !t.cumple3 || t.pctAcum <= 2 + 1e-9));
  // las secciones nunca bajan y alguna sube por el límite más exigente
  assert.ok(con.every((t, i) => (t.alim.S ?? 0) >= (sin[i].alim.S ?? 0)));
  assert.equal(M.datosDe({ datos: { ric14: true } }).ric14, true);
  assert.equal(M.datosDe({}).ric14, false);
});

test('enchufes con menos de 250 W: aviso de revisar (RIC N°10, 5.1.4.6)', async () => {
  const M = await import('../memoria.js');
  const r = M.enchufesBajo250([{ nombre: 'Enchufes generales', W: '150' }, { nombre: 'Enchufe fuerza', W: '100' }, { nombre: 'Enchufes', W: '250' }, { nombre: 'Alumbrado', W: '40' }]);
  assert.deepEqual(r.map((x) => x.nombre), ['Enchufes generales']);
  assert.match(M.avisoEnchufe250(r[0]), /250 W por enchufe.*5\.1\.4\.6/);
  // Los ejemplos de la app no quedan con el aviso salvo el taller real (enchufes de emergencia de 90 W, carga conocida)
  const P = await import('../pasos.js');
  for (const t of P.ejemploLocal({}).tableros) assert.equal(M.enchufesBajo250(t.circuitos).length, 0, t.nombre);
});

test('Nueva instalación: W por enchufe bajo 250 avisa (RIC N°10, 5.1.4.6)', () => {
  const p = (wEnchufe) => calcularInstalacion({ tipo: 'vivienda', sistema: 'mono', recintos: [{ tipo: 'living', area: 18, wEnchufe }], equipos: [], largoAlimentador: 20, canalizaciones: ['embutido'] });
  assert.ok(p(150).avisos.some((a) => /150 W por enchufe.*5\.1\.4\.6/.test(a)));
  assert.ok(!p(250).avisos.some((a) => /W por enchufe/.test(a)));
  assert.ok(!p(undefined).avisos.some((a) => /W por enchufe/.test(a)));
});
