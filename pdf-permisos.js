// PDF del permiso de trabajo energizado y del registro de bloqueo, con jsPDF.
import { cargarJsPDF, fechaLarga } from './pdf-cotizacion.js';
import { formatearRut } from './cotizacion.js';
import { TIPOS_PERMISO, choquePermiso } from './permisos.js';

const t = (s) => String(s ?? '').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/Ω/g, 'ohm').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—€]/g, '');
const AZUL = [15, 61, 94]; const GRIS = [242, 244, 246]; const ROJO = [179, 38, 30]; const VERDE = [29, 122, 70];

export async function generarPDFPermiso(p, perfil = {}) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const M = 15; const ANCHO = W - 2 * M; const BAJO = 297 - 18;
  const T = TIPOS_PERMISO[p.tipo];
  let y = M;
  const texto = (s, x, yy, o = {}) => doc.text(Array.isArray(s) ? s.map(t) : t(s), x, yy, o);
  const lineas = (s, w) => doc.splitTextToSize(t(s), w);
  const salto = (h) => { if (y + h > BAJO) { doc.addPage(); y = M; } };
  const titulo = (s) => { salto(14); y += 5; doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); texto(s.toUpperCase(), M, y); y += 1.5; doc.setDrawColor(...AZUL); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 4.5; };
  const kv = (filas) => {
    doc.setFontSize(9);
    for (const [k, v] of filas) {
      const ls = lineas(v || '-', ANCHO - 55);
      salto(ls.length * 4.3 + 1.5);
      doc.setFont('helvetica', 'bold'); doc.setTextColor(40); texto(k, M, y);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(20); texto(ls, M + 55, y);
      y += ls.length * 4.3 + 1.5;
    }
  };
  const parrafo = (s) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(20); for (const l of lineas(s || '-', ANCHO)) { salto(4.5); texto(l, M, y); y += 4.3; } y += 1; };
  const marca = (okv, s) => { salto(5.5); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...(okv ? VERDE : ROJO)); texto(okv ? '[X]' : '[  ]', M, y); doc.setTextColor(20); doc.setFont('helvetica', 'normal'); texto(s, M + 9, y); y += 5; };
  const tabla = (cab, filas, anchos) => {
    const xs = []; let x = M; for (const a of anchos) { xs.push(x); x += a * ANCHO; }
    salto(8); doc.setFillColor(...AZUL); doc.rect(M, y - 4, ANCHO, 6, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
    cab.forEach((c, i) => texto(c, xs[i] + 1.5, y)); y += 4;
    doc.setFont('helvetica', 'normal'); doc.setTextColor(20);
    filas.forEach((f, k) => {
      const ls = f.map((c, i) => lineas(c || '-', anchos[i] * ANCHO - 3)); const h = Math.max(...ls.map((l) => l.length)) * 4 + 2;
      salto(h + 1); if (k % 2) { doc.setFillColor(...GRIS); doc.rect(M, y - 1, ANCHO, h, 'F'); }
      ls.forEach((l, i) => texto(l, xs[i] + 1.5, y + 2.5)); y += h;
    });
    y += 2;
  };

  // ---------- Encabezado ----------
  doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  texto(perfil.empresa || perfil.nombre || p.responsable?.nombre || 'Instalador eléctrico', M, y + 5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60);
  const info = [perfil.rut ? `RUT ${formatearRut(perfil.rut)}` : null, perfil.licencia ? `Instalador eléctrico autorizado SEC ${perfil.licencia}` : null, [perfil.telefono, perfil.email].filter(Boolean).join(' · ') || null].filter(Boolean);
  info.forEach((l, i) => texto(l, M, y + 10 + i * 4));
  const bx = W - M - 70;
  doc.setFillColor(...(p.tipo === 'energizado' ? ROJO : AZUL)); doc.roundedRect(bx, y, 70, 22, 2, 2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  texto(T.titulo.toUpperCase(), bx + 35, y + 7, { align: 'center', maxWidth: 66 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
  texto(`${p.numero ? `N° ${p.numero} · ` : ''}${fechaLarga(p.fecha)}`, bx + 35, y + 17, { align: 'center' });
  y += 28;
  doc.setDrawColor(...AZUL); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 6;

  kv([['Cliente / instalación', [p.cliente?.nombre, p.cliente?.direccion].filter(Boolean).join(' · ')], ['Equipo o circuito', p.equipo], ['Ubicación', p.ubicacion]]);

  if (p.tipo === 'energizado') {
    kv([['Horario', [p.horaInicio && `desde ${p.horaInicio}`, p.horaFin && `hasta ${p.horaFin}`].filter(Boolean).join(' ')], ['Personas que ejecutan', p.ejecutores]]);
    titulo('1. Trabajo a realizar'); parrafo(p.trabajo);
    titulo('2. Justificación para trabajar energizado'); parrafo(p.justificacion);
    titulo('3. Prácticas de trabajo seguro'); parrafo(p.practicas);
    const ch = choquePermiso(p);
    titulo('4. Evaluación de riesgo de choque');
    kv([['Tensión', `${p.V} V ${p.cc ? 'cc' : 'ca'}`], ['Límite de aproximación limitado', ch?.limitado], ['Límite de aproximación restringido', ch?.restringido], ['Guantes aislantes mínimos', ch?.guante]]);
    titulo('5. Evaluación de riesgo de arco eléctrico');
    kv([[p.metodoArco === 'energia' ? 'Energía incidente' : 'Categoría de EPP', p.metodoArco === 'energia' ? (p.energia ? `${p.energia} cal/cm2` : '') : p.categoria], ['Límite de arco', p.limiteArco]]);
    titulo('6. Equipo de protección personal'); parrafo(p.epp);
    titulo('7. Restricción de acceso a personas no calificadas'); parrafo(p.restriccion);
    titulo('8. Charla previa'); marca(!!p.charla, 'Se realizó la charla previa con todo el personal (riesgos, tareas, EPP y plan de emergencia)');
  } else {
    kv([['Motivo', p.motivo]]);
    titulo('1. Fuentes de energía aisladas');
    tabla(['Fuente', 'Punto de aislamiento', 'Candado N°', 'Sin tensión'], p.fuentes.filter((x) => x.fuente).map((x) => [x.fuente, x.punto, x.candado, x.verificado ? 'Verificado' : 'NO']), [0.3, 0.34, 0.16, 0.2]);
    titulo('2. Condición de trabajo eléctricamente segura');
    marca(!!p.energiaAcumulada, 'Energía acumulada liberada (condensadores, cables) y energía no eléctrica bloqueada');
    marca(p.fuentes.filter((x) => x.fuente).every((x) => x.verificado), 'Ausencia de tensión verificada fase-fase y fase-tierra, con detector probado antes y después');
    marca(!!p.tierraTemporal, 'Fases puestas a tierra (y en cortocircuito) antes de tocarlas, RIC N°17, 6.3.2.4');
    marca(!!p.zona, 'Zona de trabajo delimitada y señalizada');
    titulo('3. Candados por persona');
    tabla(['Nombre', 'Candado N°', 'Puesto', 'Retirado'], p.personas.filter((x) => x.nombre).map((x) => [x.nombre, x.candado, x.puesto, x.retirado]), [0.4, 0.2, 0.2, 0.2]);
    titulo('4. Liberación y vuelta al servicio');
    marca(!!p.liberacion?.herramientas, 'Herramientas, puentes y materiales retirados; tapas y cubiertas en su lugar');
    marca(!!p.liberacion?.tierras, 'Tierras temporales retiradas');
    marca(!!p.liberacion?.personal, 'Todo el personal fuera de la zona y avisado antes de energizar');
    kv([['Hora de energización', p.liberacion?.hora]]);
  }

  // ---------- Firmas ----------
  salto(40); y += 24;
  const firmas = p.tipo === 'energizado'
    ? [['responsable', 'Responsable del trabajo', p.responsable], ['autoriza', `Autoriza${p.autoriza?.cargo ? ` (${p.autoriza.cargo})` : ''}`, p.autoriza]]
    : [['responsable', 'Responsable del bloqueo', p.responsable], ['libera', 'Libera y energiza', null]];
  firmas.forEach(([k, n, quien], i) => {
    const cx = i ? W - M - 42.5 : M + 42.5;
    const src = p.firmas?.[k];
    if (src) { try { const pr = doc.getImageProperties(src); let h = 16; let w = (pr.width / pr.height) * h; if (w > 70) { w = 70; h = (w * pr.height) / pr.width; } doc.addImage(src, 'PNG', cx - w / 2, y - h - 0.5, w, h); } catch { /* firma dañada */ } }
    doc.setDrawColor(120); doc.setLineWidth(0.3); doc.line(cx - 37.5, y, cx + 37.5, y);
    doc.setFontSize(8); doc.setTextColor(60); doc.setFont('helvetica', 'normal');
    texto(n, cx, y + 4, { align: 'center' });
    if (quien?.nombre) texto([quien.nombre, quien.rut ? formatearRut(quien.rut) : ''].filter(Boolean).join(' · '), cx, y + 8, { align: 'center' });
  });
  y += 14;
  doc.setFontSize(7.5); doc.setTextColor(110);
  for (const l of lineas(p.tipo === 'energizado'
    ? 'Trabajar energizado es una excepción: solo se permite si desenergizar crea un riesgo mayor o si la tarea lo exige. Formato según NFPA 70E 2021, 130.2(B), usada como referencia técnica; en Chile rige el RIC N°17 y la normativa de prevención de riesgos.'
    : 'Procedimiento según las 5 reglas de oro del RIC N°17, 6.3.2 y NFPA 70E 2021, 120.4 y 120.5 (referencia técnica). Cada persona pone y retira su propio candado.', ANCHO)) { salto(4); texto(l, M, y); y += 3.5; }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7.3); doc.setTextColor(120); texto(`${T.titulo} · ${p.equipo || ''}`, M, 289); texto(`Página ${i} de ${n}`, W - M, 289, { align: 'right' }); }
  return doc;
}
