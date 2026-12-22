// Secciones de la memoria explicativa que pide el RIC N°18 (punto 6.2) según el tipo de instalación.
// Las llama pdf-memoria.js con sus mismos ayudantes de dibujo (ctx).
import * as R from './memoria-ric.js';
import * as PS from './pasos.js';
import * as FB from './fabricantes.js';
import { n, medicionesDe } from './memoria.js';
import { TIPOS_CABLE } from './data.js';
import { GRUPOS_RIC08 } from './grupo-electrogeno.js';

const si = (b) => (b ? 'Cumple' : 'No cumple');
const ESTADO_DIST = { si: 'Verificado', no: 'No cumple', na: 'No aplica', '': 'Sin revisar' };
const ESQUEMAS = { 'TN-S': 'TN-S (neutralización)', 'TN-C-S': 'TN-C-S', TT: 'TT (tierra de protección)', IT: 'IT' };

// Portada: datos del proyecto
export function portada(c, m) {
  const info = m.info || {}; const d = m.desc || {};
  c.kv([
    ['Tipo de instalación', R.TIPOS[R.tipoDe(m)].nombre],
    ...(info.cliente ? [['Propietario o mandante', info.cliente + (info.rutCliente ? `, RUT ${info.rutCliente}` : '')]] : []),
    ...(info.direccion ? [['Dirección', [info.direccion, d.comuna].filter(Boolean).join(', ')]] : []),
    ...(d.coordenadas ? [['Coordenadas', d.coordenadas]] : []),
    ...(info.autor ? [['Proyectista', info.autor + (info.licencia ? `, licencia SEC clase ${info.licencia}` : '') + (info.rutAutor ? `, RUT ${info.rutAutor}` : '')]] : []),
    ['Fecha', new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })],
  ]);
}

// RIC N°18, 6.2.2
export function descripcion(c, m, r) {
  const d = m.desc || {}; const info = m.info || {};
  c.h1('Descripción de la obra');
  c.h2('Finalidad');
  c.p(d.finalidad || `Instalación eléctrica de consumo: ${R.TIPOS[R.tipoDe(m)].nombre.toLowerCase()}.`);
  c.h2('Ubicación geográfica');
  c.kv([
    ['Dirección', [info.direccion, d.comuna].filter(Boolean).join(', ') || '-'],
    ['Coordenadas (UTM o WGS84)', d.coordenadas || '-'],
  ]);
  if (d.funcionamiento) { c.h2('Funcionamiento'); c.p(d.funcionamiento); }
  const s = R.sistemasDe(m);
  const sist = Object.keys(R.SISTEMAS).filter((k) => s[k]).map((k) => R.SISTEMAS[k].nombre);
  if (sist.length) c.p(`La instalación incluye: ${sist.join('; ')}.`);
  c.h2('Criterios de diseño');
  R.criteriosDiseno(m, r).forEach((x) => c.p(`• ${x}`, { sep: 0.5 }));
}

// RIC N°18, 6.2.3.1: sistema desde el cual se alimenta la instalación
export function suministro(c, m, r) {
  const su = m.suministro || {}; const d = r.tab.datos;
  c.h1('Sistema de alimentación y datos generales');
  c.kv([
    ...(su.distribuidora ? [['Empresa distribuidora', su.distribuidora]] : []),
    ...(su.empalme ? [['Empalme', su.empalme]] : []),
    ...(su.cliente ? [['N° de cliente o medidor', su.cliente]] : []),
    ...(n(su.kW) > 0 ? [['Potencia declarada', `${c.fmt(n(su.kW), 1)} kW`]] : []),
    ['Potencia instalada / de demanda', `${c.fmt(r.tab.Pinst / 1000, 2)} kW / ${c.fmt(r.tab.P / 1000, 2)} kW`],
    ...(su.esquema ? [['Esquema de conexión a tierra', ESQUEMAS[su.esquema] || su.esquema]] : []),
    ['Tensión entre fases / fase-neutro', `${c.fmt(d.V, 0)} V / ${c.fmt(d.Vf, 0)} V`],
    ['Frecuencia', `${c.fmt(d.f, 0)} Hz`],
    ...(r.cc?.modo === 'empalme' ? [['Cortocircuito en el punto de suministro (distribuidora)', `${c.fmt(r.cc.IkEmp, 2)} kA`]] : []),
    ...(r.cc && r.cc.modo !== 'empalme' ? [['Red de media tensión', `${c.fmt(n(m.cc?.Ured), 1)} kV, ${c.fmt(n(m.cc?.Ikred), 1)} kA; transformador ${c.fmt(n(m.cc?.Str), 0)} kVA`]] : []),
    ['Factor de potencia a lograr', c.fmt(d.fpObj)],
    ['Resistividad del cobre (caída de tensión)', `${c.fmt(d.rho, 4)} ohm·mm²/m`],
    ['Reactancia de los cables', `${c.fmt(d.x, 3)} mohm/m`],
  ]);
  if (su.mediciones) c.p(`Mediciones en terreno: ${su.mediciones}`);
}

