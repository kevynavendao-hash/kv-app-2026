// Cálculos fotovoltaicos (generación distribuida) según la instrucción técnica RGR N°02/2024 de la SEC.
// Funciones puras: la interfaz está en app.js (calculadoras) y fv-ui.js (nueva instalación fotovoltaica).
import { seccionPorCorriente, seccionPorCaida, caidaTension, capacidadCorregida, seccionProteccion, RHO_CAIDA_CU, X_CAIDA } from './calc.js';
import { PROTECCIONES } from './data.js';
import { seccionInterna } from './armador.js';

// Ciudades: latitud sur (°) y radiación global horizontal promedio anual (kWh/m²·día = horas sol pico).
// Valores referenciales y redondeados; para un proyecto usa el Explorador Solar del Ministerio de Energía.
export const CIUDADES = [
  ['Arica', 18.48, 5.6], ['Iquique', 20.21, 5.8], ['Calama', 22.46, 7.3], ['Antofagasta', 23.65, 5.9],
  ['Copiapó', 27.37, 6.3], ['La Serena', 29.9, 5.2], ['Valparaíso', 33.05, 4.8], ['Santiago', 33.45, 5.0],
  ['Rancagua', 34.17, 5.0], ['Talca', 35.43, 4.8], ['Chillán', 36.61, 4.5], ['Concepción', 36.83, 4.2],
  ['Los Ángeles', 37.47, 4.4], ['Temuco', 38.74, 3.8], ['Valdivia', 39.81, 3.5], ['Osorno', 40.57, 3.4],
  ['Puerto Montt', 41.47, 3.2], ['Coyhaique', 45.57, 3.1], ['Punta Arenas', 53.16, 2.6],
];
export const ciudad = (nombre) => CIUDADES.find((c) => c[0] === nombre) || null;

// Tensión máxima del generador en el lado de CC: 1 kV, aunque el inversor acepte más (RGR N°02/2024, 5.7 y 24.3.24;
// ITG RIC N°9.1, 5.3)
export const VMAX_CC = 1000;

// Secciones de cable solar H1Z2Z2-K y capacidad al aire del positivo y el negativo juntos sobre una superficie, a 60 °C
// (EN 50618, dos cables cargados en contacto); sobre 60 °C va por el factor de la misma norma.
export const SECCIONES_FV = [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];
export const AMPACIDAD_FV = { 2.5: 33, 4: 44, 6: 57, 10: 79, 16: 107, 25: 142, 35: 176, 50: 221, 70: 278, 95: 333, 120: 390 };
const FT_AIRE = [[60, 1], [70, 0.92], [80, 0.84]];
// Factor por temperatura ambiente, columna de 90 °C de la tabla N°1 (RGR N°02/2024, 11.23; ITG RIC N°9.1, 11.22)
export const FT_CC = [[30, 1], [35, 0.96], [40, 0.91], [45, 0.87], [50, 0.82], [55, 0.76], [60, 0.71], [70, 0.58], [80, 0.41]];
export const TCABLE_CC = 60; // °C. Criterio de la app: bajo los paneles o en una tubería al sol se llega a esa temperatura
export const factorTempCC = (T, canal = 'tubo') => (canal === 'aire' ? FT_AIRE : FT_CC).find(([t]) => T <= t + 1e-9)?.[1] ?? null;
// Capacidad del par de CC. 'tubo': canalizado según el RIC N°04, como pide la RGR N°02 (11.1): su tabla 4.4 a 90 °C, método
// B1, por el factor de la tabla N°1. 'aire': afianzado a la estructura bajo los paneles (11.9), con la EN 50618.
export function capacidadCC(S, { canal = 'tubo', T = TCABLE_CC } = {}) {
  const It = canal === 'aire' ? AMPACIDAD_FV[S] : capacidadCorregida({ S, tipo: 90, metodo: 'B1', temp: 30, nConductores: 2 })?.It;
  const ft = factorTempCC(T, canal);
  return It != null && ft != null ? It * ft : null;
}
export const FUSIBLES_GPV = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20, 25, 30, 32, 40, 50, 63];
export const SECCIONADORES_DC = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];
export const CAIDA_DC_MAX = 1.5; // % (RGR N°02/2024)
export const CAIDA_AC_MAX = 3; // % entre el empalme y la protección RI (RGR N°02/2024)

const fmtN = (x) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: 1 });
const arriba = (lista, x) => lista.find((v) => v >= x - 1e-9) ?? null;

// ---------- Paneles a partir del consumo ----------
// kWp = consumo anual · cobertura / (HSP · 365 · PR)
export function dimensionarPaneles({ kWhMes, hsp, pr = 0.8, Wp = 550, cobertura = 100, areaPanel = 2.6 }) {
  const Eanual = kWhMes * 12 * (cobertura / 100);
  const kWpNec = Eanual / (hsp * 365 * pr);
  const n = Math.max(1, Math.ceil((kWpNec * 1000) / Wp - 1e-9));
  const kWp = (n * Wp) / 1000;
  const prodAnual = kWp * hsp * 365 * pr;
  return { Eanual, kWpNec, n, kWp, prodAnual, prodMes: prodAnual / 12, area: n * areaPanel, cubre: (prodAnual / (kWhMes * 12)) * 100 };
}

// ---------- Ángulo de inclinación ----------
// Óptimo anual aproximado β = 3,7 + 0,69 · |φ| (Lorenzo). Orientación al norte en Chile.
export function anguloOptimo(lat) {
  const phi = Math.abs(lat);
  return { anual: 3.7 + 0.69 * phi, invierno: phi + 15, verano: Math.max(0, phi - 15) };
}

// ---------- Radiación sobre el plano de los paneles ----------
// Modelo (Duffie y Beckman, "Solar Engineering of Thermal Processes"): un día tipo por mes (Klein), radiación
// extraterrestre, índice de claridad constante que reproduce las horas sol pico anuales del lugar, fracción difusa de
// Erbs, reparto en el día de Collares-Pereira y Rabl (global) y Liu y Jordan (difusa), y paso al plano inclinado con el
// modelo de cielo anisotrópico HDKR (Hay, Davies, Klucher y Reindl) más el reflejo del suelo (albedo 0,2).
// Orientación (azimut) en grados desde el norte, hacia el este: N 0°, E 90°, S 180°, O 270°.
const RAD = Math.PI / 180;
const DIA_TIPO = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
export const DIAS_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const GSC = 1367; // W/m²
const PASOS = 48;
export const MESES_INVIERNO = [5, 6, 7]; // junio a agosto
export const MESES_VERANO = [11, 0, 1]; // diciembre a febrero

export const ORIENTACIONES = [['N', 'Norte', 0], ['NE', 'Noreste', 45], ['E', 'Este', 90], ['SE', 'Sureste', 135], ['S', 'Sur', 180], ['SO', 'Suroeste', 225], ['O', 'Oeste', 270], ['NO', 'Noroeste', 315]];
const norm360 = (a) => ((a % 360) + 360) % 360;
// Azimut desde una orientación de la lista ('N', 'NE'…) o un ángulo escrito
export const azimutDe = (orient, az) => ORIENTACIONES.find((o) => o[0] === orient)?.[2] ?? (Number.isFinite(az) ? norm360(az) : 0);
export function nombreOrientacion(az) {
  const a = norm360(az);
  const o = ORIENTACIONES[Math.round(a / 45) % 8];
  return Math.abs(a - o[2]) < 0.5 || Math.abs(a - o[2] - 360) < 0.5 ? o[1] : `${o[1]} (${fmtN(a)}°)`;
}
// Horas sol pico de la ciudad de la lista con la latitud más cercana
export const hspCercana = (lat) => [...CIUDADES].sort((a, b) => Math.abs(a[1] - Math.abs(lat)) - Math.abs(b[1] - Math.abs(lat)))[0][2];
// Pendiente en porcentaje a grados
export const gradosDesdePct = (pct) => Math.atan(pct / 100) / RAD;

function diaTipo(phi, n) {
  const d = 23.45 * Math.sin(RAD * (360 * (284 + n)) / 365) * RAD;
  const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(d))));
  const E0 = 1 + 0.033 * Math.cos(RAD * (360 * n) / 365);
  const H0 = (24 / Math.PI) * GSC * E0 * (Math.cos(phi) * Math.cos(d) * Math.sin(ws) + ws * Math.sin(phi) * Math.sin(d));
  return { d, ws, E0, H0 };
}
const cacheDias = new Map();
function diasTipo(lat) {
  const k = Math.round(Math.abs(lat) * 100);
  if (!cacheDias.has(k)) {
    const phi = -Math.abs(lat) * RAD; // hemisferio sur
    const ds = DIA_TIPO.map((n) => diaTipo(phi, n));
    cacheDias.set(k, { phi, ds, H0anual: ds.reduce((a, x, i) => a + x.H0 * DIAS_MES[i], 0) / 365 });
  }
  return cacheDias.get(k);
}

/**
 * Radiación anual sobre un plano (kWh/m² al año). lat: latitud sur (°); hsp: radiación global horizontal promedio
 * (kWh/m²·día); beta: inclinación (°); az: azimut desde el norte (°). meses: índices 0-11 para sumar solo esos meses.
 */
export function radiacionPlano({ lat, hsp, beta = 0, az = 0, albedo = 0.2, meses = null }) {
  const { phi, ds, H0anual } = diasTipo(lat);
  const Kt = Math.min(0.8, Math.max(0.2, (hsp * 1000) / H0anual));
  const b = beta * RAD; const g = (norm360(az) - 180) * RAD; // azimut de Duffie y Beckman: 0 hacia el sur, este negativo
  const cb = Math.cos(b); const sb = Math.sin(b); const cg = Math.cos(g); const sg = Math.sin(g);
  const sf = Math.sin(phi); const cf = Math.cos(phi);
  let plano = 0; let horizontal = 0;
  ds.forEach(({ d, ws, E0, H0 }, i) => {
    if (meses && !meses.includes(i)) return;
    if (ws <= 0) return;
    const H = Kt * H0;
    const fd = ws / RAD <= 81.4 ? 1.391 - 3.56 * Kt + 4.189 * Kt ** 2 - 2.137 * Kt ** 3 : 1.311 - 3.022 * Kt + 3.427 * Kt ** 2 - 1.821 * Kt ** 3;
    const Hd = fd * H;
    const a = 0.409 + 0.5016 * Math.sin(ws - 60 * RAD); const bb = 0.6609 - 0.4767 * Math.sin(ws - 60 * RAD);
    const dw = (2 * ws) / PASOS; const dt = (dw * 12) / Math.PI;
    const sd = Math.sin(d); const cd = Math.cos(d);
    let st = 0; let sdf = 0; const pasos = [];
    for (let k = 0; k < PASOS; k++) {
      const w = -ws + (k + 0.5) * dw;
      const base = Math.cos(w) - Math.cos(ws);
      const rt = (a + bb * Math.cos(w)) * base;
      st += rt; sdf += base; pasos.push([w, rt, base]);
    }
    let HT = 0;
    for (const [w, rt, rd] of pasos) {
      const I = (H * rt) / st; const Id = Math.min(I, (Hd * rd) / sdf); const Ib = I - Id;
      const cz = cf * cd * Math.cos(w) + sf * sd;
      const ct = sd * sf * cb - sd * cf * sb * cg + cd * cf * cb * Math.cos(w) + cd * sf * sb * cg * Math.cos(w) + cd * sb * sg * Math.sin(w);
      const Rb = cz > 0 ? Math.max(0, ct) / cz : 0;
      const I0 = GSC * E0 * cz * dt;
      const Ai = I0 > 0 ? Math.min(1, Ib / I0) : 0; const f = I > 0 ? Math.sqrt(Ib / I) : 0;
      HT += (Ib + Id * Ai) * Rb + Id * (1 - Ai) * ((1 + cb) / 2) * (1 + f * Math.sin(b / 2) ** 3) + I * albedo * ((1 - cb) / 2);
    }
    plano += HT * DIAS_MES[i]; horizontal += H * DIAS_MES[i];
  });
  return { plano: plano / 1000, horizontal: horizontal / 1000, factor: horizontal ? plano / horizontal : 1, Kt };
}

