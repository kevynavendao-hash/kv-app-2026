// Piezas para dibujar los esquemas de conexión (esquemas.js): conductores con su color, bornes, cajas y aparatos.
// Funciones puras que devuelven texto SVG. Los colores y tamaños van dentro del dibujo, sin clases CSS, para que
// también se vea bien al compartirlo como imagen.

const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (x) => Math.round(x * 10) / 10;

export const TINTA = '#1f2933';
export const GRIS = '#5b6775';
const CUERPO = '#eef2f6';
const BORDE = '#475569';

// Conductores. Fase, neutro y protección llevan los colores del RIC N°04, 5.32, y el positivo y el negativo de los
// paneles, los de la RGR N°02/2024, 11.25. Los demás no tienen color en la norma: se eligieron solo para distinguirlos.
export const HILOS = {
  F: { c: '#1f5fbf', n: 'Fase' },
  F1: { c: '#1f5fbf', n: 'Fase 1' },
  F2: { c: '#1b1b1b', n: 'Fase 2' },
  F3: { c: '#c62828', n: 'Fase 3' },
  N: { c: '#ffffff', borde: '#6b7785', n: 'Neutro' },
  PE: { c: '#2e9d3a', franja: '#f2d100', n: 'Protección (PE)' },
  R: { c: '#8e3fb5', n: 'Retorno' },
  R2: { c: '#d97706', n: 'Retorno 2' },
  V: { c: '#8d5524', n: 'Viajeros' },
  P: { c: '#c62828', n: '+24 V CC' },
  DP: { c: '#c62828', n: 'Positivo' },
  DN: { c: '#1b1b1b', n: 'Negativo' },
  M: { c: '#1b1b1b', n: '0 V' },
  S: { c: '#d97706', n: 'Señal' },
  SM: { c: '#64748b', n: 'Señal −' },
  C: { c: '#8e3fb5', n: 'Control' },
  U: { c: '#2f7fb8', n: 'Cable UTP' },
  I: { c: '#e8590c', n: 'Corriente de la medición' },
  A: { c: '#e0a800', n: 'Cable amarillo' },
  ROJA: { c: '#c62828', n: 'Punta roja' },
  NEGRA: { c: '#1b1b1b', n: 'Punta negra' },
  VERDE: { c: '#2e9d3a', n: 'Punta verde' },
};

// ---------- Trazos básicos ----------
export const texto = (x, y, txt, { s = 12.5, a = 'start', b = false, c = TINTA } = {}) => {
  const lineas = Array.isArray(txt) ? txt : [txt];
  const at = `font-size="${s}" text-anchor="${a}" fill="${c}"${b ? ' font-weight="700"' : ''}`;
  return lineas.map((l, i) => `<text x="${n(x)}" y="${n(y + i * s * 1.22)}" ${at}>${esc(l)}</text>`).join('');
};
export const rect = (x, y, w, h, { f = CUERPO, b = BORDE, g = 1.5, r = 6, d = '' } = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${f}" stroke="${b}" stroke-width="${g}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
export const circ = (x, y, r, { f = '#fff', b = BORDE, g = 1.5, d = '' } = {}) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" stroke="${b}" stroke-width="${g}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
export const linea = (x1, y1, x2, y2, { c = TINTA, g = 1.8, d = '' } = {}) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${g}" stroke-linecap="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
export const trazo = (d, { c = TINTA, g = 1.8, f = 'none', dash = '' } = {}) => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;

// Camino por varios puntos, con las esquinas redondeadas
export function camino(pts, radio = 7) {
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1]; const [x, y] = pts[i]; const [x2, y2] = pts[i + 1];
    const l1 = Math.hypot(x - x0, y - y0); const l2 = Math.hypot(x2 - x, y2 - y);
    const r = Math.min(radio, l1 / 2, l2 / 2);
    if (r < 0.5) { d += ` L${n(x)} ${n(y)}`; continue; }
    d += ` L${n(x + ((x0 - x) / l1) * r)} ${n(y + ((y0 - y) / l1) * r)} Q${n(x)} ${n(y)} ${n(x + ((x2 - x) / l2) * r)} ${n(y + ((y2 - y) / l2) * r)}`;
  }
  const f = pts[pts.length - 1];
  return `${d} L${n(f[0])} ${n(f[1])}`;
}

