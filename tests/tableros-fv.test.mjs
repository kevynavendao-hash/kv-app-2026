import assert from 'node:assert/strict';
import test from 'node:test';
import * as FV from '../fv.js';
import { svgTableroFV } from '../tableros-fv.js';

const limpio = (svg) => assert.ok(!svg.includes('undefined') && !svg.includes('NaN') && !svg.includes('null'), 'sin undefined, NaN ni null');
const casa = { kWhMes: 350, ciudad: 'Santiago', sistema: 'mono', Iempalme: 25, Ldc: 20, Lac: 15, panel: {}, inversor: {} };
const dosPorEntrada = { kWhMes: 2400, ciudad: 'Rancagua', sistema: 'tri', Ldc: 35, Lac: 40, inversor: { ImaxMppt: 40, nMppt: 1, Pac: 17 } };
const parcela = { kWhMes: 150, ciudad: 'Chillán', Psim: 2.5, Vbanco: 48, quimica: 'litio', autonomia: 2, Ldc: 10, Lac: 2 };
const aviso = (t, ref) => t.avisos.find((a) => a.ref === ref);
const mats = (items) => items.map((i) => i.desc).join('\n');

test('tableros FV: un string por entrada va directo al inversor (RGR N°02, 9.5.1) y el tablero de CA lleva general, diferencial y reserva', () => {
  const r = FV.fvInstalacion(casa);
  assert.equal(r.cajaCC, false);
  const ts = FV.tablerosFV(r);
  assert.deepEqual(ts.map((t) => t.id), ['ca']);
  const [ca] = ts;
  const [G, D] = ca.filas[0];
  assert.deepEqual([G.tipo, G.cond, G.In], ['mcb', ['L', 'N'], r.ac.In]); // bipolar (14.12)
  assert.deepEqual([D.tipo, D.In], ['dif', r.ac.InDif]);
  assert.ok(D.In >= G.In, '6.2.6: diferencial ≥ general');
  assert.equal(ca.porFila, 6); // 4 módulos + 25 % de reserva (RIC N°02, 6.1.16.3)
  assert.equal(aviso(ca, 'RIC N°02 6.2.6').estado, 'ok');
  assert.equal(aviso(ca, '14.15, 14.16 y 14.18').estado, 'ok');
  assert.match(aviso(ca, '14.15, 14.16 y 14.18').texto, /30 mA tipo A/);
  assert.ok(ca.avisos.every((a) => a.estado !== 'no'));
  // La red entra por arriba a la general y el inversor sale por abajo del diferencial (RIC N°02, 6.3.2)
  assert.ok(ca.cables.some((c) => c.de.borde === 'arriba' && c.a.eq === 'G'));
  assert.ok(ca.cables.some((c) => c.de.eq === 'D' && c.a.borde === 'abajo' && c.a.grupo === 'Al inversor'));
  const m = mats(FV.materialesFV(r));
  assert.ok(!m.includes('Caja de conexión CC'));
  assert.match(m, /Gabinete modular de 6 módulos/);
  assert.match(m, new RegExp(`Interruptor termomagnético general 2P ${r.ac.In} A`));
  assert.match(m, new RegExp(`Protector diferencial 2P ${r.ac.InDif} A 30 mA tipo A`));
  const svg = svgTableroFV(ca);
  limpio(svg);
  for (const t of ['Tablero FV de CA', `C${r.ac.In}`, `${r.ac.InDif} A`, 'Desde la barra del T.D.A.', 'Al inversor', 'PE', 'RIC N°04, 5.32']) assert.ok(svg.includes(t), t);
});

test('tableros FV: inversor sin seccionador de CC suma la caja de conexión con seccionador y DPS, sin fusibles', () => {
  const r = FV.fvInstalacion({ ...casa, sinSeccInv: true });
  assert.equal(r.cajaCC, true);
  const [cc] = FV.tablerosFV(r);
  assert.equal(cc.id, 'cc');
  assert.deepEqual(cc.filas[0].map((d) => d.tipo), ['dps', 'secc']);
  assert.equal(aviso(cc, '6.3 y 9.5.1').estado, 'ok');
  assert.equal(aviso(cc, '9.10').estado, 'exige'); // mando exterior o contratapa y posición marcada
  const m = mats(FV.materialesFV(r));
  assert.match(m, new RegExp(`Seccionador bajo carga CC 2P ${r.prot.seccionador} A`));
  assert.match(m, /DPS tipo 2 para CC fotovoltaica/);
  assert.ok(!m.includes('Fusible gPV'));
  const svg = svgTableroFV(cc);
  limpio(svg);
  for (const t of ['Caja de conexión CC', 'Desde los strings', 'S1+', 'S1−', 'DPS T2', 'Al inversor', 'A la T.P.', 'RGR N°02, 11.25']) assert.ok(svg.includes(t), t);
});