// Ik en cada tablero y poder de corte (RIC N°18, 6.2.3.2.7)
export function poderCorte(c, m, r, ik) {
  if (!r.cc) return;
  c.h2('Cortocircuito en cada tablero y poder de corte de las protecciones');
  c.p('Ik en cada tablero: a la impedancia del punto de entrada se suma la de cada alimentador, R = ρ · L / S con ρ = 0,018 ohm·mm²/m (cobre frío, Ik máxima) y X = x · L. El poder de corte de cada protección debe ser igual o mayor a la Ik del punto donde se instala (IEC 60364-4-43, 434.5).', { gris: true, size: 8 });
  const conModelo = r.tab.tableros.filter((t) => FB.modelo(t.tablero.modelo) || FB.modelo(t.tablero.modeloCirc));
  if (conModelo.length) {
    c.p('Protecciones especificadas (marca y modelo, poder de corte de catálogo):', { size: 8 });
    for (const t of conModelo) {
      const mg = FB.modelo(t.tablero.modelo); const mc = FB.modelo(t.tablero.modeloCirc); const q = ik[t.id] || {};
      c.p(`${t.nombre}: ${[mg ? `general ${FB.nombreDe(mg)} ${t.alim.Id ?? ''} A (${FB.textoPdc(mg, t.alim.Id)})` : '', mc ? `circuitos ${FB.nombreDe(mc)} (${FB.textoPdc(mc, 16)})` : ''].filter(Boolean).join('; ')}${q.pdcInfo?.fil ? `. Filiación con la general: ${c.fmt(q.pdcInfo.pdcCircFil, 1)} kA (${q.pdcInfo.fil.fuente})` : ''}.`, { size: 8 });
    }
    c.p(`Fuentes: ${[...new Set(conModelo.flatMap((t) => [FB.modelo(t.tablero.modelo), FB.modelo(t.tablero.modeloCirc)]).filter(Boolean).map((x) => x.fuente))].join('; ')}.`, { gris: true, size: 8 });
  }
  c.tabla(['Tablero', 'Z mohm', 'Ik kA', 'PdC mínimo kA', 'PdC proyectado kA', 'Verificación'],
    r.tab.tableros.map((t) => { const q = ik[t.id] || {}; return [t.nombre, c.fmt(q.Z, 2), c.fmt(q.Ik, 2), q.pdcMin != null ? c.fmt(q.pdcMin, 1) : '-', q.pdc ? c.fmt(q.pdc, 1) : '-', q.pdc ? si(q.cumplePdc) : 'Indicar']; }),
    [0.24, 0.13, 0.12, 0.16, 0.18, 0.17]);
}