// Inclinación que capta más en el período, para una orientación dada (búsqueda de sección áurea entre 0° y 90°)
export function inclinacionOptima({ lat, hsp, az = 0, meses = null }) {
  const H = (beta) => radiacionPlano({ lat, hsp, beta, az, meses }).plano;
  const r = (Math.sqrt(5) - 1) / 2;
  let a = 0; let b = 90;
  let c = b - r * (b - a); let d = a + r * (b - a); let fc = H(c); let fd = H(d);
  while (b - a > 0.05) {
    if (fc > fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = H(c); }
    else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = H(d); }
  }
  const beta = Math.round(((a + b) / 2) * 10) / 10;
  const plano = H(beta);
  const h0 = H(0);
  return h0 >= plano ? { beta: 0, plano: h0 } : { beta, plano };
}

/**
 * Análisis completo del ángulo: óptimo, pérdidas por inclinación y orientación, y el caso del techo (beta, az).
 * Las pérdidas se comparan con el mejor caso fijo: paneles al norte con la inclinación óptima.
 */
export function analisisAngulo({ lat, hsp, beta = null, az = 0 }) {
  const opt = inclinacionOptima({ lat, hsp });
  const H = (b, a = az) => radiacionPlano({ lat, hsp, beta: b, az: a });
  const perdida = (x) => Math.max(0, (1 - x / opt.plano) * 100);
  const horizontal = H(0, 0);
  const lor = anguloOptimo(lat).anual;
  const ref = beta ?? opt.beta;
  const caso = beta != null || norm360(az) !== 0 ? H(ref) : null;
  const filas = [0, 10, 20, 30, 40, 50, 60].map((b) => ({ beta: b, perdida: perdida(H(b).plano) }));
  return {
    lat, hsp, optimo: opt.beta, plano: opt.plano, horizontal: horizontal.horizontal,
    ganancia: opt.plano / horizontal.horizontal, perdidaHorizontal: perdida(horizontal.plano),
    lorenzo: { beta: lor, perdida: perdida(H(lor, 0).plano) },
    invierno: inclinacionOptima({ lat, hsp, meses: MESES_INVIERNO }).beta,
    verano: inclinacionOptima({ lat, hsp, meses: MESES_VERANO }).beta,
    caso: caso ? { beta: ref, az: norm360(az), plano: caso.plano, factor: caso.factor, perdida: perdida(caso.plano) } : null,
    porInclinacion: filas,
    porOrientacion: [0, 45, 90, 135, 180].map((a) => ({ az: a, perdida: perdida(H(ref, a).plano) })),
    refInclinacion: ref,
  };
}

// ---------- Temperatura ----------
// Tensión de un string corregida por temperatura de celda; coef en %/°C (negativo)
export const porTemp = (V, coef, T) => V * (1 + (coef / 100) * (T - 25));

// Sección de cable solar que lleva la corriente I
export const seccionCC = (I, op) => SECCIONES_FV.find((s) => (capacidadCC(s, op) ?? 0) >= I - 1e-9) ?? null;

// ---------- Caída de tensión en CC ----------
// ΔV = 2 · L · I · ρ / S (ida y vuelta)
export function caidaDC({ L, I, V, S, rho = 0.0206 }) {
  const dV = (2 * L * I * rho) / S;
  return { dV, pct: (dV / V) * 100, Pperd: dV * I };
}
export function seccionDC({ L, I, V, rho = 0.0206, pctMax = CAIDA_DC_MAX, Iz = 0, canal, T }) {
  const Smin = (2 * L * I * rho) / ((pctMax / 100) * V);
  const porCaida = arriba(SECCIONES_FV, Math.max(Smin, 2.5));
  const porCorriente = seccionCC(Iz, { canal, T });
  const S = porCaida != null && porCorriente != null ? Math.max(porCaida, porCorriente) : null;
  return { Smin, porCaida, porCorriente, S };
}
// Conectado a la red, RGR N°02/2024: la corriente máxima de un circuito fotovoltaico es la suma de las Isc en paralelo
// × 1,25 (10.1); la del circuito de salida, el que junta los strings, es la suma de esas máximas otra vez × 1,25 (10.2,
// lectura literal, la más exigente); los conductores llevan 1,25 veces la corriente máxima (11.17). En total,
// 1,5625 · Isc en el cable de un string y 1,953 · ΣIsc en el que junta varios.
// Aislado, ITG RIC N°9.1: la corriente máxima es la suma de las Isc, sin factor (10.1 y 10.2), y los conductores llevan
// 1,25 veces eso (11.17). Criterio de la app: se mantiene el 1,25 por irradiancia de la RGR (1,5625 · ΣIsc).
export const imaxString = (Isc, Np = 1) => 1.25 * Np * Isc;
export const imaxSalida = (Isc, Np = 1, aislada = false) => (Np > 1 && !aislada ? 1.25 : 1) * imaxString(Isc, Np);
export const idisDC = (Isc, Np = 1, aislada = false) => 1.25 * imaxSalida(Isc, Np, aislada);

// String: Ns módulos en serie; Np strings que comparten el tramo
export function tramoDC({ Ns, Vmp, Imp, Isc, Np = 1, L, S, rho = 0.0206, aislada = false, canal = 'tubo', T = TCABLE_CC }) {
  const V = Ns * Vmp;
  const I = Np * Imp;
  const c = caidaDC({ L, I, V, S, rho });
  const Imax = imaxSalida(Isc, Np, aislada);
  const Idis = idisDC(Isc, Np, aislada);
  const Iz = capacidadCC(S, { canal, T });
  const nec = seccionDC({ L, I, V, rho, Iz: Idis, canal, T });
  return { V, I, ...c, cumple: c.pct < CAIDA_DC_MAX, Imax, Idis, Iz, ft: factorTempCC(T, canal), cumpleI: Iz != null && Iz >= Idis - 1e-9, nec, minimo: S >= 2.5 };
}

// ---------- Protecciones en CC ----------
// Conectado a la red, RGR N°02/2024: los dispositivos de sobrecorriente conducen al menos 1,25 veces la corriente máxima
// del string (que ya es 1,25 · Isc) y no superan la corriente inversa máxima del módulo (14.5; fusibles gPV, 14.6).
// Se omiten solo con hasta dos strings por entrada MPPT conectados directo al inversor, si la suma de sus corrientes no
// supera la capacidad del conductor ni la corriente inversa del módulo (9.8). En la caja que junta strings (directo:
// false) van siempre, en el + y el − de cada string (9.9 c y d).
// Aislado, ITG RIC N°9.1: siempre hay fusibles o disyuntores de CC en la conexión de los paneles (14.3), en el + y el −
// de cada string (9.6 c y d). No menos que la corriente del string ni más que la que transporta el conductor (14.2) y,
// si los otros strings pueden devolver más corriente de la que soporta el módulo, tampoco más que esa (9.4).
export function proteccionesDC({ Isc, Voc, Ns, Np = 1, coefVoc = -0.28, Tmin = -5, Irev = 20, S = 4, aislada = false, directo = true, canal = 'tubo', T = TCABLE_CC }) {
  const VocMax = Ns * porTemp(Voc, coefVoc, Tmin);
  const Iz = capacidadCC(S, { canal, T });
  const Imax = imaxString(Isc);
  const suma = Np * Imax;
  const inversa = (Np - 1) * Imax; // la que los otros strings pueden devolver a uno con falla
  const puedeOmitir = !aislada && (Iz == null || suma <= Iz) && (Np === 1 || (Np === 2 && directo && suma <= Irev));
  const fusibleMin = 1.25 * Imax;
  const fusibleMax = aislada ? Math.min(Iz ?? Infinity, inversa > Irev ? Irev : Infinity) : Irev;
  let fusible = arriba(FUSIBLES_GPV, fusibleMin);
  // Aislado: si ese pasa el máximo, el mayor que cabe sin bajar de 1,25 · Isc (la ITG pide no menos que la Isc)
  if (aislada && !(fusible != null && fusible <= fusibleMax)) fusible = FUSIBLES_GPV.filter((x) => x >= Imax - 1e-9 && x <= fusibleMax).pop() ?? fusible;
  const fusibleOk = fusible != null && fusible <= fusibleMax;
  const tensionFusible = VocMax <= 600 ? 600 : VocMax <= 1000 ? 1000 : VocMax <= 1500 ? 1500 : null;
  const Isecc = 1.25 * suma;
  const seccionador = arriba(SECCIONADORES_DC, Isecc);
  return { VocMax, limiteOk: VocMax <= VMAX_CC + 1e-9, Imax, suma, inversa, S, Iz, puedeOmitir, requiereFusibles: !puedeOmitir, fusibleMin, fusibleMax, fusible, fusibleOk, tensionFusible, Isecc, seccionador, Icable: idisDC(Isc), IcableArreglo: idisDC(Isc, Np, aislada) };
}

// ---------- Inversor ----------
export function verificarInversor(p) {
  const { Wp, Voc, Vmp, Isc, Imp, coefVoc = -0.28, coefP = -0.35, Tmin = -5, Tcel = 70, Ns, Np = 1, nMppt = 1, Pac, Vmax, mpptMin, mpptMax, ImaxMppt, IscMppt } = p;
  const n = Ns * Np * nMppt;
  const Pdc = (n * Wp) / 1000;
  const ratio = Pdc / Pac;
  const VocFrio = Ns * porTemp(Voc, coefVoc, Tmin);
  const VmpCalor = Ns * porTemp(Vmp, coefP, Tcel);
  const VmpFrio = Ns * porTemp(Vmp, coefP, Tmin);
  const Ient = Np * Isc; // corriente de cortocircuito que llega a cada entrada MPPT
  const Iop = Imp ? Np * Imp : null; // corriente de operación (Impp) por entrada MPPT
  const NsMax = Math.floor(Math.min(Math.min(Vmax, VMAX_CC) / porTemp(Voc, coefVoc, Tmin), mpptMax / porTemp(Vmp, coefP, Tmin)) + 1e-9);
  const NsMin = Math.ceil(mpptMin / porTemp(Vmp, coefP, Tcel) - 1e-9);
  const ok = {
    vmax: VocFrio <= Vmax,
    limite: VocFrio <= VMAX_CC + 1e-9, // 1 kV en CC, aunque el inversor acepte más (RGR N°02, 5.7)
    mpptMin: VmpCalor >= mpptMin,
    mpptMax: VmpFrio <= mpptMax,
    // Isc del arreglo contra la Isc máxima del inversor; sin ese dato se compara, por seguridad, con su corriente máxima
    corriente: IscMppt ? Ient <= IscMppt : ImaxMppt ? Ient <= ImaxMppt : null,
    // Impp sobre la corriente máxima de entrada: no es peligroso, pero el inversor recorta y se pierde potencia
    operacion: Iop != null && ImaxMppt ? Iop <= ImaxMppt + 1e-9 : null,
    ratio: ratio >= 0.9 && ratio <= 1.35,
  };
  return { n, Pdc, ratio, VocFrio, VmpCalor, VmpFrio, Ient, Iop, NsMin, NsMax, ok, cumple: ok.vmax && ok.limite && ok.mpptMin && ok.mpptMax && ok.corriente !== false };
}

