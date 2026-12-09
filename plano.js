// Plano simple de la instalación: recintos con medidas, puntos (centros, enchufes, interruptores, equipos) y tablero.
// Con las posiciones estima la canalización y el cable de cada circuito. Es una aproximación: los recorridos se
// calculan en línea recta por el cielo (en ángulo recto), con bajadas verticales a cada caja.

export const ALTO_DEFECTO = 2.4; // altura de cielo (m)
// Alturas de montaje sobre el piso (m). Interruptores entre 0,80 y 1,40 m (RIC N°10, 5.1.2.4); enchufes según uso (5.1.2.7).
export const ALTURAS = { c: null, e: 0.3, i: 1.1, q: 0.6, t: 1.5 };
export const HOLGURA = 1.1; // +10% de cable para conexiones y curvas
export const CONDUCTORES = 3; // fase, neutro y tierra
export const COLORES = ['#1f77b4', '#d62728', '#2ca02c', '#9467bd', '#ff7f0e', '#17becf', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22'];

const num = (v) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const r1 = (x) => Math.round(x * 10) / 10;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Medidas de un recinto: ancho × largo si están; si no, un cuadrado con su superficie; si no, 3 × 3 m
export function dimensiones(rec) {
  const a = num(rec.ancho); const l = num(rec.largo);
  if (a > 0 && l > 0) return { w: a, h: l };
  const s = num(rec.area);
  if (s > 0) { const lado = Math.max(1, r1(Math.sqrt(s))); return { w: lado, h: r1(s / lado) || lado }; }
  return { w: 3, h: 3 };
}

// Ubica en filas los recintos que aún no tienen posición
export function autoUbicar(recs, forzar = false) {
  const dims = recs.map(dimensiones);
  const total = dims.reduce((a, d) => a + d.w * d.h, 0);
  const anchoFila = Math.max(8, r1(Math.sqrt(total) * 1.4));
  let x = 0; let y = 0; let altoFila = 0;
  if (!forzar) {
    const ub = recs.filter((r) => r.px != null && r.py != null);
    if (ub.length) { // los nuevos van debajo de lo ya dibujado
      y = Math.max(...ub.map((r) => r.py + dimensiones(r).h)) + 0.5;
    }
  }
  recs.forEach((r, i) => {
    if (!forzar && r.px != null && r.py != null) return;
    const d = dims[i];
    if (x > 0 && x + d.w > anchoFila) { x = 0; y += altoFila; altoFila = 0; }
    r.px = r1(x); r.py = r1(y);
    x += d.w; altoFila = Math.max(altoFila, d.h);
  });
}

// Posiciones relativas (0 a 1) de n puntos de un tipo dentro de un recinto de w × h
export function repartir(tipo, n, w = 3, h = 3) {
  if (!n) return [];
  if (tipo === 'c') {
    const cols = Math.max(1, Math.round(Math.sqrt(n * w / h)));
    const filas = Math.ceil(n / cols);
    return Array.from({ length: n }, (_, k) => {
      const f = Math.floor(k / cols); const enFila = f === filas - 1 ? n - f * cols : cols; const c = k % cols;
      return [Math.round(((c + 0.5) / enFila) * 100) / 100, Math.round(((f + 0.5) / filas) * 100) / 100];
    });
  }
  if (tipo === 'i') return Array.from({ length: n }, (_, k) => [Math.min(0.9, 0.12 + k * 0.1), 1]);
  // Enchufes repartidos por el perímetro, partiendo por la pared de arriba
  const P = 2 * (w + h);
  return Array.from({ length: n }, (_, k) => {
    let t = ((k + 0.5) / n) * P;
    if (t < w) return [t / w, 0];
    t -= w; if (t < h) return [1, t / h];
    t -= h; if (t < w) return [1 - t / w, 1];
    t -= w; return [0, 1 - t / h];
  }).map(([a, b]) => [Math.round(a * 100) / 100, Math.round(b * 100) / 100]);
}

// Tipo de canalización de cada tramo: 'embutido' o 'vista' (sobrepuesta). Por defecto, el de la instalación.
export const TIPOS_TRAMO = { embutido: 'Embutido', vista: 'Sobrepuesto' };
export const tramoDefecto = (canalizaciones) => {
  const l = canalizaciones || [];
  return l.find((x) => x === 'embutido' || x === 'vista') ?? (l.includes('intemperie') ? 'vista' : 'embutido');
};
const tipoValido = (v) => (v === 'embutido' || v === 'vista' ? v : null);

// Letras de comando: a, b, … z, aa, ab, …
export const letra = (n) => (n < 26 ? '' : letra(Math.floor(n / 26) - 1)) + String.fromCharCode(97 + (n % 26));
const ajustarLetras = (lista, n) => Array.from({ length: n }, (_, j) => (Array.isArray(lista) ? lista[j] ?? null : null));

/**
 * Cada interruptor lleva una letra y cada centro la letra del interruptor que lo enciende (convención de planos).
 * Los interruptores nuevos toman la primera letra libre; un centro sin letra válida queda con la del primer
 * interruptor de su recinto. Dos interruptores con la misma letra son una combinación (escalera).
 */
export function asignarLetras(recs) {
  const usadas = new Set();
  for (const rec of recs) {
    rec.let ??= {};
    rec.let.i = ajustarLetras(rec.let.i, rec.pts?.i?.length || 0);
    rec.let.c = ajustarLetras(rec.let.c, rec.pts?.c?.length || 0);
    rec.let.i.forEach((l) => l && usadas.add(l));
  }
  let n = 0;
  const libre = () => { while (usadas.has(letra(n))) n++; const l = letra(n); usadas.add(l); return l; };
  for (const rec of recs) rec.let.i = rec.let.i.map((l) => l || libre());
  const deInterruptor = new Set(recs.flatMap((rec) => rec.let.i));
  for (const rec of recs) rec.let.c = rec.let.c.map((l) => (l && deInterruptor.has(l) ? l : rec.let.i[0] || null));
}

const ajustar = (lista, tipo, n, w, h) => {
  const actual = Array.isArray(lista) ? lista.slice(0, n) : [];
  if (actual.length === n) return actual;
  const nuevos = repartir(tipo, n, w, h);
  return [...actual, ...nuevos.slice(actual.length)];
};

// Equipos con circuito propio (aparecen como punto en el plano)
// Equipos con conexión propia en el plano: los de 1.500 W o más y los que quedan solos en su circuito
const equiposDedicados = (r) => (r.circuitos || []).flatMap((c) => {
  const partes = c.partes || [];
  if (!partes.some((x) => x.clase)) return c.tipo === 'Equipo dedicado' && partes[0]?.nombre ? [partes[0].nombre] : [];
  const solo = c.tipo === 'Equipo dedicado' || c.tipo === 'Equipos';
  return partes.filter((x) => x.clase === 'eq' && (x.punto || solo)).map((x) => x.nombre);
});
const COCINA = /horno|cocina|encimera|campana|lavavajilla|microond/i;
const BANO = /termo|calef[oó]n|ducha|secador/i;

/**
 * Completa en el estado del asistente (s) las posiciones del plano y devuelve el modelo con coordenadas absolutas.
 * r es el resultado de calcularInstalacion con los mismos recintos y equipos.
 */
export function prepararPlano(s, r) {
  s.plano ??= {};
  const idx = (s.recintos || []).map((x, k) => (x && x.tipo ? k : -1)).filter((k) => k >= 0);
  const recs = idx.map((k) => s.recintos[k]);
  autoUbicar(recs);
  const salas = recs.map((rec, i) => {
    const d = dimensiones(rec);
    const det = r.recintos?.[i] || {};
    // Al menos un interruptor si hay centros; los que agregue la persona se mantienen
    const nC = det.nC || 0; const nE = det.nE || 0; const nI = nC ? Math.max(1, rec.pts?.i?.length || 0) : 0;
    rec.pts ??= {};
    rec.pts.c = ajustar(rec.pts.c, 'c', nC, d.w, d.h);
    rec.pts.e = ajustar(rec.pts.e, 'e', nE, d.w, d.h);
    rec.pts.i = ajustar(rec.pts.i, 'i', nI, d.w, d.h);
    // Tipo del tramo que llega a cada punto (null = el de la instalación)
    rec.can ??= {};
    for (const t of ['c', 'e', 'i']) rec.can[t] = Array.from({ length: rec.pts[t].length }, (_, j) => tipoValido(rec.can[t]?.[j]));
    // i: posición entre los recintos calculados; k: posición en s.recintos
    return { i, k: idx[i], nombre: det.nombre || rec.nombre || rec.tipo, tipo: rec.tipo, x: rec.px, y: rec.py, w: d.w, h: d.h, pts: rec.pts };
  });
  asignarLetras(recs);
  salas.forEach((sa, i) => { sa.let = recs[i].let; sa.can = recs[i].can; });
  // Tablero: por defecto en la pared izquierda del primer recinto
  if (!Array.isArray(s.plano.tablero) && salas[0]) s.plano.tablero = [salas[0].x, r1(salas[0].y + Math.min(1, salas[0].h / 2))];
  // Equipos con circuito propio
  const nombres = equiposDedicados(r);
  const usados = new Set();
  const equipos = [];
  for (const nombre of nombres) {
    const k = (s.equipos || []).findIndex((e, j) => !usados.has(j) && (e.nombre || 'Equipo') === nombre);
    if (k < 0) continue;
    usados.add(k);
    const e = s.equipos[k];
    if (e.px == null || e.py == null) {
      const dest = salas.find((x) => (COCINA.test(nombre) && x.tipo === 'cocina') || (BANO.test(nombre) && x.tipo === 'bano')) || salas[0];
      const n = equipos.length;
      e.px = dest ? r1(dest.x + dest.w * (0.25 + 0.2 * (n % 3))) : n; e.py = dest ? r1(dest.y + dest.h * 0.92) : 0; // junto a la pared, sin tapar los centros
    }
    equipos.push({ k, nombre, x: e.px, y: e.py, can: tipoValido(e.can) });
  }
  // Cajas de derivación puestas por la persona: { x, y, c (circuito), ctipo, sw (interruptor, si va en su tramo), can }
  if (!Array.isArray(s.plano.cajas)) s.plano.cajas = [];
  return { salas, tablero: s.plano.tablero || [0, 0], equipos, cajas: s.plano.cajas, alto: num(s.plano.alto) || ALTO_DEFECTO, canal: tramoDefecto(s.canalizaciones) };
}

// Coordenadas absolutas de los puntos de una sala
export const absoluto = (sala, [fx, fy]) => [sala.x + fx * sala.w, sala.y + fy * sala.h];

const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const bajada = (tipo, alto) => (ALTURAS[tipo] == null ? 0 : Math.max(0, alto - ALTURAS[tipo]));

// Árbol de mínima longitud (Prim) con distancias en ángulo recto, desde el tablero (nodo 0)
function arbol(nodos) {
  const n = nodos.length;
  const en = Array(n).fill(false); const dist = Array(n).fill(Infinity); const padre = Array(n).fill(-1); const desde = Array(n).fill(0);
  dist[0] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1;
    for (let v = 0; v < n; v++) if (!en[v] && (u < 0 || dist[v] < dist[u])) u = v;
    en[u] = true;
    if (padre[u] >= 0) desde[u] = desde[padre[u]] + manhattan(nodos[u], nodos[padre[u]]);
    for (let v = 0; v < n; v++) {
      const d = manhattan(nodos[u], nodos[v]);
      if (!en[v] && d < dist[v]) { dist[v] = d; padre[v] = u; }
    }
  }
  const largo = padre.reduce((a, p, v) => a + (p >= 0 ? manhattan(nodos[p], nodos[v]) : 0), 0);
  return { padre, desde, largo };
}

