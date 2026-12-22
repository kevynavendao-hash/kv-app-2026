// Contenido de la memoria explicativa según el tipo de instalación (RIC N°18, punto 6.2, y los pliegos que
// cada tipo trae consigo), más los cálculos que la memoria pide y que no estaban en memoria.js:
// cortocircuito en cada tablero y poder de corte, selectividad entre tableros, esfuerzos en barras (RIC N°02,
// 6.2.8), iluminación (RIC N°18, 6.2.3.2.8), medición de la resistencia de puesta a tierra (RIC N°06, anexo 6.3),
// distancias de seguridad (RIC N°18, 6.2.3.2.6) y cubicación de materiales (6.2.5).
// Funciones puras, sin interfaz, para poder probarlas.
import { n, DISYUNTORES, tipoMemoria } from './memoria.js';
import { selectividad } from './selectividad.js';
import * as F from './fabricantes.js';
import { lumenes, recinto } from './iluminacion.js';
import { grupoElectrogeno } from './grupo-electrogeno.js';

const SQRT3 = Math.sqrt(3);
const txt = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');

// ---------- Tipos de instalación ----------
// Cada tipo trae las exigencias de RIC N°18, 6.2.1 y los pliegos que le aplican.
export const TIPOS = {
  vivienda: { nombre: 'Vivienda unifamiliar', pliegos: ['RIC N°10'] },
  edificio: { nombre: 'Edificio o conjunto habitacional', pliegos: ['RIC N°01', 'RIC N°10'], edificio: true },
  comercio: { nombre: 'Local comercial u oficinas', pliegos: ['RIC N°10'] },
  bodega: { nombre: 'Bodega', pliegos: ['RIC N°10'] },
  industrial: { nombre: 'Industria o taller', pliegos: ['RIC N°07'] },
  // emergencia: el RIC N°08, 6.1 nombra este tipo de recinto entre los que llevan sistema de emergencia
  hotel: { nombre: 'Hotel o motel', pliegos: ['RIC N°08', 'RIC N°10'], emergencia: true },
  reunion: { nombre: 'Local de reunión de personas', pliegos: ['RIC N°08', 'RIC N°10'], reunion: true, emergencia: true },
  asistencial: { nombre: 'Recinto asistencial (uso médico)', pliegos: ['RIC N°08', 'RIC N°11'], reunion: true, emergencia: true },
  explosivo: { nombre: 'Ambiente explosivo', pliegos: ['RIC N°12'], explosivo: true },
  provisorio: { nombre: 'Suministro provisorio: feria, evento, stand o carro', pliegos: ['RIC N°11'] },
  faena: { nombre: 'Faena de construcción (instalación provisional)', pliegos: ['RIC N°11'] },
};

// Sistemas que se suman al tipo (casillas)
export const SISTEMAS = {
  mt: { nombre: 'Empalme en media tensión o subestación propia', pliegos: ['RIC N°13'] },
  emergencia: { nombre: 'Sistema de emergencia (grupo electrógeno, UPS o baterías)', pliegos: ['RIC N°08'] },
  autogen: { nombre: 'Autogeneración en paralelo con la red (grupo en paralelo, cogeneración)', pliegos: ['RIC N°09'] },
  fv: { nombre: 'Generación fotovoltaica conectada a la red (Ley 21.118)', pliegos: ['RGR N°01 a N°06'] },
  ev: { nombre: 'Carga de vehículos eléctricos', pliegos: ['RIC N°15'] },
};

// Tipo de la memoria: el elegido, o deducido de las casillas antiguas (exigencias) y del origen
export function tipoDe(m = {}) {
  if (m.tipo && TIPOS[m.tipo]) return m.tipo;
  const ex = m.exigencias || {};
  if (ex.explosivo) return 'explosivo';
  if (ex.reunion) return 'reunion';
  if (ex.edificio) return 'edificio';
  return tipoMemoria(m.tipoInstalacion) || (m.origen === 'instalacion' ? 'vivienda' : 'industrial');
}

export function sistemasDe(m = {}) {
  const s = { ...(m.sistemas || {}) };
  if (m.exigencias?.mt) s.mt = true;
  if (m.tierra?.subestacion) s.mt = true;
  return s;
}

// Lleva sistema de emergencia: marcado en los sistemas o por el tipo de recinto (RIC N°08, 6.1)
export const llevaEmergencia = (m = {}) => !!(sistemasDe(m).emergencia || TIPOS[tipoDe(m)].emergencia);

