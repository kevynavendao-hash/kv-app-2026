// Árbol de tableros: empalme → tablero general → subtableros → circuitos. Calcula en cada punto la
// demanda, la corriente del tramo, la caída de tensión del tramo y acumulada desde el empalme
// (RIC N°03: alimentadores hasta 3 %, punto final hasta 5 %) y el cortocircuito máximo. Funciones puras.
import { caidaTension, SECCIONES_MM2, RHO_CAIDA_CU, RHO_CAIDA_AL, seccionProteccion } from './calc.js';
import { fuente as fuenteCC, RHO, X_CABLE, PODER_RUPTURA } from './cortocircuito.js';
import { CURVAS, PROTECCIONES } from './data.js';
import { agruparDiferenciales, verificarTablero, verificarInstalacion } from './ric02.js';

// IEC 60909 en baja tensión: c máx 1,05 (corriente máxima, conductor a 20 °C) y c mín 0,95 (corriente mínima,
// conductor caliente) para la falla a tierra al final de cada tramo. Hasta el tablero general la vuelta es por el neutro
// (igual sección) y desde ahí por la tierra de protección mínima (RIC N°06, anexo 6.7: en cobre, sobre 25 mm² es más
// chica que la fase; en otro material, igual a la fase), como define Zs el RIC N°05, 8.7.6.2.
export const C_MAX = 1.05;
export const PODER = PODER_RUPTURA;
export const C_MIN = 0.95;
// Factor de cresta κ de la corriente de choque ip = κ · √2 · Ik (IEC 60909-0, ec. 55)
export const kappa = (R, X) => (X > 0 ? 1.02 + 0.98 * Math.exp((-3 * R) / X) : 1.02);

const SQRT3 = Math.sqrt(3);
export const LIMITE_ALIM = 3; // % acumulado hasta cada tablero
export const LIMITE_FINAL = 5; // % acumulado hasta el final de cada circuito
const RHO_CAIDA = { cu: RHO_CAIDA_CU, al: RHO_CAIDA_AL }; // cobre y aluminio en servicio, los mismos de la calculadora de caída de tensión

