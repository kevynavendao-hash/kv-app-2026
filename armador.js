// Armador del tablero: arma solo la vista frontal de cada tablero del proyecto (o del árbol de tableros) con sus
// equipos en riel DIN —general, diferenciales, automáticos, luces piloto e instrumentos—, los peines y el cableado
// con los colores del RIC N°04, 5.32 (fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco, protección verde o
// verde/amarillo). Revisa el espacio con el RIC N°02: reserva del 25 % en riel (6.1.16.3), peines o barras desde
// la general a los diferenciales y de cada diferencial a sus automáticos (6.2.4), regletas de salida y bandejas
// desde 8 circuitos (6.2.12 y 6.1.16.1). Reparte los circuitos monofásicos entre las fases. Se puede ajustar a
// mano (módulos por riel, rieles, orden de los equipos, fase de cada grupo). Funciones puras.

export const MOD_MM = 18; // ancho de un módulo DIN (IEC 60715 / DIN 43880)
export const ANCHOS = [12, 18, 24]; // módulos por riel de las cajas y gabinetes modulares más comunes
export const FILAS_MAX = 8;
export const RESERVA = 0.25; // RIC N°02, 6.1.16.3

// RIC N°04, 5.32
export const COLORES = { L1: '#1d5fd1', L2: '#1b1b1b', L3: '#d4232b', N: '#ffffff', PE: '#1f9a3b' };
export const NOMBRE_COLOR = { L1: 'azul', L2: 'negro', L3: 'rojo', N: 'blanco', PE: 'verde/amarillo' };
export const FASE_TXT = { L1: 'Fase 1 (R)', L2: 'Fase 2 (S)', L3: 'Fase 3 (T)' };

const num = (x) => { const v = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(v) ? v : 0; };
// Los C120 y NG125 ocupan 1,5 módulos por polo; los demás automáticos modulares, uno.
const anchoPolo = (familia) => (familia === 'C120' || familia === 'NG125' ? 1.5 : 1);
const PROT_NORMAL = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630];
const inSugerido = (I) => PROT_NORMAL.find((x) => x >= Math.max(10, I || 0) - 1e-9) ?? null;

// ---------- Datos de entrada ----------
// Un tablero para armar:
// { id, nombre, tri, In, tipoGeneral ('mcb'|'mccb'), curva, modeloG, familiaG, modeloC, familiaC, pilotos, instrumentos,
//   difGeneral (mA o null), salidas: [{ key, nombre, tri, In, curva, cant, kW, dif: { key, nombre, In, sens, polos } | null, sub }] }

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
        kW: ((c.P || 0) * (c.cant || 1)) / 1000, dif: df ? { key: `${t.id}-${df.n}`, nombre: df.nombre ?? String(df.n), In: df.In, sens: df.sens, polos: df.polos } : null };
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
      difGeneral: m?.datos?.ric02especial && t.circ.length ? 300 : null, salidas,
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
        dif: u && num(h.dif) > 0 ? { key: u.difG, nombre: u.difG.split('-').pop(), In: u.difIn, sens: num(h.dif), polos: u.difPolos } : null };
    });
    return { id: t.id, nombre: t.nombre || 'Tablero', tri: !!x.tri, In: num(t.In) || inSugerido(x.I), tipoGeneral: num(t.In) > 125 ? 'mccb' : 'mcb', curva: t.curva || 'C',
      modeloG: '', familiaG: '', modeloC: '', familiaC: '', pilotos: !!x.uni?.pilotos, instrumentos: !!x.uni?.instrumentos, difGeneral: null, salidas };
  });
}