// Verificación de las protecciones: sobrecarga, y corte por falla con la Ik mínima (Proyecto paso a paso, paso 6)
export function protecciones(c, m, r, ik) {
  if (!r.cc) return;
  const ps = PS.proteccionesTableros(m, r, ik);
  if (!ps.length) return;
  const TN = PS.esquemaTN(m);
  const t = (x) => (x == null ? '-' : Number.isFinite(x) ? `${c.fmt(x, 2)} s` : '> 1 h');
  c.h2('Verificación de las protecciones');
  c.p(`Sobrecarga: Ib ≤ In ≤ Iz (IEC 60364-4-43, 433.1). Corte por falla a tierra: con la Ik mínima al final del tramo protegido (c = 0,95, conductor caliente ρ = 0,0225 ohm·mm²/m, vuelta por la tierra de protección mínima del RIC N°06, anexo 6.7; IEC 60909-0) la protección debe abrir en 0,4 s o menos (RIC N°05, 8.7.6.2 y tabla 5.1, 220 V a tierra)${TN ? '' : '; en esquema TT la protección contra contactos indirectos la dan los diferenciales y el tiempo es informativo'}. Tiempos según las curvas típicas IEC 60898-1 e IEC 60947-2.`, { gris: true, size: 8 });
  c.tabla(['Alimentador', 'Ib A', 'In A', 'Iz A', 'Ik mín A', 'Abre en', 'Verificación'],
    ps.map((p) => [p.nombre, c.fmt(p.Ib, 1), p.In ?? '-', p.Iz != null ? c.fmt(p.Iz, 1) : '-', p.IkMin != null ? c.fmt(p.IkMin * 1000, 0) : '-', t(p.t),
      [p.sobrecargaOk, p.corteOk].some((x) => x === false) ? 'No cumple' : p.sobrecargaOk == null ? '-' : 'Cumple']),
    [0.2, 0.1, 0.1, 0.1, 0.14, 0.14, 0.22]);
  const filas = ps.flatMap((p) => p.circuitos.filter((x) => x.In).map((x) => [`${p.nombre}: ${x.cant > 1 ? `${x.cant} × ` : ''}${x.nombre}`, c.fmt(x.Ib, 1), `${x.curva}${x.In}${x.sugerido ? '*' : ''}`, x.Iz != null ? c.fmt(x.Iz, 0) : '-', x.IkMin != null ? c.fmt(x.IkMin * 1000, 0) : '-', t(x.t),
    // Sin sección no hay Iz y sin largo no hay Ik mínima: eso no se da por cumplido
    [x.sobrecargaOk, x.corteOk].some((y) => y === false) ? 'No cumple' : x.Iz == null ? 'Falta sección' : TN && x.corteOk == null ? 'Falta largo' : 'Cumple']));
  if (filas.length) {
    c.tabla(['Circuito', 'Ib A', 'Prot.', 'Iz A', 'Ik mín A', 'Abre en', 'Verificación'], filas, [0.3, 0.09, 0.1, 0.09, 0.12, 0.12, 0.18]);
    c.p('* Automático sugerido: el primero normalizado mayor o igual que la corriente del circuito. Iz de la tabla 4.4 del RIC N°04, sin factor de agrupamiento, con el cable de los circuitos de cada tablero: ' + ps.filter((p) => p.circuitos.length).map((p) => `${p.nombre}, ${PS.textoCableCircuitos(p.cableC)}`).join('; ') + '.', { gris: true, size: 8 });
  }
}

// RIC N°18, 6.2.3.2.8 n.º 1
export function selectividad(c, m, r, ik) {
  const sel = R.selectividadTableros(r, ik);
  if (!sel.length && !m.selectividadNota) return;
  c.h1('Coordinación y selectividad de protecciones');
  if (sel.length) {
    c.p('Se comparan las curvas tiempo-corriente de la protección general de cada tablero con la del tablero que lo alimenta, hasta la Ik calculada en el tablero de aguas abajo: hay selectividad si el tiempo mínimo de disparo de la de arriba es mayor que el tiempo máximo de despeje de la de abajo. Modulares IEC 60898-1 (curvas B, C, D) y caja moldeada IEC 60947-2; se confirma con las tablas del fabricante.', { gris: true, size: 8 });
    const desc = (p) => `${p.modelo ? `${FB.modelo(p.modelo).nombre} ` : ''}${p.tipo === 'mcb' ? `${p.In} A curva ${p.curva}` : p.tipo === 'mccb' ? `${p.In} A${p.modelo ? '' : ' caja moldeada'} (Im ${c.fmt(p.Im, 0)} A)` : `${p.In} A`}`;
    const TIPO = { total: 'Total', parcial: 'Parcial', nula: 'No hay' };
    c.tabla(['Aguas arriba', 'Aguas abajo', 'Ik kA', 'Selectividad', 'Límite'],
      sel.map((x) => [`${x.arriba}: ${desc(x.A)}`, `${x.abajo}: ${desc(x.B)}`, c.fmt(x.Ik, 2), x.s ? `${TIPO[x.s.tipo]}${x.s.fuente ? ' (fabricante)' : ''}` : '-', x.s?.Is ? `${c.fmt(x.s.Is / 1000, 2)} kA` : x.s?.tipo === 'total' ? (x.s.hastaPdc ? 'hasta el PdC' : 'hasta Ik') : '-']),
      [0.3, 0.3, 0.1, 0.14, 0.16]);
    const fab = sel.filter((x) => x.s?.fuente).map((x) => x.s.fuente);
    if (fab.length) c.p(`(fabricante): límite de selectividad tomado de la tabla del fabricante: ${FB.juntarFuentes(fab)}. En los demás pares, comparación de curvas típicas.`, { gris: true, size: 8 });
    const malos = sel.filter((x) => x.s && x.s.tipo !== 'total');
    if (malos.length) c.p(`Revisar: ${malos.map((x) => `${x.arriba} - ${x.abajo}`).join('; ')}. Subir la protección de aguas arriba, usar curva D o caja moldeada con disparo regulable, o confirmar con las tablas de selectividad del fabricante.`, { size: 8 });
  }
  if (m.selectividadNota) c.p(m.selectividadNota);
}