// ---------- Nueva instalación fotovoltaica (proyecto completo) ----------
export const INVERSORES_KW = [1.5, 2, 2.5, 3, 3.6, 4, 5, 6, 8, 10, 12, 15, 17, 20, 25, 30, 36, 40, 50, 60, 75, 100];
export const PANEL_DEFECTO = { Wp: 550, Voc: 49.6, Vmp: 41.9, Isc: 14, Imp: 13.13, coefVoc: 0.28, coefP: 0.35, Irev: 25, area: 2.6 };
export const INVERSOR_DEFECTO = { Vmax: 600, mpptMin: 90, mpptMax: 560, ImaxMppt: 16, nMppt: 2 }; // monofásico típico
export const INVERSOR_DEFECTO_TRI = { Vmax: 1100, mpptMin: 180, mpptMax: 1000, ImaxMppt: 20, nMppt: 2 }; // trifásico típico

// ---------- Modelos comunes (fichas técnicas de los fabricantes, condiciones STC) ----------
// Referenciales: los fabricantes cambian versiones y valores, así que siempre hay que revisar la ficha del equipo
// que se compra. coefVoc y coefP en −%/°C (sin signo), area en m².
export const MODELOS_PANEL = [
  { id: 'ja-jam54s30-410', nombre: 'JA Solar JAM54S30-410/MR · 410 W', Wp: 410, Voc: 37.32, Vmp: 31.45, Isc: 13.95, Imp: 13.04, coefVoc: 0.275, coefP: 0.35, Irev: 25, area: 1.95 },
  { id: 'ja-jam72s30-550', nombre: 'JA Solar JAM72S30-550/MR · 550 W', Wp: 550, Voc: 49.9, Vmp: 41.96, Isc: 14, Imp: 13.11, coefVoc: 0.275, coefP: 0.35, Irev: 25, area: 2.58 },
  { id: 'cs-cs6w-550', nombre: 'Canadian Solar HiKu6 CS6W-550MS · 550 W', Wp: 550, Voc: 49.6, Vmp: 41.7, Isc: 14, Imp: 13.2, coefVoc: 0.26, coefP: 0.34, Irev: 25, area: 2.58 },
  { id: 'jinko-580n', nombre: 'Jinko Tiger Neo JKM580N-72HL4-V · 580 W', Wp: 580, Voc: 51.02, Vmp: 42.37, Isc: 14.47, Imp: 13.69, coefVoc: 0.25, coefP: 0.29, Irev: 25, area: 2.58 },
  { id: 'longi-x6-580', nombre: 'LONGi Hi-MO X6 LR5-72HTH-580M · 580 W', Wp: 580, Voc: 52.1, Vmp: 44.06, Isc: 14.2, Imp: 13.17, coefVoc: 0.23, coefP: 0.29, Irev: 25, area: 2.58 },
];
// Pac en kW; Iac: corriente máxima de salida (A); ImaxMppt: corriente máxima de entrada por MPPT;
// IscMppt: corriente de cortocircuito máxima por MPPT (null si la ficha no la indica).
// Huawei L1: ficha SUN2000-2-6KTL-L1 (versión 01-202410): MPPT 90-560 V, 12,5 A por MPPT y 18 A de cortocircuito.
const huaweiL1 = { Vmax: 600, mpptMin: 90, mpptMax: 560, ImaxMppt: 12.5, IscMppt: 18, nMppt: 2, fase: 'mono' };
// Huawei M1 versión de alta corriente (la estándar admite 11 A por MPPT y 15 A de cortocircuito).
const huaweiM1 = { Vmax: 1100, mpptMin: 140, mpptMax: 980, ImaxMppt: 13.5, IscMppt: 19.5, nMppt: 2, fase: 'tri' };
const growattMin = { mpptMin: 80, ImaxMppt: 13.5, IscMppt: 16.9, nMppt: 2, fase: 'mono' };
export const MODELOS_INVERSOR = [
  { id: 'hw-3ktl-l1', nombre: 'Huawei SUN2000-3KTL-L1 · 3 kW monofásico', ...huaweiL1, Pac: 3, Iac: 15 },
  { id: 'hw-4ktl-l1', nombre: 'Huawei SUN2000-4KTL-L1 · 4 kW monofásico', ...huaweiL1, Pac: 4, Iac: 20 },
  { id: 'hw-5ktl-l1', nombre: 'Huawei SUN2000-5KTL-L1 · 5 kW monofásico', ...huaweiL1, Pac: 5, Iac: 25 },
  { id: 'hw-6ktl-l1', nombre: 'Huawei SUN2000-6KTL-L1 · 6 kW monofásico', ...huaweiL1, Pac: 6, Iac: 27.3 },
  { id: 'gw-min3000', nombre: 'Growatt MIN 3000TL-X · 3 kW monofásico', ...growattMin, Vmax: 500, mpptMax: 500, Pac: 3, Iac: 13.6 },
  { id: 'gw-min5000', nombre: 'Growatt MIN 5000TL-X · 5 kW monofásico', ...growattMin, Vmax: 550, mpptMax: 550, Pac: 5, Iac: 22.7 },
  { id: 'gw-min6000', nombre: 'Growatt MIN 6000TL-X · 6 kW monofásico', ...growattMin, Vmax: 550, mpptMax: 550, Pac: 6, Iac: 27.2 },
  { id: 'fr-primo-5', nombre: 'Fronius Primo 5.0-1 · 5 kW monofásico', Vmax: 1000, mpptMin: 240, mpptMax: 800, ImaxMppt: 12, IscMppt: 24, nMppt: 2, fase: 'mono', Pac: 5, Iac: null },
  { id: 'hw-5ktl-m1', nombre: 'Huawei SUN2000-5KTL-M1 alta corriente · 5 kW trifásico', ...huaweiM1, Pac: 5, Iac: 8.5 },
  { id: 'hw-8ktl-m1', nombre: 'Huawei SUN2000-8KTL-M1 alta corriente · 8 kW trifásico', ...huaweiM1, Pac: 8, Iac: 13.5 },
  { id: 'hw-10ktl-m1', nombre: 'Huawei SUN2000-10KTL-M1 alta corriente · 10 kW trifásico', ...huaweiM1, Pac: 10, Iac: 16.9 },
  { id: 'gw-mod10k', nombre: 'Growatt MOD 10KTL3-X · 10 kW trifásico', Vmax: 1100, mpptMin: 140, mpptMax: 1000, ImaxMppt: 13, IscMppt: null, nMppt: 2, fase: 'tri', Pac: 10, Iac: 16.7 },
];
export const CAMPOS_PANEL = ['Wp', 'Voc', 'Vmp', 'Isc', 'Imp', 'coefVoc', 'coefP', 'Irev', 'area'];
export const CAMPOS_INVERSOR = ['Pac', 'Iac', 'Vmax', 'mpptMin', 'mpptMax', 'ImaxMppt', 'IscMppt', 'nMppt'];

// Inversor comercial con relación kWp / kW de hasta 1,25
export const inversorSugerido = (kWp) => INVERSORES_KW.find((x) => x >= kWp / 1.25 - 1e-9) ?? null;

// Reparte los paneles en strings iguales: m entradas MPPT con np strings de ns módulos cada una.
// Busca la menor cantidad de paneles (≥ n) y, a igualdad, menos strings (más largos: menos cable y más tensión).
export function configurarStrings({ n, NsMin, NsMax, nMppt = 1, NpMax = 1 }) {
  if (!(NsMax >= NsMin) || NsMax < 1) return null;
  let mejor = null;
  for (let m = 1; m <= nMppt; m++) {
    for (let np = 1; np <= Math.max(1, NpMax); np++) {
      const s = m * np;
      const ns = Math.max(NsMin, Math.ceil(n / s));
      if (ns > NsMax) continue;
      const total = ns * s;
      const c = { Ns: ns, Np: np, m, strings: s, total };
      if (!mejor || total < mejor.total || (total === mejor.total && (s < mejor.strings || (s === mejor.strings && np < mejor.Np)))) mejor = c;
    }
  }
  return mejor;
}

