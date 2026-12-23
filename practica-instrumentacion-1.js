// Modo práctica, ruta Instrumentación, niveles 1 a 5: plano, lazo de 4 a 20 mA, escalado, lazo largo y Pt100. Los niveles
// 6 a 10 están en practica-instrumentacion-2.js. La planta es de agua potable rural. El RIC casi no trata estos temas: donde
// no hay un punto que citar, la regla dice «Criterio:» y de dónde sale (ISA-5.1-2024, ISA-5.4-1991, IEC 60751, NAMUR NE 43
// o el manual).
import { punto, aprueba, redes, corrientes, hayCable, colorCC, revisaOrden, ordenMal, num, elegida } from './practica-motor.js';
import * as D from './practica-dibujos.js';
import { rtdR, rtdT } from './automatizacion.js';

const { texto, rect, circ, linea, trazo, corre, TINTA, GRIS } = D;
const SENAL = '#c05a00';

// ============================== 1. El plano ==============================
export const TAGS1 = [
  { id: 'LT-101', n: 'LT-101', es: 'el transmisor de nivel', va: 'est' }, { id: 'LIC-101', n: 'LIC-101', es: 'el controlador e indicador de nivel', va: 'tab' },
  { id: 'LV-101', n: 'LV-101', es: 'la válvula que controla el nivel', va: 'val' }, { id: 'FT-102', n: 'FT-102', es: 'el transmisor de caudal', va: 'cau' },
  { id: 'PT-103', n: 'PT-103', es: 'el transmisor de presión', va: 'red' }, { id: 'LSLL-105', n: 'LSLL-105', es: 'el interruptor de nivel muy bajo', va: 'poz' },
];
export const LUG1 = [
  { id: 'poz', n: 'Junto al pozo', x: 112, y: 234, r: 24, q: 'al fondo del pozo' }, { id: 'cau', n: 'En la tubería, sobre el medidor', x: 100, y: 88, r: 24, q: 'en la tubería, donde se mide el caudal' },
  { id: 'tab', n: 'En el tablero', x: 172, y: 72, r: 24, q: 'en el tablero' }, { id: 'val', n: 'En la válvula', x: 212, y: 178, r: 24, q: 'en la válvula' },
  { id: 'est', n: 'En el estanque', x: 374, y: 100, r: 24, q: 'en el estanque' }, { id: 'red', n: 'En la salida al pueblo', x: 362, y: 204, r: 24, q: 'en la salida al pueblo' },
];
// Plano de la planta. en: tag puesto en cada lugar. nivel: de 0 a 1. orden: pasos marcados. anda: corre el agua y las señales
// viajan del transmisor al controlador y de ahí a la válvula. desde: el nivel antes de andar. mal: lugares o pasos equivocados.
// falla: lo que pasa por eso
export function plano({ en = {}, orden = [], nivel = 0.6, anda = false, desde = nivel, mal = [], falla = '' } = {}) {
  const X = 172; let s = D.fondoTecnico(296) + rect(130, 28, 88, 68, { f: '#fdf6ec', b: '#d8b98a', g: 1.4, r: 8 }) + texto(131, 23, 'Tablero', { s: 10.5, c: GRIS });
  // Señales, a trazos
  for (const d of [`M374 78 V12 H${X} V51`, `M${X} 93 V116`]) s += trazo(d, { c: SENAL, g: 1.8, dash: '7 5' }) + (anda ? D.viaja(d) : '');
  // Pozo con su bomba, tubería y estanque
  s += D.canieria([[46, 246], [46, 140], [236, 140], [236, 28], [298, 28], [298, 46]], { w: 9, agua: anda }) + D.canieria([[318, 138], [318, 250], [400, 250]], { w: 9, agua: anda });
  s += rect(18, 176, 56, 110, { f: '#e8dcc5', b: '#7a6a4a', g: 2, r: 2 }) + `<rect x="21" y="222" width="50" height="62" fill="${D.AGUA}" opacity="0.8"/>` + linea(46, 176, 46, 246, { c: '#9fb4c4', g: 9 }) + (anda ? corre('M46 240 V176', D.AGUA, 4.5, '9 7') : '') + D.bomba(46, 256, { r: 14, on: anda }) + texto(82, 196, 'Pozo', { s: 11.5, b: true });
  s += D.estanque(266, 46, 76, 92, nivel, { sigue: desde === nivel ? null : D.hacia(desde, nivel) }) + texto(304, 96, 'TK-101', { a: 'middle', b: true, s: 12 });
  s += rect(88, 128, 24, 24, { f: '#fff', b: '#475569', g: 1.8, r: 2 }) + texto(100, 144.5, 'M', { s: 12.5, a: 'middle', b: true }) + linea(100, 108, 100, 128, { g: 1.6 }) + D.valvula(X, 140, { r: 13 }) + linea(184, 148, 196, 162, { g: 1.4 });
  s += linea(342, 100, 355, 100, { g: 1.6 }) + linea(362, 224, 362, 244, { g: 1.6 }) + linea(74, 234, 92, 234, { g: 1.6 }) + texto(394, 272, 'Al pueblo', { s: 11.5, a: 'end', b: true });
  for (const l of LUG1) {
    const tag = en[l.id];
    const plc = l.id === 'tab';
    if (tag) s += D.globo(l.x, l.y, tag, { panel: plc, compartido: plc }); else s += (plc ? rect(l.x - 21, l.y - 21, 42, 42, { f: '#fff', b: '#0a68e8', g: 2, r: 1 }) : '') + circ(l.x, l.y, 20, { f: '#fff', b: '#0a68e8', g: 2, d: '5 4' }) + (plc ? linea(l.x - 20, l.y, l.x + 20, l.y, { c: '#0a68e8', g: 1.4 }) : '');
  }
  for (const l of LUG1) if (mal.includes(l.id)) s += D.late(circ(l.x, l.y, 25, { f: 'none', b: D.MAL, g: 3.4 }));
  orden.forEach(([x, y], i) => { s += (mal.includes(i) ? D.late(circ(x, y, 15, { f: '#ffb4a8', b: 'none', g: 0 })) : '') + D.marca(x, y, i + 1, { f: mal.includes(i) ? D.MAL : '#c05a00', r: 10 }); });
  return s + (falla ? D.etiqueta(222, 226, falla, { f: D.MAL, s: 12 }) : '');
}
function dibPlano(r, { viva = false, hecho = false } = {}) {
  const en = {}; for (const t of TAGS1) if (r[t.id]) en[r[t.id]] = t.id;
  // Con un nombre cambiado, el que va a terreno no encuentra el instrumento
  const mal = viva ? TAGS1.filter((t) => r[t.id] && r[t.id] !== t.va) : []; const busca = mal.length ? D.minero(222, 284) : '';
  return { h: 296, cuerpo: plano({ en, anda: hecho, mal: mal.map((t) => r[t.id]), falla: mal.length ? `¿Dónde está ${mal[0].n}?` : '' }) + busca, alt: `Plano de la planta: pozo con bomba, tubería con medición de caudal, válvula, estanque y salida al pueblo. ${LUG1.map((l) => `${l.n}: ${en[l.id] || 'vacío'}`).join('. ')}.` };
}
export const COMPLETO = Object.fromEntries(TAGS1.map((t) => [t.va, t.id]));
const PASO1 = { niv: [304, 118], mide: [350, 78], comp: [148, 52], sal: [186, 106], abre: [150, 158], sube: [252, 42] };
const CARTAS1 = [{ id: 'comp', n: 'LIC-101 compara con el nivel pedido' }, { id: 'abre', n: 'LV-101 abre más' }, { id: 'niv', n: 'El pueblo gasta agua y el nivel baja' }, { id: 'sube', n: 'Entra más agua y el nivel vuelve' }, { id: 'mide', n: 'LT-101 mide y su corriente baja' }, { id: 'sal', n: 'LIC-101 cambia su salida' }];
// Los dos pasos de la primera regla que se saltó, para marcarlos en el dibujo
export const pasosMal = (viva, r, reglas) => ((viva && ordenMal(r, reglas)[0]?.slice(0, 2)) || []).map((id) => r.indexOf(id));
const LAZO = 'Criterio: el RIC no trata los lazos de control. Todos siguen el mismo camino: medir, comparar, corregir y volver a medir.';
const REGLAS1 = [
  ['niv', 'mide', 'El transmisor no se adelanta: su corriente cambia cuando el nivel ya cambió.', LAZO], ['mide', 'comp', 'El controlador comparó una medida que todavía no le llegaba.', LAZO],
  ['comp', 'sal', 'El controlador movió su salida sin saber si faltaba o sobraba agua.', LAZO], ['sal', 'abre', 'La válvula no abre sola: espera la señal del controlador.', LAZO], ['abre', 'sube', 'El nivel no vuelve si antes no entra más agua.', LAZO],
];
const I1 = {
  id: 'i1', titulo: 'El plano habla', sub: 'Símbolos y lazo de control', pieza: 'El plano de la planta',
  orden: 'Llegaste a una planta de agua potable rural. El plano perdió los nombres de los instrumentos y hay que ponerlos de nuevo antes de tocar un cable.',
  datos: [['Primera letra', 'L nivel, F caudal, P presión'], ['Las que siguen', 'T transmite, I indica, C controla, V válvula, S interruptor, LL muy bajo'], ['Globo en un cuadrado', 'Es una función del PLC y se ve en la pantalla'], ['Mismo número', 'Mismo lazo']],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Pon los nombres', pide: 'Toca un nombre y después el globo donde va.', boton: 'Revisar el plano', logro: 'El plano volvió a servir: cualquiera encuentra cada instrumento.', piezas: TAGS1.map((t) => ({ id: t.id, n: t.n })), lugares: LUG1, cabe: 1, dibujo: dibPlano,
      solucion: Object.fromEntries(TAGS1.map((t) => [t.id, t.va])),
      pistas: ['LT, LIC y LV comparten el número 101: son del mismo lazo.', 'El único globo dentro de un cuadrado es del PLC. Ahí va el que controla.', 'LSLL avisa cuando queda muy poca agua. ¿Dónde hace falta ese aviso para cuidar la bomba?'],
      revisar: (r) => TAGS1.map((t) => { const l = LUG1.find((x) => x.id === r[t.id]); return punto(r[t.id] === t.va, `${t.n} está en su lugar`, `${t.n} es ${t.es} y quedó ${l.q}. El que vaya a terreno a buscarlo no lo encuentra.`, 'Criterio: el RIC no trata los planos de instrumentación. La primera letra es lo que se mide y las siguientes dicen qué hace (ISA-5.1-2024, tabla 1). El número es el del lazo.'); }),
    },
    {
      tipo: 'ordenar', titulo: 'Sigue el lazo', pide: 'El pueblo abre las llaves. Ordena lo que pasa, de principio a fin.', boton: 'Hacer andar el lazo', logro: 'El nivel bajó, el lazo corrigió y el estanque volvió a su valor.', tarjetas: CARTAS1, solucion: ['niv', 'mide', 'comp', 'sal', 'abre', 'sube'],
      dibujo: (r, { viva = false, hecho = false } = {}) => ({ h: 296, cuerpo: plano({ en: COMPLETO, orden: r.map((id) => PASO1[id]), anda: hecho, desde: 0.35, nivel: hecho ? 0.6 : viva ? 0.04 : 0.35, mal: pasosMal(viva, r, REGLAS1), falla: viva && !hecho ? 'El nivel sigue bajando' : '' }), alt: `Plano de la planta con el lazo de nivel 101. Pasos marcados: ${r.length}.` }),
      pistas: ['Parte por lo que cambia en el proceso, no en el tablero.', 'El transmisor informa, el controlador decide y la válvula actúa.'],
      revisar: revisaOrden(REGLAS1, { niv: 'el cambio de nivel', mide: 'la medición', comp: 'la comparación', sal: 'el cambio de la salida', abre: 'el movimiento de la válvula', sube: 'la vuelta del nivel' }),
    },
  ],
  aprendiste: ['Criterio: ISA-5.1-2024, tabla 1. La primera letra es la variable y las demás, la función. LT mide y transmite el nivel, LIC lo indica y controla, LV es su válvula.', 'Criterio: ISA-5.1-2024, 3.1.57. El tag se arma con el número del lazo: los instrumentos del mismo lazo lo comparten.', 'Criterio: ISA-5.1-2024, tabla 2. Globo solo, en terreno. Con una raya, a la vista en el tablero principal. Dentro de un cuadrado, función de un PLC o un DCS.', 'El RIC no trata los planos de instrumentación ni los lazos de control.'],
  enlaces: [['isa', 'Letras de los instrumentos (ISA 5.1)'], ['esquemas/transmisor-2h', 'Transmisor de 2 hilos a un PLC']],
};

