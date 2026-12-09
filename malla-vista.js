// Vista previa de la malla de puesta a tierra: planta acotada y vista 3D que se gira y acerca.
// Todo se arma como una lista de figuras (líneas, círculos, polígonos y textos) en coordenadas de pantalla,
// que se dibujan en SVG (pantalla, sin internet) o con vectores en el PDF (dibujarPDF).

const fmt = (x, d = 2) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const num = (x) => { const v = parseFloat(String(x ?? '').replace(',', '.')); return Number.isFinite(v) ? v : 0; };
const MAX_LINEAS = 120; // por sentido: sobre eso la retícula se dibuja más espaciada (solo el dibujo)

// Posición de los conductores de un lado: los mismos que cuenta el largo de la malla (piso(lado / s) + 1),
// repartidos parejo entre los bordes.
function posiciones(lado, s) {
  const n = Math.max(2, Math.floor(lado / s + 1e-9) + 1);
  return Array.from({ length: n }, (_, i) => (lado * i) / (n - 1));
}

// Barras sobre nodos de la malla: en el perímetro (primero las esquinas) o repartidas en toda la malla.
function ubicarBarras(xs, ys, nB, perimetro) {
  if (!(nB > 0)) return [];
  const nx = xs.length; const ny = ys.length;
  if (!perimetro) {
    const nodos = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) nodos.push([i, j]);
    const k = Math.min(nB, nodos.length);
    return Array.from({ length: k }, (_, q) => nodos[Math.floor(((q + 0.5) * nodos.length) / k)]).map(([i, j]) => ({ x: xs[i], y: ys[j] }));
  }
  // Recorrido del perímetro en sentido horario, empezando en una esquina
  const per = [];
  for (let i = 0; i < nx - 1; i++) per.push([i, 0]);
  for (let j = 0; j < ny - 1; j++) per.push([nx - 1, j]);
  for (let i = nx - 1; i > 0; i--) per.push([i, ny - 1]);
  for (let j = ny - 1; j > 0; j--) per.push([0, j]);
  const esq = [[0, 0], [nx - 1, ny - 1], [nx - 1, 0], [0, ny - 1]];
  const clave = ([i, j]) => `${i},${j}`;
  const elegidas = esq.slice(0, Math.min(nB, 4));
  const resto = Math.min(nB, per.length) - elegidas.length;
  if (resto > 0) {
    const usadas = new Set(esq.map(clave));
    const libres = per.filter((p) => !usadas.has(clave(p)));
    for (let q = 0; q < resto; q++) elegidas.push(libres[Math.floor(((q + 0.5) * libres.length) / resto)]);
  }
  return elegidas.map(([i, j]) => ({ x: xs[i], y: ys[j] }));
}

// Geometría de la malla: A (largo, eje x) × B (ancho, eje y), retícula s, profundidad he,
// nB barras de largo Lr. Devuelve null si faltan datos.
export function geometriaMalla({ A, B, s, he = 0.6, nB = 0, Lr = 0, perimetro = true }) {
  A = num(A); B = num(B); s = num(s); he = num(he) || 0.6; nB = Math.max(0, Math.round(num(nB))); Lr = num(Lr);
  if (!(A > 0 && B > 0 && s > 0)) return null;
  const xs = posiciones(A, s); const ys = posiciones(B, s);
  const L = ys.length * A + xs.length * B;
  const barras = Lr > 0 ? ubicarBarras(xs, ys, nB, perimetro) : [];
  return {
    A, B, s, he, Lr: barras.length ? Lr : 0, xs, ys, L, barras,
    dx: A / (xs.length - 1), dy: B / (ys.length - 1),
    // Si el lado no es múltiplo de la retícula, la separación real queda menor que la escrita
    ajustada: Math.abs(A / (xs.length - 1) - s) > 1e-6 || Math.abs(B / (ys.length - 1) - s) > 1e-6,
  };
}

// Las mismas medidas desde los datos de la memoria (tierra.*)
export function geometriaDesdeMemoria(t = {}) {
  return geometriaMalla({ A: t.A, B: t.B, s: t.ret, he: t.he, nB: t.nB, Lr: num(t.nB) > 0 ? (num(t.Lr) || 3) : 0 });
}

