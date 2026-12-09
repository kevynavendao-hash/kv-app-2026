import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as PC from '../paso-contacto.js';
import * as M from '../memoria.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} ± ${tol}`);

// IEEE Std 80-2013, anexo B: malla de 70 × 70 m, retícula 7 m, h 0,5 m, d 0,01 m, ρ 400 Ω·m,
// gravilla de 2.500 Ω·m y 0,102 m, ts 0,5 s, IG 1.908 A, cuerpo de 70 kg.
test('tolerables del ejemplo B.1 de IEEE 80 (Cs 0,74, 838 V y 2.687 V)', () => {
  const t = PC.tolerables({ rho: 400, rhoS: 2500, hs: 0.102, ts: 0.5, peso: 70 });
  near(t.Cs, 0.74, 0.005);
  near(t.Vcontacto, 838.2, 4); // IEEE redondea Cs a 0,74
  near(t.Vpaso, 2686.6, 12);
  // Sin capa: Cs = 1 y ρs = ρ
  const s = PC.tolerables({ rho: 100, ts: 1, peso: 50 });
  assert.equal(s.Cs, 1);
  near(s.Vcontacto, (1000 + 150) * 0.116, 1e-9);
});

test('malla del ejemplo B.1: n 11, Km 0,89, Ki 2,272, Em ≈ 1.002 V y Rg 2,78 Ω', () => {
  const m = PC.tensionesMalla({ rho: 400, Lx: 70, Ly: 70, D: 7, h: 0.5, d: 0.01, IG: 1908 });
  assert.equal(m.LC, 1540);
  near(m.n, 11, 1e-9);
  near(m.Km, 0.89, 0.005);
  near(m.Ki, 2.272, 0.001);
  near(m.Em, 1002, 6);
  near(m.Ks, 0.406, 0.001);
  near(PC.sverak({ rho: 400, LT: 1540, A: 4900, h: 0.5 }), 2.78, 0.01);
});

test('ejemplo B.2: 20 barras de 7,5 m en el perímetro bajan Em a ≈ 747 V y Es a ≈ 549 V', () => {
  const m = PC.tensionesMalla({ rho: 400, Lx: 70, Ly: 70, D: 7, h: 0.5, d: 0.01, IG: 1908, nBarras: 20, Lr: 7.5, perimetro: true });
  near(m.Km, 0.77, 0.005);
  near(m.Em, 747.4, 6);
  near(m.Es, 548.9, 3);
});

test('verificación completa y retícula que cumple', () => {
  const p = { rho: 400, rhoS: 2500, hs: 0.102, ts: 0.5, peso: 70, Lx: 70, Ly: 70, D: 7, h: 0.5, S: 78.5, IG: 1908 };
  const r = PC.pasoContacto(p);
  assert.equal(r.cumpleContacto, false);
  assert.equal(r.cumplePaso, true);
  assert.equal(r.gprBajo, false);
  const red = PC.reticulaQueCumple(p);
  assert.ok(red && red.D < 7 && red.r.cumpleContacto);
});

test('la memoria calcula paso y contacto solo con subestación propia y corriente de falla', () => {
  const m = M.ejemploTaller();
  assert.equal(M.calcularMemoria(m).ti.pc, null);
  m.tierra.subestacion = true; m.tierra.If = '1.2'; m.tierra.rhoS = '3000'; m.tierra.hs = '0.1';
  const pc = M.calcularMemoria(m).ti.pc;
  assert.ok(pc && pc.malla.Em > 0 && pc.tol.Vcontacto > 0);
  assert.ok(pc.tol.Cs < 1);
});

// Caso de las capturas: malla de 20 × 20 m a 1 m, 78,5 mm², ρeq 133 Ω·m (SEV de 3 capas, ρ1 280 Ω·m),
// gravilla de 2.500 Ω·m y 0,102 m, ts 0,5 s, IG 1.908 A.
const caso = { rho: 133, rhoCs: 280, rhoS: 2500, hs: 0.102, ts: 0.5, Lx: 20, Ly: 20, D: 2.5, h: 1, S: 78.5, IG: 1908, Rg: 3.12 };

