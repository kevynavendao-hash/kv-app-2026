// Proyecto paso a paso: ordena la memoria de cálculo en el orden en que se diseña una instalación
// (suministro → cargas → alimentadores y conductores → factor de potencia → cortocircuito → protecciones y
// selectividad → puesta a tierra → resto de la memoria y PDF). Todos los pasos trabajan sobre la misma memoria
// (state.memoria): lo que se calcula en un paso es el dato de entrada del siguiente y cada paso llena su sección
// de la memoria. Aquí está lo que no estaba en memoria.js ni en memoria-ric.js: el estado de cada paso, la marca de
// "revisar" cuando cambia un paso anterior, la verificación de las protecciones (sobrecarga, poder de corte y
// disparo magnético con la Ik mínima) y los datos para dibujar el unilineal desde la memoria. Funciones puras.
import { n, DISYUNTORES, calcularMemoria, factorExplosivo, SERIE_MM2, SERIE_AWG } from './memoria.js';
import { compensacion, circuitoBanco } from './factor-potencia.js';
import { contenidoExigido, ikTableros, selectividadTableros, kappa, PODER_CORTE, protGeneral, conFabricante, paraCurvas, tipoDe } from './memoria-ric.js';
import { tiempos, selectividad } from './selectividad.js';
import * as F from './fabricantes.js';
import { AMPACIDAD, SECCIONES, CURVAS, factorFt, metodoValido } from './data.js';
import { agruparDiferenciales, verificarTablero, verificarInstalacion } from './ric02.js';
import { seccionProteccion } from './calc.js';

const SQRT3 = Math.sqrt(3);
// Resistividad del cobre: la memoria calcula la Ik máxima con el conductor frío (0,018) y la mínima se calcula
// con el conductor caliente (0,0225 = 1,25 · ρ20), igual que «Cortocircuito en un punto» (IEC 60909-0).
const RHO_MAX = 0.018;
const RHO_MIN = 0.0225;
export const C_MIN = 0.95; // factor de tensión para la corriente mínima en BT (IEC 60909-0, tabla 1)

export const PASOS = [
  { id: 'suministro', titulo: 'Proyecto y suministro', corto: 'Suministro', icon: '🔌',
    secciones: ['info', 'tipo', 'desc', 'fuente', 'datos'], ref: 'RIC N°18, 6.2.2 y 6.2.3.1',
    que: 'Tipo de instalación, distribuidora, empalme, tensión y el cortocircuito que informa la compañía en el empalme (o los datos del transformador propio).' },
  { id: 'cargas', titulo: 'Cuadro de cargas', corto: 'Cargas', icon: '📋',
    secciones: ['tab'], parte: 'cargas', ref: 'RIC N°18, 6.2.3.2.1 y 6.2.3.2.2; RIC N°03',
    que: 'Los tableros y sus circuitos. La app calcula la potencia de demanda y la corriente de cada tablero con su factor de demanda.' },
  { id: 'conductores', titulo: 'Alimentadores, conductores y caída de tensión', corto: 'Conductores', icon: '🧵',
    secciones: ['tab', 'bd'], parte: 'alim', ref: 'RIC N°18, 6.2.3.2.3 a 6.2.3.2.5; RIC N°04; RIC N°03, 5.1.3',
    que: 'Con la corriente de cada tablero se elige el disyuntor, la sección por capacidad de corriente (tabla 4.4 con sus factores) y se revisa la caída acumulada: 3 % hasta cada tablero y 5 % hasta el final de cada circuito.' },
  { id: 'fp', titulo: 'Factor de potencia', corto: 'FP', icon: '📈',
    secciones: ['fp'], ref: 'Norma técnica de distribución (CNE, 2024), art. 3-10; RIC N°07, 6.2',
    que: 'Con las potencias activa y reactiva de la demanda se revisa el mínimo de 0,93 inductivo que pide la norma técnica de distribución en el empalme y se calcula el banco de condensadores si hace falta.' },
  { id: 'cc', titulo: 'Cortocircuito', corto: 'Cortocircuito', icon: '💥',
    secciones: ['cc'], ref: 'RIC N°18, 6.2.3.2.7; IEC 60909-0',
    que: 'Con el dato de la distribuidora (paso 1) y los cables del paso 3 se calcula la Ik máxima en la barra de cada tablero y la Ik mínima al final de cada alimentador y circuito.' },
  { id: 'prot', titulo: 'Protecciones y selectividad', corto: 'Protecciones', icon: '🛡️',
    secciones: ['tab', 'sel'], parte: 'prot', ref: 'IEC 60364-4-43 (433.1 y 434.5); RIC N°05, 8.7.6.2; RIC N°18, 6.2.3.2.7 y 6.2.3.2.8 n.º 1',
    que: 'Cada protección se revisa con lo calculado antes: Ib ≤ In ≤ Iz con la corriente y el cable, poder de corte ≥ Ik máxima de su barra, disparo magnético con la Ik mínima, y la selectividad entre tableros. Si eliges marca y modelo, el poder de corte (con filiación) y la selectividad salen de las tablas del fabricante; si no, de las curvas típicas.' },
  { id: 'tierra', titulo: 'Puesta a tierra', corto: 'Tierra', icon: '⏚',
    secciones: ['ti'], ref: 'RIC N°06; RIC N°18, 6.2.3.2.8 n.º 3',
    que: 'Medición de resistividad, capas del terreno (del SEV), malla o electrodo, sección del conductor con la corriente de falla, resistencia y tensiones de paso y contacto. La malla es la misma del SEV y de paso y contacto.' },
  { id: 'cierre', titulo: 'Resto de la memoria y PDF', corto: 'Memoria', icon: '📄',
    secciones: ['dist', 'ilum', 'esp', 'et', 'res'], ref: 'RIC N°18, 6.2 a 6.4',
    que: 'Distancias de seguridad, iluminación, emergencia y sistemas especiales, especificaciones, láminas y cubicación. Al final, el resumen y el PDF de la memoria.' },
];
export const pasoPorId = (id) => PASOS.find((p) => p.id === id) || PASOS[0];

