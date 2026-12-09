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
const CW = 104; // ancho de columna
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
    case 'termico': return `<rect x="${x - 9}" y="${y - 6}" width="11" height="12" fill="#fff" stroke="${c}" stroke-width="1.3"/><path d="M${x - 7} ${y + 3} l2 -6 l2 6 l2 -6" stroke="${c}" stroke-width="1.1" fill="none"/>`;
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
  if (el.a && el.a !== 'aux') {
    s += ln(x - 6, cy, x - 24, cy, { dash: '3 3', w: 1.2, ...(vv?.act ? { c: VIVO } : {}) });
    s += glifoAccion(el.a, x - 24, cy);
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
    s += `<path d="M${x - 26} ${cy + 10} L${x - 14} ${cy - 10}" stroke="${COLOR.mando}" stroke-width="1.2"/>`;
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
  const W = Math.max(2, tam.reduce((a, b) => a + b.w, 0)) * CW + 40;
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
  const rail = (y, f) => (sim && f === 'L1' && !sim.luz ? ln(12, y, W - 12, y, { c: '#b9c2ca', w: 3 }) : cable(f, 12, y, W - 12, y, 3));
  return `<svg class="esq" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${esc(titulo)}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">
    <rect width="${W}" height="${H}" fill="#fff"/>
    ${txt(12, 18, titulo, { size: 13, weight: 700 })}${txt(W - 12, 18, `L1 – N · ${tension} · desde F0`, { size: 10.5, anchor: 'end', fill: '#5b6875' })}
    ${rail(yTop, 'L1')}${txt(14, yTop - 7, 'L1 (azul)', { size: 10, weight: 700, fill: COLOR.L1 })}
    ${rail(yBot, 'N')}${txt(14, yBot + 18, 'N (blanco)', { size: 10, weight: 700, fill: '#5b6875' })}
    ${s}</svg>`;
}

// ---------------- Circuito de fuerza ----------------
// Bloques dibujados de arriba hacia abajo sobre 2 o 3 conductores activos.
const POLO_H = 56;

function polo(tipo, x, y, fase) {
  const cy = y + POLO_H / 2;
  const top = cy - 12;
  const bot = cy + 12;
  let s = cable(fase, x, y, x, top) + cable(fase, x, bot, x, y + POLO_H);
  if (tipo === 'termico') {
    s += `<rect x="${x - 8}" y="${top}" width="16" height="24" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.5"/><path d="M${x} ${top} v5 l-4 3 l8 4 l-8 4 l4 3 v5" stroke="${COLOR.mando}" stroke-width="1.3" fill="none"/>`;
    return s;
  }
  s += ln(x, bot, x - 12, top - 2, { w: 2, c: COLOR.mando });
  if (tipo === 'automatico' || tipo === 'guardamotor' || tipo === 'diferencial') s += `<path d="M${x - 4} ${top - 4} l8 8 M${x + 4} ${top - 4} l-8 8" stroke="${COLOR.mando}" stroke-width="1.6"/>`;
  if (tipo === 'contactor') s += `<path d="M${x - 5} ${top} A5 5 0 0 0 ${x + 5} ${top}" stroke="${COLOR.mando}" stroke-width="1.6" fill="none"/>`;
  return s;
}

const NOMBRE_BLOQUE = {
  automatico: 'Automático', diferencial: 'Diferencial', guardamotor: 'Guardamotor', contactor: 'Contactor', termico: 'Relé térmico',
};

