// Dibujo de esquemas de comandos en SVG (funciona sin internet).
// Simbología según IEC 60617 simplificada y colores de conductores del RIC N°04, 5.32.
// Todo el dibujo es propio: los circuitos son los estándar de cualquier tablero de motores.

export const COLOR = {
  L1: '#1f5fbf', // azul
  L2: '#1b1b1b', // negro
  L3: '#c62828', // rojo
  N: '#ffffff', // blanco
  PE: '#2e9d3a', // verde (con franjas amarillas)
  mando: '#33414d',
};
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (x, y, t, { size = 11, anchor = 'start', weight = 400, fill = '#14202b', italic = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${italic ? ' font-style="italic"' : ''}>${esc(t)}</text>`;
const ln = (x1, y1, x2, y2, { c = COLOR.mando, w = 1.6, dash = '' } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="round"/>`;
// Simulador: color de los tramos con tensión (fase de mando) y relleno de las cargas energizadas
export const VIVO = '#e8590c';
const vivo = (on) => (on ? { c: VIVO, w: 2.8 } : {});
const punto = (x, y, on = false) => `<circle cx="${x}" cy="${y}" r="${on ? 3.4 : 2.8}" fill="${on ? VIVO : COLOR.mando}"/>`;

// Conductor con su color RIC. El neutro blanco y la tierra verde/amarilla llevan borde para verse en fondo claro.
function cable(fase, x1, y1, x2, y2, w = 2.6) {
  if (fase === 'N') return ln(x1, y1, x2, y2, { c: '#8a96a1', w: w + 1.6 }) + ln(x1, y1, x2, y2, { c: '#fff', w });
  if (fase === 'PE') return ln(x1, y1, x2, y2, { c: COLOR.PE, w: w + 0.4 }) + ln(x1, y1, x2, y2, { c: '#f2d100', w: w - 0.6, dash: '5 7' });
  return ln(x1, y1, x2, y2, { c: COLOR[fase] || COLOR.mando, w });
}

// ---------------- Circuito de mando (escalera vertical, IEC) ----------------
// Un circuito es una lista de ramas. Cada rama baja desde la fase de mando (arriba) al neutro (abajo).
// Un elemento: { t: 'na'|'nc'|'bobina'|'piloto'|'sirena', a: accionamiento, tag, pins, txt, color }
// Un paralelo: { par: [rama, rama, ...] }
const CW = 112; // ancho de columna
let FINM = 0; // borde derecho de los rótulos del mando
const anchoTxtM = (t, size) => String(t ?? '').length * size * 0.56;
const RH = 66; // alto de fila

const medida = (items) => items.reduce((m, it) => {
  if (it.par) {
    const r = it.par.map(medida);
    return { w: Math.max(m.w, r.reduce((a, b) => a + b.w, 0)), h: m.h + Math.max(...r.map((b) => b.h)) };
  }
  return { w: Math.max(m.w, 1), h: m.h + 1 };
}, { w: 1, h: 0 });

function glifoAccion(a, x, y) {
  // x, y: extremo izquierdo de la línea de accionamiento
  const c = COLOR.mando;
  switch (a) {
    case 'pulsador': return `<path d="M${x} ${y - 6} V${y + 6} M${x} ${y - 6} h-4 M${x} ${y + 6} h-4" stroke="${c}" stroke-width="1.5" fill="none"/>`;
    case 'emergencia': return `<path d="M${x} ${y - 9} A9 9 0 0 0 ${x} ${y + 9} Z" fill="#c62828" stroke="${c}" stroke-width="1.2"/>`;
    case 'selector': return `<path d="M${x} ${y - 6} V${y + 6} M${x} ${y - 6} l-5 -4" stroke="${c}" stroke-width="1.5" fill="none"/>`;
    case 'timer': return `<path d="M${x + 12} ${y - 7} A7 7 0 0 0 ${x + 12} ${y + 7}" stroke="${c}" stroke-width="1.5" fill="none"/>`;
    case 'termico': return `<rect x="${x - 14}" y="${y - 8}" width="14" height="16" fill="#fff" stroke="${c}" stroke-width="1.3"/><path d="M${x - 9} ${y - 8} v4 h5 v8 h-5 v4" stroke="${c}" stroke-width="1.4" fill="none"/>`;
    case 'guardamotor': return `<rect x="${x - 18}" y="${y - 8}" width="18" height="16" fill="#fff" stroke="${c}" stroke-width="1.3"/>${txt(x - 9, y + 4, 'I>', { size: 8.5, anchor: 'middle', weight: 700 })}`;
    case 'boya': return `<circle cx="${x - 5}" cy="${y}" r="5" fill="#fff" stroke="${c}" stroke-width="1.4"/>`;
    case 'final': return `<path d="M${x} ${y - 6} L${x - 8} ${y} L${x} ${y + 6} Z" fill="#fff" stroke="${c}" stroke-width="1.4"/>`;
    case 'presion': case 'temperatura': case 'flujo': case 'nivel': case 'asimetria': {
      const l = { presion: 'P', temperatura: 'θ', flujo: 'Q', nivel: 'L', asimetria: '3~' }[a];
      return `<rect x="${x - 15}" y="${y - 7}" width="15" height="14" rx="2" fill="#fff" stroke="${c}" stroke-width="1.3"/>${txt(x - 7.5, y + 4, l, { size: l.length > 1 ? 8 : 10, anchor: 'middle', weight: 700 })}`;
    }
    default: return '';
  }
}

function contacto(x, y, el, vv) {
  // x: eje de la rama, y: inicio de la celda. Contacto entre y+16 y y+50.
  // vv (solo en el simulador): { vin, vout, cerrado, act } dibuja el estado real y la tensión.
  const cy = y + RH / 2;
  const top = cy - 11;
  const bot = cy + 11;
  let s = ln(x, y, x, top, vivo(vv?.vin)) + ln(x, bot, x, y + RH, vivo(vv?.vout));
  if (!vv) {
    if (el.t === 'nc') s += ln(x, top, x - 10, top) + ln(x, bot, x - 13, top - 4, { w: 1.8 });
    else s += ln(x, bot, x - 11, top - 2, { w: 1.8 });
  } else {
    const pal = { w: 2.2, ...(vv.cerrado && vv.vin ? { c: VIVO } : {}) };
    if (el.t === 'nc') s += ln(x, top, x - 10, top, vivo(vv.vin)) + (vv.cerrado ? ln(x, bot, x - 13, top - 4, pal) : ln(x, bot, x - 15, top + 7, pal));
    else s += vv.cerrado ? ln(x, bot, x - 1, top - 1, pal) : ln(x, bot, x - 11, top - 2, pal);
  }
  // El 97-98 del guardamotor señala su disparo: se dibuja unido a su disparador (I>)
  const acc = el.a === 'aux' && /^Q/.test(el.tag ?? '') && el.pins === '97-98' ? 'guardamotor' : el.a;
  if (acc && acc !== 'aux') {
    s += ln(x - 6, cy, x - 24, cy, { dash: '3 3', w: 1.2, ...(vv?.act ? { c: VIVO } : {}) });
    s += glifoAccion(acc, x - 24, cy);
  }
  const g = rotulos(x, y, el, vv?.act);
  if (!vv) return s + g;
  // Los pulsadores, la emergencia y los sensores se pueden tocar en el dibujo
  const tocable = ['pulsador', 'emergencia', 'boya', 'presion', 'temperatura', 'flujo', 'final', 'selector'].includes(el.a);
  return tocable ? `<g class="sim-toca" data-tag="${esc(el.tag)}" data-a="${el.a}"><rect x="${x - 40}" y="${y + 4}" width="${CW - 6}" height="${RH - 8}" fill="transparent"/>${s}${g}</g>` : s + g;
}

function rotulos(x, y, el, act = false) {
  const cy = y + RH / 2;
  let s = '';
  if (el.pins) {
    const [p1, p2] = String(el.pins).split('-');
    s += txt(x + 5, y + 18, p1, { size: 9, fill: '#5b6875' }) + txt(x + 5, y + RH - 10, p2 ?? '', { size: 9, fill: '#5b6875' });
  }
  FINM = Math.max(FINM, x + 21 + Math.max(anchoTxtM(el.tag, 12), anchoTxtM(el.txt, 9.5)));
  if (el.tag) s += txt(x + 21, cy - 1, el.tag, { size: 12, weight: 700, ...(act ? { fill: VIVO } : {}) });
  if (el.txt) s += txt(x + 21, cy + 12, el.txt, { size: 9.5, fill: '#5b6875' });
  return s;
}

function bobina(x, y, el, vv) {
  const cy = y + RH / 2;
  const on = !!vv?.on;
  const borde = on ? VIVO : COLOR.mando;
  let s = ln(x, y, x, cy - 10, vivo(vv?.vin)) + ln(x, cy + 10, x, y + RH);
  s += `<rect x="${x - 14}" y="${cy - 10}" width="28" height="20" fill="${on ? '#ffd8a8' : '#fff'}" stroke="${borde}" stroke-width="${on ? 2.4 : 1.8}"/>`;
  if (el.a === 'timer') {
    // En el simulador la caja del temporizador se va llenando mientras cuenta
    const f = vv?.avance ?? 0;
    s += `<rect x="${x - 26}" y="${cy - 10}" width="12" height="20" fill="#fff" stroke="${borde}" stroke-width="1.5"/>`;
    if (f > 0) s += `<rect x="${x - 26}" y="${cy + 10 - 20 * f}" width="12" height="${20 * f}" fill="${f >= 1 ? VIVO : '#ffc078'}"/>`;
    s += `<path d="M${x - 26} ${cy + 10} L${x - 14} ${cy - 10} M${x - 26} ${cy - 10} L${x - 14} ${cy + 10}" stroke="${COLOR.mando}" stroke-width="1.2"/>`;
  }
  return s + rotulos(x + 6, y, { ...el, pins: el.pins ?? 'A1-A2' }, on);
}

function piloto(x, y, el, vv) {
  const cy = y + RH / 2;
  const encendido = { verde: '#2fbf4a', rojo: '#e03131', ambar: '#ffb300', blanco: '#fff8d6' }[el.color] || '#fff';
  const fill = vv ? (vv.on ? encendido : '#e9edf1') : ({ verde: '#9be0a8', rojo: '#f4a3a3', ambar: '#ffd27a', blanco: '#ffffff' }[el.color] || '#fff');
  const halo = vv?.on ? `<circle cx="${x}" cy="${cy}" r="16" fill="${encendido}" opacity=".35"/>` : '';
  return ln(x, y, x, cy - 10, vivo(vv?.vin)) + ln(x, cy + 10, x, y + RH) + halo
    + `<circle cx="${x}" cy="${cy}" r="10" fill="${fill}" stroke="${COLOR.mando}" stroke-width="1.6"/>`
    + `<path d="M${x - 7} ${cy - 7} L${x + 7} ${cy + 7} M${x + 7} ${cy - 7} L${x - 7} ${cy + 7}" stroke="${COLOR.mando}" stroke-width="1.3"/>`
    + rotulos(x + 4, y, { ...el, pins: el.pins ?? 'X1-X2' }, vv?.on);
}

function sirena(x, y, el, vv) {
  const cy = y + RH / 2;
  return ln(x, y, x, cy - 10, vivo(vv?.vin)) + ln(x, cy + 10, x, y + RH)
    + `<path d="M${x - 9} ${cy - 10} H${x + 9} L${x + 14} ${cy + 10} H${x - 14} Z" fill="${vv?.on ? '#ffb300' : '#fff'}" stroke="${vv?.on ? VIVO : COLOR.mando}" stroke-width="1.6"/>`
    + (vv?.on ? `<path d="M${x + 18} ${cy - 8} q6 8 0 16 M${x + 23} ${cy - 12} q9 12 0 24" stroke="${VIVO}" stroke-width="1.6" fill="none"/>` : '')
    + rotulos(x + 6, y, el, vv?.on);
}

// sim: { cerrado(el), actuado(el), on(tag), avance(tag) } solo en el simulador; d: tensión del elemento
function elemento(x, y, el, sim, d) {
  const vv = sim ? { vin: d?.vin, vout: d?.vout } : null;
  if (vv && (el.t === 'bobina' || el.t === 'piloto' || el.t === 'sirena')) { vv.on = sim.on(el.tag); vv.avance = sim.avance?.(el.tag); }
  else if (vv) { vv.cerrado = sim.cerrado(el); vv.act = sim.actuado(el); }
  if (el.t === 'bobina') return bobina(x, y, el, vv);
  if (el.t === 'piloto') return piloto(x, y, el, vv);
  if (el.t === 'sirena') return sirena(x, y, el, vv);
  return contacto(x, y, el, vv);
}

// Dibuja una serie de elementos desde (x0, y) ocupando columnas desde x0. Devuelve svg y la y final.
// sim y det (tensión de cada elemento, de simulador-mando.js) solo en el simulador.
function serie(items, x0, y, yFin, alFinal, sim, det) {
  let s = '';
  const x = x0 + CW / 2 - 18;
  items.forEach((it, i) => {
    const ultimo = i === items.length - 1;
    const d = det?.det[i];
    if (it.par) {
      const ramas = it.par.map(medida);
      const h = Math.max(...ramas.map((r) => r.h));
      let xr = x0;
      const ejes = [];
      it.par.forEach((rama, j) => {
        const ex = xr + CW / 2 - 18;
        ejes.push(ex);
        const dr = d?.ramas?.[j];
        const r = serie(rama, xr, y, yFin, alFinal && ultimo, sim, dr);
        s += r.svg;
        // completa la rama corta hasta el fin del paralelo (o hasta el neutro si es lo último)
        const hasta = alFinal && ultimo ? yFin : y + h * RH;
        if (r.y < hasta) s += ln(ex, r.y, ex, hasta, vivo(!(alFinal && ultimo) && dr?.v.at(-1)));
        xr += ramas[j].w * CW;
      });
      s += ln(ejes[0], y, ejes.at(-1), y, vivo(d?.vin)) + ejes.slice(1).map((e) => punto(e, y, d?.vin)).join('') + punto(ejes[0], y, d?.vin);
      if (!(alFinal && ultimo)) s += ln(ejes[0], y + h * RH, ejes.at(-1), y + h * RH, vivo(d?.vout)) + punto(ejes[0], y + h * RH, d?.vout);
      y += h * RH;
    } else {
      s += elemento(x, y, it, sim, d);
      y += RH;
    }
  });
  return { svg: s, y };
}

// sim (opcional): dibuja el estado del simulador. { luz, ramas: tensión por rama, cerrado, actuado, on, avance }
export function svgMando(circuito, { titulo = 'Circuito de mando', tension = '220 V 50 Hz', sim = null } = {}) {
  const tam = circuito.map(medida);
  FINM = 0;
  let W = Math.max(2, tam.reduce((a, b) => a + b.w, 0)) * CW + 40;
  const filas = Math.max(...tam.map((t) => t.h));
  const yTop = 52;
  const yBot = yTop + filas * RH + 14;
  const H = yBot + 34;
  let s = '';
  let x0 = 30;
  circuito.forEach((rama, i) => {
    const r = serie(rama, x0, yTop, yBot, true, sim, sim?.ramas?.[i]);
    const ex = x0 + CW / 2 - 18;
    s += r.svg;
    if (r.y < yBot) s += ln(ex, r.y, ex, yBot);
    s += punto(ex, yTop, sim?.luz) + punto(ex, yBot);
    x0 += tam[i].w * CW;
  });
  // ancho final: que ningún rótulo de la última rama quede cortado
  W = Math.ceil(Math.max(W, FINM + 12, anchoTxtM(titulo, 13) + anchoTxtM(`L1 – N · ${tension} · desde F0`, 10.5) + 40));
  const rail = (y, f) => (sim && f === 'L1' && !sim.luz ? ln(12, y, W - 12, y, { c: '#b9c2ca', w: 3 }) : cable(f, 12, y, W - 12, y, 3));
  return `<svg class="esq fza" viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:${Math.round(W * 1.5)}px;min-width:${Math.round(W * 0.68)}px" role="img" aria-label="${esc(titulo)}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">
    <rect width="${W}" height="${H}" fill="#fff"/>
    ${txt(12, 18, titulo, { size: 13, weight: 700 })}${txt(W - 12, 18, `L1 – N · ${tension} · desde F0`, { size: 10.5, anchor: 'end', fill: '#5b6875' })}
    ${rail(yTop, 'L1')}${txt(14, yTop - 7, 'L1 (azul)', { size: 10, weight: 700, fill: COLOR.L1 })}
    ${rail(yBot, 'N')}${txt(14, yBot + 18, 'N (blanco)', { size: 10, weight: 700, fill: '#5b6875' })}
    ${s}</svg>`;
}

// ---------------- Circuito de fuerza ----------------
// Simbología IEC 60617 dibujada aquí mismo: cada contacto lleva la numeración de sus bornes (1-3-5 arriba,
// 2-4-6 abajo), el enlace mecánico va en línea de trazos, el guardamotor y el relé térmico llevan sus
// disparadores en caja, el motor muestra sus bornes (U1 V1 W1 / U2 V2 W2 y PE) y cada derivación lleva su punto de unión.
const POLO_H = 64;
const GRIS = '#5b6875';
let FIN = 0; // borde derecho de los rótulos, para que el dibujo nunca los corte
const anchoTxt = (t, size) => String(t ?? '').length * size * 0.56;

const nBorne = (x, y, t) => txt(x + 5, y, t, { size: 8.5, fill: GRIS });
const borneMotor = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.4"/>`;
// Bimetal del relé térmico: el conductor hace un escalón dentro de la caja
const bimetal = (x, y, h, fase) => `<path d="M${x} ${y} v${h * 0.25} h7 v${h * 0.5} h-7 v${h * 0.25}" stroke="${fase === 'N' ? '#8a96a1' : COLOR[fase] || COLOR.mando}" stroke-width="2.4" fill="none" stroke-linejoin="miter"/>`;

// Numeración de bornes por polo: 1-2, 3-4, 5-6 y N-N para el neutro
const numeros = (fases) => fases.map((f, i) => (f === 'N' ? ['N', 'N'] : [String(2 * i + 1), String(2 * i + 2)]));

function polo(tipo, x, y, fase, n) {
  const cy = y + POLO_H / 2;
  const top = cy - 12;
  const bot = cy + 12;
  let s = cable(fase, x, y, x, top) + cable(fase, x, bot, x, y + POLO_H);
  if (tipo === 'termico') {
    s = cable(fase, x, y, x, cy - 13) + cable(fase, x, cy + 13, x, y + POLO_H) + bimetal(x, cy - 13, 26, fase);
  } else {
    s += ln(x, bot, x - 12, top - 2, { w: 2, c: COLOR.mando });
    // × = función de interruptor automático; semicírculo = función de contactor (IEC 60617-07-01)
    if (tipo === 'automatico' || tipo === 'guardamotor') s += `<path d="M${x - 4} ${top - 4} l8 8 M${x + 4} ${top - 4} l-8 8" stroke="${COLOR.mando}" stroke-width="1.6"/>`;
    if (tipo === 'contactor') s += `<path d="M${x - 5} ${top} A5 5 0 0 0 ${x + 5} ${top}" stroke="${COLOR.mando}" stroke-width="1.6" fill="none"/>`;
  }
  if (n) s += nBorne(x, y + 12, n[0]) + nBorne(x, y + POLO_H - 4, n[1]);
  return s;
}

// Mando manual (palanca o perilla) al extremo del enlace mecánico
const mandoManual = (x, y) => ln(x, y - 8, x, y + 8, { w: 1.8 }) + ln(x, y - 8, x + 5, y - 8, { w: 1.8 });

// Caja de disparadores del guardamotor: térmico (bimetal) arriba y magnético (I>) abajo, uno por polo
function cajaDisparo(xs, fases, y, { termico = true } = {}) {
  const fila = 22;
  const filas = termico ? 2 : 1;
  const x0 = xs[0] - 14; const x1 = xs.at(-1) + 16;
  let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${fila * filas}" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.4"/>`;
  if (termico) s += ln(x0, y + fila, x1, y + fila, { w: 1 });
  xs.forEach((x, i) => {
    let yy = y;
    if (termico) { s += bimetal(x, yy, fila, fases[i]); yy += fila; }
    s += cable(fases[i], x, yy, x, yy + fila, 2.4) + txt(x + 4, yy + 15, 'I>', { size: 8.5, weight: 700 });
  });
  return { svg: s, h: fila * filas };
}

export const NOMBRE_BLOQUE = {
  automatico: 'Automático', diferencial: 'Diferencial', guardamotor: 'Guardamotor', contactor: 'Contactor', termico: 'Relé térmico',
};

const altoBloque = (b) => (b.tipo === 'guardamotor' ? POLO_H + (b.magnetico ? 22 : 44) + 14 : POLO_H);

function rotulo(xr, cy, tag, desc) {
  FIN = Math.max(FIN, xr + Math.max(anchoTxt(tag, 12), anchoTxt(desc, 9.5)));
  return txt(xr, cy - 2, tag, { size: 12, weight: 700 }) + (desc ? txt(xr, cy + 11, desc, { size: 9.5, fill: GRIS }) : '');
}

// Un bloque de protección o maniobra sobre varios polos, con bornes numerados, enlace mecánico y rótulo.
// Devuelve el svg; su alto es altoBloque(b).
function bloque(b, xs, fases, y, xLbl) {
  const n = numeros(fases);
  const cy = y + POLO_H / 2;
  const xa = xs[0] - 28; // inicio del enlace hacia la izquierda
  let s = '';
  if (b.tipo === 'termico') {
    // Relé térmico: caja con un bimetal por polo; el enlace sale a su contacto 95-96 del mando
    s += xs.map((x, i) => polo('termico', x, y, fases[i], n[i])).join('');
    s += `<rect x="${xs[0] - 14}" y="${cy - 13}" width="${xs.at(-1) - xs[0] + 30}" height="26" fill="none" stroke="${COLOR.mando}" stroke-width="1.4"/>`;
    s += ln(xs[0] - 14, cy, xa - 8, cy, { dash: '4 3', w: 1.2 }) + txt(xa - 10, cy + 3, '95-96', { size: 8, anchor: 'end', fill: GRIS });
  } else {
    s += xs.map((x, i) => polo(b.tipo, x, y, fases[i], b.tipo === 'guardamotor' ? [n[i][0], ''] : n[i])).join('');
    const xf = xs.at(-1) - 6;
    if (b.tipo === 'contactor') {
      s += ln(xs[0] - 6, cy, xf, cy, { dash: '4 3', w: 1.2 });
    } else if (b.tipo === 'guardamotor') {
      // Contactos con mando manual arriba, caja de disparadores abajo y enlace en L entre ambos
      const yc = y + POLO_H + 6;
      s += ln(xa, cy, xf, cy, { dash: '4 3', w: 1.2 }) + mandoManual(xa - 6, cy) + ln(xa - 6, cy, xa, cy, { w: 1.8 });
      const caja = cajaDisparo(xs, fases, yc, { termico: !b.magnetico });
      // el conductor sigue de la salida del contacto a la caja y de la caja hacia abajo
      s += xs.map((x, i) => cable(fases[i], x, y + POLO_H, x, yc)).join('');
      s += caja.svg + ln(xa, cy, xa, yc + caja.h / 2, { dash: '4 3', w: 1.2 }) + ln(xa, yc + caja.h / 2, xs[0] - 14, yc + caja.h / 2, { dash: '4 3', w: 1.2 });
      const yf = yc + caja.h;
      s += xs.map((x, i) => cable(fases[i], x, yf, x, y + altoBloque(b))).join('');
      // los números de salida van bajo la caja
      s += xs.map((x, i) => nBorne(x, yf + 11, n[i][1])).join('');
    } else {
      s += ln(xa, cy, xf, cy, { dash: '4 3', w: 1.2 });
      const lbl = b.tipo === 'diferencial' ? 'IΔ' : 'I>';
      s += `<rect x="${xa - 22}" y="${cy - 9}" width="22" height="18" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.3"/>${txt(xa - 11, cy + 4, lbl, { size: 9, anchor: 'middle', weight: 700 })}`;
      if (b.tipo === 'diferencial') s += `<ellipse cx="${(xs[0] + xs.at(-1)) / 2}" cy="${y + POLO_H - 15}" rx="${(xs.at(-1) - xs[0]) / 2 + 14}" ry="4" fill="none" stroke="${COLOR.mando}" stroke-width="1.4"/>`;
    }
  }
  const xr = xLbl ?? xs.at(-1) + 18;
  const yl = b.tipo === 'guardamotor' ? y + altoBloque(b) / 2 : cy;
  return s + rotulo(xr, yl, b.tag, b.txt || NOMBRE_BLOQUE[b.tipo]);
}

