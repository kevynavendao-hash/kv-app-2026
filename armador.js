// Armador del tablero: arma solo la vista frontal de cada tablero del proyecto (o del árbol de tableros) con sus
// equipos en riel DIN —general, diferenciales, automáticos, luces piloto e instrumentos—, los peines y el cableado
// con los colores del RIC N°04, 5.32 (fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco, protección verde o
// verde/amarillo), y lo revisa con el RIC N°02:
//  - 4.7, 6.6.2 y 6.5.3: general de corte omnipolar (en tetrapolares, los 4 polos protegidos).
//  - 6.6.3: servicios distintos (fuerza, climatización, alumbrado) agrupados en secciones, con general omnipolar
//    propia en los servicios de 4 o más circuitos.
//  - 6.1.16.3: 25 % de reserva en riel por cada servicio. 6.1.16.1 y 6.2.12: bandejas y regleta desde 8 circuitos.
//  - 6.2.4 y 6.2.5: nada de dispositivo a dispositivo salvo protección → diferencial; de una protección a varios
//    equipos con peine o barra de distribución (repartidor si están en rieles distintos), peines protegidos por la
//    protección que los alimenta y con el 100 % de sus accesorios. El RIC acepta cualquiera de los dos: el repartidor
//    se puede pedir aunque un peine alcance (ajuste «repartidor»). Lleva los polos de la general: 2 en monofásico y
//    4 en trifásico.
//  - 6.2.2: cableado interno según la tabla 4.4 del RIC N°04, método A1. 6.2.3: barras desnudas con barrera.
//  - 6.2.9: barras y peines en orden azul, negro, rojo (R-S-T) de izquierda a derecha y de arriba abajo.
//  - 6.2.13 a 6.2.15: instrumentos desde 100 A; luces piloto en cada fase desde la entrada, con protección ≤ 10 A.
//  - 6.3.2: alimentación por arriba (contactos fijos). 6.1.22: mandos entre 0,45 m y 2,0 m del piso.
// Reparte los circuitos monofásicos entre las fases. Se ajusta a mano (módulos, rieles, orden, fase). Funciones puras.
import { servicioDe, barraPara } from './ric02.js';
import { TIPOS_INSTALACION } from './instalacion.js';
import { SECCIONES, AMPACIDAD } from './data.js';

export const MOD_MM = 18; // ancho de un módulo DIN (DIN 43880)
export const ANCHOS = [12, 18, 24]; // módulos por riel de las cajas y gabinetes modulares más comunes
export const FILAS_MAX = 8;
export const RESERVA = 0.25; // RIC N°02, 6.1.16.3
export const PASO_MM = 180; // distancia entre rieles
export const SERVICIOS = ['fuerza', 'climatización', 'alumbrado'];

// RIC N°04, 5.32
export const COLORES = { L1: '#1d5fd1', L2: '#1b1b1b', L3: '#d4232b', N: '#ffffff', PE: '#1f9a3b' };
export const NOMBRE_COLOR = { L1: 'azul', L2: 'negro', L3: 'rojo', N: 'blanco', PE: 'verde/amarillo' };
export const FASE_TXT = { L1: 'Fase 1 (R)', L2: 'Fase 2 (S)', L3: 'Fase 3 (T)' };

const num = (x) => { const v = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(v) ? v : 0; };
const fmt = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });
// Los C120 y NG125 ocupan 1,5 módulos por polo; los demás automáticos modulares, uno.
const anchoPolo = (familia) => (familia === 'C120' || familia === 'NG125' ? 1.5 : 1);
const PROT_NORMAL = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630];
const inSugerido = (I) => PROT_NORMAL.find((x) => x >= Math.max(10, I || 0) - 1e-9) ?? null;
export const IN_SECCION = PROT_NORMAL;

// Cableado interno (RIC N°02, 6.2.2): sección con capacidad ≥ In de la protección que lo protege, tabla 4.4 del
// RIC N°04 con el método A1 (conductores de 70 °C). Sobre 160 A conviene barra (6.2.10, tabla 2.3).
const MM2 = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
export function seccionInterna(In) {
  if (!(In > 0)) return null;
  return MM2.find((s) => (AMPACIDAD[70].A1[SECCIONES.indexOf(s)] ?? 0) >= In - 1e-9) ?? null;
}
const cableTxt = (In) => {
  const S = seccionInterna(In);
  if (In > 160) { const b = barraPara(In); return b ? `barra ${b.dim} mm${b.n !== '1 barra' ? ` (${b.n})` : ''}` : 'barra'; }
  return S ? `${fmt(S)} mm²` : '–';
};

// ---------- Datos de entrada ----------
// Un tablero para armar:
// { id, nombre, tri, In, tipoGeneral ('mcb'|'mccb'), curva, modeloG, familiaG, modeloC, familiaC, pilotos, instrumentos,
//   difGeneral (mA o null), S (alimentador mm²), icuMin (kA, poder de corte mínimo en la barra),
//   salidas: [{ key, nombre, tri, In, curva, cant, kW, fase ('L1'|'L2'|'L3', opcional),
//     dif: { key, nombre, In, sens, polos, tm (A de la termomagnética propia antes del diferencial, opcional) } | null, sub }] }

// Desde la memoria del proyecto (pasos.js, proteccionesTableros): mismos números que las tablas y el unilineal.
export function tablerosDesdeMemoria(m, r, prot = []) {
  const tab = r?.tab; if (!tab) return [];
  const P = new Map(prot.map((p) => [p.id, p]));
  return tab.tableros.map((t) => {
    const p = P.get(t.id) || {};
    const T = t.tablero || {};
    const tri = String(T.fases ?? '3') !== '1';
    const hijos = tab.tableros.filter((x) => x.desde === t.id);
    const nC = t.circ.reduce((s, c) => s + (c.cant || 1), 0);
    const salidas = t.circ.map((c, j) => {
      const pc = p.circuitos?.[j] || {};
      const df = pc.dif;
      return { key: `${t.id}~${j}`, nombre: c.nombre || `Circuito ${j + 1}`, tri: !!c.tri, In: pc.In ?? inSugerido(c.I), curva: pc.curva || 'C', cant: c.cant || 1,
        kW: ((c.P || 0) * (c.cant || 1)) / 1000, dif: df ? { key: `${t.id}-${df.n}`, nombre: df.nombre ?? String(df.n), In: df.In, sens: df.sens, polos: df.polos, tipoDif: df.tipoDif || null } : null };
    });
    for (const h of hijos) {
      const ph = P.get(h.id) || {};
      salidas.push({ key: `${t.id}>${h.id}`, nombre: h.nombre, sub: true, tri: String(h.tablero?.fases ?? '3') !== '1', In: h.alim?.Id ?? null,
        curva: ph.tipo === 'mccb' ? '' : (ph.curva || 'C'), tipo: ph.tipo, familia: ph.modelo?.sel, kW: (h.Pd || 0) / 1000, cant: 1, dif: null });
    }
    return {
      id: t.id, nombre: t.nombre || 'Tablero', tri, In: t.alim?.Id ?? null, tipoGeneral: p.tipo || 'mcb', curva: p.curva || 'C',
      modeloG: p.modelo?.nombre || '', familiaG: p.modelo?.sel || '', modeloC: p.modeloCirc?.nombre || '', familiaC: p.modeloCirc?.sel || '',
      pilotos: !(m?.tipo === 'vivienda' && nC <= 3 && !hijos.length), instrumentos: (t.alim?.Id || 0) >= 100,
      difGeneral: m?.datos?.ric02especial && t.circ.length ? 300 : null, S: t.alim?.S ?? null, icuMin: p.pdcMin ?? null, salidas,
      // Memoria que viene de una feria, evento o carro de comida: las termomagnéticas cortan fase y neutro (RIC N°11, 17.4.2.4)
      ...(TIPOS_INSTALACION[m?.tipoInstalacion]?.provisorio === 'feria' ? { cortaNeutro: true } : {}),
    };
  });
}

// Desde el árbol de tableros (tableros.js, calcularArbol)
export function tablerosDesdeArbol(d, r) {
  const nodos = d?.nodos || [];
  return nodos.filter((n) => n.tipo === 'tablero' && r?.res?.[n.id]).map((t) => {
    const x = r.res[t.id];
    const hs = nodos.filter((h) => h.padre === t.id);
    const salidas = hs.map((h) => {
      const y = r.res[h.id] || {};
      if (h.tipo === 'tablero') return { key: `${t.id}>${h.id}`, nombre: h.nombre, sub: true, tri: !!y.tri, In: num(h.In) || inSugerido(y.I), curva: h.curva || 'C', kW: y.P || 0, cant: 1, dif: null };
      const u = y.uni;
      return { key: h.id, nombre: h.nombre || 'Circuito', tri: !!y.tri, In: num(h.In) || inSugerido(y.I), curva: h.curva || 'C', cant: 1, kW: y.P || 0,
        dif: u && num(h.dif) > 0 ? { key: u.difG, nombre: u.difG.split('-').pop(), In: u.difIn, sens: num(h.dif), polos: u.difPolos, tm: u.difTM || null } : null };
    });
    const In = num(t.In) || inSugerido(x.I);
    return { id: t.id, nombre: t.nombre || 'Tablero', tri: !!x.tri, In, tipoGeneral: In > 125 ? 'mccb' : 'mcb', curva: t.curva || 'C',
      modeloG: '', familiaG: '', modeloC: '', familiaC: '', pilotos: !!x.uni?.pilotos, instrumentos: !!x.uni?.instrumentos, difGeneral: null,
      S: num(t.S) || null, icuMin: x.icu ?? null, salidas };
  });
}

// Desde «Nueva instalación» (instalacion.js, calcularInstalacion): un solo tablero, el T.D.A. que sale del empalme, con
// los mismos circuitos, diferenciales y fases que su unilineal. p: parámetros (paramsDesdeEstado).
export function tablerosDesdeInstalacion(r, p = {}) {
  if (!r?.circuitos?.length) return [];
  const tri = p.sistema === 'tri';
  const salidas = r.circuitos.map((c, j) => ({
    key: c.id || `C${j + 1}`, nombre: c.nombre || (c.tipo === 'Equipo dedicado' && c.partes?.[0]?.nombre) || c.tipo || `Circuito ${j + 1}`,
    tri: !!c.trifasico && tri, In: c.In ?? null, curva: c.curva || 'C', cant: 1, kW: (c.W || 0) / 1000, fase: tri ? c.fase || null : null,
    dif: c.dif ? { key: `inst-${c.dif.n}`, nombre: String(c.dif.n), In: c.dif.In, sens: c.dif.sens || 30, polos: c.dif.polos, tipoDif: c.dif.tipoDif || null } : null,
  }));
  // Ferias, eventos y carros de comida: las termomagnéticas cortan fases y neutro (RIC N°11, 17.4.2.4)
  const cortaNeutro = TIPOS_INSTALACION[p.tipo]?.provisorio === 'feria';
  if (r.banco?.prot) salidas.push({ key: 'banco', nombre: `Banco de condensadores ${r.banco.kvar} kvar`, tri: true, In: r.banco.prot, curva: 'D', cant: 1, kW: 0, dif: null });
  const In = r.InGeneral ?? null;
  return [{
    id: 'inst', nombre: 'T.D.A.', tri, In, tipoGeneral: In > 125 ? 'mccb' : 'mcb', curva: 'C', modeloG: '', familiaG: '', modeloC: '', familiaC: '',
    pilotos: !(p.tipo === 'vivienda' && r.circuitos.length <= 3), instrumentos: (In || 0) >= 100, difGeneral: null,
    S: r.alimentador?.Smm ?? null, icuMin: null, salidas, cortaNeutro,
  }];
}