/**
 * Reparte los puntos del plano entre los circuitos y estima canalización, cable y el recorrido más largo de cada uno.
 */
export function estimarRecorridos(modelo, r) {
  const alto = modelo.alto || ALTO_DEFECTO;
  const pozo = new Map();
  const meter = (k, p) => { if (!pozo.has(k)) pozo.set(k, []); pozo.get(k).push(p); };
  for (const sala of modelo.salas) {
    for (const t of ['c', 'e', 'i']) {
      (sala.pts[t] || []).forEach((f, j) => { const [x, y] = absoluto(sala, f); meter(`${sala.i}|${t}`, { x, y, tipo: t, sala: sala.i, j, letra: sala.let?.[t]?.[j] ?? null, can: sala.can?.[t]?.[j] ?? null, clave: `${sala.i}|${t}|${j}` }); });
    }
  }
  modelo.equipos.forEach((e, n) => meter(`q|${e.nombre}`, { x: e.x, y: e.y, tipo: 'q', k: e.k, can: e.can ?? null, clave: `q|${n}` }));
  const defecto = modelo.canal || 'embutido';
  const tipoDe = (p) => p.can || defecto;
  const salaPorNombre = new Map(modelo.salas.map((s) => [s.nombre, s.i]));

  // Demanda de cada circuito; los circuitos "(división)" se llevan la mitad de los puntos de su circuito de origen
  const demanda = new Map((r.circuitos || []).map((c) => [c, (c.partes || []).map((p) => ({ ...p }))]));
  for (const d of r.circuitos || []) {
    const p0 = d.partes?.[0];
    if (!p0 || !/ \(división\)$/.test(p0.nombre)) continue;
    const nombres = p0.nombre.replace(/ \(división\)$/, '');
    const orig = (r.circuitos || []).find((c) => c !== d && c.tipo === d.tipo && c.partes.map((x) => x.nombre).join(', ') === nombres);
    if (!orig) { demanda.set(d, []); continue; }
    const lista = demanda.get(orig); const nueva = [];
    let k = p0.n;
    for (let j = lista.length - 1; j >= 0 && k > 0; j--) {
      const t = Math.min(k, lista[j].n);
      lista[j].n -= t; k -= t; nueva.unshift({ nombre: lista[j].nombre, n: t });
    }
    demanda.set(d, nueva);
  }

  const T = { x: modelo.tablero[0], y: modelo.tablero[1], tipo: 't' };
  const bajT = bajada('t', alto);
  const circuitos = r.circuitos || [];
  // Cajas de derivación: se quedan con su circuito mientras siga existiendo con el mismo tipo
  const usadas = new Set();
  const cajas = (modelo.cajas || []).map((k, n) => {
    const c = circuitos.find((x) => x.id === k.c && (!k.ctipo || x.tipo === k.ctipo));
    return { x: k.x, y: k.y, tipo: 'k', can: tipoValido(k.can), clave: `k|${n}`, sw: k.sw || null, circ: c ? c.id : null };
  });

  // 1) Centros, enchufes y equipos de cada circuito
  //    Cada parte dice si son centros, enchufes o un equipo; sin eso, se deduce del tipo de circuito.
  const feeds = circuitos.map((c) => {
    const tipoPunto = c.tipo === 'Iluminación' ? 'c' : 'e';
    const puntos = [];
    for (const parte of demanda.get(c) || []) {
      if (!parte.n) continue;
      const si = parte.clase === 'eq' ? null : (parte.ri != null && modelo.salas[parte.ri] ? parte.ri : salaPorNombre.get(parte.nombre));
      const t = parte.clase === 'luz' ? 'c' : parte.clase === 'ench' ? 'e' : tipoPunto;
      const clave = si != null ? `${si}|${t}` : `q|${parte.nombre}`;
      puntos.push(...(pozo.get(clave) || []).splice(0, si != null ? parte.n : 1));
    }
    return puntos;
  });

  // 2) Cada interruptor va con el circuito con centros que tiene más centros con su letra
  const luces = circuitos.map((c, ci) => (c.tipo === 'Iluminación' || feeds[ci].some((p) => p.tipo === 'c') ? ci : -1)).filter((ci) => ci >= 0);
  const interruptores = circuitos.map(() => []);
  for (const sala of modelo.salas) {
    for (const s of pozo.get(`${sala.i}|i`) || []) {
      let mejor = -1; let nMejor = 0;
      for (const ci of luces) {
        const n = feeds[ci].filter((p) => p.tipo === 'c' && p.letra === s.letra).length;
        if (n > nMejor) { mejor = ci; nMejor = n; }
      }
      if (mejor < 0) mejor = luces.find((ci) => feeds[ci].some((p) => p.sala === s.sala)) ?? luces[0] ?? -1;
      if (mejor >= 0) interruptores[mejor].push(s);
    }
  }

  // 3) Metros por circuito. Iluminación: fase, neutro y tierra entre el tablero y los centros; a cada interruptor
  //    baja fase y retorno (3 hilos si es combinación) y el retorno sigue a los centros de su letra.
  const porCircuito = {}; const lista = [];
  circuitos.forEach((c, ci) => {
    const feed = feeds[ci]; const sws = interruptores[ci];
    // Cajas de derivación del circuito. Van antes que los puntos: si una cae justo sobre un punto, queda como su caja
    // (así la bajada a ese punto puede ser de otro tipo que el tramo por el cielo).
    const ks = cajas.filter((k) => !k.sw && k.circ === c.id);
    const nodos = [T, ...ks, ...feed];
    const { padre, desde } = arbol(nodos);
    // Una caja que queda en la punta (sin nada después) no es parte del recorrido
    for (let cambio = true; cambio;) {
      cambio = false;
      for (let v = 1; v < nodos.length; v++) {
        if (nodos[v].tipo === 'k' && padre[v] >= 0 && !padre.includes(v)) { padre[v] = -1; cambio = true; }
      }
    }
    const largo = padre.reduce((a, pa, v) => a + (pa >= 0 ? manhattan(nodos[pa], nodos[v]) : 0), 0);
    const bajadas = feed.reduce((a, p) => a + bajada(p.tipo, alto), 0);
    const base = feed.length ? largo + bajadas + bajT : 0;
    // Metros por tipo: cada tramo (horizontal + bajada) toma el tipo del punto o caja al que llega
    const porTipo = { embutido: 0, vista: 0 }; const puntosTipo = { embutido: 0, vista: 0 };
    const tramos = []; let nCajas = 0;
    const esPunto = (n) => n.tipo === 'c' || n.tipo === 'e' || n.tipo === 'i';
    padre.forEach((pa, v) => {
      if (pa < 0) return;
      const n = nodos[v]; const tipo = tipoDe(n); const l = manhattan(nodos[pa], n) + bajada(n.tipo, alto);
      porTipo[tipo] += l;
      if (esPunto(n)) puntosTipo[tipo]++;
      if (n.tipo === 'k') { usadas.add(n.clave); nCajas++; }
      tramos.push({ a: nodos[pa], b: n, tipo, clave: n.clave, largo: l });
    });
    // La bajada del tablero va como los tramos que salen de él (embutida si alguno lo es)
    const hijos = tramos.filter((x) => x.a === T);
    if (feed.length) porTipo[hijos.length ? (hijos.some((x) => x.tipo === 'embutido') ? 'embutido' : 'vista') : defecto] += bajT;
    let canalSw = 0; let cableSw = 0;
    let lejos = feed.length ? Math.max(...feed.map((p) => desde[nodos.indexOf(p)] + bajada(p.tipo, alto))) : 0;
    for (const s of sws) {
      const grupo = feed.filter((p) => p.tipo === 'c' && p.letra === s.letra);
      const cand = grupo.length ? grupo : feed;
      let dest = T;
      for (const p of cand) if (dest === T || manhattan(s, p) < manhattan(s, dest)) dest = p;
      const hilos = sws.filter((x) => x.letra === s.letra).length >= 2 ? 3 : 2;
      const tipoS = tipoDe(s);
      // Con caja en su tramo: centro → caja (tipo de la caja) y caja → interruptor (tipo del interruptor, con la bajada)
      const kSw = cajas.find((k) => k.sw === s.clave && !k.usada);
      let seg;
      if (kSw) {
        kSw.usada = true; usadas.add(kSw.clave); nCajas++;
        const l1 = manhattan(dest, kSw); const l2 = manhattan(kSw, s) + bajada('i', alto);
        const tipoK = tipoDe(kSw);
        porTipo[tipoK] += l1; porTipo[tipoS] += l2; seg = l1 + l2;
        tramos.push({ a: dest, b: kSw, tipo: tipoK, clave: kSw.clave, largo: l1 }, { a: kSw, b: s, tipo: tipoS, clave: s.clave, largo: l2 });
      } else {
        seg = manhattan(s, dest) + bajada('i', alto);
        porTipo[tipoS] += seg;
        tramos.push({ a: dest, b: s, tipo: tipoS, clave: s.clave, largo: seg });
      }
      puntosTipo[tipoS]++;
      canalSw += seg; cableSw += seg * hilos;
      lejos = Math.max(lejos, desde[nodos.indexOf(dest)] + seg);
    }
    // Cajas: una por centro, una por artefacto (enchufe, interruptor o equipo) y una de derivación en cada unión
    // (sobre un enchufe o equipo desde el que sigue el recorrido, y las cajas puestas en el plano). Cada una toma
    // el tipo del tramo que llega a ella.
    const cajasTipo = { centro: { embutido: 0, vista: 0 }, artefacto: { embutido: 0, vista: 0 }, derivacion: { embutido: 0, vista: 0 } };
    nodos.forEach((n, v) => {
      if (v === 0 || (padre[v] < 0)) return;
      const tipo = tipoDe(n);
      if (n.tipo === 'c') cajasTipo.centro[tipo]++;
      else if (n.tipo === 'e' || n.tipo === 'q') { cajasTipo.artefacto[tipo]++; if (padre.includes(v)) cajasTipo.derivacion[tipo]++; }
      else if (n.tipo === 'k') cajasTipo.derivacion[tipo]++;
    });
    for (const s of sws) cajasTipo.artefacto[tipoDe(s)]++;
    for (const k of cajas) if (k.usada && sws.some((s) => s.clave === k.sw)) cajasTipo.derivacion[tipoDe(k)]++;
    let retorno = 0;
    for (const L of new Set(sws.map((s) => s.letra))) {
      const g = feed.filter((p) => p.tipo === 'c' && p.letra === L);
      if (g.length >= 2) retorno += arbol(g).largo;
    }
    const canal = base + canalSw;
    const cable = (base * CONDUCTORES + cableSw + retorno) * HOLGURA;
    const todos = [...feed, ...sws];
    const est = {
      id: c.id, tipo: c.tipo, nombre: c.nombre || (c.tipo === 'Equipo dedicado' ? (c.partes?.[0]?.nombre || c.tipo) : c.tipo.split(' (')[0]),
      color: COLORES[ci % COLORES.length], puntos: todos.length, interruptores: sws.length, cajas: nCajas, cajasTipo,
      canal: Math.ceil(canal), cable: Math.ceil(cable), retorno: Math.ceil(retorno), masLejano: todos.length ? Math.ceil(lejos + bajT) : 0,
      porTipo, puntosTipo, tramos,
      nodos: todos,
    };
    porCircuito[c.id] = est; lista.push(est);
  });
  const total = { canal: lista.reduce((a, x) => a + x.canal, 0), cable: lista.reduce((a, x) => a + x.cable, 0),
    porTipo: { embutido: lista.reduce((a, x) => a + x.porTipo.embutido, 0), vista: lista.reduce((a, x) => a + x.porTipo.vista, 0) } };
  const masLejano = lista.reduce((a, x) => Math.max(a, x.masLejano), 0);
  const nInterruptores = lista.reduce((a, x) => a + x.interruptores, 0);
  const cajasTipo = {};
  for (const g of ['centro', 'artefacto', 'derivacion']) {
    cajasTipo[g] = { embutido: lista.reduce((a, x) => a + x.cajasTipo[g].embutido, 0), vista: lista.reduce((a, x) => a + x.cajasTipo[g].vista, 0) };
  }
  return { porCircuito, lista, total, masLejano, alto, interruptores: nInterruptores, defecto, cajas: usadas.size, cajasUsadas: usadas, cajasTipo };
}