// Las exigencias de RIC N°18, 6.2.1, a partir del tipo y los sistemas
export function exigenciasDe(m = {}) {
  const T = TIPOS[tipoDe(m)];
  const s = sistemasDe(m);
  return { edificio: !!T.edificio, reunion: !!T.reunion, explosivo: !!T.explosivo, mt: !!s.mt };
}

// Pliegos que aplican, para "criterios de diseño" y la portada
export function pliegosAplicables(m = {}) {
  const base = ['RIC N°02', 'RIC N°03', 'RIC N°04', 'RIC N°05', 'RIC N°06', 'RIC N°18', 'RIC N°19'];
  const s = sistemasDe(m);
  const extra = [...TIPOS[tipoDe(m)].pliegos, ...Object.keys(SISTEMAS).filter((k) => s[k]).flatMap((k) => SISTEMAS[k].pliegos)];
  if (m.datos?.ric14) extra.push('RIC N°14');
  const orden = (x) => { const k = x.match(/N°(\d+)/); return (x.startsWith('RIC') ? 0 : 100) + (k ? Number(k[1]) : 50); };
  return [...new Set([...base, ...extra])].sort((a, b) => orden(a) - orden(b));
}

// Texto de criterios de diseño (RIC N°18, 6.2.2.1) armado con los datos de la memoria
export function criteriosDiseno(m = {}, r = null) {
  const d = r?.tab?.datos;
  const l = [];
  l.push(`Instalación diseñada según el DS N°8/2019 del Ministerio de Energía y sus pliegos técnicos: ${pliegosAplicables(m).join(', ')}.`);
  if (d) l.push(`Tensión de servicio ${txt(d.V, 0)} V entre fases y ${txt(d.Vf, 0)} V fase-neutro, ${txt(d.f, 0)} Hz.`);
  l.push('Demanda por tablero con factores de demanda (RIC N°03); la corriente de cálculo de alimentadores es k · In, con k = 1,25 si alimentan motores (RIC N°07), y la sección sale de la tabla 4.4 del RIC N°04 con los factores de temperatura y agrupamiento.');
  l.push(`Caída de tensión máxima de ${d?.ric14 ? '2 % en alimentadores y 3 % en cada ramal (RIC N°14, 5.1)' : '3 % hasta cada tablero'} y 5 % hasta el punto más lejano (RIC N°03, 5.1.3).`);
  l.push('Protecciones con poder de corte igual o mayor a la corriente de cortocircuito del punto donde se instalan; protección diferencial según RIC N°05.');
  const esq = m.suministro?.esquema;
  l.push(`Puesta a tierra según RIC N°06${esq ? `, esquema ${esq}` : ''}.`);
  if (m.desc?.criterios) l.push(m.desc.criterios);
  return l;
}

// ---------- Cortocircuito en cada tablero y poder de corte ----------
// Al cortocircuito del final de los tramos (el tablero de entrada) se suma la impedancia de cada alimentador:
// R = ρ · L / S con ρ = 0,018 (cobre frío: Ik máxima) y X = x · L. Monofásico: ida y vuelta.
export const PODER_CORTE = [3, 4.5, 6, 10, 15, 20, 25, 36, 50, 65, 70, 85, 100, 150];

// ---------- Protecciones con marca y modelo (fabricantes.js) ----------
// T.modelo: protección general del tablero; T.modeloCirc: automáticos de sus circuitos. Sin modelo, todo sigue
// como antes: tipo, curva, Im y poder de corte escritos a mano.
// Protección general de un tablero, en el formato de las curvas (Im en A en la caja moldeada)
export function protGeneral(T = {}, In) {
  const mod = F.modelo(T.modelo);
  const tipo = mod?.tipo || T.tipoProt || ((In || 0) > 125 ? 'mccb' : 'mcb');
  if (tipo === 'mccb') return { tipo, In, Ir: In, Im: n(T.Im) > 0 ? n(T.Im) : (F.imDe(mod, In) ?? 10 * In), modelo: mod?.id };
  const c = T.curva || 'C';
  return { tipo, In, curva: mod && !mod.curvas.includes(c) ? mod.curvas[0] : c, modelo: mod?.id };
}

// Automático de un circuito: el escrito o el sugerido (primero normalizado ≥ Ib, 10 A como mínimo)
export const inCircuito = (cm = {}, Ib = 0) => (n(cm.In) > 0 ? n(cm.In) : DISYUNTORES.find((x) => x >= Math.max(10, Ib) - 1e-9) ?? null);