export function fvInstalacion(p) {
  const def = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v != null && v !== ''));
  const panel = { ...PANEL_DEFECTO, ...def(p.panel) };
  const inv = { ...(p.sistema === 'tri' ? INVERSOR_DEFECTO_TRI : INVERSOR_DEFECTO), ...def(p.inversor) };
  const c = ciudad(p.ciudad);
  const hspH = p.hsp || c?.[2]; // radiación sobre plano horizontal
  const lat = p.lat || c?.[1];
  const coefVoc = -Math.abs(panel.coefVoc); const coefP = -Math.abs(panel.coefP);
  const Tmin = p.Tmin ?? -5; const Tcel = p.Tcel ?? 70;
  const faltan = [];
  if (!p.kWhMes) faltan.push('el consumo mensual');
  if (!hspH && !p.hspPlano) faltan.push('la ciudad o las horas sol pico');
  if (p.incl != null && hspH && !lat && !p.hspPlano) faltan.push('la latitud, para calcular la radiación con la inclinación de los paneles');
  if (faltan.length) return { faltan };
  // Con la inclinación y la orientación de los paneles se usa la radiación sobre su plano; sin ellas, la horizontal
  let plano = null;
  if (p.incl != null && hspH && lat) {
    const a = analisisAngulo({ lat, hsp: hspH, beta: p.incl, az: p.az ?? 0 });
    plano = { incl: p.incl, az: norm360(p.az ?? 0), factor: a.caso.factor, perdida: a.caso.perdida, optimo: a.optimo };
  }
  const hsp = p.hspPlano || (plano ? hspH * plano.factor : hspH);

  const dim = dimensionarPaneles({ kWhMes: p.kWhMes, hsp, pr: (p.pr ?? 80) / 100, Wp: panel.Wp, cobertura: p.cobertura ?? 100, areaPanel: panel.area });
  const Pac = p.inversor?.Pac || inversorSugerido(dim.kWp);
  if (!Pac) return { dim, hsp, hspH, plano, lat, error: `Se necesitan ${fmtN(dim.kWp)} kWp: es más de lo que cubre un inversor de 100 kW. Divide el proyecto en varios inversores o indica la potencia del inversor que vas a usar.` };
  const NsMax = Math.floor(Math.min(Math.min(inv.Vmax, VMAX_CC) / porTemp(panel.Voc, coefVoc, Tmin), inv.mpptMax / porTemp(panel.Vmp, coefP, Tmin)) + 1e-9);
  const NsMin = Math.ceil(inv.mpptMin / porTemp(panel.Vmp, coefP, Tcel) - 1e-9);
  // Strings en paralelo por MPPT: la Isc del arreglo no pasa la Isc máxima del inversor (o, sin ese dato, su corriente
  // máxima) y la Impp no pasa la corriente máxima de entrada
  const NpMax = Math.max(1, Math.min(Math.floor((inv.IscMppt || inv.ImaxMppt) / panel.Isc + 1e-9), Math.floor(inv.ImaxMppt / (panel.Imp || panel.Isc) + 1e-9)));
  const cfg = configurarStrings({ n: dim.n, NsMin, NsMax, nMppt: inv.nMppt, NpMax });
  if (!cfg) {
    const max = NsMax * inv.nMppt * NpMax;
    const error = NsMin > NsMax
      ? 'Con este inversor no se puede armar un string que quede dentro del rango MPPT y bajo la tensión máxima en frío. Revisa los datos del inversor o del panel.'
      : `Con los datos de entrada del inversor caben como máximo ${max} paneles (${inv.nMppt} entrada${inv.nMppt > 1 ? 's' : ''} MPPT × ${NpMax} string${NpMax > 1 ? 's' : ''} × ${NsMax} módulos) y se necesitan ${dim.n}. Ingresa los datos de la ficha de un inversor de ${fmtN(Pac)} kW, que suele tener más entradas MPPT o más corriente por entrada, o divide el sistema en varios inversores.`;
    return { dim, hsp, hspH, plano, lat, Pac, NsMin, NsMax, NpMax, error };
  }
  const kWp = (cfg.total * panel.Wp) / 1000;
  const invr = verificarInversor({ ...panel, ...inv, coefVoc, coefP, Tmin, Tcel, Ns: cfg.Ns, Np: cfg.Np, nMppt: cfg.m, Pac });
  const T = p.Tcc ?? TCABLE_CC; // temperatura máxima donde va el cable de CC
  const Sstring = Math.max(4, seccionCC(idisDC(panel.Isc), { T }) ?? 4); // mínimo 4 mm² (lo habitual en strings)
  const prot = proteccionesDC({ Isc: panel.Isc, Voc: panel.Voc, Ns: cfg.Ns, Np: cfg.Np, coefVoc, Tmin, Irev: panel.Irev, S: Sstring, directo: !p.sinSeccInv, T });
  // Caja de conexión CC: obligatoria si hay que juntar strings con fusibles (9.5.2 y 9.9) o si el inversor no trae medio
  // de desconexión en CC (6.3); si no, los strings llegan directo al inversor (RGR N°02, 9.5.1 y 9.8)
  const cajaCC = prot.requiereFusibles || !!p.sinSeccInv;
  // La caja va lo más cerca posible de los paneles (9.11): si junta strings, el largo de CC es el del par que sale de la
  // caja al inversor y lleva la corriente de todos. Sin caja, es el de cada string.
  const NpTramo = cajaCC ? cfg.Np : 1;
  const rho = p.rho ?? 0.0206;
  const Ldc = p.Ldc || 0;
  const nec = seccionDC({ L: Ldc, I: NpTramo * panel.Imp, V: cfg.Ns * panel.Vmp, rho, Iz: idisDC(panel.Isc, NpTramo), T });
  const Stramo = Math.max(4, nec.S ?? 4); // lo que pida la caída y la corriente
  const dc = Ldc ? tramoDC({ Ns: cfg.Ns, Vmp: panel.Vmp, Imp: panel.Imp, Isc: panel.Isc, Np: NpTramo, L: Ldc, S: Stramo, rho, T }) : null;
  const Ssalida = NpTramo > 1 ? Stramo : null;
  const Sdc = NpTramo > 1 ? Sstring : Stramo;
  const prod = (dim.prodAnual * kWp) / dim.kWp;
  // Potencia para las exigencias: la del inversor, o los kWp si son menos (la sensibilidad menor siempre cumple)
  const P = Math.min(kWp, Pac);
  const ac = ladoCA({ Pac, Iac: p.inversor?.Iac, sistema: p.sistema, L: p.Lac || 0, P, inyeccionDC: p.inyeccionDC, metodo: p.metodoAC });
  return {
    dim, hsp, hspH, plano, lat, ang: lat ? { anual: inclinacionOptima({ lat, hsp: hspH }).beta } : null, panel, inv: { ...inv, Pac }, Pac, kWp, P, prodAnual: prod, prodMes: prod / 12,
    cubre: (prod / (p.kWhMes * 12)) * 100, area: cfg.total * panel.area,
    // Sdc: cable de cada string; Ssalida: par de la caja al inversor cuando junta strings (dc es la caída de ese tramo)
    NsMin, NsMax, NpMax, cfg, invr, prot, Sdc, Ssalida, dc, rho, Ldc, Tcc: T, ac, cajaCC, sinSeccInv: !!p.sinSeccInv,
    empalmeExcedido: p.Iempalme ? ac.I > p.Iempalme : null,
    exig: exigenciasFV({ P, Pac, Ldc, Lac: p.Lac || 0, Ns: cfg.Ns }),
    docs: documentosTE4(P),
  };
}

// ---------- Lado de corriente alterna (RGR N°02/2024 puntos 11 y 14) ----------
const MM2 = [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];
export const DIFERENCIALES_A = [25, 40, 63, 80, 100, 125];

// IΔn máxima del diferencial según la potencia de la unidad de generación
export const sensibilidadDiferencial = (kW) => (kW <= 5 ? 30 : kW <= 10 ? 100 : kW <= 300 ? 300 : null);

// Conductor para 1,25 veces la corriente máxima del inversor (RIC N°04 tabla 4.4, 90 °C), protegido por el
// interruptor general; caída menor a 3 % entre el empalme y la protección RI; mínimo 2,5 mm² y tierra de 4 mm².
export function ladoCA({ Pac, Iac, sistema = 'mono', L = 0, P, inyeccionDC = false, metodo = 'B1', temp = 30 }) {
  const tri = sistema === 'tri';
  const V = tri ? 380 : 220;
  const I = Iac || (Pac * 1000) / (tri ? Math.sqrt(3) * V : V);
  const Idis = 1.25 * I;
  const In = PROTECCIONES.find((x) => x >= Idis - 1e-9) ?? null;
  const nConductores = tri ? 3 : 2;
  const pc = In ? seccionPorCorriente({ I: Math.max(In, Idis), tipo: 90, metodo, temp, nConductores }) : null;
  const pca = L ? seccionPorCaida({ sistema, V, I, L, rho: RHO_CAIDA_CU, X: X_CAIDA, pctMax: CAIDA_AC_MAX }) : null;
  const necesaria = Math.max(pc?.S ?? Infinity, pca?.Snorm ?? 0, 2.5);
  const S = MM2.find((x) => x >= necesaria - 1e-9) ?? null;
  const Iz = S ? capacidadCorregida({ S, tipo: 90, metodo, temp, nConductores })?.Ic ?? null : null;
  const caida = S && L ? caidaTension({ sistema, V, I, L, S, rho: RHO_CAIDA_CU, X: X_CAIDA }) : null;
  const Spe = S ? Math.max(4, MM2.find((x) => x >= seccionProteccion(S) - 1e-9) ?? S) : 4;
  const kW = P ?? Pac;
  return {
    tri, V, I, Idis, In, polos: tri ? 4 : 2, metodo, S, Iz, caida, cumpleCaida: caida ? caida.pct < CAIDA_AC_MAX : null, Spe, L,
    IDn: sensibilidadDiferencial(kW), tipoDif: inyeccionDC ? 'B' : 'A', InDif: In ? DIFERENCIALES_A.find((x) => x >= In) ?? null : null,
    tableroFV: L > 30,
  };
}

// ---------- Exigencias de la instalación y del trámite ----------
export function exigenciasFV({ P, Pac, Ldc = 0, Lac = 0, nInv = 1 }) {
  return {
    afciLargo: Ldc > 80, // del AFCI al último módulo, máximo 80 m de conductor CC (punto 12)
    modbus: Pac > 5 || (nInv > 1 && Pac * nInv > 20), // inversores sobre 5 kW, o EG con varios inversores sobre 20 kW (punto 12)
    tableroFV: Lac > 30, // inversor a más de 30 m de sus protecciones de CA
    sobre100: P > 100, // equipo gestor de datos (5.14) y protección RI centralizada (15.1 a)
    sobreLimite: P > 300, // net billing hasta 300 kW
  };
}

// Documentos para la comunicación de energización (TE4), RGR N°01/2024 tabla N°1
export function documentosTE4(P) {
  const d = [
    { doc: 'Planos en DWG o PDF, con diagrama unilineal y cuadro de datos del sistema', ref: 'b' },
    { doc: 'Informe Visual de Instalación y Verificación (IVIV): fotos georreferenciadas de la instalación terminada', ref: 'c' },
    { doc: 'Informe de operación de la unidad generadora y declaración del propietario, firmado por el instalador y el propietario', ref: 'd' },
  ];
  if (P >= 10) d.push({ doc: 'Memoria explicativa en PDF (desde 10 kW)', ref: 'e' });
  if (P >= 30) d.push({ doc: 'Memoria de cálculo estructural firmada por el profesional que la hizo (desde 30 kW)', ref: 'f' });
  else d.push({ doc: 'Memoria de cálculo estructural, solo si el generador con sus inversores pesa el 10 % o más del peso sísmico de la estructura (RGR N°02, 7.2)', ref: 'f' });
  if (P > 3) d.push({ doc: 'Informe de ensayos y mediciones del generador (sobre 3 kW)', ref: 'g' });
  // 7.3.4 y 8.2: no está en la tabla N°1, pero se presenta como parte del TE4 mientras no haya plataforma digital
  d.push({ doc: 'Check list de autoevaluación: el de fiscalización en terreno que publica la SEC, completo y en PDF o Word', punto: '7.3.4 y 8.2' });
  d.push({ doc: 'Declaración de ajustes de la protección RI integrada al inversor, si no cumple lo del numeral 6.4.4', ref: 'i' });
  if (P > 100) d.push({ doc: 'Documentación de la protección RI centralizada (sobre 100 kW)', ref: 'j' });
  d.push({ doc: 'Certificado del fabricante del limitador de inyección, solo si la instalación lo tiene', ref: 'h' });
  d.push({ doc: 'Formularios SCR y su respuesta, solo si la solicitud de conexión se hizo en forma presencial', ref: 'a' });
  return d;
}

// ---------- Materiales para la cotización ----------
const red5 = (m) => Math.ceil(m / 5) * 5;
const coma = (x) => String(Math.round(x * 100) / 100).replace('.', ',');

// ---------- Tableros fotovoltaicos: equipos en riel DIN, conexiones, revisión y materiales ----------
// Lo que se arma (el dibujo está en tableros-fv.js):
//  - Caja de conexión CC (RGR N°02, 9.9 a 9.13; checklist TE4 de la SEC, 4.16 y 5.26): por cada entrada MPPT fusibles
//    gPV en + y − de cada string (14.5 a 14.7), DPS tipo 2 (14.9) y seccionador bajo carga con mando exterior o
//    contratapa (9.10 y 14.8). Solo CC (11.2 y 14.13), IP65 y clase II (14.11). Con los strings directo al inversor y
//    el seccionador en el inversor no va (6.3, 9.5.1 y 9.8).
//  - Tablero FV de CA (14.12, 14.15, 14.16 y 14.21): general bipolar o tetrapolar y diferencial tipo A o B propio de
//    la unidad de generación, con lo del RIC N°02 (6.1.3, 6.1.16, 6.2.2, 6.2.4.1, 6.2.6, 6.3.2 y 6.4).
//  - Aislado (ITG RIC N°9.1): caja CC de los strings, siempre con fusibles (9.6 y 14.3), tablero CC del banco con la protección y el seccionamiento del
//    banco, del controlador y del inversor (6.3 y 14.12), y tablero CA con general, diferencial y el puente N–T.P.
//    del esquema TN-S (14.10 a 14.19 y 15.5), a no más de 2 m del inversor.
// Cada tablero: { id, nombre, sub, cc, tri, refCables, filas: [[equipo]], porFila, usado, dims, barras, pe, puenteN, cables,
//   avisos: [{ estado, ref, texto }], materiales: [{ desc, unidad, cant }] }. Un equipo: { id, tipo, cond, mod, et1, et2 }
// y un cable { c, de, a }, con extremos { eq, cond, lado: 'arriba'|'abajo' }, { borde: 'arriba'|'abajo', grupo, txt }
// o { barra: 'PE'|'+'|'−' }.
const CAJAS_MOD = [4, 6, 8, 12, 18, 24, 36];
const POL = ['+', '−'];
const fmtA = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });
const cajaDe = (m) => CAJAS_MOD.find((x) => x >= m - 1e-9) ?? Math.ceil(m / 12) * 12;
const dimsDe = (porFila, filas) => ({ ancho: Math.ceil((porFila * 18 + 125) / 50) * 50, alto: Math.ceil((filas * 180 + 110) / 50) * 50 });
// Ancho de los automáticos: 1 módulo por polo hasta 63 A, 1,5 hasta 125 A; sobre 125 A, caja moldeada
const modAut = (In, polos) => (In > 125 ? 6 : In > 63 ? 1.5 * polos : polos);
const tipoAut = (In) => (In > 125 ? 'mccb' : 'mcb');
const modDps = (V) => (V <= 600 ? 2 : 3);