// ============================== 2. Lazo de 2 hilos ==============================
const B2 = {
  fp: { x: 52, y: 92, n: '+', d: 'abajo', de: 'Más 24 volts de la fuente' }, fm: { x: 100, y: 92, n: '−', d: 'abajo', de: 'Cero volts de la fuente' },
  q1: { x: 166, y: 92, n: '', d: 'abajo', de: 'Entrada del fusible' }, q2: { x: 222, y: 92, n: '', d: 'abajo', de: 'Salida del fusible' },
  tp: { x: 316, y: 112, n: '+', d: 'abajo', de: 'Borne más del transmisor' }, tm: { x: 364, y: 112, n: '−', d: 'abajo', de: 'Borne menos del transmisor' },
  ap: { x: 48, y: 198, n: 'AI+', l: 'abajo', d: 'arriba', de: 'Entrada analógica, borne más' }, am: { x: 100, y: 198, n: 'AI−', l: 'abajo', d: 'arriba', de: 'Entrada analógica, borne menos' },
  sp: { x: 196, y: 206, n: '', d: 'abajo', dd: { fm: 'izq', am: 'izq' }, de: 'Pantalla del cable, extremo del tablero' }, sc: { x: 326, y: 206, n: '', d: 'abajo', de: 'Pantalla del cable, extremo del transmisor' },
  pe: { x: 196, y: 272, n: '', d: 'arriba', de: 'Barra de tierra del tablero' },
};
export const MA2 = 12; // el estanque está a la mitad
// Qué circula por la entrada analógica según los cables
export function estadoLazo2(cs) {
  const red = redes(cs, [['q1', 'q2']]); const abierta = redes(cs);
  const P = (x) => red.juntos(x, 'fp'); const Z = (x) => red.juntos(x, 'fm');
  if (P('fm')) return { tipo: 'corto', mA: 0 };
  if ((P('ap') && Z('am')) || (P('am') && Z('ap'))) return { tipo: 'directa', mA: 96 };
  const serieT = (a, b) => red.juntos(a, b);
  const sinFusible = abierta.juntos('fp', 'tp') || abierta.juntos('fp', 'ap') || abierta.juntos('fp', 'tm');
  if (P('tp') && Z('tm')) return { tipo: 'sinEntrada', mA: 0, sinFusible }; // también si la entrada quedó puenteada
  if (P('tp') && serieT('tm', 'ap') && Z('am')) return { tipo: 'bien', mA: MA2, sinFusible };
  if (P('tp') && serieT('tm', 'am') && Z('ap')) return { tipo: 'entradaInvertida', mA: -MA2, sinFusible };
  if ((P('tm') && serieT('tp', 'ap') && Z('am')) || (P('tm') && Z('tp')) || (P('tm') && serieT('tp', 'am') && Z('ap'))) return { tipo: 'txInvertido', mA: 0, sinFusible };
  if ((P('ap') && serieT('am', 'tp') && Z('tm')) || (P('am') && serieT('ap', 'tp') && Z('tm'))) return { tipo: 'entradaArriba', mA: MA2, sinFusible };
  return { tipo: 'abierto', mA: 0, sinFusible };
}
const pantallaBien = (cs) => { const r = redes(cs); return { tablero: r.juntos('sp', 'pe'), campo: r.con('sc').length > 1, cero: ['fm', 'am'].some((x) => ['sp', 'sc', 'pe'].some((y) => r.juntos(x, y))), otra: ['fp', 'q1', 'q2', 'tp', 'tm', 'ap'].some((x) => r.juntos(x, 'sp') || r.juntos(x, 'sc') || r.juntos(x, 'pe')) }; };
function dibLazo2(r, { viva = false } = {}) {
  const e = estadoLazo2(r); const on = viva && ['bien', 'entradaInvertida', 'entradaArriba', 'sinEntrada'].includes(e.tipo);
  let s = D.fondoPared(312, { tono: '#eef4f8' }) + D.cuerpo(8, 10, 246, 292, { f: '#fbfcfd', g: 2.2, r: 12 }) + texto(20, 30, 'Tablero de la caseta', { b: true, s: 12.5 });
  s += D.cuerpo(22, 42, 108, 66, { f: '#eef2f6', r: 8 }) + texto(76, 62, 'Fuente 24 V', { s: 12, a: 'middle', b: true }) + circ(120, 52, 3.6, { f: viva && e.tipo !== 'corto' ? '#37c871' : '#94a3b8', g: 1 });
  s += D.cuerpo(148, 42, 94, 66, { f: '#eef2f6', r: 8 }) + texto(194, 62, 'Fusible', { s: 12, a: 'middle', b: true }) + linea(166, 92, 222, 92, { c: viva && e.tipo === 'corto' ? D.MAL : TINTA, g: 1.6 }) + rect(180, 86, 28, 12, { f: '#fff', g: 1.6, r: 3 });
  s += D.cuerpo(20, 178, 118, 116, { f: '#eef2f6', r: 8 }) + D.pantalla(30, 230, 98, 34, viva ? (e.tipo === 'directa' ? '> 22' : num(e.mA)) : '—', { u: viva ? 'mA' : '', s: 17, c: viva && e.tipo !== 'bien' ? '#ffb4a8' : '#9ff2b8' }) + texto(78, 288, 'Entrada del PLC', { s: 12, a: 'middle', b: true });
  s += rect(168, 266, 74, 12, { f: '#cfe8d2', b: '#2e7d32', g: 1.6, r: 3 }) + texto(205, 294, 'Tierra', { s: 12, a: 'middle', b: true });
  // Cable apantallado
  s += rect(196, 196, 130, 20, { f: '#d5dbe2', b: '#94a3b8', g: 1.4, r: 10 }) + [0, 1, 2, 3, 4, 5].map((i) => linea(214 + i * 18, 197, 224 + i * 18, 215, { c: '#aab4bf', g: 1.4 })).join('') + texto(202, 232, 'Pantalla', { s: 11, c: GRIS }) + texto(202, 245, 'del cable', { s: 11, c: GRIS });
  // Transmisor en el estanque
  s += `<rect x="288" y="232" width="112" height="80" fill="${D.AGUA}" opacity="0.5"/>` + linea(288, 232, 400, 232, { c: '#2f7fb8', g: 2 }) + linea(340, 130, 340, 262, { c: '#64748b', g: 5 }) + rect(330, 256, 20, 28, { f: '#cbd5e1', b: '#475569', g: 1.8, r: 5 });
  s += D.cuerpo(288, 34, 104, 100, { f: '#2f5f86', b: '#163b58', g: 2, r: 22 }) + D.pantalla(306, 46, 68, 28, on ? '50' : '—', { u: on ? '%' : '', s: 15 }) + texto(340, 28, 'LT-101', { s: 12.5, a: 'middle', b: true }) + rect(300, 84, 80, 44, { f: '#e8eef4', b: '#163b58', g: 1.4, r: 8 });
  if (viva && e.tipo === 'corto') s += D.chispa(194, 92, 1.6);
  if (viva && e.tipo === 'directa') s += D.chispa(79, 206, 0.95);
  return { h: 312, cuerpo: s, alt: `Fuente de 24 V, fusible y entrada analógica en el tablero, y transmisor de nivel en el estanque, con ${r.length} cables. ${viva ? `La entrada recibe ${num(e.mA)} mA.` : ''}` };
}
// La hoja del lazo. t: lo que queda escrito en ella
const H2 = [
  { id: 'tit', n: 'Título', caja: [12, 252, 376, 34], ops: [{ id: 'lam', n: 'Lazo 101, lámina 3 de 12', d: 'Dónde va en la carpeta', t: ['Lazo 101, lámina 3 de 12'] }, { id: 'fun', n: 'Lazo 101, nivel del estanque TK-101', d: 'Qué mide', t: ['Lazo 101, nivel del estanque TK-101'] }] },
  { id: 'cab', n: 'Cable', caja: [96, 56, 116, 42], ops: [{ id: 'tip', n: 'Apantallado, 2 × 1 mm²', d: 'Qué cable es', t: ['Apantallado', '2 × 1 mm²'] }, { id: 'num', n: 'C-101, par 1', d: 'Cuál es', t: ['Cable C-101', 'par 1'] }] },
  { id: 'pan', n: 'Pantalla', caja: [96, 164, 116, 56], ops: [{ id: 'nad', n: 'Sin anotar', d: 'Se ve en el dibujo que la tiene', t: ['Pantalla'] }, { id: 'tie', n: 'Aislada en el transmisor', d: 'A tierra en el tablero', t: ['Pantalla aislada', 'en este extremo'], tierra: true }] },
  { id: 'bor', n: 'Bornes del tablero', caja: [220, 164, 76, 56], ops: [{ id: 'tab', n: 'Tablero de la caseta', d: 'Adónde llega', t: ['Tablero', 'caseta'] }, { id: 'reg', n: 'Regleta X1, bornes 5 y 6', d: 'En qué punto', t: ['Regleta X1', '5 y 6'] }] },
  { id: 'ene', n: 'Energía', caja: [276, 32, 112, 46], ops: [{ id: 'con', n: '24 V CC, 20 mA', d: 'Cuánto consume', t: ['24 V CC', '20 mA'] }, { id: 'cor', n: '24 V CC, fusible F1', d: 'De dónde sale', t: ['24 V CC', 'fusible F1'] }] },
];
const SIRVE2 = { tit: 'fun', cab: 'num', pan: 'tie', bor: 'reg', ene: 'cor' };
function dibHoja(r, { viva = false, hecho = false } = {}) {
  // Los trazos van como circula la corriente: sale por el borne 5 y vuelve por el 6. Con la hoja lista, se ve pasar
  const o = Object.fromEntries(H2.map((h) => [h.id, elegida(h, r)])); const T = '#c05a00'; const a = (d) => trazo(d, { c: T, g: 1.8, dash: '6 4' }) + (hecho ? D.viaja(d) : '');
  let s = `<rect width="400" height="300" fill="#dfe5ea"/>` + rect(6, 6, 388, 286, { f: '#fffef9', b: '#475569', g: 1.6, r: 2 }) + linea(214, 6, 214, 246, { c: '#94a3b8', g: 1.2 }) + linea(6, 246, 394, 246, { c: '#475569', g: 1.4 }) + linea(6, 28, 394, 28, { c: '#94a3b8', g: 1.2 });
  s += texto(108, 22, 'Terreno', { s: 12, a: 'middle', b: true }) + texto(304, 22, 'Tablero', { s: 12, a: 'middle', b: true });
  // Estanque, transmisor y su cable hasta la regleta
  s += D.estanque(18, 150, 52, 56, 0.5) + texto(44, 222, 'TK-101', { s: 11, a: 'middle', c: GRIS }) + linea(44, 146, 44, 154, { g: 1.6 }) + D.globo(44, 122, 'LT-101', { r: 23 });
  for (const [y, t, k] of [[112, '+', '5'], [136, '−', '6']]) s += rect(68, y - 9, 16, 18, { f: '#fff', g: 1.4, r: 1 }) + texto(76, y + 4.5, t, { s: 13, a: 'middle', b: true }) + a(t === '+' ? `M248 ${y} H84` : `M84 ${y} H248`) + rect(248, y - 9, 22, 18, { f: '#fff', g: 1.4, r: 1 }) + (o.bor?.id === 'reg' ? texto(259, y + 4.5, k, { s: 12, a: 'middle', b: true }) : '');
  s += [104, 200].map((x) => `<ellipse cx="${x}" cy="124" rx="7" ry="23" fill="none" stroke="${T}" stroke-width="1.6"/>`).join('') + rect(248, 147, 22, 14, { f: '#fff', g: 1.4, r: 1 });
  if (o.pan?.tierra) s += trazo('M200 147 V154 H248', { c: T, g: 1.8, dash: '6 4' }) + texto(259, 158.5, 'T', { s: 11.5, a: 'middle', b: true });
  // La energía entra por el 5 y la señal vuelve por el 6 a la entrada del PLC
  s += a('M300 80 V112 H270') + a('M270 136 H318') + D.globo(342, 136, 'LIC-101', { r: 24, panel: true, compartido: true }) + texto(342, 178, 'Entrada AI0', { s: 11, a: 'middle', c: GRIS }) + texto(342, 191, 'del PLC', { s: 11, a: 'middle', c: GRIS });
  for (const h of H2) {
    const [x, y, w, alto] = h.caja; const t = o[h.id]?.t; s += rect(x, y, w, alto, { f: t ? '#f1f6fb' : '#fff', b: '#94a3b8', g: 1, r: 5, d: t ? '' : '4 3' });
    if (t) t.forEach((q, i) => { s += texto(x + w / 2, y + alto / 2 + 4.4 + (i - (t.length - 1) / 2) * 14, q, { s: 12, a: 'middle', b: i === 0 }); });
    // El que llega de noche con esta hoja no encuentra ese dato
    if (viva && t && o[h.id].id !== SIRVE2[h.id]) s += D.late(rect(x, y, w, alto, { f: 'none', b: D.MAL, g: 3.4, r: 5 })) + D.marca(x + w - 9, y + 5, '?', { f: D.MAL, r: 10 });
  }
  return { h: 300, cuerpo: s, alt: `Hoja del lazo 101, con el transmisor en terreno y la regleta y el PLC en el tablero. ${H2.map((h) => `${h.n}: ${o[h.id]?.n || 'sin completar'}`).join('. ')}.` };
}
const I2 = {
  id: 'i2', titulo: 'El primer lazo', sub: 'Transmisor de 2 hilos, 4 a 20 mA', pieza: 'El transmisor de nivel',
  orden: 'El transmisor del estanque ya está montado. Tiene dos hilos: por ellos recibe la energía y por los mismos manda la medida. Cabléalo hasta el PLC y deja su hoja al día.',
  datos: [['Fuente', '24 V CC'], ['Transmisor', 'Necesita 12 V o más entre sus bornes'], ['Entrada del PLC', '250 Ω, para 4 a 20 mA'], ['Estanque', 'A la mitad: debe leer 12 mA']],
  etapas: [
    {
      tipo: 'cablear', titulo: 'Cablea el lazo', pide: 'Une los aparatos en serie: un solo camino que sale del +24 V y vuelve al 0 V. No olvides la pantalla.', boton: 'Energizar el lazo', logro: 'El PLC lee 12 mA: el estanque está a la mitad.',
      bornes: B2, hilos: ['P', 'S', 'M', 'PE'], dibujo: dibLazo2,
      solucion: [{ a: 'fp', b: 'q1', k: 'P' }, { a: 'q2', b: 'tp', k: 'P' }, { a: 'tm', b: 'ap', k: 'S' }, { a: 'am', b: 'fm', k: 'M' }, { a: 'sp', b: 'pe', k: 'PE' }],
      vivos: (r) => (['bien', 'entradaInvertida', 'entradaArriba', 'sinEntrada'].includes(estadoLazo2(r).tipo) ? corrientes(r, { fp: 24, fm: 0 }, [['tp', 'tm', 1750], ['ap', 'am', 250]], [['q1', 'q2']]) : []),
      pistas: ['El camino es: +24 V, fusible, borne + del transmisor, borne − del transmisor, AI+, AI− y 0 V.', 'La pantalla no es un conductor de la señal. Se conecta a tierra en un solo extremo, el del tablero.'],
      revisar(r) {
        const e = estadoLazo2(r); const p = pantallaBien(r); const verde = r.some((c) => c.k === 'PE' && !(['sp', 'pe', 'sc'].includes(c.a) && ['sp', 'pe', 'sc'].includes(c.b)));
        const RED = 'Criterio: el RIC no trata cómo se conecta un transmisor a un PLC. Mandan el manual del transmisor y el de la entrada.';
        const ps = [
          punto(e.tipo !== 'corto', 'El lazo está libre de cortos', '¡Chispazo! Uniste el +24 V con el 0 V. La fuente se protege y todos los instrumentos del tablero se apagan.', 'Criterio: antes de energizar, mide que no haya continuidad entre +24 V y 0 V.'),
          punto(e.tipo !== 'directa', 'La entrada del PLC no recibe los 24 V directos', 'Conectaste la entrada directo a los 24 V. Con 250 Ω pasan 96 mA por una entrada hecha para 20 mA y se quema.', 'Criterio: es la ley de Ohm, 24 V ÷ 250 Ω = 96 mA. El transmisor siempre va en serie: es el que limita la corriente.'),
          punto(!['txInvertido', 'abierto', 'sinEntrada'].includes(e.tipo), 'Circulan entre 4 y 20 mA por la entrada', e.tipo === 'txInvertido' ? 'El transmisor quedó con el + y el − al revés. No enciende y la entrada lee 0 mA.' : e.tipo === 'sinEntrada' ? 'El transmisor enciende, pero su corriente vuelve a la fuente sin pasar por la entrada. El PLC lee 0 mA.' : 'El camino está cortado: la entrada lee 0 mA y el PLC avisa falla.', `${RED} Bajo 3,6 mA el lazo se considera en falla (NAMUR NE 43).`),
          punto(e.tipo !== 'entradaInvertida', 'La corriente entra por AI+', 'Entra por AI− y sale por AI+: el PLC lee −12 mA y avisa falla.', RED),
          punto(e.tipo !== 'entradaArriba', 'La entrada va del lado del 0 V', 'La entrada quedó a 24 V del cero. En muchas tarjetas los negativos están unidos por dentro, así que la corriente se escapa por otra entrada.', 'Criterio: con entradas no aisladas, el borne − va al 0 V. Revisa el manual de la tarjeta.'),
          punto(e.tipo === 'corto' || !e.sinFusible, 'El lazo tiene su fusible', 'Un corto en el cable del estanque bota la fuente y se apagan todos los instrumentos a la vez.', 'Criterio: un fusible por lazo en el +24 V evita que un corto en un cable deje sin energía a los demás.'),
          punto(p.tablero && !p.campo && !p.otra, 'La pantalla va a tierra en un solo extremo', p.otra ? 'La pantalla quedó unida a un conductor del lazo.' : p.campo ? 'La pantalla quedó conectada en el lado del estanque. Entre las dos tierras circula corriente por la pantalla y la lectura tiembla.' : 'La pantalla quedó suelta. Cuando parte la bomba, la lectura salta.', 'Criterio: la pantalla se conecta a tierra solo en el tablero. En el transmisor queda cortada y aislada.'),
          punto(!verde, 'El verde queda solo para la tierra', 'Dejaste un conductor verde con 24 V. El próximo va a creer que es tierra.', 'El verde y el verde con amarillo son solo para conductores de protección (RIC N°04, 5.33).'),
          punto(!p.cero, 'El 0 V quedó separado de la tierra', 'Funciona, pero pusiste a tierra el 0 V de la fuente y nadie lo pidió.', 'Si los 24 V son una medida de protección, el circuito no se pone a tierra (RIC N°05, 8.6.2 b). Criterio: si no lo son, lo deciden los manuales de la fuente y de la tarjeta.', { aviso: true }),
        ];
        return aprueba(ps) && !p.cero ? [...ps, colorCC(r, [['fp', 'P'], ['tp', 'P'], ['ap', 'S'], ['fm', 'M'], ['sp', 'PE']])] : ps;
      },
    },
    {
      tipo: 'montar', titulo: 'Deja la hoja del lazo', pide: 'Completa el diagrama de lo que cableaste. Quien venga de noche a buscar una falla solo va a tener esta hoja.', boton: 'Entregar la hoja', logro: 'Con esta hoja cualquiera encuentra el cable, los bornes y dónde cortar la energía.', huecos: H2, dibujo: dibHoja, solucion: SIRVE2,
      pistas: ['Imagina que no conoces la planta. ¿Con ese dato encuentras el cable correcto entre muchos iguales?', 'Para cambiar el transmisor hay que quitarle la energía sin apagar lo demás. La hoja tiene que decir dónde.'],
      revisar(r) {
        const PUNTO = 'Criterio: cada conexión va de punta a punta, con el número o el color de su cable, sus bornes y sus tierras (ISA-5.4-1991, 5.2, número 4).';
        return [
          punto(r.tit === 'fun', 'El título dice qué hace el lazo', 'Llaman porque «el 101 está malo». El título no dice qué mide y nadie se atreve a sacarlo de servicio.', 'Criterio: el título cuenta con palabras qué hace el lazo (ISA-5.4-1991, 5.2, número 2).'),
          punto(r.cab === 'num', 'El cable se puede encontrar', 'En la bandeja hay once cables apantallados iguales. El técnico soltó el de otro lazo y apagó la bomba.', PUNTO),
          punto(r.pan === 'tie', 'La hoja muestra dónde va a tierra la pantalla', 'El que cambió el transmisor vio la pantalla suelta y la conectó ahí. Quedó a tierra en los dos extremos y la lectura tiembla.', `${PUNTO} En su figura 2, la pantalla va a tierra en el tablero y en el transmisor queda doblada y encintada.`),
          punto(r.bor === 'reg', 'Se sabe en qué bornes medir', 'El tablero tiene cuarenta bornes. Para medir hubo que seguir el cable con la mano, con todo energizado.', PUNTO),
          punto(r.ene === 'cor', 'Se sabe dónde cortar la energía', 'Hay que cambiar el transmisor y la hoja no dice dónde se corta. Apagaron el tablero entero y el pueblo quedó sin agua.', 'Criterio: de cada fuente se anota la tensión y el circuito o el corte (ISA-5.4-1991, 5.2, número 6).'),
        ];
      },
    },
  ],
  aprendiste: ['Criterio: en un lazo de 2 hilos la fuente, el fusible, el transmisor y la entrada van en serie. La misma corriente pasa por todos.', 'Criterio: 4 mA es el mínimo de la medida y 20 mA el máximo. Con 0 mA el lazo está cortado: por eso se parte en 4.', 'Criterio: la hoja del lazo lleva título, tags, cables, bornes, tierras, ubicación y energía (ISA-5.4-1991, 5.2).', 'Los instrumentos montados en el tablero se alimentan de circuitos independientes, con protección de 10 A como máximo (RIC N°02, 6.2.15).', 'Si los 24 V son una medida de protección, la fuente es aislada y el circuito no se pone a tierra (RIC N°05, 8.6.2 a y b).'],
  enlaces: [['esquemas/transmisor-2h', 'Transmisor de 2 hilos a un PLC'], ['isa', 'Qué lleva un diagrama de lazo'], ['senal-analogica', 'Señal de 4 a 20 mA']],
};

