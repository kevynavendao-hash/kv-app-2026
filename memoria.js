// Memoria de cálculo para instalaciones industriales y comerciales.
// Cuadro de cargas, factor de potencia, alimentadores (RIC N°04), caída de tensión (RIC N°03),
// cortocircuito, bandeja (RIC N°04, 7.10.19) y malla de puesta a tierra (RIC N°06).
// Funciones puras, sin interfaz, para poder probarlas.
import { energiaArco, eppPorEnergia } from './seguridad.js';
import { SECCIONES, AWG, AMPACIDAD, factorFt } from './data.js';
import { textoParte } from './instalacion.js';
import { F_EXPLOSIVO } from './calc.js';
import { pasoContacto, corrienteMalla, decremento } from './paso-contacto.js';

const SQRT3 = Math.sqrt(3);

// Disyuntores normalizados (A)
export const DISYUNTORES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600];
// Secciones métricas (RV-K, RZ1-K) y AWG/kcmil (THHN)
export const SERIE_MM2 = SECCIONES.filter((s) => !(s in AWG));
export const SERIE_AWG = SECCIONES.filter((s) => s in AWG);

// Número desde texto con coma decimal. Vacío o inválido = d.
export const n = (x, d = 0) => {
  if (x == null) return d;
  const s = String(x).trim().replace(',', '.');
  if (s === '') return d;
  if (/^(inf|∞|infinito)$/i.test(s)) return Infinity;
  const v = Number(s);
  return Number.isFinite(v) ? v : d;
};

// ρ = 0,0225 Ω·mm²/m: cobre a su temperatura de servicio (1,25 · ρ20, IEC 60364-5-52 anexo G). x en mΩ/m.
export const DATOS_DEFECTO = { V: '380', Vf: '220', f: '50', fpObj: '0.95', rho: '0.0225', x: '0.08', banco: true };

export function datosDe(m = {}) {
  const d = { ...DATOS_DEFECTO, ...(m.datos || {}) };
  return { V: n(d.V, 380), Vf: n(d.Vf, 220), f: n(d.f, 50), fpObj: Math.min(1, n(d.fpObj, 0.95)), rho: n(d.rho, 0.0225), x: Math.max(0, n(d.x, 0.08)), banco: d.banco !== false, ric14: d.ric14 === true };
}

// ---------- Cuadro de cargas ----------
// P en W. Para motores, W es la potencia en el eje y el rendimiento η da la potencia absorbida.
export function cargaCircuito(c = {}, { V = 380, Vf = 220 } = {}) {
  const centros = n(c.centros, 1);
  const Wu = n(c.W);
  const Pu = centros * Wu;
  const eta = n(c.eta, 1) > 0 ? Math.min(1, n(c.eta, 1)) : 1;
  const fp = Math.min(1, Math.max(0.05, n(c.fp, 1)));
  const P = Pu / eta;
  const tri = String(c.fases) === '3';
  const U = tri ? V : Vf;
  const I = tri ? P / (SQRT3 * V * fp) : P / (Vf * fp);
  const Q = P * Math.tan(Math.acos(fp));
  const cant = Math.max(1, Math.round(n(c.cant, 1)));
  return { centros, Wu, Pu, P, Q, S: P / fp, I, fp, eta, tri, U, cant };
}

// Caída de tensión (IEC 60364-5-52, anexo G): ΔV = k · I · L · (ρ / S · cos φ + x · sen φ),
// k = √3 trifásica (ΔV entre fases) y 2 monofásica (ida y vuelta). ρ del cobre en servicio y x en mΩ/m.
// Los límites (3 % y 5 %) son del RIC N°03, punto 5.1.3.
export function caida({ tri, I, L, S, rho, U, fp = 1, x = 0.08 }) {
  if (!(L > 0) || !(S > 0)) return null;
  const cos = Math.min(1, Math.max(0, fp));
  const sen = Math.sqrt(1 - cos * cos);
  const k = (tri ? SQRT3 : 2) * I * L;
  const dR = k * (rho / S) * cos;
  const dX = k * (x / 1000) * sen;
  const dV = dR + dX;
  return { dV, pct: (dV / U) * 100, dR, dX };
}

// ---------- Factor de potencia ----------
// Qc = P·(tan φ1 − tan φ2). Banco en triángulo: C = Qc / (3·V²·ω) por fase; en estrella: C = Qc / (V²·ω).
export function factorPotencia({ P, Q, fpObj = 0.95, V = 380, f = 50 }) {
  const S = Math.hypot(P, Q);
  const fp = S > 0 ? P / S : 1;
  const w = 2 * Math.PI * f;
  const tan1 = P > 0 ? Q / P : 0;
  const tan2 = Math.tan(Math.acos(fpObj));
  const Qc = fp < fpObj ? P * (tan1 - tan2) : 0;
  const Qc93 = fp < 0.93 ? P * (tan1 - Math.tan(Math.acos(0.93))) : 0;
  return {
    S, fp, Qc, Qc93, cumple: fp >= 0.93,
    Ctri: (Qc / (3 * V * V * w)) * 1e6, // µF por fase
    Cest: (Qc / (V * V * w)) * 1e6,
  };
}

// ---------- Alimentadores ----------
// Ic = 1,25·In → disyuntor → It = I disyuntor / (ft·fa·fs) → sección por tabla 4.4 → verificación de caída.
// En ambientes explosivos se agrega fEx = 0,85 (RIC N°12, 11.1.5).
export function alimentador({ P, Q, tri = true, V = 380, Vf = 220, L = 0, metodo = 'B1', tipo = 90, temp = 30, fa = 1, fs = 1, serie = 'mm2', rho = 0.0225, x = 0.08, Smin = 4, pctMax = 3, fpMin = 0, kc = 1.25, IdFijo = 0, fEx = 1 }) {
  const fpReal = P > 0 ? P / Math.hypot(P, Q) : 1;
  const fp = Math.max(fpReal, fpMin);
  const U = tri ? V : Vf;
  const In = P > 0 ? (tri ? P / (SQRT3 * V * fp) : P / (Vf * fp)) : 0;
  const Ic = (kc > 0 ? kc : 1.25) * In;
  const IdAuto = In > 0 ? DISYUNTORES.find((x) => x >= Ic - 1e-9) ?? null : null;
  const Id = IdFijo > 0 ? IdFijo : IdAuto;
  const ftTabla = factorFt(temp, tipo, metodo);
  const ft = ftTabla ?? 1;
  const F = ft * (fa > 0 ? fa : 1) * (fs > 0 ? fs : 1) * fEx;
  const It = Id != null ? Id / F : null;
  const col = AMPACIDAD[tipo]?.[metodo];
  const lista = serie === 'awg' ? SERIE_AWG : SERIE_MM2;
  const cap = (S) => col?.[SECCIONES.indexOf(S)] ?? null;
  const Scap = It == null || !col ? null : lista.find((S) => S >= Smin && cap(S) != null && cap(S) >= It - 1e-9) ?? null;
  let S = Scap;
  let porCaida = false;
  const cd = (s) => caida({ tri, I: In, L, S: s, rho, U, fp, x });
  if (S != null && L > 0 && pctMax > 0) {
    while (S != null && cd(S).pct > pctMax) {
      const sig = lista[lista.indexOf(S) + 1];
      porCaida = true;
      S = sig ?? null;
    }
  }
  const c = S != null ? cd(S) : null;
  return {
    fp, fpReal, U, In, kc, Ic, Id, IdAuto, IdManual: IdFijo > 0, IdBajo: IdFijo > 0 && IdFijo < Ic - 1e-9, ft, ftValido: ftTabla != null, fa, fs, fEx, It, S, Scap, porCaida,
    It4_4: S != null ? cap(S) : null, Iz: S != null && cap(S) != null ? cap(S) * F : null,
    dV: c?.dV ?? 0, pct: c?.pct ?? 0,
  };
}