// Caja de conexión CC de los strings (on-grid: una entrada por MPPT; aislado: una, al controlador)
function cajaConexionCC(r, aislada = false) {
  const { cfg, prot, panel } = r;
  const fus = prot.requiereFusibles;
  const V = Math.ceil(prot.VocMax);
  const grupos = []; const cables = [];
  for (let j = 0; j < cfg.m; j++) {
    const ns = Array.from({ length: cfg.Np }, (_, k) => j * cfg.Np + k + 1);
    const S = `S${j + 1}`; const D = `D${j + 1}`;
    const g = [];
    if (fus) for (const pol of POL) for (const n of ns) g.push({ id: `F${n}${pol}`, tipo: 'fusible', cond: [pol], mod: 1, et1: `${prot.fusible ?? '–'}A`, et2: `S${n}${pol}`, In: prot.fusible });
    g.push({ id: D, tipo: 'dps', cond: [...POL], mod: modDps(prot.VocMax), et1: 'DPS T2', et2: `≥${V} V`, pe: true });
    g.push({ id: S, tipo: 'secc', cond: [...POL], mod: 2, et1: `${prot.seccionador ?? '–'} A`, et2: 'Secc. CC', In: prot.seccionador });
    grupos.push(g);
    const entrada = cfg.m > 1 ? `Strings MPPT ${j + 1}` : 'Desde los strings';
    for (const n of ns) for (const pol of POL) cables.push({ c: pol, de: { borde: 'arriba', grupo: entrada, txt: `S${n}${pol}` }, a: fus ? { eq: `F${n}${pol}`, cond: pol, lado: 'arriba' } : { eq: S, cond: pol, lado: 'arriba' } });
    if (fus) {
      for (const pol of POL) {
        // Salidas de los portafusibles del mismo polo en paralelo, al seccionador
        for (let k = 0; k < ns.length - 1; k++) cables.push({ c: pol, de: { eq: `F${ns[k]}${pol}`, cond: pol, lado: 'abajo' }, a: { eq: `F${ns[k + 1]}${pol}`, cond: pol, lado: 'abajo' } });
        cables.push({ c: pol, de: { eq: `F${ns[ns.length - 1]}${pol}`, cond: pol, lado: 'abajo' }, a: { eq: S, cond: pol, lado: 'arriba' } });
      }
    }
    // DPS del lado de los strings: protege aunque el seccionador esté abierto
    for (const pol of POL) cables.push({ c: pol, de: { eq: S, cond: pol, lado: 'arriba' }, a: { eq: D, cond: pol, lado: 'arriba' } });
    cables.push({ c: 'PE', de: { eq: D, cond: 'PE', lado: 'abajo' }, a: { barra: 'PE' } });
    const salida = aislada ? 'Al controlador de carga' : cfg.m > 1 ? `Al inversor, MPPT ${j + 1}` : 'Al inversor';
    for (const pol of POL) cables.push({ c: pol, de: { eq: S, cond: pol, lado: 'abajo' }, a: { borde: 'abajo', grupo: salida, txt: pol } });
  }
  const total = grupos.reduce((a, g) => a + g.reduce((b, d) => b + d.mod, 0), 0);
  const filas = total <= 24 ? [grupos.flat()] : grupos;
  const usado = Math.max(...filas.map((f) => f.reduce((b, d) => b + d.mod, 0)));
  const porFila = cajaDe(usado);
  const T = r.Tcc ?? TCABLE_CC;
  const Sint = Math.max(4, seccionCC(prot.IcableArreglo, { T }) ?? 4);
  const nS = cfg.strings;
  const avisos = [];
  const add = (estado, ref, texto) => avisos.push({ estado, ref, texto });
  const rgr = aislada ? 'ITG RIC N°9.1' : 'RGR N°02';
  const Irev = panel.Irev ?? 20;
  const cita = (enRed, itg) => (aislada ? `ITG 9.1, ${itg}` : enRed);
  const lleva = 'caja con fusibles gPV en el positivo y el negativo de cada string, DPS tipo 2 y seccionador bajo carga';
  if (aislada) add('ok', cita('', '9.6 y 14.3'), `${cfg.Np > 1 ? `${cfg.Np} strings en paralelo` : 'Un string'} al controlador: ${lleva}. En un sistema aislado los fusibles o disyuntores de CC van siempre en la conexión de los paneles, también con uno o dos strings.`);
  else if (fus) add('ok', '9.5.2 y 9.9', `${cfg.Np} strings en paralelo por entrada: ${lleva}.${cfg.Np === 2 && prot.suma <= Irev ? ' La omisión de los fusibles del punto 9.8 es solo para strings conectados directo al inversor, sin caja.' : ''}`);
  else add('ok', '6.3 y 9.5.1', 'El inversor no trae seccionador de CC, así que la caja lleva el seccionador bajo carga y el DPS tipo 2. Va sin fusibles porque hay un string por entrada y ningún otro le puede devolver corriente. Criterio: la lista completa del 9.9 es para las cajas que juntan strings (9.5.2); si en la revisión te la piden igual, agrega los fusibles en + y −.');
  if (fus) add(prot.fusibleOk ? 'ok' : 'no', cita('14.5 a 14.7', '9.4, 14.2 y 14.4'), aislada
    ? `Fusible gPV de ${prot.fusible ?? '–'} A: no menos que la corriente del string (Isc ${fmtA(panel.Isc)} A) ni más que lo que transporta su cable de ${fmtA(prot.S)} mm² (${fmtA(prot.Iz)} A)${prot.inversa > Irev ? `, ni que la corriente inversa del módulo (${fmtA(Irev)} A), porque los otros strings pueden devolver ${fmtA(prot.inversa)} A` : ''}; de ${prot.tensionFusible ?? '–'} V CC, sobre la Voc en frío (${V} V). IEC 60269-6. Criterio: la app parte de 1,25 × 1,25 × Isc = ${fmtA(prot.fusibleMin, 2)} A, como en la RGR N°02.${prot.fusibleOk ? '' : ' No hay fusible que cumpla: reparte los strings en más controladores o usa otro panel.'}`
    : `Fusible gPV de ${prot.fusible ?? '–'} A: al menos 1,25 × ${fmtA(prot.Imax, 2)} A = ${fmtA(prot.fusibleMin, 2)} A y como máximo ${fmtA(Irev)} A (corriente inversa máxima del módulo); de ${prot.tensionFusible ?? '–'} V CC, sobre la Voc en frío (${V} V). IEC 60269-6.${prot.fusibleOk ? '' : ' Supera la corriente inversa: usa otro panel o revisa la configuración.'}`);
  add('ok', cita('9.9 a) y 14.8', '9.6 a) y 14.6'), `Seccionador bajo carga 2P de ${prot.seccionador ?? '–'} A (≥ ${fmtA(prot.Isecc, 2)} A, 1,25 × ${cfg.Np > 1 ? 'la suma de las corrientes máximas de los strings' : 'la corriente máxima del string'}) y ${V} V CC o más, que corte con carga (IEC 60947-3).${aislada ? ' Es exigido si hay más de 30 m entre la caja y el controlador; la app lo pone siempre.' : ''}`);
  add('exige', cita('9.10', '9.7'), 'El seccionador se acciona desde fuera de la caja, o la caja tiene contratapa que no deja partes con tensión al alcance, y su posición abierta o cerrada queda marcada en forma clara e indeleble.');
  add('ok', cita('9.9 b) y 14.9', '9.6 b) y 14.7'), `DPS tipo 2 de CC por entrada, Ucpv ≥ ${V} V (IEC 61643-11), del lado de los strings y a la tierra de protección con el cable más corto posible.${aislada ? ' Es exigido si la Voc pasa de 250 V; la app lo pone siempre.' : ''}`);
  add('ok', cita('11.2 y 14.13', '14.12'), 'Solo equipos de CC: el cableado de CC no pasa por los tableros de CA.');
  add('ok', cita('11.12, 11.17, 11.23 y 11.25', '11.12, 11.17, 11.22 y 11.24'), `Cableado interno con cable solar H1Z2Z2-K de ${fmtA(Sint)} mm² (soporta ${fmtA(capacidadCC(Sint, { T }))} A a ${T} °C, sobre ${fmtA(prot.IcableArreglo, 2)} A): positivo rojo, negativo negro y tierra verde/amarillo.`);
  add('exige', cita('9.9 g) y 14.11', '9.6 y 14.9'), 'Caja IP65 a la intemperie (IP54 bajo techo), resistente a la radiación UV y con doble aislamiento (clase II).');
  add('exige', cita('9.11 y 9.13', '9.8 y 9.10'), 'Lo más cerca posible de los paneles y, a la intemperie, con todas las canalizaciones y conductores entrando por abajo, sin perder el grado IP. En el dibujo las entradas van arriba solo para que se lea.');
  add('exige', cita('18.8 y 18.13', '16.4, 16.9 y 16.11'), `Placa con el nombre ${aislada ? 'y el número ' : ''}de la caja y etiqueta de peligro: las partes activas están alimentadas por el generador y siguen con tensión aunque se aísle o se apague el ${aislada ? 'inversor o el controlador' : 'inversor'}. Cada + y − rotulado con el número de su string.`);
  const materiales = [
    { desc: `Caja de conexión CC IP65 de ${porFila * filas.length} módulos, resistente a UV y con doble aislamiento (clase II), con riel DIN, prensaestopas por abajo y mando exterior del seccionador o contratapa`, unidad: 'un', cant: 1 },
    ...(fus ? [
      { desc: `Portafusible seccionable 1P para fusibles gPV de ${prot.tensionFusible ?? ''} V CC`, unidad: 'un', cant: nS * 2 },
      { desc: `Fusible gPV ${prot.fusible ?? ''} A ${prot.tensionFusible ?? ''} V CC (polo positivo y negativo de cada string)`, unidad: 'un', cant: nS * 2 },
    ] : []),
    { desc: `Seccionador bajo carga CC 2P ${prot.seccionador ?? ''} A, ${V} V CC o más (IEC 60947-3)`, unidad: 'un', cant: cfg.m },
    { desc: `DPS tipo 2 para CC fotovoltaica, Ucpv ≥ ${V} V (IEC 61643-11)`, unidad: 'un', cant: cfg.m },
    { desc: 'Borne de tierra en la caja CC, para los DPS', unidad: 'un', cant: 1 },
    { desc: `Cable solar H1Z2Z2-K ${coma(Sint)} mm² rojo y negro para el cableado interno de la caja CC`, unidad: 'gl', cant: 1 },
  ];
  return {
    id: 'cc', nombre: aislada ? 'Caja de conexión CC de los strings' : 'Caja de conexión CC', cc: true, tri: false, refCables: aislada ? 'ITG RIC N°9.1, 11.24' : 'RGR N°02, 11.25',
    sub: `${rgr}: solo corriente continua, lo más cerca posible de los paneles`,
    filas, porFila, usado: filas.flat().reduce((a, d) => a + d.mod, 0), dims: dimsDe(porFila, filas.length), barras: [], pe: { abajo: 'A la T.P.' }, cables, avisos, materiales,
  };
}