// Poder de corte de las protecciones de un tablero. Escrito a mano manda; si no, sale del catálogo: el menor
// entre el de la general y el de los automáticos de los circuitos, estos reforzados por filiación con la
// general cuando el fabricante lo publica. circ: circuitos calculados (corriente I) en el orden de T.circuitos.
export function pdcTablero(T = {}, Id, circ = []) {
  const man = n(T.pdc);
  if (man > 0) return { pdc: man, origen: 'manual' };
  const mg = F.modelo(T.modelo); const mc = F.modelo(T.modeloCirc);
  if (!mg && !mc) return { pdc: null, origen: null };
  const pg = mg && Id > 0 ? F.pdcDe(mg, Id) : null;
  let pc = null; let pcf = null; let fil = null;
  if (mc) {
    const ins = (T.circuitos || []).map((cm, j) => inCircuito(cm, circ[j]?.I || 0)).filter((x) => x > 0);
    for (const In of ins.length ? ins : [mc.In[mc.In.length - 1]]) {
      const propio = F.pdcDe(mc, In);
      const f = mg && Id > 0 ? F.filiacion({ modelo: mg.id, In: Id }, { modelo: mc.id, In }) : null;
      const ef = Math.max(propio, f?.kA || 0);
      pc = pc == null ? propio : Math.min(pc, propio);
      if (pcf == null || ef < pcf) { pcf = ef; fil = f && f.kA > propio ? f : null; }
    }
    if (fil && pcf <= pc) fil = null;
  }
  const vals = [pg, pcf].filter((x) => x != null);
  return { pdc: vals.length ? Math.min(...vals) : null, origen: 'catalogo', pdcGeneral: pg, pdcCirc: pc, pdcCircFil: fil ? pcf : null, fil };
}
export function ikTableros(r, { rho = 0.018 } = {}) {
  const cc = r?.cc; const tab = r?.tab;
  if (!cc || !tab) return {};
  const tri = cc.tri !== false;
  const U = cc.modo === 'empalme' ? cc.U : (cc.puntos?.length ? (cc.U2 ?? 400) : 400);
  const k = tri ? SQRT3 : 1; const ida = tri ? 1 : 2;
  const x = tab.datos?.x ?? 0.08;
  const out = {};
  const porId = new Map(tab.tableros.map((t) => [t.id, t]));
  const calc = (t) => {
    if (out[t.id]) return out[t.id];
    const padre = t.desde ? porId.get(t.desde) : null;
    let R; let X;
    if (padre) {
      const p = calc(padre);
      const L = n(t.tablero.L); const S = t.alim.S;
      R = p.R + (L > 0 && S > 0 ? ida * (rho * L / S) * 1e3 : 0);
      X = p.X + (L > 0 ? ida * x * L : 0);
    } else { R = cc.R; X = cc.X; }
    const Z = Math.hypot(R, X);
    const Ik = Z > 0 ? (cc.c * U) / (k * Z) : null; // kA (Z en mΩ)
    const pdcMin = Ik != null ? PODER_CORTE.find((v) => v >= Ik - 1e-9) ?? null : null;
    const pd = pdcTablero(t.tablero, t.alim.Id, t.circ);
    const pdc = pd.pdc;
    out[t.id] = { R, X, Z, Ik, pdcMin, pdc: pdc > 0 ? pdc : null, pdcInfo: pd, cumplePdc: pdc > 0 && Ik != null ? pdc >= Ik - 1e-9 : null };
    return out[t.id];
  };
  // Para la entrada al tablero raíz, ya contados en los tramos del cortocircuito
  tab.tableros.forEach(calc);
  return out;
}

// Factor de cresta κ = 1,02 + 0,98 · e^(−3R/X) (IEC 60909-0)
export const kappa = (R, X) => (X > 0 ? 1.02 + 0.98 * Math.exp(-3 * R / X) : 1.02);

// La memoria guarda el disparo magnético Im de la caja moldeada en amperes; las curvas de selectividad.js lo
// esperan como múltiplo de In (Im = 10 → 10 × In)
export const paraCurvas = (p) => (p?.tipo === 'mccb' ? { ...p, Im: p.In > 0 ? p.Im / p.In : 10 } : p);

// ---------- Selectividad entre cada tablero y el que lo alimenta ----------
// Protección general de cada tablero = disyuntor del alimentador. Modular (curva) hasta 125 A, caja moldeada sobre.
export function selectividadTableros(r, ik = ikTableros(r)) {
  const tab = r?.tab; if (!tab) return [];
  const porId = new Map(tab.tableros.map((t) => [t.id, t]));
  const prot = (t) => protGeneral(t.tablero, t.alim.Id);
  return tab.tableros.filter((t) => t.desde && porId.get(t.desde)).map((t) => {
    const p = porId.get(t.desde);
    const Ik = ik[t.id]?.Ik;
    const A = prot(p); const B = prot(t);
    const curvas = p.alim.Id && t.alim.Id ? selectividad({ A: paraCurvas(A), B: paraCurvas(B), Ik: Ik ? Ik * 1000 : 0 }) : null;
    return { arriba: p.nombre, abajo: t.nombre, A, B, Ik, ...conFabricante(curvas, A, B, Ik) };
  });
}