// RIC N°10, 5.1.4.6: cada enchufe hembra de un circuito de alumbrado se considera de 250 W, salvo que se conozca la
// potencia de la carga. Devuelve los circuitos de enchufes (no de fuerza) con menos de 250 W por enchufe.
export const W_ENCHUFE_RIC = 250;
export function enchufesBajo250(circuitos = []) {
  return circuitos.filter((c) => /enchuf/i.test(c.nombre || '') && !/fuerza/i.test(c.nombre || '') && n(c.W) > 0 && n(c.W) < W_ENCHUFE_RIC)
    .map((c) => ({ nombre: c.nombre, W: n(c.W) }));
}
export const avisoEnchufe250 = (x) => `«${x.nombre}» tiene ${x.W} W por enchufe. El RIC considera 250 W por enchufe; usa menos solo si conoces la potencia de lo que se conectará (RIC N°10, 5.1.4.6).`;

// Ambiente explosivo: los conductores van con un 15 % menos de capacidad (RIC N°12, 11.1.5, y 12.3.3 en islas de
// combustible). Criterio: se aplica a todos, salvo a los que se marcan completos fuera de las áreas clasificadas
// (tablero.clasif para el alimentador y tablero.clasifC para sus circuitos, con valor 'no').
export const esExplosivo = (m = {}) => (m?.tipo ? m.tipo === 'explosivo' : !!m?.exigencias?.explosivo);
export const factorExplosivo = (m, clasif) => (esExplosivo(m) && clasif !== 'no' ? F_EXPLOSIVO : 1);

// Tableros en árbol: cada uno indica desde qué tablero se alimenta ('' = empalme).
// Demanda: Pd = fd·ΣP propios + Σ Pd de los tableros que alimenta.
export function calcularTableros(m = {}) {
  const d = datosDe(m);
  const ts = m.tableros || [];
  const ids = new Set(ts.map((t) => t.id));
  const padre = (t) => (t.desde && ids.has(t.desde) && t.desde !== t.id ? t.desde : '');
  const dem = new Map();
  const enCurso = new Set();
  const demanda = (t) => {
    if (dem.has(t.id)) return dem.get(t.id);
    enCurso.add(t.id);
    const circ = (t.circuitos || []).map((c) => {
      const r = cargaCircuito(c, d);
      const cd = caida({ tri: r.tri, I: r.I, L: n(c.L), S: n(c.S), rho: d.rho, U: r.U, fp: r.fp, x: d.x });
      return { ...r, nombre: c.nombre || '', id: c.id, L: n(c.L), Sc: n(c.S), caida: cd };
    });
    const Pinst = circ.reduce((a, c) => a + c.cant * c.P, 0);
    const Qinst = circ.reduce((a, c) => a + c.cant * c.Q, 0);
    const fd = n(t.fd, 1) > 0 ? n(t.fd, 1) : 1;
    const hijos = ts.filter((h) => padre(h) === t.id && !enCurso.has(h.id)).map(demanda);
    const Pd = fd * Pinst + hijos.reduce((a, h) => a + h.Pd, 0);
    const Qd = fd * Qinst + hijos.reduce((a, h) => a + h.Qd, 0);
    const Pinst_total = Pinst + hijos.reduce((a, h) => a + h.Pinst_total, 0);
    const r = { id: t.id, nombre: t.nombre || 'Tablero', circ, Pinst, Qinst, fd, Pd, Qd, Pinst_total, hijos: hijos.map((h) => h.id) };
    dem.set(t.id, r);
    enCurso.delete(t.id);
    return r;
  };
  ts.forEach(demanda);

  const out = [];
  const visitar = (t, acum, nivel) => {
    const r = dem.get(t.id);
    const raiz = padre(t) === '';
    const tri = String(t.fases ?? '3') !== '1';
    // RIC N°03, 5.1.3: 3 % hasta cada tablero; con RIC N°14 (5.1), 2 % en alimentadores y 3 % en cada ramal
    const limAlim = d.ric14 ? 2 : 3;
    const limite = limAlim - acum;
    const a = alimentador({
      P: r.Pd, Q: r.Qd, tri, V: d.V, Vf: d.Vf, L: n(t.L), metodo: t.metodo || 'B1', tipo: n(t.tipo, 90),
      temp: n(t.temp, 30), fa: n(t.fa, 1), fs: n(t.fs, 1), serie: t.serie || 'mm2', rho: d.rho, x: d.x,
      Smin: Math.max(raiz ? 4 : 2.5, n(t.Smin, 0)), pctMax: limite > 0 ? limite : 0, fpMin: raiz && d.banco ? d.fpObj : 0,
      kc: n(t.kc, 1.25), IdFijo: n(t.Id, 0), fEx: factorExplosivo(m, t.clasif),
    });
    // Neutro del alimentador trifásico. t.neutro: '' con cargas no lineales sin filtros, al menos 50 % mayor que la fase
    // (RIC N°04, 5.3) | 'igual' con cargas lineales o con filtros en cada carga (RIC N°03, 6.4.2 y 6.4.3 b) | 'sin'
    a.kN = tri ? { igual: 1, sin: 0 }[t.neutro] ?? 1.5 : 1;
    a.Sn = a.S && a.kN ? (t.serie === 'awg' ? SERIE_AWG : SERIE_MM2).find((S) => S >= a.kN * a.S - 1e-9) ?? null : null;
    const pctAcum = acum + a.pct;
    const circ = r.circ.map((c) => {
      const pctTotal = c.caida ? pctAcum + c.caida.pct : null;
      return { ...c, pctTotal, cumpleCirc: pctTotal == null ? null : pctTotal <= 5 + 1e-9 && (!d.ric14 || c.caida.pct <= 3 + 1e-9) };
    });
    const res = { ...r, circ, tablero: t, raiz, nivel, desde: padre(t), alim: a, pctAcum, limAlim, cumple3: pctAcum <= limAlim + 1e-9 };
    out.push(res);
    ts.filter((h) => padre(h) === t.id).forEach((h) => { if (!out.some((o) => o.id === h.id)) visitar(h, pctAcum, nivel + 1); });
  };
  ts.filter((t) => padre(t) === '').forEach((t) => visitar(t, 0, 0));
  // Tableros en un ciclo (A desde B y B desde A): se calculan como si vinieran del empalme
  ts.forEach((t) => { if (!out.some((o) => o.id === t.id)) visitar(t, 0, 0); });

  const raices = out.filter((o) => o.raiz);
  const P = raices.reduce((a, o) => a + o.Pd, 0);
  const Q = raices.reduce((a, o) => a + o.Qd, 0);
  const Pinst = out.reduce((a, o) => a + o.Pinst, 0);
  const Qinst = out.reduce((a, o) => a + o.Qinst, 0);
  return { tableros: out, P, Q, Pinst, Qinst, fp: factorPotencia({ P, Q, fpObj: d.fpObj, V: d.V, f: d.f }), datos: d };
}