// ---------- Equipos y bloques ----------
// Un bloque es lo que va junto en el riel: la general (con su diferencial general), las luces piloto con su
// protección, cada diferencial con sus automáticos, cada automático sin diferencial y cada salida a subtablero.
function bloquesDe(t, aj = {}) {
  const fasesTab = t.tri ? ['L1', 'L2', 'L3'] : ['L'];
  const polosMono = aj.polosMono === 2 ? 2 : 1;
  const wC = anchoPolo(t.familiaC);
  const bloques = [];
  const condGeneral = [...fasesTab, 'N'];
  const gen = { id: 'gen', tipo: 'gen', nombre: 'Protección general', devs: [] };
  const mccb = t.tipoGeneral === 'mccb';
  gen.devs.push({ tipo: mccb ? 'mccb' : 'general', polos: condGeneral.length, cond: condGeneral,
    mod: mccb ? (t.tri ? 6 : 4) : condGeneral.length * anchoPolo(t.familiaG), et1: t.In ? (mccb ? `${t.In} A` : `${t.curva || 'C'}${t.In}`) : 'General', et2: t.modeloG || (mccb ? 'Caja moldeada' : 'General'), rol: 'general', In: t.In, curva: t.curva || 'C' });
  if (t.difGeneral) gen.devs.push({ tipo: 'dif', polos: condGeneral.length, cond: condGeneral, mod: condGeneral.length, et1: `${t.In ? `${t.In} A` : ''}`, et2: `${t.difGeneral} mA`, rol: 'difGeneral', In: t.In, sens: t.difGeneral });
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
  for (const sa of t.salidas || []) {
    const cant = Math.max(1, sa.cant || 1);
    const mcbs = [];
    for (let i = 0; i < cant; i++) {
      const tri = !!sa.tri && t.tri;
      const polos = tri ? 3 : sa.sub ? (t.tri ? 1 : 1) + 1 : polosMono;
      const n = sa.sub ? null : ++nCirc;
      const subMccb = sa.sub && sa.tipo === 'mccb';
      const cond = tri ? ['L1', 'L2', 'L3'] : polos === 2 ? ['F', 'N'] : ['F'];
      const condSub = sa.sub ? (tri ? ['L1', 'L2', 'L3', 'N'] : ['F', 'N']) : cond;
      mcbs.push({ tipo: subMccb ? 'mccb' : 'mcb', polos: condSub.length, cond: condSub, mod: subMccb ? (tri ? 6 : 4) : condSub.length * (sa.sub ? anchoPolo(sa.familia) : wC),
        et1: sa.In ? (subMccb ? `${sa.In} A` : `${sa.curva || 'C'}${sa.In}`) : '–', et2: sa.sub ? `→ ${sa.nombre}` : (cant > 1 ? `${sa.nombre} ${i + 1}` : sa.nombre),
        rol: sa.sub ? 'sub' : 'circuito', n, nombre: sa.nombre + (cant > 1 ? ` (${i + 1}/${cant})` : ''), In: sa.In, curva: sa.curva, tri, kW: (sa.kW || 0) / cant, key: sa.key });
    }
    if (sa.dif) {
      let b = porDif.get(sa.dif.key);
      if (!b) {
        const tri = mcbs.some((x) => x.tri) || sa.dif.polos === 4;
        const cond = tri ? ['L1', 'L2', 'L3', 'N'] : ['F', 'N'];
        b = { id: `d:${sa.dif.key}`, tipo: 'dif', nombre: `Diferencial ${sa.dif.nombre}`, devs: [{ tipo: 'dif', polos: cond.length, cond, mod: cond.length, et1: sa.dif.In ? `${sa.dif.In} A` : '–', et2: `${sa.dif.sens} mA`, rol: 'dif', In: sa.dif.In, sens: sa.dif.sens, nombre: sa.dif.nombre }] };
        porDif.set(sa.dif.key, b); bloques.push(b);
      }
      b.devs.push(...mcbs);
    } else {
      bloques.push({ id: `${sa.sub ? 's' : 'c'}:${sa.key}`, tipo: sa.sub ? 'sub' : 'circ', nombre: sa.sub ? `Salida a ${sa.nombre}` : sa.nombre, devs: mcbs });
    }
  }
  // Fase de cada bloque monofásico en un tablero trifásico: el más cargado primero, a la fase con menos carga
  const carga = { L1: 0, L2: 0, L3: 0 };
  const kWb = (b) => b.devs.reduce((a, x) => a + (x.kW || 0), 0);
  const esMono = (b) => b.tipo !== 'gen' && b.tipo !== 'senal' && !b.devs.some((x) => x.cond.includes('L1'));
  for (const b of bloques) if (b.tipo !== 'gen' && b.tipo !== 'senal' && !esMono(b)) for (const f of ['L1', 'L2', 'L3']) carga[f] += kWb(b) / 3;
  const monos = bloques.filter(esMono);
  if (t.tri) {
    const fijos = monos.filter((b) => aj.fase?.[b.id] in carga);
    for (const b of fijos) { b.fase = aj.fase[b.id]; b.faseManual = true; carga[b.fase] += kWb(b); }
    for (const b of monos.filter((x) => !fijos.includes(x)).sort((a, c) => kWb(c) - kWb(a))) {
      b.fase = ['L1', 'L2', 'L3'].sort((x, y) => carga[x] - carga[y])[0]; carga[b.fase] += kWb(b);
    }
  } else for (const b of monos) b.fase = 'L';
  for (const b of monos) for (const d of b.devs) d.cond = d.cond.map((c) => (c === 'F' ? b.fase : c));
  for (const b of bloques) b.mod = b.devs.reduce((a, x) => a + x.mod, 0);
  return { bloques, carga, nCirc };
}

