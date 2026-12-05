// Bodega: materiales que el instalador tiene guardados, con su stock y un stock mínimo.
// Lógica sin pantalla, para poder probarla.
//
// Cómo se mueve el stock:
//  - Las cotizaciones en borrador o enviadas NO descuentan: solo avisan si falta material.
//  - Al marcar una cotización como "Aceptada" se descuentan sus materiales de la bodega.
//  - Si después cambias sus cantidades, se descuenta o devuelve la diferencia.
//  - Si la cambias a otro estado o la eliminas, el material vuelve a la bodega.
// Lo descontado por cada cotización queda en c.bodegaDesc ({ idMaterial: cantidad }).
// Con la bodega desactivada no hay alertas ni descuentos.

export const KEY_BODEGA = 'ric-bodega-v1';
export const MAX_MOVS = 600;

const num = (x) => { const v = Number(x); return Number.isFinite(v) ? v : 0; };
const red = (x) => Math.round(x * 1000) / 1000; // evita 0,30000000000000004
export const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export const hoyISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function iniciarBodega(d = {}) {
  d.activa ??= false;
  d.materiales ??= [];
  d.movs ??= [];
  return d;
}

export function nuevoMaterial(datos = {}, id = nuevoId()) {
  return { id, desc: '', unidad: 'un', cat: 'varios', stock: 0, minimo: '', ...datos };
}

export const porDesc = (b, desc) => { const k = normal(desc); return k ? b.materiales.find((m) => normal(m.desc) === k) || null : null; };

// Nivel de stock de un material: agotado (0 o menos), bajo (en o bajo el mínimo) u ok
export function nivel(m) {
  const s = num(m.stock);
  if (s <= 0) return 'agotado';
  if (m.minimo !== '' && m.minimo != null && s <= num(m.minimo)) return 'bajo';
  return 'ok';
}
// Materiales con stock bajo o agotado (solo los que tienen mínimo, o que tuvieron movimientos y quedaron en cero o menos)
export function alertas(b) {
  if (!b.activa) return [];
  return b.materiales.filter((m) => {
    const n = nivel(m);
    if (n === 'ok') return false;
    if (n === 'bajo') return true;
    return (m.minimo !== '' && m.minimo != null) || num(m.stock) < 0;
  });
}

// Materiales de la bodega que usa una cotización: { id: cantidad }. Solo cuentan los ítems de materiales
// cuya descripción coincide con un material de la bodega (sin distinguir mayúsculas ni tildes).
export function necesidades(b, c) {
  const out = {};
  for (const i of c.items || []) {
    if ((i.grupo || 'mat') !== 'mat') continue;
    const cant = num(i.cant);
    if (!(cant > 0)) continue;
    const m = porDesc(b, i.desc);
    if (m) out[m.id] = red((out[m.id] || 0) + cant);
  }
  return out;
}

// Para mostrar en la cotización: cuánto necesita, cuánto hay y cuánto falta de cada material.
// "hay" incluye lo que esta misma cotización ya tiene descontado.
export function revisarCotizacion(b, c) {
  const nec = necesidades(b, c);
  const ya = c.bodegaDesc || {};
  return Object.entries(nec).map(([id, cant]) => {
    const m = b.materiales.find((x) => x.id === id);
    const hay = red(num(m.stock) + num(ya[id]));
    const queda = red(hay - cant);
    const falta = Math.max(0, red(cant - Math.max(0, hay)));
    const bajoMin = !falta && m.minimo !== '' && m.minimo != null && queda <= num(m.minimo);
    return { id, desc: m.desc, unidad: m.unidad, cant, hay, queda, falta, bajoMin };
  });
}

// Anota un movimiento. Los cambios seguidos de la misma cotización y el mismo material, en el mismo día,
// se juntan en uno solo (para no llenar el historial mientras se escribe una cantidad).
export function anotar(b, mov) {
  const u = b.movs[b.movs.length - 1];
  if (mov.ref && u && u.ref === mov.ref && u.id === mov.id && u.fecha === mov.fecha && Math.sign(u.cant) === Math.sign(mov.cant)) {
    u.cant = red(u.cant + mov.cant); u.stock = mov.stock;
  } else b.movs.push({ ...mov });
  if (b.movs.length > MAX_MOVS) b.movs.splice(0, b.movs.length - MAX_MOVS);
}

