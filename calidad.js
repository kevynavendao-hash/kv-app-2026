// Calidad de energía del tablero: balance de fases (RIC N°10, 5.1.1.5), neutro con armónicos (RIC N°03, 6.4;
// IEC 60364-5-52, anexo E) y protección contra sobretensiones (RIC N°06, 6.2.2 y 13; RIC N°11, 8.3.12;
// IEC 60364-4-44 y 60364-5-53, IEC 61643-11). Funciones puras, sin interfaz.

// ---------- Balance de fases ----------
const FASE = { R: 0, S: 1, T: 2, L1: 0, L2: 1, L3: 2 };
export const NOMBRES_FASE = ['R', 'S', 'T'];

// "Cocina 3500; Enchufes 1,5 kW S; Termo 12 A" → [{ nombre, W, A, fase }]. Separador ; o salto de línea.
export function parsearCargas(txt) {
  return String(txt || '').split(/[;\n]+/).map((x) => x.trim()).filter(Boolean).map((s, i) => {
    const m = s.match(/(\d+(?:[.,]\d+)?)\s*(kw|w|a)?\s*(?:\b(L1|L2|L3|R|S|T)\b)?\s*$/i);
    if (!m) return null;
    const val = Number(m[1].replace(',', '.'));
    if (!(val > 0)) return null;
    const u = (m[2] || 'w').toLowerCase();
    return {
      nombre: s.slice(0, m.index).trim() || `Circuito ${i + 1}`,
      W: u === 'kw' ? val * 1000 : u === 'w' ? val : null,
      A: u === 'a' ? val : null,
      fase: m[3] ? FASE[m[3].toUpperCase()] : null,
    };
  }).filter(Boolean);
}

// Desequilibrio: mayor diferencia con el promedio, en % del promedio
export function desequilibrio(I) {
  const prom = (I[0] + I[1] + I[2]) / 3;
  if (!(prom > 0)) return 0;
  return (Math.max(...I.map((x) => Math.abs(x - prom))) / prom) * 100;
}
// Corriente de neutro con cargas del mismo factor de potencia: |Ia + a²·Ib + a·Ic|
export const corrienteNeutro = ([a, b, c]) => Math.sqrt(Math.max(0, a * a + b * b + c * c - a * b - b * c - c * a));

// Reparte corrientes en 3 fases: mayor primero a la fase más liviana, y luego mueve o intercambia mientras baje la diferencia
export function repartir(Is, base = [0, 0, 0]) {
  const orden = Is.map((I, i) => ({ I, i })).sort((p, q) => q.I - p.I);
  const tot = [...base];
  const asig = new Array(Is.length).fill(0);
  for (const { I, i } of orden) { const k = tot.indexOf(Math.min(...tot)); asig[i] = k; tot[k] += I; }
  const rango = (t) => Math.max(...t) - Math.min(...t);
  for (let iter = 0; iter < 500; iter++) {
    let mejor = null;
    for (let a = 0; a < Is.length; a++) {
      for (let k = 0; k < 3; k++) {
        if (k === asig[a]) continue;
        const t = [...tot]; t[asig[a]] -= Is[a]; t[k] += Is[a];
        if (rango(t) < rango(tot) - 1e-9 && (!mejor || rango(t) < mejor.r)) mejor = { r: rango(t), t, mov: [[a, k]] };
      }
      for (let b = a + 1; b < Is.length; b++) {
        if (asig[a] === asig[b]) continue;
        const t = [...tot]; const d = Is[a] - Is[b]; t[asig[a]] -= d; t[asig[b]] += d;
        if (rango(t) < rango(tot) - 1e-9 && (!mejor || rango(t) < mejor.r)) mejor = { r: rango(t), t, mov: [[a, asig[b]], [b, asig[a]]] };
      }
    }
    if (!mejor) break;
    mejor.mov.forEach(([i, k]) => { asig[i] = k; });
    tot.splice(0, 3, ...mejor.t);
  }
  return { asig, tot };
}

