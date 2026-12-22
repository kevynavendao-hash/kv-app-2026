// Esquema de un banco de condensadores trifásico de baja tensión: protección y desconexión general del banco,
// cable, y por cada escalón su protección, el contactor para condensadores y el condensador con sus resistencias de
// descarga; en un banco automático, el regulador de factor de potencia con su transformador de corriente.
// El mismo dibujo sale en pantalla (SVG) y en el PDF de la memoria (jsPDF, con vectores). Funciones puras.
// Reglas del RIC N°07, cap. 6: conductores y desconexión ≥ 135 % de la corriente nominal (6.2.4 y 6.2.6),
// protección de sobrecorriente en cada conductor activo (6.2.5), descarga a 75 V en 3 minutos (6.2.2), carcasa
// a tierra (6.1.3) y conexión a través de resistencias de inserción (6.1.4: las trae el contactor para condensadores). Cada escalón se protege con la misma regla que el banco (calibre siguiente a 1,35 · In, curva D).
import { circuitoBanco } from './factor-potencia.js';
import { PROTECCIONES } from './data.js';

const SQRT3 = Math.sqrt(3);
const f1 = (x, d = 1) => (x == null || !Number.isFinite(x) ? '…' : String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ','));

// Datos de cada escalón: kvar, corriente y protección
export function escalonesBanco({ kvar, pasos = null, V = 380 }) {
  const lista = pasos?.length ? pasos : [kvar];
  return lista.map((q, i) => {
    const In = (q * 1000) / (SQRT3 * V);
    const prot = PROTECCIONES.find((x) => x >= 1.35 * In - 1e-9) ?? null;
    return { n: i + 1, kvar: q, In, prot };
  });
}