// ---------- Cortocircuito trifásico ----------
// Red: Sk = √3·U·Ik, X = U2²/Sk. Transformador: Z = ucc·U2²/S, R = Pcu/(3·I2²), X = √(Z² − R²).
// Cables: R = ρ·L/S, X = x·L. Ik3 = c·U2 / (√3·Z). Resultados en mΩ y kA.
export function cortocircuito({ Ured = 12, Ikred = 10, Str = 630, ucc = 4, Pcu = 0, U2 = 400, c = 1.05, tramos = [], rho = 0.018 } = {}) {
  const Skred = SQRT3 * Ured * 1e3 * Ikred * 1e3; // VA
  const Xred = Skred > 0 ? (U2 * U2 / Skred) * 1e3 : 0;
  const Rred = 0;
  const S = Str * 1e3;
  const Zt = S > 0 ? (ucc / 100) * (U2 * U2 / S) * 1e3 : 0;
  const I2 = S > 0 ? S / (SQRT3 * U2) : 0;
  const Rt = I2 > 0 ? (Pcu / (3 * I2 * I2)) * 1e3 : 0;
  const Xt = Math.sqrt(Math.max(0, Zt * Zt - Rt * Rt));
  let R = Rred + Rt;
  let X = Xred + Xt;
  const Ik = (r, x) => { const z = Math.hypot(r, x); return z > 0 ? (c * U2) / (SQRT3 * z) : null; }; // kA, z en mΩ
  const puntos = [{ nombre: 'Bornes BT del transformador', R, X, Z: Math.hypot(R, X), Ik: Ik(R, X) }];
  const cables = tramos.map((t) => {
    const L = n(t.L); const s = n(t.S); const x = n(t.x, 0.08);
    const Rc = s > 0 ? (rho * L / s) * 1e3 : 0;
    const Xc = x * L;
    R += Rc; X += Xc;
    puntos.push({ nombre: t.nombre || 'Tramo', R, X, Z: Math.hypot(R, X), Ik: Ik(R, X) });
    return { nombre: t.nombre || 'Tramo', L, S: s, x, R: Rc, X: Xc };
  });
  const Z = Math.hypot(R, X);
  return { Skred, Xred, Rred, Zt, I2, Rt, Xt, cables, R, X, Z, Ik3: Ik(R, X), puntos, c, U2 };
}

// Desde la Ik que informa la distribuidora en el empalme: Z aguas arriba = c·U / (k·Ik), con k = √3 en trifásico
// y 1 en monofásico (U = tensión fase-neutro, y los cables cuentan ida y vuelta).
export function cortocircuitoEmpalme({ Ik = 5, U = 380, tri = true, c = 1.05, tramos = [], rho = 0.018 } = {}) {
  const k = tri ? SQRT3 : 1;
  const ida = tri ? 1 : 2;
  const Zup = Ik > 0 ? (c * U) / (k * Ik * 1e3) * 1e3 : 0; // mΩ
  let R = 0; let X = Zup;
  const IkDe = (r, x) => { const z = Math.hypot(r, x); return z > 0 ? (c * U) / (k * z) : null; };
  const puntos = [{ nombre: 'Empalme', R, X, Z: Zup, Ik: IkDe(R, X) }];
  const cables = tramos.map((t) => {
    const L = n(t.L); const s = n(t.S); const x = n(t.x, 0.08);
    const Rc = s > 0 ? ida * (rho * L / s) * 1e3 : 0;
    const Xc = ida * x * L;
    R += Rc; X += Xc;
    puntos.push({ nombre: t.nombre || 'Tramo', R, X, Z: Math.hypot(R, X), Ik: IkDe(R, X) });
    return { nombre: t.nombre || 'Tramo', L, S: s, x, R: Rc, X: Xc };
  });
  return { modo: 'empalme', IkEmp: Ik, Zup, U, tri, cables, R, X, Z: Math.hypot(R, X), Ik3: IkDe(R, X), puntos, c };
}

// ---------- Riesgo de arco en cada punto (NFPA 70E, anexo D, como referencia) ----------
// Con la Ik de cada punto, el tiempo de despeje t (s) y 455 mm de distancia de trabajo (tablero de BT).
// Solo para cortocircuito trifásico: las ecuaciones del anexo D son para arcos trifásicos.
export function arcoPuntos(cc, t) {
  if (!cc || !(t > 0) || cc.tri === false) return null;
  const U = cc.modo === 'empalme' ? cc.U : (cc.U2 ?? 400);
  return cc.puntos.filter((q) => q.Ik > 0).map((q) => {
    const a = energiaArco({ V: U, Ibf: q.Ik, t, D: 455, caja: true });
    return { nombre: q.nombre, Ik: q.Ik, E: a.E, AFB: a.AFB, rating: eppPorEnergia(a.E).ratingMin, nivel: eppPorEnergia(a.E).nivel, U, t };
  });
}

// ---------- Bandeja portaconductores (RIC N°04, 7.10.19, y 7.7.9 en las livianas: hasta 40 % de la sección) ----------
export function bandeja({ ancho, alto, cables = [] }) {
  const filas = cables.map((c) => {
    const D = n(c.D); const cant = n(c.n, 1);
    const a = Math.PI * (D / 2) ** 2;
    return { nombre: c.nombre || '', D, cant, area: a, total: a * cant };
  });
  const ocupada = filas.reduce((s, f) => s + f.total, 0);
  const util = n(ancho) * n(alto);
  const pct = util > 0 ? (ocupada / util) * 100 : null;
  return { filas, ocupada, util, limite: util * 0.4, pct, cumple: pct != null && pct <= 40 };
}

