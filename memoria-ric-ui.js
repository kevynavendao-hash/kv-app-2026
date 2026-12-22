// Partes de la pantalla "Memoria de cálculo" para lo que pide el RIC N°18 según el tipo de instalación:
// tipo y sistemas, descripción de la obra, suministro, distancias, iluminación, emergencia y sistemas
// especiales, especificaciones, láminas y cubicación. Las monta memoria-ui.js con sus ayudantes (h).
import * as R from './memoria-ric.js';
import { tipoMemoria } from './memoria.js';
import * as F from './fabricantes.js';
import { RECINTOS_LUX } from './iluminacion.js';
import { GRUPOS_RIC08 } from './grupo-electrogeno.js';

const ESTADO = { ok: '✅', falta: '⚠️', adjunto: '📎' };

// h: { m, inp, sel, det, area, esc, fmt, ok, chk }
export function htmlTipo(h) {
  const m = h.m(); const s = R.sistemasDe(m);
  return h.det('tipo', 'Tipo de instalación y contenido exigido', `
    ${h.sel('Tipo de instalación', 'tipo', Object.entries(R.TIPOS).map(([k, v]) => [k, v.nombre]), 'data-re')}
    <p class="tref">El tipo y los sistemas definen qué pide la memoria: RIC N°18 (6.2) y los pliegos que aplican a cada caso.</p>
    ${Object.entries(R.SISTEMAS).map(([k, v]) => `<label class="chk"><input type="checkbox" data-p="sistemas.${k}" data-re ${s[k] ? 'checked' : ''}> <span>${v.nombre} <small>(${v.pliegos.join(', ')})</small></span></label>`).join('')}
    ${R.TIPOS[R.tipoDe(m)].emergencia ? '' : '<p class="tref">Llevan sistema de emergencia, entre otros, los recintos asistenciales y educacionales, hoteles, teatros, cines, recintos deportivos, bares, cafeterías y restaurantes, los edificios de 5 o más pisos, los estacionamientos cubiertos de más de 5 vehículos y las estaciones de servicio (RIC N°08, 6.1).</p>'}
    <div class="result memo-r" id="r-ric"></div>`);
}

export function htmlContenido(m, r, fmt) {
  const v = R.contenidoExigido(m, r);
  const faltan = v.faltan.length;
  return `<p class="${v.obligatoria ? 'warn-s' : 'note'}">📋 ${v.obligatoria ? 'Memoria explicativa obligatoria' : 'Memoria explicativa no obligatoria'} (RIC N°18, 6.2.1): ${R.TIPOS[R.tipoDe(m)].nombre.toLowerCase()}, ${fmt(v.kW, 1)} kW instalados${R.sistemasDe(m).mt ? ', empalme en MT' : ''}.${v.sobre20 ? ' Sobre 20 kW o en MT: selectividad, iluminación y diseño de la puesta a tierra con su medición (6.2.3.2.8).' : ''}</p>
    <p class="${faltan ? 'warn-s' : 'note'}">${faltan ? `Faltan ${faltan} de ${v.items.filter((x) => x.estado !== 'adjunto').length} contenidos. Complétalos para que la memoria quede completa.` : '✅ La memoria tiene todo el contenido exigido para este tipo de instalación.'}</p>
    <table class="grid memo-t memo-ric"><tr><th></th><th>Contenido</th><th>Ref.</th></tr>
    ${v.items.map((x) => `<tr><td>${ESTADO[x.estado]}</td><td>${x.texto}${x.nota ? `<br><small>${x.nota}</small>` : ''}</td><td><small>${x.ref}</small></td></tr>`).join('')}</table>
    <p class="tref">📎 = documento aparte que se adjunta a la memoria (planos, informe de verificación inicial e informe de imágenes).</p>`;
}