// Ordena los bloques: la general siempre primero; el resto según el orden escrito a mano (si lo hay).
function ordenar(bloques, orden = []) {
  const idx = (b) => { const i = orden.indexOf(b.id); return i < 0 ? Infinity : i; };
  const [gen, ...resto] = bloques;
  const base = new Map(resto.map((b, i) => [b.id, i]));
  return [gen, ...resto.sort((a, b) => (idx(a) - idx(b)) || (base.get(a.id) - base.get(b.id)))];
}

// Reparte los bloques en rieles de «porFila» módulos. Un bloque no se corta entre rieles salvo que no quepa
// en uno solo. nueva: { idBloque: true } fuerza un riel nuevo antes de ese bloque.
export function repartir(bloques, porFila, nueva = {}) {
  const filas = [[]];
  let usado = 0;
  const cerrar = () => { filas.push([]); usado = 0; };
  for (const b of bloques) {
    if (filas.at(-1).length && (nueva[b.id] || (usado + b.mod > porFila + 1e-9 && b.mod <= porFila + 1e-9))) cerrar();
    for (const d of b.devs) {
      if (usado + d.mod > porFila + 1e-9 && filas.at(-1).length) cerrar();
      filas.at(-1).push({ ...d, bloque: b.id, x: usado });
      usado += d.mod;
    }
  }
  return filas;
}

