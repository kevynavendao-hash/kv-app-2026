import assert from 'node:assert/strict';
import test from 'node:test';
import * as S from '../sev.js';
import { burgsdorfYakobs, ejemploTaller } from '../memoria.js';

// Solución exacta de dos capas por el método de imágenes (independiente del filtro)
const k = (r1, r2) => (r2 - r1) / (r2 + r1);
function imagenesSchlumberger(s, kk, h) {
  let suma = 0;
  for (let n = 1; n < 200000; n++) { const t = kk ** n * s ** 3 / (s * s + (2 * n * h) ** 2) ** 1.5; suma += t; if (Math.abs(t) < 1e-14 && n > 10) break; }
  return 1 + 2 * suma;
}
function imagenesWenner(a, kk, h) {
  let suma = 0;
  for (let n = 1; n < 200000; n++) { const q = (2 * n * h) / a; const t = kk ** n * (1 / Math.sqrt(1 + q * q) - 1 / Math.sqrt(4 + q * q)); suma += t; if (Math.abs(t) < 1e-14 && n > 10) break; }
  return 1 + 4 * suma;
}
const espaciados = Array.from({ length: 31 }, (_, i) => 10 ** (-1 + (i * 4) / 30)); // 0,1 a 1000

test('SEV: dos capas iguales a la serie de imágenes exacta (Schlumberger y Wenner)', () => {
  let maxS = 0; let maxW = 0;
  for (const r2 of [0.025, 0.05, 0.2, 0.65, 1.5, 5, 20, 200]) {
    const capas = [{ rho: 1, h: 1 }, { rho: r2 }];
    for (const s of espaciados) {
      maxS = Math.max(maxS, Math.abs(S.rhoaSchlumberger(s, capas) / imagenesSchlumberger(s, k(1, r2), 1) - 1));
      maxW = Math.max(maxW, Math.abs(S.rhoaArreglo(S.geometriaWenner(s), capas) / imagenesWenner(s, k(1, r2), 1) - 1));
    }
  }
  assert.ok(maxS < 1e-4, `Schlumberger ${maxS}`);
  assert.ok(maxW < 1e-4, `Wenner ${maxW}`);
});

test('SEV: terreno homogéneo y factor geométrico', () => {
  const h = [{ rho: 87 }];
  for (const L of [0.5, 3, 40, 400]) {
    assert.ok(Math.abs(S.rhoaSchlumberger(L, h) - 87) < 1e-6);
    assert.ok(Math.abs(S.rhoaArreglo({ L, l: L / 5 }, h) - 87) < 1e-6);
  }
  assert.ok(Math.abs(S.factorK(S.geometriaWenner(2)) - 4 * Math.PI) < 1e-12); // 2πa
  assert.ok(Math.abs(S.factorK(S.geometriaNA(3, 1)) - Math.PI * 3 * 4) < 1e-12); // π·n·(n+1)·a
});

test('SEV: asíntotas de las láminas (sustrato aislante y conductor)', () => {
  // Sustrato aislante: Schlumberger tiende a ρ1 · s / E1 (la recta a 45° que pasa por la cruz)
  const ais = [{ rho: 1, h: 1 }, { rho: Infinity }];
  assert.ok(Math.abs(S.rhoaSchlumberger(1000, ais) / 1000 - 1) < 1e-3);
  // Wenner sobre aislante: ρa → 2 · ln 2 · a / h
  assert.ok(Math.abs(S.rhoaArreglo(S.geometriaWenner(500), ais) / (2 * Math.LN2 * 500) - 1) < 2e-3);
  // Sustrato de ρ = 0: la curva cae casi vertical; en la lámina 1 llega a 0,025 cerca de AB/2 ≈ 4,8 E1
  const cond = [{ rho: 1, h: 1 }, { rho: 0 }];
  const v = S.rhoaSchlumberger(4.8, cond);
  assert.ok(v > 0.012 && v < 0.04, `ρa ${v}`);
  assert.ok(S.rhoaSchlumberger(2, cond) < S.rhoaSchlumberger(1, cond));
});

test('SEV: MN finito con filtro de potencial y con integración dan lo mismo', () => {
  const casos = [[{ rho: 1, h: 1 }, { rho: 0.3, h: 5 }, { rho: 5 }], [{ rho: 300, h: 2 }, { rho: 60, h: 10 }, { rho: 1200 }]];
  for (const capas of casos) {
    for (const g of [S.geometriaWenner(3), { L: 10, l: 2 }, { L: 100, l: 5 }]) {
      // Con un sustrato enorme se fuerza la ruta de integración; el resultado debe tender al de ρ grande finita
      const integ = (() => { let s = 0; const a = Math.log(g.L - g.l); const b = Math.log(g.L + g.l); const N = 300; for (let i = 0; i < N; i++) { const r = Math.exp(a + ((b - a) * (i + 0.5)) / N); s += (S.rhoaSchlumberger(r, capas) / r) * ((b - a) / N); } return ((g.L * g.L - g.l * g.l) / (2 * g.l)) * s; })();
      assert.ok(Math.abs(S.rhoaArreglo(g, capas) / integ - 1) < 5e-5);
    }
  }
});