export function balanceFases({ cargas = [], V = 220, fp = 1, triKW = 0, meta = 10 } = {}) {
  if (!cargas.length) return null;
  const f = Math.min(1, Math.max(0.3, fp || 1));
  const Is = cargas.map((c) => (c.A != null ? c.A : c.W / (V * f)));
  const Itri = triKW > 0 ? (triKW * 1000) / (Math.sqrt(3) * V * Math.sqrt(3) * f) : 0; // V fase-neutro: √3·V entre fases
  const base = [Itri, Itri, Itri];
  const sug = repartir(Is, base);
  const res = (asig) => {
    const I = [...base];
    asig.forEach((k, i) => { I[k] += Is[i]; });
    return { I, W: I.map((x) => x * V * f), pct: desequilibrio(I), In: corrienteNeutro(I) };
  };
  const sugerida = { asig: sug.asig, ...res(sug.asig) };
  const conFase = cargas.every((c) => c.fase != null);
  const actual = conFase ? { asig: cargas.map((c) => c.fase), ...res(cargas.map((c) => c.fase)) } : null;
  const cambios = actual ? cargas.map((c, i) => ({ i, nombre: c.nombre, de: c.fase, a: sug.asig[i] })).filter((x) => x.de !== x.a) : [];
  return { Is, Itri, sugerida, actual, cambios, meta, cumple: sugerida.pct <= meta + 1e-9, cumpleActual: actual ? actual.pct <= meta + 1e-9 : null };
}

// ---------- Armónicos y neutro ----------
// IEC 60364-5-52, anexo E (tabla E.52.1): cables de 4 y 5 conductores con tercer armónico h3 (% de la corriente de fase)
export function factorTercerArmonico(h3) {
  if (h3 <= 15) return { f: 1, base: 'fase' };
  if (h3 <= 33) return { f: 0.86, base: 'fase' };
  if (h3 <= 45) return { f: 0.86, base: 'neutro' };
  return { f: 1, base: 'neutro' };
}
// Límites de la norma técnica de calidad de servicio para sistemas de distribución (CNE, 2024), art. 3-8, tabla 11, en
// el punto de conexión de usuarios de BT: tercer armónico hasta 16,6 % de la fundamental (4,6 A en tarifa BT1) y THD
// de corriente hasta 20 % (no aplica a BT1), el 95 % del tiempo de una semana, en promedios de 10 minutos.
export const H3_MAX_BT = 16.6;
// Corriente de neutro por triples armónicos en un circuito trifásico equilibrado: IN = 3 · h3 · Ib
export function neutroArmonicos({ Ib, h3 }) {
  if (!(Ib > 0)) return null;
  const h = Math.max(0, Math.min(100, h3 || 0));
  const IN = 3 * (h / 100) * Ib;
  const { f, base } = factorTercerArmonico(h);
  const Idis = (base === 'fase' ? Ib : IN) / f;
  return { Ib, h3: h, IN, f, base, Idis };
}
// Neutro mínimo respecto de la fase en alimentadores y circuitos trifásicos. filtros: 'no' | 'conc' | 'dist'.
// Cargas lineales: igual a la fase (RIC N°03, 6.4.2). No lineales (LED, computadores, variadores): 50 % mayor sin filtros
// (RIC N°04, 5.3) o con filtro concentrado (RIC N°03, 6.4.3 a), e igual con filtros repartidos o en cada carga (6.4.3 b).
export function neutroMinimoRIC({ noLineal = true, filtros = 'no' }) {
  if (!noLineal) return { k: 1, punto: 'RIC N°03, 6.4.2' };
  if (filtros === 'dist') return { k: 1, punto: 'RIC N°03, 6.4.3 b' };
  return { k: 1.5, punto: filtros === 'conc' ? 'RIC N°03, 6.4.3 a' : 'RIC N°04, 5.3' };
}

