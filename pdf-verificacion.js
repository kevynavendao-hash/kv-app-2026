// PDF de los informes de verificación inicial (RIC N°19) y de puesta a tierra (RIC N°06), con jsPDF.
import { cargarJsPDF, fechaLarga } from './pdf-cotizacion.js';
import { formatearRut } from './cotizacion.js';
import { TIPOS_INFORME, ESTADOS_ITEM, avance, evaluarCircuito, evaluarSPT, calibracionVigente, avisoMetodoSPT, MIN_AISLACION, T_DIF_MAX, CAIDA_MAX, ensayoAislacionFV, evaluarString, evaluarTiemposFV, difIRVE, DIF_IRVE } from './verificacion.js';

const t = (s) => String(s ?? '').replace(/−/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/Ω/g, 'ohm').replace(/Δ/g, 'D').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—€]/g, '');
const AZUL = [15, 61, 94]; const GRIS = [242, 244, 246]; const VERDE = [29, 122, 70]; const ROJO = [179, 38, 30];
const coma = (v) => (v === '' || v == null ? '-' : String(v).replace('.', ','));

export function nombreArchivoInforme(inf) {
  const cli = (inf.cliente?.nombre || 'instalacion').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  const base = { spt: 'Informe-puesta-a-tierra', emergF: 'Anexo-F-vivienda-emergencia', emergE: 'Anexo-E-certificado-apta-energizacion', fvAislada: 'Verificacion-FV-aislada', fvRed: 'Ensayos-generador-FV-verificacion-inicial', irve: 'Verificacion-electromovilidad' }[inf.tipo] || 'Informe-verificacion-inicial';
  return `${base}-${cli}-${inf.fecha}.pdf`;
}

