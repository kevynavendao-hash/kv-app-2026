// Casos de referencia resueltos a mano, independientes de quien programó cada calculadora (revisión de cálculos,
// diciembre 2026). Los valores esperados vienen de fórmulas de libro, tablas IEC 60751, NIST ITS-90, IEC 60034-30-1,
// IEEE 80 (Sverak) y de cálculos a mano escritos en el comentario de cada caso. Tolerancia relativa 0,5 %.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as C from '../calc.js';
import * as FU from '../fundamentos.js';
import * as AU from '../automatizacion.js';
import * as TR from '../transformador.js';
import * as CC from '../cortocircuito.js';
import * as IL from '../iluminacion.js';
import * as MT from '../mantenimiento.js';
import * as ME from '../memoria.js';
import * as MO from '../motores.js';
import * as FV from '../fv.js';
import * as CO from '../cotizacion.js';
import * as CP from '../compras.js';

const ref = (got, exp, tol = 0.005) => assert.ok(Math.abs(got - exp) <= Math.abs(exp) * tol + 1e-9, `app ${got} ≠ referencia ${exp}`);

test('básicos: corriente, caída de tensión y triángulo de potencias', () => {
  ref(C.corrienteDesdePotencia({ P: 10000, V: 380, fp: 0.85, sistema: 'tri' }), 17.875); // 10000 / (√3·380·0,85)
  ref(C.caidaTension({ sistema: 'mono', V: 220, I: 16, L: 30, S: 2.5 }).pct, 3.1418); // 2·16·30·0,018/2,5 = 6,912 V
  ref(C.caidaTension({ sistema: 'tri', V: 380, I: 50, L: 100, S: 16 }).dV, 9.7428); // √3·50·100·0,018/16
  const t = C.trianguloPotencias({ sistema: 'tri', V: 380, I: 10, fp: 0.8 });
  ref(t.S, 6581.8); ref(t.Q, 3949.1);
  ref(C.resistividadWenner({ a: 2, R: 10 }), 125.66); // 2π·2·10
  const cl = C.climatizacion({ area: 20 }); // 20 m² · 600 BTU/m² = 12.000 BTU → 3.517 W frío / 3,2 / (220·0,95)
  ref(cl.BTU, 12000); ref(cl.I, 5.2608);
});

test('tensión según el sistema: 220 ↔ 380 al cambiar y aviso si no calza', () => {
  assert.equal(C.tensionAlCambiarSistema('220', 'tri'), '380');
  assert.equal(C.tensionAlCambiarSistema('380', 'mono'), '220');
  assert.equal(C.tensionAlCambiarSistema('400', 'mono'), '400'); // escrito a mano: se respeta
  assert.match(C.avisoTension({ sistema: 'mono', V: 380 }), /entre dos fases/);
  assert.match(C.avisoTension({ sistema: 'tri', V: 220 }), /entre fases/);
  assert.equal(C.avisoTension({ sistema: 'tri', V: 380 }), null);
  assert.equal(C.avisoTension({ sistema: 'mono', V: 220 }), null);
  // Un motor monofásico de 2,2 kW calculado con 380 V daba 42 % menos corriente que con 220 V
  ref(C.corrienteMotor({ PkW: 2.2, V: 220, fp: 0.85, eta: 0.88, sistema: 'mono' }), 13.369);
});

