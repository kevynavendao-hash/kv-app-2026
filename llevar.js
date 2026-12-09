// Pasar resultados entre secciones: arma los datos de una calculadora con lo calculado en otra
// (memoria de cálculo → balance de fases, grupo electrógeno y RIC N°14; SEV y memoria ↔ paso y contacto). Funciones puras.
import { capasElegidas, rhoEquivalente, sevDesdeMemoria } from './sev.js';
import { tierra as tierraMemoria, memoriaVacia } from './memoria.js';
import { traerComun, mallaComun } from './malla-comun.js';

const coma = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');

// Balance de fases de un tablero trifásico: sus circuitos monofásicos (cada uno de los «cant» iguales) y los
// subtableros monofásicos que alimenta van como cargas en A; lo trifásico se suma aparte en kW.
// t: un tablero de calcularTableros(m).tableros; tab: el resultado completo.
export function balanceDesdeTablero(t, tab) {
  if (!t || String(t.tablero?.fases ?? '3') === '1') return null;
  const cargas = []; let Ptri = 0; let Stri = 0;
  for (const c of t.circ || []) {
    if (c.tri) { Ptri += c.P * c.cant; Stri += c.S * c.cant; continue; }
    if (!(c.I > 0)) continue;
    const nombre = (c.nombre || 'Circuito').replace(/[;\n]+/g, ' ').trim();
    for (let i = 1; i <= c.cant; i++) cargas.push(`${nombre}${c.cant > 1 ? ` (${i} de ${c.cant})` : ''} ${coma(c.I)} A`);
  }
  for (const h of tab?.tableros || []) {
    if (h.desde !== t.id) continue;
    if (String(h.tablero?.fases ?? '3') === '1') { if (h.alim?.In > 0) cargas.push(`${(h.nombre || 'Subtablero').replace(/[;\n]+/g, ' ')} ${coma(h.alim.In)} A`); }
    else { Ptri += h.Pd; Stri += Math.hypot(h.Pd, h.Qd); }
  }
  if (cargas.length < 2) return null;
  return {
    cargas: cargas.join('; '), V: String(tab?.datos?.Vf ?? 220),
    tri: Ptri > 0 ? coma(Ptri / 1000, 2) : '', fp: Ptri > 0 && Stri > 0 ? coma(Ptri / Stri, 2) : '1',
    n: cargas.length,
  };
}

// Tableros trifásicos que tienen algo para repartir entre R, S y T
export const tablerosParaBalance = (tab) => (tab?.tableros || []).filter((t) => balanceDesdeTablero(t, tab));

// Grupo electrógeno: la demanda total con su factor de potencia sin banco (el banco no se deja conectado al grupo)
export function grupoDesdeMemoria(tab) {
  if (!(tab?.P > 0)) return null;
  const S = Math.hypot(tab.P, tab.Q || 0);
  return { P: coma(tab.P / 1000, 1), fp: coma(S > 0 ? tab.P / S : 1, 2), V: String(tab.datos?.V ?? 380) };
}

// RIC N°14: la mayor caída acumulada en alimentadores y la mayor de un circuito (del tablero al punto)
export function ric14DesdeMemoria(tab) {
  const ts = tab?.tableros || [];
  if (!ts.length) return null;
  const alim = Math.max(...ts.map((t) => t.pctAcum || 0));
  const ramales = ts.flatMap((t) => (t.circ || []).map((c) => c.caida?.pct).filter((x) => x != null));
  return { dvAlim: coma(alim, 2), ...(ramales.length ? { dvRamal: coma(Math.max(...ramales), 2) } : {}) };
}

// ---------- SEV y memoria → Tensiones de paso y contacto ----------
const num = (x) => { if (x == null || x === '') return null; const t = String(x).trim().replace(',', '.'); if (t === '∞' || /^inf/i.test(t)) return Infinity; const v = parseFloat(t); return Number.isFinite(v) ? v : null; };
const sig = (x, k = 3) => coma(Number(x.toPrecision(k)), 4);
const capaTxt = (c) => (Number.isFinite(c.rho) ? Number(c.rho.toPrecision(4)) : '∞');