// ---------- Puesta a tierra ----------
// Schlumberger: ρa = π·n·(n+1)·a·R
export function schlumberger(filas = []) {
  return filas.map((f) => {
    const nn = n(f.n); const a = n(f.a, 1); const R = n(f.R);
    return { n: nn, a, R, L: nn * a + a / 2, rho: Math.PI * nn * (nn + 1) * a * R };
  }).filter((f) => f.n > 0 && f.R > 0);
}

// Filas de medición de resistividad en el formato Schlumberger (n, a, R). Con Wenner, n = 1.
export const medicionesDe = (t = {}) => (t.metodo === 'wenner' ? (t.med || []).map((f) => ({ ...f, n: '1' })) : (t.med || []));

// Burgsdorf-Yakobs: resistividad equivalente de un terreno de varias capas para una malla de superficie S (m²)
// enterrada a he (m). capas: [{E (espesor, m), rho (Ω·m)}]; la última capa es de espesor infinito.
export function burgsdorfYakobs({ S, he, capas = [] }) {
  const r = Math.sqrt(S / Math.PI);
  const r0 = Math.sqrt(Math.max(0, r * r - he * he));
  const q = Math.sqrt(2 * r * (r + he));
  let h = 0;
  const filas = capas.map((c, i) => {
    const ultima = i === capas.length - 1;
    const E = ultima ? Infinity : n(c.E);
    const rho = n(c.rho, Infinity);
    let V = 0; let F = 1;
    if (!ultima) {
      h += E;
      const A = q * q + h * h + r0 * r0;
      V = Math.sqrt(0.5 * (A - Math.sqrt(Math.max(0, A * A - 4 * q * q * r0 * r0))));
      F = Math.sqrt(Math.max(0, 1 - (V / r0) ** 2));
    }
    return { E, h: ultima ? Infinity : h, rho, V, F };
  });
  let den = 0; let Fant = 0;
  for (const f of filas) {
    if (Number.isFinite(f.rho) && f.rho > 0) den += (f.F - Fant) / f.rho;
    Fant = f.F;
  }
  const Fn = filas.length ? filas[filas.length - 1].F : 0;
  const rhoEq = den > 0 ? Fn / den : null;
  return { r, r0, q, filas, rhoEq, valido: r > he };
}

// Onderdonk: S (mm²) = K·I·√t / 1973, K = 1 / √(log10((Tm − Ta)/(234 + Ta) + 1) / 33)
export const UNIONES = {
  exotermica: { nombre: 'Soldadura exotérmica (1083 °C)', Tm: 1083 },
  bronce: { nombre: 'Soldada con bronce (450 °C)', Tm: 450 },
  apernada: { nombre: 'Apernada o prensada (250 °C)', Tm: 250 },
};
export function onderdonk({ I, t = 0.5, union = 'exotermica', Ta = 40 }) {
  const Tm = UNIONES[union]?.Tm ?? 1083;
  const K = 1 / Math.sqrt(Math.log10((Tm - Ta) / (234 + Ta) + 1) / 33);
  const Smin = (K * I * Math.sqrt(t)) / 1973;
  const Sfinal = Math.max(Smin, 25); // RIC N°06, 8.7: mínimo 25 mm² para conductores de electrodos desnudos
  return { K, Smin, Sfinal, Snorm: SECCIONES.find((s) => s >= Sfinal - 1e-9) ?? null, Tm };
}

// Largo total de una malla A × B con retícula de separación s
export function largoMalla({ A, B, s }) {
  if (!(A > 0 && B > 0 && s > 0)) return 0;
  const nA = Math.floor(B / s + 1e-9) + 1; // conductores paralelos al lado A
  const nB = Math.floor(A / s + 1e-9) + 1;
  return nA * A + nB * B;
}

// Schwarz: R = ρ/(π·L)·(ln(2L/√(he·d)) + K1·L/√S − K2)
export function schwarz({ rho, A, B, he, Sc, L, nB = 0, Lr = 0, dB = 0 }) {
  const largo = Math.max(A, B); const corto = Math.min(A, B);
  const S = A * B;
  const d = Math.sqrt((4 * Sc) / Math.PI) / 1000;
  const rel = corto > 0 ? largo / corto : 1;
  const K1 = 1.43 - (2.3 * he) / Math.sqrt(S) - 0.044 * rel;
  const K2 = 5.5 - (8 * he) / Math.sqrt(S) + (0.15 - he / Math.sqrt(S)) * rel;
  const R1 = (rho / (Math.PI * L)) * (Math.log((2 * L) / Math.sqrt(he * d)) + (K1 * L) / Math.sqrt(S) - K2);
  if (!(nB > 0 && Lr > 0)) return { d, K1, K2, S, R: R1, R1 };
  // Malla con barras verticales (Schwarz, IEEE Std 80-2013 ec. 53 a 56): R2 de las barras y Rm mutua.
  // b es el radio de la barra (5/8" = 15,9 mm de diámetro por defecto).
  const b = (dB > 0 ? dB : 0.0159) / 2;
  const R2 = (rho / (2 * Math.PI * nB * Lr)) * (Math.log((4 * Lr) / b) - 1 + ((2 * K1 * Lr) / Math.sqrt(S)) * (Math.sqrt(nB) - 1) ** 2);
  const Rm = (rho / (Math.PI * L)) * (Math.log((2 * L) / Lr) + (K1 * L) / Math.sqrt(S) - K2 + 1);
  const R = (R1 * R2 - Rm ** 2) / (R1 + R2 - 2 * Rm);
  return { d, K1, K2, S, R, R1, R2, Rm, nB, Lr, b };
}

// Malla que cumple Rmax: agranda A y B en la misma proporción (misma retícula, profundidad y conductor),
// recalculando la ρ equivalente si viene de capas (Burgsdorf-Yakobs depende del área). Hasta 4 veces cada lado.
export function mallaParaCumplir({ A, B, he = 0.6, s = 1, Sc = 25, rho = null, capas = [], Rmax, nB = 0, Lr = 0 }) {
  if (!(A > 0 && B > 0 && Rmax > 0)) return null;
  for (let k = 1; k <= 4 + 1e-9; k += 0.05) {
    const a = Math.ceil(A * k * 10 - 1e-9) / 10; const b = Math.ceil(B * k * 10 - 1e-9) / 10;
    const r = rho > 0 ? rho : capas.length ? burgsdorfYakobs({ S: a * b, he, capas })?.rhoEq : null;
    if (!(r > 0)) return null;
    const L = largoMalla({ A: a, B: b, s });
    const R = schwarz({ rho: r, A: a, B: b, he, Sc, L, nB, Lr }).R;
    if (R <= Rmax) return { A: a, B: b, L, R, rho: r };
  }
  return null;
}