test('fundamentos: serie-paralelo, colores, RLC, estrella-triángulo', () => {
  ref(FU.serieParalelo({ R: [100, 220, 470], modo: 'paralelo' }).Req, 59.977);
  assert.equal(FU.colorAValor({ b1: 'Amarillo', b2: 'Violeta', mult: 'Rojo', tol: 'Dorado' }).R, 4700);
  assert.deepEqual(FU.valorAColor(4700).colores, ['Amarillo', 'Violeta', 'Rojo']);
  assert.deepEqual(FU.valorAColor(0.47).colores, ['Amarillo', 'Violeta', 'Plateado']);
  // Punto de miles como se escribe en Chile
  assert.equal(FU.leerValor('1.000'), 1000);
  assert.equal(FU.leerValor('4.700'), 4700);
  assert.equal(FU.leerValor('0.47'), 0.47);
  assert.deepEqual(FU.leerLista('1.000; 2,2k'), [1000, 2200]);
  // Serie R 10 Ω, L 0,1 H, C 100 µF a 50 Hz: XL 31,416, XC 31,831 → Z 10,009 Ω, φ −2,38°, f0 50,33 Hz
  let r = FU.rlc({ R: 10, L: 0.1, C: 100e-6, f: 50 });
  ref(r.Z, 10.0086); ref(r.phi, -2.3766, 0.01); ref(r.f0, 50.329);
  // Paralelo R 100 Ω con L 0,5 H: Z = 71,16 + j45,30 → 84,36 Ω
  r = FU.rlc({ R: 100, L: 0.5, f: 50, conexion: 'paralelo', V: 230 });
  ref(r.Z, 84.36); ref(r.P, 529); ref(r.Q, 336.77);
  // L y C ideales en paralelo en resonancia: impedancia infinita
  r = FU.rlc({ L: 0.1, C: 1 / ((2 * Math.PI * 50) ** 2 * 0.1), f: 50, conexion: 'paralelo', V: 220 });
  assert.equal(r.tipo, 'resonancia'); assert.equal(r.Z, Infinity); assert.equal(r.I, 0); ref(r.IL, 7.0028);
  assert.deepEqual(FU.deltaAEstrella([30, 60, 90]), [15, 10, 30]);
  assert.deepEqual(FU.estrellaADelta([15, 10, 30]), [30, 60, 90]);
  const c3 = FU.cargaTrifasica({ VL: 380, Z: 10, fp: 0.8, conexion: 'triangulo' });
  ref(c3.IL, 65.818); ref(c3.P, 34656);
});

test('leyes: Kirchhoff, Thévenin, Joule y Faraday', () => {
  // V1 12 V/R1 2 Ω, V2 6 V/R2 3 Ω, R3 6 Ω: VA = 8 V, Vth 9,6 V, Rth 1,2 Ω
  const k = FU.dosFuentes({ V1: 12, V2: 6, R1: 2, R2: 3, R3: 6 });
  ref(k.VA, 8); ref(k.I2, -0.66667); ref(k.Vth, 9.6); ref(k.Rth, 1.2); ref(k.Pmax, 19.2);
  ref(k.sup.I3a + k.sup.I3b, k.I3);
  ref(FU.joule({ modo: 'union', I: 30, Rm: 50 }).P, 45); // 30² · 0,05
  ref(FU.joule({ modo: 'cable', I: 16, L: 20, S: 2.5 }).P, 84.29); // 2 · 16² · 0,0172·20/2,5 · 1,1965
  assert.equal(FU.faraday({ V: 220, f: 50, B: 1.2, Acm2: 10 }).N, 826); // 220 / (4,44·50·1,2·0,001)
  ref(FU.onda({ Vrms: 220 }).Vmed, 198.07);
});