test('IG = Df · Sf · 3I0 y factor de decremento (IEEE 80, ec. 63, 64 y 79)', () => {
  assert.equal(PC.decremento({ tf: 0.5, XR: 0 }), 1);
  // Tabla 10 de IEEE 80 a 60 Hz: X/R 20 y 0,5 s (30 ciclos) → Df ≈ 1,052
  near(PC.decremento({ tf: 0.5, XR: 20, f: 60 }), 1.052, 0.002);
  const c = PC.corrienteMalla({ If: 3180, Sf: 0.6 });
  near(c.IG, 1908, 1e-9); assert.equal(c.sinSf, false);
  const s = PC.corrienteMalla({ If: 1908 });
  assert.equal(s.Sf, 1); assert.equal(s.sinSf, true);
});

test('sin capa la tolerable usa la ρ del suelo superficial (315 V con 70 kg y 233 V con 50 kg)', () => {
  near(PC.tolerables({ rho: 133, rhoCs: 280, ts: 0.5, peso: 70 }).Vcontacto, 315.3, 0.5);
  near(PC.tolerables({ rho: 133, rhoCs: 280, ts: 0.5, peso: 50 }).Vcontacto, 232.9, 0.5);
});

test('caso de las capturas: D 2,5 m no cumple; D 2,0 m cumple con 70 kg y no con 50 kg', () => {
  const r70 = PC.pasoContacto({ ...caso, peso: 70 });
  near(r70.tol.Cs, 0.728, 0.001); near(r70.tol.Vcontacto, 828, 1); near(r70.malla.Em, 896, 1);
  assert.equal(r70.cumpleContacto, false);
  const d70 = PC.pasoContacto({ ...caso, peso: 70, D: 2 });
  near(d70.malla.Em, 783, 1); assert.equal(d70.cumpleContacto, true);
  const d50 = PC.pasoContacto({ ...caso, peso: 50, D: 2 });
  near(d50.tol.Vcontacto, 612, 1); assert.equal(d50.cumpleContacto, false);
  // La retícula que cumple con 70 kg queda fuera del rango de IEEE 80
  const red = PC.reticulaQueCumple({ ...caso, peso: 70 });
  assert.equal(red.D, 2); assert.equal(red.fueraRango, true);
  // Con 50 kg alcanza con barras de 3 m en el perímetro, sin salir del rango
  const b = PC.barrasQueCumplen({ ...caso, peso: 50 }, 3);
  assert.equal(b.nB, 20); assert.ok(b.r.malla.Em < 612);
});

test('avisos de criterio y orden de acciones', () => {
  const p = { ...caso, peso: 70 };
  const r = PC.pasoContacto(p);
  const av = PC.avisosCriterio(p, r, { sinSf: true, contraste: 2.9 });
  assert.deepEqual(av.map((x) => x.id), ['peso', 'capa', 'sf', 'multicapa']);
  assert.match(av[0].txt, /612 V/); assert.match(av[1].txt, /315 V/);
  const pasos = PC.planCumplimiento(p, r, { contraste: 2.9 });
  assert.match(pasos[0], /Confirma IG y ts/);
  assert.match(pasos[1], /criterio/);
  assert.match(pasos[2], /ajusta la malla/); assert.match(pasos[2], /Con 50 kg/);
  assert.match(pasos[3], /multicapa/);
  const m = PC.margenes(r, 0.5);
  near(m.factorIG, 828.3 / 896, 0.003);
  // Con 50 kg no hay aviso de peso
  assert.ok(!PC.avisosCriterio({ ...caso, peso: 50 }, PC.pasoContacto({ ...caso, peso: 50 })).some((x) => x.id === 'peso'));
});

test('la memoria aplica Sf y Df a la corriente por la malla', () => {
  const m = M.ejemploTaller();
  m.tierra.subestacion = true; m.tierra.If = '1.2'; m.tierra.rhoS = '3000'; m.tierra.hs = '0.1';
  const base = M.calcularMemoria(m).ti.pc;
  m.tierra.Sf = '0.5';
  const conSf = M.calcularMemoria(m).ti.pc;
  near(conSf.ig.IG, 600, 1e-6);
  near(conSf.malla.Em, base.malla.Em / 2, 1e-6);
});