function lineasDibujo(v) {
  if (v.length <= MAX_LINEAS) return v;
  const paso = Math.ceil((v.length - 1) / (MAX_LINEAS - 1));
  const r = v.filter((_, i) => i % paso === 0);
  if (r[r.length - 1] !== v[v.length - 1]) r.push(v[v.length - 1]);
  return r;
}

export function textoResumen(g) {
  if (!g) return '';
  const partes = [`${fmt(g.A, 2)} × ${fmt(g.B, 2)} m`, `${g.ys.length} conductores a lo largo y ${g.xs.length} a lo ancho`,
    `retícula ${fmt(g.dx, 2)} × ${fmt(g.dy, 2)} m`, `${fmt(g.L, 1)} m de conductor`, `profundidad ${fmt(g.he, 2)} m`];
  if (g.barras.length) partes.push(`${g.barras.length} barra${g.barras.length > 1 ? 's' : ''} de ${fmt(g.Lr, 2)} m`);
  return partes.join(' · ');
}

// ---------- Planta acotada ----------
// Figuras: { t: 'l', x1, y1, x2, y2, c, w?, dash? } · { t: 'c', x, y, r, c } · { t: 'p', pts, c, fill? }
//          { t: 'tx', x, y, s, c, a?: 'start'|'middle'|'end', rot?, size? }
// c es la clase: malla, cota, aux, barra, suelo, txt, txt2
export function escenaPlanta(g, W = 360, H = 300) {
  const fig = [];
  const mi = 44; const md = 40; const ms = 34; const mf = 40; // márgenes izq, der, arriba, abajo
  const k = Math.min((W - mi - md) / g.A, (H - ms - mf) / g.B);
  const ox = mi + (W - mi - md - g.A * k) / 2; const oy = ms + (H - ms - mf - g.B * k) / 2;
  const X = (x) => ox + x * k; const Y = (y) => oy + (g.B - y) * k;
  for (const y of lineasDibujo(g.ys)) fig.push({ t: 'l', x1: X(0), y1: Y(y), x2: X(g.A), y2: Y(y), c: 'malla', w: 1.4 });
  for (const x of lineasDibujo(g.xs)) fig.push({ t: 'l', x1: X(x), y1: Y(0), x2: X(x), y2: Y(g.B), c: 'malla', w: 1.4 });
  const rb = Math.max(2.6, Math.min(5, k * Math.min(g.dx, g.dy) * 0.22));
  for (const b of g.barras) {
    fig.push({ t: 'c', x: X(b.x), y: Y(b.y), r: rb, c: 'barra' });
  }
  // Cota horizontal (abajo) y vertical (izquierda) totales
  const cotaH = (x1, x2, y, txt, arriba) => {
    fig.push({ t: 'l', x1, y1: y, x2, y2: y, c: 'cota', w: 0.8 });
    for (const x of [x1, x2]) fig.push({ t: 'l', x1: x, y1: y - 4, x2: x, y2: y + 4, c: 'cota', w: 0.8 });
    fig.push({ t: 'tx', x: (x1 + x2) / 2, y: arriba ? y - 5 : y + 12, s: txt, c: 'txt2', a: 'middle' });
  };
  const cotaV = (y1, y2, x, txt, izq) => {
    fig.push({ t: 'l', x1: x, y1, x2: x, y2, c: 'cota', w: 0.8 });
    for (const y of [y1, y2]) fig.push({ t: 'l', x1: x - 4, y1: y, x2: x + 4, y2: y, c: 'cota', w: 0.8 });
    if (izq) fig.push({ t: 'tx', x: x - 6, y: (y1 + y2) / 2, s: txt, c: 'txt2', a: 'middle', rot: -90 });
    else fig.push({ t: 'tx', x: x + 6, y: (y1 + y2) / 2 + 3.5, s: txt, c: 'txt2', a: 'start' });
  };
  const yb = Y(0) + 14; const xl = X(0) - 14;
  fig.push({ t: 'l', x1: X(0), y1: Y(0) + 3, x2: X(0), y2: yb + 4, c: 'aux', w: 0.5 }, { t: 'l', x1: X(g.A), y1: Y(0) + 3, x2: X(g.A), y2: yb + 4, c: 'aux', w: 0.5 });
  fig.push({ t: 'l', x1: X(0) - 3, y1: Y(0), x2: xl - 4, y2: Y(0), c: 'aux', w: 0.5 }, { t: 'l', x1: X(0) - 3, y1: Y(g.B), x2: xl - 4, y2: Y(g.B), c: 'aux', w: 0.5 });
  cotaH(X(0), X(g.A), yb, `A = ${fmt(g.A, 2)} m`);
  cotaV(Y(0), Y(g.B), xl, `B = ${fmt(g.B, 2)} m`, true);
  // Retícula: primera celda arriba y a la derecha
  if (g.xs.length > 2 || g.ys.length > 2) {
    const yt = Y(g.B) - 10; const xr = X(g.A) + 10;
    cotaH(X(0), X(g.xs[1]), yt, `${fmt(g.dx, 2)} m`, true);
    cotaV(Y(g.B), Y(g.ys[g.ys.length - 2]), xr, `${fmt(g.dy, 2)} m`, false);
  }
  return { W, H, fig };
}

