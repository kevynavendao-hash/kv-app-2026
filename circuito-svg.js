// Dibuja circuitos de resistencias, bobinas y condensadores en serie, en paralelo o mixtos.
// Recibe el mismo árbol que leerMixto: { t: 'R' | 'L' | 'C', n, etiqueta } | { t: 'S' | 'P', h: [...] }.
const ANCHO = 76; const ALTO = 50; const GAP = 14;

function medir(x) {
  if (!x.h) return Object.assign(x, { w: ANCHO, hh: ALTO });
  x.h.forEach(medir);
  if (x.t === 'S') return Object.assign(x, { w: x.h.reduce((s, c) => s + c.w, 0), hh: Math.max(...x.h.map((c) => c.hh)) });
  return Object.assign(x, { w: Math.max(...x.h.map((c) => c.w)) + 2 * GAP, hh: x.h.reduce((s, c) => s + c.hh, 0) });
}

function elemento(x, x0, y) {
  const cx = x0 + ANCHO / 2; const nombre = `${x.t}${x.n}`;
  let cuerpo;
  if (x.t === 'L') {
    cuerpo = `<line x1="${x0}" y1="${y}" x2="${cx - 20}" y2="${y}"/><path d="M${cx - 20} ${y} ${[0, 1, 2, 3].map((k) => `a5 6 0 0 1 10 0`).join(' ')}"/><line x1="${cx + 20}" y1="${y}" x2="${x0 + ANCHO}" y2="${y}"/>`;
  } else if (x.t === 'C') {
    cuerpo = `<line x1="${x0}" y1="${y}" x2="${cx - 4}" y2="${y}"/><line x1="${cx - 4}" y1="${y - 10}" x2="${cx - 4}" y2="${y + 10}" stroke-width="2.4"/><line x1="${cx + 4}" y1="${y - 10}" x2="${cx + 4}" y2="${y + 10}" stroke-width="2.4"/><line x1="${cx + 4}" y1="${y}" x2="${x0 + ANCHO}" y2="${y}"/>`;
  } else {
    cuerpo = `<line x1="${x0}" y1="${y}" x2="${cx - 20}" y2="${y}"/><rect x="${cx - 20}" y="${y - 7}" width="40" height="14" rx="2"/><line x1="${cx + 20}" y1="${y}" x2="${x0 + ANCHO}" y2="${y}"/>`;
  }
  const hit = x.toque ? `<rect data-n="${x.id ?? x.n}" x="${x0 + 4}" y="${y - ALTO / 2}" width="${ANCHO - 8}" height="${ALTO}" rx="6" fill="rgba(0,0,0,0)" stroke="none" style="cursor:pointer"/>` : '';
  return `<g${x.sel ? ' class="sel"' : ''}>${x.sel ? `<rect x="${x0 + 4}" y="${y - ALTO / 2 + 1}" width="${ANCHO - 8}" height="${ALTO - 2}" rx="6" class="marca"/>` : ''}${cuerpo}<text x="${cx}" y="${y - (x.t === 'C' ? 14 : 12)}" class="n">${nombre}</text>${x.etiqueta ? `<text x="${cx}" y="${y + 21}">${x.etiqueta}</text>` : ''}${hit}</g>`;
}

// Dibuja el bloque x con su borne izquierdo en (x0, y) y su borne derecho en (x0 + x.w, y)
function dibujar(x, x0, y) {
  if (!x.h) return elemento(x, x0, y);
  if (x.t === 'S') {
    let cx = x0; let out = '';
    for (const c of x.h) { out += dibujar(c, cx, y); cx += c.w; }
    return out;
  }
  const xi = x0 + GAP; const xd = x0 + x.w - GAP;
  let yy = y - x.hh / 2; let out = ''; const ys = [];
  for (const c of x.h) {
    const yc = yy + c.hh / 2; ys.push(yc);
    const off = (x.w - 2 * GAP - c.w) / 2; // centra la rama y alarga sus cables hasta las barras
    out += dibujar(c, xi + off, yc);
    if (off > 0) out += `<line x1="${xi}" y1="${yc}" x2="${xi + off}" y2="${yc}"/><line x1="${xd - off}" y1="${yc}" x2="${xd}" y2="${yc}"/>`;
    yy += c.hh;
  }
  const y1 = Math.min(...ys); const y2 = Math.max(...ys);
  return `${out}<line x1="${x0}" y1="${y}" x2="${xi}" y2="${y}"/><line x1="${xd}" y1="${y}" x2="${x0 + x.w}" y2="${y}"/>
    <line x1="${xi}" y1="${y1}" x2="${xi}" y2="${y2}"/><line x1="${xd}" y1="${y1}" x2="${xd}" y2="${y2}"/>
    <circle cx="${xi}" cy="${y}" r="2.5" fill="currentColor"/><circle cx="${xd}" cy="${y}" r="2.5" fill="currentColor"/>`;
}