// A qué paso pertenece cada contenido exigido por el RIC N°18 (memoria-ric.js, contenidoExigido)
const ITEM_PASO = {
  desc: 'suministro', ubic: 'suministro', suministro: 'suministro',
  cargas: 'cargas', corrientes: 'cargas',
  alim: 'conductores', canal: 'conductores', caida: 'conductores',
  fp: 'fp', cc: 'cc',
  pdc: 'prot', selectividad: 'prot', barras: 'prot',
  paso: 'tierra', 'esp-pt': 'tierra',
};
export const pasoDeItem = (id) => ITEM_PASO[id] || (id.startsWith('pt-') ? 'tierra' : 'cierre');

// ---------- Corriente de cortocircuito mínima (falla a tierra al final de cada tramo) ----------
// Bucle de falla: la fuente aporta su impedancia por fase (en un transformador Dyn el bucle de la fuente es casi igual
// a la impedancia directa) y cada cable cuenta ida y vuelta con el conductor caliente. Hasta el tablero general la
// vuelta es por el neutro (se supone que ahí está la neutralización) y desde ahí por la tierra de protección, que es
// como define Zs el RIC N°05, 8.7.6.2. La tierra de protección se toma con su sección mínima (RIC N°06, anexo 6.7):
// sobre 25 mm² es más chica que la fase, así que por el neutro la corriente nunca es menor.
// Ik1 mín = c mín · U0 / Z bucle (kA, Z en mΩ).
export function fuenteMin(cc) {
  if (!cc) return null;
  const empalme = cc.modo === 'empalme';
  const tri = cc.tri !== false;
  const U0 = empalme ? (tri ? cc.U / SQRT3 : cc.U) : (cc.U2 ?? 400) / SQRT3;
  let R = empalme ? 0 : (cc.Rred || 0) + (cc.Rt || 0);
  let X = empalme ? cc.Zup : (cc.Xred || 0) + (cc.Xt || 0);
  // Tramos del cortocircuito (empalme o transformador hasta el tablero general): en trifásico se guardaron solo de
  // ida; en monofásico ya vienen de ida y vuelta.
  const ida = empalme && !tri ? 1 : 2;
  for (const c of cc.cables || []) { R += ida * c.R * (RHO_MIN / RHO_MAX); X += ida * c.X; }
  return { R, X, U0 };
}

const ikMin = (z) => { const Z = Math.hypot(z.R, z.X); return Z > 0 ? (C_MIN * z.U0) / Z : null; };
const bucle = (z, L, S, x) => ({
  R: z.R + (L > 0 && S > 0 ? RHO_MIN * L * (1 / S + 1 / seccionProteccion(S)) * 1e3 : 0),
  X: z.X + (L > 0 ? 2 * x * L : 0),
  U0: z.U0,
});

// Bucle de falla hasta la barra de cada tablero (el del tablero raíz ya está en los tramos del cortocircuito)
export function bucleTableros(r) {
  const z0 = fuenteMin(r?.cc); const tab = r?.tab;
  if (!z0 || !tab) return {};
  const x = tab.datos?.x ?? 0.08;
  const porId = new Map(tab.tableros.map((t) => [t.id, t]));
  const out = {};
  const calc = (t) => {
    if (out[t.id]) return out[t.id];
    const p = t.desde ? porId.get(t.desde) : null;
    out[t.id] = p ? bucle(calc(p), n(t.tablero.L), t.alim.S, x) : { ...z0 };
    return out[t.id];
  };
  tab.tableros.forEach(calc);
  return out;
}

// Umbral que asegura el disparo magnético (A): automático modular = límite superior de su curva (IEC 60898-1:
// B 5, C 10 y D 20 × In); caja moldeada = Im + 20 % de tolerancia (IEC 60947-2, 8.3.3.1.2).
export function disparoMagnetico({ tipo = 'mcb', In, curva = 'C', Im = 0 }) {
  if (!(In > 0)) return null;
  if (tipo === 'mccb') return 1.2 * (Im > 0 ? Im : 10 * In);
  return (CURVAS[curva] || CURVAS.C).max * In;
}

// Cable de los circuitos de un tablero: el que se eligió para ellos (tipoC y metodoC). Si no se indicó, conductores de
// 70 °C (H07V, H07Z1) en ducto a la vista (B1). No se usa el del alimentador: puede ir enterrado o en escalerilla con
// cable de 90 °C, y daría a los circuitos una capacidad que no tienen. La temperatura es la del tablero, salvo que
// alimentador y circuitos no compartan medio (suelo o aire): ahí se toma la de la tabla, 20 °C o 30 °C.
const enSuelo = (metodo) => metodo === 'D1' || metodo === 'D2';
export function cableCircuitos(t = {}) {
  const tipo = n(t.tipoC) === 90 ? 90 : 70;
  const metodo = metodoValido(tipo, t.metodoC || 'B1');
  const temp = enSuelo(metodo) === enSuelo(t.metodo) ? n(t.temp, 30) : enSuelo(metodo) ? 20 : 30;
  return { tipo, metodo, temp };
}
export const textoCableCircuitos = (c) => `${c.tipo} °C, método ${c.metodo}, ${c.temp} °C${c.fEx < 1 ? ', con 15 % menos por ambiente explosivo (RIC N°12, 11.1.5)' : ''}`;

// Capacidad de corriente Iz de un cable: tabla 4.4 del RIC N°04 con su tipo, método y temperatura, sin factor de
// agrupamiento. En ambientes explosivos, t.fEx = 0,85 (RIC N°12, 11.1.5).
export function izCircuito(S, t) {
  const tipo = n(t.tipo, 90); const metodo = t.metodo || 'B1';
  const col = AMPACIDAD[tipo]?.[metodo];
  const i = SECCIONES.indexOf(S);
  if (!col || i < 0 || col[i] == null) return null;
  const ft = factorFt(n(t.temp, 30), tipo, metodo) ?? 1;
  return col[i] * ft * (t.fEx ?? 1); // sin factor de agrupamiento: corrígelo si van varios circuitos juntos
}