// ρ equivalente (Burgsdorf-Yakobs) de unas capas para una malla Lx × Ly enterrada a h. capas: [{ rho, h }], rho puede ser '∞'.
export function rhoParaMalla(capas, { Lx, Ly, h }, fuente = 'del SEV') {
  const A = num(Lx); const B = num(Ly); const he = num(h);
  const lista = (capas || []).map((c) => ({ rho: num(c.rho) ?? Infinity, h: c.h }));
  if (!lista.length) return null;
  if (!(A > 0 && B > 0 && he > 0)) return { falta: true, aviso: 'Escribe el largo, el ancho y la profundidad de la malla: la ρ equivalente se calcula sola con esas medidas.' };
  const eq = rhoEquivalente({ A, B, he, capas: lista });
  if (!eq?.valido || !(eq.rhoEq > 0)) return { falta: true, aviso: `La malla es muy chica para esa profundidad (radio equivalente ${coma(eq?.r ?? 0)} m): agrándala o entiérrala menos para calcular la ρ equivalente.` };
  return {
    rho: sig(eq.rhoEq), eq,
    origen: `ρ equivalente ${fuente} (Burgsdorf-Yakobs, ${lista.length} capa${lista.length > 1 ? 's' : ''}) para una malla de ${coma(A)} × ${coma(B)} m a ${coma(he)} m. Si cambias esas medidas se recalcula.`,
  };
}

// Arma los datos de «Tensiones de paso y contacto» desde el último SEV (o las capas de la memoria) y, si la memoria
// tiene una malla diseñada, también sus medidas, conductor, barras, corriente y capa superficial.
// actual: lo que ya está escrito en la calculadora. Devuelve { valores, origen, capas, avisos } o { error }.
export function pasoContactoDesdeSEV(state, actual = {}) {
  const t0 = state?.memoria?.tierra;
  let capas = capasElegidas(state?.sev); let fuente = 'del SEV';
  if (!capas?.length && t0?.capas?.length) { const m = sevDesdeMemoria(t0); if (m.capas?.length) { capas = m.capas; fuente = 'de las capas de la memoria'; } }
  if (!capas?.length) return { error: 'Aún no hay un sondeo con capas. Ingresa al menos 4 lecturas en Sondeo eléctrico vertical (SEV) y vuelve a tocar el botón.' };
  const valores = {}; const origen = {}; const avisos = [];
  const pon = (k, v, o) => { valores[k] = v; if (o) origen[k] = o; };

  // La malla del proyecto (la misma del SEV y la memoria) sobre los datos de la memoria
  const enMemoria = !!(t0 && (t0.electrodo || 'malla') === 'malla');
  const t = { ...(enMemoria ? t0 : {}) };
  mallaComun(state);
  traerComun(state, 'memoria', t);
  const mallaMemo = num(t.A) > 0 && num(t.B) > 0;
  if (mallaMemo) {
    const o = 'Malla del proyecto (la misma del SEV y la memoria).';
    pon('Lx', coma(num(t.A)), o); pon('Ly', coma(num(t.B)), o); pon('h', coma(num(t.he) > 0 ? num(t.he) : 0.6), o);
    if (num(t.ret) > 0) pon('D', coma(num(t.ret)), o);
    const nB = Math.max(0, Math.round(num(t.nB) || 0));
    if (t.nB !== undefined) pon('nB', String(nB), nB > 0 ? o : null);
    if (nB > 0) { pon('Lr', coma(num(t.Lr) > 0 ? num(t.Lr) : 3), o); pon('perim', 'si'); }
    const r = tierraMemoria(t);
    if (num(t.Sc) > 0) pon('S', coma(num(t.Sc)), o);
    else if (enMemoria && r.ond) pon('S', coma(r.Sc), 'Conductor de la memoria (Onderdonk).');
    if (enMemoria) {
      const om = 'De la memoria de cálculo.';
      if (num(t.If) > 0) pon('IG', coma(num(t.If) * 1000, 0), 'Corriente de falla de la memoria.');
      if (num(t.t) > 0) pon('ts', coma(num(t.t)), om);
      for (const k of ['Sf', 'XR', 'Df']) if (num(t[k]) > 0) pon(k, coma(num(t[k])), om);
      if (num(t.rhoS) > 0) { pon('capa', 'si'); pon('rhoS', coma(num(t.rhoS)), om); if (num(t.hs) > 0) pon('hs', coma(num(t.hs)), om); }
    }
    pon('Rg', '');
  }
  // Medidas para la ρ equivalente: las de la memoria, las ya escritas aquí o las del SEV
  let dims = mallaMemo ? { Lx: valores.Lx, Ly: valores.Ly, h: valores.h } : { Lx: actual.Lx, Ly: actual.Ly, h: actual.h };
  const ms = state?.sev?.malla;
  if (!mallaMemo && !(num(dims.Lx) > 0 && num(dims.Ly) > 0) && ms && num(ms.A) > 0 && num(ms.B) > 0) {
    const o = 'Medidas de la malla escritas en el SEV.';
    dims = { Lx: coma(num(ms.A)), Ly: coma(num(ms.B)), h: coma(num(ms.he) > 0 ? num(ms.he) : 0.6) };
    pon('Lx', dims.Lx, o); pon('Ly', dims.Ly, o); pon('h', dims.h, o);
  }
  const guardadas = capasGuardables(capas);
  const eq = rhoParaMalla(guardadas, dims, fuente);
  if (eq.rho) pon('rho', eq.rho, eq.origen); else { pon('rho', ''); avisos.push(eq.aviso); }
  // Suelo bajo la gravilla: la capa 1 (entra en Cs). Con una sola capa el terreno es uniforme.
  if (capas.length > 1 && Number.isFinite(capas[0].rho)) pon('rhoSuelo', sig(capas[0].rho), `Capa 1 ${fuente} (${sig(capas[0].h)} m de espesor): el suelo bajo la gravilla, que entra en Cs.`);
  else pon('rhoSuelo', '');
  return { valores, origen, capas: guardadas, fuente, mallaMemo, avisos };
}

