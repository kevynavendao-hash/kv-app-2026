import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../ficha.js';

test('sumarMeses respeta fin de mes y cambio de año', () => {
  assert.equal(F.sumarMeses('2026-01-31', 1), '2026-02-28');
  assert.equal(F.sumarMeses('2026-11-15', 3), '2027-02-15');
  assert.equal(F.sumarMeses('2026-06-30', 12), '2027-06-30');
  assert.equal(F.sumarMeses('2024-02-29', 12), '2025-02-28');
});

test('estadoFecha: vencida, pronto y al día', () => {
  const hoy = new Date(2026, 11, 7);
  assert.deepEqual(F.estadoFecha('2026-12-01', hoy), { dias: -6, estado: 'vencida' });
  assert.deepEqual(F.estadoFecha('2026-12-07', hoy), { dias: 0, estado: 'pronto' });
  assert.equal(F.estadoFecha('2027-01-06', hoy).estado, 'pronto');
  assert.equal(F.estadoFecha('2027-01-07', hoy).estado, 'ok');
});

test('archivo: guarda copias por cliente sin repetir la misma', () => {
  const state = {};
  const ahora = new Date('2026-12-07T12:00:00Z');
  const memo = { datos: { V: '380' }, tableros: [] };
  const a = F.guardarEnArchivo(state, { clienteId: 'k1', tipo: 'memoria', titulo: 'Memoria: Taller', datos: memo }, ahora);
  assert.ok(a.item && !a.repetido);
  memo.datos.V = '400'; // la copia no cambia si después se edita la memoria
  assert.equal(state.archivo[0].datos.datos.V, '380');
  assert.equal(F.guardarEnArchivo(state, { clienteId: 'k1', tipo: 'memoria', titulo: 'x', datos: { datos: { V: '380' }, tableros: [] } }, ahora).repetido, true);
  F.guardarEnArchivo(state, { clienteId: 'k2', tipo: 'calculo', calc: 'caida', titulo: 'Caída', datos: { I: '16', _ej: true } }, ahora);
  assert.equal(F.archivoDe(state, 'k1').length, 1);
  const c = F.archivoDe(state, 'k2')[0];
  assert.equal('_ej' in c.datos, false);
  assert.deepEqual(F.abrirCopia(c), { clave: 'caida', valor: { I: '16', _ej: false }, ruta: 'caida' });
  assert.equal(F.guardarEnArchivo(state, { tipo: 'memoria', datos: {} }).error, 'Elige el cliente.');
  assert.equal(F.quitarDelArchivo(state, c.id), true);
  assert.equal(F.archivoDe(state, 'k2').length, 0);
});

test('abiertoSinGuardar avisa antes de reemplazar una memoria con datos', () => {
  const state = { memoria: { a: 1 } };
  assert.equal(F.abiertoSinGuardar(state, 'memoria'), true);
  assert.equal(F.abiertoSinGuardar(state, 'memoria', (m) => m.a === 1), false); // vacía
  F.guardarEnArchivo(state, { clienteId: 'k1', tipo: 'memoria', datos: state.memoria });
  assert.equal(F.abiertoSinGuardar(state, 'memoria'), false);
  assert.equal(F.abiertoSinGuardar({}, 'sev'), false);
});

test('mantenciones: próxima por plan, tendencia y mediciones fuera de rango', () => {
  const m1 = F.nuevaMantencion({ fecha: '2025-12-01', plan: 'tierra', Rt: '6,5' });
  const m2 = F.nuevaMantencion({ fecha: '2026-11-20', plan: 'tierra', Rt: '8,2', aislacion: '0,3', tDif: '350', hechas: ['1', 2] });
  const m3 = F.nuevaMantencion({ fecha: '2026-06-10', plan: 'emergencia', meses: '6' });
  assert.equal(m1.proxima, '2026-12-01');
  assert.equal(m2.proxima, '2027-11-20');
  assert.deepEqual(m2.hechas, [1, 2]);
  assert.equal(F.nuevaMantencion({ plan: 'raro' }).plan, 'otro');
  assert.equal(F.nuevaMantencion({ fecha: '2026-01-01', meses: '0' }).proxima, '');
  const hoy = new Date(2026, 11, 7);
  const px = F.proximas([m1, m2, m3], hoy);
  assert.deepEqual(px.map((p) => [p.plan, p.proxima, p.estado]), [['emergencia', '2026-12-10', 'pronto'], ['tierra', '2027-11-20', 'ok']]);
  const t = F.tendencia([m2, m1, m3], 'Rt', m2.id);
  assert.equal(t.antes, 6.5);
  assert.ok(Math.abs(t.pct - 26.15) < 0.01);
  assert.equal(F.tendencia([m1, m2], 'Rt', m1.id), null);
  const obs = F.revisarMediciones(m2);
  assert.equal(obs.length, 2);
  assert.match(obs[0], /0,3 MΩ, bajo el mínimo de 0,5 MΩ/);
  const av = F.avisosMantencion([{ id: 'k1', nombre: 'Panadería', mantenciones: [m1, m2, m3] }, { id: 'k2', nombre: 'Casa', mantenciones: [m1] }], hoy);
  assert.deepEqual(av.map((a) => [a.cliente, a.plan, a.estado]), [['Casa', 'tierra', 'vencida'], ['Panadería', 'emergencia', 'pronto']]);
});

test('informesDe: por id o por nombre si el informe no quedó enlazado', () => {
  const k = { id: 'k1', nombre: 'José Pérez' };
  const xs = [
    { id: 'a', clienteId: 'k1', fecha: '2026-01-02' },
    { id: 'b', cliente: { nombre: 'jose  perez' }, fecha: '2026-03-01' },
    { id: 'c', clienteId: 'k2', cliente: { nombre: 'José Pérez' }, fecha: '2026-04-01' },
    { id: 'd', cliente: { nombre: 'Otro' } },
  ];
  assert.deepEqual(F.informesDe(k, xs).map((x) => x.id), ['b', 'a']);
});

test('compartir un proyecto: exportar, leer e importar en otra ficha', () => {
  const st = {};
  const { item } = F.guardarEnArchivo(st, { clienteId: 'c1', tipo: 'calculo', calc: 'cctv', icon: '📹', titulo: 'Cámaras bodega Ñuñoa', datos: { n: '8' } });
  const p = F.exportarProyecto(item, { nombre: 'Juan', direccion: 'Calle 1', rut: '1-9' });
  assert.equal(p.obra.nombre, 'Juan'); assert.equal(p.obra.rut, undefined);
  assert.equal(F.nombreProyecto(item), 'camaras-bodega-nunoa.ric.json');
  const q = F.leerProyecto(JSON.stringify(p));
  const otro = {};
  const r = F.importarProyecto(otro, q, 'z9');
  assert.equal(r.item.clienteId, 'z9'); assert.equal(r.item.calc, 'cctv'); assert.deepEqual(r.item.datos, { n: '8' });
  assert.ok(F.importarProyecto(otro, q, 'z9').repetido);
  assert.throws(() => F.leerProyecto('nada'), /no se pudo leer/);
  assert.throws(() => F.leerProyecto(JSON.stringify({ formato: 'calculadoras-ric-respaldo' })), /Respaldo de datos/);
  assert.throws(() => F.leerProyecto(JSON.stringify({ ...p, tipo: 'x' })), /no es un proyecto/);
});