// ---------- Equipos y bloques ----------
// Un bloque es lo que va junto en el riel: la general (con su diferencial general y su repartidor), las luces piloto
// con su protección, la general de cada sección (6.6.3), cada diferencial con sus automáticos, cada automático sin
// diferencial y cada salida a subtablero. rep: bloques que llevan repartidor (barra de distribución modular).
function bloquesDe(t, aj = {}, rep = new Set(), disp = 'grupos') {
  const fasesTab = t.tri ? ['L1', 'L2', 'L3'] : ['L'];
  const polosMono = aj.polosMono === 2 || t.cortaNeutro ? 2 : 1;
  const wC = anchoPolo(t.familiaC);
  const bloques = [];
  const condGeneral = [...fasesTab, 'N'];
  const repartidor = (In) => ({ tipo: 'repartidor', polos: condGeneral.length, cond: condGeneral, mod: condGeneral.length === 4 ? 6 : 4, et1: '', et2: 'Repartidor', rol: 'repartidor', In });
  const gen = { id: 'gen', tipo: 'gen', nombre: 'Protección general', devs: [] };
  const mccb = t.tipoGeneral === 'mccb';
  gen.devs.push({ tipo: mccb ? 'mccb' : 'general', polos: condGeneral.length, cond: condGeneral,
    mod: mccb ? (t.tri ? 6 : 4) : condGeneral.length * anchoPolo(t.familiaG), et1: t.In ? (mccb ? `${t.In} A` : `${t.curva || 'C'}${t.In}`) : 'General',
    et2: t.modeloG || (mccb ? 'Caja moldeada' : 'General'), rol: 'general', In: t.In, curva: t.curva || 'C' });
  if (t.difGeneral) gen.devs.push({ tipo: 'dif', polos: condGeneral.length, cond: condGeneral, mod: condGeneral.length, et1: `${t.In ? `${t.In} A` : ''}`, et2: `${t.difGeneral} mA`, rol: 'difGeneral', In: t.In, sens: t.difGeneral });
  if (rep.has('gen')) gen.devs.push(repartidor(t.In));
  bloques.push(gen);
  if (t.pilotos || t.instrumentos) {
    const s = { id: 'senal', tipo: 'senal', nombre: t.instrumentos ? 'Luces piloto e instrumentos' : 'Luces piloto', devs: [] };
    s.devs.push({ tipo: 'mcb', polos: fasesTab.length, cond: fasesTab, mod: fasesTab.length * wC, et1: 'C10', et2: 'Pilotos', rol: 'pilotoProt', In: 10, curva: 'C' });
    if (t.pilotos) for (const f of fasesTab) s.devs.push({ tipo: 'piloto', polos: 1, cond: [f], mod: 1, et1: '', et2: '', rol: 'piloto', fase: f });
    if (t.instrumentos) s.devs.push({ tipo: 'medidor', polos: fasesTab.length, cond: fasesTab, mod: 4, et1: 'V · A', et2: 'Multimedidor', rol: 'medidor' });
    bloques.push(s);
  }
  // Circuitos: numerados en el orden del proyecto, cada copia de un circuito repetido es un automático
  let nCirc = 0;
  const porDif = new Map();
  const cuenta = {};
  for (const sa of t.salidas || []) {
    const cant = Math.max(1, sa.cant || 1);
    const servicio = sa.sub ? null : servicioDe({ nombre: sa.nombre, tri: sa.tri });
    if (servicio) cuenta[servicio] = (cuenta[servicio] || 0) + cant;
    const mcbs = [];
    // Sin diferencial, el neutro del circuito sale del peine de la general: automático de fase y neutro
    const polosM = sa.dif ? polosMono : 2;
    for (let i = 0; i < cant; i++) {
      const tri = !!sa.tri && t.tri;
      const n = sa.sub ? null : ++nCirc;
      const subMccb = sa.sub && sa.tipo === 'mccb';
      const cond = sa.sub ? (tri ? ['L1', 'L2', 'L3', 'N'] : ['F', 'N']) : tri ? (t.cortaNeutro ? ['L1', 'L2', 'L3', 'N'] : ['L1', 'L2', 'L3']) : polosM === 2 ? ['F', 'N'] : ['F'];
      mcbs.push({ tipo: subMccb ? 'mccb' : 'mcb', polos: cond.length, cond, mod: subMccb ? (tri ? 6 : 4) : cond.length * (sa.sub ? anchoPolo(sa.familia) : wC),
        et1: sa.In ? (subMccb ? `${sa.In} A` : `${sa.curva || 'C'}${sa.In}`) : '–', et2: sa.sub ? `→ ${sa.nombre}` : (cant > 1 ? `${sa.nombre} ${i + 1}` : sa.nombre),
        rol: sa.sub ? 'sub' : 'circuito', n, nombre: sa.nombre + (cant > 1 ? ` (${i + 1}/${cant})` : ''), In: sa.In, curva: sa.curva, tri, kW: (sa.kW || 0) / cant, key: sa.key, servicio });
    }
    if (sa.dif) {
      let b = porDif.get(sa.dif.key);
      if (!b) {
        const tri = mcbs.some((x) => x.tri) || sa.dif.polos === 4;
        const cond = tri ? ['L1', 'L2', 'L3', 'N'] : ['F', 'N'];
        b = { id: `d:${sa.dif.key}`, tipo: 'dif', nombre: `Diferencial ${sa.dif.nombre}`, servicios: {}, faseDato: sa.fase || null, devs: [{ tipo: 'dif', polos: cond.length, cond, mod: cond.length, et1: sa.dif.In ? `${sa.dif.In} A` : '–', et2: `${sa.dif.sens} mA`, rol: 'dif', In: sa.dif.In, sens: sa.dif.sens, tipoDif: sa.dif.tipoDif || null, nombre: sa.dif.nombre, grupoDif: `d:${sa.dif.key}` }] };
        // Termomagnética propia antes del diferencial (RIC N°02, 6.2.6): va primero y llega al diferencial por cable (6.2.4.1)
        if (Number(sa.dif.tm) > 0) b.devs.unshift({ tipo: 'mcb', polos: cond.length, cond: [...cond], mod: cond.length * wC, et1: `${t.curva || 'C'}${sa.dif.tm}`, et2: 'Antes dif.', rol: 'difTM', In: Number(sa.dif.tm), curva: t.curva || 'C', grupoDif: `d:${sa.dif.key}` });
        porDif.set(sa.dif.key, b); bloques.push(b);
      }
      b.devs.push(...mcbs);
      b.servicios[servicio] = (b.servicios[servicio] || 0) + cant;
    } else {
      bloques.push({ id: `${sa.sub ? 's' : 'c'}:${sa.key}`, tipo: sa.sub ? 'sub' : 'circ', nombre: sa.sub ? `Salida a ${sa.nombre}` : sa.nombre, servicio, faseDato: sa.fase || null, devs: mcbs });
    }
  }
  // El servicio de un diferencial es el de la mayoría de sus circuitos
  for (const b of porDif.values()) { const xs = Object.entries(b.servicios).sort((x, y) => y[1] - x[1] || (cuenta[y[0]] || 0) - (cuenta[x[0]] || 0)); b.servicio = xs[0]?.[0] || 'alumbrado'; b.mixto = xs.length > 1; }

  // 6.6.3: servicios distintos con 4 o más circuitos en alguno → secciones, con general omnipolar en las de 4 o más
  const aplica = Object.keys(cuenta).length > 1 && Object.values(cuenta).some((k) => k >= 4);
  const pedido = aj.secciones === 'si' ? true : aj.secciones === 'no' ? false : aplica;
  let conSeccion = pedido ? SERVICIOS.filter((s) => (cuenta[s] || 0) >= 4) : [];
  // Si todo lo que sale del tablero queda en una sola sección (por ejemplo, el único circuito de otro servicio va en
  // un diferencial de esa sección), la general del tablero ya es la general de esa sección: no se repite
  let unica = null;
  if (conSeccion.length === 1 && aj.secciones !== 'si'
    && !bloques.some((b) => ['dif', 'circ', 'sub'].includes(b.tipo) && b.servicio !== conSeccion[0])) { unica = conSeccion[0]; conSeccion = []; }
  const secciones = conSeccion.length > 0 && Object.keys(cuenta).length > 1;
  if (secciones) {
    for (const s of conSeccion) {
      const id = `sec:${s}`;
      const InS = Number(aj.inSeccion?.[s]) > 0 ? Number(aj.inSeccion[s]) : t.In;
      // Sobre 125 A no hay automáticos modulares: la general de la sección es de caja moldeada
      const mc = InS > 125;
      const devs = [{ tipo: mc ? 'mccb' : 'general', polos: condGeneral.length, cond: condGeneral, mod: mc ? (t.tri ? 6 : 4) : condGeneral.length * anchoPolo(t.familiaG),
        et1: InS ? (mc ? `${InS} A` : `${t.curva || 'C'}${InS}`) : 'General', et2: `Gral. ${s}`, rol: 'seccion', In: InS, curva: mc ? '' : (t.curva || 'C'), servicio: s }];
      if (rep.has(id)) devs.push(repartidor(InS));
      bloques.push({ id, tipo: 'sec', servicio: s, nombre: `General de ${s}`, devs });
    }
  }
  // De qué protección se alimenta cada bloque
  for (const b of bloques) {
    if (b.tipo === 'gen' || b.tipo === 'senal') b.fuente = null;
    else if (b.tipo === 'sec') b.fuente = 'gen';
    else b.fuente = secciones && conSeccion.includes(b.servicio) ? `sec:${b.servicio}` : 'gen';
    b.grupo = !secciones ? 'todo' : b.tipo === 'sec' ? b.servicio : b.fuente === 'gen' ? 'otros' : b.servicio;
  }
  const hayOtros = bloques.some((b) => b.grupo === 'otros');
  for (const b of bloques) if (b.tipo === 'gen' || b.tipo === 'senal') b.grupo = !secciones ? 'todo' : hayOtros ? 'otros' : 'cabecera';

  // Fase de cada bloque monofásico en un tablero trifásico: el más cargado primero, a la fase con menos carga
  const carga = { L1: 0, L2: 0, L3: 0 };
  const kWb = (b) => b.devs.reduce((a, x) => a + (x.kW || 0), 0);
  const fijo = (b) => ['gen', 'senal', 'sec'].includes(b.tipo);
  const esMono = (b) => !fijo(b) && !b.devs.some((x) => x.cond.includes('L1'));
  for (const b of bloques) if (!fijo(b) && !esMono(b)) for (const f of ['L1', 'L2', 'L3']) carga[f] += kWb(b) / 3;
  const monos = bloques.filter(esMono);
  if (t.tri) {
    // La fase escrita a mano manda; después, la que ya trae el proyecto (por ejemplo, la del unilineal de Nueva instalación)
    const fijos = monos.filter((b) => aj.fase?.[b.id] in carga || b.faseDato in carga);
    for (const b of fijos) { b.faseManual = aj.fase?.[b.id] in carga; b.fase = b.faseManual ? aj.fase[b.id] : b.faseDato; carga[b.fase] += kWb(b); }
    for (const b of monos.filter((x) => !fijos.includes(x)).sort((a, c) => kWb(c) - kWb(a))) {
      b.fase = ['L1', 'L2', 'L3'].sort((x, y) => carga[x] - carga[y])[0]; carga[b.fase] += kWb(b);
    }
  } else for (const b of monos) b.fase = 'L';
  for (const b of monos) for (const d of b.devs) d.cond = d.cond.map((c) => (c === 'F' ? b.fase : c));
  // De qué alimenta cada equipo: la general o su sección (sus cargas), o su diferencial (dif:<bloque>)
  for (const b of bloques) for (const d of b.devs) {
    if (b.tipo === 'gen' || b.tipo === 'senal') d.fuente = null;
    else if (b.tipo === 'sec') d.fuente = d.rol === 'seccion' ? 'gen' : null;
    else if (b.tipo === 'dif') d.fuente = d.rol === 'difTM' ? b.fuente : d.rol === 'dif' ? (b.devs[0].rol === 'difTM' ? `tm:${b.id}` : b.fuente) : `dif:${b.id}`;
    else d.fuente = b.fuente;
  }
  // Disposición «peine»: los diferenciales de una misma protección van juntos en un peine y sus automáticos a
  // continuación, cada grupo con su propio peine alimentado por cable desde su diferencial
  if (disp === 'peine') {
    for (const f of [...new Set(bloques.map((b) => b.fuente).filter(Boolean))]) {
      const pos = (b) => { const i = (aj.orden || []).indexOf(b.id); return i < 0 ? Infinity : i; };
      const difBs = bloques.filter((b) => b.tipo === 'dif' && b.fuente === f).sort((a, b) => pos(a) - pos(b));
      const sueltos = bloques.filter((b) => (b.tipo === 'circ' || b.tipo === 'sub') && b.fuente === f);
      if (!difBs.length || difBs.length + sueltos.length < 2) continue;
      // Los diferenciales y los automáticos sueltos de esa protección, juntos y ordenados por polos: los que
      // tienen los mismos polos quedan seguidos y comparten un peine
      const cabezas = [...difBs.map((b) => b.devs.shift()), ...sueltos.flatMap((b) => b.devs)];
      const claves = [...new Set(cabezas.map((d) => d.cond.join()))];
      cabezas.sort((a, b) => claves.indexOf(a.cond.join()) - claves.indexOf(b.cond.join()));
      const nb = { id: `difs:${f}`, tipo: 'difs', nombre: 'Diferenciales en peine', fuente: f, grupo: difBs[0].grupo, servicio: difBs[0].servicio, devs: cabezas };
      const i0 = Math.min(...[...difBs, ...sueltos].map((b) => bloques.indexOf(b)));
      for (const b of sueltos) bloques.splice(bloques.indexOf(b), 1);
      bloques.splice(Math.min(i0, bloques.length), 0, nb);
    }
  }
  for (const b of bloques) b.mod = b.devs.reduce((a, x) => a + x.mod, 0);
  return { bloques, carga, nCirc, cuenta, aplica, secciones, conSeccion, unica };
}

