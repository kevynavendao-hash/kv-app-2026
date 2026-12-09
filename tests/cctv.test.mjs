import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../cctv.js';

test('CCTV: disco, días y número de discos', () => {
  // 1 cámara a 4096 kbps continua 24 h: 4096e3/8 · 86400 = 44,2 GB/día
  const r = V.cctv({ n: 1, kbps: 4096, horas: 24, dias: 30, discoTB: 2 });
  assert.ok(Math.abs(r.gbDia - 44.2368) < 1e-3);
  assert.ok(Math.abs(r.necesarioTB - 1.327) < 1e-3);
  assert.equal(r.discos, 1);
  const r2 = V.cctv({ n: 16, kbps: 4096, horas: 24, dias: 30, discoTB: 4, discos: 2 });
  assert.equal(r2.discos, Math.ceil(r2.necesarioTB / (4 * 0.93 * 0.9)));
  assert.ok(r2.diasCon > 9.4 && r2.diasCon < 9.5, String(r2.diasCon));
  assert.equal(r2.uplink, 100);
});

test('CCTV: H.265 y la grabación por movimiento bajan el disco', () => {
  const base = { n: 4, res: '4', fps: 15, escena: 'media', horas: 24, dias: 30, discoTB: 4 };
  const a = V.cctv({ ...base, codec: 'h264' });
  const b = V.cctv({ ...base, codec: 'h265' });
  const c = V.cctv({ ...base, codec: 'h265', actividad: 30 });
  assert.ok(b.gbDia < a.gbDia && c.gbDia < b.gbDia);
  assert.ok(Math.abs(c.gbDia / b.gbDia - 0.3) < 1e-9);
});

test('CCTV: PoE y UPS', () => {
  const r = V.cctv({ n: 4, kbps: 2048, dias: 7, discoTB: 1, wCam: 25, autonomiaMin: 60 });
  assert.equal(r.poe.id, 'at');
  assert.ok(r.puertoOk);
  assert.equal(r.presupuesto, 120);
  assert.ok(r.vaUps >= r.va * 1.25);
  assert.ok(r.bat7 >= 2);
  assert.equal(V.cctv({ n: 1, kbps: 2048, dias: 7, wCam: 30, poe: 'af' }).puertoOk, false);
});
