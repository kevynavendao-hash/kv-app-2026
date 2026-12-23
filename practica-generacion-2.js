// Modo práctica, ruta Generación eléctrica, niveles 6 a 10: baterías de la escuela y la central de pasada del valle (toma,
// cámara de carga, regulador, sincronismo y disparo).
import { punto, num, enLista, redes, ordenMal, revisaOrden, corrientes } from './practica-motor.js';
import * as D from './practica-dibujos.js';

const { texto, rect, circ, linea, trazo, corre, en, TINTA, GRIS } = D;
const humo = (pts, o = 0.75) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6b7280" opacity="${o}"/>`).join('');
const nieve = (pts, c = '#fff') => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${c}" opacity="0.85"/>`).join('');

// ============================== 6. Baterías de la escuela ==============================
const PIEZAS6 = [{ id: 'bat', n: 'Banco de litio de 30 kWh' }, { id: 'ext', n: 'Extintor para litio' }, { id: 'ala', n: 'Alarma del banco' }];
const LUGARES6 = [
  { id: 'ent', n: 'Entretecho', caja: [76, 24, 110, 34] },
  { id: 'sala', n: 'Sala de clases', caja: [14, 66, 234, 84] },
  { id: 'ofi', n: 'Pieza del cuidador', caja: [14, 160, 70, 98] },
  { id: 'esc', n: 'Bajo la escalera', caja: [90, 160, 70, 98] },
  { id: 'pas', n: 'Pasillo de salida', caja: [166, 160, 82, 98] },
  { id: 'cas', n: 'Caseta del patio, a 3 m', caja: [296, 172, 96, 86] },
];
// Dónde queda cada pieza en cada lugar: [x, y del piso]
const SITIO6 = {
  bat: { ent: [118, 57], sala: [204, 148], ofi: [52, 256], esc: [128, 256], pas: [174, 256], cas: [326, 256] },
  ext: { ent: [156, 57], sala: [188, 148], ofi: [40, 256], esc: [114, 256], pas: [210, 256], cas: [310, 256] },
  ala: { ent: [100, 44], sala: [180, 86], ofi: [62, 204], esc: [146, 190], pas: [226, 200], cas: [372, 214] },
};
const banco6 = (x, y, k = 1) => en(x, y, k, `${rect(0, -44, 28, 44, { f: '#1f6f8b', b: '#0b3a4a', g: 1.8, r: 3 })}${[-36, -25, -14].map((q) => rect(4, q, 20, 8, { f: '#0d1f17', b: '#0b3a4a', g: 0.8, r: 1.5 }) + circ(20, q + 4, 1.8, { f: '#5fe08a', g: 0.4 })).join('')}`);
const extintor6 = (x, y) => rect(x - 5, y - 20, 10, 20, { f: '#d6322b', b: '#7d1f14', g: 1.4, r: 3 }) + trazo(`M${x} ${y - 20} v-4 h6 l3 7`, { c: '#1f2937', g: 2 });
const sirena6 = (x, y, on) => `<path d="M${x - 8} ${y} a8 9 0 0 1 16 0 Z" fill="#e8590c" stroke="#7a2e06" stroke-width="1.4"/>${rect(x - 10, y, 20, 5, { f: '#475569', b: '#1f2937', g: 1.2, r: 1.5 })}${on ? D.late(trazo(`M${x - 13} ${y - 8} l-7 -5 M${x + 13} ${y - 8} l7 -5 M${x} ${y - 13} v-7`, { c: '#ff9f1c', g: 2.4 })) : ''}`;
const cama6 = (x, y, c) => rect(x, y - 6, 40, 6, { f: '#fff', b: '#64748b', g: 1.2, r: 2 }) + circ(x + 6, y - 9, 4, { f: '#e8b58a', b: '#7a4a2a', g: 1 }) + rect(x + 11, y - 12, 27, 8, { f: c, b: '#334155', g: 1, r: 3 });
function dibEscuela(r, { viva = false } = {}) {
  const adentro = r.bat && r.bat !== 'cas'; const suena = viva && r.ala === 'ofi'; const pared = viva ? '#5d5244' : '#f6ead2';
  let s = `<rect width="400" height="300" fill="${viva ? D.NOCHE : '#d5e7f2'}"/>` + trazo('M250 262 L330 120 L400 190 V262 Z', { f: viva ? '#24364f' : '#b9cdd9', c: 'none' }) + rect(0, 258, 400, 42, { f: viva ? '#c3d0db' : '#f4f8fb', b: 'none', g: 0, r: 0 });
  s += nieve([[20, 20], [52, 40], [232, 18], [280, 44], [318, 80], [366, 58], [388, 104], [284, 110], [346, 24], [268, 150], [390, 150]]);
  s += trazo('M2 62 L131 12 L260 62 Z', { f: '#8f4b36', c: '#5b2a1c', g: 2.4 }) + trazo('M38 60 L131 23 L224 60 Z', { f: viva ? '#4d4336' : '#ead9ba', c: '#7a5a34', g: 1.4 }) + rect(8, 62, 246, 196, { f: pared, b: '#5b4630', g: 2.4, r: 2 });
  s += linea(8, 154, 254, 154, { c: '#5b4630', g: 5 }) + linea(87, 156, 87, 258, { c: '#5b4630', g: 3 }) + linea(163, 156, 163, 258, { c: '#5b4630', g: 3 });
  const t = viva ? '#fff' : TINTA; s += texto(70, 80, 'Sala de clases', { s: 11.5, a: 'middle', b: true, c: t }) + texto(49, 173, 'Cuidador', { s: 11, a: 'middle', b: true, c: t }) + texto(118, 173, 'Escalera', { s: 11, a: 'middle', b: true, c: t }) + texto(131, 42, r.bat === 'ent' || r.ext === 'ent' || r.ala === 'ent' ? '' : 'Entretecho', { s: 11, a: 'middle', c: t });
  s += D.etiqueta(208, 175, 'Salida', { f: D.BIEN, s: 11 }) + rect(236, 196, 16, 62, { f: '#2f7fb8', b: '#12324f', g: 1.8, r: 1 }) + circ(240, 228, 1.8, { f: '#ffd35c', g: 0.6 }) + trazo('M92 257 h12 v-13 h11 v-13 h11 v-13 h11 v-13 h11 v-13 h11 v-13', { c: '#7a5a34', g: 4 });
  s += cama6(20, 150, '#f59f9f') + cama6(70, 150, '#9fc6f5') + cama6(120, 150, '#a7e3b8') + rect(20, 88, 60, 28, { f: '#1f5a3f', b: '#7a5a34', g: 2, r: 2 }) + trazo('M28 100 q6 -8 12 0 t12 0 t12 0', { c: '#fff', g: 1.6 });
  s += suena ? rect(18, 251, 36, 6, { f: '#fff', b: '#64748b', g: 1.2, r: 2 }) + D.minero(70, 257, { k: 0.86, casco: false, c: '#2f7fb8' }) : cama6(18, 257, '#d9c2f0');
  // Caseta
  s += rect(300, 192, 88, 66, { f: viva ? '#6d7c89' : '#dfe8ee', b: '#475569', g: 2.2, r: 2 }) + trazo('M294 193 L344 172 L394 193 Z', { f: '#5b6b7a', c: '#334155', g: 2 }) + [0, 6, 12].map((q) => linea(304, 200 + q, 318, 200 + q, { c: '#475569', g: 2 })).join('') + rect(296, 256, 96, 6, { f: '#94a3b8', b: '#64748b', g: 1, r: 1 });
  s += trazo('M257 276 H295 M257 271 v10 M295 271 v10', { c: '#0a58c2', g: 1.8 }) + texto(276, 292, '3 m', { s: 11.5, a: 'middle', b: true, c: '#0a58c2' }) + texto(344, 278, 'Caseta', { s: 11.5, a: 'middle', b: true });
  const p = (id) => r[id] && SITIO6[id][r[id]];
  if (p('bat')) s += banco6(...p('bat'), r.bat === 'ent' ? 0.6 : 1); if (p('ext')) s += extintor6(...p('ext')); if (p('ala')) s += sirena6(...p('ala'), viva);
  if (viva && r.bat) {
    const [x, y] = p('bat'); const c = x + (r.bat === 'ent' ? 8 : 14); const a = r.bat === 'ent' ? 26 : 44;
    s += D.chispa(c, y - a / 2, 0.8);
    s += r.bat === 'cas' ? humo([[352, 168, 9], [364, 150, 12], [380, 128, 15]], 0.6) : humo({ ent: [[100, 48, 11], [150, 46, 12], [176, 54, 9], [84, 72, 12], [130, 80, 13], [180, 74, 12]], sala: [[212, 96, 14], [186, 88, 15], [156, 96, 14], [126, 88, 13], [96, 104, 12], [228, 118, 13]], ofi: [[62, 200, 12], [42, 192, 13], [24, 204, 11], [70, 222, 10]], esc: [[138, 200, 12], [120, 190, 14], [148, 178, 13], [130, 148, 13], [112, 128, 14], [146, 116, 15]], pas: [[188, 200, 13], [208, 190, 14], [228, 206, 12], [178, 180, 13], [214, 222, 11]] }[r.bat]);
    s += D.etiqueta(130, 288, adentro ? (['pas', 'esc'].includes(r.bat) ? 'El humo cerró la salida' : 'El humo quedó adentro') : r.ext !== 'cas' ? 'Nadie pudo apagarlo a tiempo' : !suena ? 'Nadie escuchó la alarma' : 'El humo quedó afuera', { f: !adentro && r.ext === 'cas' && suena ? D.BIEN : D.MAL, s: 12 });
  }
  const donde = (id) => LUGARES6.find((l) => l.id === r[id])?.n.toLowerCase() || 'sin ubicar';
  return { h: 300, cuerpo: s, alt: `Corte de la escuela que se usa de albergue, con entretecho, sala de clases, pieza del cuidador, escalera y pasillo de salida, y una caseta a 3 metros. Banco: ${donde('bat')}. Extintor: ${donde('ext')}. Alarma: ${donde('ala')}.` };
}
// La noche del corte: de las 18 a las 9 horas. Devuelve la carga del banco y hasta cuándo dura.
export const BANCO6 = { kWh: 30, eta: 0.95, corte: 22, vuelve: 33 };
const carga6 = (h, car) => (car === 'todo' ? 6 : h < 24 ? 2 : h < 30 ? 1.4 : 2); // kW
export function noche6({ res, min, car, mod }) {
  const pts = []; let soc = 100; let muere = null; const dt = 0.1;
  for (let i = 0; i <= 150; i++) {
    const h = 18 + i * dt; pts.push([h, soc]);
    const corte = h >= BANCO6.corte - 1e-9;
    if (!corte) { if (soc > res) soc = Math.max(res, soc - (4 * dt / BANCO6.kWh) * 100); continue; }
    if (mod === 'par') { muere ??= BANCO6.corte; continue; }
    if (muere) continue;
    soc -= ((mod === 'sig' ? 15 : carga6(h, car)) * dt / BANCO6.eta / BANCO6.kWh) * 100;
    if (soc <= min) { soc = Math.min(min, pts.at(-1)[1]); muere = h + dt; }
  }
  return { pts, muere, fin: soc };
}
const hora = (h) => `${Math.floor(h) % 24}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
function dibNoche(r, { viva = false } = {}) {
  const q = viva ? noche6(r) : null; const sig = viva && r.mod === 'sig'; const X = 40; const W = 346; const Y = 164; const H = 92; const y = (v) => Y + H - (v / 100) * H;
  const T = 4; const seg = (h) => ((h - 18) / 15) * T; const corte = seg(BANCO6.corte); // la noche pasa en T segundos
  const cambia = (dib) => (q?.muere ? dib(true) + D.luego(seg(q.muere), dib(false)) : dib(true)); // con luz, y a oscuras desde que se acaba el banco
  let s = `<rect width="400" height="300" fill="#eef4f8"/><rect width="400" height="136" fill="${D.NOCHE}"/><rect y="118" width="400" height="20" fill="#c3d0db"/>` + nieve([[14, 14], [40, 34], [126, 12], [170, 30], [236, 14], [270, 38], [312, 12], [388, 14], [16, 66]]);
  // Escuela, inversor con su interruptor de transferencia y la calle
  s += trazo('M20 62 L72 36 L124 62 Z', { f: '#8f4b36', c: '#5b2a1c', g: 2 }) + cambia((luz) => rect(26, 62, 92, 58, { f: '#d8c7a4', b: '#5b4630', g: 2, r: 2 }) + [[34, 70], [64, 70], [94, 70]].map(([x, z]) => (luz ? D.resplandor(x + 8, z + 9, 17, { o: 0.5 }) : '') + rect(x, z, 17, 18, { f: luz ? '#ffe680' : '#334155', b: '#5b4630', g: 1.4, r: 1 })).join('') + texto(72, 110, 'Albergue', { s: 11.5, a: 'middle', b: true }));
  s += D.cuerpo(164, 56, 72, 62, { f: '#f8fafc', b: '#334155', g: 2, r: 6 }) + texto(200, 72, 'Inversor', { s: 11.5, a: 'middle', b: true }) + rect(174, 80, 52, 28, { f: '#0d1f17', b: '#0b1520', g: 1.4, r: 4 });
  const unido = !viva || sig; s += circ(182, 94, 3, { f: '#fff', g: 1 }) + circ(218, 94, 3, { f: '#fff', g: 1 }) + linea(185, 94, unido ? 215 : 211, unido ? 94 : 84, { c: unido ? '#5fe08a' : '#ffd35c', g: 3 });
  s += trazo('M316 120 V46 M298 56 H334', { c: '#a07a4a', g: 5 }) + trazo('M334 56 q30 14 66 6', { c: '#8aa0b5', g: 2.4 }) + trazo('M236 94 H284 V60 H300', { c: viva ? '#64748b' : '#7db4e8', g: 3 }) + (sig ? D.luego(corte, trazo('M334 56 q30 14 66 6', { c: '#ffb020', g: 2.4 }) + trazo('M236 94 H284 V60 H300', { c: '#ffb020', g: 3 }) + corre('M236 94 H284 V60 H300', '#fff', 1.6, '4 12') + D.minero(352, 119, { k: 0.9 }) + D.chispa(344, 70, 1.3)) : '') + texto(362, 40, viva ? 'Red cortada' : 'Red', { s: 11.5, a: 'middle', c: '#fff', b: true });
  s += cambia((luz) => trazo('M164 94 H118', { c: luz ? '#ffd35c' : '#64748b', g: 3 }) + (luz && viva ? corre('M164 94 H118', '#fff', 1.6, '4 12') : ''));
  s += D.grafico({ traza: viva ? T : 0, x: X, y: Y, w: W, h: H, x0: 18, x1: 33, y0: 0, y1: 100, series: q ? [{ pts: q.pts, c: '#ffd35c', g: 3 }] : [], marcasY: [[0, '0'], [50, '50'], [100, '100']], marcasX: [[18, '18 h'], [22, '22 h'], [26, '2 h'], [30, '6 h'], [33, '9 h']] });
  s += linea(X, y(r.res), X + W, y(r.res), { c: '#5fe08a', g: 2, d: '7 5' }) + linea(X, y(r.min), X + W, y(r.min), { c: '#ff7a66', g: 2, d: '7 5' }) + linea(X + (4 / 15) * W, Y, X + (4 / 15) * W, Y + H, { c: '#cbd5e1', g: 1.6, d: '3 4' });
  s += texto(X, 157, 'Carga del banco, %', { s: 11.5, c: GRIS }) + texto(X + W, 157, 'El corte va de las 22 a las 9 h', { s: 11.5, a: 'end', c: GRIS }) + linea(44, 288, 60, 288, { c: '#1f8a4c', g: 3, d: '5 3' }) + texto(64, 292, 'Reserva', { s: 11.5 }) + linea(116, 288, 132, 288, { c: '#c62828', g: 3, d: '5 3' }) + texto(136, 292, 'Mínimo', { s: 11.5 });
  if (q) s += D.luego(sig ? corte : q.muere ? seg(q.muere) : T, D.etiqueta(294, 292, sig ? 'Energizó la calle' : r.mod === 'par' ? 'A oscuras desde las 22' : q.muere ? `A oscuras desde las ${hora(q.muere)}` : r.min < 10 ? 'Celdas demasiado vacías' : 'Luz toda la noche', { f: q.muere || sig || r.min < 10 ? D.MAL : D.BIEN, s: 12 }));
  return { h: 300, cuerpo: s, alt: `Albergue, inversor y red, con la carga del banco entre las 18 y las 9 horas. Reserva de ${r.res} por ciento y mínimo de ${r.min} por ciento.${q ? (q.muere ? ` El albergue queda a oscuras a las ${hora(q.muere)}.` : ` El banco llega a las 9 con ${num(q.fin, 0)} por ciento.`) : ''}` };
}
const G6 = {
  id: 'g6', titulo: 'Una noche con lo guardado', sub: 'Banco de litio, isla interna y reserva', pieza: 'La caseta de baterías',
  orden: 'La escuela es el albergue del valle. En invierno la línea se corta por la nieve y la reparan recién con luz de día. Pondrán un banco de litio para pasar la noche.',
  datos: [['Banco', 'Litio, 30 kWh, con inversor bidireccional'], ['Albergue', '40 personas duermen en la sala de clases'], ['Consumo del albergue', 'Entre 1,4 y 2 kW, según la hora'], ['Toda la escuela', '6 kW']],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Busca dónde va el banco', pide: 'Ubica el banco, su extintor y su alarma. Después se prueba qué pasa si una celda se recalienta de noche.', boton: 'Recalentar una celda', logro: 'El humo quedó en la caseta, sonó la alarma donde duerme el cuidador y el extintor estaba a mano.',
      piezas: PIEZAS6, lugares: LUGARES6, dibujo: dibEscuela, solucion: { bat: 'cas', ext: 'cas', ala: 'ofi' },
      pistas: ['Son 30 kWh. Adentro de un local donde se reúne gente hay un máximo.', 'Imagina que el banco echa humo a las 3 de la mañana. ¿Por dónde salen las 40 personas?', '¿Quién está despierto o cerca para escuchar la alarma?'],
      revisar(r) {
        const b = r.bat; const adentro = b !== 'cas';
        return [
          punto(b === 'cas' ? true : b === 'pas' ? null : false, 'El banco está en un lugar permitido', { ent: 'El entretecho se llena de humo y nadie lo ve hasta que cae el cielo.', esc: 'El humo sube por la escalera, que es por donde baja la gente.', sala: 'El humo sale en la misma sala donde duermen 40 personas.', ofi: 'El humo llena la pieza donde duerme el cuidador, que era quien tenía que avisar.' }[b], 'No se instala en entretechos ni debajo de las escaleras (RGR N°06/2024, 8.2.1 d) y e)). Adentro tampoco va en dormitorios, salas de clases, baños o cocinas (RGR N°06/2024, 8.5.1).'),
          punto(!adentro, 'El tamaño del banco sirve para ese lugar', 'Son 30 kWh adentro de un edificio lleno de gente. Una falla así no se apaga con un extintor.', 'Al interior de viviendas o locales de reunión de personas la capacidad no supera los 20 kWh, y el fabricante tiene que permitirlo (RGR N°06/2024, 8.5.2). En una caseta exclusiva no hay límite de capacidad (RGR N°06/2024, 8.8.2).'),
          punto(b === 'pas' ? false : b === 'esc' ? null : true, 'La salida queda libre', 'El banco se quema justo al lado de la puerta por donde todos tienen que salir.', 'No se instala a menos de 600 mm hacia los lados de una salida (RGR N°06/2024, 8.2.1 a)). En un pasillo que lleva a una salida de incendios queda libre 1 m de ancho o más (RGR N°06/2024, 8.5.7).'),
          punto(r.ext === b, 'El extintor está donde está el banco', 'El cuidador llega al banco con las manos vacías y tiene que volver a buscar el extintor.', 'Sobre 20 kWh de litio, el recinto del banco tiene un extintor que no reaccione con la química de la batería (RGR N°06/2024, 7.10.6).'),
          punto(r.ala === 'ofi', 'Alguien se entera de la alarma', r.ala === 'cas' ? 'La alarma suena en la caseta, a 3 m de una escuela con las ventanas cerradas. Nadie la escucha.' : 'La alarma suena donde no hay nadie que sepa qué hacer con el banco.', 'La alarma va donde una persona autorizada se entere de que se activó. También puede avisar por mensaje (RGR N°06/2024, 7.10.7).'),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Programa el inversor para el corte', pide: 'En los días normales el banco se usa en la tarde para ahorrar. Decide cuánto guarda para un corte y qué hace cuando se va la luz.', boton: 'Cortar la red a las 22', logro: 'El inversor se separó de la calle, alimentó solo el albergue y llegó a la mañana con carga.',
      controles: [{ id: 'res', n: 'Reserva para un corte', min: 0, max: 100, paso: 10, u: '%' }, { id: 'min', n: 'Se apaga al bajar a', min: 0, max: 30, paso: 5, u: '%' }, { id: 'car', n: 'En un corte alimenta', t: 'lista', ops: [['todo', 'Toda la escuela'], ['alb', 'Solo el albergue']] }, { id: 'mod', n: 'Cuando se corta la red', t: 'lista', ops: [['sig', 'Sigue conectado'], ['isla', 'Se separa'], ['par', 'Se apaga']] }],
      inicial: { res: 30, min: 0, car: 'todo', mod: 'sig' }, dibujo: dibNoche, solucion: { res: 80, min: 10, car: 'alb', mod: 'isla' },
      pistas: ['La cuadrilla sube al poste creyendo que la línea está muerta. ¿Puede seguir conectado el inversor?', 'El albergue gasta cerca de 19 kWh en la noche. ¿Qué parte es de 30?', 'Suma lo que gasta la noche y lo que no se debe vaciar.'],
      revisar(r) {
        const q = noche6(r); const falta = r.mod === 'isla' && q.muere;
        return [
          punto(r.mod !== 'sig', 'La calle queda sin tensión', 'El banco sigue alimentando la línea del valle. La cuadrilla que la repara recibe la descarga, y en minutos el banco queda vacío.', 'El inversor lleva anti-isla siempre activada y se desconecta cuando se corta la red (RGR N°06/2024, 11.10.1). Solo se exime una isla autorizada por la distribuidora (RGR N°06/2024, 11.10.4).'),
          punto(r.mod === 'par' ? false : r.mod === 'isla' || null, 'El albergue sigue con luz', 'El inversor se apaga junto con la red. El banco está cargado y las 40 personas quedan a oscuras.', 'Al cortarse la red se permite pasar a isla interna con un interruptor de transferencia automática, del inversor o externo, o con el puerto de cargas críticas (RGR N°06/2024, 11.10.1).'),
          punto(r.min >= 10, 'Las celdas no se vacían de más', `Dejaste que baje a ${r.min} %. Una celda de litio vacía se daña y después no recibe carga.`, 'Si el fabricante no dice otra cosa, el litio se descarga un 90 % como máximo, así que queda 10 %. Está en el anexo de recomendaciones (RGR N°06/2024, 4.1 del anexo D).'),
          punto(r.mod === 'isla' ? !falta : null, 'La carga alcanza hasta la mañana', `${r.car === 'todo' ? 'Con toda la escuela conectada el banco se vacía rápido.' : `El corte llegó con ${num(r.res, 0)} % en el banco.`} A las ${hora(q.muere || 0)} se apagó todo, con nieve afuera.`, 'En el inversor se programan los niveles de carga que lo hacen pasar de un modo a otro, según para qué se puso el banco (RGR N°06/2024, 11.10.5). Criterio: en un corte se alimenta solo lo que no puede faltar.'),
          punto(r.mod === 'isla' ? r.res < 100 : null, 'El banco también sirve los días normales', 'Guardas todo para el corte y el banco no se usa nunca más.', 'Criterio: con la reserva justa, el resto de la carga ahorra energía cada tarde.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Adentro de una vivienda o de un local donde se reúne gente, el banco llega hasta 20 kWh (RGR N°06/2024, 8.5.2). Uno más grande va afuera o en una dependencia anexa, en una sala de acceso restringido o en una caseta exclusiva (RGR N°06/2024, 8.6.2, 8.7.2 y 8.8.2).', 'La caseta queda a 1 m o más de cualquier edificación. Si no, lleva elementos cortafuego RF60 para litio o RF120 para plomo ácido (RGR N°06/2024, 8.8.4).', 'Sobre 20 kWh de litio se agregan acceso solo para mantenimiento, ventilación, luz de emergencia, extintor y alarma (RGR N°06/2024, 7.10), y detección de humo, salvo en lugares desocupados de menos de 140 m² (RGR N°06/2024, 7.10.4).', 'El inversor se separa de la red cuando se corta y puede seguir en isla interna (RGR N°06/2024, 11.10.1). Una placa avisa que hay baterías (RGR N°06/2024, 15.15) y que puede quedar en isla (RGR N°02/2024, 18.4).', 'Si el banco es parte de un sistema de emergencia, su conexión, su reconexión y sus protecciones siguen el RIC N°08 (RGR N°06/2024, 11.10.3).'],
  enlaces: [['bess', 'Baterías de litio y plomo'], ['bess-plomo', 'Banco de plomo ácido'], ['fv-inversor', 'Elegir el inversor']],
};

// ============================== 7. La toma y la tubería ==============================
const FALLA7 = [{ id: 'FC', n: 'FC, falla cerrada', d: 'Un contrapeso la cierra.' }, { id: 'FO', n: 'FO, falla abierta', d: 'Un contrapeso la abre.' }, { id: 'FL', n: 'FL, se queda igual', d: 'La mueve un motor. Sin energía no se mueve.' }];
const H7 = [
  { id: 'toma', n: 'Compuerta de la toma', caja: [44, 24, 72, 86], ops: FALLA7 },
  { id: 'des', n: 'Descarga de la cámara', caja: [62, 156, 86, 76], ops: FALLA7 },
  { id: 'gua', n: 'Válvula de guardia', caja: [186, 184, 72, 80], ops: FALLA7 },
  { id: 'ref', n: 'Agua de los cojinetes', caja: [316, 124, 76, 64], ops: FALLA7 },
];
// Con la turbina andando estaban abiertas la toma, la guardia y el agua de los cojinetes, y cerrada la descarga
export const sinEnergia7 = (r) => ({ toma: r.toma !== 'FC', des: r.des === 'FO', gua: r.gua !== 'FC', ref: r.ref !== 'FC' });
// Compuerta vista de lado, con su contrapeso o su motor. x, y: el centro de la hoja cerrada
const compuerta7 = (x, y, abierta, modo) => trazo(`M${x - 13} ${y + 22} V${y - 40} H${x + 13} V${y + 22}`, { c: '#475569', g: 4 }) + rect(x - 10, y + (abierta ? -34 : -10), 20, 32, { f: '#8a5a2b', b: '#4a2e14', g: 1.8, r: 1.5 }) + linea(x, y + (abierta ? -34 : -10), x, y - 40, { c: '#334155', g: 2 }) + (modo ? mando7(x, y - 50, modo) : '');
const mando7 = (x, y, modo) => (modo === 'FL' ? circ(x, y, 10, { f: '#cbd5e1', b: '#334155', g: 1.8 }) + texto(x, y + 4.4, 'M', { s: 12, a: 'middle', b: true }) : rect(x - 12, y - 8, 24, 15, { f: modo === 'FC' ? '#334155' : '#0a58c2', b: '#0f172a', g: 1.6, r: 2 }) + texto(x, y + 4, modo, { s: 11.5, a: 'middle', b: true, c: '#fff' }));
const aspas = [0, 60, 120].map((a) => `<path d="M-14 0 H14" stroke="#fff" stroke-width="3.4" stroke-linecap="round" transform="rotate(${a})"/>`).join('');
const mariposa7 = (x, y, abierta, modo) => circ(x, y, 15, { f: '#fff', b: '#334155', g: 2.4 }) + linea(x - (abierta ? 11 : 0), y - (abierta ? 0 : 11), x + (abierta ? 11 : 0), y + (abierta ? 0 : 11), { c: '#e07a1f', g: 5 }) + linea(x, y - 15, x, y - 24, { c: '#334155', g: 3 }) + (modo ? mando7(x, y - 32, modo) : '');
function dibCentral(r, { viva = false } = {}) {
  const v = viva ? sinEnergia7(r) : { toma: true, des: false, gua: true, ref: true }; const embala = viva && v.gua; const rebalsa = viva && !v.des; const seca = viva && !v.ref; const A = D.AGUA;
  let s = '<rect width="400" height="300" fill="#d5e7f2"/>' + trazo('M0 60 L60 20 L150 74 L230 30 L330 110 L400 70 V300 H0 Z', { f: '#b9cdd9', c: 'none' }) + trazo('M0 100 H150 V146 H226 V96 L282 176 V262 H400 V300 H0 Z', { f: '#8fae7c', c: '#5f7d4e', g: 2 });
  // Río, canal y cámara de carga
  s += rect(0, 78, 68, 24, { f: A, b: 'none', g: 0, r: 0 }) + corre('M4 88 H62', '#fff', 2, '8 8') + rect(68, 88, 84, 16, { f: '#e6eef3', b: '#64748b', g: 1.4, r: 0 }) + (v.toma ? rect(82, 91, 70, 11, { f: A, b: 'none', g: 0, r: 0 }) + corre('M90 96 H148', '#fff', 1.8, '6 10') : '');
  s += rect(150, 78, 76, 70, { f: '#e6eef3', b: '#475569', g: 2.4, r: 2 }) + rect(153, rebalsa ? 79 : 92, 70, rebalsa ? 66 : 53, { f: A, b: 'none', g: 0, r: 0 }) + texto(188, 70, 'Cámara de carga', { s: 11, a: 'middle', b: true }) + texto(28, 70, 'Río', { s: 11, a: 'middle', b: true });
  if (rebalsa) s += trazo('M226 80 Q240 84 246 112 L280 168 Q292 200 268 262', { c: A, g: 7 }) + corre('M226 80 Q240 84 246 112 L280 168 Q292 200 268 262', '#fff', 2, '5 11') + trazo('M150 80 Q140 84 134 104 L128 140', { c: A, g: 6 });
  s += compuerta7(80, 82, v.toma, r.toma);
  // Descarga al río de abajo
  s += trazo('M162 146 V206 H116 M88 206 H60 Q44 208 40 236 V280', { c: '#5f7486', g: 11 }) + trazo('M162 146 V206 H116', { c: A, g: 7 }) + trazo('M88 206 H60 Q44 208 40 236 V280', { c: v.des ? A : '#c4d0d9', g: 7 }) + (v.des ? corre('M162 150 V206 H60 Q44 208 40 236 V280', '#fff', 2, '5 11') : '') + mariposa7(102, 206, v.des, r.des) + rect(0, 272, 170, 28, { f: A, b: 'none', g: 0, r: 0 }) + corre('M6 284 H160', '#fff', 2, '8 8');
  // Tubería y casa de máquinas
  s += trazo('M200 146 V170 Q200 238 222 238 H290', { c: '#5f7486', g: 15 }) + trazo('M200 146 V170 Q200 238 222 238 H290', { c: A, g: 9 }) + (v.gua ? corre('M200 150 V170 Q200 238 222 238 H290', '#fff', 2.4, '6 10') : '') + mariposa7(222, 238, v.gua, r.gua);
  s += rect(266, 118, 130, 144, { f: embala || seca ? '#fdeceb' : '#f8f2e6', b: '#475569', g: 2.4, r: 3 }) + trazo('M260 119 L331 96 L402 119 Z', { f: '#5b6b7a', c: '#334155', g: 2 }) + texto(290, 134, 'Turbina', { s: 11, a: 'middle', b: true });
  s += (embala ? D.resplandor(290, 232, 34, { c: '#ff5a3c', o: 0.6 }) : '') + circ(290, 232, 20, { f: '#7fa7c9', b: '#1f3f5b', g: 2.4 }) + D.gira(290, 232, embala ? 0.35 : viva && !v.gua ? 0 : 1.4, aspas) + (viva && !v.gua ? '' : corre('M290 207 a25 25 0 0 1 0 50 a25 25 0 0 1 0 -50', embala ? D.MAL : '#0a58c2', 2.6, '9 7'));
  s += rect(310, 228, 18, 8, { f: '#94a3b8', b: '#334155', g: 1.4, r: 1 }) + rect(328, 208, 54, 46, { f: '#d99a00', b: '#6b4a00', g: 2, r: 5 }) + texto(355, 236, 'G', { s: 17, a: 'middle', b: true }) + rect(322, 254, 66, 7, { f: '#64748b', b: '#334155', g: 1, r: 1 });
  s += trazo('M396 168 H372 M344 168 H319 V222', { c: '#5f7486', g: 7 }) + trazo('M396 168 H372 M344 168 H319 V222', { c: v.ref ? A : '#dbe3ea', g: 4 }) + (v.ref ? corre('M396 168 H319 V222', '#fff', 1.6, '4 12') : '') + mariposa7(358, 168, v.ref, r.ref);
  if (seca) s += D.resplandor(319, 230, 13, { c: '#ff5a3c', o: 0.9 }) + humo([[312, 208, 6], [304, 194, 8]], 0.7);
  if (embala) s += D.chispa(366, 214, 1.3) + texto(290, 200, '180 %', { s: 14, a: 'middle', b: true, c: D.MAL }); else s += texto(290, 200, viva ? '0 %' : '100 %', { s: 13, a: 'middle', b: true });
  if (viva) { const t = embala ? 'La turbina se embaló' : rebalsa ? 'La cámara rebalsó' : seca ? 'Se fundieron los cojinetes' : 'Todo quedó detenido y seguro'; s += D.etiqueta(284, 290, t, { f: embala || rebalsa || seca ? D.MAL : D.BIEN, s: 12.5 }); }
  const nom = (id) => ({ FC: 'falla cerrada', FO: 'falla abierta', FL: 'se queda igual' }[r[id]] || 'sin elegir');
  return { h: 300, cuerpo: s, alt: `Central de pasada: río, canal, cámara de carga, tubería y casa de máquinas. ${H7.map((h) => `${h.n}: ${nom(h.id)}`).join('. ')}.${viva ? ` Sin energía, ${embala ? 'la turbina se embala' : 'la turbina se detiene'}.` : ''}` };
}
// Golpe de ariete de un cierre lento (Michaud) y velocidad al botar la carga, con un cierre parejo
export const CAIDA7 = { L: 350, V: 2, H: 60, Tm: { sin: 2.5, con: 7 }, PN: { 10: 100, 16: 160 }, nMax: 150 };
export function cierre7({ t, vol, tub }) {
  const dH = (2 * CAIDA7.L * CAIDA7.V) / (9.81 * t); const n = Math.min(180, Math.sqrt(1 + t / CAIDA7.Tm[vol]) * 100);
  return { p: CAIDA7.H + dH, dH, n, lim: CAIDA7.PN[tub] };
}
const reloj7 = (x, y, r, v, max, lim, t, u) => { const a = (k) => ((k / max) * 270 - 225) * (Math.PI / 180); const q = (k, d) => [x + Math.cos(a(k)) * d, y + Math.sin(a(k)) * d]; const [lx, ly] = q(lim, r - 3); const [mx, my] = q(max, r - 3); const [nx, ny] = q(Math.min(v, max), r - 8); const f = (z) => z.toFixed(1); return circ(x, y, r, { f: '#fff', b: '#334155', g: 2.4 }) + `<path d="M${f(lx)} ${f(ly)} A${r - 3} ${r - 3} 0 0 1 ${f(mx)} ${f(my)}" fill="none" stroke="${D.MAL}" stroke-width="5"/>` + linea(x, y, nx, ny, { c: v > lim ? D.MAL : '#0f172a', g: 3 }) + circ(x, y, 3.6, { f: '#0f172a', g: 0.6 }) + texto(x, y + r + 14, t, { s: 11, a: 'middle', b: true }) + texto(x, y + r - 7, u, { s: 11, a: 'middle', b: true, c: v > lim ? D.MAL : TINTA }); };
function dibCierre(r, { viva = false } = {}) {
  const e = cierre7(r); const rev = viva && e.p > e.lim; const emb = viva && e.n > CAIDA7.nMax; const A = D.AGUA; const g = r.tub === '16' ? 17 : 13;
  // Presión y velocidad en el tiempo. Los 16 segundos se muestran en 3: pasa es cuándo una curva cruza su límite
  const T = 16; const pres = []; const vel = [];
  for (let i = 0; i <= 160; i++) { const t = i / 10; pres.push([t, t <= r.t ? 60 + e.dH * Math.min(1, t / 0.6) : 60 + e.dH * Math.cos((2 * Math.PI * (t - r.t)) / 2.6) * Math.exp(-(t - r.t) / 1.8)]); vel.push([t, t <= r.t ? Math.min(180, Math.sqrt(1 + (2 / CAIDA7.Tm[r.vol]) * (t - (t * t) / (2 * r.t))) * 100) : e.n * Math.exp(-(t - r.t) / 25)]); }
  const pasa = (pts, lim) => (pts.find(([, v]) => v > lim)?.[0] / T) * 3;
  let s = '<rect width="400" height="314" fill="#eef4f8"/><rect width="400" height="150" fill="#d5e7f2"/>' + trazo('M0 150 V60 H70 L250 126 H400 V150 Z', { f: '#8fae7c', c: '#5f7d4e', g: 2 });
  s += rect(14, 30, 58, 36, { f: '#e6eef3', b: '#475569', g: 2, r: 2 }) + rect(16, 40, 54, 24, { f: A, b: 'none', g: 0, r: 0 }) + texto(43, 24, 'Cámara', { s: 11, a: 'middle', b: true });
  s += trazo('M66 58 L238 118 H270', { c: '#4b5f70', g: g + 3 }) + trazo('M66 58 L238 118 H270', { c: '#9fb4c4', g }) + trazo('M66 58 L238 118 H270', { c: A, g: 6 }) + (viva ? '' : corre('M66 58 L238 118 H270', '#fff', 2, '6 10'));
  s += rect(284, 82, 108, 56, { f: '#f8f2e6', b: '#475569', g: 2, r: 3 }) + trazo('M278 83 L338 64 L398 83 Z', { f: '#5b6b7a', c: '#334155', g: 2 }) + mariposa7(270, 118, !viva, '') + (emb ? D.luego(pasa(vel, CAIDA7.nMax), D.resplandor(312, 114, 24, { c: '#ff5a3c', o: 0.6 })) : '') + circ(312, 114, 14, { f: '#7fa7c9', b: '#1f3f5b', g: 2 }) + texto(312, 119, 'T', { s: 13, a: 'middle', b: true, c: '#fff' }) + (r.vol === 'con' ? rect(329, 94, 9, 40, { f: '#475569', b: '#0f172a', g: 1.6, r: 2 }) : '') + linea(326, 114, 346, 114, { c: '#334155', g: 4 }) + rect(346, 98, 38, 32, { f: '#d99a00', b: '#6b4a00', g: 2, r: 4 }) + texto(365, 119, 'G', { s: 14, a: 'middle', b: true });
  if (rev) s += D.luego(pasa(pres, e.lim), trazo('M66 58 L238 118 H248', { c: '#f1a79c', g }) + trazo('M66 58 L238 118 H248', { c: A, g: 6 }) + trazo('M136 82 q-6 -36 -26 -50 M140 80 q2 -40 -1 -62 M144 82 q10 -32 30 -46', { c: A, g: 6 }) + D.chispa(140, 85, 1.2));
  if (emb) s += D.luego(pasa(vel, CAIDA7.nMax), D.chispa(366, 104, 1.4));
  s += (rev ? '' : texto(150, 66, '350 m', { s: 11.5, a: 'middle', c: TINTA })) + reloj7(222, 40, 25, viva ? e.p : 60, 220, e.lim, '', `${num(viva ? e.p : 60, 0)} m`) + reloj7(292, 34, 25, viva ? e.n : 100, 220, 150, '', `${num(viva ? e.n : 100, 0)} %`);
  const caja = (x, tit, y1, lim, pts, c, marcas) => D.grafico({ traza: 3, x, y: 178, w: 148, h: 88, x0: 0, x1: T, y0: 0, y1, series: viva ? [{ pts, c, g: 2.8 }] : [], marcasY: marcas.map((m) => [m, String(m)]), marcasX: [[0, '0'], [5, '5'], [10, '10'], [15, '15 s']], bandas: [[lim, y1, '#ff5a3c']] }) + texto(x, 170, tit, { s: 11.5, c: GRIS });
  s += caja(44, 'Presión en la tubería, m', 220, e.lim, pres, '#6fb7ff', [0, 100, 200]) + caja(242, 'Velocidad de la turbina, %', 200, 150, vel, '#ffd35c', [0, 100, 200]);
  if (viva) s += D.luego(rev ? pasa(pres, e.lim) : emb ? pasa(vel, CAIDA7.nMax) : 3, D.etiqueta(200, 299, rev ? 'Reventó la tubería' : emb ? 'Se embaló la turbina' : 'Aguantaron la tubería y el alternador', { f: rev || emb ? D.MAL : D.BIEN, s: 12.5 }));
  return { h: 314, cuerpo: s, alt: `Tubería de 350 metros entre la cámara y la turbina, clase PN ${r.tub}, ${r.vol} volante. La válvula cierra en ${num(r.t)} segundos.${viva ? ` La presión llega a ${num(e.p, 0)} metros y la velocidad a ${num(e.n, 0)} por ciento.` : ''}` };
}
const G7 = {
  id: 'g7', titulo: 'Cuando se corta todo', sub: 'Posición de falla y tiempo de cierre', pieza: 'La toma del río',
  orden: 'Arriba en el valle arman una central de pasada de 100 kW. Toma agua del río, la lleva por un canal a la cámara de carga y la deja caer 60 metros por una tubería. Falta decidir qué hace el agua cuando se corta la energía.',
  datos: [['Central', '100 kW, conectada a la red de distribución'], ['Caída', '60 m, por 350 m de tubería'], ['Velocidad del agua', '2 m/s en la tubería'], ['Alternador', 'Aguanta hasta 150 % de su velocidad']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Elige la posición de falla', pide: 'Se va a cortar la energía con la turbina a plena carga. Elige cómo queda cada compuerta y cada válvula cuando nada las mueve.', boton: 'Cortar la energía', logro: 'Se cerró el paso a la turbina, la cámara devolvió el agua al río y los cojinetes siguieron con agua hasta el final.',
      huecos: H7, dibujo: dibCentral, solucion: { toma: 'FC', des: 'FO', gua: 'FC', ref: 'FO' },
      pistas: ['Al cortarse la red, el alternador deja de frenar a la turbina. ¿Qué pasa si le sigue llegando agua?', 'El agua que ya venía por el canal tiene que salir por alguna parte.', 'La turbina demora minutos en quedar quieta. ¿Qué necesitan los cojinetes mientras tanto?'],
      revisar(r) {
        const v = sinEnergia7(r);
        return [
          punto(!v.gua, 'La turbina se detiene sola', 'Sin red que la frene y con toda el agua encima, la turbina llega casi al doble de su velocidad. El alternador se desarma.', 'La velocidad de rotación obliga a un disparo inmediato (RGR N°04/2020, 11.6), y el alternador se contrasta con el embalamiento de la turbina (RGR N°04/2020, 8.3.1). Criterio: la válvula de guardia falla cerrada, con un contrapeso que no necesita energía.'),
          punto(v.des, 'El agua de la cámara tiene salida', v.toma ? 'El río sigue entrando y la cámara no tiene por dónde soltar el agua. Rebalsa toda la noche y se lleva el camino.' : 'El agua que venía por el canal llega a una cámara cerrada. Rebalsa y se lleva el camino.', 'La instalación no presenta riesgos para operadores ni usuarios (RGR N°04/2020, 5.2). Criterio: la descarga falla abierta, y el agua vuelve al río.'),
          punto(v.ref, 'Los cojinetes siguen con agua', 'La turbina gira varios minutos antes de quedar quieta, con los cojinetes sin refrigeración. Se funden.', 'La circulación del agua de refrigeración está entre lo que obliga a un disparo inmediato (RGR N°04/2020, 11.6). Criterio: su válvula falla abierta.'),
          punto(!v.toma || (v.des ? false : null), 'La toma se cierra sola', 'El río siguió entrando al canal y salió por la descarga. Basta una rama atravesada para que rebalse.', 'Criterio: la toma falla cerrada, así el canal queda sin agua hasta que alguien suba a revisar.', { aviso: true }),
          punto(r.ref === 'FO' || (r.ref === 'FL' ? false : null), 'El agua de los cojinetes abre siempre', 'Quedó abierta porque ya estaba abierta. Si el corte llega justo al partir, queda cerrada.', 'Criterio: una válvula que se queda igual depende de cómo la encontró el corte. FO no depende de la suerte.', { aviso: true }),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Ajusta en cuánto se cierra', pide: 'El interruptor se abre de golpe a plena carga. Si la válvula cierra muy rápido, sufre la tubería. Si cierra lento, la turbina se acelera. Busca el tiempo y cambia lo que haga falta.', boton: 'Botar la carga', logro: 'La presión y la velocidad subieron, pero dentro de lo que aguantan la tubería y el alternador.',
      controles: [{ id: 't', n: 'La válvula cierra en', min: 1, max: 15, paso: 1, u: 's' }, { id: 'vol', n: 'Volante de inercia en el eje', t: 'lista', ops: [['sin', 'Sin volante'], ['con', 'Con volante']] }, { id: 'tub', n: 'Tubería', t: 'lista', ops: [['10', 'PN 10, 100 m'], ['16', 'PN 16, 160 m']] }],
      inicial: { t: 1, vol: 'sin', tub: '10' }, dibujo: dibCierre, solucion: { t: 6, vol: 'con', tub: '10' },
      pistas: ['Son 350 metros de agua en movimiento. Si los detienes de golpe, empujan contra la válvula.', 'Prueba primero solo con el tiempo. ¿Hay alguno que sirva para las dos cosas?', 'Un volante hace que la turbina tarde más en acelerarse. Eso te regala segundos.'],
      revisar(r) {
        const e = cierre7(r); const bien = e.p <= e.lim && e.n <= CAIDA7.nMax;
        return [
          punto(e.p <= e.lim, 'La tubería aguanta el cierre', `Cerraste en ${num(r.t)} s. El agua que venía bajando choca contra la válvula y la presión sube a ${num(e.p, 0)} m. La tubería aguanta ${e.lim}.`, 'En la puesta en marcha se prueban desconexiones a 1/4, 1/2, 3/4 y carga máxima, y se mide la sobrepresión (RGR N°04/2020, 22.10 d)). Criterio: mientras más rápido el cierre, mayor el golpe de ariete. La instrucción no fija un tiempo.'),
          punto(e.n <= CAIDA7.nMax, 'El alternador aguanta la velocidad', `Mientras la válvula se cierra, la turbina recibe agua y nada la frena. Llega al ${num(e.n, 0)} % de su velocidad.`, 'El diseño del alternador se contrasta con el embalamiento de la turbina (RGR N°04/2020, 8.3.1). En los ensayos se ajusta hasta obtener las sobrevelocidades y sobrepresiones especificadas (RGR N°04/2020, 22.11).'),
          punto(bien ? e.lim - e.p >= 5 && CAIDA7.nMax - e.n >= 5 : null, 'Queda margen para los dos lados', `Llegaste a ${num(e.p, 0)} m de ${e.lim} y a ${num(e.n, 0)} % de 150. Un poco de desgaste en la válvula y te pasas.`, 'Criterio: deja margen, porque el tiempo de cierre cambia con los años.', { aviso: true }),
          punto(bien ? r.tub === '10' : null, 'La tubería que ya está puesta sirve', 'Funciona, pero cambiaste 350 metros de tubería.', 'Criterio: un volante en el eje cuesta mucho menos que una tubería de otra clase.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Criterio: ISA-5.1-2024, tabla 14. Sin energía, FO se abre, FC se cierra y FL se queda donde estaba. Se elige por el daño que evita.', 'Antes de llenar la tubería se controla que funcionen los órganos de cierre y de regulación del caudal (RGR N°04/2020, 22.5.4).', 'El alternador se contrasta con el embalamiento de la turbina (RGR N°04/2020, 8.3.1).', 'La central lleva manómetros para vigilar la presión de la cañería (RGR N°04/2020, 6.3).', 'Criterio: cerrar rápido castiga la tubería y cerrar lento embala la turbina. El tiempo se prueba botando carga de a poco.'],
  enlaces: [['neumatica', 'Neumática e hidráulica'], ['isa', 'Letras de los instrumentos (ISA 5.1)']],
};

// ============================== 8. El transmisor que miente ==============================
export const NIVEL8 = { real: 62, a: 62, b: 63, c: 48, max: 2 };
const mA = (pct) => 4 + 0.16 * pct;
const LECT8 = {
  reg: `${num((NIVEL8.real / 100) * NIVEL8.max, 2)} m de ${NIVEL8.max}, que es ${NIVEL8.real} %`, ta: `${NIVEL8.a} %`, tb: `${NIVEL8.b} %`, tc: `${NIVEL8.c} %`,
  mt: `${num(mA(NIVEL8.c))} mA`, mp: `${num(mA(NIVEL8.c))} mA`, ten: 'A y B suben con el agua. C está quieto desde las 3',
};
const PUNTOS8 = {
  reg: { x: 36, y: 92, n: 'Regla', de: 'Regla de la cámara', c: 'Regla' },
  ta: { x: 40, y: 224, n: 'A', de: 'Pantalla de LT-201A', c: 'LT-201A' }, tb: { x: 104, y: 224, n: 'B', de: 'Pantalla de LT-201B', c: 'LT-201B' }, tc: { x: 168, y: 224, n: 'C', de: 'Pantalla de LT-201C', c: 'LT-201C' },
  mt: { x: 226, y: 236, n: 'mA', de: 'Corriente en los bornes de LT-201C', c: 'Corriente en LT-201C' }, mp: { x: 288, y: 236, n: 'mA', de: 'Corriente en la entrada del PLC', c: 'Corriente en el PLC' },
  ten: { x: 300, y: 84, n: 'Tendencia', de: 'Tendencia de las últimas horas', c: 'Tendencia' },
};
// Transmisor con su pantalla. x, y: el centro
const lt8 = (x, y, tag, v, { c = '#2f7fb8', mal = false } = {}) => D.cuerpo(x - 27, y - 19, 54, 38, { f: c, b: '#12324f', g: 2, r: 9 }) + D.pantalla(x - 22, y - 13, 44, 26, v, { s: 14, c: mal ? '#ffb4a8' : '#9ff2b8' }) + texto(x, y + 33, tag, { s: 11, a: 'middle', b: true });
// Señal de 4 a 20 mA que viaja por el cable
const senal = (d, { c = '#1f6fd1', on = true } = {}) => trazo(d, { c: '#fff', g: 6 }) + trazo(d, { c, g: 3.4 }) + (on ? corre(d, '#fff7c2', 1.8, '2 14') : '');
const camara8 = (x, y, w, h, pct) => { const t = y + h - ((h - 6) * pct) / 100; return rect(x, y, w, h, { f: '#e6eef3', b: '#475569', g: 2.6, r: 2 }) + rect(x + 3, t, w - 6, y + h - 3 - t, { f: D.AGUA, b: 'none', g: 0, r: 1 }) + corre(`M${x + 6} ${t + 2} H${x + w - 6}`, '#fff', 1.8, '10 6'); };
function dibTres(r, { hecho = false, viva = false } = {}) {
  const leidos = new Set((r.pares || []).flatMap((q) => [q.a, q.b])); const todo = viva || hecho; const ve = (id) => todo || leidos.has(id);
  let s = D.fondoTecnico(304) + camara8(14, 40, 180, 130, NIVEL8.real) + texto(104, 30, 'Cámara de carga', { s: 12, a: 'middle', b: true });
  s += rect(30, 46, 12, 120, { f: '#fff7d6', b: '#8a6500', g: 1.4, r: 1 }) + [0, 1, 2, 3, 4].map((i) => linea(30, 164 - i * 29, i % 2 ? 36 : 42, 164 - i * 29, { c: '#8a6500', g: 1.8 })).join('') + texto(48, 54, '2 m', { s: 11, b: true, c: '#5b4300' }) + texto(48, 163, '0', { s: 11, b: true, c: '#fff' });
  [[40, 'ta'], [104, 'tb'], [168, 'tc']].forEach(([x, id]) => { const barro = id === 'tc' && todo; s += trazo(`M${x} 168 V206`, { c: '#475569', g: 8 }) + trazo(`M${x} 170 V206`, { c: barro ? '#7a5230' : D.AGUA, g: 4.4 }); });
  if (todo) s += `<ellipse cx="168" cy="166" rx="16" ry="6" fill="#7a5230"/>`;
  s += senal('M190 236 H298') + senal('M40 256 V288 H318 V262', { c: '#4b7a9b' }) + senal('M104 256 V280 H310 V262', { c: '#4b7a9b' });
  s += lt8(40, 224, 'LT-201A', ve('ta') ? LECT8.ta : '?', {}) + lt8(104, 224, 'LT-201B', ve('tb') ? LECT8.tb : '?', {}) + lt8(168, 224, 'LT-201C', ve('tc') ? LECT8.tc : '?', { mal: true });
  s += D.cuerpo(322, 212, 70, 62, { f: '#334155', b: '#0f172a', g: 2, r: 6 }) + texto(357, 232, 'PLC', { s: 13, a: 'middle', b: true, c: '#fff' }) + [0, 1, 2].map((i) => circ(342 + i * 15, 250, 4, { f: ['#5fe08a', '#5fe08a', '#ffb020'][i], g: 0.8 })).join('');
  s += [['mt', 226], ['mp', 288]].map(([id, x]) => (ve(id) ? D.etiqueta(x, 214, LECT8[id], { f: '#12324f', s: 11.5 }) : '')).join('');
  // Pantalla con la tendencia
  const X = 218; const W = 164; const Y = 44; const H = 92; const t = (h) => (h < 3 ? 40 + h * 2.7 : 48 + (h - 3) * 2.8); const serie = (f) => Array.from({ length: 81 }, (_, i) => [i / 10, f(i / 10)]);
  s += D.cuerpo(208, 14, 184, 150, { f: '#22303f', b: '#0f172a', g: 2, r: 8 }) + texto(300, 33, 'Nivel desde medianoche, %', { s: 11.5, a: 'middle', b: true, c: '#fff' });
  s += D.grafico({ x: X, y: Y, w: W, h: H, x0: 0, x1: 8, y0: 30, y1: 70, series: ve('ten') ? [{ pts: serie((h) => t(h) + 1.2), c: '#5fe08a', g: 2.4 }, { pts: serie(t), c: '#6fb7ff', g: 2.4 }, { pts: serie((h) => (h < 3 ? t(h) : 48)), c: '#ffb020', g: 3 }] : [] }) + (ve('ten') ? texto(X + W - 6, Y + 18, 'A y B', { s: 11.5, a: 'end', b: true, c: '#9ff2b8' }) + texto(X + W - 6, Y + 64, 'C', { s: 11.5, a: 'end', b: true, c: '#ffd35c' }) : texto(300, 95, 'Toca para verla', { s: 11.5, a: 'middle', c: '#cbd5e1' })) + [[0, '0 h'], [3, '3 h'], [8, '8 h']].map(([h, q]) => texto(X + (h / 8) * W, 152, q, { s: 11, a: h ? (h === 8 ? 'end' : 'middle') : 'start', c: '#cbd5e1' })).join('');
  if (hecho) s += D.etiqueta(168, 192, 'Barro', { f: '#7a5230', s: 11.5 });
  const dice = Object.keys(LECT8).filter((id) => leidos.has(id)).map((id) => `${PUNTOS8[id].c}: ${LECT8[id]}`);
  return { h: 304, cuerpo: s, alt: `Cámara de carga con una regla y tres transmisores de nivel conectados a un PLC, y una pantalla con la tendencia. ${dice.length ? dice.join('. ') : 'Todavía no se lee ningún instrumento'}.` };
}
// Purga de la toma de C. Lleva qué válvulas quedaron abiertas, si el barro salió y si hubo una lectura falsa sin aviso
export function purga8(r) {
  const v = { man: false, rai: true, pur: false, com: false }; let barro = true; let c = NIVEL8.c; let voto = false; let aCiegas = false;
  for (const x of r) {
    if (x === 'com') { v.com = true; continue; }
    v[x] = !v[x];
    if (v.pur && v.rai) barro = false;
    if (x !== 'man') v.com = false; // después de mover una válvula hay que volver a comparar
    if (v.pur) c = 0; else if (v.rai) c = barro ? NIVEL8.c : NIVEL8.real;
    if (v.pur && !v.man) voto = true;
    if (x === 'man' && !v.man && !v.com) aCiegas = true;
    if (x === 'man' && v.man) aCiegas = false;
  }
  return { v, barro, c, voto, aCiegas, igual: Math.abs(c - NIVEL8.a) <= 3 };
}
function dibPurga(r, { viva = false, hecho = false } = {}) {
  const e = purga8(r); const { v } = e; const pide = v.pur ? 1 : 0; const A = D.AGUA;
  let s = D.fondoPared(300, { piso: 262, tono: '#eef4f8' }) + rect(0, 30, 64, 232, { f: '#c4ccd4', b: '#475569', g: 2.4, r: 0 }) + rect(0, 74, 52, 184, { f: A, b: 'none', g: 0, r: 0 }) + texto(28, 60, 'Cámara', { s: 11, a: 'middle', b: true });
  // Toma, válvula de raíz, purga y transmisor
  const B = e.barro ? '#7a5230' : A; s += trazo('M52 180 H262', { c: '#475569', g: 13 }) + trazo('M52 180 H92', { c: B, g: 8 }) + trazo('M116 180 H262', { c: v.rai || !v.pur ? B : '#dbe3ea', g: 8 }) + trazo('M182 180 V252', { c: '#475569', g: 13 }) + trazo('M182 180 V210', { c: v.rai || !v.pur ? B : '#dbe3ea', g: 8 }) + trazo('M182 234 V254', { c: v.pur ? (v.rai ? '#9a7a52' : '#dbe3ea') : '#dbe3ea', g: 8 });
  if (v.pur && v.rai) s += corre('M56 180 H182 V252', '#fff', 2.2, '5 9') + `<path d="M176 256 l-5 22 h22 l-5 -22 Z" fill="#9a7a52"/>`;
  s += rect(156, 274, 52, 20, { f: '#64748b', b: '#334155', g: 1.8, r: 3 }) + (v.pur || !e.barro ? rect(160, 276, 44, 8, { f: '#9a7a52', b: 'none', g: 0, r: 1 }) : '');
  s += mariposa7(104, 180, v.rai, '') + texto(104, 150, 'Raíz', { s: 11.5, a: 'middle', b: true }) + circ(182, 222, 15, { f: '#fff', b: '#334155', g: 2.4 }) + linea(182 - (v.pur ? 0 : 11), 222 - (v.pur ? 11 : 0), 182 + (v.pur ? 0 : 11), 222 + (v.pur ? 11 : 0), { c: '#e07a1f', g: 5 }) + texto(160, 226, 'Purga', { s: 11.5, a: 'end', b: true });
  s += D.cuerpo(250, 154, 70, 52, { f: '#2f7fb8', b: '#12324f', g: 2, r: 10 }) + D.pantalla(257, 162, 56, 32, `${num(e.c, 0)} %`, { s: 17, c: e.igual ? '#9ff2b8' : '#ffb4a8' }) + texto(285, 222, 'LT-201C', { s: 12, a: 'middle', b: true });
  // Sala de control: las tres medidas y los votos
  s += senal('M320 180 H352 V112') + D.cuerpo(84, 8, 308, 104, { f: '#22303f', b: '#0f172a', g: 2, r: 8 }) + texto(98, 27, 'Nivel bajo: para con dos votos', { s: 12, b: true, c: '#fff' });
  s += [['A', NIVEL8.a, false], ['B', NIVEL8.b, false], ['C', e.c, v.man]].map(([t, q, m], i) => D.pantalla(96 + i * 66, 36, 60, 30, `${num(q, 0)} %`, { s: 15, c: m ? '#94a3b8' : q < 20 ? '#ffb4a8' : '#9ff2b8' }) + texto(126 + i * 66, 82, `LT ${t}`, { s: 11, a: 'middle', c: '#cbd5e1' }) + (m ? D.etiqueta(126 + i * 66, 100, 'Sin voto', { f: '#b45309', s: 11 }) : D.etiqueta(126 + i * 66, 100, q < 20 ? 'Pide parar' : 'Normal', { f: q < 20 ? D.MAL : D.BIEN, s: 11 }))).join('');
  s += circ(336, 58, 16, { f: v.man ? '#f59e0b' : '#64748b', b: '#fff', g: 2 }) + linea(336, 58, v.man ? 346 : 326, 48, { c: '#fff', g: 4 }) + texto(336, 90, 'Mantención', { s: 11, a: 'middle', b: true, c: '#fff' }) + texto(336, 103, v.man ? 'Puesta' : 'Sin poner', { s: 11, a: 'middle', c: '#cbd5e1' });
  s += D.cuerpo(328, 214, 64, 70, { f: '#fff', b: '#475569', g: 1.8, r: 5 }) + rect(348, 208, 24, 10, { f: '#94a3b8', b: '#475569', g: 1.4, r: 3 }) + texto(360, 278, 'Comparar', { s: 11, a: 'middle', b: true }) + (v.com ? (e.igual ? D.visto(360, 244) : circ(360, 244, 10, { f: D.MAL, b: '#fff', g: 1.8 }) + trazo('M356 240 l8 8 M364 240 l-8 8', { c: '#fff', g: 2.4 })) : circ(360, 244, 11, { f: '#fff', b: '#94a3b8', g: 1.8, d: '4 4' }));
  if (viva && !hecho) s += D.etiqueta(250, 246, e.voto ? 'Un voto falso' : e.barro ? 'Sigue el barro' : v.pur ? 'Purga abierta' : !v.rai ? 'Raíz cerrada' : v.man ? 'C sigue sin voto' : 'Nadie comparó', { f: D.MAL, s: 12 });
  if (hecho) s += D.etiqueta(256, 246, 'C volvió a servir', { f: D.BIEN, s: 12 });
  return { h: 300, cuerpo: s, alt: `Toma de LT-201C con válvula de raíz ${v.rai ? 'abierta' : 'cerrada'} y purga ${v.pur ? 'abierta' : 'cerrada'}, ${e.barro ? 'con barro' : 'limpia'}. Marca ${num(e.c, 0)} por ciento, contra ${NIVEL8.a} y ${NIVEL8.b} de los otros. Canal ${v.man ? 'en mantención' : 'en servicio'}. Piden parar ${v.man ? 0 : pide} de 3.` };
}
const COMPARA8 = 'Criterio: con tres medidas, la que se aparta es la sospechosa. Se confirma con otra que no dependa de ellas, como la regla, y se busca la causa antes de cambiar el equipo.';
const G8 = {
  id: 'g8', titulo: 'El transmisor que miente', sub: 'Tres medidas y una sospechosa', pieza: 'La cámara de carga',
  orden: 'La cámara de carga mantiene llena la tubería para que no le entre aire. Tres transmisores miden su nivel y uno no calza con los otros. Averigua cuál miente y por qué, y arréglalo con la central andando.',
  datos: [['Rango de los tres', '0 a 2 m, de 4 a 20 mA'], ['Protección', 'Para la central si dos de tres marcan nivel bajo'], ['Tomas', 'Un tubo corto desde el fondo de la cámara, con válvula de raíz y purga']],
  etapas: [
    {
      tipo: 'medir', uno: true, titulo: 'Encuentra al que miente', pide: 'Toca cada instrumento para leerlo. Compara y decide cuál falla y cuál es la causa.', boton: 'Revisar ese equipo', logro: 'La toma de LT-201C estaba tapada con barro. El transmisor mide bien, pero mide un tubo tapado.',
      puntos: PUNTOS8, leer: (a) => LECT8[a], dibujo: dibTres, solucion: { dx: 'toma' },
      ops: [{ id: 'toma', n: 'LT-201C: su toma está tapada' }, { id: 'cable', n: 'LT-201C: el cable pierde corriente' }, { id: 'rango', n: 'LT-201C: quedó con otro rango' }, { id: 'ab', n: 'Fallan LT-201A y LT-201B' }],
      pistas: ['La regla no necesita energía ni configuración. ¿A quién le da la razón?', 'Si el cable perdiera corriente, el PLC recibiría menos de lo que manda el transmisor.', 'Mira la tendencia. ¿Qué hizo el sospechoso cuando subió el agua?'],
      revisar: (r) => [punto(r.dx === 'toma', 'Encontraste el equipo y la causa', { cable: 'Cambias el cable y todo sigue igual. Salen 11,7 mA del transmisor y llegan 11,7 al PLC: en el camino no se pierde nada.', rango: 'Revisas el rango y está bien. Con un rango malo marcaría otro valor, pero igual subiría con el agua. Y está quieto desde las 3.', ab: 'Calibras los dos y siguen marcando lo mismo. La regla dice 1,24 m, que es 62 %: A y B dicen la verdad.' }[r.dx] || 'Todavía no eliges.', COMPARA8)],
    },
    {
      tipo: 'maniobrar', titulo: 'Límpialo con la central andando', pide: 'Bota el barro de la toma de LT-201C y devuélvelo al servicio. La central no se puede parar por tu trabajo.', boton: 'Dar por terminado', logro: 'El barro salió, C volvió a coincidir con los otros dos y la central nunca se detuvo.',
      mandos: [{ id: 'man', n: 'Canal C en mantención', x: 336, y: 58, voz: { si: 'Puesto', no: 'Sin poner', poner: 'poner', sacar: 'sacar', el: 'el' } }, { id: 'rai', n: 'Válvula de raíz', x: 104, y: 180 }, { id: 'pur', n: 'Válvula de purga', x: 182, y: 222 }, { id: 'com', n: 'Lectura de C con A y B', x: 360, y: 244, voz: { si: 'Comparada', no: 'Sin comparar', poner: 'comparar', sacar: 'comparar de nuevo', el: 'la' } }],
      mandosN: 'Maniobras', estado: (r) => purga8(r).v, dibujo: dibPurga, solucion: ['man', 'pur', 'pur', 'com', 'man'],
      pistas: ['Al abrir la purga, C va a marcar 0 %. ¿Qué va a creer la protección?', '¿Qué empuja el barro hacia afuera si cierras la raíz?', 'Antes de que su voto vuelva a contar, mira si marca lo mismo que los otros.'],
      revisar(r) {
        const e = purga8(r); const { v } = e;
        return [
          punto(e.voto ? false : r.includes('pur') || null, 'La purga no cuenta como un voto', 'Abriste la purga, C marcó 0 % y pidió parar la central. Bastaba que A o B parpadeara para quedar todos sin luz.', 'Criterio: en una lógica de dos de tres, el canal que se interviene se pone antes en mantención, para que su lectura falsa no cuente.'),
          punto(!e.barro, 'El barro salió de la toma', r.includes('pur') ? 'Abriste la purga con la raíz cerrada. Salió el agua del tubo y el barro quedó pegado en la toma.' : 'El barro sigue en la toma y C sigue clavado en 48 %.', 'Criterio: se purga con la raíz abierta, para que la presión de la cámara empuje el barro hacia afuera.'),
          punto(v.rai && !v.pur, 'La toma quedó en servicio', v.pur ? 'Dejaste abierta la purga. C marca 0 % y el agua corre por el piso.' : 'Dejaste cerrada la raíz. C quedó quieto otra vez, ahora sin barro.', 'Criterio: al terminar, la raíz queda abierta y la purga cerrada. Una válvula de raíz olvidada se ve igual que una toma tapada.'),
          punto(v.com && !e.aCiegas && e.igual, 'Se comparó antes de devolverlo', v.com && !e.igual ? `Comparaste y C no calza: marca ${num(e.c, 0)} % y los otros dos 62 y 63 %. Todavía no está listo.` : 'Nadie miró si C coincide con A y B antes de confiar en él.', COMPARA8),
          punto(v.man ? false : r.includes('man') || null, 'El voto de C volvió a contar', 'C quedó en mantención. La protección trabaja con dos transmisores y nadie se va a acordar.', 'Los dueños de la central cuentan con procedimientos de operación y mantención (RGR N°04/2020, 22.13). Criterio: el paso que cierra el trabajo es sacar la mantención.'),
        ];
      },
    },
  ],
  aprendiste: ['La cámara de carga mantiene en carga la tubería forzada y evita que entre aire (RGR N°04/2020, 4.2.8).', 'Criterio: una medida que no se mueve cuando las otras sí es una toma tapada o una válvula de raíz cerrada.', 'Criterio: si sale y llega la misma corriente, el cable está bien. El problema está en el transmisor o antes.', 'Criterio: antes de tocar un transmisor que participa en un disparo, se pone su canal en mantención. Al final se compara y se saca.'],
  enlaces: [['senal-analogica', 'Escalar y diagnosticar el lazo'], ['esquemas/transmisor-2h', 'Transmisor de 2 hilos a un PLC']],
};

// ============================== 9. Regulador y sincronismo ==============================
// Prueba en red aislada: la central alimenta 80 kW de resistencias y a los 5 segundos salen 10 kW de golpe. El agua de la
// tubería tiene inercia (Tw): al cerrar, la potencia primero sube un poco. Tm: inercia de la turbina con su volante.
export const GRUPO9 = { Tw: 1.2, Tm: 7, D: 1, P0: 0.8, golpe: -0.1, tG: 5, T: 60 };
export function regula9({ acc, kp, ti }) {
  const { Tw, Tm, D: roce, P0, golpe, tG, T } = GRUPO9; const dt = 0.05; let w = 1; let I = P0; let g = P0; let z = 3 * P0; const pts = [];
  for (let i = 0; i <= T / dt; i++) {
    const t = i * dt; const e = (acc === 'inv' ? 1 : -1) * (1 - w); const libre = kp * e + I; const u = Math.min(1, Math.max(0, libre));
    if (u === libre || Math.sign(e) !== Math.sign(libre - u)) I += ((kp * e) / ti) * dt;
    g += ((u - g) / 0.3) * dt; z += ((3 * g - z) / (Tw / 2)) * dt;
    pts.push({ t, f: w * 50, g: g * 100 });
    w = Math.min(1.8, Math.max(0, w + ((z - 2 * g - (P0 + (t >= tG ? golpe : 0)) - roce * (w - 1)) / Tm) * dt));
  }
  const tramo = pts.filter((q) => q.t >= tG); let fuera = tG; let cruces = 0; let lado = 0;
  for (const q of tramo) { const e = q.f - 50; if (Math.abs(e) > 0.25) { fuera = q.t; const s = Math.sign(e); if (lado && s !== lado) cruces++; lado = s; } }
  return { pts, pico: Math.max(...tramo.map((q) => q.f)), cruces, tarda: fuera > T - 1 ? Infinity : fuera - tG };
}
function dibRegulador(r, { viva = false } = {}) {
  const q = regula9(r); const loca = q.pico > 57; const bien = r.acc === 'inv' && q.cruces <= 3 && q.tarda <= 15; const mal = viva && !bien; const A = D.AGUA; const embala = viva && loca;
  let s = '<rect width="400" height="314" fill="#eef4f8"/>' + rect(108, 62, 176, 76, { f: embala ? '#fdeceb' : '#f8f2e6', b: '#475569', g: 2.2, r: 4 });
  s += trazo('M0 104 H150', { c: '#4b5f70', g: 19 }) + trazo('M0 104 H150', { c: A, g: 12 }) + corre('M0 104 H150', '#fff', 2.4, '6 10') + texto(28, 88, 'Agua', { s: 11, a: 'middle', b: true });
  s += mariposa7(78, 104, true, '') + (embala ? D.resplandor(162, 104, 34, { c: '#ff5a3c', o: 0.6 }) : '') + circ(162, 104, 21, { f: '#7fa7c9', b: '#1f3f5b', g: 2.4 }) + D.gira(162, 104, embala ? 0.35 : 1.4, aspas) + rect(183, 100, 28, 8, { f: '#94a3b8', b: '#334155', g: 1.4, r: 1 }) + rect(211, 82, 46, 44, { f: '#d99a00', b: '#6b4a00', g: 2, r: 5 }) + texto(234, 110, 'G', { s: 17, a: 'middle', b: true });
  // La medida sube al regulador y la salida baja a la válvula
  s += senal('M197 100 V34 H176') + senal('M94 34 H78 V78', { c: '#d97706' }) + D.cuerpo(94, 12, 82, 44, { f: '#22303f', b: '#0f172a', g: 2, r: 7 }) + texto(135, 30, 'Regulador', { s: 12, a: 'middle', b: true, c: '#fff' }) + texto(135, 47, r.acc === 'inv' ? 'Inversa' : 'Directa', { s: 12, a: 'middle', c: '#ffd35c' }) + D.marca(197, 100, 'S', { f: '#1f6fd1', r: 9 }) + texto(204, 56, 'Mide', { s: 11, b: true, c: '#1f6fd1' }) + texto(70, 56, 'Corrige', { s: 11, a: 'end', b: true, c: '#a85a04' });
  s += trazo('M257 104 H306', { c: '#0a58c2', g: 4 }) + corre('M257 104 H306', '#fff7c2', 1.8, '4 12') + D.cuerpo(306, 78, 86, 52, { f: '#fff', b: '#475569', g: 2, r: 6 }) + trazo('M316 96 l6 -7 l8 14 l8 -14 l8 14 l8 -14 l8 14 l8 -14 l6 7', { c: '#c2410c', g: 2.6 }) + texto(349, 121, 'Resistencias', { s: 11, a: 'middle', b: true });
  s += D.pantalla(284, 14, 108, 38, num(viva ? q.pts.at(-1).f : 50), { u: 'Hz', s: 21, c: mal ? '#ffb4a8' : '#9ff2b8' }) + (embala ? D.chispa(238, 92, 1.4) : '');
  const cada = q.pts.filter((_, i) => i % 6 === 0);
  s += D.grafico({ traza: viva ? 4 : 0, x: 40, y: 164, w: 346, h: 96, x0: 0, x1: 60, y0: 44, y1: 60, series: [{ pts: cada.map((p) => [p.t, p.f]), c: bien ? '#6ee7a0' : '#ff8a80', g: 2.8 }], marcasY: [[45, '45'], [50, '50'], [55, '55'], [60, '60']], marcasX: [[0, '0'], [20, '20'], [40, '40'], [60, '60 s']], bandas: [[49.75, 50.25, '#5fe08a']] });
  s += texto(40, 157, 'Frecuencia, Hz', { s: 11.5, c: GRIS }) + texto(386, 157, 'A los 5 s salen 10 kW', { s: 11.5, a: 'end', c: GRIS });
  if (viva) s += D.etiqueta(200, 299, loca ? 'La turbina se embaló' : bien ? `Volvió a 50 Hz en ${num(q.tarda, 0)} s` : q.cruces > 3 ? 'Oscila sin parar' : r.acc === 'dir' ? 'La frecuencia se escapó' : 'Demora demasiado', { f: bien ? D.BIEN : D.MAL, s: 12.5 });
  return { h: 314, cuerpo: s, alt: `Turbina, alternador y regulador de velocidad con acción ${r.acc === 'inv' ? 'inversa' : 'directa'}, ganancia ${num(r.kp)} y tiempo integral de ${num(r.ti)} segundos. Al salir 10 kilowatts la frecuencia llega a ${num(q.pico)} hertz y ${Number.isFinite(q.tarda) ? `se estabiliza en ${num(q.tarda, 0)} segundos` : 'no se estabiliza'}.` };
}
// Sincronismo. La aguja gira a la diferencia de frecuencias y el interruptor tarda en cerrar, así que se aprieta antes
export const RED9 = { V: 380, f: 50, cierra: 0.1 };
export function sincro9({ v, f, a }) {
  const df = Math.round((f - RED9.f) * 10) / 10; const dv = ((v - RED9.V) / RED9.V) * 100; const fi = df ? Number(a) + 360 * df * RED9.cierra : 40; // sin diferencia la aguja queda quieta donde estaba
  return { df, dv, fi, ok: Math.abs(dv) <= 10 && Math.abs(df) <= 0.5 && df !== 0 && Math.abs(fi) <= 10 };
}
const onda = (x, y, w, h, fase, c, amp = 1) => `<path d="${Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${(x + (i / 60) * w).toFixed(1)} ${(y - Math.sin((i / 60) * 4 * Math.PI + (fase * Math.PI) / 180) * h * amp).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2.6"/>`;
function dibSincro(r, { viva = false } = {}) {
  const e = sincro9(r); const cx = 96; const cy = 118; const R = 68; const pol = (g, d) => [cx + Math.sin((g * Math.PI) / 180) * d, cy - Math.cos((g * Math.PI) / 180) * d]; const golpe = viva && !e.ok;
  const arco = (g0, g1, d, c, w) => { const [x0, y0] = pol(g0, d); const [x1, y1] = pol(g1, d); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${d} ${d} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
  let s = D.fondoTecnico(322) + D.cuerpo(10, 14, 172, 212, { f: '#22303f', b: '#0f172a', g: 2, r: 10 }) + texto(96, 34, 'Sincronoscopio', { s: 12.5, a: 'middle', b: true, c: '#fff' }) + circ(cx, cy, R + 6, { f: '#f8fafc', b: '#0f172a', g: 2.4 }) + arco(-10, 10, R - 1, D.BIEN, 9);
  for (let g = 0; g < 360; g += 30) { const [x0, y0] = pol(g, R - 6); const [x1, y1] = pol(g, R + 2); s += linea(x0, y0, x1, y1, { c: '#334155', g: g ? 1.8 : 3.4 }); }
  s += texto(cx - 32, cy + 24, 'Lento', { s: 11, a: 'middle', c: e.df < 0 ? D.MAL : GRIS, b: e.df < 0 }) + texto(cx + 32, cy + 24, 'Rápido', { s: 11, a: 'middle', c: e.df > 0 ? '#0a58c2' : GRIS, b: e.df > 0 });
  const [px, py] = pol(Number(r.a), R + 6); s += circ(px, py, 7, { f: '#ff9f1c', b: '#7a4a00', g: 1.8 });
  const aguja = (c) => `<path d="M-5 8 L0 -56 L5 8 Z" fill="${c}" stroke="#0f172a" stroke-width="1.2"/>`; s += viva ? `<g transform="translate(${cx} ${cy}) rotate(${e.fi.toFixed(1)})">${aguja(golpe ? D.MAL : D.BIEN)}</g>` : e.df ? D.gira(cx, cy, Math.max(-20, Math.min(20, 1 / e.df)), aguja('#1f6fd1')) : `<g transform="translate(${cx} ${cy}) rotate(40)">${aguja('#1f6fd1')}</g>`;
  s += circ(cx, cy, 6, { f: '#0f172a', g: 1 }) + circ(26, 212, 5, { f: '#ff9f1c', b: '#7a4a00', g: 1.4 }) + texto(36, 216, viva ? `Cerró en ${num(e.fi, 0).replace('-', '−')}°` : 'Aprietas el botón aquí', { s: 11.5, c: '#fff' });
  // Medidores
  s += D.cuerpo(192, 14, 200, 92, { f: '#fff', b: '#475569', g: 1.8, r: 8 }) + texto(204, 52, 'Red', { s: 11.5, b: true, c: '#0a58c2' }) + texto(204, 88, 'Generador', { s: 11.5, b: true, c: '#a85a04' }) + D.pantalla(272, 32, 54, 28, num(RED9.V, 0), { s: 15 }) + D.pantalla(332, 32, 54, 28, '50,0', { s: 15 }) + D.pantalla(272, 68, 54, 28, num(r.v, 0), { s: 15, c: Math.abs(e.dv) > 10 ? '#ffb4a8' : '#9ff2b8' }) + D.pantalla(332, 68, 54, 28, r.f.toFixed(1).replace('.', ','), { s: 15, c: Math.abs(e.df) > 0.5 ? '#ffb4a8' : '#9ff2b8' }) + texto(299, 27, 'V', { s: 11.5, a: 'middle', c: GRIS }) + texto(359, 27, 'Hz', { s: 11.5, a: 'middle', c: GRIS });
  s += rect(192, 116, 200, 110, { f: '#0f1b2a', b: '#0b1520', g: 1.6, r: 6 }) + texto(202, 132, viva ? 'Las dos tensiones al cerrar' : 'Aprieta para verlas', { s: 11.5, c: '#cbd5e1' }) + linea(200, 182, 384, 182, { c: '#2b3d52', g: 1.2 }) + (viva ? onda(200, 182, 184, 34, 0, '#6fb7ff') + onda(200, 182, 184, 34, e.fi, '#ffb020', r.v / RED9.V) : '');
  // Interruptor y eje
  s += trazo('M30 262 H150 M210 262 H262', { c: viva ? '#0a58c2' : '#94a3b8', g: 5 }) + texto(34, 252, 'Red', { s: 11.5, b: true }) + circ(154, 262, 5, { f: '#fff', g: 2 }) + circ(206, 262, 5, { f: '#fff', g: 2 }) + (viva ? linea(159, 262, 201, 262, { c: '#0a58c2', g: 5 }) : linea(158, 259, 198, 238, { c: '#334155', g: 5 })) + texto(180, 284, 'Interruptor', { s: 11, a: 'middle', c: GRIS }) + rect(262, 240, 48, 44, { f: '#d99a00', b: '#6b4a00', g: 2, r: 5 }) + texto(286, 268, 'G', { s: 17, a: 'middle', b: true }) + (golpe ? trazo('M310 262 l8 -6 l6 12 l8 -12 l8 6', { c: D.MAL, g: 7 }) : rect(310, 258, 30, 8, { f: '#94a3b8', b: '#334155', g: 1.4, r: 1 })) + circ(362, 262, 22, { f: '#7fa7c9', b: '#1f3f5b', g: 2.4 }) + D.gira(362, 262, 1.4, aspas);
  if (golpe) s += D.chispa(180, 250, 1.4) + D.chispa(326, 244, 1);
  if (viva) s += D.etiqueta(108, 304, e.ok ? 'Entró sin que se notara' : !e.df ? 'La aguja nunca llegó' : 'Un golpe en el eje', { f: e.ok ? D.BIEN : D.MAL, s: 12 });
  return { h: 322, cuerpo: s, alt: `Sincronoscopio con medidores de la red, 380 volts y 50 hertz, y del generador, ${num(r.v, 0)} volts y ${num(r.f)} hertz.${viva ? ` El interruptor cerró con ${num(Math.abs(e.fi), 0)} grados de desfase.` : ` El botón se aprieta a los ${num(Math.abs(Number(r.a)), 0)} grados.`}` };
}
const REG9 = 'Si la central trabaja en red aislada o es una parte importante de su red, lleva un regulador que mantiene la frecuencia durante los cambios de potencia (RGR N°04/2020, 8.2).';
const SINC9 = 'La salida es compatible con la tensión, la forma de onda y la frecuencia de la red (RGR N°04/2020, 17.1). Analogía: esa instrucción no da valores para sincronizar. La de cogeneración fija como máximo 10° de desfase, 0,5 Hz y 10 % de la tensión (RGR N°05/2020, 18.4).';
const G9 = {
  id: 'g9', titulo: 'Una velocidad quieta', sub: 'Regulador PID y sincronismo', pieza: 'La casa de máquinas',
  orden: 'La turbina ya gira. A 1.000 vueltas por minuto entrega 50 hertz, ni más ni menos. Primero se prueba sola, con un banco de resistencias. Cuando su velocidad quede quieta, se conecta a la red del valle.',
  datos: [['Turbina', '100 kW, con volante de inercia'], ['Prueba', '80 kW de resistencias y a los 5 s salen 10 kW de golpe'], ['Se acepta', 'Volver a 50 Hz en 15 s, sin oscilar'], ['Interruptor', 'Cierra 0,1 s después de apretar el botón']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Sintoniza el regulador', pide: 'El regulador mide la velocidad y mueve la válvula del agua. Elige hacia dónde corrige y ajusta su ganancia y su tiempo integral.', boton: 'Sacar 10 kW', logro: 'Salió carga de golpe, la frecuencia subió un poco y volvió sola a 50 hertz.',
      controles: [{ id: 'acc', n: 'Acción del regulador', t: 'lista', ops: [['dir', 'Directa'], ['inv', 'Inversa']] }, { id: 'kp', n: 'Ganancia', min: 0.5, max: 8, paso: 0.5, u: '' }, { id: 'ti', n: 'Tiempo integral', min: 1, max: 20, paso: 1, u: 's' }],
      inicial: { acc: 'dir', kp: 6, ti: 2 }, dibujo: dibRegulador, solucion: { acc: 'inv', kp: 2.5, ti: 4 },
      pistas: ['Directa: si la velocidad sube, la salida sube y abre más agua. ¿Eso ayuda o empeora?', 'Si la curva sube y baja sin parar, el regulador corrige con demasiada fuerza. Baja la ganancia.', 'El agua de la tubería tarda más de un segundo en obedecer. Un tiempo integral muy corto se apura demasiado.'],
      revisar(r) {
        const q = regula9(r); const inv = r.acc === 'inv'; const oscila = q.cruces > 3;
        return [
          punto(inv, 'El regulador corrige hacia el lado correcto', q.pico > 57 ? `La velocidad subió y el regulador abrió más agua, que la hizo subir más. Llegó a ${num(q.pico, 0)} Hz y la turbina se embaló.` : 'La velocidad cambió y el regulador empujó hacia el mismo lado. La frecuencia se escapó y no volvió.', 'La velocidad de rotación obliga a un disparo inmediato (RGR N°04/2020, 11.6). Criterio: si la velocidad sube, el agua tiene que bajar. Eso es acción inversa.'),
          punto(inv ? !oscila : null, 'La frecuencia se queda quieta', 'La válvula abre y cierra sin descanso y la frecuencia sube y baja con ella. Las luces laten y la tubería recibe golpes.', `${REG9} Criterio: si oscila, baja la ganancia o alarga el tiempo integral.`),
          punto(inv && !oscila ? q.tarda <= 15 : null, 'Vuelve a 50 hertz a tiempo', Number.isFinite(q.tarda) ? `Demoró ${num(q.tarda, 0)} s en volver. Con cada cambio de carga la frecuencia queda corrida mucho rato.` : 'Pasó un minuto y la frecuencia todavía no vuelve a 50.', `${REG9} Criterio: si es lento, sube la ganancia o acorta el tiempo integral.`),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Conéctala a la red', pide: 'La aguja muestra cuánto se adelanta el generador a la red. Iguala las tensiones, deja la aguja girando despacio y elige cuándo apretar el botón.', boton: 'Apretar el botón', logro: 'El interruptor cerró con las dos tensiones una encima de la otra. El eje ni se enteró.',
      controles: [{ id: 'v', n: 'Tensión del generador', min: 320, max: 440, paso: 10, u: 'V' }, { id: 'f', n: 'Frecuencia del generador', min: 49, max: 51, paso: 0.1, u: 'Hz' }, { id: 'a', n: 'Aprietas el botón', t: 'lista', ops: [['-30', 'En las 11'], ['-15', 'Antes de las 12'], ['0', 'En las 12'], ['15', 'Después']] }],
      inicial: { v: 330, f: 50.8, a: '0' }, dibujo: dibSincro, solucion: { v: 380, f: 50.2, a: '-15' },
      pistas: ['La aguja gira a la diferencia entre las dos frecuencias. Con 0,2 hertz da una vuelta en 5 segundos.', 'El interruptor tarda 0,1 segundos en cerrar. En ese rato la aguja sigue avanzando.', 'Conviene entrar un poco más rápido que la red, así el generador entrega potencia desde el primer momento.'],
      revisar(r) {
        const e = sincro9(r);
        return [
          punto(Math.abs(e.dv) <= 10, 'Las dos tensiones son parecidas', `El generador tiene ${num(r.v, 0)} V y la red 380. Al cerrar corre una corriente enorme entre los dos, y no es potencia útil.`, SINC9),
          punto(Math.abs(e.df) <= 0.5, 'Las dos frecuencias son parecidas', `El generador va en ${num(r.f)} Hz. La aguja da casi una vuelta por segundo y el interruptor cierra donde caiga.`, SINC9),
          punto(e.df !== 0, 'La aguja pasa por las 12', 'Con las dos frecuencias iguales la aguja se quedó quieta a un lado y nunca llegó arriba.', 'Criterio: deja una diferencia chica, de 0,1 a 0,3 Hz, para que la aguja pase despacio.'),
          punto(e.df ? Math.abs(e.fi) <= 10 : null, 'Cerró con las dos en fase', `El interruptor cerró a ${num(Math.abs(e.fi), 0)}° ${e.fi < 0 ? 'antes' : 'después'} de las 12. La red agarró al alternador de golpe y el eje recibió el tirón.`, SINC9),
          punto(e.df < 0 ? false : !e.df || e.df > 0.5 ? null : true, 'El generador entró un poco más rápido', 'Entró más lento que la red. Por un momento la red lo empujó a él, como si fuera un motor.', 'Criterio: con la aguja girando hacia «rápido», el generador toma carga apenas entra.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Una central en red aislada, o que es parte importante de su red, lleva un regulador que mantiene la frecuencia durante los cambios de potencia (RGR N°04/2020, 8.2).', 'Criterio: si la medida sube y hay que bajar la salida, la acción es inversa. Al revés, el lazo se escapa.', 'Analogía: para cerrar, máximo 10° de desfase, 0,5 Hz y 10 % de tensión (RGR N°05/2020, 18.4, de cogeneración).', 'El tablero de la central muestra en su puerta las RPM, la presión del caudal y la frecuencia (RGR N°04/2020, 11.11).', 'Una central sin inversor lleva protección RI centralizada (RGR N°04/2020, 13.1), y si la red se cae se desconecta en 2 segundos como máximo (RGR N°04/2020, 11.15).'],
  enlaces: [['motor-velocidad', 'Velocidad según la frecuencia y los polos'], ['isa', 'Letras de los instrumentos (ISA 5.1)']],
};

// ============================== 10. Dos de tres ==============================
const X10 = { a: 66, b: 200, c: 334 };
const B10 = { ...Object.fromEntries(Object.entries(X10).flatMap(([k, x]) => [['14', -36], ['21', 4], ['24', 44]].map(([t, d]) => [`${k}${t}`, { x: x + d, y: 160, n: t, l: 'arriba', d: 'abajo', de: `Borne ${t} de K${k.toUpperCase()}` }]))), t1: { x: 200, y: 246, n: 'A1', l: 'der', d: 'arriba', de: 'Borne A1 del solenoide KT' } };
// malos: los transmisores que marcan presión baja. Su relé se suelta y abre los dos contactos. ¿Llegan los 24 V a KT?
export function voto10(cs, malos = []) {
  const red = redes(cs, ['a', 'b', 'c'].filter((k) => !malos.includes(k)).flatMap((k) => [['mas', `${k}14`], [`${k}21`, `${k}24`]]));
  return { kt: red.juntos('mas', 't1'), vivo: (b) => red.juntos('mas', b) };
}
const CASOS10 = [[], ['a'], ['b'], ['c'], ['a', 'b'], ['b', 'c'], ['a', 'c'], ['a', 'b', 'c']];
const bien10 = (cs, m) => voto10(cs, m).kt === (m.length < 2);
// Lo que se muestra: la falla que la persona provoca o, si no toca nada, el primer caso que sale mal
const caso10 = (cs, m) => { const toca = ['a', 'b', 'c'].filter((k) => m[k]); return toca.length ? toca : CASOS10.find((x) => !bien10(cs, x)) || []; };
const letras10 = (xs) => enLista(xs.map((k) => k.toUpperCase()));
function dibVoto(cs, { viva = false, mandos = {} } = {}) {
  const malos = viva ? caso10(cs, mandos) : []; const e = voto10(cs, malos); const anda = !viva || e.kt; const ok = !viva || bien10(cs, malos);
  let s = D.fondoTecnico(344) + trazo('M22 74 H302', { c: '#c62828', g: 5 }) + texto(392, 78, '+24 V', { s: 12, a: 'end', b: true, c: '#c62828' }) + trazo('M302 74 H346', { c: '#c62828', g: 5 });
  for (const [k, x] of Object.entries(X10)) {
    const baja = malos.includes(k); const K = k.toUpperCase(); const c = baja ? D.MAL : D.BIEN;
    s += D.cuerpo(x - 58, 6, 116, 42, { f: '#2f7fb8', b: '#12324f', g: 2, r: 9 }) + texto(x - 50, 24, 'PT', { s: 11.5, b: true, c: '#fff' }) + texto(x - 50, 39, `301${K}`, { s: 11.5, b: true, c: '#fff' }) + D.pantalla(x - 16, 12, 68, 30, baja ? '18' : '42', { u: 'bar', s: 15, c: baja ? '#ffb4a8' : '#9ff2b8' });
    s += D.cuerpo(x - 58, 88, 116, 84, { f: '#fff', b: '#475569', g: 1.8, r: 7 }) + texto(x + 24, 106, `K${K}`, { s: 13, a: 'middle', b: true }) + circ(x + 46, 101, 4.5, { f: baja ? '#cbd5e1' : '#5fe08a', g: 1 }) + trazo(`M${x} 66 V82`, { c: '#fff', g: 9 }) + trazo(`M${x} 48 V88`, { c: baja ? '#94a3b8' : '#1f6fd1', g: 3 }) + (baja ? '' : corre(`M${x} 48 V88`, '#fff7c2', 1.6, '2 14'));
    s += trazo(`M${x - 36} 74 V104`, { c: '#c62828', g: 4 }) + circ(x - 36, 104, 3.4, { f: '#fff', g: 1.6 }) + linea(x - 36, 107, x - (baja ? 48 : 36), baja ? 124 : 128, { c, g: 4 }) + circ(x - 36, 130, 3.4, { f: '#fff', g: 1.6 });
    s += trazo(`M${x + 4} 133 V126 M${x + 44} 133 V126`, { c: '#475569', g: 2.4 }) + circ(x + 4, 124, 3.4, { f: '#fff', g: 1.6 }) + circ(x + 44, 124, 3.4, { f: '#fff', g: 1.6 }) + linea(x + 7, 124, x + (baja ? 34 : 41), baja ? 112 : 124, { c, g: 4 });
  }
  // Solenoide, válvula de guardia y turbina
  s += trazo('M200 250 V264', { c: '#475569', g: 3 }) + D.cuerpo(164, 262, 72, 46, { f: viva && e.kt ? '#fff3c4' : '#fff', b: '#475569', g: 2, r: 6 }) + texto(200, 291, 'KT', { s: 15, a: 'middle', b: true }) + trazo('M200 308 V326 H240', { c: '#1b1b1b', g: 4 }) + texto(246, 331, '0 V', { s: 12, b: true }) + (viva && e.kt ? D.resplandor(200, 285, 30, { o: 0.35 }) : '');
  s += trazo('M276 286 H336', { c: '#4b5f70', g: 15 }) + trazo('M276 286 H336', { c: D.AGUA, g: 9 }) + (viva && anda ? corre('M276 286 H336', '#fff', 2.2, '6 10') : '') + mariposa7(304, 286, !viva || anda, '') + (viva && !ok && anda ? D.resplandor(356, 286, 34, { c: '#ff5a3c', o: 0.6 }) : '') + circ(356, 286, 21, { f: '#7fa7c9', b: '#1f3f5b', g: 2.4 }) + D.gira(356, 286, viva && anda ? 1.4 : 0, aspas);
  s += texto(334, 326, !viva ? 'Turbina' : anda ? 'Andando' : 'Detenida', { s: 12, a: 'middle', b: true, c: !viva ? TINTA : ok ? D.BIEN : D.MAL });
  if (viva) { const t = !malos.length ? 'Tres medidas normales' : `${letras10(malos)} ${malos.length > 1 ? 'piden' : 'pide'} parar`; s += D.etiqueta(82, 290, t, { f: '#12324f', s: 11.5 }) + D.etiqueta(82, 316, ok ? (anda ? 'Sigue andando' : 'Se detuvo') : anda ? 'Y no se detiene' : 'Se paró de más', { f: ok ? D.BIEN : D.MAL, s: 12 }); }
  else s += texto(12, 288, 'KT con 24 V mantiene', { s: 11.5, c: GRIS }) + texto(12, 304, 'abierta la válvula', { s: 11.5, c: GRIS });
  return { h: 344, cuerpo: s, alt: `Tres transmisores de presión de aceite, cada uno con su relé de dos contactos, y el solenoide KT que mantiene abierta la válvula de guardia. ${cs.length} cables puestos.${viva ? ` ${malos.length ? `Con presión baja en ${letras10(malos)}` : 'Con las tres presiones normales'} la turbina ${anda ? 'sigue andando' : 'se detiene'}.` : ''}` };
}
const TARJETAS10 = [
  { id: 'red', n: 'Sincronizar y conectar a la red' }, { id: 'gira', n: 'Dar las primeras vueltas, a baja velocidad' }, { id: 'prueba', n: 'Revisar aceite, refrigeración y dispositivos de seguridad' },
  { id: 'bota', n: 'Probar desconexiones, de 1/4 a plena carga' }, { id: 'llena', n: 'Llenar la tubería de a poco, por el bypass' }, { id: 'excita', n: 'Controlar las fases y poner la excitación' },
];
const NOMBRES10 = { prueba: 'la revisión', llena: 'el llenado', gira: 'el primer giro', excita: 'la excitación', red: 'la conexión a la red', bota: 'la prueba de desconexión' };
const REGLAS10 = [
  ['prueba', 'llena', 'Entró el agua, un sello empezó a botar y no hubo cómo cerrar. Nadie había probado los dispositivos de seguridad.', 'Antes de cargar el agua se verifican el aceite, la refrigeración, los órganos de cierre y los dispositivos de seguridad (RGR N°04/2020, 22.5).'],
  ['llena', 'gira', 'Abriste la turbina con la tubería a medio llenar. El aire atrapado salió de golpe por la máquina.', 'El llenado es lento, por bypass o con una válvula o compuerta abierta solo en parte (RGR N°04/2020, 22.7), y se impide que el grupo gire con el agua de las fugas (RGR N°04/2020, 22.8).'],
  ['gira', 'excita', 'Pediste tensión a una máquina que nunca había girado. Un cojinete apretado se descubrió a plena velocidad.', 'Las primeras vueltas van por debajo de la velocidad de sincronismo, atento a ruidos y temperaturas (RGR N°04/2020, 22.9). Solo si eso sale bien se sigue con lo eléctrico (RGR N°04/2020, 22.10).'],
  ['excita', 'red', 'Cerraste el interruptor con dos fases cambiadas. Las tensiones chocaron y saltó hasta la protección de la calle.', 'Primero se controla la conexión de las fases y se prueba la excitación, y después se acopla a la red (RGR N°04/2020, 22.10 a), b) y c)).'],
  ['red', 'bota', 'No puedes botar una carga que todavía no tienes.', 'Los ensayos de desconexión a 1/4, 1/2, 3/4 y carga máxima vienen después del acoplamiento a la red (RGR N°04/2020, 22.10 c) y d)).'],
];
const ICONO10 = {
  prueba: rect(-8, -5, 16, 14, { f: '#e0a100', b: '#6b4a00', g: 1.6, r: 2 }) + trazo('M-3 -5 V-10 H9 l5 5', { c: '#6b4a00', g: 2.4 }),
  llena: rect(-10, -9, 20, 18, { f: '#e6eef3', b: '#475569', g: 1.6, r: 2 }) + rect(-8, 0, 16, 7, { f: D.AGUA, b: 'none', g: 0, r: 0 }),
  gira: circ(0, 0, 10, { f: '#7fa7c9', b: '#1f3f5b', g: 1.8 }) + trazo('M-6 0 H6 M0 -6 V6', { c: '#fff', g: 2.6 }),
  excita: circ(0, 0, 10, { f: '#d99a00', b: '#6b4a00', g: 1.8 }) + texto(0, 5, 'G', { s: 13, a: 'middle', b: true }),
  red: trazo('M-10 4 H-4 M4 4 H10', { c: '#0a58c2', g: 3 }) + linea(-4, 4, 5, -5, { c: '#0a58c2', g: 3 }),
  bota: trazo('M2 -11 L-6 2 H1 L-2 11 L7 -3 H0 Z', { f: '#ffd23f', c: '#a85a04', g: 1.6 }),
};
function dibPartida(r, { viva = false } = {}) {
  const mal = viva ? ordenMal(r, REGLAS10) : []; const luz = viva && !mal.length; const malas = new Set(mal.flatMap(([a, b]) => [a, b]));
  let s = `<rect width="400" height="280" fill="${D.NOCHE}"/>` + nieve([[18, 92], [60, 80], [118, 96], [150, 76], [214, 84], [262, 78], [330, 90], [384, 80], [290, 104]]) + trazo('M0 190 L70 104 L128 160 L196 112 L280 176 L340 132 L400 172 V280 H0 Z', { f: '#24364f', c: 'none' }) + rect(0, 226, 400, 54, { f: '#c3d0db', b: 'none', g: 0, r: 0 });
  // Tubería y casa de máquinas
  s += trazo('M62 118 L48 196 H60', { c: '#5f7486', g: 9 }) + trazo('M62 118 L48 196 H60', { c: r.includes('llena') ? D.AGUA : '#94a3b8', g: 5 }) + rect(52, 180, 78, 50, { f: mal.length ? '#5b2a2a' : '#6d7c89', b: '#cbd5e1', g: 2, r: 2 }) + trazo('M46 181 L91 160 L136 181 Z', { f: '#5b6b7a', c: '#cbd5e1', g: 2 }) + circ(76, 208, 13, { f: '#7fa7c9', b: '#12324f', g: 2 }) + en(76, 208, 0.75, D.gira(0, 0, luz ? 1.4 : 0, aspas)) + rect(98, 196, 24, 24, { f: '#d99a00', b: '#6b4a00', g: 1.8, r: 3 }) + texto(110, 213, 'G', { s: 13, a: 'middle', b: true });
  // Línea y pueblo
  s += [172, 226].map((x) => trazo(`M${x} 230 V170 M${x - 13} 178 H${x + 13}`, { c: '#a07a4a', g: 4 })).join('') + ['M136 188 Q152 192 172 178', 'M172 178 Q199 192 226 178', 'M226 178 Q250 190 268 196'].map((d) => trazo(d, { c: luz ? '#ffd35c' : '#8aa0b5', g: 2.2 }) + (luz ? corre(d, '#fff', 1.4, '4 12') : '')).join('');
  s += [[262, 200, '#b5533c'], [300, 190, '#2f7fb8'], [340, 202, '#8f4b36'], [286, 222, '#1f6f60'], [326, 226, '#b45309'], [366, 222, '#5b6b7a']].map(([x, y, c]) => (luz ? D.resplandor(x + 14, y + 12, 24, { o: 0.55 }) : '') + rect(x, y, 28, 20, { f: luz ? '#f6ead2' : '#475569', b: '#1f2937', g: 1.4, r: 1 }) + trazo(`M${x - 3} ${y + 1} L${x + 14} ${y - 11} L${x + 31} ${y + 1} Z`, { f: c, c: '#1f2937', g: 1.4 }) + rect(x + 5, y + 6, 7, 8, { f: luz ? '#ffd35c' : '#1c2939', b: '#1f2937', g: 0.8, r: 0.5 }) + rect(x + 16, y + 6, 7, 8, { f: luz ? '#ffd35c' : '#1c2939', b: '#1f2937', g: 0.8, r: 0.5 })).join('');
  // Los pasos, en el orden elegido
  s += D.cuerpo(8, 8, 384, 56, { f: '#f8fafc', b: '#475569', g: 1.8, r: 10 });
  for (let i = 0; i < 6; i++) { const x = 40 + i * 64; const id = r[i]; s += circ(x, 36, 20, { f: id ? '#fff' : '#eef2f6', b: !id ? '#94a3b8' : viva ? (malas.has(id) ? D.MAL : D.BIEN) : '#0a58c2', g: 2.6, d: id ? '' : '4 4' }) + (id ? en(x, 36, 1.1, ICONO10[id]) : texto(x, 41, i + 1, { s: 14, a: 'middle', b: true, c: '#94a3b8' })) + (i < 5 ? trazo(`M${x + 24} 36 h13 m-5 -4 l5 4 l-5 4`, { c: '#94a3b8', g: 2 }) : ''); }
  if (viva) { const t = { prueba: 'Agua sin control', llena: 'Aire en la tubería', gira: 'Un cojinete apretado', excita: 'Fases cambiadas', red: 'Todavía no hay carga' }[mal[0]?.[0]]; s += (mal.length ? D.chispa(112, 178, 1.3) : '') + D.etiqueta(200, 270, t || 'El pueblo tiene luz', { f: t ? D.MAL : D.BIEN, s: 13 }); }
  return { h: 280, cuerpo: s, alt: `Casa de máquinas, línea y pueblo de noche, con ${r.length} de 6 pasos ordenados.${viva ? (luz ? ' La central entrega a la red y el pueblo está iluminado.' : ' La puesta en marcha se detuvo y el pueblo sigue a oscuras.') : ''}` };
}
const DOS10 = 'Criterio: con dos de tres, un transmisor malo no para la central ni la deja sin protección. La instrucción pide la protección, pero no dice con cuántos transmisores.';
const G10 = {
  id: 'g10', titulo: 'Dos de tres', sub: 'Disparo de la turbina y puesta en marcha', pieza: 'La línea y el pueblo con luz',
  orden: 'El aceite del regulador mueve la válvula del agua. Si pierde presión, la turbina queda sin control y hay que pararla. Tres transmisores vigilan esa presión, y para no detener la central por uno que falla, tienen que pedirlo dos.',
  datos: [['Presión del aceite', '42 bar. Bajo 30 pide parar'], ['Relés KA, KB y KC', 'Con presión normal tienen sus dos contactos cerrados'], ['Borne 11 de cada relé', 'Ya tiene los +24 V'], ['Solenoide KT', 'Con 24 V mantiene abierta la válvula de guardia. Sin ellos, la válvula se cierra sola']],
  etapas: [
    {
      tipo: 'cablear', titulo: 'Cablea el disparo', pide: 'Lleva los +24 V hasta KT por los contactos de los relés. Con uno que pida parar la turbina sigue. Con dos, se detiene.', boton: 'Probar todas las fallas', logro: 'Falla uno y la turbina sigue. Fallan dos y se detiene. Baja tú la presión en cada uno y míralo.',
      bornes: B10, hilos: ['P'], mandos: [{ id: 'a', n: 'A', t: 'Presión baja en A' }, { id: 'b', n: 'B', t: 'Presión baja en B' }, { id: 'c', n: 'C', t: 'Presión baja en C' }], dibujo: dibVoto,
      vivos: (cs, m) => { const pide = caso10(cs, m); return corrientes(cs, { mas: 24, cero: 0 }, [['t1', 'cero', 50]], ['a', 'b', 'c'].filter((k) => !pide.includes(k)).flatMap((k) => [['mas', `${k}14`], [`${k}21`, `${k}24`]])); },
      solucion: [['a14', 'b21'], ['b24', 't1'], ['b14', 'c21'], ['c24', 't1'], ['c14', 'a21'], ['a24', 't1']].map(([a, b]) => ({ a, b, k: 'P' })),
      pistas: ['Dos contactos en serie dejan pasar los 24 V solo si los dos están cerrados.', '¿Cuántas parejas distintas se arman con A, B y C? Cada pareja es un camino hasta KT.', 'El primer camino: del 14 de KA al 21 de KB, y del 24 de KB a KT.'],
      revisar(cs) {
        const uno = ['a', 'b', 'c'].filter((k) => !voto10(cs, [k]).kt); const dos = CASOS10.slice(4).filter((x) => voto10(cs, x).kt); const anda = voto10(cs).kt;
        return [
          punto(anda, 'Con las tres presiones normales, la turbina anda', 'Los tres marcan 42 bar y a KT no le llegan los 24 V. La válvula de guardia se cierra y la turbina no parte.', 'Criterio: KT trabaja con energía mientras todo está bien. Si se corta un cable, la turbina se detiene en vez de quedar sin protección.'),
          punto(anda ? !uno.length : null, 'Un transmisor malo no la detiene', `Falla solo ${letras10(uno.slice(0, 1))} y la turbina se para. Por un sensor de presión el valle se queda sin la central.`, DOS10),
          punto(anda ? !dos.length : null, 'Si dos piden parar, se detiene', `${letras10(dos[0] || [])} marcan 18 bar y la turbina sigue girando, sin aceite para mover la válvula del agua.`, 'La presión del aceite de regulación obliga a un disparo inmediato (RGR N°04/2020, 11.6).'),
        ];
      },
    },
    {
      tipo: 'ordenar', titulo: 'Pon en marcha la central', pide: 'Es de noche y todo está cableado. Ordena la puesta en marcha, desde la última revisión hasta la prueba a plena carga.', boton: 'Partir la central', logro: 'La central entrega sus 100 kW a la red y el pueblo pasa el invierno con luz.',
      tarjetas: TARJETAS10, dibujo: dibPartida, solucion: ['prueba', 'llena', 'gira', 'excita', 'red', 'bota'],
      pistas: ['Todo lo que se puede revisar sin agua se revisa antes de que entre el agua.', 'Primero lo mecánico, después lo eléctrico.', 'Para probar que la central bota carga, primero tiene que tenerla.'],
      revisar: revisaOrden(REGLAS10, NOMBRES10),
    },
  ],
  aprendiste: ['Desde 5 kW, la velocidad, la circulación del aceite de lubricación, la presión del aceite de regulación y la circulación del agua de refrigeración obligan a un disparo inmediato (RGR N°04/2020, 11.5 y 11.6).', DOS10, 'Criterio: un disparo que trabaja sin energía también actúa si se corta un cable.', 'Los circuitos de protección se prueban antes de que entre el agua (RGR N°04/2020, 22.5.11).', 'La puesta en marcha la hace el instalador autorizado que declara la instalación, con la distribuidora cuando corresponda (RGR N°04/2020, 22.1).'],
  enlaces: [['plc', 'Sistemas PLC'], ['conexion-nb', 'Conexión de la generación a la red'], ['grupo-electrogeno', 'Calcular un grupo electrógeno']],
};

export const GENERACION_2 = [G6, G7, G8, G9, G10];