// ============================== 3. Escalar ==============================
export const GAMMA = 9.8; // kPa por metro de agua
export const TANQUE3 = 4; // m
// Lo que muestra el PLC, en m, con el agua a h metros y el sensor «bajo» metros más abajo que el fondo
export function lectura3({ lrv, urv }, h, bajo = 0) {
  const P = GAMMA * (h + bajo); const mA = urv === lrv ? 0 : 4 + (16 * (P - lrv)) / (urv - lrv);
  const real = Math.max(3.8, Math.min(20.5, mA)); // fuera de rango el transmisor se queda en 3,8 o 20,5 mA
  return { P, mA: real, m: ((real - 4) / 16) * TANQUE3, tope: real !== mA };
}
const dibEscalar = (bajo) => (r, { viva = false } = {}) => {
  let s = D.fondoTecnico(270); const casos = [[0, 'Vacío', 14], [TANQUE3 / 2, 'A la mitad', 146], [TANQUE3, 'Lleno', 278]];
  for (const [h, t, x] of casos) {
    const L = lectura3(r, h, bajo); const ok = Math.abs(L.m - h) < 0.06;
    s += texto(x + 54, 22, t, { a: 'middle', b: true, s: 13 }) + D.estanque(x + 14, 32, 80, 84, h / TANQUE3);
    if (bajo) s += linea(x + 54, 116, x + 54, 136, { c: '#4aa8d8', g: 6 });
    const senal = `M${x + 54} ${bajo ? 150 : 118} V162`; s += trazo(senal, { c: SENAL, g: 1.8, dash: '4 4' }) + (viva ? D.viaja(senal) : '');
    s += rect(x + 45, bajo ? 136 : 104, 18, 13, { f: '#2f5f86', b: '#163b58', g: 1.6, r: 3 });
    s += D.pantalla(x + 2, 162, 104, 32, num(L.m, 2), { u: 'm', s: 18, c: ok ? '#9ff2b8' : '#ffb4a8' }) + texto(x + 54, 212, `${num(L.mA)} mA`, { a: 'middle', b: true, s: 12.5 }) + texto(x + 54, 229, `${num(L.P)} kPa`, { a: 'middle', s: 12, c: GRIS }) + texto(x + 54, 246, `real ${num(h, 0)} m`, { a: 'middle', s: 12, c: GRIS });
  }
  s += texto(200, 264, bajo ? 'El sensor está en la caseta, 1 m más abajo que el fondo' : 'El sensor está al fondo del estanque', { a: 'middle', s: 12 });
  return { h: 270, cuerpo: s, alt: casos.map(([h, t]) => `Estanque ${t.toLowerCase()}, ${num(h, 0)} m: el PLC muestra ${num(lectura3(r, h, bajo).m, 2)} m`).join('. ') };
};
const CTRL3 = [{ id: 'lrv', n: 'Presión para 4 mA', t: 'rango', min: 0, max: 24.5, paso: 4.9, u: 'kPa' }, { id: 'urv', n: 'Presión para 20 mA', t: 'rango', min: 19.6, max: 63.7, paso: 4.9, u: 'kPa' }];
const revisa3 = (bajo) => (r) => {
  const [v, m, l] = [0, TANQUE3 / 2, TANQUE3].map((h) => lectura3(r, h, bajo)); const E = 0.06;
  const COL = 'Criterio: una columna de agua pesa 9,8 kPa por metro. El RIC no trata el escalado de señales.';
  return [
    punto(Math.abs(v.m) < E, 'Con el estanque vacío marca cero', v.m > 0 ? `Con el estanque vacío el PLC cree que quedan ${num(v.m)} m. La bomba no parte y el pueblo se queda sin agua.` : 'Los primeros metros de agua no se ven: el PLC cree que está vacío.', bajo ? `${COL} El tramo de 1 m entre el fondo y el sensor siempre está lleno: esos 9,8 kPa son el cero.` : `${COL} Vacío son 0 kPa.`),
    punto(Math.abs(l.m - TANQUE3) < E, 'Con el estanque lleno marca 4 m', l.m < TANQUE3 ? `Con el estanque lleno el PLC cree que hay ${num(Math.max(0, l.m))} m. Sigue pidiendo agua y el estanque rebalsa.` : 'El transmisor se satura antes de tiempo: los últimos metros se ven todos como lleno.', bajo ? `${COL} Lleno son 5 m de agua sobre el sensor: 49 kPa.` : `${COL} 4 m son 39,2 kPa.`),
    punto(Math.abs(m.m - TANQUE3 / 2) < E, 'A la mitad marca 2 m', `Con 2 m de agua marca ${num(Math.max(0, m.m), 2)} m.`, 'Criterio: la escala es una recta. Si calzan el cero y el máximo, calza todo lo del medio: a la mitad son 12 mA.'),
  ];
};
const I3 = {
  id: 'i3', titulo: 'Cuatro metros de agua', sub: 'Escalar un transmisor de nivel', pieza: 'La lectura del estanque',
  orden: 'El lazo funciona, pero la pantalla muestra cualquier cosa. El transmisor mide presión: tienes que decirle a qué presión manda 4 mA y a cuál 20 mA.',
  datos: [['Estanque', '4 m de alto'], ['Agua', '9,8 kPa por cada metro'], ['En el PLC', '4 mA es 0 m y 20 mA es 4 m']],
  etapas: [
    { tipo: 'ajustar', titulo: 'Ajusta el rango', pide: 'Mueve los dos valores hasta que la pantalla diga lo mismo que el estanque en los tres casos.', boton: 'Dejar en servicio', logro: 'La pantalla dice lo mismo que el estanque.', controles: CTRL3, inicial: { lrv: 0, urv: 58.8 }, dibujo: dibEscalar(0), solucion: { lrv: 0, urv: 39.2 }, pistas: ['Con el estanque vacío no hay presión sobre el sensor.', 'Multiplica los metros de agua por 9,8.'], revisar: revisa3(0) },
    { tipo: 'ajustar', titulo: 'El sensor se cambió de lugar', pide: 'Para no subir al estanque, bajaron el sensor a la caseta: quedó 1 m más abajo que el fondo. Corrige el rango.', boton: 'Dejar en servicio', logro: 'El sensor quedó abajo y la pantalla sigue diciendo la verdad.', controles: CTRL3, inicial: { lrv: 0, urv: 39.2 }, dibujo: dibEscalar(1), solucion: { lrv: 9.8, urv: 49 }, pistas: ['Aunque el estanque esté vacío, el tubo que baja hasta el sensor queda con agua.', 'El tramo que se mide sigue siendo de 4 m. Los dos valores se corren lo mismo.'], revisar: revisa3(1) },
  ],
  aprendiste: ['Nivel en metros × 9,8 da la presión en kPa.', 'Con el sensor más abajo que el fondo, el 4 mA no parte en 0 kPa: parte en la presión de ese tramo.', 'La mitad del rango siempre son 12 mA. Es la forma más rápida de comprobar una escala.', 'Criterio: ISA-5.1-2024, 1.5.2 b). El sensor mide presión, pero el tag dice LT porque aquí sirve para medir nivel. El nombre sale de la función.', 'El RIC no trata el escalado de señales: es criterio de instrumentación.'],
  enlaces: [['senal-analogica', 'Escalar una señal de 4 a 20 mA']],
};