test('SEV: lámina H-3 (1 : 0,65 : 5) cruza ρa = ρ1 donde corresponde', () => {
  // En la lámina 2 del libro, con E2/E1 = 1 la curva vuelve a pasar por ρa/ρ1 = 1 entre AB/2 = 2 y 3 E1
  const capas = [{ rho: 1, h: 1 }, { rho: 0.65, h: 1 }, { rho: 5 }];
  assert.ok(S.rhoaSchlumberger(2, capas) < 1 && S.rhoaSchlumberger(3, capas) > 1);
  const fam = S.familiaPatron({ tipo: '3', k2: 0.65, k3: 5 });
  assert.equal(fam.length, S.ESPESORES_E2.length);
  // Todas parten de ρ1 y terminan cerca de ρ3
  for (const c of fam) { assert.ok(Math.abs(c.puntos[0][1] - 1) < 0.01); }
});

test('SEV: la inversión recupera un terreno de 3 capas con 4 % de ruido', () => {
  const ej = S.EJEMPLO_SEV;
  let semilla = 7; const rnd = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 - 0.5; };
  const datos = ej.L.map((L) => ({ L, l: 0, rho: S.rhoaSchlumberger(L, ej.capas) * (1 + 0.04 * rnd()) }));
  const r = S.invertir(datos, 3);
  assert.ok(r.rms < 2, `rms ${r.rms}`);
  r.capas.forEach((c, i) => assert.ok(Math.abs(c.rho / ej.capas[i].rho - 1) < 0.1, `ρ${i + 1} ${c.rho}`));
  assert.ok(Math.abs(r.capas[0].h / 2 - 1) < 0.1 && Math.abs(r.capas[1].h / 10 - 1) < 0.15);
  assert.equal(S.tipoCurva(r.capas), 'H');
  // Comparar capas: con 3 el error baja mucho respecto de 2
  const cmp = S.compararCapas(datos, 4);
  assert.ok(cmp[2].rms < cmp[1].rms / 5);
});

test('SEV: tipo de curva, Dar Zarrouk y resistividad equivalente', () => {
  assert.equal(S.tipoCurva([{ rho: 10 }, { rho: 100 }, { rho: 5 }]), 'K');
  assert.equal(S.tipoCurva([{ rho: 10 }, { rho: 100 }, { rho: 500 }, { rho: 5 }]), 'AK');
  assert.equal(S.tipoCurva([{ rho: 100 }, { rho: 10 }, { rho: 5 }]), 'Q');
  const dz = S.darZarrouk([{ rho: 100, h: 2 }, { rho: 20, h: 10 }, { rho: 1000 }]);
  assert.ok(Math.abs(dz.S - (0.02 + 0.5)) < 1e-12 && Math.abs(dz.T - 400) < 1e-12 && dz.H === 12);
  const capas = [{ rho: 21.2, h: 0.33 }, { rho: 106, h: 0.99 }, { rho: 424, h: 0.33 }, { rho: Infinity }];
  const eq = S.rhoEquivalente({ A: 10, B: 10, he: 1, capas });
  const by = burgsdorfYakobs({ S: 100, he: 1, capas: [{ E: '0.33', rho: '21.2' }, { E: '0.99', rho: '106' }, { E: '0.33', rho: '424' }, { E: '', rho: '∞' }] });
  assert.ok(Math.abs(eq.rhoEq - by.rhoEq) < 1e-9);
  assert.equal(S.rangoHidro(150).min, 60);
});

test('SEV: mediciones del ejemplo de la memoria (n, a, R) se ajustan con error bajo', () => {
  const med = [[0.5, 51.6], [1, 25.8], [1.5, 15.11], [2, 10.01], [3, 5.16], [5, 3.41], [7, 2.02], [10, 1.08], [15, 0.55], [20, 0.35], [25, 0.26], [30, 0.21], [40, 0.16], [50, 0.13]];
  const datos = med.map(([n, R]) => { const g = S.geometriaNA(n, 1); return { ...g, rho: S.factorK(g) * R }; });
  const r = S.invertir(datos, 3);
  assert.ok(r.rms < 10, `rms ${r.rms}`);
  assert.equal(r.capas.length, 3);
});

test('SEV: curva patrón que corresponde al modelo', () => {
  const p3 = S.curvaPatronDe([{ rho: 300, h: 2 }, { rho: 60, h: 10 }, { rho: 1200 }]);
  assert.equal(p3.tipo, 'H'); assert.deepEqual(p3.razones, [1, 0.2, 5]); assert.deepEqual(p3.E, [5]);
  assert.match(p3.texto, /Familia H 1 : 0,2 : 5, E2\/E1 ≈ 5/);
  const p2 = S.curvaPatronDe([{ rho: 100, h: 1 }, { rho: 700 }]);
  assert.equal(p2.capas, 2); assert.equal(p2.razones[1], 7); assert.match(p2.texto, /Lámina 1/);
  assert.equal(S.curvaPatronDe([{ rho: 10, h: 1 }, { rho: 100, h: 3 }, { rho: 20, h: 5 }, { rho: 500 }]).tipo, 'KH');
});

test('sondeo de la memoria de ejemplo: datos, ajuste y curva patrón', () => {
  const s = S.sevDesdeMemoria(ejemploTaller().tierra);
  assert.equal(s.datos.length, 14);
  assert.equal(s.capas.length, 3);
  assert.ok(s.rms < 10, `rms ${s.rms}`);
  assert.equal(s.patron.tipo, 'A');
  assert.equal(s.patronCapas.length, 3);
});