// Esquema con neutro a tierra (TN-S, TN-C-S, o sin indicar: en Chile lo habitual es TN-S por neutralización)
export const esquemaTN = (m) => !['TT', 'IT'].includes(m?.suministro?.esquema);

// Automático sugerido para un circuito: el primero normalizado que cubre su corriente (Ib ≤ In), 10 A como mínimo
export const inSugerido = (Ib) => DISYUNTORES.find((x) => x >= Math.max(10, Ib) - 1e-9) ?? null;

// Tiempo máximo de desconexión ante una falla a tierra en esquema TN: 0,4 s con 220 V a tierra (RIC N°05, 8.7.6.2 y
// tabla 5.1), en cualquier lugar de la instalación. La IEC 60364-4-41 (411.3.2.3) admite 5 s en alimentadores y en
// circuitos de más de 32 A, pero el RIC N°05 solo recoge esa excepción para el esquema IT (8.7.8.8.2).
export const T_DESCONEXION = 0.4;
const T_IEC = 5;
// Pasa los 0,4 s del RIC, pero cabe en los 5 s de la IEC: se avisa aparte para que se entienda por qué no cumple
export const soloCumpleIEC = (t, In, distribucion) => t > T_DESCONEXION + 1e-9 && t <= T_IEC && (distribucion || In > 32);

// Tiempo máximo en que abre la protección con la corriente I (A), según su curva típica (selectividad.js)
export function tiempoDespeje({ tipo = 'mcb', In, curva = 'C', Im = 0 }, I) {
  if (!(In > 0) || !(I > 0)) return null;
  const p = tipo === 'mccb' ? { tipo, In, Ir: In, Im: Im > 0 ? Im / In : 10 } : { tipo: 'mcb', In, curva: ['B', 'C', 'D'].includes(curva) ? curva : 'C' };
  const t = tiempos(p, I).tmax;
  return Number.isFinite(t) ? t : Infinity;
}

// Sensibilidad del diferencial de un circuito de la memoria (mA): automático 30 mA, el valor elegido o null (sin diferencial)
export const sensCircuito = (cm = {}) => (cm?.dif === 'no' ? null : n(cm?.dif) > 0 ? n(cm.dif) : 30);

// Revisión de las protecciones de cada tablero y de sus circuitos:
//  - sobrecarga (IEC 60364-4-43, 433.1): Ib ≤ In ≤ Iz;
//  - poder de corte (IEC 60364-4-43, 434.5.1): el de las protecciones del tablero ≥ Ik máxima de su barra;
//  - corte por falla a tierra (RIC N°05, 8.7.6.2 y tabla 5.1): con la Ik mínima al final del tramo la protección abre
//    en 0,4 s o menos. Se informa también si actúa el disparo magnético (instantáneo).
// En esquema TT la protección contra contactos indirectos la da el diferencial: el corte por falla queda como dato.
export function proteccionesTableros(m, r, ik = ikTableros(r)) {
  const tab = r?.tab; if (!tab) return [];
  const z = bucleTableros(r);
  const x = tab.datos?.x ?? 0.08;
  const porNombre = new Map((m.tableros || []).map((t) => [t.id, t]));
  const TN = esquemaTN(m);
  return tab.tableros.map((t) => {
    const a = t.alim; const T = t.tablero;
    const pg = protGeneral(T, a.Id);
    const tipo = pg.tipo; const curva = pg.curva || 'C';
    const Im = tipo === 'mccb' ? pg.Im : 0;
    const disparo = disparoMagnetico({ tipo, In: a.Id, curva, Im });
    const zt = z[t.id];
    const IkMin = zt ? ikMin(zt) : null;
    const tDesp = IkMin != null ? tiempoDespeje({ tipo, In: a.Id, curva, Im }, IkMin * 1000) : null;
    const mg = F.modelo(T.modelo); const mc = F.modelo(T.modeloCirc);
    const tLim = T_DESCONEXION;
    const q = ik[t.id] || {};
    const fuente = porNombre.get(t.id) || {};
    const cableC = { ...cableCircuitos(T), fEx: factorExplosivo(m, T.clasifC) };
    const circuitos = t.circ.map((c, j) => {
      const cm = (fuente.circuitos || [])[j] || {};
      const InEsc = n(cm.In);
      const In = InEsc > 0 ? InEsc : inSugerido(c.I);
      const curvaC = mc && !mc.curvas.includes(cm.curva || 'C') ? mc.curvas[0] : (cm.curva || 'C');
      const Iz = c.Sc > 0 ? izCircuito(c.Sc, cableC) : null;
      const zc = zt && c.L > 0 && c.Sc > 0 ? bucle(zt, c.L, c.Sc, x) : null;
      const IkMinC = zc ? ikMin(zc) : null;
      const disp = disparoMagnetico({ In, curva: curvaC });
      const tC = IkMinC != null ? tiempoDespeje({ In, curva: curvaC }, IkMinC * 1000) : null;
      return {
        nombre: c.nombre || 'Circuito', cant: c.cant, Ib: c.I, In, sugerido: !(InEsc > 0), curva: curvaC, Iz,
        sobrecargaOk: In != null ? c.I <= In + 1e-9 && (Iz == null || In <= Iz + 1e-9) : null,
        IkMin: IkMinC, disparo: disp, magnetico: IkMinC != null && disp ? IkMinC * 1000 >= disp - 1e-9 : null,
        t: tC, tLim, corteOk: tC != null && TN ? tC <= tLim + 1e-9 : null, soloIEC: TN && tC != null && soloCumpleIEC(tC, In, false),
        fueraCatalogo: mc && In ? !F.tieneIn(mc, In) : false,
      };
    });
    // Diferenciales (RIC N°02, 6.2.6; RIC N°10, 5.1.3.5 a 5.1.3.7). Cada circuito elige: automático (30 mA; los
    // trifásicos con su propio tetrapolar), 10, 30 o 300 mA, o sin diferencial; con el mismo número de grupo comparten
    // diferencial. La In del diferencial es la escrita o la normal más chica que cumple el 6.2.6.
    const difs = agruparDiferenciales(t.circ.map((c, j) => {
      const cm = (fuente.circuitos || [])[j] || {};
      const sens = sensCircuito(cm);
      return { key: j, In: circuitos[j].In, n: c.cant || 1, tri: c.tri, sens, grupo: String(cm.difG ?? '').trim(), difIn: n(cm.difIn), tipoDif: cm.difTipo || null };
    }), { InArriba: a.Id });
    difs.forEach((g) => { for (const j of g.keys) circuitos[j].dif = { n: g.n, nombre: g.nombre, In: g.In, sens: g.sens, tipoDif: g.tipoDif, ok: g.ok, polos: g.polos }; });
    const ric02 = verificarTablero({
      nombre: t.nombre, In: a.Id, tri: String(T.fases ?? '3') !== '1', nCirc: t.circ.reduce((s, c) => s + (c.cant || 1), 0), domiciliario: tipoDe(m) === 'vivienda',
      hijos: (t.hijos || []).length, circuitos: t.circ.map((c, j) => ({ nombre: c.nombre, tri: c.tri, n: c.cant || 1, sens: sensCircuito((fuente.circuitos || [])[j]) })), difs, especial: !!m.datos?.ric02especial, S: a.S,
      esquema: m.suministro?.esquema || 'TN',
    });
    // Selectividad de la general con el automático mayor de sus circuitos, hasta la Ik de la barra
    const mayor = circuitos.filter((c) => c.In).sort((x, y) => y.In - x.In)[0];
    let selCirc = null;
    if (mayor && a.Id && mayor.In < a.Id) {
      const B = { tipo: 'mcb', In: mayor.In, curva: mayor.curva, modelo: mc?.id };
      const IkA = q.Ik ? q.Ik * 1000 : 0;
      selCirc = { circuito: mayor.nombre, A: pg, B, ...conFabricante(selectividad({ A: paraCurvas(pg), B, Ik: IkA }), pg, B, q.Ik) };
    }
    return {
      id: t.id, nombre: t.nombre, nivel: t.nivel, tipo, curva, Im, Ib: a.In, In: a.Id, Iz: a.Iz,
      modelo: mg, modeloCirc: mc, pdcInfo: q.pdcInfo || null, fueraCatalogo: mg && a.Id ? !F.tieneIn(mg, a.Id) : false, selCirc,
      sobrecargaOk: a.Id != null && a.Iz != null ? a.In <= a.Id + 1e-9 && a.Id <= a.Iz + 1e-9 : null,
      Ik: q.Ik ?? null, ip: q.Ik ? kappa(q.R, q.X) * Math.SQRT2 * q.Ik : null, pdc: q.pdc ?? null, pdcMin: q.pdcMin ?? null, pdcOk: q.cumplePdc ?? null,
      IkMin, disparo, magnetico: IkMin != null && disparo ? IkMin * 1000 >= disparo - 1e-9 : null,
      t: tDesp, tLim, corteOk: tDesp != null && TN ? tDesp <= tLim + 1e-9 : null, soloIEC: TN && tDesp != null && soloCumpleIEC(tDesp, a.Id, true),
      circuitos, cableC, difs, ric02,
    };
  });
}

