// Escena de la ruta Generación eléctrica: el valle nevado, visto en isométrico, que crece con cada nivel. Función pura que
// devuelve texto SVG. El valle mide 12 por 12: x avanza hacia la derecha y abajo, y hacia la izquierda y abajo, z hacia arriba.
import { circ, trazo, texto, resplandor, gira, en, forma, degradado, estrellas, mezcla, AGUA } from './practica-dibujos.js';

const U = 16.2; const K = 17; const X0 = 200; const Y0 = 92;
const r1 = (v) => Math.round(v * 10) / 10;
const xy = (x, y, z = 0) => [r1(X0 + (x - y) * U), r1(Y0 + ((x + y) * U) / 2 - z * K)];
const P = (...q) => xy(...q).join(' ');
const via = (pts) => `M${pts.map((q) => P(...q)).join('L')}`; // línea que pasa por puntos del valle
const cara = (pts, f, mas) => forma(`${via(pts)}Z`, f, mas);
const corre = (d, c, g, dash) => trazo(d, { c, g, dash }).replace('/>', ' class="pr-corre"/>');

// ---------- Volúmenes ----------
// De cada cuerpo se ven la tapa, la cara izquierda (y mayor) y la derecha (x mayor), que queda en sombra
const caja = (x, y, z, a, b, h, [t, i, d]) => cara([[x, y, z + h], [x + a, y, z + h], [x + a, y + b, z + h], [x, y + b, z + h]], t)
  + cara([[x, y + b, z], [x + a, y + b, z], [x + a, y + b, z + h], [x, y + b, z + h]], i) + cara([[x + a, y, z], [x + a, y + b, z], [x + a, y + b, z + h], [x + a, y, z + h]], d);
const enIzq = (x, y, z, w, h, f) => cara([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], f);
const enDer = (x, y, z, w, h, f) => cara([[x, y, z], [x, y + w, z], [x, y + w, z + h], [x, y, z + h]], f);
// Dibujo plano puesto sobre una cara o acostado en el suelo, con medidas en px
const sobre = (cual, x, y, z, s) => { const [a, b] = xy(x, y, z); return `<g transform="matrix(${{ izq: '1 .5 0 1', der: '1 -.5 0 1', piso: '1 .5 -1 .5' }[cual]} ${a} ${b})">${s}</g>`; };
const sombra = (x, y, a, b, o = 0.17) => cara([[x, y + b, 0], [x + a + 0.45, y + b, 0], [x + a + 0.45, y + 0.3, 0], [x + a, y, 0]], '#0b1f3a', ` opacity="${o}"`);
// Techo de dos aguas con la cumbrera a lo largo de x. Devuelve los muros y el techo
function dosAguas(x, y, z, a, b, h, r, [i, d], [t, s]) {
  const e = 0.16; const q = z + h - (e * r) / (b / 2); const c = z + h + r; const m = y + b / 2;
  return enIzq(x, y + b, z, a, h, i) + cara([[x + a, y, z], [x + a, y + b, z], [x + a, y + b, z + h], [x + a, m, c], [x + a, y, z + h]], d)
    + cara([[x - e, y - e, q], [x + a + e, y - e, q], [x + a + e, m, c], [x - e, m, c]], s) + cara([[x - e, y + b + e, q], [x + a + e, y + b + e, q], [x + a + e, m, c], [x - e, m, c]], t);
}
// Un punto del faldón de adelante: u a lo largo, v de 0 en el alero a 1 en la cumbrera
const faldon = (x, y, z, a, b, h, r) => (u, v) => [x + a * u, y + b - (b / 2) * v, z + h + r * v];