export function htmlDescripcion(h) {
  const tipo = R.tipoDe(h.m());
  return h.det('desc', 'Descripción de la obra y suministro', `
    <h4>Descripción de la obra (RIC N°18, 6.2.2)</h4>
    ${h.area('Finalidad de la instalación', 'desc.finalidad', tipo === 'industrial' ? 'Ej.: alimentar las máquinas y el alumbrado de un taller metalmecánico' : 'Ej.: vivienda unifamiliar de dos pisos')}
    ${h.area('Funcionamiento y partes más importantes del proceso', 'desc.funcionamiento', 'Cómo se distribuye la energía: empalme, tablero general, tableros de distribución, cargas principales, horarios…')}
    <div class="g2">${h.inp('Comuna y región', 'desc.comuna', { txt: true })}${h.inp('Coordenadas UTM o WGS84', 'desc.coordenadas', { txt: true, ph: 'Ej.: 19H 346512 E, 6297402 N' })}</div>
    ${h.area('Criterios de diseño adicionales (opcional)', 'desc.criterios', 'La app ya escribe los criterios normativos; agrega aquí los propios del proyecto')}
    <h4>Sistema de alimentación (RIC N°18, 6.2.3.1)</h4>
    <div class="g2">${h.inp('Empresa distribuidora', 'suministro.distribuidora', { txt: true })}${h.inp('Empalme (tipo y capacidad)', 'suministro.empalme', { txt: true, ph: 'Ej.: aéreo trifásico C9, 3 × 63 A' })}
      ${h.inp('N° de cliente o medidor', 'suministro.cliente', { txt: true })}${h.inp('Potencia declarada (kW)', 'suministro.kW')}
      ${h.sel('Esquema de conexión a tierra', 'suministro.esquema', [['', '–'], ['TN-S', 'TN-S (neutralización)'], ['TN-C-S', 'TN-C-S'], ['TT', 'TT'], ['IT', 'IT']])}</div>
    ${h.area('Mediciones realizadas en terreno (opcional)', 'suministro.mediciones', 'Tensión, corriente o calidad de energía medidas, con fecha')}`);
}

