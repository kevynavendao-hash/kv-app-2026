// Funciones de cálculo puras. Sin dependencias de la interfaz para poder probarlas.
import {
  SECCIONES, AWG, AMPACIDAD, factorFn, factorFt, DEMANDA, factorSimultaneidad,
  PROTECCIONES, CURVAS, FACTORES_MOTOR, AISLAMIENTO,
} from './data.js';

export const SQRT3 = Math.sqrt(3);
export const RHO_CU_20 = 0.017241; // Ω·mm²/m, cobre 100% IACS a 20 °C
export const ALFA_CU = 0.00393;

export function rhoCobre(tempC) {
  return RHO_CU_20 * (1 + ALFA_CU * (tempC - 20));
}

// ---------- Básicos ----------
// sistema: 'mono' | 'tri'. V en volts (fase-neutro en mono, fase-fase en tri).
export function corrienteDesdePotencia({ P, V, fp = 1, sistema }) {
  return sistema === 'tri' ? P / (SQRT3 * V * fp) : P / (V * fp);
}
export function potenciaDesdeCorriente({ I, V, fp = 1, sistema }) {
  const S = sistema === 'tri' ? SQRT3 * V * I : V * I;
  const P = S * fp;
  const Q = S * Math.sin(Math.acos(fp));
  return { S, P, Q };
}
// Tensión al cambiar entre monofásico y trifásico: los valores típicos (220 ↔ 380) se cambian solos;
// un valor escrito a mano (por ejemplo 400 o 231) se respeta.
export function tensionAlCambiarSistema(V, sistema) {
  const x = String(V ?? '').trim();
  if (sistema === 'tri' && x === '220') return '380';
  if (sistema === 'mono' && x === '380') return '220';
  return V;
}
// Aviso cuando la tensión no calza con el sistema elegido (error típico: monofásico con 380 V)
export function avisoTension({ sistema, V }) {
  if (!(V > 0)) return null;
  if (sistema === 'mono' && V >= 300) return `Monofásico con ${V} V: es correcto solo si la carga va entre dos fases. Si va entre fase y neutro, usa 220 V.`;
  if (sistema === 'tri' && V < 300) return `Trifásico con ${V} V: en trifásico se usa la tensión entre fases (380 V en Chile).`;
  return null;
}

// Triángulo de potencias: con los datos que haya (P, Q, S, cos φ, I y V) calcula los que faltan.
// P en W, Q en VAr, S en VA, I en A, V en V (fase-neutro en mono, entre fases en tri).
// Si solo hay potencia activa y nada que indique el cos φ, se toma cos φ = 1 (supuestoFp).
// Devuelve null si faltan datos, o { error } si los datos no son coherentes.
export function trianguloPotencias({ sistema = 'mono', V, I, P, Q, S, fp }) {
  const ok = (x) => x != null && Number.isFinite(x);
  const k = sistema === 'tri' ? SQRT3 : 1;
  const d = { V: ok(V) ? V : null, I: ok(I) ? I : null, P: ok(P) ? P : null, Q: ok(Q) ? Q : null, S: ok(S) ? S : null, fp: ok(fp) ? fp : null };
  if (d.fp != null && (d.fp <= 0 || d.fp > 1)) return { error: 'El factor de potencia debe estar entre 0 y 1.' };
  for (const c of ['V', 'I', 'P', 'S']) if (d[c] != null && d[c] <= 0) return { error: 'Las tensiones, corrientes y potencias deben ser mayores que cero.' };
  if (d.Q != null && d.Q < 0) return { error: 'Ingresa la potencia reactiva como valor positivo.' };
  const dados = new Set(Object.keys(d).filter((c) => d[c] != null));
  let supuestoFp = false;
  const paso = () => {
    let cambio = false;
    const fija = (c, x) => { if (d[c] == null && Number.isFinite(x)) { d[c] = x; cambio = true; } };
    if (d.V != null && d.I != null) fija('S', k * d.V * d.I);
    if (d.S != null && d.V != null) fija('I', d.S / (k * d.V));
    if (d.S != null && d.I != null) fija('V', d.S / (k * d.I));
    if (d.P != null && d.fp != null) fija('S', d.P / d.fp);
    if (d.S != null && d.fp != null) fija('P', d.S * d.fp);
    if (d.P != null && d.S != null) fija('fp', d.P / d.S);
    if (d.P != null && d.Q != null) fija('S', Math.hypot(d.P, d.Q));
    if (d.S != null && d.Q != null && d.S >= d.Q) fija('P', Math.sqrt(d.S ** 2 - d.Q ** 2));
    if (d.S != null && d.P != null && d.S >= d.P) fija('Q', Math.sqrt(d.S ** 2 - d.P ** 2));
    if (d.Q != null && d.fp != null && d.fp < 1) fija('S', d.Q / Math.sin(Math.acos(d.fp)));
    return cambio;
  };
  while (paso());
  if (d.S == null && d.P != null && !dados.has('fp') && !dados.has('Q')) { d.fp = 1; supuestoFp = true; while (paso()); }
  if (d.P == null || d.S == null) return null;
  if (d.S < d.P * (1 - 1e-6)) return { error: 'La potencia aparente S no puede ser menor que la activa P.' };
  if (d.fp == null) d.fp = d.P / d.S;
  if (d.Q == null) d.Q = Math.sqrt(Math.max(0, d.S ** 2 - d.P ** 2));
  // Coherencia cuando se ingresan más datos de los necesarios
  const esperado = { S: Math.hypot(d.P, d.Q), fp: d.P / d.S };
  if (d.V != null && d.I != null) esperado.S2 = k * d.V * d.I;
  const lejos = (a, b) => Math.abs(a - b) > 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-9);
  const incoherente = lejos(d.S, esperado.S) || lejos(d.fp, esperado.fp) || (esperado.S2 != null && lejos(d.S, esperado.S2));
  return { ...d, phi: Math.acos(Math.min(1, d.fp)) * 180 / Math.PI, supuestoFp, incoherente, dados: [...dados] };
}