// ---------- Vista 3D ----------
export const CAMARA_INICIAL = { giro: -35, alt: 32, zoom: 1, px: 0, py: 0 };

// Proyección ortográfica: giro alrededor del eje vertical y altura de la mirada sobre el horizonte.
function proyector(g, cam, W, H) {
  const gr = (cam.giro * Math.PI) / 180; const al = (Math.max(5, Math.min(90, cam.alt)) * Math.PI) / 180;
  const cg = Math.cos(gr); const sg = Math.sin(gr); const ca = Math.cos(al); const sa = Math.sin(al);
  const prof = g.he + g.Lr;
  const R = Math.max(Math.hypot(g.A, g.B) * 0.62, prof * 1.2, 1);
  const k = (Math.min(W, H * 1.45) * 0.44 * (cam.zoom || 1)) / R;
  const cx = W / 2 + (cam.px || 0); const cy = H / 2 + (cam.py || 0) - (prof * ca * k) / 2 + 6;
  return (x, y, z) => {
    const u = x - g.A / 2; const v = y - g.B / 2;
    const xr = u * cg - v * sg; const yr = u * sg + v * cg;
    return [cx + xr * k, cy - (yr * sa + z * ca) * k];
  };
}

export function escena3D(g, cam = CAMARA_INICIAL, W = 360, H = 300) {
  const P = proyector(g, cam, W, H);
  const fig = [];
  const z0 = -g.he;
  const mg = Math.max(g.A, g.B) * 0.14;
  const seg = (a, b, c, w, extra = {}) => { const [x1, y1] = P(...a); const [x2, y2] = P(...b); fig.push({ t: 'l', x1, y1, x2, y2, c, w, ...extra }); };
  // Barras (bajo la malla) y malla enterrada
  for (const b of g.barras) seg([b.x, b.y, z0], [b.x, b.y, z0 - g.Lr], 'barra', 2.4);
  for (const y of lineasDibujo(g.ys)) seg([0, y, z0], [g.A, y, z0], 'malla', 1.6);
  for (const x of lineasDibujo(g.xs)) seg([x, 0, z0], [x, g.B, z0], 'malla', 1.6);
  for (const b of g.barras) { const [x, y] = P(b.x, b.y, z0); fig.push({ t: 'c', x, y, r: 2.2, c: 'nodo' }); }
  // Suelo: plano translúcido sobre la malla, con la huella de la malla en trazos
  const esq = [[-mg, -mg], [g.A + mg, -mg], [g.A + mg, g.B + mg], [-mg, g.B + mg]];
  fig.push({ t: 'p', pts: esq.map(([x, y]) => P(x, y, 0)), c: 'suelo', fondo: true });
  const huella = [[0, 0], [g.A, 0], [g.A, g.B], [0, g.B], [0, 0]];
  for (let i = 0; i < 4; i++) seg([...huella[i], 0], [...huella[i + 1], 0], 'aux', 0.7, { dash: true });
  // Bajadas en las esquinas (del suelo a la malla)
  for (const [x, y] of huella.slice(0, 4)) seg([x, y, 0], [x, y, z0], 'aux', 0.7, { dash: true });
  // Rótulos: en los bordes que quedan más cerca de quien mira (más abajo en la pantalla)
  const bajo = (a, b) => (P(...a)[1] + P(...b)[1]) / 2;
  const yA = bajo([0, 0, z0], [g.A, 0, z0]) >= bajo([0, g.B, z0], [g.A, g.B, z0]) ? 0 : g.B;
  const xB = bajo([0, 0, z0], [0, g.B, z0]) >= bajo([g.A, 0, z0], [g.A, g.B, z0]) ? 0 : g.A;
  const rot = (a, b) => { const [x1, y1] = P(...a); const [x2, y2] = P(...b); let ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180; return ang; };
  const rotulo = (a, b, s, haciaFuera) => {
    const [x1, y1] = P(...a); const [x2, y2] = P(...b);
    const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
    const [cx, cy] = P(g.A / 2, g.B / 2, z0);
    const dx = mx - cx; const dy = my - cy; const d = Math.hypot(dx, dy) || 1;
    const giro = Math.abs(rot(a, b)) < 70 ? rot(a, b) : 0;
    // Texto horizontal junto a un borde casi vertical: se aleja medio ancho de texto para no taparlo
    const off = haciaFuera ?? (giro ? 11 : 10 + s.length * 2.9 * Math.abs(dx / d));
    fig.push({ t: 'tx', x: mx + (dx / d) * off, y: my + (dy / d) * off + 3.5, s, c: 'txt', a: 'middle', rot: giro });
  };
  rotulo([0, yA, z0], [g.A, yA, z0], `A = ${fmt(g.A, 2)} m`);
  rotulo([xB, 0, z0], [xB, g.B, z0], `B = ${fmt(g.B, 2)} m`);
  // Profundidad junto a la esquina más cercana
  const [ex, ey] = [xB, yA];
  const [hx1, hy1] = P(ex, ey, 0); const [hx2, hy2] = P(ex, ey, z0);
  const lado = hx1 <= W / 2 + (cam.px || 0) ? -1 : 1;
  fig.push({ t: 'tx', x: (hx1 + hx2) / 2 + lado * 9, y: (hy1 + hy2) / 2 + 3.5, s: `h = ${fmt(g.he, 2)} m`, c: 'txt2', a: lado < 0 ? 'end' : 'start' });
  if (g.barras.length) {
    const b = g.barras.reduce((m, q) => (P(q.x, q.y, z0)[1] > P(m.x, m.y, z0)[1] ? q : m), g.barras[0]);
    const [bx, by] = P(b.x, b.y, z0 - g.Lr);
    fig.push({ t: 'tx', x: bx + 6, y: by + 4, s: `barra ${fmt(g.Lr, 2)} m`, c: 'txt2', a: 'start' });
  }
  const [sx, sy] = P(-mg, g.B + mg, 0);
  fig.push({ t: 'tx', x: sx + 4, y: sy - 5, s: 'Nivel de suelo', c: 'txt2', a: 'start' });
  return { W, H, fig };
}