// Un bloque de protección o maniobra sobre varios polos, con su varilla de unión y rótulo.
function bloque(b, xs, fases, y, xLbl) {
  let s = xs.map((x, i) => polo(b.tipo, x, y, fases[i])).join('');
  const cy = y + POLO_H / 2;
  const xi = xs[0] - 9;
  const xf = xs.at(-1) - 9;
  if (b.tipo !== 'termico') s += ln(xi - 22, cy, xf, cy, { dash: '4 3', w: 1.2 });
  else s += ln(xs[0] - 8, cy, xs[0] - 30, cy, { dash: '4 3', w: 1.2 });
  const xa = Math.min(xi - 22, xs[0] - 30);
  if (b.tipo === 'guardamotor') s += `<rect x="${xa - 22}" y="${cy - 9}" width="22" height="18" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.3"/>${txt(xa - 11, cy + 4, 'I> ⊐', { size: 8.5, anchor: 'middle', weight: 700 })}`;
  if (b.tipo === 'automatico') s += `<rect x="${xa - 18}" y="${cy - 9}" width="18" height="18" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.3"/>${txt(xa - 9, cy + 4, 'I>', { size: 9, anchor: 'middle', weight: 700 })}`;
  if (b.tipo === 'diferencial') {
    s += `<ellipse cx="${(xs[0] + xs.at(-1)) / 2}" cy="${y + POLO_H - 6}" rx="${(xs.at(-1) - xs[0]) / 2 + 14}" ry="5" fill="none" stroke="${COLOR.mando}" stroke-width="1.4"/>`;
    s += `<rect x="${xa - 18}" y="${cy - 9}" width="18" height="18" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.3"/>${txt(xa - 9, cy + 4, 'IΔ', { size: 9, anchor: 'middle', weight: 700 })}`;
  }
  if (b.tipo === 'contactor') s += `<rect x="${xa - 18}" y="${cy - 9}" width="18" height="18" fill="#fff" stroke="${COLOR.mando}" stroke-width="1.5"/>`;
  const xr = xLbl ?? xs.at(-1) + 16;
  s += txt(xr, cy - 2, b.tag, { size: 12, weight: 700 }) + txt(xr, cy + 11, b.txt || NOMBRE_BLOQUE[b.tipo], { size: 9.5, fill: '#5b6875' });
  return s;
}

function motor(xs, fases, y, { trif = true, tag = 'M1', bornes, xTag } = {}) {
  const cx = (xs[0] + xs.at(-1)) / 2;
  const cy = y + 46;
  let s = xs.map((x, i) => cable(fases[i], x, y, x, y + 14) + cable(fases[i], x, y + 14, cx + (x - cx) * 0.45, cy - 22)).join('');
  s += `<circle cx="${cx}" cy="${cy}" r="25" fill="#fff" stroke="${COLOR.mando}" stroke-width="2"/>`;
  s += txt(cx, cy - 1, 'M', { size: 15, anchor: 'middle', weight: 700 }) + txt(cx, cy + 14, trif ? '3~' : '1~', { size: 11, anchor: 'middle' });
  const b = bornes || (trif ? ['U1', 'V1', 'W1'] : ['L', 'N']);
  xs.forEach((x, i) => { s += txt(x + 3, y + 12, b[i] || '', { size: 8.5, fill: '#5b6875' }); });
  s += txt(xTag ?? xs.at(-1) + 16, cy + 4, tag, { size: 12, weight: 700 });
  return { svg: s, base: cy + 25, cx, cy };
}

function tierraMotor(xPE, yDesde, cx, cy) {
  return cable('PE', xPE, yDesde, xPE, cy) + cable('PE', xPE, cy, cx + 25, cy);
}

function cabecera(W, fases, xs, tension) {
  let s = '';
  fases.forEach((f, i) => { s += txt(xs[i], 40, f === 'PE' ? 'PE' : f, { size: 11, anchor: 'middle', weight: 700, fill: f === 'N' ? '#5b6875' : COLOR[f] }); });
  s += txt(W - 10, 18, tension, { size: 10.5, anchor: 'end', fill: '#5b6875' });
  return s;
}

// Salida al mando: F0 de 2 polos desde L1 y N
function salidaMando(xL1, xN, y, xLbl) {
  return punto(xL1, y) + punto(xN, y) + ln(xL1, y, xLbl, y, { c: COLOR.L1, w: 1.6 }) + ln(xN, y + 8, xLbl, y + 8, { c: '#8a96a1', w: 1.6 })
    + ln(xN, y, xN, y + 8, { c: '#8a96a1', w: 1.6 })
    + txt(xLbl + 4, y + 6, '→ F0 (2P) al mando', { size: 9.5, fill: '#5b6875' });
}

