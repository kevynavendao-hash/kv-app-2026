// Escena de la ruta Minería: una mina en el desierto, en isométrico, con el cerro cortado para ver el túnel. Parte de noche y
// termina de día, produciendo. Función pura que devuelve texto SVG. Es una ilustración: las medidas están en los niveles.
import { circ, trazo, corre, texto, resplandor, en, forma, mezcla, LUZ, AGUA } from './practica-dibujos.js';
import { r1, xy, via, cara, caja, enIzq, enDer, sobre, sombra, tonos, disco, cilindro, tendido, monton, persona, cuelga, suave, terreno, cielo, borde, obra } from './practica-iso.js';

// Alturas del cerro: filas en x, columnas en y. Tiene una explanada arriba y termina en el portal, en x = 7
const ALTO = [
  [1.6, 2.2, 3, 3.9, 4.6, 4.4, 3.9, 3.6, 3.7, 3.9, 3.7, 3.5, 3.4], [1.9, 2.7, 3.6, 4.5, 4.9, 4.5, 3.8, 3.4, 3.5, 3.7, 3.6, 3.4, 3.3], [1.7, 2.5, 3.3, 3.9, 4.1, 3.8, 3.3, 3.2, 3.2, 3.2, 3.3, 3.2, 3.2],
  [1.2, 1.8, 2.4, 2.9, 3.1, 3.1, 3.2, 3.2, 3.2, 3.2, 3.2, 3.1, 3], [0.7, 1.1, 1.5, 1.9, 2.2, 2.5, 2.9, 3.2, 3.2, 3.2, 3.1, 3, 2.9], [0.3, 0.5, 0.8, 1, 1.3, 1.6, 2, 2.4, 2.7, 2.8, 2.8, 2.8, 2.8],
  [0, 0.1, 0.2, 0.4, 0.5, 0.7, 0.9, 1.2, 1.6, 2, 2.5, 2.7, 2.7], [0, 0, 0, 0, 0, 0.1, 0.2, 0.4, 0.6, 0.9, 1.8, 2.6, 2.6],
];
const { relieve, apoyada } = terreno(ALTO);
const B = (x, y, z, a, b, h, c) => caja(x, y, z, a, b, h, tonos(c));
const [T0, T1, TH, TY] = [0.5, 7, 1.95, 10.8]; // túnel: frente, portal, alto y muro del fondo