// RIC N°02: diferenciales de cada tablero (6.2.6) y lo que debe cumplir y llevar cada tablero
const ESTADO02 = { ok: 'Cumple', no: 'No cumple', exige: 'Debe llevar', info: 'Dato' };
export function tablerosRIC02(c, m, r, ik) {
  const ps = PS.proteccionesTableros(m, r, ik);
  if (!ps.length) return;
  c.h1('Tableros eléctricos (RIC N°02)');
  c.p('Diferenciales: la corriente nominal de cada protección diferencial debe ser igual o mayor que la de la protección termomagnética de aguas arriba, o la suma de las corrientes nominales de los automáticos que dependen de él no debe superarla (RIC N°02, 6.2.6); máximo 3 circuitos por diferencial (RIC N°10, 5.1.3.7). Del diferencial a sus automáticos, y de la general a varios diferenciales, con barra de distribución o peine (6.2.4).', { gris: true, size: 8 });
  const inst = PS.ric02Instalacion(r);
  if (inst.length) c.tabla(['Punto', 'Tablero general', 'Estado'], inst.map((x) => [x.ref, x.texto, ESTADO02[x.estado]]), [0.1, 0.72, 0.18], { izq: [1] });
  for (const p of ps) {
    c.h2(p.nombre);
    if (p.difs?.length) {
      c.tabla(['Diferencial', 'Circuitos', 'Suma In A', 'General A', 'In dif. A', '6.2.6'],
        p.difs.map((g) => [`${g.nombre} · ${g.polos}P ${g.sens} mA${g.tipoDif ? ` tipo ${g.tipoDif}` : ''}`, g.keys.map((j) => `${p.circuitos[j]?.cant > 1 ? `${p.circuitos[j].cant} x ` : ''}${p.circuitos[j]?.nombre || ''}`).join(', '), c.fmt(g.suma, 0), g.InArriba ?? '-', g.In ?? '-', g.ok ? 'Cumple' : 'No cumple']),
        [0.18, 0.4, 0.1, 0.1, 0.1, 0.12], { izq: [1] });
    }
    const orden = { no: 0, ok: 1, exige: 2, info: 3 };
    const xs = [...(p.ric02 || [])].sort((a, b) => orden[a.estado] - orden[b.estado]);
    if (xs.length) c.tabla(['Punto', 'Exigencia', 'Estado'], xs.map((x) => [x.ref, x.texto, ESTADO02[x.estado]]), [0.12, 0.7, 0.18], { size: 7, izq: [1] });
  }
  c.p('"Debe llevar": exigencia del pliego que se cumple al construir el tablero y se comprueba en terreno (anexo 2.3 del RIC N°02 sobre 100 A).', { gris: true, size: 8 });
}

// RIC N°02, 6.2.8
export function barras(c, m, r, ik) {
  const b = R.barrasTableros(r, ik);
  if (!b.length) return;
  c.h1('Esfuerzos dinámicos en barras');
  c.p('Tableros de más de 500 A (RIC N°02, 6.2.8). IEC 60865-1: ip = κ · √2 · Ik, κ = 1,02 + 0,98 · e^(-3R/X); fuerza entre fases F = 0,2 · (√3/2) · ip² · l / a (N, ip en kA); tensión σ = 0,73 · F · l / (8 · Z) con Z = b · e² / 6 por pletina; admisible 1,5 · Rp0,2. Fuerza en cada soporte ≈ 1,1 · F.', { gris: true, size: 8 });
  for (const x of b) {
    c.h2(`${x.nombre} (${x.Id} A)`);
    if (!x.res) { c.p('Faltan las dimensiones de las barras (ancho, espesor, separación entre fases y distancia entre soportes).', { size: 8 }); continue; }
    const q = x.res; const d = x.datos;
    c.kv([
      ['Barras', `${d.n && n(d.n) > 1 ? `${d.n} × ` : ''}${d.b} × ${d.e} mm, separación ${d.a} mm, soportes cada ${d.l} mm`],
      ['Ik en el tablero / κ / ip', `${c.fmt(x.Ik, 2)} kA / ${c.fmt(q.kappa, 3)} / ${c.fmt(q.ip, 2)} kA`],
      ['Fuerza entre fases F', `${c.fmt(q.F, 0)} N`],
      ['Tensión en la barra σ', `${c.fmt(q.sigma, 1)} N/mm² (admisible ${c.fmt(q.adm, 0)}): ${si(q.cumple)}`],
      ['Fuerza en cada soporte (para elegir aisladores)', `${c.fmt(q.Fsoporte, 0)} N`],
    ]);
  }
}

