import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../fallas-casa.js';

test('cada falla domiciliaria tiene causas, pasos, solución y referencia', () => {
  const ids = new Set();
  for (const f of F.FALLAS_CASA) {
    assert.ok(!ids.has(f.id), `id repetido ${f.id}`); ids.add(f.id);
    assert.ok(f.titulo && f.icon && f.ric, f.id);
    assert.ok(f.causas.length >= 2 && f.pasos.length >= 2 && f.solucion.length >= 1, f.id);
    assert.ok(Array.isArray(f.calc), f.id);
  }
  assert.ok(F.FALLAS_CASA.length >= 10);
});

test('el buscador encuentra síntomas sin tildes', () => {
  assert.ok(F.buscarFallasCasa('tension baja').some((f) => f.id === 'baja-con-carga'));
  assert.ok(F.buscarFallasCasa('diferencial').some((f) => f.id === 'diferencial-salta'));
  assert.ok(F.buscarFallasCasa('cosquilleo lavadora').some((f) => f.id === 'cosquilleo'));
  assert.equal(F.buscarFallasCasa('').length, F.FALLAS_CASA.length);
});

test('rango de tensión de la NT de calidad de servicio', () => {
  const [a, b] = F.rangoTension();
  assert.ok(Math.abs(a - 203.5) < 1e-9 && Math.abs(b - 236.5) < 1e-9);
  assert.deepEqual(F.rangoTension(true).map((x) => Math.round(x)), [198, 242]);
});

test('caso 220 → 180 V con neutro-tierra alto apunta al neutro', () => {
  const r = F.analizarTension({ V0: 220, Vc: 180, I: 30, Vlt: 216, Vnt: 34 });
  assert.equal(r.nivel, 'falla');
  assert.ok(Math.abs(r.pct - 18.18) < 0.01);
  assert.ok(Math.abs(r.Z - 1.333) < 0.01);
  assert.equal(r.sospecha, 'neutro');
  assert.ok(r.hallazgos.some((h) => h.includes('neutro')));
});

test('caída en la fase con neutro-tierra bajo apunta a fase o red', () => {
  const r = F.analizarTension({ V0: 220, Vc: 190, Vlt: 191, Vnt: 1 });
  assert.equal(r.sospecha, 'fase');
});

test('caída pequeña es normal y sin datos no calcula', () => {
  const r = F.analizarTension({ V0: 222, Vc: 218 });
  assert.equal(r.nivel, 'ok');
  assert.equal(F.analizarTension({ V0: 220 }), null);
});

test('medir en el empalme manda a la distribuidora', () => {
  const r = F.analizarTension({ V0: 220, Vc: 185, donde: 'empalme' });
  assert.ok(r.hallazgos.some((h) => h.includes('distribuidora')));
});