// ---------- Sobretensiones (DPS) ----------
// Tensión soportada a impulso por categoría (instalaciones de 220/380 V, IEC 60364-4-44, tabla 443.2)
export const CATEGORIAS = { IV: 6, III: 4, II: 2.5, I: 1.5 };
// Tensión fase-neutro U0 a partir de la tensión del sistema: en monofásico es la misma; en trifásico
// es la de fase dividida por √3, con las nominales de la norma (380/220, 400/230, 415/240).
// Si no hay tensión del sistema se usa la U0 guardada en versiones anteriores, o 220 V.
const NOMINALES_U0 = { 380: 220, 400: 230, 415: 240, 440: 254, 480: 277 };
export function tensionFaseNeutro(V, tri = true, U0prev) {
  const x = Number(V);
  if (!(x > 0)) return Number(U0prev) > 0 ? Number(U0prev) : 220;
  if (!tri) return x;
  return NOMINALES_U0[x] ?? x / Math.sqrt(3);
}

// Usos en que el RIC exige el DPS: nombre y exigencia con su punto
const AMBAS = 'protección contra sobretensiones transitorias (IEC 61643-11) y permanentes (UNE-EN 50550)';
export const USOS_DPS = {
  ascensor: ['Ascensores', `los circuitos de ascensores llevan ${AMBAS} (RIC N°11, 8.3.12 y 9.5.3.3)`],
  datacenter: ['Data center', `los data center llevan ${AMBAS} (RIC N°11, 9.5.3.3)`],
  ccm: ['Centro de control de motores (CCM)', `los centros de control de motores llevan ${AMBAS} (RIC N°07, 5.6.2.10)`],
  ve: ['Recarga pública de vehículos eléctricos', 'la recarga pública lleva un DPS de tipo 2 como mínimo, en el tablero que alimenta los SAVE o dentro de cada uno, aguas abajo de la protección contra sobrecorriente que recomiende el fabricante (RIC N°15, 12.7)'],
};

export function dps({ esquema = 'TN-S', U0 = 220, tri = true, pararrayos = false, aerea = false, sensibles = false, dEquipos = 0, uso = 'no', tierra80 = false } = {}) {
  // Con pararrayos el tipo 1 es obligatorio; con línea aérea se recomienda (IEC 60364-5-53, 534.4.1)
  const tipo1 = pararrayos;
  const recom1 = !pararrayos && aerea;
  // Uc mínima (IEC 60364-5-53, tabla 534.2)
  const UcLPE = esquema === 'IT' ? Math.sqrt(3) * U0 : 1.1 * U0;
  const UcLN = 1.1 * U0;
  const UcNPE = U0;
  // Conexión: en TT el DPS va antes del diferencial en 3+1 (CT2)
  const ct2 = esquema === 'TT';
  const polos = tri ? (ct2 ? '3+1 (L-N y N-PE)' : '4 polos (L-PE y N-PE)') : (ct2 ? '1+1 (L-N y N-PE)' : '2 polos (L-PE y N-PE)');
  const Iimp = tipo1 || recom1 ? 12.5 : null; // kA 10/350 por polo, sin análisis de riesgo
  const IimpNPE = (tipo1 || recom1) && ct2 ? (tri ? 50 : 25) : null;
  const In = 5; // kA 8/20 por polo, tipo 2 mínimo
  const InNPE = ct2 ? (tri ? 20 : 10) : null;
  const Uw = sensibles ? CATEGORIAS.I : CATEGORIAS.II;
  const lejos = dEquipos > 10;
  return {
    tipo: tipo1 ? 'Tipo 1 + 2' : recom1 ? 'Tipo 2, mejor tipo 1 + 2' : 'Tipo 2', tipo1, recom1, Iimp, IimpNPE, In, InNPE,
    UcLPE, UcLN, UcNPE, polos, ct2, Up: 2.5, Uw, adicional: sensibles || lejos, tipo3: sensibles, lejos,
    secPE: tipo1 || recom1 ? 16 : 6, exigido: [tierra80 && 'tierra80', USOS_DPS[uso] && uso, pararrayos && 'pararrayos'].filter(Boolean),
  };
}