// RIC N°18, 6.2.3.2.6
export function distancias(c, m) {
  const l = R.distanciasSeguridad(m);
  c.h1('Análisis de distancias de seguridad');
  c.tabla(['Exigencia', 'Referencia', 'Estado'], l.map((x) => [x.texto, x.ref, ESTADO_DIST[x.estado] || '-']), [0.62, 0.22, 0.16]);
  if (m.distNota) c.p(m.distNota);
}

// RIC N°18, 6.2.3.2.8 n.º 2
export function iluminacion(c, m) {
  const l = R.iluminacionRecintos(m.iluminacion || []);
  if (!l.length) return;
  c.h1('Cálculos de iluminación');
  c.p('Método de los lúmenes: N = Em · S / (Φ · CU · fm); índice del local k = a · b / (h · (a + b)); niveles mínimos del RIC N°10, anexo 10.1 (UNE-EN 12464-1). VEEI = P · 100 / (S · Em).', { gris: true, size: 8 });
  c.tabla(['Recinto', 'S m²', 'Em lux', 'Φ lm', 'k', 'CU', 'N', 'E real lux', 'W/m²', 'VEEI', 'Verif.'],
    l.map((x) => [x.nombre, c.fmt(x.res.S, 1), c.fmt(x.Em, 0), c.fmt(x.flujo, 0), c.fmt(x.res.k, 2), c.fmt(x.res.CU, 2), String(x.res.N), c.fmt(x.res.EmReal, 0), c.fmt(x.res.wm2, 1), c.fmt(x.res.veei, 2), si(x.cumple)]),
    [0.22, 0.07, 0.07, 0.08, 0.06, 0.06, 0.05, 0.1, 0.08, 0.08, 0.13], { size: 7 });
}

// Registro de la medición de resistividad (RIC N°18, 6.2.3.2.8 n.º 3)
export function registroResistividad(c, m) {
  const t = m.tierra || {};
  c.kv([
    ['Fecha de la medición', t.fechaMed || '-'],
    ['Método', t.metodo === 'wenner' ? 'Wenner' : 'Schlumberger'],
    ...(t.instrumento ? [['Instrumento (marca, modelo, calibración)', t.instrumento]] : []),
  ]);
}

// Medición de la resistencia de puesta a tierra (RIC N°06, anexo 6.3)
export function medicionRPT(c, m) {
  const t = m.tierra || {};
  const res = R.medicionRPT({ filas: t.rpt, dC: t.rptC, D: t.rptD });
  if (!res.puntos.length) return;
  c.h2('Resistencia de puesta a tierra medida (caída de potencial, RIC N°06 anexo 6.3)');
  c.kv([
    ...(t.rptFecha ? [['Fecha de la medición', t.rptFecha]] : []),
    ['Distancia al electrodo de corriente C', res.dC ? `${c.fmt(res.dC, 1)} m${res.Dmin ? ` (mínimo 6 veces la diagonal: ${c.fmt(res.Dmin, 1)} m, ${res.cumpleDist ? 'cumple' : 'no cumple'})` : ''}` : '-'],
  ]);
  c.tabla(['Distancia P m', '% de C', 'R ohm'], res.puntos.map((q) => [c.fmt(q.d, 1), res.dC ? c.fmt((q.d / res.dC) * 100, 0) : '-', c.fmt(q.R, 2)]), [0.34, 0.33, 0.33]);
  if (res.puntos.length >= 2) curvaRPT(c, res);
  if (res.R != null) {
    c.kv([
      ['Resistencia al 61,8 % de C', `${c.fmt(res.R, 2)} ohm`],
      ['Lecturas a 52 % y 72 % de C', `${c.fmt(res.r52, 2)} y ${c.fmt(res.r72, 2)} ohm (${c.fmt(res.desv * 100, 1)} %${res.meseta ? ', meseta válida' : ', sin meseta: alejar C y repetir'})`],
    ]);
  }
}

