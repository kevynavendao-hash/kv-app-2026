// Modo práctica, ruta Instrumentación, niveles 6 a 10: caudal, protección del pozo, válvulas, sintonía y puesta en marcha.
// Siguen a los de practica-instrumentacion-1.js, con la misma planta de agua potable rural.
import { punto, aprueba, redes, corrientes, colorCC, revisaOrden, simularPI, medirRespuesta, num, elegida } from './practica-motor.js';
import * as D from './practica-dibujos.js';
import { plano, COMPLETO, pasosMal } from './practica-instrumentacion-1.js';

const { texto, rect, circ, linea, trazo, corre, TINTA, GRIS } = D;

// ============================== 6. Caudal y presión diferencial ==============================
export const LUG6 = [
  { id: 'A', n: 'A. En la aspiración de la bomba', x: 92, y: 228 }, { id: 'B', n: 'B. En la subida vertical', x: 196, y: 134 }, { id: 'C', n: 'C. Pegado a la salida de la bomba', x: 168, y: 228 },
  { id: 'D', n: 'D. En el punto más alto', x: 262, y: 36 }, { id: 'E', n: 'E. En la bajada, antes de caer al estanque', x: 330, y: 84 },
];
// Dónde va la letra de cada lugar, al lado de la tubería
const letra6 = (l) => ({ A: [l.x, l.y - 24], B: [l.x - 26, l.y], C: [l.x, l.y - 24], D: [l.x, l.y + 26], E: [l.x + 26, l.y] })[l.id];
const medidor = (x, y, vertical) => (vertical ? rect(x - 17, y - 20, 34, 40, { f: '#e07a1f', b: '#7a3a06', g: 2, r: 4 }) : rect(x - 20, y - 17, 40, 34, { f: '#e07a1f', b: '#7a3a06', g: 2, r: 4 })) + circ(x, y, 9, { f: '#fff', b: '#7a3a06', g: 1.6 }) + texto(x, y + 4, 'F', { s: 11, a: 'middle', b: true });
function dibCaudal(r, { viva = false, hecho = false } = {}) {
  let s = D.fondoTecnico(282);
  s += D.canieria([[58, 228], [132, 228]], { w: 15, agua: true }) + D.canieria([[132, 228], [196, 228], [196, 36], [330, 36], [330, 134]], { w: 15, agua: true });
  // Aire en lo alto y chorro que cae
  s += [[246, 31], [258, 29], [272, 31], [284, 29]].map(([x, y]) => circ(x, y, 3, { f: '#fff', b: '#7fb2d9', g: 1 })).join('') + linea(330, 134, 330, 180, { c: D.AGUA, g: 6, d: '9 6' });
  s += D.estanque(12, 178, 50, 88, 0.7) + texto(37, 170, 'Copa', { s: 12, a: 'middle', b: true }) + D.estanque(284, 170, 92, 88, 0.55) + texto(388, 274, 'TK-101', { s: 12, a: 'end', b: true }) + D.bomba(132, 228, { r: 19, on: true }) + texto(132, 266, 'Bomba', { s: 12, a: 'middle', b: true });
  const l = LUG6.find((x) => x.id === r.fe);
  for (const q of LUG6) if (q !== l) s += D.marca(...letra6(q), q.id);
  if (l) s += medidor(l.x, l.y, ['B', 'E'].includes(l.id));
  const lee = l && { A: 9.1, B: 12, C: 13.6, D: 15.8, E: 4.3 }[l.id];
  if (viva && l && !hecho) {
    s += { // burbujas en la aspiración, remolinos después de la bomba, aire en lo alto y tubo a medio llenar en la bajada
      A: D.late([[70, 224], [78, 232], [112, 225], [118, 232], [66, 231]].map(([x, y]) => circ(x, y, 3.4, { f: '#fff', b: '#7fb2d9', g: 1 })).join('')),
      C: D.late(['M190 236 a7 7 0 1 1 6 -12', 'M196 206 a7 7 0 1 1 -6 -12'].map((d) => trazo(d, { c: '#fff', g: 2.4 })).join('')),
      D: D.late([[238, 32], [288, 32], [296, 30], [228, 30]].map(([x, y]) => circ(x, y, 4, { f: '#fff', b: '#7fb2d9', g: 1 })).join('')),
      E: rect(330, 46, 7, 18, { f: '#eef3f7', b: 'none', g: 0, r: 0 }) + rect(330, 104, 7, 30, { f: '#eef3f7', b: 'none', g: 0, r: 0 }),
    }[l.id] || '';
    s += D.luego(0.6, D.etiqueta(264, 160, `Cobra ${num(Math.abs(lee / 12 - 1) * 100, 0)} % ${lee > 12 ? 'más' : 'menos'}`, { f: D.MAL }));
  }
  s += D.pantalla(222, 88, 86, 34, l ? lee.toFixed(1).replace('.', ',') : '—', { u: l ? 'L/s' : '', s: 16, c: l && l.id !== 'B' ? '#ffb4a8' : '#9ff2b8' }) + texto(265, 138, 'Pasan 12 L/s', { s: 12, a: 'middle', c: GRIS });
  return { h: 282, cuerpo: s, alt: `Impulsión: copa, bomba, tubería que sube, pasa por un punto alto y baja al estanque. Caudalímetro ${l ? l.n.slice(3).toLowerCase() : 'sin ubicar'}.${hecho ? ' Mide bien.' : ''}` };
}
export const INICIO6 = { H: true, L: true, E: false };
// Estado del manifold después de una serie de maniobras: qué quedó abierto y si en algún momento se juntaron los dos lados
export function manifold6(pasos) {
  const v = { ...INICIO6 }; let paso = false; let atrapado = false;
  for (const p of pasos) { v[p] = !v[p]; if (v.H && v.L && v.E) paso = true; if (!v.H && !v.L && !v.E) atrapado = true; }
  return { v, paso, atrapado, cero: v.E && !(v.H && v.L), fuera: !v.H && !v.L && v.E };
}
function dibManifold(r, { viva = false } = {}) {
  const { v, paso } = manifold6(r); let s = D.fondoTecnico(270);
  s += D.canieria([[0, 226], [400, 226]], { w: 17, agua: true }) + D.cuerpo(150, 192, 100, 68, { f: '#7fa9c9', b: '#2f5f86', g: 2.4, r: 14 }) + [0, 1, 2, 3, 4].map((i) => linea(168 + i * 16, 200, 168 + i * 16, 252, { c: '#dbe8ee', g: 3, d: '4 4' })).join('') + texto(200, 184, 'Filtro', { s: 12.5, a: 'middle', b: true });
  const tubo = (d, con) => trazo(d, { c: '#5f7486', g: 9 }) + trazo(d, { c: con ? D.AGUA : '#dbe4ee', g: 5 });
  s += tubo('M104 218 V146', true) + tubo('M296 218 V146', true) + tubo('M104 118 V46 H150', v.H || v.E) + tubo('M296 118 V46 H250', v.L || v.E) + tubo('M104 98 H186', v.H || v.E) + tubo('M214 98 H296', v.L || v.E);
  // Con las tres abiertas el agua se salta el filtro. Al soltar el transmisor, sale a presión por el lado que quedó abierto
  if (v.H && v.L && v.E) s += corre('M104 218 V98 H296 V218', '#fff', 2.4);
  if (viva) for (const [on, x, l] of [[v.H, 150, -1], [v.L, 250, 1]]) if (on) s += [-26, -12, 4].map((dy) => corre(`M${x} 46 q${22 * l} ${dy} ${46 * l} ${dy + 26}`, D.AGUA, 3.4, '9 7')).join('');
  const llave = (x, y, on, vertical) => circ(x, y, 15, { f: on ? '#d6f2de' : '#f6d3cf', b: on ? D.BIEN : D.MAL, g: 2.4 }) + linea(x - (on === vertical ? 0 : 9), y - (on === vertical ? 9 : 0), x + (on === vertical ? 0 : 9), y + (on === vertical ? 9 : 0), { g: 4 });
  s += llave(104, 132, v.H, true) + texto(80, 128, 'H', { b: true, a: 'end' }) + texto(80, 143, 'alta', { s: 11.5, a: 'end', c: GRIS }) + llave(296, 132, v.L, true) + texto(320, 128, 'L', { b: true }) + texto(320, 143, 'baja', { s: 11.5, c: GRIS }) + llave(200, 98, v.E, false) + texto(200, 128, 'E', { b: true, a: 'middle' }) + texto(200, 142, 'igualadora', { s: 11.5, a: 'middle', c: GRIS });
  const dp = v.E ? 0 : v.H && v.L ? 35 : null;
  s += D.cuerpo(150, 10, 100, 62, { f: '#2f5f86', b: '#163b58', g: 2, r: 16 }) + D.pantalla(160, 20, 80, 30, dp === null ? '—' : num(dp), { u: 'kPa', s: 15 }) + texto(200, 66, 'PDT-107', { s: 11.5, a: 'middle', b: true, c: '#fff' });
  if (viva && !v.H && !v.L && !v.E) s += D.late(['M150 40 h-16', 'M150 52 l-14 8', 'M250 40 h16', 'M250 52 l14 8'].map((d) => trazo(d, { c: D.AGUA, g: 3.4 })).join(''));
  const pasa = paso ? (viva ? 'Al pueblo llegó agua sin filtrar' : 'Agua sin filtrar pasando por el manifold') : !viva ? '' : v.H || v.L ? 'El agua sale a presión' : !v.E ? 'Quedó presión atrapada' : '';
  if (pasa) s += D.etiqueta(200, 164, pasa, { f: D.MAL });
  return { h: 270, cuerpo: s, alt: `Transmisor de presión diferencial de un filtro con manifold de tres válvulas. Alta ${v.H ? 'abierta' : 'cerrada'}, baja ${v.L ? 'abierta' : 'cerrada'}, igualadora ${v.E ? 'abierta' : 'cerrada'}.` };
}
const I6 = {
  id: 'i6', titulo: 'Medir el caudal', sub: 'Caudalímetro y manifold', pieza: 'El caudalímetro y el filtro',
  orden: 'La planta va a cobrar por metro cúbico, así que la medida tiene que ser buena. Elige dónde va el caudalímetro electromagnético y después saca de servicio el transmisor del filtro.',
  datos: [['Caudalímetro', 'Electromagnético, FT-102'], ['Caudal real', '12 L/s'], ['Filtro', 'PDT-107 con manifold de 3 válvulas']],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Busca el mejor lugar', pide: 'Toca el caudalímetro y después una letra. La pantalla muestra lo que mediría ahí.', boton: 'Comparar con el caudal real', logro: 'El medidor marca 12 L/s, lo mismo que pasa por el tubo.',
      piezas: [{ id: 'fe', n: 'Caudalímetro' }], lugares: LUG6.map((l) => ({ ...l, x: letra6(l)[0], y: letra6(l)[1] })), dibujo: dibCaudal, solucion: { fe: 'B' },
      pistas: ['El tubo tiene que ir siempre lleno donde se mide.', 'El aire se junta arriba. En la bajada libre el tubo queda a medio llenar.', 'Antes del medidor hace falta un tramo recto, lejos de codos y bombas.'],
      revisar(r) {
        const pasa = { A: 'En la aspiración la bomba hace vacío: se forman burbujas y el revestimiento del medidor se puede despegar.', C: 'El agua sale de la bomba girando y con remolinos. La lectura salta y marca de más.', D: 'En el punto más alto se junta aire. El medidor cree que el tubo va lleno y marca de más.', E: 'En la bajada libre el tubo va a medio llenar. La lectura baja y sube sola.' }[r.fe];
        return [punto(r.fe === 'B', 'El caudalímetro mide con el tubo lleno y sin remolinos', pasa, 'Criterio: lo piden los manuales de los caudalímetros electromagnéticos. Tubo siempre lleno, mejor en una subida vertical, con unos 5 diámetros rectos antes y 2 después. El RIC no trata su montaje.')];
      },
    },
    {
      tipo: 'maniobrar', titulo: 'Saca el transmisor de servicio', pide: 'Hay que cambiar el PDT-107 sin detener el filtro. Toca cada válvula para abrirla o cerrarla, en el orden correcto.', boton: 'Desmontar el transmisor', logro: 'El transmisor salió sin botar agua y el filtro nunca se detuvo.',
      mandos: [{ id: 'H', n: 'Válvula alta (H)', x: 104, y: 132 }, { id: 'E', n: 'Igualadora (E)', x: 200, y: 98 }, { id: 'L', n: 'Válvula baja (L)', x: 296, y: 132 }], estado: (r) => manifold6(r).v, dibujo: dibManifold, solucion: ['H', 'E', 'L'],
      pistas: ['La igualadora une los dos lados del transmisor. Si H y L están abiertas a la vez, el agua se pasa por ahí.', 'Cierra un lado, iguala y cierra el otro.'],
      revisar(r) {
        const m = manifold6(r);
        return [
          punto(!m.paso, 'Los dos lados quedaron separados mientras el filtro trabajaba', 'Abriste la igualadora con H y L abiertas. El agua sin filtrar se fue por el manifold hacia el pueblo.', 'Criterio: la igualadora no se abre mientras las dos válvulas de bloqueo estén abiertas. El RIC no trata esta maniobra: es procedimiento de instrumentación.'),
          punto(!m.v.H && !m.v.L, 'El transmisor quedó aislado del proceso', `${!m.v.H ? 'La válvula baja' : !m.v.L ? 'La válvula alta' : 'Ninguna de las dos válvulas'} ${m.v.H && m.v.L ? 'está cerrada' : 'quedó abierta'}. Al soltar el transmisor el agua sale a presión.`, 'Criterio: antes de desmontar se cierran las dos válvulas de bloqueo y se comprueba que no quede presión.'),
          punto(m.v.E, 'Los dos lados quedaron a la misma presión', 'La igualadora quedó cerrada: hay presión atrapada en un lado de la celda.', 'Criterio: la igualadora queda abierta para que el transmisor marque cero antes de soltarlo.'),
          punto(m.paso || m.v.H || m.v.L || !m.v.E ? null : !m.atrapado, 'Los dos lados se igualaron antes de cerrar el segundo', 'Cerraste los dos lados antes de igualar. Por un momento quedó presión atrapada en la celda.', 'Criterio: es mejor cerrar un lado, igualar y recién entonces cerrar el otro.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['El caudalímetro electromagnético va donde el tubo esté siempre lleno, lejos de la aspiración, del punto más alto y de los codos.', 'Manifold de 3 válvulas: cerrar un lado, abrir la igualadora, cerrar el otro.', 'La igualadora abierta con las dos válvulas abiertas junta los dos lados del proceso.', 'Criterio: ISA-5.1-2024, 1.5.2. En un filtro la celda se llama PDT. La misma celda sobre una placa de orificio sería FT, y en un estanque, LT.', 'El RIC no trata el montaje de caudalímetros ni manifolds: mandan los manuales.'],
  enlaces: [['isa', 'Letras de los instrumentos (ISA 5.1)'], ['tuberias', 'Diámetros de tuberías']],
};

// ============================== 7. Protección del pozo ==============================
const H7 = [
  { id: 'alt', n: 'Altura de la boya', caja: [12, 146, 96, 104], ops: [{ id: 'baja', n: 'Bajo la aspiración', d: 'Avisa cuando ya no queda agua', y: 246 }, { id: 'alta', n: 'Sobre la aspiración', d: 'Avisa antes de quedarse sin agua', y: 186 }] },
  { id: 'con', n: 'Contacto de la boya', caja: [168, 44, 104, 76], ops: [{ id: 'na', n: 'Cierra cuando falta agua', d: 'Contacto NA con el pozo lleno', nc: false }, { id: 'nc', n: 'Abre cuando falta agua', d: 'Contacto cerrado mientras hay agua', nc: true }] },
  { id: 'log', n: 'Lógica en el PLC', caja: [168, 156, 104, 76], ops: [{ id: 'para1', n: 'Parar si llega señal', d: 'Entrada en 1: bomba detenida', para: 1 }, { id: 'para0', n: 'Parar si se pierde la señal', d: 'Entrada en 0: bomba detenida', para: 0 }] },
];
// ¿Parte la bomba? agua: hay agua en el pozo. cable: el cable de la boya está sano
export function bomba7({ con, log }, { agua, cable }) {
  const contacto = con === 'nc' ? agua : !agua; const entrada = cable && contacto ? 1 : 0;
  return { entrada, anda: log === 'para0' ? entrada === 1 : entrada === 0 };
}
function dibPozo(r, { viva = false } = {}) {
  const [alt, con, log] = H7.map((h) => elegida(h, r)); let s = D.fondoTecnico(290);
  // Al probar, el pozo se va secando mientras la bomba anda, hasta que la boya la detiene. Si solo falla con el cable cortado, se
  // muestra ese caso: nadie la detiene y queda en seco
  const [parte, sinAgua, sinCable] = viva ? [[true, true], [false, true], [false, false]].map(([agua, cable]) => bomba7(r, { agua, cable }).anda) : []; const SEG = 3.6;
  const cortado = parte && !sinAgua && sinCable; const sigue = sinAgua || cortado;
  const baja = parte ? (sigue ? 150 : alt.y - 104) : 0; const seca = baja > 138;
  s += rect(20, 60, 80, 220, { f: '#e8dcc5', b: '#7a6a4a', g: 2.4, r: 2 }) + `<svg x="24" y="118" width="72" height="158"><g class="pr-sube" style="--h:${-baja}px;animation-duration:${SEG}s"><rect y="${baja}" width="72" height="${158 + baja}" fill="${D.AGUA}" opacity="0.75"/></g></svg>` + texto(108, 76, 'Pozo', { b: true });
  const tubo = linea(84, 60, 84, 214, { c: '#9fb4c4', g: 8 }); s += tubo + (parte ? corre('M84 208 V62', D.AGUA, 4.5, '9 7') + D.luego(SEG, tubo) : '');
  s += rect(74, 208, 20, 46, { f: '#3b82a6', b: '#1f4457', g: 2, r: 4 }) + texto(108, 262, 'Aspiración', { s: 11.5 }) + linea(96, 258, 106, 258, { g: 1.4 });
  if (alt) s += trazo(`M40 60 V${alt.y - 24} L48 ${alt.y}`, { c: '#1b1b1b', g: 2.4 }) + `<ellipse cx="50" cy="${alt.y + 4}" rx="13" ry="9" fill="#e8590c" stroke="#7a2e06" stroke-width="2"/>`;
  if (viva) s += D.luego(parte ? SEG : 0, (seca ? D.chispa(84, 232, 1.2) : '') + D.etiqueta(60, 100, !parte ? 'No parte' : sigue ? 'En seco' : seca ? 'Tragó aire' : 'Se detuvo', { f: parte && !seca ? D.BIEN : D.MAL }));
  s += D.cuerpo(160, 14, 120, 224, { f: '#fbfcfd', g: 2.2, r: 12 }) + texto(220, 34, 'Tablero', { a: 'middle', b: true }) + trazo('M40 60 V34 Q40 26 48 26 H150 V82 H160', { c: '#1b1b1b', g: 2.4 });
  if (cortado) s += rect(92, 21, 16, 10, { f: '#eef4f8', b: 'none', g: 0, r: 0 }) + D.etiqueta(100, 17, 'Cortado', { f: D.MAL }) + trazo('M93 21 l5 5 l-5 5 M107 21 l-5 5 l5 5', { c: '#1b1b1b', g: 2 });
  if (alt && con?.nc && !viva) s += corre(`M48 ${alt.y} L40 ${alt.y - 24} V34 Q40 26 48 26 H150 V82 H160`, '#ffd35c', 1.8); // hay agua: la señal llega
  if (con) s += texto(220, 60, con.nc ? 'NC' : 'NA', { a: 'middle', b: true }) + linea(184, 92, 204, 92, { g: 2.4 }) + linea(236, 92, 256, 92, { g: 2.4 }) + linea(204, 92, con.nc ? 238 : 232, con.nc ? 92 : 76, { g: 3.4, c: con.nc ? D.BIEN : TINTA }) + texto(220, 112, 'con agua', { s: 11.5, a: 'middle', c: GRIS });
  if (log) s += texto(220, 178, 'Entrada en 0', { s: 12, a: 'middle', b: true }) + D.etiqueta(220, 202, log.para === 0 ? 'Bomba detenida' : 'Bomba andando', { f: log.para === 0 ? D.MAL : D.BIEN, s: 11 }) + texto(220, 224, 'sin señal', { s: 11.5, a: 'middle', c: GRIS });
  // Tres casos simulados
  [['Hay agua', { agua: true, cable: true }, true], ['Falta agua', { agua: false, cable: true }, false], ['Cable cortado', { agua: false, cable: false }, false]].forEach(([t, c, debe], i) => {
    const e = con && log ? bomba7({ con: con.id, log: log.id }, c) : null; const y = 36 + i * 76;
    s += D.cuerpo(292, y - 22, 100, 66, { f: '#fdfefe', g: 1.6, r: 10 }) + texto(342, y - 5, t, { s: 12, a: 'middle', b: true }) + D.bomba(312, y + 22, { r: 12, on: !!e?.anda }) + texto(334, y + 26, !e ? 'Elige' : e.anda ? 'Anda' : 'Parada', { s: 12, b: true, c: !e ? GRIS : e.anda === debe ? D.BIEN : D.MAL });
  });
  return { h: 290, cuerpo: s, alt: `Pozo con bomba y boya ${alt ? alt.n.toLowerCase() : 'sin elegir'}. Contacto: ${con ? con.n.toLowerCase() : 'sin elegir'}. Lógica: ${log ? log.n.toLowerCase() : 'sin elegir'}.` };
}
const B7 = {
  fp: { x: 52, y: 88, n: '+24', d: 'abajo', de: 'Más 24 volts' }, fm: { x: 108, y: 88, n: '0 V', d: 'abajo', de: 'Cero volts' },
  di: { x: 52, y: 214, n: 'I0', l: 'abajo', d: 'arriba', de: 'Entrada digital I0 del PLC' }, co: { x: 108, y: 214, n: 'COM', l: 'abajo', d: 'arriba', de: 'Común de las entradas del PLC' },
  bn: { x: 236, y: 118, n: 'BN', d: 'abajo', de: 'Hilo marrón del sensor' }, bk: { x: 288, y: 118, n: 'BK', d: 'abajo', de: 'Hilo negro del sensor' }, bu: { x: 340, y: 118, n: 'BU', d: 'abajo', de: 'Hilo azul del sensor' },
};
// Sensor PNP de 3 hilos con una entrada que necesita recibir +24 V
export function estadoPNP(cs, metal) {
  const red = redes(cs); const P = (x) => red.juntos(x, 'fp'); const Z = (x) => red.juntos(x, 'fm');
  if (P('fm')) return { corto: true };
  const invertido = P('bu') && Z('bn'); const alim = P('bn') && Z('bu'); const salida = red.juntos('bk', 'di'); const salidaCorto = alim && Z('bk'); const directa = P('di') && !salida;
  const da = alim && metal; // la salida del sensor entrega +24 V
  return { corto: false, invertido, alim, salida, salidaCorto, directa, comun: Z('co'), comunArriba: P('co'), led: da, entrada: (da && salida && Z('co') && !salidaCorto) || (P('di') && Z('co')) };
}
function dibPNP(r, { viva = false, mandos = {} } = {}) {
  const m = !!mandos.m; const e = viva ? estadoPNP(r, m) : {}; let s = D.fondoTecnico(290);
  s += D.cuerpo(16, 14, 168, 262, { f: '#fbfcfd', g: 2.2, r: 12 }) + texto(100, 34, 'Tablero', { a: 'middle', b: true }) + rect(28, 46, 104, 60, { f: '#eef2f6', b: '#475569', r: 8 }) + texto(140, 80, 'Fuente', { s: 12, c: GRIS });
  s += rect(28, 192, 104, 74, { f: '#eef2f6', b: '#475569', r: 8 }) + texto(80, 258, 'PLC', { s: 12, a: 'middle', b: true }) + circ(152, 214, 9, { f: e.entrada ? '#37c871' : '#dbe4ee', b: '#475569', g: 2 }) + texto(152, 238, 'I0', { s: 12, a: 'middle', b: true });
  // Sensor y válvula con su paleta metálica
  s += D.cuerpo(212, 56, 152, 80, { f: '#dfe7ee', b: '#475569', g: 2, r: 10 }) + texto(222, 74, 'Sensor PNP', { s: 12, b: true }) + circ(350, 70, 6, { f: e.led ? '#ffb703' : '#94a3b8', g: 1.4 }) + rect(364, 72, 14, 48, { f: '#2f5f86', b: '#163b58', r: 3 });
  s += D.canieria([[222, 246], [400, 246]], { w: 16, agua: m && viva }) + D.valvula(312, 246, { r: 16, abierta: m }) + trazo(m ? 'M312 222 V196 H388 V124' : 'M312 222 V196 H388 V176', { c: '#64748b', g: 5 }) + texto(312, 280, m ? 'Válvula abierta' : 'Válvula cerrada', { s: 12, a: 'middle', b: true });
  if (e.corto) s += D.chispa(80, 128, 1.7);
  return { h: 290, cuerpo: s, alt: `Fuente, entrada del PLC y sensor inductivo PNP de tres hilos con ${r.length} cables. Válvula ${m ? 'abierta' : 'cerrada'}. Entrada I0 ${e.entrada ? 'encendida' : 'apagada'}.` };
}
const I7 = {
  id: 'i7', titulo: 'Que no trabaje en seco', sub: 'Boya, sensor PNP y falla segura', pieza: 'La protección del pozo',
  orden: 'El verano pasado el pozo bajó, la bomba siguió andando en seco y se fundió. Arma la protección para que no vuelva a pasar, ni siquiera si se corta un cable.',
  datos: [['Instrumento', 'LSLL-105, boya de nivel muy bajo'], ['Sensor de la válvula', 'Inductivo PNP, 3 hilos'], ['Entrada del PLC', 'Se activa cuando recibe +24 V']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Arma la protección', pide: 'Toca cada recuadro y elige. A la derecha ves qué hace la bomba en tres casos.', boton: 'Probar los tres casos', logro: 'La bomba se detiene sola si falta el agua o si se corta el cable.', huecos: H7, dibujo: dibPozo, solucion: { alt: 'alta', con: 'nc', log: 'para0' },
      pistas: ['Un cable cortado se ve igual que un contacto abierto.', 'Si lo normal es que llegue señal, perderla ya es un aviso.'],
      revisar(r) {
        const casos = [{ agua: true, cable: true }, { agua: false, cable: true }, { agua: false, cable: false }].map((c) => bomba7(r, c).anda);
        const FS = 'Criterio: falla segura. Lo que protege trabaja con señal presente, y perderla detiene la bomba. El RIC no trata este enclavamiento.';
        return [
          punto(casos[0], 'Con agua la bomba anda', 'El pozo está lleno y la bomba no parte. El pueblo se queda sin agua sin que falte.', FS),
          punto(!casos[1], 'Sin agua la bomba se detiene', 'El pozo se seca y la bomba sigue andando. Sin agua que la enfríe se funde en minutos.', FS),
          punto(!casos[2], 'Con el cable cortado la bomba se detiene', 'Un ratón cortó el cable de la boya. El PLC cree que todo está bien y la bomba trabaja en seco.', FS),
          punto(r.alt === 'alta', 'La boya avisa antes de quedarse sin agua', 'La boya avisa cuando el nivel ya pasó la aspiración: la bomba alcanzó a tragar aire.', 'Criterio: el nivel muy bajo se pone sobre la aspiración, con el margen que pide el manual de la bomba.'),
        ];
      },
    },
    {
      tipo: 'cablear', titulo: 'Conecta el sensor PNP', pide: 'El sensor avisa si la válvula está abierta. Conéctalo a la fuente y a la entrada I0. Después mueve la válvula.', boton: 'Energizar', logro: 'El PLC sabe si la válvula está abierta. Muévela y mira la entrada I0.', mandos: [{ id: 'm', n: 'Válvula' }], mandos0: { m: true },
      bornes: B7, hilos: ['P', 'M', 'S'], dibujo: dibPNP,
      // Sin metal delante solo circula lo que gasta el sensor
      vivos: (r, m) => { const e = estadoPNP(r, !!m.m); return e.corto ? [] : corrientes(r, { fp: 24, fm: 0 }, [...(e.alim ? [['bn', 'bu', 2400]] : []), ['di', 'co', 4000]], e.led ? [['bn', 'bk']] : []); },
      solucion: [{ a: 'fp', b: 'bn', k: 'P' }, { a: 'fm', b: 'bu', k: 'M' }, { a: 'bk', b: 'di', k: 'S' }, { a: 'fm', b: 'co', k: 'M' }],
      pistas: ['BN es marrón, BU es azul y BK es negro. Dos son de alimentación y uno es la salida.', 'PNP entrega +24 V por la salida. Para que circule corriente, el común de la entrada va al otro lado de la fuente.'],
      revisar(r) {
        const con = estadoPNP(r, true); const sin = estadoPNP(r, false); const NORMA = 'Criterio: los colores salen de la norma de sensores de proximidad (IEC 60947-5-2). Marrón al +, azul al − y negro es la salida. El RIC no trata esta conexión.';
        const ps = [
          punto(!con.corto, 'El circuito está libre de cortos', '¡Chispazo! Uniste +24 V con 0 V.', 'Criterio: antes de energizar, mide que no haya continuidad entre +24 V y 0 V.'),
          punto(con.corto ? null : con.alim, 'El sensor tiene energía', con.invertido ? 'Marrón y azul quedaron al revés. El sensor no enciende.' : 'Al sensor le falta el marrón al +24 V o el azul al 0 V. Su luz no prende nunca.', NORMA),
          punto(con.corto ? null : !con.salidaCorto, 'La salida está libre de cortos', 'El negro quedó unido al 0 V. Apenas detecta metal, la salida pone 24 V contra el cero y se quema.', NORMA),
          punto(con.corto || !con.alim || con.salidaCorto ? null : con.salida, 'La salida llega a la entrada', con.directa ? 'La entrada I0 quedó unida al +24 V: está prendida siempre, haya metal o no.' : 'La luz del sensor prende, pero la entrada I0 no se entera.', NORMA),
          punto(con.corto ? null : con.comun, 'El común cierra el circuito', con.comunArriba ? 'El común quedó en +24 V y el sensor también entrega +24 V. No hay diferencia de tensión y la entrada no cambia nunca.' : 'El común de la entrada quedó suelto: la corriente no tiene por dónde volver.', 'Criterio: con salida PNP el común de las entradas va al 0 V. Con NPN va al +24 V.'),
          punto(con.corto || !con.alim || !con.comun || !con.salida || con.salidaCorto ? null : con.entrada && !sin.entrada, 'La entrada cambia con la válvula', 'La entrada quedó prendida siempre: le llegan los +24 V sin pasar por el sensor.', 'Criterio: la señal tiene que pasar por el sensor. Prueba siempre los dos estados.'),
        ];
        return aprueba(ps) ? [...ps, colorCC(r, [['fp', 'P'], ['fm', 'M'], ['di', 'S']])] : ps;
      },
    },
  ],
  aprendiste: ['Criterio: falla segura es que, si se corta un cable o se pierde la energía, la planta quede del lado seguro.', 'Criterio: la boya está cerrada mientras hay agua, y la bomba para cuando se pierde la señal.', 'Criterio: en un sensor PNP va el marrón al +24 V, el azul al 0 V y el negro a la entrada, con el común de la entrada al 0 V.', 'Si el circuito de control se conecta a la tierra de servicio, una falla a tierra no puede hacer partir el motor (RIC N°07, 5.6.4.5).'],
  enlaces: [['comandos/marcha-seco', 'Bomba de pozo con protección de marcha en seco'], ['plc', 'Sensores PNP y NPN al PLC']],
};

// ============================== 8. Válvulas ==============================
const FALLA8 = [{ id: 'FC', n: 'FC', d: 'Sin aire se cierra' }, { id: 'FO', n: 'FO', d: 'Sin aire se abre' }, { id: 'FL', n: 'FL', d: 'Sin aire se queda como estaba' }];
const H8 = [
  { id: 'lv', n: 'LV-101, entrada al estanque', caja: [204, 118, 80, 88], ops: FALLA8 },
  { id: 'fv', n: 'FV-108, recirculación de la bomba', caja: [62, 212, 80, 72], ops: FALLA8 },
  { id: 'xv', n: 'XV-109, cloro', caja: [112, 62, 78, 66], ops: FALLA8 },
];
// Válvulas abiertas cuando se corta el aire. Antes del corte entraba agua, la recirculación estaba cerrada y se dosificaba cloro.
export const sinAire = (r) => ({ lv: r.lv === 'FO' || r.lv === 'FL', fv: r.fv === 'FO', xv: r.xv === 'FO' || r.xv === 'FL' });
function dibValvulas(r, { viva = false } = {}) {
  const v = viva ? sinAire(r) : { lv: true, fv: false, xv: true }; let s = D.fondoTecnico(290);
  s += D.canieria([[36, 250], [36, 160], [100, 160]], { w: 13, agua: v.lv || v.fv }) + D.canieria([[100, 160], [100, 250], [36, 250]], { w: 11, agua: v.fv }) + D.canieria([[100, 160], [296, 160], [296, 40], [336, 40], [336, 62]], { w: 13, agua: v.lv }) + D.canieria([[150, 40], [150, 154]], { w: 7, c: '#d9e4a8' }) + (v.xv ? corre('M150 46 V152', '#7a8a1f', 3.4, '5 11') : '');
  s += D.estanque(300, 62, 76, 100, viva && v.lv ? 1.05 : 0.7, { sigue: viva && v.lv ? D.hacia(0.7, 1.05) : null }) + texto(338, 184, 'TK-101', { s: 12, a: 'middle', b: true }) + D.bomba(36, 206, { r: 17, on: true }) + texto(12, 274, 'Bomba', { s: 12, b: true }) + rect(128, 12, 44, 32, { f: '#eef5b8', b: '#7a8a1f', g: 2, r: 5 }) + texto(150, 33, 'Cloro', { s: 11.5, a: 'middle', b: true });
  s += D.valvula(244, 160, { r: 14, abierta: v.lv }) + D.valvula(100, 256, { r: 12, abierta: v.fv }) + D.valvula(150, 104, { r: 11, abierta: v.xv });
  for (const [id, x, y] of [['lv', 244, 192], ['fv', 128, 262], ['xv', 184, 110]]) if (r[id]) s += D.etiqueta(x, y, r[id]);
  s += rect(238, 222, 152, 56, { f: '#fdfefe', b: '#475569', r: 10 }) + texto(314, 242, 'Aire de instrumentos', { s: 12, a: 'middle', b: true }) + texto(314, 264, viva ? '0 bar' : '6 bar', { s: 17, a: 'middle', b: true, c: viva ? D.MAL : D.BIEN });
  if (viva && !v.lv && !v.fv) s += D.chispa(36, 206, 1.5);
  if (viva && v.lv) s += D.luego(1.5, D.etiqueta(338, 28, 'Rebalsa', { f: D.MAL })); if (viva && v.xv) s += D.etiqueta(148, 144, 'Sigue el cloro', { f: D.MAL });
  return { h: 290, cuerpo: s, alt: `Planta con tres válvulas neumáticas y ${viva ? 'sin aire' : 'aire a 6 bar'}. LV-101: ${r.lv || 'sin elegir'}. FV-108: ${r.fv || 'sin elegir'}. XV-109: ${r.xv || 'sin elegir'}.` };
}
// Nivel de un estanque en 40 min, en %, con un controlador PI. entrada: la válvula regula lo que entra; si no, lo que sale
const GOLPE8 = 8; // min en que el pueblo gasta más, o llega más agua
export function nivel8(entrada, accion) {
  const sp = 60; let h = 60; let integral = 50; const pts = [];
  for (let i = 0; i <= 400; i++) {
    const t = i / 10; const e = accion === 'inversa' ? sp - h : h - sp; const libre = 3 * e + integral; const u = Math.min(100, Math.max(0, libre));
    if (libre === u) integral += e * 0.4 * 0.1;
    const otro = t >= GOLPE8 ? 70 : 50; h = Math.min(100, Math.max(0, h + (entrada ? u - otro : otro - u) * 0.1 * 0.1)); pts.push([t, h]);
  }
  return pts;
}
// Antes de probar se ve solo hasta el cambio. Al dejarlo en automático, el estanque y la curva avanzan juntos
function dibAccion(r, { viva = false } = {}) {
  let s = D.fondoTecnico(300); const SEG = 6;
  [[true, r.ent, 'la entrada', 'A los 8 min el pueblo gasta más', 14], [false, r.sal, 'la salida', 'A los 8 min llega más agua', 158]].forEach(([entrada, acc, donde, q, y]) => {
    const todo = nivel8(entrada, acc).filter((_, i) => i % 4 === 0); const pts = viva ? todo : todo.filter(([t]) => t <= GOLPE8); const fin = pts.at(-1)[1]; const ok = Math.abs(fin - 60) < 4; const c = ok ? '#6ee7a0' : '#ff8a80';
    const tope = (SEG / 40) * (todo.find(([, h]) => h <= 0 || h >= 100)?.[0] ?? 40);
    s += D.cuerpo(8, y - 6, 116, 134, { f: '#fdfefe', g: 1.8, r: 10 }) + texto(66, y + 10, 'Válvula', { s: 12, a: 'middle', b: true }) + texto(66, y + 24, `en ${donde}`, { s: 12, a: 'middle', b: true });
    const llega = (agua) => D.canieria([[12, y + 54], [66, y + 54], [66, y + 66]], { w: 6, agua }) + (entrada ? D.valvula(34, y + 54, { r: 8, abierta: agua }) : ''); const sale = (agua) => D.canieria([[66, y + 106], [66, y + 116], [120, y + 116]], { w: 6, agua }) + (entrada ? '' : D.valvula(98, y + 116, { r: 8, abierta: agua }));
    // Con la acción al revés, el controlador cierra justo la válvula que tenía que abrir. Vacío, el estanque ya no entrega
    s += llega(true) + sale(true) + (ok ? '' : D.luego(tope, (entrada ? llega(false) : '') + sale(false)));
    s += D.estanque(42, y + 66, 48, 40, fin >= 99 ? 1.05 : fin / 100, viva ? { sigue: pts.map(([, h]) => h / 100), seg: SEG } : {});
    const G = { x: 166, y: y + 10, w: 222, h: 92 };
    s += D.grafico({ ...G, x0: 0, x1: 40, y0: 0, y1: 100, series: [{ pts: [[0, 60], [40, 60]], c: '#ffd35c', g: 1.6, d: '6 5' }, { pts, c, g: 2.8 }], marcasY: [[0, '0'], [60, '60'], [100, '100']], marcasX: [[8, '8'], [20, '20 min'], [35, '35']], traza: viva ? SEG : 0 }) + texto(168, y + 4, `Nivel, % · ${q}`, { s: 11.5, c: GRIS });
    const aviso = !viva ? '' : ok ? 'Vuelve a 60 %' : fin > 60 ? 'Rebalsa' : 'Se vacía';
    if (aviso) s += D.luego(ok ? SEG : tope, texto(382, G.y + (ok ? 26 : fin > 60 ? 20 : 82), aviso, { s: 13, a: 'end', b: true, c }));
  });
  const queda = (entrada, acc) => { const f = nivel8(entrada, acc).at(-1)[1]; return f <= 0 ? 'el estanque se vacía' : f >= 100 ? 'el estanque rebalsa' : 'el nivel vuelve a 60 %'; };
  return { h: 300, cuerpo: s, alt: `Dos estanques a 60 %, uno con la válvula en la entrada y acción ${r.ent}, y otro con la válvula en la salida y acción ${r.sal}. ${viva ? `En automático, en el primero ${queda(true, r.ent)} y en el segundo ${queda(false, r.sal)}.` : 'Falta dejarlos en automático.'}` };
}
const I8 = {
  id: 'i8', titulo: 'Si se corta el aire', sub: 'Posición de falla y acción del controlador', pieza: 'Las válvulas',
  orden: 'Las válvulas de la planta se mueven con aire. Un día el compresor va a fallar, y en ese momento cada válvula tiene que irse sola a la posición que haga menos daño.',
  datos: [['Estanque lleno', 'Alcanza para 6 horas'], ['Si rebalsa', 'El agua socava la base del estanque'], ['Bomba', 'Necesita un paso mínimo de agua'], ['Cloro', 'Se dosifica según el caudal']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Elige la posición de falla', pide: 'Toca cada válvula y elige qué hace cuando se queda sin aire.', boton: 'Cortar el aire', logro: 'Se cortó el aire y la planta quedó segura.', huecos: H8, dibujo: dibValvulas, solucion: { lv: 'FC', fv: 'FO', xv: 'FC' },
      pistas: ['Pregúntate qué es peor en cada caso: que se quede abierta o que se quede cerrada.', 'Si la entrada al estanque se cierra, la bomba necesita otro camino.'],
      revisar(r) {
        const v = sinAire(r);
        return [
          punto(!v.lv, 'El agua queda dentro del estanque', `${r.lv === 'FL' ? 'La válvula se quedó abierta como estaba' : 'La válvula se abrió entera'} y la bomba sigue andando. El estanque rebalsa y el agua socava la base.`, 'Criterio: la posición de falla se elige por el daño que evita. Aquí un rebalse daña más que 6 horas sin llenar. El RIC no la define.'),
          punto(v.lv || v.fv, 'La bomba tiene por dónde mover agua', 'La bomba quedó empujando contra una tubería cerrada. El agua se calienta adentro y se daña el sello.', 'Criterio: una bomba centrífuga necesita un paso mínimo de agua. Su valor sale del manual.'),
          punto(r.fv === 'FO' || (v.lv ? false : null), 'La recirculación abre sola', 'Hoy no pasó nada, pero la recirculación quedó cerrada: el día que se cierre LV-101 la bomba no tiene salida.', 'Criterio: la recirculación falla abierta para cuidar la bomba, aunque ese día no haga falta.'),
          punto(!v.xv, 'El cloro se corta', v.lv ? 'La válvula del cloro quedó abierta y sin control. La dosis ya no sigue al caudal.' : 'El cloro sigue cayendo sin agua que lo diluya. La primera casa recibe una dosis peligrosa.', 'Criterio: la dosificación de un químico falla cerrada, para que no se acumule donde no pasa agua.'),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Elige la acción', pide: 'Las dos válvulas abren cuando sube la señal. Elige hacia dónde corrige el controlador en cada estanque y déjalos en automático.', boton: 'Dejar en automático', logro: 'Los dos niveles vuelven solos a su valor.',
      controles: [{ id: 'ent', n: 'Válvula en la entrada', t: 'lista', ops: [['directa', 'Directa'], ['inversa', 'Inversa']] }, { id: 'sal', n: 'Válvula en la salida', t: 'lista', ops: [['directa', 'Directa'], ['inversa', 'Inversa']] }], inicial: { ent: 'directa', sal: 'inversa' }, dibujo: dibAccion, solucion: { ent: 'inversa', sal: 'directa' },
      pistas: ['Directa: si sube el nivel, sube la salida. Inversa: si sube el nivel, baja la salida.', 'Si el nivel sube, ¿conviene abrir o cerrar esa válvula?'],
      revisar: (r) => [
        punto(r.ent === 'inversa', 'Con la válvula en la entrada, el nivel vuelve solo', 'El nivel bajó y el controlador cerró más la entrada. El estanque se vacía con el lazo en automático.', 'Criterio: nivel alto pide menos agua, así que la salida baja cuando la medida sube. Eso es acción inversa. El RIC no trata los controladores.'),
        punto(r.sal === 'directa', 'Con la válvula en la salida, el nivel vuelve solo', 'El nivel subió y el controlador cerró más el desagüe. El estanque se llena hasta rebalsar.', 'Criterio: nivel alto pide sacar más agua, así que la salida sube con la medida. Eso es acción directa.'),
      ],
    },
  ],
  aprendiste: ['Criterio: ISA-5.1-2024, tabla 14. Sin aire o sin energía, FO se abre, FC se cierra y FL se queda donde estaba. Se elige por el daño que evita.', 'Criterio: ISA-5.4-1991, 7.5. Acción directa (DIR): la salida sube con la medida. Inversa (REV): baja cuando la medida sube. Se anota en la hoja del lazo.', 'Criterio: ISA-5.1-2024, tabla 1. XV es una válvula de todo o nada. LV y FV regulan el nivel y el caudal.', 'La acción depende de dónde está la válvula y de su posición de falla: si cambias la válvula de FC a FO, la acción se invierte.', 'El RIC no trata válvulas de control ni controladores: es criterio de instrumentación.'],
  enlaces: [['neumatica', 'Neumática e hidráulica'], ['isa', 'Letras de los instrumentos (ISA 5.1)']],
};

// ============================== 9. Sintonía ==============================
export const PROC9 = { K: 0.05, tau: 5, theta: 1.5, sp0: 2, sp1: 3, tSp: 5, golpe: { t: 60, d: -20 }, T: 110 };
export function respuesta9(r) {
  const pts = simularPI({ Kp: Number(r.kp), Ti: Number(r.ti), ...PROC9 });
  const cambio = medirRespuesta(pts, { desde: PROC9.tSp, hasta: PROC9.golpe.t - 0.1, sp0: PROC9.sp0, sp1: PROC9.sp1 }); const golpe = medirRespuesta(pts, { desde: PROC9.golpe.t, hasta: PROC9.T, sp0: PROC9.sp0, sp1: PROC9.sp1 });
  return { pts, cambio, golpe };
}
const seg = (t) => (Number.isFinite(t) ? `${num(t, 0)} s` : 'no se asienta');
function dibSintonia(r, { viva = false } = {}) {
  const { pts, cambio, golpe } = respuesta9(r); const cada = pts.filter((_, i) => i % 4 === 0); const ok = cambio.sobrepaso <= 15 && cambio.asienta <= 25 && cambio.cruces <= 2 && golpe.asienta <= 25;
  const X = { traza: viva ? 5 : 0, x: 40, w: 348, x0: 0, x1: PROC9.T, marcasX: [[5, '5'], [30, '30'], [60, '60'], [90, '90 s']] };
  let s = D.fondoTecnico(318);
  s += D.grafico({ ...X, y: 24, h: 128, y0: 1, y1: 4.5, ejeY: 'Presión de la red, bar', marcasY: [[1, '1'], [2, '2'], [3, '3'], [4, '4']], marcasX: X.marcasX, series: [{ pts: cada.map((p) => [p.t, p.sp]), c: '#ffd35c', g: 1.8, d: '6 5' }, { pts: cada.map((p) => [p.t, p.y]), c: ok ? '#6ee7a0' : '#ff8a80', g: 2.8 }] });
  s += texto(X.x + 6 + (5 / 110) * 348, 38, 'Se pide 3 bar', { s: 11, c: '#e2e8f0' }) + texto(X.x + (60 / 110) * 348 + 5, 38, 'El pueblo abre las llaves', { s: 11, c: '#e2e8f0' });
  s += D.grafico({ ...X, y: 192, h: 58, y0: 0, y1: 100, ejeY: 'Velocidad de la bomba, %', marcasY: [[0, '0'], [100, '100']], series: [{ pts: cada.map((p) => [p.t, p.u]), c: '#7cc4ff', g: 2.2 }] });
  const dato = (x, t, v, bien) => texto(x, 288, t, { s: 11.5, c: GRIS }) + texto(x, 305, v, { s: 13.5, b: true, c: bien ? D.BIEN : D.MAL });
  s += dato(14, 'Se pasa', `${num(cambio.sobrepaso, 0)} %`, cambio.sobrepaso <= 15) + dato(92, 'Se estabiliza', seg(cambio.asienta), cambio.asienta <= 25) + dato(196, 'Vaivenes', num(cambio.cruces, 0), cambio.cruces <= 2) + dato(268, 'Tras abrir las llaves', seg(golpe.asienta), golpe.asienta <= 25);
  return { h: 318, cuerpo: s, alt: `Tendencia de la presión de la red al pedir 3 bar y al abrir las llaves. Se pasa ${num(cambio.sobrepaso, 0)} %, tiempo hasta estabilizarse: ${seg(cambio.asienta)}, vaivenes: ${cambio.cruces}. Después de abrir las llaves: ${seg(golpe.asienta)}.` };
}
const I9 = {
  id: 'i9', titulo: 'Presión pareja', sub: 'Sintonía de un controlador PI', pieza: 'La presión de la red',
  orden: 'La bomba de la red tiene variador y el controlador PIC-103 la acelera o la frena. Hoy la presión sube y baja sin parar: las llaves escupen y las uniones empiezan a filtrar.',
  datos: [['Presión pedida', 'Sube de 2 a 3 bar'], ['Se acepta', 'Pasarse hasta 15 % y estabilizarse en 25 s'], ['A los 60 s', 'El pueblo abre las llaves']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Sintoniza el controlador', pide: 'Mueve la ganancia y el tiempo integral. La curva se vuelve a dibujar con cada cambio.', boton: 'Dejar en automático', logro: 'La presión llega a 3 bar y se queda ahí.',
      controles: [{ id: 'kp', n: 'Ganancia (Kp)', t: 'rango', min: 5, max: 120, paso: 5, u: '% por bar' }, { id: 'ti', n: 'Tiempo integral (Ti)', t: 'rango', min: 1, max: 20, paso: 1, u: 's' }], inicial: { kp: 80, ti: 2 }, dibujo: dibSintonia, solucion: { kp: 25, ti: 5 },
      pistas: ['Si la curva sube y baja, el controlador está corrigiendo demasiado fuerte: baja la ganancia.', 'Un tiempo integral muy corto insiste antes de ver el efecto. Uno muy largo demora en llegar al valor.', 'Un buen punto de partida es un tiempo integral parecido a lo que demora el proceso en responder: unos 5 s.'],
      revisar(r) {
        const { cambio, golpe } = respuesta9(r); const SIN = 'Criterio: el RIC no trata la sintonía de controladores. Se cambia un parámetro a la vez y se mira la tendencia.';
        const lento = `${SIN} Sube la ganancia o acorta el tiempo integral.`; const oscila = cambio.cruces > 2 || !Number.isFinite(cambio.asienta) && cambio.sobrepaso > 15;
        return [
          punto(!oscila, 'La presión se estabiliza', 'La bomba acelera y frena sin parar. Las llaves escupen, las uniones filtran y el variador se recalienta.', oscila ? `${SIN} Baja la ganancia o sube el tiempo integral.` : SIN),
          punto(cambio.sobrepaso <= 15, 'La presión llega sin pasarse de largo', `Al pedir 3 bar la presión se pasa un ${num(cambio.sobrepaso, 0)} %. Las cañerías viejas no aguantan esos golpes.`, SIN),
          punto(oscila ? null : cambio.asienta <= 25, 'Llega al valor pedido a tiempo', Number.isFinite(cambio.asienta) ? `Demora ${num(cambio.asienta, 0)} s en llegar a 3 bar.` : 'Pasa un minuto y todavía no llega a 3 bar.', oscila || cambio.asienta <= 25 ? SIN : lento),
          punto(oscila ? null : golpe.asienta <= 25, 'Se repone cuando abren las llaves', 'El pueblo abre las llaves y la presión queda baja por largo rato. En los segundos pisos no sale agua.', oscila || golpe.asienta <= 25 ? SIN : lento),
        ];
      },
    },
  ],
  aprendiste: ['La ganancia decide cuánto corrige frente a un error. El tiempo integral, cada cuánto insiste hasta borrarlo.', 'Si oscila, baja la ganancia o alarga el tiempo integral. Si es lento, al revés.', 'Todo motor lleva protector diferencial (RIC N°07, 5.6.2.9). Es de clase B si la corriente de falla puede no pasar por cero (RIC N°05, 7.8.3), algo que puede ocurrir con un variador: revisa su manual.', 'El RIC no trata la sintonía de controladores.'],
  enlaces: [['motor-velocidad', 'Velocidad del motor'], ['comandos/presostato', 'Bomba con presostato']],
};

// ============================== 10. Puesta en marcha ==============================
const P10 = {
  p1: { x: 44, y: 92, n: '1', l: 'der', de: 'Punto 1, más de la fuente' }, p2: { x: 196, y: 92, n: '2', l: 'abajo', de: 'Punto 2, salida del fusible' }, p3: { x: 300, y: 92, n: '3', l: 'abajo', de: 'Punto 3, borne más del transmisor' },
  p4: { x: 352, y: 92, n: '4', l: 'der', de: 'Punto 4, borne menos del transmisor' }, p5: { x: 176, y: 206, n: '5', l: 'der', de: 'Punto 5, borne AI más del PLC' }, p6: { x: 84, y: 206, n: '6', l: 'der', de: 'Punto 6, borne AI menos y cero volts' },
};
// El cable de vuelta está cortado entre 4 y 5: hasta el 4 llegan los 24 V y desde el 5 hay 0 V
const V10 = { p1: 24, p2: 24, p3: 24, p4: 24, p5: 0, p6: 0 };
export const tension10 = (a, b) => V10[a] - V10[b];
function dibDiagnostico(r, { a = '', b = '', viva = false, hecho = false } = {}) {
  const V = a && b ? tension10(a, b) : null; let s = D.fondoTecnico(286);
  const h = (d, k = '#c62828') => trazo(d, { c: '#fff', g: 6 }) + trazo(d, { c: k, g: 3 });
  s += D.cuerpo(10, 12, 218, 246, { f: '#fbfcfd', g: 2.2, r: 12 }) + texto(120, 30, 'Tablero', { a: 'middle', b: true });
  s += h('M44 92 V66 H196 V92') + rect(104, 58, 34, 16, { f: '#fff', g: 1.8, r: 3 }) + texto(121, 52, 'Fusible', { s: 11.5, a: 'middle', c: GRIS }) + h('M196 92 H300') + h('M44 92 V178 H84 V206', '#1b1b1b') + rect(24, 118, 40, 40, { f: '#eef2f6', b: '#475569', r: 5 }) + texto(44, 142, '24 V', { s: 12, a: 'middle', b: true });
  s += h('M352 92 V170 H176 V206', '#d97706') + rect(68, 222, 124, 28, { f: '#eef2f6', b: '#475569', r: 6 }) + texto(130, 241, hecho ? '12 mA' : '0 mA · FALLA', { s: 13, a: 'middle', b: true, c: hecho ? D.BIEN : D.MAL });
  if (hecho) s += ['M44 118 V66 H104', 'M138 66 H196 V92 H300 V78', 'M352 78 V170 H176 V222', 'M84 222 V178 H44 V158'].map((d) => corre(d, '#fff7c2', 2)).join(''); // con el cable reparado, la corriente da toda la vuelta
  s += D.cuerpo(274, 28, 106, 50, { f: '#2f5f86', b: '#163b58', g: 2, r: 14 }) + texto(327, 58, 'LT-101', { s: 13, a: 'middle', b: true, c: '#fff' }) + linea(300, 78, 300, 92, { g: 2.4 }) + linea(352, 78, 352, 92, { g: 2.4 });
  s += D.cuerpo(246, 188, 146, 84, { f: '#f2b705', b: '#8a6500', g: 2, r: 14 }) + D.pantalla(258, 198, 122, 38, V === null ? '—' : num(V), { u: V === null ? '' : 'V', s: 19 }) + texto(319, 260, 'Voltímetro CC', { s: 12, a: 'middle', b: true });
  const nuevo = viva && !hecho && { fte: [44, 178, 'Nueva'], fus: [121, 90, 'Nuevo'], ida: [250, 110, 'Cable nuevo'], tx: [327, 24, 'Nuevo'], ai: [130, 218, 'Nueva'] }[r.dx];
  if (nuevo) s += D.etiqueta(...nuevo, { f: '#1f5fbf' }) + D.luego(0.9, D.etiqueta(120, 276, 'Sigue en 0 mA', { f: D.MAL, s: 12.5 }));
  return { h: 286, cuerpo: s, alt: `Lazo del transmisor LT-101 con seis puntos de medida. El PLC marca ${hecho ? '12 mA' : 'cero miliamperes y falla'}. Voltímetro: ${V === null ? 'sin medir' : `${num(V)} volts`}.` };
}
const PASO10 = { mon: [100, 60], cab: [262, 14], ene: [150, 104], laz: [350, 78], man: [150, 158], aut: [196, 52] };
const CARTAS10 = [{ id: 'aut', n: 'Pasar los controladores a automático' }, { id: 'cab', n: 'Medir los cables con los instrumentos desconectados' }, { id: 'laz', n: 'Simular 4, 12 y 20 mA y mirar la pantalla' }, { id: 'mon', n: 'Comprobar que cada instrumento es el del plano' }, { id: 'man', n: 'Probar bomba y válvulas en manual, con agua' }, { id: 'ene', n: 'Energizar los 24 V y revisar la polaridad' }];
const PM = 'Criterio: el RIC no fija el orden para poner en marcha los lazos. ';
const REGLAS10 = [
  ['mon', 'cab', 'Mediste todo y recién después cambiaste un instrumento que no era. Hay que soltar y medir de nuevo.', `${PM}Primero se comprueba el montaje.`],
  ['cab', 'ene', 'Energizaste con un cable dañado. El fusible se quemó y no sabes en qué tramo está la falla.', 'La aislación se mide con los aparatos desconectados (RIC N°19, 7.3.2) y se sueltan los equipos que el ensayo pueda dañar (RIC N°19, 7.3.5). Criterio: se hace antes de energizar.'],
  ['ene', 'laz', 'Simulaste la señal en un lazo sin energía: la pantalla no se movió y desarmaste algo que estaba bueno.', `${PM}Sin 24 V no hay lazo que probar.`],
  ['laz', 'man', 'Partiste la bomba mirando una pantalla que todavía no sabes si dice la verdad.', `${PM}Se prueba la medida antes de mover el proceso.`],
  ['man', 'aut', 'Pasaste a automático y una válvula se movía al revés. El controlador empeoró todo.', 'Los motores, enclavamientos y sistemas de control se someten a un ensayo funcional (RIC N°19, 7.11.1). Criterio: en manual primero, para poder parar a tiempo.'],
];
// Lo que se nota al saltarse cada paso
const FALLA10 = { mon: 'Ese instrumento no era', cab: 'Se quemó el fusible', ene: 'La pantalla no se mueve', laz: 'Partió con una medida sin probar', man: 'La válvula se movió al revés' };
const I10 = {
  id: 'i10', titulo: 'Puesta en marcha', sub: 'Diagnóstico de lazo y arranque', pieza: 'El agua en el pueblo',
  orden: 'Es el día de la inauguración y la pantalla del estanque marca falla. Encuentra el problema con el voltímetro y después pon la planta en marcha.',
  datos: [['En la pantalla', '0 mA, falla de LT-101'], ['Fuente', '24 V CC'], ['Bajo 3,6 mA', 'El lazo está en falla (NAMUR NE 43)']],
  etapas: [
    {
      tipo: 'medir', titulo: 'Encuentra el corte', pide: 'Toca dos puntos para medir la tensión entre ellos. Cuando sepas qué pasa, márcalo.', boton: 'Reparar y mirar la pantalla', logro: 'Reparaste el cable y la pantalla marca 12 mA.', puntos: P10, dibujo: dibDiagnostico, leer: (a, b) => `${num(tension10(a, b))} V`,
      ops: [{ id: 'fte', n: 'La fuente está apagada' }, { id: 'fus', n: 'El fusible está quemado' }, { id: 'ida', n: 'Se cortó el cable entre 2 y 3' }, { id: 'tx', n: 'El transmisor está quemado' }, { id: 'vta', n: 'Se cortó el cable entre 4 y 5' }, { id: 'ai', n: 'La entrada del PLC está mala' }], solucion: { dx: 'vta' },
      pistas: ['Deja una punta en el 6, que es el 0 V, y recorre los demás puntos en orden.', 'El corte está entre el último punto con 24 V y el primero con 0 V.'],
      revisar: (r) => [punto(r.dx === 'vta', 'El diagnóstico calza con las mediciones', { fte: 'La fuente entrega 24 V: se miden entre 1 y 6.', fus: 'Cambiaste el fusible y sigue en 0 mA. Entre 2 y 6 ya había 24 V, así que estaba bueno.', ida: 'Al transmisor sí le llegan 24 V: se miden entre 3 y 6.', tx: 'Cambiaste el transmisor y sigue en 0 mA. Uno quemado dejaría 0 V en el punto 4, y ahí hay 24 V.', ai: 'Cambiaste la tarjeta y sigue en 0 mA. Con la entrada abierta habría 24 V en el punto 5, y hay 0 V.' }[r.dx], 'Criterio: en un lazo cortado no circula corriente, así que no hay caídas. Toda la tensión aparece en el corte. El RIC no trata este diagnóstico.')],
    },
    {
      tipo: 'ordenar', titulo: 'Pon la planta en marcha', pide: 'Ordena los pasos, del primero al último.', boton: 'Abrir el agua al pueblo', logro: 'El agua llega al pueblo.', tarjetas: CARTAS10, solucion: ['mon', 'cab', 'ene', 'laz', 'man', 'aut'],
      dibujo: (r, { viva = false, hecho = false } = {}) => ({ h: 296, cuerpo: plano({ en: COMPLETO, orden: r.map((id) => PASO10[id]), anda: hecho, desde: 0.2, nivel: hecho ? 0.75 : 0.2, mal: pasosMal(viva, r, REGLAS10), falla: FALLA10[r[pasosMal(viva, r, REGLAS10)[0]]] }), alt: `Plano de la planta con sus instrumentos. Pasos marcados: ${r.length}.${hecho ? ' El agua corre hacia el pueblo.' : ''}` }),
      pistas: ['Lo que se puede revisar sin energía va primero.', 'Automático es lo último: antes todo se probó a mano.'],
      revisar: revisaOrden(REGLAS10, { mon: 'el montaje', cab: 'la medición de los cables', ene: 'energizar', laz: 'la prueba de lazo', man: 'la prueba en manual', aut: 'el automático' }),
    },
  ],
  aprendiste: ['Criterio: NAMUR NE 43. Bajo 3,6 mA el lazo está cortado o sin energía. Sobre 21 mA el transmisor avisa una falla o hay un corto.', 'Criterio: para hallar un corte, una punta en 0 V y la otra recorre el lazo.', 'La aislación se mide con los aparatos desconectados (RIC N°19, 7.3.2 y 7.3.5).', 'Los sistemas de control se someten a un ensayo funcional (RIC N°19, 7.11.1).'],
  enlaces: [['senal-analogica', 'Escalar y diagnosticar el lazo'], ['lazo-corriente', 'Lazo de 4 a 20 mA: ¿alcanza la fuente?'], ['plc', 'Sistemas PLC']],
};

export const INSTRUMENTACION_2 = [I6, I7, I8, I9, I10];
