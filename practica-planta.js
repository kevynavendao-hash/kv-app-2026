// Escena de la ruta Instrumentación: una planta de agua potable rural, en isométrico. La tierra parte seca y termina verde, con
// agua en el pueblo. Función pura que devuelve texto SVG. Es una ilustración: las medidas están en los niveles.
import { rect, circ, trazo, corre, texto, resplandor, en, forma, mezcla, AGUA } from './practica-dibujos.js';
import { r1, xy, via, cara, caja, enIzq, enDer, sobre, sombra, dosAguas, tonos, cilindro, disco, persona, cuelga, terreno, cielo, borde, obra } from './practica-iso.js';

// Alturas del cerro del segundo estanque: filas en x, columnas en y
const { suelo, relieve } = terreno([
  [1.6, 1.7, 1.2, 0.7, 0.3, 0], [2.4, 2.7, 1.9, 1, 0.4, 0], [3.1, 3.1, 2.5, 1.2, 0.4, 0], [3.1, 3.1, 2.4, 1, 0.2, 0], [2.4, 2.2, 1.3, 0.5, 0, 0], [1.3, 1, 0.5, 0.1, 0, 0], [0.5, 0.3, 0.1, 0, 0, 0],
]);
const B = (x, y, z, a, b, h, c) => caja(x, y, z, a, b, h, tonos(c));
const CASAS = [[7.5, 7.1, '#d9704a', '#a34a2c', '#7a3b2e'], [7.5, 8.8, '#e2b65a', '#b3873a', '#3f5d86'], [7.5, 10.4, '#5f9fc4', '#3d7496', '#8c4534'], [9.9, 6.3, '#cfe0d6', '#9db5a8', '#2f7a5f'], [9.9, 7.9, '#e8dcc6', '#bda98a', '#a3482f'], [9.9, 9.5, '#c9a0c4', '#956f92', '#5b4a7a']];