// Figura: { W, H, fig: [{ t: 'l', x1, y1, x2, y2, w, dash } | { t: 'r', x, y, w, h, dash } | { t: 'c', x, y, r } |
// { t: 'tx', x, y, s, a, b (negrita), z (tamaño) }] }
// b: { kvar, pasos, V, prot, curva, S } (prot y S del circuito del banco; si faltan se calculan sin cable)
export function figuraBanco(b) {
  const V = b.V || 380;
  const auto = !!(b.pasos && b.pasos.length > 1);
  const esc = escalonesBanco({ kvar: b.kvar, pasos: auto ? b.pasos : null, V });
  const gen = b.prot ? b : circuitoBanco({ kvar: b.kvar, V, protecciones: PROTECCIONES });
  const COL = 74; const x0 = 40;
  const W = Math.max(360, x0 + esc.length * COL + 40);
  const H = 328;
  const fig = [];
  const l = (x1, y1, x2, y2, o = {}) => fig.push({ t: 'l', x1, y1, x2, y2, ...o });
  const tx = (x, y, s, o = {}) => fig.push({ t: 'tx', x, y, s, ...o });
  // Interruptor automático (contacto inclinado con cruz de disparo) entre y e y + 26
  const automatico = (x, y) => { l(x, y, x, y + 6); l(x, y + 6, x + 8, y + 20); l(x, y + 20, x, y + 26); l(x - 3, y + 3, x + 3, y + 9); l(x + 3, y + 3, x - 3, y + 9); };
  // Contacto de contactor (semicírculo simplificado: contacto NA con marca) entre y e y + 24
  const contactor = (x, y) => { l(x, y, x, y + 5); l(x, y + 5, x + 7, y + 19); l(x, y + 19, x, y + 24); fig.push({ t: 'c', x, y: y + 5, r: 1.6, hueco: true }); };
  const condensador = (x, y) => { l(x - 11, y, x + 11, y, { w: 2.2 }); l(x - 11, y + 7, x + 11, y + 7, { w: 2.2 }); };
  const tierra = (x, y) => { l(x, y, x, y + 6); l(x - 8, y + 6, x + 8, y + 6); l(x - 5, y + 9, x + 5, y + 9); l(x - 2, y + 12, x + 2, y + 12); };
  const marcas = (x, y, n) => { for (let i = 0; i < n; i++) l(x - 5, y + i * 4 + 3, x + 5, y + i * 4 - 1); };

  // Barra del tablero y protección general del banco
  const xg = x0 + 6;
  tx(12, 16, `Barra del tablero · 3 × ${f1(V, 0)} V`, { b: true, z: 8.5 });
  l(12, 24, W - 12, 24, { w: 3 });
  l(xg, 24, xg, 34);
  automatico(xg, 34);
  tx(xg + 16, 44, `Q0  3×${gen?.prot ?? '…'} A curva ${gen?.curva || 'D'}`, { b: true });
  tx(xg + 16, 55, `Protección y desconexión del banco ≥ 135 % (${f1(gen?.In)} A → ${f1(gen?.I135)} A)`, { z: 7 });
  l(xg, 60, xg, 92);
  marcas(xg, 70, 3);
  tx(xg + 16, 78, gen?.S ? `Cable 3×${f1(gen.S, 2)} mm² + T (capacidad ≥ 135 %)` : 'Cable con capacidad ≥ 135 % de In', { z: 7.5 });
  // Transformador de corriente para el regulador (banco automático)
  if (auto) {
    fig.push({ t: 'c', x: xg, y: 66, r: 5, hueco: true });
    l(xg - 5, 66, xg - 22, 66, { dash: true });
  }
  // Barra del banco (automático) o bajada directa al condensador (fijo: Q0 es su protección)
  const yB = 92;
  const xs = auto ? esc.map((_, i) => x0 + COL / 2 + i * COL) : [xg];
  if (auto) l(Math.min(xg, xs[0]) - 6, yB, Math.max(xg, xs[xs.length - 1]) + 6, yB, { w: 2.6 });
  tx(auto ? W - 12 : xg + 40, auto ? yB - 5 : yB + 60, `Banco ${f1(b.kvar, 1)} kvar ${auto ? `automático, ${esc.length} escalones` : 'fijo'}`, { a: auto ? 'end' : 'start', b: true, z: 8 });

  const yQ = yB + 12; const yK = yQ + 44; const yC = yK + 52;
  esc.forEach((e, i) => {
    const x = xs[i];
    if (auto) {
      l(x, yB, x, yQ);
      automatico(x, yQ);
      tx(x + 10, yQ + 11, `Q${e.n}`, { b: true, z: 7 });
      tx(x + 10, yQ + 20, `3×${e.prot ?? '…'} A D`, { z: 6.5 });
      l(x, yQ + 26, x, yK);
      contactor(x, yK);
      tx(x + 10, yK + 2, `KM${e.n}`, { b: true, z: 7 });
      l(x, yK + 24, x, yC);
    } else l(x, yB, x, yC);
    condensador(x, yC);
    // Resistencias de descarga (rectángulo en paralelo) y carcasa a tierra
    fig.push({ t: 'r', x: x + 16, y: yC - 8, w: 6, h: 22 });
    l(x, yC - 10, x + 19, yC - 10); l(x + 19, yC - 10, x + 19, yC - 8);
    l(x + 19, yC + 14, x + 19, yC + 17); l(x, yC + 17, x + 19, yC + 17);
    l(x, yC + 7, x, yC + 17);
    tierra(x, yC + 17);
    tx(x, yC + 44, `${f1(e.kvar, 1)} kvar`, { a: 'middle', b: true, z: 7.5 });
    tx(x, yC + 54, `${f1(e.In)} A`, { a: 'middle', z: 7 });
  });
  // Regulador de factor de potencia: lee la corriente en el TC y maneja las bobinas de los contactores
  if (auto) {
    const yR = yK + 3;
    fig.push({ t: 'r', x: 6, y: yR - 2, w: 26, h: 22 });
    tx(19, yR + 8, 'cos φ', { a: 'middle', z: 6.5, b: true });
    tx(19, yR + 16, 'regul.', { a: 'middle', z: 6 });
    l(xg - 22, 66, 12, 66, { dash: true }); l(12, 66, 12, yR - 2, { dash: true });
    l(32, yK + 12, xs[xs.length - 1] + 4, yK + 12, { dash: true });
  }
  const yN = H - 44;
  tx(12, yN, auto ? 'Q0: protección y desconexión de todas las fases a la vez. Q1…: protección de cada escalón.' : 'Q0: protección y desconexión del condensador, de todas las fases a la vez.', { z: 6.8 });
  tx(12, yN + 10, auto ? 'KM: contactores para condensadores, con resistencias de inserción; los maneja el regulador de FP.' : 'Se conecta a través de resistencias de inserción (las trae el contactor para condensadores).', { z: 6.8 });
  tx(12, yN + 20, 'Resistencias de descarga a 75 V en 3 minutos y carcasa a tierra.', { z: 6.8 });
  tx(12, yN + 32, 'RIC N°07, 6.1.3, 6.1.4, 6.2.2 y 6.2.4 a 6.2.6. Esquema referencial: el instalador debe comprobarlo.', { z: 6.5, gris: true });
  return { W, H, fig, esc, gen, auto };
}

