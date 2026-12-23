// Dibujos de los esquemas de conexión. Cada función devuelve { h, alt, cuerpo } sobre una hoja de 400 de ancho; las
// piezas (conductores, bornes, aparatos) están en esquemas-svg.js y los textos de cada ficha en esquemas.js.
import { HILOS, GRIS, TINTA, texto, rect, circ, linea, trazo, hilo, nodo, borne, ducto, caja, leyenda, automatico, diferencial, tablero, lampara, interruptor, enchufe, tierra, flecha, instrumento, pinza, barra, candado, contactor, fusible, modulo, transmisor } from './esquemas-svg.js';

// ============================== 1. ALUMBRADO Y ENCHUFES ==============================
const salidas = (f, n, pe) => [['F', f, 'F'], ['N', n, 'N'], ['PE', pe, 'PE']];

export function dibujoSimple() {
  const l = leyenda(424, ['F', 'R', 'N', 'PE']);
  return { h: l.fin, alt: 'Interruptor simple 9/12: la fase va al borne L, el retorno del borne 1 a la luminaria, y el neutro y la protección directo a la luminaria', cuerpo:
    ducto([[220, 94], [220, 150]], 78) + ducto([[70, 240], [70, 300]], 78) + ducto([[310, 240], [310, 300]], 78)
    + caja(20, 146, 360, 100)
    + hilo('F', [[194, 94], [194, 186], [44, 186], [44, 300]]) + hilo('N', [[220, 94], [220, 206], [310, 206], [310, 300]])
    + hilo('PE', [[246, 94], [246, 186], [336, 186], [336, 300]]) + hilo('R', [[96, 300], [96, 228], [284, 228], [284, 300]])
    + nodo(119, 186) + nodo(265, 206) + nodo(291, 186) + nodo(190, 228)
    + tablero(12, 12, 376, { sal: salidas(194, 220, 246) })
    + interruptor(24, 300, '9/12') + lampara(310, 300)
    + texto(266, 126, '3 conductores', { s: 11.5, c: GRIS }) + texto(114, 268, '2 conductores', { s: 11.5, c: GRIS }) + texto(266, 288, '3 conductores', { s: 11.5, c: GRIS, a: 'end' })
    + l.svg };
}

export function dibujoDoble() {
  const l = leyenda(424, ['F', ['R', 'Retorno 1'], 'R2', 'N', 'PE']);
  return { h: l.fin, alt: 'Interruptor doble 9/15: una fase entra al borne L y salen dos retornos, uno para cada luminaria', cuerpo:
    ducto([[204, 94], [204, 150]], 142) + ducto([[75, 246], [75, 300]], 104) + ducto([[210, 246], [210, 300]], 74) + ducto([[330, 246], [330, 300]], 74)
    + caja(8, 142, 384, 110)
    + hilo('F', [[150, 94], [150, 176], [34, 176], [34, 300]])
    + hilo('N', [[210, 192], [330, 192], [330, 300]]) + hilo('N', [[210, 94], [210, 300]])
    + hilo('PE', [[258, 170], [236, 170], [236, 300]]) + hilo('PE', [[258, 94], [258, 170], [356, 170], [356, 300]])
    + hilo('R2', [[80, 300], [80, 213], [304, 213], [304, 300]]) + hilo('R', [[116, 300], [116, 236], [184, 236], [184, 300]])
    + nodo(92, 176) + nodo(210, 192) + nodo(258, 170) + nodo(150, 236) + nodo(170, 213)
    + tablero(12, 12, 376, { sal: salidas(150, 210, 258) })
    + interruptor(14, 300, '9/15', { numeros: ['2', '1'] }) + lampara(210, 300, 'Luz 1') + lampara(330, 300, 'Luz 2')
    + l.svg };
}

export function dibujoEscalera() {
  const l = leyenda(424, ['F', 'V', 'R', 'N', 'PE']);
  return { h: l.fin, alt: 'Escalera con dos interruptores 9/24: la fase entra al común del primero, dos viajeros unen los interruptores y el común del segundo lleva el retorno a la luminaria', cuerpo:
    ducto([[92, 94], [92, 150]], 124) + ducto([[330, 94], [330, 150]], 78) + ducto([[85, 250], [85, 300]], 108) + ducto([[315, 250], [315, 300]], 108)
    + caja(12, 146, 376, 110, '') + texto(222, 162, 'Caja de derivación', { s: 11.5, c: GRIS, a: 'middle' })
    + hilo('F', [[44, 94], [44, 300]]) + hilo('R', [[356, 300], [356, 94]])
    + hilo('N', [[92, 94], [92, 192], [330, 192], [330, 94]]) + hilo('PE', [[140, 94], [140, 172], [304, 172], [304, 94]])
    + hilo('V', [[90, 300], [90, 214], [310, 214], [310, 300]]) + hilo('V', [[126, 300], [126, 236], [274, 236], [274, 300]])
    + nodo(44, 200) + nodo(356, 200) + nodo(211, 192) + nodo(222, 172)
    + tablero(12, 12, 210, { sal: salidas(44, 92, 140) })
    + lampara(330, 94, 'Luminaria', { arriba: true })
    + interruptor(24, 300, '9/24') + interruptor(254, 300, '9/24', { espejo: true, posicion: 2 })
    + texto(200, 276, ['3 conductores', 'en cada bajada'], { s: 11.5, c: GRIS, a: 'middle' })
    + texto(200, 340, 'Viajeros:', { s: 11.5, a: 'middle', b: true }) + texto(200, 355, ['1 con 1 y', '2 con 2'], { s: 11.5, a: 'middle' })
    + l.svg };
}

const cuerpoSensor = (x, y) => rect(x, y, 122, 84, { r: 8 }) + trazo(`M${x + 33} ${y + 70} A28 28 0 0 1 ${x + 89} ${y + 70} Z`, { c: GRIS, f: '#fff', g: 1.6 })
  + [-16, 0, 16].map((d) => linea(x + 61 + d * 0.5, y + 44 + Math.abs(d) * 0.12, x + 61 + d, y + 70, { c: '#94a3b8', g: 1 })).join('') + linea(x + 38, y + 57, x + 84, y + 57, { c: '#94a3b8', g: 1 });

export function dibujoSensor() {
  const l = leyenda(566, ['F', 'R', 'N', 'PE']);
  return { h: l.fin, alt: 'Sensor de movimiento de tres hilos: fase a L, neutro a N y la salida L prima a la luminaria, con un interruptor en paralelo para encender a mano', cuerpo:
    ducto([[220, 94], [220, 150]], 78) + ducto([[85, 240], [85, 300]], 108) + ducto([[310, 240], [310, 300]], 78)
    + caja(6, 146, 388, 100, 'Caja de derivación', { a: 'end' })
    + hilo('F', [[40, 214], [16, 214], [16, 426], [44, 426], [44, 446]], { d: '7 6' }) + hilo('R', [[96, 446], [96, 426], [166, 426], [166, 226]], { d: '7 6' })
    + hilo('F', [[194, 94], [194, 172], [44, 172], [44, 300]])
    + hilo('N', [[220, 196], [85, 196], [85, 300]]) + hilo('N', [[220, 94], [220, 196], [310, 196], [310, 300]])
    + hilo('PE', [[246, 94], [246, 172], [336, 172], [336, 300]]) + hilo('R', [[126, 300], [126, 226], [284, 226], [284, 300]])
    + nodo(44, 214) + nodo(119, 172) + nodo(220, 196) + nodo(291, 172) + nodo(166, 226)
    + tablero(12, 12, 376, { sal: salidas(194, 220, 246) })
    + cuerpoSensor(24, 300) + borne(44, 300, 'L') + borne(85, 300, 'N') + borne(126, 300, 'L’') + texto(85, 400, 'Sensor', { a: 'middle', b: true })
    + lampara(310, 300) + interruptor(24, 446, '9/12', { nombre: '' })
    + texto(134, 478, 'Interruptor para encender a mano', { b: true }) + texto(134, 494, ['En paralelo con el sensor:', 'entre L y L’'], { s: 12 })
    + l.svg };
}

