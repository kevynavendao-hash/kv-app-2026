// Motor del modo práctica: avance y estrellas, redes que forman los cables, revisión de cada etapa y simulaciones.
// Funciones puras, sin pantalla. Los niveles están en practica-vivienda-*.js, practica-instrumentacion-*.js,
// practica-mineria-*.js y practica-generacion-*.js.

// ---------- Avance de la persona (localStorage) ----------
export const CLAVE_AVANCE = 'ric-practica-v1';
export function leerAvance(st) {
  try {
    const d = JSON.parse(st.getItem(CLAVE_AVANCE));
    if (d && typeof d === 'object') return { niveles: d.niveles && typeof d.niveles === 'object' ? d.niveles : {}, todos: !!d.todos, ruta: String(d.ruta || '') };
  } catch { /* sin almacenamiento o dato dañado: se parte de cero */ }
  return { niveles: {}, todos: false, ruta: '' };
}
// Devuelve false si no se pudo guardar (sin almacenamiento o lleno)
export function guardarAvance(st, avance) { try { st.setItem(CLAVE_AVANCE, JSON.stringify(avance)); return true; } catch { return false; } }

// Tropiezos: cada puesta en marcha que falla y cada pista que se pide
export const estrellasPor = (tropiezos) => (tropiezos <= 0 ? 3 : tropiezos <= 2 ? 2 : 1);
// Guarda el nivel terminado. Se queda con la mejor marca.
export function anotarNivel(avance, id, tropiezos) {
  const e = estrellasPor(tropiezos); const antes = avance.niveles[id];
  return { ...avance, niveles: { ...avance.niveles, [id]: { e: Math.max(e, antes?.e || 0), v: (antes?.v || 0) + 1 } } };
}
export const hechosDe = (avance, niveles) => niveles.filter((n) => avance.niveles[n.id]).length;
export const estrellasDe = (avance, niveles) => niveles.reduce((s, n) => s + (avance.niveles[n.id]?.e || 0), 0);
// 'hecho', 'abierto' (el siguiente, o todos si la persona los abrió) o 'cerrado'
export function estadoNivel(avance, niveles, i) {
  if (avance.niveles[niveles[i].id]) return 'hecho';
  return avance.todos || i === 0 || avance.niveles[niveles[i - 1].id] ? 'abierto' : 'cerrado';
}

// ---------- Revisión de una etapa ----------
// Un punto revisado. titulo: qué se revisó (dicho en positivo). pasa: lo que ocurre si está mal. regla: por qué, con su
// pliego y punto o con la etiqueta «Analogía:», «Criterio:» o «En la app:». aviso: se muestra, pero no impide seguir.
// ok en null: todavía no se puede revisar, porque falló algo de lo que depende. No se muestra ni se cuenta como bueno.
export const punto = (ok, titulo, pasa, regla, { aviso = false } = {}) => ({ ok: ok === null || !!ok, omite: ok === null, titulo, pasa, regla, aviso });
export const aprueba = (puntos) => puntos.length > 0 && puntos.every((p) => p.ok || p.aviso);

// Opción elegida en un hueco de una etapa de montaje
export const elegida = (hueco, r) => hueco.ops.find((o) => o.id === r[hueco.id]);
// Respuesta con la que parte cada tipo de etapa
export function respuestaInicial(et) {
  if (et.tipo === 'cablear' || et.tipo === 'ordenar' || et.tipo === 'maniobrar') return [];
  if (et.tipo === 'ajustar') return { ...et.inicial };
  return {};
}
// Lo que falta antes de revisar, en palabras ('' si está completa)
export function falta(et, r) {
  if (et.tipo === 'montar') { const f = et.huecos.filter((h) => !r[h.id]).map((h) => minus(h.n)); return f.length ? `Te falta elegir: ${enLista(f)}.` : ''; }
  if (et.tipo === 'ubicar') { const f = et.piezas.filter((p) => !r[p.id]).map((p) => p.n); return f.length ? `Te falta ubicar: ${enLista(f)}.` : ''; }
  if (et.tipo === 'cablear') return r.length ? '' : 'Todavía no hay cables. Toca un borne y después otro.';
  if (et.tipo === 'ordenar') return r.length === et.tarjetas.length ? '' : 'Ordena todas las tarjetas antes de revisar.';
  if (et.tipo === 'medir') return !r.pares?.length ? (et.uno ? 'Todavía no lees ningún instrumento. Tócalos en el dibujo.' : 'Todavía no has medido. Toca dos puntos del dibujo.') : r.dx ? '' : 'Ya mediste. Ahora elige qué encontraste.';
  if (et.tipo === 'maniobrar') return r.length ? '' : 'Todavía no has hecho ninguna maniobra.';
  return '';
}