// ---------- El cerro ----------
// Alturas en cada cruce de la cuadrícula: filas en x, columnas en y. Lo demás es el piso del valle
const CERRO = [
  [5.1, 5.5, 4.5, 4.9, 4.3, 4.5, 3.9, 3.3, 2.3, 1.7, 1, 0.5, 0.1],
  [5.4, 4.7, 3.9, 3.4, 2.8, 2.8, 2.8, 2.3, 1.3, 0.8, 0.4, 0.1, 0],
  [4.7, 3.8, 2.8, 2.8, 2.8, 2.8, 2.8, 1.4, 0.5, 0.2, 0, 0, 0],
  [4.9, 3.4, 2.7, 1.7, 1.1, 0.7, 0.5, 0.2, 0, 0, 0, 0, 0],
  [3.9, 2.9, 1.2, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [3.1, 1.8, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [2.4, 0.9, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1.5, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.8, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const alto = (x, y) => CERRO[x]?.[y] || 0;
function cerro(mez) {
  let s = ''; const oscuro = [mez('#24304f', '#8398b4'), mez('#2a3550', '#77869a')]; const claro = [mez('#8a9fc8', '#ffffff'), mez('#5c6d90', '#c9d2dc')];
  for (let k = 0; k <= 20; k++) for (let x = Math.max(0, k - 11); x <= Math.min(9, k); x++) {
    const y = k - x; const v = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([a, b]) => [a, b, alto(a, b)]);
    for (const t of [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]) {
      if (t.every((q) => q[2] < 0.05)) continue;
      const [A, B, C] = t; const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; const w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m);
      const luz = Math.max(0, Math.min(1, 0.2 + (-0.25 * m[0] + 0.55 * m[1] + 0.75 * m[2]) / l * 0.85)); const roca = m[2] / l < 0.42 ? 1 : 0; // lo muy parado no junta nieve
      const f = mezcla(oscuro[roca], claro[roca], luz); s += cara(t, f, ` stroke="${f}" stroke-width=".6"`);
    }
  }
  return s;
}

// Altura del terreno en cualquier punto, para apoyar el río y los tubos
const suelo = (x, y) => {
  const a = Math.floor(x); const b = Math.floor(y); const u = x - a; const v = y - b; const z = alto(a, b); const w = alto(a + 1, b + 1);
  return u >= v ? z + u * (alto(a + 1, b) - z) + v * (w - alto(a + 1, b)) : z + v * (alto(a, b + 1) - z) + u * (w - alto(a, b + 1));
};
// Línea suave que pasa por puntos apoyados en el terreno
function apoyada(pts) {
  const q = pts.map(([x, y]) => xy(x, y, suelo(x, y))); const en1 = (i) => q[Math.max(0, Math.min(q.length - 1, i))];
  return q.slice(1).reduce((d, b, i) => { const a = q[i]; const [p, n] = [en1(i - 1), en1(i + 2)]; const c = [a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6, b[0] - (n[0] - a[0]) / 6, b[1] - (n[1] - a[1]) / 6].map(r1); return `${d}C${c.join(' ')} ${b.join(' ')}`; }, `M${q[0].join(' ')}`);
}

// ---------- Cosas del valle ----------
const pino = (x, y, k, mez) => {
  const [a, b] = xy(x, y, suelo(x, y));
  return en(a, b, k, `<ellipse cx="3" cy="0" rx="7" ry="3" fill="#0b1f3a" opacity=".16"/>${forma('M-1.2 0 V-5 H1.2 V0 Z', '#5b4632')}${forma('M-7 -4 L0 -15 L7 -4 Z M-5.4 -10 L0 -20 L5.4 -10 Z', mez('#1f3d44', '#2f6b4f'))}${forma('M-3 -14.4 L0 -20 L3 -14.4 L.6 -13 Z M-4.6 -7.8 L-2 -12 L.4 -9.4 Z', mez('#8fa4c9', '#f4f9fc'))}`);
};
const poste = (x, y, c) => trazo(`${via([[x, y, 0], [x, y, 2.1]])}${via([[x, y - 0.34, 1.85], [x, y + 0.34, 1.85]])}`, { c, g: 2 });
const cuelga = (a, b, baja = 7) => { const [x1, y1] = xy(...a); const [x2, y2] = xy(...b); return `M${x1} ${y1}Q${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2 + baja)} ${x2} ${y2}`; };
const LINEA = [[12, 4.3], [9, 4.3], [8.5, 8.2]]; // los postes que ya existían
const RIO = [[1.7, 0.8], [2.1, 1.5], [2.6, 2.1], [3.4, 2.5], [4.2, 2.9], [5.1, 3.4], [6.5, 3.8], [7.2, 5], [7.1, 6.9], [6.2, 8.8], [5.2, 10.3], [4.6, 12]];
const CASAS = [[8.6, 0.5, '#d9704a', '#a34a2c', '#7a3b2e'], [7.2, 1.3, '#e2b65a', '#b3873a', '#3f5d86'], [10.3, 0.7, '#5f9fc4', '#3d7496', '#8c4534'], [8.8, 2.2, '#cfe0d6', '#9db5a8', '#2f7a5f'], [10.4, 2.3, '#e8dcc6', '#bda98a', '#a3482f']];

export function valle(si, avance, nuevo = '') {
  const t = Math.min(1, avance); const mez = (a, b) => mezcla(a, b, t); const fin = si('g10');
  const PLANO = t < 0.45 ? '#c3e0fb' : '#2b5f93'; // lo que falta, como en un plano
  const falta = (d) => trazo(d, { c: PLANO, g: 1.3, dash: '3 3' });
  const cajaF = (x, y, z, a, b, h) => falta(`${via([[x, y + b, z], [x, y + b, z + h], [x, y, z + h], [x + a, y, z + h], [x + a, y, z], [x + a, y + b, z], [x, y + b, z]])}${via([[x, y + b, z + h], [x + a, y + b, z + h], [x + a, y, z + h]])}${via([[x + a, y + b, z], [x + a, y + b, z + h]])}`);
  // Cada pieza va en su grupo, para que la recién ganada caiga en su lugar
  const pieza = (id, puesta, plano) => (si(id) ? `<g${id === nuevo ? ' class="pr-nueva"' : ''}>${puesta()}</g>` : plano());
  const muro = (i, d) => [mez(mezcla(i, '#1b2744', 0.45), i), mez(mezcla(d, '#1b2744', 0.5), d)];
  const techo = (c) => [mez(mezcla(c, '#1b2744', 0.35), c), mez(mezcla(c, '#101a33', 0.6), mezcla(c, '#101a33', 0.25))];
  const vidrio = (on) => (on ? '#ffd35c' : mez('#1b2744', '#51708c')); const nieve = mez('#7d93bd', '#f3f8fb'); const cielo = `pr-cielo-valle-${Math.round(t * 100)}`;

  let s = `<defs>${degradado(cielo, [[0, mez('#0b1430', '#66b1e6')], [0.55, mez('#26376a', '#cbe7f6')], [1, mez('#584f86', '#ffe2b8')]])}</defs><rect width="400" height="310" fill="url(#${cielo})"/>${t < 0.8 ? estrellas(1 - t) : ''}`;
  s += t < 0.7 ? forma('M45.3 34 A11 11 0 1 0 55.5 50.8 A9.8 9.8 0 0 1 45.3 34 Z', '#fdf3cf') : resplandor(48, 44, 30, { c: '#ffe7a3', o: 0.9 }) + circ(48, 44, 11, { f: '#ffd35c', b: 'none', g: 0 });
  // La tierra del borde y el piso nevado
  for (const [z0, z1, i, d] of [[0, -0.8, mez('#3c3a55', '#b98f66'), mez('#2b2b46', '#94704e')], [0, -0.22, mez('#6a80ab', '#dfeaf2'), mez('#53699a', '#c4d5e2')]]) s += cara([[0, 12, z0], [12, 12, z0], [12, 12, z1], [0, 12, z1]], i) + cara([[12, 0, z0], [12, 12, z0], [12, 12, z1], [12, 0, z1]], d);
  s += cara([[0, 0], [12, 0], [12, 12], [0, 12]], nieve) + cerro(mez);
  // El río, de la nieve de arriba al borde del valle
  const rio = apoyada(RIO); s += trazo(rio, { c: mez('#5b6f9c', '#c9d8e2'), g: 11 }) + trazo(rio, { c: mez('#2a5a8c', AGUA), g: 7.6 }) + corre(rio, mez('#8fb8dc', '#ffffff'), 1.2, '4 12');

  // 7. La toma del río y el canal
  const canal = via([[2.3, 2.2, 2.85], [1.8, 2.9, 2.85], [1.6, 4.7, 2.85]]);
  s += pieza('g7', () => trazo(canal, { c: '#8a97a5', g: 7 }) + trazo(canal, { c: AGUA, g: 3.6 }) + corre(canal, '#fff', 1.1, '3 9')
    + caja(1.95, 2.45, 2.8, 0.18, 0.18, 1.2, ['#e2e8ee', '#aeb9c4', '#8794a2']) + enIzq(2.1, 2.6, 2.95, 0.5, 0.62, '#e8780c') + caja(2.55, 2.45, 2.8, 0.18, 0.18, 1.2, ['#e2e8ee', '#aeb9c4', '#8794a2']) + caja(1.95, 2.45, 4, 0.78, 0.18, 0.16, ['#f4f7f9', '#c0cad4', '#8794a2']) + caja(2.2, 2.42, 4.16, 0.28, 0.24, 0.3, ['#5b9ed0', '#2f7fb8', '#1f5c88']),
  () => falta(canal) + cajaF(1.95, 2.45, 2.8, 0.78, 0.2, 1.2));
  // 8. La cámara de carga, con sus tres transmisores, y la tubería que baja
  const baja = via([[2.1, 5.3, 3], [2.5, 5.3, 1.95], [3.1, 5.3, 0.8], [4.4, 5.3, 0.4]]);
  s += pieza('g8', () => caja(1, 4.6, 2.8, 1.15, 1.35, 0.6, ['#dfe6ec', '#aeb9c4', '#8794a2']) + cara([[1.14, 4.74, 3.38], [2.01, 4.74, 3.38], [2.01, 5.81, 3.38], [1.14, 5.81, 3.38]], AGUA)
    + trazo(baja, { c: '#40566b', g: 7.4 }) + trazo(baja, { c: '#8fa6ba', g: 4.6 }) + (si('g9') ? corre(baja, '#e4f5ff', 1.8, '4 7') : '')
    + [0, 1, 2].map((i) => { const [a, b] = xy(2.1, 4.75 + i * 0.5, 3.4); return trazo(`M${a} ${b} V${b - 7}`, { c: '#1f2933', g: 1.4 }) + circ(a, b - 9, 3, { f: '#2f7fb8', b: '#fff', g: 1.1 }); }).join(''),
  () => cajaF(1, 4.6, 2.8, 1.15, 1.35, 0.6) + falta(baja));

  // Lo que está siempre: pinos, casas y los postes de la línea del valle, apagada hasta que la central entrega
  const lista = []; const pon = (hondo, svg) => lista.push([hondo, svg]); // se dibuja de atrás hacia adelante
  for (const [x, y, k] of [[3.3, 7.9, 0.95], [2.2, 9.6, 0.9], [3.5, 9.2, 1.05], [1.4, 10.9, 0.95], [3, 11.2, 1.1], [5.6, 1.9, 0.9], [6.6, 1.2, 0.8], [5.9, 2.9, 0.95], [11.5, 0.7, 1], [11.8, 7.7, 0.85], [5.6, 11.6, 1], [11.7, 9.9, 0.9]]) pon(x + y, pino(x, y, k, mez));
  for (const [x, y, i, d, c] of CASAS) {
    pon(x + y + 0.9, sombra(x, y, 1.05, 0.95) + dosAguas(x, y, 0, 1.05, 0.95, 0.62, 0.42, muro(i, d), techo(c)) + enIzq(x + 0.18, y + 0.95, 0.2, 0.26, 0.28, vidrio(fin)) + enIzq(x + 0.62, y + 0.95, 0.2, 0.26, 0.28, vidrio(fin)) + enDer(x + 1.05, y + 0.36, 0, 0.26, 0.44, mez('#1b2744', '#6b4630'))
      + (fin ? resplandor(...xy(x + 0.5, y + 1, 0.3), 13, { o: 0.5 }) : ''));
  }
  // Bandera de la escuela
  const [bx, by] = xy(11.95, 4.7, 0); pon(17.2, trazo(`M${bx} ${by} V${by - 34}`, { c: '#e2e8f0', g: 1.6 }) + `<g transform="translate(${bx} ${by - 34})"><rect x=".8" width="12" height="8" fill="#d52b1e"/><rect x=".8" width="12" height="4" fill="#fff"/><rect x=".8" width="4" height="4" fill="#0039a6"/><circle cx="2.8" cy="2" r=".9" fill="#fff"/></g>`);
  const cable = fin ? '#f0b429' : mez('#141c33', '#334155');
  for (const [x, y] of LINEA) pon(x + y, poste(x, y, mez('#2c2a3d', '#6b4f35')));
  for (const [a, b] of [[LINEA[0], LINEA[1]], [LINEA[1], LINEA[2]]]) for (const q of [-0.3, 0.3]) { const d = cuelga([a[0], a[1] + q, 1.86], [b[0], b[1] + q, 1.86]); pon(Math.max(a[0] + a[1], b[0] + b[1]) - 0.1, trazo(d, { c: cable, g: 1.3 }) + (fin ? corre(d, '#fff7d6', 1.3, '3 9') : '')); }

  // 9. La casa de máquinas
  pon(12, pieza('g9', () => sombra(4.3, 4.5, 2, 1.7) + dosAguas(4.3, 4.5, 0, 2, 1.7, 1.05, 0.62, muro('#f1e4ca', '#c3ad86'), techo('#3f6f93'))
    + sobre('izq', 5, 6.2, 0.58, `${circ(0, 0, 8.4, { f: '#12324f', b: '#fff', g: 1.6 })}${gira(0, 0, 1.6, [0, 60, 120].map((g) => `<path d="M-6 0 H6" stroke="#8fd0f5" stroke-width="2.4" stroke-linecap="round" transform="rotate(${g})"/>`).join(''))}`) + enIzq(5.62, 6.2, 0, 0.42, 0.74, mez('#3b2a1c', '#8a5a34')) + enDer(6.3, 5.1, 0.3, 0.5, 0.4, '#ffd35c') + trazo(via([[6.3, 5.9, 0], [6.9, 5.9, 0]]), { c: AGUA, g: 6 }),
  () => cajaF(4.3, 4.5, 0, 2, 1.7, 1.05)));

  // La escuela, con su techo. 4. Los paneles. 5. El inversor y su medidor
  const [ex, ey, ea, eb, eh, er] = [9.5, 5, 2.2, 1.9, 0.95, 0.72]; const sol = si('g4'); const vive = si('g5'); const f = faldon(ex, ey, 0, ea, eb, eh, er);
  pon(ex + ey + 1.6, sombra(ex, ey, ea, eb) + dosAguas(ex, ey, 0, ea, eb, eh, er, muro('#f4d27a', '#c79a3c'), techo('#a8452f'))
    + [0.86, 1.3, 1.74].map((x) => enIzq(ex + x, ey + eb, 0.34, 0.3, 0.38, vidrio(vive))).join('') + enDer(ex + ea, ey + 0.72, 0, 0.46, 0.66, mez('#2c2a3d', '#6b4630')) + (vive ? resplandor(...xy(ex + 1.4, ey + eb, 0.5), 15, { o: 0.35 }) : ''));
  pon(ex + ey + 1.61, pieza('g4', () => [0, 1, 2, 3].map((i) => [0, 1].map((j) => { const u = 0.05 + i * 0.232; const v = 0.1 + j * 0.43; return cara([f(u, v), f(u + 0.205, v), f(u + 0.205, v + 0.37), f(u, v + 0.37)], '#173a6b', ' stroke="#a9c8e8" stroke-width=".9"') + forma(via([f(u + 0.03, v + 0.05), f(u + 0.09, v + 0.05), f(u + 0.13, v + 0.32), f(u + 0.07, v + 0.32)]) + 'Z', '#5c8fce', ' opacity=".55"'); }).join('')).join(''),
    () => falta(`${via([f(0.05, 0.1), f(0.95, 0.1), f(0.95, 0.92), f(0.05, 0.92), f(0.05, 0.1)])}${via([f(0.05, 0.51), f(0.95, 0.51)])}${[0.275, 0.5, 0.725].map((u) => via([f(u, 0.1), f(u, 0.92)])).join('')}`)));
  const salida = cuelga([ex + 0.3, ey + eb, 1.02], [LINEA[2][0], LINEA[2][1] - 0.3, 1.86], 5);
  pon(ex + ey + 1.95, pieza('g5', () => caja(ex + 0.16, ey + eb, 0.22, 0.4, 0.14, 0.5, ['#fff', '#eef2f6', '#b6c2cd']) + enIzq(ex + 0.24, ey + eb + 0.14, 0.48, 0.24, 0.14, '#12a150') + trazo(salida, { c: '#e8780c', g: 1.8 }) + corre(salida, '#fff3c4', 1.6, '3 6'),
    () => cajaF(ex + 0.16, ey + eb, 0.22, 0.4, 0.14, 0.5) + falta(salida)));
  // 6. La caseta de baterías
  pon(20.4, pieza('g6', () => sombra(10.7, 8.1, 1, 0.8) + caja(10.7, 8.1, 0, 1, 0.8, 0.86, ['#e8f3ec', '#5fae84', '#3c8160']) + sobre('izq', 11.2, 8.9, 0.46, '<rect x="-5.6" y="-4" width="10" height="8" rx="1.2" fill="#fff"/><rect x="4.4" y="-1.8" width="1.8" height="3.6" fill="#fff"/><path d="M0 -3 L-3 .8 H-.6 L-1.4 3.2 L1.8 -.6 H-.6 Z" fill="#1f8a4c"/>') + [0.2, 0.36, 0.52].map((z) => enDer(11.7, 8.25, z, 0.5, 0.07, '#2a5f46')).join(''),
    () => cajaF(10.7, 8.1, 0, 1, 0.8, 0.86)));

  // 1. El hospital con su grupo electrógeno
  const luz = si('g1'); const [hx, hy, ha, hb, hh] = [6.9, 8.9, 2.7, 2.1, 1.15];
  pon(hx + hy + 1.7, sombra(hx, hy, ha, hb) + caja(hx, hy, 0, ha, hb, hh, [mez('#8ea3cc', '#ffffff'), ...muro('#ffffff', '#c4d2de')]) + cara([[hx + 0.14, hy + 0.14, hh], [hx + ha - 0.14, hy + 0.14, hh], [hx + ha - 0.14, hy + hb - 0.14, hh], [hx + 0.14, hy + hb - 0.14, hh]], mez('#5d739f', '#d7e3ec'))
    + sobre('piso', hx + 1.35, hy + 1.05, hh, `${circ(0, 0, 11, { f: mez('#3f5688', '#2f7fb8'), b: '#fff', g: 1.8 })}${texto(0, 5.6, 'H', { s: 15, a: 'middle', b: true, c: '#fff' })}`)
    + [0.2, 0.72, 1.78, 2.28].map((x) => enIzq(hx + x, hy + hb, 0.42, 0.3, 0.42, vidrio(luz))).join('') + enIzq(hx + 1.2, hy + hb, 0, 0.4, 0.78, luz ? '#ffe9b0' : mez('#1b2744', '#51708c')) + [0.3, 0.86, 1.42].map((y) => enDer(hx + ha, hy + y, 0.42, 0.32, 0.42, vidrio(luz))).join('')
    + (luz ? resplandor(...xy(hx + 1.4, hy + hb, 0.4), 22, { o: 0.4 }) : ''));
  pon(19.9, pieza('g1', () => sombra(7.1, 11.25, 1.3, 0.55) + caja(7.1, 11.25, 0, 1.3, 0.55, 0.62, ['#ffd98a', '#f2a900', '#b97d00']) + [0.14, 0.26, 0.38].map((z) => enIzq(7.2, 11.8, z, 0.5, 0.06, '#7a5200')).join('') + enIzq(7.95, 11.8, 0.18, 0.3, 0.28, '#12324f') + trazo(via([[7.3, 11.5, 0.6], [7.3, 11.5, 1.1]]), { c: '#475569', g: 3 }) + trazo(via([[8.2, 11.4, 0], [8.7, 11, 0.02], [8.7, 11, 0.5]]), { c: '#e8780c', g: 1.8 }),
    () => cajaF(7.1, 11.25, 0, 1.3, 0.55, 0.62)));
  // 2. La sala de transferencia. 3. La sala de baterías de la UPS
  pon(19.1, pieza('g2', () => caja(9.6, 8.9, 0, 0.8, 0.8, 0.82, ['#eaf1f6', '#6fa8d6', '#3b78a8']) + sobre('der', 10.4, 9.3, 0.42, trazo('M-4.6 -2.4 H3.6 M1 -5 L3.8 -2.4 L1 0 M4.6 3 H-3.6 M-1 .4 L-3.8 3 L-1 5.6', { c: '#fff', g: 1.7 })), () => cajaF(9.6, 8.9, 0, 0.8, 0.8, 0.82)));
  pon(20.2, pieza('g3', () => caja(9.6, 10.1, 0, 0.8, 0.8, 0.82, ['#f1ecfa', '#a98ad6', '#7657a8']) + sobre('der', 10.4, 10.5, 0.42, '<rect x="-5" y="-3.2" width="9" height="7" rx="1" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M5.2 -1 V1.6 M-2.8 -.6 V1.2 M-.4 -.6 V1.2 M2 -.6 V1.2" stroke="#fff" stroke-width="1.5"/>'), () => cajaF(9.6, 10.1, 0, 0.8, 0.8, 0.82)));
  // 10. La línea desde la central
  const tramo = [[5.9, 4.7, 1.72], [7.9, 3.5, 1.86], [9, 4.3, 1.86]];
  pon(13.4, pieza('g10', () => poste(7.9, 3.5, mez('#2c2a3d', '#6b4f35')) + [0, 1].map((i) => { const d = cuelga(tramo[i], tramo[i + 1], 6); return trazo(d, { c: '#f0b429', g: 1.6 }) + corre(d, '#fff7d6', 1.5, '3 8'); }).join(''), () => falta(`${via([[7.9, 3.5, 0], [7.9, 3.5, 2.1]])}${cuelga(tramo[0], tramo[1], 6)}${cuelga(tramo[1], tramo[2], 6)}`)));
  return s + lista.sort((a, b) => a[0] - b[0]).map(([, q]) => q).join('');
}