test('instrumentación: PT100 (IEC 60751), termocuplas (NIST), 4-20 mA, cilindros, IP y Modbus', () => {
  ref(AU.rtdR(100), 138.5055); ref(AU.rtdR(-100), 60.2558);
  ref(AU.rtdT(119.397), 50, 0.001); ref(AU.rtdT(60.2558), -100, 0.001);
  ref(AU.termocupla({ tipo: 'K', mV: 15.397, Tamb: 25 }).T, 400, 0.002); // 15,397 + 1,000 = 16,397 mV
  assert.equal(AU.termocupla({ tipo: 'K', mV: 15.397, Tamb: 25 }).fueraRango, false);
  assert.equal(AU.termocupla({ tipo: 'K', mV: 56, Tamb: 0 }).fueraRango, true);
  const e = AU.escalar({ senal: '4-20', x: 12, lo: 0, hi: 10, cuentas: 's7' });
  ref(e.valor, 5); assert.equal(e.cuentas, 13824);
  // 2 % del rango hacia ambos lados en señales de tensión
  assert.equal(AU.diagnostico('1-5', 5.05).nivel, 'ok');
  assert.equal(AU.diagnostico('1-5', 5.1).nivel, 'falla');
  assert.equal(AU.diagnostico('0-10', 10.3).nivel, 'falla');
  const cy = AU.cilindro({ D: 50, d: 20, p: 6, eta: 1 }); // 6·10⁵ · π·0,025²
  ref(cy.Fa, 1178.1); ref(cy.Fr, 989.6);
  assert.ok(AU.cilindro({ D: 20, d: 25, p: 6 }).error);
  assert.ok(AU.hidraulico({ D: 20, d: 20, p: 100 }).error);
  const h = AU.hidraulico({ D: 100, p: 100, Q: 60 });
  ref(h.va, 0.12732); ref(h.Phid, 10);
  const s = AU.subred({ ip: '192.168.1.130', prefijo: 26 });
  assert.deepEqual([s.red, s.broadcast, s.hosts], ['192.168.1.128', '192.168.1.191', 62]);
  assert.equal(AU.direccionModbus(40108).hex, '006B');
  ref(AU.tramaRTU({ baudios: 9600, bytes: 8 }).tTrama, 13.177);
});

test('transformador: placa, ensayos y rendimiento', () => {
  const p = TR.placa({ tri: true, S: 150, V1: 12000, V2: 400, ucc: 4 });
  ref(p.I1, 7.2169); ref(p.I2, 216.51); ref(p.Ik2, 5412.7);
  const v = TR.ensayoVacio({ V0: 230, I0: 0.5, P0: 30 });
  ref(v.Rfe, 1763.3); ref(v.Xm, 476.5);
  const c = TR.ensayoCortocircuito({ Vcc: 100, Icc: 10, Pcc: 300, Vn: 2400, In: 10 });
  ref(c.Zeq, 10); ref(c.Xeq, 9.539); ref(c.ucc, 4.1667);
  const r = TR.rendimiento({ S: 100, P0: 300, Pcu: 1500, carga: 1, fp: 0.8, ucc: 4 });
  ref(r.eta, 97.8); ref(r.eps, 3.4249); ref(r.cOpt, 0.4472);
});

test('cortocircuito en un punto, con la tensión típica de cada caso', () => {
  // Empalme 5 kA: Zf = 1,05·380/(√3·5) = 46,07 mΩ; alimentador 25 m 16 mm²; circuito 35 m 2,5 mm²
  const src = CC.fuente({ modo: 'empalme', tri: true, Ik: 5, U: 380 });
  const r = CC.cortocircuitoPunto({ src, alim: { L: 25, S: 16 }, circ: { L: 35, S: 2.5 }, curva: 'C', In: 16, Icu: 6 });
  ref(r.IkTab, 4.136); ref(r.IkMin * 1000, 296.7); assert.equal(r.magneticoOk, true);
  assert.equal(CC.tensionTipica({ origen: 'empalme', tri: false }), 220);
  assert.equal(CC.tensionTipica({ origen: 'empalme', tri: true }), 380);
  assert.equal(CC.tensionTipica({ origen: 'trafo' }), 400);
  // Transformador 150 kVA 4 %: Z = 0,04·400²/150.000 = 42,67 mΩ → Ik = 1,05·400/(√3·42,67) = 5,68 kA
  ref(CC.cortocircuitoPunto({ src: CC.fuente({ modo: 'trafo', S: 150, ucc: 4, U: 400 }) }).IkTab, 5.683);
});

test('iluminación: método de los lúmenes con un reparto que no sobra', () => {
  // Oficina 8 × 6 m, h 1,75 m: k = 1,96, CU 0,656, Φ = 500·48/(0,656·0,8) = 45.738 lm → 13 paneles de 3.600 lm
  const r = IL.lumenes({ a: 8, b: 6, hTecho: 2.6, hTrabajo: 0.85, Em: 500, flujo: 3600, potencia: 36 });
  ref(r.k, 1.959); ref(r.CU, 0.6559); assert.equal(r.Nmin, 13);
  assert.equal(r.N, 15); // 5 × 3, antes 4 × 4 = 16
  assert.ok(r.EmReal >= 500 && r.separacionOk);
  const d = IL.distribucion(13, 8, 6);
  assert.ok(Math.max(d.dA, d.dB) / Math.min(d.dA, d.dB) <= 1.5);
});