// tipo: 'dir3' | 'dir1' | 'inv' | 'yd' | 'dos'
export function svgFuerza(tipo, { titulo = 'Circuito de fuerza' } = {}) {
  if (tipo === 'inv') return fuerzaInversion(titulo);
  if (tipo === 'yd') return fuerzaEstrellaTriangulo(titulo);
  if (tipo === 'dos') return fuerzaDosMotores(titulo);
  const trif = tipo !== 'dir1';
  const fasesAct = trif ? ['L1', 'L2', 'L3'] : ['L1', 'N'];
  const xs = trif ? [150, 186, 222] : [150, 186];
  const xN = trif ? 258 : 186;
  const xPE = trif ? 294 : 222;
  const W = 470;
  let y = 48;
  let s = cabecera(W, trif ? ['L1', 'L2', 'L3', 'N', 'PE'] : ['L1', 'N', 'PE'], trif ? [...xs, xN, xPE] : [...xs, xPE], trif ? '3 × 380 V + N · 50 Hz' : '220 V · 50 Hz');
  const bloques = [
    { tipo: 'automatico', tag: 'Q1', txt: `Automático ${trif ? '3P' : '2P'} curva D` },
    { tipo: 'diferencial', tag: 'F1', txt: `Diferencial ${trif ? '4P' : '2P'}` },
  ];
  // Antes del diferencial el neutro solo baja hasta la derivación del mando
  const neutro = trif;
  for (const b of bloques) {
    const pol = b.tipo === 'diferencial' && trif ? [...xs, xN] : xs;
    const fs = b.tipo === 'diferencial' && trif ? [...fasesAct, 'N'] : fasesAct;
    if (b.tipo === 'automatico' && neutro) s += cable('N', xN, y, xN, y + POLO_H);
    s += bloque(b, pol, fs, y, xPE + 16);
    y += POLO_H;
  }
  s += salidaMando(xs[0], xN, y + 10, xPE + 16);
  if (neutro) s += cable('N', xN, y, xN, y + 18);
  s += xs.map((x, i) => cable(fasesAct[i], x, y, x, y + 26)).join('');
  y += 26;
  s += bloque({ tipo: 'guardamotor', tag: 'Q2', txt: 'Guardamotor (aux. 13-14)' }, xs, fasesAct, y, xPE + 16); y += POLO_H;
  s += bloque({ tipo: 'contactor', tag: 'KM1', txt: 'Contactor AC-3' }, xs, fasesAct, y, xPE + 16); y += POLO_H;
  const m = motor(xs, fasesAct, y, { trif, xTag: xPE + 16 });
  s += m.svg;
  s += tierraMotor(xPE, 48, m.cx, m.cy);
  const H = m.base + 22;
  return envolver(W, H, titulo, s);
}

function envolver(W, H, titulo, s) {
  return `<svg class="esq" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${esc(titulo)}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">
    <rect width="${W}" height="${H}" fill="#fff"/>${txt(10, 18, titulo, { size: 13, weight: 700 })}${s}</svg>`;
}

// Cabecera común trifásica: Q1, F1 y derivación al mando. Devuelve y.
function cabeceraTrif(xs, xN, xPE, W, guardamotor = { tag: 'Q2', txt: 'Guardamotor (aux. 13-14)' }) {
  const f = ['L1', 'L2', 'L3'];
  let y = 48;
  let s = cabecera(W, ['L1', 'L2', 'L3', 'N', 'PE'], [...xs, xN, xPE], '3 × 380 V + N · 50 Hz');
  s += cable('N', xN, y, xN, y + POLO_H) + bloque({ tipo: 'automatico', tag: 'Q1', txt: 'Automático 3P curva D' }, xs, f, y, xPE + 16); y += POLO_H;
  s += bloque({ tipo: 'diferencial', tag: 'F1', txt: 'Diferencial 4P' }, [...xs, xN], [...f, 'N'], y, xPE + 16); y += POLO_H;
  s += salidaMando(xs[0], xN, y + 10, xPE + 16) + cable('N', xN, y, xN, y + 18);
  s += xs.map((x, i) => cable(f[i], x, y, x, y + 26)).join(''); y += 26;
  if (guardamotor) { s += bloque({ tipo: 'guardamotor', ...guardamotor }, xs, f, y, xPE + 16); y += POLO_H; }
  return { s, y };
}