// Ley de Ohm: entrega los dos valores faltantes a partir de dos conocidos
export function leyOhm({ V, I, R, P }) {
  const k = [V, I, R, P].filter((x) => x != null && !Number.isNaN(x)).length;
  if (k < 2) return null;
  if (V != null && I != null) return { V, I, R: V / I, P: V * I };
  if (V != null && R != null) return { V, I: V / R, R, P: (V * V) / R };
  if (V != null && P != null) return { V, I: P / V, R: (V * V) / P, P };
  if (I != null && R != null) return { V: I * R, I, R, P: I * I * R };
  if (I != null && P != null) return { V: P / I, I, R: P / (I * I), P };
  if (R != null && P != null) return { V: Math.sqrt(P * R), I: Math.sqrt(P / R), R, P };
  return null;
}

// ---------- Caída de tensión (RIC N°03, 5.1.3) ----------
// L en m, S en mm², I en A, X en Ω/km. Para mono V es fase-neutro; para tri V es fase-fase.
// Valores para la caída de tensión (IEC 60364-5-52, anexo G): resistividad a la temperatura de servicio,
// ρ1 = 1,25 · ρ20 (0,0225 Ω·mm²/m en cobre y 0,036 en aluminio), y reactancia típica de cables 0,08 mΩ/m.
export const RHO_CAIDA_CU = 0.0225;
export const RHO_CAIDA_AL = 0.036;
export const X_CAIDA = 0.08; // Ω/km
export function caidaTension({ sistema, V, I, L, S, fp = 1, rho = 0.018, X = 0 }) {
  const k = sistema === 'tri' ? SQRT3 : 2;
  const R = rho / S; // Ω/m
  const Xm = X / 1000; // Ω/m
  const sen = Math.sin(Math.acos(fp));
  const dV = k * I * L * (R * fp + Xm * sen);
  const pct = (dV / V) * 100;
  return { dV, pct, Vfinal: V - dV };
}
// Sección mínima para no exceder un porcentaje de caída, con la reactancia X (Ω/km):
// ρ / S · cos φ = ΔVmax / (k · I · L) − x · sen φ  →  S = ρ · cos φ / (ΔVmax / (k · I · L) − x · sen φ).
// Si la reactancia sola ya agota la caída permitida, ninguna sección alcanza (Smin = ∞).
export function seccionPorCaida({ sistema, V, I, L, fp = 1, rho = 0.018, X = 0, pctMax, lista = SECCIONES }) {
  const k = sistema === 'tri' ? SQRT3 : 2;
  const dVmax = (V * pctMax) / 100;
  const cos = Math.min(1, Math.max(0, fp));
  const disp = dVmax / (k * I * L) - ((X || 0) / 1000) * Math.sqrt(1 - cos * cos); // Ω/m que quedan para la resistencia
  if (!(disp > 0)) return { Smin: Infinity, Snorm: null, porReactancia: true };
  const Smin = (rho * cos) / disp;
  return { Smin, Snorm: seccionNormalizada(Smin, lista) };
}
export function seccionNormalizada(Smin, lista = SECCIONES) {
  return lista.find((s) => s >= Smin - 1e-9) ?? null;
}