export function mina(si, avance, nuevo = '') {
  const t = Math.min(1, avance); const mez = (a, b) => mezcla(a, b, t);
  const plano = t < 0.45 ? '#c3e0fb' : '#23527f'; const { falta, cajaF, pieza, pon, todo } = obra(si, nuevo, plano); 
  const luz = si('m7'); const seco = si('m8'); const produce = si('m10'); const red = si('m1');
  const vivo = (d, c = '#e8780c', g = 2.2) => trazo(d, { c, g }) + (red ? corre(d, '#fff3c4', g * 0.8, '3 5') : ''); // cable con la corriente corriendo

  let s = cielo('mina', 330, t);
  s += borde([[0, -2, mez('#3a3550', '#a5784f'), mez('#2c2942', '#7f5a39')], [0, -1.1, mez('#4a4260', '#bb8d5e'), mez('#383250', '#946d47')], [0, -0.3, mez('#5a5070', '#d3a873'), mez('#453d5c', '#ab8155')]]);
  for (const [k, z, r] of [[1.4, -1.5, 2.6], [6.4, -0.7, 2], [8.8, -1.5, 2.6], [10.6, -0.75, 2.2]]) { const [a, b] = xy(k, 12, z); const [c, d] = xy(12, k - 1, z); s += circ(a, b, r, { f: mez('#6b617f', '#dcb98a'), b: 'none', g: 0 }) + circ(c, d, r, { f: mez('#54496d', '#b98f62'), b: 'none', g: 0 }); }
  s += cara([[0, 0], [12, 0], [12, 12], [0, 12]], mez('#6a5f82', '#e6c38c')) + relieve((q) => mezcla(mez('#2f2b48', '#9a6b43'), mez('#9186b0', '#f0cc95'), q), (x, y) => x === 7 && y >= 10);
  const huella = apoyada([[8.6, 6.6], [7, 6.9], [5.9, 6.5], [5, 5.9], [4.3, 6.4], [4, 7.4]]); s += trazo(huella, { c: mez('#7d7299', '#f3dcae'), g: 6 }).replace('/>', ' opacity=".6"/>');

  // ---------- La explanada de arriba, con su estanque de bencina ----------
  const zona = (x, y, z, r, o) => { const [a, b] = xy(x, y, z); return `<circle cx="${a}" cy="${b}" r="${r}" fill="#ff9f43" fill-opacity="${o}" stroke="#d9480f" stroke-width="1" stroke-dasharray="3 3"/>`; };
  s += pieza('m9', () => cara([[2.05, 6.95, 3.21], [4.6, 6.95, 3.21], [4.6, 8.65, 3.21], [2.05, 8.65, 3.21]], mez('#8f8aa8', '#cfc8bb')) + [2.6, 3.9].map((x) => B(x, 7.5, 3.21, 0.16, 0.6, 0.2, '#64748b')).join('') + tendido(2.3, 7.8, 3.75, 2, 0.42, '#eef2f6') + trazo(via([[3.3, 7.8, 4.15], [3.3, 7.8, 4.75]]), { c: '#64748b', g: 2 }) + zona(3.3, 7.8, 4.75, 13, 0.42)
    + B(4.35, 8.2, 3.21, 0.2, 0.2, 0.5, '#d6453d') + (([a, b]) => forma(`M${a - 7.5} ${b - 10} L${a} ${b - 23} L${a + 7.5} ${b - 10} Z`, '#ffd23f', ' stroke="#1f2933" stroke-width="1.4" stroke-linejoin="round"') + trazo(`M${a} ${b} V${b - 10}`, { c: '#475569', g: 1.8 }) + texto(a, b - 11.6, 'EX', { s: 6.6, a: 'middle', b: true }))(xy(2.1, 8.5, 3.21)),
  () => falta(`${via([[2.3, 8.22, 3.75], [4.3, 8.22, 3.75], [4.3, 7.38, 3.75], [2.3, 7.38, 3.75], [2.3, 8.22, 3.75]])}${via([[2.3, 7.8, 4.17], [4.3, 7.8, 4.17]])}${via([[2.3, 7.8, 3.33], [4.3, 7.8, 3.33]])}${via([[3.3, 7.8, 4.17], [3.3, 7.8, 4.75]])}`));

  // ---------- El corte del cerro ----------
  const cima = ALTO.map((f, x) => [x, 12, f[12]]);
  s += cara([[0, 12, 0], ...cima, [7, 12, 0]], mez('#5a4e6c', '#c08d5c')) + cara([[0, 12, 2.5], ...cima.map(([x, y, z]) => [x, y, Math.max(2.05, z - 0.55)]).reverse().slice(1), [0, 12, 3.3]], mez('#66597a', '#d09f6c')) + trazo(via(cima), { c: mez('#a397c2', '#f7ddb0'), g: 1.8 });
  // El pozo de drenaje y el túnel, con su piso y su muro del fondo
  s += cara([[3.5, 12, 0], [4.4, 12, 0], [4.4, 12, -1.3], [3.5, 12, -1.3]], '#17131c') + cara([[3.5, 12, seco ? -0.95 : -0.12], [4.4, 12, seco ? -0.95 : -0.12], [4.4, 12, -1.3], [3.5, 12, -1.3]], AGUA, ' opacity=".9"');
  const muro = luz ? '#8d6644' : mez('#1d1927', '#3a2d28'); const piso = luz ? '#a37a50' : mez('#262133', '#4a3a30'); const faltaT = (d) => falta(d).replace(plano, '#9cc9f2'); // adentro está oscuro hasta que llega la luz
  s += `<defs><clipPath id="pr-tunel"><path d="${via([[T0, 12, 0], [T1, 12, 0], [T1, 12, TH], [T0 + 0.3, 12, TH], [T0, 12, TH - 0.35]])}Z${via([[T1, 12, 0], [T1, TY, 0], [T1, TY, TH], [T1, 12, TH]])}Z"/></clipPath></defs>`;
  let u = enIzq(T0, TY, 0, T1 - T0, TH + 1, muro) + cara([[T0, TY, 0], [T1, TY, 0], [T1, 12, 0], [T0, 12, 0]], piso) + enDer(T0, TY, 0, 12 - TY, TH + 0.6, luz ? '#6d4e34' : mez('#15121d', '#2a211e'));
  const lamparas = [1.4, 2.9, 4.4, 5.9];
  if (luz) u += lamparas.map((x) => cara([[x - 0.12, 11.85, TH - 0.2], [x + 0.12, 11.85, TH - 0.2], [x + 0.75, 11.4, 0], [x - 0.75, 11.4, 0]], LUZ, ' opacity=".22"') + disco(x, 11.4, 0, 0.62, '#ffe9a8', ' opacity=".45"')).join('');
  // 8. La bomba de drenaje saca el agua por la tubería del muro
  const saca = [[3.95, 11.9, -0.7], [3.95, 11.9, 0.1], [3.95, TY + 0.05, 0.1], [3.95, TY + 0.05, 1.05], [7.2, TY + 0.05, 1.05], [7.25, 9.6, 0.05], [7.9, 8.6, 0.05]];
  const tubo = (pts) => trazo(via(pts), { c: '#5f7486', g: 4 }) + trazo(via(pts), { c: AGUA, g: 2.2 }) + corre(via(pts), '#ffffff', 1.2, '3 5');
  u += pieza('m8', () => tubo(saca.slice(2, 5)), () => faltaT(via(saca.slice(2, 5))));
  // 7. La luz del túnel
  const linea = via([[T0 + 0.3, 11.85, TH - 0.1], [T1, 11.85, TH - 0.1]]);
  u += pieza('m7', () => trazo(linea, { c: '#e2e8f0', g: 1.6 }) + (red ? corre(linea, '#e8780c', 1.6, '2 6') : '') + lamparas.map((x) => { const [a, b] = xy(x, 11.85, TH - 0.22); return resplandor(a, b, 11, { o: 0.7 }) + forma(`M${a - 5.5} ${b - 4.4} l11 5.5 v3.4 l-11 -5.5 Z`, '#fffbe6', ' stroke="#d99a00" stroke-width=".8" stroke-linejoin="round"'); }).join('') + enIzq(6.2, TY + 0.02, 0.95, 0.6, 0.34, '#1f8a4c') + sobre('izq', 6.5, TY + 0.02, 1.12, trazo('M-3 0 H3 M1.4 -1.6 L3 0 L1.4 1.6', { c: '#fff', g: 1 })),
    () => faltaT(`${linea}${lamparas.map((x) => { const [a, b] = xy(x, 11.85, TH - 0.22); return `M${a - 5.5} ${b - 4.4} l11 5.5 v3.4 l-11 -5.5 Z`; }).join('')}`));
  // 4. La correa: adentro va pegada al piso y afuera sube hasta el acopio
  const [c0, c1, c2, cz] = [4.7, 7.3, 9.5, 1.85]; const [ya, yb] = [11.25, 11.6];
  const banda = (a, za, b, zb) => cara([[a, yb, za - 0.12], [b, yb, zb - 0.12], [b, yb, zb], [a, yb, za]], '#334155') + cara([[a, ya, za], [b, ya, zb], [b, yb, zb], [a, yb, za]], '#1b2430') + (produce ? corre(via([[a, 11.42, za + 0.05], [b, 11.42, zb + 0.05]]), '#e0a24e', 3.2, '3 5') : '');
  const pata = (x, z) => trazo(via([[x, yb, 0], [x, yb, z]]) + via([[x, ya, 0], [x, ya, z]]), { c: '#64748b', g: 1.8 }); const cordon = (a, za, b, zb) => trazo(via([[a, yb, za + 0.22], [b, yb, zb + 0.22]]), { c: '#ff4d3d', g: 1.2 });
  u += pieza('m4', () => [5, 5.9, 6.8].map((x) => pata(x, 0.4)).join('') + banda(c0, 0.45, c1, 0.45) + cordon(c0, 0.45, c1, 0.45), () => faltaT(via([[c0, ya, 0.45], [c1, ya, 0.45], [c1, yb, 0.45], [c0, yb, 0.45], [c0, ya, 0.45]])));
  // 2. El jumbo en el frente, con su cable de arrastre
  const arrastre = [[3.4, 11.75, 0.1], [4.8, 11.85, 0.03], [7, 11.8, 0.03]]; const afuera = [[6.9, 11.8, 0.03], [7.7, 11.1, 0.03], [8.1, 9.6, 0.03], [8.3, 7.2, 0.03], [8.6, 5.4, 0.03], [8.95, 4.4, 0.1]]; const oro = '#f2a900';
  u += pieza('m2', () => vivo(suave(arrastre)) + disco(2.5, 11.5, 0, 0.9, '#000000', ' opacity=".25"') + trazo(via([[2, 11.45, 0.6], [1.35, 11.45, 1.15]]), { c: '#7a5200', g: 5.4 }) + trazo(via([[2, 11.45, 0.6], [1.35, 11.45, 1.15]]), { c: oro, g: 3.4 }) + trazo(via([[1.75, 11.45, 1.18], [0.6, 11.45, 0.98]]), { c: '#64748b', g: 4 }) + trazo(via([[0.95, 11.45, 1.04], [0.52, 11.45, 0.96]]), { c: '#e2e8f0', g: 1.8 })
    + B(1.95, 11.2, 0.22, 1.65, 0.55, 0.42, oro) + B(2.55, 11.22, 0.64, 0.52, 0.5, 0.55, oro) + enIzq(2.62, 11.72, 0.76, 0.38, 0.34, '#dff1f8') + [2.25, 3.25].map((x) => sobre('izq', x, 11.77, 0.24, circ(0, 0, 4.6, { f: '#1f2933', b: '#0b1520', g: 1 }) + circ(0, 0, 1.8, { f: '#cbd5e1', b: 'none', g: 0 }))).join('') + resplandor(...xy(1.9, 11.7, 0.7), 5, { c: '#fff7c2', o: 0.9 }),
  () => faltaT(suave(arrastre)) + faltaT(`${via([[1.95, 11.75, 0.2], [3.6, 11.75, 0.2], [3.6, 11.75, 0.64], [3.07, 11.75, 0.64], [3.07, 11.75, 1.19], [2.55, 11.75, 1.19], [2.55, 11.75, 0.64], [1.95, 11.75, 0.64], [1.95, 11.75, 0.2]])}${via([[2, 11.45, 0.6], [1.35, 11.45, 1.15], [0.6, 11.45, 0.98]])}`));
  s += `<g clip-path="url(#pr-tunel)">${u}</g>`;
  s += pieza('m8', () => tubo(saca.slice(0, 2)) + circ(...xy(3.95, 12, -0.88), 5.2, { f: '#2f7fb8', b: '#fff', g: 1.2 }) + (([a, b]) => forma(`M${a - 2} ${b - 3} L${a + 3.2} ${b} L${a - 2} ${b + 3} Z`, '#fff'))(xy(3.95, 12, -0.88)), () => faltaT(via([[3.95, 12, -0.55], [3.95, 12, 0]])) + circ(...xy(3.95, 12, -0.88), 5.2, { f: 'none', b: '#d7ecfb', g: 1.2, d: '3 3' }));
  // El portal de hormigón
  const horm = [mez('#a19bc0', '#e4ddd0'), mez('#7c7699', '#c4bbab'), mez('#625c80', '#a1978a')];
  s += cara([[7, 10, 0], [8, 10, 0], [7, 10, 1.8]], horm[1]) + enDer(7, 10, 0, TY - 10, 2.7, horm[2]) + enDer(7, TY, TH, 12 - TY, 2.7 - TH, horm[2]) + cara([[6.8, 10, 2.7], [7, 10, 2.7], [7, 12, 2.7], [6.8, 12, 2.7]], horm[0]) + enIzq(6.8, 12, TH, 0.2, 2.7 - TH, horm[1]);

  // ---------- El patio ----------
  s += pieza('m2', () => vivo(suave(afuera)), () => falta(suave(afuera)));
  s += pieza('m8', () => disco(8.05, 8.35, 0.01, 0.62, mez('#54496d', '#b98f62')) + disco(8.05, 8.35, 0.02, 0.5, AGUA) + tubo(saca.slice(4)), () => falta(via(saca.slice(4))));
  // 1. La línea aérea, con sus postes, y la subestación móvil con su reja
  const madera = mez('#5d4a55', '#7d6147'); const poste = (x, y) => trazo(`${via([[x, y, 0], [x, y, 3.3]])}${via([[x, y - 0.35, 3], [x, y + 0.35, 3]])}`, { c: madera, g: 2.6 }); const aerea = `${cuelga([12.7, -1.1, 3.05], [11.5, 0.5, 3.05])}${cuelga([11.5, 0.5, 3.05], [11.2, 2.4, 3.05])}`; const baja = cuelga([11.2, 2.4, 3.05], [10.35, 3.6, 1.45], 6);
  pon(12, poste(11.5, 0.5)); pon(13.6, poste(11.2, 2.4) + trazo(aerea, { c: mez('#c3cbe6', '#1f2937'), g: 1.3 }) + corre(aerea, '#ffd35c', 1.5, '3 5'));
  const reja = (a, b) => trazo([0.3, 0.6].map((z) => via([[...a, z], [...b, z]])).join('') + [0, 0.25, 0.5, 0.75, 1].map((k) => { const x = a[0] + (b[0] - a[0]) * k; const y = a[1] + (b[1] - a[1]) * k; return via([[x, y, 0], [x, y, 0.72]]); }).join(''), { c: mez('#c9d3e6', '#8494a6'), g: 1.1 });
  pon(14.4, pieza('m1', () => cara([[8.5, 3], [11.1, 3], [11.1, 5.1], [8.5, 5.1]], mez('#7d7894', '#d5cdbf')) + sombra(8.9, 3.4, 1.8, 1.15) + B(8.85, 3.35, 0, 1.9, 1.25, 0.12, '#475569') + B(8.9, 3.4, 0.12, 1.15, 1.15, 1.1, '#e3e9ef') + B(10.05, 3.55, 0.12, 0.65, 0.85, 0.85, '#7fa08a') + [3.66, 3.86, 4.06, 4.26].map((y) => enDer(10.7, y, 0.2, 0.08, 0.7, '#4f6b5a')).join('') + [3.7, 4, 4.3].map((y) => trazo(via([[10.35, y, 0.97], [10.35, y, 1.3]]), { c: '#8d5524', g: 2 })).join('') + sobre('izq', 9.47, 4.55, 0.68, '<path d="M1.5 -8 L-4 1 H-.5 L-1.8 8 L4 -1.6 H.6 Z" fill="#ffb020" stroke="#8a4b00" stroke-width=".8" stroke-linejoin="round"/>')
    + trazo(baja, { c: mez('#c3cbe6', '#1f2937'), g: 1.4 }) + corre(baja, '#ffd35c', 1.5, '3 5') + reja([8.5, 5.1], [11.1, 5.1]) + reja([11.1, 5.1], [11.1, 3]),
  () => cajaF(8.9, 3.4, 0, 1.8, 1.15, 1.2) + falta(baja)));
  // 3. La resistencia del neutro y su tierra, en el corte del terreno
  const verde = via([[10.05, 6.2, 0.02], [12, 6.2, 0.02], [12, 6.2, -0.35]]) + via([[12, 5.6, -0.35], [12, 6.8, -0.35]]);
  pon(16, pieza('m3', () => trazo(verde, { c: '#1f8a3a', g: 2.6 }) + trazo(verde, { c: '#ffe14d', g: 2.2, dash: '3 5' }) + [5.6, 6.8].map((y) => trazo(via([[12, y, -0.25], [12, y, -1.5]]), { c: '#7a4a20', g: 4 }) + trazo(via([[12, y, -0.25], [12, y, -1.5]]), { c: '#e09a55', g: 2.4 })).join('') + sombra(9.45, 5.95, 0.65, 0.55) + B(9.45, 5.95, 0, 0.65, 0.55, 0.85, '#fff0c2') + sobre('izq', 9.77, 6.5, 0.44, trazo('M0 -5.6 v1.8 l-2.8 1.2 l5.6 2.4 l-5.6 2.4 l2.8 1.2 v2', { c: '#8a4b00', g: 1.3 })),
    () => cajaF(9.45, 5.95, 0, 0.65, 0.55, 0.85) + falta(verde) + falta([5.6, 6.8].map((y) => via([[12, y, -0.35], [12, y, -1.5]])).join(''))));
  // La parte de la correa que sube, con 5. su motor
  pon(21, pieza('m4', () => pata(8.3, 1) + pata(9.3, 1.65) + trazo(via([[8.3, yb, 0.1], [9.3, yb, 1.5]]), { c: '#64748b', g: 1.2 }) + banda(c1, 0.45, c2, cz) + cordon(c1, 0.45, c2, cz) + sobre('izq', c2, yb, cz - 0.06, circ(0, 0, 3, { f: '#94a3b8', b: '#334155', g: 1.1 })), () => falta(via([[c1, ya, 0.45], [c2, ya, cz], [c2, yb, cz], [c1, yb, 0.45]]))));
  pon(20.9, pieza('m5', () => trazo(via([[9.35, 10.95, 0], [9.35, 10.95, cz - 0.3]]), { c: '#64748b', g: 2 }) + B(9.1, 10.72, cz - 0.3, 0.5, 0.45, 0.44, '#2f7fb8') + [0.12, 0.24, 0.36].map((k) => trazo(via([[9.1 + k, 11.17, cz - 0.24], [9.1 + k, 11.17, cz + 0.08]]), { c: '#9cc9e6', g: 1 })).join(''), () => cajaF(9.1, 10.72, cz - 0.3, 0.5, 0.45, 0.44)));
  // 6. El seccionador con sus candados
  pon(17.2, pieza('m6', () => sombra(8.95, 7.6, 0.46, 0.28) + B(8.95, 7.6, 0, 0.46, 0.28, 1.2, '#f8fafc') + enIzq(9.04, 7.88, 0.86, 0.28, 0.16, '#d6453d') + (([a, b]) => trazo(`M${a - 2.4} ${b - 1} v-2 a2.4 2.4 0 0 1 4.8 0 v2`, { c: '#64748b', g: 1.4 }) + `<rect x="${a - 3.8}" y="${b - 1.4}" width="7.6" height="6" rx="1.2" fill="#d6453d" stroke="#fff" stroke-width=".9"/>`)(xy(9.18, 7.9, 0.5)), () => cajaF(8.95, 7.6, 0, 0.46, 0.28, 1.2)));
  // 10. La mina en producción: acopio, camión y su gente
  const min = [mez('#b98352', '#c98b52'), mez('#8f6038', '#9a6538')]; const camion = (x, y) => sombra(x, y, 1.5, 0.75) + B(x, y, 0.25, 1.5, 0.75, 0.25, '#b97d00') + B(x, y, 0.42, 1.05, 0.75, 0.42, oro) + (([a, b]) => forma(`M${r1(a - 13)} ${r1(b + 0.5)} Q${a} ${r1(b - 15)} ${r1(a + 13)} ${r1(b + 1)} Q${a} ${r1(b + 9)} ${r1(a - 13)} ${r1(b + 0.5)} Z`, min[0]))(xy(x + 0.52, y + 0.37, 0.84)) + B(x + 1.08, y + 0.05, 0.3, 0.42, 0.65, 0.72, '#ffc53d') + enIzq(x + 1.16, y + 0.7, 0.62, 0.26, 0.28, '#dff1f8') + enDer(x + 1.5, y + 0.15, 0.62, 0.45, 0.28, '#bfe0ee') + [x + 0.3, x + 1.2].map((k) => sobre('izq', k, y + 0.77, 0.22, circ(0, 0, 4.2, { f: '#1f2933', b: '#0b1520', g: 1 }) + circ(0, 0, 1.6, { f: '#cbd5e1', b: 'none', g: 0 }))).join('');
  pon(21.8, pieza('m10', () => monton(10.3, 11.4, 0.74, 1.05, min) + corre(`M${xy(9.62, 11.42, cz).join(' ')} Q${xy(10.1, 11.42, cz).join(' ')} ${xy(10.25, 11.42, 0.95).join(' ')}`, min[0], 3, '4 4'), () => { const [a, b] = xy(10.3, 11.4); return falta(`M${a - 16} ${b} Q${a - 6} ${b - 14} ${a} ${b - 17} Q${a + 6} ${b - 14} ${a + 16} ${b}`); }));
  pon(20, pieza('m10', () => camion(10.2, 8.9), () => cajaF(10.2, 8.9, 0, 1.5, 0.75, 0.9)));
  for (const q of [[8.75, 9.6, 19, '#e8590c'], [10.5, 7.5, 19, '#2f7fb8', '#c98f66'], [11.4, 10.9, 19, '#e8590c', '#c98f66']]) pon(q[0] + q[1], pieza('m10', () => persona(...q) + (([a, b]) => `<path d="M${a - 3.6} ${b - 16.6} a3.6 3.6 0 0 1 7.2 0 Z" fill="#ffd23f"/>`)(xy(q[0], q[1])), () => ''));
  return s + todo();
}