// Motor con sus bornes (IEC 60034-8) y borne PE abajo. Los conductores llegan por arriba.
function motor(xs, fases, y, { trif = true, tag = 'M1', bornes, xTag, xPE } = {}) {
  const cx = (xs[0] + xs.at(-1)) / 2;
  const yb = y + 18; // fila de bornes
  const cy = yb + 40;
  const r = 24;
  const b = bornes || (trif ? ['U1', 'V1', 'W1'] : ['U1', 'U2']);
  let s = xs.map((x, i) => {
    const dx = (x - cx) * 0.55;
    const px = cx + dx; const py = cy - Math.sqrt(r * r - dx * dx);
    return cable(fases[i], x, y, x, yb) + ln(x, yb, px, py, { c: COLOR.mando, w: 1.4 }) + borneMotor(x, yb) + txt(x + 6, yb - 3, b[i] || '', { size: 8.5, fill: GRIS, weight: 600 });
  }).join('');
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${COLOR.mando}" stroke-width="2"/>`;
  s += txt(cx, cy - 1, 'M', { size: 15, anchor: 'middle', weight: 700 }) + txt(cx, cy + 14, trif ? '3~' : '1~', { size: 11, anchor: 'middle' });
  const yPE = cy + r + 14;
  s += ln(cx, cy + r, cx, yPE, { c: COLOR.mando, w: 1.4 }) + borneMotor(cx, yPE) + txt(cx - 6, yPE + 3, 'PE', { size: 8.5, anchor: 'end', fill: GRIS, weight: 600 });
  if (xPE != null) s += cable('PE', xPE, y - 1, xPE, yPE) + cable('PE', xPE, yPE, cx + 3.2, yPE);
  s += rotulo(xTag ?? xs.at(-1) + 18, cy + 4, tag, '');
  return { svg: s, base: yPE + 4, cx, cy };
}

