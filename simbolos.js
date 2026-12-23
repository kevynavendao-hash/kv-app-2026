// Símbolos dibujados en SVG para las guías de Automatización: instrumentos ISA 5.1 y líneas de P&ID,
// válvulas y componentes neumáticos e hidráulicos (ISO 1219), contactos ladder y conexión de sensores.
// Dibujos propios con currentColor, así se ven en tema claro y oscuro.

const svg = (w, h, body, label) => `<svg class="simb" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><style>.simb text{fill:currentColor;stroke:none;font:600 9px system-ui,sans-serif;text-anchor:middle}</style>${body}</svg>`;
const txt = (x, y, t, extra = '') => `<text x="${x}" y="${y}"${extra}>${t}</text>`;

// ---------- ISA 5.1 ----------
const burbuja = (cx = 30, cy = 22) => `<circle cx="${cx}" cy="${cy}" r="16"/>${txt(cx, cy - 2, 'TT')}${txt(cx, cy + 9, '101')}`;
export const ISA_SIMBOLOS = {
  campo: svg(60, 44, burbuja(), 'Círculo sin línea'),
  panel: svg(60, 44, `<circle cx="30" cy="22" r="16"/><line x1="14" y1="22" x2="46" y2="22"/>${txt(30, 18, 'TT')}${txt(30, 33, '101')}`, 'Círculo con línea horizontal'),
  local: svg(60, 44, `<circle cx="30" cy="22" r="16"/><line x1="14" y1="20" x2="46" y2="20"/><line x1="14" y1="24" x2="46" y2="24"/>${txt(30, 16, 'TI')}${txt(30, 34, '101')}`, 'Círculo con dos líneas horizontales'),
  oculto: svg(60, 44, `<circle cx="30" cy="22" r="16"/><line x1="14" y1="22" x2="46" y2="22" stroke-dasharray="3 3"/>${txt(30, 18, 'TT')}${txt(30, 33, '101')}`, 'Círculo con línea punteada'),
  dcs: svg(60, 44, `<rect x="12" y="4" width="36" height="36"/><circle cx="30" cy="22" r="16"/><line x1="14" y1="22" x2="46" y2="22"/>${txt(30, 18, 'TIC')}${txt(30, 33, '101')}`, 'Círculo dentro de un cuadrado'),
  computador: svg(60, 44, `<polygon points="12,22 21,6 39,6 48,22 39,38 21,38"/><line x1="12" y1="22" x2="48" y2="22"/>${txt(30, 18, 'TY')}${txt(30, 33, '101')}`, 'Hexágono'),
  sis: svg(60, 44, `<rect x="12" y="4" width="36" height="36"/><polygon points="30,4 48,22 30,40 12,22"/><line x1="12" y1="22" x2="48" y2="22"/>${txt(30, 19, 'LZ')}${txt(30, 32, '7')}`, 'Rombo dentro de un cuadrado'),
  electrica: svg(90, 20, '<line x1="4" y1="10" x2="86" y2="10" stroke-dasharray="6 4"/>', 'Línea punteada'),
  neumatica: svg(90, 20, '<line x1="4" y1="10" x2="86" y2="10"/><line x1="24" y1="16" x2="30" y2="4"/><line x1="29" y1="16" x2="35" y2="4"/><line x1="56" y1="16" x2="62" y2="4"/><line x1="61" y1="16" x2="67" y2="4"/>', 'Línea con rayas cruzadas'),
  software: svg(90, 20, '<line x1="4" y1="10" x2="86" y2="10"/><circle cx="22" cy="10" r="3" fill="currentColor"/><circle cx="45" cy="10" r="3" fill="currentColor"/><circle cx="68" cy="10" r="3" fill="currentColor"/>', 'Línea con círculos llenos'),
  interno: svg(90, 20, '<path d="M4 10 H18 M26 10 H41 M49 10 H64 M72 10 H86"/><circle cx="22" cy="10" r="4"/><circle cx="45" cy="10" r="4"/><circle cx="68" cy="10" r="4"/>', 'Línea con círculos vacíos'),
  proceso: svg(90, 20, '<line x1="4" y1="10" x2="86" y2="10" stroke-width="4"/>', 'Línea continua gruesa'),
  capilar: svg(90, 20, '<line x1="4" y1="10" x2="86" y2="10"/><line x1="22" y1="16" x2="28" y2="4"/><line x1="22" y1="4" x2="28" y2="16"/><line x1="56" y1="16" x2="62" y2="4"/><line x1="56" y1="4" x2="62" y2="16"/>', 'Línea con cruces'),
  valvula: svg(70, 44, '<polygon points="10,14 35,26 10,38"/><polygon points="60,14 35,26 60,38"/><line x1="35" y1="26" x2="35" y2="10"/><path d="M25 10 a10 8 0 0 1 20 0 z"/>', 'Válvula de control con actuador de diafragma'),
  falla: svg(70, 54, `<polygon points="10,14 35,26 10,38"/><polygon points="60,14 35,26 60,38"/><line x1="35" y1="26" x2="35" y2="10"/><path d="M25 10 a10 8 0 0 1 20 0 z"/>${txt(35, 50, 'FC')}`, 'Válvula de control con las letras FC'),
};