// ---------- SVG ----------
const escTx = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const r1 = (v) => Math.round(v * 10) / 10;
export function aSVG({ W, H, fig }, attrs = '') {
  const orden = [...fig.filter((f) => f.fondo && f.t !== 'tx'), ...fig.filter((f) => !f.fondo && f.t !== 'tx'), ...fig.filter((f) => f.t === 'tx')];
  // En pantalla el suelo va sobre la malla (translúcido): la malla se ve enterrada
  const suelo = fig.filter((f) => f.c === 'suelo');
  const resto = orden.filter((f) => f.c !== 'suelo');
  const fondo = resto.filter((f) => f.c === 'malla' || f.c === 'barra' || f.c === 'nodo');
  const frente = resto.filter((f) => !(f.c === 'malla' || f.c === 'barra' || f.c === 'nodo'));
  const html = (f) => {
    if (f.t === 'l') return `<line x1="${r1(f.x1)}" y1="${r1(f.y1)}" x2="${r1(f.x2)}" y2="${r1(f.y2)}" class="mv-${f.c}"${f.w ? ` stroke-width="${f.w}"` : ''}${f.dash ? ' stroke-dasharray="4 3"' : ''}/>`;
    if (f.t === 'c') return `<circle cx="${r1(f.x)}" cy="${r1(f.y)}" r="${r1(f.r)}" class="mv-${f.c}"/>`;
    if (f.t === 'p') return `<polygon points="${f.pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" class="mv-${f.c}"/>`;
    const tr = f.rot ? ` transform="rotate(${r1(f.rot)} ${r1(f.x)} ${r1(f.y)})"` : '';
    return `<text x="${r1(f.x)}" y="${r1(f.y)}" class="mv-${f.c}" text-anchor="${f.a || 'start'}"${tr}>${escTx(f.s)}</text>`;
  };
  return `<svg viewBox="0 0 ${W} ${H}" class="mv-svg" ${attrs}>${fondo.map(html).join('')}${suelo.map(html).join('')}${frente.map(html).join('')}</svg>`;
}