function cabecera(fases, xs) {
  return fases.map((f, i) => txt(xs[i], 40, f, { size: 11, anchor: 'middle', weight: 700, fill: f === 'N' ? GRIS : COLOR[f] })).join('');
}

// Salida al mando: F0 de 2 polos desde L1 y N, con puntos de unión en la derivación
function salidaMando(xL1, xN, y, xLbl) {
  FIN = Math.max(FIN, xLbl + 4 + anchoTxt('→ F0 (2P) al mando', 9.5));
  return ln(xL1, y, xLbl, y, { c: COLOR.L1, w: 1.6 }) + ln(xN, y + 8, xLbl, y + 8, { c: '#8a96a1', w: 1.6 })
    + ln(xN, y, xN, y + 8, { c: '#8a96a1', w: 1.6 }) + punto(xL1, y) + punto(xN, y)
    + txt(xLbl + 4, y + 6, '→ F0 (2P) al mando', { size: 9.5, fill: GRIS });
}

// tipo: 'dir3' | 'dir1' | 'inv' | 'yd' | 'dos'
export function svgFuerza(tipo, { titulo = 'Circuito de fuerza' } = {}) {
  FIN = 0;
  if (tipo === 'inv') return fuerzaInversion(titulo);
  if (tipo === 'yd') return fuerzaEstrellaTriangulo(titulo);
  if (tipo === 'dos') return fuerzaDosMotores(titulo);
  const trif = tipo !== 'dir1';
  const fasesAct = trif ? ['L1', 'L2', 'L3'] : ['L1', 'N'];
  const xs = trif ? [70, 106, 142] : [70, 106];
  const xN = trif ? 178 : 106;
  const xPE = trif ? 214 : 142;
  const xL = xPE + 18;
  let y = 48;
  let s = cabecera(trif ? ['L1', 'L2', 'L3', 'N', 'PE'] : ['L1', 'N', 'PE'], trif ? [...xs, xN, xPE] : [...xs, xPE]);
  // Antes del diferencial el neutro solo baja hasta él
  if (trif) s += cable('N', xN, y, xN, y + POLO_H);
  s += bloque({ tipo: 'automatico', tag: 'Q1', txt: `Automático ${trif ? '3P' : '2P'} curva D` }, xs, fasesAct, y, xL); y += POLO_H;
  const polD = trif ? [...xs, xN] : xs;
  s += bloque({ tipo: 'diferencial', tag: 'F1', txt: `Diferencial ${trif ? '4P' : '2P'}` }, polD, trif ? [...fasesAct, 'N'] : fasesAct, y, xL); y += POLO_H;
  if (trif) s += cable('N', xN, y, xN, y + 18);
  s += xs.map((x, i) => cable(fasesAct[i], x, y, x, y + 28)).join('');
  s += salidaMando(xs[0], xN, y + 10, xL);
  y += 28;
  const gm = { tipo: 'guardamotor', tag: 'Q2', txt: 'Guardamotor (aux. 13-14)' };
  s += bloque(gm, xs, fasesAct, y, xL); y += altoBloque(gm);
  s += bloque({ tipo: 'contactor', tag: 'KM1', txt: 'Contactor AC-3' }, xs, fasesAct, y, xL); y += POLO_H;
  const m = motor(xs, fasesAct, y, { trif, xTag: xL, xPE });
  s = cable('PE', xPE, 48, xPE, y) + s + m.svg;
  return envolver(FIN + 12, m.base + 16, titulo, s, trif ? '3 × 380 V + N · 50 Hz' : '220 V · 50 Hz');
}