test('tableros FV: 2 strings en paralelo llevan fusibles gPV en + y −, unidos al seccionador, y el DPS del lado de los strings', () => {
  const r = FV.fvInstalacion(dosPorEntrada);
  assert.equal(r.prot.requiereFusibles, true);
  const [cc, ca] = FV.tablerosFV(r);
  assert.deepEqual(cc.filas[0].map((d) => d.id), ['F1+', 'F2+', 'F1−', 'F2−', 'D1', 'S1']);
  assert.ok(cc.filas[0].filter((d) => d.tipo === 'fusible').every((d) => d.In === r.prot.fusible));
  // Salidas de los fusibles del mismo polo en paralelo y al seccionador; el DPS se toma de la entrada del seccionador
  assert.ok(cc.cables.some((c) => c.de.eq === 'F1+' && c.a.eq === 'F2+'));
  assert.ok(cc.cables.some((c) => c.de.eq === 'F2−' && c.a.eq === 'S1' && c.a.lado === 'arriba'));
  assert.ok(cc.cables.some((c) => c.de.eq === 'S1' && c.de.lado === 'arriba' && c.a.eq === 'D1'));
  assert.ok(cc.cables.some((c) => c.de.eq === 'D1' && c.a.barra === 'PE'));
  assert.equal(aviso(cc, '14.5 a 14.7').estado, 'ok');
  assert.match(aviso(cc, '9.5.2 y 9.9').texto, /fusibles gPV en el positivo y el negativo/);
  // Tetrapolar, 300 mA y el inversor a más de 30 m: tablero junto al inversor y protección del alimentador en el T.D.A.
  assert.deepEqual(ca.filas[0][0].cond, ['L1', 'L2', 'L3', 'N']);
  assert.equal(aviso(ca, '14.21').estado, 'info');
  const m = FV.materialesFV(r);
  assert.equal(m.find((i) => i.desc.startsWith('Fusible gPV')).cant, 4);
  assert.equal(m.find((i) => i.desc.startsWith('Portafusible')).cant, 4);
  assert.ok(m.some((i) => /Interruptor termomagnético 4P 40 A en el T.D.A./.test(i.desc)));
  assert.match(mats(m), /Protector diferencial 4P 40 A 300 mA tipo A/);
  for (const t of [cc, ca]) limpio(svgTableroFV(t));
  assert.ok(svgTableroFV(cc).includes('S2−') && svgTableroFV(ca).includes('Fase 1 (R): azul'));
});

test('tableros FV: un fusible que supera la corriente inversa del módulo no cumple', () => {
  const r = FV.fvInstalacion({ ...dosPorEntrada, panel: { Irev: 20 } });
  assert.equal(r.prot.fusibleOk, false);
  const [cc] = FV.tablerosFV(r);
  assert.equal(aviso(cc, '14.5 a 14.7').estado, 'no');
});

test('tableros FV: en una caja que junta strings los fusibles van siempre; la omisión del 9.8 es para strings directo al inversor', () => {
  const p = { ...dosPorEntrada, panel: { Isc: 10, Imp: 9.5, Irev: 25 } }; // 2 × 12,5 A = 25 A, no pasa la corriente inversa
  const directo = FV.fvInstalacion(p);
  assert.equal(directo.cfg.Np, 2);
  assert.equal(directo.cajaCC, false);
  assert.equal(directo.prot.requiereFusibles, false);
  const caja = FV.fvInstalacion({ ...p, sinSeccInv: true });
  assert.equal(caja.cajaCC, true);
  assert.equal(caja.prot.requiereFusibles, true);
  const [cc] = FV.tablerosFV(caja);
  assert.equal(cc.filas[0].filter((d) => d.tipo === 'fusible').length, 4);
  assert.match(aviso(cc, '9.5.2 y 9.9').texto, /punto 9\.8 es solo para strings conectados directo al inversor/);
});

test('FV en red: el par que sale de la caja al inversor lleva la corriente de todos los strings (RGR N°02, 10.2 y 11.17)', () => {
  const r = FV.fvInstalacion({ kWhMes: 4500, ciudad: 'Rancagua', sistema: 'tri', Ldc: 60, inversor: { ImaxMppt: 60, nMppt: 1, Pac: 30 } });
  assert.equal(r.cfg.Np, 4);
  const Isc = r.panel.Isc;
  assert.ok(Math.abs(r.prot.IcableArreglo - 1.25 * 1.25 * 1.25 * 4 * Isc) < 1e-9);
  assert.ok(FV.capacidadCC(r.Ssalida) >= r.prot.IcableArreglo, 'soporta la corriente');
  assert.ok(r.dc.pct < 1.5 && r.dc.I === 4 * r.panel.Imp, 'la caída es la del par con los 4 strings');
  assert.ok(r.Ssalida > r.Sdc);
  const m = FV.materialesFV(r);
  assert.ok(m.some((i) => i.desc.startsWith(`Cable solar H1Z2Z2-K ${r.Ssalida} mm² rojo`) && i.desc.endsWith('de la caja CC al inversor') && i.cant === 70)); // 60 m + 10 %
  assert.ok(m.some((i) => i.desc.startsWith(`Cable solar H1Z2Z2-K ${r.Sdc} mm² negro`) && i.desc.includes('de cada string a la caja CC')));
  // Con un string por entrada no cambia: 1,5625 · Isc y el largo es de cada string
  const uno = FV.fvInstalacion(casa);
  assert.equal(uno.Ssalida, null);
  assert.ok(Math.abs(uno.prot.IcableArreglo - 1.5625 * uno.panel.Isc) < 1e-9);
});