// Tablero de CA con la general y el diferencial (on-grid: del T.D.A. al inversor; aislado: del inversor a los consumos)
function tableroCA(r, aislada = false) {
  const { ac } = r;
  const tri = ac.tri;
  const cond = tri ? ['L1', 'L2', 'L3', 'N'] : ['L', 'N'];
  const sens = aislada ? 30 : ac.IDn;
  const tipo = aislada ? 'A' : ac.tipoDif;
  const G = { id: 'G', tipo: tipoAut(ac.In), cond, mod: modAut(ac.In, cond.length), et1: `C${ac.In ?? '–'}`, et2: 'General', In: ac.In, rol: 'general' };
  const D = { id: 'D', tipo: 'dif', cond, mod: ac.InDif > 63 ? 1.5 * cond.length : cond.length, et1: `${ac.InDif ?? '–'} A`, et2: `${sens ?? '–'} mA · ${tipo}`, In: ac.InDif };
  const filas = [[G, D]];
  const usado = G.mod + D.mod;
  const porFila = cajaDe(Math.ceil(usado * 1.25)); // 25 % de reserva (RIC N°02, 6.1.16.3)
  const entrada = aislada ? 'Desde el inversor aislado' : ac.tableroFV ? 'Desde el T.D.A. (alimentador)' : 'Desde la barra del T.D.A.';
  const salida = aislada ? 'A los circuitos de consumo' : 'Al inversor';
  const cables = [];
  for (const c of cond) {
    cables.push({ c, de: { borde: 'arriba', grupo: entrada, txt: c }, a: { eq: 'G', cond: c, lado: 'arriba' } });
    cables.push({ c, de: { eq: 'G', cond: c, lado: 'abajo' }, a: { eq: 'D', cond: c, lado: 'arriba' } });
    cables.push({ c, de: { eq: 'D', cond: c, lado: 'abajo' }, a: { borde: 'abajo', grupo: salida, txt: c } });
  }
  const Sint = seccionInterna(ac.In);
  const polosTxt = tri ? 'tetrapolar' : 'bipolar';
  const avisos = [];
  const add = (estado, ref, texto) => avisos.push({ estado, ref, texto });
  if (aislada) {
    add('ok', 'ITG 9.1, 14.19', `General ${polosTxt} de ${ac.In ?? '–'} A (≥ 1,25 × ${fmtA(ac.I)} A del inversor), manual y con indicador On-Off. Sin empalme no se exige la mínima de 25 A (oficio SEC 132.215/2022).`);
    add(ac.InDif ? 'ok' : 'no', 'ITG 9.1, 14.10, 14.14 y 14.15', `Diferencial 2P ${ac.InDif ?? '–'} A ${sens} mA tipo ${r.Pinv <= 3 ? 'A (o AC hasta 3 kW)' : 'A'}: máximo 300 mA, y 30 mA para los circuitos de una vivienda (RIC N°10).`);
    add('ok', 'ITG 9.1, 15.5 y RIC N°05 6.4.3', 'Esquema TN-S: el neutro del inversor se une a la tierra de protección solo en este tablero, antes del diferencial.');
    add('exige', 'ITG 9.1, 14.16', 'Este tablero va a no más de 2 m del inversor.');
  } else {
    add('ok', '14.12 y 14.22', `General ${polosTxt} de ${ac.In ?? '–'} A (≥ 1,25 × ${fmtA(ac.I)} A del inversor = ${fmtA(ac.Idis)} A): de uso exclusivo del generador, manual, con indicador On-Off visible y capacidad de ruptura mayor que la Icc que informe la distribuidora.`);
    add(ac.InDif && sens ? 'ok' : 'no', '14.15, 14.16 y 14.18', ac.InDif && sens ? `Diferencial ${ac.polos}P ${ac.InDif} A ${sens} mA tipo ${tipo}, propio de la unidad de generación: como máximo ${sens} mA para ${fmtA(r.P)} kW${tipo === 'B' ? ' y tipo B porque el inversor puede inyectar más de 1 % de CC' : ''}.` : 'Sobre 125 A no hay diferencial modular: usa relé diferencial con transformador toroidal, con la misma sensibilidad.');
    if (ac.tableroFV) add('info', '14.21', `El inversor está a más de 30 m del T.D.A.: este tablero va junto al inversor y en el T.D.A. una termomagnética ${ac.polos}P ${ac.In} A protege su alimentador.`);
    else add('info', '14.13, 14.14 y 14.17', 'La general y el diferencial del generador pueden ir en este tablero FV o en el T.D.A. si tiene espacio; la conexión a la instalación se hace en un tablero, a través de barras.');
  }
  add(ac.InDif && ac.In && ac.InDif >= ac.In ? 'ok' : 'no', 'RIC N°02 6.2.6', `Diferencial de ${ac.InDif ?? '–'} A, igual o mayor que la general de ${ac.In ?? '–'} A que lo protege.`);
  add('ok', 'RIC N°02 6.2.4.1 y 6.2.2', `De la general al diferencial por cable de ${Sint ? `${fmtA(Sint)} mm²` : '–'} (tabla 4.4 del RIC N°04, método A1).`);
  add('ok', 'RIC N°02 6.3.2', aislada ? 'El inversor llega por arriba a la general: al abrirla, los bornes de abajo quedan sin tensión.' : 'La red llega por arriba a la general y el inversor por abajo del diferencial: al abrir la general el inversor deja de inyectar (anti-isla, IEC 62116).');
  add('ok', 'RIC N°02 6.1.16.3', `${fmtA(porFila - usado)} módulos libres para ${fmtA(usado)} ocupados: deja el 25 % para ampliar.`);
  add('ok', aislada ? 'ITG 9.1, 14.12' : '11.2 y 14.13', 'Solo equipos de CA: nada de CC en este tablero.');
  add('ok', 'RIC N°04 5.32', tri ? 'Fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco y tierra verde/amarillo.' : aislada ? 'Fase azul, negra o roja, neutro blanco y tierra verde/amarillo.' : 'Fase del color de la fase de la red, neutro blanco y tierra verde/amarillo.');
  add('exige', 'RIC N°02 6.1.3, 6.1.16 y 6.4', 'Cubierta cubreequipos, terminales en los cables, rotulación legible e indeleble, y gabinete, placa y puerta conectados a tierra.');
  add('exige', aislada ? 'ITG 9.1, 16.3 y 16.5' : '18.7 y 18.9', aislada ? 'Protecciones rotuladas y placa del tablero con su nombre, tensión de servicio, corriente nominal, empresa, año, grado IP, potencia máxima y si hay respaldo con baterías.' : 'Protecciones rotuladas y placa del tablero con su nombre, la corriente y la tensión de operación en CC, la tensión máxima del sistema en CC, la potencia máxima en CA y si puede operar en isla interna (SÍ/NO).');
  const materiales = [
    { desc: `Gabinete modular de ${porFila} módulos con puerta, cubierta cubreequipos, riel DIN y placa de identificación (${aislada ? 'tablero CA' : 'tablero FV de CA'})`, unidad: 'un', cant: 1 },
    aislada
      ? { desc: `Interruptor termomagnético general 2P ${ac.In ?? ''} A curva C, manual con indicador On-Off`, unidad: 'un', cant: 1 }
      : { desc: `Interruptor termomagnético general ${ac.polos}P ${ac.In ?? ''} A curva C, manual con indicador On-Off, capacidad de ruptura sobre la Icc de la distribuidora`, unidad: 'un', cant: 1 },
    ...(ac.InDif ? [{ desc: aislada ? `Protector diferencial 2P ${ac.InDif} A 30 mA tipo ${r.Pinv <= 3 ? 'A o AC' : 'A'}` : `Protector diferencial ${ac.polos}P ${ac.InDif} A ${ac.IDn} mA tipo ${ac.tipoDif}`, unidad: 'un', cant: 1 }] : []),
    { desc: 'Barra de tierra de protección (PE)', unidad: 'un', cant: 1 },
    ...(aislada ? [{ desc: 'Borne de neutro con puente a la barra de tierra (esquema TN-S)', unidad: 'un', cant: 1 }] : []),
    ...(Sint ? [{ desc: `Cable interno ${coma(Sint)} mm² (de la general al diferencial)`, unidad: 'gl', cant: 1 }] : []),
    ...(!aislada && ac.tableroFV ? [{ desc: `Interruptor termomagnético ${ac.polos}P ${ac.In ?? ''} A en el T.D.A., protección del alimentador del tablero FV`, unidad: 'un', cant: 1 }] : []),
  ];
  return {
    id: 'ca', nombre: aislada ? 'Tablero CA' : 'Tablero FV de CA', cc: false, tri, refCables: 'RIC N°04, 5.32',
    sub: aislada ? 'ITG RIC N°9.1 y RIC N°02: a no más de 2 m del inversor' : `RGR N°02 y RIC N°02: ${ac.tableroFV ? 'junto al inversor (está a más de 30 m)' : 'general y diferencial propios del generador'}`,
    filas, porFila, usado, dims: dimsDe(porFila, 1), barras: [], puenteN: aislada,
    pe: aislada ? { arriba: 'Del inversor', abajo: 'T.P. y circuitos' } : { arriba: 'Barra T.P. del T.D.A.', abajo: 'Al inversor y estructuras' }, cables, avisos, materiales,
  };
}