function envolver(W, H, titulo, s, tension) {
  W = Math.ceil(Math.max(W, anchoTxt(titulo, 13) + anchoTxt(tension, 10.5) + 40));
  return `<svg class="esq fza" viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:${Math.round(W * 1.5)}px;min-width:${Math.round(W * 0.68)}px" role="img" aria-label="${esc(titulo)}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">
    <rect width="${W}" height="${H}" fill="#fff"/>${txt(10, 18, titulo, { size: 13, weight: 700 })}${txt(W - 10, 18, tension, { size: 10.5, anchor: 'end', fill: GRIS })}${s}</svg>`;
}

// Cabecera común trifásica: Q1, F1, derivación al mando y guardamotor. Devuelve svg e y.
function cabeceraTrif(xs, xN, xPE, guardamotor = { tag: 'Q2', txt: 'Guardamotor (aux. 13-14)' }) {
  const f = ['L1', 'L2', 'L3'];
  const xL = xPE + 18;
  let y = 48;
  let s = cabecera(['L1', 'L2', 'L3', 'N', 'PE'], [...xs, xN, xPE]);
  s += cable('N', xN, y, xN, y + POLO_H) + bloque({ tipo: 'automatico', tag: 'Q1', txt: 'Automático 3P curva D' }, xs, f, y, xL); y += POLO_H;
  s += bloque({ tipo: 'diferencial', tag: 'F1', txt: 'Diferencial 4P' }, [...xs, xN], [...f, 'N'], y, xL); y += POLO_H;
  s += cable('N', xN, y, xN, y + 18) + xs.map((x, i) => cable(f[i], x, y, x, y + 28)).join('') + salidaMando(xs[0], xN, y + 10, xL);
  y += 28;
  if (guardamotor) { const b = { tipo: 'guardamotor', ...guardamotor }; s += bloque(b, xs, f, y, xL); y += altoBloque(b); }
  return { s, y };
}

