// Selectividad entre dos protecciones en serie (aguas arriba A, aguas abajo B) por comparación de curvas
// tiempo-corriente: hay selectividad para una corriente I si el tiempo mínimo de disparo de A es mayor
// que el tiempo máximo de despeje de B. La selectividad llega hasta la primera corriente donde las bandas
// se tocan (selectividad amperimétrica y cronométrica). Funciones puras, sin interfaz.
//
// Curvas típicas (referenciales; el estudio final se hace con las curvas o tablas del fabricante):
//  - 'mcb' automático modular (IEC 60898-1). Térmico: banda entre 1,13 In (no dispara en 1 h) y 1,45 In
//    (dispara antes de 1 h), con t = K / (u² − 1), u = I / umbral; K da 26 a 52 s a 2,55 In (la norma pide
//    1 a 60 s) y unos 10 s como máximo a 5 In. Magnético: B 3-5 In, C 5-10 In, D 10-20 In, despeje < 0,1 s.
//  - 'mccb' caja moldeada termomagnética (IEC 60947-2). Térmico ajustable Ir: no dispara a 1,05 Ir, dispara a
//    1,30 Ir antes de 2 h, a 6 Ir entre unos 10 y 15 s. Magnético Im ajustable con ±20 %.
//  - 'lsi' relé electrónico: largo retardo L (Ir, tr a 6 Ir, I²t = cte, ±20 %), corto retardo S (Isd × Ir
//    ±10 %, tiempo fijo tsd) e instantáneo I (Ii × In ±10 %, o desactivado).
// Los tiempos se limitan a 0,01 s (lo más rápido que abre un interruptor) e Infinity significa "no dispara".

export const T_INST_MIN = 0.01; // s, disparo instantáneo más rápido
export const T_INST_MAX_MCB = 0.1; // s, IEC 60898-1: despeje en la zona magnética
export const K_MCB = { B: [3, 5], C: [5, 10], D: [10, 20] };

// Curva térmica t = K / (u² − 1), con u = I / umbral (Infinity bajo el umbral)
const termica = (K, umbral) => (I) => { const u = I / umbral; return u > 1 ? K / (u * u - 1) : Infinity; };
export const K_TERM = { mcb: 109, mccb: 304 };
export const UMBRAL_TERM = { mcb: [1.13, 1.45], mccb: [1.05, 1.3] };

// Normaliza una protección. p: { tipo, In, curva, Ir, Im, tr, Isd, tsd, Ii }
export function protecc(p = {}) {
  const tipo = p.tipo || 'mcb';
  const In = Number(p.In) || 0;
  if (tipo === 'mcb') return { tipo, In, curva: K_MCB[p.curva] ? p.curva : 'C', Ir: In };
  const Ir = Number(p.Ir) > 0 ? Math.min(Number(p.Ir), In || Number(p.Ir)) : In;
  if (tipo === 'mccb') return { tipo, In, Ir, Im: Number(p.Im) > 0 ? Number(p.Im) : 10 };
  return { tipo: 'lsi', In, Ir, tr: Number(p.tr) > 0 ? Number(p.tr) : 10, Isd: Number(p.Isd) > 0 ? Number(p.Isd) : 0, tsd: Number(p.tsd) >= 0 ? Number(p.tsd) : 0.1, Ii: Number(p.Ii) > 0 ? Number(p.Ii) : 0 };
}

// Umbral magnético o de corto retardo (A): [mínimo, máximo] de la corriente que hace disparar "rápido"
export function umbralRapido(p) {
  const q = protecc(p);
  if (q.tipo === 'mcb') return [K_MCB[q.curva][0] * q.In, K_MCB[q.curva][1] * q.In];
  if (q.tipo === 'mccb') return [0.8 * q.Im * q.In, 1.2 * q.Im * q.In];
  const s = q.Isd > 0 ? [0.9 * q.Isd * q.Ir, 1.1 * q.Isd * q.Ir] : null;
  const i = q.Ii > 0 ? [0.9 * q.Ii * q.In, 1.1 * q.Ii * q.In] : null;
  return s || i || [Infinity, Infinity];
}

// Tiempos mínimo y máximo de disparo (s) para la corriente I (A)
export function tiempos(p, I) {
  const q = protecc(p);
  if (!(q.In > 0) || !(I > 0)) return { tmin: Infinity, tmax: Infinity };
  if (q.tipo === 'mcb') {
    const [k1, k2] = K_MCB[q.curva];
    const tmin = I >= k1 * q.In ? T_INST_MIN : Math.max(T_INST_MIN, termica(K_TERM.mcb, UMBRAL_TERM.mcb[0] * q.In)(I));
    const tmax = I >= k2 * q.In ? T_INST_MAX_MCB : Math.max(T_INST_MAX_MCB, termica(K_TERM.mcb, UMBRAL_TERM.mcb[1] * q.In)(I));
    return { tmin, tmax };
  }
  if (q.tipo === 'mccb') {
    const [i1, i2] = [0.8 * q.Im * q.In, 1.2 * q.Im * q.In];
    const tmin = I >= i1 ? T_INST_MIN : Math.max(T_INST_MIN, termica(K_TERM.mccb, UMBRAL_TERM.mccb[0] * q.Ir)(I));
    const tmax = I >= i2 ? 0.05 : Math.max(0.05, termica(K_TERM.mccb, UMBRAL_TERM.mccb[1] * q.Ir)(I));
    return { tmin, tmax };
  }
  // LSI
  const x = I / q.Ir;
  const L = (f) => (x > 1.05 ? (f * q.tr * 36) / (x * x) : Infinity);
  let tmin = x < 1.05 ? Infinity : L(0.8);
  let tmax = x < 1.2 ? Infinity : L(1.2);
  if (q.Isd > 0) {
    if (I >= 0.9 * q.Isd * q.Ir) tmin = Math.min(tmin, Math.max(T_INST_MIN, q.tsd - 0.02));
    if (I >= 1.1 * q.Isd * q.Ir) tmax = Math.min(tmax, q.tsd + 0.06);
  }
  if (q.Ii > 0) {
    if (I >= 0.9 * q.Ii * q.In) tmin = T_INST_MIN;
    if (I >= 1.1 * q.Ii * q.In) tmax = 0.05;
  }
  return { tmin: Math.max(T_INST_MIN, tmin), tmax };
}

