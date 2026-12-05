// Lee los datos de una factura o boleta desde el texto que entrega el lector de texto del teléfono (ML Kit).
// Lógica sin pantalla, para poder probarla. Siempre se revisa a mano antes de guardar: lo que no se encuentra
// queda vacío y se avisa en "faltan".
//
// Entrada: líneas [{ t, x, y, w, h }] tal como las entrega el lector (cada una con su posición en la foto),
// o un texto con saltos de línea. Las líneas que están a la misma altura se juntan en una fila, así una
// fila de la tabla de detalle (código, descripción, cantidad, precio, total) queda junta aunque el lector
// la entregue en pedazos.
import { validarRut, formatearRut, limpiarRut } from './cotizacion.js';

const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const MESES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };
const UNID = { un: 'un', und: 'un', unid: 'un', unidad: 'un', uni: 'un', c_u: 'un', cu: 'un', pza: 'un', pz: 'un', m: 'm', mt: 'm', mts: 'm', mtr: 'm', metro: 'm', metros: 'm', rollo: 'rollo', rll: 'rollo', caja: 'caja', cj: 'caja', kit: 'kit', gl: 'gl', kg: 'un', par: 'un' };

// Junta en filas las líneas que están a la misma altura y las ordena de izquierda a derecha
export function filas(entrada) {
  if (typeof entrada === 'string') return entrada.split(/\r?\n/).map((t) => t.trim()).filter(Boolean).map((t) => ({ texto: t, partes: [t] }));
  const ls = (entrada || []).filter((l) => String(l.t || '').trim());
  if (!ls.length) return [];
  if (ls.some((l) => !Number.isFinite(l.y) || !Number.isFinite(l.h))) return ls.map((l) => ({ texto: l.t.trim(), partes: [l.t.trim()] }));
  const alto = [...ls.map((l) => l.h)].sort((a, b) => a - b)[Math.floor(ls.length / 2)] || 10;
  const orden = [...ls].sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  const out = [];
  for (const l of orden) {
    const c = l.y + l.h / 2;
    const f = out[out.length - 1];
    if (f && Math.abs(c - f.c) <= alto * 0.55) { f.ls.push(l); f.c = (f.c * (f.ls.length - 1) + c) / f.ls.length; } else out.push({ c, ls: [l] });
  }
  return out.map((f) => { const p = f.ls.sort((a, b) => a.x - b.x).map((l) => l.t.trim()); return { texto: p.join('  '), partes: p }; });
}

// "$ 23.411" → 23411 · "2,5" → 2.5 · "1.234,50" → 1234.5 · "19%" → null
export function numero(s) {
  let t = String(s || '').replace(/[$\s]/g, '');
  if (!/^-?\d[\d.,]*$/.test(t)) return null;
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  else if (/^\d+\.\d{1,2}$/.test(t)) { /* decimal con punto: 2.5 */ } else t = t.replace(/[.,]/g, '');
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
// Números de una fila, en orden, con su posición. No cuenta porcentajes, RUT ni fechas.
function numerosDe(texto) {
  const limpio = String(texto).replace(/\d{1,2}\.?\d{3}\.?\d{3}\s*-\s*[\dkK]\b/g, ' ').replace(/\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b/g, ' ').replace(/\d+([.,]\d+)?\s*%/g, ' ');
  const xs = [];
  const re = /\$?\s?-?\d[\d.,]*/g; let m;
  while ((m = re.exec(limpio))) { const v = numero(m[0].replace(/[.,]$/, '')); if (v != null) xs.push({ v, i: m.index, s: m[0].trim() }); }
  return xs;
}

const ISO = (d, m, a) => {
  if (a < 100) a += 2000;
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && a >= 2000 && a <= 2100)) return '';
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};
export function fechaDe(texto) {
  const t = sinTildes(texto).toLowerCase();
  let m = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/); if (m) return ISO(+m[3], +m[2], +m[1]);
  m = t.match(/\b(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{2,4})\b/); if (m) return ISO(+m[1], +m[2], +m[3]);
  m = t.match(/\b(\d{1,2})\s*(?:de\s+)?([a-z]{3})[a-z]*\.?\s*(?:de(?:l)?\s+)?(\d{4})\b/); if (m && MESES[m[2]]) return ISO(+m[1], MESES[m[2]], +m[3]);
  m = t.match(/\b(\d{1,2})[-/ ]([a-z]{3})[-/ ](\d{2,4})\b/); if (m && MESES[m[2]]) return ISO(+m[1], MESES[m[2]], +m[3]);
  return '';
}