export async function generarPDFInforme(inf, perfil = {}) {
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const H = 297; const M = 15; const ANCHO = W - 2 * M; const BAJO = H - 18;
  const T = TIPOS_INFORME[inf.tipo];
  const texto = (s, x, yy, o = {}) => doc.text(Array.isArray(s) ? s.map(t) : t(s), x, yy, o);
  const lineas = (s, w) => doc.splitTextToSize(t(s), w);
  let y = M;
  const salto = (h) => { if (y + h > BAJO) { doc.addPage(); y = M; return true; } return false; };
  const titulo = (s) => { salto(16); y += 5.5; doc.setTextColor(...AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); texto(s.toUpperCase(), M, y); y += 1.5; doc.setDrawColor(...AZUL); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 2.5; };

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
  texto(perfil.empresa || perfil.nombre || inf.inspector?.nombre || 'Instalador eléctrico', xInfo, y + 5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60);
  const info = [perfil.empresa && perfil.nombre ? perfil.nombre : null, perfil.rut ? `RUT ${formatearRut(perfil.rut)}` : null,
    perfil.licencia ? `Instalador eléctrico autorizado SEC ${perfil.licencia}` : null, [perfil.telefono, perfil.email].filter(Boolean).join(' · ') || null].filter(Boolean);
  info.forEach((l, i) => texto(l, xInfo, y + 10 + i * 4));
  const bx = W - M - 62;
  doc.setFillColor(...AZUL); doc.roundedRect(bx, y, 62, 24, 2, 2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  const cab = { spt: ['INFORME DE PUESTA A TIERRA', 'RIC N°06'], emergF: ['PRUEBAS MÍNIMAS VIVIENDA', 'DE EMERGENCIA · ANEXO F'], emergE: ['CERTIFICADO INSTALACIÓN', 'APTA ENERGIZACIÓN · ANEXO E'], fvAislada: ['VERIFICACIÓN SISTEMA FV', 'AISLADO · ITG RIC N°9.1'], fvRed: ['ENSAYOS Y MEDICIONES DEL', 'GENERADOR FV · RGR N°02'], irve: ['VERIFICACIÓN RECARGA', 'VEHÍCULOS ELÉCTRICOS · RIC N°15'] }[inf.tipo] || ['INFORME DE VERIFICACIÓN', 'INICIAL · RIC N°19'];
  texto(cab[0], bx + 31, y + 6.5, { align: 'center' });
  texto(cab[1], bx + 31, y + 11.5, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
  if (inf.numero) texto(`N° ${inf.numero}`, bx + 31, y + 16.5, { align: 'center' });
  texto(`Fecha: ${fechaLarga(inf.fecha)}`, bx + 31, y + (inf.numero ? 21 : 18), { align: 'center' });
  y += Math.max(28, 12 + info.length * 4);
  doc.setDrawColor(...AZUL); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 5;

  // ---------- Datos ----------
  const cl = inf.cliente || {};
  const filas = [
    ['Propietario / cliente', cl.nombre], ['RUT', cl.rut ? formatearRut(cl.rut) : ''], ['Dirección', [cl.direccion, cl.comuna].filter(Boolean).join(', ')],
  ];
  const d = inf.datos || {};
  if (inf.tipo === 'emergF' || inf.tipo === 'emergE') {
    filas.push(['N° de cliente / región', [d.numCliente, d.region].filter(Boolean).join(' · ')]);
    if (inf.tipo === 'emergF') filas.push(['N° FIBE / celular', [d.fibe, d.celular].filter(Boolean).join(' · ')], ['Coordenada (UTM)', d.utm], ['Hora', d.hora]);
  } else if (inf.tipo === 'fvAislada') {
    filas.push(['Sistema', [d.kwp ? `${coma(d.kwp)} kWp` : '', d.kwh ? `baterías ${coma(d.kwh)} kWh` : '', d.vbanco ? `${coma(d.vbanco)} V CC` : '', d.quimica === 'plomo' ? 'plomo ácido VRLA' : 'litio'].filter(Boolean).join(' · ')]);
    filas.push(['Inversor / controlador', [d.inversor, d.controlador].filter(Boolean).join(' · ')]);
    if (d.voc || d.rTierra) filas.push(['Mediciones', [d.voc ? `Voc string ${coma(d.voc)} V` : '', d.rTierra ? `puesta a tierra ${coma(d.rTierra)} Ω` : ''].filter(Boolean).join(' · ')]);
  } else if (inf.tipo === 'fvRed') {
    filas.push(['Generador', [d.kwp ? `${coma(d.kwp)} kWp` : '', d.kwInv ? `inversor ${coma(d.kwInv)} kW` : '', d.inversor, d.empalme ? `empalme ${d.empalme}` : ''].filter(Boolean).join(' · ')]);
    if (d.rTierra) filas.push(['Puesta a tierra', `${coma(d.rTierra)} Ω`]);
  } else if (inf.tipo === 'irve') {
    filas.push(['Cargador', [d.cargador, d.potencia ? `${coma(d.potencia)} kW` : '', `modo ${d.modo}`, d.sistema === 'tri' ? 'trifásico' : 'monofásico'].filter(Boolean).join(' · ')]);
    filas.push(['Diferencial / esquema', `${DIF_IRVE[d.difTipo] || '-'} · ${d.esquema || '-'} · ${d.instalacion === 'nuevo' ? 'tablero general nuevo' : 'tablero existente'}`]);
  } else if (inf.tipo === 'inicial') filas.push(['Instalación', `${d.sistema === 'tri' ? 'Trifásica' : 'Monofásica'} ${coma(d.tension)} V · esquema ${d.esquema || '-'}${d.potencia ? ` · ${coma(d.potencia)} kW` : ''}`]);
  else filas.push(['Sistema', `${{ servicio: 'Tierra de servicio', proteccion: 'Tierra de protección', ambas: 'Tierra de servicio y de protección' }[d.uso] || ''} · ${d.electrodo || ''}`]);
  const ins = inf.instrumento || {};
  const vig = calibracionVigente(ins.calibracion, inf.fecha);
  filas.push(['Instrumento', [ins.marca, ins.serie ? `serie ${ins.serie}` : ''].filter(Boolean).join(', ') + (ins.calibracion ? ` · calibrado el ${fechaLarga(ins.calibracion)}${vig === false ? ' (VENCIDO: más de 24 meses)' : ''}` : '')]);
  const alto = filas.length * 5 + 4;
  doc.setFillColor(...GRIS); doc.rect(M, y, ANCHO, alto, 'F');
  doc.setFontSize(8.8);
  filas.forEach(([k, v], i) => { doc.setFont('helvetica', 'bold'); doc.setTextColor(30); texto(`${k}:`, M + 3, y + 5.5 + i * 5); doc.setFont('helvetica', 'normal'); texto(lineas(v || '-', ANCHO - 45)[0], M + 42, y + 5.5 + i * 5); });
  y += alto + 2;

  // ---------- Resumen ----------
  const a = avance(inf);
  doc.setFontSize(8.5); doc.setTextColor(60); doc.setFont('helvetica', 'normal');
  texto(`Puntos revisados: ${a.hechos} de ${a.total} · Cumple: ${a.ok} · No cumple: ${a.no} · No aplica: ${a.na}`, M, y + 3); y += 6;

  // ---------- Checklist ----------
  for (const s of inf.secciones) {
    titulo(s.titulo);
    for (const it of s.items) {
      doc.setFontSize(8.8); doc.setFont('helvetica', 'normal');
      const ls = lineas(it.texto, ANCHO - 34);
      const nota = it.nota ? lineas(`Obs.: ${it.nota}`, ANCHO - 34) : [];
      const h = ls.length * 3.9 + (it.ref ? 3.4 : 0) + nota.length * 3.6 + 3;
      salto(h);
      const est = it.estado;
      const col = est === 'ok' ? VERDE : est === 'no' ? ROJO : [120, 120, 120];
      const b0 = y + 3.4; // primera línea de texto
      doc.setDrawColor(...col); doc.setTextColor(...col); doc.setLineWidth(0.3);
      doc.roundedRect(M, b0 - 3.4, 24, 4.8, 1, 1, 'S');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5);
      texto(est ? ESTADOS_ITEM[est] : 'Sin revisar', M + 12, b0 + 0.1, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8); doc.setTextColor(25);
      texto(ls, M + 28, b0); let yy = b0 + (ls.length - 1) * 3.9;
      if (it.ref) { doc.setFontSize(7.2); doc.setTextColor(110); yy += 3.4; texto(it.ref, M + 28, yy); }
      if (nota.length) { doc.setFontSize(7.8); doc.setTextColor(...ROJO); yy += 3.6; texto(nota, M + 28, yy); yy += (nota.length - 1) * 3.6; }
      y = yy + 2;
      doc.setDrawColor(225); doc.setLineWidth(0.15); doc.line(M, y, W - M, y);
      y += 0.6;
    }
  }

  // ---------- Mediciones ----------
  const tabla = (cols, rows, fila = () => null) => {
    const enc = () => {
      doc.setFillColor(...AZUL); doc.rect(M, y, ANCHO, 9, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.8);
      let x = M; for (const c of cols) { const ls = lineas(c.t, c.w - 1); texto(ls, x + c.w / 2, y + (ls.length > 1 ? 3.6 : 5.6), { align: 'center' }); x += c.w; }
      y += 9;
    };
    enc();
    rows.forEach((r, i) => {
      if (salto(6)) enc();
      if (i % 2) { doc.setFillColor(...GRIS); doc.rect(M, y, ANCHO, 5.5, 'F'); }
      let x = M; doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
      const marca = fila(r) || {};
      cols.forEach((c, j) => {
        doc.setTextColor(...(marca[j] ? ROJO : [25, 25, 25]));
        texto(lineas(String(r[j] ?? '-'), c.w - 1.5)[0], x + c.w / 2, y + 3.8, { align: 'center' }); x += c.w;
      });
      y += 5.5;
    });
    y += 3;
  };

  const parrafo = (txt, size = 7.8) => { doc.setFontSize(size); doc.setTextColor(70); doc.setFont('helvetica', 'normal'); for (const l of lineas(txt, ANCHO)) { salto(4); texto(l, M, y); y += size * 0.44; } y += 2; };
  if (inf.tipo === 'fvAislada' || inf.tipo === 'fvRed') {
    titulo('Mediciones por string'); y += 3;
    const e = ensayoAislacionFV(d.vocStc); const m2 = d.metodo === '2';
    parrafo(`Aislación del generador según la tabla 2 de la RGR N°02/2024${inf.tipo === 'fvAislada' ? ' (tabla N°2 de la ITG RIC N°9.1, 11.28)' : ''}, método ${m2 ? '2 (terminales + y − en cortocircuito, contra tierra)' : '1 (terminal + y terminal − por separado, contra tierra)'}. ${e ? `Tensión del sistema ${coma(e.sistema)} V (Voc STC ${coma(d.vocStc)} V × 1,25): ensayo a ${e.tension} V, mínimo ${coma(e.min)} MΩ.` : 'Voc STC no informada.'} Voc de cada string bajo 1.000 V.`);
    const sts = (d.strings || []);
    if (sts.length) {
      const cols = [{ t: 'String', w: 22 }, { t: 'Módulos', w: 14 }, { t: 'Voc esperada V', w: 19 }, { t: 'Voc medida V', w: 19 }, { t: 'Isc A', w: 15 }, { t: 'Polaridad', w: 19 },
        ...(m2 ? [{ t: '(+ y −) a tierra MΩ', w: 34 }] : [{ t: '+ a tierra MΩ', w: 17 }, { t: '− a tierra MΩ', w: 17 }]), { t: 'Resultado', w: 38 }];
      const keys = ['nombre', 'mod', 'vocEsp', 'voc', 'isc', 'pol', ...(m2 ? ['aCorto'] : ['aPos', 'aNeg'])];
      const rc = keys.length;
      tabla(cols, sts.map((x, i) => { const ev = evaluarString(x, d.vocStc, d.metodo); return [...keys.map((k) => (k === 'nombre' ? x.nombre || `${i + 1}` : k === 'pol' ? ({ ok: 'Correcta', no: 'Invertida' }[x.pol] || '-') : coma(x[k]))), ev.cumple == null ? '-' : ev.cumple ? 'Cumple' : 'No cumple', ev.malos]; }),
        (r) => Object.fromEntries([...r[rc + 1].map((k) => [keys.indexOf(k), true]), [rc, r[rc] === 'No cumple']]));
    } else { doc.setTextColor(110); doc.setFontSize(8.5); texto('Sin mediciones de strings registradas.', M, y); y += 6; }
    if (inf.tipo === 'fvRed') {
      const tt = evaluarTiemposFV(d);
      const r = (v, ok, u) => (v ? `${coma(v)} ${u}${ok == null ? '' : ok ? ' (cumple)' : ' (NO cumple)'}` : 'no medido');
      titulo('Pruebas al inversor'); y += 3;
      parrafo(`Tiempo de reconexión tras volver la red: ${r(d.tReconexion, tt.reconexion, 's')} (mínimo 60 s). Limitación de inyección ante pérdida de comunicación: ${r(d.tLimitacion, tt.limitacion, 's')} (máximo 5 s). La prueba anti-isla y las demás pruebas al inversor se registran en el checklist.`, 8.5);
    }
  }
  if (inf.tipo === 'fvRed') {
    titulo('Nota'); y += 3;
    doc.setFontSize(9); doc.setTextColor(30); doc.setFont('helvetica', 'normal');
    for (const l of lineas('Informe de Ensayos y Mediciones del Generador – Verificación Inicial, según el punto 24 de la Instrucción Técnica RGR N°02/2024 (equipamiento de generación fotovoltaica conectado a la red de distribución). Las pruebas fueron realizadas por el instalador eléctrico autorizado responsable de la declaración TE4 y pueden ser revisadas por la empresa distribuidora en el protocolo de conexión.', ANCHO)) { salto(5); texto(l, M, y); y += 4.3; }
    y += 2;
  } else if (inf.tipo === 'fvAislada') {
    titulo('Nota'); y += 3;
    doc.setFontSize(9); doc.setTextColor(30); doc.setFont('helvetica', 'normal');
    for (const l of lineas('Verificaciones mínimas antes de la puesta en servicio según el punto 18.3 de la Instrucción Técnica General RIC N°9.1/2021 (REX SEC N°6669), sistemas fotovoltaicos aislados de la red de distribución.', ANCHO)) { salto(5); texto(l, M, y); y += 4.3; }
    y += 2;
  } else if (inf.tipo === 'emergF' || inf.tipo === 'emergE') {
    const ip0 = inf.inspector || {};
    const txt = inf.tipo === 'emergE'
      ? `En mi calidad de Instalador Eléctrico Autorizado, RUT ${ip0.rut ? formatearRut(ip0.rut) : '__________'}, licencia ${ip0.licencia || '__________'}, clase ${d.clase || '___'}, profesión ${d.profesion || '__________'}, certifico que he revisado la instalación de consumo de energía eléctrica ubicada en ${[cl.direccion, cl.comuna].filter(Boolean).join(', ') || '__________'}, que se han efectuado las reparaciones y/o normalizaciones necesarias y las pruebas y ensayos del pliego técnico normativo RIC N°19 "Puesta en Servicio", con resultados satisfactorios conforme a la normativa vigente, y en consecuencia la instalación se encuentra en condiciones aptas para su puesta en servicio y no presenta riesgos para las personas y cosas.`
      : 'NOTA: el presente documento no corresponde a un certificado de inscripción (TE-1).';
    titulo(inf.tipo === 'emergE' ? 'Certificado' : 'Nota'); y += 3;
    doc.setFontSize(9); doc.setTextColor(30); doc.setFont('helvetica', 'normal');
    for (const l of lineas(txt, ANCHO)) { salto(5); texto(l, M, y); y += 4.3; }
    y += 2;
  } else if (inf.tipo === 'inicial' || inf.tipo === 'irve') {
    const ms = d.mediciones || [];
    if (inf.tipo === 'irve') { const dv = difIRVE(d.modo, d.difTipo); titulo('Protección diferencial (RIC N°15 12.5)'); y += 3; parrafo(`${DIF_IRVE[d.difTipo] || '-'} en modo de carga ${d.modo}: ${dv.ok ? 'cumple' : 'NO cumple'}. ${dv.txt}.`, 8.5); }
    titulo('Mediciones por circuito'); y += 3;
    const min = MIN_AISLACION[d.tensionEnsayo] ?? 0.5;
    doc.setFontSize(7.8); doc.setTextColor(70); doc.setFont('helvetica', 'normal');
    const ley = lineas(`Aislación medida a ${d.tensionEnsayo || 500} V CC durante 1 minuto, mínimo ${coma(min)} MΩ (tabla 19.1). Disparo del diferencial a IΔn: máximo ${T_DIF_MAX} ms. Caída de tensión total: máximo ${CAIDA_MAX}%.${String(d.esquema || '').startsWith('TN') ? (d.dobleDif ? ' Bucle Zs: máximo 80 Ω, por doble protección diferencial (RIC N°19, 7.6.6.4).' : ' Bucle Zs en TN-S: máximo según tabla 19.2.1 (220 V / Ia del automático).') : d.esquema === 'TT' ? ' Bucle Zs en TT: menos de 80 Ω (RIC N°19, anexo 19.2).' : ''} Resistencia de puesta a tierra: ${d.rTierra ? `${coma(d.rTierra)} Ω` : 'ver informe de puesta a tierra'}.`, ANCHO);
    texto(ley, M, y); y += ley.length * 3.4 + 2;
    if (ms.length) {
      const cols = [{ t: 'Tablero', w: 15 }, { t: 'Circuito', w: 21 }, { t: 'Protección', w: 16 }, { t: 'Aisl. F-F MΩ', w: 13 }, { t: 'Aisl. F-N MΩ', w: 13 }, { t: 'Aisl. F-T MΩ', w: 13 }, { t: 'Aisl. N-T MΩ', w: 13 },
        { t: 'Contin. PE Ω', w: 13 }, { t: 'Bucle Zs Ω', w: 12 }, { t: 'Dif. mA', w: 11 }, { t: 'Disparo ms', w: 12 }, { t: 'Caída %', w: 11 }, { t: 'Result.', w: 17 }];
      const keys = ['tablero', 'circuito', 'prot', 'aFF', 'aFN', 'aFT', 'aNT', 'cont', 'zs', 'dif', 'tdis', 'caida'];
      tabla(cols, ms.map((m) => { const e = evaluarCircuito(m, d.tensionEnsayo, d.esquema, d.dobleDif); return [...keys.map((k) => (k.length > 4 || ['tablero', 'prot'].includes(k) ? m[k] || '-' : coma(m[k]))), e.cumple == null ? '-' : e.cumple ? 'Cumple' : 'No cumple', e.malos]; }),
        (r) => Object.fromEntries([...r[13].map((k) => [keys.indexOf(k), true]), [12, r[12] === 'No cumple']]));
    } else { doc.setTextColor(110); texto('Sin mediciones registradas.', M, y); y += 6; }
  } else {
    titulo('Medición de resistencia de puesta a tierra'); y += 3;
    const e = evaluarSPT(d);
    doc.setFontSize(8.5); doc.setTextColor(40); doc.setFont('helvetica', 'normal');
    const lin = lineas(`Método: ${d.metodo || '-'} · Condición del terreno: ${d.suelo === 'humedo' ? 'húmedo' : 'seco'}${d.clima ? ` · ${d.clima}` : ''}`, ANCHO);
    texto(lin, M, y); y += lin.length * 4 + 1;
    const ls = (d.lecturas || []).filter((l) => l.punto || l.dist || l.r);
    if (ls.length) tabla([{ t: 'N°', w: 12 }, { t: 'Punto o ubicación', w: 90 }, { t: 'Distancia (m)', w: 39 }, { t: 'Resistencia (Ω)', w: 39 }], ls.map((l, i) => [i + 1, l.punto || '-', coma(l.dist), coma(l.r)]));
    salto(28);
    const caja = (et, val, ok, x, w) => {
      doc.setDrawColor(...(ok == null ? [150, 150, 150] : ok ? VERDE : ROJO)); doc.setLineWidth(0.5); doc.roundedRect(x, y, w, 17, 1.5, 1.5, 'S');
      doc.setFontSize(7.5); doc.setTextColor(90); doc.setFont('helvetica', 'normal'); texto(et, x + w / 2, y + 4.5, { align: 'center' });
      doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(...(ok == null ? [30, 30, 30] : ok ? VERDE : ROJO)); texto(val, x + w / 2, y + 10.5, { align: 'center' });
      doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); texto(ok == null ? '' : ok ? 'CUMPLE' : 'NO CUMPLE', x + w / 2, y + 14.8, { align: 'center' });
    };
    const w3 = (ANCHO - 8) / 3;
    caja(e.promedio ? 'Resistencia medida (promedio)' : 'Resistencia medida', e.rFinal == null ? '-' : `${coma(e.rFinal)} Ω`, e.cumple, M, w3);
    caja(`Máx. tierra de servicio${d.cond62 ? ' (RIC 06 6.2)' : ''}`, d.uso === 'proteccion' ? 'No aplica' : `${e.limServicio} Ω`, e.cumpleS, M + w3 + 4, w3);
    caja(`Máx. tierra de protección (${coma(d.vs || 50)} V / ${coma(d.i0)} A)`, d.uso === 'servicio' || e.limProteccion == null ? 'No aplica' : `${coma(e.limProteccion)} Ω`, e.cumpleP, M + 2 * (w3 + 4), w3);
    y += 24;
    doc.setFontSize(7.5); doc.setTextColor(90); doc.setFont('helvetica', 'normal');
    const nota = lineas('Tierra de servicio: máximo 20 Ω (RIC N°06 6.1), o 80 Ω si cumple las condiciones del punto 6.2. Tierra de protección: RTP = Vs / I0, con Vs = 50 V en lugares secos o 24 V en lugares húmedos (RIC N°05 5.8) e I0 la corriente de operación de la protección (RIC N°06 7.3); en esquema TT el bucle de falla completo debe ser además inferior a 80 Ω (RIC N°19, anexo 19.2).' + (avisoMetodoSPT(d.metodo) ? ` ${avisoMetodoSPT(d.metodo)}` : ''), ANCHO);
    texto(nota, M, y); y += nota.length * 3.4 + 2;
  }

  // ---------- Observaciones y conclusión ----------
  for (const [tt, s] of [['Observaciones', inf.observaciones], ['Conclusión', inf.conclusion]]) {
    if (!String(s || '').trim()) continue;
    titulo(tt); y += 3;
    doc.setFontSize(9); doc.setTextColor(30); doc.setFont('helvetica', 'normal');
    for (const l of lineas(s, ANCHO)) { salto(5); texto(l, M, y); y += 4.3; }
    y += 2;
  }

  // ---------- Fotos ----------
  const fotos = (inf.fotos || []).filter((f) => f.src);
  if (fotos.length) {
    titulo('Registro fotográfico'); y += 1;
    const fw = (ANCHO - 6) / 2;
    for (let i = 0; i < fotos.length; i += 2) {
      const par = fotos.slice(i, i + 2).map((f) => { try { const pr = doc.getImageProperties(f.src); return { f, h: Math.min(70, fw * pr.height / pr.width), pr }; } catch { return null; } }).filter(Boolean);
      if (!par.length) continue;
      const h = Math.max(...par.map((p) => p.h));
      salto(h + 10);
      par.forEach((p, j) => {
        const w = p.h * p.pr.width / p.pr.height; const x = M + j * (fw + 6) + (fw - w) / 2;
        try { doc.addImage(p.f.src, p.pr.fileType || 'JPEG', x, y, w, p.h); } catch { /* foto dañada */ }
        doc.setFontSize(7.8); doc.setTextColor(70); texto(lineas(p.f.texto || `Foto ${i + j + 1}`, fw)[0], M + j * (fw + 6) + fw / 2, y + h + 4, { align: 'center' });
      });
      y += h + 9;
    }
  }

  // ---------- Firma ----------
  salto(32); y += 20;
  doc.setDrawColor(120); doc.setLineWidth(0.3); doc.line(M + 5, y, M + 80, y); doc.line(W - M - 80, y, W - M - 5, y);
  doc.setFontSize(8); doc.setTextColor(60); doc.setFont('helvetica', 'normal');
  const ip = inf.inspector || {};
  // Firmas dibujadas en la app, sobre cada línea
  const firma = (src, cx) => { if (!src) return; try { const pr = doc.getImageProperties(src); let h = 16; let w = (pr.width / pr.height) * h; if (w > 70) { w = 70; h = (w * pr.height) / pr.width; } doc.addImage(src, 'PNG', cx - w / 2, y - h - 0.5, w, h); } catch { /* firma dañada */ } };
  firma(inf.firmas?.inspector, M + 42.5); firma(inf.firmas?.cliente, W - M - 42.5);
  texto('Instalador eléctrico autorizado SEC', M + 42.5, y + 4, { align: 'center' });
  texto([ip.nombre, ip.rut ? formatearRut(ip.rut) : ''].filter(Boolean).join(' · '), M + 42.5, y + 8, { align: 'center' });
  if (ip.licencia) texto(`Licencia ${ip.licencia}`, M + 42.5, y + 12, { align: 'center' });
  texto('Propietario o representante', W - M - 42.5, y + 4, { align: 'center' });
  texto('Nombre, RUT y firma', W - M - 42.5, y + 8, { align: 'center' });

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFontSize(7.3); doc.setTextColor(120); doc.setFont('helvetica', 'normal');
    texto(`${T.titulo} · ${T.pliego} · ${cl.nombre || ''}`, M, 289);
    texto(`Página ${i} de ${n}`, W - M, 289, { align: 'right' });
  }
  return doc;
}