// ---------- Cableado ----------
// cables: [{ a, b, k }] con los bornes que une y la clave del conductor. internos: uniones por dentro de los aparatos,
// según la posición de los mandos. juntos(a, b): los dos bornes quedan al mismo potencial.
export function redes(cables, internos = []) {
  const padre = new Map();
  const raiz = (x) => {
    if (!padre.has(x)) padre.set(x, x);
    let r = x;
    while (padre.get(r) !== r) r = padre.get(r);
    padre.set(x, r);
    return r;
  };
  for (const c of cables) padre.set(raiz(c.a), raiz(c.b));
  for (const [a, b] of internos) padre.set(raiz(a), raiz(b));
  return { juntos: (a, b) => raiz(a) === raiz(b), con: (x) => [...padre.keys()].filter((y) => raiz(y) === raiz(x)) };
}
// Por qué cables pasa corriente y hacia dónde, para dibujarla andando: i si va del borne a al b del cable y ~i si va al revés. Se
// resuelve el circuito tal como quedó armado, así que un cable de más queda quieto y uno mal puesto muestra lo que pasa por él.
// fuentes: { borne: volts }. cargas: [[borne, borne, ohms], …]; con un cuarto dato, la rama empuja esos volts del primer borne al
// segundo, como un panel solar. internos: contactos cerrados por dentro de los aparatos.
export function corrientes(cables, fuentes, cargas, internos = []) {
  const HILO = 0.01; const ramas = [...cables.map((c) => [c.a, c.b, HILO]), ...internos.map(([a, b]) => [a, b, HILO]), ...cargas];
  const nudos = [...new Set(ramas.flatMap(([a, b]) => [a, b]))].filter((x) => !(x in fuentes)); const n = nudos.length;
  // Suma de corrientes en cada nudo. La fuga de 1e-9 evita que un borne suelto deje el sistema sin solución
  const m = nudos.map((x, i) => nudos.map((_, j) => (i === j ? 1e-9 : 0)).concat(0));
  for (const [a, b, r, E = 0] of ramas) for (const [x, y, e] of [[a, b, -E], [b, a, E]]) {
    const i = nudos.indexOf(x); if (i < 0) continue;
    m[i][i] += 1 / r; m[i][n] += e / r; if (y in fuentes) m[i][n] += fuentes[y] / r; else m[i][nudos.indexOf(y)] -= 1 / r;
  }
  for (let k = 0; k < n; k++) { // la matriz tiene la diagonal dominante: no hace falta reordenar filas
    for (let i = k + 1; i < n; i++) { const f = m[i][k] / m[k][k]; if (f) for (let j = k; j <= n; j++) m[i][j] -= f * m[k][j]; }
  }
  const V = { ...fuentes };
  for (let k = n - 1; k >= 0; k--) V[nudos[k]] = nudos.reduce((q, y, j) => (j > k ? q - m[k][j] * V[y] : q), m[k][n]) / m[k][k];
  return cables.map((c, i) => { const I = (V[c.a] - V[c.b]) / HILO; return Math.abs(I) < 1e-4 ? null : I > 0 ? i : ~i; }).filter((i) => i !== null);
}
export const mismoCable = (c, a, b) => (c.a === a && c.b === b) || (c.a === b && c.b === a);
export const hayCable = (cables, a, b) => cables.some((c) => mismoCable(c, a, b));
// Conductores de una red que no llevan un color permitido
export const malColor = (cables, red, borne, permitidos) => cables.filter((c) => red.juntos(c.a, borne) && !permitidos.includes(c.k));

// Lo mismo en corriente continua, donde el RIC no fija colores: solo se avisa. pares: [[borne de la red, su conductor], …]
export function colorCC(cables, pares) {
  const red = redes(cables); const mal = pares.flatMap(([borne, k]) => malColor(cables, red, borne, [k]));
  return punto(!mal.length, 'Cada cable se reconoce por su color', 'Funciona, pero usaste el color de un conductor en otro. El próximo que mida se va a confundir.', 'Criterio: para 24 V CC el RIC no fija colores. Usa siempre uno para el +24 V, otro para el 0 V y otro para la señal, y marca las puntas.', { aviso: true });
}

