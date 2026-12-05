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

test('TT: caso 220 → 180 V con neutro-tierra alto apunta al neutro', () => {
  const r = F.analizarTension({ V0: 220, Vc: 180, I: 30, Vlt: 216, Vnt: 34, esquema: 'TT' });
  assert.equal(r.nivel, 'falla');
  assert.ok(Math.abs(r.pct - 18.18) < 0.01);
  assert.ok(Math.abs(r.Z - 1.333) < 0.01);
  assert.equal(r.sospecha, 'neutro');
  assert.ok(r.hallazgos.some((h) => h.includes('neutro')));
});

test('TT: caída en la fase con neutro-tierra bajo apunta a fase o red', () => {
  const r = F.analizarTension({ V0: 220, Vc: 190, Vlt: 191, Vnt: 1, esquema: 'TT' });
  assert.equal(r.sospecha, 'fase');
});

test('TN-S: corriente por la bajada a tierra apunta al neutro de la acometida', () => {
  const r = F.analizarTension({ V0: 220, Vc: 180, I: 30, Ipe: 12, Vnt: 0 });
  assert.equal(r.sospecha, 'neutro-acometida');
  assert.ok(r.hallazgos.some((h) => h.includes('electrodo')));
});

test('TN-S: sin corriente por tierra apunta a la fase o la red', () => {
  assert.equal(F.analizarTension({ V0: 220, Vc: 185, I: 30, Ipe: 0.2 }).sospecha, 'fase');
});

test('TN-S: sin pinza en la tierra pide medirla; neutro-tierra en el tablero general debe ser ~0', () => {
  const r = F.analizarTension({ V0: 220, Vc: 180, Vnt: 6 });
  assert.equal(r.sospecha, null);
  assert.ok(r.hallazgos.some((h) => h.includes('bajada al electrodo')));
  assert.ok(r.hallazgos.some((h) => h.includes('puente neutro-tierra')));
});

test('TN-S: neutro-tierra alto en un enchufe apunta al neutro del circuito', () => {
  assert.equal(F.analizarTension({ V0: 220, Vc: 200, Vnt: 12, donde: 'enchufe' }).sospecha, 'neutro-circuito');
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