// Selector de marca y modelo agrupado por marca. solo: 'mcb' para los automáticos de los circuitos.
function selModelo(h, label, path, valor, solo) {
  const grupos = Object.entries(F.MARCAS).map(([k, nom]) => {
    const l = F.modelosDe(k).filter((x) => !solo || x.tipo === solo);
    return l.length ? `<optgroup label="${nom}">${l.map((x) => `<option value="${x.id}"${valor === x.id ? ' selected' : ''}>${h.esc(x.nombre)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  return `<label><span>${label}</span><select data-p="${path}" data-re><option value="">Sin marca (curvas típicas)</option>${grupos}</select></label>`;
}

// Campos de protección general, poder de corte y barras de un tablero
export function camposTablero(h, p, t, Id) {
  const mg = F.modelo(t.modelo); const mc = F.modelo(t.modeloCirc);
  const pdcCat = R.pdcTablero({ ...t, pdc: '' }, Id).pdc;
  const curvas = (mod) => (mod ? mod.curvas : ['C', 'B', 'D']).map((c) => [c, c]);
  const mccb = mg ? mg.tipo === 'mccb' : t.tipoProt === 'mccb' || (!t.tipoProt && Id > 125);
  const imFijo = mg && F.imDe(mg, Id);
  return `<div class="g2">${selModelo(h, 'Marca y modelo de la protección general', `${p}.modelo`, t.modelo || '')}
    ${selModelo(h, 'Marca y modelo de los automáticos de los circuitos', `${p}.modeloCirc`, t.modeloCirc || '', 'mcb')}</div>
    ${mg || mc ? `<p class="tref">🏷️ ${[mg ? `General: ${h.esc(F.nombreDe(mg))}, ${F.textoPdc(mg, Id)}` : '', mc ? `Circuitos: ${h.esc(F.nombreDe(mc))}, ${F.textoPdc(mc, 16)}` : ''].filter(Boolean).join('<br>')}<br><small>${h.esc((mg || mc).fuente)}. El poder de corte, las curvas y la selectividad salen del catálogo; si escribes un poder de corte, manda el tuyo.</small></p>` : ''}
    <div class="g2">${mg ? '' : h.sel('Protección general', `${p}.tipoProt`, [['', 'Automática (modular hasta 125 A)'], ['mcb', 'Modular (IEC 60898)'], ['mccb', 'Caja moldeada (IEC 60947-2)']])}
    ${mccb ? (imFijo ? '' : h.inp('Disparo magnético Im (A)', `${p}.Im`, { ph: '10 × In' })) : h.sel('Curva', `${p}.curva`, curvas(mg))}
    ${h.inp('Poder de corte (kA)', `${p}.pdc`, { ph: pdcCat ? `${String(pdcCat).replace('.', ',')} (catálogo)` : 'del catálogo' })}</div>
    ${imFijo ? `<p class="tref">Disparo magnético fijo del fabricante: ${imFijo} A.</p>` : ''}
    ${Id > 500 ? `<h4>Barras (RIC N°02, 6.2.8: más de 500 A)</h4><div class="g2 g3c">${h.inp('Ancho b (mm)', `${p}.barras.b`)}${h.inp('Espesor e (mm)', `${p}.barras.e`)}${h.inp('Pletinas por fase', `${p}.barras.n`, { ph: '1' })}
      ${h.inp('Separación entre fases a (mm)', `${p}.barras.a`)}${h.inp('Distancia entre soportes l (mm)', `${p}.barras.l`)}${h.inp('Rp0,2 (N/mm²)', `${p}.barras.Rp`, { ph: '200' })}</div>` : ''}`;
}

// Texto del origen del poder de corte de un tablero (resultado de pdcTablero)
export function textoOrigenPdc(i, fmt) {
  if (!i?.origen) return '';
  if (i.origen === 'manual') return 'escrito a mano';
  const partes = [];
  if (i.pdcGeneral != null) partes.push(`general ${fmt(i.pdcGeneral, 1)} kA`);
  if (i.pdcCirc != null) partes.push(`circuitos ${fmt(i.pdcCirc, 1)} kA${i.pdcCircFil ? `, ${fmt(i.pdcCircFil, 1)} kA con filiación` : ''}`);
  return `del catálogo: ${partes.join(' · ')}`;
}

export function resTablero(r, t, ik, fmt, ok) {
  const q = ik[t.id];
  if (!q?.Ik) return '';
  const b = R.barrasTableros(r, ik).find((x) => x.nombre === t.nombre);
  return `<table class="kv"><tr><td>Ik en el tablero</td><td>${fmt(q.Ik, 2)} kA</td></tr>
    <tr><td>Poder de corte mínimo</td><td>${q.pdcMin == null ? '–' : fmt(q.pdcMin, 1)} kA${q.pdc ? ` · proyectado ${fmt(q.pdc, 1)} kA ${ok(q.cumplePdc)}` : ''}</td></tr>
    ${q.pdcInfo?.origen === 'catalogo' ? `<tr><td colspan="2"><small>Poder de corte ${textoOrigenPdc(q.pdcInfo, fmt)}${q.pdcInfo.fil ? ` (${q.pdcInfo.fil.fuente})` : ''}.</small></td></tr>` : ''}
    ${b?.res ? `<tr><td>Barras: σ = ${fmt(b.res.sigma, 0)} N/mm² (adm. ${fmt(b.res.adm, 0)})</td><td>${ok(b.res.cumple)}</td></tr><tr><td>Fuerza en cada soporte</td><td>${fmt(b.res.Fsoporte, 0)} N</td></tr>` : ''}</table>`;
}

export function htmlSelectividad(r, ik, fmt) {
  const sel = R.selectividadTableros(r, ik);
  if (!sel.length) return '<p class="placeholder">Con un solo tablero no hay pares que comparar: describe la selectividad entre la general y los circuitos en la nota.</p>';
  const T = { total: '✅ Total', parcial: '⚠️ Parcial', nula: '❌ No hay' };
  const fab = sel.filter((x) => x.s?.fuente);
  const sinTabla = sel.filter((x) => !x.s?.fuente && x.fab?.motivo);
  return `<table class="grid memo-t"><tr><th>Arriba</th><th>Abajo</th><th>Ik kA</th><th>Selectividad</th></tr>
    ${sel.map((x) => `<tr><td>${x.arriba} ${x.A.In} A</td><td>${x.abajo} ${x.B.In} A</td><td>${fmt(x.Ik, 2)}</td><td>${x.s ? T[x.s.tipo] : '–'}${x.s?.Is ? ` hasta ${fmt(x.s.Is / 1000, 2)} kA` : ''}${x.s?.fuente ? ' 🏷️' : ''}</td></tr>`).join('')}</table>
    ${fab.length ? `<p class="tref">🏷️ Según la tabla del fabricante: ${F.juntarFuentes(fab.map((x) => x.s.fuente))}.</p>` : ''}
    ${sinTabla.length ? `<p class="tref">${sinTabla.map((x) => `${x.arriba} y ${x.abajo}: ${x.fab.motivo}`).join('<br>')} Se usan las curvas típicas.</p>` : ''}
    <p class="tref">${fab.length === sel.length ? 'El' : 'Sin modelo o sin tabla del fabricante se comparan curvas típicas; el'} detalle está en <a href="#/selectividad">Selectividad de protecciones</a>.</p>`;
}

export function htmlDistancias(h) {
  const l = R.distanciasSeguridad(h.m());
  return h.det('dist', 'Distancias de seguridad', `<p class="tref">RIC N°18, 6.2.3.2.6. Marca cada exigencia según lo que muestra el proyecto.</p>
    ${l.map((x) => `<div class="item"><p>${x.texto} <small>(${x.ref})</small></p>${h.sel('', `distancias.${x.id}`, [['', 'Sin revisar'], ['si', 'Verificado en el proyecto'], ['no', 'No cumple'], ['na', 'No aplica']])}</div>`).join('')}
    ${h.area('Nota (opcional)', 'distNota', 'Otras distancias del proyecto: líneas aéreas, equipos, etc.')}`);
}

export function htmlIluminacion(h) {
  const l = h.m().iluminacion || [];
  const recs = RECINTOS_LUX.map((x) => [x[0], `${x[1]} (${x[2]} lx)`]);
  return h.det('ilum', 'Iluminación', `<p class="tref">RIC N°18, 6.2.3.2.8 n.º 2 (sobre 20 kW o en MT). Método de los lúmenes con los niveles del RIC N°10, anexo 10.1. Para más detalle usa la calculadora <a href="#/iluminacion">Iluminación</a>.</p>
    ${l.map((f, j) => `<div class="item"><div class="rec-h"><input data-p="iluminacion.${j}.nombre" value="${h.esc(f.nombre)}" placeholder="Recinto" autocomplete="off"><button type="button" class="del" data-del="iluminacion.${j}" aria-label="Quitar">✕</button></div>
      ${h.sel('Tipo de recinto', `iluminacion.${j}.recinto`, recs)}
      <div class="g2 g3c">${h.inp('Largo (m)', `iluminacion.${j}.a`)}${h.inp('Ancho (m)', `iluminacion.${j}.b`)}${h.inp('Altura (m)', `iluminacion.${j}.h`)}
      ${h.inp('Flujo lm c/u', `iluminacion.${j}.flujo`)}${h.inp('W c/u', `iluminacion.${j}.potencia`)}${h.inp('Em lux', `iluminacion.${j}.Em`, { ph: 'tabla' })}</div></div>`).join('')}
    <button type="button" class="add" data-add="iluminacion">+ Recinto</button>
    <div class="result memo-r" id="r-il"></div>`);
}

export function resIluminacion(m, fmt, ok) {
  const l = R.iluminacionRecintos(m.iluminacion || []);
  if (!l.length) return '';
  return `<table class="grid memo-t"><tr><th>Recinto</th><th>N</th><th>E lux</th><th>W/m²</th></tr>
    ${l.map((x) => `<tr><td>${h_(x.nombre)}</td><td>${x.res.N}</td><td>${fmt(x.res.EmReal, 0)} / ${fmt(x.Em, 0)} ${ok(x.cumple)}</td><td>${fmt(x.res.wm2, 1)}</td></tr>`).join('')}</table>`;
}
const h_ = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Campos extra de la puesta a tierra: registro de la medición, RPT medida y descripción (6.2.4.3)
export function camposTierra(h) {
  const t = h.m().tierra;
  return `<h4>Medición de la resistencia de puesta a tierra (RIC N°06, anexo 6.3)</h4>
    <p class="tref">Caída de potencial: el electrodo de corriente C a 6 veces la diagonal mayor como mínimo; R se toma al 61,8 % de C y se verifica la meseta moviendo P.</p>
    <div class="g2">${h.inp('Distancia a C (m)', 'tierra.rptC')}${h.inp('Diagonal mayor de la PT (m)', 'tierra.rptD')}${h.inp('Fecha de la medición', 'tierra.rptFecha', { txt: true })}</div>
    ${(t.rpt || []).map((f, j) => `<div class="memo-fila">${h.inp(j ? '' : 'Distancia P (m)', `tierra.rpt.${j}.d`)}${h.inp(j ? '' : 'R (Ω)', `tierra.rpt.${j}.R`)}<button type="button" class="del" data-del="tierra.rpt.${j}" aria-label="Quitar">✕</button></div>`).join('')}
    <button type="button" class="add" data-add="tierra.rpt">+ Lectura</button>
    <h4>Descripción del sistema (RIC N°18, 6.2.4.3)</h4>
    <div class="g2">${h.inp('Ubicación física', 'tierra.ubicacion', { txt: true })}${h.inp('Cámaras de registro o puntos accesibles', 'tierra.registro', { txt: true })}
      ${h.inp('Tipo de conexión', 'tierra.conexion', { txt: true, ph: 'BT, MT/BT…' })}${h.inp('Interconexiones (anexo 6.5)', 'tierra.interconexion', { txt: true })}</div>`;
}

export function camposMedicion(h) {
  return `<div class="g2">${h.sel('Método', 'tierra.metodo', [['schlumberger', 'Schlumberger'], ['wenner', 'Wenner']], 'data-re')}${h.inp('Fecha de la medición', 'tierra.fechaMed', { txt: true })}</div>
    ${h.inp('Instrumento (marca, modelo, calibración)', 'tierra.instrumento', { txt: true })}`;
}

export function resRPT(m, fmt, ok) {
  const t = m.tierra || {};
  const r = R.medicionRPT({ filas: t.rpt, dC: t.rptC, D: t.rptD });
  if (r.R == null) return '';
  return `<h4>Resistencia medida</h4><table class="kv"><tr><td>R al 61,8 % de C</td><td>${fmt(r.R, 2)} Ω</td></tr>
    <tr><td>Meseta (52 % y 72 %: ${fmt(r.r52, 2)} y ${fmt(r.r72, 2)} Ω)</td><td>${ok(r.meseta, 'Válida', 'Sin meseta')}</td></tr>
    ${r.Dmin ? `<tr><td>C ≥ 6 × diagonal (${fmt(r.Dmin, 1)} m)</td><td>${ok(r.cumpleDist)}</td></tr>` : ''}</table>`;
}

export function htmlEspeciales(h) {
  const m = h.m(); const s = R.sistemasDe(m); const tipo = R.tipoDe(m);
  const emerg = R.llevaEmergencia(m);
  if (!(emerg || s.autogen || s.fv || s.ev || tipo === 'explosivo')) return '';
  const partes = [];
  if (emerg) {
    partes.push(`<h4>Sistema de emergencia (RIC N°08)</h4>
      <div class="g2">${h.sel('Fuente', 'emergencia.fuente', [['', '–'], ['grupo', 'Grupo electrógeno'], ['ups', 'UPS'], ['baterias', 'Baterías o equipos autónomos'], ['empalme', 'Empalme separado']])}${h.inp('Cargas respaldadas (kW)', 'emergencia.kW')}
      ${h.sel('Grupo de consumos (7.1)', 'emergencia.grupo', Object.entries(GRUPOS_RIC08).map(([k, g]) => [k, `${g.nombre}: ${g.texto}`]))}${h.sel('Transferencia', 'emergencia.transferencia', [['', '–'], ['automatica', 'Automática'], ['manual', 'Manual']])}
      ${h.inp('Autonomía (h)', 'emergencia.autonomia', { ph: '2' })}</div>
      ${h.area('Alumbrado de emergencia y señalización (sección 10)', 'emergencia.alumbrado', 'Equipos, ubicación, autonomía y nivel en vías de evacuación. Puedes calcularlo en Alumbrado de emergencia.')}
      <p class="tref">${tipo === 'asistencial' ? 'Recinto asistencial: lista los circuitos, cargas o recintos con su sistema de emergencia (RIC N°11, 3.4.5).' : 'Circuitos o cargas respaldadas (opcional).'}</p>
      ${(m.emergencia?.circuitos || []).map((c, j) => `<div class="item"><div class="rec-h"><input data-p="emergencia.circuitos.${j}.nombre" value="${h.esc(c.nombre)}" placeholder="Circuito, carga o recinto" autocomplete="off"><button type="button" class="del" data-del="emergencia.circuitos.${j}" aria-label="Quitar">✕</button></div>
        <div class="g2">${h.inp('Clase o grupo', `emergencia.circuitos.${j}.clase`, { txt: true })}${h.inp('Sistema de emergencia', `emergencia.circuitos.${j}.sistema`, { txt: true })}</div></div>`).join('')}
      <button type="button" class="add" data-add="emergencia.circuitos">+ Circuito respaldado</button>`);
  }
  if (s.autogen) partes.push(`<h4>Autogeneración en paralelo (RIC N°09)</h4>${h.area('Equipos y ajustes de protección', 'autogen.descripcion', 'Generador, potencia (≤ capacidad del empalme), termomagnético omnipolar, diferencial tipo A o B, relé de potencia inversa (32) y acoplamiento con dos elementos en serie. Con inversores, además: 27/59, 81O/U, anti-isla e inyección cero')}`);
  if (s.fv) partes.push(`<h4>Generación fotovoltaica</h4><div class="g2">${h.inp('Potencia (kWp)', 'fv.kWp')}${h.inp('Inversor (marca, modelo, kW)', 'fv.inversor', { txt: true })}${h.inp('Módulos (cantidad y modelo)', 'fv.modulos', { txt: true })}${h.inp('Punto de conexión y protecciones', 'fv.conexion', { txt: true })}</div>`);
  if (s.ev) partes.push(`<h4>Carga de vehículos eléctricos (RIC N°15)</h4>${h.area('Puntos de carga', 'ev.descripcion', 'Cantidad, potencia, modo de carga, circuito y diferencial (tipo A o B) de cada punto')}`);
  if (tipo === 'explosivo') partes.push(`<h4>Ambiente explosivo (RIC N°12)</h4>${h.area('Clasificación de áreas y equipos', 'especificaciones.zonas', 'Zonas 0/1/2 o 20/21/22, planos de clasificación, sustancias y equipos Ex certificados')}`);
  return h.det('esp', 'Emergencia y sistemas especiales', partes.join(''));
}

export function htmlEspecificaciones(h) {
  const m = h.m(); const tipo = R.tipoDe(m);
  const e = m.especificaciones || {};
  return h.det('et', 'Especificaciones, láminas y cubicación', `
    <h4>Otros componentes (RIC N°18, 6.2.4)</h4>
    <p class="tref">Tableros, protecciones y alimentadores ya salen de la memoria. Agrega aquí luminarias, enchufes, ductos, equipos y sus certificados.</p>
    ${(e.items || []).map((x, j) => `<div class="item"><div class="rec-h"><input data-p="especificaciones.items.${j}.componente" value="${h.esc(x.componente)}" placeholder="Componente" autocomplete="off"><button type="button" class="del" data-del="especificaciones.items.${j}" aria-label="Quitar">✕</button></div>
      <div class="g2">${h.inp('Características', `especificaciones.items.${j}.caracteristicas`, { txt: true })}${h.inp('Norma o certificado', `especificaciones.items.${j}.norma`, { txt: true })}</div></div>`).join('')}
    <button type="button" class="add" data-add="especificaciones.items">+ Componente</button>
    ${tipo === 'edificio' ? h.area('Recinto de empalmes y shaft vertical (6.2.4.4)', 'especificaciones.shaft', 'Cómo se calcularon las dimensiones del recinto o gabinete de empalmes y del shaft (RIC N°01)') : ''}
    ${m.datos?.ric14 ? h.area('Eficiencia energética (RIC N°14)', 'especificaciones.ric14', 'Mediciones separadas, control del alumbrado, caídas de tensión') : ''}
    <h4>Lista de láminas (6.3.8)</h4>
    ${(m.laminas || []).map((x, j) => `<div class="memo-fila">${h.inp(`Lámina ${j + 1}`, `laminas.${j}.titulo`, { txt: true })}<button type="button" class="del" data-del="laminas.${j}" aria-label="Quitar">✕</button></div>`).join('')}
    <button type="button" class="add" data-add="laminas">+ Lámina</button>
    <h4>Cubicación de materiales (6.2.5)</h4>
    <label class="chk"><input type="checkbox" data-p="cubicacionAuto" ${m.cubicacionAuto !== false ? 'checked' : ''}> Incluir la lista calculada desde la memoria (tableros, protecciones, conductores, ductos y puesta a tierra)</label>
    ${(m.cubicacion || []).map((x, j) => `<div class="item"><div class="rec-h"><input data-p="cubicacion.${j}.item" value="${h.esc(x.item)}" placeholder="Material o equipo" autocomplete="off"><button type="button" class="del" data-del="cubicacion.${j}" aria-label="Quitar">✕</button></div>
      <div class="g2">${h.inp('Unidad', `cubicacion.${j}.unidad`, { txt: true })}${h.inp('Cantidad', `cubicacion.${j}.cant`)}</div></div>`).join('')}
    <button type="button" class="add" data-add="cubicacion">+ Material</button>
    <div class="result memo-r" id="r-cub"></div>`);
}

export function resCubicacion(m, r, fmt) {
  const l = R.cubicacion(m, r);
  if (!l.length) return '';
  return `<table class="grid memo-t"><tr><th>Ítem</th><th>Cant.</th></tr>${l.map((x) => `<tr><td>${h_(x.item)}</td><td>${fmt(x.cant, 1)} ${h_(x.unidad)}</td></tr>`).join('')}</table>`;
}

export const NUEVOS = (nuevoId) => ({
  iluminacion: () => ({ id: nuevoId(), nombre: '', recinto: 'ofi-escritura', a: '', b: '', h: '2.6', flujo: '', potencia: '', Em: '' }),
  'tierra.rpt': () => ({ id: nuevoId(), d: '', R: '' }),
  'emergencia.circuitos': () => ({ id: nuevoId(), nombre: '', clase: '', sistema: '' }),
  'especificaciones.items': () => ({ id: nuevoId(), componente: '', caracteristicas: '', norma: '' }),
  laminas: () => ({ id: nuevoId(), titulo: '' }),
  cubicacion: () => ({ id: nuevoId(), item: '', unidad: 'c/u', cant: '1' }),
});

// Completa las partes nuevas de una memoria guardada antes de esta versión
export function completar(m) {
  // Hasta la 1.65.0, lo traído de Nueva instalación quedaba como vivienda (un local, un taller, un carro) o, si era un
  // centro asistencial, como local de reunión: se corrige una vez
  if (!m._tipoRev && m.origen === 'instalacion' && ['vivienda', 'reunion'].includes(m.tipo)) m.tipo = tipoMemoria(m.tipoInstalacion, m.exigencias) || m.tipo;
  m._tipoRev = true;
  m.tipo ??= R.tipoDe(m);
  m.sistemas ??= R.sistemasDe(m);
  m.desc ??= {}; m.suministro ??= {}; m.distancias ??= {};
  m.iluminacion ??= []; m.emergencia ??= { grupo: '1', circuitos: [] }; m.emergencia.circuitos ??= [];
  m.autogen ??= {}; m.fv ??= {}; m.ev ??= {};
  m.especificaciones ??= { items: [] }; m.especificaciones.items ??= [];
  m.laminas ??= []; m.cubicacion ??= [];
  if (m.tierra) m.tierra.rpt ??= [];
}