// Derivación de las tres fases desde xs hacia xs2 con puntos de unión. Devuelve svg.
function derivar(xs, xs2, f, y, yHasta, paso = 8) {
  return xs.map((x, i) => {
    const yy = y + 8 + (2 - i) * paso;
    return cable(f[i], x, y, x, yHasta) + cable(f[i], x, yy, xs2[i], yy) + cable(f[i], xs2[i], yy, xs2[i], yHasta) + punto(x, yy);
  }).join('');
}

function fuerzaInversion(titulo) {
  const xs = [70, 106, 142];
  const xN = 178; const xPE = 214;
  const f = ['L1', 'L2', 'L3'];
  let { s, y } = cabeceraTrif(xs, xN, xPE);
  const xs2 = [380, 416, 452];
  s += derivar(xs, xs2, f, y, y + 38);
  y += 38;
  s += bloque({ tipo: 'contactor', tag: 'KM1', txt: 'Giro derecha' }, xs, f, y, xPE + 18);
  s += bloque({ tipo: 'contactor', tag: 'KM2', txt: 'Giro izquierda' }, xs2, f, y);
  y += POLO_H;
  // KM2 cruza L1 y L3 a la salida y se une a la línea del motor con puntos de unión
  const orden = [2, 1, 0];
  s += xs2.map((x, i) => {
    const dest = xs[orden[i]];
    const yy = y + 10 + i * 8;
    return cable(f[i], x, y, x, yy) + cable(f[i], x, yy, dest, yy) + punto(dest, yy);
  }).join('');
  s += xs.map((x, i) => cable(f[i], x, y, x, y + 40)).join('');
  s += txt(xs2[0], y + 44, 'KM2 cruza L1 y L3', { size: 9.5, fill: GRIS, italic: true });
  y += 40;
  const m = motor(xs, f, y, { xTag: xPE + 18, xPE });
  s = cable('PE', xPE, 48, xPE, y) + s + m.svg;
  return envolver(FIN + 12, m.base + 16, titulo, s, '3 × 380 V + N · 50 Hz');
}