test('FV aislado: fusibles en + y − también con un solo string (ITG RIC N°9.1, 9.6 y 14.3) y límites del 9.4 y el 14.2', () => {
  const r = FV.fvAislada({ ...parcela, kWhMes: 60, VmaxCtrl: 250 });
  assert.equal(r.cfg.Np, 1);
  assert.equal(r.prot.requiereFusibles, true);
  const [cc] = FV.tablerosFV(r);
  assert.deepEqual(cc.filas[0].map((d) => d.id), ['F1+', 'F1−', 'D1', 'S1']);
  assert.match(aviso(cc, 'ITG 9.1, 9.6 y 14.3').texto, /van siempre en la conexión de los paneles/);
  assert.equal(FV.materialesFVAislada(r).find((i) => i.desc.startsWith('Fusible gPV')).cant, 2);
  // Un string solo no recibe corriente de otros: el límite es el cable (14.2), no la corriente inversa del módulo
  const uno = FV.proteccionesDC({ Isc: 9.8, Voc: 45, Ns: 3, Np: 1, Irev: 15, aislada: true });
  assert.ok(Math.abs(uno.fusibleMax - 37 * 0.71) < 1e-9); // 4 mm² en tubería a 60 °C
  assert.equal(uno.fusible, 16);
  assert.equal(uno.fusibleOk, true);
  // Con 3 en paralelo los otros dos pueden devolver 24,5 A y el módulo soporta 15 A: el fusible baja a 15 A (9.4)
  const tres = FV.proteccionesDC({ Isc: 9.8, Voc: 45, Ns: 3, Np: 3, Irev: 15, aislada: true });
  assert.equal(tres.fusibleMax, 15);
  assert.equal(tres.fusible, 15);
  assert.equal(tres.fusibleOk, true);
  // En la red la RGR pide 1,25 · 1,25 · Isc sin pasar la inversa: 16 A no cumple
  assert.equal(FV.proteccionesDC({ Isc: 9.8, Voc: 45, Ns: 3, Np: 3, Irev: 15 }).fusibleOk, false);
});

test('tableros FV aislado: caja CC al controlador, tablero CC del banco con barras y tablero CA con el puente N–T.P.', () => {
  const r = FV.fvAislada(parcela);
  const ts = FV.tablerosFV(r);
  assert.deepEqual(ts.map((t) => t.id), ['cc', 'bat', 'ca']);
  const [cc, bat, ca] = ts;
  assert.ok(cc.cables.some((c) => c.a.grupo === 'Al controlador de carga'));
  assert.deepEqual(bat.barras, ['+', '−']);
  assert.deepEqual(bat.filas[0].map((d) => [d.tipo, d.In]), [['mcbcc', r.protBat], ['mcbcc', r.protCtrl], ['mcbcc', r.protInv]]);
  assert.ok(bat.cables.filter((c) => c.a.barra).length === 6, 'cada protección a las barras + y −');
  assert.equal(aviso(bat, 'ITG 9.1, 6.3').estado, 'ok');
  assert.equal(ca.puenteN, true);
  assert.equal(aviso(ca, 'ITG 9.1, 15.5 y RIC N°05 6.4.3').estado, 'ok');
  const svgCA = svgTableroFV(ca);
  limpio(svgCA);
  assert.ok(svgCA.includes('Puente N–T.P. (TN-S)') && svgCA.includes('Desde el inversor aislado') && svgCA.includes('A los circuitos de consumo'));
  const svgBat = svgTableroFV(bat);
  limpio(svgBat);
  assert.ok(svgBat.includes('Al banco de baterías') && svgBat.includes('Al controlador') && svgBat.includes('Al inversor'));
  const m = mats(FV.materialesFVAislada(r));
  assert.match(m, new RegExp(`Interruptor automático para CC 2P ${r.protBat} A, 48 V CC o más \\(protección y seccionamiento del banco de baterías\\)`));
  assert.match(m, /Borne de neutro con puente a la barra de tierra/);
  assert.ok(!m.includes('Tablero CC con barras') && !m.includes('undefined'));
});

test('tableros FV: sin resultado no hay tableros', () => {
  assert.deepEqual(FV.tablerosFV(FV.fvInstalacion({ ciudad: 'Santiago' })), []);
  assert.deepEqual(FV.tablerosFV(null), []);
});
