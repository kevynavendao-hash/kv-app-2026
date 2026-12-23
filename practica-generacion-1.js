// Modo práctica, ruta Generación eléctrica, niveles 1 a 5: respaldo del hospital (grupo electrógeno, transferencia y
// UPS), paneles de la escuela y su conexión a la red.
import { punto, num, elegida, redes, malColor, corrientes } from './practica-motor.js';
import { kvaPartida, caidaPartida, CLASES, CONSUMO_L_KWH, FP_GRUPO } from './grupo-electrogeno.js';
import { porTemp, caidaDC, capacidadCC, PANEL_DEFECTO, INVERSOR_DEFECTO } from './fv.js';
import * as D from './practica-dibujos.js';

const { texto, rect, circ, linea, trazo, corre, visto, panel, en, TINTA, GRIS } = D;

// ============================== 1. Grupo electrógeno del hospital ==============================
const GRUPOS1 = {
  g2: { n: 'Grupo 2', t: 'Ni un instante', s: 0, c: '#b3261e', corte: 'Sin corte' },
  g1: { n: 'Grupo 1', t: 'Hasta 15 s', s: 15, c: '#b45309', corte: 'Vuelve en 15 s' },
  g0: { n: 'Grupo 0', t: 'Hasta 15 min', s: 900, c: '#0a58c2', corte: 'Vuelve en 15 min' },
  no: { n: 'Sin respaldo', t: 'Espera la red', s: Infinity, c: '#64748b', corte: 'Sin energía' },
};
// Cada servicio con el grupo que le toca (RIC N°11, 3.4.4) y su dibujo, centrado en 0, 0
const CARGAS1 = [
  { id: 'par', n: 'Sala de parto', r: 'Sala de parto', va: 'g2', d: () => trazo('M-4 -22 v7', { c: '#64748b', g: 2.4 }) + `<path d="M-15 -9 a11 8 0 0 1 22 0 Z" fill="#ffd35c" stroke="#8a6500" stroke-width="1.4"/>` + rect(-20, 3, 34, 8, { f: '#dbeafe', b: '#475569', g: 1.4, r: 3 }) + trazo('M-15 11 v8 M9 11 v8', { g: 2, c: '#475569' }) + rect(13, -14, 14, 12, { f: '#0d1f17', b: '#334155', g: 1.2, r: 2 }) + trazo('M15 -8 h2 l2 -4 l2 7 l1 -3 h3', { c: '#9ff2b8', g: 1.2 }) },
  { id: 'urg', n: 'Servicio de urgencia', r: 'Urgencia', va: 'g1', d: () => rect(-24, -4, 40, 7, { f: '#fff', b: '#475569', g: 1.4, r: 3 }) + circ(-17, -9, 4.5, { f: '#e8b58a', b: '#7a4a2a', g: 1 }) + rect(-12, -10, 26, 6, { f: '#7dd3c0', b: '#1f6f60', g: 1, r: 3 }) + trazo('M-18 3 L8 16 M8 3 L-18 16', { c: '#64748b', g: 1.8 }) + [-18, 8].map((x) => circ(x, 17, 3, { f: '#334155', g: 0.6 })).join('') + trazo('M22 16 V-18 h-7', { c: '#64748b', g: 1.8 }) + rect(11, -18, 7, 10, { f: '#dff1f8', b: '#2f7fb8', g: 1, r: 2 }) },
  { id: 'rad', n: 'Radio comunicaciones', r: 'Radio', va: 'g1', d: () => rect(-20, -4, 34, 18, { f: '#334155', b: '#0f172a', g: 1.4, r: 3 }) + circ(-11, 5, 5, { f: '#94a3b8', g: 1 }) + rect(-2, 0, 12, 6, { f: '#9ff2b8', b: '#0f172a', g: 0.8, r: 1 }) + linea(9, -4, 9, -22, { c: '#64748b', g: 2 }) + trazo('M14 -20 q4 4 0 8 M19 -23 q7 7 0 14', { c: '#0a58c2', g: 1.8 }) },
  { id: 'med', n: 'Refrigerador de medicamentos', r: 'Medicamentos', va: 'g0', d: () => rect(-14, -23, 28, 42, { f: '#eaf6fb', b: '#475569', g: 1.6, r: 3 }) + linea(-14, -8, 14, -8, { c: '#475569', g: 1.4 }) + linea(9, -19, 9, -12, { c: '#475569', g: 2 }) + linea(9, -4, 9, 6, { c: '#475569', g: 2 }) + rect(-9, -2, 5, 11, { f: '#c4b5fd', b: '#5b21b6', g: 1, r: 1.5 }) + rect(-2, 0, 5, 9, { f: '#fca5a5', b: '#991b1b', g: 1, r: 1.5 }) },
  { id: 'agu', n: 'Bomba de agua potable', r: 'Agua potable', va: 'g0', d: () => trazo('M-26 6 H-12 M12 0 H26 V-16', { c: D.AGUA, g: 6 }) + D.bomba(0, 3, { r: 14 }) },
  { id: 'air', n: 'Aire acondicionado de la sala de espera', r: 'Aire acondicionado', va: 'no', d: () => rect(-22, -16, 44, 15, { f: '#fff', b: '#475569', g: 1.6, r: 4 }) + linea(-17, -5, 17, -5, { c: '#94a3b8', g: 1.6 }) + trazo('M-13 4 q4 5 0 10 M0 4 q4 5 0 10 M13 4 q4 5 0 10', { c: '#38a3d1', g: 2 }) },
];
const LUGARES1 = Object.entries(GRUPOS1).map(([id, g], i) => ({ id, n: `${g.n}. ${g.t}`, caja: [6 + i * 98, 196, 94, 96] }));
function dibSalas(r, { viva = false } = {}) {
  let s = '<rect width="400" height="300" fill="#e8eef4"/>' + D.cuerpo(4, 4, 392, 184, { f: '#cfd9e3', b: '#475569', g: 2, r: 10 });
  CARGAS1.forEach((q, i) => {
    const x = 10 + (i % 3) * 128; const y = 10 + Math.floor(i / 3) * 88; const g = GRUPOS1[r[q.id]]; const mal = viva && g && g.s > GRUPOS1[q.va].s; const luz = !viva || !mal; const quieto = r[q.id] === 'no';
    s += rect(x, y, 124, 84, { f: luz ? '#fffaf0' : '#1c2939', b: mal ? D.MAL : '#7b8794', g: mal ? 3 : 1.4, r: 6 }) + (viva && luz && !quieto ? D.resplandor(x + 62, y + 44, 34, { o: 0.4 }) : '');
    s += en(x + 62, y + 47, 0.96, q.d()) + texto(x + 62, y + 78, q.r, { s: 11.5, a: 'middle', c: luz ? TINTA : '#fff' });
    if (g) s += D.etiqueta(x + 62, y + 16, viva ? g.corte : g.n, { f: viva && !quieto ? (mal ? D.MAL : D.BIEN) : mal ? D.MAL : g.c, s: 11 });
    else s += texto(x + 62, y + 18, '¿Cuánto espera?', { s: 11, a: 'middle', c: GRIS });
  });
  LUGARES1.forEach((l) => {
    const g = GRUPOS1[l.id]; const [x, y, w, h] = l.caja; const ahi = CARGAS1.filter((q) => r[q.id] === l.id);
    s += rect(x, y, w, h, { f: '#fff', b: g.c, g: 2, r: 8 }) + `<path d="M${x + 1} ${y + 36} V${y + 9} a8 8 0 0 1 8 -8 H${x + w - 9} a8 8 0 0 1 8 8 V${y + 36} Z" fill="${g.c}"/>` + texto(x + w / 2, y + 16, g.n, { s: 12.5, a: 'middle', b: true, c: '#fff' }) + texto(x + w / 2, y + 30, g.t, { s: 11, a: 'middle', c: '#fff' });
    ahi.forEach((q, i) => { s += en(x + 18 + (i % 3) * 29, y + 51 + Math.floor(i / 3) * 28, 0.5, q.d()); });
  });
  const mal = CARGAS1.filter((q) => r[q.id] && GRUPOS1[r[q.id]].s > GRUPOS1[q.va].s);
  return { h: 300, cuerpo: s, alt: `Hospital del valle con seis servicios y los cuatro grupos de espera. ${CARGAS1.map((q) => `${q.n}: ${r[q.id] ? GRUPOS1[r[q.id]].n.toLowerCase() : 'sin ubicar'}`).join('. ')}.${viva ? ` Se cortó la red. ${mal.length ? `Esperan de más: ${mal.map((q) => q.n.toLowerCase()).join(', ')}` : 'Ninguno espera más de lo que tolera'}.` : ''}` };
}
// Grupo electrógeno para 24 kW con una bomba de partida directa
export const HOSPITAL = { kW: 24, bomba: 7.5, horas: 8 };
export function grupo1({ kva, litros }) {
  const { Sst } = kvaPartida({ PkW: HOSPITAL.bomba, partida: 'directa' }); const kW = kva * FP_GRUPO; const plena = kW * CONSUMO_L_KWH;
  return { kW, alcanza: kW >= HOSPITAL.kW, dU: caidaPartida({ Sst, Sgen: kva }), uso: HOSPITAL.kW / kW, plena, hPlena: litros / plena, hReal: litros / (HOSPITAL.kW * CONSUMO_L_KWH) };
}
const DU_MAX = CLASES.G2.dU; // caída pasajera admitida
const parte1 = (r) => r.bat === 'cal';
// Grupo electrógeno de lado. x, y: el suelo a la izquierda
const grupoG = (x, y, k, { on = false, c = '#e0a100' } = {}) => en(x, y, k, rect(0, -12, 104, 12, { f: '#334155', b: '#0f172a', g: 1.6, r: 2 }) + rect(4, -44, 12, 32, { f: '#94a3b8', b: '#334155', g: 1.6, r: 2 }) + [7, 10, 13].map((q) => linea(q, -41, q, -15, { c: '#475569', g: 1 })).join('') + rect(16, -46, 48, 34, { f: c, b: '#6b4d00', g: 1.8, r: 3 }) + [24, 34, 44, 54].map((q) => rect(q - 3, -42, 7, 9, { f: '#fff3c4', b: '#6b4d00', g: 1, r: 1.5 })).join('') + rect(64, -38, 34, 26, { f: '#2f7fb8', b: '#163b58', g: 1.8, r: 4 }) + [71, 78, 85, 91].map((q) => linea(q, -33, q, -18, { c: '#163b58', g: 1.2 })).join('') + texto(81, -21, 'G', { s: 14, a: 'middle', b: true, c: '#fff' }) + (on ? circ(40, -25, 5, { f: '#37c871', b: '#fff', g: 1.4 }) : ''));
const humo = (pts, o = 0.7) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8b95a1" opacity="${o}"/>`).join('');
function dibGrupo(r, { viva = false } = {}) {
  const e = grupo1(r); const parte = !viva || parte1(r); const dura = e.hPlena >= 2; const cae = e.dU > DU_MAX; const luz = viva && parte && e.alcanza && dura;
  // Noche de invierno, cerro nevado y hospital en corte
  let s = `<rect width="400" height="300" fill="${D.NOCHE}"/>` + [[24, 22], [66, 40], [252, 18], [300, 46], [372, 26], [340, 14]].map(([x, y]) => circ(x, y, 1.3, { f: '#fff', b: 'none', g: 0 })).join('') + trazo('M150 208 L262 46 L292 84 L330 32 L400 122 V208 Z', { c: '#8fa3b8', g: 1, f: '#55687d' }) + trazo('M247 68 L262 46 L274 62 L266 60 L260 68 L254 62 Z M313 56 L330 32 L346 52 L338 50 L331 58 L324 50 Z', { c: '#e8f1f8', g: 1, f: '#f4f9fd' }) + '<rect y="206" width="400" height="94" fill="#eef4f8"/>';
  s += rect(8, 62, 222, 146, { f: '#e9e1d3', b: '#475569', g: 2.2, r: 3 }) + trazo('M2 64 L119 34 L236 64 Z', { f: '#9c4a32', c: '#5f2a1a', g: 2 }) + D.etiqueta(119, 58, 'Hospital del valle', { f: '#1f8a4c', s: 11 });
  const cuarto = viva ? (luz ? (cae ? '#d8b04a' : '#ffe9a8') : '#1c2939') : '#cfe0ec';
  s += [22, 88, 154].map((x) => rect(x, 76, 56, 40, { f: cuarto, b: '#5b6b7b', g: 2.4, r: 2 }) + linea(x + 28, 76, x + 28, 116, { c: '#5b6b7b', g: 1.6 })).join('') + rect(16, 128, 206, 78, { f: viva ? (luz ? '#fff4d2' : '#2a3a4d') : '#f7f1e5', b: '#7b8794', g: 1.6, r: 2 }) + texto(26, 142, 'Pasillo', { s: 11, c: viva && !luz ? '#cbd5e1' : GRIS }) + (r.lugar === 'pas' ? '' : rect(120, 182, 60, 8, { f: '#dbeafe', b: '#475569', g: 1.4, r: 3 }) + circ(130, 177, 5, { f: '#e8b58a', b: '#7a4a2a', g: 1 }) + rect(136, 175, 40, 7, { f: '#7dd3c0', b: '#1f6f60', g: 1, r: 3 }) + trazo('M126 190 V204 M174 190 V204', { c: '#475569', g: 2 }) + D.minero(96, 205, { k: 0.92, c: '#2f7fb8', casco: false }));
  const on = viva && parte && e.alcanza; const gas = viva && parte;
  if (r.lugar === 'pas') s += grupoG(66, 204, 1, { on }) + trazo('M94 158 V150', { c: '#475569', g: 5 }) + (gas ? humo([[94, 144, 9], [78, 148, 11], [112, 146, 12], [58, 156, 12], [134, 152, 13], [158, 160, 13], [40, 166, 12], [182, 168, 12]]) : '');
  if (r.lugar === 'ven') s += grupoG(240, 232, 1, { on }) + trazo('M268 186 V174', { c: '#475569', g: 5 }) + (gas ? humo([[266, 166, 9], [256, 152, 11], [244, 136, 12], [230, 120, 12], [214, 106, 11], [198, 98, 9]]) : '');
  if (r.lugar === 'cas') s += rect(264, 146, 124, 86, { f: '#d5dde5', b: '#475569', g: 2.2, r: 2 }) + rect(258, 138, 136, 10, { f: '#64748b', b: '#334155', g: 1.6, r: 2 }) + [0, 7, 14, 21].map((q) => linea(270, 166 + q, 282, 162 + q, { c: '#64748b', g: 2 }) + linea(370, 166 + q, 382, 162 + q, { c: '#64748b', g: 2 })).join('') + grupoG(274, 230, 0.98, { on }) + trazo('M302 184 V112', { c: '#475569', g: 6 }) + (gas ? humo([[304, 102, 8], [314, 90, 10], [330, 80, 12], [350, 72, 13]]) : '') + circ(378, 204, 5, { f: '#ffd23f', b: '#7a5200', g: 1.4 });
  s += D.etiqueta(368, 130, '−8 °C', { f: '#0a58c2', s: 11 });
  // Batería de partida, estanque y carga
  const y = 242; s += rect(6, y, 122, 54, { f: '#fff', b: '#94a3b8', g: 1.4, r: 6 }) + texto(12, y + 14, 'Batería', { s: 11, b: true }) + rect(14, y + 24, 34, 20, { f: '#334155', g: 1.4, r: 3 }) + rect(18, y + 20, 6, 5, { f: '#94a3b8', g: 0.8, r: 1 }) + rect(38, y + 20, 6, 5, { f: '#94a3b8', g: 0.8, r: 1 }) + texto(31, y + 38, '12 V', { s: 11, a: 'middle', b: true, c: '#fff' });
  s += (r.bat === 'sin' ? texto(54, y + 38, 'Sin cargador', { s: 11.5, c: D.MAL, b: true }) : linea(48, y + 34, 60, y + 34, { c: D.MAL, g: 2 }) + rect(60, y + 25, 24, 18, { f: '#dbeafe', b: '#2f7fb8', g: 1.4, r: 3 }) + trazo(`M74 ${y + 28} l-5 6 h5 l-4 6`, { c: '#0a58c2', g: 1.8 })) + (r.bat === 'cal' ? trazo(`M96 ${y + 26} q4 5 0 9 t0 9 M104 ${y + 26} q4 5 0 9 t0 9 M112 ${y + 26} q4 5 0 9 t0 9`, { c: '#e8590c', g: 2.2 }) : '');
  const lleno = r.litros / 200; s += rect(134, y, 122, 54, { f: '#fff', b: '#94a3b8', g: 1.4, r: 6 }) + texto(140, y + 14, `Estanque: ${num(r.litros, 0)} L`, { s: 11, b: true }) + rect(142, y + 22, 106, 12, { f: '#eef2f6', b: '#64748b', g: 1.4, r: 4 }) + rect(143.5, y + 23.5, Math.max(2, 103 * lleno), 9, { f: '#d9a441', b: 'none', g: 0, r: 3 }) + texto(195, y + 48, viva && parte && e.alcanza ? `Plena carga: ${num(e.hPlena)} h` : 'Diésel', { s: 11, a: 'middle', c: viva && parte && e.alcanza && !dura ? D.MAL : GRIS, b: viva && !dura });
  const topeKW = 80; s += rect(262, y, 132, 54, { f: '#fff', b: '#94a3b8', g: 1.4, r: 6 }) + texto(268, y + 14, `Grupo: ${num(r.kva, 0)} kVA`, { s: 11, b: true }) + rect(270, y + 22, 116, 12, { f: '#eef2f6', b: '#64748b', g: 1.4, r: 4 }) + rect(271.5, y + 23.5, 113 * (e.kW / topeKW), 9, { f: '#9bd3ae', b: 'none', g: 0, r: 3 }) + linea(271.5 + 113 * (HOSPITAL.kW / topeKW), y + 19, 271.5 + 113 * (HOSPITAL.kW / topeKW), y + 37, { c: '#0f172a', g: 2.4 }) + texto(328, y + 48, `${num(e.kW, 0)} kW, carga 24 kW`, { s: 11, a: 'middle', c: e.alcanza ? GRIS : D.MAL });
  if (viva) {
    const t = !parte ? 'El motor no parte' : !e.alcanza ? 'El grupo se ahoga' : r.lugar !== 'cas' ? 'Entra gas del escape' : cae ? `La tensión cae ${num(e.dU * 100, 0)} %` : !dura ? 'Se acabó el diésel' : '';
    s += t ? D.etiqueta(119, 24, t, { f: D.MAL, s: 12.5 }) : D.etiqueta(119, 24, 'El hospital sigue con luz', { f: D.BIEN, s: 12.5 });
  }
  return { h: 300, cuerpo: s, alt: `Hospital del valle de noche, a 8 grados bajo cero, con un grupo de ${r.kva} kVA ${{ pas: 'en el pasillo', ven: 'en el patio, bajo las ventanas', cas: 'en una caseta ventilada' }[r.lugar]} y un estanque de ${r.litros} litros. ${viva ? (luz ? 'Las salas están iluminadas.' : 'Las salas están a oscuras.') : 'El grupo está detenido.'}` };
}
const G1 = {
  id: 'g1', titulo: 'La noche sin red', sub: 'Grupos de espera y grupo electrógeno', pieza: 'El hospital con su grupo',
  orden: 'La nieve corta la línea del valle varias veces cada invierno. El hospital necesita respaldo propio. Primero ve quién puede esperar y después elige el grupo electrógeno.',
  datos: [['Carga con respaldo', '24 kW, y el grupo entrega 0,8 kW por kVA'], ['Motor más grande', 'Bomba de agua de 7,5 kW, partida directa'], ['Diésel', '0,27 litros por cada kWh'], ['Invierno', '−8 °C de noche y hasta 8 horas sin camino']],
  etapas: [
    {
      tipo: 'ubicar', titulo: '¿Cuánto puede esperar cada uno?', pide: 'Toca un servicio y después el grupo que le corresponde. La norma los separa por el tiempo que toleran sin energía.', boton: 'Cortar la red', logro: 'Se cortó la red y nadie esperó más de lo que tolera.',
      piezas: CARGAS1.map(({ id, n }) => ({ id, n })), lugares: LUGARES1, dibujo: dibSalas, solucion: Object.fromEntries(CARGAS1.map((q) => [q.id, q.va])),
      pistas: ['Pregúntate qué pasa con el paciente si ese equipo se apaga 15 segundos.', 'El refrigerador guarda el frío un rato y el estanque de agua también alcanza un rato.', 'Hay un servicio al que la norma no le exige respaldo.'],
      revisar(r) {
        const llega = (id) => GRUPOS1[r[id]].s <= GRUPOS1[CARGAS1.find((q) => q.id === id).va].s; const corte = (id) => ({ g1: 'hasta 15 segundos', g0: 'hasta 15 minutos', no: 'hasta que vuelva la red' }[r[id]]);
        const sobra = CARGAS1.filter((q) => q.id !== 'air' && GRUPOS1[r[q.id]].s < GRUPOS1[q.va].s).map((q) => q.n.toLowerCase());
        return [
          punto(llega('par'), 'La sala de parto no se corta ni un instante', `La sala queda a oscuras y con el monitor apagado ${corte('par')}, en pleno parto.`, 'Las salas de parto son del Grupo 2 (RIC N°11, 3.4.4.3), el de los consumos que no toleran interrupciones (RIC N°08, 7.1).'),
          punto(llega('urg'), 'Urgencia vuelve antes de 15 segundos', `La camilla llega y urgencia está sin energía ${corte('urg')}.`, 'El servicio de urgencia es del Grupo 1: no tolera más de 15 segundos (RIC N°11, 3.4.4.2).'),
          punto(llega('rad'), 'La radio vuelve antes de 15 segundos', `La ambulancia llama y nadie contesta ${corte('rad')}.`, 'Las radio comunicaciones están en el Grupo 1, el de los 15 segundos (RIC N°11, 3.4.4.2).'),
          punto(llega('med'), 'El refrigerador de medicamentos tiene respaldo', 'La red demora horas en volver. Las vacunas se calientan y hay que botarlas.', 'Los refrigeradores de banco de sangre y medicamentos son del Grupo 0 (RIC N°11, 3.4.4.1), que no tolera más de 15 minutos (RIC N°08, 7.1).'),
          punto(llega('agu'), 'La bomba de agua tiene respaldo', 'El estanque se vacía y el hospital queda sin agua.', 'Las bombas de impulsión de agua potable son del Grupo 0 (RIC N°11, 3.4.4.1).'),
          punto(r.air === 'no', 'El aire acondicionado no le quita potencia al resto', 'El grupo tiene que mover también el aire acondicionado de la sala de espera.', 'La exigencia de respaldo exceptúa las cargas de climatización de aire acondicionado (RIC N°11, 3.4.8). Criterio: déjalo fuera y el grupo sale más chico.', { aviso: true }),
          punto(sobra.length ? false : CARGAS1.every((q) => q.id === 'air' || llega(q.id)) || null, 'Cada servicio está en su grupo, sin exigir de más', `Pediste menos espera de la que hace falta en: ${sobra.join(', ')}. Funciona, pero la UPS y el grupo crecen sin necesidad.`, 'Criterio: la norma fija el máximo de espera. Un grupo más exigente cuesta más y no mejora la atención.', { aviso: true }),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Elige el grupo electrógeno', pide: 'Ajusta la potencia, el estanque, el lugar y la batería de partida. Después corta la red en plena nevazón.', boton: 'Cortar la red', logro: 'El grupo partió con frío, la bomba no botó la tensión y hay diésel hasta que abran el camino.',
      controles: [{ id: 'kva', n: 'Potencia del grupo', min: 20, max: 100, paso: 10, u: 'kVA' }, { id: 'litros', n: 'Estanque de diésel', min: 10, max: 200, paso: 10, u: 'litros' }, { id: 'lugar', n: 'Lugar', t: 'lista', ops: [['pas', 'Pasillo'], ['ven', 'Bajo las ventanas'], ['cas', 'Caseta ventilada']] }, { id: 'bat', n: 'Batería de partida', t: 'lista', ops: [['sin', 'Sin cargador'], ['car', 'Con cargador'], ['cal', 'Cargador y calefactor']] }],
      inicial: { kva: 30, litros: 20, lugar: 'ven', bat: 'sin' }, dibujo: dibGrupo, solucion: { kva: 60, litros: 60, lugar: 'cas', bat: 'cal' },
      pistas: ['El grupo mueve los 24 kW, pero la bomba al partir pide unas siete veces su corriente.', 'Multiplica: kVA por 0,8 por 0,27 te da los litros por hora a plena carga. La norma pide 120 minutos.', 'El motor tiene que partir solo, a −8 °C, después de meses detenido.'],
      revisar(r) {
        const e = grupo1(r); const min = Math.round(e.hPlena * 60);
        return [
          punto(e.alcanza, 'El grupo alcanza para toda la carga', `Son 24 kW y un grupo de ${num(r.kva, 0)} kVA entrega ${num(e.kW, 0)} kW. El motor se ahoga, la frecuencia baja y todo se apaga.`, 'La fuente tiene capacidad para todos los equipos conectados a ella (RIC N°08, 8.3).'),
          punto(e.alcanza ? e.dU <= DU_MAX : null, 'La bomba parte sin botar la tensión', `Parte la bomba y la tensión cae un ${num(e.dU * 100, 0)} %. Las luces parpadean y el monitor de la sala de parto se reinicia.`, 'Criterio: con una caída pasajera de hasta 20 % (clase G2 de la ISO 8528-5) los equipos siguen funcionando. El RIC no fija el número: pide condiciones adecuadas para todos los equipos (RIC N°08, 8.3).'),
          punto(e.alcanza ? e.uso >= 0.4 : null, 'El motor trabaja con buena carga', `Con 24 kW este grupo trabaja al ${num(e.uso * 100, 0)} %. El diésel se quema mal y ensucia el motor.`, 'Criterio: un motor diésel que pasa horas bajo el 40 % de su carga junta carbón y aceite en el escape.', { aviso: true }),
          punto(e.hPlena >= 2, 'El diésel dura dos horas a plena carga', `A plena carga gasta ${num(e.plena)} litros por hora. Con ${num(r.litros, 0)} litros se apaga a los ${min} minutos.`, 'El depósito de combustible alcanza para 120 minutos a plena carga como mínimo (RIC N°08, 8.8.2).'),
          punto(e.hPlena < 2 ? null : e.hReal >= HOSPITAL.horas, 'El diésel alcanza hasta que abran el camino', `Con los 24 kW del hospital dura ${num(e.hReal)} horas, y el camino puede estar cerrado 8.`, 'Criterio: los 120 minutos son el mínimo (RIC N°08, 8.8.2). Si el camión puede demorar 8 horas, guarda para 8 horas.', { aviso: true }),
          punto(r.lugar === 'cas', 'Los gases del escape quedan fuera del hospital', r.lugar === 'pas' ? 'El pasillo se llena de humo. En minutos hay monóxido de carbono en las salas.' : 'El viento mete el humo por las ventanas de los pacientes.', 'La fuente va en un lugar ventilado, donde los gases no puedan entrar a las zonas ocupadas (RIC N°08, 8.4).'),
          punto(r.lugar === 'cas', 'Solo llega al grupo quien sabe usarlo', r.lugar === 'pas' ? 'Cualquiera que pasa por el pasillo alcanza la parada de emergencia.' : 'En el patio queda a mano de cualquiera, y alguien aprieta la parada de emergencia.', 'La fuente es accesible solo para personal calificado o instruido (RIC N°08, 8.5).'),
          punto(r.bat === 'cal', 'El motor parte solo y con frío', r.bat === 'sin' ? 'La batería se descargó en los meses de espera. Llega la orden de partir y el motor no gira.' : 'A −8 °C la batería entrega poca corriente. El motor gira lento y no enciende.', 'Los equipos que parten con batería llevan monitoreo y carga automática, y calefactor si fuera necesario (RIC N°08, 8.8.3). Criterio: con noches de −8 °C hace falta.'),
        ];
      },
    },
  ],
  aprendiste: ['Grupo 2: no tolera interrupciones. Grupo 1: hasta 15 segundos. Grupo 0: hasta 15 minutos (RIC N°08, 7.1).', 'En un recinto asistencial la norma da ejemplos de qué servicio va en cada grupo (RIC N°11, 3.4.4).', 'El estanque dura 120 minutos a plena carga como mínimo (RIC N°08, 8.8.2) y la batería lleva carga automática (RIC N°08, 8.8.3).', 'Criterio: muchas veces manda el motor que parte directo, no la suma de los kW.'],
  enlaces: [['grupo-electrogeno', 'Calcular un grupo electrógeno'], ['zonas/medico', 'Recintos asistenciales: lo que pide el RIC N°11'], ['it-medico', 'Red IT médica']],
};

// ============================== 2. Transferencia automática ==============================
const B2 = {
  cr: { x: 66, y: 128, n: 'Red', l: 'izq', d: 'der', de: 'Fase de control de la red' }, cg: { x: 334, y: 128, n: 'Grupo', l: 'der', d: 'izq', de: 'Fase de control del grupo' },
  r21: { x: 146, y: 162, n: '21', l: 'izq', d: 'arriba', de: 'Contacto 21 de KR' }, r22: { x: 146, y: 208, n: '22', l: 'izq', d: 'abajo', de: 'Contacto 22 de KR' },
  g21: { x: 254, y: 162, n: '21', l: 'der', d: 'arriba', de: 'Contacto 21 de KG' }, g22: { x: 254, y: 208, n: '22', l: 'der', d: 'abajo', de: 'Contacto 22 de KG' },
  ra1: { x: 66, y: 228, n: 'A1', l: 'izq', d: 'der', de: 'Bobina de KR, A1' }, ra2: { x: 66, y: 276, n: 'A2', l: 'izq', d: 'abajo', de: 'Bobina de KR, A2' },
  ga1: { x: 334, y: 228, n: 'A1', l: 'der', d: 'izq', de: 'Bobina de KG, A1' }, ga2: { x: 334, y: 276, n: 'A2', l: 'der', d: 'abajo', de: 'Bobina de KG, A2' },
  n: { x: 200, y: 298, n: 'N', l: 'arriba', d: 'izq', de: 'Neutro de control', dd: { ga2: 'der', ga1: 'der', cg: 'der', g22: 'der' } },
};
// KR conecta la red y KG el grupo. Parte de cómo estaban y avanza hasta que se quedan quietos. pega: los contactos de KR
// quedaron soldados. zumba: un contactor se corta solo y vuelve a entrar. juntos: en algún momento los dos estuvieron cerrados.
export function transfiere2(cs, { red = false, grupo = false, pega = false }, { kr = false, kg = false } = {}) {
  let zumba = false; let juntos = false;
  const cierra = (a1, a2) => {
    const q = redes(cs, [...(kr ? [] : [['r21', 'r22']]), ...(kg ? [] : [['g21', 'g22']])]); const viva = (x) => (red && q.juntos(x, 'cr')) || (grupo && q.juntos(x, 'cg'));
    return (viva(a1) && q.juntos(a2, 'n')) || (viva(a2) && q.juntos(a1, 'n'));
  };
  for (let i = 0; i < 6; i++) {
    const r = (pega && kr) || cierra('ra1', 'ra2'); const cambia = r !== kr; kr = r; juntos ||= kr && kg;
    const g = cierra('ga1', 'ga2'); zumba = cambia || g !== kg; kg = g; juntos ||= kr && kg;
    if (!zumba) break;
  }
  return { kr, kg, zumba, juntos };
}
// Lo que hace el tablero en cada caso
export function casos2(cs) {
  const normal = transfiere2(cs, { red: true }); const sinRed = transfiere2(cs, { grupo: true }, normal);
  const q = redes(cs, [['r21', 'r22'], ['g21', 'g22']]);
  return { normal, sinRed, vuelve: transfiere2(cs, { red: true, grupo: true }, sinRed), prueba: transfiere2(cs, { red: true, grupo: true }, normal), pegado: transfiere2(cs, { grupo: true, pega: true }, normal), corto: q.juntos('cr', 'n') || q.juntos('cg', 'n') };
}
// Después de fallar, el dibujo muestra el primer caso que sale mal
function peor2(cs) {
  const c = casos2(cs);
  if (c.corto || !c.normal.kr || c.normal.zumba) return { ...c.normal, corto: c.corto };
  if (!c.sinRed.kg || c.sinRed.kr) return { corte: true, grupo: true, ...c.sinRed };
  if (c.prueba.juntos || c.vuelve.juntos) return { grupo: true, kr: true, kg: true }; // el momento en que se encuentran
  return c.pegado.kg ? { corte: true, grupo: true, pega: true, ...c.pegado } : c.normal;
}
export function mueve2(m, v, cs) {
  const s = { ...(m.kr === undefined ? casos2(cs).normal : m), [v]: !m[v] };
  if (v === 'corte' && s.corte) s.grupo = true; // sin red, el control hace partir el grupo
  return { ...s, ...transfiere2(cs, { red: !s.corte, grupo: !!s.grupo, pega: !!s.pega }, s) };
}
const estado2 = (cs, viva, m) => (!viva ? { kr: false, kg: false } : m.kr === undefined ? peor2(cs) : m);
const polo2 = (x, on, c) => circ(x, 56, 4, { f: '#fff', g: 1.6 }) + circ(x + 34, 56, 4, { f: '#fff', g: 1.6 }) + linea(x + 4, 56, x + (on ? 30 : 27), on ? 56 : 41, { c: on ? c : '#475569', g: 4 });
function dibTransferencia(cs, { viva = false, mandos = {} } = {}) {
  const e = estado2(cs, viva, mandos); const red = viva && !e.corte; const grupo = viva && !!e.grupo; const choque = red && grupo && e.kr && e.kg; const calle = !red && grupo && e.kr && e.kg; const luz = (e.kr && red) || (e.kg && grupo);
  const AZ = '#0a58c2'; const AM = '#d99a00'; const va = (x1, x2, on, c) => linea(x1, 56, x2, 56, { c: on ? c : '#9aa8b8', g: 4 }) + (on ? corre(`M${x1} 56 H${x2}`, '#fff7c2', 1.8, '4 12') : '');
  let s = D.fondoTecnico(322) + '<rect width="400" height="104" fill="#dbeaf3"/><rect y="94" width="400" height="10" fill="#c9d8b4"/><g transform="translate(0 10)">';
  s += trazo('M22 86 L31 14 L40 86 M18 28 H44 M20 42 H42 M26 58 L38 74 M36 58 L24 74', { c: '#475569', g: 2.4 }) + texto(52, 24, 'Red', { s: 12, b: true });
  s += va(44, 104, red || calle, calle ? AM : AZ) + polo2(104, e.kr, red ? AZ : calle ? AM : '#475569') + va(142, 176, (e.kr && red) || calle || (e.kg && grupo), e.kg && grupo && !red ? AM : AZ) + texto(121, 34, 'KR', { s: 12.5, a: 'middle', b: true });
  s += va(224, 258, luz, e.kg && grupo ? AM : AZ) + polo2(258, e.kg, grupo ? AM : '#475569') + va(296, 330, grupo, AM) + texto(275, 34, 'KG', { s: 12.5, a: 'middle', b: true });
  s += rect(178, 38, 44, 46, { f: '#fff', b: '#475569', g: 1.8, r: 2 }) + trazo('M172 40 L200 18 L228 40 Z', { f: '#9c4a32', c: '#5f2a1a', g: 1.8 }) + [184, 204].map((x) => rect(x, 46, 12, 12, { f: luz && !choque ? '#ffe27a' : '#33475c', b: '#475569', g: 1.2, r: 1 })).join('') + rect(194, 64, 12, 20, { f: '#8a5a2b', b: '#5f2a1a', g: 1.2, r: 1 });
  s += grupoG(328, 85, 0.62, { on: grupo }) + texto(362, 32, 'Grupo', { s: 12, a: 'middle', b: true });
  if (calle) s += D.minero(64, 86, { k: 0.62 }) + D.chispa(50, 48, 0.9);
  if (choque) s += D.chispa(200, 52, 2.4);
  s += '</g>';
  const caja = (x, tx, t, sub, on) => D.cuerpo(x, 144, 156, 148, { f: on ? '#eafaf0' : '#fdfefe', b: on ? D.BIEN : '#475569', g: 2, r: 10 }) + texto(tx, 170, t, { s: 15, a: 'middle', b: true }) + texto(tx, 186, sub, { s: 11.5, a: 'middle', c: GRIS });
  s += caja(22, 66, 'KR', 'Red', e.kr) + caja(222, 334, 'KG', 'Grupo', e.kg);
  const nc = (x, on) => linea(x, 171, x, 180, { g: 2.4 }) + linea(x, 199, x, 191, { g: 2.4 }) + linea(x, 199, x + (on ? 9 : 0), 180, { c: on ? D.MAL : D.BIEN, g: 3 }) + linea(x - 1, 180, x + 7, 180, { g: 2 });
  s += nc(146, e.kr) + nc(254, e.kg);
  const bob = (x, on) => linea(x, 237, x, 267, { g: 2.4 }) + rect(x - 13, 244, 26, 16, { f: on ? '#ffd35c' : '#fff', b: '#475569', g: 1.8, r: 2 });
  s += bob(66, e.kr && !e.pega) + bob(334, e.kg);
  const t = !viva ? '' : e.corto ? 'Corto en el mando' : e.zumba ? 'El contactor zumba' : choque ? 'Dos fuentes a la vez' : calle ? 'El grupo energiza la calle' : luz ? (e.kg ? 'Alimenta el grupo' : 'Alimenta la red') : 'Hospital sin energía';
  if (t) s += D.etiqueta(200, 16, t, { f: luz && !choque && !calle && !e.corto && !e.zumba ? D.BIEN : D.MAL, s: 12 });
  return { h: 322, cuerpo: s, alt: `Tablero de transferencia con ${cs.length} cables de control. Contactor de la red ${e.kr ? 'cerrado' : 'abierto'} y contactor del grupo ${e.kg ? 'cerrado' : 'abierto'}. ${viva ? `La red está ${red ? 'presente' : 'cortada'} y el grupo ${grupo ? 'andando' : 'detenido'}. ${t}.` : 'Sin energizar.'}` };
}
// Tensión de la red durante la última tormenta, en % de la nominal
export const tormenta2 = (t) => (t < 6 ? 100 : t < 6.3 ? 35 : t < 14 ? 100 : t < 16.5 ? 72 : t < 24 ? 100 : t < 46 ? 52 : t < 56 ? 76 : 92);
export const PARTE2 = 8; const CAMBIA2 = 1; const FIN2 = 76;
// Repite la tormenta con los ajustes del control. Devuelve lo que recibe el hospital y lo que hizo la transferencia.
export function repite2({ baja, espera, alta }) {
  const pts = []; let con = 'red'; let bajo = 0; let sube = 0; let listo = Infinity; const partidas = []; const vueltas = []; let mala = 0;
  for (let i = 0; i <= FIN2 * 10; i++) {
    const t = i / 10; const v = tormenta2(t);
    if (con === 'red') {
      bajo = v < baja ? bajo + 0.1 : 0;
      if (bajo > 0 && bajo >= espera - 1e-9 && listo === Infinity) { listo = t + PARTE2 + CAMBIA2; partidas.push(t); }
      if (listo < Infinity && t >= listo) { if (v < alta) con = 'grupo'; listo = Infinity; sube = 0; }
    } else {
      sube = v > alta ? sube + 0.1 : 0;
      if (sube >= 3) { con = 'red'; bajo = 0; vueltas.push([t, v]); }
    }
    const h = con === 'grupo' ? 100 : v; if (h < 60) mala += 0.1; // tiempo con la tensión muy baja
    pts.push([t, h]);
  }
  return { pts, partidas, vueltas, mala, queda: con };
}
function dibTormenta(r, { viva = false } = {}) {
  const X = 40; const W = 348; const Y = 104; const H = 142; const x = (t) => X + (t / FIN2) * W; const y = (v) => Y + H - (v / 110) * H; const q = viva ? repite2(r) : null;
  let s = D.fondoPared(300) + D.cuerpo(6, 8, 388, 70, { f: '#22303f', b: '#0f172a', g: 2, r: 8 }) + texto(18, 27, 'Control de transferencia', { s: 12, b: true, c: '#fff' });
  s += [['Parte con menos de', `${num(r.baja, 0)} %`, '#ff9d8a'], ['Espera', `${num(r.espera)} s`, '#ffd35c'], ['Vuelve con más de', `${num(r.alta, 0)} %`, '#9ff2b8']].map(([t, v, c], i) => D.pantalla(16 + i * 124, 34, 120, 38, '', {}) + texto(76 + i * 124, 48, t, { s: 11, a: 'middle', c: '#cbd5e1' }) + texto(76 + i * 124, 66, v, { s: 16, a: 'middle', b: true, c })).join('');
  const grid = Array.from({ length: FIN2 * 10 + 1 }, (_, i) => [i / 10, tormenta2(i / 10)]);
  s += D.grafico({ traza: viva ? 4 : 0, x: X, y: Y, w: W, h: H, x0: 0, x1: FIN2, y0: 0, y1: 110, series: [{ pts: grid, c: '#6fb7ff', g: 2.6 }, ...(q ? [{ pts: q.pts, c: '#ffd35c', g: 2.6 }] : [])], marcasY: [[0, '0'], [50, '50'], [100, '100']], marcasX: [[0, '0'], [20, '20 s'], [40, '40 s'], [60, '60 s']] });
  s += linea(X, y(r.baja), X + W, y(r.baja), { c: '#ff7a66', g: 2, d: '7 5' }) + linea(X, y(r.alta), X + W, y(r.alta), { c: '#5fe08a', g: 2, d: '7 5' });
  s += [['1', 6.15, 24], ['2', 15.2, 60], ['3', 35, 40], ['4', 51, 64]].map(([t, a, b]) => D.marca(x(a), y(b), t, { f: '#475569', r: 8.5 })).join('');
  s += texto(X, 96, 'Tensión en la última tormenta, en % de la nominal', { s: 11.5, c: GRIS });
  s += linea(44, 283, 62, 283, { c: '#2f7fb8', g: 4 }) + texto(67, 287, 'Red', { s: 11.5 }) + (viva ? linea(104, 283, 122, 283, { c: '#d99a00', g: 4 }) + texto(127, 287, 'Hospital', { s: 11.5 }) : '');
  if (q) {
    const t = q.partidas.length === 0 ? 'El grupo nunca partió' : q.mala > 15 + 0.35 ? `${num(q.mala, 0)} s casi sin luz` : q.partidas.length > 1 ? `El grupo partió ${q.partidas.length} veces` : q.queda === 'grupo' ? 'Nunca volvió a la red' : q.vueltas.some(([, v]) => v < 85) ? 'Volvió a una red mala' : 'Una partida y una vuelta';
    s += D.luego(4, D.etiqueta(284, 287, t, { f: t === 'Una partida y una vuelta' ? D.BIEN : D.MAL, s: 12 }));
  }
  return { h: 300, cuerpo: s, alt: `Control de transferencia y registro de la tensión en la última tormenta: un parpadeo de 0,3 segundos, una baja a 72 por ciento, una falla en 52 por ciento y la vuelta en 76 y después 92 por ciento. Parte con menos de ${r.baja} por ciento, espera ${num(r.espera)} segundos y vuelve con más de ${r.alta} por ciento.` };
}
const TT = 'El tablero de transferencia garantiza que la red y el grupo jamás estén presentes a la vez en la carga (RIC N°02, 4.25.1.9).';
const CAMBIO = 'El cambio se inicia de manera automática si la tensión cae bajo 0,6 veces la nominal durante al menos 0,5 segundos, y se restablece cuando supera 0,85 veces (RIC N°08, 8.14).';
const G2 = {
  id: 'g2', titulo: 'Nunca las dos a la vez', sub: 'Transferencia automática con enclavamiento', pieza: 'La sala de transferencia',
  orden: 'El grupo ya está en su caseta. Falta que el hospital pase solo de la red al grupo y vuelva, sin que las dos fuentes se encuentren nunca.',
  datos: [['Contactores', 'KR conecta la red y KG conecta el grupo'], ['Mando', 'Bobinas de 220 V. Cada contactor trae un contacto NC, 21 y 22'], ['Partida', '8 segundos para partir y 1 para cambiar'], ['Consumos', 'Grupo 0 y Grupo 1, que no espera más de 15 segundos']],
  etapas: [
    {
      tipo: 'cablear', titulo: 'Cablea el enclavamiento', pide: 'Lleva la fase de cada fuente a la bobina de su contactor, de modo que uno no pueda entrar si el otro está cerrado.', boton: 'Probar la transferencia', logro: 'Con cualquiera de los dos cerrado, el otro no puede entrar.',
      bornes: B2, hilos: ['C', 'N'], mandos: [{ id: 'corte', n: 'Red', t: 'Cortar o devolver la red' }, { id: 'grupo', n: 'Grupo', t: 'Partir o parar el grupo' }, { id: 'pega', n: 'KR', t: 'Pegar los contactos de KR' }], mueve: mueve2, dibujo: dibTransferencia,
      vivos: (cs, m) => { const e = estado2(cs, true, m); return corrientes(cs, { n: 0, ...(e.corte ? {} : { cr: 220 }), ...(e.grupo ? { cg: 220 } : {}) }, [['ra1', 'ra2', 500], ['ga1', 'ga2', 500]], [...(e.kr ? [] : [['r21', 'r22']]), ...(e.kg ? [] : [['g21', 'g22']])]); },
      solucion: [{ a: 'cr', b: 'g21', k: 'C' }, { a: 'g22', b: 'ra1', k: 'C' }, { a: 'ra2', b: 'n', k: 'N' }, { a: 'cg', b: 'r21', k: 'C' }, { a: 'r22', b: 'ga1', k: 'C' }, { a: 'ga2', b: 'n', k: 'N' }],
      pistas: ['Un contacto NC está cerrado cuando su contactor está suelto, y se abre cuando entra.', 'La fase que va a la bobina de KR pasa antes por el contacto NC de KG. Y al revés.', 'A2 de cada bobina va al neutro.'],
      revisar(cs) {
        const c = casos2(cs); const mal = cs.filter((x) => { const q = redes(cs); return q.juntos(x.a, 'n') !== (x.k === 'N'); });
        const JUNTAS = `${TT} Criterio: además de este enclavamiento eléctrico se pone uno mecánico entre los dos contactores.`;
        return [
          punto(!c.corto, 'El mando está libre de cortos', 'Una fase de control llega al neutro sin pasar por una bobina. Salta la protección y la transferencia no se mueve.', 'Criterio: entre la fase y el neutro de control siempre va una bobina. El mando sale de un circuito independiente, protegido con 10 A como máximo (RIC N°02, 6.2.15).'),
          punto(c.corto ? null : c.normal.kr && !c.normal.zumba, 'Con red, KR alimenta al hospital', c.normal.zumba ? 'KR entra, su propio contacto le corta la bobina, se suelta y vuelve a entrar. Zumba hasta quemarse.' : 'Hay red en la calle y el hospital está a oscuras: la bobina de KR no recibe su fase o su neutro.', 'Criterio: un contactor entra cuando su bobina tiene fase en un borne y neutro en el otro, y se queda así.'),
          punto(c.corto ? null : c.sinRed.kg && !c.sinRed.kr && !c.sinRed.zumba, 'Sin red, KG pasa el hospital al grupo', c.sinRed.kr ? 'KR sigue cerrado aunque se cortó la red. El grupo no puede tomar la carga con seguridad.' : 'El grupo está andando y KG no cierra. El hospital sigue a oscuras.', 'Para los grupos 1 y 2 la transferencia es automática. En el grupo 0 puede ser manual (RIC N°08, 8.8.1).'),
          punto(!c.prueba.juntos && !c.vuelve.juntos, 'La red y el grupo nunca entran juntos', `${c.prueba.juntos ? 'Haces partir el grupo para la prueba mensual, con la red presente. KG entra' : 'La red vuelve mientras el grupo sigue alimentando. KR entra'} sin esperar que el otro suelte, y las dos fuentes chocan en las barras.`, JUNTAS),
          punto(!c.pegado.kg, 'Si KR se queda pegado, KG no entra', 'Se corta la red y los contactos de KR están soldados. KG cierra igual, y el grupo energiza la línea de la calle justo cuando la cuadrilla la repara.', JUNTAS),
          punto(!mal.length, 'El neutro se reconoce por su color', 'Hay un cable que va al neutro sin ser blanco, o uno blanco que lleva fase. El que mantenga el tablero va a confiar en el color.', 'El neutro va en blanco (RIC N°04, 5.32). Para los cables de control el RIC no fija color.'),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Ajusta cuándo cambia y cuándo vuelve', pide: 'El registro muestra un parpadeo (1), una baja corta (2), la falla de verdad (3) y la red que vuelve de a poco (4). Ajusta el control y repite la tormenta.', boton: 'Repetir la tormenta', logro: 'Una sola partida, dentro de los 15 segundos, y la vuelta recién con la red sana.',
      controles: [{ id: 'baja', n: 'Parte si la tensión baja de', min: 40, max: 90, paso: 5, u: '%' }, { id: 'espera', n: 'Espera antes de partir', min: 0, max: 10, paso: 0.5, u: 's' }, { id: 'alta', n: 'Vuelve si la tensión sube de', min: 60, max: 100, paso: 5, u: '%' }],
      inicial: { baja: 90, espera: 0, alta: 70 }, dibujo: dibTormenta, solucion: { baja: 60, espera: 0.5, alta: 85 },
      pistas: ['La norma dice bajo cuánto y por cuánto tiempo tiene que caer la tensión para partir.', 'Suma: la espera, 8 segundos de partida y 1 de cambio. El Grupo 1 tolera 15.', 'Si vuelves con la red en 76 %, los equipos trabajan mal. La norma pide más de 0,85.'],
      revisar(r) {
        const total = r.espera + PARTE2 + CAMBIA2;
        return [
          punto(r.baja >= 60, 'Reconoce una red que ya no sirve', `La red quedó en 52 % y el control espera que baje de ${num(r.baja, 0)} %. El grupo no parte y el hospital sigue con la tensión por el suelo.`, CAMBIO),
          punto(r.espera >= 0.5, 'Un parpadeo no hace partir el grupo', 'La luz parpadea 0,3 segundos y el control ya mandó a partir. En un invierno la batería y el motor de partida no aguantan.', CAMBIO),
          punto(total > 15 ? false : r.baja < 60 ? null : true, 'El Grupo 1 vuelve antes de 15 segundos', `Espera ${num(r.espera)} s, el grupo tarda 8 en partir y 1 en cambiar: son ${num(total)} segundos sin energía.`, 'El Grupo 1 no tolera interrupciones de más de 15 segundos (RIC N°08, 7.1).'),
          punto(r.alta >= 85, 'Vuelve a la red cuando está sana', `${r.alta <= 75 ? 'La red volvió con 76 %' : `La red puede quedar en ${r.alta + 1} %`} y el control la acepta igual. Los motores se calientan y los equipos se reinician.`, CAMBIO),
          punto(r.alta > 90 ? false : r.baja < 60 || r.alta < 85 ? null : true, 'Vuelve a la red cuando ya se puede', `La red se quedó en 92 % y el control pide ${num(r.alta, 0)} %. El grupo sigue andando hasta acabar el diésel.`, CAMBIO),
          punto(r.baja <= 70, 'No parte por una baja corta', `La red bajó a 72 % por 2,5 segundos. Con ${num(r.baja, 0)} % el control la cuenta como falla${r.espera <= 2.5 ? ' y hace partir el grupo de más' : ''}.`, 'Criterio: la norma obliga a partir bajo 0,6 veces la nominal (RIC N°08, 8.14). Más arriba parte igual, pero también por bajas que se arreglan solas.', { aviso: true }),
          punto(r.baja < 60 || r.espera < 0.5 || total > 15 ? null : r.espera === 0.5, 'Parte apenas la norma lo pide', `La red ya cayó y el control espera ${num(r.espera)} segundos antes de llamar al grupo. Todo lo que no tiene UPS sigue apagado.`, CAMBIO, { aviso: true }),
          punto(r.alta === 90 ? false : r.alta === 85 || null, 'Vuelve con el valor de la norma', 'Con 88 % la red ya sirve y tú sigues gastando diésel.', 'Criterio: la norma manda restablecer sobre 0,85 veces la nominal (RIC N°08, 8.14). Un ajuste más alto solo alarga la espera.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['La red y el grupo jamás están presentes a la vez en la carga (RIC N°02, 4.25.1.9).', 'Los grupos 1 y 2 llevan transferencia automática. El grupo 0 puede ser manual (RIC N°08, 8.8.1).', 'El cambio parte bajo 0,6 veces la tensión nominal por al menos 0,5 segundos y se restablece sobre 0,85 (RIC N°08, 8.14).', 'Criterio: el contacto NC de cada contactor va en serie con la bobina del otro, y además se pone un enclavamiento mecánico.'],
  enlaces: [['esquemas/transferencia-auto', 'Grupo con transferencia automática'], ['esquemas/transferencia-manual', 'Generador con transferencia manual'], ['grupo-electrogeno', 'Calcular un grupo electrógeno']],
};

// ============================== 3. UPS de la sala de parto ==============================
const H3 = [
  { id: 'ups', n: 'Equipo que cubre el hueco', caja: [146, 66, 98, 146], ops: [
    { id: 'sby', n: 'UPS de respaldo (offline)', d: 'La carga va directo a la red. Si falla, un relé la pasa a la batería en unos 10 milisegundos.' },
    { id: 'onl', n: 'UPS en línea (doble conversión)', d: 'La carga vive siempre del inversor. La red solo mantiene cargadas las baterías.' },
    { id: 'gru', n: 'Un segundo grupo electrógeno', d: 'Uno más chico, solo para la sala. Parte en 8 segundos.' }] },
  { id: 'bat', n: 'Baterías', caja: [14, 132, 112, 74], ops: [
    { id: 'aut', n: 'Baterías de camión', d: '12 V y 200 Ah. Se consiguen en cualquier parte y cuestan la mitad.' },
    { id: 'cor', n: 'Selladas de 5 años', d: 'Estacionarias, para alarmas. Vida útil de 5 años a 20 °C.' },
    { id: 'est', n: 'Estacionarias de 10 años', d: 'De válvula regulada y uso industrial. Vida útil de 10 años a 20 °C.' }] },
  { id: 'lug', n: 'Dónde van las baterías', caja: [14, 42, 112, 82], ops: [
    { id: 'clo', n: 'Clóset del pasillo', d: 'Queda cerca y bien cerrado, para que no moleste el ruido.' },
    { id: 'cam', n: 'Bajo la camilla', d: 'En la misma sala. El cable es más corto.' },
    { id: 'rec', n: 'Sala con ventilación y llave', d: 'Aire que entra abajo y sale arriba. Entra solo el personal de mantención.' }] },
  { id: 'min', n: 'Autonomía con toda la carga', caja: [8, 226, 184, 42], ops: [
    { id: '10', n: '10 minutos', d: 'Sobra para los 11 segundos que tarda el grupo.' },
    { id: '30', n: '30 minutos', d: 'Alcanza para revisar el grupo si no parte.' },
    { id: '60', n: '60 minutos', d: 'Al final de la hora la tensión sigue sobre el 85 % de la nominal.' }] },
  { id: 'cab', n: 'Cable hacia la sala', caja: [208, 226, 184, 42], ops: [
    { id: 'thhn', n: 'THHN en tubo de PVC', d: 'El mismo de los enchufes del hospital.' },
    { id: 'goma', n: 'Cordón de goma H07RN-F', d: 'Flexible y resistente a los golpes.' },
    { id: 'rz1', n: 'RZ1-K libre de halógenos', d: 'No propaga la llama y casi no hace humo. Va en canalización del mismo tipo.' }] },
];
const bateria3 = (x, y, w, h, c, t) => rect(x, y, w, h, { f: c, b: '#1f2937', g: 1.6, r: 3 }) + rect(x + 5, y - 5, 8, 6, { f: '#c2413a', b: '#5f1410', g: 1, r: 1.5 }) + rect(x + w - 13, y - 5, 8, 6, { f: '#1f2933', b: '#0b1520', g: 1, r: 1.5 }) + texto(x + w / 2, y + h / 2 + 4, t, { s: 11, a: 'middle', b: true, c: '#fff' });
const camilla3 = (x, y) => rect(x, y, 84, 9, { f: '#dbeafe', b: '#475569', g: 1.6, r: 4 }) + circ(x + 13, y - 7, 7, { f: '#e8b58a', b: '#7a4a2a', g: 1.2 }) + `<path d="M${x + 22} ${y} q2 -10 14 -10 q12 -9 20 0 q14 0 22 10 Z" fill="#7dd3c0" stroke="#1f6f60" stroke-width="1.4"/>`;
function dibUps(r, { viva = false } = {}) {
  const parpa = r.ups === 'sby'; const corta = r.ups === 'gru'; const explota = viva && r.lug === 'clo'; const dura = Number(r.min) >= 60; const humoC = viva && r.cab && r.cab !== 'rz1'; const luz = !viva || (!corta && !parpa && r.bat !== 'aut' && dura);
  let s = D.fondoPared(300, { piso: 214 }) + rect(6, 24, 128, 190, { f: r.lug === 'rec' ? '#eef4f8' : r.lug === 'cam' ? '#f3faf8' : r.lug === 'clo' ? '#d8b98f' : '#f8fafc', b: '#475569', g: 2, r: 3 }) + rect(254, 24, 140, 190, { f: luz ? '#fffaf0' : '#1c2939', b: '#475569', g: 2, r: 3 });
  s += texto(70, 19, 'Baterías', { s: 11.5, a: 'middle', b: true }) + texto(195, 58, 'Respaldo', { s: 11.5, a: 'middle', b: true }) + texto(324, 19, 'Sala de parto', { s: 11.5, a: 'middle', b: true });
  // Lugar de las baterías
  if (r.lug === 'rec') s += rect(16, 30, 38, 16, { f: '#dbe4ee', b: '#475569', g: 1.4, r: 2 }) + [35, 38, 41].map((y) => linea(20, y, 50, y, { c: '#64748b', g: 1.4 })).join('') + [27, 43].map((x) => trazo(`M${x} 126 q-6 -9 0 -18 t0 -18 t0 -18 v-10 l-5 8 m5 -8 l5 8`, { c: '#38a3d1', g: 2.4 })).join('') + rect(88, 50, 34, 66, { f: '#9fb4c4', b: '#475569', g: 1.6, r: 2 }) + circ(114, 84, 3.6, { f: '#ffd23f', b: '#7a5200', g: 1 }) + texto(105, 72, 'Llave', { s: 11, a: 'middle', b: true });
  if (r.lug === 'clo') s += linea(70, 26, 70, 128, { c: '#7a5a34', g: 2 }) + circ(64, 84, 3, { f: '#5f3f1a', g: 0.8 }) + circ(76, 84, 3, { f: '#5f3f1a', g: 0.8 }) + (viva ? '' : [[36, 60], [52, 48], [92, 56], [106, 74], [30, 92]].map(([x, y]) => circ(x, y, 4, { f: 'none', b: '#a5703a', g: 1.2 })).join(''));
  if (r.lug === 'cam') s += camilla3(28, 104) + trazo('M34 113 V126 M106 113 V126', { c: '#64748b', g: 2.4 });
  if (!r.lug) s += D.etiqueta(70, 88, '¿Dónde van?', { f: '#64748b', s: 11 });
  // Banco de baterías
  if (r.bat) { const [c, t] = { aut: ['#6b4d1f', '200 Ah'], cor: ['#64748b', '5 años'], est: ['#1f6f8f', '10 años'] }[r.bat]; s += [0, 1].map((i) => [0, 1].map((k) => bateria3(18 + k * 54, 144 + i * 34, 50, 25, c, t)).join('')).join(''); }
  if (explota) s += D.chispa(70, 120, 3) + texto(70, 60, 'Gas encerrado', { s: 11.5, a: 'middle', b: true, c: D.MAL });
  // UPS o grupo
  if (r.ups === 'gru') s += rect(148, 124, 94, 88, { f: '#e9eef3', b: '#94a3b8', g: 1.4, r: 4 }) + grupoG(152, 206, 0.82, { on: viva });
  else if (r.ups) s += D.cuerpo(154, 72, 82, 138, { f: '#2b3a4d', b: '#0f172a', g: 2, r: 6 }) + D.pantalla(161, 80, 68, 26, viva ? (parpa ? '10 ms' : '0 ms') : 'Red', { s: 14, c: viva && parpa ? '#ffb4a8' : '#9ff2b8' }) + texto(195, 122, parpa ? 'Offline' : 'En línea', { s: 11.5, a: 'middle', b: true, c: '#fff' }) + [0, 1, 2, 3, 4].map((i) => linea(166, 134 + i * 7, 224, 134 + i * 7, { c: '#5f7488', g: 1.8 })).join('') + (parpa ? trazo('M170 186 H186 M204 186 H220 M186 186 L203 176', { c: '#ffd35c', g: 2.6 }) : rect(170, 176, 20, 20, { f: '#fff', b: '#0f172a', g: 1.2, r: 2 }) + trazo('M174 192 L186 180 M174 183 h5 M181 191 q2 -4 5 0', { g: 1.3 }) + rect(200, 176, 20, 20, { f: '#fff', b: '#0f172a', g: 1.2, r: 2 }) + trazo('M204 192 L216 180 M204 184 q2 -4 5 0 M211 191 h5', { g: 1.3 }) + linea(190, 186, 200, 186, { c: '#ffd35c', g: 2.6 }));
  const vive = viva && luz; s += trazo('M134 176 H154', { c: '#c2413a', g: 3 }) + linea(236, 176, 262, 176, { c: vive ? '#0a58c2' : '#94a3b8', g: 3 }) + (vive ? corre('M134 176 H154', '#fff7c2', 1.6, '3 5') + corre('M236 176 H262', '#fff7c2', 1.6, '3 5') : '');
  // Sala de parto
  s += (luz ? D.resplandor(324, 74, 46, { o: 0.5 }) : '') + linea(324, 26, 324, 48, { c: luz ? '#64748b' : '#cbd5e1', g: 3.4 }) + `<path d="M296 66 a28 19 0 0 1 56 0 Z" fill="${luz ? '#ffd35c' : '#475569'}" stroke="#8a6500" stroke-width="1.8"/>` + camilla3(282, 164) + trazo('M292 173 V212 M356 173 V212', { c: '#64748b', g: 3 }) + rect(266, 100, 44, 32, { f: '#0d1f17', b: '#64748b', g: 1.6, r: 3 }) + trazo(luz ? 'M270 117 h7 l4 -9 l5 17 l4 -8 h16' : 'M270 117 H306', { c: luz ? '#9ff2b8' : '#ff7a66', g: 1.8 }) + D.minero(376, 212, { k: 0.95, c: '#2f7fb8', casco: false });
  if (humoC) s += humo([[270, 200, 11], [288, 192, 13], [308, 198, 12], [330, 190, 14], [352, 198, 12]], 0.6);
  // Autonomía y cable
  s += rect(8, 226, 184, 42, { f: '#fff', b: '#94a3b8', g: 1.4, r: 6 }) + texto(16, 241, r.min ? `Autonomía: ${r.min} min` : 'Autonomía', { s: 11.5, b: true }) + rect(16, 248, 168, 12, { f: '#eef2f6', b: '#64748b', g: 1.3, r: 4 }) + (r.min ? rect(17.5, 249.5, (165 * Number(r.min)) / 60, 9, { f: dura ? '#9bd3ae' : '#f0b36b', b: 'none', g: 0, r: 3 }) : '');
  s += rect(208, 226, 184, 42, { f: '#fff', b: '#94a3b8', g: 1.4, r: 6 }); if (r.cab) { const [c, b, t] = { thhn: ['#d7dce2', '#8b95a1', 'THHN'], goma: ['#2b2f36', '#0b1520', 'H07RN-F'], rz1: ['#3b9b57', '#1c5c30', 'RZ1-K'] }[r.cab]; s += rect(216, 238, 128, 18, { f: c, b, g: 1.6, r: 8 }) + texto(280, 251, t, { s: 11.5, a: 'middle', b: true, c: r.cab === 'thhn' ? TINTA : '#fff' }) + [241, 247, 253].map((y, i) => linea(344, y, 372, y, { c: ['#0a58c2', '#f8fafc', '#2e9d3a'][i], g: 4 })).join('') + linea(344, 247, 372, 247, { c: '#94a3b8', g: 0.8 }); } else s += texto(300, 251, 'Cable', { s: 11.5, a: 'middle', b: true });
  if (viva) {
    const t = corta ? 'La sala quedó 8 s a oscuras' : parpa ? 'La sala parpadeó' : r.lug === 'clo' ? 'Explotó el gas de las baterías' : r.lug === 'cam' ? 'Baterías al alcance de todos' : r.bat === 'aut' ? 'La batería de camión no aguantó' : !dura ? (r.min ? `Se acabó a los ${r.min} minutos` : 'La sala no tiene respaldo') : r.bat === 'cor' ? 'Hay que cambiarlas a los 5 años' : humoC ? 'El cable llenó de humo la sala' : '';
    s += t ? D.etiqueta(200, 288, t, { f: D.MAL, s: 12.5 }) : D.etiqueta(200, 288, 'La sala no notó el corte', { f: D.BIEN, s: 12.5 });
  }
  const nom = (h) => elegida(h, r)?.n.toLowerCase() || 'sin elegir';
  return { h: 300, cuerpo: s, alt: `Sala de parto con su respaldo. Equipo: ${nom(H3[0])}. Baterías: ${nom(H3[1])}. Lugar: ${nom(H3[2])}. Autonomía: ${nom(H3[3])}. Cable: ${nom(H3[4])}.${viva ? ` Se cortó la red y la sala ${luz ? 'sigue iluminada' : 'quedó a oscuras'}.` : ''}` };
}
// Cuatro baterías de 12 V en serie. La 3 tiene celdas malas: en reposo casi no se nota
export const BANCO3 = { rep: [12.8, 12.7, 12.4, 12.8], car: [11.6, 11.5, 5.9, 11.6] };
export const MINIMO3 = 0.85 * 48;
const PUNTOS3 = Object.fromEntries([0, 1, 2, 3].flatMap((i) => [[`p${i + 1}`, { x: 39 + i * 92, y: 96, n: '+', l: 'abajo', de: `Positivo de la batería ${i + 1}`, c: `${i + 1} (+)` }], [`n${i + 1}`, { x: 85 + i * 92, y: 96, n: '−', l: 'abajo', de: `Negativo de la batería ${i + 1}`, c: `${i + 1} (−)` }]]));
function leer3(a, b, modo) {
  const V = BANCO3[modo]; const pot = (x) => { const i = Number(x[1]) - 1; const bajo = V.slice(i + 1).reduce((q, v) => q + v, 0); return x[0] === 'p' ? bajo + V[i] : bajo; };
  return `${num(pot(a) - pot(b), 1)} V`;
}
function dibBanco(r, { a, b, modo = 'rep', viva = false, hecho = false } = {}) {
  let s = D.fondoTecnico(290) + rect(6, 60, 388, 116, { f: '#dbe4ee', b: '#94a3b8', g: 1.4, r: 6 });
  [0, 1, 2, 3].forEach((i) => { const x = 23 + i * 92; s += D.cuerpo(x, 96, 78, 74, { f: '#b9dcea', b: '#0f3d50', g: 2, r: 5 }) + texto(x + 39, 142, `Batería ${i + 1}`, { s: 11.5, a: 'middle', b: true }) + texto(x + 39, 158, '12 V', { s: 12, a: 'middle' }); if (i < 3) s += trazo(`M${85 + i * 92} 88 V78 H${131 + i * 92} V88`, { c: '#b7791f', g: 5 }); });
  s += trazo('M39 88 V34 H92', { c: '#c2413a', g: 4 }) + trazo('M361 88 V34 H292', { c: '#1b1b1b', g: 4 }) + D.cuerpo(92, 14, 200, 38, { f: '#2b3a4d', b: '#0f172a', g: 2, r: 6 }) + texto(192, 31, modo === 'car' ? 'UPS con la sala a plena carga' : 'UPS con red, baterías en reposo', { s: 11.5, a: 'middle', b: true, c: '#fff' }) + texto(192, 45, 'Banco de 48 V', { s: 11, a: 'middle', c: '#b8c7d6' });
  if (modo === 'car') s += corre('M39 88 V34 H92', '#fff7c2', 1.6, '4 12') + corre('M292 34 H361 V88', '#fff7c2', 1.6, '4 12');
  s += en(18, 186, 0.62, D.multimetro(0, 0, { lectura: a && b ? leer3(a, b, modo) : '—', modo: 'V CC', w: 150, h: 156 }));
  s += panel(124, 190, 268, 92, 'Prueba anual') + ['La UPS se apagó a los 12 minutos.', 'Mínimo con toda la carga: 40,8 V,', 'que son 10,2 V por batería.'].map((t, i) => texto(136, 224 + i * 18, t, { s: 12 })).join('');
  // Con el informe entregado: la batería mala, o el próximo corte
  if (hecho) s += D.late(rect(207, 96, 78, 74, { f: 'none', b: D.MAL, g: 4, r: 5 })) + D.etiqueta(246, 163, '5,9 V', { f: D.MAL });
  else if (viva && r.dx) s += (r.dx === 'b2' ? D.etiqueta(154, 163, 'Nueva', { f: '#1f5fbf' }) : '') + D.luego(0.7, D.etiqueta(200, 69, 'En el próximo corte se apagó otra vez', { f: D.MAL }));
  return { h: 290, cuerpo: s, alt: `Cuatro baterías de 12 V en serie, unidas a una UPS de 48 V, ${modo === 'car' ? 'alimentando la sala a plena carga' : 'en reposo'}. Un tester mide entre los bornes que elijas.` };
}
const G3 = {
  id: 'g3', titulo: 'Ni un parpadeo', sub: 'UPS y baterías de la sala de parto', pieza: 'La sala de baterías',
  orden: 'El grupo electrógeno toma la carga a los 11 segundos. La sala de parto no puede esperar ni uno. Falta lo que cubre ese hueco, y después aprender a revisarlo.',
  datos: [['Sala de parto', 'Grupo 2: no tolera interrupciones'], ['Grupo electrógeno', 'Toma la carga a los 11 segundos'], ['Banco', '4 baterías de 12 V en serie, 48 V'], ['Edificio', '2 pisos']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Arma el respaldo sin corte', pide: 'Toca cada recuadro y elige el equipo, las baterías, su lugar, la autonomía y el cable.', boton: 'Cortar la red', logro: 'Se cortó la red, partió el grupo y en la sala nadie se dio cuenta.',
      huecos: H3, dibujo: dibUps, solucion: { ups: 'onl', bat: 'est', lug: 'rec', min: '60', cab: 'rz1' },
      pistas: ['El Grupo 2 no tolera ninguna interrupción, ni de milisegundos.', 'Al cargarse, las baterías pueden soltar un gas que explota. ¿Por dónde sale?', 'La norma fija cuánto tienen que durar las baterías con toda la carga conectada.'],
      revisar(r) {
        const [ups, bat, lug, min, cab] = H3.map((h) => elegida(h, r)); const EST = 'Las baterías de emergencia son de tipo estacionario y no se permiten las de vehículos (RIC N°08, 8.7.1).';
        return [
          punto(ups.id === 'onl', 'La sala no nota el corte', ups.id === 'gru' ? 'El segundo grupo también tarda 8 segundos en partir. La sala queda a oscuras todo ese rato.' : 'El relé se mueve en 10 milisegundos. La lámpara parpadea y el monitor puede reiniciarse.', 'El Grupo 2 no tolera interrupciones (RIC N°08, 7.1), y las UPS se usan sobre todo para él (RIC N°08, 8.11.2). Criterio: la UPS en línea es la que no tiene tiempo de cambio.'),
          punto(bat.id !== 'aut', 'Las baterías son para esperar cargadas', 'La batería de camión está hecha para dar un golpe de partida. Descargada a fondo unas pocas veces, se muere.', EST),
          punto(bat.id === 'aut' ? null : bat.id !== 'cor', 'Las baterías duran lo que pide la norma', 'A los 5 años el banco ya no sirve, y nadie anotó la fecha.', 'La vida útil mínima de las baterías a 20 °C es de 10 años (RIC N°08, 8.12).'),
          punto(lug.id === 'clo' ? false : lug.id === 'rec' || null, 'El gas de las baterías tiene por donde salir', 'Con la carga las baterías sueltan hidrógeno. El clóset lo junta, un interruptor chispea y explota.', 'Las baterías van en un recinto ventilado, para que no se acumule una mezcla gaseosa explosiva (RIC N°08, 8.7.1 e)).'),
          punto(lug.id === 'cam' ? false : lug.id === 'rec' || null, 'A las baterías llega solo quien las mantiene', 'Bajo la camilla quedan a mano de todos: alguien empuja un cable con el pie y la UPS se apaga.', 'La fuente es accesible solo para personal calificado o instruido (RIC N°08, 8.5).'),
          punto(min.id === '60', 'Las baterías aguantan la hora completa', `Una noche el grupo no parte. A los ${min.id} minutos la sala se apaga y todavía lo están reparando.`, 'Con toda la carga conectada, la batería mantiene al menos el 85 % de su tensión nominal por 60 minutos, y por 120 en edificios de más de 5 pisos (RIC N°08, 8.7.1 c)).'),
          punto(cab.id === 'rz1', 'El cable no llena de humo la sala', cab.id === 'thhn' ? 'Se quema un tablero. El PVC del cable y del tubo suelta humo negro y ácido en la sala.' : 'Se quema un tablero. El cordón de goma sigue ardiendo hasta la sala y la llena de humo.', 'Las cargas del sistema de emergencia van con RZ1-K (RIC N°08, 9.5, tabla 8.1), en canalización que no propaga la llama ni emite gases tóxicos y halógenos (RIC N°08, 9.4).'),
        ];
      },
    },
    {
      tipo: 'medir', titulo: 'Encuentra la batería mala', pide: 'Pasó un año y en la prueba la UPS se apagó a los 12 minutos. Mide las baterías en reposo y con carga, y di cuál falla.', boton: 'Entregar el informe', logro: 'En reposo parecía buena. Con carga cayó a 5,9 V y arrastró a todo el banco.',
      puntos: PUNTOS3, modoN: 'Las baterías están', modo: 'rep', modos: [['rep', 'En reposo'], ['car', 'Con carga']], leer: leer3, dibujo: dibBanco, solucion: { dx: 'b3', modo: 'car' },
      ops: [{ id: 'ok', n: 'Las cuatro están buenas' }, { id: 'b2', n: 'La batería 2 está mala' }, { id: 'b3', n: 'La batería 3 está mala' }, { id: 'pue', n: 'Un puente entre baterías está suelto' }],
      pistas: ['Mide cada batería entre su + y su −, y compáralas.', 'En reposo todas dan más de 12 V. Cambia a «Con carga» y repite.', 'Un puente suelto se ve midiendo entre el − de una y el + de la que sigue.'],
      revisar: (r) => [punto(r.dx === 'b3', 'El informe dice qué batería cambiar', { ok: 'Con carga el banco entrega 40,6 V, menos de los 40,8 V que son el 85 %. En el próximo corte se apaga otra vez.', b2: 'La batería 2 da 11,5 V con carga, igual que la 1 y la 4. Cambias una buena y la mala sigue ahí.', pue: 'Entre el − de una y el + de la siguiente hay 0 V, también con carga: los puentes están firmes.' }[r.dx], 'A las baterías de los sistemas de emergencia se les hace mantenimiento según el fabricante, y al menos una vez al año (RIC N°08, 6.11). Criterio: una celda mala se descubre con carga, porque en reposo casi no se nota.')],
    },
  ],
  aprendiste: ['El Grupo 2 no tolera interrupciones (RIC N°08, 7.1). La UPS cubre el tiempo que tarda en entrar la otra fuente (RIC N°08, 8.11.2).', 'Las baterías de emergencia son estacionarias, van en un recinto ventilado y con toda la carga mantienen al menos el 85 % de su tensión, por 60 minutos o por 120 en edificios de más de 5 pisos (RIC N°08, 8.7.1).', 'Su mantenimiento es al menos una vez al año (RIC N°08, 6.11), y las pruebas quedan en un registro escrito (RIC N°08, 6.10).', 'Criterio: mide las baterías con carga y compara una con otra. La que cae sola es la mala.'],
  enlaces: [['bess-plomo', 'Baterías de plomo: carga y ventilación'], ['it-medico', 'Red IT médica'], ['zonas/medico', 'Recintos asistenciales']],
};

// ============================== 4. Paneles en el techo de la escuela ==============================
export const PANEL4 = { ...PANEL_DEFECTO, Tmin: -10 }; export const INV4 = { ...INVERSOR_DEFECTO, kW: 8, L: 45, pide: 10 };
const CABLES4 = { thhn: { n: 'THHN 4', S: 4 }, f25: { n: 'Solar 2,5', S: 2.5 }, f4: { n: 'Solar 4', S: 4 }, f6: { n: 'Solar 6', S: 6 } };
// n paneles en serie en cada techo
export function serie4({ n, cable }) {
  const P = PANEL4; const { S } = CABLES4[cable]; const Voc = n * porTemp(P.Voc, -P.coefVoc, P.Tmin);
  return { Voc, kWp: (2 * n * P.Wp) / 1000, caida: caidaDC({ L: INV4.L, I: P.Imp, V: n * P.Vmp, S }).pct, Imin: 1.25 * 1.25 * P.Isc, Iz: capacidadCC(S) };
}
// Punto del techo: lado izq (norte) o der (este), u de la orilla a la cumbrera central, v de arriba abajo
const techo4 = (izq, u, v) => { const x = (92 - 72 * v) * (1 - u) + 196 * u; return [izq ? x : 400 - x, 62 + 84 * v]; };
function paneles4(izq, n, color) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const c = i % 6; const f = Math.floor(i / 6); const u0 = 0.06 + c * 0.155; const v0 = 0.07 + f * 0.46; const q = [[u0, v0], [u0 + 0.14, v0], [u0 + 0.14, v0 + 0.41], [u0, v0 + 0.41]].map(([u, v]) => techo4(izq, u, v)); const fuera = f > 1;
    s += trazo(`M${q.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`, { f: fuera ? '#f3b1aa' : color(i), c: fuera ? D.MAL : '#dfe9f0', g: fuera ? 1.6 : 1.2 });
  }
  return s;
}
function dibTecho(r, { viva = false } = {}) {
  const e = serie4(r); const quema = e.Voc > INV4.Vmax; const A = '#173a6b'; const B = '#0f6b6b'; const mezcla = r.este === 'mez'; const malo = r.este !== 'mppt';
  let s = '<rect width="400" height="300" fill="#cfe5f3"/>' + D.resplandor(34, 52, 40, { o: 0.5 }) + circ(34, 52, 15, { f: '#ffd35c', b: '#e8a800', g: 1.6 }) + trazo('M0 150 L60 96 L120 138 L300 120 L352 84 L400 124 V230 H0 Z', { f: '#b9cdd9', c: '#a4bccb', g: 1 }) + '<rect y="222" width="400" height="78" fill="#e9f1f5"/>';
  s += rect(40, 146, 320, 82, { f: '#f6ead2', b: '#7a6a4a', g: 2, r: 2 }) + trazo('M20 146 L92 62 H196 V146 Z', { f: '#b5533c', c: '#6e2c1c', g: 2 }) + trazo('M380 146 L308 62 H204 V146 Z', { f: '#a04a35', c: '#6e2c1c', g: 2 }) + linea(200, 60, 200, 148, { c: '#6e2c1c', g: 5 });
  s += [62, 116, 250, 304].map((x) => rect(x, 164, 36, 30, { f: '#cfe5f3', b: '#7a6a4a', g: 1.8, r: 2 }) + linea(x + 18, 164, x + 18, 194, { c: '#7a6a4a', g: 1.4 })).join('') + rect(182, 170, 36, 58, { f: '#2f7fb8', b: '#163b58', g: 1.8, r: 2 }) + texto(200, 162, 'Escuela', { s: 12, a: 'middle', b: true });
  s += paneles4(true, r.n, (i) => (mezcla && i % 2 ? B : A)) + paneles4(false, r.n, (i) => (mezcla && i % 2 === 0 ? A : B)) + D.etiqueta(116, 54, 'Techo norte', { f: '#173a6b', s: 11 }) + D.etiqueta(284, 54, 'Techo este', { f: '#0f6b6b', s: 11 }) + D.etiqueta(368, 24, '−10 °C', { f: '#0a58c2', s: 11 });
  // Inversor con sus dos entradas, y cable
  const vivo = viva && !quema; s += D.cuerpo(8, 236, 250, 58, { f: '#f8fafc', b: quema && viva ? D.MAL : '#475569', g: 2, r: 8 }) + texto(18, 252, 'Inversor: 600 V', { s: 11.5, b: true }) + D.pantalla(18, 258, 104, 28, viva ? (quema ? 'Falla' : num(e.Voc, 0)) : '—', { u: viva && !quema ? 'V' : '', s: 16, c: quema ? '#ffb4a8' : '#9ff2b8' });
  s += ['1', '2'].map((t, i) => { const usa = i === 0 || r.este !== 'par'; return rect(136 + i * 60, 242, 54, 44, { f: usa ? '#e4f3ea' : '#eef2f6', b: usa ? D.BIEN : '#94a3b8', g: 1.4, r: 4 }) + texto(163 + i * 60, 258, `MPPT ${t}`, { s: 11, a: 'middle', b: true }) + (usa ? [0, ...(r.este === 'par' ? [1] : [])].map((k) => circ(163 + i * 60 + (r.este === 'par' ? k * 16 - 8 : 0), 272, 6, { f: mezcla ? '#7f8ea3' : (i + k) ? B : A, b: '#fff', g: 1.4 })).join('') : texto(163 + i * 60, 276, 'Libre', { s: 11, a: 'middle', c: GRIS })); }).join('');
  s += rect(266, 236, 126, 58, { f: '#fff', b: '#94a3b8', g: 1.4, r: 8 }) + texto(329, 252, `${CABLES4[r.cable].n} mm²`, { s: 12, a: 'middle', b: true }) + linea(278, 263, 380, 263, { c: '#c62828', g: 1.6 + CABLES4[r.cable].S * 0.7 }) + linea(278, 273, 380, 273, { c: '#1b1b1b', g: 1.6 + CABLES4[r.cable].S * 0.7 }) + texto(329, 289, viva ? `Caída ${num(e.caida, 2)} %` : '45 m de largo', { s: 11, a: 'middle', c: viva && e.caida >= 1.5 ? D.MAL : GRIS, b: viva && e.caida >= 1.5 });
  if (vivo) s += corre('M278 263 H380', '#fff7c2', 1.8, '4 12') + corre('M380 273 H278', '#fff7c2', 1.8, '4 12');
  if (viva && quema) s += D.chispa(70, 240, 1.8) + humo([[96, 226, 8], [108, 212, 10], [124, 198, 12]]);
  if (viva) {
    const t = quema ? `${num(e.Voc, 0)} V: se quemó el inversor` : r.este === 'mez' ? 'Un techo frena al otro' : r.este === 'par' ? 'Dos techos en una entrada' : r.cable === 'thhn' ? 'El sol parte la aislación' : e.caida >= 1.5 ? 'Se pierde energía en el cable' : e.kWp < INV4.pide ? `Faltan paneles: ${num(e.kWp)} kWp` : '';
    s += t ? D.etiqueta(200, 24, t, { f: D.MAL, s: 12.5 }) : D.etiqueta(200, 24, `${num(e.kWp)} kWp funcionando`, { f: D.BIEN, s: 12.5 });
  }
  return { h: 300, cuerpo: s, alt: `Escuela con ${r.n} paneles en serie en el techo norte y ${r.n} en el techo este, en una mañana de 10 grados bajo cero. ${{ mez: 'Cada serie mezcla los dos techos', par: 'Las dos series entran en paralelo a la misma entrada', mppt: 'Cada techo entra a su propia entrada del inversor' }[r.este]}. Cable ${CABLES4[r.cable].n} mm².${viva ? ` Tensión en vacío de ${num(e.Voc, 0)} voltios${quema ? ', y el inversor se quemó' : ''}.` : malo ? '' : ''}` };
}
const X4 = [70, 200, 330];
const B4 = {
  ...Object.fromEntries(X4.flatMap((x, i) => [[`p${i + 1}`, { x: x - 32, y: 156, n: '+', l: 'izq', d: 'abajo', de: `Positivo del panel ${i + 1}` }], [`n${i + 1}`, { x: x + 32, y: 156, n: '−', l: 'der', d: 'abajo', de: `Negativo del panel ${i + 1}` }], [`m${i + 1}`, { x, y: 130, n: '', d: 'abajo', de: `Marco del panel ${i + 1}` }]])),
  ip: { x: 130, y: 246, n: '+', l: 'izq', d: 'arriba', de: 'Entrada + del inversor' }, in: { x: 270, y: 246, n: '−', l: 'der', d: 'arriba', de: 'Entrada − del inversor' }, t: { x: 200, y: 262, n: 'Tierra', l: 'abajo', d: 'arriba', de: 'Barra de tierra' },
};
const VOC4 = PANEL4.Voc;
// Tensión que llega al inversor: recorre los paneles desde + hasta −. sin: el panel que se sacó
export function mide4(cs, { sin = 0 } = {}) {
  const lista = cs.filter((c) => !sin || ![c.a, c.b].some((b) => ['p', 'n', 'm'].includes(b[0]) && b[1] === String(sin))); const red = redes(lista); const J = red.juntos; const N = [1, 2, 3].filter((i) => i !== sin);
  const corto = N.filter((i) => J(`p${i}`, `n${i}`)); let V = null; const vistos = new Set(['ip']); const cola = [['ip', 0, []]]; let usados = [];
  while (cola.length) {
    const [b, v, u] = cola.shift();
    if (J(b, 'in')) { V = v; usados = u; break; }
    for (const i of N) for (const [de, a, q] of [[`p${i}`, `n${i}`, 1], [`n${i}`, `p${i}`, -1]]) if (!vistos.has(a) && J(b, de)) { vistos.add(a); vistos.add(de); cola.push([a, v + q * VOC4, [...u, i]]); }
  }
  const activos = ['ip', 'in', ...N.flatMap((i) => [`p${i}`, `n${i}`])];
  return { V: corto.length && V !== null && J('ip', 'in') ? 0 : V, usados, corto, tierra: N.filter((i) => J(`m${i}`, 't')), fuga: activos.some((b) => J(b, 't') || N.some((i) => J(b, `m${i}`))), directo: J('ip', 'in') };
}
function dibSerie(cs, { viva = false, mandos = {} } = {}) {
  const e = mide4(cs, { sin: mandos.saca ? 2 : 0 }); const V = e.V ?? 0; const bien = viva && V >= INV4.mpptMin && !e.corto.length && !e.fuga; const todos = mide4(cs).tierra;
  let s = '<rect width="400" height="338" fill="#dcecf6"/><rect y="206" width="400" height="132" fill="#eef4f8"/>';
  X4.forEach((x, k) => {
    const i = k + 1; const fuera = mandos.saca && i === 2; const tiene = e.tierra.includes(i); const toca = viva && mandos.falla && i === 1;
    if (fuera) { s += rect(x - 58, 10, 116, 100, { f: 'none', b: '#64748b', g: 2, r: 4, d: '7 6' }) + texto(x, 64, 'Sin panel 2', { s: 12, a: 'middle', c: GRIS }); return; }
    s += rect(x - 58, 10, 116, 106, { f: '#c8d2dc', b: '#5b6b7b', g: 2, r: 4 }) + rect(x - 52, 16, 104, 88, { f: '#173a6b', b: '#0f274a', g: 1.2, r: 2 }) + [0, 1, 2].map((q) => linea(x - 26 + q * 26, 16, x - 26 + q * 26, 104, { c: '#7ea2cf', g: 1 })).join('') + [0, 1, 2].map((q) => linea(x - 52, 38 + q * 22, x + 52, 38 + q * 22, { c: '#7ea2cf', g: 1 })).join('') + (viva ? `<path d="M${x - 50} 102 L${x - 10} 18 H${x + 18} L${x - 22} 102 Z" fill="#fff" opacity="0.2"/>` : '') + D.etiqueta(x, 62, `Panel ${i}`, { f: '#0f274a', s: 11.5 });
    if (viva) s += D.etiqueta(x, 88, toca ? (tiene ? 'Marco sin tensión' : 'Marco con tensión') : tiene ? 'Con tierra' : 'Sin tierra', { f: tiene ? D.BIEN : D.MAL, s: 11 });
    if (toca && !tiene) s += D.chispa(x + 48, 24, 1.1);
    s += trazo(`M${x - 32} 116 V148 M${x + 32} 116 V148`, { c: '#334155', g: 3 });
    if (viva && e.corto.includes(i)) s += D.chispa(x, 156, 1.5);
  });
  s += D.cuerpo(96, 228, 208, 76, { f: '#f8fafc', b: '#475569', g: 2, r: 10 }) + rect(176, 256, 48, 12, { f: '#d08a3c', b: '#7a4a14', g: 1.4, r: 2 }) + D.pantalla(230, 268, 66, 28, viva ? num(V, 0).replace('-', '−') : '—', { u: viva ? 'V' : '', s: 14, c: bien ? '#9ff2b8' : '#ffb4a8' }) + texto(136, 288, 'Inversor', { s: 12, a: 'middle', b: true });
  if (viva && e.fuga) s += D.chispa(200, 238, 1.4);
  if (viva) {
    const t = e.corto.length ? 'Panel en cortocircuito' : e.fuga ? 'Fuga a tierra' : V < 0 ? 'Polaridad al revés' : mandos.saca ? (todos.length === 3 && e.tierra.length === 2 ? 'La tierra sigue firme' : 'La tierra se cortó') : !bien ? (V ? 'Tensión muy baja' : 'No llega tensión') : todos.length < 3 ? 'Arranca, pero sin tierra' : 'El inversor arranca';
    s += D.etiqueta(200, 325, t, { f: (bien && todos.length === 3 && !mandos.saca) || t === 'La tierra sigue firme' ? D.BIEN : D.MAL, s: 12.5 });
  }
  return { h: 338, cuerpo: s, alt: `Tres paneles, la entrada de corriente continua del inversor y la barra de tierra, con ${cs.length} cables. ${viva ? `Con sol el inversor mide ${num(V, 0)} voltios. Paneles con el marco a tierra: ${e.tierra.length}.` : 'Sin conectar al sol.'}` };
}
const G4 = {
  id: 'g4', titulo: 'El techo de la escuela', sub: 'Paneles en serie, orientación y tierra', pieza: 'Los paneles de la escuela',
  orden: 'La escuela quiere bajar la cuenta de la luz. Su techo tiene un lado al norte y otro al este, y en las mañanas de invierno hay sol con 10 grados bajo cero.',
  datos: [['Panel', '550 Wp. En vacío da 49,6 V a 25 °C y 14 A en cortocircuito'], ['Con frío', 'La tensión sube 0,28 % por cada grado bajo 25 °C'], ['Inversor', '8 kW, hasta 600 V CC y dos entradas (MPPT) de 16 A'], ['Pedido', '10 kWp o más, a 45 m del inversor']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Arma las series', pide: 'Elige cuántos paneles van en serie en cada techo, a qué entrada llega el segundo techo y con qué cable. Después espera el amanecer más frío.', boton: 'Esperar el amanecer', logro: 'Amaneció con −10 °C, la tensión quedó bajo los 600 V y cada techo trabaja a su ritmo.',
      controles: [{ id: 'n', n: 'Paneles en serie por techo', min: 4, max: 20, paso: 1, u: 'paneles' }, { id: 'este', n: 'Segundo techo', t: 'lista', ops: [['mez', 'Mezclado con el norte'], ['par', 'En paralelo'], ['mppt', 'En su propio MPPT']] }, { id: 'cable', n: 'Cable de CC', t: 'lista', ops: [['thhn', 'THHN 4 mm²'], ['f25', 'Solar 2,5 mm²'], ['f4', 'Solar 4 mm²'], ['f6', 'Solar 6 mm²']] }],
      inicial: { n: 12, este: 'par', cable: 'f25' }, dibujo: dibTecho, solucion: { n: 10, este: 'mppt', cable: 'f6' },
      pistas: ['De 25 °C a −10 °C hay 35 grados. Multiplica por 0,28 % y súbele eso a los 49,6 V.', 'Divide los 600 V por la tensión de un panel con frío, y redondea hacia abajo.', 'En la mañana el techo este recibe sol y el norte casi nada. ¿Conviene que dependan uno del otro?'],
      revisar(r) {
        const e = serie4(r); const S = CABLES4[r.cable].S;
        return [
          punto(e.Voc <= INV4.Vmax, 'La serie en vacío no pasa lo que aguanta el inversor', `Amanece con −10 °C y cada panel da 54,5 V. Los ${num(r.n, 0)} suman ${num(e.Voc, 0)} V y el inversor aguanta 600: se quema antes de partir.`, 'Los equipos se diseñan para soportar la tensión máxima que genera la unidad (RGR N°02/2024, 5.10). Criterio: esa máxima se calcula en vacío y con el día más frío del lugar.'),
          punto(e.Voc > INV4.Vmax ? null : e.Voc <= INV4.Vmax * 0.97, 'Queda margen para un día más frío', `Son ${num(e.Voc, 0)} V de 600. Un amanecer con dos grados menos que el récord y se quema.`, 'Criterio: deja algunos voltios de margen bajo el máximo del inversor. La temperatura mínima registrada se puede repetir y también superar.', { aviso: true }),
          punto(e.Voc <= 1000, 'La corriente continua no pasa de 1.000 V', `Son ${num(e.Voc, 0)} V. Ni con otro inversor se puede: pasa el límite de la norma.`, 'La tensión máxima en el lado de corriente continua es de 1 kV (RGR N°02/2024, 5.7).'),
          punto(e.kWp >= INV4.pide, 'Los paneles dan lo que pidió la escuela', `Con ${num(r.n, 0)} por techo son ${num(e.kWp)} kWp y la escuela pidió 10.`, 'Criterio: con 550 Wp por panel, dos techos de 10 paneles suman 11 kWp. La RGR N°02/2024 no fija cuántos poner.'),
          punto(r.este !== 'mez', 'Cada serie mira hacia un solo lado', 'En la mañana los paneles del norte casi no reciben sol y frenan a los del este, porque por la serie pasa la misma corriente.', 'Por regla general no se mezclan orientaciones (RGR N°02/2024, 8.7). Se permite, entre otros casos, si cada una entra a su propio MPPT (RGR N°02/2024, 8.8 a)).'),
          punto(r.este === 'mez' ? null : r.este !== 'par', 'Cada techo tiene su propia entrada', 'Las dos series en paralelo suman hasta 28 A de cortocircuito en una entrada de 16 A, y el inversor busca un solo punto de trabajo para dos techos distintos.', 'Los paneles de una orientación entran a un MPPT y los de la otra a otro MPPT del mismo inversor (RGR N°02/2024, 8.8 a)).'),
          punto(r.cable !== 'thhn', 'El cable es para paneles', 'Al segundo verano el sol partió la aislación del THHN y quedó cobre a la vista con 500 V.', 'Los conductores son de tipo fotovoltaico, H1Z2Z2-K o equivalente (RGR N°02/2024, 11.12).'),
          punto(e.Iz >= e.Imin, 'El cable aguanta la corriente', `El cable de ${num(S)} mm² canalizado y con calor lleva ${num(e.Iz, 0)} A, y necesita ${num(e.Imin, 0)}.`, 'La corriente máxima es la de cortocircuito por 1,25 (RGR N°02/2024, 10.1) y el conductor se elige para 1,25 veces esa corriente (RGR N°02/2024, 11.17).'),
          punto(e.caida < 1.5, 'Casi toda la energía llega al inversor', `En 45 m se pierde un ${num(e.caida, 2)} % de la tensión${S === 2.5 ? '' : `, porque la serie de ${num(r.n, 0)} paneles tiene poca tensión`}.`, 'La caída de tensión en corriente continua es inferior al 1,5 % (RGR N°02/2024, 11.16).'),
        ];
      },
    },
    {
      tipo: 'cablear', titulo: 'Conecta la serie y su tierra', pide: 'Une tres paneles en serie hasta el inversor y lleva los marcos a la barra de tierra. Usa rojo para el positivo y negro para el negativo.', boton: 'Que salga el sol', logro: 'Llegan 149 V con la polaridad correcta, y cada marco tiene su propia tierra.',
      bornes: B4, hilos: ['DP', 'DN', 'PE'], mandos: [{ id: 'saca', n: 'Panel 2', t: 'Sacar el panel 2' }, { id: 'falla', n: 'Panel 1', t: 'Falla en el panel 1' }], dibujo: dibSerie,
      vivos: (cs, m) => { const e = mide4(cs, { sin: m.saca ? 2 : 0 }); return !m.saca && e.V > 0 && !e.corto.length ? corrientes(cs, { in: 0 }, [['ip', 'in', 20], ...[1, 2, 3].map((i) => [`n${i}`, `p${i}`, 1, VOC4])]) : []; },
      solucion: [{ a: 'ip', b: 'p1', k: 'DP' }, { a: 'n1', b: 'p2', k: 'DN' }, { a: 'n2', b: 'p3', k: 'DN' }, { a: 'n3', b: 'in', k: 'DN' }, { a: 'm1', b: 't', k: 'PE' }, { a: 'm2', b: 't', k: 'PE' }, { a: 'm3', b: 't', k: 'PE' }],
      pistas: ['En serie, el negativo de un panel va al positivo del que sigue.', 'Imagina que sacas el panel 2 para limpiarlo. ¿Los marcos 1 y 3 siguen a tierra?', 'Quedan libres un + y un −: esos van al inversor.'],
      revisar(cs) {
        const e = mide4(cs); const red = redes(cs); const sinUno = [1, 2, 3].filter((i) => e.tierra.length === 3 && mide4(cs, { sin: i }).tierra.length < 2);
        const mal = [...malColor(cs, red, 'ip', ['DP']), ...malColor(cs, red, 'in', ['DN']), ...malColor(cs, red, 't', ['PE']), ...cs.filter((c) => c.k === 'PE' && !red.juntos(c.a, 't') && !['m'].includes(c.a[0]))];
        const libre = !e.corto.length && !e.fuga; const falta = [1, 2, 3].filter((i) => !e.tierra.includes(i));
        return [
          punto(!e.corto.length, 'Ningún panel queda en cortocircuito', `Uniste el + y el − del panel ${e.corto.join(' y del ')}. Al separarlos con sol salta un arco que no se apaga solo.`, 'Las uniones van con conectores MC4 o equivalentes (RGR N°02/2024, 9.1), que evitan el contacto accidental con partes con tensión (RGR N°02/2024, 9.3.4). Criterio: antes de unir, mira la marca de polaridad de cada cable.'),
          punto(!e.fuga, 'Los conductores activos no tocan la tierra', 'Un positivo o un negativo quedó unido al marco o a la barra. El inversor marca falla de aislación y no arranca.', 'En el lado de corriente continua las partes activas llevan aislación de clase II (RGR N°02/2024, 14.11).'),
          punto(libre ? e.V !== null && e.V !== 0 : null, 'La serie llega hasta el inversor', 'El circuito no se cierra: el inversor mide 0 V.', 'Criterio: en serie, la corriente entra por un extremo, pasa por todos los paneles y sale por el otro.'),
          punto(libre && e.V ? e.V > 0 : null, 'La polaridad llega derecha', `El inversor mide ${num(e.V || 0, 0).replace('-', '−')} V. Con la polaridad al revés no arranca, y hay modelos que se dañan.`, 'Los cables de los paneles traen marcada su polaridad (RGR N°02/2024, 8.2).'),
          punto(libre && e.V ? Math.abs(Math.abs(e.V) - 3 * VOC4) < 1 : null, 'Los tres paneles suman su tensión', `El inversor mide ${num(Math.abs(e.V || 0), 0)} V y debería medir 149. Hay un panel al revés, fuera de la serie o en paralelo.`, 'Criterio: en serie se suman las tensiones, 3 por 49,6 V. En paralelo se suman las corrientes y la tensión no sube.'),
          punto(!falta.length, 'Todos los marcos están a tierra', `${falta.length > 1 ? `Los marcos de los paneles ${falta.join(', ').replace(/, (\d)$/, ' y $1')} quedaron` : `El marco del panel ${falta[0]} quedó`} sin tierra. Una falla de aislación los deja con tensión y alguien se apoya ahí.`, 'Todas las partes metálicas se conectan a la tierra de protección (RGR N°02/2024, 17.2).'),
          punto(falta.length ? null : !sinUno.length, 'Si sacas un panel, los otros siguen a tierra', `Los marcos quedaron en cadena. Sacas el panel ${sinUno.join(' o el ')} para limpiarlo y otro queda sin tierra.`, 'Al quitar un panel no se interrumpe la tierra de otra serie ni de otra estructura (RGR N°02/2024, 17.5). Criterio: aquí se aplica al marco de cada panel.'),
          punto(!mal.length, 'Cada conductor lleva su color', 'Usaste un color que corresponde a otro conductor. El próximo que mida va a invertir las puntas.', 'En corriente continua, rojo el positivo y negro el negativo. La tierra, verde o verde con amarillo (RGR N°02/2024, 11.25).'),
        ];
      },
    },
  ],
  aprendiste: ['Con frío los paneles dan más tensión. La serie se calcula con el día más frío, y nunca pasa de 1.000 V (RGR N°02/2024, 5.7).', 'Cada orientación del techo entra a su propio MPPT (RGR N°02/2024, 8.8 a)).', 'En corriente continua la caída es inferior al 1,5 % (RGR N°02/2024, 11.16) y el cable es H1Z2Z2-K o equivalente (RGR N°02/2024, 11.12).', 'Los marcos van a tierra (RGR N°02/2024, 17.2). Al sacar un panel no se corta la tierra de otra serie ni de otra estructura (RGR N°02/2024, 17.5).'],
  enlaces: [['fv-inversor', 'Inversor: tensión de la serie y MPPT'], ['fv-caida', 'Caída de tensión en CC'], ['instalacion-fv', 'Nueva instalación fotovoltaica']],
};

// ============================== 5. La escuela conectada a la red ==============================
const H5 = [
  { id: 'lug', n: 'Lugar del inversor', caja: [8, 44, 128, 176], ops: [
    { id: 'coc', n: 'Cocina de la escuela', d: 'Sobre el lavaplatos, a 1,5 m. Hay un enchufe cerca.' },
    { id: 'sue', n: 'Bodega, a ras de piso', d: 'Se apoya en el suelo y se ahorra el soporte.' },
    { id: 'bod', n: 'Bodega, a 1,5 m', d: 'En la pared, con ventilación y 15 cm libres a cada lado.' }] },
  { id: 'aut', n: 'Automático del inversor', caja: [154, 66, 56, 92], ops: [
    { id: 'uni', n: 'Unipolar de 50 A', d: 'Corta la fase.' },
    { id: 'b32', n: 'Bipolar de 32 A', d: 'Corta fase y neutro.' },
    { id: 'b50', n: 'Bipolar de 50 A', d: 'Corta fase y neutro.' }] },
  { id: 'dif', n: 'Diferencial', caja: [218, 66, 56, 92], ops: [
    { id: 'ac', n: 'Tipo AC, 30 mA', d: 'Ve solo fugas de corriente alterna.' },
    { id: 'a', n: 'Tipo A, 100 mA', d: 'Ve fugas alternas y pulsantes.' },
    { id: 'b', n: 'Tipo B, 100 mA', d: 'Ve también fugas de corriente continua.' },
    { id: 'b3', n: 'Tipo B, 300 mA', d: 'Ve todo tipo de fugas y casi no salta de más.' }] },
  { id: 'isla', n: 'Protección anti-isla', caja: [154, 172, 120, 48], ops: [
    { id: 'des', n: 'Desactivada', d: 'El director quiere tener luz cuando se corte la red.' },
    { id: 'act', n: 'Activada siempre', d: 'Si la red se corta, el inversor se detiene solo.' }] },
  { id: 'pla', n: 'Aviso en el medidor', caja: [292, 150, 100, 70], ops: [
    { id: 'nada', n: 'Nada', d: 'La empresa eléctrica ya sabe que hay paneles.' },
    { id: 'den', n: 'Letrero dentro del tablero', d: 'Lo ve quien abre la puerta.' },
    { id: 'pla', n: 'Placa junto al medidor', d: 'A la vista, con el texto que manda la norma.' }] },
];
function dibConexion(r, { viva = false } = {}) {
  const isla = viva && r.isla === 'des'; const salta = viva && r.aut === 'b32'; const anda = isla; // con la red cortada solo sigue si no tiene anti-isla
  let s = D.fondoPared(300, { piso: 224 }) + rect(4, 24, 136, 200, { f: r.lug === 'coc' ? '#fdf0dc' : r.lug ? '#e9eff4' : '#f8fafc', b: '#475569', g: 2, r: 3 }) + texto(72, 18, r.lug === 'coc' ? 'Cocina' : r.lug ? 'Bodega' : 'Inversor', { s: 12, a: 'middle', b: true });
  const inv = (y) => D.cuerpo(38, y, 66, 58, { f: '#f8fafc', b: '#334155', g: 2, r: 6 }) + D.pantalla(46, y + 8, 50, 20, viva ? (isla ? '3,1' : '0') : '—', { u: viva ? 'kW' : '', s: 12, c: isla ? '#ffb4a8' : '#9ff2b8' }) + [36, 42, 48].map((q) => linea(48, y + q, 94, y + q, { c: '#94a3b8', g: 1.6 })).join('');
  if (r.lug === 'coc') s += inv(62) + rect(20, 176, 104, 48, { f: '#c9d2db', b: '#64748b', g: 1.6, r: 2 }) + rect(30, 162, 34, 16, { f: '#7b8794', b: '#334155', g: 1.4, r: 3 }) + trazo('M100 176 v-18 q0 -8 -9 -8 h-6 v6', { c: '#64748b', g: 3 }) + trazo('M36 156 q5 -7 0 -14 t0 -14 M48 156 q5 -7 0 -14 t0 -14 M60 156 q5 -7 0 -14 t0 -14', { c: '#8fb7cc', g: 2.4 });
  if (r.lug === 'sue') s += inv(164) + (viva ? rect(6, 210, 132, 14, { f: D.AGUA, b: 'none', g: 0, r: 0 }).replace('/>', ' opacity="0.7"/>') + D.chispa(72, 206, 1.3) : '') + rect(14, 60, 30, 60, { f: '#d8b98f', b: '#7a5a34', g: 1.4, r: 2 }) + rect(50, 84, 44, 36, { f: '#d8b98f', b: '#7a5a34', g: 1.4, r: 2 });
  if (r.lug === 'bod') s += inv(84) + trazo('M22 113 H36 M22 108 v10 M106 113 H124 M124 108 v10', { c: '#0a58c2', g: 1.8 }) + texto(72, 162, '15 cm libres', { s: 11, a: 'middle', c: '#0a58c2' }) + trazo('M120 142 V224 M114 142 h12 M114 224 h12', { c: '#64748b', g: 1.4 }) + texto(112, 192, '1,5 m', { s: 11, a: 'end', c: GRIS }) + rect(14, 30, 34, 14, { f: '#dbe4ee', b: '#475569', g: 1.2, r: 2 });
  // Tablero
  s += D.cuerpo(146, 34, 136, 130, { f: '#dfe6ee', b: '#475569', g: 2, r: 6 }) + texto(214, 52, 'Tablero de los paneles', { s: 11, a: 'middle', b: true }) + D.riel(150, 108, 128);
  if (r.aut) s += D.din(r.aut === 'uni' ? 168 : 158, 70, { polos: r.aut === 'uni' ? 1 : 2, w: r.aut === 'uni' ? 28 : 48, txt: [r.aut === 'b32' ? '32 A' : '50 A'], on: !salta, h: 84 });
  if (r.dif) s += D.din(222, 70, { polos: 2, w: 48, dif: true, txt: [{ ac: 'AC', a: 'A', b: 'B', b3: 'B' }[r.dif], { ac: '30 mA', a: '100', b: '100', b3: '300' }[r.dif]], on: true, h: 84 });
  s += rect(154, 172, 120, 48, { f: r.isla === 'des' ? '#fdeceb' : r.isla ? '#eafaf0' : '#fff', b: r.isla === 'des' ? D.MAL : r.isla ? D.BIEN : '#94a3b8', g: 1.8, r: 8 }) + texto(214, 192, 'Anti-isla', { s: 12, a: 'middle', b: true }) + texto(214, 209, r.isla === 'des' ? 'Desactivada' : r.isla ? 'Activada' : 'Sin elegir', { s: 11.5, a: 'middle', c: r.isla === 'des' ? D.MAL : r.isla ? D.BIEN : GRIS });
  // Medidor, poste y cuadrilla
  s += rect(288, 24, 108, 200, { f: '#d8eaf4', b: '#475569', g: 2, r: 3 }) + trazo('M376 224 V54 M360 62 H394', { c: '#7a5a34', g: 5 }) + trazo('M362 62 Q340 72 323 78', { c: isla ? '#d99a00' : '#334155', g: 2.6 }) + D.cuerpo(296, 78, 54, 62, { f: '#eef2f6', b: '#475569', g: 1.8, r: 5 }) + circ(323, 101, 14, { f: '#fff', b: '#475569', g: 1.6 }) + texto(323, 105, 'kWh', { s: 11, a: 'middle', b: true }) + texto(323, 131, 'Medidor', { s: 11, a: 'middle' }) + D.minero(376, 108, { k: 0.9 }) + texto(342, 41, viva ? 'Red cortada' : 'Red', { s: 11.5, a: 'middle', b: true });
  if (r.pla === 'pla') s += rect(294, 156, 72, 48, { f: '#ffd23f', b: '#7a5200', g: 1.8, r: 3 }) + texto(330, 171, 'PRECAUCIÓN', { s: 9.5, a: 'middle', b: true }) + texto(330, 183, 'Generación', { s: 10, a: 'middle' }) + texto(330, 195, 'fotovoltaica', { s: 10, a: 'middle' });
  else if (r.pla) s += texto(330, r.pla === 'den' ? 178 : 186, r.pla === 'den' ? ['Letrero', 'adentro'] : 'Sin aviso', { s: 11.5, a: 'middle', c: GRIS });
  if (isla) s += D.chispa(376, 64, 1.6);
  const cab = (d) => trazo(d, { c: anda ? '#0a58c2' : '#94a3b8', g: 3.4 }) + (anda ? corre(d, '#fff7c2', 1.6, '3 8') : ''); s += cab('M104 128 H146') + cab('M282 112 H298');
  if (viva) {
    const t = isla ? 'La escuela energizó la calle' : salta ? 'El automático salta al mediodía' : r.lug === 'sue' ? 'El agua llegó al inversor' : r.lug === 'coc' ? 'Vapor y grasa en el inversor' : r.aut === 'uni' ? 'El neutro quedó conectado' : r.dif !== 'b' ? (r.dif === 'b3' ? 'El diferencial corta tarde' : 'El diferencial quedó ciego') : r.pla !== 'pla' ? 'Nadie avisa a la cuadrilla' : '';
    s += t ? D.etiqueta(200, 284, t, { f: D.MAL, s: 12.5 }) : D.etiqueta(200, 284, 'Se cortó la red y todo se detuvo solo', { f: D.BIEN, s: 12.5 });
  } else s += texto(200, 268, 'Ficha del inversor: 8 kW, 36,4 A a 220 V.', { s: 12, a: 'middle' }) + texto(200, 285, 'Corriente continua de falla: más del 1 %.', { s: 12, a: 'middle' });
  const nom = (h) => elegida(h, r)?.n.toLowerCase() || 'sin elegir';
  return { h: 300, cuerpo: s, alt: `Conexión de los paneles de la escuela a la red. ${H5.map((h) => `${h.n}: ${nom(h)}`).join('. ')}.${viva ? ` La red está cortada y ${isla ? 'la escuela sigue energizando la calle' : 'el inversor se detuvo'}.` : ''}` };
}
// Cambiar un conector quemado. V: tensión que queda en el conector al terminar. arco: el seccionador abrió con carga
export function conector5(r) {
  const v = { ac: true, dc: true, ca: false, ta: false, te: false }; let arco = false; let bloqueo = false; let lectura = null;
  for (const x of r) {
    if (['ac', 'dc'].includes(x) && v.ca) continue; // el candado no los deja mover
    if (x === 'dc' && v.dc && v.ac) arco = true;
    if (x === 'te') { v.te = true; lectura = v.ta ? 2 : 545; continue; }
    v[x] = !v[x]; if (x === 'ca') bloqueo = v.ca && !v.ac && !v.dc;
    v.te = false; // después de otro cambio, la medición ya no vale
  }
  return { v, arco, bloqueo, lectura: v.te ? lectura : null, V: v.ta ? 2 : 545, corriente: v.ac && v.dc && !v.ta };
}
const llave5 = (x, y, on, t) => D.cuerpo(x - 24, y - 26, 48, 54, { f: '#fff', b: '#475569', g: 1.8, r: 6 }) + circ(x, y, 15, { f: on ? '#d6453d' : '#cbd5e1', b: '#334155', g: 2 }) + linea(x, y - (on ? 12 : 0), x, y + (on ? 12 : 0), { c: '#fff', g: 5 }) + (on ? '' : linea(x - 12, y, x + 12, y, { c: '#334155', g: 5 })) + texto(x, y + 42, t, { s: 11, a: 'middle', b: true });
function dibConector(r, { viva = false, hecho = false } = {}) {
  const e = conector5(r); const { v } = e; const quema = viva && e.corriente;
  let s = `<rect width="400" height="306" fill="${v.ta ? '#d5dde4' : '#d3e8f5'}"/><rect y="176" width="400" height="130" fill="#eef2f6"/>` + trazo('M0 176 H400', { c: '#94a3b8', g: 2 }) + (v.ta ? '' : D.resplandor(372, 26, 30, { o: 0.6 })) + circ(372, 26, 12, { f: '#ffd35c', b: '#e8a800', g: 1.6 });
  s += trazo('M14 128 L52 34 H330 L368 128 Z', { f: '#b5533c', c: '#6e2c1c', g: 2 }) + [0, 1, 2, 3].map((i) => { const a = 60 + i * 66; const b = 34 + i * 82; return trazo(`M${a} 42 H${a + 58} L${b + 74} 116 H${b} Z`, { f: v.ta ? '#4b5563' : '#173a6b', c: '#dfe9f0', g: 1.6 }); }).join('');
  if (v.ta) s += trazo('M44 38 Q190 26 338 38 L366 122 Q200 136 18 122 Z', { f: '#6b7f5a', c: '#3f4d33', g: 2 }) + texto(200, 86, 'Lona', { s: 14, a: 'middle', b: true, c: '#fff' });
  // Conector quemado, seccionador, inversor y automático
  const on = v.ac && v.dc && !v.ta; const C = v.ta ? '#94a3b8' : '#c62828'; s += trazo('M200 118 V150 H72 V196', { c: C, g: 4 }) + trazo('M96 222 H158', { c: v.dc && !v.ta ? '#c62828' : '#94a3b8', g: 4 }) + trazo('M242 222 H300', { c: on ? '#0a58c2' : '#94a3b8', g: 4 }) + trazo('M348 222 H392', { c: v.ac ? '#0a58c2' : '#94a3b8', g: 4 });
  if (on) s += ['M200 118 V150 H72 V196', 'M96 222 H158', 'M242 222 H300'].map((d) => corre(d, '#fff7c2', 1.6)).join('');
  s += rect(184, 126, 32, 20, { f: '#2b2118', b: '#000', g: 1.6, r: 4 }) + trazo('M190 132 l6 5 l-4 5 M206 130 l-5 6 l6 6', { c: '#ff9f1c', g: 2 }) + texto(128, 143, 'Conector quemado', { s: 11, a: 'middle', b: true, c: D.MAL });
  s += llave5(72, 222, v.dc, 'Seccionador CC') + llave5(324, 222, v.ac, 'Automático CA') + D.cuerpo(158, 194, 84, 58, { f: '#f8fafc', b: '#334155', g: 2, r: 6 }) + D.pantalla(166, 202, 68, 20, on ? '8,0 kW' : 'Detenido', { s: 12, c: on ? '#9ff2b8' : '#ffd35c' }) + texto(200, 242, 'Inversor', { s: 11.5, a: 'middle', b: true });
  s += v.ca ? en(200, 276, 1, `${trazo('M-7 -2 V-9 a7 7 0 0 1 14 0 V-2', { c: '#64748b', g: 3.4 })}${rect(-11, -3, 22, 18, { f: '#d6453d', b: '#3b0d0a', g: 1.6, r: 4 })}`) + rect(216, 268, 40, 20, { f: '#fff', b: '#7d1f14', g: 1.4, r: 3 }) + texto(236, 282, 'Tarjeta', { s: 10, a: 'middle', b: true, c: D.MAL }) : circ(200, 276, 14, { f: '#fff', b: '#94a3b8', g: 1.8, d: '4 4' }) + texto(220, 280, 'Candado', { s: 11, c: GRIS });
  s += rect(268, 128, 70, 34, { f: '#f2b705', b: '#8a6500', g: 1.8, r: 6 }) + D.pantalla(273, 133, 60, 24, e.lectura === null ? '—' : num(e.lectura, 0), { u: e.lectura === null ? '' : 'V', s: 14, c: e.lectura > 50 ? '#ffb4a8' : '#9ff2b8' });
  if (quema) s += D.chispa(200, 134, 2.2);
  if (viva && !hecho) s += D.etiqueta(200, 20, e.corriente ? 'Un arco que no se apaga' : v.dc || v.ac ? 'Todavía puede volver la corriente' : !e.bloqueo || !v.ca ? 'Alguien lo volvió a conectar' : !v.ta ? 'Quedan 545 V en los paneles' : 'Tocaste sin medir', { f: D.MAL, s: 12.5 });
  if (hecho) s += D.etiqueta(200, 20, 'Se puede cambiar el conector', { f: D.BIEN, s: 12.5 });
  return { h: 306, cuerpo: s, alt: `Techo con una serie de paneles ${v.ta ? 'tapados con una lona' : 'al sol'} y un conector quemado. Seccionador de corriente continua ${v.dc ? 'cerrado' : 'abierto'}, automático de corriente alterna ${v.ac ? 'cerrado' : 'abierto'}, candado ${v.ca ? 'puesto' : 'sin poner'}${e.lectura === null ? ', sin medir' : `, el tester marca ${e.lectura} voltios`}.` };
}
const VERIF5 = 'Al intervenir una instalación fotovoltaica se verifica el automático del inversor en alterna, su interruptor en continua, la tarjeta de bloqueo y la tensión en lo que se va a tocar (RGR N°02/2024, 25.3.3).';
const ABRE = { si: 'Cerrado', no: 'Abierto', poner: 'cerrar', sacar: 'abrir', el: 'el' };
const G5 = {
  id: 'g5', titulo: 'La escuela entrega a la red', sub: 'Conexión, anti-isla y trabajo seguro', pieza: 'El inversor y su medidor',
  orden: 'Los paneles ya dan tensión. Falta conectar el inversor a la red para que lo que sobra vaya a la calle. Y un mes después hay que volver, porque se quemó un conector.',
  datos: [['Inversor', '8 kW monofásico, 36,4 A a 220 V'], ['Ficha del inversor', 'Puede inyectar más de 1 % de corriente continua de falla'], ['Inyección', 'Con medidor bidireccional, a la red de distribución'], ['Serie', '10 paneles, hasta 545 V']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Conecta el inversor a la red', pide: 'Elige dónde va el inversor, sus protecciones, la protección anti-isla y el aviso para la empresa eléctrica.', boton: 'Conectar y cortar la red', logro: 'La escuela inyecta a la red. Cuando la calle se queda sin luz, el inversor se detiene y la cuadrilla trabaja segura.',
      huecos: H5, dibujo: dibConexion, solucion: { lug: 'bod', aut: 'b50', dif: 'b', isla: 'act', pla: 'pla' },
      pistas: ['Un maestro está arreglando la línea de la calle, que él cree sin energía. ¿Qué tiene que hacer el inversor?', 'La ficha dice que puede inyectar más de 1 % de corriente continua de falla. No todos los diferenciales la ven.', 'Son 36,4 A durante horas, y la norma pide calcular con 1,25 veces.'],
      revisar(r) {
        const [lug, aut, dif, isla, pla] = H5.map((h) => elegida(h, r));
        return [
          punto(isla.id === 'act', 'Si la red se corta, el inversor se detiene', 'Se corta la luz del barrio y la escuela sigue energizando la línea. El maestro que la repara recibe la descarga.', 'La protección anti-isla está siempre activada, salvo en una isla autorizada por la empresa distribuidora (RGR N°02/2024, 12.2). La instalación no mantiene tensión en una línea desconectada (RGR N°02/2024, 5.4).'),
          punto(lug.id !== 'coc', 'El inversor está lejos del vapor', 'El vapor y la grasa entran por la ventilación. A los pocos meses el inversor marca falla de aislación.', 'No se instala un inversor en baños, cocinas o dormitorios, ni donde haya riesgo de inundación o de explosión (RGR N°02/2024, 12.7).'),
          punto(lug.id !== 'sue', 'El inversor está a una altura segura', 'El primer trapeo con harta agua lo moja por abajo.', 'El inversor va entre 0,60 y 2,0 m sobre el piso terminado. Del mínimo se pueden excluir los microinversores, los autosoportados y los que van en gabinete (RGR N°02/2024, 12.7).'),
          punto(aut.id !== 'uni', 'El automático corta fase y neutro', 'Bajaste el automático y el inversor sigue unido a la red por el neutro.', 'En alterna va un interruptor general magnetotérmico bipolar si la instalación es monofásica, y tetrapolar si es trifásica (RGR N°02/2024, 14.12).'),
          punto(aut.id !== 'b32', 'El automático aguanta el sol del mediodía', 'A las 13 horas pasan 36,4 A por un automático de 32. Salta justo cuando los paneles más dan.', 'Los conductores de alterna se dimensionan para 1,25 veces la corriente máxima del inversor, acá 45,5 A, y ese automático los protege (RGR N°02/2024, 11.18). Criterio: el que sigue es el de 50 A.'),
          punto(['b', 'b3'].includes(dif.id), 'El diferencial ve la corriente continua', `La fuga trae corriente continua y el tipo ${dif.id === 'ac' ? 'AC' : 'A'} se queda ciego. No salta aunque alguien toque la falla.`, 'Si el inversor inyecta más de 1 % de corriente continua de falla, el diferencial es tipo B. Si inyecta 1 % o menos, puede ser tipo A (RGR N°02/2024, 14.15).'),
          punto(dif.id === 'b3' ? false : dif.id === 'b' || null, 'El diferencial protege a las personas', 'Con 300 mA deja pasar una corriente que mata.', 'Sobre 5 kW y hasta 10 kW la sensibilidad es de 100 mA como máximo. Hasta 5 kW, de 30 mA (RGR N°02/2024, 14.16).'),
          punto(pla.id === 'pla', 'La cuadrilla sabe que hay generación', pla.id === 'den' ? 'El letrero está dentro del tablero de la escuela. El que trabaja en la calle no lo ve.' : 'La cuadrilla desconecta el transformador y no sospecha que la escuela puede energizar la línea.', 'El equipo de medida lleva al frente o al costado una placa visible: «Precaución. Esta propiedad cuenta con un sistema de generación fotovoltaica» (RGR N°02/2024, 18.2).'),
        ];
      },
    },
    {
      tipo: 'maniobrar', titulo: 'Cambia el conector quemado', pide: 'Es mediodía y los paneles están a pleno sol. Deja la serie lista para cambiar el conector sin recibir una descarga.', boton: 'Abrir el conector', logro: 'Sin corriente, con bloqueo, sin sol y medido. Ahora se abre el conector.',
      mandos: [{ id: 'ac', n: 'Automático de alterna', x: 324, y: 222, voz: ABRE }, { id: 'dc', n: 'Seccionador de continua', x: 72, y: 222, voz: ABRE }, { id: 'ca', n: 'Candado y tarjeta', x: 200, y: 276, voz: { si: 'Puestos', no: 'Sin poner', poner: 'poner', sacar: 'sacar', el: 'el' } }, { id: 'ta', n: 'Lona sobre los paneles', x: 110, y: 78, voz: { si: 'Puesta', no: 'Sin poner', poner: 'poner', sacar: 'sacar', el: 'la' } }, { id: 'te', n: 'Tensión en el conector', x: 303, y: 145, voz: { si: 'Medida', no: 'Sin medir', poner: 'medir', sacar: 'medir de nuevo', el: 'la' } }],
      mandosN: 'Maniobras', estado: (r) => conector5(r).v, dibujo: dibConector, solucion: ['ac', 'dc', 'ca', 'ta', 'te'],
      impide: (r, id) => (['ac', 'dc'].includes(id) && conector5(r).v.ca ? 'El candado no deja mover los interruptores. Primero hay que sacarlo.' : ''),
      pistas: ['Con todo abierto, ¿los paneles dejan de dar tensión?', 'Mide al final. Si después de medir cambias algo, la medición ya no sirve.', 'El candado se pone cuando los dos interruptores ya están abiertos.'],
      revisar(r) {
        const e = conector5(r); const { v } = e;
        return [
          punto(!v.ac, 'El inversor quedó separado de la red', 'El inversor sigue conectado a la red mientras trabajas en su otro extremo.', VERIF5),
          punto(!v.dc, 'Por la serie no pasa corriente', e.corriente ? 'Abres el conector con 13 A pasando. En corriente continua el arco no se apaga solo y te quema las manos.' : 'El seccionador sigue cerrado. Si el inversor vuelve a partir, la corriente pasa por el conector que tienes en la mano.', VERIF5),
          punto(v.ac || v.dc ? null : v.ca && e.bloqueo, 'Nadie lo puede volver a conectar', 'El director ve el inversor apagado y sube el automático para ayudar.', 'Los dispositivos de corte se bloquean con candado y tarjeta (RIC N°17, 6.3.2.2). La tarjeta de bloqueo también se verifica en los paneles (RGR N°02/2024, 25.3.3).'),
          punto(v.ta, 'Los paneles quedaron sin sol', 'Todo está abierto, pero los paneles siguen al sol y la serie da 545 V. Rozas un pin y recibes la descarga.', 'Los paneles expuestos a la luz se consideran energizados, y se toman todas las medidas efectivas para evitar el contacto (RGR N°02/2024, 25.3.7). Criterio: taparlos con una lona opaca es una de esas medidas.'),
          punto(v.ta ? v.te : null, 'Mediste justo antes de tocar', 'Diste por hecho que la lona bastaba. Quedó una esquina al sol y nadie midió.', 'Se mide cada conductor con un detector adecuado, y se comprueba que el detector funciona antes y después (RIC N°17, 6.3.2.3).'),
          punto(e.arco ? false : v.ac || v.dc ? null : true, 'Primero se detiene el inversor', 'Abriste el seccionador con el inversor a plena carga. Aguanta, pero cada arco le gasta los contactos.', 'Criterio: al abrir primero la alterna el inversor se detiene, y el seccionador abre casi sin corriente.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['La protección anti-isla está siempre activada, salvo en una isla autorizada (RGR N°02/2024, 12.2). Para seguir con luz en un corte, en isla interna, la instalación tiene que contar con almacenamiento (RGR N°02/2024, 19.7).', 'El diferencial es tipo B si el inversor puede inyectar más de 1 % de corriente continua de falla, y puede ser tipo A si no (RGR N°02/2024, 14.15).', 'La sensibilidad máxima es de 30 mA hasta 5 kW, 100 mA hasta 10 kW y 300 mA hasta 300 kW (RGR N°02/2024, 14.16).', 'Un panel al que le llega luz se considera energizado (RGR N°02/2024, 25.3.7), aunque el inversor esté apagado.'],
  enlaces: [['fv-prot', 'Protecciones de corriente continua'], ['instalacion-fv', 'Nueva instalación fotovoltaica'], ['zonas/educacional', 'Jardines infantiles y colegios']],
};

export const GENERACION_1 = [G1, G2, G3, G4, G5];
