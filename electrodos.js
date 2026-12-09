// Resistencia de electrodos de puesta a tierra que no son una malla: barras en paralelo (en línea, en anillo o en
// el perímetro de un rectángulo), conductor horizontal recto, en L, en estrella de 3 o 4 brazos y anillo.
// Fórmulas de Dwight (IEEE Std 142, tabla 4-5). Las barras se agrupan con sus resistencias mutuas (método de
// coeficientes: todas al mismo potencial). En suelo de capas (SEV) la resistividad aparente de cada electrodo
// se estima: barras con las capas en paralelo a lo largo de la barra, conductores con Burgsdorf-Yakobs.
import { burgsdorfYakobs } from './memoria.js';

const ln = Math.log;

export const FORMAS = [
  ['barra', 'Una barra vertical'],
  ['linea', 'Barras en línea'],
  ['circulo', 'Barras en anillo (círculo)'],
  ['rectangulo', 'Barras en el perímetro de un rectángulo'],
  ['recto', 'Conductor horizontal recto'],
  ['L', 'Conductor en L (dos brazos)'],
  ['estrella3', 'Estrella de 3 brazos'],
  ['cruz', 'Cruz (4 brazos)'],
  ['anillo', 'Anillo de conductor'],
];
export const esBarras = (forma) => ['barra', 'linea', 'circulo', 'rectangulo'].includes(forma);

// ---------- Barras ----------
// Una barra de largo L (m) y radio a (m) en suelo uniforme
export const rBarra = ({ rho, L, a }) => (rho / (2 * Math.PI * L)) * (ln((4 * L) / a) - 1);

// Resistencia mutua entre dos barras iguales separadas s. Para s ≥ L, Dwight; más cerca, sale de la fórmula de
// Dwight para dos barras juntas (R2 = (R1 + Rm) / 2).
export function rMutua({ rho, L, a, s }) {
  if (s >= L) return (rho / (2 * Math.PI * s)) * (1 - L ** 2 / (3 * s ** 2) + (2 * L ** 4) / (5 * s ** 4));
  const R2 = (rho / (4 * Math.PI * L)) * (ln((4 * L) / a) + ln((4 * L) / s) - 2 + s / (2 * L) - s ** 2 / (16 * L ** 2) + s ** 4 / (512 * L ** 4));
  return 2 * R2 - rBarra({ rho, L, a });
}

// Posiciones (x, y) de las barras
export function posiciones({ forma, n, s, A, B }) {
  n = Math.max(1, Math.round(n || 1));
  if (forma === 'barra' || n === 1) return [[0, 0]];
  if (forma === 'linea') return Array.from({ length: n }, (_, i) => [i * s, 0]);
  if (forma === 'circulo') {
    const r = s / (2 * Math.sin(Math.PI / n));
    return Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
  }
  // Rectángulo A × B: n barras repartidas a igual distancia por el perímetro, partiendo de una esquina
  const P = 2 * (A + B);
  const paso = P / n;
  return Array.from({ length: n }, (_, i) => {
    let d = i * paso;
    if (d <= A) return [d, 0];
    d -= A;
    if (d <= B) return [A, d];
    d -= B;
    if (d <= A) return [A - d, B];
    return [0, B - (d - A)];
  });
}

// Resuelve M · I = 1 (todas las barras al mismo potencial) y devuelve R = 1 / Σ I
function resolver(M) {
  const n = M.length;
  const a = M.map((f) => [...f, 1]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k];
    }
  }
  const I = a.map((f, i) => f[n] / f[i]);
  return { R: 1 / I.reduce((x, y) => x + y, 0), I };
}

export function grupoBarras({ rho, L, a, pos }) {
  const R1 = rBarra({ rho, L, a });
  const n = pos.length;
  const dist = (i, j) => Math.hypot(pos[i][0] - pos[j][0], pos[i][1] - pos[j][1]);
  const M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? R1 : rMutua({ rho, L, a, s: Math.max(dist(i, j), 1e-3) }))));
  const { R, I } = resolver(M);
  let sMin = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) sMin = Math.min(sMin, dist(i, j));
  // Factor de utilización: cuánto rinde cada barra frente a estar sola
  return { R, R1, n, eficiencia: R1 / (n * R), sMin: n > 1 ? sMin : null, I };
}

// ---------- Conductores horizontales (Dwight) ----------
// Lb: largo de cada brazo (recto: largo total; anillo: diámetro D), a: radio del conductor, h: profundidad
export function rHorizontal({ forma, rho, Lb, a, h }) {
  const s = 2 * h; // Dwight usa s = 2 · profundidad (imagen del electrodo)
  if (forma === 'recto') {
    const L = Lb / 2;
    return (rho / (4 * Math.PI * L)) * (ln((4 * L) / a) + ln((4 * L) / s) - 2 + s / (2 * L) - s ** 2 / (16 * L ** 2) + s ** 4 / (512 * L ** 4));
  }
  const L = Lb;
  const base = ln((2 * L) / a) + ln((2 * L) / s);
  if (forma === 'L') return (rho / (4 * Math.PI * L)) * (base - 0.2373 + 0.2146 * (s / L) + 0.1035 * (s / L) ** 2 - 0.0424 * (s / L) ** 4);
  if (forma === 'estrella3') return (rho / (6 * Math.PI * L)) * (base + 1.071 - 0.209 * (s / L) + 0.238 * (s / L) ** 2 - 0.054 * (s / L) ** 4);
  if (forma === 'cruz') return (rho / (8 * Math.PI * L)) * (base + 2.912 - 1.071 * (s / L) + 0.645 * (s / L) ** 2 - 0.145 * (s / L) ** 4);
  if (forma === 'anillo') { const D = Lb; return (rho / (2 * Math.PI ** 2 * D)) * (ln((8 * D) / (2 * a)) + ln((4 * D) / s)); }
  return null;
}