const RUT_RE = /(\d{1,2}\.?\d{3}\.?\d{3})\s*-\s*([\dkK])\b/g;
const NO_NOMBRE = /factura|boleta|electronica|r\.?\s*u\.?\s*t|^rut|s\.?\s*i\.?\s*i|giro|direcc|comuna|ciudad|fono|telefono|fecha|senor|cliente|email|www|@|casa matriz|sucursal|nota de credito|timbre|res\.|resolucion|n[°º]|folio|vendedor|pagina|original|cedible|^\d/;
const SOCIEDAD = /\b(s\.?\s?a\.?|spa|ltda\.?|limitada|e\.?i\.?r\.?l\.?|comercial|ferreter|electric|distribuid|import|soc\.|sociedad)\b/;

export function tipoDe(texto) {
  const t = sinTildes(texto).toLowerCase();
  if (/nota\s+de\s+credito/.test(t)) return 'nc';
  if (/boleta/.test(t) && !/factura/.test(t)) return 'boleta';
  return 'factura';
}

// Busca el monto de una fila que tiene la palabra clave; si la fila no trae número, mira la siguiente
function montoClave(fs, re, desde = 0, evitar = null) {
  for (let i = fs.length - 1; i >= desde; i--) {
    const t = sinTildes(fs[i].texto).toLowerCase();
    if (!re.test(t) || (evitar && evitar.test(t))) continue;
    const ns = numerosDe(fs[i].texto).filter((n) => n.v >= 1);
    if (ns.length) return { v: Math.round(ns[ns.length - 1].v), i };
    const sig = fs[i + 1] && numerosDe(fs[i + 1].texto).filter((n) => n.v >= 1);
    if (sig?.length && !/[a-z]{3}/i.test(fs[i + 1].texto.replace(/\$|clp/gi, ''))) return { v: Math.round(sig[sig.length - 1].v), i };
  }
  return null;
}

// Una fila del detalle: { desc, cant, unidad, precio, total } o null
const esTexto = (w) => /[a-záéíóúñ]{2,}/i.test(w);
const numTok = (w) => (/%$/.test(w) ? null : numero(w));
export function itemDe(texto) {
  const tokens = String(texto).replace(/\$\s+/g, '$').split(/\s+/).filter(Boolean);
  if (!tokens.some(esTexto)) return null;
  const txt = tokens.map((w, i) => (/[a-záéíóúñ]/i.test(w) && w !== '$' ? i : -1)).filter((i) => i >= 0);
  const ini = txt[0]; let fin = txt[txt.length - 1];
  let unidad = ''; const extra = [];
  const u = (w) => UNID[w.toLowerCase().replace(/[.:]/g, '').replace('/', '_')];
  if (fin > ini && u(tokens[fin])) {
    unidad = u(tokens[fin]); fin--;
    // "100 MT": el número pegado a la unidad es la cantidad
    if (fin > ini && numTok(tokens[fin]) != null) { extra.push(numTok(tokens[fin])); fin--; }
  }
  const desc = tokens.slice(ini, fin + 1).join(' ').replace(/^[-–·:*\s]+|[-–·:*\s]+$/g, '');
  const despues = tokens.slice(txt[txt.length - 1] + 1).map(numTok).filter((v) => v != null);
  let antes = tokens.slice(0, ini).map(numTok).filter((v) => v != null);
  if (antes.length && (String(tokens[0]).replace(/\D/g, '').length >= 4 || despues.length + extra.length >= 2)) antes = antes.slice(1); // código o N° de línea
  const xs = [...antes, ...extra, ...despues];
  if (!xs.length || desc.length < 3) return null;
  const total = xs[xs.length - 1];
  let cant = null; let precio = null;
  // Busca cantidad × precio = total (acepta 1% de diferencia por redondeo)
  for (let a = 0; a < xs.length - 1 && cant == null; a++) {
    for (let b = 0; b < xs.length - 1; b++) {
      if (a === b) continue;
      const c = xs[a]; const p = xs[b];
      if (c > 0 && c <= 100000 && Math.abs(c * p - total) <= Math.max(2, total * 0.01)) { cant = c; precio = p; break; }
    }
  }
  if (cant == null) {
    if (xs.length >= 2 && xs[0] > 0 && xs[0] <= 10000) { cant = xs[0]; precio = total / cant; } else if (xs.length === 1) { cant = 1; precio = total; } else return null;
  }
  if (!(total > 0)) return null;
  // "x 3 m" era parte de la descripción: la cantidad estaba en otra columna
  if (extra.length && cant !== extra[0]) return { desc: tokens.slice(ini, txt[txt.length - 1] + 1).join(' '), cant, unidad: 'un', precio: Math.round(precio), total: Math.round(total) };
  return { desc, cant, unidad: unidad || 'un', precio: Math.round(precio), total: Math.round(total) };
}