// ============================== 4. Lazo largo ==============================
export const LARGO4 = 1200; // m hasta el cerro
export const R4 = (r) => { const cable = (2 * 0.0175 * LARGO4) / Number(r.sec); const hart = Number(r.hart); return { cable, hart, total: 250 + cable + hart }; };
export const IALARMA = 21.5; // mA con que el transmisor avisa una falla
export const imax4 = (r) => ((Number(r.fte) - 12) / R4(r).total) * 1000;
function dibCerro(r, { viva = false, hecho = false } = {}) {
  const V = Number(r.fte); const R = R4(r); const Im = imax4(r); const ok = Im >= IALARMA; const I = Math.min(IALARMA, Math.max(0, Im)) / 1000;
  let s = `<rect width="400" height="150" fill="#cfe3ee"/><path d="M0 128 L70 118 Q180 110 250 62 Q300 28 352 24 L400 30 V150 H0 Z" fill="#7fa86a"/><path d="M0 140 L110 130 Q230 116 300 78 L400 60 V150 H0 Z" fill="#6a955a"/>`;
  s += rect(18, 84, 56, 44, { f: '#f2e3c9', b: '#7a6a4a', g: 2, r: 2 }) + trazo('M12 86 L46 66 L80 86 Z', { f: '#b5533c', c: '#7d3323', g: 2 }) + rect(36, 98, 20, 30, { f: '#475569', b: '#1f2933', r: 2 }) + texto(46, 144, 'Caseta', { s: 12, a: 'middle', b: true });
  s += rect(330, 8, 48, 40, { f: '#e8eef4', b: '#475569', g: 2, r: 4 }) + texto(354, 33, 'TK-101', { s: 11, a: 'middle', b: true }) + trazo('M74 112 C150 118 236 100 330 40', { c: '#c05a00', g: 3 });
  if (r.tub === 'junto') s += trazo('M74 118 C150 124 236 106 330 46', { c: '#1b1b1b', g: 5 }) + (viva ? corre('M74 118 C150 124 236 106 330 46', '#fff', 1.8) : '');
  // La señal baja del cerro solo si el transmisor enciende. Con la línea bien armada, la falla llega y el PLC avisa
  if (viva && Im > 0) s += D.viaja('M330 40 C236 100 150 118 74 112', '#ffe08a', 5);
  if (hecho) s += D.late(D.resplandor(46, 58, 15, { c: '#ff5a3c' }) + circ(46, 60, 5.5, { f: '#e02d1b', b: '#7d1408', g: 1.6 }));
  s += D.etiqueta(206, 74, `${num(LARGO4, 0)} m`, { f: '#fff', c: TINTA });
  if (viva && !hecho) {
    if (Im > 0 && Im < 20) s += ['M334 10 q-13 6 -11 40', 'M374 10 q13 6 11 44'].map((d) => trazo(d, { c: D.AGUA, g: 6 }) + corre(d, '#fff', 2, '5 11')).join('');
    const t = Im <= 0 ? 'El transmisor no enciende' : Im < 20 ? 'Rebalsa y la pantalla no se mueve' : !ok ? 'El sensor falló y nadie se entera' : r.tub === 'junto' ? 'El nivel salta al partir la bomba' : '';
    if (t) s += D.etiqueta(176, 26, t, { f: D.MAL, s: 12 });
  }
  if (r.tub === 'junto') s += D.etiqueta(236, 142, 'Junto con los 380 V de la bomba', { f: '#1b1b1b' });
  // Cómo se reparte la tensión con el transmisor en alarma alta
  s += `<rect y="150" width="400" height="122" fill="#f8fafc"/>` + texto(14, 172, `Reparto de los ${V} V con ${num(IALARMA)} mA`, { b: true, s: 13 });
  const W = 372; const k = W / 24; let x = 14; const partes = [['PLC', 250 * I, '#7fb2d9'], ['Cable', R.cable * I, '#e6a15c'], ['HART', R.hart * I, '#b79ad6']];
  for (const [t, v, c] of partes) if (v > 0.05) { const w = Math.min(v * k, 14 + W - x); s += rect(x, 182, w, 30, { f: c, b: '#475569', g: 1.2, r: 2 }) + (w > 38 ? texto(x + w / 2, 201, t, { s: 12, a: 'middle', b: true }) : ''); x += w; }
  const queda = Math.max(0, 14 + V * k - x); s += rect(x, 182, queda, 30, { f: ok ? '#a9dcb9' : '#f2b0aa', b: '#475569', g: 1.2, r: 2 }) + (queda > 60 ? texto(x + queda / 2, 201, `Transmisor ${num(queda / k)} V`, { s: 12, a: 'middle', b: true }) : '');
  s += texto(14, 232, ok ? 'El transmisor tiene sus 12 V y puede avisar una falla.' : Im <= 0 ? 'No queda tensión para el transmisor: no enciende.' : `El lazo se pega en ${num(Im)} mA: no llega a la alarma.`, { s: 12.5, b: true, c: ok ? D.BIEN : D.MAL });
  s += texto(14, 252, `PLC 250 Ω, cable ${num(R.cable, 0)} Ω, resistencia HART ${num(R.hart, 0)} Ω`, { s: 12, c: GRIS });
  return { h: 272, cuerpo: s, alt: `Lazo de ${num(LARGO4, 0)} m entre la caseta y el estanque del cerro. Fuente de ${V} V, resistencia total ${num(R.total, 0)} Ω. ${ok ? 'Alcanza para la alarma alta.' : 'No alcanza para la alarma alta.'}` };
}
const I4 = {
  id: 'i4', titulo: 'El estanque del cerro', sub: 'Lazo largo y caída de tensión', pieza: 'La línea hasta el cerro',
  orden: 'El segundo estanque está en el cerro, a 1.200 m. El lazo funciona a medio estanque, pero cuando el sensor falla nadie se entera. Rearma la línea para que la alarma llegue.',
  datos: [['Transmisor', '12 V o más entre sus bornes'], ['Aviso de falla', `Sube a ${num(IALARMA)} mA`], ['Entrada del PLC', '250 Ω'], ['Conductor de cobre', 'Ida y vuelta: 2.400 m']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Rearma la línea', pide: 'Cambia la fuente, la sección, la resistencia y la tubería. La barra muestra cuánta tensión le queda al transmisor.', boton: 'Simular una falla del sensor', logro: 'El sensor falló, el lazo subió a 21,5 mA y el PLC dio aviso.',
      controles: [{ id: 'fte', n: 'Fuente', t: 'lista', ops: [['12', '12 V'], ['24', '24 V']] }, { id: 'sec', n: 'Sección del cable', t: 'lista', ops: [['0.5', '0,5 mm²'], ['1', '1 mm²'], ['1.5', '1,5 mm²']] }, { id: 'hart', n: 'Resistencia extra para HART', t: 'lista', ops: [['0', 'Ninguna'], ['250', '250 Ω']] }, { id: 'tub', n: 'Tubería', t: 'lista', ops: [['junto', 'Con la fuerza'], ['sola', 'Propia']] }],
      inicial: { fte: '12', sec: '0.5', hart: '250', tub: 'junto' }, dibujo: dibCerro, solucion: { fte: '24', sec: '1', hart: '0', tub: 'sola' },
      pistas: ['La fuente reparte su tensión entre el transmisor, el cable, el PLC y cualquier resistencia que agregues.', 'La comunicación HART necesita unos 250 Ω en el lazo. Fíjate en cuánto pone ya el PLC.', 'Piensa qué cables comparten hoy la tubería.'],
      revisar(r) {
        const Im = imax4(r); const R = R4(r);
        return [
          punto(Im >= 20, 'El lazo llega a 20 mA', Im <= 0 ? 'Con 12 V de fuente no sobra nada para el cable ni para el PLC. El transmisor no enciende.' : `El lazo se pega en ${num(Im)} mA. Desde ahí el nivel sube y la pantalla no se mueve: el estanque rebalsa.`, 'Criterio: la corriente máxima es la tensión de la fuente menos la mínima del transmisor, dividida por toda la resistencia del lazo. Esa mínima sale del manual del transmisor.'),
          punto(Im < 20 ? null : Im >= IALARMA, 'La alarma de falla alcanza a llegar', `El sensor falla y el transmisor quiere subir a ${num(IALARMA)} mA, pero el lazo no pasa de ${num(Im)} mA. El PLC cree que el estanque está lleno y nadie va a revisar.`, 'Criterio: NAMUR NE 43. Sobre 21 mA es falla y hasta 20,5 mA es medida. El lazo tiene que dejar pasar las dos.'),
          punto(r.tub === 'sola', 'La señal va en su propia tubería', 'Cada vez que parte la bomba, el nivel del cerro salta. Y si se daña la aislación, los 380 V entran al lazo.', 'En una misma tubería van solo los conductores de un mismo circuito (RIC N°04, 5.27).'),
          punto(R.hart === 0, 'El lazo lleva solo la resistencia que necesita', 'Funciona, pero los 250 Ω del PLC ya bastan para comunicarse por HART. La resistencia extra solo gasta tensión.', 'Criterio: HART trabaja con una carga de 230 a 600 Ω en el lazo.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Criterio: corriente máxima = (tensión de la fuente − mínima del transmisor) ÷ resistencia total.', 'Criterio: el lazo se calcula con la corriente de alarma, no con 20 mA.', 'La señal no comparte tubería con la fuerza (RIC N°04, 5.27).', 'Los circuitos de control se canalizan con los métodos del RIC N°04, según el ambiente (RIC N°07, 5.6.4.6, para el control de motores). Para una planta como esta no fija una sección mínima de la señal.'],
  enlaces: [['lazo-corriente', 'Lazo de 4 a 20 mA: ¿alcanza la fuente?'], ['esquemas/transmisor-2h', 'Transmisor de 2 hilos a un PLC']],
};

// ============================== 5. Pt100 de 3 hilos ==============================
export const T5 = 20; // °C de la bomba detenida
const HILO5 = 1.4; const RS5 = rtdR(T5);
// Resistencia entre dos hilos del sensor: A sale solo de un lado, B y C salen juntos del otro
export const ohm5 = (a, b) => (a === b ? 0 : [a, b].includes('A') ? RS5 + 2 * HILO5 : 2 * HILO5);
const P5 = { A: { x: 66, y: 206, n: 'A', l: 'abajo', d: 'arriba', de: 'Hilo A' }, B: { x: 116, y: 206, n: 'B', l: 'abajo', d: 'arriba', de: 'Hilo B' }, C: { x: 166, y: 206, n: 'C', l: 'abajo', d: 'arriba', de: 'Hilo C' } };
const sonda = (x, y, alto = 74) => D.cuerpo(x, y, 156, alto, { f: '#cbd5e1', b: '#475569', g: 2, r: 12 }) + texto(x + 78, y + 28, 'Sonda Pt100', { a: 'middle', b: true }) + texto(x + 78, y + 46, `Bomba detenida, a ${T5} °C`, { a: 'middle', s: 12 });
function dibOhm(r, { a = '', b = '', viva = false, hecho = false } = {}) {
  const R = a && b ? ohm5(a, b) : null;
  let s = D.fondoTecnico(256) + sonda(38, 22);
  for (const [k, x] of [['A', 66], ['B', 116], ['C', 166]]) s += linea(x, 96, x, 206, { c: '#64748b', g: 6 }) + linea(x, 96, x, 206, { c: '#94a3b8', g: 3 });
  // La corriente del óhmetro sube por un hilo y baja por el otro
  if (a && b && a !== b) s += corre(`M${P5[a].x} 200 V96`, '#ff9f1c', 3) + corre(`M${P5[b].x} 96 V200`, '#ff9f1c', 3);
  // Al marcar, cada hilo recibe su cinta: blanca el que está solo y roja los del par
  if (viva && r.dx) s += (P5[r.dx] ? ['A', 'B', 'C'].map((k) => rect(P5[k].x - 9, 142, 18, 14, { f: k === r.dx ? '#fff' : '#d4342a', b: '#334155', g: 1.6, r: 2 })).join('') : '') + D.etiqueta(116, 126, hecho ? 'Blanco el solo, rojo el par' : r.dx === 'roto' ? 'La sonda no está cortada' : 'Las cintas quedaron cambiadas', { f: hecho ? D.BIEN : D.MAL });
  s += texto(116, 246, 'Los colores se borraron con el calor', { s: 12, a: 'middle', c: GRIS });
  s += D.multimetro(248, 44, { lectura: R === null ? '—' : num(R), u: R === null ? '' : 'Ω', modo: 'Ω', w: 130, h: 158 });
  return { h: 256, cuerpo: s, alt: `Sonda Pt100 con tres hilos sin color, A, B y C, y un óhmetro. Lectura: ${R === null ? 'sin medir' : `${num(R)} ohms`}.` };
}
const B5 = {
  A: { x: 74, y: 118, n: 'A', d: 'abajo', de: 'Hilo A de la sonda, el que está solo' }, B: { x: 124, y: 118, n: 'B', d: 'abajo', de: 'Hilo B de la sonda' }, C: { x: 174, y: 118, n: 'C', d: 'abajo', de: 'Hilo C de la sonda' },
  t1: { x: 104, y: 206, n: '1', l: 'izq', d: 'arriba', de: 'Borne 1 del transmisor' }, t2: { x: 164, y: 206, n: '2', l: 'der', d: 'arriba', de: 'Borne 2 del transmisor' }, t3: { x: 264, y: 206, n: '3', l: 'der', d: 'arriba', de: 'Borne 3 del transmisor' },
};
// Temperatura que calcula el transmisor: R(1-3) menos R(1-2), para descontar los hilos
export function lectura5(cs) {
  const red = redes(cs); const hilos = (t) => ['A', 'B', 'C'].filter((h) => red.juntos(t, h));
  const R = (x, y) => { if (red.juntos(x, y)) return 0; const hx = hilos(x); const hy = hilos(y); return hx.length && hy.length ? Math.min(...hx.flatMap((a) => hy.map((b) => ohm5(a, b)))) : Infinity; };
  const r13 = R('t1', 't3'); const r12 = R('t1', 't2'); const neta = r13 - r12;
  if (!Number.isFinite(r13) || !Number.isFinite(r12)) return { falla: 'abierto', r13, r12 };
  if (neta < 18.5) return { falla: 'bajo', r13, r12 }; // bajo −200 °C
  return { T: rtdT(neta), r13, r12 };
}
function dibPt(r, { viva = false } = {}) {
  const L = lectura5(r); const ok = viva && !L.falla;
  let s = D.fondoTecnico(300) + sonda(46, 22, 64) + D.cuerpo(70, 176, 236, 112, { f: '#eef2f6', g: 2, r: 12 });
  s += D.pantalla(236, 40, 118, 42, ok ? num(L.T) : viva ? 'Falla' : '—', { u: ok ? '°C' : '', s: 19, c: ok && Math.abs(L.T - T5) < 1 ? '#9ff2b8' : '#ffb4a8' });
  s += trazo('M104 215 V232 H164 V215 M134 232 V246 H182 M230 246 H264 V215', { c: TINTA, g: 2 }) + rect(182, 238, 48, 16, { f: '#fff', g: 2, r: 2 }) + texto(206, 233, 'Pt100', { s: 11, a: 'middle', b: true });
  s += texto(188, 278, 'Transmisor de temperatura TT-106', { s: 12.5, a: 'middle', b: true });
  return { h: 300, cuerpo: s, alt: `Sonda Pt100 y transmisor con bornes 1, 2 y 3. El rótulo del transmisor muestra el par en 1 y 2, y el hilo solo en 3. ${viva ? (ok ? `Marca ${num(L.T)} grados.` : 'Marca falla.') : ''}` };
}
const I5 = {
  id: 'i5', titulo: 'Tres hilos', sub: 'Pt100 y su compensación', pieza: 'La temperatura de la bomba',
  orden: 'La sonda del rodamiento de la bomba tiene tres hilos y ya no se distinguen los colores. Descubre cuál es cuál midiendo y conéctala al transmisor.',
  datos: [['Pt100 a 0 °C', '100 Ω'], [`Pt100 a ${T5} °C`, `${num(RS5)} Ω`], ['Cada grado', 'Unos 0,39 Ω'], ['Cada hilo', `${num(HILO5)} Ω`]],
  etapas: [
    {
      tipo: 'medir', titulo: 'Encuentra el hilo solo', pide: 'Toca dos hilos para medir entre ellos. Dos salen del mismo lado del sensor y uno sale solo del otro.', boton: 'Marcar los hilos', logro: 'Ya sabes cuál es cuál. Márcalos antes de soltarlos.',
      puntos: P5, dibujo: dibOhm, leer: (a, b) => `${num(ohm5(a, b))} Ω`, ops: [{ id: 'A', n: 'A es el hilo solo' }, { id: 'B', n: 'B es el hilo solo' }, { id: 'C', n: 'C es el hilo solo' }, { id: 'roto', n: 'La sonda está cortada' }], solucion: { dx: 'A' },
      pistas: ['Entre los dos hilos del mismo lado solo hay cable: unos pocos ohms.', 'Entre un hilo del par y el hilo solo está el sensor: más de 100 Ω.'],
      revisar: (r) => [punto(r.dx === 'A', 'El diagnóstico calza con las mediciones', r.dx === 'roto' ? 'Una sonda cortada marcaría resistencia infinita en algún par. Esta mide bien en los tres.' : `Marcaste ${r.dx} como el hilo solo, pero con uno de los otros mide apenas ${num(2 * HILO5)} Ω.`, 'Criterio: en una Pt100 de 3 hilos, el par que mide casi cero está unido al mismo lado del sensor. En la IEC 60751 ese par es rojo y el hilo solo es blanco. El RIC no trata esta conexión.')],
    },
    {
      tipo: 'cablear', titulo: 'Conecta la sonda', pide: 'Lleva los tres hilos al transmisor. Mira el dibujo impreso en el aparato: ahí está el par.', boton: 'Leer la temperatura', logro: 'El transmisor marca 20 °C, lo mismo que la bomba detenida.',
      bornes: B5, hilos: ['SM'], dibujo: dibPt, vivos: (r) => (lectura5(r).falla ? [] : corrientes(r, { t3: 1, t1: 0, t2: 0 }, [['A', 'B', RS5]], [['B', 'C']])), solucion: [{ a: 'B', b: 't1', k: 'SM' }, { a: 'C', b: 't2', k: 'SM' }, { a: 'A', b: 't3', k: 'SM' }],
      pistas: ['El par va en los bornes 1 y 2. El hilo solo va en el 3.', 'El transmisor mide entre 1 y 2 para saber cuánto cable hay y descontarlo.'],
      revisar(r) {
        const L = lectura5(r); const puente = hayCable(r, 't1', 't2'); const dT = L.T - T5;
        return [
          punto(L.falla !== 'abierto', 'El transmisor ve los tres hilos', 'Falta un hilo. El transmisor ve el circuito abierto y manda corriente de falla.', 'Criterio: sigue el esquema impreso en el transmisor. Cada marca numera sus bornes a su manera.'),
          punto(L.falla !== 'bajo', 'El par quedó en los bornes 1 y 2', 'El transmisor mide 110 Ω donde espera solo cable, los descuenta y le queda casi nada. Marca falla por temperatura imposible.', 'Criterio: los dos hilos del mismo lado del sensor van en el par de compensación. El RIC no trata esta conexión.'),
          punto(L.falla ? null : Math.abs(dT) < 1, `El transmisor marca los ${num(T5)} °C de la bomba`, puente ? `Puenteaste 1 y 2 en el aparato y el cable dejó de descontarse. Marca ${num(L.T)} °C con la bomba a ${T5} °C.` : `Marca ${num(L.T)} °C con la bomba a ${T5} °C.`, 'Criterio: con 3 hilos el transmisor resta la resistencia del cable. Con 2 hilos y un puente, cada 0,39 Ω de cable suman un grado.'),
        ];
      },
    },
  ],
  aprendiste: ['Una Pt100 mide 100 Ω a 0 °C y sube unos 0,39 Ω por grado (IEC 60751).', 'El par con casi cero ohms va en los bornes de compensación. El hilo solo va en el otro lado.', 'El tercer hilo existe para descontar la resistencia del cable.', 'El RIC no trata la conexión de sensores de temperatura: manda el esquema del fabricante.'],
  enlaces: [['sensor-temp', 'Pt100 y termocuplas'], ['transmisor-temp', 'Bornes de los transmisores de temperatura']],
};

export const INSTRUMENTACION_1 = [I1, I2, I3, I4, I5];