// fuente: null (solo bornes A y B), { tipo: 'cc' | 'ca', texto: '12 V' }
export function circuitoSVG(arbol, fuente = null) {
  const a = medir(structuredClone(arbol));
  const izq = fuente ? 64 : 22; const der = 22;
  const top = 8; const yc = top + a.hh / 2; const yBase = top + a.hh + 18;
  const W = izq + a.w + der; const H = fuente ? yBase + 10 : top + a.hh + 8;
  let cuerpo = dibujar(a, izq, yc);
  if (fuente) {
    const xf = 26; const ym = (yc + yBase) / 2;
    const simbolo = fuente.tipo === 'ca'
      ? `<circle cx="${xf}" cy="${ym}" r="13"/><path d="M${xf - 7} ${ym} q3.5 -8 7 0 q3.5 8 7 0"/>`
      : `<line x1="${xf - 12}" y1="${ym - 4}" x2="${xf + 12}" y2="${ym - 4}"/><line x1="${xf - 6}" y1="${ym + 4}" x2="${xf + 6}" y2="${ym + 4}" stroke-width="3"/><text x="${xf + 16}" y="${ym - 6}" class="n">+</text>`;
    const r = fuente.tipo === 'ca' ? 13 : 4;
    cuerpo += `<polyline points="${xf},${ym - r} ${xf},${yc} ${izq},${yc}"/><polyline points="${izq + a.w},${yc} ${W - 8},${yc} ${W - 8},${yBase} ${xf},${yBase} ${xf},${ym + r}"/>
      ${simbolo}<text x="${xf - 16}" y="${ym + 4}" style="text-anchor:end">${fuente.texto || ''}</text>`;
  } else {
    cuerpo += `<line x1="8" y1="${yc}" x2="${izq}" y2="${yc}"/><line x1="${izq + a.w}" y1="${yc}" x2="${W - 8}" y2="${yc}"/>
      <circle cx="8" cy="${yc}" r="3.5" fill="var(--card)"/><circle cx="${W - 8}" cy="${yc}" r="3.5" fill="var(--card)"/>`;
  }
  return `<div class="circuito"><svg class="simb" viewBox="${fuente ? -36 : 0} 0 ${W + (fuente ? 36 : 0)} ${H}" width="${W + (fuente ? 36 : 0)}" height="${H}" role="img" aria-label="Esquema del circuito" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><style>.circuito text{fill:currentColor;stroke:none;font:500 10px system-ui,sans-serif;text-anchor:middle}.circuito text.n{font-weight:700;font-size:11px}.circuito .sel{color:var(--pri)}.circuito .marca{fill:var(--pri);fill-opacity:.12;stroke:none}</style>${cuerpo}</svg></div>`;
}

// Un elemento de una red armada por el usuario, entre dos nodos: a ──[símbolo]── b
const nodoTxt = (n) => (n === 'tierra' ? '0 V' : n);
export function ramaSVG({ tipo, a, b, nombre, etiqueta }) {
  const W = 230; const y = 22; const cx = W / 2;
  let s;
  if (tipo === 'V') { // + del lado de a (izquierda)
    s = `<line x1="34" y1="${y}" x2="${cx - 4}" y2="${y}"/><line x1="${cx - 4}" y1="${y - 11}" x2="${cx - 4}" y2="${y + 11}"/><line x1="${cx + 4}" y1="${y - 6}" x2="${cx + 4}" y2="${y + 6}" stroke-width="3"/><line x1="${cx + 4}" y1="${y}" x2="${W - 34}" y2="${y}"/><text x="${cx - 12}" y="${y - 7}" class="n">+</text>`;
  } else if (tipo === 'I') { // flecha hacia a: entrega corriente al nodo a
    s = `<line x1="34" y1="${y}" x2="${cx - 12}" y2="${y}"/><circle cx="${cx}" cy="${y}" r="12"/><line x1="${cx + 6}" y1="${y}" x2="${cx - 6}" y2="${y}"/><polygon points="${cx - 7},${y} ${cx - 2},${y - 4} ${cx - 2},${y + 4}" fill="currentColor"/><line x1="${cx + 12}" y1="${y}" x2="${W - 34}" y2="${y}"/>`;
  } else {
    s = `<line x1="34" y1="${y}" x2="${cx - 20}" y2="${y}"/><rect x="${cx - 20}" y="${y - 7}" width="40" height="14" rx="2"/><line x1="${cx + 20}" y1="${y}" x2="${W - 34}" y2="${y}"/>`;
  }
  const nodo = (x, n) => `<circle cx="${x}" cy="${y}" r="12" class="nodo"/><text x="${x}" y="${y + 4}" class="n">${nodoTxt(n)}</text>`;
  return `<svg class="simb rama" viewBox="0 0 ${W} 48" width="${W}" height="48" role="img" aria-label="${nombre} entre ${nodoTxt(a)} y ${nodoTxt(b)}" fill="none" stroke="currentColor" stroke-width="1.6"><style>.rama text{fill:currentColor;stroke:none;font:500 10px system-ui,sans-serif;text-anchor:middle}.rama text.n{font-weight:700;font-size:10px}.rama .nodo{fill:var(--bg)}</style>
    ${s}${nodo(22, a)}${nodo(W - 22, b)}<text x="${cx}" y="${y - 14}" class="n">${nombre}</text><text x="${cx}" y="${y + 22}">${etiqueta || ''}</text></svg>`;
}