// Entrada (compra), salida manual o ajuste por conteo
export function moverStock(b, id, cant, motivo = 'entrada', nota = '', fecha = hoyISO()) {
  const m = b.materiales.find((x) => x.id === id);
  if (!m || !num(cant)) return null;
  m.stock = red(num(m.stock) + num(cant));
  anotar(b, { fecha, id, desc: m.desc, cant: red(num(cant)), motivo, nota, stock: m.stock });
  return m;
}
export function ajustarStock(b, id, nuevo, fecha = hoyISO()) {
  const m = b.materiales.find((x) => x.id === id);
  if (!m) return null;
  const d = red(num(nuevo) - num(m.stock));
  return d ? moverStock(b, id, d, 'ajuste', 'Conteo de bodega', fecha) : m;
}

// Deja la bodega al día con una cotización. forzar = la cotización se acaba de marcar como aceptada.
// Devuelve la lista de cambios [{ id, desc, unidad, cant }] (cant < 0 = salió de bodega, > 0 = volvió).
export function sincronizar(b, c, { forzar = false, eliminada = false, fecha = hoyISO() } = {}) {
  if (!b.activa) return [];
  const aceptada = !eliminada && c.estado === 'aceptada';
  if (aceptada && !c.bodegaDesc && !forzar) return []; // aceptada antes de activar la bodega: no se toca
  const prev = c.bodegaDesc || {};
  const obj = aceptada ? necesidades(b, c) : {};
  const ids = new Set([...Object.keys(prev), ...Object.keys(obj)]);
  const cambios = [];
  const nuevo = {};
  for (const id of ids) {
    const m = b.materiales.find((x) => x.id === id);
    if (!m) continue; // material borrado de la bodega: no hay dónde devolverlo
    const delta = red(num(obj[id]) - num(prev[id])); // positivo = sale de bodega
    if (obj[id]) nuevo[id] = obj[id];
    if (!delta) continue;
    m.stock = red(num(m.stock) - delta);
    const ref = `cot:${c.id}`;
    anotar(b, { fecha, id, desc: m.desc, cant: -delta, motivo: delta > 0 ? 'cotizacion' : 'devolucion', nota: `Cotización N° ${c.numero || ''}`.trim(), ref, stock: m.stock });
    cambios.push({ id, desc: m.desc, unidad: m.unidad, cant: -delta });
  }
  if (aceptada) c.bodegaDesc = nuevo; else delete c.bodegaDesc;
  return cambios;
}

// Agrega a la bodega los materiales de "Mis materiales y precios" que aún no están (con stock 0)
export function traerDeMisMateriales(b, precios = []) {
  let n = 0;
  for (const x of precios) {
    if ((x.grupo || 'mat') !== 'mat' || !String(x.desc || '').trim() || porDesc(b, x.desc)) continue;
    b.materiales.push(nuevoMaterial({ desc: x.desc.trim(), unidad: x.unidad || 'un', cat: x.cat || 'varios' })); n++;
  }
  return n;
}

export const MOTIVOS = { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste por conteo', cotizacion: 'Cotización aceptada', devolucion: 'Devuelto a bodega', compra: 'Compra', 'compra-anulada': 'Compra eliminada' };

export function textoCambios(cambios) {
  const sal = cambios.filter((x) => x.cant < 0).length; const vol = cambios.filter((x) => x.cant > 0).length;
  const p = (n, v) => `${n} material${n === 1 ? '' : 'es'} ${v}`;
  return [sal && p(sal, 'descontado' + (sal === 1 ? '' : 's') + ' de la bodega'), vol && p(vol, 'devuelto' + (vol === 1 ? '' : 's') + ' a la bodega')].filter(Boolean).join(' y ');
}
