// Árbol de tableros: empalme → tablero general → subtableros → circuitos. Calcula en cada punto la
// demanda, la corriente del tramo, la caída de tensión del tramo y acumulada desde el empalme
// (RIC N°03: alimentadores hasta 3 %, punto final hasta 5 %) y el cortocircuito máximo. Funciones puras.
import { caidaTension, SECCIONES_MM2, RHO_CAIDA_CU, RHO_CAIDA_AL } from './calc.js';
import { fuente as fuenteCC, RHO, X_CABLE, PODER_RUPTURA } from './cortocircuito.js';

const SQRT3 = Math.sqrt(3);
export const LIMITE_ALIM = 3; // % acumulado hasta cada tablero
export const LIMITE_FINAL = 5; // % acumulado hasta el final de cada circuito
const RHO_CAIDA = { cu: RHO_CAIDA_CU, al: RHO_CAIDA_AL }; // cobre y aluminio en servicio, los mismos de la calculadora de caída de tensión

export const EJEMPLO_ARBOL = {
  fuente: { modo: 'empalme', tri: true, U: 380, Ik: 10, S: 150, ucc: 4 },
  nodos: [
    { id: 'tg', padre: null, nombre: 'Tablero general', tipo: 'tablero', fases: 'tri', L: 25, S: 16, material: 'cu', fd: 1 },
    { id: 'c1', padre: 'tg', nombre: 'Alumbrado', tipo: 'circuito', fases: 'mono', L: 30, S: 1.5, material: 'cu', kW: 1.2, fp: 1 },
    { id: 'c2', padre: 'tg', nombre: 'Enchufes oficina', tipo: 'circuito', fases: 'mono', L: 25, S: 2.5, material: 'cu', kW: 2.5, fp: 0.95 },
    { id: 'st1', padre: 'tg', nombre: 'Subtablero taller', tipo: 'tablero', fases: 'tri', L: 40, S: 6, material: 'cu', fd: 0.8 },
    { id: 'c3', padre: 'st1', nombre: 'Motor compresor', tipo: 'circuito', fases: 'tri', L: 15, S: 2.5, material: 'cu', kW: 5.5, fp: 0.85 },
    { id: 'c4', padre: 'st1', nombre: 'Enchufes taller', tipo: 'circuito', fases: 'mono', L: 20, S: 2.5, material: 'cu', kW: 3, fp: 0.95 },
  ],
};

export function hijos(nodos, id) { return nodos.filter((n) => n.padre === id); }