// ---------- Orden de tarjetas ----------
// reglas: [[antes, después, qué pasa, por qué], …]. Devuelve las que no se cumplen.
export const ordenMal = (orden, reglas) => reglas.filter(([a, b]) => orden.indexOf(a) > orden.indexOf(b));
// revisar() de una etapa de orden: un punto por regla. nombres: cómo se nombra cada tarjeta en el resultado («la continuidad»)
export const revisaOrden = (reglas, nombres) => (r) => {
  const mal = ordenMal(r, reglas);
  return reglas.map((x) => { const [a, b, pasa, regla] = x; return punto(!mal.includes(x), mayus(`${nombres[a]} va antes de ${nombres[b]}`.replace(' de el ', ' del ')), pasa, regla); });
};

// ---------- Lazo de 4 a 20 mA ----------
// Corriente que circula de verdad: la que pide el transmisor, o menos si la fuente no alcanza a empujarla.
// Vmin: tensión mínima entre los bornes del transmisor.
export function corrienteLazo({ pide, Vfuente, Vmin, R }) {
  const Imax = R > 0 ? ((Vfuente - Vmin) / R) * 1000 : Infinity; // mA
  return { Imax, I: Math.max(0, Math.min(pide, Imax)), alcanza: Imax >= pide - 1e-9 };
}

// ---------- Control ----------
// Lazo cerrado con un controlador PI sobre un proceso de primer orden con retardo, paso a paso (Euler).
// La salida va de 0 a 100 % y el integral se detiene si se satura. golpe: { t, d } cambio de carga en % de salida.
export function simularPI({ Kp, Ti, K, tau, theta, sp0, sp1, tSp = 5, golpe = null, T = 120, dt = 0.1, accion = -1, u0 = null }) {
  const n = Math.round(T / dt); const atraso = Math.max(1, Math.round(theta / dt));
  const base = u0 ?? sp0 / K;
  let y = sp0; let integral = base; const cola = Array(atraso).fill(base); const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i * dt; const sp = t >= tSp ? sp1 : sp0;
    const e = accion < 0 ? sp - y : y - sp; // inversa: si la medida sube, la salida baja
    const libre = Kp * e + integral;
    const u = Math.min(100, Math.max(0, libre));
    if (Ti > 0 && (u === libre || Math.sign(e) !== Math.sign(libre - u))) integral += ((Kp * e) / Ti) * dt;
    cola.push(u); const ua = cola.shift();
    const d = golpe && t >= golpe.t ? golpe.d : 0;
    y += ((K * (ua + d) - y) / tau) * dt;
    pts.push({ t, y, sp, u });
  }
  return pts;
}
// Medidas de la respuesta entre dos tiempos: sobrepaso (% del escalón), cuándo queda dentro de la banda, cuántas veces
// se pasa de un lado a otro y el error con que termina.
export function medirRespuesta(pts, { desde, hasta, sp0, sp1, banda = 0.05 }) {
  const tramo = pts.filter((p) => p.t >= desde && p.t <= hasta); const paso = sp1 - sp0; const s = Math.sign(paso) || 1;
  const pico = Math.max(...tramo.map((p) => s * (p.y - sp1)));
  let asienta = desde; let cruces = 0; let lado = 0;
  for (const p of tramo) {
    const e = p.y - sp1;
    if (Math.abs(e) > Math.abs(paso) * banda) {
      asienta = p.t;
      const l = Math.sign(e);
      if (lado && l !== lado) cruces++;
      lado = l;
    }
  }
  const fin = tramo.at(-1);
  return { sobrepaso: Math.max(0, (pico / Math.abs(paso)) * 100), asienta: asienta >= hasta - 0.2 ? Infinity : asienta - desde, cruces, error: Math.abs(fin.y - sp1) };
}

// ---------- Textos ----------
export const enLista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] || '');
export const mayus = (t) => t[0].toUpperCase() + t.slice(1);
// En minúscula dentro de una frase, sin tocar las siglas («LV-101», «IP44»)
export const minus = (t) => (/^.[^a-záéíóúñ ]/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
export const num = (x, d = 1) => (Number.isFinite(x) ? x.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: d }) : '—');
