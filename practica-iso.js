// Vista isométrica que comparten las escenas del modo práctica. El terreno mide 12 por 12: x avanza hacia la derecha y abajo, y
// hacia la izquierda y abajo, z hacia arriba. Funciones puras que devuelven texto SVG.
import { rect, circ, trazo, resplandor, en, forma, degradado, estrellas, mezcla } from './practica-dibujos.js';

const U = 16.2; const K = 17; const X0 = 200; const Y0 = 92;
export const r1 = (v) => Math.round(v * 10) / 10;
export const xy = (x, y, z = 0) => [r1(X0 + (x - y) * U), r1(Y0 + ((x + y) * U) / 2 - z * K)];
export const P = (...q) => xy(...q).join(' ');
export const via = (pts) => `M${pts.map((q) => P(...q)).join('L')}`; // línea que pasa por puntos del terreno
export const cara = (pts, f, mas) => forma(`${via(pts)}Z`, f, mas);

// ---------- Volúmenes ----------
// De cada cuerpo se ven la tapa, la cara izquierda (y mayor) y la derecha (x mayor), que queda en sombra
export const caja = (x, y, z, a, b, h, [t, i, d]) => cara([[x, y, z + h], [x + a, y, z + h], [x + a, y + b, z + h], [x, y + b, z + h]], t)
  + cara([[x, y + b, z], [x + a, y + b, z], [x + a, y + b, z + h], [x, y + b, z + h]], i) + cara([[x + a, y, z], [x + a, y + b, z], [x + a, y + b, z + h], [x + a, y, z + h]], d);