// ---------- Válvulas direccionales (ISO 1219) ----------
// Cada posición es un cuadro de 40 × 40. Los puertos van como x relativa dentro del cuadro.
// Elementos de una posición: ['f', xAbajo, xArriba] flujo hacia arriba, ['r', xArriba, xAbajo] flujo
// hacia abajo, ['ta', x] puerto de arriba bloqueado, ['tb', x] puerto de abajo bloqueado.
const B = 40; const Y0 = 14; const Y1 = Y0 + B;
const flecha = (x1, y1, x2, y2) => {
  const a = Math.atan2(y2 - y1, x2 - x1); const l = 6;
  const p = (s) => `${x2 - l * Math.cos(a + s)},${y2 - l * Math.sin(a + s)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><polygon points="${x2},${y2} ${p(0.45)} ${p(-0.45)}" fill="currentColor"/>`;
};
function posicion(x0, els) {
  return `<rect x="${x0}" y="${Y0}" width="${B}" height="${B}"/>${els.map((e) => {
    if (e[0] === 'f') return flecha(x0 + e[1], Y1 - 4, x0 + e[2], Y0 + 4);
    if (e[0] === 'r') return flecha(x0 + e[1], Y0 + 4, x0 + e[2], Y1 - 4);
    if (e[0] === 'ta') return `<line x1="${x0 + e[1]}" y1="${Y0}" x2="${x0 + e[1]}" y2="${Y0 + 9}"/><line x1="${x0 + e[1] - 5}" y1="${Y0 + 9}" x2="${x0 + e[1] + 5}" y2="${Y0 + 9}"/>`;
    return `<line x1="${x0 + e[1]}" y1="${Y1}" x2="${x0 + e[1]}" y2="${Y1 - 9}"/><line x1="${x0 + e[1] - 5}" y1="${Y1 - 9}" x2="${x0 + e[1] + 5}" y2="${Y1 - 9}"/>`;
  }).join('')}`;
}
// Accionamientos dibujados a la izquierda (x = borde) o a la derecha
const ACC = {
  muelle: (x, d) => `<polyline points="${x},34 ${x + 4 * d},26 ${x + 8 * d},42 ${x + 12 * d},26 ${x + 16 * d},42 ${x + 20 * d},34"/>`,
  solenoide: (x, d) => `<rect x="${d > 0 ? x : x - 14}" y="26" width="14" height="16"/><line x1="${d > 0 ? x : x - 14}" y1="42" x2="${d > 0 ? x + 14 : x}" y2="26"/>`,
  pulsador: (x, d) => `<line x1="${x}" y1="34" x2="${x + 10 * d}" y2="34"/><path d="M${x + 10 * d} 26 a4 8 0 0 ${d > 0 ? 1 : 0} 0 16"/>`,
  palanca: (x, d) => `<line x1="${x}" y1="34" x2="${x + 8 * d}" y2="34"/><line x1="${x + 8 * d}" y1="34" x2="${x + 18 * d}" y2="22"/><circle cx="${x + 18 * d}" cy="22" r="1.5" fill="currentColor"/>`,
  rodillo: (x, d) => `<line x1="${x}" y1="34" x2="${x + 10 * d}" y2="34"/><circle cx="${x + 15 * d}" cy="34" r="5"/>`,
  piloto: (x, d) => `<line x1="${x}" y1="34" x2="${x + 16 * d}" y2="34" stroke-dasharray="3 2"/><polygon points="${x + 2 * d},34 ${x + 8 * d},30 ${x + 8 * d},38" fill="currentColor"/>`,
};
function valvula({ posiciones, arriba = [], abajo = [], reposo, izq, der }) {
  const xi = 26; const n = posiciones.length; const W = xi * 2 + n * B;
  let body = posiciones.map((els, i) => posicion(xi + i * B, els)).join('');
  const xr = xi + reposo * B; // las conexiones se dibujan en la posición de reposo
  body += arriba.map(([x, t]) => `<line x1="${xr + x}" y1="${Y0}" x2="${xr + x}" y2="${Y0 - 8}"/>${txt(xr + x + 6, Y0 - 4, t)}`).join('');
  body += abajo.map(([x, t]) => `<line x1="${xr + x}" y1="${Y1}" x2="${xr + x}" y2="${Y1 + 8}"/>${txt(xr + x + 6, Y1 + 12, t)}`).join('');
  if (izq) body += ACC[izq](xi, -1);
  if (der) body += ACC[der](xi + n * B, 1);
  return svg(W, Y1 + 16, body, 'Válvula');
}
export const VALVULAS = {
  '2/2': valvula({ posiciones: [[['f', 20, 20]], [['ta', 20], ['tb', 20]]], arriba: [[20, '2']], abajo: [[20, '1']], reposo: 1, izq: 'pulsador', der: 'muelle' }),
  '3/2': valvula({ posiciones: [[['f', 10, 20], ['tb', 30]], [['r', 20, 30], ['tb', 10]]], arriba: [[20, '2']], abajo: [[10, '1'], [30, '3']], reposo: 1, izq: 'solenoide', der: 'muelle' }),
  '5/2': valvula({ posiciones: [[['f', 20, 12], ['r', 28, 34]], [['f', 20, 28], ['r', 12, 6]]], arriba: [[12, '4'], [28, '2']], abajo: [[6, '5'], [20, '1'], [34, '3']], reposo: 1, izq: 'solenoide', der: 'muelle' }),
  '5/3': valvula({ posiciones: [[['f', 20, 12], ['r', 28, 34]], [['ta', 12], ['ta', 28], ['tb', 6], ['tb', 20], ['tb', 34]], [['f', 20, 28], ['r', 12, 6]]], arriba: [[12, '4'], [28, '2']], abajo: [[6, '5'], [20, '1'], [34, '3']], reposo: 1, izq: 'solenoide', der: 'solenoide' }),
  '4/3': valvula({ posiciones: [[['f', 12, 12], ['r', 28, 28]], [['ta', 12], ['ta', 28], ['tb', 12], ['tb', 28]], [['f', 12, 28], ['r', 12, 28]]], arriba: [[12, 'A'], [28, 'B']], abajo: [[12, 'P'], [28, 'T']], reposo: 1, izq: 'solenoide', der: 'solenoide' }),
};