// Tablero CC del banco de baterías (aislado): protección y seccionamiento del banco, del controlador y del inversor
function tableroBaterias(r) {
  const V = r.Vbanco;
  const eqs = [['B', r.protBat, 'Batería', 'Al banco de baterías', r.Sbat], ['C', r.protCtrl, 'Controlador', 'Al controlador', r.Sctrl], ['I', r.protInv, 'Inversor', 'Al inversor', r.Sinv]]
    .filter(([, In]) => In);
  const fila = eqs.map(([id, In, et2]) => ({ id, tipo: In > 125 ? 'mccb' : 'mcbcc', cond: [...POL], mod: In > 125 ? 6 : In > 63 ? 3 : 2, et1: `${In} A`, et2, In }));
  const usado = fila.reduce((a, d) => a + d.mod, 0);
  const porFila = cajaDe(Math.ceil(usado * 1.25));
  const cables = [];
  for (const [id, , , salida] of eqs) for (const pol of POL) {
    cables.push({ c: pol, de: { eq: id, cond: pol, lado: 'arriba' }, a: { barra: pol } });
    cables.push({ c: pol, de: { eq: id, cond: pol, lado: 'abajo' }, a: { borde: 'abajo', grupo: salida, txt: pol } });
  }
  const Imax = Math.max(...eqs.map(([, In]) => In));
  const avisos = [];
  const add = (estado, ref, texto) => avisos.push({ estado, ref, texto });
  add('ok', 'ITG 9.1, 6.3', 'Banco, controlador e inversor con su protección y seccionamiento en + y −: cada equipo se desconecta de todas sus fuentes.');
  if (r.protBat) add('ok', 'ITG 9.1, 14.2 y 14.3', `Banco: ${r.protBat} A (≥ 1,25 × la mayor entre la corriente de carga y la del inversor a tensión mínima), cable de ${r.Sbat ? `${fmtA(r.Sbat)} mm²` : '–'}.`);
  if (r.protCtrl) add('ok', 'ITG 9.1, 14.2 y 14.3', `Controlador: ${r.protCtrl} A (≥ 1,25 × ${fmtA(r.Ictrl)} A de carga), cable de ${r.Sctrl ? `${fmtA(r.Sctrl)} mm²` : '–'}.`);
  if (r.protInv) add('ok', 'ITG 9.1, 14.2 y 14.3', `Inversor: ${r.protInv} A (≥ 1,25 × ${r.Ibat ? fmtA(r.Ibat, 0) : '–'} A a plena carga), cable de ${r.Sinv ? `${fmtA(r.Sinv)} mm²` : '–'}.`);
  add('exige', 'ITG 9.1, 14.6', `Protecciones para corriente continua de ${V} V o más (IEC 60947-2 o 60947-3), capaces de extinguir el arco en CC: un automático de CA no sirve.`);
  add('ok', 'ITG 9.1, 14.12', 'Solo equipos de CC; las protecciones de CA van en el tablero CA (hasta 3 kW pueden ir en uno solo, separadas y rotuladas CC y CA).');
  add('exige', 'RIC N°02 6.2.3', `Barras de CC + y − de ${Imax} A o más, aisladas y con tapa o barrera, rotuladas.`);
  add('exige', 'ITG 9.1, 13.5', 'El controlador va lo más cerca posible del banco, nunca encima de las baterías salvo que el fabricante lo permita.');
  const nombre = { B: 'protección y seccionamiento del banco de baterías', C: 'controlador de carga', I: 'inversor' };
  const materiales = [
    { desc: `Gabinete para el tablero CC del banco, ${porFila} módulos, con puerta, riel DIN y placa de identificación`, unidad: 'un', cant: 1 },
    ...fila.map((d) => ({ desc: `${d.tipo === 'mccb' ? 'Interruptor caja moldeada' : 'Interruptor automático'} para CC 2P ${d.In} A, ${V} V CC o más (${nombre[d.id]})`, unidad: 'un', cant: 1 })),
    { desc: `Barras de CC + y − de ${Imax} A o más, aisladas y con tapa`, unidad: 'un', cant: 1 },
    ...(r.Sbat ? [{ desc: `Cable flexible ${coma(Math.max(r.Sbat, r.Sinv || 0, r.Sctrl || 0))} mm² rojo y negro para batería, controlador e inversor`, unidad: 'm', cant: 6 }] : []),
  ];
  return {
    id: 'bat', nombre: 'Tablero CC del banco de baterías', cc: true, tri: false, refCables: null, sub: `ITG RIC N°9.1: barras de ${V} V CC con el banco, el controlador y el inversor`,
    filas: [fila], porFila, usado, dims: dimsDe(porFila, 1), barras: [...POL], pe: { abajo: 'A la T.P.' }, cables, avisos, materiales,
  };
}

// Tableros de un sistema FV (fvInstalacion o fvAislada). On-grid sin caja CC: los strings van directo al inversor.
export function tablerosFV(r) {
  if (!r?.cfg || r.error || r.faltan?.length) return [];
  if (r.aislada) return [cajaConexionCC(r, true), r.Pinv ? tableroBaterias(r) : null, r.ac ? tableroCA(r, true) : null].filter(Boolean);
  return [r.cajaCC ? cajaConexionCC(r) : null, r.ac?.In ? tableroCA(r) : null].filter(Boolean);
}
// Cable solar rojo y negro: el de cada string y, si la caja los junta, el par que sigue al inversor o al controlador
const M_STRING_A_CAJA = 10; // m estimados de cada string a la caja CC, que va junto a los paneles
function cableSolar(add, { cfg, Sdc, Ssalida }, L, destino) {
  for (const [color, pol] of [['rojo', '+'], ['negro', '−']]) {
    if (!Ssalida) { add('mat', `Cable solar H1Z2Z2-K ${coma(Sdc)} mm² ${color} (${pol})`, 'm', red5(cfg.strings * L * 1.1)); continue; }
    add('mat', `Cable solar H1Z2Z2-K ${coma(Sdc)} mm² ${color} (${pol}), de cada string a la caja CC (${M_STRING_A_CAJA} m estimados por string)`, 'm', red5(cfg.strings * M_STRING_A_CAJA * 1.1));
    add('mat', `Cable solar H1Z2Z2-K ${coma(Ssalida)} mm² ${color} (${pol}), de la caja CC al ${destino}`, 'm', red5(cfg.m * L * 1.1));
  }
}
const materialesTableros = (r) => tablerosFV(r).flatMap((t) => t.materiales.map((m) => ({ grupo: 'mat', ...m, precio: '' })));

export function materialesFV(r) {
  const items = [];
  const add = (grupo, desc, unidad, cant) => { if (cant > 0) items.push({ grupo, desc, unidad, cant, precio: '' }); };
  const { cfg, panel, ac } = r;
  const Ldc = r.Ldc || 20;
  add('mat', `Panel fotovoltaico ${panel.Wp} Wp`, 'un', cfg.total);
  add('mat', `Inversor on-grid ${coma(r.Pac)} kW ${ac.tri ? 'trifásico' : 'monofásico'}, con detección de arco (AFCI) y protección RI, autorizado por la SEC`, 'un', 1);
  add('mat', `Estructura de montaje para ${cfg.total} paneles (rieles, anclajes, grapas y unión a tierra)`, 'gl', 1);
  cableSolar(add, r, Ldc, 'inversor');
  add('mat', 'Conectores MC4 (par macho y hembra)', 'un', cfg.strings * 2 + 2);
  // Caja de conexión CC (si va) y tablero FV de CA, equipo por equipo como en su armado (tablerosFV)
  items.push(...materialesTableros(r));
  const Lac = (ac.L || 10) * 1.1;
  if (ac.S) add('mat', `Conductor ${coma(ac.S)} mm² 90 °C, inversor a tablero (${ac.tri ? '3 fases y neutro' : 'fase y neutro'})`, 'm', red5((ac.tri ? 4 : 2) * Lac));
  add('mat', `Conductor de protección ${coma(ac.Spe)} mm² verde/amarillo (estructura, inversor y tableros)`, 'm', red5(Lac + Ldc + 10));
  add('mat', 'Canalización para CC y CA (tubería metálica o resistente a UV, cajas y prensaestopas)', 'm', red5((Ldc + (ac.L || 10)) * 1.1));
  add('mat', 'Señalética de peligro, placas de identificación y rótulos de strings (RGR N°02, punto 18)', 'gl', 1);
  add('mo', 'Montaje de estructura y paneles', 'un', cfg.total);
  add('mo', 'Instalación del inversor, tableros CC y CA, protecciones y cableado', 'gl', 1);
  add('mo', 'Pruebas, mediciones y puesta en servicio (RGR N°02, punto 24)', 'gl', 1);
  add('otros', 'Planos, documentos y comunicación de energización TE4 ante la SEC', 'gl', 1);
  return items;
}

export function descripcionCotizacionFV(r) {
  return `Suministro e instalación de sistema fotovoltaico conectado a la red de ${coma(r.kWp)} kWp (${r.cfg.total} paneles de ${r.panel.Wp} Wp) `
    + `con inversor de ${coma(r.Pac)} kW ${r.ac.tri ? 'trifásico' : 'monofásico'}, según la instrucción técnica RGR N°02/2024, `
    + `y declaración TE4 ante la SEC para generación distribuida (net billing, Ley 20.571 y DS 57/2019). Producción estimada: ${Math.round(r.prodMes)} kWh al mes.`;
}

// ---------- Sistema fotovoltaico aislado de la red (off-grid), ITG RIC N°9.1/2021 ----------
// Arquitectura T2I (anexo 7, ejemplificación A): strings → controlador de carga MPPT → barra CC con el banco de
// baterías → inversor aislado (grid forming) → tablero CA con general y diferencial → consumos. Sin empalme.
export const TENSIONES_BANCO = [12, 24, 48];
export const INVERSORES_AISLADOS_KW = [0.5, 1, 1.5, 2, 3, 3.5, 5, 6, 8, 10, 15];
export const CONTROLADORES_A = [10, 15, 20, 30, 40, 50, 60, 70, 85, 100, 150, 200, 250];
export const PROTECCIONES_CC_BAT = [32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500];
export const DOD_AISLADA = { litio: 0.8, plomo: 0.5 }; // profundidad de descarga de diseño (RGR N°06 anexo D: máx. 90 % y 80 %)
export const MES_DISENO = 5; // junio: el mes de menos sol en Chile
const ETA_INV = 0.92;
export const FACTOR_INVIERNO = 0.65;

// Tensión máxima de entrada FV típica de un controlador MPPT según el banco
export const vmaxControladorDefecto = (Vbanco) => (Vbanco >= 48 ? 250 : 150);

// Strings para el controlador: Ns entre NsMin y NsMax y Np = ⌈n / Ns⌉, con el menor total de paneles
export function stringsAislada({ n, NsMin, NsMax }) {
  if (!(NsMax >= NsMin) || NsMax < 1) return null;
  let mejor = null;
  for (let Ns = NsMax; Ns >= Math.max(1, NsMin); Ns--) {
    const Np = Math.ceil(n / Ns);
    if (!mejor || Ns * Np < mejor.total) mejor = { Ns, Np, m: 1, strings: Np, total: Ns * Np };
  }
  return mejor;
}