// RIC N°02, 6.5.1 y 6.5.2: tablero general según cuántos tableros de distribución hay y a qué distancia están
export function ric02Instalacion(r) {
  return verificarInstalacion((r?.tab?.tableros || []).map((t) => ({ id: t.id, nombre: t.nombre, desde: t.desde || '', L: n(t.tablero.L), nCirc: t.circ.reduce((s, c) => s + (c.cant || 1), 0) })));
}

// El tramo del cortocircuito que llega al tablero raíz debe ser su alimentador (la memoria no lo suma dos veces).
// Devuelve el alimentador del tablero raíz si no aparece en los tramos con el mismo largo y sección.
export function tramoRaizFalta(m, r) {
  const raiz = r?.tab?.tableros.find((t) => t.raiz);
  const L = n(raiz?.tablero.L); const S = raiz?.alim.S;
  if (!raiz || !(L > 0) || !(S > 0)) return null;
  const tramos = m.cc?.tramos || [];
  const esta = tramos.some((x) => Math.abs(n(x.L) - L) < 1e-6 && Math.abs(n(x.S) - S) < 1e-6);
  return esta ? null : { nombre: `Alimentador ${raiz.nombre}`, L, S, tramos: tramos.length };
}

// Pone el alimentador del tablero raíz como último tramo del cortocircuito (lo reemplaza si el último ya era el
// tramo hasta ese tablero, con el mismo nombre o con el mismo largo).
export function usarTramoRaiz(m, r) {
  const f = tramoRaizFalta(m, r); if (!f) return false;
  m.cc ??= {}; m.cc.tramos ??= [];
  const ult = m.cc.tramos[m.cc.tramos.length - 1];
  const nuevo = { L: String(f.L), S: String(f.S), x: String(r.tab.datos?.x ?? 0.08) };
  if (ult && (Math.abs(n(ult.L) - f.L) < 1e-6 || /t\.?\s*g\.?|general|alimentador/i.test(ult.nombre || ''))) Object.assign(ult, nuevo);
  else m.cc.tramos.push({ id: `t${Date.now().toString(36)}`, nombre: f.nombre, ...nuevo });
  return true;
}