// Orden: la general y las luces piloto primero; después lo que va directo de la general («otros») y luego cada
// sección con su general (fuerza, climatización, alumbrado). El orden escrito a mano manda dentro de cada grupo.
function ordenar(bloques, orden = []) {
  const pos = (b) => { const i = orden.indexOf(b.id); return i < 0 ? Infinity : i; };
  // Los diferenciales en peine van justo antes del primero de sus grupos de automáticos
  const idx = (b) => (b.tipo === 'difs' && pos(b) === Infinity
    ? Math.min(...bloques.filter((y) => y.tipo === 'dif' && y.fuente === b.fuente).map(pos)) - 0.5 : pos(b));
  const base = new Map(bloques.map((b, i) => [b.id, i]));
  const rangoGrupo = (b) => (b.tipo === 'gen' ? -2 : b.tipo === 'senal' ? -1 : ['todo', 'otros', 'cabecera'].includes(b.grupo) ? 0 : 1 + SERVICIOS.indexOf(b.grupo));
  const rangoTipo = (b) => (b.tipo === 'sec' ? 0 : b.tipo === 'sub' ? 2 : 1);
  return [...bloques].sort((a, b) => rangoGrupo(a) - rangoGrupo(b) || (rangoGrupo(a) > 0 ? rangoTipo(a) - rangoTipo(b) : 0)
    || (a.tipo === 'sec' || b.tipo === 'sec' ? 0 : idx(a) - idx(b)) || base.get(a.id) - base.get(b.id));
}

// Reparte los bloques en rieles de «porFila» módulos. Un bloque no se corta entre rieles salvo que no quepa en uno.
// Cada grupo (sección del 6.6.3) empieza en un riel nuevo; con «reservar» agrega rieles al final de cada grupo hasta
// dejar el 25 % de su espacio libre (6.1.16.3). nueva: { idBloque: true } fuerza un riel nuevo antes de ese bloque.
export function repartir(bloques, porFila, { nueva = {}, reservar = false } = {}) {
  const filas = []; const grupos = [];
  const uso = {}; const cap = {};
  let usado = 0; let gAct;
  const abrir = (g) => { filas.push([]); grupos.push(g); usado = 0; cap[g] = (cap[g] || 0) + porFila; };
  const reservarG = (g) => {
    if (!reservar || g === 'cabecera') return;
    while (cap[g] - (uso[g] || 0) < RESERVA * (uso[g] || 0) - 1e-9 && filas.length < 3 * FILAS_MAX) abrir(g);
  };
  for (const b of bloques) {
    const g = b.grupo || 'todo';
    if (g !== gAct) { if (gAct !== undefined) reservarG(gAct); gAct = g; abrir(g); }
    else if (usado > 0 && (nueva[b.id] || (usado + b.mod > porFila + 1e-9 && b.mod <= porFila + 1e-9))) abrir(g);
    for (const d of b.devs) {
      if (usado + d.mod > porFila + 1e-9 && usado > 0) abrir(g);
      filas.at(-1).push({ ...d, bloque: b.id, x: usado });
      usado += d.mod; uso[g] = (uso[g] || 0) + d.mod;
    }
  }
  if (gAct !== undefined) reservarG(gAct);
  return { filas, grupos, uso, cap };
}

// Conexiones (RIC N°02, 6.2.4): de una protección a lo que alimenta solo puede ir un cable entre protección
// termomagnética y diferencial (6.2.4.1); a todo lo demás, con peine (equipos contiguos con los mismos polos) o con
// barra de distribución (repartidor). Un peine no pasa de un riel a otro ni salta equipos.
export function tramosPeine(ds) {
  const runs = [];
  const orden = [...ds].sort((a, b) => a.fila - b.fila || a.x - b.x);
  for (const d of orden) {
    const r = runs.at(-1); const u = r?.at(-1);
    if (u && u.fila === d.fila && Math.abs(u.x + u.mod - d.x) < 1e-6 && u.cond.join() === d.cond.join()) r.push(d);
    else runs.push([d]);
  }
  return runs;
}
// repCable: el repartidor lo pidió el usuario y cada equipo sale de él con su propio cable, sin peines.
function conexiones(filas, repCable = false) {
  const devs = filas.flatMap((f, i) => f.map((d) => ({ ...d, fila: i })));
  const porFuente = {};
  for (const d of devs) if (d.fuente) (porFuente[d.fuente] ??= []).push(d);
  const salidaDif = devs.some((d) => d.rol === 'difGeneral') && !devs.some((d) => d.rol === 'repartidor' && d.bloque === 'gen');
  const out = {};
  for (const [f, ds] of Object.entries(porFuente)) {
    const tieneRep = devs.some((d) => d.rol === 'repartidor' && d.bloque === f);
    const porPeine = tramosPeine(ds);
    const runs = tieneRep && repCable ? ds.map((d) => [d]) : porPeine;
    const unPeine = porPeine.length === 1 && porPeine[0].length >= 2;
    let ok;
    if (f.startsWith('dif:')) ok = ds.length === 1 || porPeine.length === 1; // diferencial → un automático por cable, o a un peine
    else {
      // termomagnética → un diferencial por cable; diferencial general → una termomagnética por cable
      const cableOk = ds.length === 1 && (f === 'gen' && salidaDif ? ds[0].rol !== 'dif' : ds[0].rol === 'dif');
      ok = tieneRep || cableOk || unPeine;
    }
    // Salidas ocupadas en cada polo del repartidor (la mayor): un cable por tramo
    const salidas = tieneRep ? Math.max(...['L', 'L1', 'L2', 'L3', 'N'].map((c) => runs.filter((x) => x.some((d) => d.cond.includes(c))).length)) : 0;
    out[f] = { cargas: ds, runs, ok, salidas, rieles: new Set(ds.map((d) => d.fila)).size };
  }
  return out;
}

// Con «Juntos en un peine» elegido a mano, el repartidor alimenta ese peine; si no, un cable a cada equipo
const repPorCable = (aj) => aj.repartidor === 'si' && aj.disposicion !== 'peine';

// ---------- Armado ----------
// aj (ajustes a mano, todos opcionales): { porFila, filas, orden: [idBloque], nueva: {idBloque: true|false},
//   polosMono: 1|2, faseMono: 'L1'|'L2'|'L3', fase: {idBloque: 'L1'|'L2'|'L3'}, secciones: 'si'|'no',
//   inSeccion: {servicio: A}, repartidor: 'si' (con repartidor aunque un peine alcance) }
export function armar(t, aj = {}) {
  // Con repartidor pedido no hace falta juntar los diferenciales en un peine: cada uno queda con sus automáticos
  const modos = ['grupos', 'peine'].includes(aj.disposicion) ? [aj.disposicion] : aj.repartidor === 'si' ? ['grupos'] : ['grupos', 'peine'];
  const xs = modos.map((d) => armarCon(t, aj, d));
  const costo = (x) => [x.rep.size, x.filas.length * x.porFila + 8 * x.filas.length];
  const mejor = xs.reduce((a, b) => { const ca = costo(a); const cb = costo(b); return cb[0] < ca[0] || (cb[0] === ca[0] && cb[1] < ca[1]) ? b : a; });
  return resultado(t, aj, mejor);
}