export function planta(si, avance, nuevo = '') {
  const t = Math.min(1, avance); const mez = (a, b) => mezcla(a, b, t); const claro = 0.35 + t * 0.65; // parte al amanecer
  const plano = t < 0.35 ? '#c3e0fb' : '#23527f'; const { falta, cajaF, pieza, pon, todo } = obra(si, nuevo, plano);
  const sube = si('i8'); const fin = si('i10'); const muro = (i, d) => [mez(mezcla(i, '#1b2744', 0.4), i), mez(mezcla(d, '#1b2744', 0.45), d)];
  const metal = [mez('#8794b0', '#e4eaf0'), mez('#6b7898', '#c2ccd6'), mez('#525e80', '#98a5b3')];
  // Tubería: gris si está vacía y con el agua corriendo cuando ya hay por dónde
  const tubo = (pts, con) => { const d = via(pts); return trazo(d, { c: mez('#3f4c6b', '#5f7486'), g: 6.6 }) + trazo(d, { c: con ? AGUA : mez('#8794b0', '#b9c7d2'), g: 4 }) + (con ? corre(d, '#ffffff', 1.4, '4 12') : ''); };
  // Señal de 4 a 20 mA: viaja del instrumento a la sala de control, o de la sala a la válvula
  const senal = (d) => trazo(d, { c: '#22304a', g: 2.2 }) + corre(d, '#ffd23f', 1.7, '4 12');

  let s = cielo('planta', 336, claro);
  // Terreno, con la napa abajo
  s += borde([[0, -2.6, mez('#5b5266', '#8d8378'), mez('#484055', '#6f665c')], [0, -2.15, mez('#2b6a9c', '#5cb3dd'), mez('#225580', '#3f93bd')], [0, -1.55, mez('#6b5355', '#a9784c'), mez('#543f47', '#8a5f3a')], [0, -0.55, mez('#80645a', '#c3935f'), mez('#654c4b', '#a1734a')], [0, -0.14, mez('#7d6f52', '#6fa548'), mez('#665a45', '#5c8c3b')]]);
  for (const [k, z, r] of [[4.4, -0.95, 2.4], [6.1, -1.2, 1.8], [8.2, -0.8, 2.6], [10.4, -1.15, 2]]) { const [a, b] = xy(k, 12, z); const [c, d] = xy(12, k - 2, z); s += circ(a, b, r, { f: mez('#8a6f68', '#c9a379'), b: 'none', g: 0 }) + circ(c, d, r, { f: mez('#6e5558', '#b08a62'), b: 'none', g: 0 }); }
  for (const [x, z] of [[3.4, -1.8], [5.4, -1.95], [7.6, -1.8], [9.8, -1.95]]) s += trazo(via([[x, 12, z], [x + 0.7, 12, z]]) + via([[12, x, z], [12, x + 0.7, z]]), { c: '#ffffff', g: 1 }).replace('/>', ' opacity=".5"/>');
  s += cara([[0, 0], [12, 0], [12, 12], [0, 12]], mez('#9c8a62', '#93c765')) + relieve((luz) => mezcla(mez('#4f4a5c', '#4d7c45'), mez('#b7a176', '#addb80'), luz));
  // El camino del pueblo y el huerto, que se pone verde con el agua
  s += cara([[8.75, 5.2], [9.65, 5.2], [9.65, 12], [8.75, 12]], mez('#8d7f68', '#d8c7a0'));
  for (let i = 0; i < 3; i++) s += trazo(via([[2.9, 11.15 + i * 0.32, 0.04], [6.9, 11.15 + i * 0.32, 0.04]]), { c: fin ? '#2f8a3f' : mez('#7a6a4a', '#8f9a4a'), g: 3.4, dash: '.1 6.4' });

  // Tuberías que ya estaban: del pozo al estanque elevado, y de ahí al pueblo
  const linea = [[1.7, 11.7, 0.15], [1.7, 10.4, 0.15], [5.9, 10.4, 0.15], [5.9, 6.7, 0.15]]; const red = [[5.9, 6.5, 0.15], [5.9, 5.3, 0.15], [9.2, 5.3, 0.15], [9.2, 11.4, 0.15]];
  s += tubo(linea, sube) + tubo(red, fin);
  // La canaleta de las señales, que pasa por detrás del estanque
  const troncal = [[4.6, 9.7, 0.05], [4.6, 3.9, 0.05], [8.2, 3.9, 0.05]]; const algo = si('i5') || si('i6') || si('i7');
  if (algo) s += senal(via([[si('i5') || si('i7') ? 2.1 : 3.5, 9.7, 0.05], ...troncal]));

  // ---------- El cerro y su estanque ----------
  const alto = 3.1; s += cilindro(2.6, 0.8, alto, 0.5, 0.75, metal) + disco(2.6, 0.8, alto + 0.78, 0.4, mez('#a3afc8', '#f6f9fb'));
  const postes = [[5, 1.5], [6.9, 2.3]].map(([x, y]) => [x, y, suelo(x, y)]); const subida = [[2.95, 0.95, alto + 0.55], ...postes.map(([x, y, z]) => [x, y, z + 1.7]), [8.2, 2.9, 1.6]].reduce((d, q, k, l) => (k ? d + cuelga(l[k - 1], q, 5) : ''), '');
  const palos = postes.map(([x, y, z]) => via([[x, y, z], [x, y, z + 1.8]])).join('');
  s += pieza('i4', () => trazo(palos, { c: '#6b4f35', g: 2 }) + senal(subida) + trazo(via([[2.6, 0.8, alto + 0.78], [2.6, 0.8, alto + 1.2]]), { c: '#64748b', g: 1.6 }) + resplandor(...xy(2.6, 0.8, alto + 1.3), 11, { c: '#ff7a59', o: 0.8 }) + circ(...xy(2.6, 0.8, alto + 1.3), 3, { f: '#ff5a36', b: '#fff', g: 1 }), () => falta(palos + subida));

  // ---------- La sala de control, sin techo ni muros de adelante ----------
  const [px, qx, py, qy, h] = [8.2, 11.4, 1.6, 4.4, 1.65]; const canto = mez('#a3afc8', '#ffffff'); const e = 0.16;
  s += sombra(px, py, qx - px, qy - py, 0.15) + cara([[px, py], [qx, py], [qx, qy], [px, qy]], mez('#5b6484', '#d9c7a4')) + enDer(px, py, 0, qy - py, h, mez('#6d7698', '#dbc9a6')) + enIzq(px, py, 0, qx - px, h, mez('#7f89ab', '#f3e8cf'))
    + cara([[px - e, py - e, h], [qx, py - e, h], [qx, py, h], [px, py, h], [px, qy, h], [px - e, qy, h]], canto) + enIzq(px - e, qy, 0, e, h, mez('#8d8296', '#eadfca')) + enDer(qx, py - e, 0, e, h, mez('#6b6079', '#c4b495'));
  s += pieza('i1', () => enDer(px, 2.25, 0.55, 1.55, 0.88, '#1f5f9e') + trazo(`${via([[px, 2.4, 0.75], [px, 2.95, 0.75], [px, 2.95, 1.1], [px, 3.6, 1.1]])}${via([[px, 2.95, 1.1], [px, 2.95, 1.28]])}`, { c: '#ffffff', g: 1.2 }) + [[2.95, 1.1], [3.4, 1.1], [2.6, 0.75]].map(([y, z]) => circ(...xy(px, y, z), 2.6, { f: '#1f5f9e', b: '#fff', g: 1 })).join(''), () => falta(via([[px, 2.25, 0.55], [px, 3.8, 0.55], [px, 3.8, 1.43], [px, 2.25, 1.43], [px, 2.25, 0.55]])));
  s += enIzq(8.75, py, 0.62, 1.7, 0.82, '#0d1f17') + pieza('i3', () => enIzq(8.82, py, 0.69, 0.4, 0.68, '#173a2b') + enIzq(8.82, py, 0.69, 0.4, 0.34, AGUA) + sobre('izq', 9.83, py, 1.06, texto(0, 2.6, '2,0 m', { s: 7.4, a: 'middle', b: true, c: '#9ff2b8' })), () => sobre('izq', 9.6, py, 1.06, texto(0, 3, '- - -', { s: 9, a: 'middle', c: '#5f8a74' })));
  // Una luz por cada señal que ya llega
  s += enIzq(10.6, py, 0.62, 0.6, 0.82, mez('#3d4766', '#e6ebf0')) + ['i2', 'i4', 'i5', 'i6', 'i7', 'i9'].map((id, k) => circ(...xy(10.76 + (k % 2) * 0.28, py, 1.28 - Math.floor(k / 2) * 0.25), 1.7, { f: si(id) ? '#2fd06f' : '#7b8794', b: 'none', g: 0 })).join('');
  s += B(8.7, 2.05, 0, 1.9, 0.6, 0.45, mez('#5a4d5e', '#a8733f')) + B(9.2, 2.2, 0.45, 0.6, 0.2, 0.06, '#334155');
  s += caja(px, qy - 0.1, 0, qx - px, 0.16, 0.16, [canto, mez('#8d8296', '#eadfca'), mez('#6b6079', '#c4b495')]) + caja(qx - 0.1, py, 0, 0.16, 1.9, 0.16, [canto, mez('#8d8296', '#eadfca'), mez('#6b6079', '#c4b495')]);

  // ---------- El pozo, cortado para ver el agua ----------
  const p7 = si('i7'); const nivel = p7 ? 20 : 30;
  s += sobre('izq', 1.7, 12, 0, `<rect x="-8" y="0" width="16" height="41" fill="#1c2c3c"/><rect x="-8" y="${nivel}" width="16" height="${41 - nivel}" fill="${AGUA}"/><path d="M-8 0 V41 H8 V0" fill="none" stroke="${mez('#8d8296', '#d5cfc4')}" stroke-width="2.2"/>${trazo('M3.6 0 V36', { c: '#8aa0b0', g: 3 })}`);
  s += pieza('i7', () => sobre('izq', 1.7, 12, 0, `${trazo('M-3 0 V16', { c: '#ffd23f', g: 1.3 })}<rect x="-6" y="15" width="6" height="8" rx="2.6" fill="#ffb020" stroke="#8a5200" stroke-width="1"/>`) + senal(via([[1.4, 11.9, 0.05], [1.4, 9.7, 0.05], [2.1, 9.7, 0.05]])), () => sobre('izq', 1.7, 12, 0, falta('M-3 0 V18 M-6 18 h6 v8 h-6 Z')));

  // ---------- Los equipos, de atrás hacia adelante ----------
  // 5. La bomba del pozo, con su sonda de temperatura
  const bomba = (x, y, on) => B(x - 0.5, y - 0.35, 0, 1.05, 0.7, 0.1, mez('#7f89ab', '#c9ced4')) + B(x - 0.38, y - 0.22, 0.1, 0.62, 0.44, 0.44, on ? '#2f7fb8' : mez('#5b6788', '#94a3b3')) + [0, 1, 2].map((k) => trazo(via([[x - 0.26 + k * 0.17, y + 0.22, 0.16], [x - 0.26 + k * 0.17, y + 0.22, 0.48]]), { c: on ? '#9cc9e6' : mez('#7c88ab', '#c2ccd6'), g: 1 })).join('') + B(x + 0.24, y - 0.16, 0.1, 0.22, 0.32, 0.34, on ? '#1f5c88' : mez('#4d5878', '#7b8794'));
  const [bx, by] = xy(2.3, 10.4, 0.55);
  pon(12.8, bomba(2.35, 10.4, si('i5')) + pieza('i5', () => senal(via([[2.3, 10.05, 0.3], [2.3, 9.7, 0.05]])) + `<rect x="${bx - 2.2}" y="${by - 17}" width="4.4" height="17" rx="2.2" fill="#fff" stroke="#475569" stroke-width="1.1"/>` + trazo(`M${bx} ${by - 11} V${by - 2}`, { c: '#e03131', g: 1.8 }) + circ(bx, by - 1, 3, { f: '#e03131', b: '#fff', g: 0.8 }), () => falta(`M${bx - 2.2} ${by} V${by - 15} h4.4 V${by} Z`)));
  // 6. El caudalímetro y el filtro
  pon(14.2, pieza('i6', () => B(3.68, 10.2, 0, 0.12, 0.42, 0.44, '#c2570c') + B(3.8, 10.24, 0.02, 0.3, 0.34, 0.38, '#f08c2e') + B(4.1, 10.2, 0, 0.12, 0.42, 0.44, '#c2570c') + (([a, b]) => trazo(`M${a} ${b} V${b - 8}`, { c: '#475569', g: 1.6 }) + circ(a, b - 11, 5, { f: '#f08c2e', b: '#7a3a06', g: 1.1 }) + `<rect x="${a - 2.8}" y="${b - 13}" width="5.6" height="3.6" rx=".8" fill="#0d1f17"/>`)(xy(3.95, 10.4, 0.4)) + senal(via([[3.95, 10.1, 0.05], [3.95, 9.7, 0.05]])), () => cajaF(3.68, 10.2, 0, 0.54, 0.42, 0.44)));
  pon(15.5, pieza('i6', () => cilindro(5.1, 10.4, 0, 0.46, 1.5, ['#cfe3f1', '#8fb8d8', '#5d8cb3']) + [0.45, 1.05].map((z) => (([a, b]) => trazo(`M${r1(a - 10.5)} ${b} A10.5 5.3 0 0 0 ${r1(a + 10.5)} ${b}`, { c: '#ffffff', g: 1.6 }))(xy(5.1, 10.4, z))).join(''), () => (([a, b]) => falta(`M${a - 10.5} ${b} V${b - 25} A10.5 5.3 0 0 1 ${a + 10.5} ${b - 25} V${b} A10.5 5.3 0 0 1 ${a - 10.5} ${b} M${a - 10.5} ${b - 25} A10.5 5.3 0 0 0 ${a + 10.5} ${b - 25}`))(xy(5.1, 10.4, 0))));
  // 8. La válvula de control: su orden sale de la sala
  const [vx, vy] = xy(5.9, 8.8, 0.15);
  pon(14.8, pieza('i8', () => senal(via([[4.75, 4.1, 0.05], [4.75, 8.8, 0.05], [5.6, 8.8, 0.3]])) + trazo(`M${vx} ${vy} V${vy - 13}`, { c: '#334155', g: 2.2 }) + sobre('der', 5.9, 8.8, 0.15, forma('M-9 -5.5 L9 5.5 V-5.5 L-9 5.5 Z', '#ffffff', ' stroke="#334155" stroke-width="1.5" stroke-linejoin="round"')) + forma(`M${vx - 8} ${vy - 12} a8 7 0 0 1 16 0 Z`, '#f08c2e', ' stroke="#334155" stroke-width="1.3" stroke-linejoin="round"'), () => sobre('der', 5.9, 8.8, 0.15, falta('M-9 -5.5 L9 5.5 V-5.5 L-9 5.5 Z')) + falta(`M${vx} ${vy} V${vy - 12} M${vx - 8} ${vy - 12} a8 7 0 0 1 16 0 Z`)));
  // El estanque elevado. 2. Su transmisor. 3. El nivel a la vista
  const [ex, ey, ez, er, eh] = [5.9, 6.6, 2.5, 1.02, 1.5]; const [ea, eb] = xy(ex, ey, ez); const eq = r1(er * 22.9); const et = r1(eb - eh * 17); const pata = mez('#56618a', '#8493a3');
  pon(13.4, disco(ex + 0.35, ey + 0.1, 0, 1.15, '#0b1f3a', ' opacity=".16"') + trazo([[-0.72, -0.72], [0.72, -0.72], [-0.72, 0.72], [0.72, 0.72]].map(([a, b]) => via([[ex + a * 1.15, ey + b * 1.15, 0], [ex + a, ey + b, ez]])).join(''), { c: pata, g: 3 }) + trazo(`${via([[ex - 0.8, ey + 0.8, 0.4], [ex + 0.75, ey + 0.75, 2.1]])}${via([[ex + 0.8, ey + 0.8, 0.4], [ex - 0.75, ey + 0.75, 2.1]])}${via([[ex + 0.8, ey + 0.8, 0.4], [ex + 0.75, ey - 0.75, 2.1]])}${via([[ex + 0.8, ey - 0.8, 0.4], [ex + 0.75, ey + 0.75, 2.1]])}`, { c: pata, g: 1.3 })
    + trazo(`M${ea - 3} ${r1(eb + 42)} V${eb}`, { c: mez('#3f4c6b', '#5f7486'), g: 5 }) + trazo(`M${ea - 3} ${r1(eb + 42)} V${eb}`, { c: sube ? AGUA : mez('#8794b0', '#b9c7d2'), g: 2.8 }) + (sube ? corre(`M${ea - 3} ${r1(eb + 42)} V${eb}`, '#ffffff', 1.3, '4 12') : '')
    + cilindro(ex, ey, ez, er, eh, [mez('#8794b0', '#f1f5f8'), mez('#77839f', '#dde5ec'), mez('#5b6788', '#b3c0cc')]) + forma(`M${r1(ea - eq - 2)} ${et} L${ea} ${et - 17} L${r1(ea + eq + 2)} ${et} A${eq + 2} ${r1(eq / 2 + 1)} 0 0 1 ${r1(ea - eq - 2)} ${et} Z`, mez('#5d739f', '#3f7fae')) + forma(`M${ea} ${et - 17} L${r1(ea + eq + 2)} ${et} A${eq + 2} ${r1(eq / 2 + 1)} 0 0 1 ${r1(ea + 6)} ${r1(et + eq / 2)} Z`, mez('#4a5c86', '#2c6690')) + texto(ea + 2.4, eb + 1, 'APR', { s: 9.8, a: 'middle', b: true, c: mez('#33406b', '#2c5b7d') }));
  pon(13.5, pieza('i3', () => rect(ea - 17, et + 9, 7, 24, { f: '#0f1b2a', b: '#ffffff', g: 1.1, r: 2 }) + rect(ea - 15.6, et + 20, 4.2, 11.6, { f: AGUA, b: 'none', g: 0, r: 1 }), () => falta(`M${ea - 17} ${et + 9} h7 v24 h-7 Z`)));
  const lazo = cuelga([ex + 0.95, ey - 0.35, ez + 0.2], [8.2, 4.4, 1.65], 9); const [tx, ty] = xy(ex + 0.95, ey - 0.35, ez + 0.2);
  pon(13.6, pieza('i2', () => senal(lazo) + circ(tx, ty, 5.4, { f: '#2f7fb8', b: '#fff', g: 1.3 }) + rect(tx - 2.8, ty - 2, 5.6, 3.8, { f: '#d6f2e0', b: 'none', g: 0, r: 0.8 }), () => falta(lazo) + circ(tx, ty, 5.4, { f: 'none', b: plano, g: 1.3, d: '3 3' })));
  // 9. La bomba de la red, con su manómetro
  const [mx, my] = xy(7.55, 5.3, 0.55); const alza = via([[7.55, 4.95, 0.1], [7.55, 4.15, 0.05], [8.2, 4.15, 0.05]]);
  pon(13, pieza('i9', () => senal(alza) + bomba(7.6, 5.3, true) + trazo(`M${mx} ${my} V${my - 7}`, { c: '#475569', g: 2 }) + circ(mx, my - 14, 7.6, { f: '#fff', b: '#334155', g: 1.5 }) + trazo(`M${mx - 4.4} ${my - 11} A5.4 5.4 0 0 1 ${mx + 4.4} ${my - 11}`, { c: '#1f8a4c', g: 1.4 }) + trazo(`M${mx} ${my - 13} l3 -4`, { c: '#d6453d', g: 1.6 }), () => cajaF(7.22, 5.08, 0.1, 0.84, 0.44, 0.44) + circ(mx, my - 14, 7.6, { f: 'none', b: plano, g: 1.3, d: '3 3' })));
  // 10. El pueblo con agua
  const vidrio = fin ? '#ffd35c' : mez('#1b2744', '#51708c');
  for (const [x, y, i, d, c] of CASAS) pon(x + y + 1, sombra(x, y, 1.1, 1) + dosAguas(x, y, 0, 1.1, 1, 0.68, 0.46, muro(i, d), [mez(mezcla(c, '#1b2744', 0.35), c), mez(mezcla(c, '#101a33', 0.6), mezcla(c, '#101a33', 0.25))]) + enIzq(x + 0.18, y + 1, 0.22, 0.28, 0.3, vidrio) + enIzq(x + 0.66, y + 1, 0.22, 0.28, 0.3, vidrio) + enDer(x + 1.1, y + 0.38, 0, 0.28, 0.48, mez('#1b2744', '#6b4630')));
  const [gx, gy] = xy(9.2, 11.3, 0);
  pon(20.6, pieza('i10', () => disco(9.2, 11.35, 0.02, 0.52, '#dbe4ea') + disco(9.2, 11.35, 0.02, 0.4, AGUA) + trazo(`M${gx} ${gy} V${gy - 13}`, { c: '#64748b', g: 3 }) + corre(`M${gx} ${gy - 13} Q${gx - 8} ${gy - 15} ${gx - 8} ${gy} M${gx} ${gy - 13} Q${gx + 8} ${gy - 15} ${gx + 8} ${gy + 1}`, AGUA, 1.9, '4 4'), () => falta(`M${gx - 10} ${gy} a10 5 0 0 0 20 0 a10 5 0 0 0 -20 0 M${gx} ${gy} V${gy - 13}`)));
  for (const q of [[8.95, 7.6, 19, '#d6453d'], [9.35, 8.9, 21, '#2e9e57', '#c98f66'], [8.5, 11.6, 17, '#7a4fa3'], [10.1, 11.4, 20, '#2f6fde', '#c98f66']]) pon(q[0] + q[1] + 0.3, pieza('i10', () => persona(...q), () => ''));
  // Álamos, que también reverdecen
  for (const [x, y, k] of [[0.8, 7.3, 0.9], [1.7, 6.7, 1], [2.6, 6.1, 1.05], [11.5, 5.6, 0.95], [11.6, 7.3, 1], [11.6, 11.2, 0.8]]) { const [a, b] = xy(x, y, 0); pon(x + y, en(a, b, k, `<ellipse cx="4" cy="1" rx="9" ry="3.6" fill="#0b1f3a" opacity=".15"/>${trazo('M0 0 V-9', { c: '#6b4b2f', g: 2.4 })}${forma('M0 -40 C7 -30 8 -14 5 -6 H-5 C-8 -14 -7 -30 0 -40 Z', mez('#5d5a50', '#3f8a46'))}${forma('M-1 -38 C-6 -28 -6 -14 -4 -7 H0 C-2 -16 -2 -28 -1 -38 Z', mez('#77705c', '#78bd5c'))}`)); }
  return s + todo();
}