// ---------- Huella de cada paso: sus resultados, redondeados ----------
// Al guardar un paso se anota su huella; si después cambia un dato de un paso anterior y los resultados de este
// cambian, el paso queda marcado «revisar».
const red = (x) => (x == null || !Number.isFinite(x) ? x : Number(x.toPrecision(3)));
export function huella(id, m, r, extra = {}) {
  const tab = r?.tab; const ts = tab?.tableros || [];
  let h;
  switch (id) {
    case 'suministro': h = [m.tipo, tab?.datos?.V, tab?.datos?.Vf, tab?.datos?.f, m.cc?.modo, m.cc?.IkEmp, m.cc?.fases, m.cc?.Str, m.cc?.ucc, m.cc?.Ured, m.cc?.Ikred]; break;
    case 'cargas': h = ts.map((t) => [t.id, red(t.Pd), red(t.alim.In), t.circ.length]); break;
    case 'conductores': h = ts.map((t) => [t.id, t.alim.Id, t.alim.S, red(t.pctAcum), t.circ.map((c) => red(c.pctTotal))]); break;
    case 'fp': h = [red(tab?.fp?.fp), red(tab?.fp?.Qc)]; break;
    case 'cc': { const ik = extra.ik || ikTableros(r); h = ts.map((t) => [t.id, red(ik[t.id]?.Ik)]); break; }
    case 'prot': h = (extra.prot || proteccionesTableros(m, r)).map((p) => [p.id, p.In, p.sobrecargaOk, p.pdcOk, p.corteOk, p.circuitos.map((c) => [c.In, c.sobrecargaOk, c.corteOk]), (p.difs || []).map((g) => [g.In, g.ok, g.nCirc])]); break;
    case 'tierra': h = [red(r?.ti?.R), red(r?.ti?.rho), r?.ti?.criterios?.map((c) => c.cumple), red(r?.ti?.pc?.malla?.Em)]; break;
    default: h = [];
  }
  return JSON.stringify(h);
}

// ---------- Estado de cada paso ----------
// estado: 'nocumple' (algo calculado no cumple), 'falta' (falta contenido que exige el RIC N°18 en este paso),
// 'revisar' (se guardó, pero cambió un paso anterior), 'ok' (guardado y al día) o 'listo' (completo, sin guardar).
export function estadoPasos(m, r) {
  const ex = contenidoExigido(m, r);
  const ik = ikTableros(r);
  const prot = proteccionesTableros(m, r, ik);
  const tab = r?.tab; const ts = tab?.tableros || [];
  const guardados = m.pasos || {};
  const problemas = Object.fromEntries(PASOS.map((p) => [p.id, []]));
  const avisos = Object.fromEntries(PASOS.map((p) => [p.id, []]));
  const fmt = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');
  const tTxt = (t) => (Number.isFinite(t) ? `${fmt(t, 2)} s` : 'más de una hora');

  if (tab) {
    for (const t of ts) {
      if (t.alim.In > 0 && t.alim.S == null) problemas.conductores.push(`${t.nombre}: ninguna sección de la tabla 4.4 alcanza con ese método de instalación.`);
      if (!t.cumple3) problemas.conductores.push(`${t.nombre}: caída acumulada ${fmt(t.pctAcum)} % (máximo ${t.limAlim} %).`);
      if (t.alim.IdBajo) problemas.conductores.push(`${t.nombre}: el disyuntor elegido (${t.alim.Id} A) es menor que Ic = ${fmt(t.alim.Ic, 1)} A.`);
      for (const c of t.circ) if (c.cumpleCirc === false) problemas.conductores.push(`${t.nombre}, ${c.nombre || 'circuito'}: caída total ${fmt(c.pctTotal)} % (máximo 5 %).`);
    }
    if (tab.P > 0 && !tab.fp.cumple && !tab.datos.banco) problemas.fp.push(`FP ${fmt(tab.fp.fp, 3)}, menor que 0,93: agrega el banco de condensadores.`);
  }
  const falta = tramoRaizFalta(m, r);
  if (r?.cc && falta) avisos.cc.push(`Los tramos del cortocircuito no incluyen el alimentador del ${ts.find((t) => t.raiz)?.nombre} (${fmt(falta.L, 1)} m, ${fmt(falta.S, 1)} mm²): agrégalo para que la Ik del tablero general sea la real.`);
  for (const p of prot) {
    if (p.sobrecargaOk === false) problemas.prot.push(`${p.nombre}: no se cumple Ib ≤ In ≤ Iz (${fmt(p.Ib, 1)} A, ${p.In} A, ${fmt(p.Iz, 1)} A).`);
    if (p.pdcOk === false) problemas.prot.push(`${p.nombre}: poder de corte ${fmt(p.pdc, 1)} kA, menor que la Ik de ${fmt(p.Ik)} kA.`);
    if (p.corteOk === false) problemas.prot.push(`${p.nombre}: con la Ik mínima (${fmt(p.IkMin * 1000, 0)} A) su protección de ${p.In} A tarda ${tTxt(p.t)} en abrir (máximo ${fmt(p.tLim, 1)} s).`);
    for (const c of p.circuitos) {
      if (c.sobrecargaOk === false) problemas.prot.push(`${p.nombre}, ${c.nombre}: no se cumple Ib ≤ In ≤ Iz (${fmt(c.Ib, 1)} A, ${c.In} A, ${c.Iz == null ? '–' : fmt(c.Iz, 1)} A).`);
      if (c.corteOk === false) problemas.prot.push(`${p.nombre}, ${c.nombre}: con la Ik mínima al final (${fmt(c.IkMin * 1000, 0)} A) el ${c.curva}${c.In} tarda ${tTxt(c.t)} en abrir (máximo ${fmt(c.tLim, 1)} s).`);
    }
    for (const x of p.ric02 || []) if (x.estado === 'no') problemas.prot.push(`${p.nombre}: ${x.texto.replace(/\.$/, '')} (${x.ref.startsWith('RIC') ? x.ref : `RIC N°02, ${x.ref}`}).`);
  }
  const porId = new Map(prot.map((p) => [p.id, p]));
  for (const p of prot) {
    const mayor = Math.max(0, ...p.circuitos.map((c) => c.In || 0));
    if (p.In && mayor > p.In) avisos.prot.push(`${p.nombre}: su protección general (${p.In} A) es menor que un automático de sus circuitos (${mayor} A); aguas arriba debe ir la mayor.`);
    const padre = ts.find((t) => t.id === p.id)?.desde;
    const pp = padre && porId.get(padre);
    if (pp?.In && p.In && p.In >= pp.In) avisos.prot.push(`${p.nombre}: su protección (${p.In} A) no es menor que la del ${pp.nombre} (${pp.In} A), que lo alimenta.`);
  }
  // RIC N°10, 5.2 d) y e): en viviendas, 16 A como mínimo en enchufes de cocina o lavadero y en horno o cocina eléctrica
  if (tipoDe(m) === 'vivienda') {
    for (const p of prot) for (const c of p.circuitos) {
      if (c.In && c.In < 16 && /cocina|lavadero|horno/i.test(c.nombre) && !/ilumina|alumbrado|luces/i.test(c.nombre)) avisos.prot.push(`${p.nombre}, ${c.nombre}: queda con ${c.In} A. En una vivienda el circuito exclusivo de enchufes de cocina o lavadero, y el del horno o cocina eléctrica, son de 16 A como mínimo (RIC N°10, 5.2 d y e).`);
    }
  }
  const segun = (s) => (s.fuente ? ' según la tabla del fabricante' : '');
  for (const s of selectividadTableros(r, ik)) if (s.s && s.s.tipo !== 'total') avisos.prot.push(`Selectividad ${s.s.tipo === 'parcial' ? 'parcial' : 'nula'} entre ${s.arriba} y ${s.abajo}${segun(s.s)}.`);
  for (const p of prot) {
    if (p.fueraCatalogo) avisos.prot.push(`${p.nombre}: el ${p.modelo.nombre} no viene en ${p.In} A en el catálogo (${p.modelo.In.join(', ')} A).`);
    const fuera = p.circuitos.filter((c) => c.fueraCatalogo).map((c) => `${c.In} A`);
    if (fuera.length) avisos.prot.push(`${p.nombre}: el ${p.modeloCirc.nombre} no viene en ${[...new Set(fuera)].join(', ')} en el catálogo.`);
    const sc = p.selCirc;
    if (sc?.s?.fuente && sc.s.tipo !== 'total') avisos.prot.push(`${p.nombre}: selectividad ${sc.s.tipo === 'parcial' ? 'parcial' : 'nula'} entre su general y el automático de ${sc.B.In} A (${sc.circuito})${segun(sc.s)}.`);
  }
  for (const c of r?.ti?.criterios || []) if (!c.cumple) problemas.tierra.push(`Resistencia de ${fmt(r.ti.R)} Ω: ${c.texto} pide ${fmt(c.max, 1)} Ω como máximo.`);
  if (r?.ti?.pc && !(r.ti.pc.cumpleContacto && r.ti.pc.cumplePaso)) problemas.tierra.push('Las tensiones de paso o contacto de la malla superan lo tolerable.');

  return PASOS.map((p, i) => {
    const items = ex.items.filter((x) => pasoDeItem(x.id) === p.id);
    const faltan = items.filter((x) => x.estado === 'falta');
    const g = guardados[p.id];
    const actual = huella(p.id, m, r, { ik, prot });
    const revisar = !!g && g.huella !== actual;
    const estado = problemas[p.id].length ? 'nocumple' : faltan.length ? 'falta' : revisar ? 'revisar' : g ? 'ok' : 'listo';
    return { ...p, n: i + 1, items, faltan, problemas: problemas[p.id].map(punto1), avisos: avisos[p.id].map(punto1), guardado: g || null, revisar, estado, huella: actual };
  });
}

