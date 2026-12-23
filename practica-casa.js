// Escena de la ruta Vivienda: una casa sin techo ni muros de adelante, en isométrico. Parte en obra gruesa y de día, y termina
// amoblada y encendida de noche. Función pura que devuelve texto SVG. Es una ilustración: las medidas están en los niveles.
import { rect, circ, trazo, corre, resplandor, en, forma, mezcla, LUZ, AGUA, BIEN } from './practica-dibujos.js';
import { r1, xy, via, cara, caja, enIzq, enDer, sobre, sombra, tonos, disco, persona, cuelga, cielo, borde, obra } from './practica-iso.js';

const [XA, XB, YA, YM, YB] = [2.4, 9.4, 0.9, 3.7, 7.5]; // muros: izquierdo, derecho, del fondo, del medio y de adelante
const [Z2, ZT, ZL, E] = [2.15, 4.2, 3.33, 0.16]; // piso de arriba, borde de los muros, lámparas de arriba y espesor del muro
const [XP, XQ, XC] = [3.7, 6.6, 6.2]; // tabiques: pasillo con dormitorio, dormitorio con baño y living con cocina
const B = (x, y, z, a, b, h, c) => caja(x, y, z, a, b, h, tonos(c));
// Lámpara que cuelga y la luz que deja en el piso
const charco = (x, y, z, r = 1.15) => disco(x, y, z, r, LUZ, ' opacity=".32"') + disco(x, y, z, r * 0.62, '#fff3c4', ' opacity=".4"');
const colgante = (x, y, z, c = '#f2a900') => {
  const [a, b] = xy(x, y, z);
  return trazo(`M${a} ${b - 4} V${b - 13}`, { c: '#475569', g: 1.2 }) + resplandor(a, b, 19, { o: 0.7 }) + forma(`M${a - 5.6} ${b + 1} L${a - 2} ${b - 4.6} H${a + 2} L${a + 5.6} ${b + 1} Z`, c) + circ(a, b + 1.8, 2.7, { f: '#fffbe6', b: 'none', g: 0 });
};
const colganteF = (x, y, z, falta) => { const [a, b] = xy(x, y, z); return falta(`M${a} ${b - 4} V${b - 13} M${a - 5.6} ${b + 1} L${a - 2} ${b - 4.6} H${a + 2} L${a + 5.6} ${b + 1} Z`); };
// Tabique cortado en diagonal, para ver lo que tiene detrás
const tabique = (x, y0, y1, z, h, f, canto) => { const pts = [[x, y0, z + h], [x, y0 + 0.35, z + h], [x, y0 + 1.5, z + 0.24], [x, y1, z + 0.24]]; return cara([[x, y0, z], ...pts, [x, y1, z]], f) + trazo(via(pts), { c: canto, g: 2.4 }); };
const placa = (x, y, z) => enDer(x, y, z, 0.26, 0.2, '#ffffff') + [0.07, 0.17].map((q) => { const [a, b] = xy(x, y + q, z + 0.1); return circ(a, b, 0.7, { f: '#111827', b: 'none', g: 0 }); }).join('');

