// Dibujo del armado de los tableros fotovoltaicos (FV.tablerosFV): vista frontal con los equipos en riel DIN, la
// barra de tierra, las barras de CC y los cables con sus colores, con el mismo estilo que armador.js.
// CC: positivo rojo, negativo negro y tierra verde/amarillo (RGR N°02, 11.25; ITG RIC N°9.1, 11.24). CA: RIC N°04, 5.32.
import { COLORES } from './armador.js';

const U = 24; // px por módulo (18 mm)
const H_DEV = 120; // alto de los equipos (90 mm)
const PASO = 250; // distancia entre rieles
const MI = 72; // margen izquierdo
const MD = 84; // margen derecho: barra de tierra
const MS = 118; // margen superior: entradas y barras de CC
const MB = 96; // margen inferior: salidas
const TOP = 34; // título
const CAP = 22; // leyendas de las entradas, sobre el gabinete
const COL = { '+': '#d4232b', '−': '#1b1b1b', PE: COLORES.PE, N: '#ffffff', L: COLORES.L3, L1: COLORES.L1, L2: COLORES.L2, L3: COLORES.L3 };
const NOMBRE = { '+': 'Positivo: rojo', '−': 'Negativo: negro', L: 'Fase: rojo, o el color de su fase', L1: 'Fase 1 (R): azul', L2: 'Fase 2 (S): negro', L3: 'Fase 3 (T): rojo', N: 'Neutro: blanco', PE: 'Tierra: verde/amarillo' };

const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });

// Carriles: en cada canal se buscan posiciones libres para que los cables que se cruzan no se monten
function carriles(base, paso, signo) {
  const usados = [];
  return (a1, a2) => {
    const a = Math.min(a1, a2) - 3; const b = Math.max(a1, a2) + 3;
    let i = 0;
    for (;; i++) { if (!(usados[i] || []).some(([p, q]) => a < q && b > p)) break; }
    (usados[i] ??= []).push([a, b]);
    return base + signo * i * paso;
  };
}