// Capas listas para guardar (∞ como texto, que JSON no guarda Infinity)
export const capasGuardables = (capas) => capas.map((c, i) => ({ rho: capaTxt(c), ...(i < capas.length - 1 ? { h: c.h } : {}) }));

// Al abrir paso y contacto: si su ρ vino del SEV, toma las capas que hoy están elegidas en el SEV y recalcula ρ.
// Devuelve true si cambió algo.
export function refrescarDesdeSEV(state, raw) {
  if (!raw?._sev || !raw._origen?.rho || raw._sev.fuente !== 'del SEV') return false;
  const capas = capasElegidas(state?.sev);
  if (!capas?.length) return false;
  const nuevas = capasGuardables(capas);
  const r = rhoParaMalla(nuevas, raw, 'del SEV');
  const antes = JSON.stringify([raw._sev.capas, raw.rho]);
  raw._sev.capas = nuevas;
  if (r?.rho) { raw.rho = r.rho; raw._origen.rho = r.origen; }
  if (capas.length > 1 && Number.isFinite(capas[0].rho) && raw._origen?.rhoSuelo) raw.rhoSuelo = sig(capas[0].rho);
  return JSON.stringify([raw._sev.capas, raw.rho]) !== antes;
}

// Lleva la malla de «Tensiones de paso y contacto» a la memoria de cálculo (reemplaza su malla).
// v: valores numéricos de la calculadora; capas: las que vinieron del SEV (o null para usar ρ como manual).
export function mallaAMemoria(state, v, capas = null) {
  state.memoria ??= memoriaVacia();
  const t = state.memoria.tierra;
  const txt = (x) => (x > 0 ? String(x) : '');
  t.electrodo = 'malla';
  t.A = txt(v.Lx); t.B = txt(v.Ly); t.he = txt(v.h) || '0.6'; t.ret = txt(v.D); t.Sc = txt(v.S);
  t.nB = v.nB > 0 ? String(Math.round(v.nB)) : ''; t.Lr = v.nB > 0 ? txt(v.Lr) || '3' : '';
  if (v.ts > 0) t.t = String(v.ts);
  if (v.IG > 0) { t.If = String(Number((v.IG / 1000).toPrecision(4))); t.subestacion = true; }
  t.Sf = v.Sf > 0 ? String(v.Sf) : ''; t.XR = v.XR > 0 ? String(v.XR) : ''; t.Df = v.Df > 0 ? String(v.Df) : '';
  if (v.capa !== 'no' && v.rhoS > 0) { t.rhoS = String(v.rhoS); t.hs = txt(v.hs); } else { t.rhoS = ''; t.hs = ''; }
  const id = () => `pc${Math.random().toString(36).slice(2, 8)}`;
  if (capas?.length) {
    t.capas = capas.map((c, i) => ({ id: id(), E: i < capas.length - 1 ? String(Number(Number(c.h).toPrecision(4))) : '', rho: String(c.rho) }));
    t.rhoManual = '';
  } else if (v.rho > 0) t.rhoManual = String(v.rho);
  return t;
}