// Curva R vs distancia de P (gráfico lineal)
function curvaRPT(c, res) {
  const { doc } = c;
  const alto = 55; c.espacio(alto + 14);
  const y0 = c.getY(); const x0 = c.M + 14; const w = c.ANCHO - 20;
  const xs = res.puntos.map((q) => q.d); const ys = res.puntos.map((q) => q.R);
  const xMax = Math.max(res.dC || 0, ...xs); const yMax = Math.max(...ys) * 1.15;
  const X = (v) => x0 + (v / xMax) * w; const Y = (v) => y0 + alto - (v / yMax) * alto;
  doc.setDrawColor(200); doc.setLineWidth(0.08);
  for (let i = 0; i <= 5; i++) {
    doc.line(x0, y0 + (alto * i) / 5, x0 + w, y0 + (alto * i) / 5);
    doc.line(x0 + (w * i) / 5, y0, x0 + (w * i) / 5, y0 + alto);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(80);
    c.texto(c.fmt((yMax * (5 - i)) / 5, 1), x0 - 1.5, y0 + (alto * i) / 5 + 1, { align: 'right' });
    c.texto(c.fmt((xMax * i) / 5, 0), x0 + (w * i) / 5, y0 + alto + 4, { align: 'center' });
  }
  doc.setDrawColor(60); doc.setLineWidth(0.2); doc.rect(x0, y0, w, alto);
  if (res.dC) { doc.setDrawColor(200, 60, 60); doc.setLineWidth(0.15); doc.line(X(0.618 * res.dC), y0, X(0.618 * res.dC), y0 + alto); }
  doc.setDrawColor(15, 61, 94); doc.setLineWidth(0.4);
  for (let i = 1; i < res.puntos.length; i++) doc.line(X(xs[i - 1]), Y(ys[i - 1]), X(xs[i]), Y(ys[i]));
  doc.setFillColor(15, 61, 94);
  res.puntos.forEach((q) => doc.circle(X(q.d), Y(q.R), 0.8, 'F'));
  doc.setFontSize(8); doc.setTextColor(30);
  c.texto('Distancia del electrodo de potencial P (m)', x0 + w / 2, y0 + alto + 9, { align: 'center' });
  c.texto('R (ohm)', x0 - 12, y0 - 2);
  c.setY(y0 + alto + 14);
}

// RIC N°18, 6.2.4.3
export function descripcionPT(c, m, r) {
  const t = m.tierra || {}; const ti = r.ti;
  c.h2('Descripción del sistema de puesta a tierra (RIC N°18, 6.2.4.3)');
  const union = { exotermica: 'soldadura exotérmica', bronce: 'soldadas con bronce', apernada: 'apernadas o prensadas' }[t.union] || '';
  const filas = [
    ['Ubicación física', t.ubicacion || '-'],
    ['Electrodo', ti.electrodo === 'malla' ? `Malla de ${t.A || '-'} × ${t.B || '-'} m, retícula ${t.ret || '-'} m, a ${t.he || '-'} m` : (t.Le ? `${t.Le} m` : '-')],
    ['Conductor', `Cobre desnudo ${c.fmt(ti.Sc, 1)} mm²${ti.L > 0 && ti.electrodo === 'malla' ? `, ${c.fmt(ti.L, 0)} m` : ''}`],
    ['Uniones', union || '-'],
    ['Puntos accesibles o cámaras de registro', t.registro || '-'],
    ['Tipo de conexión', t.conexion || (R.sistemasDe(m).mt ? 'MT/BT' : 'BT')],
    ['Interconexión con otras puestas a tierra (RIC N°06, anexo 6.5)', t.interconexion || '-'],
  ];
  // Valores largos en párrafo para que no se monten sobre el nombre
  c.kv(filas.filter(([k, v]) => k.length + String(v).length <= 95));
  filas.filter(([k, v]) => k.length + String(v).length > 95).forEach(([k, v]) => c.p(`${k}: ${v}`));
}