// Largo de conductor enterrado y la mayor dimensión en planta (para la resistividad equivalente)
export function geometriaHorizontal({ forma, Lb }) {
  switch (forma) {
    case 'recto': return { largo: Lb, ext: Lb };
    case 'L': return { largo: 2 * Lb, ext: Lb * Math.SQRT2 };
    case 'estrella3': return { largo: 3 * Lb, ext: Lb * Math.sqrt(3) };
    case 'cruz': return { largo: 4 * Lb, ext: 2 * Lb };
    case 'anillo': return { largo: Math.PI * Lb, ext: Lb };
    default: return { largo: 0, ext: 0 };
  }
}

// ---------- Suelo de capas ----------
// capas: [{ rho, h }] (la última sin h). Texto «300 2; 60 10; 1200» = ρ y espesor de cada capa.
export function leerCapas(txt) {
  const capas = String(txt ?? '').split(/[;\n]+/).map((p) => p.trim()).filter(Boolean).map((p) => {
    const [r, e] = p.split(/[\s/]+/).map((x) => (/^∞|inf/i.test(x) ? Infinity : parseFloat(x.replace(',', '.'))));
    return { rho: r, h: e };
  }).filter((c) => c.rho > 0);
  if (!capas.length) return null;
  capas.forEach((c, i) => { if (i === capas.length - 1) delete c.h; else if (!(c.h > 0)) c.h = NaN; });
  return capas.some((c) => Number.isNaN(c.h)) ? null : capas;
}

// Barra vertical desde z0 hasta z0 + L: las capas que atraviesa quedan en paralelo (conductancias por metro)
export function rhoBarra({ capas, z0 = 0, L }) {
  let z = 0;
  let suma = 0;
  const tramos = [];
  for (const c of capas) {
    const fin = c.h == null ? Infinity : z + c.h;
    const l = Math.max(0, Math.min(fin, z0 + L) - Math.max(z, z0));
    if (l > 0) { suma += l / c.rho; tramos.push({ rho: c.rho, l }); }
    z = fin;
  }
  return { rho: L / suma, tramos };
}

export function rhoHorizontal({ capas, ext, h }) {
  const S = Math.max((Math.PI * ext ** 2) / 4, 1);
  const r = burgsdorfYakobs({ S, he: h, capas: capas.map((c, i) => ({ E: i < capas.length - 1 ? String(c.h) : '', rho: Number.isFinite(c.rho) ? String(c.rho) : '∞' })) });
  if (r?.valido && r.rhoEq > 0) return { rho: r.rhoEq, metodo: 'Burgsdorf-Yakobs' };
  // Electrodo muy chico para Burgsdorf-Yakobs: se usa la capa donde está enterrado
  let z = 0;
  for (const c of capas) { const fin = c.h == null ? Infinity : z + c.h; if (h < fin) return { rho: c.rho, metodo: 'capa donde está enterrado' }; z = fin; }
  return { rho: capas.at(-1).rho, metodo: 'última capa' };
}

// ---------- Cálculo completo ----------
// d: { forma, rho | capas, n, L (barra), dBarra (mm), s, A, B, Lb (brazo, largo o diámetro), dCond (mm), h }
export function electrodo(d) {
  const h = d.h ?? 0.6;
  if (esBarras(d.forma)) {
    const L = d.L;
    const a = (d.dBarra ?? 16) / 2000;
    const n = d.forma === 'barra' ? 1 : Math.max(2, Math.round(d.n || 2));
    const rhoInfo = d.capas ? rhoBarra({ capas: d.capas, z0: h, L }) : null;
    const rho = rhoInfo ? rhoInfo.rho : d.rho;
    const pos = posiciones({ forma: d.forma, n, s: d.s, A: d.A, B: d.B });
    const g = grupoBarras({ rho, L, a, pos });
    const largoCond = d.forma === 'barra' ? 0 : d.forma === 'linea' ? (n - 1) * d.s : d.forma === 'circulo' ? n * d.s : 2 * (d.A + d.B);
    return { tipo: 'barras', ...g, rho, rhoInfo, pos, L, largoCond, metodoRho: rhoInfo ? 'capas en paralelo a lo largo de la barra' : null };
  }
  const a = (d.dCond ?? 8) / 2000;
  const geo = geometriaHorizontal({ forma: d.forma, Lb: d.Lb });
  const rhoInfo = d.capas ? rhoHorizontal({ capas: d.capas, ext: geo.ext, h }) : null;
  const rho = rhoInfo ? rhoInfo.rho : d.rho;
  const R = rHorizontal({ forma: d.forma, rho, Lb: d.Lb, a, h });
  return { tipo: 'conductor', R, rho, rhoInfo, largoCond: geo.largo, metodoRho: rhoInfo?.metodo ?? null };
}

// Cuántas barras (con la misma forma y separación) hacen falta para llegar a Robj
export function barrasParaLlegar(d, Robj, nMax = 40) {
  if (!esBarras(d.forma) || d.forma === 'barra' || d.forma === 'rectangulo') return null;
  for (let n = 2; n <= nMax; n++) {
    const r = electrodo({ ...d, n });
    if (r.R <= Robj) return { n, R: r.R };
  }
  return null;
}