export function casa(si, avance, nuevo = '') {
  const t = Math.min(1, avance); const mez = (a, b) => mezcla(a, b, t); // t: 0 de día, 1 de noche
  const { falta, cajaF, pieza, pon, todo } = obra(si, nuevo, t < 0.55 ? '#2b5f93' : '#c3e0fb');
  const [hall, dorm, bano, living, coci] = ['v5', 'v4', 'v7', 'v6', 'v8'].map(si);
  // Obra gruesa: muro izquierdo, muro del fondo y piso. Cada cuarto se pinta con su nivel
  const gris = [mez('#a9b1bd', '#38436a'), mez('#bfc6cf', '#434f7a'), mez('#d3d8de', '#4e5a88')]; const canto = mez('#f7f9fb', '#8391bd');
  const pinta = (listo, c) => (listo ? c : gris);
  const [hI, hF, hP] = pinta(hall, ['#e6c98f', '#f6dfae', '#d9a566']); const [dI, dF, dP] = pinta(dorm, ['#7fa6c9', '#a9cbe6', '#d9a566']); const [bI, bF, bP] = pinta(bano, ['#8cc7d8', '#c4e8f0', '#eef6f8']);
  const [lI, lF, lP] = pinta(living, ['#dba676', '#f0c79c', '#c98f55']); const [cI, cF, cP] = pinta(coci, ['#cfd9a8', '#eef0cf', '#ece3d3']);
  const cristal = mez('#c9e8f8', '#1a2a55');

  let s = cielo('casa', 316, 1 - t);
  // Terreno: pasto, calle y vereda
  const pasto = mez('#93c765', '#2d5b4b');
  s += borde([[0, -1.45, mez('#a9784c', '#4d3f4f'), mez('#8a5f3a', '#3a3042')], [0, -0.42, mez('#c3935f', '#5f4d58'), mez('#a1734a', '#483b4b')], [0, -0.14, mez('#6fa548', '#24493d'), mez('#5c8c3b', '#1c3a32')]]);
  for (const [k, z, r] of [[5.6, -0.95, 2.4], [7.3, -0.7, 1.8], [8.6, -1.1, 2.6], [10.4, -0.8, 2], [6.4, -1.2, 1.6]]) { const [a, b] = xy(k, 12, z); const [c, d] = xy(12, k - 3.4, z); s += circ(a, b, r, { f: mez('#c9a379', '#6d5a66'), b: 'none', g: 0 }) + circ(c, d, r, { f: mez('#b08a62', '#554656'), b: 'none', g: 0 }); }
  s += cara([[0, 0], [12, 0], [12, 12], [0, 12]], pasto) + cara([[0, 0], [1.15, 0], [1.15, 12], [0, 12]], mez('#8d98a5', '#2b3350')) + cara([[1.15, 0], [1.6, 0], [1.6, 12], [1.15, 12]], mez('#d6dbe0', '#4a5478')) + trazo(via([[0.55, 7.2], [0.55, 12]]), { c: mez('#ffffff', '#8d99c4'), g: 1.6, dash: '6 6' });
  for (const [x, y] of [[4.05, 8], [4.05, 8.7], [3.35, 8.95], [2.6, 8.95], [1.95, 8.95]]) s += disco(x, y, 0, 0.26, mez('#e3dccd', '#6c7396'));
  if (t > 0.4 && living) for (const q of [0.7, 1.5]) s += cara([[XA + 0.6, YB], [XB - 0.3, YB], [XB - 0.2 + q * 0.3, YB + q], [XA + 0.4, YB + q]], LUZ, ' opacity=".1"');

  s += '<!--poste-->';

  // ---------- Arriba ----------
  const fuera = [mez('#eadfca', '#5b5f8a'), mez('#c4b495', '#3f4470')]; // muro de afuera: cara izquierda y derecha
  s += sombra(XA, YA, XB - XA, YB - YA, 0.14) + enDer(XB, YA - E, 0, YM - YA + E, Z2, fuera[1]) + enDer(XB, 1.7, 0.75, 0.9, 0.8, mez('#8fb4cc', '#1a2a55'));
  s += cara([[XA, YA, Z2], [XP, YA, Z2], [XP, YM, Z2], [XA, YM, Z2]], hP) + cara([[XP, YA, Z2], [XQ, YA, Z2], [XQ, YM, Z2], [XP, YM, Z2]], dP) + cara([[XQ, YA, Z2], [XB, YA, Z2], [XB, YM, Z2], [XQ, YM, Z2]], bP);
  s += enDer(XA, YA, Z2, YM - YA, ZT - Z2, hI) + enIzq(XA, YA, Z2, XP - XA, ZT - Z2, hF) + enIzq(XP, YA, Z2, XQ - XP, ZT - Z2, dF) + enIzq(XQ, YA, Z2, XB - XQ, ZT - Z2, bF);
  s += cara([[XA - E, YA - E, ZT], [XB, YA - E, ZT], [XB, YA, ZT], [XA, YA, ZT], [XA, YM, ZT], [XA - E, YM, ZT]], canto) + enIzq(XA - E, YM, Z2, E, ZT - Z2, fuera[0]) + enDer(XB, YA - E, Z2, E, ZT - Z2, fuera[1]);
  // La canalización sale del tablero y reparte. La corriente corre hacia lo que ya está conectado
  const red = si('v1') && si('v3'); const tubo = (pts, on) => trazo(via(pts), { c: '#e8780c', g: 1.5 }) + (on && red ? corre(via(pts), '#fff3c4', 1.6, '3 5') : ''); const reparte = (...tramos) => (si('v3') ? tramos.map(([pts, on]) => tubo(pts, on)).join('') : '');
  s += reparte([[[XA, YM, Z2], [XA, YM - 0.12, 4.08], [XA, YA, 4.08], [3, YA, 4.08]], hall || dorm || bano], [[[3, YA, 4.08], [5.05, YA, 4.08]], dorm || bano], [[[5.05, YA, 4.08], [7.75, YA, 4.08]], bano], [[[3, YA, 4.08], [3, 2.6, 4.08]], hall]);
  // 5. Pasillo con la luz de la escalera
  const [hx, hy] = [3, 2.6];
  s += pieza('v5', () => enIzq(2.75, YA, Z2 + 0.75, 0.6, 0.8, '#ffffff') + enIzq(2.81, YA, Z2 + 0.82, 0.48, 0.66, '#7fb7a0') + charco(hx, hy, Z2, 0.8) + colgante(hx, hy, ZL), () => colganteF(hx, hy, ZL, falta));
  s += tabique(XP, YA, YM, Z2, ZT - Z2, hall || dorm ? '#9db8cf' : gris[0], canto);
  // 4. Dormitorio
  s += reparte([[[5.05, YA, 4.08], [5.05, 2.75, 4.08]], dorm]);
  s += enIzq(4.75, YA, Z2 + 0.95, 1.15, 0.8, '#ffffff') + enIzq(4.82, YA, Z2 + 1.02, 0.48, 0.66, cristal) + enIzq(5.35, YA, Z2 + 1.02, 0.48, 0.66, cristal);
  s += pieza('v4', () => charco(5.2, 2.7, Z2, 1.1) + B(4.65, 0.95, Z2, 1.35, 0.12, 0.75, '#8a5a34') + B(4.7, 1.07, Z2, 1.25, 1.9, 0.26, '#f4efe4') + B(4.7, 1.62, Z2 + 0.26, 1.25, 1.35, 0.08, '#3f6fb0') + [4.8, 5.36].map((x) => B(x, 1.14, Z2 + 0.26, 0.48, 0.36, 0.1, '#ffffff')).join('') + B(4.12, 1, Z2, 0.42, 0.42, 0.42, '#a8733f') + B(6.08, 1, Z2, 0.4, 0.42, 0.42, '#a8733f') + colgante(5.05, 2.75, ZL),
    () => cajaF(4.7, 1.07, Z2, 1.25, 1.9, 0.3) + colganteF(5.05, 2.75, ZL, falta));
  s += tabique(XQ, YA, YM, Z2, ZT - Z2, dorm || bano ? '#8fb6c9' : gris[0], canto);
  // 7. Baño, con sus baldosas
  if (bano) s += trazo([0.5, 1, 1.5].map((z) => via([[XQ, YA, Z2 + z], [XB, YA, Z2 + z]])).join('') + [7.2, 7.8, 8.4, 9].map((x) => via([[x, YA, Z2], [x, YA, ZT]])).join('') + [7.3, 8, 8.7].map((x) => via([[x, YA, Z2], [x, YM, Z2]])).join('') + [1.6, 2.3, 3].map((y) => via([[XQ, y, Z2], [XB, y, Z2]])).join(''), { c: '#a5d3df', g: 0.7 });
  s += reparte([[[7.75, YA, 4.08], [7.75, 2.6, 4.08]], bano]);
  s += pieza('v7', () => charco(7.75, 2.6, Z2, 1) + enIzq(6.95, YA, Z2 + 0.95, 0.5, 0.62, '#ffffff') + enIzq(7, YA, Z2 + 1, 0.4, 0.52, '#dff3fb') + B(6.9, 0.94, Z2, 0.6, 0.42, 0.62, '#ffffff') + disco(7.2, 1.15, Z2 + 0.63, 0.16, '#8cc7d8')
    + B(7.75, 0.95, Z2, 1.55, 0.78, 0.5, '#ffffff') + cara([[7.85, 1.04, Z2 + 0.46], [9.2, 1.04, Z2 + 0.46], [9.2, 1.63, Z2 + 0.46], [7.85, 1.63, Z2 + 0.46]], AGUA) + trazo(via([[9.1, 0.95, Z2 + 0.5], [9.1, 0.95, Z2 + 1.3], [9.1, 1.2, Z2 + 1.3]]), { c: '#7b8794', g: 1.6 })
    + B(8.75, 2.45, Z2, 0.4, 0.2, 0.62, '#ffffff') + B(8.72, 2.65, Z2, 0.46, 0.46, 0.28, '#f1f5f9') + colgante(7.75, 2.6, ZL, '#ffffff'),
  () => cajaF(7.75, 0.95, Z2, 1.55, 0.78, 0.5) + cajaF(6.9, 0.94, Z2, 0.6, 0.42, 0.62) + colganteF(7.75, 2.6, ZL, falta));

  // ---------- Abajo ----------
  s += enIzq(XA, YM, 0, XC - XA, Z2, lF) + enIzq(XC, YM, 0, XB - XC, Z2, cF) + enIzq(XA, YM, Z2 - 0.13, XB - XA, 0.13, canto) + enDer(XB, YA, Z2 - 0.13, YM - YA, 0.13, mez('#c9ced4', '#5d699a'));
  s += cara([[XA, YM], [XC, YM], [XC, YB], [XA, YB]], lP) + cara([[XC, YM], [XB, YM], [XB, YB], [XC, YB]], cP) + enDer(XA, YM, 0, YB - YM, Z2, lI) + cara([[XA - E, YM, Z2], [XA, YM, Z2], [XA, YB, Z2], [XA - E, YB, Z2]], canto) + enIzq(XA - E, YB, 0, E, Z2, fuera[0]);
  if (living) s += trazo([4.6, 5.3, 6, 6.7].map((y) => via([[XA, y], [XC, y]])).join(''), { c: '#b57b43', g: 0.7 });
  if (coci) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) s += cara([[XC + i * 0.8, YM + j * 0.76], [XC + i * 0.8 + 0.8, YM + j * 0.76], [XC + i * 0.8 + 0.8, YM + j * 0.76 + 0.76], [XC + i * 0.8, YM + j * 0.76 + 0.76]], '#d3c5ad');
  s += enDer(XA, 5.1, 1.0, 1.1, 0.75, '#ffffff') + enDer(XA, 5.17, 1.07, 0.96, 0.61, cristal);
  s += reparte([[[XA, 6.9, 1.73], [XA, 6.9, 1.95], [XA, YM, 1.95], [XA, YM, Z2]], hall || dorm || bano || coci], [[[XA, YM, 1.95], [7.9, YM, 1.95], [7.9, YM, 0.95]], coci], [[[XA, 6.75, 0.95], [XA, 6.75, 0.2], [XA, 4.3, 0.2]], living]);
  // La escalera sube hacia el pasillo
  for (let i = 0; i < 8; i++) s += caja(3.5 + i * 0.3 - 0.3 * (i === 0), YM, 0, 0.3 + 0.3 * (i === 0), 0.8, r1((Z2 * (8 - i)) / 8 * 100) / 100, hall ? ['#e9c08a', '#c08a50', '#96683a'] : [gris[2], gris[1], gris[0]]);
  // 3. Tablero, con la canalización que reparte a los cuartos
  s += pieza('v3', () => B(XA, 6.62, 0.95, 0.12, 0.56, 0.78, '#ffffff') + [0.08, 0.2, 0.32].map((q) => enDer(XA + 0.12, 6.66 + q, 1.25, 0.09, 0.24, BIEN)).join('') + enDer(XA + 0.12, 6.7, 1.06, 0.4, 0.07, '#94a3b8'), () => cajaF(XA, 6.62, 0.95, 0.12, 0.56, 0.78));
  // 6. Living y sus enchufes
  s += pieza('v6', () => disco(4.55, 5.9, 0, 0.82, '#f3e3c8') + disco(4.55, 5.9, 0, 0.62, '#d9654a', ' opacity=".55"') + B(XA + 0.08, 4.75, 0, 0.3, 1.5, 0.72, '#b84a37') + B(XA + 0.3, 4.75, 0, 0.62, 1.5, 0.34, '#cf5f49') + B(XA + 0.1, 4.62, 0, 0.82, 0.16, 0.5, '#a94533') + B(XA + 0.1, 6.22, 0, 0.82, 0.16, 0.5, '#a94533')
    + B(3.75, 4.55, 0, 1.15, 0.3, 0.3, '#8a5a34') + B(3.85, 4.62, 0.3, 0.95, 0.1, 0.6, '#1b2430') + enIzq(3.89, 4.72, 0.34, 0.87, 0.52, '#6cc5f5') + enIzq(3.89, 4.72, 0.34, 0.5, 0.26, '#2f7fb8') + B(4.3, 5.6, 0, 0.6, 0.6, 0.26, '#a8733f') + placa(XA + 0.01, 6.42, 0.35) + (([a, b]) => trazo(`M${a} ${b} V${b - 21}`, { c: '#475569', g: 1.4 }) + resplandor(a, b - 24, 15, { o: 0.7 }) + forma(`M${a - 5} ${b - 20} L${a - 3} ${b - 28} H${a + 3} L${a + 5} ${b - 20} Z`, '#fff3c4'))(xy(2.85, 4.42, 0)),
  () => cajaF(XA + 0.08, 4.75, 0, 0.82, 1.5, 0.5) + falta(`${via([[XA, 4.3, 0.35], [XA, 4.56, 0.35], [XA, 4.56, 0.55], [XA, 4.3, 0.55], [XA, 4.3, 0.35]])}${via([[XA, 6.42, 0.35], [XA, 6.68, 0.35], [XA, 6.68, 0.55], [XA, 6.42, 0.55], [XA, 6.42, 0.35]])}`));
  s += tabique(XC, YM, YB, 0, Z2 - 0.13, living || coci ? '#d9b98c' : gris[0], canto);
  // 8. Cocina y lavadero
  s += pieza('v8', () => charco(7.9, 6, 0, 1.3) + B(6.35, YM, 0, 0.62, 0.62, 1.55, '#e3e9ef') + trazo(via([[6.35, 4.32, 0.95], [6.97, 4.32, 0.95]]), { c: '#7b8794', g: 1 }) + B(6.97, YM, 0, 1.7, 0.6, 0.72, '#b98a58') + B(6.97, YM, 0.72, 1.7, 0.64, 0.07, '#5b6875') + enIzq(7.1, 4.31, 0.12, 0.55, 0.5, '#263445') + enIzq(7.17, 4.32, 0.2, 0.41, 0.28, '#ff9d3c') + B(8.0, 3.85, 0.79, 0.42, 0.3, 0.26, '#cbd5e1')
    + B(8.7, YM, 0, 0.62, 0.62, 0.8, '#f8fafc') + sobre('izq', 9.01, 4.33, 0.4, `${circ(0, 0, 4.2, { f: '#9cc9e6', b: '#64748b', g: 1.4 })}`)
    + trazo([[7.45, 6.4], [8.4, 6.4], [8.4, 5.65]].map(([x, y]) => via([[x, y, 0], [x, y, 0.5]])).join(''), { c: '#7a5230', g: 2 }) + B(7.35, 5.55, 0.5, 1.15, 0.95, 0.08, '#b07a45') + disco(7.9, 6, 0.59, 0.36, '#ffe9b0', ' opacity=".7"') + colgante(7.9, 6, 1.3, '#d6453d'),
  () => cajaF(6.35, YM, 0, 0.62, 0.62, 1.55) + cajaF(6.97, YM, 0, 2.35, 0.62, 0.78) + colganteF(7.9, 6, 1.3, falta));
  // Lo que queda de los muros de adelante, con el vano de la puerta
  const bajo = (x, y, a, b) => caja(x, y, 0, a, b, 0.2, [canto, ...fuera]);
  s += bajo(XA, YB - 0.1, 1.2, 0.2) + bajo(4.5, YB - 0.1, XB - 4.4, 0.2) + bajo(XB - 0.1, YM, 0.2, YB - YM - 0.1);

  // ---------- Afuera ----------
  // La línea de la calle, siempre con tensión, y su poste
  const madera = mez('#7d6147', '#4a3f52'); const lin = cuelga([1.35, 11.5, 4.4], [1.35, 4.2, 4.4], 5);
  s = s.replace('<!--poste-->', trazo(via([[1.35, 4.2, 0], [1.35, 4.2, 4.6]]), { c: madera, g: 2.6 }) + trazo(via([[1.35, 3.8, 4.4], [1.35, 4.6, 4.4]]), { c: madera, g: 2 }));
  pon(12.8, trazo(lin, { c: mez('#1f2937', '#8d99c4'), g: 1.3 }) + corre(lin, '#ffd35c', 1.4, '4 12') + trazo(via([[1.35, 11.5, 0], [1.35, 11.5, 4.7]]), { c: madera, g: 3 }) + trazo(via([[1.35, 11.1, 4.4], [1.35, 11.9, 4.4]]), { c: madera, g: 2 }) + trazo(via([[1.35, 11.5, 3.7], [0.7, 11.5, 3.85]]), { c: '#64748b', g: 1.8 }) + (t > 0.45 ? resplandor(...xy(0.7, 11.5, 3.75), 12, { o: 0.8 }) + disco(0.75, 11.1, 0, 0.7, LUZ, ' opacity=".25"') : ''));
  // 1. El empalme con su medidor
  const baja = cuelga([1.35, 11.5, 4.4], [2.6, 10.05, 2.5], 5); const llega = via([[2.6, 9.9, 0], [2.6, 7.6, 0]]);
  pon(12.9, pieza('v1', () => trazo(llega, { c: '#e8780c', g: 2 }) + corre(llega, '#fff3c4', 1.8, '3 5') + B(2.35, 9.9, 0, 0.5, 0.35, 1.3, '#d9c3a0') + trazo(via([[2.6, 10.05, 1.3], [2.6, 10.05, 2.6]]), { c: '#94a3b8', g: 2.4 }) + sobre('izq', 2.6, 10.25, 0.85, `<rect x="-3.4" y="-5" width="6.8" height="10" rx="1" fill="#fff" stroke="#475569" stroke-width=".8"/><circle cy="-1.4" r="2" fill="#cfe8f7" stroke="#475569" stroke-width=".7"/><rect x="-1.8" y="2" width="3.6" height="1.6" fill="${BIEN}"/>`) + trazo(baja, { c: mez('#1f2937', '#c3cbe6'), g: 1.6 }) + corre(baja, '#ffd35c', 1.6, '3 5'),
    () => falta(llega) + cajaF(2.35, 9.9, 0, 0.5, 0.35, 1.3) + falta(baja)));
  // 2. Las barras de tierra, en el corte del terreno
  const tierra = via([[3.4, YB, 0], [3.4, 12, 0], [3.4, 12, -0.32], [5.6, 12, -0.32]]); const barras = [3.4, 4.5, 5.6];
  pon(15.5, pieza('v2', () => barras.map((x) => trazo(via([[x, 12, -0.2], [x, 12, -1.3]]), { c: '#7a4a20', g: 4 }) + trazo(via([[x, 12, -0.2], [x, 12, -1.3]]), { c: '#e09a55', g: 2.4 })).join('') + trazo(tierra, { c: '#1f8a3a', g: 2.8 }) + trazo(tierra, { c: '#ffe14d', g: 2.4, dash: '3 5' }), () => falta(tierra) + falta(barras.map((x) => via([[x, 12, -0.32], [x, 12, -1.3]])).join(''))));
  // El árbol y los arbustos
  const [ax, ay] = xy(11, 1.7, 0); const hoja = [mez('#4f8f45', '#27514a'), mez('#6bb052', '#33685a'), mez('#8ccb68', '#4b8a70')];
  pon(12.7, `<ellipse cx="${ax + 8}" cy="${ay + 1}" rx="24" ry="9" fill="#0b1f3a" opacity=".14"/>` + trazo(`M${ax} ${ay} V${ay - 26} M${ax} ${ay - 16} l7 -8`, { c: mez('#6b4b2f', '#4a3a42'), g: 4 }) + [[0, -44, 19, 0], [-11, -36, 13, 0], [12, -36, 13, 0], [-3, -48, 15, 1], [7, -42, 10, 1], [-7, -53, 8, 2]].map(([a, b, r, c]) => circ(ax + a, ay + b, r, { f: hoja[c], b: 'none', g: 0 })).join(''));
  for (const [x, y, k] of [[11.5, 10.4, 1], [8.9, 11.5, 0.8], [1.95, 7.9, 0.8]]) { const [a, b] = xy(x, y, 0); pon(x + y, en(a, b, k, `<ellipse cx="2" cy="1" rx="11" ry="4" fill="#0b1f3a" opacity=".14"/>${circ(-5, -5, 5.6, { f: hoja[0], b: 'none', g: 0 })}${circ(4, -6, 7, { f: hoja[1], b: 'none', g: 0 })}${circ(2, -9, 3.6, { f: hoja[2], b: 'none', g: 0 })}`)); }
  // 9. El patio: zanja, farol, enchufe y cortadora de pasto
  const zanja = [[XB, 3.2, 0], [10.7, 3.2, 0], [10.7, 7.9, 0]]; const [fx, fy] = xy(10.7, 5.4, 0); const cordon = (([a, b], [c, d]) => `M${a} ${b - 9} C${a - 14} ${b + 6} ${c + 14} ${d + 8} ${c + 4} ${d - 5}`)(xy(10.7, 7.9, 0), xy(9.9, 9.9, 0));
  s += pieza('v9', () => trazo(via(zanja), { c: mez('#8a5f3a', '#3a3042'), g: 7 }) + trazo(via(zanja), { c: '#e8780c', g: 2.4 }) + (red ? corre(via(zanja), '#fff3c4', 1.8, '3 5') : ''), () => falta(via(zanja)));
  pon(16.2, pieza('v9', () => disco(10.7, 5.4, 0, 1.1, LUZ, ' opacity=".3"') + trazo(`M${fx} ${fy} V${fy - 31}`, { c: mez('#38485c', '#aab6da'), g: 2.4 }) + resplandor(fx, fy - 35, 18, { o: 0.75 }) + circ(fx, fy - 35, 4.6, { f: '#fff6cf', b: '#d99a00', g: 1 }), () => falta(`M${fx} ${fy} V${fy - 30}`) + circ(fx, fy - 35, 4.6, { f: 'none', b: t < 0.55 ? '#2b5f93' : '#c3e0fb', g: 1.3, d: '3 3' })));
  pon(18.7, pieza('v9', () => B(10.62, 7.85, 0, 0.16, 0.16, 0.45, '#64748b') + B(10.5, 7.8, 0.45, 0.42, 0.26, 0.42, '#e6ebf0') + enIzq(10.6, 8.06, 0.56, 0.22, 0.2, '#2f7fb8') + trazo(cordon, { c: '#e8780c', g: 1.8 }) + B(9.3, 9.6, 0.12, 0.95, 0.62, 0.3, '#d6453d') + B(9.55, 9.72, 0.42, 0.4, 0.36, 0.16, '#334155') + [[9.45, 10.22], [10.05, 10.22]].map(([x, y]) => circ(...xy(x, y, 0.12), 3, { f: '#1f2933', b: '#94a3b8', g: 1.2 })).join('') + trazo(via([[9.35, 9.7, 0.4], [8.75, 9.7, 1.05]]) + via([[9.35, 10.1, 0.4], [8.75, 10.1, 1.05], [8.75, 9.7, 1.05]]), { c: mez('#475569', '#cbd5e1'), g: 1.6 }), () => cajaF(10.5, 7.8, 0, 0.42, 0.26, 0.87)));
  // 10. La entrega: la familia y su casa con el visto bueno
  pon(18.6, pieza('v10', () => [[5.5, 9.6, 30, '#7a4fa3'], [6.3, 9.3, 32, '#2f6fde', '#c98f66'], [6.6, 10.2, 21, '#e07a1f'], [5.7, 10.6, 18, '#2e9e57', '#c98f66']].map((q) => persona(...q)).join('') + trazo(via([[8.2, 10.4, 0], [8.2, 10.4, 1.1]]), { c: '#7d6147', g: 2.4 }) + sobre('izq', 8.2, 10.42, 1.3, `<rect x="-11" y="-8" width="22" height="15" rx="2" fill="${BIEN}" stroke="#fff" stroke-width="1.6"/>${trazo('M-5 -.6 l3.6 3.8 l6.4 -7.4', { c: '#fff', g: 2.6 })}`),
    () => falta(via([[8.2, 10.4, 0], [8.2, 10.4, 0.8]])) + sobre('izq', 8.2, 10.42, 1.3, falta('M-11 -8 H11 V7 H-11 Z'))));
  return s + todo();
}
