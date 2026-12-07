// Funciones nuevas: compensación de reactivos, armónicos y neutro, calendario de mantenimiento, permisos de
// trabajo y riesgo de arco en la memoria de cálculo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Q from '../calidad.js';
import * as MT from '../mantenimiento.js';
import * as P from '../permisos.js';
import * as ME from '../memoria.js';
import { calcsCalidad } from '../calidad-ui.js';
import { arcoTablero } from '../calcs-terreno.js';
import { seccionAyuda, buscarManual } from '../manual.js';

const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} ± ${tol}`);

test('cos φ medio de la boleta y recargo de 1 % por cada 0,01 bajo 0,93', () => {
  cerca(Q.fpMedio({ kWh: 12000, kvarh: 9500 }), 12000 / Math.hypot(12000, 9500), 1e-12);
  assert.equal(Q.recargoFP(0.93), 0);
  assert.equal(Q.recargoFP(0.97), 0);
  assert.equal(Q.recargoFP(0.86), 7);
  assert.equal(Q.recargoFP(0.784), 14.6);
});

test('banco de condensadores: Qc = P (tan φ1 − tan φ2), normalizado y circuito al 135 %', () => {
  const c = Q.compensacion({ P: 50, fp: 0.8, fpObj: 0.95, V: 380 });
  cerca(c.Qc, 50 * (0.75 - Math.tan(Math.acos(0.95))), 1e-9); // 21,07 kvar
  assert.equal(c.banco, 25);
  cerca(c.In, 25000 / (Math.sqrt(3) * 380), 1e-9);
  cerca(c.I135, 1.35 * c.In, 1e-9);
  assert.ok(c.fpFinal > 0.95);
  assert.equal(Q.compensacion({ P: 50, fp: 0.97 }).Qc, 0);
  // escalones 1-1-2-2… que suman lo pedido
  const e = Q.escalones(100);
  assert.ok(e.total >= 100 && e.total <= 110 && e.pasos.length >= 4 && e.pasos.length <= 8);
  assert.equal(Q.escalones(10), null);
});

test('neutro con armónicas: IN = 3 · I3 y mínimos del RIC', () => {
  const r = Q.neutroArmonicos({ I: 40, h3: 40, filtros: 'sin', tipo: '90', metodo: 'B1', temp: 30 });
  cerca(r.I1, 40 / Math.sqrt(1.16), 1e-9);
  cerca(r.IN, 3 * 0.4 * r.I1, 1e-9);
  assert.equal(r.iec.por, 'neutro');
  assert.ok(r.SN >= 1.5 * r.SF); // RIC N°04, 5.3
  const d = Q.neutroArmonicos({ I: 40, h3: 10, filtros: 'distribuido', Sfase: 10 });
  assert.equal(d.minRIC, 10); // RIC N°03, 6.4.3 b: al menos igual a la fase
  assert.equal(Q.neutroArmonicos({ I: 40, h3: 10, filtros: 'concentrado', Sfase: 10 }).minRIC, 16); // 6.4.3 a
});

test('pantallas de calidad calculan con su ejemplo', () => {
  const fmt = (x, d = 2) => Number(x).toFixed(d); const ok = (b) => (b ? 'OK' : 'NO'); const ref = (t) => t;
  const num = (x) => (typeof x === 'string' && /^-?[\d,.]+$/.test(x) ? Number(x.replace(',', '.')) : x);
  for (const c of calcsCalidad({ fmt, ok, ref })) {
    const v = Object.fromEntries(c.fields.map((f) => [f.id, num(c.ejemplo[f.id] ?? f.def)]));
    assert.ok(c.calc(v).includes('class="big"'), c.id);
  }
});

test('calendario de mantenimiento: próxima fecha, vencidas y orden', () => {
  assert.equal(MT.sumarMeses('2026-01-31', 1), '2026-02-28');
  assert.equal(MT.sumarMeses('2024-01-31', 1), '2024-02-29');
  assert.equal(MT.sumarMeses('2026-06-15', 6), '2026-12-15');
  assert.equal(MT.estadoTarea({ ultima: '2026-06-01', meses: 6 }, '2026-12-07').estado, 'vencida');
  assert.equal(MT.estadoTarea({ ultima: '2026-06-15', meses: 6 }, '2026-12-07').estado, 'pronto');
  assert.equal(MT.estadoTarea({ ultima: '2026-12-01', meses: 12 }, '2026-12-07').estado, 'al-dia');
  assert.equal(MT.estadoTarea({ ultima: '', meses: 12 }, '2026-12-07').estado, 'sin-fecha');
  const r = MT.resumenCalendario([{ id: 'a', ultima: '2026-12-01', meses: 12 }, { id: 'b', ultima: '2025-01-01', meses: 6 }, { id: 'c', ultima: '2026-06-15', meses: 6 }], '2026-12-07');
  assert.deepEqual(r.lista.map((x) => x.id), ['b', 'c', 'a']);
  assert.equal(r.vencidas, 1); assert.equal(r.pronto, 1);
});

test('permisos: límites de choque, faltantes y bloqueo activo', () => {
  const e = P.nuevoPermiso('energizado', { hoy: '2026-12-07', perfil: { nombre: 'Instalador' } });
  assert.equal(P.choquePermiso(e).restringido, '0,3 m');
  assert.equal(P.choquePermiso({ V: '13200' }).limitado, '1,5 m');
  assert.ok(P.faltantes(e).includes('justificación de por qué no se desenergiza'));
  const b = P.nuevoPermiso('bloqueo', { hoy: '2026-12-07' });
  assert.equal(P.bloqueoActivo(b), false);
  b.personas[0] = { nombre: 'Ana', candado: '12', puesto: '08:00', retirado: '' };
  assert.equal(P.bloqueoActivo(b), true);
  b.personas[0].retirado = '12:30';
  assert.equal(P.bloqueoActivo(b), false);
  b.equipo = 'TG'; b.fuentes[0] = { fuente: 'Red', punto: 'General', candado: '12', verificado: true }; b.firmas.responsable = 'data:';
  assert.deepEqual(P.faltantes(b), []);
  assert.match(P.nombreArchivoPermiso(b), /^Registro-bloqueo-TG-2026-12-07\.pdf$/);
});

test('riesgo de arco por punto en la memoria y en Cortocircuito', () => {
  const m = ME.ejemploTaller();
  m.cc = { ...(m.cc || {}), tArco: '0.03' };
  const r = ME.calcularMemoria(m);
  if (r.cc) {
    assert.ok(r.arco?.length === r.cc.puntos.filter((q) => q.Ik > 0).length);
    for (const a of r.arco) assert.ok(a.E > 0 && a.AFB > 0);
  }
  assert.equal(ME.arcoPuntos(r.cc, 0), null);
  assert.match(arcoTablero(20, 380, true, 0.2), /cal\/cm²/);
  assert.equal(arcoTablero(20, 380, true, 'no'), '');
  assert.match(arcoTablero(5, 220, false, 0.03), /trifásicos/);
});

test('nuevas pantallas en el inicio, el manual, el respaldo y sin conexión', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  for (const id of ['compensacion', 'armonicos', 'mant-calendario', 'permisos']) assert.ok(app.includes(`'${id}'`), id);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['calidad.js', 'calidad-ui.js', 'lienzo.js', 'permisos.js', 'permisos-ui.js', 'pdf-permisos.js']) assert.ok(sw.includes(`'./${f}'`), f);
  assert.ok(fs.readFileSync(new URL('../respaldo.js', import.meta.url), 'utf8').includes("'ric-permisos-v1'"));
  assert.equal(seccionAyuda('permisos', 'seguridad'), 'seguridad');
  assert.equal(seccionAyuda('mant-calendario', 'terreno'), 'terreno');
  assert.equal(buscarManual('armonicos')[0]?.id, 'calculadoras');
});