// Los nombres de tableros terminan en punto (T.D.A.): sin doble punto al final de la frase
const punto1 = (x) => x.replace(/\.\.(\s|$)/g, '.$1');

// Guarda el paso: anota su huella y la fecha (los pasos siguientes que ya estaban guardados no se tocan; si sus
// resultados cambiaron, quedan en «revisar»)
export function guardarPaso(m, r, id, fecha = new Date().toISOString()) {
  m.pasos ??= {};
  m.pasos[id] = { huella: huella(id, m, r), fecha };
  return m.pasos[id];
}

// Datos que el paso recibe de los anteriores (para mostrarlos arriba de cada paso)
export function entradas(id, m, r) {
  const tab = r?.tab; const ts = tab?.tableros || [];
  const f = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ','));
  const cc = m.cc || {};
  const fuente = cc.modo === 'empalme' ? (n(cc.IkEmp) > 0 ? `Ik ${f(n(cc.IkEmp))} kA en el empalme (distribuidora)` : 'falta la Ik del empalme')
    : n(cc.Str) > 0 ? `transformador ${f(n(cc.Str), 0)} kVA, ucc ${f(n(cc.ucc, 4), 1)} %` : 'faltan los datos del transformador';
  const ik = ikTableros(r);
  switch (id) {
    case 'cargas': return [['Tensión (paso 1)', `${f(tab?.datos?.V, 0)} V entre fases, ${f(tab?.datos?.Vf, 0)} V fase-neutro`]];
    case 'conductores': return ts.map((t) => [`${t.nombre} (paso 2)`, `${f(t.Pd / 1000)} kW, In ${f(t.alim.In, 1)} A`]);
    case 'fp': return [['Demanda (paso 2)', `${f((tab?.P || 0) / 1000)} kW y ${f((tab?.Q || 0) / 1000)} kvar`]];
    case 'cc': return [['Fuente (paso 1)', fuente], ...ts.map((t) => [`Alimentador ${t.nombre} (paso 3)`, t.alim.S ? `${f(n(t.tablero.L), 1)} m en ${f(t.alim.S, 1)} mm²` : '–'])];
    case 'prot': return ts.map((t) => [`${t.nombre} (pasos 3 y 5)`, `Ib ${f(t.alim.In, 1)} A · In ${t.alim.Id ?? '–'} A · Iz ${f(t.alim.Iz, 1)} A · Ik ${f(ik[t.id]?.Ik)} kA`]);
    case 'tierra': return [['Corriente de falla (paso 5)', r?.cc ? `${f(r.cc.Ik3)} kA (Ik3 en el último tramo), o la falla a tierra que informe la distribuidora` : 'sin cortocircuito: completa el paso 5']];
    default: return [];
  }
}