function fuerzaEstrellaTriangulo(titulo) {
  const xs = [70, 106, 142];
  const xN = 178; const xPE = 214;
  const f = ['L1', 'L2', 'L3'];
  let { s, y } = cabeceraTrif(xs, xN, xPE, { tag: 'Q2', txt: 'Guardamotor magnético', magnetico: true });
  const xs2 = [392, 428, 464];
  s += derivar(xs, xs2, f, y, y + 38);
  y += 38;
  s += bloque({ tipo: 'contactor', tag: 'KM1', txt: 'Línea' }, xs, f, y, xPE + 18);
  s += bloque({ tipo: 'contactor', tag: 'KM2', txt: 'Triángulo' }, xs2, f, y);
  y += POLO_H;
  s += bloque({ tipo: 'termico', tag: 'F2', txt: 'Térmico a In/√3' }, xs, f, y, xPE + 18);
  y += POLO_H;
  // Motor de 6 bornes: entra por la izquierda a U1 V1 W1 (desde KM1 y F2) y por la derecha a W2 U2 V2 (desde KM2)
  const cx = 300; const r = 30;
  const cy = y + 60;
  const dy = [18, 0, -18]; // U1 abajo, V1 al medio, W1 arriba (los conductores no se cruzan)
  const bxI = cx - r - 22; const bxD = cx + r + 22;
  ['U1', 'V1', 'W1'].forEach((b, i) => {
    const yy = cy + dy[i];
    const px = cx - Math.sqrt(r * r - dy[i] * dy[i]);
    s += cable(f[i], xs[i], y, xs[i], yy) + cable(f[i], xs[i], yy, bxI, yy) + ln(bxI, yy, px, yy, { c: COLOR.mando, w: 1.4 }) + borneMotor(bxI, yy) + txt(bxI - 1, yy - 5, b, { size: 8.5, anchor: 'end', fill: GRIS, weight: 600 });
  });
  // L1 → W2, L2 → U2, L3 → V2: cierra el triángulo U1-W2, V1-U2, W1-V2
  const b2 = ['W2', 'U2', 'V2'];
  const y3 = cy + 50;
  s += xs2.map((x, i) => {
    const yy = cy + dy[i];
    const px = cx + Math.sqrt(r * r - dy[i] * dy[i]);
    return cable(f[i], x, y - POLO_H, x, y3) + cable(f[i], x, yy, bxD, yy) + punto(x, yy) + ln(bxD, yy, px, yy, { c: COLOR.mando, w: 1.4 }) + borneMotor(bxD, yy) + txt(bxD + 1, yy - 5, b2[i], { size: 8.5, fill: GRIS, weight: 600 });
  }).join('');
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${COLOR.mando}" stroke-width="2"/>${txt(cx, cy - 1, 'M', { size: 15, anchor: 'middle', weight: 700 })}${txt(cx, cy + 14, '3~', { size: 11, anchor: 'middle' })}`;
  const yPE = cy + r + 14;
  s += ln(cx, cy + r, cx, yPE, { c: COLOR.mando, w: 1.4 }) + borneMotor(cx, yPE) + txt(cx + 6, yPE + 3, 'PE', { size: 8.5, fill: GRIS, weight: 600 });
  s = cable('PE', xPE, 48, xPE, yPE) + cable('PE', xPE, yPE, cx - 3.2, yPE) + s;
  s += rotulo(cx + r + 4, cy - r - 2, 'M1', '');
  // KM3 (estrella) une W2-U2-V2 con su puente
  s += bloque({ tipo: 'contactor', tag: 'KM3', txt: 'Estrella' }, xs2, f, y3);
  const ys = y3 + POLO_H;
  s += ln(xs2[0], ys, xs2[2], ys, { w: 2.4 }) + punto(xs2[1], ys);
  s += txt(xs2[0], ys + 16, 'Puente de estrella', { size: 9.5, fill: GRIS, italic: true });
  return envolver(FIN + 12, ys + 26, titulo, s, '3 × 380 V + N · 50 Hz');
}

