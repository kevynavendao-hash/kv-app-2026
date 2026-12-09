// Puente entre las calculadoras sueltas y el proyecto (la memoria de cálculo que llena «Proyecto paso a paso»):
// «Traer del proyecto» llena la calculadora con un tablero o circuito ya calculado, y «Agregar al proyecto» lleva
// un circuito nuevo a un tablero (ampliaciones): después el paso a paso marca para revisar lo que cambió aguas
// arriba (alimentador, cortocircuito y protecciones). Funciones puras.
import { calcularMemoria, n } from './memoria.js';
import { ikTableros, selectividadTableros, paraCurvas } from './memoria-ric.js';
import { proteccionesTableros, bucleTableros } from './pasos.js';

const SQRT3 = Math.sqrt(3);
const coma = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');
const punto = (x) => String(x);

export const CALCS_PUENTE = ['caida', 'cortocircuito', 'selectividad'];
export const LLEVA = ['caida'];

// Resultado de la memoria, si el proyecto tiene algo calculado
export function proyecto(state) {
  const m = state?.memoria;
  if (!m?.tableros?.length) return null;
  const r = calcularMemoria(m);
  if (!(r.tab.P > 0)) return null;
  return { m, r };
}

// Qué se puede traer a cada calculadora: [[clave, etiqueta]]
export function opcionesTraer(calcId, state) {
  const pr = proyecto(state); if (!pr || !CALCS_PUENTE.includes(calcId)) return [];
  const ts = pr.r.tab.tableros;
  if (calcId === 'selectividad') {
    return selectividadTableros(pr.r).filter((x) => x.A.In && x.B.In).map((x, i) => [`par:${i}`, `${x.arriba} (${x.A.In} A) sobre ${x.abajo} (${x.B.In} A)`]);
  }
  const out = [];
  for (const t of ts) {
    out.push([`t:${t.id}`, `Alimentador del ${t.nombre}`]);
    t.circ.forEach((c, j) => { if (calcId === 'caida' ? c.L > 0 : true) out.push([`c:${t.id}:${j}`, `${t.nombre} · ${c.cant > 1 ? `${c.cant} × ` : ''}${c.nombre || 'Circuito'}`]); });
  }
  return out;
}