function fuerzaInversion(titulo) {
  const xs = [110, 146, 182];
  const xN = 218; const xPE = 254;
  const W = 590;
  const f = ['L1', 'L2', 'L3'];
  let { s, y } = cabeceraTrif(xs, xN, xPE, W);
  // Barra de derivación hacia KM2 (a la derecha)
  const off = 290;
  const xs2 = xs.map((x) => x + off);
  const yb = y + 8;
  s += xs.map((x, i) => cable(f[i], x, y, x, yb + i * 7) + cable(f[i], x, yb + i * 7, xs2[i], yb + i * 7) + cable(f[i], xs2[i], yb + i * 7, xs2[i], y + 30) + punto(x, yb + i * 7)).join('');
  s += xs.map((x, i) => cable(f[i], x, yb + i * 7, x, y + 30)).join('');
  y += 30;
  s += bloque({ tipo: 'contactor', tag: 'KM1', txt: 'Giro derecha' }, xs, f, y, xPE + 16);
  s += bloque({ tipo: 'contactor', tag: 'KM2', txt: 'Giro izquierda' }, xs2, f, y);
  y += POLO_H;
  // KM2 intercambia L1 y L3 a la salida
  const yc = y + 8;
  const orden = [2, 1, 0];
  xs2.forEach((x, i) => {
    const dest = xs[orden[i]];
    const yy = yc + i * 7;
    s += cable(f[i], x, y, x, yy) + cable(f[i], x, yy, dest, yy) + punto(dest, yy);
  });
  s += xs.map((x, i) => cable(f[i], x, y, x, y + 34)).join('');
  s += txt(xs2[0], yc + 30, 'KM2 cruza L1 y L3', { size: 9.5, fill: '#5b6875', italic: true });
  y += 34;
  const m = motor(xs, f, y, { xTag: xPE + 16 });
  s += m.svg + tierraMotor(xPE, 48, m.cx, m.cy);
  return envolver(W, m.base + 22, titulo, s);
}

function fuerzaEstrellaTriangulo(titulo) {
  const xs = [110, 146, 182];
  const xN = 218; const xPE = 254;
  const W = 600;
  const f = ['L1', 'L2', 'L3'];
  let { s, y } = cabeceraTrif(xs, xN, xPE, W, { tag: 'Q2', txt: 'Guardamotor magnético' });
  // Derivación hacia KM2 (triángulo)
  const off = 270;
  const xs2 = xs.map((x) => x + off);
  const yb = y + 8;
  s += xs.map((x, i) => cable(f[i], x, y, x, y + 30) + punto(x, yb + i * 7) + cable(f[i], x, yb + i * 7, xs2[i], yb + i * 7) + cable(f[i], xs2[i], yb + i * 7, xs2[i], y + 30)).join('');
  y += 30;
  s += bloque({ tipo: 'contactor', tag: 'KM1', txt: 'Línea' }, xs, f, y, xPE + 16);
  s += bloque({ tipo: 'contactor', tag: 'KM2', txt: 'Triángulo' }, xs2, f, y);
  y += POLO_H;
  s += bloque({ tipo: 'termico', tag: 'F2', txt: 'Térmico a In/√3' }, xs, f, y, xPE + 16);
  s += xs2.map((x, i) => cable(f[i], x, y, x, y + POLO_H)).join('');
  y += POLO_H;
  // Motor con 6 bornes: arriba U1 V1 W1, abajo W2 U2 V2
  const cx = 146; const cy = y + 70;
  s += xs.map((x, i) => cable(f[i], x, y, x, cy - 40)).join('');
  s += `<rect x="${xs[0] - 22}" y="${cy - 40}" width="${xs2[2] - xs[0] + 44}" height="80" rx="10" fill="#f7f9fb" stroke="#c4ccd3" stroke-dasharray="4 3"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="25" fill="#fff" stroke="${COLOR.mando}" stroke-width="2"/>${txt(cx, cy - 1, 'M', { size: 15, anchor: 'middle', weight: 700 })}${txt(cx, cy + 14, '3~', { size: 11, anchor: 'middle' })}`;
  ['U1', 'V1', 'W1'].forEach((b, i) => { s += txt(xs[i] + 3, cy - 30, b, { size: 8.5, fill: '#5b6875' }) + ln(xs[i], cy - 40, cx + (xs[i] - cx) * 0.4, cy - 23, { c: COLOR.mando, w: 1.3 }); });
  // KM2 llega a W2, U2, V2 (cierra el triángulo: L1→W2, L2→U2, L3→V2)
  const b2 = ['W2', 'U2', 'V2'];
  const xb2 = xs2.map((x) => x);
  s += xs2.map((x, i) => cable(f[i], x, y, x, cy + 26)).join('');
  b2.forEach((b, i) => { s += txt(xb2[i] + 3, cy + 22, b, { size: 8.5, fill: '#5b6875' }) + ln(xb2[i], cy + 26, cx + 20, cy + 10, { c: COLOR.mando, w: 1.1, dash: '2 3' }); });
  // KM3 (estrella) une W2-U2-V2
  const y3 = cy + 60;
  s += xs2.map((x, i) => punto(x, cy + 26) + cable(f[i], x, cy + 26, x, y3)).join('');
  s += bloque({ tipo: 'contactor', tag: 'KM3', txt: 'Estrella' }, xs2, f, y3);
  const ys = y3 + POLO_H;
  s += ln(xs2[0], ys, xs2[2], ys, { w: 2.4 }) + xs2.map((x) => punto(x, ys)).join('');
  s += txt(xs2[0], ys + 16, 'Puente de estrella', { size: 9.5, fill: '#5b6875', italic: true });
  s += txt(xPE + 16, cy + 4, 'M1', { size: 12, weight: 700 });
  s += tierraMotor(xPE, 48, cx, cy);
  return envolver(W, ys + 28, titulo, s);
}

