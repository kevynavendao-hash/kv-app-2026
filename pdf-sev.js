// Informe PDF del sondeo eléctrico vertical (SEV) con jsPDF (vendor/jspdf.umd.min.js, licencia MIT):
// datos del sondeo, mediciones, gráfico bilogarítmico con la curva ajustada y la curva patrón,
// tipo de curva (Orellana-Mooney), capas, resistividad equivalente e interpretación.
import { cargarJsPDF } from './pdf-cotizacion.js';
import * as S from './sev.js';

// Las fuentes estándar del PDF solo tienen caracteres latinos (WinAnsi)
const MAPA = { 'Ω': 'ohm', 'ρ': 'rho', '≤': '<=', '≥': '>=', 'Σ': 'Suma', 'π': 'pi', '∞': 'inf', '−': '-', '→': '->', '≈': '~', '±': '±', '…': '...', '“': '"', '”': '"' };
const t = (s) => String(s ?? '').replace(/√\(/g, 'raíz(').replace(/[ΩρΣπ∞−→≈…“”≤≥]/g, (c) => MAPA[c]).replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—€]/g, '');
const fmt = (x, d = 2) => (x == null || Number.isNaN(x) ? '-' : x === Infinity ? 'inf' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const sig = (x, n = 3) => (x == null || !Number.isFinite(x) ? (x === Infinity ? 'inf' : '-') : fmt(Number(x.toPrecision(n)), 4));
const AZUL = [15, 61, 94]; const NARANJA = [226, 140, 0]; const VERDE = [29, 122, 70]; const GRIS = [242, 244, 246]; const LINEA = [210, 216, 222];

export function nombreArchivoSEV(info = {}) {
  const p = (info.proyecto || 'sondeo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'sondeo';
  return `Informe-SEV-${p}.pdf`;
}

// r: { info, arreglo, entrada, datos, capas, rms, desv, patron (curvaPatronDe), mejor (curva de la familia), eq, malla, hidro }
export async function generarPDFSEV(r) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const H = 297; const M = 15; const ANCHO = W - 2 * M;
  let y = M;
  const nueva = () => { doc.addPage(); y = M; };
  const espacio = (h) => { if (y + h > H - 16) nueva(); };
  const texto = (s, x, yy, o) => doc.text(t(s), x, yy, o);
  const h1 = (s) => { espacio(14); y += 3; doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...AZUL); texto(s, M, y); y += 2; doc.setDrawColor(...AZUL); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 5; doc.setTextColor(30); };
  const p = (s, o = {}) => {
    doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 9); doc.setTextColor(o.gris ? 100 : 30);
    for (const l of doc.splitTextToSize(t(s), ANCHO)) { espacio(4.5); doc.text(l, M, y); y += 4.2; }
    y += o.sep ?? 1.5;
  };
  const kv = (filas) => {
    doc.setFontSize(9);
    for (const [k, v] of filas) {
      espacio(5);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(60); texto(k, M, y);
      doc.setFont('helvetica', 'bold'); doc.setTextColor(30); texto(v, W - M, y, { align: 'right' });
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.1); doc.line(M, y + 1.5, W - M, y + 1.5);
      y += 5.2;
    }
    y += 2;
  };
  const tabla = (cab, filas, anchos) => {
    const ws = anchos.map((a) => a * ANCHO);
    const fila = (celdas, estilo) => {
      doc.setFontSize(8); doc.setFont('helvetica', estilo ? 'bold' : 'normal');
      const lineas = celdas.map((c, i) => doc.splitTextToSize(t(c), ws[i] - 2));
      const h = Math.max(...lineas.map((l) => l.length)) * 3.6 + 1.8;
      if (y + h > H - 16) { nueva(); if (estilo !== 'cab') fila(cab, 'cab'); doc.setFontSize(8); doc.setFont('helvetica', estilo ? 'bold' : 'normal'); }
      if (estilo === 'cab') { doc.setFillColor(...AZUL); doc.rect(M, y - 3.2, ANCHO, h, 'F'); doc.setTextColor(255); }
      else if (estilo === 'tot') { doc.setFillColor(...GRIS); doc.rect(M, y - 3.2, ANCHO, h, 'F'); doc.setTextColor(30); }
      else doc.setTextColor(30);
      let x = M;
      lineas.forEach((l, i) => { doc.text(l, i === 0 ? x + 1 : x + ws[i] - 1, y, { align: i === 0 ? 'left' : 'right' }); x += ws[i]; });
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.1); doc.line(M, y - 3.2 + h, W - M, y - 3.2 + h);
      y += h;
    };
    espacio(12); fila(cab, 'cab'); filas.forEach((f) => fila(f.celdas || f, f.tot ? 'tot' : '')); y += 3;
  };

  const wen = r.arreglo === 'wenner';
  const info = r.info || {};

  // ---------- Portada ----------
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...AZUL);
  texto('INFORME DE RESISTIVIDAD DEL TERRENO', M, y + 4); y += 9;
  doc.setFontSize(11); doc.setTextColor(30); texto(`Sondeo eléctrico vertical (SEV)${info.proyecto ? ` · ${info.proyecto}` : ''}`, M, y); y += 7;
  kv([
    ...(info.lugar ? [['Lugar', info.lugar]] : []),
    ...(info.coordenadas ? [['Coordenadas', info.coordenadas]] : []),
    ...(info.operador ? [['Medido por', info.operador]] : []),
    ...(info.instrumento ? [['Instrumento', info.instrumento]] : []),
    ['Fecha', info.fecha ? new Date(`${info.fecha}T12:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) : new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })],
    ['Configuración', wen ? 'Wenner' : 'Schlumberger'],
    ['Abertura máxima', `${wen ? 'a' : 'AB/2'} = ${fmt(wen ? r.datos[r.datos.length - 1].a : r.datos[r.datos.length - 1].L)} m`],
  ]);

  // ---------- Resumen ----------
  h1('1. Resultado');
  const pat = r.patron;
  kv([
    ['Modelo del terreno', `${r.capas.length} capa${r.capas.length > 1 ? 's' : ''}`],
    ...(pat ? [['Tipo de curva', pat.capas >= 3 ? `${pat.tipo}` : pat.tipo], ['Curva patrón Orellana-Mooney', pat.texto]] : []),
    ['Error RMS del ajuste', `${fmt(r.rms, 1)} %`],
    ...(r.eq ? [['Resistividad equivalente para la malla (Burgsdorf-Yakobs)', `${sig(r.eq.rhoEq)} ohm·m`]] : []),
  ]);
  if (pat?.descripcion) p(`Tipo ${pat.tipo}: ${pat.descripcion.join('; ')}.`, { gris: true, size: 8.5 });

  // ---------- Gráfico ----------
  h1('2. Curva de resistividad aparente');
  y = graficoSEV(doc, { y, M, ANCHO, espacio }, { datos: r.datos, wen, curva: r.curva, escalon: r.escalon, mejor: r.mejor });

  // ---------- Capas ----------
  h1('3. Modelo de capas');
  let z = 0;
  const filas = r.capas.map((c, i) => {
    const techo = z; z += c.h || 0;
    const dr = r.desv?.[i]; const dh = r.desv?.[r.capas.length + i];
    const pm = (v) => (v != null && Number.isFinite(v) ? ` ±${v > 2 ? '>200' : fmt(v * 100, 0)} %` : '');
    return [String(i + 1), `${sig(c.rho)}${pm(dr)}`, i < r.capas.length - 1 ? `${sig(c.h)}${pm(dh)}` : 'inf', sig(techo), ...(r.hidro ? [S.rangoHidro(c.rho).txt] : [])];
  });
  tabla(['Capa', 'rho (ohm·m)', 'Espesor (m)', 'Techo (m)', ...(r.hidro ? ['Posible material'] : [])], filas, r.hidro ? [0.08, 0.17, 0.17, 0.12, 0.46] : [0.16, 0.28, 0.28, 0.28]);
  p('El ± es la incertidumbre aproximada de cada parámetro según el ajuste. Un valor grande indica que los datos no lo definen bien (principio de equivalencia o capa delgada).', { gris: true, size: 8 });
  const dz = S.darZarrouk(r.capas);
  if (dz.filas.length) kv([['Conductancia longitudinal total S = Suma h/rho', `${sig(dz.S)} S`], ['Resistencia transversal total T = Suma h·rho', `${sig(dz.T)} ohm·m²`]]);

  // ---------- Resistividad equivalente ----------
  if (r.eq) {
    h1('4. Resistividad equivalente para la malla de tierra');
    kv([['Malla', `${fmt(r.malla.A)} × ${fmt(r.malla.B)} m, enterrada a ${fmt(r.malla.he)} m`], ['Superficie S', `${fmt(r.eq.S, 1)} m²`], ['r = raíz(S / pi)', `${fmt(r.eq.r, 3)} m`], ['r0 = raíz(r² - he²)', `${fmt(r.eq.r0, 3)} m`], ['q = raíz(2 · r · (r + he))', `${fmt(r.eq.q, 3)} m`]]);
    tabla(['Capa', 'h (m)', 'V', 'F', 'rho (ohm·m)'], r.eq.filas.map((f, i) => [String(i + 1), Number.isFinite(f.h) ? fmt(f.h, 3) : 'inf', fmt(f.V, 4), fmt(f.F, 4), sig(f.rho)]), [0.12, 0.22, 0.22, 0.22, 0.22]);
    p('rho eq = Fn / Suma((Fi - Fi-1) / rhoi)   (Burgsdorf-Yakobs)', { size: 8.5 });
    kv([['Resistividad equivalente rho eq', `${sig(r.eq.rhoEq)} ohm·m`]]);
  }

  // ---------- Mediciones ----------
  h1(`${r.eq ? 5 : 4}. Mediciones`);
  const conR = r.entrada === 'R';
  tabla([wen ? 'a (m)' : 'AB/2 (m)', ...(wen ? [] : ['MN/2 (m)']), ...(conR ? ['K (m)', 'R (ohm)'] : []), 'rho a (ohm·m)', 'Modelo (ohm·m)', 'Dif. %'],
    r.datos.map((d) => { const mod = S.rhoaArreglo(d, r.capas); return [fmt(wen ? d.a : d.L), ...(wen ? [] : [d.l ? fmt(d.l) : '-']), ...(conR ? [sig(S.factorK(d), 4), fmt(d.R, 3)] : []), sig(d.rho), sig(mod), fmt((d.rho / mod - 1) * 100, 1)]; }),
    wen ? (conR ? [0.16, 0.16, 0.16, 0.18, 0.18, 0.16] : [0.25, 0.25, 0.25, 0.25]) : (conR ? [0.13, 0.13, 0.15, 0.13, 0.16, 0.16, 0.14] : [0.2, 0.2, 0.2, 0.2, 0.2]));
  p(wen ? 'rho a = 2 · pi · a · R' : 'rho a = K · R, con K = pi · (AB/2² - MN/2²) / MN', { size: 8.5 });

  // ---------- Método ----------
  h1('Método e interpretación');
  p('Medición según el RIC N°06, punto 8.12 y anexo 6.6 (configuración Schlumberger o Wenner, electrodos en línea recta, alas de hasta 100 m). La curva de resistividad aparente se interpretó con un modelo de capas horizontales: modelo directo por filtro lineal (Ghosh, 1971) y ajuste por mínimos cuadrados (Levenberg-Marquardt). Las curvas patrón de Orellana y Mooney (1966) se calculan con el mismo modelo.');
  p('La interpretación de un SEV no es única: varios modelos pueden explicar la misma curva. Conviene confirmarla con otro sondeo, con la geología del lugar o con un sondaje.', { gris: true });
  if (info.obs) p(`Observaciones: ${info.obs}`);

  // Pie
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(130);
    texto(`Informe SEV · generado con Calculadoras RIC · página ${i} de ${n}`, W / 2, H - 8, { align: 'center' });
  }
  return doc;
}

// Gráfico bilogarítmico del sondeo dibujado con vectores: mediciones, curva del modelo, curva patrón y capas.
// Usa la misma escala por década en ambos ejes, como el papel de las láminas. Devuelve la nueva posición y.
export function graficoSEV(doc, { y, M, ANCHO, espacio }, g) {
  const wen = g.wen;
  const texto = (s, x, yy, o) => doc.text(t(s), x, yy, o);
  const xs = g.datos.map((d) => (wen ? d.a : d.L)); const ys = g.datos.map((d) => d.rho);
  const curva = g.curva || [];
  const ysT = [...ys, ...curva.map((q) => q[1])];
  let x0 = Math.floor(Math.log10(Math.min(...xs) / 1.3)); let x1 = Math.ceil(Math.log10(Math.max(...xs) * 1.3));
  let y0 = Math.floor(Math.log10(Math.min(...ysT) / 1.3)); let y1 = Math.ceil(Math.log10(Math.max(...ysT) * 1.3));
  if (x1 - x0 < 2) x1 = x0 + 2; if (y1 - y0 < 2) { y0 -= 1; y1 = Math.max(y1, y0 + 2); }
  // Misma escala por década en ambos ejes, como el papel bilogarítmico de las láminas
  const gx = M + 14; const gw = ANCHO - 18;
  const dec = Math.min(gw / (x1 - x0), 120 / (y1 - y0));
  const gW = (x1 - x0) * dec; const gHt = (y1 - y0) * dec;
  espacio(gHt + 20);
  const gy = y; const gh = gHt;
  const X = (v) => gx + (Math.log10(v) - x0) * dec;
  const Y = (v) => gy + gh - (Math.log10(v) - y0) * dec;
  doc.setLineWidth(0.08);
  for (let e = x0; e <= x1; e++) {
    doc.setDrawColor(150); doc.line(X(10 ** e), gy + gh - gHt, X(10 ** e), gy + gh);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(80); texto(fmt(10 ** e, 4), X(10 ** e), gy + gh + 4, { align: 'center' });
    if (e < x1) { doc.setDrawColor(215); for (let k = 2; k < 10; k++) doc.line(X(k * 10 ** e), gy + gh - gHt, X(k * 10 ** e), gy + gh); }
  }
  for (let e = y0; e <= y1; e++) {
    doc.setDrawColor(150); doc.line(gx, Y(10 ** e), gx + gW, Y(10 ** e));
    texto(fmt(10 ** e, 4), gx - 1.5, Y(10 ** e) + 1, { align: 'right' });
    if (e < y1) { doc.setDrawColor(215); for (let k = 2; k < 10; k++) doc.line(gx, Y(k * 10 ** e), gx + gW, Y(k * 10 ** e)); }
  }
  doc.setDrawColor(60); doc.setLineWidth(0.2); doc.rect(gx, gy + gh - gHt, gW, gHt);
  doc.setFontSize(8); doc.setTextColor(30);
  texto(wen ? 'Separación a (m)' : 'AB/2 (m)', gx + gW / 2, gy + gh + 9, { align: 'center' });
  texto('rho a (ohm·m)', gx - 11, gy + gh - gHt / 2, { angle: 90, align: 'center' });
  const dentro = (q) => q[0] > 0 && q[1] > 0 && Math.log10(q[0]) >= x0 && Math.log10(q[0]) <= x1 && Math.log10(q[1]) >= y0 && Math.log10(q[1]) <= y1;
  const polilinea = (pts, color, ancho, guion) => {
    doc.setDrawColor(...color); doc.setLineWidth(ancho);
    if (guion) doc.setLineDashPattern([1.5, 1.2], 0);
    let ant = null;
    for (const q of pts) { if (dentro(q)) { if (ant) doc.line(X(ant[0]), Y(ant[1]), X(q[0]), Y(q[1])); ant = q; } else ant = null; }
    if (guion) doc.setLineDashPattern([], 0);
  };
  if (g.escalon) polilinea(g.escalon, AZUL, 0.3, true);
  if (g.mejor) polilinea(g.mejor.puntos, VERDE, 0.4);
  polilinea(curva, NARANJA, 0.6);
  doc.setFillColor(...AZUL);
  g.datos.forEach((d, i) => { const q = [xs[i], d.rho]; if (dentro(q)) doc.circle(X(q[0]), Y(q[1]), 0.9, 'F'); });
  // Leyenda
  y = gy + gh + 14;
  doc.setFontSize(7.5); doc.setTextColor(60);
  let lx = M;
  const ley = (color, txt, tipo) => {
    if (tipo === 'pt') { doc.setFillColor(...color); doc.circle(lx + 1.5, y - 1, 0.9, 'F'); }
    else { doc.setDrawColor(...color); doc.setLineWidth(tipo === 'fino' ? 0.4 : 0.6); if (tipo === 'guion') doc.setLineDashPattern([1.5, 1.2], 0); doc.line(lx, y - 1, lx + 6, y - 1); doc.setLineDashPattern([], 0); }
    texto(txt, lx + 8, y); lx += 8 + doc.getTextWidth(t(txt)) + 6;
  };
  ley(AZUL, 'medido', 'pt'); ley(NARANJA, 'modelo ajustado'); ley(AZUL, 'capas (rho contra profundidad)', 'guion');
  if (g.mejor) ley(VERDE, `curva patrón ${g.mejor.etiqueta}`, 'fino');
  y += 6;
  return y;
}