// ---------- Banco de condensadores en el tablero general ----------
// Si la memoria lleva banco (Datos generales) y hace falta compensar: banco normalizado y escalones (como la
// calculadora Compensación de reactivos), su corriente nominal, y el circuito que lo alimenta desde el T.G.:
// conductores y medio de desconexión de 135 % de la corriente nominal como mínimo (RIC N°07, 6.2.4 y 6.2.6) y
// protección de sobrecorriente en cada fase, tan baja como sea posible (6.2.5): el disyuntor normalizado siguiente
// a 1,35 · In, curva D por la corriente de conexión. El cable se elige con la tabla 4.4 del RIC N°04 con el método
// y la temperatura del T.G., para que su capacidad cubra la protección.
export function bancoMemoria(r) {
  const tab = r?.tab; const d = tab?.datos;
  if (!tab || !d?.banco || !(tab.P > 0) || !(tab.fp?.Qc > 0)) return null;
  const raiz = tab.tableros.find((t) => t.raiz);
  if (!raiz) return null;
  const c = compensacion({ P: tab.P / 1000, fp: tab.fp.fp, fpObj: d.fpObj, V: d.V, f: d.f });
  if (!c || !(c.banco > 0)) return null;
  const T = raiz.tablero;
  const k = circuitoBanco({ kvar: c.banco, V: d.V, protecciones: DISYUNTORES, secciones: (T.serie || 'mm2') === 'awg' ? SERIE_AWG : SERIE_MM2, iz: (S) => izCircuito(S, { ...T, fEx: raiz.alim.fEx }) });
  return { ...k, tablero: raiz.id, Qc: tab.fp.Qc / 1000, fpFinal: c.fpFinal, capacitivo: c.capacitivo, finalCumple: c.finalCumple, Qmax: c.Qmax, automatico: c.automatico, escalones: c.escalones };
}

// ---------- Unilineal desde la memoria ----------
// Arma los nodos y los resultados con el formato de unilineal-arbol.js, pero con los números de la memoria (no
// recalcula nada): así el diagrama muestra lo mismo que las tablas.
export function unilinealDesdeMemoria(m, r, prot = proteccionesTableros(m, r)) {
  const tab = r?.tab; const cc = m.cc || {};
  const tri = cc.modo === 'empalme' ? String(cc.fases ?? '3') !== '1' : true;
  const fuente = cc.modo === 'empalme'
    ? { modo: 'empalme', tri, U: tri ? tab?.datos?.V : tab?.datos?.Vf, Ik: n(cc.IkEmp) }
    : { modo: 'trafo', tri: true, U: n(cc.U2, 400), S: n(cc.Str), ucc: n(cc.ucc, 4) };
  const nodos = []; const res = {};
  const P = new Map(prot.map((p) => [p.id, p]));
  for (const t of tab?.tableros || []) {
    const p = P.get(t.id) || {};
    const T = t.tablero;
    const nC = t.circ.reduce((s, c) => s + (c.cant || 1), 0);
    nodos.push({ id: t.id, padre: t.desde || null, nombre: t.nombre, tipo: 'tablero', fases: String(T.fases ?? '3') === '1' ? 'mono' : 'tri',
      pilotos: !(tipoDe(m) === 'vivienda' && nC <= 3 && !(t.hijos || []).length), instrumentos: (t.alim.Id || 0) >= 100, difGeneral: m.datos?.ric02especial && t.circ.length ? 300 : null,
      L: n(T.L), S: t.alim.S, material: 'cu', In: t.alim.Id, curva: p.tipo === 'mccb' ? (p.modelo ? p.modelo.nombre.replace(/^ComPacT /, '') : 'caja moldeada') : (p.curva || T.curva || 'C'), icu: p.pdc ?? (n(T.pdc) || null) });
    res[t.id] = { P: t.Pd / 1000, I: t.alim.In, total: t.pctAcum, caida: t.alim.pct, Ik: p.Ik ?? null, ip: p.ip ?? null };
    t.circ.forEach((c, j) => {
      const id = `${t.id}~${j}`;
      const pc = p.circuitos?.[j] || {};
      const df = pc.dif;
      nodos.push({ id, padre: t.id, nombre: `${c.cant > 1 ? `${c.cant}× ` : ''}${c.nombre || 'Circuito'}`, tipo: 'circuito', fases: c.tri ? 'tri' : 'mono',
        L: c.L, S: c.Sc || 0, material: 'cu', kW: (c.P * c.cant) / 1000, In: pc.In, curva: pc.curva || 'C', cant: c.cant, dif: df?.sens || null, difTipo: df?.tipoDif || null });
      res[id] = { total: c.pctTotal ?? null, P: (c.P * c.cant) / 1000, uni: df ? { difG: `${t.id}-${df.n}`, difIn: df.In, difOk: df.ok, difPolos: df.polos } : undefined };
    });
  }
  // Banco de condensadores: una salida más del tablero general, sin número de circuito
  const b = bancoMemoria(r);
  if (b) {
    const id = `${b.tablero}~banco`;
    nodos.push({ id, padre: b.tablero, nombre: 'Banco de condensadores', tipo: 'circuito', fases: 'tri', L: 0, S: b.S || 0, material: 'cu', In: b.prot, curva: b.curva,
      banco: { kvar: b.kvar, Qc: b.Qc, pasos: b.automatico && b.escalones ? b.escalones.pasos : null } });
    res[id] = { total: null, P: 0 };
  }
  return { d: { fuente, nodos }, r: { res } };
}

// Poder de corte normalizado siguiente a una Ik (kA)
export const pdcPara = (Ik) => PODER_CORTE.find((v) => v >= Ik - 1e-9) ?? null;