// ---------- Calibres y material ----------
// Secciones métricas (IEC 60228) y calibres AWG/kcmil de la tabla 4.4 del RIC N°04
export const SECCIONES_MM2 = SECCIONES.filter((s) => !AWG[s]);
export const SECCIONES_AWG = SECCIONES.filter((s) => AWG[s]);
export const listaCalibres = (calibre) => (calibre === 'awg' ? SECCIONES_AWG : SECCIONES_MM2);
// Aluminio: ρ a 20 °C 0,02826 Ω·mm²/m (61 % IACS) y α 0,00403 /°C
export const RHO_AL_20 = 0.02826;
export const ALFA_AL = 0.00403;
export const rhoAluminio = (tempC) => RHO_AL_20 * (1 + ALFA_AL * (tempC - 20));
export const SECCIONES_AL = [10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
// Cable preensamblado de aluminio para líneas aéreas de BT: sección de fase
export const PREENSAMBLADO = [
  [16, '2×16 o 4×16 mm²'], [25, '2×25 o 4×25 mm²'], [35, '3×35 mm² + neutro portante'],
  [50, '3×50 mm² + neutro portante'], [70, '3×70 mm² + neutro portante'], [95, '3×95 mm² + neutro portante'],
];

// ---------- Capacidad de corriente (RIC N°04, 6.2) ----------
// RIC N°12, 11.1.5 (y 12.3.3 en islas de combustible): en ambientes explosivos la intensidad admisible se disminuye un
// 15 % respecto de una instalación convencional, además de los factores de corrección. Se pasa como fEx.
export const F_EXPLOSIVO = 0.85;
export function capacidadCorregida({ S, tipo, metodo, temp, nConductores, fEx = 1 }) {
  const col = AMPACIDAD[tipo]?.[metodo];
  if (!col) return null;
  const i = SECCIONES.indexOf(S);
  const It = col[i];
  if (It == null) return null;
  const fn = factorFn(nConductores);
  const ft = factorFt(temp, tipo, metodo);
  if (ft == null) return null;
  return { It, fn, ft, fEx, Ic: It * fn * ft * fEx };
}
export function seccionPorCorriente({ I, tipo, metodo, temp, nConductores, fEx = 1, lista = SECCIONES }) {
  for (const S of lista) {
    const c = capacidadCorregida({ S, tipo, metodo, temp, nConductores, fEx });
    if (c && c.Ic >= I) return { S, ...c };
  }
  return null;
}

// RIC N°06, Anexo 6.7: sección mínima del conductor de protección (cobre), en la misma serie que la fase (mm² o AWG)
export function seccionProteccion(S) {
  if (S <= 25) return S;
  return seccionNormalizada(S <= 50 ? 25 : S / 2, AWG[S] ? SECCIONES_AWG : SECCIONES_MM2);
}

// Dimensionamiento completo: corriente + caída + mínimos
export function dimensionarConductor(p) {
  const porCorriente = seccionPorCorriente(p);
  const porCaida = seccionPorCaida({ ...p, pctMax: p.pctMax });
  const minimo = p.uso === 'alimentador' ? 4 : ['subalimentador', 'enchufes', 'motor3hp'].includes(p.uso) ? 2.5 : 1.5; // RIC N°04 5.4, RIC N°03 5.1.2, RIC N°07 5.5.1
  const candidatos = [porCorriente?.S, porCaida.Snorm, minimo].filter((x) => x != null);
  const lista = p.lista || SECCIONES;
  const S = porCorriente && porCaida.Snorm ? seccionNormalizada(Math.max(...candidatos), lista) : null;
  const caida = S ? caidaTension({ ...p, S }) : null;
  const cap = S ? capacidadCorregida({ ...p, S }) : null;
  return { porCorriente, porCaida, minimo, S, caida, cap, Spe: S ? seccionNormalizada(seccionProteccion(S), lista) : null };
}

// ---------- Demanda (RIC N°03, 6.3 y 6.5) ----------
export function demandaAlumbrado({ tipo, kW }) {
  const { tramos } = DEMANDA[tipo];
  let resto = kW;
  let desde = 0;
  let total = 0;
  const detalle = [];
  for (const [hasta, f] of tramos) {
    if (resto <= 0) break;
    const tramo = Math.min(resto, hasta - desde);
    total += tramo * f;
    detalle.push({ desde, hasta: desde + tramo, kW: tramo, f, dem: tramo * f });
    resto -= tramo;
    desde = hasta;
  }
  return { total, detalle, factorGlobal: kW > 0 ? total / kW : 0 };
}
export function demandaViviendas({ n, kWPorVivienda }) {
  const fs = factorSimultaneidad(n);
  return { fs, total: n * kWPorVivienda * fs };
}

// ---------- Protecciones (RIC N°10, 5.1.4) ----------
export function seleccionarProteccion({ Ib, Iz }) {
  const In = PROTECCIONES.find((x) => x >= Ib) ?? null;
  return { In, cumple: In != null && (Iz == null || In <= Iz) };
}
// Circuito de alumbrado: potencia + 10% -> protección inmediatamente superior
export function circuitoAlumbrado({ P, V = 220 }) {
  const Preq = P * 1.1;
  const Ib = Preq / V;
  const In = PROTECCIONES.find((x) => x >= Ib) ?? null;
  return { Preq, Ib, In };
}
// Cantidad de centros: suma de potencias = 90% de la capacidad del circuito
export function centrosMaximos({ In, V = 220, Pcentro }) {
  const Pdisp = 0.9 * In * V;
  return { Pdisp, n: Math.floor(Pdisp / Pcentro + 1e-9) };
}
export function rangoDisparo({ curva, In }) {
  const c = CURVAS[curva];
  return { Imin: c.min * In, Imax: c.max * In };
}
// Bucle de falla con diferencial (RIC N°19): en TT la impedancia del bucle debe ser inferior a 80 Ω (anexo 19.2). En TN
// manda la tabla 19.2.1 del automático, o 80 Ω si hay doble protección diferencial, la del circuito y la principal, de
// 300 mA o menos (7.6.6.4).
export const ZS_80 = 80;
// RIC N°05, 8.7.7.3: esquema TT, RA × Ia ≤ UL. Zs (opcional) es el bucle medido; si no se midió se compara RA, que es
// parte del bucle: si RA sola llega a 80 Ω, el bucle no puede cumplir.
export function verificarTT({ RA, Ia, UL = 50, Zs = null }) {
  const bucle = Zs > 0 ? Zs : RA;
  const cumpleUL = RA * Ia <= UL; const cumpleBucle = bucle < ZS_80;
  return { Ut: RA * Ia, RAmaxUL: UL / Ia, RAmax: Math.min(UL / Ia, ZS_80), bucle, cumpleUL, cumpleBucle, cumple: cumpleUL && cumpleBucle };
}
// RIC N°19, tabla 19.2.1: Zs máxima en TN a 220 V fase-neutro con automático B, C o D (Ia = 5, 10 o 20 × In, 0,2 s).
export const IA_TABLA_19_2_1 = { B: 5, C: 10, D: 20 };
export function zsMaxAutomatico({ curva, In, U0 = 220 }) {
  const k = IA_TABLA_19_2_1[curva];
  if (!k || !(In > 0)) return null;
  const Ia = k * In;
  return { Ia, ZsMax: U0 / Ia };
}
// RIC N°05, 8.7.6.2: esquema TN (TN-S o neutralización), Zs × Ia ≤ UL.
// Ia: sensibilidad del diferencial, o corriente de disparo instantáneo del automático (tope de su curva × In).
export function verificarTN({ Zs, Ia, UL = 50 }) {
  return { Ut: Zs * Ia, ZsMax: UL / Ia, Ipcc: Zs > 0 ? (220 * 1.06) / Zs : null, cumple: Zs * Ia <= UL };
}
// TN con diferencial: además de Zs × IΔn ≤ UL, el bucle cumple el RIC N°19. doble: hay también un diferencial principal de
// 300 mA o menos → 80 Ω (7.6.6.4). Si no, el valor de la tabla 19.2.1 del automático (curva, In); sin ese dato queda pendiente.
export function verificarTNDif({ Zs, Ia, UL = 50, doble = false, curva = 'C', In = null }) {
  const r = verificarTN({ Zs, Ia, UL });
  const tab = In > 0 ? zsMaxAutomatico({ curva, In }) : null;
  const lim = doble ? ZS_80 : tab ? tab.ZsMax : null;
  const cumpleBucle = lim == null ? (Zs > ZS_80 ? false : null) : Zs <= lim;
  return { ...r, cumpleUL: r.cumple, lim, tabla: !doble && !!tab, cumpleBucle, ZsMax: Math.min(r.ZsMax, lim ?? ZS_80), cumple: r.cumple === false || cumpleBucle === false ? false : cumpleBucle };
}

// ---------- Puesta a tierra (RIC N°06) ----------
export function resistividadWenner({ a, R }) {
  return 2 * Math.PI * a * R;
}
// Schlumberger: a = separación de electrodos de potencial, n·a = distancia de cada electrodo de corriente al de potencial más cercano
export function resistividadSchlumberger({ a, n, R }) {
  return Math.PI * n * (n + 1) * a * R;
}
// RIC N°06, Tabla N°6.4
export function resistenciaElectrodo({ tipo, rho, L, P }) {
  if (tipo === 'placa') return (0.8 * rho) / P;
  if (tipo === 'pica') return rho / L;
  if (tipo === 'horizontal') return (2 * rho) / L;
  return null;
}
// RIC N°06, 7.3: RTP = VS / I0
export function resistenciaProteccionMax({ VS = 50, I0 }) {
  return VS / I0;
}

// ---------- Motores (RIC N°07, 5.5 y 5.6) ----------
export function corrienteMotor({ PkW, V, fp, eta, sistema }) {
  const Pe = (PkW * 1000) / eta;
  return corrienteDesdePotencia({ P: Pe, V, fp, sistema });
}
export function conductorMotor({ In, regimen = 'permanente', periodo = 0 }) {
  if (regimen === 'permanente') return { factor: 1.25, Idis: In * 1.25 };
  const f = FACTORES_MOTOR[regimen].f[periodo];
  return { factor: f, Idis: f == null ? null : In * f };
}
export function protectorSobrecarga({ In, fs115 = true }) {
  const f = fs115 ? 1.25 : 1.15;
  return { factor: f, Imax: In * f };
}
// Alimentador de un grupo de motores (RIC N°07, 5.5.5 a 5.5.7).
// motores: [{ n, I, PkW, regimen, periodo, enclav, kp }]
//   n: cantidad de motores iguales. I: corriente de plena carga de cada uno (A). PkW: potencia (opcional).
//   enclav: '' o el nombre de un grupo; los motores de grupos distintos nunca funcionan a la vez (5.5.7).
//   kp: veces su corriente que toma cada uno en la partida.
// otras: las demás cargas del alimentador (A).
// combos: una por grupo enclavado (o una sola). I: la mayor corriente para el conductor; suma: la mayor corriente
// con todo funcionando a plena carga; Iarr: la mayor corriente al partir un motor con los demás en marcha.
export function alimentadorMotores({ motores = [], otras = 0 } = {}) {
  const ms = motores.filter((m) => m.n > 0 && m.I > 0).map((m) => {
    const f = FACTORES_MOTOR[m.regimen]?.f[m.periodo || 0] ?? null;
    return { ...m, perm: f == null, f: f ?? 1 }; // sin factor en la tabla 7.1 se toma como permanente (5.5.10)
  });
  if (!ms.length) return null;
  const mas = otras > 0 ? otras : 0;
  const total = (lista, valor) => lista.reduce((a, m) => a + m.n * valor(m), 0);
  const grupos = [...new Set(ms.map((m) => m.enclav).filter(Boolean))].sort();
  const combos = (grupos.length ? grupos : ['']).map((g) => {
    const lista = ms.filter((m) => !m.enclav || m.enclav === g);
    // Motor de mayor potencia; si falta alguna potencia se compara la corriente
    const tam = lista.every((m) => m.PkW > 0) ? (m) => m.PkW : (m) => m.I;
    const mayor = lista.reduce((a, b) => (tam(b) > tam(a) || (tam(b) === tam(a) && b.I * b.f > a.I * a.f) ? b : a));
    const n = total(lista, () => 1);
    const perm = total(lista.filter((m) => m.perm), (m) => m.I);
    const noPerm = total(lista.filter((m) => !m.perm), (m) => m.I * m.f);
    // Un solo motor no permanente lleva solo su factor (5.5.3); el 25 % es de los permanentes y de los grupos
    const extra = n === 1 && !mayor.perm ? 0 : 0.25 * mayor.I * mayor.f;
    const suma = total(lista, (m) => m.I) + mas;
    return { grupo: g, n, mayor, perm, noPerm, extra, otras: mas, I: perm + noPerm + extra + mas, suma, Iarr: suma + Math.max(...lista.map((m) => m.I * ((m.kp || 1) - 1))) };
  });
  const max = (k) => Math.max(...combos.map((c) => c[k]));
  return { combos, elegida: combos.find((c) => c.I === max('I')), I: max('I'), suma: max('suma'), Iarr: max('Iarr') };
}
// Menor sección que lleva la corriente I y deja sitio para una protección que no pase de su capacidad (RIC N°03,
// 5.2.2). suma: corriente con todo funcionando, que la protección tiene que dejar pasar. capacidad(S): A corregidos.
export function seccionConProteccion({ I, suma = I, Smin = 0, lista = SECCIONES, capacidad, calibres = PROTECCIONES }) {
  for (const S of lista.filter((x) => x >= Smin - 1e-9)) {
    const Iz = capacidad(S);
    if (!(Iz >= I - 1e-9)) continue;
    const caben = calibres.filter((x) => x <= Iz + 1e-9);
    const In = caben.find((x) => x >= Math.max(I, suma) - 1e-9) ?? [...caben].reverse().find((x) => x >= suma - 1e-9);
    if (In) return { S, Iz, In };
  }
  return null;
}

// ---------- Ductos (RIC N°04, Tabla N°4.21) ----------
export function ocupacionDucto({ dDucto, conductores }) {
  const area = (d) => (Math.PI * d * d) / 4;
  const n = conductores.reduce((a, c) => a + c.cantidad, 0);
  const Acond = conductores.reduce((a, c) => a + c.cantidad * area(c.diametro), 0);
  const Aducto = area(dDucto);
  const pct = (Acond / Aducto) * 100;
  const limite = n === 1 ? 50 : 33;
  return { n, Acond, Aducto, pct, limite, cumple: pct <= limite };
}

// ---------- Aislamiento (RIC N°19, Tabla N°19.1) ----------
export function verificarAislamiento({ id, MOhm }) {
  const t = AISLAMIENTO.find((x) => x.id === id);
  return { ...t, cumple: MOhm >= t.min };
}

// ---------- Ducto según cantidad de conductores (RIC N°04, tablas 4.17, 4.19 y 4.21) ----------
import { DUCTOS, DUCTOS_NOMINALES, DUCTOS_SUB, DUCTOS_SUB_NOMINALES } from './data.js';
const INTERIOR = 0.82; // relación aproximada Ø interior / Ø nominal en tubería conduit
// cables: [{ familia:'dom'|'fuerza', S, n }]
export function dimensionarDucto(cables, { subterraneo = false } = {}) {
  const validos = cables.filter((c) => DUCTOS[c.familia]?.filas[c.S] && c.n > 0);
  if (!validos.length) return null;
  const n = validos.reduce((a, c) => a + c.n, 0);
  const area = validos.reduce((a, c) => a + c.n * DUCTOS[subterraneo ? 'fuerza' : c.familia].filas[c.S][1], 0);
  let d;
  let metodo;
  if (subterraneo) {
    // RIC N°04, tabla 4.29 (cables de fuerza). Con secciones distintas o más de 5: sección interior ≥ 4 veces la ocupada.
    if (validos.length === 1 && n <= 5) {
      d = DUCTOS_SUB[validos[0].S][n - 1];
      metodo = 'tabla 4.29';
    } else {
      d = DUCTOS_SUB_NOMINALES.find((x) => Math.PI * (x * INTERIOR) ** 2 / 4 >= 4 * area) ?? null;
      metodo = `nota de la tabla 4.29 (sección interior ≥ 4 veces los ${Math.round(area)} mm² de conductores)`;
    }
    if (d != null && d < 25) d = 25;
    return { d, n, metodo, area };
  }
  if (validos.length === 1 && n <= 5) {
    d = DUCTOS[validos[0].familia].filas[validos[0].S][2][n - 1];
    metodo = `tabla ${DUCTOS[validos[0].familia].tabla}`;
  } else {
    const pct = n === 1 ? 0.5 : 0.33;
    d = DUCTOS_NOMINALES.find((x) => Math.PI * (x * INTERIOR) ** 2 / 4 * pct >= area) ?? null;
    metodo = `tabla 4.21 (${Math.round(pct * 100)}% de ocupación, área de conductores ${Math.round(area)} mm²)`;
  }
  return { d, n, metodo, area };
}

// Tubo del alimentador entre el medidor y el primer tablero (RIC N°01, 7.15): el diámetro debe permitir ampliar en un
// 100 % la sección instalada y nunca ser menor de 32 mm.
// Criterio: el doble rara vez es una sección normalizada; se usa la primera que lo iguala o lo pasa (6 → 16, 35 → 70).
export const DUCTO_MEDIDOR_MIN = 32;
export function ductoDesdeMedidor(cables, op = {}) {
  const hoy = dimensionarDucto(cables, op);
  if (!hoy) return null;
  const doble = cables.map((c) => ({ ...c, S: SECCIONES_MM2.find((x) => x >= 2 * c.S - 1e-9) }));
  const r = doble.every((c) => DUCTOS[c.familia]?.filas[c.S]) ? dimensionarDucto(doble, op) : null;
  return { ...hoy, d: r?.d ? Math.max(DUCTO_MEDIDOR_MIN, r.d) : null, dHoy: hoy.d, Sfuturo: doble[0].S ?? null, metodo: r?.d ? r.metodo : null };
}

// ---------- Climatización (estimación de carga y circuito, RIC N°07 sección 7) ----------
// Carga de enfriamiento referencial: BTU/h por m² según exposición al sol (incluye 2 personas),
// corregida por altura sobre 2,5 m, más 600 BTU/h por persona adicional y el calor de los equipos.
export const BTU_M2 = { bajo: 500, normal: 600, alto: 700 };
export const EQUIPOS_AA = [9000, 12000, 18000, 24000, 30000, 36000, 48000, 60000];
export const BTU_POR_W = 3.412;
export function climatizacion({ area, alto = 2.5, sol = 'normal', personas = 2, equiposW = 0, eer = 3.2, V = 220, fp = 0.95, sistema = 'mono' }) {
  const base = area * (BTU_M2[sol] ?? 600) * Math.max(1, alto / 2.5);
  const pers = Math.max(0, personas - 2) * 600;
  const equipos = equiposW * BTU_POR_W;
  const BTU = base + pers + equipos;
  const equipo = EQUIPOS_AA.find((x) => x >= BTU - 1e-9) ?? null;
  const cap = equipo ?? BTU;
  const Wfrio = cap / BTU_POR_W;
  const Pel = Wfrio / eer;
  const I = corrienteDesdePotencia({ P: Pel, V, fp, sistema });
  const Idis = 1.25 * I; // RIC N°07, 7.3.4
  const In = PROTECCIONES.find((x) => x >= Idis) ?? null;
  return { base, pers, equipos, BTU, equipo, Wfrio, kcal: cap * 0.252, TR: cap / 12000, Pel, I, Idis, In, Smin: 2.5 };
}