// Si las dos protecciones tienen modelo y el fabricante publica su tabla, la selectividad sale de la tabla
// (s.fuente); si no, queda la de las curvas típicas (s.fuente vacío) y fab.motivo dice por qué.
// curvas: resultado de selectividad() (Is en A). Devuelve { s, curvas, fab }.
export function conFabricante(curvas, A, B, Ik) {
  const fab = A?.In && B?.In ? F.selectividadFabricante(A, B, Ik || 0) : null;
  if (!fab?.tipo || !curvas) return { s: curvas, curvas, fab };
  return { s: { ...curvas, tipo: fab.tipo, Is: fab.Is ? fab.Is * 1000 : null, zona: null, fuente: fab.fuente, hastaPdc: !!fab.hastaPdc }, curvas, fab };
}

// ---------- Esfuerzos dinámicos en barras (RIC N°02, 6.2.8: tableros de más de 500 A) ----------
// IEC 60865-1, método simplificado: ip = κ · √2 · Ik; F = 0,2 · (√3/2) · ip² · l / a (N, ip en kA);
// σ = β · F · l / (8 · Z), β = 0,73 (viga continua); Z = b · e² / 6 (pletina, fuerza en el sentido del espesor);
// admisible q · Rp0,2 con q = 1,5. Fuerza en cada soporte ≈ 1,1 · F.
export function esfuerzoBarras({ Ik, R, X, b, e, a, l, Rp = 200, nBar = 1 }) {
  if (!(Ik > 0 && b > 0 && e > 0 && a > 0 && l > 0)) return null;
  const k = kappa(R, X);
  const ip = k * Math.SQRT2 * Ik; // kA
  const F = 0.2 * (SQRT3 / 2) * ip * ip * (l / a); // N
  const Z = (Math.max(1, nBar) * b * e * e) / 6; // mm³
  const sigma = (0.73 * F * l) / (8 * Z); // N/mm²
  const adm = 1.5 * Rp;
  return { kappa: k, ip, F, Z, sigma, adm, cumple: sigma <= adm + 1e-9, Fsoporte: 1.1 * F };
}

export function barrasTableros(r, ik = ikTableros(r)) {
  return (r?.tab?.tableros || []).filter((t) => (t.alim.Id || 0) > 500).map((t) => {
    const b = t.tablero.barras || {};
    const q = ik[t.id] || {};
    return { nombre: t.nombre, Id: t.alim.Id, Ik: q.Ik, datos: b,
      res: q.Ik ? esfuerzoBarras({ Ik: q.Ik, R: q.R, X: q.X, b: n(b.b), e: n(b.e), a: n(b.a), l: n(b.l), Rp: n(b.Rp, 200), nBar: n(b.n, 1) }) : null };
  });
}

// ---------- Iluminación (RIC N°18, 6.2.3.2.8 n.º 2; niveles del RIC N°10, anexo 10.1) ----------
export function iluminacionRecintos(filas = []) {
  return filas.map((f) => {
    const rc = recinto(f.recinto);
    const Em = n(f.Em) > 0 ? n(f.Em) : rc?.Em ?? 0;
    const res = lumenes({ a: n(f.a), b: n(f.b), hTecho: n(f.h, 2.6), Em, flujo: n(f.flujo), potencia: n(f.potencia), fm: n(f.fm, 0.8) });
    return { nombre: f.nombre || rc?.nombre || 'Recinto', recinto: rc, Em, flujo: n(f.flujo), res, cumple: res ? res.EmReal >= Em - 1e-9 : null };
  }).filter((x) => x.res);
}