// Lee todo el documento. propioRut: el RUT del instalador (para no confundirlo con el del proveedor).
export function leerFactura(entrada, { propioRut = '', proveedores = [] } = {}) {
  const fs = filas(entrada);
  const todo = fs.map((f) => f.texto).join('\n');
  const tl = sinTildes(todo).toLowerCase();
  const r = { tipo: tipoDe(todo), proveedor: '', rut: '', numero: '', fecha: '', neto: '', iva: '', exento: '', total: '', items: [], faltan: [] };

  // RUT del proveedor: el primero válido que no sea el propio
  const propio = limpiarRut(propioRut);
  let rutFila = -1;
  for (let i = 0; i < fs.length && !r.rut; i++) {
    for (const m of fs[i].texto.matchAll(RUT_RE)) {
      const rut = `${m[1]}-${m[2]}`;
      if (validarRut(rut) && limpiarRut(rut) !== propio) { r.rut = formatearRut(rut); rutFila = i; break; }
    }
  }
  // Proveedor: si el RUT ya está en tus compras, el mismo nombre; si no, la primera línea con nombre de empresa
  const conocido = r.rut && proveedores.find((p) => limpiarRut(p.rut) === limpiarRut(r.rut));
  if (conocido) r.proveedor = conocido.nombre;
  else {
    const hasta = Math.min(fs.length, Math.max(rutFila + 3, 8));
    const cand = [];
    for (let i = 0; i < hasta; i++) {
      for (const p of fs[i].partes) {
        const t = sinTildes(p).toLowerCase().trim();
        if (t.length < 3 || NO_NOMBRE.test(t) || !/[a-z]{3}/.test(t) || (t.match(/\d/g) || []).length > 3) continue;
        cand.push({ p: p.trim(), puntos: (SOCIEDAD.test(t) ? 2 : 0) + (p === p.toUpperCase() ? 1 : 0) - i * 0.1 });
      }
    }
    cand.sort((a, b) => b.puntos - a.puntos);
    if (cand[0]) r.proveedor = cand[0].p.replace(/\s{2,}/g, ' ');
  }

  // Número: "N° 210736", "Nº: 39917", "FOLIO 146235136"
  const reNum = /(?:n\s*[°ºo.]{1,2}|nro\.?|numero|folio)\s*:?\s*(\d{1,12})\b/i;
  for (const f of fs) {
    const t = sinTildes(f.texto);
    const m = t.match(reNum);
    if (m && !/orden|oc\b|cliente|guia|pedido|despacho/i.test(t.slice(0, m.index))) { r.numero = m[1]; break; }
  }

  // Fecha: la de la fila con "emisión" o "fecha"; si no, la primera que aparezca
  const fFecha = fs.find((f) => /emisi|fecha/i.test(sinTildes(f.texto)) && fechaDe(f.texto)) || fs.find((f) => fechaDe(f.texto));
  if (fFecha) r.fecha = fechaDe(fFecha.texto);
  if (!r.fecha) { const i = fs.findIndex((f) => /emisi|fecha/i.test(sinTildes(f.texto))); if (i >= 0 && fs[i + 1]) r.fecha = fechaDe(fs[i + 1].texto); }

  // Totales
  const total = montoClave(fs, /\btotal\b/, 0, /sub\s*-?\s*total|total\s+(neto|exento|iva|descuento|items?|bultos|unidades|cantidad)/);
  const neto = montoClave(fs, /\bneto\b|sub\s*-?\s*total|monto\s+afecto|\bafecto\b/);
  const iva = montoClave(fs, /\bi\.?\s?v\.?\s?a\.?\b/, 0, /incluido|incluye|exento/);
  const exento = montoClave(fs, /\bexento\b/);
  if (total) r.total = total.v;
  if (neto) r.neto = neto.v;
  if (iva) r.iva = iva.v;
  if (exento) r.exento = exento.v;
  if (r.tipo === 'boleta') { r.neto = ''; r.iva = ''; } else completarMontos(r);

  // Detalle: filas entre el encabezado de la tabla y los totales
  const iniTabla = fs.findIndex((f) => /descripci|detalle|cant(idad)?\b|articulo|producto/i.test(sinTildes(f.texto)));
  const finTabla = [neto?.i, total?.i, iva?.i].filter((x) => x != null).reduce((a, b) => Math.min(a, b), fs.length);
  for (let i = iniTabla + 1; i < finTabla; i++) {
    if (i <= rutFila || /\bneto\b|\btotal\b|\bi\.?v\.?a\b|descuento|son:|timbre|forma de pago|vencimiento/i.test(sinTildes(fs[i].texto))) continue;
    const it = itemDe(fs[i].texto);
    if (it) r.items.push(it);
    else if (r.items.length && !fs[i].texto.split(/\s+/).some((w) => numero(w) != null) && /[a-z]{3}/i.test(fs[i].texto) && fs[i].texto.length < 60) r.items[r.items.length - 1].desc += ` ${fs[i].texto.trim()}`; // descripción en dos líneas
  }
  if (iniTabla < 0) r.items = [];

  for (const [k, l] of [['proveedor', 'proveedor'], ['rut', 'RUT'], ['numero', 'número'], ['fecha', 'fecha'], ['total', 'total']]) if (r[k] === '') r.faltan.push(l);
  if (r.tipo !== 'boleta' && r.neto !== '' && r.iva !== '' && Math.abs(Math.round(r.neto * 0.19) - r.iva) > 2 && !r.exento) r.faltan.push('IVA no calza con el neto');
  if (!r.items.length && !/descripci|detalle/.test(tl)) r.faltan.push('detalle');
  return r;
}

// Completa neto, IVA y total cuando falta uno (factura o nota de crédito con IVA de 19%)
export function completarMontos(r) {
  const n = (x) => (x === '' || x == null ? null : Number(x));
  let neto = n(r.neto); let iva = n(r.iva); let total = n(r.total); const ex = n(r.exento) || 0;
  if (neto != null && iva != null && total == null) total = neto + iva + ex;
  else if (neto != null && total != null && iva == null) iva = total - neto - ex;
  else if (iva != null && total != null && neto == null) neto = total - iva - ex;
  else if (total != null && neto == null && iva == null) { neto = Math.round((total - ex) / 1.19); iva = total - ex - neto; }
  else if (neto != null && total == null && iva == null) { iva = Math.round(neto * 0.19); total = neto + iva + ex; }
  // Si el "neto" que se leyó es en realidad el total (o al revés), se arregla con el IVA
  if (neto != null && total != null && neto > total) [neto, total] = [total, neto];
  r.neto = neto ?? ''; r.iva = iva ?? ''; r.total = total ?? '';
  return r;
}