export const enIzq = (x, y, z, w, h, f) => cara([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], f);
export const enDer = (x, y, z, w, h, f) => cara([[x, y, z], [x, y + w, z], [x, y + w, z + h], [x, y, z + h]], f);
// Dibujo plano puesto sobre una cara o acostado en el suelo, con medidas en px
export const sobre = (cual, x, y, z, s) => { const [a, b] = xy(x, y, z); return `<g transform="matrix(${{ izq: '1 .5 0 1', der: '1 -.5 0 1', piso: '1 .5 -1 .5' }[cual]} ${a} ${b})">${s}</g>`; };
export const sombra = (x, y, a, b, o = 0.17) => cara([[x, y + b, 0], [x + a + 0.45, y + b, 0], [x + a + 0.45, y + 0.3, 0], [x + a, y, 0]], '#0b1f3a', ` opacity="${o}"`);
// Techo de dos aguas con la cumbrera a lo largo de x. Devuelve los muros y el techo
export function dosAguas(x, y, z, a, b, h, r, [i, d], [t, s]) {
  const e = 0.16; const q = z + h - (e * r) / (b / 2); const c = z + h + r; const m = y + b / 2;
  return enIzq(x, y + b, z, a, h, i) + cara([[x + a, y, z], [x + a, y + b, z], [x + a, y + b, z + h], [x + a, m, c], [x + a, y, z + h]], d)
    + cara([[x - e, y - e, q], [x + a + e, y - e, q], [x + a + e, m, c], [x - e, m, c]], s) + cara([[x - e, y + b + e, q], [x + a + e, y + b + e, q], [x + a + e, m, c], [x - e, m, c]], t);
}
// Un punto del faldón de adelante: u a lo largo, v de 0 en el alero a 1 en la cumbrera
export const faldon = (x, y, z, a, b, h, r) => (u, v) => [x + a * u, y + b - (b / 2) * v, z + h + r * v];
// Círculo acostado y cilindro parado, con centro en x, y. r va en unidades del terreno
export const disco = (x, y, z, r, f, mas = '') => { const [a, b] = xy(x, y, z); return `<ellipse cx="${a}" cy="${b}" rx="${r1(r * 22.9)}" ry="${r1(r * 11.45)}" fill="${f}"${mas}/>`; };
export function cilindro(x, y, z, r, h, [t, i, d]) {
  const [a, b] = xy(x, y, z); const c = r1(b - h * K); const q = r1(r * 22.9); const e = r1(q / 2); const m = r1(a + q * 0.3);
  return forma(`M${r1(a - q)} ${c}V${b}A${q} ${e} 0 0 0 ${r1(a + q)} ${b}V${c}Z`, i) + forma(`M${m} ${c}V${r1(b + e * 0.95)}A${q} ${e} 0 0 0 ${r1(a + q)} ${b}V${c}Z`, d) + disco(x, y, z + h, r, t);
}
// Los tres tonos de un cuerpo de un solo color: tapa, cara izquierda y cara derecha
export const tonos = (c) => [mezcla(c, '#ffffff', 0.32), c, mezcla(c, '#101a33', 0.28)];
// Línea suave que pasa por puntos del terreno, para un río o un cable tirado en el suelo
export function suave(pts) {
  const q = pts.map((p) => xy(...p)); const en1 = (i) => q[Math.max(0, Math.min(q.length - 1, i))];
  return q.slice(1).reduce((d, b, i) => { const a = q[i]; const [p, n] = [en1(i - 1), en1(i + 2)]; const c = [a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6, b[0] - (n[0] - a[0]) / 6, b[1] - (n[1] - a[1]) / 6].map(r1); return `${d}C${c.join(' ')} ${b.join(' ')}`; }, `M${q[0].join(' ')}`);
}
// Cilindro acostado a lo largo de x, de largo a. y, z: el centro de su sección
export function tendido(x, y, z, a, r, c, tapa = c) {
  const p = (g, k) => [k, y + r * Math.cos((g * Math.PI) / 180), z + r * Math.sin((g * Math.PI) / 180)]; let s = '';
  for (let g = -54; g < 126; g += 18) { const luz = Math.sin(((g + 9 + 20) * Math.PI) / 180); const f = luz > 0 ? mezcla(c, '#ffffff', luz * 0.4) : mezcla(c, '#101a33', -luz * 0.5 + 0.1); s += cara([p(g, x), p(g, x + a), p(g + 18, x + a), p(g + 18, x)], f, ` stroke="${f}" stroke-width=".5"`); }
  return s + cara(Array.from({ length: 24 }, (_, k) => p(k * 15, x + a)), mezcla(tapa, '#101a33', 0.18));
}
// Montón de tierra o mineral
export function monton(x, y, r, h, [i, d]) {
  const [a, b] = xy(x, y); const q = r1(r * 22.9); const e = r1(q / 2); const c = r1(b - h * K);
  return forma(`M${r1(a - q)} ${b}Q${r1(a - q * 0.35)} ${r1(c + h * 4)} ${a} ${c}Q${r1(a + q * 0.35)} ${r1(c + h * 4)} ${r1(a + q)} ${b}A${q} ${e} 0 0 1 ${r1(a - q)} ${b}Z`, i) + forma(`M${a} ${c}Q${r1(a + q * 0.35)} ${r1(c + h * 4)} ${r1(a + q)} ${b}A${q} ${e} 0 0 1 ${r1(a + q * 0.2)} ${r1(b + e * 0.98)}Q${r1(a + q * 0.1)} ${r1(b - h * 5)} ${a} ${c}Z`, d);
}
// Una persona de pie, de h px de alto
export const persona = (x, y, h, c, piel = '#e8b58a') => { const [a, b] = xy(x, y, 0); return en(a, b, h / 30, `<ellipse cx="3" rx="8" ry="3" fill="#0b1f3a" opacity=".2"/>${rect(-5, -21, 10, 15, { f: c, b: 'none', g: 0, r: 3.6 })}${rect(-4.4, -8, 3.8, 8, { f: '#334155', b: 'none', g: 0, r: 1 })}${rect(0.6, -8, 3.8, 8, { f: '#263445', b: 'none', g: 0, r: 1 })}${circ(0, -25.4, 4.7, { f: piel, b: 'none', g: 0 })}<path d="M-4.8 -26 a4.8 4.8 0 0 1 9.6 0 Z" fill="#4a3324"/>`); };
// Cable que cuelga entre dos puntos
export const cuelga = (a, b, baja = 7) => { const [x1, y1] = xy(...a); const [x2, y2] = xy(...b); return `M${x1} ${y1}Q${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2 + baja)} ${x2} ${y2}`; };