// Si lo que alimenta una protección no se puede conectar con un cable o un solo peine: primero se intenta pasarlo
// entero al riel siguiente; si igual no queda en un solo peine, se agrega un repartidor (barra de distribución).
function armarCon(t, aj, disp) {
  let rep = new Set(); const forz = new Set();
  let x;
  // Repartidor pedido: en la general del tablero y en la de cada sección que alimenta a más de un equipo
  if (aj.repartidor === 'si') {
    const con = disponer(t, aj, rep, forz, disp).con;
    rep = new Set(Object.keys(con).filter((f) => f === 'gen' || (f.startsWith('sec:') && con[f].cargas.length > 1)));
  }
  for (let k = 0; k < 8; k++) {
    x = disponer(t, aj, rep, forz, disp);
    const nec = Object.entries(x.con).filter(([f, c]) => !c.ok && !f.startsWith('dif:') && !rep.has(f)).map(([f]) => f);
    if (!nec.length) break;
    for (const f of nec) { if (!forz.has(f) && x.con[f].rieles > 1) forz.add(f); else { rep.add(f); forz.delete(f); } }
  }
  return { ...x, disposicion: disp };
}

function disponer(t, aj, rep, forz = new Set(), disp = 'grupos') {
  const B = bloquesDe(t, aj, rep, disp);
  const bloques = ordenar(B.bloques, aj.orden);
  // Riel nuevo: el del usuario, y el primer equipo de lo que alimenta una protección que quedó en varios rieles
  const nueva = Object.fromEntries(Object.entries(aj.nueva || {}).filter(([, v]) => v));
  for (const f of forz) { const b = bloques.find((y) => y.fuente === f); if (b) nueva[b.id] = true; }
  const anchos = ANCHOS.includes(Number(aj.porFila)) ? [Number(aj.porFila)] : ANCHOS;
  const filasFijas = Number(aj.filas) > 0 ? Number(aj.filas) : null;
  const cands = anchos.map((w) => {
    const r = repartir(bloques, w, { nueva, reservar: !filasFijas });
    while (filasFijas && r.filas.length < filasFijas) { r.filas.push([]); r.grupos.push(r.grupos.at(-1)); r.cap[r.grupos.at(-1)] += w; }
    // Un diferencial no debe quedar partido entre rieles: el peine no pasa de un riel a otro (6.2.4.2)
    const partido = bloques.some((b) => b.tipo === 'dif' && new Set(r.filas.flatMap((f, i) => f.filter((d) => d.bloque === b.id && d.rol === 'circuito').map(() => i))).size > 1);
    const k = r.filas.length;
    return { w, r, clave: [filasFijas ? (k <= filasFijas ? 0 : 1) : 0, partido ? 1 : 0, w * k + 8 * k, k] }; // cada riel extra pesa como 8 módulos
  });
  const mejor = cands.sort((a, b) => a.clave[0] - b.clave[0] || a.clave[1] - b.clave[1] || a.clave[2] - b.clave[2] || a.clave[3] - b.clave[3])[0];
  return { ...B, bloques, porFila: mejor.w, ...mejor.r, con: conexiones(mejor.r.filas, repPorCable(aj)), rep };
}