export const ACCIONAMIENTOS = Object.fromEntries(Object.keys(ACC).map((k) => [k, svg(50, 50, `<rect x="30" y="${Y0}" width="18" height="${B}" stroke-dasharray="2 2" opacity=".5"/>${ACC[k](30, -1)}`, k)]));

// ---------- Componentes ----------
export const COMPONENTES = {
  cilSimple: svg(110, 44, '<rect x="6" y="10" width="70" height="24"/><line x1="26" y1="10" x2="26" y2="34" stroke-width="3"/><line x1="26" y1="22" x2="104" y2="22" stroke-width="3"/><polyline points="30,22 36,14 42,30 48,14 54,30 60,14 66,30 72,22"/><line x1="12" y1="34" x2="12" y2="42"/>', 'Cilindro de simple efecto'),
  cilDoble: svg(110, 44, '<rect x="6" y="10" width="70" height="24"/><line x1="30" y1="10" x2="30" y2="34" stroke-width="3"/><line x1="30" y1="22" x2="104" y2="22" stroke-width="3"/><line x1="12" y1="34" x2="12" y2="42"/><line x1="68" y1="34" x2="68" y2="42"/>', 'Cilindro de doble efecto'),
  compresor: svg(50, 50, '<circle cx="25" cy="25" r="16"/><polygon points="25,9 19,19 31,19"/><line x1="25" y1="41" x2="25" y2="48"/><line x1="25" y1="2" x2="25" y2="9"/>', 'Compresor'),
  bomba: svg(50, 50, '<circle cx="25" cy="25" r="16"/><polygon points="25,9 19,19 31,19" fill="currentColor"/><line x1="25" y1="41" x2="25" y2="48"/><line x1="25" y1="2" x2="25" y2="9"/>', 'Bomba hidráulica'),
  motorHid: svg(50, 50, '<circle cx="25" cy="25" r="16"/><polygon points="25,19 19,9 31,9" fill="currentColor"/><line x1="25" y1="2" x2="25" y2="9"/><line x1="25" y1="41" x2="25" y2="48"/>', 'Motor hidráulico'),
  deposito: svg(50, 40, '<polyline points="8,10 8,32 42,32 42,10"/><line x1="25" y1="2" x2="25" y2="26"/>', 'Depósito o estanque'),
  escape: svg(50, 40, '<line x1="25" y1="4" x2="25" y2="20"/><polygon points="25,32 17,20 33,20"/>', 'Escape a la atmósfera'),
  antirretorno: svg(60, 44, '<line x1="4" y1="22" x2="56" y2="22"/><circle cx="26" cy="22" r="6" fill="var(--card)"/><polyline points="38,12 30,22 38,32"/>', 'Válvula antirretorno'),
  reguladorCaudal: svg(70, 50, '<line x1="4" y1="14" x2="66" y2="14"/><path d="M28 8 q7 6 14 0 M28 20 q7 -6 14 0"/><line x1="12" y1="14" x2="12" y2="38"/><line x1="58" y1="14" x2="58" y2="38"/><line x1="12" y1="38" x2="58" y2="38"/><circle cx="32" cy="38" r="5" fill="var(--card)"/><polyline points="42,30 36,38 42,46"/><line x1="26" y1="24" x2="44" y2="4"/><polygon points="44,4 37,7 41,11" fill="currentColor"/>', 'Regulador de caudal unidireccional'),
  limitadora: svg(70, 54, '<rect x="18" y="10" width="34" height="34"/><line x1="35" y1="2" x2="35" y2="10"/><line x1="35" y1="44" x2="35" y2="52"/>' + flecha(28, 40, 28, 14) + '<polyline points="52,27 56,21 60,33 64,21 66,27"/><line x1="35" y1="6" x2="10" y2="6" stroke-dasharray="3 2"/><line x1="10" y1="6" x2="10" y2="27" stroke-dasharray="3 2"/><line x1="10" y1="27" x2="18" y2="27" stroke-dasharray="3 2"/>', 'Válvula limitadora de presión'),
  filtro: svg(60, 50, '<polygon points="30,4 52,25 30,46 8,25"/><line x1="30" y1="4" x2="30" y2="46" stroke-dasharray="3 3"/><line x1="0" y1="25" x2="8" y2="25"/><line x1="52" y1="25" x2="60" y2="25"/>', 'Filtro'),
  regulador: svg(60, 54, '<rect x="14" y="10" width="32" height="32"/>' + flecha(24, 38, 36, 14) + '<line x1="30" y1="42" x2="30" y2="50" stroke-dasharray="3 2"/><polyline points="30,10 26,6 34,2 30,0"/><line x1="0" y1="26" x2="14" y2="26"/><line x1="46" y1="26" x2="60" y2="26"/>', 'Regulador de presión'),
  lubricador: svg(60, 50, '<polygon points="30,4 52,25 30,46 8,25"/><line x1="22" y1="16" x2="38" y2="16"/><path d="M30 20 q-5 8 0 12 q5 -4 0 -12"/><line x1="0" y1="25" x2="8" y2="25"/><line x1="52" y1="25" x2="60" y2="25"/>', 'Lubricador'),
  frl: svg(60, 50, '<rect x="10" y="8" width="40" height="34" stroke-dasharray="4 2"/><polygon points="30,12 44,25 30,38 16,25"/><line x1="30" y1="12" x2="30" y2="38" stroke-dasharray="2 2"/><line x1="0" y1="25" x2="10" y2="25"/><line x1="50" y1="25" x2="60" y2="25"/>', 'Unidad FRL simplificada'),
  manometro: svg(50, 50, '<circle cx="25" cy="22" r="14"/>' + flecha(15, 32, 34, 12) + '<line x1="25" y1="36" x2="25" y2="48"/>', 'Manómetro'),
  sensorMag: svg(110, 50, '<rect x="6" y="18" width="70" height="20"/><line x1="30" y1="18" x2="30" y2="38" stroke-width="3"/><line x1="30" y1="28" x2="104" y2="28" stroke-width="3"/><polygon points="58,4 66,12 58,20 50,12"/><line x1="58" y1="4" x2="58" y2="0"/>' + txt(70, 8, 'B1', ' style="text-anchor:start"'), 'Cilindro con sensor magnético'),
};