// RIC N°08, N°09, N°11, N°15 y generación distribuida, según el tipo y los sistemas
export function sistemasEspeciales(c, m, r) {
  const s = R.sistemasDe(m); const tipo = R.tipoDe(m);
  const emerg = R.llevaEmergencia(m);
  if (!(emerg || s.autogen || s.fv || s.ev || tipo === 'explosivo')) return;
  c.h1('Sistemas de emergencia, autogeneración y especiales');
  if (emerg) {
    const e = R.emergenciaDe(m, r);
    c.h2('Sistema de emergencia (RIC N°08)');
    const FUENTE = { grupo: 'Grupo electrógeno', ups: 'UPS', baterias: 'Baterías o equipos autónomos', empalme: 'Empalme separado' };
    const g = GRUPOS_RIC08[e.grupo];
    c.kv([
      ['Fuente', FUENTE[e.fuente] || '-'],
      ['Potencia de las cargas respaldadas', e.P > 0 ? `${c.fmt(e.P, 1)} kW` : '-'],
      ['Clasificación (RIC N°08, 7.1)', g ? `${g.nombre}: ${g.texto}` : '-'],
      ['Transferencia (RIC N°08, 8.8.1)', e.transferencia === 'manual' ? 'Manual' : e.transferencia === 'automatica' ? 'Automática' : '-'],
      ...(e.ge ? [
        ['Grupo electrógeno seleccionado', `${e.ge.Sgen ?? '-'} kVA (${c.fmt(e.ge.kWgen, 0)} kW a cos φ 0,8)`],
        ['Combustible para 120 min a plena carga (RIC N°08, 8.8.2)', `${c.fmt(e.ge.litrosRIC, 0)} L`],
        ...(e.ge.ric08?.automatica && e.transferencia === 'manual' ? [['Observación', 'Los grupos 1 y 2 exigen transferencia automática (8.8.1)']] : []),
      ] : []),
      ...(e.autonomia ? [['Autonomía', `${e.autonomia} h`]] : []),
    ]);
    if (e.alumbrado) c.p(`Alumbrado de emergencia (RIC N°08, sección 10): ${e.alumbrado}`);
    const circ = (e.circuitos || []).filter((x) => x.nombre);
    if (circ.length) {
      c.p(tipo === 'asistencial' ? 'Listado de circuitos, cargas o recintos y su sistema de emergencia (RIC N°11, 3.4.5):' : 'Circuitos respaldados:', { size: 8.5 });
      c.tabla(['Circuito, carga o recinto', 'Clase o grupo', 'Sistema de emergencia'], circ.map((x) => [x.nombre, x.clase || '-', x.sistema || '-']), [0.5, 0.2, 0.3]);
    }
  }
  if (s.autogen) {
    c.h2('Autogeneración en paralelo con la red (RIC N°09)');
    c.p('Potencia no superior a la capacidad del empalme (5.2). Protecciones (6.2): sobrecorriente de fases con termomagnético omnipolar, bipolar o tetrapolar (6.3.1); falla a tierra con diferencial tipo A o B, de 30 mA como máximo bajo 10 kW y de 300 mA como máximo desde 10 kW (6.4.1); protección de red e instalación con sobre y baja tensión (59/27), sobre y baja frecuencia (81O/81U) y anti-isla, que no se exige a los grupos electrógenos (6.5.1); potencia inversa (32); y control de inyección cero en los sistemas con convertidores estáticos (6.7.1). Sobre 30 kW, equipo que registra solo la generación (8.2).', { gris: true, size: 8 });
    if (m.autogen?.descripcion) c.p(m.autogen.descripcion);
  }
  if (s.fv) {
    const f = m.fv || {};
    c.h2('Generación fotovoltaica conectada a la red');
    c.kv([
      ['Potencia del generador', f.kWp ? `${f.kWp} kWp` : '-'],
      ['Inversor', f.inversor || '-'],
      ['Módulos', f.modulos || '-'],
      ['Punto de conexión y protecciones', f.conexion || '-'],
    ]);
  }
  if (s.ev) {
    c.h2('Carga de vehículos eléctricos (RIC N°15)');
    c.p('Circuito de recarga individual o múltiple desde un tablero (4.11 y 4.12). Diferencial al menos tipo A de 30 mA en modos 1, 2 y 4; en modo 3 tipo B, o tipo A de 30 mA más detección de fuga continua sobre 6 mA (12.5).', { gris: true, size: 8 });
    if (m.ev?.descripcion) c.p(m.ev.descripcion);
  }
  if (tipo === 'explosivo') {
    c.h2('Ambiente explosivo (RIC N°12)');
    c.p(m.especificaciones?.zonas || 'Falta la clasificación de áreas: plano de zonas en planta y elevación y propiedades de los materiales peligrosos (4.3).');
  }
}