// ---------- Medición de la resistencia de puesta a tierra (RIC N°06, anexo 6.3: caída de potencial) ----------
// filas: distancia del electrodo de potencial P (m) y R medida; dC: distancia al electrodo de corriente.
// Valor: interpolado al 61,8 % de dC; meseta: las lecturas a 52 % y 72 % no se alejan más de 10 % de ese valor.
export function medicionRPT({ filas = [], dC, D = 0 } = {}) {
  const ps = filas.map((f) => ({ d: n(f.d), R: n(f.R) })).filter((f) => f.d > 0 && f.R > 0).sort((a, b) => a.d - b.d);
  const C = n(dC);
  if (ps.length < 2 || !(C > 0)) return { puntos: ps, dC: C || null, R: null };
  const interp = (x) => {
    if (x <= ps[0].d) return ps[0].R;
    if (x >= ps[ps.length - 1].d) return ps[ps.length - 1].R;
    const i = ps.findIndex((p) => p.d >= x);
    const a = ps[i - 1]; const b = ps[i];
    return a.R + ((b.R - a.R) * (x - a.d)) / (b.d - a.d);
  };
  const R = interp(0.618 * C);
  const r52 = interp(0.52 * C); const r72 = interp(0.72 * C);
  const desv = Math.max(Math.abs(r52 - R), Math.abs(r72 - R)) / R;
  const Dmin = n(D) > 0 ? 6 * n(D) : null; // anexo 6.3: C a 6 veces la diagonal mayor como mínimo
  return { puntos: ps, dC: C, R, r52, r72, desv, meseta: desv <= 0.1 + 1e-9, Dmin, cumpleDist: Dmin == null ? null : C >= Dmin - 1e-9 };
}

// ---------- Distancias de seguridad (RIC N°18, 6.2.3.2.6) ----------
// Las que aplican según el tipo y los sistemas. estado: 'si' (verificado en el proyecto), 'no', 'na'.
export function distanciasSeguridad(m = {}) {
  const tipo = tipoDe(m); const s = sistemasDe(m);
  const l = [
    { id: 'trabajo', texto: 'Espacio de trabajo frente a tableros: 0,90 m (cond. 1), 1,20 m (cond. 2) o 1,50 m (cond. 3) hasta 1000 V', ref: 'RIC N°02, 5.4.2, tabla 2.1' },
    { id: 'mando', texto: 'Dispositivos de comando del tablero entre 0,45 m y 2,0 m sobre el piso terminado', ref: 'RIC N°02, 6.1.22' },
    { id: 'gas', texto: 'Canalizaciones eléctricas fuera de ductos o shafts con tuberías de gas o combustible, y a 0,6 m como mínimo en ambientes abiertos', ref: 'RIC N°04, 5.47' },
    { id: 'subt', texto: 'Ductos subterráneos a 0,45 m de profundidad (tránsito peatonal) u 0,80 m (tránsito vehicular)', ref: 'RIC N°04, 7.9.7.2' },
    { id: 'cruce', texto: 'Cruces con tuberías de otros servicios separados 0,50 m (0,20 m con capa de hormigón)', ref: 'RIC N°04, 7.9.9.1' },
    { id: 'bandeja', texto: 'Escalerillas superpuestas a 0,30 m; cruces con otros ductos eléctricos a 0,15 m', ref: 'RIC N°04, 7.11.21' },
  ];
  if (['vivienda', 'edificio', 'comercio', 'bodega', 'hotel', 'reunion', 'asistencial'].includes(tipo)) l.push({ id: 'banos', texto: 'Volúmenes de seguridad en baños (equipos e interruptores fuera de los volúmenes 0 a 2 según corresponda)', ref: 'RIC N°10 y RIC N°11, sección 6' });
  if (tipo === 'edificio') l.push({ id: 'empalmes', texto: 'Recinto de empalmes y medidores a 20 cm como mínimo de las paredes colindantes', ref: 'RIC N°01, anexo 1.2' });
  if (tipo === 'explosivo') l.push({ id: 'zonas', texto: 'Extensión de las zonas clasificadas (0, 1, 2 / 20, 21, 22) en planta y elevación, y equipos aptos para cada zona', ref: 'RIC N°12, 4.3 y sección 5' });
  if (s.mt) {
    l.push({ id: 'se-pasillo', texto: 'Espacio libre frente a equipos de la subestación, entre piso y cielo: 1,0 m de ancho y 3,0 m de alto (equipos a un lado) o 1,2 m de ancho y 2,0 m de alto (a ambos lados)', ref: 'RIC N°13, 6.4.8' });
    l.push({ id: 'se-cierre', texto: 'Cierre de protección de 2,0 m de alto (2,5 m si colinda con sitio público) a 1,5 m de los equipos', ref: 'RIC N°13, 7.2.6' });
  }
  const est = m.distancias || {};
  return l.map((x) => ({ ...x, estado: est[x.id] || '' }));
}

