// Fundamentos de corriente continua y alterna: resistencias en serie y paralelo, divisor de tensión,
// código de colores, impedancia de circuitos RLC y conversión estrella-triángulo. Funciones puras.

// Lee una lista de valores escrita a mano: "100, 220; 1k 4,7k 2M2"
export function leerLista(txt) {
  // Separadores: espacio, punto y coma, o coma seguida de espacio. "4,7k" (coma decimal) es un solo valor.
  return String(txt || '').split(/;|,\s|\s+/).map((t) => t.trim()).filter(Boolean).map(leerValor).filter((x) => x != null);
}
// "4,7k" → 4700, "2M2" → 2.200.000, "330" → 330, "0,5" → 0,5
export function leerValor(t) {
  const s = String(t).trim().replace(',', '.');
  const m = s.match(/^(\d*\.?\d+)\s*([kKmMrR]?)(\d*)$/);
  if (!m) return null;
  const mult = { k: 1e3, K: 1e3, M: 1e6, m: 1e-3, r: 1, R: 1, '': 1 }[m[2]];
  const n = m[3] ? Number(`${m[1]}.${m[3]}`) : Number(m[1]);
  return Number.isFinite(n) ? n * mult : null;
}

export function serieParalelo({ R, modo = 'serie', V }) {
  const lista = (R || []).filter((x) => x > 0);
  if (!lista.length) return null;
  const Req = modo === 'serie' ? lista.reduce((a, b) => a + b, 0) : 1 / lista.reduce((a, b) => a + 1 / b, 0);
  if (!(V > 0)) return { Req, n: lista.length };
  const I = V / Req;
  const ramas = lista.map((r) => (modo === 'serie' ? { R: r, V: I * r, I, P: I * I * r } : { R: r, V, I: V / r, P: (V * V) / r }));
  return { Req, n: lista.length, I, P: V * I, ramas };
}

// ---------- Código de colores de resistencias (IEC 60062) ----------
export const COLORES = [
  // [nombre, dígito, multiplicador, tolerancia %, color CSS]
  ['Negro', 0, 1, null, '#111'], ['Café', 1, 10, 1, '#7b3f00'], ['Rojo', 2, 100, 2, '#d32f2f'], ['Naranjo', 3, 1e3, null, '#f57c00'],
  ['Amarillo', 4, 1e4, null, '#fbc02d'], ['Verde', 5, 1e5, 0.5, '#388e3c'], ['Azul', 6, 1e6, 0.25, '#1976d2'], ['Violeta', 7, 1e7, 0.1, '#7b1fa2'],
  ['Gris', 8, 1e8, 0.05, '#9e9e9e'], ['Blanco', 9, 1e9, null, '#fafafa'], ['Dorado', null, 0.1, 5, '#c9a227'], ['Plateado', null, 0.01, 10, '#c0c0c0'],
];
const col = (n) => COLORES.find((c) => c[0] === n);

export function colorAValor({ bandas = 4, b1, b2, b3, mult, tol }) {
  const d = (bandas === 5 ? [b1, b2, b3] : [b1, b2]).map((n) => col(n)?.[1]);
  const m = col(mult)?.[2];
  if (d.some((x) => x == null) || m == null) return null;
  const R = Number(d.join('')) * m;
  return { R, tol: col(tol)?.[3] ?? null };
}

// Valor → colores con 2 o 3 cifras significativas
export function valorAColor(R, bandas = 4) {
  if (!(R > 0)) return null;
  const cifras = bandas === 5 ? 3 : 2;
  let exp = Math.floor(Math.log10(R)) - (cifras - 1);
  let sig = Math.round(R / 10 ** exp);
  if (sig >= 10 ** cifras) { sig /= 10; exp += 1; }
  const dig = String(sig).padStart(cifras, '0').split('').map(Number);
  const mult = COLORES.find((c) => Math.abs(Math.log10(c[2]) - exp) < 1e-9);
  if (!mult) return null;
  return { colores: [...dig.map((x) => COLORES.find((c) => c[1] === x)[0]), mult[0]], R: sig * 10 ** exp, exacto: Math.abs(sig * 10 ** exp - R) / R < 1e-9 };
}