function cuerpoFotocelda(x, y) {
  return rect(x, y, 122, 24, { r: 5 }) + trazo(`M${x + 24} ${y + 24} V${y + 62} Q${x + 24} ${y + 78} ${x + 61} ${y + 78} Q${x + 98} ${y + 78} ${x + 98} ${y + 62} V${y + 24} Z`, { c: GRIS, f: '#dbe4ee', g: 1.6 })
    + rect(x + 40, y + 36, 42, 26, { f: '#8fb8dc', r: 4 }) + circ(x + 61, y + 49, 5, { f: '#ffd84d', b: '#8a6500', g: 1 });
}

export function dibujoFotocelda() {
  const l = leyenda(432, ['F', 'R', 'N', 'PE']);
  return { h: l.fin, alt: 'Fotocelda de tres cables: negro a la fase, blanco al neutro y rojo a la luminaria', cuerpo:
    ducto([[220, 94], [220, 150]], 78) + ducto([[85, 246], [85, 308]], 108) + ducto([[310, 246], [310, 300]], 78)
    + caja(6, 146, 388, 106, 'Caja de derivación', { a: 'end' })
    + hilo('F', [[194, 94], [194, 172], [44, 172]]) + hilo('NEGRA', [[44, 172], [44, 308]])
    + hilo('N', [[220, 200], [85, 200], [85, 308]]) + hilo('N', [[220, 94], [220, 200], [310, 200], [310, 300]])
    + hilo('PE', [[246, 94], [246, 172], [336, 172], [336, 300]])
    + hilo('R', [[126, 230], [284, 230], [284, 300]]) + hilo('ROJA', [[126, 308], [126, 230]])
    + nodo(44, 172) + nodo(220, 200) + nodo(291, 172) + nodo(126, 230)
    + tablero(12, 12, 376, { sal: salidas(194, 220, 246) })
    + cuerpoFotocelda(24, 308) + texto(44, 324, 'negro', { s: 11, a: 'middle', b: true }) + texto(85, 324, 'blanco', { s: 11, a: 'middle', b: true }) + texto(126, 324, 'rojo', { s: 11, a: 'middle', b: true })
    + texto(85, 402, 'Fotocelda', { a: 'middle', b: true }) + lampara(310, 300)
    + l.svg };
}

export function dibujoEnchufes() {
  const l = leyenda(424, ['F', 'N', 'PE']);
  const cx = [70, 200, 330];
  return { h: l.fin, alt: 'Enchufes de un circuito en paralelo: fase, protección al centro y neutro en cada uno, con las uniones dentro de la caja de cada enchufe', cuerpo:
    ducto([[70, 94], [70, 190]], 74) + ducto([[70, 226], [330, 226]], 56)
    + cx.map((c, i) => caja(c - 54, 182, 108, 216, '') + texto(c, 391, `Caja ${i + 1}`, { s: 11.5, c: GRIS, a: 'middle' })).join('')
    + hilo('F', [[46, 246], [306, 246], [306, 300]]) + hilo('PE', [[70, 228], [330, 228], [330, 300]]) + hilo('N', [[94, 210], [354, 210], [354, 300]])
    + hilo('F', [[46, 94], [46, 300]]) + hilo('PE', [[70, 94], [70, 300]]) + hilo('N', [[94, 94], [94, 300]])
    + hilo('F', [[176, 246], [176, 300]]) + hilo('PE', [[200, 228], [200, 300]]) + hilo('N', [[224, 210], [224, 300]])
    + nodo(46, 246) + nodo(70, 228) + nodo(94, 210) + nodo(176, 246) + nodo(200, 228) + nodo(224, 210)
    + tablero(12, 12, 376, { sal: [['F', 46, 'F'], ['PE', 70, 'PE'], ['N', 94, 'N']], pic: 150 })
    + cx.map((c) => enchufe(c, 300)).join('')
    + l.svg };
}