// Atajo para la cotización: estimación desde el estado guardado, sin modificarlo. Devuelve null si el plano no se usa.
export function estimacionDesdeEstado(s, r) {
  if (!s?.plano?.usar) return null;
  const copia = structuredClone(s);
  return estimarRecorridos(prepararPlano(copia, r), r);
}

// ---------- Muros, tabiques, puertas y ventanas ----------
export const MURO = 0.2; // muro exterior (m)
export const TABIQUE = 0.1; // tabique entre recintos (m)
export const ABERTURAS = { puerta: { nombre: 'Puerta', ancho: 0.8 }, ventana: { nombre: 'Ventana', ancho: 1.2 } };
export const LADOS = { n: 'Arriba', s: 'Abajo', o: 'Izquierda', e: 'Derecha' };

// Bordes de un recinto: [x1, y1, x2, y2, lado]
const bordes = (sa) => [
  [sa.x, sa.y, sa.x + sa.w, sa.y, 'n'], [sa.x, sa.y + sa.h, sa.x + sa.w, sa.y + sa.h, 's'],
  [sa.x, sa.y, sa.x, sa.y + sa.h, 'o'], [sa.x + sa.w, sa.y, sa.x + sa.w, sa.y + sa.h, 'e'],
];

// Paredes del plano: cada borde de recinto es muro exterior, salvo el tramo que comparte con otro recinto
// (tabique, una sola vez). Devuelve segmentos { x1, y1, x2, y2, esp, tipo }.
export function muros(salas, tol = 0.06) {
  const out = [];
  const visto = new Set();
  salas.forEach((sa, i) => {
    for (const [x1, y1, x2, y2] of bordes(sa)) {
      const horiz = Math.abs(y1 - y2) < 1e-9;
      const a0 = horiz ? x1 : y1; const a1 = horiz ? x2 : y2; const c = horiz ? y1 : x1;
      // Tramos compartidos con otros recintos sobre la misma línea
      const comp = [];
      salas.forEach((ot, j) => {
        if (j === i) return;
        for (const [u1, v1, u2, v2] of bordes(ot)) {
          const h2 = Math.abs(v1 - v2) < 1e-9;
          if (h2 !== horiz) continue;
          const c2 = h2 ? v1 : u1;
          if (Math.abs(c2 - c) > tol) continue;
          const b0 = Math.max(a0, h2 ? u1 : v1); const b1 = Math.min(a1, h2 ? u2 : v2);
          if (b1 - b0 > tol) comp.push([b0, b1, j]);
        }
      });
      comp.sort((p, q) => p[0] - q[0]);
      let pos = a0;
      const seg = (s0, s1, esp, tipo) => out.push(horiz ? { x1: s0, y1: c, x2: s1, y2: c, esp, tipo } : { x1: c, y1: s0, x2: c, y2: s1, esp, tipo });
      for (const [b0, b1, j] of comp) {
        if (b0 > pos + 1e-9) seg(pos, b0, MURO, 'muro');
        const clave = [Math.min(i, j), Math.max(i, j), horiz ? 'h' : 'v', Math.round(c * 100), Math.round(b0 * 100)].join('|');
        if (!visto.has(clave)) { visto.add(clave); seg(b0, b1, TABIQUE, 'tabique'); }
        pos = Math.max(pos, b1);
      }
      if (a1 > pos + 1e-9) seg(pos, a1, MURO, 'muro');
    }
  });
  return out;
}

