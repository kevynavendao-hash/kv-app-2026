// Facturas de compra: lo que el instalador compra a sus proveedores. Lógica sin pantalla, para poder probarla.
//
//  - Totales del mes y del año, documentos y proveedores.
//  - IVA crédito fiscal por mes: facturas suman y notas de crédito restan. Las boletas no dan crédito.
//  - Margen real de una cotización: lo cobrado frente a lo comprado para esa obra.
//  - Historial de precios por material y proveedor (precio neto por unidad).
//  - Bodega (si está activa): los ítems marcados suman stock al guardar la factura, se ajusta la diferencia
//    si la editas y se descuenta si la eliminas. Una nota de crédito descuenta (devolución al proveedor).
//    Lo sumado por cada documento queda en doc.bodegaSum ({ idMaterial: cantidad }).
import { normal, anotar, nuevoMaterial, porDesc, hoyISO } from './bodega.js';
import { totales } from './cotizacion.js';

export const KEY_COMPRAS = 'ric-compras-v1';
export const TIPOS = { factura: 'Factura', boleta: 'Boleta', nc: 'Nota de crédito' };
export const IVA = 0.19;

const num = (x) => { const v = Number(x); return Number.isFinite(v) ? v : 0; };
const red = (x) => Math.round(x * 1000) / 1000;
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function iniciarCompras(d = {}) {
  d.docs ??= [];
  d.alias ??= {}; // nombre en la factura (normalizado) → nombre del material en la bodega
  return d;
}
export function nuevoDoc(datos = {}, id = nuevoId()) {
  return { id, tipo: 'factura', proveedor: '', rut: '', numero: '', fecha: hoyISO(), neto: '', iva: '', exento: '', total: '', cotId: '', nota: '', items: [], ...datos };
}
export function nuevoItem(datos = {}) { return { desc: '', cant: 1, unidad: 'un', precio: '', bodega: false, mat: '', ...datos }; }

export const signo = (d) => (d.tipo === 'nc' ? -1 : 1);
// Lo que costó el documento con IVA (la nota de crédito resta)
export const montoDoc = (d) => signo(d) * num(d.total);
// Neto del documento: en boletas el precio trae el IVA incluido
export const netoDoc = (d) => signo(d) * (d.tipo === 'boleta' ? Math.round(num(d.total) / (1 + IVA)) : num(d.neto) + num(d.exento));
export const ivaDoc = (d) => (d.tipo === 'boleta' ? 0 : signo(d) * num(d.iva));
export const totalItems = (d) => Math.round((d.items || []).reduce((a, i) => a + num(i.cant) * num(i.precio), 0));

export function resumen(docs, hoy = hoyISO()) {
  const mes = hoy.slice(0, 7); const anio = hoy.slice(0, 4);
  const provs = new Set(docs.map((d) => normal(d.proveedor)).filter(Boolean));
  return {
    mes: docs.filter((d) => String(d.fecha).startsWith(mes)).reduce((a, d) => a + montoDoc(d), 0),
    anio: docs.filter((d) => String(d.fecha).startsWith(anio)).reduce((a, d) => a + montoDoc(d), 0),
    documentos: docs.length,
    proveedores: provs.size,
    anioTxt: anio,
  };
}

// Proveedores con su RUT (el más reciente), para autocompletar y filtros
export function proveedores(docs) {
  const m = new Map();
  for (const d of [...docs].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))) {
    const k = normal(d.proveedor); if (!k) continue;
    const p = m.get(k) || { nombre: d.proveedor.trim(), rut: '', docs: 0, total: 0 };
    p.nombre = d.proveedor.trim(); if (d.rut) p.rut = d.rut; p.docs++; p.total += montoDoc(d);
    m.set(k, p);
  }
  return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function filtrar(docs, { q = '', proveedor = '', tipo = '', anio = '' } = {}) {
  const k = normal(q);
  return docs.filter((d) => (!proveedor || normal(d.proveedor) === normal(proveedor))
    && (!tipo || d.tipo === tipo)
    && (!anio || String(d.fecha).startsWith(anio))
    && (!k || [d.proveedor, d.numero, d.rut, d.nota, ...(d.items || []).map((i) => i.desc)].some((x) => normal(x).includes(k))))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || String(b.numero).localeCompare(String(a.numero), 'es', { numeric: true }));
}

// IVA crédito fiscal por mes de un año: [{ mes: 'YYYY-MM', neto, iva, docs }] (12 meses)
export function ivaPorMes(docs, anio) {
  const out = Array.from({ length: 12 }, (_, i) => ({ mes: `${anio}-${String(i + 1).padStart(2, '0')}`, neto: 0, iva: 0, docs: 0 }));
  for (const d of docs) {
    if (d.tipo === 'boleta' || !String(d.fecha).startsWith(String(anio))) continue;
    const m = out[Number(String(d.fecha).slice(5, 7)) - 1]; if (!m) continue;
    m.neto += netoDoc(d); m.iva += ivaDoc(d); m.docs++;
  }
  return out;
}
export const aniosCon = (docs, hoy = hoyISO()) => [...new Set([hoy.slice(0, 4), ...docs.map((d) => String(d.fecha).slice(0, 4)).filter((a) => /^\d{4}$/.test(a))])].sort().reverse();