// ---------- Armado ----------
// aj (ajustes a mano, todos opcionales): { porFila, filas, orden: [idBloque], nueva: {idBloque: true},
//   polosMono: 1|2, faseMono: 'L1'|'L2'|'L3', fase: {idBloque: 'L1'|'L2'|'L3'} }
export function armar(t, aj = {}) {
  const { bloques: bs, carga, nCirc } = bloquesDe(t, aj);
  const bloques = ordenar(bs, aj.orden);
  const usado = bloques.reduce((a, b) => a + b.mod, 0);
  const libreOk = (cap) => cap - usado >= RESERVA * usado - 1e-9;
  // Elige el gabinete más chico que deja la reserva; si la persona fijó módulos o rieles, respeta eso.
  const anchos = ANCHOS.includes(Number(aj.porFila)) ? [Number(aj.porFila)] : ANCHOS;
  const filasFijas = Number(aj.filas) > 0 ? Number(aj.filas) : null;
  const cands = anchos.map((w) => {
    const filas = repartir(bloques, w, aj.nueva);
    let k = Math.max(filas.length, filasFijas || 0);
    if (!filasFijas) while (k < FILAS_MAX && !libreOk(w * k)) k++; // rieles extra para la reserva
    return { porFila: w, nFilas: k, filas, clave: [filasFijas ? (filas.length <= filasFijas ? 0 : 1) : (libreOk(w * k) ? 0 : 1), w * k + 8 * k, k] }; // cada riel extra pesa como 8 módulos (alto del gabinete)
  });
  const mejor = cands.sort((x, y) => x.clave[0] - y.clave[0] || x.clave[1] - y.clave[1] || x.clave[2] - y.clave[2])[0];
  const { porFila, filas } = mejor; const nFilas = mejor.nFilas;
  while (filas.length < nFilas) filas.push([]);
  const capacidad = porFila * nFilas;
  const libre = capacidad - usado;
  const devs = filas.flatMap((f, i) => f.map((d) => ({ ...d, fila: i })));
  const circuitos = devs.filter((d) => d.rol === 'circuito').sort((a, b) => a.n - b.n);
  const difs = bloques.filter((b) => b.tipo === 'dif');
  const regletas = nCirc >= 8; // 6.2.12
  const bandejas = nCirc >= 8; // 6.1.16.1
  const barraN = devs.some((d) => d.rol === 'piloto' || d.rol === 'medidor' || ((d.rol === 'circuito' || d.rol === 'sub') && d.cond.includes('N') && !bloques.find((b) => b.id === d.bloque && b.tipo === 'dif')));
  const peinesDif = difs.filter((b) => b.devs.length > 2).length;
  const peineGeneral = difs.length + bloques.filter((b) => b.tipo === 'circ' || b.tipo === 'sub').length > 1;
  const nPE = circuitos.length + bloques.filter((b) => b.tipo === 'sub').length + 1;
  // Medidas referenciales del gabinete: 18 mm por módulo más los costados (bajadas y barras), 150 mm por riel
  const ancho = Math.ceil((porFila * MOD_MM + 125) / 50) * 50;
  const alto = Math.ceil((nFilas * 180 + 110 + (regletas ? 70 : 0)) / 50) * 50;
  const fasesKW = t.tri ? carga : null;
  const prom = fasesKW ? (fasesKW.L1 + fasesKW.L2 + fasesKW.L3) / 3 : 0;
  const deseq = fasesKW && prom > 0 ? (Math.max(fasesKW.L1, fasesKW.L2, fasesKW.L3) - Math.min(fasesKW.L1, fasesKW.L2, fasesKW.L3)) / prom * 100 : 0;

  const avisos = [];
  const add = (estado, ref, texto) => avisos.push({ estado, ref, texto });
  const pct = usado > 0 ? (libre / usado) * 100 : 100;
  add(libreOk(capacidad) ? 'ok' : 'no', '6.1.16.3', libreOk(capacidad)
    ? `Quedan ${fmt(libre)} módulos libres de ${capacidad} (${fmt(pct, 0)} % de lo instalado): cumple la reserva del 25 % en riel.`
    : `Quedan ${fmt(libre)} módulos libres de ${capacidad}: la reserva debe ser al menos el 25 % de lo instalado (${fmt(Math.ceil(RESERVA * usado))} módulos). Agrega un riel o usa un gabinete más ancho.`);
  if (filas.some((f) => f.reduce((a, d) => a + d.mod, 0) > porFila + 1e-9)) add('no', '6.1.16.2', `Un equipo no cabe en un riel de ${porFila} módulos.`);
  if (difs.length + bloques.filter((b) => b.tipo === 'circ' || b.tipo === 'sub').length > 1) add('ok', '6.2.4.1', `De la general a ${difs.length > 1 ? `los ${difs.length} diferenciales` : 'las salidas'} con barra de distribución o peine (dibujado sobre los equipos).`);
  if (peinesDif) add('ok', '6.2.4.2', `${peinesDif === 1 ? 'Un peine' : `${peinesDif} peines`} del diferencial a sus automáticos. Usa el 100 % de los accesorios de fábrica (6.2.4.3).`);
  for (const b of difs) {
    const df = b.devs[0];
    if (b.devs.length - 1 > 3) add('no', 'RIC N°10 5.1.3.7', `${b.nombre}: protege ${b.devs.length - 1} circuitos (máximo 3).`);
    const filasB = new Set(devs.filter((d) => d.bloque === b.id).map((d) => d.fila));
    if (filasB.size > 1) add('info', '6.2.4.2', `${b.nombre} y sus automáticos quedaron en ${filasB.size} rieles: el peine no puede pasar de un riel a otro. Mueve el grupo o usa un riel más ancho.`);
    if (df.In == null) add('no', '6.2.6', `${b.nombre}: falta la corriente nominal.`);
  }
  if (regletas) add('exige', '6.2.12', `Regleta de salida para los ${nCirc} circuitos: los cables de los consumos se conectan a la regleta, no a los automáticos.`);
  if (bandejas) add('exige', '6.1.16.1', 'Bandejas portaconductores entre los rieles, ocupadas como máximo al 50 %.');
  if (fasesKW && deseq > 20 && prom > 0) add('info', 'Fases', `Diferencia entre fases de ${fmt(deseq, 0)} %: cambia la fase de algún grupo para equilibrar.`);
  add('info', '6.3.2', 'La alimentación llega por arriba a cada protección (contactos fijos): al abrir, los bornes de abajo quedan sin tensión.');

  return {
    id: t.id, nombre: t.nombre, tri: t.tri, faseMono: ['L1', 'L2', 'L3'].includes(aj.faseMono) ? aj.faseMono : 'L3',
    porFila, filas: nFilas, usado, capacidad, libre, reservaOk: libreOk(capacidad), reservaPct: pct,
    auto: !(aj.porFila || aj.filas || aj.orden?.length || Object.keys(aj.nueva || {}).length || Object.keys(aj.fase || {}).length || aj.polosMono === 2),
    dims: { ancho, alto }, rieles: filas.map((f) => f.map(({ bloque, tipo, polos, cond, mod, et1, et2, rol, n, x, fase, In, curva, sens }) => ({ bloque, tipo, polos, cond, mod, et1, et2, rol, n, x, fase, In: In ?? null, curva: curva ?? null, sens: sens ?? null }))),
    bloques: bloques.map((b) => ({ id: b.id, tipo: b.tipo, nombre: b.nombre, mod: b.mod, fase: b.fase || null, faseManual: !!b.faseManual, fila: devs.find((d) => d.bloque === b.id)?.fila ?? 0 })),
    circuitos: circuitos.map((c) => ({ n: c.n, nombre: c.nombre, In: c.In, curva: c.curva, polos: c.polos, fases: c.cond.filter((x) => x !== 'N'), kW: c.kW,
      dif: (() => { const b = bloques.find((x) => x.id === c.bloque); return b?.tipo === 'dif' ? { nombre: b.devs[0].nombre, In: b.devs[0].In, sens: b.devs[0].sens } : null; })() })),
    fasesKW, deseq, regletas, bandejas, barraN, nPE, peinesDif, peineGeneral, avisos,
    modelos: { general: t.modeloG, circuitos: t.modeloC },
  };
}