function resultado(t, aj, x) {
  const { bloques, porFila, filas, grupos, uso, cap, carga, nCirc, cuenta, aplica, secciones, conSeccion, unica, rep } = x;
  const nFilas = filas.length;
  const capacidad = porFila * nFilas;
  const usado = bloques.reduce((a, b) => a + b.mod, 0);
  const libre = capacidad - usado;
  const devs = filas.flatMap((f, i) => f.map((d) => ({ ...d, fila: i })));
  const circuitos = devs.filter((d) => d.rol === 'circuito').sort((a, b) => a.n - b.n);
  const difs = bloques.filter((b) => b.tipo === 'dif');
  const regletas = nCirc >= 8; // 6.2.12
  const bandejas = nCirc >= 8; // 6.1.16.1
  const barraN = devs.some((d) => d.rol === 'piloto' || d.rol === 'medidor');
  const difDe = (b) => devs.find((d) => d.rol === 'dif' && d.grupoDif === b.id);
  const con = x.con;
  // Peines: cada tramo de 2 o más equipos contiguos con los mismos polos alimentados por la misma protección
  const peinesDif = Object.entries(con).filter(([f]) => f.startsWith('dif:')).reduce((a, [, c]) => a + c.runs.filter((r) => r.length > 1).length, 0);
  const peinesFuente = Object.entries(con).filter(([f]) => !f.startsWith('dif:')).reduce((a, [, c]) => a + c.runs.filter((r) => r.length > 1).length, 0);
  const nPE = circuitos.length + bloques.filter((b) => b.tipo === 'sub').length + 1;
  // Medidas referenciales del gabinete: 18 mm por módulo más los costados (bajadas y barras), 180 mm por riel
  const ancho = Math.ceil((porFila * MOD_MM + 125) / 50) * 50;
  const alto = Math.ceil((nFilas * PASO_MM + 110 + (regletas ? 70 : 0)) / 50) * 50;
  const fasesKW = t.tri ? carga : null;
  const prom = fasesKW ? (fasesKW.L1 + fasesKW.L2 + fasesKW.L3) / 3 : 0;
  const deseq = fasesKW && prom > 0 ? ((Math.max(fasesKW.L1, fasesKW.L2, fasesKW.L3) - Math.min(fasesKW.L1, fasesKW.L2, fasesKW.L3)) / prom) * 100 : 0;
  const icu = Number(t.icuMin) > 0 ? Number(t.icuMin) : null;

  // Reserva por grupo (cada servicio en su sección, o todo el tablero)
  const reservas = Object.keys(uso).filter((g) => g !== 'cabecera').map((g) => ({ grupo: g, usado: uso[g], cap: cap[g], libre: cap[g] - uso[g], ok: cap[g] - uso[g] >= RESERVA * uso[g] - 1e-9 }));
  const reservaOk = reservas.every((r) => r.ok);

  // Cableado interno (6.2.2)
  const cables = [];
  const gDev = devs.find((d) => d.rol === 'general');
  if (gDev?.In) cables.push({ tramo: `De la general ${rep.has('gen') ? (repPorCable(aj) ? 'al repartidor y de ahí a cada equipo' : 'al repartidor y a los peines') : 'a los peines y equipos'}`, In: gDev.In, txt: cableTxt(gDev.In) });
  for (const s of devs.filter((d) => d.rol === 'seccion')) if (s.In) cables.push({ tramo: `De la general de ${s.servicio} ${!rep.has(`sec:${s.servicio}`) ? 'a su peine' : repPorCable(aj) ? 'a su repartidor y de ahí a cada equipo' : 'a su repartidor y a los peines'}`, In: s.In, txt: cableTxt(s.In) });
  // Del diferencial a sus automáticos el cable lo protege la termomagnética de arriba (la general o la de su sección):
  // se dimensiona con la menor entre esa y la del diferencial
  const InFuente = (f) => (f === 'gen' ? gDev?.In : devs.find((d) => d.rol === 'seccion' && `sec:${d.servicio}` === f)?.In) || Infinity;
  const tmDe = (b) => devs.find((d) => d.rol === 'difTM' && d.grupoDif === b.id);
  const difIns = [...new Set(difs.map((b) => Math.min(difDe(b)?.In || Infinity, tmDe(b)?.In || InFuente(b.fuente))).filter((v) => v > 0 && v < Infinity))].sort((a, b) => a - b);
  for (const I of difIns) cables.push({ tramo: `De cada diferencial a su peine o automático (protegido por ${I} A)`, In: I, txt: cableTxt(I) });
  if (devs.some((d) => d.rol === 'pilotoProt')) cables.push({ tramo: 'Luces piloto e instrumentos, después del C10', In: 10, txt: cableTxt(10) });

  const avisos = [];
  const add = (estado, ref, texto) => avisos.push({ estado, ref, texto });
  const nomG = (g) => (g === 'todo' ? 'el tablero' : g === 'otros' ? 'lo que sale directo de la general' : `la sección de ${g}`);
  // Protección general (4.7, 6.6.2)
  if (gDev) add('ok', '6.6.2 y 4.7', `General de corte omnipolar ${gDev.polos}P${gDev.In ? ` ${gDev.In} A` : ''}${gDev.polos === 4 ? ': tetrapolar con los 4 polos protegidos, incluido el neutro' : ': fase y neutro (puede tener protegido solo el polo de fase)'}.`);
  // 6.6.3 secciones
  if (aplica || secciones) {
    const txt = Object.entries(cuenta).map(([s, k]) => `${s} ${k}`).join(', ');
    if (unica) add('ok', '6.6.3', `Servicios: ${txt}. Todo lo que sale del tablero queda en la sección de ${unica}, así que la general del tablero hace de general de esa sección. Servicio deducido del nombre de cada circuito: revísalo.`);
    else if (secciones) add('ok', '6.6.3', `Servicios en secciones separadas (${txt}), cada una en su riel, con general omnipolar propia en ${conSeccion.join(' y ')} (4 o más circuitos). Servicio deducido del nombre de cada circuito: revísalo.`);
    else add('no', '6.6.3', `Hay servicios distintos (${txt}) y alguno tiene 4 o más circuitos: deben ir en secciones separadas, con general omnipolar por servicio. Activa «Secciones por servicio».`);
  }
  // Reserva
  for (const r of reservas) {
    add(r.ok ? 'ok' : 'no', '6.1.16.3', r.ok
      ? `${nomG(r.grupo)[0].toUpperCase()}${nomG(r.grupo).slice(1)}: ${fmt(r.libre)} módulos libres para ${fmt(r.usado)} ocupados (${fmt(r.usado > 0 ? (r.libre / r.usado) * 100 : 100, 0)} %): deja la ampliación del 25 %.`
      : `${nomG(r.grupo)[0].toUpperCase()}${nomG(r.grupo).slice(1)}: ${fmt(r.libre)} módulos libres para ${fmt(r.usado)} ocupados; para ampliar un 25 % se necesitan ${fmt(Math.ceil(RESERVA * r.usado))}. Agrega un riel o usa uno más ancho.`);
  }
  add('exige', '6.1.16.3', 'Deja también posiciones libres en el repartidor o barras y en los peines (con sus tapas) para esa ampliación.');
  const reps = Object.entries(con).filter(([f]) => rep.has(f)).map(([f, c]) => ({ fuente: f, usadas: c.salidas, min: salidasRepartidor(c.salidas) }));
  for (const q of reps) add('info', 'Repartidor', `Criterio: el de ${q.fuente === 'gen' ? 'la general' : `la general de ${q.fuente.slice(4)}`} es de ${t.tri ? '4 polos (tres fases y neutro)' : '2 polos (fase y neutro)'} y de ${q.min} salidas por polo o más: ${q.usadas} en uso y 25 % para ampliar. Su ancho en el dibujo es aproximado: revísalo en el catálogo.`);
  // Conexiones (6.2.4 y 6.2.5)
  for (const [f, c] of Object.entries(con).filter(([k]) => !k.startsWith('dif:') && !k.startsWith('tm:'))) {
    const quien = f === 'gen' ? 'la general' : `la general de ${f.slice(4)}`;
    const n = c.cargas.length; const peines = c.runs.filter((r) => r.length > 1).length;
    if (rep.has(f)) add('ok', '6.2.4.1', `De ${quien} a un repartidor (barra de distribución) y de ahí ${peines ? `a ${peines === 1 ? 'un peine' : `${peines} peines`}${n - c.runs.filter((r) => r.length > 1).flat().length ? ' y por cable a cada equipo suelto' : ''}` : n === 1 ? 'por cable a su único equipo' : 'por cable a cada equipo'}${aj.repartidor === 'si' ? '. Lo elegiste tú: el RIC acepta barra de distribución o conexiones prefabricadas (peine)' : ': lo que alimenta no cabe en un solo peine'}.`);
    else if (n === 1) add('ok', '6.2.4.1', `De ${quien} por cable a su único ${c.cargas[0].rol === 'dif' ? 'diferencial' : 'equipo'} (protección termomagnética con diferencial).`);
    else add('ok', '6.2.4.1', `De ${quien} a un peine sobre sus ${n} equipos, contiguos y con los mismos polos.`);
  }
  if (x.disposicion === 'peine' && bloques.some((b) => b.tipo === 'difs')) add('info', 'Disposición', 'Los diferenciales van juntos en un peine y los automáticos de cada uno a continuación: así no hace falta repartidor.');
  if (peinesDif) add('ok', '6.2.4.2', `${peinesDif === 1 ? 'Un peine' : `${peinesDif} peines`} de diferencial a sus automáticos (alimentados por cable desde el diferencial); con un solo automático basta el cable (6.2.4.1).`);
  if (peinesDif + peinesFuente) add('exige', '6.2.4.3 y 6.2.5', `Peines${rep.size ? ' y repartidores' : ''} de fábrica con el 100 % de sus accesorios (tapas de extremo y cubre dientes) y de corriente igual o mayor que la protección que los alimenta. Cambiar un equipo del peine deja sin energía a todos los de ese peine.`);
  for (const b of difs) {
    const df = difDe(b); const n = devs.filter((d) => d.fuente === `dif:${b.id}`).length;
    const tm = tmDe(b);
    if (tm) add(df?.In != null && df.In >= tm.In - 1e-9 ? 'ok' : 'no', '6.2.6', `${b.nombre}: termomagnética propia de ${tm.In} A antes del diferencial${df?.In ? ` de ${df.In} A` : ''}, unida por cable (6.2.4.1)${df?.In != null && df.In < tm.In ? ': el diferencial debe ser igual o mayor que ella' : ''}.`);
    if (n > 3) add('no', 'RIC N°10 5.1.3.7', `${b.nombre}: protege ${n} circuitos (máximo 3).`);
    const c = con[`dif:${b.id}`];
    if (c && !c.ok) add('no', '6.2.4.2', `${b.nombre}: sus automáticos ${c.rieles > 1 ? `quedaron en ${c.rieles} rieles` : 'no son contiguos o no tienen los mismos polos'} y un peine no los une. Usa un riel más ancho, júntalos o usa barra de distribución.`);
    if (df && df.In == null) add('no', '6.2.6', `${b.nombre}: falta la corriente nominal.`);
    if (b.mixto) add('info', '6.6.3', `${b.nombre} tiene circuitos de servicios distintos: quedó en la sección de ${b.servicio}.`);
  }
  if (difs.length && devs.some((d) => d.rol === 'circuito' && d.polos === 1)) add('info', 'Neutros', 'El neutro de los circuitos sale del diferencial que los protege, por su propio borne: no se juntan neutros de diferenciales distintos (el diferencial dispararía).');
  // Barras y cableado interno
  if (rep.size || barraN) add('exige', '6.2.3', `${[rep.size ? 'Repartidor' : '', barraN ? 'barra de neutro' : ''].filter(Boolean).join(' y ')} con barrera o tapa que impida el contacto, con el símbolo de riesgo eléctrico y su uso (normal, emergencia…).`);
  add('ok', '6.2.9', 'Peines y barras en orden azul, negro, rojo (R-S-T) de izquierda a derecha y de arriba abajo; el neutro al final.');
  if (cables.length) add('info', '6.2.2', `Cableado interno con la tabla 4.4 del RIC N°04, método A1: ${cables.map((c) => `${c.tramo.toLowerCase()} ${c.txt} (${c.In} A)`).join('; ')}.`);
  if (Number(t.S) > 25 && t.tipoGeneral !== 'mccb') add('info', '6.2.11', `Alimentador de ${fmt(t.S)} mm²: revisa que entre en los bornes de la general según el fabricante; si no, llega a un repartidor o usa terminales adecuados.`);
  if (regletas) add('exige', '6.2.12', `Regleta de salida para los ${nCirc} circuitos (fase, neutro y tierra): los cables de los consumos se conectan a la regleta, no a los automáticos.`);
  if (bandejas) add('exige', '6.1.16.1', 'Bandejas portaconductores entre los rieles, ocupadas como máximo al 50 %.');
  // Señalización e instrumentos
  if (devs.some((d) => d.rol === 'piloto')) add('ok', '6.2.14 y 6.2.15', `Luces piloto en ${t.tri ? 'cada fase (3)' : 'la fase'} desde la entrada del alimentador, con su protección de 10 A${icu ? ` y poder de corte de ${fmt(icu)} kA o más (la Ik de la barra)` : ' y poder de corte igual o mayor que la Ik del tablero'}. La derivación antes del C10, lo más corta posible.`);
  else add('info', '6.2.14', 'Sin luces piloto: tablero domiciliario de hasta 3 circuitos.');
  if (devs.some((d) => d.rol === 'medidor')) add('ok', '6.2.13', `Tablero de ${t.In} A: multimedidor de tensión y corriente en cada fase${t.In > 63 ? ', con transformadores de corriente' : ''}.`);
  add('ok', '6.3.2', 'La alimentación llega por arriba a cada protección (contactos fijos): al abrir, los bornes de abajo quedan sin tensión.');
  add('exige', '5.3.7', 'Rotula cada protección con su número de circuito y servicio (los C1, C2… del dibujo y del cuadro).');
  add('exige', '6.1.15 y 6.4', 'Conecta a la barra de tierra la placa de montaje, los rieles, el gabinete y la puerta (trenza o cable verde/amarillo).');
  // 6.1.22 altura de montaje: la base de los dispositivos entre 0,45 y 2,0 m
  const tramo = ((nFilas - 1) * PASO_MM) / 1000;
  if (0.45 + tramo <= 2.0) add('exige', '6.1.22', `Monta el gabinete con la base del riel más bajo entre 0,45 m y ${fmt(2.0 - tramo, 2)} m del piso: así los ${nFilas} rieles quedan entre 0,45 y 2,0 m.`);
  else add('no', '6.1.22', `Los ${nFilas} rieles ocupan ${fmt(tramo, 2)} m de alto: no caben entre 0,45 y 2,0 m del piso. Usa rieles más anchos o divide el tablero.`);
  // Colores (RIC N°04)
  add('ok', 'RIC N°04 5.32', t.tri ? 'Fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco y protección verde o verde/amarillo.'
    : `Fase ${NOMBRE_COLOR[['L1', 'L2', 'L3'].includes(aj.faseMono) ? aj.faseMono : 'L3']} (el color de la fase de la red a la que se conecta), neutro blanco y protección verde o verde/amarillo.`);
  if (Number(t.S) > 21) add('exige', 'RIC N°04 5.33', `Alimentador de ${fmt(t.S)} mm²: si el cable es de un solo color, marca cada conductor en los extremos y cada 5 m con su color.`);
  if (fasesKW && deseq > 20 && prom > 0) add('info', 'Fases', `Diferencia entre fases de ${fmt(deseq, 0)} %: cambia la fase de algún grupo para equilibrar.`);

  return {
    id: t.id, nombre: t.nombre, tri: t.tri, faseMono: ['L1', 'L2', 'L3'].includes(aj.faseMono) ? aj.faseMono : 'L3',
    porFila, filas: nFilas, usado, capacidad, libre, reservaOk, reservas, reservaPct: usado > 0 ? (libre / usado) * 100 : 100,
    auto: !(aj.porFila || aj.filas || aj.orden?.length || Object.keys(aj.nueva || {}).length || Object.keys(aj.fase || {}).length || aj.polosMono === 2 || aj.secciones || Object.keys(aj.inSeccion || {}).length || aj.disposicion || aj.repartidor),
    dims: { ancho, alto }, S: t.S ?? null, icu, secciones, seccionesAplica: aplica, conSeccion, gruposRiel: grupos,
    rieles: filas.map((f) => f.map(({ bloque, tipo, polos, cond, mod, et1, et2, rol, n, x: px, fase, In, curva, sens, tipoDif, servicio, fuente, grupoDif }) => ({ bloque, tipo, polos, cond, mod, et1, et2, rol, n, x: px, fase, In: In ?? null, curva: curva ?? null, sens: sens ?? null, ...(tipoDif ? { tipoDif } : {}), servicio: servicio ?? null, fuente: fuente ?? null, grupoDif: grupoDif ?? null }))),
    bloques: bloques.map((b) => ({ id: b.id, tipo: b.tipo, nombre: b.nombre, mod: b.mod, fase: b.fase || null, faseManual: !!b.faseManual, servicio: b.servicio || null, fuente: b.fuente, grupo: b.grupo,
      nueva: !!aj.nueva?.[b.id], fila: devs.find((d) => d.bloque === b.id)?.fila ?? 0 })),
    circuitos: circuitos.map((c) => ({ n: c.n, nombre: c.nombre, In: c.In, curva: c.curva, polos: c.polos, fases: c.cond.filter((k) => k !== 'N'), kW: c.kW, servicio: c.servicio,
      dif: (() => { const b = bloques.find((y) => y.id === c.bloque); const df = b?.tipo === 'dif' ? difDe(b) : null; return df ? { nombre: df.nombre, In: df.In, sens: df.sens } : null; })() })),
    fasesKW, deseq, regletas, bandejas, barraN, nPE, peinesDif, peinesFuente, repartidores: rep.size, reps, ...(rep.size && repPorCable(aj) ? { repCable: true } : {}), disposicion: x.disposicion, cables, avisos,
    modelos: { general: t.modeloG, circuitos: t.modeloC },
    ...(t.cortaNeutro ? { cortaNeutro: true } : {}),
  };
}

// Salidas por polo para un repartidor con «n» en uso, con el 25 % de ampliación
const salidasRepartidor = (n) => Math.ceil(n * (1 + RESERVA) - 1e-9);

