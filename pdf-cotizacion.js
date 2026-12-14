// Genera el PDF de una cotización con jsPDF (vendor/jspdf.umd.min.js, licencia MIT).
import { GRUPOS, MODALIDADES, totales, pesos, formatearRut } from './cotizacion.js';
import { svgArmado } from './armador.js';
import { svgADataUrl } from './exportar-svg.js';

let cargando = null;
export function cargarJsPDF() {
  if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  cargando ??= new Promise((ok, err) => {
    const s = document.createElement('script');
    s.src = './vendor/jspdf.umd.min.js';
    s.onload = () => ok(window.jspdf.jsPDF);
    s.onerror = () => { cargando = null; err(new Error('No se pudo cargar el generador de PDF')); };
    document.head.appendChild(s);
  });
  return cargando;
}

// Las fuentes estándar del PDF solo tienen caracteres latinos (WinAnsi)
const t = (s) => String(s ?? '').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/Ω/g, 'ohm').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—€]/g, '');

export function fechaLarga(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
}
export function sumarDias(iso, dias) {
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(y, m - 1, d + Number(dias || 0));
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
}

const AZUL = [15, 61, 94];
const GRIS = [242, 244, 246];
const LINEA = [210, 216, 222];

export async function generarPDF(c, perfil = {}) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const M = 15; const ANCHO = W - 2 * M;
  const tot = totales(c, perfil);
  let y = M;

  const texto = (s, x, yy, o = {}) => doc.text(Array.isArray(s) ? s.map(t) : t(s), x, yy, o);
  const lineas = (s, w) => doc.splitTextToSize(t(s), w);

  // ---------- Encabezado ----------
  let xInfo = M;
  if (perfil.logo) {
    try {
      const props = doc.getImageProperties(perfil.logo);
      const r = props.width / props.height;
      let h = 22; let w = r * h;
      if (w > 40) { w = 40; h = w / r; }
      doc.addImage(perfil.logo, props.fileType || 'PNG', M, y, w, h);
      xInfo = M + w + 5;
    } catch { /* logo inválido: se omite */ }
  }
  doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  texto(perfil.empresa || perfil.nombre || 'Instalador eléctrico', xInfo, y + 5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60);
  const info = [
    perfil.empresa && perfil.nombre ? perfil.nombre : null,
    perfil.rut ? `RUT ${formatearRut(perfil.rut)}` : null,
    perfil.licencia ? `Instalador eléctrico autorizado SEC ${perfil.licencia}` : null,
    [perfil.telefono, perfil.email].filter(Boolean).join(' · ') || null,
    [perfil.direccion, perfil.comuna].filter(Boolean).join(', ') || null,
  ].filter(Boolean);
  info.forEach((l, i) => texto(l, xInfo, y + 10 + i * 4));

  // Recuadro de número
  const bx = W - M - 58;
  doc.setFillColor(...AZUL); doc.roundedRect(bx, y, 58, 26, 2, 2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  texto('COTIZACIÓN', bx + 29, y + 7, { align: 'center' });
  doc.setFontSize(11); texto(`N° ${c.numero}`, bx + 29, y + 13, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
  texto(`Fecha: ${fechaLarga(c.fecha)}`, bx + 29, y + 18.5, { align: 'center' });
  texto(`Válida hasta: ${fechaLarga(sumarDias(c.fecha, c.validez))}`, bx + 29, y + 22.5, { align: 'center' });

  y += Math.max(30, 12 + info.length * 4);
  doc.setDrawColor(...AZUL); doc.setLineWidth(0.6); doc.line(M, y, W - M, y);
  y += 5;

  // ---------- Cliente ----------
  const cl = c.cliente || {};
  doc.setFillColor(...GRIS); doc.rect(M, y, ANCHO, 21, 'F');
  doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
  texto('CLIENTE', M + 3, y + 5);
  doc.setTextColor(30); doc.setFontSize(9);
  const par = (et, val, x, yy) => { doc.setFont('helvetica', 'bold'); texto(et, x, yy); doc.setFont('helvetica', 'normal'); texto(val || '-', x + 19, yy); };
  par('Nombre:', cl.nombre, M + 3, y + 10);
  par('RUT:', cl.rut ? formatearRut(cl.rut) : '', M + 3, y + 14.5);
  par('Dirección:', [cl.direccion, cl.comuna].filter(Boolean).join(', '), M + 3, y + 19);
  par('Teléfono:', cl.telefono, M + 105, y + 10);
  par('Correo:', cl.email, M + 105, y + 14.5);
  y += 26;

  // ---------- Trabajo ----------
  doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  texto(c.tipoTrabajo || 'Trabajo', M, y);
  y += 5;
  if (c.descripcion) {
    doc.setTextColor(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const ls = lineas(c.descripcion, ANCHO);
    texto(ls, M, y); y += ls.length * 4 + 2;
  }

  // ---------- Diagrama unilineal y armado de los tableros (armador.js) ----------
  // Cada dibujo cabe en lo que queda de la página si se puede ver bien (al menos 120 mm de alto); si no, va en una nueva
  const figura = (img, titulo, pie, anchoMax = ANCHO) => {
    const cabe = (yy) => { let w = Math.min(ANCHO, anchoMax); let h = (img.h / img.w) * w; const maxH = Math.min(205, 280 - yy - 22); if (h > maxH) { h = maxH; w = (img.w / img.h) * h; } return { w, h }; };
    if (cabe(y).h < Math.min(120, (img.h / img.w) * Math.min(ANCHO, anchoMax))) { doc.addPage(); y = M; }
    const { w, h } = cabe(y);
    doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    texto(titulo, M, y + 4); y += 7;
    doc.addImage(img.url, 'JPEG', M + (ANCHO - w) / 2, y, w, h); y += h + 3;
    doc.setTextColor(100); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
    const ls = lineas(pie, ANCHO);
    texto(ls, M, y + 2); y += ls.length * 3.4 + 5;
  };
  for (const u of c.unilineales || []) {
    let img = null;
    const w0 = Number(/\swidth="([\d.]+)"/.exec(u.svg || '')?.[1]) || 800; // los unilineales grandes, a no más de 2600 px de ancho
    try { img = await svgADataUrl(u.svg, Math.min(2.5, 2600 / w0), 'image/jpeg', 0.88); } catch (err) { console.error(err); }
    // Los dibujos con su propio pie (armado de los tableros FV) se dejan a su escala: ~0,4 mm por px
    const fv = /fotovolt/i.test(u.titulo || '');
    if (img && u.pie) figura(img, String(u.titulo).toUpperCase(), u.pie, w0 * 0.4);
    else if (img) figura(img, String(u.titulo || 'Diagrama unilineal').toUpperCase(), fv ? 'Diagrama unilineal referencial del sistema fotovoltaico: paneles, strings, protecciones de CC y CA, inversor y conexión a la instalación.' : 'Diagrama unilineal referencial del proyecto (RIC N°18, 6.3.14 y 6.3.15): protecciones, conductores y circuitos de cada tablero.');
  }
  // Salidas a otros tableros (subalimentadores): no son circuitos, pero ocupan el riel
  const contenidoTablero = (a) => {
    const nc = a.circuitos.length; const ns = (a.bloques || []).filter((b) => b.tipo === 'sub').length;
    const pc = `${nc} circuito${nc === 1 ? '' : 's'}`; const ps = `${ns} salida${ns === 1 ? '' : 's'} a tablero${ns === 1 ? '' : 's'}`;
    return ns && nc ? `${pc} y ${ps}` : ns ? ps : pc;
  };
  for (const a of c.tableros || []) {
    let img = null;
    try { img = await svgADataUrl(svgArmado(a, { fondo: '#ffffff' }), 2, 'image/jpeg', 0.85); } catch (err) { console.error(err); }
    if (img) figura(img, `TABLERO: ${String(a.nombre || '').toUpperCase()}`, `${contenidoTablero(a)} · ${a.filas} riel${a.filas > 1 ? 'es' : ''} de ${a.porFila} módulos, ${String(a.libre).replace('.', ',')} libres de reserva · gabinete aprox. ${a.dims.ancho} x ${a.dims.alto} mm. Dibujo referencial del armado; cables según RIC N°04 (fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco, protección verde/amarillo).`);
  }
  if (((c.tableros || []).length || (c.unilineales || []).length) && y > 240) { doc.addPage(); y = M; }

  // ---------- Tabla de ítems ----------
  const col = { desc: M + 2, unid: M + 93, cant: M + 118, pu: M + 149, tot: W - M - 2 }; // cant, pu y tot alineados a la derecha
  const DESC_W = 87;
  const pie = () => {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(120); doc.setFont('helvetica', 'normal');
      texto(`Cotización N° ${c.numero}${perfil.empresa || perfil.nombre ? ` · ${perfil.empresa || perfil.nombre}` : ''}`, M, 289);
      texto(`Página ${i} de ${n}`, W - M, 289, { align: 'right' });
    }
  };
  const encabezadoTabla = () => {
    doc.setFillColor(...AZUL); doc.rect(M, y, ANCHO, 7, 'F');
    doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
    texto('Descripción', col.desc, y + 4.8); texto('Unid.', col.unid, y + 4.8);
    texto('Cant.', col.cant, y + 4.8, { align: 'right' }); texto('P. unitario', col.pu, y + 4.8, { align: 'right' });
    texto('Total', col.tot, y + 4.8, { align: 'right' });
    y += 7;
  };
  const salto = (h) => { if (y + h > 280) { doc.addPage(); y = M; encabezadoTabla(); } };

  encabezadoTabla();
  for (const [g, nombre] of Object.entries(GRUPOS)) {
    const its = (c.items || []).filter((i) => (i.grupo || 'mat') === g && (i.desc || i.cant || i.precio));
    if (!its.length) continue;
    salto(14);
    doc.setFillColor(...GRIS); doc.rect(M, y, ANCHO, 6, 'F');
    doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
    texto(nombre.toUpperCase(), col.desc, y + 4.2); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setTextColor(30); doc.setFontSize(8.5);
    for (const i of its) {
      const ls = lineas(i.desc || '', DESC_W);
      const h = Math.max(6, ls.length * 3.8 + 2.4);
      salto(h);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(30); doc.setFontSize(8.5);
      texto(ls, col.desc, y + 4.2);
      texto(i.unidad || '', col.unid, y + 4.2);
      texto(String(i.cant ?? '').replace('.', ','), col.cant, y + 4.2, { align: 'right' });
      texto(i.precio === '' || i.precio == null ? '' : pesos(i.precio), col.pu, y + 4.2, { align: 'right' });
      texto(pesos((Number(i.cant) || 0) * (Number(i.precio) || 0)), col.tot, y + 4.2, { align: 'right' });
      y += h;
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.line(M, y, W - M, y);
    }
    const recs = g === 'mo' ? tot.recargos.filter((r) => r.monto) : [];
    for (const r of recs) {
      const ls = lineas(`Recargo: ${r.nombre} (${String(r.pct).replace('.', ',')}% sobre la mano de obra)`, DESC_W);
      const h = Math.max(6, ls.length * 3.8 + 2.4);
      salto(h);
      doc.setFont('helvetica', 'italic'); doc.setTextColor(30); doc.setFontSize(8.5);
      texto(ls, col.desc, y + 4.2);
      texto('%', col.unid, y + 4.2);
      texto(String(r.pct).replace('.', ','), col.cant, y + 4.2, { align: 'right' });
      texto(pesos(r.monto), col.tot, y + 4.2, { align: 'right' });
      y += h;
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.line(M, y, W - M, y);
    }
    salto(6);
    doc.setFont('helvetica', 'bold'); doc.setTextColor(30); doc.setFontSize(8.5);
    texto(`Subtotal ${nombre.split(' (')[0].toLowerCase()}`, col.pu, y + 4.2, { align: 'right' });
    texto(pesos(tot.sub[g] + recs.reduce((a, r) => a + r.monto, 0)), col.tot, y + 4.2, { align: 'right' }); y += 8;
  }

  // ---------- Totales ----------
  const filas = [['Subtotal', pesos(tot.subtotal)]];
  if (tot.descuento) filas.push([`Descuento (${String(tot.pctDesc).replace('.', ',')}%)`, `- ${pesos(tot.descuento)}`]);
  if (tot.modalidad === 'factura') filas.push(['Neto', pesos(tot.neto)], ['IVA 19%', pesos(tot.iva)]);
  if (tot.modalidad === 'honorarios') filas.push(['Total bruto', pesos(tot.bruto)], [`Retención ${String(tot.pctRet).replace('.', ',')}%`, `- ${pesos(tot.retencion)}`], ['Líquido a recibir', pesos(tot.liquido)]);
  const hTot = filas.length * 5.5 + 10;
  if (y + hTot > 280) { doc.addPage(); y = M; }
  const tx = W - M - 80;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(30);
  for (const [a, b] of filas) { texto(a, tx + 2, y + 4); texto(b, W - M - 2, y + 4, { align: 'right' }); y += 5.5; }
  doc.setFillColor(...AZUL); doc.rect(tx, y, 80, 8, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  texto(tot.modalidad === 'honorarios' ? 'TOTAL A PAGAR (BRUTO)' : 'TOTAL', tx + 2, y + 5.5);
  texto(pesos(tot.total), W - M - 2, y + 5.5, { align: 'right' });
  y += 10;
  doc.setTextColor(110); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
  texto(t(MODALIDADES[tot.modalidad]), W - M, y + 2, { align: 'right' });
  y += 7;

  // ---------- Condiciones ----------
  const conds = String(c.condiciones || '').split('\n').map((s) => s.trim()).filter(Boolean);
  if (conds.length) {
    if (y + 12 > 280) { doc.addPage(); y = M; }
    doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
    texto('CONDICIONES', M, y); y += 5;
    doc.setTextColor(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    texto(`• Cotización válida por ${c.validez} días, hasta el ${fechaLarga(sumarDias(c.fecha, c.validez))}.`, M, y); y += 4.2;
    for (const cd of conds) {
      const ls = lineas(`• ${cd}`, ANCHO);
      if (y + ls.length * 4 > 280) { doc.addPage(); y = M; }
      texto(ls, M, y); y += ls.length * 4 + 0.4;
    }
  }

  // ---------- Firmas ----------
  y += 22;
  if (y > 272) { doc.addPage(); y = M + 22; }
  doc.setDrawColor(120); doc.setLineWidth(0.3);
  doc.line(M + 5, y, M + 75, y); doc.line(W - M - 75, y, W - M - 5, y);
  doc.setFontSize(8); doc.setTextColor(60);
  texto('Firma y timbre del instalador', M + 40, y + 4, { align: 'center' });
  texto(perfil.nombre || perfil.empresa || '', M + 40, y + 8, { align: 'center' });
  texto('Aceptación del cliente', W - M - 40, y + 4, { align: 'center' });
  texto('Nombre, RUT, firma y fecha', W - M - 40, y + 8, { align: 'center' });

  pie();
  return doc;
}

export function nombreArchivo(c) {
  const cli = (c.cliente?.nombre || 'cliente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  return `Cotizacion-${c.numero}-${cli}.pdf`;
}