// Valores para la calculadora. Devuelve { valores, texto } o { error }.
export function traer(calcId, state, clave) {
  const r = traerSinPulir(calcId, state, clave);
  if (r.texto) r.texto = r.texto.replace(/\.\.(\s|$)/g, '.$1'); // nombres que terminan en punto (T.D.F.)
  return r;
}
function traerSinPulir(calcId, state, clave) {
  const pr = proyecto(state); if (!pr) return { error: 'El proyecto no tiene cargas calculadas todavía.' };
  const ts = pr.r.tab.tableros; const d = pr.r.tab.datos;
  if (calcId === 'selectividad') {
    const x = selectividadTableros(pr.r).filter((p) => p.A.In && p.B.In)[Number(String(clave).split(':')[1])];
    if (!x) return { error: 'No se encontró ese par de tableros.' };
    const lado = (p, s) => {
      const q = paraCurvas(p);
      return q.tipo === 'mccb' ? { [`tipo${s}`]: 'mccb', [`In${s}`]: punto(q.In), [`Ir${s}`]: '', [`Im${s}`]: punto(Math.round(q.Im)) } : { [`tipo${s}`]: 'mcb', [`curva${s}`]: q.curva || 'C', [`In${s}`]: punto(q.In) };
    };
    return { valores: { ...lado(x.A, 'A'), ...lado(x.B, 'B'), Ik: x.Ik ? coma(x.Ik, 2) : '' }, texto: `${x.arriba} sobre ${x.abajo}, con la Ik de ${x.abajo}` };
  }
  const [tipo, tid, j] = String(clave).split(':');
  const t = ts.find((x) => x.id === tid);
  if (!t) return { error: 'No se encontró ese tablero.' };
  const triT = String(t.tablero.fases ?? '3') !== '1';
  if (calcId === 'caida') {
    if (tipo === 't') {
      return { valores: { sistema: triT ? 'tri' : 'mono', tramo: 'alim', V: punto(triT ? d.V : d.Vf), I: coma(t.alim.In, 1), L: coma(n(t.tablero.L), 1), material: 'cu', S: punto(t.alim.S ?? ''), fp: coma(t.alim.fp, 3), rho: punto(d.rho), X: coma(d.x, 2) },
        texto: `Alimentador del ${t.nombre}. La memoria suma además la caída de los tramos de aguas arriba (${coma(t.pctAcum - t.alim.pct)} %).` };
    }
    const c = t.circ[Number(j)];
    if (!c) return { error: 'No se encontró ese circuito.' };
    return { valores: { sistema: c.tri ? 'tri' : 'mono', tramo: 'total', V: punto(c.U), I: coma(c.I, 2), L: coma(c.L, 1), material: 'cu', S: punto(c.Sc || '2.5'), fp: coma(c.fp, 3), rho: punto(d.rho), X: coma(d.x, 2) },
      texto: `${c.nombre || 'Circuito'} del ${t.nombre}. Hasta el tablero ya hay ${coma(t.pctAcum)} % de caída: la suma no debe pasar del 5 %.` };
  }
  if (calcId === 'cortocircuito') {
    const tri = pr.r.cc ? pr.r.cc.tri !== false : true;
    const q = ikTableros(pr.r)[t.id]; const Ik = q?.Ik; const zb = bucleTableros(pr.r)[t.id];
    if (Ik == null || !zb) return { error: 'Falta el cortocircuito del proyecto (paso 5).' };
    const barra = [q.R, q.X, zb.R, zb.X].map((x) => coma(x, 3)).join('; ');
    const p = proteccionesTableros(pr.m, pr.r).find((x) => x.id === t.id);
    // Se parte de la Ik de la barra del tablero (sin alimentador), así la Ik máxima es la misma de la memoria
    const base = { origen: 'empalme', sistema: tri ? 'tri' : 'mono', U: punto(tri ? d.V : d.Vf), Ik: coma(Ik, 2), barra, L1: '0', mat1: 'cu', Icu: punto(n(t.tablero.pdc) || '6') };
    const aviso = 'Se usan las impedancias de la memoria en esa barra: la Ik máxima y la mínima dan lo mismo que en el paso a paso.';
    if (tipo === 't') {
      return { valores: { ...base, L2: '', In: punto(t.alim.Id ?? ''), curva: t.tablero.curva || 'C' }, texto: `Ik de ${coma(Ik)} kA en la barra del ${t.nombre} y el poder de corte de sus protecciones. ${aviso}` };
    }
    const c = t.circ[Number(j)]; const pc = p?.circuitos[Number(j)];
    if (!c) return { error: 'No se encontró ese circuito.' };
    return { valores: { ...base, L2: c.L > 0 ? coma(c.L, 1) : '', S2: punto(c.Sc || '2.5'), In: punto(pc?.In ?? ''), curva: pc?.curva || 'C' },
      texto: `${c.nombre || 'Circuito'} del ${t.nombre}, desde su barra (${coma(Ik)} kA). ${aviso}` };
  }
  return { error: 'Esta calculadora no trae datos del proyecto.' };
}

// Tableros a los que se puede agregar un circuito
export const tablerosDestino = (state) => (proyecto(state)?.r.tab.tableros || []).map((t) => [t.id, t.nombre]);

// Lleva el circuito de la calculadora a un tablero del proyecto (ampliación). v: valores numéricos de la calculadora.
export function llevar(calcId, state, v, tableroId, nombre = '') {
  if (calcId !== 'caida') return { error: 'Esta calculadora no agrega circuitos.' };
  const m = state?.memoria; const t = m?.tableros?.find((x) => x.id === tableroId);
  if (!t) return { error: 'Elige el tablero.' };
  const tri = v.sistema === 'tri';
  const V = n(v.V); const I = n(v.I); const fp = Math.min(1, n(v.fp, 1)) || 1;
  if (!(V > 0 && I > 0)) return { error: 'Faltan la tensión y la corriente.' };
  const W = (tri ? SQRT3 : 1) * V * I * fp;
  const c = { id: `a${Date.now().toString(36)}`, nombre: nombre || 'Ampliación', cant: '1', centros: '1', W: String(Math.round(W)), fp: String(fp), eta: '1', fases: tri ? '3' : '1', L: String(n(v.L)), S: String(n(v.S)), In: '', curva: '' };
  (t.circuitos ||= []).push(c);
  return { ok: true, circuito: c, tablero: t.nombre || 'Tablero', W };
}