// Electrodos simples, RIC N°06 tabla 6.4
export const ELECTRODOS = {
  malla: 'Malla (Schwarz)',
  pica: 'Barra vertical (R = ρ / L)',
  placa: 'Placa enterrada (R = 0,8 · ρ / P)',
  horizontal: 'Conductor horizontal (R = 2 · ρ / L)',
};
export function resistenciaElectrodoSimple({ tipo, rho, L, P }) {
  if (tipo === 'pica') return L > 0 ? rho / L : null;
  if (tipo === 'placa') return P > 0 ? (0.8 * rho) / P : null;
  if (tipo === 'horizontal') return L > 0 ? (2 * rho) / L : null;
  return null;
}

export function tierra(t = {}, IkA = null) {
  const electrodo = t.electrodo || 'malla';
  const malla = electrodo === 'malla';
  // Wenner (a, R) es el arreglo Schlumberger con n = 1: L = 1,5a, l = a/2 y ρa = 2π · a · R
  const med = schlumberger(medicionesDe(t));
  const A = n(t.A); const B = n(t.B); const he = n(t.he, 0.6); const s = n(t.ret, 1);
  const S = A * B;
  const by = malla && S > 0 && (t.capas || []).length ? burgsdorfYakobs({ S, he, capas: t.capas }) : null;
  const rho = n(t.rhoManual) > 0 ? n(t.rhoManual) : by?.rhoEq ?? null;
  // Con subestación propia la corriente que entra a la malla es la falla fase-tierra en MT (la informa la distribuidora).
  // Sin ella, Onderdonk usa la Ik3 de BT como aproximación, pero paso y contacto no se calculan con esa corriente.
  const IfEscrita = n(t.If) > 0 ? n(t.If) * 1000 : null;
  const If = IfEscrita ?? (IkA ? IkA * 1000 : null);
  const ond = malla && If ? onderdonk({ I: If, t: n(t.t, 0.5), union: t.union || 'exotermica' }) : null;
  const Sc = n(t.Sc) > 0 ? n(t.Sc) : ond?.Snorm ?? 25;
  const L = malla ? largoMalla({ A, B, s }) : n(t.Le);
  // Barras verticales en el perímetro de la malla (opcional)
  const nB = malla ? Math.max(0, Math.round(n(t.nB))) : 0; const Lr = nB > 0 ? n(t.Lr, 3) : 0;
  const sw = malla && rho && L > 0 && he > 0 ? schwarz({ rho, A, B, he, Sc, L, nB, Lr }) : null;
  const Rsimple = !malla && rho ? resistenciaElectrodoSimple({ tipo: electrodo, rho, L, P: n(t.Pe) }) : null;
  const R = sw ? sw.R : Rsimple;
  const VS = n(t.VS, 50); const I0 = n(t.I0);
  const criterios = R != null ? [
    t.cond62 && !t.subestacion
      ? { id: 'servicio', texto: 'Tierra de servicio ≤ 80 Ω con neutralización TN-S (RIC N°06, 6.2)', max: 80 }
      : { id: 'servicio', texto: 'Tierra de servicio ≤ 20 Ω (RIC N°06, 6.1)', max: 20 },
    ...(t.subestacion ? [{ id: 'subestacion', texto: 'Con subestación propia ≤ 5 Ω (RIC N°06, 6.7.3)', max: 5 }] : []),
    ...(I0 > 0 ? [{ id: 'proteccion', texto: `Tierra de protección RTP ≤ ${VS} V / ${String(I0).replace('.', ',')} A (RIC N°06, 7.3)`, max: VS / I0 }] : []),
  ].map((c) => ({ ...c, cumple: R <= c.max })) : [];
  // Tensiones de paso y contacto (RIC N°06, anexo 6.1): con subestación propia, malla y corriente de falla
  // Cs usa la resistividad del suelo bajo la gravilla: la capa 1 cuando hay capas (IEEE 80, ec. 27)
  const rho1 = !(n(t.rhoManual) > 0) && (t.capas || []).length > 1 ? n(t.capas[0].rho, 0) : 0;
  // Corriente que entra a la malla: IG = Df · Sf · If (IEEE 80, ec. 63, 64 y 79)
  const ig = IfEscrita ? corrienteMalla({ If: IfEscrita, Sf: n(t.Sf), Df: n(t.Df) >= 1 ? n(t.Df) : decremento({ tf: n(t.t, 0.5), XR: n(t.XR) }) }) : null;
  const pc = malla && t.subestacion && sw && IfEscrita && s > 0 ? pasoContacto({
    rho, rhoCs: rho1 > 0 && Number.isFinite(rho1) ? rho1 : null, rhoS: n(t.rhoS) > 0 ? n(t.rhoS) : null, hs: n(t.hs) > 0 ? n(t.hs) : null, ts: n(t.t, 0.5), peso: 50,
    Lx: A, Ly: B, D: s, h: he, S: Sc, IG: ig.IG, Rg: sw.R, nBarras: nB, Lr, perimetro: true,
  }) : null;
  if (pc) pc.ig = ig;
  // El tiempo de exposición a la falla nunca puede ser superior a 0,5 s (RIC N°06, 8.8)
  const tFalla = malla ? n(t.t, 0.5) : null;
  return { electrodo, med, by, rho, If, IfEscrita: IfEscrita != null, ond, tFalla, tExcede: tFalla > 0.5, Sc, L, nB, Lr, sw, R, criterios, pc, faltaIfMT: !!(malla && t.subestacion && !IfEscrita) };
}