export function fvAislada(p) {
  const def = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v != null && v !== ''));
  const panel = { ...PANEL_DEFECTO, ...def(p.panel) };
  const c = ciudad(p.ciudad);
  const hspH = p.hsp || c?.[2];
  const lat = p.lat || c?.[1];
  const faltan = [];
  if (!p.kWhMes) faltan.push('el consumo mensual');
  if (!p.Psim) faltan.push('la potencia máxima que se usa a la vez');
  if (!p.hspDiseno && !(hspH && lat)) faltan.push('la ciudad o la latitud y las horas sol pico');
  if (faltan.length) return { faltan, aislada: true };
  const coefVoc = -Math.abs(panel.coefVoc); const coefP = -Math.abs(panel.coefP);
  const Tmin = p.Tmin ?? -5; const Tcel = p.Tcel ?? 70;
  const Vbanco = TENSIONES_BANCO.includes(p.Vbanco) ? p.Vbanco : 48;
  const quimica = p.quimica === 'plomo' ? 'plomo' : 'litio';
  const autonomia = p.autonomia ?? 2;
  const pr = (p.pr ?? 70) / 100;
  const Edia = p.kWhMes / 30;

  // Radiación de diseño: el mes de menos sol (junio) sobre el plano de los paneles
  const incl = p.incl ?? (lat ? inclinacionOptima({ lat, hsp: hspH, meses: [MES_DISENO] }).beta : null);
  const az = p.az ?? 0;
  // El modelo usa la claridad promedio del año; en invierno hay más nubes y difusa, así que se corrige con
  // FACTOR_INVIERNO (comparado con el Explorador Solar en Santiago, Concepción y Puerto Montt).
  const hspCalc = lat && hspH ? (radiacionPlano({ lat, hsp: hspH, beta: incl, az, meses: [MES_DISENO] }).plano / 30) * FACTOR_INVIERNO : null;
  const hsp = p.hspDiseno || hspCalc;

  // Paneles
  const kWpNec = Edia / (hsp * pr);
  const n = Math.max(1, Math.ceil((kWpNec * 1000) / panel.Wp - 1e-9));
  // Strings para el controlador MPPT: Voc en frío ≤ tensión máxima del controlador (13.12 a) y Vmp en calor
  // sobre la tensión de carga del banco (≈ 1,2 · Vbanco) para que el MPPT pueda cargar.
  const VmaxCtrl = p.VmaxCtrl || vmaxControladorDefecto(Vbanco);
  const NsMax = Math.floor(Math.min(VmaxCtrl, VMAX_CC) / porTemp(panel.Voc, coefVoc, Tmin) + 1e-9); // y nunca sobre 1 kV (5.3)
  const NsMin = Math.max(1, Math.ceil((1.2 * Vbanco) / porTemp(panel.Vmp, coefP, Tcel) - 1e-9));
  // La menor cantidad de paneles que cubre la necesidad; a igualdad, strings más largos (menos corriente y cable)
  const cfg = stringsAislada({ n, NsMin, NsMax });
  if (!cfg) {
    return { faltan: null, aislada: true, error: `Con un controlador de ${VmaxCtrl} V de entrada FV no se puede armar un string que cargue un banco de ${Vbanco} V (Voc en frío del panel ${fmtN(porTemp(panel.Voc, coefVoc, Tmin))} V). Usa un controlador de mayor tensión o un banco de menor tensión.` };
  }
  const kWp = (cfg.total * panel.Wp) / 1000;
  const VocFrio = cfg.Ns * porTemp(panel.Voc, coefVoc, Tmin);
  const VmpCalor = cfg.Ns * porTemp(panel.Vmp, coefP, Tcel);
  const T = p.Tcc ?? TCABLE_CC;
  const Sstring = Math.max(4, seccionCC(idisDC(panel.Isc), { T }) ?? 4);
  const prot = proteccionesDC({ Isc: panel.Isc, Voc: panel.Voc, Ns: cfg.Ns, Np: cfg.Np, coefVoc, Tmin, Irev: panel.Irev, S: Sstring, aislada: true, T });
  // Un par desde la caja CC, que va junto a los paneles (9.8), al controlador, con la corriente de todos los strings
  const rho = 0.0206;
  const Ldc = p.Ldc || 0;
  const necPV = seccionDC({ L: Ldc, I: cfg.Np * panel.Imp, V: cfg.Ns * panel.Vmp, rho, Iz: idisDC(panel.Isc, cfg.Np, true), T });
  const Stramo = Math.max(4, necPV.S ?? 4);
  const dc = Ldc ? tramoDC({ Ns: cfg.Ns, Vmp: panel.Vmp, Imp: panel.Imp, Isc: panel.Isc, Np: cfg.Np, L: Ldc, S: Stramo, rho, aislada: true, T }) : null;
  const Ssalida = cfg.Np > 1 ? Stramo : null;
  const Sdc = cfg.Np > 1 ? Sstring : Stramo;

  // Controlador de carga: corriente de salida al banco
  const Ictrl = (kWp * 1000) / Vbanco;
  const controladorA = arriba(CONTROLADORES_A, Ictrl) ?? null;
  const IscArreglo = cfg.Np * panel.Isc * 1.25;

  // Banco de baterías: energía de los días de autonomía, por la profundidad de descarga y el rendimiento del inversor
  const dod = DOD_AISLADA[quimica];
  const kWhBanco = (Edia * autonomia) / (dod * ETA_INV);
  const Ah = (kWhBanco * 1000) / Vbanco;

  // Inversor aislado: cubre la potencia simultánea
  const Pinv = arriba(INVERSORES_AISLADOS_KW, p.Psim) ?? null;
  const Ibat = Pinv ? (Pinv * 1000) / (Vbanco * 0.9 * ETA_INV) : null; // a tensión mínima del banco
  const IbatDis = Ibat ? 1.25 * Ibat : null;
  const protInv = IbatDis ? arriba(PROTECCIONES_CC_BAT, IbatDis) : null;
  const protCtrl = arriba(PROTECCIONES_CC_BAT, 1.25 * Ictrl);
  const protBat = arriba(PROTECCIONES_CC_BAT, Math.max(IbatDis || 0, 1.25 * Ictrl));
  const cableCC = (I) => (I ? seccionPorCorriente({ I, tipo: 90, metodo: 'B1', temp: 30, nConductores: 2, lista: MM2 })?.S ?? null : null);
  const Sbat = cableCC(protBat); const Sinv = cableCC(protInv); const Sctrl = cableCC(protCtrl);
  // Largo (ida) hasta el que la caída del cable del banco queda bajo 1,5 % (RGR N°06, 10.7)
  const largoMax = (S, I) => (S && I ? (0.015 * Vbanco * S) / (2 * rho * I) : null);
  const LmaxInv = largoMax(Math.min(Sbat ?? Infinity, Sinv ?? Infinity), Ibat);
  const LmaxCtrl = largoMax(Math.min(Sbat ?? Infinity, Sctrl ?? Infinity), Ictrl);

  // Lado CA (punto 14.10 a 14.16): general bipolar e diferencial ≤ 300 mA tipo A (AC hasta 3 kW), a no más de 2 m
  const ac = Pinv ? ladoCA({ Pac: Pinv, sistema: 'mono', L: p.Lac || 0, P: Pinv, metodo: p.metodoAC }) : null;
  const avisos = [];
  if (Pinv && Pinv > 3 && Vbanco === 12) avisos.push('Sobre 3 kW un banco de 12 V da corrientes muy altas en CC: usa 24 V o, mejor, 48 V.');
  if (Pinv && Pinv > 5 && Vbanco === 24) avisos.push('Sobre 5 kW conviene un banco de 48 V para bajar la corriente de CC.');
  if (!controladorA) avisos.push(`La corriente de carga (${fmtN(Ictrl)} A) pasa un controlador de 250 A: divide el arreglo en varios controladores en paralelo (13.11).`);
  if (!Pinv) avisos.push('La potencia simultánea pasa 15 kW: usa varios inversores aislados en paralelo con uno maestro (12.12).');
  if (p.Lac > 2) avisos.push('El tablero con el general y el diferencial debe quedar a no más de 2 m del inversor (14.16).');
  const prod = kWp * hsp * pr;
  return {
    aislada: true, panel, hsp, hspCalc, incl, az, lat, Edia, kWpNec, n, kWp, cfg, NsMin, NsMax, VmaxCtrl, VocFrio, VmpCalor,
    prot, Sdc, Ssalida, dc, Ldc, rho, Tcc: T, Vbanco, quimica, autonomia, dod, kWhBanco, Ah, Ictrl, controladorA, IscArreglo,
    Pinv, Ibat, protInv, protCtrl, protBat, Sbat, Sinv, Sctrl, LmaxInv, LmaxCtrl, ac, Pac: Pinv, P: Pinv, prodDiaInvierno: prod,
    tipoDif: Pinv && Pinv <= 3 ? 'A (o AC hasta 3 kW)' : 'A', IDnMax: 300, avisos,
  };
}

export function materialesFVAislada(r) {
  const items = [];
  const add = (grupo, desc, unidad, cant) => { if (cant > 0) items.push({ grupo, desc, unidad, cant, precio: '' }); };
  const { cfg, panel } = r;
  const Ldc = r.Ldc || 15;
  add('mat', `Panel fotovoltaico ${panel.Wp} Wp`, 'un', cfg.total);
  add('mat', `Estructura de montaje para ${cfg.total} paneles (rieles, anclajes, grapas y unión a tierra)`, 'gl', 1);
  add('mat', `Controlador de carga MPPT ${r.controladorA ?? ''} A, ${r.Vbanco} V, entrada FV ≥ ${Math.ceil(r.VocFrio)} V, autorizado por la SEC`, 'un', 1);
  add('mat', `Banco de baterías ${r.quimica === 'litio' ? 'de litio (LFP) con BMS' : 'de plomo ácido VRLA'} ${r.Vbanco} V ${Math.ceil(r.Ah)} Ah (${coma(r.kWhBanco)} kWh)`, 'gl', 1);
  if (r.Pinv) add('mat', `Inversor aislado (off-grid) ${coma(r.Pinv)} kW, ${r.Vbanco} V CC / 220 V 50 Hz, autorizado por la SEC`, 'un', 1);
  cableSolar(add, r, Ldc, 'controlador');
  add('mat', 'Conectores MC4 (par macho y hembra)', 'un', cfg.strings * 2 + 2);
  // Caja CC de los strings, tablero CC del banco y tablero CA, equipo por equipo como en su armado (tablerosFV)
  items.push(...materialesTableros(r));
  add('mat', 'Barra Copperweld 5/8" × 1,5 m con conector, para T.P. y T.S. (RIC N°06)', 'un', 2);
  add('mat', 'Conductor de protección 4 mm² verde/amarillo (estructura, controlador, inversor y tableros)', 'm', red5(Ldc + 15));
  add('mat', 'Señalética de peligro, placas de identificación y rótulos (ITG RIC N°9.1, sección 16)', 'gl', 1);
  add('mo', 'Montaje de estructura y paneles', 'un', cfg.total);
  add('mo', 'Instalación de controlador, baterías, inversor, tableros CC y CA y cableado', 'gl', 1);
  add('mo', 'Pruebas, mediciones y puesta en servicio (ITG RIC N°9.1, punto 18.3)', 'gl', 1);
  add('otros', 'Planos y declaración de la instalación ante la SEC (TE1)', 'gl', 1);
  return items;
}

export function descripcionCotizacionFVAislada(r) {
  return `Suministro e instalación de sistema fotovoltaico aislado de la red (off-grid) de ${coma(r.kWp)} kWp (${r.cfg.total} paneles de ${r.panel.Wp} Wp), `
    + `controlador de carga MPPT, banco de baterías de ${coma(r.kWhBanco)} kWh a ${r.Vbanco} V e inversor aislado de ${coma(r.Pinv)} kW, `
    + 'según la instrucción técnica ITG RIC N°9.1/2021 de la SEC.';
}

// ---------- Radiación mensual del Explorador Solar ----------
export const NOMBRES_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// Los 12 valores mensuales (enero a diciembre) copiados del Explorador Solar. Acepta kWh/m² al día o al mes
// (si el promedio pasa de 15, son mensuales y se dividen por los días del mes). Separados por espacios,
// punto y coma, tabulaciones o saltos de línea; la coma puede ser decimal.
export function leerMensual(txt) {
  const t = String(txt ?? '').trim();
  if (!t) return null;
  // Con punto y coma o saltos de línea como separador, la coma es decimal; si no, se separa por espacios
  const partes = /[;\n\t]/.test(t) ? t.split(/[;\n\t]+/) : t.split(/\s+/);
  const v = partes.map((x) => parseFloat(x.trim().replace(',', '.'))).filter((x) => Number.isFinite(x) && x > 0);
  if (v.length !== 12) return { error: `Hay ${v.length} valores: se necesitan los 12 meses, de enero a diciembre.` };
  const mensual = v.reduce((a, b) => a + b, 0) / 12 > 15;
  const dia = mensual ? v.map((x, i) => x / DIAS_MES[i]) : v;
  const anual = dia.reduce((a, x, i) => a + x * DIAS_MES[i], 0);
  const iMin = dia.indexOf(Math.min(...dia));
  return { dia, prom: anual / 365, anual, min: dia[iMin], mesMin: NOMBRES_MES[iMin], junio: dia[5], unidad: mensual ? 'mes' : 'dia' };
}