// ---------- Ladder ----------
const rung = (body) => svg(90, 40, `<line x1="2" y1="22" x2="30" y2="22"/><line x1="60" y1="22" x2="88" y2="22"/>${body}`, 'Elemento ladder');
export const LADDER = {
  na: rung('<line x1="30" y1="10" x2="30" y2="34"/><line x1="60" y1="10" x2="60" y2="34"/>'),
  nc: rung('<line x1="30" y1="10" x2="30" y2="34"/><line x1="60" y1="10" x2="60" y2="34"/><line x1="26" y1="34" x2="64" y2="10"/>'),
  bobina: rung('<path d="M38 10 q-8 12 0 24 M52 10 q8 12 0 24"/>'),
  set: rung(`<path d="M38 10 q-8 12 0 24 M52 10 q8 12 0 24"/>${txt(45, 26, 'S')}`),
  reset: rung(`<path d="M38 10 q-8 12 0 24 M52 10 q8 12 0 24"/>${txt(45, 26, 'R')}`),
  flanco: rung(`<line x1="30" y1="10" x2="30" y2="34"/><line x1="60" y1="10" x2="60" y2="34"/>${txt(45, 26, 'P')}`),
  negada: rung(`<path d="M38 10 q-8 12 0 24 M52 10 q8 12 0 24"/><line x1="40" y1="32" x2="50" y2="12"/>`),
};