function fuerzaDosMotores(titulo) {
  const f = ['L1', 'L2', 'L3'];
  const xb = [40, 58, 76];
  const xN = 94; const xPE = 112;
  const xFin = 560;
  let s = cabecera(['L1', 'L2', 'L3', 'N', 'PE'], [...xb, xN, xPE]);
  const yBarra = 60;
  // Barra del tablero
  s += xb.map((x, i) => cable(f[i], x, 48, x, yBarra + i * 8) + cable(f[i], x, yBarra + i * 8, xFin, yBarra + i * 8)).join('');
  s += cable('N', xN, 48, xN, yBarra + 30) + cable('N', xN, yBarra + 30, xFin, yBarra + 30);
  s += cable('PE', xPE, 48, xPE, yBarra + 40) + cable('PE', xPE, yBarra + 40, xFin, yBarra + 40);
  let base = 0;
  [[170, 'M1', '1'], [400, 'M2', '2']].forEach(([x0, tag, n]) => {
    const xs = [x0, x0 + 32, x0 + 64];
    const xpe = x0 + 86;
    const xl = x0 + 100;
    let y = yBarra + 54;
    s += xs.map((x, i) => cable(f[i], x, yBarra + i * 8, x, y) + punto(x, yBarra + i * 8)).join('');
    s += bloque({ tipo: 'automatico', tag: `Q${n}1`, txt: 'Automático' }, xs, f, y, xl); y += POLO_H;
    s += bloque({ tipo: 'diferencial', tag: `F${n}1`, txt: 'Diferencial' }, xs, f, y, xl); y += POLO_H;
    const gm = { tipo: 'guardamotor', tag: `Q${n}2`, txt: 'Guardamotor' };
    s += bloque(gm, xs, f, y, xl); y += altoBloque(gm);
    s += bloque({ tipo: 'contactor', tag: `KM${n}`, txt: 'Contactor' }, xs, f, y, xl); y += POLO_H;
    const m = motor(xs, f, y, { tag, xTag: xl, xPE: xpe });
    s += cable('PE', xpe, yBarra + 40, xpe, y) + punto(xpe, yBarra + 40) + m.svg;
    base = Math.max(base, m.base);
  });
  s += txt(12, yBarra + 120, 'Mando 220 V:', { size: 9.5, fill: GRIS }) + txt(12, yBarra + 133, 'F0 (2P) desde', { size: 9.5, fill: GRIS }) + txt(12, yBarra + 146, 'L1 y N del', { size: 9.5, fill: GRIS }) + txt(12, yBarra + 159, 'tablero', { size: 9.5, fill: GRIS });
  return envolver(Math.max(FIN, xFin) + 12, base + 16, titulo, s, '3 × 380 V + N · 50 Hz');
}