// Serie normalizada E12 y E24: valor comercial más cercano
export const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
export const E24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
export function comercial(R, serie = E12) {
  if (!(R > 0)) return null;
  const d = 10 ** Math.floor(Math.log10(R));
  const cand = [...serie.map((x) => x * d), 10 * d];
  return cand.reduce((a, b) => (Math.abs(b - R) < Math.abs(a - R) ? b : a));
}

// ---------- Corriente alterna: impedancia RLC ----------
// L en H, C en F. Serie: Z = R + j(XL − XC). Paralelo: Y = 1/R + j(1/XC − 1/XL).
export function rlc({ R = 0, L = 0, C = 0, f = 50, V, conexion = 'serie' }) {
  const w = 2 * Math.PI * f;
  const XL = L > 0 ? w * L : 0;
  const XC = C > 0 ? 1 / (w * C) : 0;
  let Zr; let Zx;
  if (conexion === 'serie') {
    if (!(R > 0 || XL > 0 || XC > 0)) return null;
    Zr = R; Zx = XL - XC;
  } else {
    const G = R > 0 ? 1 / R : 0;
    const B = (XC > 0 ? 1 / XC : 0) - (XL > 0 ? 1 / XL : 0);
    if (!(G > 0 || B !== 0)) return null;
    const den = G * G + B * B;
    Zr = G / den; Zx = -B / den;
  }
  const Z = Math.hypot(Zr, Zx);
  const phi = (Math.atan2(Zx, Zr) * 180) / Math.PI;
  const fp = Z > 0 ? Zr / Z : 1;
  const f0 = L > 0 && C > 0 ? 1 / (2 * Math.PI * Math.sqrt(L * C)) : null;
  const r = { w, XL, XC, Zr, Zx, Z, phi, fp, f0, tipo: Math.abs(Zx) < 1e-9 ? 'resistivo' : Zx > 0 ? 'inductivo' : 'capacitivo' };
  if (V > 0 && Z > 0) {
    r.I = V / Z; r.S = V * r.I; r.P = r.S * fp; r.Q = r.S * Math.sin((phi * Math.PI) / 180);
    if (conexion === 'serie') { r.VR = r.I * R; r.VL = r.I * XL; r.VC = r.I * XC; }
    else { r.IR = R > 0 ? V / R : 0; r.IL = XL > 0 ? V / XL : 0; r.IC = XC > 0 ? V / XC : 0; }
  }
  return r;
}

// Valores de una onda senoidal a partir de cualquiera de ellos
export function onda({ Vrms, f = 50 }) {
  if (!(Vrms > 0)) return null;
  const Vp = Vrms * Math.SQRT2;
  return { Vp, Vpp: 2 * Vp, Vmed: (2 * Vp) / Math.PI, T: f > 0 ? 1000 / f : null, w: 2 * Math.PI * f };
}

// ---------- Estrella ↔ triángulo ----------
export function deltaAEstrella([Rab, Rbc, Rca]) {
  const s = Rab + Rbc + Rca;
  if (!(s > 0)) return null;
  return [(Rab * Rca) / s, (Rab * Rbc) / s, (Rbc * Rca) / s]; // Ra, Rb, Rc
}
export function estrellaADelta([Ra, Rb, Rc]) {
  const p = Ra * Rb + Rb * Rc + Rc * Ra;
  if (!(Ra > 0 && Rb > 0 && Rc > 0)) return null;
  return [p / Rc, p / Ra, p / Rb]; // Rab, Rbc, Rca
}

// Carga trifásica equilibrada con impedancia por fase Z (Ω) y cos φ
export function cargaTrifasica({ VL = 380, Z, fp = 1, conexion = 'estrella' }) {
  if (!(VL > 0 && Z > 0)) return null;
  const Vf = conexion === 'estrella' ? VL / Math.sqrt(3) : VL;
  const If = Vf / Z;
  const IL = conexion === 'estrella' ? If : If * Math.sqrt(3);
  const S = Math.sqrt(3) * VL * IL;
  return { Vf, If, IL, S, P: S * fp, Q: S * Math.sqrt(Math.max(0, 1 - fp * fp)) };
}