function fuerzaDosMotores(titulo) {
  const W = 590;
  const f = ['L1', 'L2', 'L3'];
  const xb = [60, 80, 100];
  const xN = 120; const xPE = 140;
  let s = cabecera(W, ['L1', 'L2', 'L3', 'N', 'PE'], [...xb, xN, xPE], '3 × 380 V + N · 50 Hz');
  const yBarra = 60;
  // Barra del tablero
  s += xb.map((x, i) => cable(f[i], x, 48, x, yBarra + i * 8) + cable(f[i], x, yBarra + i * 8, 560, yBarra + i * 8)).join('');
  s += cable('N', xN, 48, xN, yBarra + 30) + cable('N', xN, yBarra + 30, 560, yBarra + 30);
  s += cable('PE', xPE, 48, xPE, yBarra + 40) + cable('PE', xPE, yBarra + 40, 560, yBarra + 40);
  let base = 0;
  [[190, 'M1', '1'], [400, 'M2', '2']].forEach(([x0, tag, n]) => {
    const xs = [x0, x0 + 30, x0 + 60];
    let y = yBarra + 54;
    s += xs.map((x, i) => punto(x, yBarra + i * 8) + cable(f[i], x, yBarra + i * 8, x, y)).join('');
    const xpe = x0 + 80;
    const xl = x0 + 94;
    s += bloque({ tipo: 'automatico', tag: `Q${n}1`, txt: 'Automático' }, xs, f, y, xl); y += POLO_H;
    s += bloque({ tipo: 'diferencial', tag: `F${n}1`, txt: 'Diferencial' }, xs, f, y, xl); y += POLO_H;
    s += bloque({ tipo: 'guardamotor', tag: `Q${n}2`, txt: 'Guardamotor' }, xs, f, y, xl); y += POLO_H;
    s += bloque({ tipo: 'contactor', tag: `KM${n}`, txt: 'Contactor' }, xs, f, y, xl); y += POLO_H;
    const m = motor(xs, f, y, { tag, xTag: xl });
    s += m.svg + punto(xpe, yBarra + 40) + cable('PE', xpe, yBarra + 40, xpe, m.cy) + cable('PE', xpe, m.cy, m.cx + 25, m.cy);
    base = Math.max(base, m.base);
  });
  s += txt(16, yBarra + 120, 'Mando 220 V:', { size: 9.5, fill: '#5b6875' }) + txt(16, yBarra + 133, 'F0 (2P) desde', { size: 9.5, fill: '#5b6875' }) + txt(16, yBarra + 146, 'L1 y N del tablero', { size: 9.5, fill: '#5b6875' });
  return envolver(W, base + 22, titulo, s);
}

// Símbolo suelto para la tabla de simbología
export function svgSimbolo(el) {
  const W = 120; const H = RH + 4;
  const x = 46;
  return `<svg class="sim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${elemento(x, 2, el)}</svg>`;
}
export function svgPolo(tipo) {
  const W = 120; const H = POLO_H + 8;
  return `<svg class="sim" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${polo(tipo, 64, 4, 'L1')}</svg>`;
}
