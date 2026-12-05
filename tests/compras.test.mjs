import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../lector-factura.js';
import * as C from '../compras.js';
import * as B from '../bodega.js';
import * as R from '../respaldo.js';

// Líneas como las entrega ML Kit: cada trozo con su posición. La tabla viene en columnas separadas.
const fila = (y, ...trozos) => trozos.map(([x, t]) => ({ t, x, y, w: t.length * 9, h: 22 }));
const FACTURA = [
  ...fila(40, [30, 'FERRELECTRICA SPA'], [600, 'R.U.T.: 76.354.771-K']),
  ...fila(70, [30, 'Giro: Venta de materiales eléctricos'], [610, 'FACTURA ELECTRONICA']),
  ...fila(100, [30, 'Av. Collao 1234, Concepción'], [640, 'N° 210736']),
  ...fila(130, [610, 'S.I.I. - CONCEPCION']),
  ...fila(190, [30, 'Fecha Emisión: 05 de Octubre de 2026']),
  ...fila(220, [30, 'Señor(es): JUAN PEREZ'], [500, 'RUT: 12.345.678-5']),
  ...fila(280, [30, 'Código'], [120, 'Descripción'], [480, 'Cantidad'], [580, 'Precio'], [700, 'Total']),
  ...fila(310, [30, '1001'], [120, 'CABLE THHN 2,5MM ROJO'], [480, '100 MT'], [580, '120'], [700, '12.000']),
  ...fila(340, [30, '2044'], [120, 'INTERRUPTOR AUTOMATICO 1X16A'], [480, '2'], [580, '3.990'], [700, '7.980']),
  ...fila(370, [30, '3310'], [120, 'CAJA DERIVACION 100X100'], [480, '3'], [580, '598'], [700, '1.794']),
  ...fila(400, [120, 'IP65 GRIS']),
  ...fila(470, [480, 'MONTO NETO'], [700, '$ 21.774']),
  ...fila(500, [480, 'I.V.A. 19%'], [700, '$ 4.137']),
  ...fila(530, [480, 'TOTAL'], [700, '$ 25.911']),
  ...fila(600, [30, 'Timbre Electrónico SII']),
];

test('lee una factura completa desde las líneas del lector', () => {
  const r = L.leerFactura(FACTURA, { propioRut: '12.345.678-5' });
  assert.equal(r.tipo, 'factura');
  assert.equal(r.proveedor, 'FERRELECTRICA SPA');
  assert.equal(r.rut, '76.354.771-K');
  assert.equal(r.numero, '210736');
  assert.equal(r.fecha, '2026-10-05');
  assert.equal(r.neto, 21774); assert.equal(r.iva, 4137); assert.equal(r.total, 25911);
  assert.deepEqual(r.items, [
    { desc: 'CABLE THHN 2,5MM ROJO', cant: 100, unidad: 'm', precio: 120, total: 12000 },
    { desc: 'INTERRUPTOR AUTOMATICO 1X16A', cant: 2, unidad: 'un', precio: 3990, total: 7980 },
    { desc: 'CAJA DERIVACION 100X100 IP65 GRIS', cant: 3, unidad: 'un', precio: 598, total: 1794 },
  ]);
  assert.deepEqual(r.faltan, []);
});

test('el proveedor conocido se toma de tus compras por RUT; tu propio RUT no se confunde', () => {
  const r = L.leerFactura(FACTURA, { propioRut: '12.345.678-5', proveedores: [{ nombre: 'Ferreléctrica', rut: '76.354.771-K' }] });
  assert.equal(r.proveedor, 'Ferreléctrica');
});