const escX = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const r1 = (v) => Math.round(v * 10) / 10;
export function svgBanco(b, { tinta = 'currentColor', fondo = null, escala = 1.1 } = {}) {
  const { W, H, fig } = figuraBanco(b);
  const h = fig.map((f) => {
    if (f.t === 'l') return `<line x1="${r1(f.x1)}" y1="${r1(f.y1)}" x2="${r1(f.x2)}" y2="${r1(f.y2)}"${f.w ? ` stroke-width="${f.w}"` : ''}${f.dash ? ' stroke-dasharray="4 3"' : ''}/>`;
    if (f.t === 'r') return `<rect x="${r1(f.x)}" y="${r1(f.y)}" width="${r1(f.w)}" height="${r1(f.h)}" fill="none"/>`;
    if (f.t === 'c') return `<circle cx="${r1(f.x)}" cy="${r1(f.y)}" r="${r1(f.r)}" fill="${f.hueco ? 'none' : 'currentColor'}"/>`;
    return `<text x="${r1(f.x)}" y="${r1(f.y)}" stroke="none" font-size="${f.z || 7.5}"${f.b ? ' font-weight="700"' : ''}${f.a ? ` text-anchor="${f.a}"` : ''}${f.gris ? ' opacity=".7"' : ''}>${escX(f.s)}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="unifilar" viewBox="0 0 ${W} ${H}" width="${Math.round(W * escala)}" height="${Math.round(H * escala)}" role="img" aria-label="Esquema del banco de condensadores" font-family="Arial, Helvetica, sans-serif" style="color:${tinta}">${fondo ? `<rect width="${W}" height="${H}" fill="${fondo}"/>` : ''}<g stroke="currentColor" stroke-width="1.2" fill="currentColor" stroke-linecap="round">${h}</g></svg>`;
}

// Dibuja el esquema en un PDF (jsPDF, mm) dentro del recuadro (x0, y0, ancho, alto). conv: texto para la fuente del PDF.
export function pdfBanco(doc, b, x0, y0, ancho, alto, conv = (s) => s) {
  const { W, H, fig } = figuraBanco(b);
  const k = Math.min(ancho / W, alto / H);
  const X = (x) => x0 + x * k; const Y = (y) => y0 + y * k;
  doc.setDrawColor(20, 32, 43); doc.setTextColor(20, 32, 43);
  for (const f of fig) {
    if (f.t === 'l') {
      doc.setLineWidth(Math.max(0.1, (f.w || 1.2) * k * 0.8));
      if (f.dash) doc.setLineDashPattern([1, 0.8], 0);
      doc.line(X(f.x1), Y(f.y1), X(f.x2), Y(f.y2));
      if (f.dash) doc.setLineDashPattern([], 0);
    } else if (f.t === 'r') { doc.setLineWidth(Math.max(0.1, k)); doc.rect(X(f.x), Y(f.y), f.w * k, f.h * k); }
    else if (f.t === 'c') { doc.setLineWidth(Math.max(0.1, k)); doc.circle(X(f.x), Y(f.y), Math.max(0.3, f.r * k), f.hueco ? 'S' : 'F'); }
    else {
      doc.setFont('helvetica', f.b ? 'bold' : 'normal'); doc.setFontSize((f.z || 7.5) * k * 2.835);
      if (f.gris) doc.setTextColor(100, 108, 116);
      doc.text(conv(f.s), X(f.x), Y(f.y), { align: f.a === 'middle' ? 'center' : f.a === 'end' ? 'right' : 'left' });
      if (f.gris) doc.setTextColor(20, 32, 43);
    }
  }
  doc.setTextColor(30); doc.setDrawColor(0); doc.setLineWidth(0.2);
  return H * k; // alto usado (mm)
}