export const EJEMPLO_ARBOL = {
  fuente: { modo: 'empalme', tri: true, U: 380, Ik: 10, S: 150, ucc: 4 },
  nodos: [
    { id: 'tg', padre: null, nombre: 'Tablero general', tipo: 'tablero', fases: 'tri', L: 25, S: 16, material: 'cu', fd: 1 },
    { id: 'c1', padre: 'tg', nombre: 'Alumbrado', tipo: 'circuito', fases: 'mono', L: 30, S: 1.5, material: 'cu', kW: 1.2, fp: 1, dif: '30' },
    { id: 'c2', padre: 'tg', nombre: 'Enchufes oficina', tipo: 'circuito', fases: 'mono', L: 25, S: 2.5, material: 'cu', kW: 2.5, fp: 0.95, dif: '30' },
    { id: 'st1', padre: 'tg', nombre: 'Subtablero taller', tipo: 'tablero', fases: 'tri', L: 40, S: 6, material: 'cu', fd: 0.8 },
    { id: 'c3', padre: 'st1', nombre: 'Motor compresor', tipo: 'circuito', fases: 'tri', L: 15, S: 2.5, material: 'cu', kW: 5.5, fp: 0.85, dif: '30' },
    { id: 'c4', padre: 'st1', nombre: 'Enchufes taller', tipo: 'circuito', fases: 'mono', L: 20, S: 2.5, material: 'cu', kW: 3, fp: 0.95, dif: '30' },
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
    // Bucle de falla con el conductor caliente (corriente mínima al final del tramo)
    const RcMin = L > 0 && sec > 0 ? (RHO[mat].min * L / sec) * 1000 : 0;
    const vuelta = n.padre && mat === 'cu' && sec > 0 ? sec / seccionProteccion(sec) : 1;
    const Z = { R: Zcc.R + Rc, X: Zcc.X + Xc, Rb: Zcc.Rb + 2 * Rc, Xb: Zcc.Xb + 2 * Xc, Rm: Zcc.Rm + (1 + vuelta) * RcMin, Xm: Zcc.Xm + 2 * Xc };
    let Ik = null; let ip = null; let IkMin = null;
    if (src) {
      const [R3, X3] = trifasico ? [Z.R, Z.X] : [Z.Rb, Z.Xb];
      Ik = trifasico ? (C_MAX * U) / (SQRT3 * Math.hypot(R3, X3)) : (C_MAX * U0) / Math.hypot(R3, X3); // kA
      ip = kappa(R3, X3) * Math.SQRT2 * Ik;
      IkMin = (C_MIN * U0) / Math.hypot(Z.Rm, Z.Xm);
    }
    // Protección al inicio del tramo (en la barra del padre): poder de corte y disparo magnético con la Ik mínima
    const In = Number(n.In) > 0 ? Number(n.In) : null;
    const curva = CURVAS[n.curva] ? n.curva : 'C';
    const disparo = In ? CURVAS[curva].max * In : null; // A
    const IkPadre = Zcc.Ik ?? null;
    const icuProt = Number(n.icu) > 0 ? Number(n.icu) : null;
    res[n.id] = {
      id: n.id, prof, P, Q, S, fp, I, V, caida, total, acum, limite, ok: total <= limite + 1e-9, Ik, tri: trifasico, mat,
      icu: Ik != null ? PODER_RUPTURA.find((x) => x >= Ik) ?? null : null,
      ip, IkMin, RX: src ? (trifasico ? Z.R / Z.X : Z.Rb / Z.Xb) : null,
      prot: In ? { In, curva, disparo, magneticoOk: IkMin != null ? IkMin * 1000 >= disparo : null, icu: icuProt, IkPadre,
        corteOk: icuProt != null && IkPadre != null ? icuProt >= IkPadre - 1e-9 : null, sobrecargaOk: I <= In + 1e-9 } : null,
    };
    Z.Ik = Ik;
    for (const h of hijos(nodos, n.id)) recorrer(h, prof + 1, total, Z);
  }
  const Z0 = src ? { R: src.R, X: src.X, Rb: src.R, Xb: src.X, Rm: src.R, Xm: src.X, Ik: null } : { R: 0, X: 0, Rb: 0, Xb: 0, Rm: 0, Xm: 0, Ik: null };
  for (const raiz of hijos(nodos, null)) recorrer(raiz, 0, 0, Z0);
  // RIC N°02: diferenciales de cada tablero (6.2.6) y revisión de cada tablero y de la instalación
  const ric02 = {};
  for (const t of nodos.filter((x) => x.tipo === 'tablero' && res[x.id])) {
    const hs = hijos(nodos, t.id);
    let prev = null;
    const circs = [];
    for (const h of hs) {
      if (h.tipo !== 'circuito') { prev = null; continue; }
      const sens = Number(h.dif) > 0 ? Number(h.dif) : null;
      const In = Number(h.In) > 0 ? Number(h.In) : (PROTECCIONES.find((x) => x >= Math.max(10, res[h.id]?.I || 0) - 1e-9) ?? null);
      const grupo = sens ? (h.difCon && prev ? prev : h.id) : '';
      circs.push({ key: h.id, In, n: 1, tri: res[h.id]?.tri, sens, grupo, difIn: h.difIn, difTM: h.difTM });
      prev = sens ? grupo : null;
    }
    const difs = agruparDiferenciales(circs, { InArriba: Number(t.In) > 0 ? Number(t.In) : null });
    difs.forEach((g, i) => { g.nombre = String(i + 1); for (const k of g.keys) res[k].uni = { difG: `${t.id}-${g.n}`, difIn: g.In, difOk: g.ok, difPolos: g.polos, difTM: g.tm, difN: g.nCirc }; });
    const nCirc = hs.filter((h) => h.tipo === 'circuito').length;
    res[t.id].uni = { pilotos: nCirc > 3 || hs.some((h) => h.tipo === 'tablero'), instrumentos: Number(t.In) >= 100 };
    ric02[t.id] = verificarTablero({ nombre: t.nombre, In: t.In, tri: res[t.id].tri, nCirc, hijos: hs.filter((h) => h.tipo === 'tablero').length,
      circuitos: hs.filter((h) => h.tipo === 'circuito').map((h) => ({ nombre: h.nombre, tri: res[h.id]?.tri, n: 1, sens: Number(h.dif) > 0 ? Number(h.dif) : null })), difs, S: t.S });
  }
  const ric02Inst = verificarInstalacion(nodos.filter((x) => x.tipo === 'tablero').map((t) => ({ id: t.id, nombre: t.nombre, desde: t.padre || '', L: t.L,
    nCirc: hijos(nodos, t.id).filter((h) => h.tipo === 'circuito').length })));
  const lista = Object.values(res);
  const peor = lista.filter((r) => nodos.find((n) => n.id === r.id)?.tipo === 'circuito').sort((a, b) => b.total - a.total)[0] || null;
  // Protecciones con problemas de cortocircuito (sin poder de corte suficiente o sin disparo magnético seguro)
  const protMal = lista.filter((r) => r.prot && (r.prot.corteOk === false || r.prot.magneticoOk === false)).map((r) => r.id);
  return { res, U, U0, src, peor, fallas: lista.filter((r) => !r.ok).map((r) => r.id), protMal, ric02, ric02Inst };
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
// Sube (dir -1) o baja (dir 1) un tablero o circuito entre los que cuelgan del mismo tablero
export function moverNodo(nodos, id, dir) {
  const n = nodos.find((x) => x.id === id); if (!n) return nodos;
  const hs = hijos(nodos, n.padre); const j = hs.indexOf(n) + dir;
  if (j < 0 || j >= hs.length) return nodos;
  const out = [...nodos]; const a = out.indexOf(n); const b = out.indexOf(hs[j]);
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}

// Pone un circuito en el diferencial de otros (grupo difG de calcularArbol): lo ubica justo después del último
// circuito de ese diferencial y lo marca como «comparte el diferencial del circuito anterior». Si el circuito era el
// primero de su propio diferencial, el que lo seguía pasa a encabezar ese diferencial.
export function juntarConDiferencial(nodos, id, difG, res = {}) {
  const n = nodos.find((x) => x.id === id); if (!n || n.tipo !== 'circuito') return nodos;
  const hs = hijos(nodos, n.padre);
  const miembros = hs.filter((x) => x !== n && res[x.id]?.uni?.difG === difG);
  if (!miembros.length) return nodos;
  const sig = hs[hs.indexOf(n) + 1];
  const out = nodos.map((x) => (x === sig && sig.difCon && !n.difCon ? { ...x, difCon: false } : x)).filter((x) => x.id !== id);
  const ult = miembros[miembros.length - 1];
  const nuevo = { ...n, dif: miembros[0].dif, difCon: true };
  out.splice(out.findIndex((x) => x.id === ult.id) + 1, 0, nuevo);
  return out;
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