test('texto simple, fechas y montos chilenos', () => {
  assert.equal(L.numero('$ 1.234.567'), 1234567);
  assert.equal(L.numero('2,5'), 2.5);
  assert.equal(L.numero('1.234,50'), 1234.5);
  assert.equal(L.fechaDe('Fecha: 02/10/2026'), '2026-10-02');
  assert.equal(L.fechaDe('03-ABR-2026'), '2026-04-03');
  assert.equal(L.fechaDe('Emitida el 2026-04-03'), '2026-04-03');
  const r = L.leerFactura('SODIMAC S.A.\nRUT 96.792.430-K\nBOLETA ELECTRONICA N° 146235136\nFecha 03-04-2026\nTOTAL $ 36.550');
  assert.equal(r.tipo, 'boleta'); assert.equal(r.total, 36550); assert.equal(r.neto, ''); assert.equal(r.numero, '146235136');
  assert.equal(r.proveedor, 'SODIMAC S.A.');
});

test('completa neto e IVA con solo el total, y avisa lo que falta', () => {
  const r = L.leerFactura('FACTURA ELECTRONICA\nTOTAL 23.800');
  assert.equal(r.neto, 20000); assert.equal(r.iva, 3800);
  assert.ok(r.faltan.includes('proveedor') && r.faltan.includes('RUT') && r.faltan.includes('fecha'));
  assert.equal(L.leerFactura('NOTA DE CREDITO ELECTRONICA\nreferencia factura 123\nTOTAL 1.190').tipo, 'nc');
});

const docs = () => [
  C.nuevoDoc({ tipo: 'factura', proveedor: 'Ferreléctrica', numero: '1', fecha: '2026-12-02', neto: 10000, iva: 1900, total: 11900, cotId: 'q1', items: [C.nuevoItem({ desc: 'Cable THHN 2,5 mm² rojo', cant: 50, unidad: 'm', precio: 200 })] }, 'a'),
  C.nuevoDoc({ tipo: 'boleta', proveedor: 'Sodimac', numero: '2', fecha: '2026-12-03', total: 5950, cotId: 'q1', items: [C.nuevoItem({ desc: 'cable thhn 2,5 mm² ROJO', cant: 10, precio: 298 })] }, 'b'),
  C.nuevoDoc({ tipo: 'nc', proveedor: 'Ferreléctrica', numero: '3', fecha: '2026-12-04', neto: 1000, iva: 190, total: 1190, cotId: 'q1' }, 'c'),
  C.nuevoDoc({ tipo: 'factura', proveedor: 'Altasec', numero: '4', fecha: '2026-10-02', neto: 100000, iva: 19000, total: 119000 }, 'd'),
];

test('resumen, filtros e IVA crédito por mes', () => {
  const r = C.resumen(docs(), '2026-12-05');
  assert.deepEqual([r.mes, r.anio, r.documentos, r.proveedores], [11900 + 5950 - 1190, 11900 + 5950 - 1190 + 119000, 4, 3]);
  assert.deepEqual(C.filtrar(docs(), { q: 'thhn' }).map((d) => d.id), ['b', 'a']);
  assert.deepEqual(C.filtrar(docs(), { proveedor: 'ferreléctrica', tipo: 'nc' }).map((d) => d.id), ['c']);
  const iva = C.ivaPorMes(docs(), '2026');
  assert.deepEqual(iva[11], { mes: '2026-12', neto: 9000, iva: 1710, docs: 2 }); // la boleta no da crédito; la NC resta
  assert.equal(iva[9].iva, 19000);
});

test('margen: con factura compara neto con neto y la boleta cuesta con IVA', () => {
  const c = { id: 'q1', modalidad: 'factura', items: [{ grupo: 'mat', cant: 1, precio: 30000 }, { grupo: 'mo', cant: 1, precio: 50000 }] };
  const m = C.margen(c, docs());
  assert.equal(m.cobrado, 80000);
  assert.equal(m.costo, 10000 + 5950 - 1000);
  assert.equal(m.ganancia, 80000 - 14950);
  assert.equal(m.matMargen, 30000 - 14950);
  const h = C.margen({ ...c, modalidad: 'honorarios' }, docs());
  assert.equal(h.costo, 11900 + 5950 - 1190);
});

