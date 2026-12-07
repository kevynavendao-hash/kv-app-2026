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