// Ubicación de una puerta o ventana en el plano: extremos del vano sobre el borde y hacia dónde abre
export function vano(sa, ab) {
  const ancho = Math.max(0.3, num(ab.ancho) ?? ABERTURAS[ab.tipo]?.ancho ?? 0.8);
  const largo = ab.lado === 'n' || ab.lado === 's' ? sa.w : sa.h;
  const a = clamp(num(ab.pos) ?? 0.5, 0, 1) * largo;
  const ini = clamp(a - ancho / 2, 0, Math.max(0, largo - ancho));
  const fin = Math.min(largo, ini + ancho);
  switch (ab.lado) {
    case 'n': return { x1: sa.x + ini, y1: sa.y, x2: sa.x + fin, y2: sa.y, dentro: [0, 1], ancho: fin - ini };
    case 's': return { x1: sa.x + ini, y1: sa.y + sa.h, x2: sa.x + fin, y2: sa.y + sa.h, dentro: [0, -1], ancho: fin - ini };
    case 'o': return { x1: sa.x, y1: sa.y + ini, x2: sa.x, y2: sa.y + fin, dentro: [1, 0], ancho: fin - ini };
    default: return { x1: sa.x + sa.w, y1: sa.y + ini, x2: sa.x + sa.w, y2: sa.y + fin, dentro: [-1, 0], ancho: fin - ini };
  }
}