export function calcularArbol({ fuente = {}, nodos = [] }) {
  const tri = fuente.tri !== false;
  const U = Number(fuente.U) > 0 ? Number(fuente.U) : tri ? 380 : 220;
  const U0 = tri ? U / SQRT3 : U;
  const src = fuenteCC({ modo: fuente.modo === 'trafo' ? 'trafo' : 'empalme', tri, Ik: Number(fuente.Ik), U, S: Number(fuente.S), ucc: Number(fuente.ucc) || 4 });
  const res = {};
  // Demanda: los circuitos suman su potencia; cada tablero aplica su factor de demanda a lo que cuelga de él
  function demanda(n) {
    if (n.tipo === 'circuito') {
      const P = Math.max(0, Number(n.kW) || 0); const fp = Math.min(1, Math.max(0.1, Number(n.fp) || 1));
      return { P, Q: P * Math.tan(Math.acos(fp)) };
    }
    const fd = Number(n.fd) > 0 ? Math.min(1, Number(n.fd)) : 1;
    const t = hijos(nodos, n.id).map(demanda).reduce((a, d) => ({ P: a.P + d.P, Q: a.Q + d.Q }), { P: 0, Q: 0 });
    return { P: t.P * fd, Q: t.Q * fd };
  }
  function recorrer(n, prof, acum, Zcc) {
    const { P, Q } = demanda(n);
    const S = Math.hypot(P, Q); const fp = S > 0 ? P / S : 1;
    const trifasico = n.fases === 'tri' && tri;
    const V = trifasico ? U : U0;
    const I = S > 0 ? (S * 1000) / (trifasico ? SQRT3 * U : U0) : 0;
    const L = Number(n.L) || 0; const sec = Number(n.S) || 0; const mat = n.material === 'al' ? 'al' : 'cu';
    const caida = L > 0 && sec > 0 && I > 0 ? caidaTension({ sistema: trifasico ? 'tri' : 'mono', V, I, L, S: sec, fp, rho: RHO_CAIDA[mat], X: X_CABLE }).pct : 0;
    const total = acum + caida;
    const limite = n.tipo === 'circuito' ? LIMITE_FINAL : LIMITE_ALIM;
    // Cortocircuito máximo al llegar a este punto: impedancia de fase acumulada (conductor frío)
    const Rc = L > 0 && sec > 0 ? (RHO[mat].max * L / sec) * 1000 : 0; const Xc = X_CABLE * L; // mΩ
    const Z = { R: Zcc.R + Rc, X: Zcc.X + Xc, Rb: Zcc.Rb + 2 * Rc, Xb: Zcc.Xb + 2 * Xc };
    let Ik = null;
    if (src) {
      Ik = trifasico ? (1.05 * U) / (SQRT3 * Math.hypot(Z.R, Z.X)) : (1.05 * U0) / Math.hypot(Z.Rb, Z.Xb); // kA
    }
    res[n.id] = {
      id: n.id, prof, P, Q, S, fp, I, V, caida, total, acum, limite, ok: total <= limite + 1e-9, Ik, tri: trifasico, mat,
      icu: Ik != null ? PODER_RUPTURA.find((x) => x >= Ik) ?? null : null,
    };
    for (const h of hijos(nodos, n.id)) recorrer(h, prof + 1, total, Z);
  }
  const Z0 = src ? { R: src.R, X: src.X, Rb: src.R, Xb: src.X } : { R: 0, X: 0, Rb: 0, Xb: 0 };
  for (const raiz of hijos(nodos, null)) recorrer(raiz, 0, 0, Z0);
  const lista = Object.values(res);
  const peor = lista.filter((r) => nodos.find((n) => n.id === r.id)?.tipo === 'circuito').sort((a, b) => b.total - a.total)[0] || null;
  return { res, U, U0, src, peor, fallas: lista.filter((r) => !r.ok).map((r) => r.id) };
}

// Orden de dibujo: cada nodo seguido de sus hijos
export function ordenArbol(nodos) {
  const out = [];
  (function ir(padre) { for (const n of hijos(nodos, padre)) { out.push(n); ir(n.id); } })(null);
  return out;
}
export function quitarNodo(nodos, id) {
  const fuera = new Set([id]);
  let cambio = true;
  while (cambio) { cambio = false; for (const n of nodos) if (!fuera.has(n.id) && fuera.has(n.padre)) { fuera.add(n.id); cambio = true; } }
  return nodos.filter((n) => !fuera.has(n.id));
}
export function nuevoId(nodos, pref) { let i = 1; while (nodos.some((n) => n.id === `${pref}${i}`)) i++; return `${pref}${i}`; }

// Qué cambiar en un tramo fuera de límite: sección que cumple con lo que ya trae de aguas arriba y largo máximo.
// Si lo de aguas arriba ya pasa el límite, el arreglo está en el padre (arriba: true).
export function arreglarCaida(nodo, x) {
  if (!x || x.ok) return null;
  const disp = x.limite - x.acum; // % que le queda a este tramo
  if (disp <= 1e-9) return { arriba: true, disp };
  const L = Number(nodo.L) || 0; const sec = Number(nodo.S) || 0;
  if (!(L > 0 && sec > 0 && x.I > 0)) return { arriba: false, disp };
  const S = SECCIONES_MM2.find((s) => s > sec && caidaTension({ sistema: x.tri ? 'tri' : 'mono', V: x.V, I: x.I, L, S: s, fp: x.fp, rho: RHO_CAIDA[x.mat], X: X_CABLE }).pct <= disp + 1e-9) ?? null;
  const pctS = S ? caidaTension({ sistema: x.tri ? 'tri' : 'mono', V: x.V, I: x.I, L, S, fp: x.fp, rho: RHO_CAIDA[x.mat], X: X_CABLE }).pct : null;
  return { arriba: false, disp, S, pctS, Lmax: x.caida > 0 ? (L * disp) / x.caida : null };
}