test('historial de precios por proveedor, neto y el más barato primero', () => {
  const [h] = C.historialPrecios(docs());
  assert.equal(h.compras.length, 2);
  assert.deepEqual(h.porProveedor.map((p) => [p.proveedor, p.precio]), [['Ferreléctrica', 200], ['Sodimac', 250]]);
  assert.equal(C.historialPrecios(docs().map((d) => (d.id === 'b' ? { ...d, items: [{ ...d.items[0], precio: 200 }] } : d)))[0].mejor.proveedor, 'Sodimac'); // 200 con IVA = 168 neto
});

test('bodega: la factura suma stock, se ajusta al editar y se descuenta al eliminar', () => {
  const b = B.iniciarBodega({ activa: true, materiales: [B.nuevoMaterial({ desc: 'Cable THHN 2,5 mm² rojo', unidad: 'm', stock: 10 }, 'cab')] });
  const compras = C.iniciarCompras({});
  const d = C.nuevoDoc({ numero: '55', proveedor: 'Ferreléctrica', items: [
    C.nuevoItem({ desc: 'CABLE THHN 2,5MM ROJO', cant: 100, unidad: 'm', bodega: true, mat: 'Cable THHN 2,5 mm² rojo' }),
    C.nuevoItem({ desc: 'Huincha aisladora', cant: 5, bodega: true }),
    C.nuevoItem({ desc: 'Flete', cant: 1 }),
  ] }, 'f1');
  const ch = C.sincronizarBodega(b, compras, d, { fecha: '2026-12-05' });
  assert.equal(ch.length, 2);
  assert.equal(b.materiales[0].stock, 110);
  const hu = B.porDesc(b, 'huincha aisladora'); assert.equal(hu.stock, 5); // se creó en la bodega
  assert.equal(compras.alias['cable thhn 2,5mm rojo'], 'Cable THHN 2,5 mm² rojo'); // recordado para la próxima
  assert.equal(b.movs[0].motivo, 'compra'); assert.match(b.movs[0].nota, /Factura N° 55 · Ferreléctrica/);
  // la próxima factura con el mismo nombre se marca sola
  const items = C.marcarBodega(b, compras, [C.nuevoItem({ desc: 'cable thhn 2,5mm rojo', cant: 1 })]);
  assert.equal(items[0].bodega, true); assert.equal(items[0].mat, 'Cable THHN 2,5 mm² rojo');
  d.items[0].cant = 80; C.sincronizarBodega(b, compras, d);
  assert.equal(b.materiales[0].stock, 90);
  C.sincronizarBodega(b, compras, d, { eliminado: true });
  assert.equal(b.materiales[0].stock, 10); assert.equal(hu.stock, 0); assert.equal(d.bodegaSum, undefined);
  // nota de crédito: devolución, descuenta
  C.sincronizarBodega(b, compras, C.nuevoDoc({ tipo: 'nc', items: [C.nuevoItem({ desc: 'Cable THHN 2,5 mm² rojo', cant: 4, bodega: true })] }));
  assert.equal(b.materiales[0].stock, 6);
  // bodega apagada: no toca nada
  b.activa = false;
  assert.deepEqual(C.sincronizarBodega(b, compras, C.nuevoDoc({ items: [C.nuevoItem({ desc: 'x', cant: 1, bodega: true })] })), []);
});

test('las facturas de compra entran en el respaldo', () => {
  const datos = new Map([['ric-compras-v1', JSON.stringify({ docs: docs() })]]);
  const storage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: (k) => datos.delete(k) };
  const r = R.armarRespaldo(storage);
  assert.equal(R.resumenRespaldo(r).compras, 4);
  assert.match(R.textoResumen(R.resumenRespaldo(r)), /4 facturas de compra/);
  assert.ok(R.leerRespaldo(JSON.stringify(r)));
});