const fmt = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });

// Materiales del tablero para la cotización: [{ desc, unidad, cant }]
export function materiales(a) {
  const cuenta = new Map();
  const sum = (desc, k = 1, unidad = 'un') => { const c = cuenta.get(desc) || { desc, unidad, cant: 0 }; c.cant += k; cuenta.set(desc, c); };
  const mc = a.modelos?.circuitos ? ` (${a.modelos.circuitos})` : '';
  const mg = a.modelos?.general ? ` (${a.modelos.general})` : '';
  const aut = (d, extra = '') => (d.tipo === 'mccb' ? `Interruptor caja moldeada ${d.polos}P ${d.In ? `${d.In} A` : '(calibre por definir)'}${extra}`
    : `Interruptor automático ${d.polos}P ${d.In ? `${d.In} A curva ${d.curva || 'C'}` : '(calibre por definir)'}${extra}`);
  for (const d of a.rieles.flat()) {
    if (d.rol === 'general') sum(aut(d, ` general${mg}`));
    else if (d.rol === 'difGeneral') sum(`Protector diferencial general ${d.polos}P ${d.In ? `${d.In} A ` : ''}${d.sens} mA`);
    else if (d.rol === 'dif') sum(`Protector diferencial ${d.polos}P ${d.In ? `${d.In} A ` : ''}${d.sens} mA`);
    else if (d.rol === 'pilotoProt') sum(aut(d, ` (luces piloto)${mc}`));
    else if (d.rol === 'piloto') sum('Luz piloto modular 230 V');
    else if (d.rol === 'medidor') sum('Multimedidor modular de tensión y corriente');
    else if (d.rol === 'circuito' || d.rol === 'sub') sum(aut(d, d.tipo === 'mccb' ? '' : mc));
  }
  sum(`Gabinete modular ${a.filas} × ${a.porFila} módulos (aprox. ${a.dims.ancho} × ${a.dims.alto} mm), con puerta y cubierta cubreequipos`);
  sum('Riel DIN 35 mm', a.filas);
  const peines = a.peinesDif + (a.peineGeneral ? a.filas : 0);
  if (peines) sum('Peine de conexión con sus tapas y accesorios (RIC N°02, 6.2.4)', peines);
  sum('Barra de tierra de protección (PE)');
  if (a.barraN) sum('Barra de neutro aislada');
  if (a.regletas) sum('Borne de regleta (fase, neutro y tierra por circuito)', a.circuitos.reduce((s, c) => s + c.fases.length + 2, 0));
  if (a.bandejas) sum('Bandeja ranurada para tablero', Math.max(1, Math.round(a.filas * a.dims.ancho / 100) / 10), 'm');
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

  // Gabinete, placa y rieles
  out.push(`<rect x="2" y="${TOP + 2}" width="${W - 4}" height="${Hpanel - 4}" rx="14" fill="#c9ced4" stroke="#7d858f" stroke-width="2"/>
    <rect x="16" y="${TOP + 16}" width="${W - 32}" height="${Hpanel - 32}" rx="6" fill="#e6e8eb" stroke="#a9b0b8"/>`);
  for (const [cx, cy] of [[26, TOP + 26], [W - 26, TOP + 26], [26, TOP + Hpanel - 26], [W - 26, TOP + Hpanel - 26]]) out.push(`<circle cx="${cx}" cy="${cy}" r="5" fill="#b4bac2" stroke="#7d858f"/><path d="M${cx - 3} ${cy}h6M${cx} ${cy - 3}v6" stroke="#7d858f"/>`);
  const Y0 = TOP; // todo lo demás va desplazado por el título
  for (let i = 0; i < a.filas; i++) {
    const y = Y0 + yFila(i) + H_DEV / 2 - 18;
    out.push(`<rect x="${MI - 10}" y="${y}" width="${a.porFila * U + 20}" height="36" rx="2" fill="#bfc5cc" stroke="#959da6"/><rect x="${MI - 10}" y="${y + 6}" width="${a.porFila * U + 20}" height="24" fill="#d5d9de"/>`);
    out.push(`<text x="${MI - 14}" y="${y + 22}" font-size="9" text-anchor="end" fill="#5b6470">R${i + 1}</text>`);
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
  if (a.barraN) out.push(`<rect x="${xN - 7}" y="${yBarra}" width="14" height="${Math.min(hBarra, 130)}" rx="3" fill="#d7dade" stroke="#6b7480"/>${Array.from({ length: 8 }, (_, k) => `<circle cx="${xN}" cy="${yBarra + 12 + k * 14}" r="3" fill="#6b7480"/>`).join('')}
    <rect x="${xN - 9}" y="${yBarra - 16}" width="18" height="14" rx="3" fill="#ffffff" stroke="#6b7480"/><text x="${xN}" y="${yBarra - 6}" font-size="9" text-anchor="middle" fill="#1b1b1b" font-weight="700">N</text>`);

  // Equipos
  const general = pos.find((p) => p.rol === 'general');
  const difGen = pos.find((p) => p.rol === 'difGeneral');
  for (const p of pos) out.push(equipo(p, Y0, sel && p.bloque === sel, color));

  // ---- Cables (las coordenadas y llevan Y0 al final) ----
  const conY = (pts) => pts.map(([x, y]) => [x, y + Y0]);
  const L = (pts, c, capa) => lineas(conY(pts), c, capa);
  // Alimentador: entra por arriba a la general (6.3.2), la tierra va directo a la barra PE
  if (general) {
    for (const b of bornes(general)) L([[b.x, 14], [b.x, arriba(general)]], b.c, 3);
    L([[xPE, 14], [xPE, yBarra - Y0 - 16]], 'PE', 3);
    out.push(`<text x="${general.X + general.Wd / 2}" y="${Y0 + 10}" font-size="9" text-anchor="middle" fill="#3a434e">Alimentador</text>`);
  }
  // Desde dónde sale la distribución: la general, o su diferencial general
  let fuente = general;
  if (general && difGen) { puente(general, [difGen]); fuente = difGen; }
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
  // Barra de distribución: de la general a los diferenciales y a las salidas sin diferencial (6.2.4.1)
  const alimentados = pos.filter((p) => p.rol === 'dif' || ((p.rol === 'circuito' || p.rol === 'sub') && !a.bloques.find((b) => b.id === p.bloque && b.tipo === 'dif')));
  if (fuente && alimentados.length) peine(fuente, alimentados, true);
  // Cada diferencial a sus automáticos (6.2.4.2); el neutro de los automáticos de 1 polo sale del diferencial
  for (const b of a.bloques.filter((x) => x.tipo === 'dif')) {
    const ps = pos.filter((p) => p.bloque === b.id);
    const dif = ps.find((p) => p.rol === 'dif'); const mcbs = ps.filter((p) => p.rol === 'circuito');
    if (dif && mcbs.length) peine(dif, mcbs, mcbs.length > 1);
    if (dif && mcbs.length && mcbs.every((p) => !p.cond.includes('N'))) {
      const n = bornes(dif).find((x) => x.c === 'N');
      const y = abajo(dif) + 12;
      L([[n.x, abajo(dif)], [n.x, y]], 'N', 2);
      out.push(`<rect x="${n.x - 10}" y="${Y0 + y}" width="20" height="12" rx="2" fill="#f4f5f6" stroke="#6b7480"/><text x="${n.x}" y="${Y0 + y + 9}" font-size="7.5" text-anchor="middle" fill="#1b1b1b">N×${mcbs.length}</text>`);
    }
  }
  // Barra de neutro: desde el neutro de la general
  if (a.barraN && fuente) {
    const n = bornes(fuente).find((x) => x.c === 'N');
    if (n) { const y = canalSal[fuente.fila](n.x, xN); L([[n.x, abajo(fuente)], [n.x, y], [xN, y], [xN, yBarra - Y0 - 16]], 'N', 1); }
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

  out.push(...cables.sort((x, y) => x[0] - y[0]).map((c) => c[1]));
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

  // Une la salida de «src» con la entrada de los equipos «dst». En el mismo riel sube por la unión entre src y el
  // primer equipo; en otro riel baja por el costado izquierdo. barra: dibuja el peine sobre los equipos.
  function peine(src, dst, barra) {
    const conds = [...new Set(dst.flatMap((p) => p.cond))];
    const sb = bornes(src);
    const porFila = new Map();
    for (const p of dst) { if (!porFila.has(p.fila)) porFila.set(p.fila, []); porFila.get(p.fila).push(p); }
    conds.forEach((c, ci) => {
      const s = sb.find((x) => x.c === c) || (c.startsWith('L') && sb.find((x) => x.c === 'L')); if (!s) return;
      for (const [fila, ps] of porFila) {
        const tomas = ps.flatMap((p) => bornes(p).filter((b) => b.c === c)); if (!tomas.length) continue;
        const xs = tomas.map((b) => b.x);
        const misma = fila === src.fila && Math.min(...ps.map((p) => p.X)) >= src.X + src.Wd - 1;
        if (misma) {
          const xu = Math.min(...ps.map((p) => p.X)) + (ci - (conds.length - 1) / 2) * 3.5; // por la unión entre equipos
          const yb = canalSal[src.fila](s.x, xu);
          const yt = canalEnt[fila](xu, Math.max(...xs));
          L([[s.x, abajo(src)], [s.x, yb], [xu, yb], [xu, yt], [Math.max(...xs), yt]], c, 1);
          for (const x of xs) L([[x, yt], [x, arriba(ps[0])]], c, 1);
          if (barra) out.push(peineBarra(xs, yt, Y0, color(c), c));
        } else {
          const kb = `${src.bloque}:${c}`;
          xBajada[kb] ??= bajadas(0, 1);
          const xb = xBajada[kb];
          const yb = canalSal[src.fila](xb, s.x);
          const yt = canalEnt[fila](xb, Math.max(...xs));
          L([[s.x, abajo(src)], [s.x, yb], [xb, yb], [xb, yt], [Math.max(...xs), yt]], c, 0);
          for (const x of xs) L([[x, yt], [x, arriba(ps[0])]], c, 1);
          if (barra) out.push(peineBarra(xs, yt, Y0, color(c), c));
        }
      }
    });
  }
  function puente(src, dsts) { peine(src, dsts, false); }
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
  const mccb = p.tipo === 'mccb';
  const dif = p.tipo === 'dif';
  const general = p.rol === 'general' || p.rol === 'difGeneral';
  const cuerpo = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${mccb ? '#2f3a46' : '#fbfbf9'}" ${borde}/>
    <rect x="${x + 2}" y="${y + 22}" width="${w - 4}" height="${h - 44}" rx="2" fill="${mccb ? '#3b4855' : general ? '#eef1f4' : '#f2f3f1'}"/>`;
  const palanca = `<rect x="${cx - Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4)}" y="${y + 58}" width="${2 * Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4)}" height="22" rx="3" fill="${dif ? '#1f6f8b' : general ? '#2a3440' : '#3a3f45'}"/><rect x="${cx - Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4) + 2}" y="${y + 60}" width="${2 * Math.min(w / 2 - 4, (general ? 0.38 : 0.3) * w + 4) - 4}" height="5" rx="2" fill="#ffffff" fill-opacity="0.25"/>`;
  const prueba = dif ? `<circle cx="${x + w - 9}" cy="${y + 31}" r="4.5" fill="#f2c200" stroke="#8a6d12" stroke-width="0.6"/><text x="${x + w - 9}" y="${y + 33.5}" font-size="6" text-anchor="middle" font-weight="700" fill="#3a2f00">T</text>` : '';
  const numero = p.n ? `<rect x="${cx - 10}" y="${y + 24}" width="20" height="10" rx="2" fill="#24303d"/><text x="${cx}" y="${y + 31.6}" font-size="7.5" text-anchor="middle" fill="#fff" font-weight="700">C${p.n}</text>` : '';
  const col = mccb ? '#ffffff' : '#1b232c';
  return g(`${cuerpo}${tornillos(y + 10)}${tornillos(y + h - 10)}${numero}${prueba}${txt(p.et1, y + (p.n || dif ? 48 : 42), w >= 40 ? 11 : 9.5, 700, col)}${palanca}${txt(p.et2, y + 92, 7.5, 400, col)}`);
}