// Materiales del tablero para la cotización: [{ desc, unidad, cant }]
export function materiales(a) {
  const cuenta = new Map();
  const sum = (desc, k = 1, unidad = 'un') => { const c = cuenta.get(desc) || { desc, unidad, cant: 0 }; c.cant += k; cuenta.set(desc, c); };
  const mc = a.modelos?.circuitos ? `, ${a.modelos.circuitos}` : '';
  const mg = a.modelos?.general ? `, ${a.modelos.general}` : '';
  const pdc = a.icu ? `, poder de corte ≥ ${fmt(a.icu)} kA` : '';
  const aut = (d, que, extra = '') => (d.tipo === 'mccb' ? `Interruptor caja moldeada ${que}${d.polos}P ${d.In ? `${d.In} A` : '(calibre por definir)'}${extra}${pdc}`
    : `Interruptor automático ${que}${d.polos}P ${d.In ? `${d.In} A curva ${d.curva || 'C'}` : '(calibre por definir)'}${extra}${pdc}`);
  for (const d of a.rieles.flat()) {
    if (d.rol === 'general') sum(aut(d, 'general ', `${d.polos === 4 ? ' (4 polos protegidos)' : ''}${mg}`));
    else if (d.rol === 'seccion') sum(aut(d, `general de ${d.servicio} `, `${d.polos === 4 ? ' (4 polos protegidos)' : ''}${mg}`));
    else if (d.rol === 'repartidor') sum(`Repartidor modular ${d.polos}P (barra de distribución) de ${d.In || '…'} A o más, con tapa${(() => { const q = a.reps?.find((x) => x.fuente === d.bloque); return q ? `, ${q.min} salidas por polo o más` : ''; })()}`);
    else if (d.rol === 'difTM') sum(aut(d, '', ` (antes del diferencial)${mc}`));
    else if (d.rol === 'difGeneral') sum(`Protector diferencial general ${d.polos}P ${d.In ? `${d.In} A ` : ''}${d.sens} mA`);
    else if (d.rol === 'dif') sum(`Protector diferencial ${d.polos}P ${d.In ? `${d.In} A ` : ''}${d.sens} mA${d.tipoDif ? ` tipo ${d.tipoDif}` : ''}`);
    else if (d.rol === 'pilotoProt') sum(aut(d, '', ` (luces piloto)${mc}`));
    else if (d.rol === 'piloto') sum('Luz piloto modular 230 V');
    else if (d.rol === 'medidor') { sum('Multimedidor modular de tensión y corriente por fase'); if ((a.rieles.flat().find((x) => x.rol === 'general')?.In || 0) > 63) sum('Transformador de corriente para el multimedidor', a.tri ? 3 : 1); }
    else if (d.rol === 'circuito' || d.rol === 'sub') sum(aut(d, '', d.tipo === 'mccb' ? '' : mc));
  }
  sum(`Gabinete modular ${a.filas} × ${a.porFila} módulos (aprox. ${a.dims.ancho} × ${a.dims.alto} mm), con puerta, cubierta cubreequipos y placa${a.cortaNeutro ? ', metálico a prueba de lluvia y que se abra con llave o herramienta (RIC N°11, 17.4.1.5 y 17.4.5.4)' : ''}`);
  sum('Riel DIN 35 mm', a.filas);
  const peines = a.peinesDif + a.peinesFuente;
  if (peines) sum('Peine de conexión con sus tapas y accesorios (RIC N°02, 6.2.4)', peines);
  sum('Barra de tierra de protección (PE)');
  if (a.barraN) sum('Barra de neutro aislada, con tapa');
  if (a.regletas) sum('Borne de regleta (fase, neutro y tierra por circuito)', a.circuitos.reduce((s, c) => s + c.fases.length + 2, 0));
  if (a.bandejas) sum('Bandeja ranurada para tablero', Math.max(1, Math.round(a.filas * a.dims.ancho / 100) / 10), 'm');
  for (const c of a.cables) if (!/barra/.test(c.txt)) sum(`Cable interno ${c.txt} (${c.tramo.charAt(0).toLowerCase()}${c.tramo.slice(1)})`, 1, 'gl');
  sum('Rótulos de circuitos, placa del tablero y señal de riesgo eléctrico', 1, 'gl');
  return [...cuenta.values()];
}

// ---------- Dibujo ----------
const U = 24; // px por módulo (18 mm)
const H_DEV = 120; // alto de los equipos (90 mm)
const PASO = 240; // distancia entre rieles (180 mm)
const MI = 84; // margen izquierdo: bajadas de la barra de distribución
const MD = 96; // margen derecho: barras de neutro y tierra
const MS = 104; // margen superior: entrada del alimentador
const MB = 76; // margen inferior bajo el último riel
const H_REG = 78;

const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Carriles de cable: en cada canal (entre rieles o al costado) se buscan alturas libres para que los cables
// que se cruzan en x no se monten.
function carriles(base, paso, signo) {
  const usados = [];
  return (x1, x2) => {
    const a = Math.min(x1, x2) - 3; const b = Math.max(x1, x2) + 3;
    let i = 0;
    for (;; i++) { if (!(usados[i] || []).some(([p, q]) => a < q && b > p)) break; }
    (usados[i] ??= []).push([a, b]);
    return base + signo * i * paso;
  };
}