test('mantenimiento, malla de tierra y factor de potencia', () => {
  assert.equal(MT.prioridadTermografia({ T: 68, Tref: 41 }).estado, 'Deficiencia grave');
  ref(MT.corregirCarga({ dT: 27, Imedida: 30, Inominal: 40 }), 48);
  ref(ME.onderdonk({ I: 10000, t: 0.5 }).Smin, 24.93);
  // Malla 20 × 20 m, retícula 5 m, 0,6 m, 70 mm², ρ 100: Sverak (IEEE 80) da 2,604 Ω
  ref(ME.schwarz({ rho: 100, A: 20, B: 20, he: 0.6, Sc: 70, L: ME.largoMalla({ A: 20, B: 20, s: 5 }) }).R, 2.604);
  ref(ME.burgsdorfYakobs({ S: 400, he: 0.6, capas: [{ E: 2, rho: 100 }, { rho: 100 }] }).rhoEq, 100);
  const f = ME.factorPotencia({ P: 100000, Q: 75000, fpObj: 0.95, V: 380 });
  ref(f.Qc, 42132); ref(f.Ctri, 309.6);
});

test('motores: torque, clase IE, aislamiento y desbalance', () => {
  const v = MO.velocidadTorque({ polos: 4, n: 1450, PkW: 7.5 });
  ref(v.T, 49.397); ref(v.s, 0.03333);
  ref(MO.minimosIE({ PkW: 7.5, polos: 4 })[2], 90.4);
  ref(MO.corregir40({ R: 100, T: 20 }), 25);
  ref(MO.desbalance([380, 376, 386]).pct, 1.401);
});

test('fotovoltaica: paneles, temperatura, fusibles y strings de la FV aislada', () => {
  ref(FV.dimensionarPaneles({ kWhMes: 300, hsp: 5, pr: 0.8, Wp: 550 }).kWp, 2.75);
  ref(FV.porTemp(49.6, -0.28, -5), 53.766);
  const p = FV.proteccionesDC({ Isc: 14, Voc: 49.6, Ns: 10, Np: 3, Irev: 25 });
  ref(p.fusibleMin, 21.875); assert.equal(p.fusible, 25);
  // Antes se usaba siempre el string más largo: 5 paneles con Ns máx. 4 daban 2 × 4 = 8
  assert.deepEqual(FV.stringsAislada({ n: 5, NsMin: 2, NsMax: 4 }), { Ns: 3, Np: 2, m: 1, strings: 2, total: 6 });
  assert.equal(FV.stringsAislada({ n: 3, NsMin: 2, NsMax: 4 }).total, 3);
  assert.equal(FV.stringsAislada({ n: 8, NsMin: 2, NsMax: 4 }).Ns, 4);
  assert.equal(FV.stringsAislada({ n: 5, NsMin: 5, NsMax: 4 }), null);
});

test('negocio: IVA, boletas y retención de honorarios por año', () => {
  ref(CP.netoDoc({ tipo: 'boleta', total: 11900 }), 10000);
  assert.equal(CO.totales({ items: [{ grupo: 'mat', cant: 2, precio: 50000 }], modalidad: 'factura' }).iva, 19000);
  assert.equal(CO.brutoParaLiquido(100000, 15.25), 118000);
  assert.equal(CO.retencionVigente('2026-12-06'), 15.25);
  assert.equal(CO.retencionVigente('2027-01-01'), 16);
  assert.equal(CO.retencionVigente('2030-05-01'), 17);
  assert.equal(CO.actualizarRetencion({ retencion: 15.25 }, '2027-01-02').retencion, 16);
  assert.equal(CO.actualizarRetencion({ retencion: 12 }, '2027-01-02').retencion, 12); // escrita a mano
  assert.equal(CO.actualizarRetencion({}, '2027-01-02').retencion, 16);
});