// ---------- Sensores de 3 hilos al PLC ----------
function sensor(tipo) {
  const pnp = tipo === 'pnp'; const yc = pnp ? 114 : 16; // a qué barra va el común 1M
  return svg(260, 130, `
    <line x1="90" y1="16" x2="172" y2="16" stroke-width="2.4"/>${txt(131, 10, '+24 V')}
    <line x1="90" y1="114" x2="172" y2="114" stroke-width="2.4"/>${txt(131, 127, '0 V')}
    <rect x="8" y="36" width="62" height="60" rx="6"/>${txt(39, 62, tipo.toUpperCase())}${txt(39, 75, 'sensor')}
    <polyline points="70,46 100,46 100,16" stroke="#8d5524"/><circle cx="100" cy="16" r="2.5" fill="currentColor"/>${txt(84, 42, 'café')}
    <polyline points="70,86 110,86 110,114" stroke="#1e6fd9"/><circle cx="110" cy="114" r="2.5" fill="currentColor"/>${txt(86, 82, 'azul')}
    <line x1="70" y1="66" x2="196" y2="66" stroke="#888"/>${txt(84, 62, 'negro')}
    <rect x="186" y="36" width="66" height="64" rx="4"/>${txt(219, 50, 'PLC')}
    <circle cx="196" cy="66" r="3"/>${txt(222, 69, 'I0.0')}
    <circle cx="196" cy="88" r="3"/>${txt(222, 91, '1M')}
    <polyline points="193,88 160,88 160,${yc}"/><circle cx="160" cy="${yc}" r="2.5" fill="currentColor"/>`, `Sensor ${tipo.toUpperCase()} conectado al PLC`);
}
export const SENSORES = { pnp: sensor('pnp'), npn: sensor('npn') };