export function svgArmado(a, opciones = {}) {
  const sel = opciones.sel || null;
  const color = (c) => COLORES[c === 'L' ? a.faseMono : c] || '#888';
  const W = MI + a.porFila * U + MD;
  const yFila = (i) => MS + i * PASO;
  const Hpanel = MS + (a.filas - 1) * PASO + H_DEV + MB + (a.regletas ? H_REG : 0);
  const TOP = 34; // título
  const LEY = 58; // leyenda
  const out = [];
  const cables = []; // [orden, svg]
  const lineas = (pts, c, capa = 1) => {
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    let s = `<path d="${d}" fill="none" stroke="#0e141b" stroke-opacity="0.28" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (c === 'N') s += `<path d="${d}" fill="none" stroke="#6b7480" stroke-width="3.4" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>`;
    else if (c === 'PE') s += `<path d="${d}" fill="none" stroke="${COLORES.PE}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f2d21b" stroke-width="1.4" stroke-dasharray="5 5" stroke-linejoin="round"/>`;
    else s += `<path d="${d}" fill="none" stroke="${color(c)}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    cables.push([capa, s]);
  };
  // Posición de cada equipo y de sus bornes (x del polo i)
  const pos = [];
  a.rieles.forEach((f, i) => f.forEach((d) => pos.push({ ...d, fila: i, X: MI + d.x * U, Y: yFila(i), Wd: d.mod * U })));
  const bornes = (p) => p.cond.map((c, i) => ({ c, x: p.X + (i + 0.5) * (p.Wd / p.cond.length) }));
  const arriba = (p) => p.Y + 9; const abajo = (p) => p.Y + H_DEV - 9;
  // Canales: entre rieles se reparte por mitades (salidas del de arriba, entradas del de abajo)
  const canalSal = a.rieles.map((_, i) => carriles(yFila(i) + H_DEV + 32, 5, 1));
  const canalEnt = a.rieles.map((_, i) => carriles(yFila(i) - 12, 5, -1));
  const bajadas = carriles(MI - 16, 7, -1);
  const xBajada = {};
  const L0 = []; // cables con coordenadas ya desplazadas

  // Gabinete, placa y rieles
  out.push(`<rect x="2" y="${TOP + 2}" width="${W - 4}" height="${Hpanel - 4}" rx="14" fill="#c9ced4" stroke="#7d858f" stroke-width="2"/>
    <rect x="16" y="${TOP + 16}" width="${W - 32}" height="${Hpanel - 32}" rx="6" fill="#e6e8eb" stroke="#a9b0b8"/>`);
  for (const [cx, cy] of [[26, TOP + 26], [W - 26, TOP + 26], [26, TOP + Hpanel - 26], [W - 26, TOP + Hpanel - 26]]) out.push(`<circle cx="${cx}" cy="${cy}" r="5" fill="#b4bac2" stroke="#7d858f"/><path d="M${cx - 3} ${cy}h6M${cx} ${cy - 3}v6" stroke="#7d858f"/>`);
  const Y0 = TOP; // todo lo demás va desplazado por el título
  const rotR = []; // número de cada riel: se dibuja sobre los cables para que se lea
  for (let i = 0; i < a.filas; i++) {
    const y = Y0 + yFila(i) + H_DEV / 2 - 18;
    out.push(`<rect x="${MI - 10}" y="${y}" width="${a.porFila * U + 20}" height="36" rx="2" fill="#bfc5cc" stroke="#959da6"/><rect x="${MI - 10}" y="${y + 6}" width="${a.porFila * U + 20}" height="24" fill="#d5d9de"/>`);
    rotR.push(`<rect x="${MI - 33}" y="${y + 13}" width="19" height="12" rx="3" fill="#e6e8eb" fill-opacity="0.92"/><text x="${MI - 15}" y="${y + 22}" font-size="9" text-anchor="end" fill="#5b6470">R${i + 1}</text>`);
    const g = a.gruposRiel?.[i];
    if (a.secciones && g && (i === 0 || a.gruposRiel[i - 1] !== g)) {
      const nombre = g === 'otros' || g === 'cabecera' ? 'General' : g[0].toUpperCase() + g.slice(1);
      out.push(`<text x="30" y="${Y0 + yFila(i) + H_DEV / 2}" font-size="10" font-weight="700" text-anchor="middle" fill="#3a434e" transform="rotate(-90 30 ${Y0 + yFila(i) + H_DEV / 2})">${e(nombre)}</text>`);
    }
    const usado = a.rieles[i].reduce((s, d) => s + d.mod, 0);
    if (usado < a.porFila - 0.5) {
      const x0 = MI + usado * U + 3; const w = (a.porFila - usado) * U - 6;
      out.push(`<rect x="${x0}" y="${Y0 + yFila(i) + 8}" width="${w}" height="${H_DEV - 16}" rx="4" fill="none" stroke="#8d96a0" stroke-dasharray="5 4"/>
        ${w > 46 ? `<text x="${x0 + w / 2}" y="${Y0 + yFila(i) + H_DEV / 2 + 3}" font-size="10" text-anchor="middle" fill="#6b7480">Reserva ${fmt(a.porFila - usado)} mód.</text>` : ''}`);
    }
    if (a.bandejas && i < a.filas - 1) out.push(`<rect x="${MI - 6}" y="${Y0 + yFila(i) + H_DEV + (PASO - H_DEV) / 2 - 14}" width="${a.porFila * U + 12}" height="28" fill="#cfd4da" stroke="#a9b0b8"/>${Array.from({ length: Math.floor((a.porFila * U) / 14) }, (_, k) => `<rect x="${MI + k * 14}" y="${Y0 + yFila(i) + H_DEV + (PASO - H_DEV) / 2 - 14}" width="7" height="5" fill="#a9b0b8"/>`).join('')}`);
  }
  if (a.bandejas) out.push(`<rect x="${MI - 6}" y="${Y0 + yFila(a.filas - 1) + H_DEV + 30}" width="${a.porFila * U + 12}" height="26" fill="#cfd4da" stroke="#a9b0b8"/>`);

  // Barras de neutro y tierra (costado derecho)
  const xPE = W - 40; const xN = W - 70;
  const yBarra = Y0 + MS - 30; const hBarra = Math.min(Hpanel - MS - 10, Math.max(150, a.nPE * 14 + 30));
  out.push(`<rect x="${xPE - 7}" y="${yBarra}" width="14" height="${hBarra}" rx="3" fill="#c9a227" stroke="#8a6d12"/>${Array.from({ length: Math.min(a.nPE + 1, Math.floor((hBarra - 16) / 13)) }, (_, k) => `<circle cx="${xPE}" cy="${yBarra + 12 + k * 13}" r="3" fill="#8a6d12"/>`).join('')}
    ${Array.from({ length: Math.min(a.nPE, Math.floor((hBarra - 16) / 13)) }, (_, k) => `<path d="M${xPE + 7} ${yBarra + 12 + k * 13}h14" stroke="${COLORES.PE}" stroke-width="2.6"/><path d="M${xPE + 7} ${yBarra + 12 + k * 13}h14" stroke="#f2d21b" stroke-width="1.2" stroke-dasharray="3 3"/>`).join('')}<rect x="${xPE - 9}" y="${yBarra - 16}" width="18" height="14" rx="3" fill="${COLORES.PE}"/><text x="${xPE}" y="${yBarra - 6}" font-size="9" text-anchor="middle" fill="#fff" font-weight="700">PE</text>`);
  L0.push([[xPE, yBarra + hBarra], [xPE, yBarra + hBarra + 16]]);
  out.push(`<text x="${xPE}" y="${yBarra + hBarra + 27}" font-size="8" text-anchor="middle" fill="#3a434e">⏚ gabinete</text><text x="${xPE}" y="${yBarra + hBarra + 36}" font-size="8" text-anchor="middle" fill="#3a434e">y puerta</text>`);
  if (a.barraN) out.push(`<rect x="${xN - 7}" y="${yBarra}" width="14" height="${Math.min(hBarra, 130)}" rx="3" fill="#d7dade" stroke="#6b7480"/>${Array.from({ length: 8 }, (_, k) => `<circle cx="${xN}" cy="${yBarra + 12 + k * 14}" r="3" fill="#6b7480"/>`).join('')}
    <rect x="${xN - 9}" y="${yBarra - 16}" width="18" height="14" rx="3" fill="#ffffff" stroke="#6b7480"/><text x="${xN}" y="${yBarra - 6}" font-size="9" text-anchor="middle" fill="#1b1b1b" font-weight="700">N</text>`);

  // Equipos
  const general = pos.find((p) => p.rol === 'general');
  for (const p of pos) out.push(equipo(p, Y0, sel && p.bloque === sel, color));

  // ---- Cables (las coordenadas y llevan Y0 al final) ----
  const conY = (pts) => pts.map(([x, y]) => [x, y + Y0]);
  const L = (pts, c, capa) => lineas(conY(pts), c, capa);
  const tags = [];
  const tag = (x, y, t) => tags.push(`<g><rect x="${x - 2}" y="${Y0 + y - 8}" width="${t.length * 4.6 + 4}" height="11" rx="2" fill="#ffffff" fill-opacity="0.9" stroke="#8d96a0" stroke-width="0.5"/><text x="${x}" y="${Y0 + y}" font-size="8" fill="#1b232c">${e(t)}</text></g>`);
  // Alimentador: entra por arriba a la general (6.2.1 y 6.3.2), la tierra va directo a la barra PE
  if (general) {
    for (const b of bornes(general)) L([[b.x, 14], [b.x, arriba(general)]], b.c, 3);
    L([[xPE, 14], [xPE, yBarra - Y0 - 16]], 'PE', 3);
    out.push(`<text x="${general.X + general.Wd / 2}" y="${Y0 + 10}" font-size="9" text-anchor="middle" fill="#3a434e">Alimentador${a.S ? ` ${fmt(a.S)} mm²` : ''}</text>`);
  }
  // Salida de cada protección que alimenta a otras: la general (o su diferencial general, o su repartidor) y
  // la general de cada sección (o su repartidor)
  const enBloque = (id, rol) => pos.find((p) => p.bloque === id && p.rol === rol);
  const salida = {};
  {
    let s = general;
    const dg = enBloque('gen', 'difGeneral'); if (s && dg) { peine(s, [dg], false); s = dg; }
    const rg = enBloque('gen', 'repartidor'); if (s && rg) { peine(s, [rg], false); s = rg; }
    salida.gen = s;
    // Termomagnética propia antes de un diferencial: a su diferencial por cable
    for (const tm of pos.filter((p) => p.rol === 'difTM')) salida[`tm:${tm.grupoDif}`] = tm;
    for (const b of a.bloques.filter((x) => x.tipo === 'sec')) {
      let q = enBloque(b.id, 'seccion'); const rq = enBloque(b.id, 'repartidor');
      if (q && rq) { peine(q, [rq], false); q = rq; }
      salida[b.id] = q;
    }
  }
  if (a.cables?.length && general?.In) tag(general.X + 2, abajo(general) + 21, a.cables[0].txt);
  // Pilotos e instrumentos: desde la entrada del alimentador (6.2.14), con su protección de 10 A (6.2.15)
  const pProt = pos.find((p) => p.rol === 'pilotoProt');
  if (general && pProt) {
    for (const b of bornes(pProt)) {
      const g = bornes(general).find((x) => x.c === b.c); if (!g) continue;
      const y = canalEnt[0](g.x, b.x);
      L([[g.x, y], [b.x, y], [b.x, arriba(pProt)]], b.c, 2);
    }
    for (const q of pos.filter((p) => p.rol === 'piloto' || p.rol === 'medidor')) {
      for (const b of bornes(q)) {
        const s = bornes(pProt).find((x) => x.c === b.c); if (!s) continue;
        const y = canalSal[q.fila](s.x, b.x);
        L([[s.x, abajo(pProt)], [s.x, y], [b.x, y], [b.x, abajo(q)]], b.c, 2);
      }
    }
  }
  // Barra de neutro de las luces piloto e instrumentos: del neutro de la entrada, igual que sus fases
  if (a.barraN && general) {
    const n = bornes(general).find((x) => x.c === 'N');
    if (n) { const y = canalEnt[0](n.x, xN); L([[n.x, y], [xN, y], [xN, yBarra - Y0 - 16]], 'N', 1); }
  }
  // De cada protección a lo que alimenta (6.2.4.1): peine sobre equipos contiguos de iguales polos, o cable
  for (const [f, src] of Object.entries(salida)) {
    if (!src) continue;
    const cargas = pos.filter((p) => p.fuente === f);
    if (cargas.length) peine(src, cargas);
  }
  // Cada diferencial a sus automáticos (6.2.4.2); el neutro de los automáticos de 1 polo sale del diferencial
  for (const dif of pos.filter((p) => p.rol === 'dif' && p.grupoDif)) {
    const mcbs = pos.filter((p) => p.fuente === `dif:${dif.grupoDif}`);
    if (!mcbs.length) continue;
    peine(dif, mcbs);
    if (mcbs.every((p) => !p.cond.includes('N'))) {
      const n = bornes(dif).find((x) => x.c === 'N');
      const y = abajo(dif) + 12;
      L([[n.x, abajo(dif)], [n.x, y]], 'N', 2);
      out.push(`<rect x="${n.x - 10}" y="${Y0 + y}" width="20" height="12" rx="2" fill="#f4f5f6" stroke="#6b7480"/><text x="${n.x}" y="${Y0 + y + 9}" font-size="7.5" text-anchor="middle" fill="#1b1b1b">N×${mcbs.length}</text>`);
    }
  }
  // Salidas: cada automático baja a su borne o regleta con su número
  const yReg = MS + (a.filas - 1) * PASO + H_DEV + MB - 18;
  for (const p of pos.filter((q) => q.rol === 'circuito' || q.rol === 'sub')) {
    for (const b of bornes(p)) {
      if (b.c === 'N' && p.rol === 'circuito' && !p.cond.includes('N')) continue;
      L([[b.x, abajo(p)], [b.x, abajo(p) + 24]], b.c, 2);
    }
  }
  if (a.regletas) {
    const y = Y0 + yReg + 26;
    out.push(`<rect x="${MI - 10}" y="${y + 10}" width="${a.porFila * U + 20}" height="22" rx="2" fill="#bfc5cc" stroke="#959da6"/>`);
    const nb = a.circuitos.reduce((s, c) => s + c.fases.length + 2, 0);
    const wb = Math.min(10, (a.porFila * U) / Math.max(1, nb));
    let x = MI;
    for (const c of a.circuitos) {
      for (const k of [...c.fases, 'N', 'PE']) { out.push(`<rect x="${x}" y="${y}" width="${wb - 1}" height="42" rx="1.5" fill="${k === 'PE' ? '#2c9a4a' : k === 'N' ? '#ffffff' : '#9aa3ad'}" stroke="#5b6470" stroke-width="0.6"/>`); x += wb; }
    }
    out.push(`<text x="${MI}" y="${y + 54}" font-size="9" fill="#3a434e">Regleta de salida: ${a.circuitos.length} circuitos (fase, neutro y tierra) · RIC N°02, 6.2.12</text>`);
  }

  for (const pts of L0) lineas(pts, 'PE', 2);
  out.push(...cables.sort((x, y) => x[0] - y[0]).map((c) => c[1]), ...tags, ...rotR);
  // Encabezado y leyenda
  const head = `<text x="4" y="14" font-size="13" font-weight="700" fill="${opciones.tinta || '#14202b'}">${e(a.nombre)}</text>
    <text x="4" y="28" font-size="9.5" fill="${opciones.tinta || '#14202b'}" fill-opacity="0.75">${a.filas} riel${a.filas > 1 ? 'es' : ''} × ${a.porFila} módulos · ${fmt(a.usado)} ocupados · reserva ${fmt(a.libre)} · gabinete aprox. ${a.dims.ancho} × ${a.dims.alto} mm</text>`;
  const ley = [...(a.tri ? ['L1', 'L2', 'L3'] : [a.faseMono]), 'N', 'PE'];
  const yl = TOP + Hpanel + 16;
  const leyenda = `<text x="4" y="${yl}" font-size="9.5" font-weight="700" fill="${opciones.tinta || '#14202b'}">Cables (RIC N°04, 5.32)</text>${ley.map((c, i) => {
    const x = 4 + (i % 3) * Math.max(120, W / 3); const y = yl + 14 + Math.floor(i / 3) * 16;
    const dot = c === 'PE' ? `<rect x="${x}" y="${y - 7}" width="16" height="7" fill="${COLORES.PE}"/><rect x="${x + 4}" y="${y - 7}" width="4" height="7" fill="#f2d21b"/><rect x="${x + 12}" y="${y - 7}" width="4" height="7" fill="#f2d21b"/>`
      : `<rect x="${x}" y="${y - 7}" width="16" height="7" fill="${COLORES[c]}" stroke="#6b7480" stroke-width="0.6"/>`;
    return `${dot}<text x="${x + 21}" y="${y}" font-size="9.5" fill="${opciones.tinta || '#14202b'}">${c === 'PE' ? 'Protección' : c === 'N' ? 'Neutro' : a.tri ? FASE_TXT[c] : 'Fase'}: ${NOMBRE_COLOR[c]}</text>`;
  }).join('')}`;
  const Htot = TOP + Hpanel + LEY;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Htot}" width="${Math.round(W * (opciones.escala || 1))}" height="${Math.round(Htot * (opciones.escala || 1))}" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" class="armado-svg" role="img" aria-label="Armado del tablero ${e(a.nombre)}">
    ${opciones.fondo ? `<rect width="100%" height="100%" fill="${opciones.fondo}"/>` : ''}${head}${out.join('')}${leyenda}</svg>`;

  // Une la salida de «src» con la entrada de los equipos «dst»: cada tramo de equipos contiguos con los mismos
  // polos lleva un peine (dibujado sobre sus bornes) alimentado por un cable; un equipo suelto, un cable. En el
  // mismo riel, el cable sube por la unión con el primer equipo; en otro riel, baja por el costado izquierdo.
  function peine(src, dst) {
    const sb = bornes(src);
    // Se asignan primero los carriles más cercanos a los equipos: neutro, fase 3, 2 y 1, para que de arriba abajo
    // queden azul, negro, rojo y neutro (6.2.9)
    const RANGO = { N: 0, L3: 1, L2: 2, L1: 3, L: 3 };
    const enU = dst.map((p) => ({ ...p, x: p.X / U, mod: p.Wd / U }));
    // Repartidor pedido: un cable por equipo. Si son pocos se dibuja cada cable; si son muchos, van juntos en un mazo
    const directo = src.rol === 'repartidor' && a.repCable;
    const suelto = directo && dst.reduce((k, p) => k + p.cond.length, 0) <= 8;
    const runs = suelto ? enU.map((d) => [d]) : tramosPeine(enU);
    const nCable = {};
    const totCable = {};
    if (suelto) for (const p of dst) for (const c of p.cond) totCable[c] = (totCable[c] || 0) + 1;
    for (const run of runs) {
      const ps = run.map((r) => dst.find((p) => p.X === r.X && p.fila === r.fila));
      const conds = [...new Set(ps.flatMap((p) => p.cond))].sort((x, y) => RANGO[x] - RANGO[y]);
      const fila = ps[0].fila;
      const x0 = Math.min(...ps.map((p) => p.X));
      const misma = fila === src.fila && x0 >= src.X + src.Wd - 1;
      conds.forEach((c, ci) => {
        const b0 = sb.find((x) => x.c === c) || (c.startsWith('L') && sb.find((x) => x.c === 'L')); if (!b0) return;
        const k = nCable[c] = (nCable[c] ?? -1) + 1;
        const s = suelto ? { ...b0, x: b0.x + (k - (totCable[c] - 1) / 2) * 6 } : b0;
        const xs = ps.flatMap((p) => bornes(p).filter((b) => b.c === c).map((b) => b.x)); if (!xs.length) return;
        const xMax = Math.max(...xs);
        if (misma) {
          const xu = x0 + ((conds.length - 1) / 2 - ci) * 3.5; // por la unión entre equipos
          const yb = canalSal[src.fila](s.x, xu);
          const yt = canalEnt[fila](xu, xMax);
          L([[s.x, abajo(src)], [s.x, yb], [xu, yb], [xu, yt], [xMax, yt]], c, 1);
          for (const x of xs) L([[x, yt], [x, arriba(ps[0])]], c, 1);
          if (ps.length > 1 && !directo) out.push(peineBarra(xs, yt, Y0, color(c), c));
        } else {
          const kb = `${src.bloque}:${src.rol}:${c}${suelto ? `:${k}` : ''}`;
          // El carril se ocupa solo entre el riel de salida y el último al que llega: otra bajada más abajo lo reutiliza
          xBajada[kb] ??= bajadas(yFila(src.fila), yFila(suelto ? fila : Math.max(...dst.map((p) => p.fila))) - 10);
          const xb = xBajada[kb];
          const yb = canalSal[src.fila](xb, s.x);
          const yt = canalEnt[fila](xb, xMax);
          L([[s.x, abajo(src)], [s.x, yb], [xb, yb], [xb, yt], [xMax, yt]], c, 0);
          for (const x of xs) L([[x, yt], [x, arriba(ps[0])]], c, 1);
          if (ps.length > 1 && !directo) out.push(peineBarra(xs, yt, Y0, color(c), c));
        }
      });
    }
    if (directo && !suelto) tag(src.X + 2, abajo(src) + 21, `un cable a cada equipo (${dst.length})`);
  }
}

function peineBarra(xs, y, Y0, col, c) {
  if (xs.length < 2) return '';
  const a = Math.min(...xs) - 4; const b = Math.max(...xs) + 4;
  return `<rect x="${a}" y="${Y0 + y - 3}" width="${b - a}" height="6" rx="3" fill="${c === 'N' ? '#ffffff' : col}" fill-opacity="0.35" stroke="${c === 'N' ? '#6b7480' : col}" stroke-width="0.8"/>`;
}

function equipo(p, Y0, marcado, color) {
  const x = p.X + 1; const y = Y0 + p.Y; const w = p.Wd - 2; const h = H_DEV;
  const cx = x + w / 2;
  const borde = marcado ? 'stroke="#f08a00" stroke-width="3"' : 'stroke="#7d858f" stroke-width="1"';
  const tornillos = (yy) => p.cond.map((_, i) => { const bx = x + (i + 0.5) * (w / p.cond.length); return `<circle cx="${bx}" cy="${yy}" r="4.2" fill="#d9dde2" stroke="#7d858f"/><path d="M${bx - 2.6} ${yy}h5.2" stroke="#5b6470"/>`; }).join('');
  const txt = (t, yy, s = 8, peso = 400, col = '#1b232c') => (t ? `<text x="${cx}" y="${yy}" font-size="${s}" text-anchor="middle" font-weight="${peso}" fill="${col}">${e(String(t).length > Math.max(4, Math.floor(w / 5)) ? `${String(t).slice(0, Math.max(3, Math.floor(w / 5) - 1))}…` : t)}</text>` : '');
  const g = (s) => `<g data-arm-bloque="${e(p.bloque)}" style="cursor:pointer">${s}</g>`;
  if (p.tipo === 'piloto') {
    const c = color(p.fase || p.cond[0]);
    return g(`<rect x="${x}" y="${y + 18}" width="${w}" height="${h - 36}" rx="3" fill="#f7f7f5" ${borde}/><circle cx="${cx}" cy="${y + h / 2}" r="${Math.min(8, w / 2 - 2)}" fill="${c === '#1b1b1b' ? '#5a5a5a' : c}" stroke="#1b232c" stroke-width="0.8"/><circle cx="${cx - 2}" cy="${y + h / 2 - 2}" r="2" fill="#fff" fill-opacity="0.7"/>`);
  }
  if (p.tipo === 'medidor') {
    return g(`<rect x="${x}" y="${y + 6}" width="${w}" height="${h - 12}" rx="4" fill="#f7f7f5" ${borde}/>${tornillos(y + 14)}<rect x="${x + 6}" y="${y + 32}" width="${w - 12}" height="38" rx="3" fill="#18222c"/><text x="${cx}" y="${y + 48}" font-size="10" text-anchor="middle" fill="#7cf0a8" font-family="monospace">230.0</text><text x="${cx}" y="${y + 63}" font-size="10" text-anchor="middle" fill="#7cf0a8" font-family="monospace">12.4</text>${txt(p.et2, y + 86, 7.5)}${tornillos(y + h - 14)}`);
  }
  if (p.tipo === 'repartidor') {
    const filasR = p.cond.length;
    const hr = (h - 52) / filasR;
    return g(`<rect x="${x}" y="${y + 6}" width="${w}" height="${h - 12}" rx="4" fill="#eef0f2" ${borde}/>${tornillos(y + 14)}
      ${p.cond.map((c, i) => `<rect x="${x + 5}" y="${y + 24 + i * hr}" width="${w - 10}" height="${hr - 4}" rx="2" fill="${c === 'N' ? '#ffffff' : color(c)}" fill-opacity="${c === 'N' ? 1 : 0.85}" stroke="#5b6470" stroke-width="0.6"/>${Array.from({ length: Math.max(2, Math.floor((w - 14) / 9)) }, (_, k) => `<circle cx="${x + 11 + k * 9}" cy="${y + 24 + i * hr + (hr - 4) / 2}" r="2.2" fill="#d9dde2" stroke="#3a434e" stroke-width="0.5"/>`).join('')}`).join('')}
      ${txt(p.et2, y + h - 17, 7.5)}`);
  }
  const mccb = p.tipo === 'mccb';
  const dif = p.tipo === 'dif';
  const general = p.rol === 'general' || p.rol === 'difGeneral' || p.rol === 'seccion';
  const cuerpo = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${mccb ? '#2f3a46' : '#fbfbf9'}" ${borde}/>
    <rect x="${x + 2}" y="${y + 22}" width="${w - 4}" height="${h - 44}" rx="2" fill="${mccb ? '#3b4855' : general ? '#eef1f4' : '#f2f3f1'}"/>`;
  const palanca = `<rect x="${cx - Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4)}" y="${y + 58}" width="${2 * Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4)}" height="22" rx="3" fill="${dif ? '#1f6f8b' : general ? '#2a3440' : '#3a3f45'}"/><rect x="${cx - Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4) + 2}" y="${y + 60}" width="${2 * Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4) - 4}" height="5" rx="2" fill="#ffffff" fill-opacity="0.25"/>`;
  const prueba = dif ? `<circle cx="${x + w - 9}" cy="${y + 31}" r="4.5" fill="#f2c200" stroke="#8a6d12" stroke-width="0.6"/><text x="${x + w - 9}" y="${y + 33.5}" font-size="6" text-anchor="middle" font-weight="700" fill="#3a2f00">T</text>` : '';
  const numero = p.n ? `<rect x="${cx - 10}" y="${y + 24}" width="20" height="10" rx="2" fill="#24303d"/><text x="${cx}" y="${y + 31.6}" font-size="7.5" text-anchor="middle" fill="#fff" font-weight="700">C${p.n}</text>` : '';
  const col = mccb ? '#ffffff' : '#1b232c';
  return g(`${cuerpo}${tornillos(y + 10)}${tornillos(y + h - 10)}${numero}${prueba}${txt(p.et1, y + (p.n || dif ? 48 : 42), w >= 40 ? 11 : 9.5, 700, col)}${palanca}${txt(p.et2, y + 92, 7.5, 400, col)}`);
}