// Margen real de una cotización. Si cobras con factura (IVA), se compara neto con neto y el IVA de las
// facturas de compra no es costo (lo recuperas como crédito); las boletas sí cuestan con su IVA.
// Con boleta de honorarios o sin documento, el IVA de todo lo comprado es costo.
export function margen(c, docs, perfil = {}) {
  const t = totales(c, perfil);
  const conIva = t.modalidad === 'factura';
  const ds = docs.filter((d) => d.cotId === c.id);
  const costo = ds.reduce((a, d) => a + (conIva ? (d.tipo === 'boleta' ? montoDoc(d) : netoDoc(d)) : montoDoc(d)), 0);
  const cobrado = conIva ? t.neto : t.total;
  const matCobrado = Math.round(t.sub.mat || 0);
  const ganancia = cobrado - costo;
  return { cobrado, costo, ganancia, pct: cobrado ? Math.round(ganancia / cobrado * 1000) / 10 : 0, matCobrado, matMargen: matCobrado - costo, docs: ds, conIva };
}

// Historial de precios: por material, el precio neto por unidad de cada compra, del más nuevo al más antiguo.
// Devuelve [{ clave, desc, unidad, compras: [...], porProveedor: [{ proveedor, precio, fecha }], mejor }]
export function historialPrecios(docs) {
  const m = new Map();
  for (const d of docs) {
    if (d.tipo === 'nc') continue;
    for (const i of d.items || []) {
      const k = normal(i.desc); const p = num(i.precio);
      if (!k || !(p > 0)) continue;
      const neto = d.tipo === 'boleta' ? Math.round(p / (1 + IVA)) : Math.round(p);
      const g = m.get(k) || { clave: k, desc: i.desc.trim(), unidad: i.unidad || 'un', compras: [] };
      g.compras.push({ fecha: d.fecha, proveedor: d.proveedor || 'Sin proveedor', precio: neto, cant: num(i.cant), docId: d.id, numero: d.numero });
      m.set(k, g);
    }
  }
  return [...m.values()].map((g) => {
    g.compras.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    const pp = new Map();
    for (const x of g.compras) if (!pp.has(normal(x.proveedor))) pp.set(normal(x.proveedor), { proveedor: x.proveedor, precio: x.precio, fecha: x.fecha });
    g.porProveedor = [...pp.values()].sort((a, b) => a.precio - b.precio);
    g.mejor = g.porProveedor[0];
    return g;
  }).sort((a, b) => a.desc.localeCompare(b.desc, 'es'));
}

// ---------- Bodega ----------
// Nombre con que se suma a la bodega un ítem: el elegido, el recordado para ese nombre de factura, o el mismo
export const nombreBodega = (compras, it) => String(it.mat || compras.alias[normal(it.desc)] || it.desc || '').trim();

// Material de la bodega para el ítem; si no existe y crear = true, lo agrega con stock 0
function materialDe(b, compras, it, crear) {
  const nom = nombreBodega(compras, it);
  let m = porDesc(b, nom);
  if (!m && crear && nom) { m = nuevoMaterial({ desc: nom, unidad: it.unidad || 'un' }); b.materiales.push(m); }
  return m;
}

// Deja la bodega al día con el documento. Devuelve [{ id, desc, unidad, cant }] (cant > 0 entró, < 0 salió).
export function sincronizarBodega(b, compras, d, { eliminado = false, fecha = hoyISO() } = {}) {
  if (!b.activa) return [];
  const prev = d.bodegaSum || {};
  const obj = {};
  if (!eliminado) {
    for (const it of d.items || []) {
      if (!it.bodega || !(num(it.cant) > 0)) continue;
      const m = materialDe(b, compras, it, true); if (!m) continue;
      obj[m.id] = red((obj[m.id] || 0) + signo(d) * num(it.cant));
      if (normal(m.desc) !== normal(it.desc)) compras.alias[normal(it.desc)] = m.desc; // se recuerda para la próxima factura
    }
  }
  const cambios = [];
  const nuevo = {};
  for (const id of new Set([...Object.keys(prev), ...Object.keys(obj)])) {
    const m = b.materiales.find((x) => x.id === id);
    if (!m) continue;
    if (obj[id]) nuevo[id] = obj[id];
    const delta = red(num(obj[id]) - num(prev[id])); // positivo = entra a bodega
    if (!delta) continue;
    m.stock = red(num(m.stock) + delta);
    const doc = `${TIPOS[d.tipo] || 'Factura'} N° ${d.numero || 's/n'}${d.proveedor ? ` · ${d.proveedor}` : ''}`;
    anotar(b, { fecha, id, desc: m.desc, cant: delta, motivo: eliminado ? 'compra-anulada' : 'compra', nota: doc, ref: `fac:${d.id}`, stock: m.stock });
    cambios.push({ id, desc: m.desc, unidad: m.unidad, cant: delta });
  }
  if (Object.keys(nuevo).length && !eliminado) d.bodegaSum = nuevo; else delete d.bodegaSum;
  return cambios;
}

// Marca "sumar a bodega" en los ítems que coinciden con un material de la bodega (por nombre o alias)
export function marcarBodega(b, compras, items) {
  for (const it of items) {
    const m = porDesc(b, nombreBodega(compras, it));
    if (m) { it.bodega = true; it.mat = m.desc; }
  }
  return items;
}