// ---------- Ejemplo completo: local comercial con empalme en baja tensión ----------
// Proyecto de ejemplo que recorre todos los pasos: la Ik del empalme es la que informaría la distribuidora,
// los circuitos tienen largo y sección para la caída y la Ik mínima, y la puesta a tierra usa las mismas
// mediciones de terreno del ejemplo del taller (ajustadas con el módulo SEV).
let k = 0;
const id = () => `l${(++k).toString(36)}`;
const c = (nombre, centros, W, fp, { eta = 1, fases = 1, cant = 1, L = '', S = '', In = '', curva = '' } = {}) => ({ id: id(), nombre, cant: String(cant), centros: String(centros), W: String(W), fp: String(fp), eta: String(eta), fases: String(fases), L: String(L), S: String(S), In: String(In), curva });
const tab = (tid, nombre, desde, L, circuitos, extra = {}) => ({ id: tid, nombre, desde, fases: '3', fd: '1', L: String(L), metodo: 'B1', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', circuitos, ...extra });
export function ejemploLocal(tierraEjemplo) {
  k = 0;
  const m = {
    info: { proyecto: 'Minimarket con panadería (ejemplo)', cliente: '', direccion: 'Av. Ejemplo 1234', autor: '' },
    tipo: 'comercio', sistemas: {},
    desc: {
      finalidad: 'Alimentar un minimarket con panadería: sala de ventas, bodega, cámara de frío, horno y climatización.',
      funcionamiento: 'Empalme aéreo trifásico en baja tensión. Desde el medidor, el alimentador llega al tablero general (T.G.), que alimenta el tablero de alumbrado y enchufes (T.D.A.), el de fuerza (T.D.F.) y el de climatización (T.D.C.). Atiende de 8 a 22 h.',
      comuna: 'Ejemplo, Región de Ñuble', coordenadas: '18H 760250 E, 5945120 N (WGS84)',
    },
    suministro: { distribuidora: 'Distribuidora de ejemplo', empalme: 'Aéreo trifásico 3 × 63 A', cliente: '', kW: '', esquema: 'TN-S' },
    distancias: { trabajo: 'si', mando: 'si', gas: 'na', subt: 'na', cruce: 'si', bandeja: 'na', banos: 'si', empalmes: 'si', zonas: 'na' },
    datos: { V: '380', Vf: '220', f: '50', fpObj: '0.95', rho: '0.0225', x: '0.08', banco: false },
    tableros: [
      tab('tg', 'T.G.', '', 15, [], { pdc: '10', Id: '63', curva: 'D' }),
      tab('tda', 'T.D.A.', 'tg', 20, [
        c('Alumbrado sala de ventas', 20, 40, 0.95, { cant: 2, L: 30, S: 1.5, In: 10, curva: 'C' }),
        c('Alumbrado bodega y baños', 10, 36, 0.95, { L: 25, S: 1.5, In: 10, curva: 'C' }),
        c('Enchufes generales', 6, 250, 0.95, { cant: 2, L: 30, S: 2.5, In: 16, curva: 'C' }),
        c('Letrero luminoso', 1, 300, 0.9, { L: 15, S: 1.5, In: 10, curva: 'C' }),
      ], { pdc: '6', Id: '25' }),
      tab('tdf', 'T.D.F.', 'tg', 12, [
        c('Horno panadero', 1, 9000, 1, { fases: 3, L: 10, S: 4, In: 16, curva: 'C' }),
        c('Cámara de frío', 1, 3000, 0.82, { eta: 0.85, fases: 3, L: 15, S: 2.5, In: 16, curva: 'D' }),
        c('Vitrinas refrigeradas', 3, 600, 0.85, { L: 20, S: 2.5, In: 16, curva: 'C' }),
        c('Amasadora', 1, 2200, 0.83, { eta: 0.84, fases: 3, L: 8, S: 2.5, In: 10, curva: 'D' }),
      ], { pdc: '6' }),
      tab('tdc', 'T.D.C.', 'tg', 18, [
        c('Aire acondicionado (equipo trifásico)', 1, 7000, 0.9, { fases: 3, L: 12, S: 2.5, In: 16, curva: 'C' }),
      ], { pdc: '6', Id: '25' }),
    ],
    cc: { modo: 'empalme', fases: '3', IkEmp: '5', c: '1.05', Ured: '12', Ikred: '10', Str: '', ucc: '4', Pcu: '', U2: '400', tArco: '', tramos: [
      { id: id(), nombre: 'Alimentador T.G.', L: '15', S: '', x: '0.08' },
    ] },
    canalizaciones: [
      { id: id(), nombre: 'Alimentador: empalme a T.G.', conductor: 'RV-K', ducto: 'Tubería conduit PVC', largo: '15', tipo: 'Embutida' },
      { id: id(), nombre: 'Subalimentadores T.D.A., T.D.F. y T.D.C.', conductor: 'RV-K', ducto: 'Tubería conduit PVC', largo: '50', tipo: 'Embutida' },
      { id: id(), nombre: 'Circuitos', conductor: 'H07Z1-K (libre de halógenos)', ducto: 'Tubería conduit PVC 20 y 25 mm', largo: '300', tipo: 'Embutida y sobrepuesta' },
    ],
    bandeja: { ancho: '', alto: '', cables: [] },
    iluminacion: [
      { id: id(), nombre: 'Sala de ventas', recinto: 'com-ventas', a: '16', b: '10', h: '3', flujo: '4000', potencia: '40', Em: '' },
      { id: id(), nombre: 'Bodega', recinto: 'bod-almacen', a: '8', b: '6', h: '3', flujo: '3600', potencia: '36', Em: '' },
    ],
    tierra: { ...tierraEjemplo, electrodo: 'malla', subestacion: false, cond62: false, A: '6', B: '6', he: '0.6', ret: '2', Sc: '', union: 'exotermica', t: '0.5', If: '', VS: '50', I0: '0.3', rhoManual: '', nB: '4', Lr: '3',
      metodo: 'schlumberger', fechaMed: '2026-11-20', instrumento: 'Telurómetro de ejemplo, calibración vigente', rptFecha: '2026-12-01',
      ubicacion: 'Patio de servicio, junto al T.G.', registro: 'Cámara de registro de 30 × 30 cm', conexion: 'BT', interconexion: 'Barra equipotencial del T.G.' },
    especificaciones: { items: [{ id: id(), componente: 'Automáticos modulares', caracteristicas: 'Curvas C y D, 6 kA', norma: 'IEC 60898-1, certificado SEC' }] },
    laminas: [{ id: id(), titulo: 'Lámina 1: planta de alumbrado y enchufes' }, { id: id(), titulo: 'Lámina 2: diagramas unilineales y cuadros de carga' }],
    cubicacion: [],
    emergencia: { grupo: '1', circuitos: [] },
  };
  usarTramoRaiz(m, calcularMemoria(m)); // el tramo hasta el T.G. es su alimentador, con la sección que resulta
  return m;
}
