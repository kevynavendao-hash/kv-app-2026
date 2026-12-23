// Escenas del modo práctica: la casa, la planta de agua y la mina, que crecen con cada nivel terminado. Lo que falta se ve como en
// un plano, en línea punteada. Funciones puras que devuelven texto SVG. Son ilustraciones: las medidas están en los niveles.
import { rect, circ, linea, trazo, texto, resplandor, jumbo, minero, LUZ, AGUA, BIEN } from './practica-dibujos.js';

const n = (x) => Math.round(x * 10) / 10;
const PLANO = '#9cc9f2';
const forma = (d, f, mas = '') => `<path d="${d}" fill="${f}"${mas}/>`;
const falta = (d) => trazo(d, { c: PLANO, g: 1.4, dash: '4 4' });
const cuadroFalta = (x, y, w, h, r = 3) => rect(x, y, w, h, { f: 'none', b: PLANO, g: 1.4, d: '4 4', r });
const degradado = (id, paradas) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${paradas.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
// Color intermedio entre dos, con t de 0 a 1
export function mezcla(a, b, t) {
  const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}
const estrellas = (o = 1) => [[34, 22], [70, 44], [112, 18], [150, 34], [226, 16], [262, 40], [306, 20], [338, 52], [372, 28], [388, 74], [54, 78], [322, 84]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" opacity="${n(o * (i % 2 ? 0.6 : 0.9) * 10) / 10}"/>`).join('');
const persona = (x, y, h, c, piel = '#e8b58a') => `${rect(x - h * 0.17, y - h * 0.68, h * 0.34, h * 0.68, { f: c, b: 'none', g: 0, r: n(h * 0.13) })}${circ(x, y - h * 0.84, h * 0.16, { f: piel, b: 'none', g: 0 })}`;

// ============================== La casa ==============================
const X1 = 88; const X2 = 172; const X3 = 216; const X4 = 288; // muros
const P2 = 94; const E2 = 160; const P1 = 166; const SUELO = 232; // cielo y piso de cada planta
const LUZ_CASA = '#ffe0a0'; const OSCURO = '#1c2842'; const SILUETA = '#2f4066';

const cuarto = (x, y, w, h, luz) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${luz ? LUZ_CASA : OSCURO}"/>`;
const lampara = (x, y, luz, on) => (luz
  ? `${linea(x, y, x, y + 7, { c: '#6b4b1f', g: 1.6 })}${on ? resplandor(x, y + 12, 26, { o: 0.7 }) : ''}${circ(x, y + 12, 5, { f: '#fff3b8', b: '#d99a00', g: 1.2 })}`
  : `${falta(`M${x} ${y} V${y + 7}`)}${circ(x, y + 12, 5, { f: 'none', b: PLANO, g: 1.3, d: '3 3' })}`);
const mueble = (luz, f) => (luz ? f : SILUETA);

function casa(si) {
  const listo = si('v10');
  let s = `<defs>${degradado('pr-cielo-casa', [[0, '#101a33'], [0.5, '#33406b'], [0.78, '#a4607a'], [1, '#f0a36b']])}</defs><rect width="400" height="240" fill="url(#pr-cielo-casa)"/>${estrellas()}`;
  s += circ(356, 34, 11, { f: '#fdf3cf', b: 'none', g: 0 }) + circ(361, 31, 10, { f: '#1a2543', b: 'none', g: 0 });
  // Cerros, pasto y tierra
  s += forma('M0 206 L46 166 L88 190 L142 150 L206 188 L262 156 L322 190 L366 164 L400 184 V240 H0 Z', '#3a3f63') + forma('M0 222 C70 204 140 214 210 218 S340 204 400 214 V240 H0 Z', '#2a4338');
  s += `<rect y="${SUELO}" width="400" height="${300 - SUELO}" fill="#4b3626"/><rect y="${SUELO}" width="400" height="7" fill="#3f6b3c"/>`;
  for (const [x, y] of [[24, 262], [120, 284], [176, 264], [240, 288], [300, 284], [384, 272], [148, 292]]) s += circ(x, y, 2.4, { f: '#6d523b', b: 'none', g: 0 });

  // Poste de la calle, siempre está
  s += rect(17, 74, 7, 160, { f: '#7d6147', b: '#54402d', g: 1, r: 1 }) + rect(6, 84, 29, 4.5, { f: '#7d6147', b: '#54402d', g: 1, r: 1 }) + trazo('M0 80 L10 84 M0 92 L30 84', { c: '#0f172a', g: 1.4 });
  // Patio
  s += forma('M372 232 V188 h6 V232 Z', '#5b4632') + forma('M375 128 c-25 0 -33 25 -21 38 c-13 13 1 31 17 27 c16 7 34 -7 27 -25 c12 -15 -3 -40 -23 -40 Z', si('v9') ? '#4f8a48' : '#26463c');

  // Cuartos
  s += cuarto(X1, P2, X2 - X1, E2 - P2, si('v4')) + cuarto(X2, P2, X3 - X2, SUELO - P2, si('v5')) + cuarto(X3, P2, X4 - X3, E2 - P2, si('v7')) + cuarto(X1, P1, X2 - X1, SUELO - P1, si('v6')) + cuarto(X3, P1, X4 - X3, SUELO - P1, si('v8'));
  // Dormitorio
  const d = si('v4');
  s += rect(98, 134, 5, 26, { f: mueble(d, '#8a5a34'), b: 'none', g: 0, r: 2 }) + rect(102, 146, 50, 14, { f: mueble(d, '#f7f3ea'), b: 'none', g: 0, r: 3 }) + rect(118, 144, 35, 16, { f: mueble(d, '#3f7cac'), b: 'none', g: 0, r: 3 }) + rect(103, 141, 13, 7, { f: mueble(d, '#ffffff'), b: 'none', g: 0, r: 3 });
  s += lampara(136, P2, d, d);
  // Escalera
  const e = si('v5'); let pe = `M${X2 + 2} ${SUELO}`;
  for (let i = 0; i < 6; i++) pe += ` v${n(-(SUELO - 163) / 6)} h${n((X3 - X2 - 2) / 6)}`;
  s += forma(`${pe} V${SUELO} Z`, mueble(e, '#b98a58')) + trazo(`M${X2 + 5} 206 L${X3 - 1} 139`, { c: mueble(e, '#7a5230'), g: 2 }) + lampara(194, P2, e, e);
  // Baño
  const b = si('v7');
  s += forma('M224 142 h38 v9 c0 6 -4 9 -9 9 h-20 c-5 0 -9 -3 -9 -9 Z', mueble(b, '#ffffff')) + trazo('M226 142 V112 h9 v4', { c: mueble(b, '#8a98a8'), g: 2 }) + rect(268, 138, 16, 5, { f: mueble(b, '#ffffff'), b: 'none', g: 0, r: 2 }) + rect(274, 143, 4, 17, { f: mueble(b, '#dbe4ee'), b: 'none', g: 0, r: 1 }) + rect(270, 114, 12, 17, { f: mueble(b, '#cfe8f7'), b: 'none', g: 0, r: 2 });
  s += lampara(248, P2, b, b);
  // Living, con sus enchufes
  const l = si('v6');
  s += rect(112, 206, 25, 17, { f: l ? '#1b3552' : SILUETA, b: 'none', g: 0, r: 2 }) + (l ? rect(114, 208, 21, 13, { f: '#7fd0ff', b: 'none', g: 0, r: 1 }) : '') + rect(110, 224, 29, 8, { f: mueble(l, '#8a5a34'), b: 'none', g: 0, r: 1 });
  s += rect(143, 214, 26, 12, { f: mueble(l, '#c0563f'), b: 'none', g: 0, r: 4 }) + rect(141, 221, 30, 9, { f: mueble(l, '#a94533'), b: 'none', g: 0, r: 3 });
  s += l ? [[104, 222], [140, 200]].map(([x, y]) => rect(x - 4, y - 3, 8, 6, { f: '#fff', b: '#64748b', g: 0.8, r: 1.4 }) + circ(x - 1.8, y, 0.8, { f: '#111', b: 'none', g: 0 }) + circ(x + 1.8, y, 0.8, { f: '#111', b: 'none', g: 0 })).join('') : cuadroFalta(136, 197, 8, 6, 1) + cuadroFalta(100, 219, 8, 6, 1);
  // Cocina
  const c = si('v8');
  s += rect(221, 192, 15, 40, { f: mueble(c, '#eef2f6'), b: 'none', g: 0, r: 2 }) + (c ? linea(221, 206, 236, 206, { c: '#94a3b8', g: 1 }) : '') + rect(238, 210, 46, 22, { f: mueble(c, '#b98a58'), b: 'none', g: 0, r: 1 }) + rect(238, 207, 47, 4, { f: mueble(c, '#5b6875'), b: 'none', g: 0, r: 1 });
  s += rect(241, 214, 15, 14, { f: mueble(c, '#263445'), b: 'none', g: 0, r: 1 }) + (c ? rect(243, 217, 11, 7, { f: '#ff9d3c', b: 'none', g: 0, r: 1 }) : '') + rect(264, 197, 17, 10, { f: mueble(c, '#38485c'), b: 'none', g: 0, r: 1 });
  s += c ? lampara(252, P1, true, true) : lampara(252, P1, false, false);

  // Techo, losa y muros
  s += forma(`M70 ${P2 + 2} L188 38 L306 ${P2 + 2} L300 ${P2 + 6} H76 Z`, '#8c4534') + trazo(`M78 ${P2 - 1} L188 43 L298 ${P2 - 1}`, { c: '#b9614a', g: 2.4 }) + forma(`M112 ${P2 - 6} L188 55 L264 ${P2 - 6} Z`, '#2a3352');
  s += trazo(`M${X1} ${P2 + 4} V${SUELO} M${X4} ${P2 + 4} V${SUELO}`, { c: '#efe3cc', g: 5 }) + trazo(`M${X1} 163 H${X2} M${X3} 163 H${X4}`, { c: '#efe3cc', g: 5 }) + trazo(`M${X2} ${P2 + 5} V163 M${X3} ${P2 + 5} V${SUELO} M${X2} 163 V202`, { c: '#efe3cc', g: 3.4 }) + linea(X1 - 2, SUELO + 1, X4 + 2, SUELO + 1, { c: '#d7c7a8', g: 4 });

  // 1. Empalme
  s += si('v1')
    ? trazo('M24 86 C44 108 60 112 78 112', { c: '#0b1220', g: 2 }) + trazo('M78 110 V150', { c: '#b9c5d0', g: 3 }) + rect(68, 148, 18, 26, { f: '#e6ebf0', b: '#475569', g: 1.4, r: 2 }) + circ(77, 157, 5, { f: '#fff', b: '#475569', g: 1.2 }) + rect(73, 166, 8, 5, { f: BIEN, b: 'none', g: 0, r: 1 }) + trazo('M77 174 V198 H92', { c: '#b9c5d0', g: 3 })
    : falta('M24 86 C44 108 60 112 78 112 V148') + cuadroFalta(68, 148, 18, 26) + circ(77, 157, 5, { f: 'none', b: PLANO, g: 1.2, d: '3 3' });
  // 3. Tablero
  s += si('v3') ? rect(92, 188, 15, 22, { f: '#fff', b: '#475569', g: 1.4, r: 2 }) + [0, 1, 2].map((i) => rect(94.6 + i * 3.6, 194, 2.6, 7, { f: BIEN, b: 'none', g: 0, r: 0.6 })).join('') : cuadroFalta(92, 188, 15, 22, 2);
  // 2. Tierra
  s += si('v2')
    ? trazo('M99 212 V250 H62', { c: '#2e9d3a', g: 2.6 }) + rect(59.6, 242, 4.8, 44, { f: '#d08a4c', b: '#8d5524', g: 1, r: 1 }) + forma('M59.6 285 L62 293 L64.4 285 Z', '#d08a4c') + trazo('M46 262 c4 -4 4 -10 0 -14 M78 262 c-4 -4 -4 -10 0 -14', { c: '#6fd08a', g: 1.6 })
    : falta('M99 212 V250 H62 V290');
  // 9. Patio
  s += si('v9')
    ? trazo(`M${X4} 226 V262 H338 V214`, { c: '#e07a1f', g: 2.6 }) + rect(331, 200, 14, 17, { f: '#dbe4ee', b: '#475569', g: 1.4, r: 3 }) + circ(338, 208, 3.6, { f: '#fff', b: '#475569', g: 1 }) + rect(311, 176, 3, 56, { f: '#38485c', b: 'none', g: 0, r: 1 }) + resplandor(312.5, 172, 22, { o: 0.7 }) + circ(312.5, 172, 5.5, { f: '#fff3b8', b: '#d99a00', g: 1.2 })
      + trazo('M345 212 C352 226 356 214 360 220', { c: '#e07a1f', g: 1.8 }) + rect(356, 217, 25, 10, { f: '#d6453d', b: '#7f1d1d', g: 1, r: 4 }) + circ(360, 229, 4, { f: '#1f2933', b: '#94a3b8', g: 1.2 }) + circ(378, 229, 4, { f: '#1f2933', b: '#94a3b8', g: 1.2 }) + trazo('M380 218 L393 200', { c: '#475569', g: 2 })
    : falta(`M${X4} 226 V262 H338 V217`) + cuadroFalta(331, 200, 14, 17) + falta('M312.5 232 V178') + circ(312.5, 172, 5.5, { f: 'none', b: PLANO, g: 1.3, d: '3 3' });
  // 10. La familia ya vive en la casa
  s += rect(238, 48, 12, 24, { f: '#7a3b2e', b: '#5a291f', g: 1, r: 1 });
  s += listo
    ? circ(188, 76, 11, { f: BIEN, b: '#fff', g: 2 }) + trazo('M182.6 76 l4 4.4 l7 -8.4', { c: '#fff', g: 2.6 }) + trazo('M244 44 c-6 -6 5 -9 0 -15 c-5 -6 5 -9 1 -15', { c: '#e8eef3', g: 3.4 }) + persona(162, 160, 34, '#7a4fa3') + persona(207, 186, 24, '#e07a1f') + persona(262, 232, 38, '#2e9e57', '#c98f66') + persona(154, 232, 30, '#2f6fde') + persona(324, 232, 34, '#d6453d', '#c98f66')
    : circ(188, 76, 11, { f: 'none', b: PLANO, g: 1.4, d: '4 4' });
  return s;
}

// ============================== La planta de agua ==============================
function planta(si, avance) {
  const t = Math.min(1, avance); const mez = (a, b) => mezcla(a, b, t);
  const cielo = `pr-cielo-planta-${Math.round(t * 100)}`;
  let s = `<defs>${degradado(cielo, [[0, mez('#0f1a33', '#4f9bd6')], [0.55, mez('#2b3a63', '#b9def2')], [1, mez('#6a5f86', '#ffe3b5')]])}</defs><rect width="400" height="220" fill="url(#${cielo})"/>${t < 0.7 ? estrellas(1 - t) : ''}`;
  if (t >= 0.7) s += resplandor(60, 74, 30, { c: '#ffe7a3', o: 0.9 }) + circ(60, 74, 11, { f: '#ffd35c', b: 'none', g: 0 });
  // Cordillera
  s += forma('M0 150 L34 112 L58 132 L100 74 L134 116 L178 62 L222 112 L262 82 L304 120 L346 88 L400 128 V220 H0 Z', mez('#3a4a72', '#7e95b8'));
  s += [[100, 74, 15], [178, 62, 18], [262, 82, 12], [346, 88, 12], [34, 112, 8]].map(([x, y, q]) => forma(`M${x} ${y} l${q} ${n(q * 1.25)} l${n(-q * 0.5)} ${n(-q * 0.2)} l${n(-q * 0.45)} ${n(q * 0.35)} l${n(-q * 0.5)} ${n(-q * 0.4)} l${n(-q * 0.5)} ${n(q * 0.3)} Z`, mez('#9fb0d0', '#ffffff'))).join('');
  // Cerro del segundo estanque
  s += forma('M236 216 C276 168 306 128 342 118 C372 116 392 138 400 150 V216 Z', mez('#2a3d4c', '#6f9a5e')) + forma('M0 204 C60 196 120 200 200 202 S340 198 400 204 V222 H0 Z', mez('#25433a', '#5f9150'));
  s += `<rect y="214" width="400" height="86" fill="#57412d"/><rect y="214" width="400" height="6" fill="${mez('#335a38', '#5d8a3a')}"/>`;
  for (const [x, y] of [[86, 262], [130, 284], [206, 280], [262, 272], [350, 286], [386, 262], [172, 256]]) s += circ(x, y, 2.4, { f: '#765b41', b: 'none', g: 0 });

  const p = si('i7'); const agua10 = si('i10');
  // Pozo
  s += rect(12, 206, 32, 88, { f: '#1c2c3c', b: '#8b8f94', g: 2.4, r: 2 }) + `<rect x="13.4" y="${p ? 244 : 262}" width="29.2" height="${p ? 49 : 31}" fill="${AGUA}" opacity="0.85"/>` + trazo('M22 286 V200 H52', { c: '#8aa0b0', g: 5 });
  s += p ? trazo('M35 206 V236', { c: '#e0a800', g: 1.6 }) + rect(30, 235, 10, 13, { f: '#f2b705', b: '#8a6500', g: 1.2, r: 4 }) : falta('M35 206 V244') + cuadroFalta(30, 244, 10, 13, 4);
  // Tuberías y estanque elevado
  const tubo = (d2, con) => trazo(d2, { c: '#5f7486', g: 7 }) + trazo(d2, { c: con ? AGUA : '#b3c3cf', g: 4 });
  const sube = si('i8');
  s += trazo('M160 214 L166 126 M196 214 L190 126 M163 170 L193 170 M162 200 L191 140 M194 200 L165 140', { c: '#7b8794', g: 3 });
  s += tubo('M78 204 H142 V80 H170 V90', sube) + tubo('M178 126 V204 H208', agua10);
  s += rect(152, 86, 52, 42, { f: '#e6ebf0', b: '#5b6875', g: 2, r: 4 }) + forma('M148 87 L178 70 L208 87 Z', '#8a98a8') + texto(166, 111, 'APR', { s: 10.5, a: 'middle', b: true, c: '#3b5166' });
  // 5. Bomba con su temperatura
  s += si('i5')
    ? rect(52, 194, 26, 20, { f: '#2f7fb8', b: '#163b58', g: 1.6, r: 4 }) + [0, 1, 2].map((i) => linea(59 + i * 6, 197, 59 + i * 6, 211, { c: '#9cc9e6', g: 1.4 })).join('') + rect(62, 176, 5, 19, { f: '#fff', b: '#475569', g: 1.2, r: 2.5 }) + rect(63.4, 184, 2.2, 10, { f: '#d6453d', b: 'none', g: 0, r: 1 })
    : rect(52, 194, 26, 20, { f: '#50627a', b: '#38485c', g: 1.6, r: 4 }) + cuadroFalta(62, 175, 5, 18, 2.5);
  // 6. Caudalímetro y filtro
  s += si('i6')
    ? rect(84, 195, 15, 18, { f: '#e07a1f', b: '#7a3a06', g: 1.4, r: 2 }) + circ(91.5, 204, 4, { f: '#fff', b: '#7a3a06', g: 1 }) + rect(105, 172, 28, 42, { f: '#7fa9c9', b: '#2f5f86', g: 1.8, r: 9 }) + [0, 1, 2].map((i) => linea(110, 186 + i * 8, 128, 186 + i * 8, { c: '#dbe8ee', g: 2, d: '3 3' })).join('')
    : cuadroFalta(84, 195, 15, 18, 2) + cuadroFalta(105, 172, 28, 42, 9);
  // 8. Válvulas
  s += sube ? forma('M135 144 h14 l-14 14 h14 Z', '#fff', ' stroke="#475569" stroke-width="1.6" stroke-linejoin="round"') + linea(142, 151, 154, 151, { c: '#475569', g: 2 }) + forma('M154 144 a7 7 0 0 1 0 14 Z', '#e07a1f', ' stroke="#475569" stroke-width="1.6"') : falta('M135 144 h14 l-14 14 h14 Z M149 151 h12');
  // Caseta con el plano y la pantalla
  s += rect(224, 158, 72, 56, { f: mez('#2a3a58', '#f3ead8'), b: '#e8dcc6', g: 3, r: 1 }) + forma('M218 159 L260 140 L302 159 Z', '#8c4534');
  s += si('i1') ? rect(230, 170, 28, 21, { f: '#1f5f9e', b: '#fff', g: 1.4, r: 1 }) + trazo('M234 186 H246 V176 H254 M240 186 V180', { c: '#fff', g: 1.3 }) + circ(246, 176, 2.6, { f: '#1f5f9e', b: '#fff', g: 1.2 }) : cuadroFalta(230, 170, 28, 21, 1);
  s += rect(264, 170, 27, 21, { f: '#0d1f17', b: '#475569', g: 1.4, r: 2 }) + (si('i3') ? texto(277.5, 184.4, '2,0 m', { s: 9.5, a: 'middle', b: true, c: '#9ff2b8' }) : texto(277.5, 184, '- - -', { s: 9.5, a: 'middle', c: '#4b6b5a' })) + rect(226, 200, 68, 14, { f: '#6b5236', b: 'none', g: 0, r: 1 });
  // 2. Transmisor del estanque y su cable. 3. Visor de nivel
  s += si('i2') ? trazo('M205 122 H212 C220 122 214 148 226 150', { c: '#1b1b1b', g: 1.8 }) + circ(205, 122, 6, { f: '#2f7fb8', b: '#163b58', g: 1.4 }) + rect(202, 120, 6, 4, { f: '#d6f2e0', b: 'none', g: 0, r: 1 }) : falta('M205 122 H212 C220 122 214 148 226 150') + circ(205, 122, 6, { f: 'none', b: PLANO, g: 1.4, d: '3 3' });
  s += si('i3') ? rect(188, 91, 9, 33, { f: '#0f1b2a', b: '#475569', g: 1, r: 2 }) + rect(189.6, 106, 5.8, 16.4, { f: AGUA, b: 'none', g: 0, r: 1 }) : cuadroFalta(188, 91, 9, 33, 2);
  // 4. Línea hasta el estanque del cerro
  const cable = 'M262 141 Q284 142 300 128 Q318 128 334 100';
  s += rect(330, 96, 34, 24, { f: si('i4') ? '#e6ebf0' : '#5a6b80', b: '#5b6875', g: 1.8, r: 3 }) + forma('M327 97 L347 86 L367 97 Z', si('i4') ? '#8a98a8' : '#46566c');
  s += rect(299, 126, 3, 32, { f: '#7d6147', b: 'none', g: 0, r: 1 });
  s += si('i4') ? trazo(cable, { c: '#111827', g: 1.8 }) + resplandor(347, 83, 11, { c: '#ff7a59', o: 0.8 }) + circ(347, 83, 3.4, { f: '#ff5a36', b: '#fff', g: 1 }) : falta(cable);
  // 9. Bomba y presión de la red
  s += tubo('M208 204 V244 H372 V220', agua10);
  s += si('i9')
    ? circ(208, 206, 10, { f: '#2f7fb8', b: '#163b58', g: 1.6 }) + forma('M204 200 L214 206 L204 212 Z', '#fff') + linea(208, 196, 208, 188, { c: '#475569', g: 2.4 }) + circ(208, 180, 8.4, { f: '#fff', b: '#475569', g: 1.6 }) + linea(208, 180, 212, 175, { c: '#d6453d', g: 1.8 })
    : circ(208, 206, 10, { f: '#50627a', b: '#38485c', g: 1.6 }) + falta('M208 196 V188') + circ(208, 180, 8.4, { f: 'none', b: PLANO, g: 1.4, d: '3 3' });
  // 10. El pueblo
  const ventana = (x, y) => (agua10 ? resplandor(x + 3, y + 3.5, 9, { o: 0.6 }) : '') + rect(x, y, 6, 7, { f: agua10 ? LUZ : '#22304b', b: 'none', g: 0, r: 1 });
  const casita = (x, w, h, c, techo) => rect(x, 214 - h, w, h, { f: mez(mezcla(c, '#1c2842', 0.6), c), b: 'none', g: 0, r: 1 }) + forma(`M${x - 3} ${214 - h} L${x + w / 2} ${n(214 - h - w * 0.42)} L${x + w + 3} ${214 - h} Z`, techo) + ventana(x + 4, 214 - h + 6) + ventana(x + w - 10, 214 - h + 6);
  s += casita(312, 25, 24, '#f3d9b1', '#8c4534') + casita(341, 22, 20, '#cfe3ee', '#5b6875') + casita(377, 24, 27, '#f0c9b4', '#7a3b2e');
  s += agua10
    ? rect(368.4, 200, 4, 14, { f: '#475569', b: 'none', g: 0, r: 1 }) + trazo('M370 201 h-7 v3', { c: '#475569', g: 2.6 }) + trazo('M363 206 V213', { c: AGUA, g: 2.6 }) + persona(356, 214, 17, '#d6453d') + persona(305, 214, 20, '#2e9e57', '#c98f66')
    : falta('M370 214 V201 h-7 v3');
  return s;
}

// ============================== La mina ==============================
const espejo = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${-k} ${k})">${s}</g>`;
function mina(si, avance) {
  const t = Math.min(1, avance); const mez = (a, b) => mezcla(a, b, t);
  const cielo = `pr-cielo-mina-${Math.round(t * 100)}`; const produce = si('m10'); const luz = si('m7');
  let s = `<defs>${degradado(cielo, [[0, mez('#101a33', '#5aa6dc')], [0.6, mez('#2c3a62', '#c4e3f3')], [1, mez('#75608a', '#ffe0ae')]])}</defs><rect width="400" height="220" fill="url(#${cielo})"/>${t < 0.7 ? estrellas(1 - t) : ''}`;
  s += t < 0.7 ? circ(344, 38, 10, { f: '#fdf3cf', b: 'none', g: 0 }) + circ(349, 35, 9, { f: mez('#1a2543', '#5aa6dc'), b: 'none', g: 0 }) : resplandor(344, 44, 32, { c: '#ffe7a3', o: 0.9 }) + circ(344, 44, 12, { f: '#ffd35c', b: 'none', g: 0 });
  // Cordillera y el cerro, cortado para ver el túnel
  s += forma('M150 214 L196 128 L228 158 L268 104 L306 150 L340 122 L400 164 V216 H150 Z', mez('#38466c', '#8fa3bf')) + [[196, 128, 10], [268, 104, 15], [340, 122, 11]].map(([x, y, q]) => forma(`M${x} ${y} l${q} ${n(q * 1.25)} l${n(-q * 0.5)} ${n(-q * 0.2)} l${n(-q * 0.45)} ${n(q * 0.35)} l${n(-q * 0.5)} ${n(-q * 0.4)} l${n(-q * 0.5)} ${n(q * 0.3)} Z`, mez('#a3b2cf', '#ffffff'))).join('');
  s += forma('M0 300 V96 L30 78 L52 92 H132 L150 70 L176 104 L196 128 L214 166 V214 H400 V300 Z', mez('#5b4d42', '#a48a6d')) + forma('M0 96 L30 78 L52 92 H132 L150 70 L176 104 L196 128 L214 166', 'none', ` stroke="${mez('#7c6a5a', '#c5a985')}" stroke-width="2.4"`);
  s += `<rect x="212" y="213" width="188" height="6" fill="${mez('#7c6a5a', '#cbb084')}"/>`;
  for (const [x, y] of [[90, 262], [140, 284], [186, 256], [250, 272], [330, 288], [384, 262], [24, 122], [120, 128], [172, 146], [286, 250]]) s += forma(`M${x} ${y} l6 -4 l6 4 l-4 5 l-6 0 Z`, mez('#6d5c4e', '#b79c7c'));
  // Túnel con su pozo de drenaje
  s += forma('M8 214 V184 Q8 168 28 166 H214 V214 H58 V246 H22 V214 Z', luz ? '#5d4d3f' : '#1d1a1a') + trazo('M8 214 V184 Q8 168 28 166 H214', { c: '#2a231d', g: 2 });
  if (luz) s += [40, 92, 144, 188].map((x) => `<path d="M${x} 170 L${x - 20} 213 H${x + 20} Z" fill="${LUZ}" opacity="0.28"/>`).join('');
  s += luz
    ? linea(20, 168.5, 214, 168.5, { c: '#e2e8f0', g: 1.6 }) + [40, 92, 144, 188].map((x) => resplandor(x, 173, 11, { o: 0.9 }) + rect(x - 6, 170, 12, 4, { f: '#fff3b8', b: '#d99a00', g: 1, r: 2 })).join('') + rect(199, 184, 13, 7, { f: BIEN, b: '#fff', g: 1, r: 1.4 }) + trazo('M202 187.5 H209 M207 185.6 L209 187.5 L207 189.4', { c: '#fff', g: 1.2 })
    : falta('M20 168.5 H212') + [40, 92, 144, 188].map((x) => cuadroFalta(x - 6, 170, 12, 4, 2)).join('') + cuadroFalta(199, 184, 13, 7, 1.4);
  // 8. Bomba de drenaje y su tubería
  const seco = si('m8'); s += `<rect x="22" y="${seco ? 239 : 220}" width="36" height="${seco ? 7 : 26}" fill="${AGUA}" opacity="0.85"/>`;
  s += seco ? trazo('M46 230 V204 H20 V178 H222 V210', { c: '#5f7486', g: 5 }) + trazo('M46 230 V204 H20 V178 H222 V210', { c: AGUA, g: 2.6 }) + circ(46, 234, 8.4, { f: '#2f7fb8', b: '#163b58', g: 1.6 }) + forma('M42.6 229 L51 234 L42.6 239 Z', '#fff') : falta('M46 226 V204 H20 V178 H222 V210') + circ(46, 234, 8.4, { f: 'none', b: PLANO, g: 1.4, d: '3 3' });
  // 1. Red aérea y subestación
  s += rect(392, 118, 5, 97, { f: '#7d6147', b: '#54402d', g: 1, r: 1 }) + rect(383, 126, 17, 4, { f: '#7d6147', b: '#54402d', g: 1, r: 1 });
  const se = si('m1');
  s += se
    ? trazo('M386 130 C382 160 368 160 364 176', { c: '#0f172a', g: 1.6 }) + rect(344, 176, 30, 34, { f: '#dbe4ee', b: '#475569', g: 1.6, r: 2 }) + trazo('M361 181 l-7 11 h9 l-6 11', { c: '#d9480f', g: 2.4 }) + rect(339, 209, 40, 5, { f: '#475569', b: 'none', g: 0, r: 1.5 }) + [336, 350, 364, 378].map((x) => linea(x, 214, x, 192, { c: '#94a3b8', g: 1.6 })).join('') + [195, 201, 207].map((y) => linea(336, y, 378, y, { c: '#94a3b8', g: 0.9 })).join('')
    : falta('M386 130 C382 160 368 160 364 176') + cuadroFalta(344, 176, 30, 38, 2) + falta('M336 214 V192 H378 V214');
  // 3. Resistencia del neutro y su tierra
  s += si('m3') ? rect(381, 188, 10, 22, { f: '#fff6db', b: '#8a6500', g: 1.3, r: 1.5 }) + trazo('M386 191 v3 l-2.6 2 l5.2 3 l-5.2 3 l2.6 2 v4', { c: '#7a5200', g: 1.3 }) + trazo('M386 210 V228 M378 228 H394 M381 232 H391 M384 236 H388', { c: '#58c46a', g: 2.2 }) : cuadroFalta(381, 188, 10, 22, 1.5) + falta('M386 210 V228 M378 228 H394');
  // 2. Jumbo en el frente, con su cable de arrastre
  s += si('m2') ? trazo('M100 210 C146 220 190 211 232 217 S318 222 350 213', { c: '#e07a1f', g: 2.4 }) + espejo(104, 214, 0.46, jumbo(0, 0, { on: true })) : falta('M100 210 C146 220 190 211 232 217 S318 222 350 213') + falta('M104 208 H62 V192 H78 V182 H92 V192 H104 Z M62 196 L40 188 H18');
  // 4. Correa, y el mineral que cae
  const banda = 'M122 203 H204 L258 170';
  s += si('m4') ? [[140, 206], [172, 206], [200, 206], [228, 192]].map(([x, y]) => trazo(`M${x} ${y} V214`, { c: '#7b8794', g: 2.4 })).join('') + trazo(banda, { c: '#0b1520', g: 7 }) + trazo(banda, { c: '#334155', g: 3.6 }) + (produce ? trazo(banda, { c: '#ffd23f', g: 2, dash: '6 6' }).replace('/>', ' class="pr-corre"/>') : '') + [[122, 203], [258, 170]].map(([x, y]) => circ(x, y, 5, { f: '#94a3b8', b: '#334155', g: 1.4 })).join('') + linea(126, 197, 202, 197, { c: '#ff5a4d', g: 1.4 }) : falta(`${banda} M258 178 L206 211 H122`);
  s += linea(248, 180, 248, 214, { c: si('m4') ? '#7b8794' : '#46566c', g: 3 });
  // 5. Motor de la correa. 6. Seccionador con candado
  s += si('m5') ? rect(262, 160, 19, 13, { f: '#2f7fb8', b: '#163b58', g: 1.4, r: 2 }) + [266, 270, 274].map((x) => linea(x, 162, x, 171, { c: '#9cc9e6', g: 1.1 })).join('') : cuadroFalta(262, 160, 19, 13, 2);
  s += si('m6') ? rect(240, 184, 15, 20, { f: '#fdfefe', b: '#475569', g: 1.4, r: 2 }) + linea(243.5, 190, 251.5, 190, { c: '#d6453d', g: 3 }) + trazo('M245.4 197 v-1.6 a2.2 2.2 0 0 1 4.4 0 v1.6', { c: '#64748b', g: 1.2 }) + rect(244, 196.6, 7.2, 5.4, { f: '#d6453d', b: '#7d1f14', g: 0.8, r: 1 }) : cuadroFalta(240, 184, 15, 20, 2);
  // 9. Estanque de bencina en la explanada del cerro
  s += si('m9') ? rect(66, 72, 48, 20, { f: '#fdfefe', b: '#475569', g: 1.6, r: 9 }) + rect(70, 82, 40, 7, { f: '#f2c14e', b: 'none', g: 0, r: 3 }) + rect(88, 58, 4, 15, { f: '#cbd5e1', b: '#475569', g: 1, r: 1 }) + circ(90, 58, 13, { f: '#ff9f43', b: '#c2570c', g: 1, d: '3 3' }).replace('/>', ' fill-opacity="0.4"/>') + trazo('M120 92 V76', { c: '#475569', g: 2 }) + forma('M112 78 L120 64 L128 78 Z', '#ffd23f', ' stroke="#1f2933" stroke-width="1.4" stroke-linejoin="round"') + texto(120, 76.4, 'EX', { s: 7, a: 'middle', b: true }) : cuadroFalta(66, 72, 48, 20, 9) + falta('M90 72 V58') + falta('M112 78 L120 64 L128 78 Z');
  // 10. La mina en producción
  s += produce
    ? forma('M262 214 q8 -26 24 -29 q16 3 24 29 Z', '#b0713a', ' stroke="#6b4422" stroke-width="1.4"') + [[270, 180], [276, 186], [283, 178]].map(([x, y]) => circ(x, y, 1.8, { f: '#b0713a', b: 'none', g: 0 })).join('')
      + forma('M302 203 L306 190 H332 L329 203 Z', '#f2a900', ' stroke="#7a5200" stroke-width="1.4"') + forma('M308 190 q11 -10 22 0 Z', '#b0713a') + rect(329, 194, 9, 12, { f: '#f2a900', b: '#7a5200', g: 1.2, r: 1.4 }) + rect(332, 196, 5, 4.6, { f: '#dff1f8', b: 'none', g: 0, r: 0.8 }) + [309, 332].map((x) => circ(x, 208.4, 5.6, { f: '#263445', b: '#0b1520', g: 1.2 }) + circ(x, 208.4, 2, { f: '#cbd5e1', b: 'none', g: 0 })).join('') + minero(226, 214, { k: 0.42 }) + minero(156, 214, { k: 0.42, c: '#2f7fb8' })
    : falta('M262 214 q8 -26 24 -29 q16 3 24 29') + falta('M302 203 L306 190 H332 L329 203 Z M329 194 h9 v12') + circ(309, 208.4, 5.6, { f: 'none', b: PLANO, g: 1.2, d: '3 3' }) + circ(332, 208.4, 5.6, { f: 'none', b: PLANO, g: 1.2, d: '3 3' });
  return s;
}

// marcas: dónde va el número de cada nivel. focos: dónde queda lo que agrega y el radio del círculo que lo señala al terminar
export const ESCENAS = {
  casa: {
    h: 300, dibujo: casa, alt: 'Corte de una casa de dos pisos al atardecer, con su empalme, su puesta a tierra y su patio',
    marcas: { v1: [50, 144], v2: [34, 262], v3: [99, 176], v4: [104, 110], v5: [186, 126], v6: [152, 184], v7: [274, 110], v8: [276, 182], v9: [354, 190], v10: [188, 72] },
    focos: { v1: [77, 160, 22], v2: [62, 267, 30], v3: [99.5, 199, 19], v4: [136, 106, 18], v5: [194, 106, 18], v6: [140, 200, 14], v7: [253, 134, 31], v8: [252, 205, 31], v9: [338, 208, 20], v10: [188, 76, 20] },
  },
  planta: {
    h: 300, dibujo: planta, alt: 'Planta de agua potable rural al pie de la cordillera, con pozo, bomba, filtro, estanque elevado, caseta y pueblo',
    marcas: { i1: [244, 204], i2: [224, 112], i3: [278, 204], i4: [314, 108], i5: [64, 164], i6: [112, 160], i7: [28, 272], i8: [122, 126], i9: [232, 230], i10: [352, 178] },
    focos: { i1: [244, 180.5, 21], i2: [205, 122, 15], i3: [277.5, 180.5, 21], i4: [347, 101, 27], i5: [65, 195, 24], i6: [109, 194, 32], i7: [35, 240, 16], i8: [147, 151, 18], i9: [208, 193, 27], i10: [357, 194, 36] },
  },
  mina: {
    h: 300, dibujo: mina, alt: 'Mina de cobre al amanecer, con el cerro cortado para ver el túnel, su pozo de drenaje y el patio con la subestación',
    marcas: { m1: [358, 162], m2: [88, 234], m3: [384, 254], m4: [160, 234], m5: [272, 144], m6: [238, 236], m7: [118, 152], m8: [40, 262], m9: [76, 50], m10: [308, 238] },
    focos: { m1: [359, 194, 30], m2: [62, 196, 46], m3: [376, 208, 24], m4: [190, 192, 60], m5: [271, 166, 17], m6: [247, 194, 18], m7: [118, 174, 40], m8: [40, 232, 26], m9: [96, 76, 34], m10: [302, 194, 42] },
  },
};
// hechos: niveles terminados de la ruta; total: cuántos tiene
export function escena(id, hechos, total) {
  const e = ESCENAS[id]; const set = new Set(hechos);
  return { h: e.h, cuerpo: e.dibujo((x) => set.has(x), total ? set.size / total : 0), alt: `${e.alt}. ${set.size === total ? 'Está terminada.' : `Lleva ${set.size} de ${total} partes.`}` };
}