// ---------- PDF (jsPDF, en mm) ----------
const COLORES = { malla: [24, 110, 150], barra: [214, 110, 20], nodo: [214, 110, 20], cota: [110, 118, 126], aux: [140, 150, 160], suelo: [232, 240, 246], txt: [30, 30, 30], txt2: [90, 96, 104] };
export function dibujarPDF(doc, { W, H, fig }, x0, y0, ancho, alto, conv = (s) => s) {
  const k = Math.min(ancho / W, alto / H);
  const ox = x0 + (ancho - W * k) / 2; const oy = y0 + (alto - H * k) / 2;
  const X = (x) => ox + x * k; const Y = (y) => oy + y * k;
  const orden = [...fig.filter((f) => f.fondo), ...fig.filter((f) => !f.fondo && f.t !== 'tx'), ...fig.filter((f) => f.t === 'tx')];
  for (const f of orden) {
    const col = COLORES[f.c] || [60, 60, 60];
    if (f.t === 'l') {
      doc.setDrawColor(...col); doc.setLineWidth(Math.max(0.1, (f.w || 1) * k * 0.9));
      if (f.dash) doc.setLineDashPattern([1, 0.8], 0);
      doc.line(X(f.x1), Y(f.y1), X(f.x2), Y(f.y2));
      if (f.dash) doc.setLineDashPattern([], 0);
    } else if (f.t === 'c') {
      doc.setFillColor(...col); doc.circle(X(f.x), Y(f.y), Math.max(0.5, f.r * k), 'F');
    } else if (f.t === 'p') {
      const pts = f.pts.map(([x, y]) => [X(x), Y(y)]);
      doc.setFillColor(...col); doc.setDrawColor(200, 210, 218); doc.setLineWidth(0.15);
      doc.lines(pts.slice(1).map(([x, y], i) => [x - pts[i][0], y - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'FD', true);
    } else {
      doc.setFont('helvetica', f.c === 'txt' ? 'bold' : 'normal'); doc.setFontSize(f.c === 'txt' ? 7.5 : 7); doc.setTextColor(...col);
      if (f.rot) {
        // jsPDF no centra bien el texto girado: se corre a mano a lo largo de la línea base
        const w = doc.getTextWidth(conv(f.s)); const a = (f.rot * Math.PI) / 180;
        const fr = f.a === 'middle' ? 0.5 : f.a === 'end' ? 1 : 0;
        doc.text(conv(f.s), X(f.x) - w * fr * Math.cos(a), Y(f.y) - w * fr * Math.sin(a), { angle: -f.rot });
      } else doc.text(conv(f.s), X(f.x), Y(f.y), { align: f.a === 'middle' ? 'center' : f.a === 'end' ? 'right' : 'left' });
    }
  }
  doc.setTextColor(30); doc.setDrawColor(0); doc.setLineWidth(0.2);
}

// ---------- Componente en pantalla ----------
// Guarda la cámara entre re-dibujos (clave por pantalla) para que al cambiar un dato no se pierda el giro.
const camaras = new Map();

export function montarVistaMalla(host, clave = 'malla') {
  if (!host) return { actualizar() {} };
  let g = null;
  const cam = () => camaras.get(clave) || { ...CAMARA_INICIAL };
  const setCam = (c) => camaras.set(clave, c);
  host.innerHTML = `<div class="mv">
    <div class="mv-panel"><div class="mv-h"><b>Vista superior</b></div><div class="mv-planta"></div></div>
    <div class="mv-panel"><div class="mv-h"><b>Vista 3D</b><span class="mv-bt">
      <button type="button" data-mv="menos" aria-label="Alejar">−</button><button type="button" data-mv="mas" aria-label="Acercar">+</button>
      <button type="button" data-mv="arriba">Planta</button><button type="button" data-mv="reset">Restablecer</button></span></div>
      <div class="mv-3d" tabindex="0" aria-label="Vista 3D de la malla: arrastra para girar"></div>
      <p class="mv-ayuda">Arrastra para girar · dos dedos para acercar y mover · en el computador, Ctrl + rueda acerca y Shift + arrastrar mueve.</p></div>
    <p class="mv-res"></p></div>`;
  const planta = host.querySelector('.mv-planta'); const v3 = host.querySelector('.mv-3d'); const res = host.querySelector('.mv-res');
  const dibujar3D = () => { if (g) v3.innerHTML = aSVG(escena3D(g, cam()), 'role="img" aria-label="Vista 3D de la malla de puesta a tierra"'); };
  const actualizar = (geo) => {
    g = geo;
    host.querySelector('.mv').hidden = !g;
    if (!g) return;
    planta.innerHTML = aSVG(escenaPlanta(g), 'role="img" aria-label="Vista superior acotada de la malla de puesta a tierra"');
    dibujar3D();
    res.textContent = `${textoResumen(g)}${g.ajustada ? ' · la retícula se ajustó para que los conductores lleguen a los bordes' : ''}`;
  };
  // Botones
  host.querySelector('.mv-bt').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mv]'); if (!b) return;
    const c = cam();
    if (b.dataset.mv === 'mas') c.zoom = Math.min(6, c.zoom * 1.25);
    else if (b.dataset.mv === 'menos') c.zoom = Math.max(0.4, c.zoom / 1.25);
    else if (b.dataset.mv === 'arriba') { c.alt = 90; c.giro = 0; }
    else Object.assign(c, CAMARA_INICIAL);
    setCam(c); dibujar3D();
  });
  // Arrastrar: un puntero gira (o mueve con Shift); dos punteros acercan y mueven
  const pts = new Map(); let ini = null;
  const escala = () => { const r = v3.getBoundingClientRect(); return r.width > 0 ? 360 / r.width : 1; };
  const estado = () => {
    const l = [...pts.values()];
    if (l.length >= 2) return { dos: true, d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), mx: (l[0].x + l[1].x) / 2, my: (l[0].y + l[1].y) / 2, cam: { ...cam() } };
    return { dos: false, x: l[0].x, y: l[0].y, cam: { ...cam() } };
  };
  v3.addEventListener('pointerdown', (e) => { v3.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); ini = estado(); });
  v3.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !ini) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = { ...ini.cam }; const s = escala();
    if (ini.dos && pts.size >= 2) {
      const a = estado();
      c.zoom = Math.max(0.4, Math.min(6, ini.cam.zoom * (a.d / (ini.d || 1))));
      c.px = ini.cam.px + (a.mx - ini.mx) * s; c.py = ini.cam.py + (a.my - ini.my) * s;
    } else if (!ini.dos) {
      const dx = e.clientX - ini.x; const dy = e.clientY - ini.y;
      if (e.shiftKey) { c.px = ini.cam.px + dx * s; c.py = ini.cam.py + dy * s; }
      else { c.giro = ini.cam.giro + dx * 0.5; c.alt = Math.max(8, Math.min(90, ini.cam.alt + dy * 0.4)); }
    }
    setCam(c); dibujar3D();
  });
  const soltar = (e) => { pts.delete(e.pointerId); ini = pts.size ? estado() : null; };
  v3.addEventListener('pointerup', soltar); v3.addEventListener('pointercancel', soltar);
  v3.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const c = cam(); c.zoom = Math.max(0.4, Math.min(6, c.zoom * Math.exp(-e.deltaY * 0.0015))); setCam(c); dibujar3D();
  }, { passive: false });
  // Teclado: flechas giran, + y − acercan
  v3.addEventListener('keydown', (e) => {
    const c = cam(); const m = { ArrowLeft: () => { c.giro -= 10; }, ArrowRight: () => { c.giro += 10; }, ArrowUp: () => { c.alt = Math.min(90, c.alt + 8); }, ArrowDown: () => { c.alt = Math.max(8, c.alt - 8); }, '+': () => { c.zoom = Math.min(6, c.zoom * 1.25); }, '-': () => { c.zoom = Math.max(0.4, c.zoom / 1.25); } }[e.key];
    if (!m) return; e.preventDefault(); m(); setCam(c); dibujar3D();
  });
  return { actualizar };
}
