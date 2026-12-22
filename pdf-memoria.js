// PDF de la memoria de cálculo con jsPDF (vendor/jspdf.umd.min.js, licencia MIT).
import { cargarJsPDF } from './pdf-cotizacion.js';
import { METODOS } from './data.js';
import { ELECTRODOS, medicionesDe } from './memoria.js';
import * as RIC from './pdf-memoria-ric.js';
import { ikTableros } from './memoria-ric.js';
import * as SEV from './sev.js';
import { graficoSEV } from './pdf-sev.js';
import { geometriaDesdeMemoria, escenaPlanta, escena3D, dibujarPDF, textoResumen } from './malla-vista.js';
import { bancoMemoria, unilinealDesdeMemoria, proteccionesTableros } from './pasos.js';
import { tablerosDesdeMemoria, armar, svgArmado } from './armador.js';
import { unilinealArbol } from './unilineal-arbol.js';
import { svgADataUrl } from './exportar-svg.js';
import { figuraBanco, pdfBanco } from './banco-esquema.js';

// Las fuentes estándar del PDF solo tienen caracteres latinos (WinAnsi)
const MAPA = { 'Ω': 'ohm', 'φ': 'phi', 'η': 'eta', 'ρ': 'rho', '≤': '<=', '≥': '>=', 'Σ': 'Suma', 'π': 'pi', 'ω': 'w', '∞': 'inf', '−': '-', '→': '->', 'Δ': 'D', '…': '...', '“': '"', '”': '"', '‘': "'", '’': "'" };
const t = (s) => String(s ?? '').replace(/√\(/g, 'raíz(').replace(/√([A-Za-z0-9]+)/g, 'raíz($1)').replace(/[Ωφηρ≤≥Σπω∞−→Δ…“”‘’]/g, (c) => MAPA[c]).replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—€]/g, '');
const fmt = (x, d = 2) => (x == null || Number.isNaN(x) || !Number.isFinite(x) ? '-' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const AZUL = [15, 61, 94];
const GRIS = [242, 244, 246];
const LINEA = [210, 216, 222];

export function nombreArchivoMemoria(m) {
  const p = (m.info?.proyecto || 'proyecto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'proyecto';
  return `Memoria-de-calculo-${p}.pdf`;
}

export async function generarPDFMemoria(m, r) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const H = 297; const M = 15; const ANCHO = W - 2 * M;
  let y = M;
  const nueva = () => { doc.addPage(); y = M; };
  const espacio = (h) => { if (y + h > H - 16) nueva(); };
  const texto = (s, x, yy, o) => doc.text(Array.isArray(s) ? s.map(t) : t(s), x, yy, o);

  let num = 0;
  const h1n = (s) => { espacio(14); y += 3; doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...AZUL); texto(s, M, y); y += 2; doc.setDrawColor(...AZUL); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 5; doc.setTextColor(30); };
  const h1 = (s) => h1n(`${++num}. ${s.replace(/^\d+\.\s*/, '')}`);
  const h2 = (s) => { espacio(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(30); texto(s, M, y); y += 5; };
  const p = (s, o = {}) => {
    doc.setFont('helvetica', o.bold ? 'bold' : o.mono ? 'courier' : 'normal'); doc.setFontSize(o.size || 9); doc.setTextColor(o.gris ? 100 : 30);
    const ls = doc.splitTextToSize(t(s), ANCHO);
    for (const l of ls) { espacio(4.5); doc.text(l, M, y); y += 4.2; }
    y += o.sep ?? 1.5;
  };
  const kv = (filas) => {
    doc.setFontSize(9);
    for (const [k, v] of filas) {
      espacio(5);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(60); texto(k, M, y);
      const wk = doc.getTextWidth(t(k));
      doc.setFont('helvetica', 'bold'); doc.setTextColor(30);
      // Si nombre y valor no caben en una línea, el valor sigue debajo, alineado a la derecha
      if (wk + doc.getTextWidth(t(v)) > ANCHO - 4) {
        for (const l of doc.splitTextToSize(t(v), ANCHO * 0.75)) { y += 4.2; espacio(5); doc.text(l, W - M, y, { align: 'right' }); }
      } else texto(v, W - M, y, { align: 'right' });
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.1); doc.line(M, y + 1.5, W - M, y + 1.5);
      y += 5.2;
    }
    y += 2;
  };
  // Tabla con encabezado repetido en cada página. anchos en fracciones del ancho útil.
  const tabla = (cab, filas, anchos, o = {}) => {
    const ws = anchos.map((a) => a * ANCHO);
    const alinear = (i) => (i === 0 || o.izq?.includes(i) ? 'left' : 'right');
    const fila = (celdas, estilo) => {
      doc.setFontSize(o.size || 8);
      doc.setFont('helvetica', estilo === 'cab' || estilo === 'tot' ? 'bold' : 'normal');
      const lineas = celdas.map((c, i) => doc.splitTextToSize(t(c), ws[i] - 2));
      const h = Math.max(...lineas.map((l) => l.length)) * 3.6 + 1.8;
      if (y + h > H - 16) {
        nueva();
        if (estilo !== 'cab') fila(cab, 'cab');
        doc.setFontSize(o.size || 8);
        doc.setFont('helvetica', estilo === 'cab' || estilo === 'tot' ? 'bold' : 'normal');
      }
      if (estilo === 'cab') { doc.setFillColor(...AZUL); doc.rect(M, y - 3.2, ANCHO, h, 'F'); doc.setTextColor(255); }
      else if (estilo === 'tot') { doc.setFillColor(...GRIS); doc.rect(M, y - 3.2, ANCHO, h, 'F'); doc.setTextColor(30); }
      else doc.setTextColor(30);
      let x = M;
      lineas.forEach((l, i) => {
        const xx = alinear(i) === 'left' ? x + 1 : x + ws[i] - 1;
        doc.text(l, xx, y, { align: alinear(i) });
        x += ws[i];
      });
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.1); doc.line(M, y - 3.2 + h, W - M, y - 3.2 + h);
      y += h;
    };
    espacio(12);
    fila(cab, 'cab');
    filas.forEach((f) => fila(f.celdas || f, f.tot ? 'tot' : ''));
    y += 3;
  };

  const info = m.info || {};
  const d = r.tab.datos;

  // ---------- Portada ----------
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(...AZUL);
  texto('MEMORIA DE CÁLCULO', M, y + 4); y += 11;
  doc.setFontSize(11); doc.setTextColor(30); texto(info.proyecto || 'Proyecto eléctrico', M, y); y += 7;
  // Ayudantes para las secciones del RIC N°18 (pdf-memoria-ric.js)
  const c = { doc, M, W, H, ANCHO, h1, h2, p, kv, tabla, fmt, espacio, texto, getY: () => y, setY: (v) => { y = v; } };
  const ik = ikTableros(r);
  RIC.portada(c, m);
  RIC.descripcion(c, m, r);
  RIC.suministro(c, m, r);

  // ---------- 2. Cuadro de cargas ----------
  h1('2. Cuadro de cargas');
  p('Corriente: trifásica I = P / (√3 · V · cos φ), monofásica I = P / (V · cos φ). En motores P es la potencia absorbida, P = P eje / η. Potencia reactiva Q = P · tan φ.', { gris: true });
  for (const tb of r.tab.tableros) {
    if (!tb.circ.length) continue;
    h2(`${tb.nombre}`);
    tabla(['Circuito', 'F', 'Cant.', 'Centros', 'W c/u', 'FP', 'η', 'P kW', 'I A', 'Q kvar'],
      [...tb.circ.map((c) => [c.nombre || 'Circuito', c.tri ? '3' : '1', fmt(c.cant, 0), fmt(c.centros, 0), fmt(c.Wu, 0), fmt(c.fp), fmt(c.eta), fmt(c.P / 1000, 2), fmt(c.I, 2), fmt(c.Q / 1000, 2)]),
        { celdas: ['Total instalado', '', '', '', '', '', '', fmt(tb.Pinst / 1000, 2), '', fmt(tb.Qinst / 1000, 2)], tot: true }],
      [0.3, 0.04, 0.06, 0.08, 0.09, 0.07, 0.07, 0.09, 0.1, 0.1]);
    if (tb.tablero.nota) p(tb.tablero.nota, { gris: true, size: 8 });
  }

  // ---------- 3. Factor de potencia ----------
  const f = r.tab.fp;
  h1('3. Factor de potencia');
  if (!d.banco && f.cumple) {
    kv([
      ['Potencia activa de demanda P', `${fmt(r.tab.P / 1000, 2)} kW`],
      ['Potencia reactiva Q', `${fmt(r.tab.Q / 1000, 2)} kvar`],
      ['Potencia aparente S = √(P² + Q²)', `${fmt(f.S / 1000, 2)} kVA`],
      ['Factor de potencia FP = P / S', fmt(f.fp, 3)],
    ]);
    p('El factor de potencia cumple el mínimo de 0,93 inductivo que la norma técnica de calidad de servicio para sistemas de distribución (art. 3-10) pide en el empalme: no se requiere banco de condensadores.');
  } else kv([
    ['Potencia activa de demanda P', `${fmt(r.tab.P / 1000, 2)} kW`],
    ['Potencia reactiva Q', `${fmt(r.tab.Q / 1000, 2)} kvar`],
    ['Potencia aparente S = √(P² + Q²)', `${fmt(f.S / 1000, 2)} kVA`],
    ['Factor de potencia FP = P / S', `${fmt(f.fp, 3)} (${f.cumple ? 'cumple' : 'no cumple'} el mínimo de 0,93 inductivo de la norma técnica de distribución, art. 3-10)`],
    [`Banco para FP ${fmt(d.fpObj)}: Qc = P · (tan φ1 − tan φ2)`, `${fmt(f.Qc / 1000, 2)} kvar`],
    ['Banco mínimo para FP 0,93', `${fmt(f.Qc93 / 1000, 2)} kvar`],
    ['Condensador por fase en triángulo: C = Qc / (3 · V² · ω)', `${fmt(f.Ctri, 1)} µF`],
    ['Condensador por fase en estrella: C = Qc / (V² · ω)', `${fmt(f.Cest, 1)} µF`],
  ]);
  // Banco normalizado, su circuito desde el tablero general y su esquema (RIC N°07, 6.2.4 a 6.2.6)
  const bco = bancoMemoria(r);
  if (bco) {
    const nomTG = r.tab.tableros.find((x) => x.id === bco.tablero)?.nombre || 'tablero general';
    const pasos = bco.automatico && bco.escalones ? bco.escalones.pasos : null;
    h2(`Banco de condensadores en el ${nomTG}`);
    kv([
      ['Banco normalizado', `${fmt(bco.kvar, 1)} kvar (calculado ${fmt(bco.Qc, 1)} kvar) -> FP ${fmt(bco.fpFinal, 3)}${bco.capacitivo ? ' capacitivo' : ''}`],
      ['Tipo', pasos ? `Automático, ${pasos.length} escalones: ${pasos.map((x) => fmt(x, 1)).join(' + ')} kvar, con regulador` : 'Fijo'],
      ['Corriente nominal In = Q / (√3 · V)', `${fmt(bco.In, 1)} A`],
      ['Conductores y desconexión >= 135 % de In (RIC N°07, 6.2.4 y 6.2.6)', `${fmt(bco.I135, 1)} A`],
      ['Protección en cada fase (6.2.5)', bco.prot ? `3×${bco.prot} A curva ${bco.curva}` : '-'],
      [`Conductor (tabla 4.4, método del ${nomTG})`, bco.S ? `3×${fmt(bco.S, 2)} mm² + T · Iz ${fmt(bco.Iz, 0)} A` : 'ninguna sección alcanza'],
      ['Conexión y descarga', 'Resistencias de inserción (6.1.4) y de descarga a 75 V en 3 minutos (6.2.2); carcasa a tierra (6.1.3)'],
    ]);
    const anchoB = Math.min(ANCHO, 175); const altoB = anchoB * (figuraBanco({ ...bco, pasos }).H / figuraBanco({ ...bco, pasos }).W);
    espacio(altoB + 4);
    y += pdfBanco(doc, { ...bco, pasos }, M, y, anchoB, altoB, t) + 3;
  }

  // ---------- 4. Alimentadores y caída de tensión ----------
  h1('4. Alimentadores y caída de tensión');
  p(`Ic = k · In (k = 1,25 con motores, RIC N°07); se elige el disyuntor inmediatamente superior; It = I disyuntor / (ft · fa · fs)${r.tab.tableros.some((t) => t.alim.fEx < 1) ? ', con 0,85 más en los alimentadores que pasan por áreas clasificadas (RIC N°12, 11.1.5)' : ''}; la sección se obtiene de la tabla 4.4 del RIC N°04 según el método de instalación. Caída de tensión ΔV = k · I · L · (ρ / S · cos φ + x · sen φ), con k = √3 en trifásico y 2 en monofásico, ρ a la temperatura de servicio del conductor y x la reactancia del cable (IEC 60364-5-52, anexo G); máximo 3 % hasta cada tablero y 5 % hasta el punto más lejano (RIC N°03, 5.1.3)${d.ric14 ? '; por el RIC N°14 (5.1), 2 % en alimentadores y 3 % en cada ramal' : ''}.`, { gris: true });
  const nombre = (id) => r.tab.tableros.find((x) => x.id === id)?.nombre || 'Empalme';
  tabla(['Tablero', 'Desde', 'P dem. kW', 'FP', 'In A', 'Ic A', 'Disy. A', 'ft·fa·fs', 'It A', 'Mét.', 'Sección', 'L m', 'ΔV %', 'Acum. %'],
    r.tab.tableros.map((tb) => {
      const a = tb.alim; const tt = tb.tablero;
      return [tb.nombre, tb.desde ? nombre(tb.desde) : 'Empalme', fmt(tb.Pd / 1000, 2), fmt(a.fp, 2), fmt(a.In, 1), fmt(a.Ic, 1), a.Id ?? '-', fmt(a.ft * a.fa * a.fs * a.fEx, 2), fmt(a.It, 1), tt.metodo || 'B1', a.S == null ? '-' : `${fmt(a.S)} mm²`, fmt(Number(String(tt.L || 0).replace(',', '.')), 0), fmt(a.pct, 2), fmt(tb.pctAcum, 2)];
    }), [0.12, 0.1, 0.07, 0.05, 0.07, 0.07, 0.06, 0.07, 0.07, 0.05, 0.09, 0.05, 0.06, 0.07], { size: 7 });
  const conN = r.tab.tableros.filter((tb) => tb.tablero.fases !== '1' && tb.alim.S && tb.alim.kN);
  if (conN.length) p(`Neutro de los alimentadores trifásicos: ${conN.map((tb) => `${tb.nombre}, ${tb.alim.Sn ? `${fmt(tb.alim.Sn)} mm²` : 'conductores en paralelo'}${tb.alim.kN > 1 ? ' (50 % mayor que la fase o más)' : ' (igual a la fase)'}`).join('; ')}. Con cargas no lineales sin filtros, como iluminación LED, computadores o variadores, el neutro es al menos 50 % mayor que la fase (RIC N°04, 5.3; RIC N°03, 6.4.3 a); con cargas lineales o con filtros en cada carga, igual a la fase (RIC N°03, 6.4.2 y 6.4.3 b).`, { gris: true, size: 8 });
  const metodos = [...new Set(r.tab.tableros.map((tb) => tb.tablero.metodo || 'B1'))];
  p(`Métodos: ${metodos.map((k) => METODOS[k] || k).join('; ')}.`, { gris: true, size: 8 });
  const conCaida = r.tab.tableros.flatMap((tb) => tb.circ.filter((c) => c.caida).map((c) => [`${tb.nombre}: ${c.nombre || 'Circuito'}`, `${fmt(c.L)} m`, `${fmt(c.Sc)} mm²`, fmt(c.I, 2), fmt(c.caida.pct, 2), fmt(c.pctTotal, 2), c.cumpleCirc ? 'Cumple' : 'No cumple']));
  if (conCaida.length) {
    h2('Caída de tensión en circuitos');
    tabla(['Circuito', 'L', 'S', 'I A', 'ΔV %', 'Total %', '<= 5 %'], conCaida, [0.36, 0.09, 0.11, 0.1, 0.1, 0.11, 0.13]);
  }

  // ---------- 5. Cortocircuito ----------
  if (r.cc && r.cc.modo === 'empalme') {
    const c = r.cc;
    h1('5. Cortocircuito');
    tabla(['Elemento', 'R mohm', 'X mohm'], [
      [`Red hasta el empalme: Ik = ${fmt(c.IkEmp, 2)} kA (informada por la distribuidora); Z = c · U / (${c.tri ? '√3 · ' : ''}Ik)`, '0', fmt(c.Zup, 2)],
      ...c.cables.map((k) => [`${k.nombre}: ${fmt(k.L)} m, ${fmt(k.S)} mm², R = ${c.tri ? '' : '2 · '}ρ · L / S, X = ${c.tri ? '' : '2 · '}${fmt(k.x, 3)} · L`, fmt(k.R, 2), fmt(k.X, 2)]),
      { celdas: [`Total: Z = ${fmt(c.Z, 2)} mohm`, fmt(c.R, 2), fmt(c.X, 2)], tot: true },
    ], [0.7, 0.15, 0.15]);
    p(`Ik = c · U / (${c.tri ? '√3 · ' : ''}Z), con c = ${fmt(c.c)} y U = ${fmt(c.U, 0)} V${c.tri ? '' : ' (falla fase-neutro)'}.`, { gris: true });
    kv(c.puntos.map((q) => [q.nombre, `${fmt(q.Ik, 2)} kA`]));
    p(`Protección o limitador del empalme: poder de corte de ${fmt(1.2 * c.IkEmp, 2)} kA o más, 1,2 veces la corriente de cortocircuito de ese punto (RIC N°01, 8.2).`, { gris: true });
  } else if (r.cc) {
    const c = r.cc;
    h1('5. Cortocircuito');
    tabla(['Elemento', 'R mohm', 'X mohm'], [
      [`Red: Sk = √3 · U · Ik = ${fmt(c.Skred / 1e6, 1)} MVA; X = U2² / Sk`, fmt(c.Rred, 2), fmt(c.Xred, 3)],
      [`Transformador: Z = ucc · U2² / S = ${fmt(c.Zt, 2)}; R = Pcu / (3 · I2²); X = √(Z² − R²)`, fmt(c.Rt, 2), fmt(c.Xt, 2)],
      ...c.cables.map((k) => [`${k.nombre}: ${fmt(k.L)} m, ${fmt(k.S)} mm², R = ρ · L / S, X = ${fmt(k.x, 3)} · L`, fmt(k.R, 2), fmt(k.X, 2)]),
      { celdas: [`Total: Z = ${fmt(c.Z, 2)} mohm`, fmt(c.R, 2), fmt(c.X, 2)], tot: true },
    ], [0.7, 0.15, 0.15]);
    p(`Ik3 = c · U2 / (√3 · Z), con c = ${fmt(c.c)}.`, { gris: true });
    kv(c.puntos.map((q) => [q.nombre, `${fmt(q.Ik, 2)} kA`]));
  }
  if (r.arco?.length) {
    p(`Riesgo de arco eléctrico en cada punto (NFPA 70E, anexo D, como referencia), a 455 mm y con ${fmt(r.arco[0].t, 2)} s de despeje de la protección de aguas arriba:`, { gris: true });
    tabla(['Punto', 'cal/cm2', 'Limite de arco', 'Ropa minima'], r.arco.map((q) => [q.nombre, fmt(q.E, 2), q.AFB >= 1000 ? `${fmt(q.AFB / 1000, 2)} m` : `${fmt(q.AFB, 0)} mm`, q.rating ? `${q.rating} cal/cm2` : q.nivel === 0 ? 'Sin arc rating' : 'Desenergizar']), [0.46, 0.14, 0.2, 0.2]);
  }

  RIC.poderCorte(c, m, r, ik);
  RIC.protecciones(c, m, r, ik);
  RIC.selectividad(c, m, r, ik);
  RIC.barras(c, m, r, ik);
  RIC.tablerosRIC02(c, m, r, ik);

  // ---------- Diagrama unilineal (el mismo de la pantalla, con diferenciales, peines y luces piloto) ----------
  try {
    const u = unilinealDesdeMemoria(m, r);
    const svg = unilinealArbol(u.d, u.r, { origen: 'la memoria de cálculo', tinta: '#14202b', fondo: '#ffffff', escala: 1 });
    // Como en la cotización: JPEG y a no más de 2600 px de ancho. En PNG, jsPDF lo guarda sin comprimir y con
    // 6 tableros el PDF pasaba de 60 MB, más de lo que el teléfono alcanza a guardar o compartir.
    const w0 = Number(/\swidth="([\d.]+)"/.exec(svg || '')?.[1]) || 800;
    const img = await svgADataUrl(svg, Math.min(2.5, 2600 / w0), 'image/jpeg', 0.88);
    if (img) {
      let w = ANCHO; let h = (img.h / img.w) * w;
      const maxH = H - 16 - M - 14;
      if (h > maxH) { h = maxH; w = (img.w / img.h) * h; }
      espacio(h + 14); // el título va en la misma página que el dibujo
      h1('Diagrama unilineal');
      doc.addImage(img.url, 'JPEG', M, y, w, h);
      y += h + 3;
      p('Diagrama referencial generado desde esta memoria. Completar marcas, tipo de diferencial y valores medidos (RIC N°18, 6.3.15).', { gris: true, size: 8 });
    }
  } catch (e) { console.error(e); }

  // ---------- Armado de los tableros (vista frontal, riel DIN, peines y cables) ----------
  try {
    const as = tablerosDesdeMemoria(m, r, proteccionesTableros(m, r)).map((t) => armar(t, m.armador?.[t.id] || {}));
    let titulo = false;
    for (const a of as) {
      const img = await svgADataUrl(svgArmado(a, { fondo: '#ffffff' }), 2, 'image/jpeg', 0.85);
      if (!img) break;
      let w = ANCHO; let h = (img.h / img.w) * w;
      const maxH = H - 16 - M - 26;
      if (h > maxH) { h = maxH; w = (img.w / img.h) * h; }
      espacio(h + (titulo ? 12 : 26));
      if (!titulo) { h1('Armado de los tableros'); titulo = true; }
      h2(`${a.nombre} · ${a.filas} x ${a.porFila} módulos · reserva ${String(a.libre).replace('.', ',')} módulos (6.1.16.3: ${a.reservaOk ? 'cumple' : 'no cumple'})`);
      doc.addImage(img.url, 'JPEG', M + (ANCHO - w) / 2, y, w, h);
      y += h + 3;
    }
    if (titulo) p('Disposición referencial generada desde esta memoria: protecciones de los pasos 3 y 6, peines de la general a los diferenciales y de cada diferencial a sus automáticos (RIC N°02, 6.2.4), colores de los conductores según RIC N°04, 5.32 y gabinete con 25 % de reserva en riel. Las medidas del gabinete son aproximadas.', { gris: true, size: 8 });
  } catch (e) { console.error(e); }

  // ---------- 6. Canalizaciones y bandeja ----------
  const canal = (m.canalizaciones || []).filter((x) => x.nombre || x.conductor || x.ducto);
  if (canal.length || r.bd) h1('6. Canalizaciones');
  if (canal.length) {
    tabla(['Tramo', 'Conductores', 'Ducto o bandeja', 'Largo m', 'Tipo'],
      canal.map((x) => [x.nombre || '', x.conductor || '', x.ducto || '', x.largo || '', x.tipo || '']), [0.3, 0.26, 0.16, 0.08, 0.2]);
  }
  if (r.bd) {
    const b = r.bd;
    h2('Bandeja portaconductores');
    tabla(['Cable', 'Diámetro mm', 'Cantidad', 'Área c/u mm²', 'Área mm²'],
      [...b.filas.map((x) => [x.nombre || 'Cable', fmt(x.D), fmt(x.cant, 0), fmt(x.area, 1), fmt(x.total, 1)]), { celdas: ['Total', '', '', '', fmt(b.ocupada, 1)], tot: true }],
      [0.4, 0.15, 0.13, 0.16, 0.16]);
    kv([
      ['Área útil de la bandeja', `${fmt(b.util, 0)} mm²`],
      ['40 % del área útil (RIC N°04, 7.10.19)', `${fmt(b.limite, 0)} mm²`],
      ['Ocupación', `${fmt(b.pct, 1)} % (${b.cumple ? 'cumple' : 'no cumple'})`],
    ]);
  }

  RIC.distancias(c, m);
  RIC.iluminacion(c, m);

  // ---------- 7. Puesta a tierra ----------
  const ti = r.ti;
  if (ti.med.length || ti.by || ti.R != null) {
    h1(ti.electrodo === 'malla' ? '7. Malla de puesta a tierra' : '7. Puesta a tierra');
    if (ti.med.length) {
      const wenner = m.tierra?.metodo === 'wenner';
      h2(wenner ? 'Mediciones de resistividad (Wenner): ρa = 2π · a · R' : 'Mediciones de resistividad (Schlumberger): ρa = π · n · (n + 1) · a · R');
      RIC.registroResistividad(c, m);
      if (wenner) tabla(['a m', 'R ohm', 'ρa ohm·m'], ti.med.map((x) => [fmt(x.a), fmt(x.R, 3), fmt(x.rho, 0)]), [0.34, 0.33, 0.33]);
      else tabla(['n', 'L m', 'a m', 'R ohm', 'ρa ohm·m'], ti.med.map((x) => [fmt(x.n), fmt(x.L), fmt(x.a), fmt(x.R, 3), fmt(x.rho, 0)]), [0.2, 0.2, 0.2, 0.2, 0.2]);
      // Sondeo eléctrico vertical: curva bilogarítmica, modelo de capas y curva patrón que corresponde
      const sev = SEV.sevDesdeMemoria({ ...m.tierra, med: medicionesDe(m.tierra) });
      if (sev.datos.length >= 2) {
        espacio(150); // el gráfico usa la y de este momento: se deja el espacio antes del título
        h2('Curva de resistividad aparente (sondeo eléctrico vertical)');
        const Ls = sev.datos.map((d) => d.L); const a0 = Math.min(...Ls) / 1.5; const a1 = Math.max(...Ls) * 1.5;
        const ss = Array.from({ length: 70 }, (_, i) => a0 * (a1 / a0) ** (i / 69));
        const curvaDe = (capas) => ss.map((x) => [x, Math.max(1e-6, SEV.rhoaSchlumberger(x, capas))]);
        let z = 0; const escalon = [];
        if (sev.capas) sev.capas.forEach((c, i) => { const techo = Math.max(z, a0); const piso = i < sev.capas.length - 1 ? Math.max(z + c.h, a0) : a1; if (Number.isFinite(c.rho)) escalon.push([techo, c.rho], [piso, c.rho]); z += c.h || 0; });
        y = graficoSEV(doc, { y, M, ANCHO, espacio }, { datos: sev.datos, wen: false, curva: sev.capas ? curvaDe(sev.capas) : [], escalon: escalon.length ? escalon : null,
          mejor: sev.patronCapas ? { puntos: curvaDe(sev.patronCapas), etiqueta: sev.patron.texto.replace(/^Familia [A-Z]+ /, '').replace(/^Lámina 1 \(dos capas\), curva /, '') } : null });
        if (sev.capas) {
          kv([
            ['Modelo del terreno', `${sev.capas.length} capa${sev.capas.length > 1 ? 's' : ''}${sev.patron?.capas >= 3 ? `, tipo ${sev.patron.tipo}` : ''}`],
            ...(sev.patron ? [['Curva patrón Orellana-Mooney', sev.patron.texto]] : []),
            ['Error RMS entre las mediciones y el modelo', `${fmt(sev.rms, 1)} %`],
          ]);
          if (sev.patron?.descripcion) p(`Tipo ${sev.patron.tipo}: ${sev.patron.descripcion.join('; ')}.`, { gris: true, size: 8 });
          let zz = 0;
          tabla(['Capa', 'ρ ohm·m', 'Espesor m', 'Techo m'], sev.capas.map((c, i) => { const techo = zz; zz += c.h || 0; return [String(i + 1), Number.isFinite(c.rho) ? fmt(c.rho, 1) : 'inf', i < sev.capas.length - 1 ? fmt(c.h, 2) : 'inf', fmt(techo, 2)]; }), [0.25, 0.25, 0.25, 0.25]);
        } else p('Ingresa las capas del terreno para dibujar la curva del modelo y compararla con las mediciones.', { gris: true, size: 8 });
      }
    }
    if (ti.by) {
      const b = ti.by;
      h2('Resistividad equivalente (Burgsdorf-Yakobs)');
      kv([['r = √(S / π)', `${fmt(b.r, 3)} m`], ['r0 = √(r² − he²)', `${fmt(b.r0, 3)} m`], ['q = √(2 · r · (r + he))', `${fmt(b.q, 3)} m`]]);
      tabla(['Capa', 'h m', 'V', 'F', 'ρ ohm·m'], b.filas.map((x, i) => [String(i + 1), Number.isFinite(x.h) ? fmt(x.h) : 'inf', fmt(x.V, 4), fmt(x.F, 4), Number.isFinite(x.rho) ? fmt(x.rho, 1) : 'inf']), [0.2, 0.2, 0.2, 0.2, 0.2]);
      p('V = √(½ · [(q² + h² + r0²) − √((q² + h² + r0²)² − 4 · q² · r0²)]); F = √(1 − (V / r0)²); ρeq = Fn / Σ((Fi − Fi-1) / ρi)', { gris: true, size: 8 });
      kv([['Resistividad equivalente ρeq', `${fmt(b.rhoEq, 2)} ohm·m`]]);
    }
    if (ti.ond) {
      h2('Sección del conductor (Onderdonk)');
      kv([
        ['Corriente de falla', `${fmt(ti.If / 1000, 2)} kA`],
        [`K (temperatura máxima de la unión ${ti.ond.Tm} °C)`, fmt(ti.ond.K, 2)],
        ['Tiempo de falla t (máximo 0,5 s, RIC N°06, 8.8)', `${fmt(ti.tFalla, 2)} s${ti.tExcede ? ' (NO CUMPLE)' : ''}`],
        ['Smin = K · I · √t / 1973', `${fmt(ti.ond.Smin, 2)} mm²`],
        ['Mínimo RIC N°06, 8.7', '25 mm²'],
        ['Conductor adoptado', `${fmt(ti.Sc, 1)} mm²`],
      ]);
    }
    const geo = ti.electrodo === 'malla' ? geometriaDesdeMemoria(m.tierra) : null;
    if (geo) {
      h2('Vista de la malla');
      const hF = 72; const wF = (ANCHO - 6) / 2;
      espacio(hF + 14);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(60);
      texto('Vista superior', M, y); texto('Vista 3D', M + wF + 6, y); y += 2;
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.rect(M, y, wF, hF); doc.rect(M + wF + 6, y, wF, hF);
      dibujarPDF(doc, escenaPlanta(geo), M + 1, y + 1, wF - 2, hF - 2, t);
      dibujarPDF(doc, escena3D(geo), M + wF + 7, y + 1, wF - 2, hF - 2, t);
      y += hF + 4;
      p(textoResumen(geo), { gris: true, size: 8 });
    }
    if (ti.sw) {
      const s = ti.sw; const tt = m.tierra || {};
      h2('Resistencia de la malla (Schwarz)');
      kv([
        ['Malla', `${tt.A} x ${tt.B} m, retícula ${tt.ret} m, profundidad ${tt.he} m${s.R2 ? `, ${s.nB} barras de ${fmt(s.Lr, 2)} m` : ''}`],
        ['Largo total del conductor L', `${fmt(ti.L, 1)} m`],
        ['d = √(4 · Sc / π) / 1000', `${fmt(s.d, 5)} m`],
        ['K1 = 1,43 − 2,3 · he / √S − 0,044 · A / B', fmt(s.K1, 3)],
        ['K2 = 5,5 − 8 · he / √S + (0,15 − he / √S) · A / B', fmt(s.K2, 3)],
        [`${s.R2 ? 'R1' : 'R'} = ρeq / (π · L) · (ln(2L / √(he · d)) + K1 · L / √S − K2)`, `${fmt(s.R1, 2)} ohm`],
        ...(s.R2 ? [
          ['R2 = ρ / (2π · nB · Lr) · (ln(4Lr / b) − 1 + 2K1 · Lr / √S · (√nB − 1)²)', `${fmt(s.R2, 2)} ohm`],
          ['Rm = ρ / (π · L) · (ln(2L / Lr) + K1 · L / √S − K2 + 1)', `${fmt(s.Rm, 2)} ohm`],
          ['R = (R1 · R2 − Rm²) / (R1 + R2 − 2Rm)', `${fmt(s.R, 2)} ohm`],
        ] : []),
      ]);
      kv(ti.criterios.map((c) => [c.texto, `${fmt(c.max, 1)} ohm: ${c.cumple ? 'cumple' : 'no cumple'}`]));
    }
    if (ti.pc) {
      const pc = ti.pc; const tt = m.tierra || {};
      h2('Tensiones de paso y contacto (IEEE Std 80, RIC N°06 anexo 6.1)');
      kv([
        ['Falla fase-tierra If (distribuidora)', `${fmt(ti.If / 1000, 2)} kA`],
        ['Factor de división Sf; factor de decremento Df', `${fmt(pc.ig.Sf, 2)}${pc.ig.sinSf ? ' (sin dato, lado seguro)' : ''}; ${fmt(pc.ig.Df, 3)}`],
        ['Corriente por la malla IG = Df · Sf · If (IEEE 80, ec. 63 y 64)', `${fmt(pc.ig.IG / 1000, 2)} kA`],
        ['Duración de la falla ts', `${fmt(Number(String(tt.t ?? 0.5).replace(',', '.')) || 0.5, 2)} s`],
        ['Capa superficial', pc.tol.Cs < 1 ? `${tt.rhoS} ohm·m, ${tt.hs} m (Cs = ${fmt(pc.tol.Cs, 3)})` : 'sin capa (Cs = 1)'],
        ['Contacto tolerable, 50 kg: (1000 + 1,5 · Cs · ρs) · 0,116 / √ts', `${fmt(pc.tol.Vcontacto, 0)} V`],
        ['Paso tolerable, 50 kg: (1000 + 6 · Cs · ρs) · 0,116 / √ts', `${fmt(pc.tol.Vpaso, 0)} V`],
        ['n, Km, Ki', `${fmt(pc.malla.n, 2)}; ${fmt(pc.malla.Km, 3)}; ${fmt(pc.malla.Ki, 3)}`],
        ['Contacto en la malla Em = ρ · Km · Ki · IG / LM', `${fmt(pc.malla.Em, 0)} V: ${pc.cumpleContacto ? 'cumple' : 'no cumple'}`],
        ['Paso en la malla Es = ρ · Ks · Ki · IG / LS', `${fmt(pc.malla.Es, 0)} V: ${pc.cumplePaso ? 'cumple' : 'no cumple'}`],
        ['Elevación de potencial GPR = IG · R', `${fmt(pc.GPR, 0)} V`],
      ]);
      p(`Criterio: cuerpo de 50 kg (caso conservador de IEEE 80).${pc.tol.Cs < 1 ? ' La capa superficial se considera solo si se construye y se mantiene limpia y drenada.' : ''} Fórmulas de IEEE Std 80-2013 para terreno uniforme con la resistividad equivalente${(tt.capas || []).length > 1 ? '; con capas de resistividad muy distinta el diseño final se debe contrastar con un programa de mallas multicapa' : ''}.`, { gris: true, size: 8 });
    }
    if (ti.electrodo !== 'malla' && ti.R != null) {
      const tt = m.tierra || {};
      h2(ELECTRODOS[ti.electrodo] || 'Electrodo');
      kv([
        ['Resistividad del terreno ρ', `${fmt(ti.rho, 1)} ohm·m`],
        [ti.electrodo === 'placa' ? 'Perímetro de la placa' : 'Largo del electrodo', `${ti.electrodo === 'placa' ? tt.Pe : tt.Le} m`],
        ['Resistencia estimada (RIC N°06, tabla 6.4)', `${fmt(ti.R, 2)} ohm`],
      ]);
      kv(ti.criterios.map((c) => [c.texto, `${fmt(c.max, 1)} ohm: ${c.cumple ? 'cumple' : 'no cumple'}`]));
      p('Es una estimación; la resistencia se debe medir al poner en servicio la instalación.', { gris: true, size: 8 });
    }
  }

  if (ti.med.length || ti.by || ti.R != null) {
    RIC.medicionRPT(c, m);
    RIC.descripcionPT(c, m, r);
  }

  RIC.sistemasEspeciales(c, m, r);
  RIC.especificaciones(c, m, r, ik);
  RIC.cubicacion(c, m, r);
  RIC.verificacion(c, m, r);
  RIC.firma(c, m);

  // ---------- Pie de página ----------
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120);
    texto(`${info.proyecto || 'Memoria de cálculo'} · Calculadoras RIC`, M, H - 8);
    texto(`Página ${i} de ${paginas}`, W - M, H - 8, { align: 'right' });
  }
  return doc;
}

