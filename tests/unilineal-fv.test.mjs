import assert from 'node:assert/strict';
import test from 'node:test';
import * as FV from '../fv.js';
import { unilinealFVRed, unilinealFVAislada } from '../unilineal-fv.js';

const limpio = (svg) => assert.ok(!svg.includes('undefined') && !svg.includes('NaN'));
const casa = { kWhMes: 350, ciudad: 'Santiago', sistema: 'mono', Iempalme: 25, Ldc: 20, Lac: 15, panel: {}, inversor: {} };

test('on-grid: medidor bidireccional, TN-S, desconexión con la red, diferencial, inversor, seccionador CC y strings', () => {
  const r = FV.fvInstalacion(casa);
  const svg = unilinealFVRed(r, casa);
  limpio(svg);
  assert.match(svg, /^<svg[^>]+viewBox="0 0 \d+ \d+"/);
  for (const t of ['RED DE DISTRIBUCIÓN', 'LÍMITE PROPIEDAD', 'EMPALME', 'Medidor bidireccional', 'T.D.A.', 'Neutralización TN-S',
    'Interruptor de desconexión con la red', 'AFCI', 'Seccionador y DPS integrados en el inversor', 'DPS tipo 2', 'String N°1', 'DIAGRAMA REFERENCIAL']) assert.ok(svg.includes(t), t);
  assert.ok(svg.includes(`2×${r.ac.In} A`));
  assert.ok(svg.includes(`2×${r.ac.InDif} A · ${r.ac.IDn} mA · tipo ${r.ac.tipoDif}`));
  assert.ok(svg.includes(`Empalme monofásico 220 V, 25 A`));
  assert.ok(!svg.includes('T.F.V.'), 'sin tablero FV con 15 m');
  assert.equal((svg.match(/String N°/g) || []).length, r.cfg.strings);
  // La caja CC se dibuja solo si va: con el seccionador del inversor no hay caja (RGR N°02, 6.3 y 9.5.1)
  assert.ok(!svg.includes('Caja de conexión CC'));
  const conCaja = { ...casa, sinSeccInv: true };
  assert.ok(unilinealFVRed(FV.fvInstalacion(conCaja), conCaja).includes('Caja de conexión CC'));
});

test('on-grid: inversor a más de 30 m dibuja el tablero FV; trifásico tetrapolar', () => {
  const p = { kWhMes: 2400, ciudad: 'Rancagua', sistema: 'tri', Iempalme: 63, Ldc: 35, Lac: 40, panel: {}, inversor: {} };
  const r = FV.fvInstalacion(p);
  const svg = unilinealFVRed(r, p);
  limpio(svg);
  assert.ok(svg.includes('T.F.V.') && svg.includes('Protección del alimentador del T.F.V.'));
  assert.ok(svg.includes(`4×${r.ac.In} A`) && svg.includes('Empalme trifásico 380 V'));
  assert.ok(svg.includes('300 mA'));
});

test('on-grid: con fusibles por string y más de 8 strings resume el resto', () => {
  const p = { ...casa, kWhMes: 3000, inversor: { Pac: 25, nMppt: 2, Vmax: 1100, mpptMin: 180, mpptMax: 1000, ImaxMppt: 40, IscMppt: 50 }, sistema: 'tri' };
  const r = FV.fvInstalacion(p);
  assert.ok(r.cfg, r.error);
  const svg = unilinealFVRed(r, p);
  limpio(svg);
  if (r.prot.requiereFusibles) assert.ok(svg.includes('Fusibles gPV'));
  if (r.cfg.strings > 8) assert.ok(svg.includes(`+${r.cfg.strings - 8}`));
});

const parcela = { kWhMes: 150, ciudad: 'Santiago', Psim: 2.5, Vbanco: 48, quimica: 'litio', Ldc: 10, Lac: 2, panel: {} };

test('off-grid: dimensiona para junio, baterías, controlador e inversor aislado', () => {
  const r = FV.fvAislada(parcela);
  assert.ok(r.aislada && !r.error && !r.faltan);
  assert.ok(r.prodDiaInvierno >= r.Edia);
  assert.equal(r.Pinv, 3);
  assert.ok(r.VocFrio <= r.VmaxCtrl && r.VmpCalor >= 1.2 * 48);
  // 5 kWh/día × 2 días / (0,8 × 0,92)
  assert.ok(Math.abs(r.kWhBanco - (5 * 2) / (0.8 * 0.92)) < 1e-9);
  assert.ok(r.controladorA >= r.Ictrl);
  assert.equal(r.tipoDif, 'A (o AC hasta 3 kW)');
  assert.deepEqual(FV.fvAislada({ ...parcela, Psim: null }).faltan, ['la potencia máxima que se usa a la vez']);
  assert.ok(FV.fvAislada({ ...parcela, Vbanco: 12, Psim: 4 }).avisos.some((a) => a.includes('48 V')));
  assert.ok(FV.fvAislada({ ...parcela, Lac: 5 }).avisos.some((a) => a.includes('2 m')));
});

test('off-grid: el diagrama no tiene empalme y sí baterías, controlador, inversor aislado y TN-S', () => {
  const r = FV.fvAislada(parcela);
  const svg = unilinealFVAislada(r, parcela);
  limpio(svg);
  for (const t of ['AISLADO DE LA RED', 'Controlador de carga MPPT', 'Barra CC', 'Banco litio', 'Inversor aislado 3 kW', 'Neutralización TN-S', '≤ 300 mA', 'T.S.', 'DIAGRAMA REFERENCIAL']) assert.ok(svg.includes(t), t);
  assert.ok(!svg.includes('EMPALME') && !svg.includes('Medidor bidireccional'));
  const mats = FV.materialesFVAislada(r).map((i) => i.desc).join('\n');
  assert.match(mats, /Controlador de carga MPPT/);
  assert.match(mats, /Banco de baterías de litio/);
  assert.ok(!mats.includes('undefined'));
});