export function svgTableroFV(t, opciones = {}) {
  const tinta = opciones.tinta || '#14202b';
  const Y0 = TOP + CAP;
  const nF = t.filas.length;
  const W = MI + t.porFila * U + MD;
  const yFila = (i) => MS + i * PASO;
  const Hpanel = MS + (nF - 1) * PASO + H_DEV + MB;
  const out = []; const capas = []; const tags = []; const puntos = [];

  // Posición de cada equipo
  const pos = []; const porId = {};
  t.filas.forEach((f, i) => { let x = 0; for (const d of f) { const p = { ...d, fila: i, X: MI + x * U, Y: yFila(i), Wd: d.mod * U }; pos.push(p); porId[d.id] = p; x += d.mod; } });
  const xBorne = (p, c, lado) => (lado === 'abajo' && c === 'PE' ? p.X + p.Wd / 2 : p.X + (p.cond.indexOf(c) + 0.5) * (p.Wd / p.cond.length));
  const yBorne = (p, lado) => (lado === 'arriba' ? p.Y + 9 : p.Y + H_DEV - 9);
  const sobre = t.filas.map((_, i) => carriles(yFila(i) - 16, 6, -1));
  const bajo = t.filas.map((_, i) => carriles(yFila(i) + H_DEV + 16, 6, 1));
  const lateral = carriles(MI - 20, 7, -1); // bajadas por el costado izquierdo (rieles de más abajo)
  const yTop = 2; const yBot = Hpanel - 2;
  const xPE = W - 38;
  const yBarra = { '+': MS - 66, '−': MS - 48 };
  const yPE0 = MS - 58; const yPE1 = Hpanel - MB + 34;

  const linea = (pts, c, capa = 1) => {
    const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${(q[1] + Y0).toFixed(1)}`).join(' ');
    let s = `<path d="${d}" fill="none" stroke="#0e141b" stroke-opacity="0.28" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (c === 'N') s += `<path d="${d}" fill="none" stroke="#6b7480" stroke-width="3.4" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>`;
    else if (c === 'PE') s += `<path d="${d}" fill="none" stroke="${COL.PE}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f2d21b" stroke-width="1.4" stroke-dasharray="5 5" stroke-linejoin="round"/>`;
    else s += `<path d="${d}" fill="none" stroke="${COL[c] || '#888'}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    capas.push([capa, s]);
  };
  const tag = (x, y, txt) => tags.push(`<g><rect x="${x - txt.length * 2.4 - 3}" y="${Y0 + y - 8}" width="${txt.length * 4.8 + 6}" height="11" rx="2" fill="#ffffff" fill-opacity="0.92" stroke="#8d96a0" stroke-width="0.5"/><text x="${x}" y="${Y0 + y}" font-size="8" text-anchor="middle" fill="#1b232c">${e(txt)}</text></g>`);

  // Gabinete, placa y rieles
  out.push(`<rect x="2" y="${Y0 + 2}" width="${W - 4}" height="${Hpanel - 4}" rx="14" fill="${t.cc ? '#d3cfc4' : '#c9ced4'}" stroke="#7d858f" stroke-width="2"/>
    <rect x="16" y="${Y0 + 16}" width="${W - 32}" height="${Hpanel - 32}" rx="6" fill="${t.cc ? '#ece9e1' : '#e6e8eb'}" stroke="#a9b0b8"/>`);
  for (const [cx, cy] of [[26, Y0 + 26], [W - 26, Y0 + 26], [26, Y0 + Hpanel - 26], [W - 26, Y0 + Hpanel - 26]]) out.push(`<circle cx="${cx}" cy="${cy}" r="5" fill="#b4bac2" stroke="#7d858f"/><path d="M${cx - 3} ${cy}h6M${cx} ${cy - 3}v6" stroke="#7d858f"/>`);
  out.push(`<rect x="22" y="${Y0 + Hpanel / 2 - 13}" width="34" height="26" rx="4" fill="${t.cc ? '#f2c200' : '#1d5fd1'}" stroke="#3a434e" stroke-width="0.8"/><text x="39" y="${Y0 + Hpanel / 2 + 5}" font-size="13" font-weight="800" text-anchor="middle" fill="${t.cc ? '#1b1b1b' : '#ffffff'}">${t.cc ? 'CC' : 'CA'}</text>`);
  for (let i = 0; i < nF; i++) {
    const y = Y0 + yFila(i) + H_DEV / 2 - 18;
    out.push(`<rect x="${MI - 10}" y="${y}" width="${t.porFila * U + 20}" height="36" rx="2" fill="#bfc5cc" stroke="#959da6"/><rect x="${MI - 10}" y="${y + 6}" width="${t.porFila * U + 20}" height="24" fill="#d5d9de"/>`);
    const usado = t.filas[i].reduce((s, d) => s + d.mod, 0);
    if (usado < t.porFila - 0.5) {
      const x0 = MI + usado * U + 3; const w = (t.porFila - usado) * U - 6;
      out.push(`<rect x="${x0}" y="${Y0 + yFila(i) + 8}" width="${w}" height="${H_DEV - 16}" rx="4" fill="none" stroke="#8d96a0" stroke-dasharray="5 4"/>
        ${w > 46 ? `<text x="${x0 + w / 2}" y="${Y0 + yFila(i) + H_DEV / 2 + 3}" font-size="10" text-anchor="middle" fill="#6b7480">Reserva ${fmt(t.porFila - usado)} mód.</text>` : ''}`);
    }
  }
  // Barras de CC (+ y −) sobre el riel
  for (const b of t.barras || []) {
    const y = Y0 + yBarra[b];
    out.push(`<rect x="${MI - 12}" y="${y - 5}" width="${t.porFila * U + 24}" height="10" rx="3" fill="${COL[b]}" stroke="#3a434e" stroke-width="0.8"/>
      <rect x="${MI - 40}" y="${y - 7}" width="24" height="14" rx="3" fill="${COL[b]}"/><text x="${MI - 28}" y="${y + 4}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${b}</text>`);
  }
  // Barra de tierra (costado derecho)
  out.push(`<rect x="${xPE - 7}" y="${Y0 + yPE0}" width="14" height="${yPE1 - yPE0}" rx="3" fill="#c9a227" stroke="#8a6d12"/>
    ${Array.from({ length: Math.floor((yPE1 - yPE0 - 16) / 14) }, (_, k) => `<circle cx="${xPE}" cy="${Y0 + yPE0 + 12 + k * 14}" r="3" fill="#8a6d12"/>`).join('')}
    <rect x="${xPE - 9}" y="${Y0 + yPE0 - 16}" width="18" height="14" rx="3" fill="${COL.PE}"/><text x="${xPE}" y="${Y0 + yPE0 - 6}" font-size="9" text-anchor="middle" fill="#fff" font-weight="700">PE</text>`);
  if (t.pe?.arriba) { linea([[xPE, yTop], [xPE, yPE0 - 16]], 'PE', 3); }
  if (t.pe?.abajo) { linea([[xPE, yPE1], [xPE, yBot]], 'PE', 3); }

  // Equipos
  for (const p of pos) out.push(equipo(p, Y0));

  // Cables
  const bordes = { arriba: [], abajo: [] }; // [x, grupo, txt]
  const repetidos = {};
  const desdeBorde = (b, x, y0, fila, c) => {
    // Del borde (arriba o abajo) hasta (x, y0) en el riel «fila»
    if (b.borde === 'arriba') {
      const k = `${x}:${y0}`; const n = (repetidos[k] = (repetidos[k] ?? -1) + 1);
      const xs = x + n * 6;
      if (fila === 0) {
        linea(n ? [[xs, yTop], [xs, y0 - 22], [x, y0 - 14], [x, y0]] : [[x, yTop], [x, y0]], c, 2);
        bordes.arriba.push([xs, b.grupo, b.txt]);
      } else {
        const yl = sobre[fila](MI - 20, x); const xl = lateral(yTop, yl);
        linea([[xl, yTop], [xl, yl], [x, yl], [x, y0]], c, 0);
        bordes.arriba.push([xl, b.grupo, b.txt]);
      }
    } else if (fila === nF - 1) {
      linea([[x, y0], [x, yBot]], c, 2);
      bordes.abajo.push([x, b.grupo, b.txt]);
    } else {
      const yl = bajo[fila](MI - 20, x); const xl = lateral(yl, yBot);
      linea([[x, y0], [x, yl], [xl, yl], [xl, yBot]], c, 0);
      bordes.abajo.push([xl, b.grupo, b.txt]);
    }
  };
  const huecos = {};
  for (const cab of t.cables || []) {
    const { c } = cab;
    const P = cab.de.eq ? porId[cab.de.eq] : null; const Q = cab.a.eq ? porId[cab.a.eq] : null;
    if (P && !Q) {
      const x = xBorne(P, cab.de.cond, cab.de.lado); const y = yBorne(P, cab.de.lado);
      if (cab.a.borde) desdeBorde(cab.a, x, y, P.fila, c);
      else if (cab.a.barra === 'PE') { const yl = (cab.de.lado === 'abajo' ? bajo : sobre)[P.fila](x, xPE); linea([[x, y], [x, yl], [xPE - 7, yl]], 'PE', 1); }
      else if (cab.a.barra) { linea([[x, y], [x, yBarra[cab.a.barra]]], c, 1); puntos.push([x, yBarra[cab.a.barra]]); }
      continue;
    }
    if (Q && !P) { if (cab.de.borde) desdeBorde(cab.de, xBorne(Q, cab.a.cond, cab.a.lado), yBorne(Q, cab.a.lado), Q.fila, c); continue; }
    if (!P || !Q) continue;
    const x1 = xBorne(P, cab.de.cond, cab.de.lado); const y1 = yBorne(P, cab.de.lado);
    const x2 = xBorne(Q, cab.a.cond, cab.a.lado); const y2 = yBorne(Q, cab.a.lado);
    const f = P.fila;
    if (cab.de.lado === 'abajo' && cab.a.lado === 'arriba') {
      // Baja al canal de abajo, sube por la unión entre equipos y entra por arriba
      const n = (huecos[Q.id] = (huecos[Q.id] ?? -1) + 1);
      const xg = Q.X > P.X ? Q.X - 2 - n * 4 : Q.X + Q.Wd + 2 + n * 4;
      const yb = bajo[f](x1, xg); const yt = sobre[Q.fila](xg, x2);
      linea([[x1, y1], [x1, yb], [xg, yb], [xg, yt], [x2, yt], [x2, y2]], c, 1);
    } else if (cab.de.lado === cab.a.lado) {
      const yl = (cab.de.lado === 'abajo' ? bajo : sobre)[f](x1, x2);
      linea([[x1, y1], [x1, yl], [x2, yl], [x2, y2]], c, 1);
    } else {
      const yt = sobre[f](x1, x2); const yb = bajo[f](x1, x2);
      linea([[x1, y1], [x1, yt], [x2, yt], [x2, yb], [x2, y2]], c, 1);
    }
  }
  // Puente N–T.P. del esquema TN-S (aislado): sobre la entrada del neutro
  if (t.puenteN) {
    const xn = bordes.arriba.find((b) => b[2] === 'N')?.[0];
    if (xn != null) {
      const yp = yPE0 + 10;
      linea([[xn, yp], [xPE - 7, yp]], 'PE', 3);
      puntos.push([xn, yp]);
      tag((xn + xPE) / 2, yp - 7, 'Puente N–T.P. (TN-S)');
    }
  }
  // Rótulos de cada cable en los bordes y el nombre de cada grupo fuera del gabinete
  const grupos = (lado) => {
    const m = new Map();
    for (const [x, g, txt] of bordes[lado]) {
      if (txt) tag(x, lado === 'arriba' ? 20 : Hpanel - 12, txt);
      if (g) { const v = m.get(g) || []; v.push(x); m.set(g, v); }
    }
    return [...m.entries()].map(([g, xs]) => [g, (Math.min(...xs) + Math.max(...xs)) / 2]);
  };
  // Nombres de los grupos: en la primera línea libre, sin montarse
  const colocar = (items, y0, paso) => {
    const lineas = [];
    return items.sort((a, b) => a[1] - b[1]).map(([txt, x]) => {
      const w = txt.length * 5.1; const xc = Math.max(6 + w / 2, Math.min(W - 6 - w / 2, x));
      let i = 0;
      while ((lineas[i] || []).some(([p, q]) => xc - w / 2 < q + 8 && xc + w / 2 > p - 8)) i++;
      (lineas[i] ??= []).push([xc - w / 2, xc + w / 2]);
      return [txt, xc, y0 + i * paso, i];
    });
  };
  const capArr = colocar([...grupos('arriba').map(([g, x]) => [`↓ ${g}`, x]), ...(t.pe?.arriba ? [[t.pe.arriba, xPE - 10]] : [])], Y0 - 6, -11);
  const capAba = colocar([...grupos('abajo').map(([g, x]) => [`↓ ${g}`, x]), ...(t.pe?.abajo ? [[t.pe.abajo, xPE - 6]] : [])], Y0 + Hpanel + 12, 12);
  const leyendas = [...capArr, ...capAba].map(([txt, x, y]) => `<text x="${x}" y="${y}" font-size="9" font-weight="700" text-anchor="middle" fill="${tinta}">${e(txt)}</text>`);
  const nAba = Math.max(0, ...capAba.map((c) => c[3] + 1));

  // Encabezado y leyenda de colores
  const conds = [...new Set([...(t.cables || []).map((c) => c.c), 'PE'])].sort((a, b) => Object.keys(NOMBRE).indexOf(a) - Object.keys(NOMBRE).indexOf(b));
  const head = `<text x="4" y="14" font-size="13" font-weight="700" fill="${tinta}">${e(t.nombre)}</text>
    <text x="4" y="28" font-size="9.5" fill="${tinta}" fill-opacity="0.75">${nF} riel${nF > 1 ? 'es' : ''} × ${t.porFila} módulos · ${fmt(t.usado)} ocupados · aprox. ${t.dims.ancho} × ${t.dims.alto} mm</text>`;
  const yl = Y0 + Hpanel + 16 + nAba * 12 + 6;
  const cols = W >= 400 ? 2 : 1;
  const leyenda = `<text x="4" y="${yl}" font-size="9.5" font-weight="700" fill="${tinta}">${t.refCables ? `Cables (${e(t.refCables)})` : 'Cables'}</text>${conds.map((c, i) => {
    const x = 4 + (i % cols) * (W / 2); const y = yl + 14 + Math.floor(i / cols) * 15;
    const dot = c === 'PE' ? `<rect x="${x}" y="${y - 7}" width="16" height="7" fill="${COL.PE}"/><rect x="${x + 4}" y="${y - 7}" width="4" height="7" fill="#f2d21b"/><rect x="${x + 12}" y="${y - 7}" width="4" height="7" fill="#f2d21b"/>`
      : `<rect x="${x}" y="${y - 7}" width="16" height="7" fill="${COL[c]}" stroke="#6b7480" stroke-width="0.6"/>`;
    return `${dot}<text x="${x + 21}" y="${y}" font-size="9.5" fill="${tinta}">${e(NOMBRE[c] || c)}</text>`;
  }).join('')}`;
  const Htot = yl + 14 + Math.ceil(conds.length / cols) * 15 + 4;
  const svgPuntos = puntos.map(([x, y]) => `<circle cx="${x}" cy="${Y0 + y}" r="3.2" fill="#1b232c"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Htot}" width="${Math.round(W * (opciones.escala || 1))}" height="${Math.round(Htot * (opciones.escala || 1))}" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" class="armado-svg" role="img" aria-label="Armado: ${e(t.nombre)}">
    ${opciones.fondo ? `<rect width="100%" height="100%" fill="${opciones.fondo}"/>` : ''}${head}${out.join('')}${capas.sort((a, b) => a[0] - b[0]).map((c) => c[1]).join('')}${svgPuntos}${tags.join('')}${leyendas.join('')}${leyenda}</svg>`;
}

function equipo(p, Y0) {
  const x = p.X + 1; const y = Y0 + p.Y; const w = p.Wd - 2; const h = H_DEV;
  const cx = x + w / 2;
  const borde = 'stroke="#7d858f" stroke-width="1"';
  const tornillo = (bx, yy) => `<circle cx="${bx}" cy="${yy}" r="4.2" fill="#d9dde2" stroke="#7d858f"/><path d="M${bx - 2.6} ${yy}h5.2" stroke="#5b6470"/>`;
  const tornillos = (yy) => p.cond.map((_, i) => tornillo(x + (i + 0.5) * (w / p.cond.length), yy)).join('');
  const corto = (t, s) => { const n = Math.max(3, Math.floor(w / (s * 0.6))); const v = String(t); return v.length > n ? `${v.slice(0, n - 1)}…` : v; };
  const txt = (t, yy, s = 8, peso = 400, col = '#1b232c') => (t ? `<text x="${cx}" y="${yy}" font-size="${s}" text-anchor="middle" font-weight="${peso}" fill="${col}">${e(corto(t, s))}</text>` : '');
  const cuerpo = (fill = '#fbfbf9') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" ${borde}/>`;
  if (p.tipo === 'fusible') {
    // Portafusible seccionable: tapa abatible con el cartucho gPV a la vista
    return `<g>${cuerpo()}${tornillos(y + 10)}${tornillos(y + h - 10)}
      <rect x="${x + 2}" y="${y + 20}" width="${w - 4}" height="${h - 40}" rx="3" fill="#e9e3cf" stroke="#a59a78" stroke-width="0.8"/>
      <rect x="${cx - 4}" y="${y + 34}" width="8" height="40" rx="3" fill="#ddd6c1" stroke="#8a7f5e" stroke-width="0.7"/>
      <rect x="${cx - 4}" y="${y + 34}" width="8" height="6" fill="#b9c0c8"/><rect x="${cx - 4}" y="${y + 68}" width="8" height="6" fill="#b9c0c8"/>
      ${txt('gPV', y + 30, 6.5, 700)}${txt(p.et1, y + 86, 7, 700)}${txt(p.et2, y + 97, 7.5, 700, p.cond[0] === '+' ? '#b3141c' : '#1b1b1b')}</g>`;
  }
  if (p.tipo === 'secc') {
    // Seccionador bajo carga de CC: manilla roja sobre placa amarilla
    const r = Math.min(w / 2 - 5, 17);
    return `<g>${cuerpo()}${tornillos(y + 10)}${tornillos(y + h - 10)}
      <rect x="${x + 3}" y="${y + 30}" width="${w - 6}" height="${2 * r + 14}" rx="4" fill="#f2c200" stroke="#8a6d12" stroke-width="0.7"/>
      <circle cx="${cx}" cy="${y + 37 + r}" r="${r}" fill="#d4232b" stroke="#7a0f14"/><rect x="${cx - r + 3}" y="${y + 33 + r}" width="${2 * r - 6}" height="8" rx="3" fill="#a3161d"/>
      ${txt('DC', y + 26, 7.5, 800)}${txt(p.et1, y + 96, 8, 700)}${txt('OFF · ON', y + 106, 6, 400, '#5b6470')}</g>`;
  }
  if (p.tipo === 'dps') {
    // DPS de CC enchufable: un cartucho por polo con su ventana de estado; la tierra sale por abajo
    const n = p.cond.length; const wc = (w - 6) / n;
    return `<g>${cuerpo()}${tornillos(y + 10)}${tornillo(cx, y + h - 10)}
      ${p.cond.map((c, i) => `<rect x="${x + 3 + i * wc}" y="${y + 22}" width="${wc - 2}" height="58" rx="3" fill="#eef0f2" stroke="#8d96a0" stroke-width="0.7"/><rect x="${x + 3 + i * wc + wc / 2 - 6}" y="${y + 30}" width="10" height="8" rx="1.5" fill="#2c9a4a"/><text x="${x + 3 + i * wc + wc / 2 - 1}" y="${y + 60}" font-size="10" font-weight="800" text-anchor="middle" fill="${c === '+' ? '#b3141c' : '#1b1b1b'}">${c}</text>`).join('')}
      ${txt(p.et1, y + 92, 7.5, 700)}${txt(p.et2, y + 102, 7)}<text x="${cx + 9}" y="${y + h - 6}" font-size="7" fill="#1f9a3b" font-weight="700">⏚</text></g>`;
  }
  // Automáticos (CA o CC), caja moldeada y diferencial
  const mccb = p.tipo === 'mccb';
  const dif = p.tipo === 'dif';
  const cc = p.tipo === 'mcbcc' || (mccb && p.cond.includes('+'));
  const col = mccb ? '#ffffff' : '#1b232c';
  const ancho = Math.min(w / 2 - 4, 0.34 * w + 4);
  return `<g>${cuerpo(mccb ? '#2f3a46' : '#fbfbf9')}<rect x="${x + 2}" y="${y + 22}" width="${w - 4}" height="${h - 44}" rx="2" fill="${mccb ? '#3b4855' : '#eef1f4'}"/>
    ${tornillos(y + 10)}${tornillos(y + h - 10)}
    ${dif ? `<circle cx="${x + w - 9}" cy="${y + 31}" r="4.5" fill="#f2c200" stroke="#8a6d12" stroke-width="0.6"/><text x="${x + w - 9}" y="${y + 33.5}" font-size="6" text-anchor="middle" font-weight="700" fill="#3a2f00">T</text>` : ''}
    ${cc ? `<rect x="${x + 4}" y="${y + 25}" width="16" height="10" rx="2" fill="#f2c200"/><text x="${x + 12}" y="${y + 32.5}" font-size="7" text-anchor="middle" font-weight="800" fill="#1b1b1b">CC</text>` : ''}
    ${txt(p.et1, y + 48, w >= 40 ? 11 : 9.5, 700, col)}
    <rect x="${cx - ancho}" y="${y + 58}" width="${2 * ancho}" height="22" rx="3" fill="${dif ? '#1f6f8b' : '#2a3440'}"/><rect x="${cx - ancho + 2}" y="${y + 60}" width="${2 * ancho - 4}" height="5" rx="2" fill="#ffffff" fill-opacity="0.25"/>
    ${txt(p.et2, y + 92, 7.5, 400, col)}</g>`;
}