// Conductor. El borde blanco separa los cruces: sin punto negro, dos conductores que se cruzan no se tocan.
export function hilo(k, pts, { w = 3.4, d = '', halo = true } = {}) {
  const h = HILOS[k]; const p = camino(pts);
  const tr = (c, g, dash = '') => `<path d="${p}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ' stroke-linecap="round"'}/>`;
  let s = halo ? tr('#fff', w + 4.4) : '';
  if (h.borde) return `${s}${tr(h.borde, w + 1.8, d)}${tr(h.c, w - 0.6, d)}`;
  s += tr(h.c, w, d);
  if (h.franja && !d) s += tr(h.franja, w - 1.6, '6 8');
  return s;
}
export const nodo = (x, y) => circ(x, y, 4.4, { f: TINTA, b: '#fff', g: 1.2 });

// Borne de tornillo con su nombre
export function borne(x, y, txt = '', { lado = 'abajo', r = 6, s = 12.5, f = '#fff' } = {}) {
  const p = { arriba: [x, y - r - 4, 'middle'], abajo: [x, y + r + s, 'middle'], izq: [x - r - 4, y + s * 0.35, 'end'], der: [x + r + 4, y + s * 0.35, 'start'] }[lado];
  return `${circ(x, y, r, { f, g: 1.6 })}${linea(x - r * 0.55, y + r * 0.55, x + r * 0.55, y - r * 0.55, { c: BORDE, g: 1.6 })}${txt ? texto(p[0], p[1], txt, { a: p[2], s, b: true }) : ''}`;
}

// Tubería: va detrás de los conductores y muestra cuáles pasan por ella
export const ducto = (pts, w) => { const p = camino(pts, 4); return `<path d="${p}" fill="none" stroke="#cbd5e1" stroke-width="${w + 2.4}" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="#f1f5f9" stroke-width="${w}" stroke-linejoin="round"/>`; };
export const caja = (x, y, w, h, txt = 'Caja de derivación', { tx = 8, ty = 15, a = 'start' } = {}) => rect(x, y, w, h, { f: '#f8fafc', b: '#94a3b8', g: 1.6, r: 8 }) + (txt ? texto(a === 'end' ? x + w - tx : x + tx, y + ty, txt, { s: 11.5, c: GRIS, a }) : '');

// Muestras de color con su nombre, en filas. ks: claves de HILOS o [clave, 'nombre']
export function leyenda(y, ks, { x = 12, w = 376 } = {}) {
  let s = ''; let cx = x; let cy = y;
  for (const k of ks) {
    const [c, nombre] = Array.isArray(k) ? k : [k, HILOS[k].n];
    const ancho = 34 + nombre.length * 6.2 + 12;
    if (cx > x && cx + ancho - 12 > x + w) { cx = x; cy += 20; }
    s += hilo(c, [[cx, cy], [cx + 26, cy]], { halo: false }) + texto(cx + 33, cy + 4.3, nombre, { s: 12 });
    cx += ancho;
  }
  return { svg: s, fin: cy + 12 };
}