// ---------- Ejemplo: taller metalmecánico ----------
let sec = 0;
const uid = () => `e${(++sec).toString(36)}`;
const circ = (nombre, centros, W, fp, eta = 1, fases = 1, cant = 1) => ({ id: uid(), nombre, cant: String(cant), centros: String(centros), W: String(W), fp: String(fp), eta: String(eta), fases: String(fases), L: '', S: '' });
export function ejemploTaller() {
  sec = 0;
  const TG = 'tg'; const A1 = 'tda1';
  return {
    tipo: 'industrial',
    sistemas: {},
    desc: {
      finalidad: 'Instalación eléctrica de un taller metalmecánico: máquinas herramientas, soldadura, alumbrado y enchufes.',
      funcionamiento: 'La energía llega desde la red de media tensión a un transformador de 630 kVA y por un alimentador subterráneo al tablero general (T.G.). Desde el T.G. salen el tablero de fuerza (T.D.F.), que alimenta las máquinas, y los tableros de alumbrado y enchufes (T.D.A.1, T.D.A.2 y T.D.A.3, y el T.D.C. de climatización desde el T.D.A.1). El taller trabaja en turno de día.',
      comuna: 'Ejemplo, Región Metropolitana', coordenadas: '19H 346512 E, 6297402 N (WGS84)',
    },
    suministro: { distribuidora: 'Distribuidora de ejemplo', empalme: 'MT con transformador propio de 630 kVA', cliente: '', kW: '', esquema: 'TN-S' },
    distancias: { trabajo: 'si', mando: 'si', gas: 'na', subt: 'si', cruce: 'si', bandeja: 'si' },
    iluminacion: [
      { id: uid(), nombre: 'Nave de máquinas', recinto: 'ind-soldadura', a: '30', b: '15', h: '6', flujo: '20000', potencia: '150', Em: '' },
      { id: uid(), nombre: 'Oficina', recinto: 'ofi-escritura', a: '5', b: '4', h: '2.6', flujo: '4000', potencia: '36', Em: '' },
    ],
    datos: { ...DATOS_DEFECTO },
    tableros: [
      { id: TG, nombre: 'T.G.', desde: '', fases: '3', fd: '1', L: '32', metodo: 'D1', tipo: '90', temp: '20', fa: '1', fs: '1', serie: 'mm2', pdc: '25', circuitos: [] },
      { id: A1, nombre: 'T.D.A.1', desde: TG, fases: '3', fd: '0.9', L: '9', metodo: 'E', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', pdc: '10', circuitos: [
        circ('Iluminación focos LED', 4, 400, 0.9, 1, 1, 3),
        circ('Iluminación equipos LED 2x18', 12, 36, 0.5),
        circ('Iluminación equipos y estancos', 28, 36, 0.875),
        circ('Iluminación equipos LED 2x18', 6, 36, 0.5),
        circ('Enchufes 10/16 A', 1, 250, 0.95, 1, 1, 6),
        circ('Enchufes', 3, 250, 0.95),
        circ('Enchufes', 4, 250, 0.95),
      ] },
      { id: 'tdc', nombre: 'T.D.C.', desde: A1, fases: '3', fd: '0.9', L: '1', metodo: 'E', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', pdc: '6', circuitos: [
        circ('Enchufes 10/16 A', 3, 250, 0.95, 1, 1, 2),
        circ('Aire acondicionado', 1, 2300, 0.87, 1, 1, 3),
      ] },
      { id: 'tdf', nombre: 'T.D.F.', desde: TG, fases: '3', fd: '0.9', L: '13', metodo: 'E', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', pdc: '25', circuitos: [
        circ('Torno', 1, 7500, 0.85, 0.88, 3, 2),
        circ('Fresadora', 1, 7500, 0.86, 0.9, 3),
        circ('Fresadora', 1, 3000, 0.83, 0.79, 3),
        circ('Prensa', 1, 3000, 0.85, 0.9, 3),
        circ('Prensa', 1, 3000, 0.83, 0.83, 3),
        circ('Rectificadora', 1, 9000, 0.89, 0.86, 3),
        circ('Rectificadora', 1, 7500, 0.85, 0.88, 3),
        circ('Cizalla', 1, 11000, 0.85, 0.9, 3),
        circ('Dobladora', 1, 5500, 0.85, 0.86, 3),
        circ('Punzonadora', 1, 8500, 0.85, 0.88, 3),
        circ('Sierra tronzadora', 1, 2400, 0.87, 0.84, 1),
        circ('Máquina de soldar', 1, 4700, 0.84, 0.79, 1),
        circ('Máquina de soldar', 1, 4800, 0.84, 0.84, 3),
        circ('Enchufe fuerza', 1, 840, 0.85, 0.71, 1),
        circ('Enchufe fuerza', 1, 750, 0.77, 0.75, 1),
        circ('Enchufe fuerza', 1, 1200, 0.83, 0.75, 1),
        circ('Enchufe fuerza', 1, 1490, 0.83, 0.75, 1),
        circ('Enchufe fuerza', 1, 746, 0.77, 0.75, 1),
      ] },
      { id: 'tda2', nombre: 'T.D.A.2', desde: TG, fases: '3', fd: '0.9', L: '50', metodo: 'E', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', pdc: '6', circuitos: [
        circ('Iluminación equipos LED 2x18', 12, 36, 0.5),
        circ('Iluminación equipos LED 2x18', 21, 36, 0.5),
        circ('Iluminación equipos y estancos', 19, 36, 0.82),
        circ('Enchufes', 5, 250, 0.95),
        circ('Enchufes', 8, 250, 0.95),
        circ('Enchufes', 9, 250, 0.95),
        circ('Enchufes', 2, 250, 0.95),
        circ('Enchufes de emergencia', 20, 90, 0.95),
      ] },
      { id: 'tda3', nombre: 'T.D.A.3', desde: TG, fases: '3', fd: '0.9', L: '12', metodo: 'B2', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', pdc: '6', circuitos: [
        circ('Proyectores LED', 7, 200, 0.95, 1, 1, 2),
        circ('Proyectores LED', 6, 200, 0.95),
      ] },
    ],
    cc: { modo: 'transformador', Ured: '6.6', Ikred: '16', Str: '630', ucc: '4', Pcu: '7600', U2: '400', c: '1.05', tramos: [
      { id: uid(), nombre: 'Red a empalme', L: '50', S: '35', x: '0.1' },
      { id: uid(), nombre: 'Empalme a T.G.', L: '32', S: '120', x: '0.08' }, // la misma sección que el alimentador del T.G.
    ] },
    bandeja: { ancho: '300', alto: '100', cables: [
      { id: uid(), nombre: 'H07Z1-K 2,5 mm²', D: '4', n: '30' },
      { id: uid(), nombre: 'H07Z1-K 4 mm²', D: '4.5', n: '12' },
      { id: uid(), nombre: 'H07Z1-K 6 mm²', D: '5', n: '12' },
      { id: uid(), nombre: 'RZ1-K 2,5 mm²', D: '8.95', n: '10' },
      { id: uid(), nombre: 'RV-K 50 mm²', D: '15.6', n: '5' },
    ] },
    tierra: {
      med: [[0.5, 51.6], [1, 25.8], [1.5, 15.11], [2, 10.01], [3, 5.16], [5, 3.41], [7, 2.02], [10, 1.08], [15, 0.55], [20, 0.35], [25, 0.26], [30, 0.21], [40, 0.16], [50, 0.13]]
        .map(([nn, R]) => ({ id: uid(), n: String(nn), a: '1', R: String(R) })),
      // Capas ajustadas a estas mismas mediciones con el módulo SEV (3 capas, error RMS 7,5 %)
      capas: [{ id: uid(), E: '1', rho: '119' }, { id: uid(), E: '17.7', rho: '423' }, { id: uid(), E: '', rho: '∞' }],
      electrodo: 'malla', subestacion: false, Le: '', Pe: '',
      A: '10', B: '10', he: '1', ret: '1', Sc: '26.7', union: 'exotermica', t: '0.5', If: '', VS: '50', I0: '', rhoManual: '',
      metodo: 'schlumberger', fechaMed: '', instrumento: '',
      // Lecturas de ejemplo del método de caída de potencial (C a 85 m, 6 veces la diagonal de 14,1 m)
      rptC: '85', rptD: '14.1', rptFecha: '', rpt: [[10, 8.1], [20, 11.6], [30, 12.9], [40, 13.4], [45, 13.6], [50, 13.7], [55, 13.8], [60, 14.1], [70, 15.9], [80, 21.5]]
        .map(([d, R]) => ({ id: uid(), d: String(d), R: String(R) })),
      ubicacion: 'Patio norte, junto a la sala del transformador', registro: 'Una cámara de registro de 30 × 30 cm en la esquina noreste', conexion: 'MT/BT', interconexion: 'Única puesta a tierra del recinto; se une a la del transformador en la barra equipotencial del T.G.',
    },
    canalizaciones: [
      { id: uid(), nombre: 'Alimentador 1: empalme a T.G.', conductor: 'RV-K 4 × 53,5 mm²', ducto: 'Tubería 110 mm SCH', largo: '32', tipo: 'Subterránea' },
      { id: uid(), nombre: 'Alimentador 2: T.G. a T.D.A.1 y T.D.C.', conductor: 'RV-K 6 mm²', ducto: 'Bandeja 300 × 100 mm', largo: '9', tipo: 'Bandeja' },
      { id: uid(), nombre: 'Alimentador 3: T.G. a T.D.F.', conductor: 'RV-K 50 mm²', ducto: 'Bandeja 300 × 100 mm', largo: '13', tipo: 'Bandeja' },
      { id: uid(), nombre: 'Alimentador 4: T.G. a T.D.A.2', conductor: 'RV-K 4 mm²', ducto: 'Bandeja 300 × 100 mm', largo: '50', tipo: 'Bandeja' },
      { id: uid(), nombre: 'Alimentador 5: T.G. a T.D.A.3', conductor: 'RV-K 4 mm²', ducto: 'EMT 25 mm', largo: '12', tipo: 'A la vista' },
    ],
  };
}