// ---------- Sistema de emergencia (RIC N°08) ----------
export function emergenciaDe(m = {}, r = null) {
  const e = m.emergencia || {};
  const P = n(e.kW);
  const ge = e.fuente === 'grupo' && P > 0 ? grupoElectrogeno({ P, fp: n(e.fp, 0.85), V: r?.tab?.datos?.V || 380, grupoRIC: e.grupo || '1', tToma: e.tToma ?? '', autonomia: n(e.autonomia, 2) }) : null;
  return { ...e, P, ge };
}

// ---------- Cubicación de materiales (RIC N°18, 6.2.5) ----------
// Lista base armada con los datos de la memoria; las filas escritas a mano se suman al final.
export function cubicacion(m = {}, r = null) {
  const filas = [];
  const add = (item, unidad, cant) => { if (cant > 0) filas.push({ item, unidad, cant }); };
  const tab = r?.tab;
  if (tab) {
    for (const t of tab.tableros) {
      add(`Tablero ${t.nombre}`, 'c/u', 1);
      if (t.alim.Id) add(`Protección general ${t.tablero.fases === '1' ? '2' : '4'}P ${t.alim.Id} A (${t.nombre})`, 'c/u', 1);
      const nC = (t.circ || []).reduce((s, c) => s + (c.cant || 1), 0);
      if (nC) add(`Protecciones de circuitos (${t.nombre})`, 'c/u', nC);
    }
    // Conductores de alimentadores por sección
    const porSec = new Map();
    for (const t of tab.tableros) {
      const L = n(t.tablero.L); const S = t.alim.S;
      if (L > 0 && S) {
        const hilos = t.tablero.fases === '1' ? 3 : 5; // fases + neutro + tierra
        const k = `${String(S).replace('.', ',')} mm²`;
        porSec.set(k, (porSec.get(k) || 0) + L * hilos);
      }
      for (const c of t.circ || []) {
        if (c.L > 0 && c.Sc > 0) { const k = `${String(c.Sc).replace('.', ',')} mm²`; porSec.set(k, (porSec.get(k) || 0) + c.L * (c.tri ? 5 : 3) * (c.cant || 1)); }
      }
    }
    for (const [k, L] of porSec) add(`Conductor de cobre ${k} (fases, neutro y tierra)`, 'm', Math.ceil(L * 1.1));
  }
  for (const c of m.canalizaciones || []) if (c.ducto && n(c.largo) > 0) add(`${c.ducto} (${c.nombre || 'canalización'})`, 'm', Math.ceil(n(c.largo) * 1.1));
  if (m.bandeja && n(m.bandeja.ancho) > 0) add(`Bandeja portaconductores ${m.bandeja.ancho} × ${m.bandeja.alto} mm con tapa; si es metálica, con conductor de protección desnudo de 8,37 mm² o más (RIC N°04, 7.10.27)`, 'gl', 1);
  const ti = r?.ti;
  if (ti) {
    if (ti.electrodo === 'malla' && ti.L > 0) {
      add(`Conductor de cobre desnudo ${txt(ti.Sc, 1)} mm² para malla`, 'm', Math.ceil(ti.L * 1.05));
      const A = n(m.tierra?.A); const B = n(m.tierra?.B); const s = n(m.tierra?.ret);
      if (A > 0 && B > 0 && s > 0) add(`Uniones ${m.tierra?.union === 'exotermica' ? 'exotérmicas' : m.tierra?.union === 'bronce' ? 'soldadas con bronce' : 'apernadas'} de la malla`, 'c/u', (Math.floor(A / s + 1e-9) + 1) * (Math.floor(B / s + 1e-9) + 1));
    } else if (ti.electrodo === 'pica') add(`Barra de puesta a tierra de ${m.tierra?.Le || ''} m`, 'c/u', 1);
    add('Cámara de registro de puesta a tierra', 'c/u', 1);
  }
  const auto = filas.map((f) => ({ ...f, auto: true }));
  const manual = (m.cubicacion || []).filter((f) => f.item).map((f) => ({ item: f.item, unidad: f.unidad || 'c/u', cant: n(f.cant), auto: false }));
  return [...(m.cubicacionAuto === false ? [] : auto), ...manual];
}