// Símbolo suelto para la tabla de simbología
export function svgSimbolo(el) {
  const W = 120; const H = RH + 4;
  const x = 46;
  return `<svg class="sim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${elemento(x, 2, el)}</svg>`;
}
// Símbolos de fuerza para la tabla de simbología (mismo dibujo que los esquemas)
export const SIMBOLOS_FUERZA = [
  ['automatico', 'Interruptor automático 3P (× = función de interruptor, I> = disparo)', 'Q'],
  ['guardamotor', 'Guardamotor: mando manual, contactos y disparo térmico (bimetal) y magnético (I>) en caja', 'Q'],
  ['diferencial', 'Diferencial 4P con transformador toroidal (IΔ)', 'F, Q'],
  ['contactor', 'Contactos principales de contactor (semicírculo), enlace mecánico de trazos', 'KM, Q'],
  ['termico', 'Relé térmico: un bimetal por polo, actúa sobre su 95-96', 'F'],
  ['motor', 'Motor trifásico con bornes U1 V1 W1 y PE', 'M'],
  ['motor6', 'Motor de 6 bornes (estrella-triángulo): U1 V1 W1 / W2 U2 V2', 'M'],
  ['union', 'Punto de unión (se conectan) y cruce sin punto (no se conectan)', '–'],
];

export function svgSimboloFuerza(tipo) {
  FIN = 0;
  const f = ['L1', 'L2', 'L3'];
  const xs = [62, 90, 118];
  const sv = (W, H, body) => `<svg class="sim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${body}</svg>`;
  if (tipo === 'motor') return sv(150, 112, motor(xs, f, 8, { tag: '', xPE: 140 }).svg);
  if (tipo === 'motor6') {
    const cx = 75; const cy = 46; const r = 26;
    let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${COLOR.mando}" stroke-width="2"/>${txt(cx, cy - 1, 'M', { size: 14, anchor: 'middle', weight: 700 })}${txt(cx, cy + 13, '3~', { size: 10, anchor: 'middle' })}`;
    [-17, 0, 17].forEach((d, i) => {
      const px = Math.sqrt(r * r - d * d);
      s += ln(cx - 68, cy + d, cx - 46, cy + d, { c: COLOR[f[2 - i]], w: 2.4 }) + ln(cx - 46, cy + d, cx - px, cy + d, { c: COLOR.mando, w: 1.4 }) + borneMotor(cx - 46, cy + d) + txt(cx - 47, cy + d - 5, ['W1', 'V1', 'U1'][i], { size: 8, anchor: 'end', fill: GRIS, weight: 600 });
      s += ln(cx + 46, cy + d, cx + 68, cy + d, { c: COLOR[f[2 - i]], w: 2.4 }) + ln(cx + px, cy + d, cx + 46, cy + d, { c: COLOR.mando, w: 1.4 }) + borneMotor(cx + 46, cy + d) + txt(cx + 47, cy + d - 5, ['V2', 'U2', 'W2'][i], { size: 8, fill: GRIS, weight: 600 });
    });
    return sv(150, 92, s);
  }
  if (tipo === 'union') {
    const s = cable('L1', 30, 10, 30, 70) + cable('L1', 30, 40, 64, 40) + punto(30, 40) + txt(47, 84, 'Unión', { size: 9, anchor: 'middle', fill: GRIS })
      + cable('L2', 110, 10, 110, 70) + cable('L3', 86, 40, 134, 40) + txt(110, 84, 'Cruce', { size: 9, anchor: 'middle', fill: GRIS });
    return sv(150, 90, s);
  }
  const b = { tipo, tag: '', txt: ' ' };
  const fs = tipo === 'diferencial' ? [...f, 'N'] : f;
  const px = tipo === 'diferencial' ? [56, 80, 104, 128] : xs;
  return sv(150, altoBloque(b) + 10, bloque(b, px, fs, 6, 150));
}
// Compatibilidad: un solo polo
export function svgPolo(tipo) {
  const W = 120; const H = POLO_H + 8;
  return `<svg class="sim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${polo(tipo, 64, 4, 'L1', ['1', '2'])}</svg>`;
}