export function memoriaVacia() {
  return {
    datos: { ...DATOS_DEFECTO },
    tableros: [{ id: 'tg', nombre: 'T.G.', desde: '', fases: '3', fd: '1', L: '', metodo: 'B1', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', circuitos: [] }],
    cc: { modo: 'transformador', Ured: '12', Ikred: '10', Str: '', ucc: '4', Pcu: '', U2: '400', c: '1.05', IkEmp: '', fases: '3', tramos: [] },
    bandeja: { ancho: '', alto: '', cables: [] },
    canalizaciones: [],
    tierra: { electrodo: 'malla', subestacion: false, Le: '', Pe: '', med: [], capas: [], A: '', B: '', he: '0.6', ret: '', Sc: '', union: 'exotermica', t: '0.5', If: '', VS: '50', I0: '', rhoManual: '' },
  };
}

// Cálculo completo
export function calcularMemoria(m = {}) {
  const tab = calcularTableros(m);
  const ccIn = m.cc || {};
  let cc = null;
  if (ccIn.modo === 'empalme') {
    const tri = String(ccIn.fases ?? '3') !== '1';
    cc = n(ccIn.IkEmp) > 0 ? cortocircuitoEmpalme({ Ik: n(ccIn.IkEmp), U: tri ? tab.datos.V : tab.datos.Vf, tri, c: n(ccIn.c, 1.05), tramos: ccIn.tramos || [] }) : null;
  } else if (n(ccIn.Str) > 0) {
    cc = cortocircuito({
      Ured: n(ccIn.Ured, 12), Ikred: n(ccIn.Ikred, 10), Str: n(ccIn.Str), ucc: n(ccIn.ucc, 4), Pcu: n(ccIn.Pcu),
      U2: n(ccIn.U2, 400), c: n(ccIn.c, 1.05), tramos: ccIn.tramos || [],
    });
  }
  const bd = m.bandeja && n(m.bandeja.ancho) > 0 ? bandeja(m.bandeja) : null;
  const ti = tierra(m.tierra || {}, cc?.Ik3 ?? null);
  const arco = cc ? arcoPuntos(cc, n(ccIn.tArco)) : null;
  return { tab, cc, bd, ti, arco };
}

// ---------- Desde "Nueva instalación" ----------
// Tipo de la memoria (TIPOS de memoria-ric.js) que corresponde a cada tipo de Nueva instalación. Un ambiente explosivo
// manda siempre; edificio o conjunto habitacional, salvo que sea un local de reunión o asistencial.
const TIPO_MEMORIA = {
  vivienda: 'vivienda', comercio: 'comercio', oficina: 'comercio', reunion: 'reunion', salud: 'asistencial', hotel: 'hotel',
  bodega: 'bodega', industrial: 'industrial', carro: 'provisorio', feria: 'provisorio', evento: 'provisorio', faena: 'faena',
};
export function tipoMemoria(tipoInstalacion, { edificio = false, explosivo = false } = {}) {
  const t = TIPO_MEMORIA[tipoInstalacion] || null;
  if (explosivo) return 'explosivo';
  return edificio && !['reunion', 'asistencial'].includes(t) ? 'edificio' : t;
}

// p: parámetros, r: resultado de calcularInstalacion, est: estimación del plano (o null).
// nombres: { tipo: nombre del tipo de instalación, canal: nombres de las canalizaciones }.
const txt = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');
export function memoriaDesdeInstalacion(p, r, est = null, nombres = {}) {
  const tri = p.sistema === 'tri';
  const canal = nombres.canal || {};
  const canalPrincipal = p.canalizaciones?.[0] || 'embutido';
  const canalAlim = p.canalAlimentador || canalPrincipal;
  const { tipo: tipoAlim, metodo } = r.cableAlim;
  const porId = new Map((est?.lista || []).map((x) => [x.id, x]));
  const hayMotor = (p.equipos || []).some((e) => e.motor);
  const fd = r.Ptotal > 0 ? (r.kWdem * 1000) / r.Ptotal : 1;
  const nombreCirc = (c) => {
    // Si el circuito mezcla centros, enchufes o equipos, se dice qué lleva de cada recinto
    const mixto = new Set(c.partes.map((x) => x.clase).filter(Boolean)).size > 1;
    const partes = [...new Set(c.partes.map((x) => (mixto ? textoParte(x) : x.nombre)))].join(', ');
    return `${c.id} ${c.nombre ? `${c.nombre} (${c.tipo.toLowerCase()})` : c.tipo}${partes ? `: ${partes}` : ''}`;
  };
  const circuitos = r.circuitos.map((c) => {
    const pl = porId.get(c.id);
    const motor = (c.tipo === 'Equipo dedicado' || c.tipo === 'Equipos') && c.curva === 'D';
    return {
      id: `i${c.id}`, nombre: nombreCirc(c), cant: '1', centros: '1', W: String(Math.round(c.W)), fp: motor ? '0.85' : '1', eta: '1', fases: '1',
      L: String(pl?.masLejano || p.largoCircuito || 15), S: c.S != null ? String(c.S) : '',
      // El mismo automático: el sugerido de la memoria sale solo de la corriente y puede quedar bajo los 16 A que el
      // RIC N°10 (5.2 d y e) pide en los circuitos de cocina, lavadero y horno de una vivienda
      In: c.In ? String(c.In) : '', curva: c.curva || '',
      // El mismo diferencial de Nueva instalación (sensibilidad, grupo y tipo), para que la memoria no los vuelva a juntar
      // de a 3 con 30 mA: en colegios cada circuito de enchufes lleva el suyo (RIC N°11, 4.3.5) y a la intemperie los de
      // aparatos portátiles van con 10 mA (5.6.1). Tipo: RIC N°05, 7.8.3, y RIC N°11, 17.4.2.5
      ...(c.dif ? { dif: String(c.dif.sens), difG: String(c.dif.n), difTipo: c.dif.tipoDif || '' } : {}),
    };
  });
  const al = r.alimentador;
  const canalizaciones = [];
  if (al?.Smm) {
    canalizaciones.push({
      id: 'ial', nombre: 'Alimentador: empalme a T.G.',
      conductor: `${al.conductor || ''} ${al.SnMm && al.SnMm !== al.Smm ? `3 × ${txt(al.Smm)} mm² + N ${txt(al.SnMm)} mm²` : `${tri ? '4' : '2'} × ${txt(al.Smm)} mm²`} + T ${txt(al.SpeMm ?? al.Smm)} mm²`.trim(),
      ducto: al.ducto?.d ? `Ø ${al.ducto.d} mm` : '', largo: p.largoAlimentador ? String(p.largoAlimentador) : '', tipo: canal[canalAlim] || canalAlim,
    });
  }
  for (const c of r.circuitos) {
    const pl = porId.get(c.id);
    const tipo = pl ? [pl.porTipo?.embutido ? `embutida ${Math.ceil(pl.porTipo.embutido)} m` : '', pl.porTipo?.vista ? `sobrepuesta ${Math.ceil(pl.porTipo.vista)} m` : ''].filter(Boolean).join(', ') : (canal[canalPrincipal] || canalPrincipal);
    canalizaciones.push({
      id: `k${c.id}`, nombre: nombreCirc(c), conductor: `${c.conductor || ''} 3 × ${txt(c.S)} mm²`.trim(),
      ducto: c.ducto?.d ? `Ø ${c.ducto.d} mm` : '', largo: pl ? String(pl.canal) : '', tipo,
    });
  }
  return {
    info: { proyecto: nombres.tipo ? `Nueva instalación: ${nombres.tipo}` : 'Nueva instalación', cliente: '', direccion: '', autor: '' },
    origen: 'instalacion', tipoInstalacion: p.tipo || '', tipo: tipoMemoria(p.tipo, p) || 'vivienda', _tipoRev: true,
    exigencias: { reunion: !!nombres.reunion, edificio: !!p.edificio, explosivo: !!p.explosivo, mt: !!p.mt },
    datos: { ...DATOS_DEFECTO, fpObj: '0.93', banco: p.bancoKvar > 0 && tri },
    tableros: [{
      id: 'tg', nombre: 'T.G.', desde: '', fases: tri ? '3' : '1', fd: String(Math.round(fd * 1000) / 1000),
      kc: hayMotor ? '1.25' : '1', Id: r.InGeneral ? String(r.InGeneral) : '',
      L: p.largoAlimentador ? String(p.largoAlimentador) : '', metodo, tipo: String(tipoAlim), Smin: al?.Smm ? String(al.Smm) : '', temp: String(metodo === 'D1' ? 20 : p.temp || 30), fa: '1', fs: '1', serie: 'mm2',
      // En un cable multiconductor de provisorios el neutro ya viene considerado en la sección (instalacion.js)
      neutro: al?.SnMm && al.SnMm !== al.Smm ? '' : 'igual',
      // Los circuitos se calculan con conductores de 70 °C en su propia canalización
      tipoC: '70', metodoC: r.metodoCirc,
      nota: `Factor de demanda equivalente: tabla 3.1 del RIC N°03 sobre alumbrado y enchufes (${txt(r.demanda.factorGlobal, 3)}), equipos al 100 %. Protección general de Nueva instalación${tri ? ', dimensionada por la fase más cargada' : ''}.`,
      circuitos,
    }],
    cc: { modo: 'empalme', fases: tri ? '3' : '1', IkEmp: '', c: '1.05', Ured: '12', Ikred: '10', Str: '', ucc: '4', Pcu: '', U2: '400',
      tramos: al?.Smm ? [{ id: 'ccal', nombre: 'Alimentador (empalme a T.G.)', L: String(p.largoAlimentador || ''), S: String(al.Smm), x: '0.08' }] : [] },
    bandeja: { ancho: '', alto: '', cables: [] },
    canalizaciones,
    tierra: { electrodo: 'pica', subestacion: false, Le: '1.5', Pe: '', med: [], capas: [], A: '', B: '', he: '0.6', ret: '', Sc: '', union: 'exotermica', t: '0.5', If: '', VS: '50', I0: '0.03', rhoManual: '' },
  };
}

// ---------- RIC N°18: cuándo se exige memoria explicativa ----------
// 6.2.1: sobre 10 kW; edificios y conjuntos habitacionales; locales de reunión de personas o ambientes
// explosivos; empalme en media tensión. 6.4.1: con memoria, también informe de imágenes.
// 6.2.3.2.8: sobre 20 kW o en media tensión, además selectividad, iluminación y diseño de la puesta a tierra.
export function exigenciasRIC18({ kW = 0, reunion = false, edificio = false, explosivo = false, mt = false } = {}) {
  const motivos = [];
  if (kW > 10) motivos.push({ ref: '6.2.1.1', texto: `Potencia de ${txt(kW, 1)} kW, sobre 10 kW` });
  if (edificio) motivos.push({ ref: '6.2.1.2', texto: 'Edificio o conjunto habitacional, cualquiera sea la potencia' });
  if (reunion) motivos.push({ ref: '6.2.1.3', texto: 'Local de reunión de personas, cualquiera sea la potencia' });
  if (explosivo) motivos.push({ ref: '6.2.1.3', texto: 'Ambiente explosivo, cualquiera sea la potencia' });
  if (mt) motivos.push({ ref: '6.2.1.4', texto: 'Empalme en media tensión, cualquiera sea la potencia' });
  const memoria = motivos.length > 0;
  return { kW, memoria, motivos, imagenes: memoria, adicionales: kW > 20 || mt };
}