export function dibujoFotoceldaContactor() {
  const l = leyenda(466, ['F', 'R', 'N', 'PE', ['S', 'Orden a la bobina']]);
  const riel = { h: 36 }; const sale = { lado: 'arriba' };
  return { h: l.fin, alt: 'Fotocelda que manda un contactor: un circuito de mando con automático de 10 A como máximo alimenta la fotocelda y la bobina, y el contacto del contactor lleva la fase del circuito de luces a todas las luminarias', cuerpo:
    // Circuito de mando
    hilo('F', [[32, 94], [32, 130]]) + hilo('NEGRA', [[32, 130], [32, 304]]) + hilo('N', [[73, 94], [73, 304]]) + hilo('N', [[73, 278], [216, 278], [216, 260]])
    + hilo('S', [[114, 150], [216, 150], [216, 172]]) + hilo('ROJA', [[114, 304], [114, 150]])
    // Circuito de luces
    + hilo('F', [[286, 94], [286, 172]]) + hilo('N', [[340, 94], [340, 294], [208, 294], [208, 348]]) + hilo('N', [[326, 294], [330, 294], [330, 348]])
    + hilo('PE', [[366, 94], [366, 330], [234, 330], [234, 348]]) + hilo('PE', [[356, 330], [356, 348]])
    + hilo('R', [[286, 260], [286, 312], [182, 312], [182, 348]]) + hilo('R', [[286, 312], [304, 312], [304, 348]])
    + nodo(32, 130) + nodo(73, 278) + nodo(114, 150) + nodo(330, 294) + nodo(286, 312) + nodo(356, 330)
    + rect(12, 12, 376, 82, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(22, 28, 'Tablero', { b: true })
    + automatico(23, 34, riel) + texto(47, 48, ['Mando:', '10 A máximo'], { s: 11.5 })
    + diferencial(142, 34, riel) + texto(194, 48, ['Diferencial', '30 mA'], { s: 11.5 })
    + automatico(277, 34, riel) + texto(301, 48, ['Luces'], { s: 11.5 })
    + borne(32, 94, 'F', sale) + borne(73, 94, 'N', sale) + borne(286, 94, 'F', sale) + borne(340, 94, 'N', sale) + borne(366, 94, 'PE', sale)
    + contactor(192, 172, 118, 88, { xb: 216, xc: 286, nombre: '' }) + texto(182, 206, 'Contactor', { a: 'end', b: true }) + texto(182, 222, ['bobina', 'de 220 V'], { a: 'end', s: 12 })
    + cuerpoFotocelda(12, 304) + texto(32, 320, 'negro', { s: 11, a: 'middle', b: true }) + texto(73, 320, 'blanco', { s: 11, a: 'middle', b: true }) + texto(114, 320, 'rojo', { s: 11, a: 'middle', b: true })
    + texto(73, 398, 'Fotocelda', { a: 'middle', b: true })
    + lampara(208, 348, 'Luminaria 1') + lampara(330, 348, 'Luminaria 2 y más')
    + l.svg };
}

// ============================== 2. TERRENO: CONECTAR EL INSTRUMENTO ==============================
// Par medido: tres conductores y el megóhmetro entre los dos que se marcan. unir: une fase y neutro
function par(x, y, a, b, nombre, unir = false) {
  const X = { F: x + 18, N: x + 44, PE: x + 70 };
  let s = rect(x, y, 88, 74, { f: '#fff', b: '#94a3b8', r: 8 });
  for (const k of ['F', 'N', 'PE']) s += hilo(k, [[X[k], y + 8], [X[k], y + 34]], { halo: false });
  if (unir) s += linea(X.F, y + 21, X.N, y + 21, { g: 3 });
  const xa = unir ? (X.F + X.N) / 2 : X[a];
  if (unir) s += linea(X.F, y + 34, X.N, y + 34, { c: HILOS.ROJA.c, g: 2.6 });
  s += trazo(`M${xa} ${y + 34} V${y + 48} H${X[b]} V${y + 34}`, { c: HILOS.ROJA.c, g: 2.6 });
  const m = (xa + X[b]) / 2;
  return `${s + rect(m - 13, y + 40, 26, 16, { f: '#ffe39a', b: '#8a6500', g: 1.2, r: 4 })}${texto(m, y + 52, 'MΩ', { s: 11, a: 'middle', b: true })}${texto(x + 44, y + 69, nombre, { s: 11, a: 'middle' })}`;
}

export function dibujoAislacion() {
  const l = leyenda(554, ['F', 'N', 'PE', 'ROJA', 'NEGRA']);
  return { h: l.fin, alt: 'Medición de aislamiento: automático abierto y bloqueado, neutro del circuito suelto de su barra, equipos desconectados y el megóhmetro entre fase y protección', cuerpo:
    rect(12, 12, 376, 112, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(22, 28, 'Tablero sin tensión', { b: true })
    + hilo('N', [[260, 224], [360, 224], [360, 330]]) + hilo('N', [[260, 92], [260, 330]]) + hilo('PE', [[336, 244], [236, 244], [236, 330]]) + hilo('PE', [[336, 60], [336, 330]])
    + hilo('F', [[212, 264], [312, 264], [312, 330]]) + hilo('F', [[41, 82], [41, 146], [212, 146], [212, 330]])
    + nodo(260, 224) + nodo(336, 244) + nodo(212, 264)
    + automatico(32, 40, { on: false }) + candado(41, 90) + texto(58, 56, ['Automático', 'abierto y', 'bloqueado'], { s: 12 })
    + barra(204, 50, 72, 'Barra N') + barra(300, 50, 72, 'Barra PE', { pe: true })
    + circ(260, 90, 4.6, { f: '#fff', b: '#c62828', g: 2 }) + texto(250, 86, ['neutro', 'suelto'], { s: 12, a: 'end', b: true, c: '#c62828' })
    + hilo('ROJA', [[52, 214], [52, 176], [190, 176]], { w: 3 }) + pinza(212, 176, 'ROJA')
    + hilo('NEGRA', [[106, 214], [106, 198], [314, 198]], { w: 3 }) + pinza(336, 198, 'NEGRA')
    + instrumento(16, 214, 130, 104, { pantalla: ['500 V CC', '1 minuto'], nombre: 'Megóhmetro', bornes: [['', 52, 'ROJA'], ['', 106, 'NEGRA']] })
    + enchufe(236, 330) + enchufe(336, 330) + texto(286, 424, 'Enchufes sin nada conectado', { a: 'middle', b: true })
    + texto(12, 452, 'Pares que se miden, uno por uno', { b: true })
    + par(12, 462, 'F', 'N', 'fase y neutro') + par(108, 462, 'F', 'PE', 'fase y PE') + par(204, 462, 'N', 'PE', 'neutro y PE') + par(300, 462, 'F', 'PE', 'con electrónica', true)
    + l.svg };
}

export function dibujoTierra62() {
  const l = leyenda(574, [['VERDE', 'E y ES al electrodo X'], ['A', 'S a la estaca Y'], ['ROJA', 'H a la estaca Z'], ['I', 'Corriente por el terreno']]);
  const X = 56; const Z = 364; const y0 = 196; const pos = (f) => X + (Z - X) * f; const Y = pos(0.62);
  const estaca = (x, f = '#9aa5b1', d = '') => rect(x - 3, y0 - 14, 6, 50, { f, b: d ? '#94a3b8' : '#475569', g: 1.2, r: 2, d });
  const cota = (y, x1, x2, t) => linea(x1, y, x2, y, { g: 1.4 }) + flecha(x1 + 5, y, 180) + flecha(x2 - 5, y, 0) + rect((x1 + x2) / 2 - t.length * 3.3 - 4, y - 9, t.length * 6.6 + 8, 18, { f: '#efe3d0', b: 'none', r: 3 }) + texto((x1 + x2) / 2, y + 4.3, t, { s: 12.5, a: 'middle', b: true });
  const g0 = 540; const gy = 402;
  return { h: l.fin, alt: 'Medición de la puesta a tierra por caída de potencial: electrodo X, estaca de potencial Y al 62 por ciento y estaca de corriente Z a seis veces la diagonal mayor o más', cuerpo:
    rect(0, y0, 400, 164, { f: '#efe3d0', b: 'none', r: 0 }) + linea(0, y0, 400, y0, { c: '#8b6b43', g: 2.4 })
    + trazo(`M${Z} ${y0 + 40} C ${Z - 30} ${y0 + 92}, ${X + 40} ${y0 + 100}, ${X + 5} ${y0 + 66}`, { c: HILOS.I.c, g: 2.6, dash: '7 6' }) + flecha(pos(0.5), y0 + 83, 180, HILOS.I.c)
    + rect(X - 18, y0 - 6, 36, 26, { f: '#dbe4ee', r: 3 }) + rect(X - 3.5, y0 - 16, 7, 90, { f: '#c98b4b', b: '#7a4f22', g: 1.2, r: 2 })
    + hilo('PE', [[X, 42], [X, 122]]) + circ(X, 124, 4.6, { f: '#fff', b: '#c62828', g: 2 })
    + texto(12, 18, ['A la instalación,', 'sin tensión'], { b: true }) + texto(X + 12, 70, ['Conductor', 'suelto en la', 'camarilla'], { s: 12, b: true, c: '#c62828' })
    + [0.52, 0.72].map((f) => estaca(pos(f), '#fff', '3 3')).join('') + estaca(Y) + estaca(Z)
    + hilo('VERDE', [[186, 142], [186, 156], [X - 3, 156], [X - 3, 178]], { w: 3 }) + hilo('VERDE', [[216, 142], [216, 168], [X + 5, 168], [X + 5, 178]], { w: 3 })
    + hilo('A', [[250, 142], [250, 170], [Y, 170], [Y, 182]], { w: 3 }) + hilo('ROJA', [[282, 142], [282, 156], [Z, 156], [Z, 182]], { w: 3 })
    + instrumento(164, 24, 140, 118, { pantalla: ['Ω'], bornes: [['E', 186, 'VERDE', 'arriba'], ['ES', 216, 'VERDE', 'arriba'], ['S', 250, 'A', 'arriba'], ['H', 282, 'ROJA', 'arriba']], yb: 142 }) + texto(312, 60, ['Telurómetro', 'de 4 bornes'], { b: true, s: 12 })
    + texto(X + 14, y0 + 50, 'X', { b: true, s: 15 }) + texto(Y + 8, y0 + 50, 'Y', { b: true, s: 15 }) + texto(Z + 7, y0 + 50, 'Z', { b: true, s: 15 })
    + linea(X, y0 + 78, X, y0 + 154, { c: '#8b6b43', g: 1, d: '3 3' }) + linea(Y, y0 + 40, Y, y0 + 132, { c: '#8b6b43', g: 1, d: '3 3' }) + linea(Z, y0 + 40, Z, y0 + 154, { c: '#8b6b43', g: 1, d: '3 3' })
    + cota(y0 + 122, X, Y, '62 % de la distancia') + cota(y0 + 146, X, Z, '6 veces la diagonal mayor, o más')
    + texto(12, 384, 'Mueve la estaca Y y compara las lecturas', { b: true })
    + linea(X, gy, X, g0, { g: 1.6 }) + linea(X, g0, Z + 14, g0, { g: 1.6 }) + texto(X - 8, gy + 8, 'Ω', { a: 'end', b: true })
    + trazo(`M${X} ${g0} C ${X + 24} ${g0 - 66}, ${pos(0.3)} ${g0 - 70}, ${pos(0.5)} ${g0 - 72} L ${pos(0.74)} ${g0 - 76} C ${pos(0.88)} ${g0 - 80}, ${pos(0.96)} ${g0 - 104}, ${pos(0.985)} ${gy}`, { g: 2.6 })
    + [[0.52, 72.4], [0.62, 74], [0.72, 75.7]].map(([f, d]) => linea(pos(f), g0, pos(f), g0 - d, { c: '#94a3b8', g: 1, d: '3 3' }) + circ(pos(f), g0 - d, 5, { f: HILOS.A.c, b: '#1f2933', g: 1.4 })).join('')
    + texto(pos(0.52), g0 + 15, '52', { s: 11.5, a: 'middle' }) + texto(Y, g0 + 15, '62 %', { s: 11.5, a: 'middle', b: true }) + texto(pos(0.72), g0 + 15, '72', { s: 11.5, a: 'middle' }) + texto(X, g0 + 15, 'X', { s: 11.5, a: 'middle', b: true }) + texto(Z, g0 + 15, 'Z', { s: 11.5, a: 'middle', b: true })
    + texto(pos(0.62), g0 - 110, ['Tres lecturas parecidas:', 'el valor sirve'], { s: 12, a: 'middle' })
    + l.svg };
}

// Bucle de falla en el último enchufe. tt: la corriente vuelve por el terreno; si no, por la unión neutro-protección (TN-S)
function bucle(tt) {
  const l = leyenda(556, ['F', 'N', 'PE', 'I']);
  const I = (pts) => hilo('I', pts, { w: 3, d: '7 5', halo: false });
  const aparato = (x, w, t, d = 0) => rect(x, 46, w, 82, { f: '#fff', r: 4 }) + texto(x + w / 2 - d, 142, t, { s: 11, a: 'middle' });
  const contacto = (x, y) => linea(x, y, x + 21, y - 3, { g: 2.4 }) + circ(x, y, 2.4, { f: TINTA }) + circ(x + 20, y, 2.4, { f: TINTA });
  const vara = (x) => rect(x - 3, 420, 6, 50, { f: '#c98b4b', b: '#7a4f22', g: 1.2, r: 2 });
  return { h: l.fin, alt: tt
    ? 'Medición del bucle de falla en esquema TT: la corriente sale por la fase, pasa por el instrumento, baja por la protección y vuelve por el terreno a la tierra del transformador'
    : 'Medición del bucle de falla en esquema TN-S: la corriente sale por la fase, pasa por el instrumento, vuelve por la protección y pasa al neutro en la unión del tablero principal', cuerpo:
    rect(0, 436, 400, 76, { f: '#efe3d0', b: 'none', r: 0 }) + linea(0, 436, 400, 436, { c: '#8b6b43', g: 2.4 })
    + rect(38, 36, 66, 104, { f: '#fff' }) + texto(12, 24, 'Transformador', { b: true })
    + trazo('M62 62 v5 a7 7 0 0 1 0 14 a7 7 0 0 1 0 14 a7 7 0 0 1 0 14 v5', { g: 2.4 }) + linea(62, 62, 104, 62) + linea(62, 114, 104, 114)
    + rect(130, 12, 258, 172, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(140, 30, 'Tablero principal', { b: true })
    + hilo('N', [[104, 62], [198, 62]]) + hilo('F', [[104, 114], [198, 114]]) + aparato(190, 42, 'Automático', 8) + aparato(251, 48, 'Diferencial', 9)
    + hilo('N', [[222, 62], [259, 62]]) + hilo('F', [[222, 114], [259, 114]])
    + contacto(200, 62) + contacto(200, 114) + contacto(263, 62) + contacto(263, 114) + rect(268, 80, 14, 14, { f: '#f2b705', b: '#8a6500', g: 0.8, r: 2 }) + texto(275, 91, 'T', { s: 10, a: 'middle', b: true })
    + hilo('N', [[285, 62], [354, 62], [354, 224]]) + hilo('F', [[285, 114], [306, 114], [306, 224]])
    + hilo('N', [[62, 62], [18, 62], [18, 424]]) + vara(18) + vara(158) + rect(142, 420, 32, 10, { f: '#dbe4ee', r: 2, g: 1.2 })
    + (tt ? '' : hilo('N', [[150, 160], [150, 424]])) + hilo('PE', [[166, 168], [166, 424]]) + hilo('PE', [[230, 168], [230, 204], [330, 204], [330, 224]])
    + barra(144, 156, 100, '', { pe: true }) + texto(250, 167, 'PE', { s: 11.5, b: true })
    + (tt ? '' : linea(150, 62, 150, 160, { g: 4, c: '#c62828' }) + circ(150, 62, 4.4, { f: '#c62828', b: '#fff', g: 1.2 }) + circ(150, 160, 4.4, { f: '#c62828', b: '#fff', g: 1.2 }) + texto(156, 92, 'unión', { s: 11, b: true, c: '#c62828' }))
    + enchufe(330, 224) + texto(286, 258, ['Último enchufe', 'del circuito'], { a: 'end', b: true })
    + trazo('M326 274 C326 310 326 300 326 330', { c: '#334155', g: 9 }) + trazo('M326 274 C326 310 326 300 326 330', { c: HILOS.I.c, g: 3, dash: '7 5' })
    + instrumento(262, 330, 126, 92, { pantalla: ['Zs en Ω'], nombre: '' }) + texto(252, 364, ['Medidor', 'de bucle', 'sin disparo'], { a: 'end', b: true, s: 12 })
    + I([[68, 124], [296, 124], [296, 220]]) + flecha(118, 124, 0, HILOS.I.c) + flecha(296, 178, 90, HILOS.I.c)
    + (tt
      ? I([[322, 220], [322, 212], [220, 212], [220, 178], [176, 178], [176, 492], [6, 492], [6, 52], [56, 52]]) + flecha(270, 212, 180, HILOS.I.c) + flecha(176, 300, 90, HILOS.I.c) + flecha(90, 492, 180, HILOS.I.c) + flecha(6, 260, 270, HILOS.I.c)
      : I([[322, 220], [322, 212], [220, 212], [220, 178], [138, 178], [138, 52], [68, 52]]) + flecha(270, 212, 180, HILOS.I.c) + flecha(138, 120, 270, HILOS.I.c) + flecha(118, 52, 180, HILOS.I.c))
    + texto(30, 456, 'Tierra de servicio', { s: 11.5 }) + texto(tt ? 184 : 172, 456, tt ? 'Tierra de protección' : 'Tierra de la instalación', { s: 11.5 })
    + (tt ? texto(100, 484, 'vuelve por el terreno', { s: 12, a: 'middle', b: true }) : '')
    + texto(200, 532, tt ? 'TT: sin unión entre neutro y protección' : 'TN-S: vuelve por la unión neutro-protección, no por el terreno', { s: 12, a: 'middle', b: true })
    + l.svg };
}
export const dibujoBucleTNS = () => bucle(false);
export const dibujoBucleTT = () => bucle(true);

export function dibujoPruebaDiferencial() {
  const l = leyenda(506, ['F', 'N', 'PE', 'I']);
  const I = (pts) => hilo('I', pts, { w: 3, d: '7 5', halo: false });
  const nucleo = (d) => trazo(d, { c: '#475569', g: 15 }) + trazo(d, { c: '#b9c5d3', g: 12 });
  return { h: l.fin, alt: 'Prueba del diferencial: el instrumento hace pasar corriente desde la fase a la protección en un enchufe; como no vuelve por el neutro, el diferencial ve la diferencia y abre', cuerpo:
    rect(12, 12, 376, 210, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(22, 30, 'Tablero', { b: true })
    + rect(78, 40, 154, 150, { f: '#fff', r: 6 })
    + nucleo('M97 138 a58 17 0 0 1 116 0')
    + hilo('F', [[125, 22], [125, 64]]) + hilo('N', [[185, 22], [185, 64]])
    + hilo('F', [[125, 88], [125, 252], [176, 252], [176, 290]]) + hilo('N', [[185, 88], [185, 236], [224, 236], [224, 290]])
    + linea(125, 88, 122, 63, { g: 2.8 }) + linea(185, 88, 182, 63, { g: 2.8 }) + circ(125, 88, 2.8, { f: TINTA }) + circ(185, 88, 2.8, { f: TINTA }) + linea(126, 76, 180, 76, { d: '4 4', g: 1.3, c: GRIS })
    + nucleo('M97 138 a58 17 0 0 0 116 0')
    + texto(242, 50, 'Diferencial por dentro', { s: 12, b: true }) + texto(242, 67, ['Fase y neutro pasan', 'por el núcleo. Si no', 'vuelve lo mismo que', 'entra, abre los dos.'], { s: 12 })
    + barra(300, 150, 72, 'Barra PE', { pe: true }) + hilo('PE', [[200, 290], [200, 268], [336, 268], [336, 162]])
    + enchufe(200, 290) + texto(154, 336, ['Enchufe del', 'circuito'], { a: 'end', b: true })
    + trazo('M196 336 C196 384 262 360 262 392', { c: '#334155', g: 9 }) + trazo('M196 336 C196 384 262 360 262 392', { c: HILOS.I.c, g: 3, dash: '7 5' })
    + instrumento(196, 392, 132, 88, { pantalla: ['ms y mA'], nombre: '' }) + texto(186, 422, ['Probador de', 'diferenciales'], { a: 'end', b: true })
    + I([[115, 24], [115, 262], [166, 262], [166, 286]]) + I([[208, 286], [208, 276], [346, 276], [346, 166]])
    + flecha(115, 226, 90, HILOS.I.c) + flecha(280, 276, 0, HILOS.I.c) + flecha(346, 220, 270, HILOS.I.c)
    + texto(262, 312, ['La corriente de prueba', 'vuelve por el conductor', 'de protección, no por', 'el neutro.'], { s: 12 })
    + l.svg };
}

// ============================== 3. AUTOMATIZACIÓN: TRANSMISORES AL PLC ==============================
// Tablero de control: fuente, entrada analógica y bornera. El cable de terreno sale por abajo.
const controlBase = (x1, x2) => rect(6, 6, 388, 212, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(16, 24, 'Tablero de control', { b: true })
  + rect(x1, 180, x2 - x1, 26, { f: '#dbe4ee', r: 3 }) + texto(x1 - 6, 197, 'Bornera', { s: 11.5, a: 'end', c: GRIS });
const fuente = () => modulo(16, 36, 136, 58, 'Fuente 24 V CC', [['+24', 52], ['0 V', 112]]);
const entrada = () => modulo(232, 36, 152, 58, 'PLC: entrada', [['AI −', 272], ['AI +', 340]]);
const pantalla = (x1, x2, y1, y2) => rect(x1, y1, x2 - x1, y2 - y1, { f: 'none', b: '#64748b', g: 1.6, r: 12, d: '5 4' });

export function dibujoTx2() {
  const l = leyenda(514, ['P', ['S', 'Vuelta a AI +'], 'M', ['PE', 'Pantalla a tierra']]);
  return { h: l.fin, alt: 'Transmisor de dos hilos: el más 24 V entra al borne más del transmisor, el borne menos va a la entrada AI más del PLC y AI menos vuelve al 0 V de la fuente', cuerpo:
    controlBase(122, 280)
    + hilo('M', [[112, 94], [112, 122], [272, 122], [272, 94]])
    + hilo('P', [[52, 94], [52, 158], [150, 158], [150, 340]]) + hilo('S', [[200, 340], [200, 142], [340, 142], [340, 94]])
    + hilo('PE', [[214, 244], [252, 244], [252, 164], [312, 164], [312, 172]]) + tierra(312, 170)
    + fusible(52, 126, HILOS.P.c) + texto(62, 144, 'fusible', { s: 11.5, c: GRIS })
    + pantalla(136, 214, 226, 316)
    + borne(150, 193) + borne(200, 193) + borne(252, 193)
    + flecha(150, 272, 90) + flecha(200, 272, 270) + texto(118, 276, '4 a 20 mA', { s: 12, a: 'end', b: true })
    + texto(228, 268, ['Pantalla del cable: a tierra', 'solo en el tablero'], { s: 12 })
    + fuente() + entrada() + transmisor(175, 340, [['+', 150], ['−', 200]], { w: 92, nombre: 'Transmisor de 2 hilos' })
    + l.svg };
}

export function dibujoTx3() {
  const l = leyenda(514, ['P', 'M', ['S', 'Señal a AI +'], ['PE', 'Pantalla a tierra']]);
  return { h: l.fin, alt: 'Transmisor de tres hilos: más 24 V, 0 V común con la entrada AI menos y un hilo de señal a AI más', cuerpo:
    controlBase(122, 300)
    + hilo('M', [[112, 94], [112, 122], [272, 122], [272, 94]]) + hilo('M', [[188, 122], [188, 340]])
    + hilo('P', [[52, 94], [52, 158], [150, 158], [150, 340]]) + hilo('S', [[226, 340], [226, 142], [340, 142], [340, 94]])
    + hilo('PE', [[240, 244], [276, 244], [276, 164], [320, 164], [320, 172]]) + tierra(320, 170) + nodo(188, 122)
    + fusible(52, 126, HILOS.P.c) + texto(62, 144, 'fusible', { s: 11.5, c: GRIS })
    + pantalla(136, 240, 226, 316)
    + borne(150, 193) + borne(188, 193) + borne(226, 193) + borne(276, 193)
    + flecha(226, 272, 270)
    + texto(252, 268, ['Pantalla a tierra', 'solo en el tablero'], { s: 12 })
    + fuente() + entrada() + transmisor(188, 340, [['+', 150], ['−', 188], ['S', 226]], { w: 116, nombre: 'Transmisor de 3 hilos' })
    + l.svg };
}

export function dibujoTx4() {
  const l = leyenda(514, ['P', 'M', ['S', 'Señal +'], 'SM', ['PE', 'Pantalla a tierra']]);
  return { h: l.fin, alt: 'Transmisor de cuatro hilos: dos para su alimentación y dos para la señal, que va a AI más y AI menos sin pasar por la fuente', cuerpo:
    controlBase(106, 326)
    + hilo('M', [[112, 94], [112, 122], [170, 122], [170, 340]]) + hilo('P', [[52, 94], [52, 158], [134, 158], [134, 340]])
    + hilo('SM', [[272, 94], [272, 128], [222, 128], [222, 340]]) + hilo('S', [[340, 94], [340, 150], [258, 150], [258, 340]])
    + hilo('PE', [[272, 244], [304, 244], [304, 168], [348, 168], [348, 176]]) + tierra(348, 174)
    + fusible(52, 126, HILOS.P.c) + texto(62, 144, 'fusible', { s: 11.5, c: GRIS })
    + pantalla(208, 272, 226, 316)
    + borne(134, 193) + borne(170, 193) + borne(222, 193) + borne(258, 193) + borne(304, 193)
    + texto(116, 262, ['Alimentación,', 'cable aparte'], { s: 12, a: 'end' }) + texto(284, 268, ['Señal, con', 'pantalla a tierra', 'en el tablero'], { s: 12 })
    + flecha(258, 272, 270) + flecha(222, 272, 90)
    + fuente() + entrada() + transmisor(196, 340, [['+', 134], ['−', 170], ['S −', 222], ['S +', 258]], { w: 160, nombre: 'Transmisor de 4 hilos' })
    + l.svg };
}

// ============================== 4. RESPALDO Y AUTOS ELÉCTRICOS ==============================
const alternador = (cx, cy) => circ(cx, cy, 20, { f: '#fff', g: 2 }) + texto(cx, cy + 1, 'G', { s: 16, a: 'middle', b: true }) + trazo(`M${cx - 8} ${cy + 10} q4 -7 8 0 t8 0`, { g: 1.6 });
const union = (x1, x2, y) => linea(x1, y, x2, y, { g: 4, c: '#c62828' }) + circ(x1, y, 4.4, { f: '#c62828', b: '#fff', g: 1.2 }) + circ(x2, y, 4.4, { f: '#c62828', b: '#fff', g: 1.2 });

// Suelo con las dos puestas a tierra. Cada una recibe por separado la tierra de servicio (neutro) y la de protección.
const sueloTierras = (y, xs) => rect(0, y, 400, 40, { f: '#efe3d0', b: 'none', r: 0 }) + linea(0, y, 400, y, { c: '#8b6b43', g: 2.4 })
  + xs.map((x) => rect(x - 3, y - 6, 6, 40, { f: '#c98b4b', b: '#7a4f22', g: 1.2, r: 2 }) + rect(x - 16, y - 12, 32, 10, { f: '#dbe4ee', r: 2, g: 1.2 })).join('')
  + texto(200, y + 25, 'Puesta a tierra: 20 Ω o menos', { s: 12, a: 'middle', b: true });

export function dibujoTransferManual() {
  const l = leyenda(578, ['F', 'N', 'PE']);
  const polo = (com, a, b, k) => linea(com, 302, b, 250, { g: 1.6, c: '#94a3b8', d: '4 4' }) + linea(com, 296, a, 244, { g: 5.4, c: k === 'N' ? '#6b7785' : HILOS[k].c }) + (k === 'N' ? linea(com, 296, a, 244, { g: 3, c: '#fff' }) : '');
  return { h: l.fin, alt: 'Generador monofásico con transferencia manual uno, cero, dos: el conmutador bipolar deja pasar la red o el grupo, nunca los dos; la protección no pasa por él y el neutro del grupo va unido a tierra', cuerpo:
    sueloTierras(512, [36, 364])
    + rect(12, 12, 172, 128, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(22, 30, 'Red: tablero general', { b: true })
    + rect(208, 12, 180, 128, { f: '#fff7e0', b: '#8a6500', r: 8, g: 1.8 }) + texto(218, 30, 'Grupo electrógeno', { b: true })
    + hilo('N', [[46, 112], [46, 500]]) + hilo('N', [[354, 112], [354, 500]])
    + hilo('PE', [[26, 112], [26, 500]]) + hilo('PE', [[374, 112], [374, 500]]) + hilo('PE', [[26, 472], [374, 472]]) + hilo('PE', [[290, 472], [290, 440]]) + nodo(26, 472) + nodo(290, 472) + nodo(374, 472)
    + hilo('F', [[110, 84], [110, 226]]) + hilo('N', [[150, 84], [150, 226]]) + hilo('F', [[250, 84], [250, 226]]) + hilo('N', [[290, 84], [290, 226]])
    + automatico(101, 44, { polos: 2, paso: 29.5, h: 38 }) + automatico(241, 44, { polos: 2, paso: 29.5, h: 38 }) + alternador(344, 60) + trazo('M324 60 H304', { g: 2 })
    + union(26, 150, 112) + circ(46, 112, 4.4, { f: '#c62828', b: '#fff', g: 1.2 }) + union(290, 374, 112) + circ(354, 112, 4.4, { f: '#c62828', b: '#fff', g: 1.2 })
    + texto(64, 101, 'unión N-PE', { s: 11, a: 'middle', b: true, c: '#c62828' }) + texto(332, 101, 'unión N-PE', { s: 11, a: 'middle', b: true, c: '#c62828' })
    + rect(84, 196, 232, 132, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(200, 214, 'Transferencia', { a: 'middle', b: true })
    + texto(130, 240, 'I', { s: 15, a: 'middle', b: true }) + texto(270, 240, 'II', { s: 15, a: 'middle', b: true }) + texto(200, 240, '0', { s: 15, a: 'middle', b: true, c: GRIS })
    + polo(180, 110, 250, 'F') + polo(220, 150, 290, 'N')
    + hilo('F', [[180, 304], [180, 372]]) + hilo('N', [[220, 304], [220, 372]])
    + borne(110, 236) + borne(150, 236) + borne(250, 236) + borne(290, 236) + borne(180, 302) + borne(220, 302)
    + rect(84, 350, 232, 98, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(94, 368, 'Cargas', { b: true }) + texto(94, 383, 'con respaldo', { b: true })
    + diferencial(177, 372, { h: 38 }) + automatico(232, 372, { h: 38 }) + automatico(252, 372, { h: 38 })
    + texto(94, 404, ['diferencial y', 'automáticos'], { s: 11.5 }) + barra(276, 430, 34, '', { pe: true }) + texto(270, 441, 'PE', { s: 11.5, a: 'end', b: true })
    + texto(200, 492, 'La protección (PE) no pasa por la transferencia', { s: 12, a: 'middle', b: true })
    + l.svg };
}

export function dibujoTransferAuto() {
  const l = leyenda(654, ['F1', 'F2', 'F3', 'N', 'PE', ['C', 'Medición y órdenes']]);
  const k4 = ['F1', 'F2', 'F3', 'N']; const R = [58, 76, 94, 112]; const G = [262, 280, 298, 316]; const S = [172, 190, 208, 226]; const by = [346, 358, 370, 382];
  const med = (pts) => hilo('C', pts, { w: 2.2 });
  // Contactor tetrapolar: cerrado o abierto
  const cont = (x, y, on) => rect(x, y, 78, 52, { f: '#fff', r: 5 }) + [0, 1, 2, 3].map((i) => { const cx = x + 12 + i * 18; return linea(cx, y + 6, cx, y + 16) + linea(cx, y + 36, cx + (on ? -2 : -9), y + 15, { g: 2.4 }) + linea(cx, y + 36, cx, y + 46); }).join('');
  return { h: l.fin, alt: 'Transferencia automática trifásica tetrapolar: el control mide la red, ordena la partida del grupo y cambia los contactores, que tienen enclavamiento para que nunca cierren los dos', cuerpo:
    sueloTierras(592, [30, 370])
    + rect(12, 12, 148, 96, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(22, 30, 'Red: tablero general', { b: true })
    + rect(236, 12, 152, 96, { f: '#fff7e0', b: '#8a6500', r: 8, g: 1.8 }) + texto(246, 30, 'Grupo electrógeno', { b: true })
    + rect(12, 146, 376, 272, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(352, 398, ['Transferencia', 'automática'], { b: true, a: 'end' })
    + hilo('N', [[40, 94], [40, 580]]) + hilo('N', [[360, 94], [360, 580]]) + hilo('PE', [[20, 94], [20, 580]]) + hilo('PE', [[380, 94], [380, 580]]) + hilo('PE', [[20, 556], [380, 556]]) + hilo('PE', [[300, 556], [300, 522]]) + nodo(20, 556) + nodo(300, 556) + nodo(380, 556)
    + k4.map((k, i) => hilo(k, [[R[i], 74], [R[i], 270]]) + hilo(k, [[G[i], 74], [G[i], 270]])).join('')
    + k4.map((k, i) => hilo(k, [[R[i], 310], [R[i], by[i]], [G[i], by[i]], [G[i], 310]])).join('') + k4.map((k, i) => hilo(k, [[S[i], by[i]], [S[i], 460]]) + nodo(S[i], by[i])).join('')
    + automatico(49, 40, { polos: 4, h: 36 }) + automatico(253, 40, { polos: 4, h: 36 }) + alternador(358, 54)
    + union(20, 112, 94) + circ(40, 94, 4.4, { f: '#c62828', b: '#fff', g: 1.2 }) + union(316, 380, 94) + circ(360, 94, 4.4, { f: '#c62828', b: '#fff', g: 1.2 })
    + texto(31, 71, ['unión', 'N-PE'], { s: 10.5, a: 'middle', b: true, c: '#c62828' }) + texto(350, 87, 'unión N-PE', { s: 10.5, a: 'middle', b: true, c: '#c62828' })
    + med([[94, 176], [138, 176]]) + med([[76, 188], [138, 188]]) + med([[58, 200], [138, 200]]) + nodo(94, 176) + nodo(76, 188) + nodo(58, 200)
    + med([[262, 188], [236, 188]]) + nodo(262, 188) + med([[200, 164], [200, 60], [236, 60]])
    + med([[162, 214], [162, 284], [126, 284]]) + med([[214, 214], [214, 284], [248, 284]])
    + rect(132, 160, 110, 56, { f: '#fff', r: 6 }) + texto(187, 183, 'Control', { a: 'middle', b: true }) + texto(187, 200, 'mide y ordena', { s: 11.5, a: 'middle' })
    + texto(194, 122, ['orden de', 'partida'], { s: 11.5, a: 'end' })
    + cont(46, 260, true) + cont(250, 260, false)
    + trazo('M124 306 H250', { g: 1.6, dash: '5 4' }) + `<path d="M179 298 L197 298 L188 313 Z" fill="#fff" stroke="${TINTA}" stroke-width="1.8" stroke-linejoin="round"/>` + texto(188, 330, 'enclavamiento', { s: 11.5, a: 'middle', b: true })
    + rect(84, 440, 232, 90, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(94, 460, ['Cargas', 'con', 'respaldo'], { b: true })
    + diferencial(163, 458, { polos: 4, h: 38 }) + automatico(252, 458, { h: 38 }) + automatico(272, 458, { h: 38 })
    + texto(94, 521, 'diferencial y automáticos', { s: 11.5 }) + barra(284, 510, 28, '', { pe: true }) + texto(278, 521, 'PE', { s: 11.5, a: 'end', b: true })
    + texto(200, 575, 'La protección (PE) no pasa por la transferencia', { s: 12, a: 'middle', b: true })
    + l.svg };
}

// Auto visto de lado, con la toma de carga adelante
const auto = (x, y) => trazo(`M${x} ${y + 44} q-2 -16 12 -19 l18 -4 q14 -20 34 -20 h26 q20 0 32 20 q16 2 18 10 v13 Z`, { f: '#dbe7f3', g: 2 }) + trazo(`M${x + 38} ${y + 20} q10 -12 24 -12 h6 v12 Z M${x + 74} ${y + 8} h14 q12 0 21 12 h-35 Z`, { f: '#fff', g: 1.4 })
  + [30, 112].map((d) => circ(x + d, y + 44, 12, { f: '#334155', g: 2 }) + circ(x + d, y + 44, 5, { f: '#e2e8f0', g: 1 })).join('');

export function dibujoCargador() {
  const l = leyenda(566, ['F', 'N', 'PE']);
  return { h: l.fin, alt: 'Cargador de auto eléctrico en modo 3: circuito exclusivo con automático bipolar, diferencial tipo B o tipo A con detección de 6 mA de corriente continua, y la protección directo al cargador', cuerpo:
    rect(12, 12, 376, 304, { f: '#f8fafc', r: 8, g: 1.8 }) + texto(22, 30, ['Tablero con la placa «Alimentación de infraestructura', 'de recarga de vehículos eléctricos IRVE»'], { s: 12, b: true })
    + rect(30, 60, 300, 12, { f: '#cfe0f6', b: '#1f5fbf', r: 3 }) + rect(30, 84, 300, 12, { f: '#fff', b: '#6b7785', r: 3 }) + texto(338, 70, 'fase', { s: 12, b: true }) + texto(338, 94, 'neutro', { s: 12, b: true })
    + hilo('F', [[70, 68], [70, 124]]) + hilo('N', [[106, 92], [106, 124]]) + hilo('F', [[256, 68], [256, 124]]) + hilo('N', [[280, 92], [280, 124]])
    + [[70, 66], [106, 90], [256, 66], [280, 90]].map(([x, y]) => circ(x, y, 3.4, { g: 1.2 })).join('')
    + hilo('F', [[70, 160], [70, 214]]) + hilo('N', [[106, 160], [106, 214]]) + hilo('F', [[70, 250], [70, 384]]) + hilo('N', [[106, 250], [106, 384]])
    + automatico(52, 120, { polos: 2, paso: 36, h: 44 }) + texto(134, 130, ['Automático', 'bipolar: 1,10 ×', 'la corriente', 'del cargador'], { s: 12 })
    + diferencial(52, 210, { polos: 2, paso: 31, h: 44 }) + texto(134, 226, ['Diferencial', 'tipo B, o tipo A', 'de 30 mA (*)'], { s: 12 })
    + automatico(244, 120, { polos: 2, paso: 24, h: 40 }) + texto(300, 136, ['protección', 'propia'], { s: 12 })
    + hilo('F', [[256, 160], [256, 198]]) + hilo('N', [[280, 160], [280, 198]])
    + rect(238, 196, 60, 42, { f: '#fff', r: 4 }) + texto(268, 214, 'DPS', { a: 'middle', b: true }) + texto(268, 229, 'tipo 2', { s: 11.5, a: 'middle' }) + texto(306, 206, ['obligatorio', 'en recarga', 'pública'], { s: 12 })
    + hilo('PE', [[268, 238], [268, 284]]) + barra(230, 284, 122, '', { pe: true }) + texto(222, 294, 'Barra PE', { s: 11.5, a: 'end', b: true })
    + hilo('PE', [[244, 296], [244, 342], [142, 342], [142, 384]]) + hilo('PE', [[338, 296], [338, 330]]) + tierra(338, 328)
    + rect(44, 384, 124, 120, { f: '#e2e8f0', r: 14, g: 2 }) + rect(66, 418, 80, 30, { f: '#e7f3e8', b: '#5b6775', g: 1.2, r: 5 }) + texto(106, 437, 'Modo 3', { s: 12, a: 'middle', b: true })
    + borne(70, 384, 'L') + borne(106, 384, 'N') + borne(142, 384, 'PE') + circ(106, 474, 14, { f: '#334155', g: 2 }) + texto(106, 521, 'Cargador (SAVE)', { a: 'middle', b: true })
    + trazo('M120 476 C190 520 200 430 246 470', { c: '#334155', g: 7 }) + auto(246, 430)
    + texto(196, 372, ['Circuito exclusivo:', 'uno por cargador'], { s: 12, b: true })
    + texto(12, 543, '(*) Tipo A solo si un equipo corta con fuga CC mayor a 6 mA', { s: 11.5 })
    + l.svg };
}

// ============================== 5. CCTV ==============================
const camaraBala = (cx, y) => rect(cx - 5, y - 10, 10, 12, { f: '#94a3b8', r: 2 }) + rect(cx - 34, y, 62, 28, { f: '#f8fafc', r: 8, g: 1.8 }) + rect(cx - 40, y + 3, 12, 22, { f: '#334155', r: 4 }) + circ(cx - 35, y + 14, 5, { f: '#8fb8dc', b: '#1f2933', g: 1 });
const camaraDomo = (cx, y) => rect(cx - 32, y - 8, 64, 10, { f: '#f8fafc', r: 3, g: 1.8 }) + trazo(`M${cx - 26} ${y + 2} a26 24 0 0 0 52 0 Z`, { f: '#cbd5e1', g: 1.8 }) + circ(cx, y + 11, 6, { f: '#334155', b: '#1f2933', g: 1 });
const puertos = (x, y, n, uso = []) => Array.from({ length: n }, (_, i) => rect(x + i * 22, y, 16, 13, { f: uso.includes(i) ? '#2f7fb8' : '#fff', r: 2, g: 1.2 })).join('');

// Orden T568B del conector RJ45: [color, ¿es el blanco con franja?, nombre]
export const T568B = [['#e8740c', true, 'bl./nar.'], ['#e8740c', false, 'naranja'], ['#2e9d3a', true, 'bl./ver.'], ['#1f5fbf', false, 'azul'], ['#1f5fbf', true, 'bl./azul'], ['#2e9d3a', false, 'verde'], ['#7a4a21', true, 'bl./café'], ['#7a4a21', false, 'café']];

export function dibujoCCTV() {
  const l = leyenda(572, [['U', 'Cable UTP (datos y PoE)'], ['NEGRA', 'Cordón de 220 V']]);
  const cordon = (pts) => hilo('NEGRA', pts, { w: 3 });
  return { h: l.fin, alt: 'Sistema de cámaras IP: cada cámara va con su cable UTP al switch PoE, el switch al grabador y al router, y una UPS alimenta los tres equipos', cuerpo:
    ducto([[200, 130], [200, 204]], 76)
    + hilo('U', [[70, 50], [70, 104], [178, 104], [178, 236]]) + hilo('U', [[200, 50], [200, 236]]) + hilo('U', [[330, 50], [330, 104], [222, 104], [222, 236]])
    + camaraDomo(70, 26) + camaraBala(200, 24) + camaraBala(330, 24)
    + texto(80, 74, 'interior', { s: 12 }) + texto(210, 74, 'exterior', { s: 12 }) + texto(340, 74, 'exterior', { s: 12 })
    + texto(12, 156, ['UTP: hasta 100 m', 'por cámara'], { b: true, s: 12 }) + texto(252, 156, ['Ducto solo de datos,', 'aparte de los 220 V'], { s: 12 })
    + rect(8, 200, 384, 288, { f: '#f8fafc', b: '#94a3b8', r: 8, g: 1.6 }) + texto(18, 216, 'Gabinete o rack', { s: 11.5, c: GRIS })
    + rect(32, 224, 344, 48, { f: '#fff', r: 5 }) + puertos(170, 236, 8, [0, 1, 2]) + texto(44, 253, 'Switch PoE', { b: true })
    + hilo('U', [[178, 200], [178, 242]]) + hilo('U', [[200, 200], [200, 242]]) + hilo('U', [[222, 200], [222, 242]])
    + hilo('U', [[108, 272], [108, 302]]) + hilo('U', [[292, 272], [292, 302]])
    + rect(32, 302, 152, 46, { f: '#fff', r: 5 }) + texto(108, 330, 'Grabador (NVR)', { b: true, a: 'middle' }) + rect(216, 302, 160, 46, { f: '#fff', r: 5 }) + texto(296, 330, 'Router (Internet)', { b: true, a: 'middle' })
    + cordon([[32, 410], [20, 410], [20, 248], [32, 248]]) + cordon([[20, 325], [32, 325]]) + nodo(20, 325) + cordon([[160, 380], [160, 364], [240, 364], [240, 348]])
    + rect(32, 380, 152, 60, { f: '#e2e8f0', r: 5 }) + texto(108, 406, 'UPS', { b: true, a: 'middle' }) + texto(108, 423, 'respaldo de los 3 equipos', { s: 11, a: 'middle' })
    + rect(268, 372, 72, 76, { r: 10 }) + circ(304, 410, 25, { f: '#fff' }) + [-12, 0, 12].map((d) => circ(304 + d, 410, 3.6, { f: TINTA, g: 0.5 })).join('')
    + cordon([[184, 410], [296, 410]]) + rect(286, 402, 20, 16, { f: '#1b1b1b', b: '#1b1b1b', r: 4 })
    + texto(304, 466, 'Enchufe con tierra', { b: true, a: 'middle' }) + texto(304, 481, 'con automático y diferencial', { s: 11, a: 'middle' })
    + texto(12, 510, 'Conector RJ45, orden T568B en las dos puntas', { b: true, s: 12 })
    + T568B.map(([c, franja, nombre], k) => { const x = 12 + k * 47.4; return rect(x, 520, 43, 14, { f: franja ? '#fff' : c, b: c, g: 1.6, r: 3 }) + (franja ? linea(x + 5, 527, x + 38, 527, { c, g: 4, d: '6 6' }) : '') + texto(x + 21.5, 546, `${k + 1} ${nombre}`, { s: 9.6, a: 'middle' }); }).join('')
    + l.svg };
}