// ---------- Contenido exigido y estado ----------
// Lista de lo que la memoria debe tener según el tipo de instalación, con lo que ya está y lo que falta.
// estado: 'ok' (incluido), 'falta' (lo exige y no hay datos), 'adjunto' (documento aparte que se adjunta).
export function contenidoExigido(m = {}, r = null) {
  const tab = r?.tab; const ti = r?.ti;
  const kW = tab ? tab.Pinst / 1000 : 0;
  const tipo = tipoDe(m); const s = sistemasDe(m); const ex = exigenciasDe(m);
  const sobre20 = kW > 20 || s.mt;
  const it = [];
  const add = (id, texto, ref, ok, extra = {}) => it.push({ id, texto, ref, estado: ok === 'adjunto' ? 'adjunto' : ok ? 'ok' : 'falta', ...extra });
  const desc = m.desc || {}; const su = m.suministro || {};
  const conCirc = !!tab?.tableros.some((t) => t.circ.length);
  add('desc', 'Descripción de la obra: finalidad, funcionamiento y criterios de diseño', 'RIC N°18, 6.2.2.1', !!(desc.finalidad && desc.funcionamiento));
  add('ubic', 'Ubicación geográfica con coordenadas UTM o WGS84', 'RIC N°18, 6.2.2.1 y 6.3.5', !!(desc.coordenadas && (m.info?.direccion || desc.comuna)));
  add('suministro', 'Características del sistema de alimentación (distribuidora, empalme, tensión)', 'RIC N°18, 6.2.3.1', !!(su.distribuidora && su.empalme));
  add('cargas', 'Análisis de cargas (cuadro de cargas y demanda)', 'RIC N°18, 6.2.3.2.1; RIC N°03', conCirc);
  add('corrientes', 'Cálculo de intensidades de corriente', 'RIC N°18, 6.2.3.2.2', conCirc);
  add('alim', 'Cálculo de alimentadores y conductores', 'RIC N°18, 6.2.3.2.3; RIC N°04', !!tab?.tableros.length && tab.tableros.every((t) => t.alim.S != null));
  add('canal', 'Cálculo de canalizaciones: sección, tipo y código', 'RIC N°18, 6.2.3.2.4; RIC N°04', (m.canalizaciones || []).some((c) => c.conductor && c.ducto));
  add('caida', 'Caída de tensión en alimentadores y circuitos finales', 'RIC N°18, 6.2.3.2.5; RIC N°03, 5.1.3', !!tab?.tableros.some((t) => n(t.tablero.L) > 0) && !!tab?.tableros.some((t) => t.circ.some((c) => c.caida)));
  const dist = distanciasSeguridad(m);
  add('dist', 'Análisis de distancias de seguridad', 'RIC N°18, 6.2.3.2.6', dist.every((d) => d.estado));
  add('cc', 'Cortocircuito o niveles informados por la distribuidora', 'RIC N°18, 6.2.3.2.7', !!r?.cc);
  const ik = ikTableros(r);
  add('pdc', 'Poder de corte de las protecciones de cada tablero', 'RIC N°18, 6.2.3.2.7; IEC 60364-4-43, 434.5', !!r?.cc && !!tab?.tableros.length && tab.tableros.every((t) => ik[t.id]?.pdc));
  add('fp', 'Factor de potencia (0,93 inductivo como mínimo en el empalme)', 'Norma técnica de distribución (CNE, 2024), art. 3-10', !!tab);
  if (sobre20) {
    const motivo = s.mt ? 'empalme en MT' : 'sobre 20 kW';
    const sel = selectividadTableros(r, ik);
    add('selectividad', `Estudio de coordinación y selectividad (${motivo})`, 'RIC N°18, 6.2.3.2.8 n.º 1', sel.length > 0 || (tab?.tableros.length === 1 && !!m.selectividadNota), { nota: sel.length ? '' : 'Con un solo tablero, describe la selectividad entre la general y los circuitos.' });
    add('ilum', `Cálculos de iluminación (${motivo})`, 'RIC N°18, 6.2.3.2.8 n.º 2', iluminacionRecintos(m.iluminacion || []).length > 0);
    const t = m.tierra || {};
    add('pt-registro', 'Registro de medición de resistividad: fecha y método (Schlumberger o Wenner)', 'RIC N°18, 6.2.3.2.8 n.º 3', !!(ti?.med?.length && t.fechaMed));
    add('pt-capas', 'Configuración geoeléctrica: estratos, espesores y resistividades', 'RIC N°18, 6.2.3.2.8 n.º 3', (t.capas || []).length > 0);
    add('pt-curva', 'Curva patrón con los puntos de medición', 'RIC N°18, 6.2.3.2.8 n.º 3', (ti?.med?.length || 0) >= 2 && (t.capas || []).length > 0);
    add('pt-rhoeq', 'Resistividad equivalente del terreno', 'RIC N°18, 6.2.3.2.8 n.º 3', !!ti?.rho);
    add('pt-diseno', 'Cálculo y diseño de la puesta a tierra', 'RIC N°18, 6.2.3.2.8 n.º 3; RIC N°06', ti?.R != null);
    add('pt-rpt', 'Valores y curva de la resistencia de puesta a tierra medida (caída de potencial)', 'RIC N°18, 6.2.3.2.8 n.º 3; RIC N°06, anexo 6.3', medicionRPT({ filas: t.rpt, dC: t.rptC }).R != null);
  } else {
    add('pt-diseno', 'Cálculo de la puesta a tierra', 'RIC N°06', ti?.R != null);
  }
  if (s.mt && ti?.electrodo === 'malla' && (m.tierra || {}).subestacion) add('paso', 'Tensiones de paso y contacto de la malla', 'RIC N°06, anexo 6.1', !!ti?.pc);
  if ((tab?.tableros || []).some((t) => (t.alim.Id || 0) > 500)) {
    const b = barrasTableros(r, ik);
    add('barras', 'Esfuerzos dinámicos en barras (tableros sobre 500 A)', 'RIC N°02, 6.2.8', b.every((x) => x.res));
  }
  if (tipo === 'edificio') add('shaft', 'Dimensionamiento del recinto de empalmes y del shaft vertical', 'RIC N°18, 6.2.4.4; RIC N°01', !!m.especificaciones?.shaft);
  if (m.datos?.ric14) add('ric14', 'Exigencias de eficiencia energética del edificio', 'RIC N°14', !!m.especificaciones?.ric14);
  if (tipo === 'asistencial') add('asist', 'Listado de circuitos, cargas o recintos con su sistema de emergencia', 'RIC N°11, 3.4.5', (m.emergencia?.circuitos || []).some((c) => c.nombre));
  if (tipo === 'explosivo') add('zonas', 'Clasificación de áreas peligrosas (planos de zonas) y equipos certificados', 'RIC N°12, 4.3', !!m.especificaciones?.zonas);
  if (llevaEmergencia(m)) {
    const e = m.emergencia || {};
    add('emerg', 'Sistema de emergencia: fuente, grupo de consumos, transferencia y autonomía', 'RIC N°08, 5.1, 6.1, 7.1 y 8.8', !!(e.fuente && n(e.kW) > 0));
    add('alumbrado-emerg', 'Alumbrado de emergencia y señalización de evacuación', 'RIC N°08, sección 10', !!e.alumbrado);
  }
  if (s.autogen) add('autogen', 'Protecciones de la autogeneración en paralelo: 50/51, falla a tierra (diferencial tipo A o B), 27/59, 81O/U y anti-isla (no se exigen a grupos electrógenos), 32 e inyección cero (con inversores); potencia ≤ capacidad del empalme', 'RIC N°09, 5.2, 6.2, 6.4.1, 6.5.1 y 6.7.1', !!m.autogen?.descripcion);
  if (s.fv) add('fv', 'Generación fotovoltaica: potencia, inversor, protecciones y punto de conexión', 'Ley 20.571 (modificada por la Ley 21.118), DS 57/2019, RGR N°01 y RGR N°02', !!(m.fv?.kWp && m.fv?.inversor));
  if (s.ev) add('ev', 'Puntos de carga de vehículos eléctricos: circuitos, modo de carga y diferencial (tipo A o B)', 'RIC N°15, 12.5', !!m.ev?.descripcion);
  add('esptec', 'Especificaciones técnicas de los componentes y certificados', 'RIC N°18, 6.2.4.1 y 6.2.4.2', (m.especificaciones?.items || []).some((x) => x.componente) || !!tab?.tableros.length);
  add('esp-pt', 'Descripción del sistema de puesta a tierra: ubicación, conductor, uniones, registro e interconexiones', 'RIC N°18, 6.2.4.3; RIC N°06, anexo 6.5', !!(m.tierra?.ubicacion));
  add('laminas', 'Lista de láminas del proyecto', 'RIC N°18, 6.3.8', (m.laminas || []).some((x) => x.titulo));
  add('cubic', 'Cubicación de materiales', 'RIC N°18, 6.2.5', cubicacion(m, r).length > 0);
  add('planos', 'Planos', 'RIC N°18, 6.1.1.2 y 6.3', 'adjunto');
  add('ivi', 'Informe de verificación inicial con certificados de calibración', 'RIC N°18, 6.2.6; RIC N°19', 'adjunto');
  add('imagenes', 'Informe de imágenes', 'RIC N°18, 6.4.1', 'adjunto');
  const faltan = it.filter((x) => x.estado === 'falta');
  return { items: it, faltan, kW, sobre20, obligatoria: kW > 10 || ex.edificio || ex.reunion || ex.explosivo || ex.mt };
}