// ---------- Relieve ----------
// alturas: en cada cruce de la cuadrícula, con las filas en x y las columnas en y. Lo demás es el piso
export function terreno(alturas) {
  const alto = (x, y) => alturas[x]?.[y] || 0;
  // Altura en cualquier punto, para apoyar ríos y tubos
  const suelo = (x, y) => {
    const a = Math.floor(x); const b = Math.floor(y); const u = x - a; const v = y - b; const z = alto(a, b); const w = alto(a + 1, b + 1);
    return u >= v ? z + u * (alto(a + 1, b) - z) + v * (w - alto(a + 1, b)) : z + v * (alto(a, b + 1) - z) + u * (w - alto(a, b + 1));
  };
  const apoyada = (pts) => suave(pts.map(([x, y]) => [x, y, suelo(x, y)]));
  // color(luz, plano): el tono de cada cara. luz de 0 a 1; plano: 1 acostada y 0 parada. salta(x, y): cuadros que no van
  const relieve = (color, salta = () => false) => {
    let s = '';
    for (let k = 0; k <= 20; k++) for (let x = Math.max(0, k - 11); x <= Math.min(alturas.length - 1, k); x++) {
      const y = k - x; if (salta(x, y)) continue; const v = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([a, b]) => [a, b, alto(a, b)]);
      for (const t of [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]) {
        if (t.every((q) => q[2] < 0.05)) continue;
        const [A, B, C] = t; const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; const w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m);
        const f = color(Math.max(0, Math.min(1, 0.2 + (-0.25 * m[0] + 0.55 * m[1] + 0.75 * m[2]) / l * 0.85)), m[2] / l); s += cara(t, f, ` stroke="${f}" stroke-width=".6"`);
      }
    }
    return s;
  };
  return { suelo, apoyada, relieve };
}

// ---------- Lo que arma toda escena ----------
// Cielo con su sol o su luna. t: 0 de noche, 1 de día
export function cielo(id, h, t) {
  const mez = (a, b) => mezcla(a, b, t); const color = `pr-cielo-${id}-${Math.round(t * 100)}`;
  return `<defs>${degradado(color, [[0, mez('#0b1430', '#66b1e6')], [0.55, mez('#26376a', '#cbe7f6')], [1, mez('#584f86', '#ffe2b8')]])}</defs><rect width="400" height="${h}" fill="url(#${color})"/>${t < 0.8 ? estrellas(1 - t) : ''}${
    t < 0.7 ? forma('M45.3 34 A11 11 0 1 0 55.5 50.8 A9.8 9.8 0 0 1 45.3 34 Z', '#fdf3cf') : resplandor(48, 44, 30, { c: '#ffe7a3', o: 0.9 }) + circ(48, 44, 11, { f: '#ffd35c', b: 'none', g: 0 })}`;
}
// Los dos bordes cortados del terreno, por capas: [z de arriba, z de abajo, color a la izquierda, color a la derecha]
export const borde = (capas) => capas.map(([a, b, i, d]) => cara([[0, 12, a], [12, 12, a], [12, 12, b], [0, 12, b]], i) + cara([[12, 0, a], [12, 12, a], [12, 12, b], [12, 0, b]], d)).join('');
// Cada nivel pone su pieza en su grupo, para que la recién ganada caiga en su lugar. Lo que falta queda en línea punteada, como en un plano
export function obra(si, nuevo, plano) {
  const falta = (d) => trazo(d, { c: plano, g: 1.3, dash: '3 3' }); const lista = [];
  return {
    falta,
    cajaF: (x, y, z, a, b, h) => falta(`${via([[x, y + b, z], [x, y + b, z + h], [x, y, z + h], [x + a, y, z + h], [x + a, y, z], [x + a, y + b, z], [x, y + b, z]])}${via([[x, y + b, z + h], [x + a, y + b, z + h], [x + a, y, z + h]])}${via([[x + a, y + b, z], [x + a, y + b, z + h]])}`),
    pieza: (id, puesta, falta1) => (si(id) ? `<g${id === nuevo ? ' class="pr-nueva"' : ''}>${puesta()}</g>` : falta1()),
    pon: (hondo, svg) => { lista.push([hondo, svg]); }, // se dibuja de atrás hacia adelante
    todo: () => lista.sort((a, b) => a[0] - b[0]).map(([, q]) => q).join(''),
  };
}