// Corrientes en escala logarítmica
export function escala(desde, hasta, n = 400) {
  const a = Math.log(desde); const b = Math.log(hasta);
  return Array.from({ length: n }, (_, i) => Math.exp(a + ((b - a) * i) / (n - 1)));
}

// Selectividad entre A (arriba) y B (abajo) hasta la corriente de cortocircuito Ik (A) en el punto de B.
// Devuelve { tipo: 'total' | 'parcial' | 'nula', Is, zona, avisos }
//  Is: primera corriente donde A podría disparar antes o junto con B (límite de selectividad), o null si es total.
//  zona: 'sobrecarga' si las curvas se tocan antes del magnético de B, 'cortocircuito' si después.
export function selectividad({ A, B, Ik }) {
  const a = protecc(A); const b = protecc(B);
  const avisos = [];
  if (!(a.In > 0 && b.In > 0)) return null;
  if (a.Ir <= b.Ir) avisos.push('La protección de aguas arriba debe ser de mayor corriente que la de aguas abajo.');
  const IkA = Ik > 0 ? Ik : umbralRapido(b)[1] * 20;
  let Is = null;
  for (const I of escala(b.Ir * 1.05, IkA * 1.0001)) {
    const ta = tiempos(a, I); const tb = tiempos(b, I);
    if (ta.tmin === Infinity) continue; // A no dispara a esta corriente
    if (!(ta.tmin > tb.tmax)) { Is = I; break; }
  }
  const [rapidoB1, rapidoB2] = umbralRapido(b);
  const zona = Is == null ? null : Is < rapidoB1 ? 'sobrecarga' : 'cortocircuito';
  const tipo = Is == null ? 'total' : zona === 'sobrecarga' ? 'nula' : 'parcial';
  if (a.Ir > b.Ir && a.Ir / b.Ir < 1.6 - 1e-9 && zona !== 'sobrecarga') avisos.push(`La corriente de arriba es solo ${String(Math.round((a.Ir / b.Ir) * 100) / 100).replace('.', ',')} veces la de abajo: con menos de 1,6 veces la selectividad en sobrecarga depende de las tolerancias reales. Confírmala con las curvas del fabricante.`);
  return { tipo, Is, zona, Ik: Ik > 0 ? Ik : null, avisos, A: a, B: b, rapidoB: [rapidoB1, rapidoB2], rapidoA: umbralRapido(a) };
}

// Automático modular de aguas arriba (curva C o D) más chico que da selectividad total hasta Ik con B.
// lista: corrientes nominales disponibles.
export function arribaQueCumple({ B, Ik, lista = [], curvas = ['C', 'D'], desde = 0 }) {
  const opciones = [];
  for (const curva of curvas) {
    const In = lista.find((x) => x >= desde && x > protecc(B).In && selectividad({ A: { tipo: 'mcb', curva, In: x }, B, Ik })?.tipo === 'total');
    if (In) opciones.push({ curva, In });
  }
  return opciones.sort((x, y) => x.In - y.In);
}

// Diferenciales en serie: selectividad si el de arriba es temporizado (tipo S) y su sensibilidad es al
// menos 3 veces la del de abajo (RIC N°05, 8.7.6.9 y 8.7.7.7; IEC 60364-5-53).
export function selectividadDiferencial({ IdnA, IdnB, tipoA = 'G', tipoB = 'G' }) {
  if (!(IdnA > 0 && IdnB > 0)) return null;
  const razon = IdnA / IdnB;
  const temporizado = tipoA === 'S';
  const motivos = [];
  if (!temporizado) motivos.push('El diferencial de arriba no es temporizado (tipo S): ante una fuga grande pueden abrir los dos a la vez.');
  if (razon < 3 - 1e-9) motivos.push(`La sensibilidad de arriba (${IdnA} mA) debe ser al menos 3 veces la de abajo (${IdnB} mA): mínimo ${3 * IdnB} mA.`);
  if (tipoB === 'S') motivos.push('El de abajo no debería ser tipo S: el retardo lo debe tener solo el de arriba.');
  return { cumple: motivos.length === 0, razon, motivos };
}

// Puntos de la banda para dibujar: [[I, tmin, tmax]] con los tiempos acotados a [tBajo, tAlto]
export function banda(p, desde, hasta, { tBajo = 0.005, tAlto = 1e4, n = 160 } = {}) {
  return escala(desde, hasta, n).map((I) => { const t = tiempos(p, I); return [I, Math.min(tAlto, Math.max(tBajo, t.tmin)), Math.min(tAlto, Math.max(tBajo, t.tmax))]; });
}
