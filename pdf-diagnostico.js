// Informe de diagnóstico para el cliente (Fallas domiciliarias) con jsPDF: síntomas, lo revisado, la medición
// de tensión con carga, la causa encontrada, el trabajo realizado y las recomendaciones.
import { cargarJsPDF, fechaLarga } from './pdf-cotizacion.js';
import { formatearRut } from './cotizacion.js';
import { revisadoDiagnostico, analizarTensionInforme } from './fallas-casa.js';

const MAPA = { 'Ω': 'ohm', '≤': '<=', '≥': '>=', '−': '-', '→': '->', '≈': '~', '…': '...', '“': '"', '”': '"', 'Δ': 'D', '·': '·' };
const t = (s) => String(s ?? '').replace(/[Ω≤≥−→≈…“”Δ]/g, (c) => MAPA[c]).replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—€]/g, '');
const fmt = (x, d = 1) => (x == null || !Number.isFinite(x) ? '-' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const coma = (v) => (v === '' || v == null ? '' : String(v).replace('.', ','));
const AZUL = [15, 61, 94]; const LINEA = [210, 216, 222]; const VERDE = [29, 122, 70]; const ROJO = [179, 38, 30]; const NARANJA = [176, 100, 0];

export function nombreArchivoDiagnostico(d) {
  const cli = (d.cliente?.nombre || 'cliente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'cliente';
  return `Informe-diagnostico-${cli}-${d.fecha}.pdf`;
}

export async function generarPDFDiagnostico(d, perfil = {}) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const H = 297; const M = 15; const ANCHO = W - 2 * M; const BAJO = H - 18;
  const texto = (s, x, yy, o = {}) => doc.text(Array.isArray(s) ? s.map(t) : t(s), x, yy, o);
  let y = M;
  const salto = (h) => { if (y + h > BAJO) { doc.addPage(); y = M; } };
  const titulo = (s) => { salto(16); y += 5; doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); texto(s.toUpperCase(), M, y); y += 1.5; doc.setDrawColor(...AZUL); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 5; };
  const parrafo = (s, o = {}) => {
    doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 9.5); doc.setTextColor(...(o.color || [30, 30, 30]));
    for (const l of doc.splitTextToSize(t(s), ANCHO - (o.sangria || 0))) { salto(5); doc.text(l, M + (o.sangria || 0), y); y += 4.4; }
    y += o.sep ?? 1.5;
  };
  const vineta = (s) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(30);
    const ls = doc.splitTextToSize(t(s), ANCHO - 6);
    ls.forEach((l, i) => { salto(5); if (i === 0) doc.text('•', M + 1.5, y); doc.text(l, M + 6, y); y += 4.4; });
    y += 0.8;
  };
  const kv = (filas) => {
    doc.setFontSize(9.5);
    for (const [k, v] of filas) {
      if (v == null || v === '') continue;
      salto(6);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(90); texto(k, M, y);
      doc.setFont('helvetica', 'bold'); doc.setTextColor(30);
      const ls = doc.splitTextToSize(t(v), ANCHO - 55); doc.text(ls, M + 55, y);
      y += Math.max(1, ls.length) * 4.4 + 0.6;
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.1); doc.line(M, y - 3.2, W - M, y - 3.2);
    }
    y += 2;
  };

  // ---------- Encabezado ----------
  let xInfo = M;
  if (perfil.logo) {
    try {
      const pr = doc.getImageProperties(perfil.logo); const r = pr.width / pr.height;
      let h = 20; let w = r * h; if (w > 38) { w = 38; h = w / r; }
      doc.addImage(perfil.logo, pr.fileType || 'PNG', M, y, w, h); xInfo = M + w + 5;
    } catch { /* logo inválido */ }
  }
  doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  texto(perfil.empresa || perfil.nombre || 'Instalador eléctrico', xInfo, y + 5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60);
  const info = [perfil.empresa && perfil.nombre ? perfil.nombre : null, perfil.rut ? `RUT ${formatearRut(perfil.rut)}` : null,
    perfil.licencia ? `Instalador eléctrico autorizado SEC ${perfil.licencia}` : null, [perfil.telefono, perfil.email].filter(Boolean).join(' · ') || null].filter(Boolean);
  info.forEach((l, i) => texto(l, xInfo, y + 10 + i * 4));
  const bx = W - M - 62;
  doc.setFillColor(...AZUL); doc.roundedRect(bx, y, 62, 22, 2, 2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  texto('INFORME DE DIAGNÓSTICO', bx + 31, y + 7, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
  texto('Instalación eléctrica', bx + 31, y + 12, { align: 'center' });
  texto(`Fecha: ${fechaLarga(d.fecha)}`, bx + 31, y + 17, { align: 'center' });
  y += Math.max(27, 12 + info.length * 4);
  doc.setDrawColor(...AZUL); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 4;

  // ---------- Cliente ----------
  titulo('Cliente e instalación');
  const cl = d.cliente || {};
  kv([['Cliente', cl.nombre || '-'], ['RUT', cl.rut ? formatearRut(cl.rut) : ''], ['Dirección', [cl.direccion, cl.comuna].filter(Boolean).join(', ')]]);

  // ---------- Síntomas y revisión ----------
  const rev = revisadoDiagnostico(d);
  if (rev.length) {
    titulo('Problema informado y revisión');
    for (const f of rev) {
      parrafo(f.titulo, { bold: true, sep: 1 });
      if (f.pasos.length) { parrafo('Se revisó:', { color: [90, 90, 90], size: 9, sep: 0.5 }); f.pasos.forEach(vineta); }
      y += 1;
    }
  }

  // ---------- Tensión con carga ----------
  const tens = d.conTension ? d.tension : null;
  const r = analizarTensionInforme(tens);
  if (r) {
    titulo('Medición de tensión con carga');
    const tn = tens.esquema !== 'TT';
    const donde = { enchufe: 'Enchufe', tablero: 'Tablero general', empalme: 'Salida del medidor' }[tens.donde] || tens.donde;
    kv([
      ['Esquema y punto de medida', `${tn ? 'TN-S (neutralización)' : 'TT'} · ${donde}`],
      ['Fase-neutro sin carga', `${coma(tens.V0)} V`], ['Fase-neutro con carga', `${coma(tens.Vc)} V`],
      ['Corriente con carga', tens.I ? `${coma(tens.I)} A` : ''],
      [tn ? 'Corriente en la bajada a tierra' : 'Fase-tierra con carga', tn ? (tens.Ipe ? `${coma(tens.Ipe)} A` : '') : (tens.Vlt ? `${coma(tens.Vlt)} V` : '')],
      ['Neutro-tierra con carga', tens.Vnt ? `${coma(tens.Vnt)} V` : ''],
      ['Caída', `${fmt(r.dV)} V (${fmt(r.pct)} %)`], ['Rango permitido', `${fmt(r.vmin)} a ${fmt(r.vmax)} V (${tens.rural === 'si' ? 'rural, ±10 %' : 'urbana, ±7,5 %'})`],
      ['Impedancia aparente del lazo', r.Z != null ? `${fmt(r.Z, 2)} Ω` : ''],
    ]);
    const est = { ok: ['Caída normal', VERDE], atencion: ['Caída alta', NARANJA], falla: ['Caída excesiva: hay falla', ROJO] }[r.nivel];
    parrafo(`Resultado: ${est[0]}`, { bold: true, color: est[1], sep: 1 });
    r.hallazgos.forEach(vineta);
  }

  // ---------- Causa, trabajo y recomendaciones ----------
  if (String(d.causa || '').trim()) { titulo('Causa encontrada'); parrafo(d.causa); }
  if (String(d.trabajo || '').trim()) { titulo('Trabajo realizado'); parrafo(d.trabajo); }
  if (String(d.recomendaciones || '').trim()) { titulo('Recomendaciones'); parrafo(d.recomendaciones); }

  const refs = [...new Set(rev.map((f) => f.ric).filter(Boolean))];
  if (refs.length || r) {
    y += 2;
    const refTension = r && !refs.some((x) => x.includes('RIC N°03, 5.1.3')) ? 'RIC N°03, 5.1.3; NT de Calidad de Servicio para Sistemas de Distribución, art. 3-1' : null;
    parrafo(`Referencias: ${[...refs, refTension].filter(Boolean).join(' · ')}`, { size: 8, color: [100, 100, 100] });
  }
  parrafo('Trabajos con la instalación desenergizada y bloqueada según las 5 reglas de oro (RIC N°17, 6.3.2). La acometida, el empalme y el medidor son de la distribuidora: cualquier falla en ellos se informa a la empresa.', { size: 8, color: [100, 100, 100] });

  // ---------- Firma ----------
  salto(30); y += 14;
  doc.setDrawColor(80); doc.setLineWidth(0.3); doc.line(W - M - 75, y, W - M - 10, y);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60);
  texto(perfil.nombre || 'Instalador eléctrico', W - M - 42.5, y + 4.5, { align: 'center' });
  texto(perfil.licencia ? `Licencia SEC ${perfil.licencia}` : 'Nombre, RUT y firma', W - M - 42.5, y + 8.5, { align: 'center' });

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(140); texto(`Página ${i} de ${n}`, W - M, H - 8, { align: 'right' }); }
  return doc;
}
