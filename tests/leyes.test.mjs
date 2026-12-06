import test from 'node:test';
import assert from 'node:assert/strict';
import * as FU from '../fundamentos.js';

const cerca = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('dos fuentes: Kirchhoff, superposición y Thévenin coinciden', () => {
  const r = FU.dosFuentes({ V1: 12, V2: 6, R1: 2, R2: 4, R3: 8 });
  cerca(r.VA, 60 / 7);
  cerca(r.lck, 0);
  cerca(r.I1 * 2 + r.I3 * 8, 12); // malla de V1
  cerca(r.I2 * 4 + r.I3 * 8, 6); // malla de V2
  cerca(r.sup.I3a + r.sup.I3b, r.I3);
  cerca(r.IthR3, r.I3);
  cerca(r.Vth, 10); cerca(r.Rth, 4 / 3);
  assert.ok(r.I2 < 0); // V2 se está cargando
  assert.equal(FU.dosFuentes({ V1: 12, V2: 6, R1: 0, R2: 4, R3: 8 }), null);
});

test('Joule: unión floja y cable', () => {
  const u = FU.joule({ modo: 'union', I: 20, Rm: 50, horas: 8, precio: 200 });
  cerca(u.P, 20); cerca(u.kWhDia, 0.16); cerca(u.costoMes, 0.16 * 30 * 200);
  const c = FU.joule({ modo: 'cable', I: 16, L: 30, S: 2.5, fases: 'mono' });
  cerca(c.R, (0.0172 * 30 / 2.5) * (1 + 0.00393 * 50));
  cerca(c.P, 2 * 256 * c.R);
  assert.equal(FU.joule({ modo: 'cable', I: 16 }), null);
});

test('Faraday: espiras y relación de transformación', () => {
  const e = FU.faraday({ V: 220, f: 50, B: 1.2, Acm2: 10 });
  cerca(e.vPorEspira, 4.44 * 50 * 1.2 * 0.001);
  assert.equal(e.N, Math.ceil(220 / e.vPorEspira));
  const t = FU.faraday({ modo: 'relacion', V1: 220, N1: 400, N2: 44, I2: 10 });
  cerca(t.V2, 24.2); cerca(t.I1, 1.1);
});