// RIC N°18, 6.2.4
export function especificaciones(c, m, r, ik) {
  const e = m.especificaciones || {};
  c.h1('Especificaciones técnicas');
  c.p('Componentes con certificación de seguridad vigente (DS N°298/2005). Las características se fijan por los reglamentos y normas nacionales; en su ausencia, por normas extranjeras o marca y modelo de referencia (RIC N°18, 6.2.4.2).', { gris: true, size: 8 });
  c.h2('Tableros, protecciones y alimentadores');
  c.tabla(['Tablero', 'Protección general', 'PdC kA', 'Alimentador', 'Cable', 'Método'],
    r.tab.tableros.map((t) => {
      const q = ik[t.id] || {};
      return [t.nombre, t.alim.Id ? `${t.tablero.fases === '1' ? '2' : '4'}P ${t.alim.Id} A` : '-', q.pdc ? c.fmt(q.pdc, 1) : (q.pdcMin ? `>= ${c.fmt(q.pdcMin, 1)}` : '-'),
        t.alim.S ? `${c.fmt(t.alim.S)} mm²${n(t.tablero.L) > 0 ? `, ${c.fmt(n(t.tablero.L), 0)} m` : ''}` : '-', (TIPOS_CABLE[t.tablero.tipo] || '').split(' (')[0].replace('Servicio ', ''), t.tablero.metodo || 'B1'];
    }), [0.18, 0.18, 0.1, 0.2, 0.16, 0.18]);
  const items = (e.items || []).filter((x) => x.componente);
  if (items.length) {
    c.h2('Otros componentes');
    c.tabla(['Componente', 'Características', 'Norma o certificado'], items.map((x) => [x.componente, x.caracteristicas || '', x.norma || '']), [0.3, 0.45, 0.25]);
  }
  if (R.tipoDe(m) === 'edificio') { c.h2('Recinto de empalmes y shaft vertical (RIC N°18, 6.2.4.4; RIC N°01)'); c.p(e.shaft || 'Falta detallar cómo se dimensionaron el recinto de empalmes y el shaft vertical.'); }
  if (m.datos?.ric14) { c.h2('Eficiencia energética (RIC N°14)'); c.p(e.ric14 || 'Falta describir el cumplimiento del RIC N°14 (mediciones separadas, control de alumbrado, caídas de tensión).'); }
  const lam = (m.laminas || []).filter((x) => x.titulo);
  if (lam.length) {
    c.h2('Lista de láminas (RIC N°18, 6.3.8)');
    c.tabla(['Lámina', 'Título y descripción'], lam.map((x, i) => [`${i + 1} de ${lam.length}`, x.titulo]), [0.15, 0.85]);
  }
}

// RIC N°18, 6.2.5
export function cubicacion(c, m, r) {
  const l = R.cubicacion(m, r);
  if (!l.length) return;
  c.h1('Cubicación de materiales');
  if (l.some((x) => x.auto)) c.p('Las cantidades calculadas desde la memoria incluyen 10 % de holgura en conductores y ductos; los conductores de alimentadores cuentan fases, neutro y tierra.', { gris: true, size: 8 });
  c.tabla(['Ítem', 'Unidad', 'Cantidad'], l.map((x) => [x.item, x.unidad, c.fmt(x.cant, 1)]), [0.7, 0.12, 0.18]);
}

// Documentos que se adjuntan y lista de verificación del contenido (RIC N°18, 6.1.1 y 6.2)
export function verificacion(c, m, r) {
  const v = R.contenidoExigido(m, r);
  c.h1('Contenido exigido y documentos adjuntos');
  c.p(`Según RIC N°18, 6.2.1, ${v.obligatoria ? 'la memoria explicativa es obligatoria' : 'la memoria explicativa no es obligatoria'} para esta instalación (${R.TIPOS[R.tipoDe(m)].nombre.toLowerCase()}, ${c.fmt(v.kW, 1)} kW instalados${R.sistemasDe(m).mt ? ', empalme en MT' : ''}).${v.sobre20 ? ' Sobre 20 kW o en media tensión se agregan selectividad, iluminación y el diseño de la puesta a tierra con su medición (6.2.3.2.8).' : ''}`, { size: 8.5 });
  const EST = { ok: 'Incluido', falta: 'Pendiente', adjunto: 'Se adjunta' };
  c.tabla(['Contenido', 'Referencia', 'Estado'], v.items.map((x) => [x.texto, x.ref, EST[x.estado]]), [0.55, 0.3, 0.15], { size: 7.5 });
}

export function firma(c, m) {
  const info = m.info || {};
  c.espacio(32);
  c.setY(c.getY() + 16);
  const { doc } = c;
  doc.setDrawColor(60); doc.setLineWidth(0.2);
  const x = c.W - c.M - 70;
  doc.line(x, c.getY(), c.W - c.M, c.getY());
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(30);
  let y = c.getY() + 4;
  for (const l of [info.autor || 'Proyectista', info.licencia ? `Licencia SEC clase ${info.licencia}` : '', info.rutAutor ? `RUT ${info.rutAutor}` : ''].filter(Boolean)) { c.texto(l, x + 35, y, { align: 'center' }); y += 4; }
  c.setY(y + 2);
}

export { medicionesDe };