// Hoja blanca. Con titulo agrega encabezado y pie, para compartirla como imagen.
export function hoja({ w = 400, h, cuerpo, alt }, { titulo = '' } = {}) {
  const arriba = titulo ? 34 : 0; const abajo = titulo ? 22 : 0; const H = n(h + arriba + abajo);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="${esc(alt)}" font-family="system-ui,-apple-system,Roboto,Arial,sans-serif"><rect width="${w}" height="${H}" fill="#fff"/>${
    titulo ? texto(12, 24, titulo, { s: 16, b: true }) + texto(w - 12, H - 9, 'Calculadoras RIC · esquema referencial', { s: 10.5, a: 'end', c: GRIS }) : ''}${
    titulo ? `<g transform="translate(0 ${arriba})">${cuerpo}</g>` : cuerpo}</svg>`;
}

// ---------- Aparatos ----------
const palanca = (x, y, on = true) => `<rect x="${n(x - 4.5)}" y="${n(on ? y - 10 : y - 1)}" width="9" height="11" rx="2" fill="${on ? '#1f2933' : '#c62828'}"/>`;
// Automático de riel DIN. polos: 1 a 4; on: false lo muestra abierto
export function automatico(x, y, { polos = 1, h = 44, on = true, paso = 18 } = {}) {
  const w = polos * paso;
  let s = rect(x, y, w, h, { r: 3, f: '#fff' });
  for (let i = 1; i < polos; i++) s += linea(x + i * paso, y + 3, x + i * paso, y + h - 3, { c: '#cbd5e1', g: 1 });
  s += rect(x + 2, y + h / 2 - 12, w - 4, 24, { r: 2, f: '#dbe4ee', g: 0.8, b: '#94a3b8' });
  for (let i = 0; i < polos; i++) s += palanca(x + (i + 0.5) * paso, y + h / 2, on);
  return s;
}
// Diferencial: igual al automático, con el botón de prueba «T»
export function diferencial(x, y, { polos = 2, h = 44, paso = 18, on = true } = {}) {
  const w = polos * paso + 10;
  let s = rect(x, y, w, h, { r: 3, f: '#fff' });
  s += rect(x + 2, y + h / 2 - 12, w - 4, 24, { r: 2, f: '#dbe4ee', g: 0.8, b: '#94a3b8' });
  s += palanca(x + w * 0.32, y + h / 2, on);
  s += `<rect x="${n(x + w * 0.62)}" y="${n(y + h / 2 - 6)}" width="12" height="12" rx="2" fill="#f2b705" stroke="#8a6500" stroke-width="0.8"/>${texto(x + w * 0.62 + 6, y + h / 2 + 3.6, 'T', { s: 9.5, a: 'middle', b: true })}`;
  return s;
}
// Tablero simplificado: automático, diferencial y las salidas del circuito. sal: [['F', x, 'F'], …]
export function tablero(x, y, w, { aut = 'Automático', dif = 'Diferencial 30 mA', sal = [], h = 82, titulo = 'Tablero', pic = 0 } = {}) {
  // pic: corre los aparatos hacia la derecha cuando las salidas van a la izquierda
  let s = rect(x, y, w, h, { f: '#f8fafc', r: 8, g: 1.8 });
  s += texto(x + 10, y + 16, titulo, { b: true });
  s += diferencial(x + pic + 10, y + 22, { h: 36 }) + automatico(x + pic + 62, y + 22, { h: 36 });
  s += texto(x + pic + 88, y + 36, [dif, aut], { s: 11.5 });
  for (const [, bx, et] of sal) s += borne(bx, y + h, et, { lado: 'arriba' });
  return s;
}

// Luminaria: regleta con bornes arriba y la lámpara debajo. Los bornes quedan en cx - 26, cx y cx + 26.
// arriba: true la dibuja hacia arriba, con los bornes en y y el orden PE, N, L.
export function lampara(cx, y, nombre = 'Luminaria', { arriba = false } = {}) {
  const xs = [cx - 26, cx, cx + 26]; const bornes = ['L', 'N', 'PE'];
  if (arriba) {
    const q = 21 * Math.SQRT1_2; const cy = y - 49;
    return `${rect(cx - 40, y - 24, 80, 24, { r: 5 })}${linea(cx - 10, y - 24, cx - 10, y - 30, { g: 2.4, c: BORDE })}${linea(cx + 10, y - 24, cx + 10, y - 30, { g: 2.4, c: BORDE })}${circ(cx, cy, 21, { f: '#fff4bf', g: 2 })}${
      linea(cx - q, cy - q, cx + q, cy + q, { g: 2 })}${linea(cx - q, cy + q, cx + q, cy - q, { g: 2 })}${['PE', 'N', 'L'].map((b, i) => borne(xs[i], y, b, { lado: 'arriba' })).join('')}${texto(cx, y - 76, nombre, { a: 'middle', b: true })}`;
  }
  let s = rect(cx - 40, y, 80, 26, { r: 5 });
  s += linea(cx - 10, y + 26, cx - 10, y + 38, { g: 2.4, c: BORDE }) + linea(cx + 10, y + 26, cx + 10, y + 38, { g: 2.4, c: BORDE });
  s += circ(cx, y + 60, 23, { f: '#fff4bf', g: 2 });
  const q = 23 * Math.SQRT1_2;
  s += linea(cx - q, y + 60 - q, cx + q, y + 60 + q, { g: 2 }) + linea(cx - q, y + 60 + q, cx + q, y + 60 - q, { g: 2 });
  bornes.forEach((b, i) => { s += borne(xs[i], y, b); });
  s += texto(cx, y + 99, nombre, { a: 'middle', b: true });
  return s;
}

// Módulos de interruptor vistos por atrás. Los bornes quedan en y; devuelve el dibujo.
// tipo: '9/12' (L, 1), '9/15' (L, 1, 2) o '9/24' (L, 1, 2). espejo: L a la derecha.
// numeros: nombre de los bornes de salida, del más cercano a L al más lejano.
export function interruptor(x, y, tipo, { espejo = false, nombre = `Interruptor ${tipo}`, posicion = 1, numeros = ['1', '2'] } = {}) {
  const w = tipo === '9/12' ? 92 : 122; const h = 84;
  const X = (d) => (espejo ? x + w - d : x + d);
  const L = X(20); const uno = X(tipo === '9/12' ? 72 : 66); const dos = X(102); const m = espejo ? -1 : 1;
  let s = rect(x, y, w, h, { r: 8 });
  const contacto = (cx) => linea(cx, y + 24, cx, y + 38) + linea(cx, y + 62, cx - m * 12, y + 39, { g: 2.4 }) + linea(cx, y + 62, cx, y + 72);
  if (tipo === '9/24') {
    const piv = (uno + dos) / 2; const a = posicion === 1 ? uno : dos;
    s += linea(uno, y + 24, uno, y + 42) + linea(dos, y + 24, dos, y + 42) + linea(piv, y + 64, a, y + 42, { g: 2.6 }) + linea(piv, y + 64, piv, y + 72) + linea(L, y + 72, piv, y + 72);
  } else if (tipo === '9/15') s += contacto(uno) + contacto(dos) + linea(L, y + 72, dos, y + 72);
  else s += contacto(uno) + linea(L, y + 72, uno, y + 72);
  s += linea(L, y + 24, L, y + 72);
  s += borne(L, y, 'L') + borne(uno, y, numeros[0]) + (tipo === '9/12' ? '' : borne(dos, y, numeros[1]));
  if (nombre) s += texto(x + w / 2, y + h + 16, nombre, { a: 'middle', b: true });
  return s;
}

// Enchufe chileno de tres alvéolos en línea: el del centro es la tierra de protección. Bornes en cx - 24, cx y cx + 24.
export function enchufe(cx, y, nombre = '') {
  let s = rect(cx - 36, y, 72, 76, { r: 10 }) + circ(cx, y + 46, 23, { f: '#fff' });
  for (const d of [-12, 0, 12]) s += circ(cx + d, y + 46, 3.6, { f: TINTA, g: 0.5 });
  s += borne(cx - 24, y, 'F', { s: 11 }) + borne(cx, y, 'PE', { s: 11 }) + borne(cx + 24, y, 'N', { s: 11 });
  if (nombre) s += texto(cx, y + 92, nombre, { a: 'middle', b: true });
  return s;
}

// Símbolo de puesta a tierra
export const tierra = (x, y, { c = HILOS.PE.c } = {}) => linea(x, y, x, y + 7, { c, g: 2.4 }) + linea(x - 11, y + 7, x + 11, y + 7, { c, g: 2.6 }) + linea(x - 7, y + 12, x + 7, y + 12, { c, g: 2.6 }) + linea(x - 3, y + 17, x + 3, y + 17, { c, g: 2.6 });

// Número dentro de un círculo, para seguir los pasos sobre el dibujo
export const paso = (x, y, k) => circ(x, y, 9, { f: '#12324f', b: '#fff', g: 1.4 }) + texto(x, y + 4.2, k, { s: 12, a: 'middle', b: true, c: '#fff' });

// Flecha en la dirección dada (grados: 0 derecha, 90 abajo)
export const flecha = (x, y, g, c = TINTA) => `<path d="M-6 -5 L5 0 L-6 5 Z" fill="${c}" transform="translate(${n(x)} ${n(y)}) rotate(${g})"/>`;

// ---------- Tablero por dentro, control e instrumentos ----------
// Barra de neutro o de protección, con sus tornillos
export function barra(x, y, w, nombre, { pe = false, lado = 'arriba' } = {}) {
  let s = rect(x, y, w, 12, { f: pe ? '#cfe8d2' : '#e2e8f0', b: pe ? '#2e7d32' : BORDE, r: 3 });
  for (let d = 10; d <= w - 8; d += 14) s += circ(x + d, y + 6, 2.6, { f: '#fff', g: 1 });
  return s + (nombre ? texto(x + w / 2, lado === 'arriba' ? y - 5 : y + 25, nombre, { s: 11.5, a: 'middle', b: true }) : '');
}
export const candado = (x, y) => trazo(`M${n(x - 4)} ${n(y)} v-4 a4 4 0 0 1 8 0 v4`, { g: 2, c: '#8a6500' }) + rect(x - 7, y, 14, 11, { f: '#f2b705', b: '#8a6500', g: 1, r: 2 });

// Contactor con bobina (A1 y A2) y un contacto (1 y 2). Bornes en xb (bobina) y xc (contacto), arriba en y y abajo en y + h
export function contactor(x, y, w, h, { xb, xc, nombre = 'Contactor' } = {}) {
  const m = y + h / 2;
  return rect(x, y, w, h, { r: 8 })
    + linea(xb, y, xb, m - 12) + rect(xb - 14, m - 12, 28, 24, { f: '#fff', r: 2 }) + linea(xb, m + 12, xb, y + h)
    + linea(xc, y, xc, m - 13) + linea(xc, m + 13, xc - 13, m - 11, { g: 2.6 }) + linea(xc, m + 13, xc, y + h)
    + linea(xb + 14, m, xc - 7, m, { d: '4 4', g: 1.4, c: GRIS })
    + [[xb, y, 'A1'], [xc, y, '1'], [xb, y + h, 'A2'], [xc, y + h, '2']].map(([bx, by, t]) => borne(bx, by) + texto(bx + 8, by === y ? by + 17 : by - 9, t, { s: 11.5, b: true })).join('')
    + (nombre ? texto(x + w + 6, m + 4, nombre, { b: true }) : '');
}

// Instrumento de medición: pantalla, perilla y bornes. bornes: [['E', x, clave de color, lado], …] sobre el borde yb
export function instrumento(x, y, w, h, { pantalla = [], nombre = '', bornes = [], yb = y } = {}) {
  const alto = 14 * pantalla.length + 8;
  let s = rect(x, y, w, h, { f: '#ffe39a', b: '#8a6500', g: 1.8, r: 10 });
  s += rect(x + 12, y + 14, w - 24, alto, { f: '#e7f3e8', b: '#5b6775', g: 1.2, r: 4 }) + texto(x + w / 2, y + 27.5, pantalla, { s: 12, a: 'middle', b: true });
  const cy = y + 14 + alto + (h - 14 - alto) / 2;
  s += circ(x + w / 2, cy, 9, { f: '#334155', b: '#1f2933' }) + linea(x + w / 2, cy, x + w / 2 + 5, cy - 6, { c: '#fff', g: 2 });
  for (const [t, bx, k, lado] of bornes) s += borne(bx, yb, t, { lado: lado || (yb === y ? 'arriba' : 'abajo'), f: HILOS[k].c, s: 11.5 });
  return s + (nombre ? texto(x + w / 2, y + h + 15, nombre, { a: 'middle', b: true }) : '');
}
// Pinza cocodrilo de una punta de prueba, tomada del conductor que pasa por (x, y)
export const pinza = (x, y, k, { izq = false } = {}) => { const m = izq ? 1 : -1; return `<path d="M${n(x + m * 26)} ${n(y - 4)} L${n(x + m * 8)} ${n(y - 6)} L${n(x - m * 5)} ${n(y - 3.4)} L${n(x + m * 7)} ${n(y)} L${n(x - m * 5)} ${n(y + 3.4)} L${n(x + m * 8)} ${n(y + 6)} L${n(x + m * 26)} ${n(y + 4)} Z" fill="${HILOS[k].c}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>`; };
export const fusible = (x, y, c) => rect(x - 5.5, y - 12, 11, 24, { f: '#fff', g: 1.4, r: 2 }) + linea(x, y - 12, x, y + 12, { c, g: 2 });
// Equipo de riel con bornes abajo. bornes: [['+24', x], …]
export function modulo(x, y, w, h, titulo, bornes, { luces = 0, arriba = false } = {}) {
  let s = rect(x, y, w, h, { f: '#fff', r: 5 }) + texto(x + w / 2, y + (arriba ? h - 22 : 17), titulo, { a: 'middle', b: true });
  for (let i = 0; i < luces; i++) s += circ(x + w / 2 - (luces - 1) * 6 + i * 12, y + h - 26, 2.6, { f: i ? '#94a3b8' : '#2e9d3a', g: 0.8 });
  for (const [t, bx] of bornes) s += borne(bx, arriba ? y : y + h, t, { lado: arriba ? 'abajo' : 'arriba', s: 11.5 });
  return s;
}
// Transmisor de presión con su cabezal, bornes arriba y toma de proceso abajo
export function transmisor(cx, y, bornes, { w = 100, nombre = 'Transmisor', salida = '4 a 20 mA' } = {}) {
  let s = rect(cx - 11, y + 92, 22, 14, { f: '#cbd5e1', r: 2 }) + rect(cx - 19, y + 104, 38, 13, { f: '#94a3b8', r: 2 }) + rect(cx - 8, y + 117, 16, 14, { f: '#cbd5e1', r: 1 });
  s += rect(cx - 90, y + 130, 180, 20, { f: '#d6e6f2', b: '#5b7f9c', r: 3 }) + texto(cx, y + 144, 'tubería o estanque', { s: 11.5, a: 'middle', c: GRIS });
  s += circ(cx, y + 58, 37, { f: '#e2e8f0', g: 2 }) + rect(cx - 27, y + 46, 54, 24, { f: '#e7f3e8', b: '#5b6775', g: 1, r: 4 }) + texto(cx, y + 62, salida, { s: 10.5, a: 'middle', b: true });
  s += rect(cx - w / 2, y, w, 26, { r: 5 });
  for (const [t, bx] of bornes) s += borne(bx, y, t, { s: 12 });
  return s + texto(cx + 46, y + 74, nombre, { b: true });
}
