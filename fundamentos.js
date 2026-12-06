// Fundamentos de corriente continua y alterna: resistencias en serie y paralelo, divisor de tensión,
// código de colores, impedancia de circuitos RLC y conversión estrella-triángulo. Funciones puras.

// Lee una lista de valores escrita a mano: "100, 220; 1k 4,7k 2M2"
export function leerLista(txt) {
  // Separadores: espacio, punto y coma, o coma seguida de espacio. "4,7k" (coma decimal) es un solo valor.
  return String(txt || '').split(/;|,\s|\s+/).map((t) => t.trim()).filter(Boolean).map(leerValor).filter((x) => x != null);
}
// "4,7k" → 4700, "2M2" → 2.200.000, "330" → 330, "0,5" → 0,5
export function leerValor(t) {
  let s = String(t).trim();
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // "1.000" o "4.700": punto de miles, como se escribe en Chile
  s = s.replace(',', '.');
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
    const Bref = Math.max(XC > 0 ? 1 / XC : 0, XL > 0 ? 1 / XL : 0);
    if (!(G > 0) && Math.abs(B) <= 1e-9 * Bref && Bref > 0) {
      // L y C ideales en resonancia sin resistencia: impedancia infinita, no entra corriente de la red
      const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
      const r = { w, XL, XC, Zr: Infinity, Zx: 0, Z: Infinity, phi: 0, fp: 1, f0, tipo: 'resonancia' };
      if (V > 0) Object.assign(r, { I: 0, S: 0, P: 0, Q: 0, IR: 0, IL: V / XL, IC: V / XC });
      return r;
    }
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

// ---------- Leyes: Kirchhoff, superposición y Thévenin ----------
// Circuito de dos fuentes: V1 con R1 y V2 con R2 llegan al nodo A; R3 va de A a tierra (0 V).
const par = (a, b) => (a * b) / (a + b);
export function dosFuentes({ V1, V2, R1, R2, R3 }) {
  if (![V1, V2, R1, R2, R3].every(Number.isFinite) || R1 <= 0 || R2 <= 0 || R3 <= 0) return null;
  const VA = (V1 / R1 + V2 / R2) / (1 / R1 + 1 / R2 + 1 / R3); // ley de corrientes en el nodo A
  const I1 = (V1 - VA) / R1; const I2 = (V2 - VA) / R2; const I3 = VA / R3;
  // Superposición: cada fuente sola, con la otra en cortocircuito
  const VA1 = (V1 * par(R2, R3)) / (R1 + par(R2, R3));
  const VA2 = (V2 * par(R1, R3)) / (R2 + par(R1, R3));
  // Thévenin visto desde R3
  const Rth = par(R1, R2); const Vth = (V1 / R1 + V2 / R2) / (1 / R1 + 1 / R2);
  return {
    VA, I1, I2, I3,
    P: { R1: I1 * I1 * R1, R2: I2 * I2 * R2, R3: I3 * I3 * R3, V1: V1 * I1, V2: V2 * I2 },
    lck: I1 + I2 - I3, // debe dar 0
    sup: { I3a: VA1 / R3, I3b: VA2 / R3 },
    Vth, Rth, IthR3: Vth / (Rth + R3), Pmax: (Vth * Vth) / (4 * Rth),
  };
}

// ---------- Ley de Joule ----------
export const RHO_CU = 0.0172; // Ω·mm²/m a 20 °C
export function joule({ modo = 'union', I, Rm, L, S, fases = 'mono', horas = 24, precio }) {
  if (!Number.isFinite(I) || I <= 0) return null;
  let R; let n = 1;
  if (modo === 'union') {
    if (!Number.isFinite(Rm) || Rm <= 0) return null;
    R = Rm / 1000;
  } else {
    if (!Number.isFinite(L) || !Number.isFinite(S) || L <= 0 || S <= 0) return null;
    R = (RHO_CU * L) / S * (1 + 0.00393 * (70 - 20)); // conductor caliente, a 70 °C
    n = fases === 'tri' ? 3 : 2; // conductores que llevan la corriente
  }
  const P = n * I * I * R;
  const h = Number.isFinite(horas) && horas > 0 ? horas : 24;
  const kWhDia = (P * h) / 1000;
  return { R, n, P, Qhora: P * 3600, kWhDia, kWhMes: kWhDia * 30, costoMes: Number.isFinite(precio) ? kWhDia * 30 * precio : null };
}

// ---------- Ley de Faraday ----------
// E = 4,44 · f · N · B · A (A en m²)
export function faraday({ modo = 'espiras', V, f = 50, B = 1.2, Acm2, V1, N1, N2, I2 }) {
  if (modo === 'espiras') {
    if (![V, f, B, Acm2].every(Number.isFinite) || V <= 0 || f <= 0 || B <= 0 || Acm2 <= 0) return null;
    const A = Acm2 / 1e4;
    const vPorEspira = 4.44 * f * B * A;
    return { vPorEspira, espirasPorVolt: 1 / vPorEspira, N: Math.ceil(V / vPorEspira), flujo: B * A };
  }
  if (![V1, N1, N2].every(Number.isFinite) || N1 <= 0 || N2 <= 0) return null;
  const a = N1 / N2;
  return { a, V2: V1 / a, I1: Number.isFinite(I2) ? I2 / a : null };
}

// ---------- Circuito mixto escrito como expresión ----------
// "100 + (220 // 330)": + es serie, // (o |, ∥) es paralelo y tiene prioridad sobre +, como × sobre +.
// Devuelve un árbol { t: 'R', v, n } | { t: 'S' | 'P', h: [hijos] } con las resistencias numeradas en orden.
export function leerMixto(txt) {
  const s = String(txt || '').replace(/∥|\|\||\|/g, '//');
  const tokens = s.match(/\/\/|\+|\(|\)|[^\s+()/]+/g) || [];
  let i = 0; let n = 0;
  const unir = (t, a, b) => ({ t, h: [...(a.t === t ? a.h : [a]), ...(b.t === t ? b.h : [b])] });
  function factor() {
    const tok = tokens[i++];
    if (tok === '(') { const e = suma(); if (tokens[i++] !== ')') throw new Error('Falta cerrar un paréntesis'); return e; }
    const v = leerValor(tok ?? '');
    if (!(v > 0)) throw new Error(tok == null ? 'La expresión está incompleta' : `No entiendo "${tok}"`);
    return { t: 'R', v, n: ++n };
  }
  function paralelo() { let a = factor(); while (tokens[i] === '//') { i++; a = unir('P', a, factor()); } return a; }
  function suma() { let a = paralelo(); while (tokens[i] === '+') { i++; a = unir('S', a, paralelo()); } return a; }
  try {
    if (!tokens.length) return null;
    const arbol = suma();
    if (i < tokens.length) throw new Error(`Sobra "${tokens[i]}"`);
    return arbol;
  } catch (e) { return { error: e.message }; }
}
// tipo: 'R' resistencias (Ω), 'C' condensadores (µF) o 'L' bobinas (mH, sin acoplamiento entre ellas).
// Los condensadores se combinan al revés: en paralelo se suman y en serie se suman sus inversos.
const zHoja = (tipo, v) => (tipo === 'C' ? 1 / v : v);
function zArbol(a, tipo) {
  if (a.t === 'R') return zHoja(tipo, a.v);
  return a.t === 'S' ? a.h.reduce((s, x) => s + zArbol(x, tipo), 0) : 1 / a.h.reduce((s, x) => s + 1 / zArbol(x, tipo), 0);
}
export function reqArbol(a, tipo = 'R') {
  const z = zArbol(a, tipo);
  return tipo === 'C' ? 1 / z : z;
}
// Reparte la tensión por el árbol. R: V, I y P de cada una. C: V, carga Q (µC) y energía (J).
// L: V e I en alterna a la frecuencia f (la tensión se reparte en proporción a la reactancia).
export function resolverArbol(a, V, tipo = 'R', f = 50) {
  const Req = reqArbol(a, tipo); const hojas = [];
  (function rep(x, Vx) {
    if (x.t === 'R') {
      const v = x.v;
      if (tipo === 'C') return hojas.push({ n: x.n, C: v, V: Vx, Q: v * Vx, E: 0.5 * v * 1e-6 * Vx * Vx });
      if (tipo === 'L') { const XL = 2 * Math.PI * f * v / 1000; return hojas.push({ n: x.n, L: v, XL, V: Vx, I: Vx / XL }); }
      return hojas.push({ n: x.n, R: v, V: Vx, I: Vx / v, P: (Vx * Vx) / v });
    }
    const Ix = Vx / zArbol(x, tipo);
    for (const h of x.h) rep(h, x.t === 'P' ? Vx : Ix * zArbol(h, tipo));
  })(a, V > 0 ? V : 0);
  const out = { Req, ramas: V > 0 ? hojas : null };
  if (!(V > 0)) return out;
  if (tipo === 'C') return { ...out, Q: Req * V, E: 0.5 * Req * 1e-6 * V * V };
  if (tipo === 'L') { const XL = 2 * Math.PI * f * Req / 1000; return { ...out, XL, I: V / XL }; }
  return { ...out, I: V / Req, P: (V * V) / Req };
}
export function textoArbol(a, raiz = true, letra = 'R') {
  if (a.t === 'R') return `${letra}${a.n}`;
  const t = a.h.map((x) => textoArbol(x, false, letra)).join(a.t === 'S' ? ' + ' : ' ∥ ');
  return raiz ? t : `(${t})`;
}

// Escribe el árbol como expresión: 4700 → "4,7k"
export function valorTexto(v) {
  const [d, s] = v >= 1e6 ? [v / 1e6, 'M'] : v >= 1e3 ? [v / 1e3, 'k'] : [v, ''];
  return `${String(Math.round(d * 1000) / 1000).replace('.', ',')}${s}`;
}
export function arbolATexto(a, dentro = false) {
  if (!a) return '';
  if (a.t === 'R') return valorTexto(a.v);
  const t = a.h.map((x) => arbolATexto(x, true)).join(a.t === 'S' ? ' + ' : ' // ');
  return dentro ? `(${t})` : t;
}
const aplanar = (a) => {
  if (a.t === 'R') return a;
  const h = a.h.map(aplanar).flatMap((x) => (x.t === a.t ? x.h : [x]));
  return h.length === 1 ? h[0] : { t: a.t, h };
};
const hojas = (a) => (a.t === 'R' ? [a] : a.h.flatMap(hojas));

// Arma el circuito paso a paso. op: 'serie' | 'paralelo' (junto a la resistencia n, o a todo el circuito si n es 0),
// 'cambiar', 'quitar'. Devuelve { arbol, sel } con sel = número de la resistencia nueva o editada.
export function editarArbol(arbol, op, n, v) {
  if (!arbol) return op === 'serie' || op === 'paralelo' ? (v > 0 ? { arbol: { t: 'R', v, n: 1 }, sel: 1 } : null) : null;
  const a = structuredClone(arbol);
  const nuevo = { t: 'R', v, nuevo: true };
  let raiz = a;
  if ((op === 'serie' || op === 'paralelo') && !(v > 0)) return null;
  if (op === 'cambiar' && !(v > 0)) return null;
  if (!n && (op === 'serie' || op === 'paralelo')) raiz = { t: op === 'serie' ? 'S' : 'P', h: [a, nuevo] };
  else {
    const camino = [];
    const buscar = (x) => { if (x.t === 'R') return x.n === n; for (let i = 0; i < x.h.length; i++) { camino.push([x, i]); if (buscar(x.h[i])) return true; camino.pop(); } return false; };
    if (!buscar(a)) return null;
    const [padre, i] = camino[camino.length - 1] || [];
    const hoja = padre ? padre.h[i] : a;
    if (op === 'cambiar') { hoja.v = v; hoja.nuevo = true; }
    else if (op === 'quitar') {
      if (!padre) return { arbol: null, sel: 0 };
      padre.h.splice(i, 1);
    } else {
      const t = op === 'serie' ? 'S' : 'P';
      if (padre && padre.t === t) padre.h.splice(i + 1, 0, nuevo);
      else if (padre) padre.h[i] = { t, h: [hoja, nuevo] };
      else raiz = { t, h: [hoja, nuevo] };
    }
  }
  raiz = aplanar(raiz);
  let sel = 0;
  hojas(raiz).forEach((h, k) => { h.n = k + 1; if (h.nuevo) { sel = k + 1; delete h.nuevo; } });
  return { arbol: raiz, sel };
}

// Reducción paso a paso: junta primero los grupos más internos.
export function pasosReq(arbol, tipo = 'R') {
  const pasos = [];
  let letra = 0;
  const nombre = (x) => x.nombre || `${tipo}${x.n}`;
  // R y L: en serie se suman. C: en paralelo se suman. En el otro caso, se suman los inversos.
  const comb = (t, vs) => ((t === 'S') !== (tipo === 'C') ? vs.reduce((s, v) => s + v, 0) : 1 / vs.reduce((s, v) => s + 1 / v, 0));
  (function red(x) {
    if (x.t === 'R') return x;
    const h = x.h.map(red);
    const valor = comb(x.t, h.map((c) => c.v));
    const nom = `${tipo}${letra < 26 ? String.fromCharCode(97 + letra) : letra + 1}`; // Ra, Rb, Rc…
    letra++;
    pasos.push({ tipo: x.t === 'S' ? 'serie' : 'paralelo', partes: h.map((c) => [nombre(c), c.v]), nombre: nom, v: valor });
    return { t: 'R', v: valor, nombre: nom };
  })(arbol);
  return pasos;
}

// ---------- Red armada por el usuario: análisis nodal (MNA) ----------
// elementos: [{ tipo: 'R' | 'V' | 'I', a, b, valor }]. Nodos con nombre; 'tierra' es la referencia (0 V).
// R: entre a y b (Ω). V: fuente de tensión con + en a y − en b (V). I: fuente de corriente que empuja
// la corriente desde b hacia a por dentro de la fuente, o sea, entrega I al nodo a (A).
function gauss(M, y) {
  const n = y.length; const A = M.map((f, i) => [...f, y[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let f = c + 1; f < n; f++) if (Math.abs(A[f][c]) > Math.abs(A[p][c])) p = f;
    if (Math.abs(A[p][c]) < 1e-12) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let f = 0; f < n; f++) if (f !== c) { const k = A[f][c] / A[c][c]; for (let j = c; j <= n; j++) A[f][j] -= k * A[c][j]; }
  }
  return A.map((f, i) => f[n] / f[i]);
}
function mna(elementos, nodos, extra = []) {
  const idx = Object.fromEntries(nodos.map((n, i) => [n, i]));
  const fuentesV = elementos.filter((e) => e.tipo === 'V');
  const N = nodos.length + fuentesV.length;
  const G = Array.from({ length: N }, () => Array(N).fill(0)); const y = Array(N).fill(0);
  const add = (f, c, v) => { if (f != null && c != null) G[f][c] += v; };
  for (const e of [...elementos, ...extra]) {
    const a = idx[e.a]; const b = idx[e.b];
    if (e.tipo === 'R') { const g = 1 / e.valor; add(a, a, g); add(b, b, g); add(a, b, -g); add(b, a, -g); }
    if (e.tipo === 'I') { if (a != null) y[a] += e.valor; if (b != null) y[b] -= e.valor; }
  }
  fuentesV.forEach((e, k) => {
    const f = nodos.length + k; const a = idx[e.a]; const b = idx[e.b];
    if (a != null) { G[a][f] += 1; G[f][a] += 1; }
    if (b != null) { G[b][f] -= 1; G[f][b] -= 1; }
    y[f] = e.valor;
  });
  const x = gauss(G, y);
  if (!x) return null;
  const V = { tierra: 0 }; nodos.forEach((n, i) => { V[n] = x[i]; });
  return { V, Ifuente: fuentesV.map((_, k) => x[nodos.length + k]) };
}
export function resolverRed(elementos, thev = null) {
  const els = (elementos || []).filter((e) => ['R', 'V', 'I'].includes(e.tipo) && e.a && e.b && e.a !== e.b && Number.isFinite(e.valor) && (e.tipo !== 'R' || e.valor > 0));
  if (!els.length) return null;
  const nodos = [...new Set(els.flatMap((e) => [e.a, e.b]))].filter((n) => n !== 'tierra').sort();
  if (!els.some((e) => e.a === 'tierra' || e.b === 'tierra')) return { error: 'Conecta al menos un elemento al nodo 0 V (referencia).' };
  const s = mna(els, nodos);
  if (!s) return { error: 'El circuito no tiene solución única: revisa que no haya nodos sueltos (conectados por un solo lado), fuentes de tensión en paralelo o fuentes de corriente en serie.' };
  let k = 0;
  const ramas = els.map((e) => {
    const Vab = s.V[e.a] - s.V[e.b];
    // I: corriente que va de a hacia b por fuera de la fuente (por el elemento, en R)
    if (e.tipo === 'R') return { ...e, Vab, I: Vab / e.valor, P: (Vab * Vab) / e.valor };
    if (e.tipo === 'V') { const I = s.Ifuente[k++]; return { ...e, Vab, I: -I, P: -Vab * I }; } // P > 0: entrega energía
    return { ...e, Vab, I: e.valor, P: Vab * e.valor };
  });
  // Ley de corrientes: en cada nodo, lo que sale por los elementos suma cero
  const lck = nodos.map((n) => {
    let sale = 0;
    for (const r of ramas) {
      const Isale = r.tipo === 'R' ? r.I : r.tipo === 'V' ? -r.I : -r.valor; // por la fuente, la corriente sale por a
      if (r.a === n) sale += Isale;
      if (r.b === n) sale -= Isale;
    }
    return { nodo: n, suma: sale };
  });
  const out = { nodos, V: s.V, ramas, lck };
  if (thev && thev.x && thev.y && thev.x !== thev.y && (s.V[thev.x] != null) && (s.V[thev.y] != null)) {
    const Vth = s.V[thev.x] - s.V[thev.y];
    // Rth: fuentes de tensión en cortocircuito (0 V), fuentes de corriente abiertas, y se inyecta 1 A entre x e y
    const apagadas = els.filter((e) => e.tipo !== 'I').map((e) => (e.tipo === 'V' ? { ...e, valor: 0 } : e));
    const t = mna(apagadas, nodos, [{ tipo: 'I', a: thev.x, b: thev.y, valor: 1 }]);
    const Rth = t ? t.V[thev.x] - t.V[thev.y] : Infinity;
    out.thev = { ...thev, Vth, Rth, IN: Rth > 1e-12 && Number.isFinite(Rth) ? Vth / Rth : null, Pmax: Rth > 1e-12 && Number.isFinite(Rth) ? (Vth * Vth) / (4 * Rth) : null };
  }
  return out;
}
