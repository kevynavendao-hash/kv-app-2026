import assert from 'node:assert/strict';
import test from 'node:test';
import * as Q from '../calidad.js';
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('lee circuitos con W, kW, A y fase', () => {
  const c = Q.parsearCargas('Cocina 3500 R; Enchufes 1,5 kW s;Termo 12 A T\nLuz 2 800');
  assert.equal(c.length, 4);
  assert.deepEqual(c.map((x) => x.fase), [0, 1, 2, null]);
  assert.equal(c[1].W, 1500); assert.equal(c[2].A, 12); assert.equal(c[3].nombre, 'Luz 2'); assert.equal(c[3].W, 800);
});

test('neutro y desequilibrio', () => {
  near(Q.corrienteNeutro([10, 10, 10]), 0);
  near(Q.corrienteNeutro([10, 0, 0]), 10);
  near(Q.corrienteNeutro([20, 10, 10]), 10);
  near(Q.desequilibrio([30, 30, 30]), 0);
  near(Q.desequilibrio([33, 30, 27]), 10);
});

test('la repartición sugerida mejora la actual y respeta la suma', () => {
  const cargas = Q.parsearCargas('A 800 R; B 650 R; C 1500 R; D 1500 S; E 3500 R; F 2000 S; G 2500 S; H 2200 T; I 1800 T; J 1200 T');
  const r = Q.balanceFases({ cargas, V: 220 });
  assert.ok(r.sugerida.pct < r.actual.pct);
  assert.ok(r.cumple && !r.cumpleActual);
  near(r.sugerida.I.reduce((a, b) => a + b, 0), r.Is.reduce((a, b) => a + b, 0));
  assert.ok(r.cambios.length > 0);
  // las cargas trifásicas suman lo mismo a cada fase
  const t = Q.balanceFases({ cargas, V: 220, triKW: 6.6 });
  near(t.Itri, 6600 / (3 * 220));
});

test('neutro con tercer armónico (IEC 60364-5-52, anexo E, ejemplo de 39 A)', () => {
  const r = Q.neutroArmonicos({ Ib: 39, h3: 40 });
  near(r.IN, 46.8); assert.equal(r.base, 'neutro'); near(r.Idis, 46.8 / 0.86);
  assert.equal(Q.neutroArmonicos({ Ib: 39, h3: 20 }).base, 'fase');
  near(Q.neutroArmonicos({ Ib: 39, h3: 20 }).Idis, 39 / 0.86);
  near(Q.neutroArmonicos({ Ib: 39, h3: 10 }).Idis, 39);
  near(Q.neutroArmonicos({ Ib: 39, h3: 50 }).Idis, 3 * 0.5 * 39);
  assert.equal(Q.neutroMinimoRIC({ noLineal: false }).k, 1);
  assert.equal(Q.neutroMinimoRIC({ filtros: 'conc' }).k, 1.5);
  assert.equal(Q.neutroMinimoRIC({ filtros: 'dist' }).k, 1);
});

test('DPS: tipo, Uc y conexión según esquema', () => {
  const tt = Q.dps({ esquema: 'TT', tri: true, pararrayos: true });
  assert.ok(tt.tipo1 && tt.ct2); assert.equal(tt.IimpNPE, 50); assert.equal(tt.InNPE, 20); assert.equal(tt.secPE, 16);
  near(tt.UcLN, 242);
  const it = Q.dps({ esquema: 'IT', U0: 220 });
  near(it.UcLPE, Math.sqrt(3) * 220);
  const tn = Q.dps({ esquema: 'TN-S', tri: false, sensibles: true });
  assert.equal(tn.tipo, 'Tipo 2'); assert.equal(tn.secPE, 6); assert.ok(tn.tipo3 && tn.adicional);
  assert.equal(Q.dps({ aerea: true }).recom1, true);
  assert.deepEqual(Q.dps({ uso: 'ascensor', tierra80: true }).exigido, ['tierra80', 'ascensor']);
  // Los cuatro usos en que el RIC lo exige, cada uno con su punto
  for (const [uso, punto] of [['ascensor', /RIC N°11, 8\.3\.12/], ['datacenter', /RIC N°11, 9\.5\.3\.3/], ['ccm', /RIC N°07, 5\.6\.2\.10/], ['ve', /RIC N°15, 12\.7/]]) {
    assert.deepEqual(Q.dps({ uso }).exigido, [uso]); assert.match(Q.USOS_DPS[uso][1], punto);
  }
  assert.deepEqual(Q.dps({}).exigido, []);
});

test('DPS: U0 sale de la tensión del sistema (mono 220, tri 380/220)', async () => {
  const Q = await import('../calidad.js');
  assert.equal(Q.tensionFaseNeutro(220, false), 220);
  assert.equal(Q.tensionFaseNeutro(380, true), 220);
  assert.equal(Q.tensionFaseNeutro(400, true), 230);
  assert.ok(Math.abs(Q.tensionFaseNeutro(500, true) - 500 / Math.sqrt(3)) < 1e-9);
  assert.equal(Q.tensionFaseNeutro('', true, '230'), 230);
  assert.equal(Q.tensionFaseNeutro(null, true), 220);
});

test('DPS en pantalla: tensión del sistema, U0 en el resultado y datos viejos convertidos', async () => {
  const { calcsCalidad } = await import('../calcs-calidad.js');
  const { tensionAlCambiarSistema } = await import('../calc.js');
  const fmt = (x, d = 0) => Number(x).toFixed(d);
  const calcs = calcsCalidad({ fmt, ok: () => '', ref: (t) => t });
  const dps = calcs.find((c) => c.id === 'dps');
  assert.ok(dps.fields.some((f) => f.id === 'V') && !dps.fields.some((f) => f.id === 'U0'));
  // El selector cambia 380 ↔ 220 (lo hace app.js con tensionAlCambiarSistema)
  assert.equal(tensionAlCambiarSistema('380', 'mono'), '220');
  assert.equal(tensionAlCambiarSistema('220', 'tri'), '380');
  assert.equal(tensionAlCambiarSistema('400', 'mono'), '400');
  const base = { esquema: 'TN-S', pararrayos: 'no', aerea: 'no', sensibles: 'no', dEq: 0, uso: 'no', t80: 'no' };
  const tri = dps.calc({ ...base, sistema: 'tri', V: 380 });
  assert.match(tri, /Tensión fase-neutro U0<\/td><td>220 V \(red de 380 V entre fases\)/);
  assert.match(tri, /Uc entre fase y tierra<\/td><td>≥ 242 V/);
  const mono = dps.calc({ ...base, sistema: 'mono', V: 220 });
  assert.match(mono, /Tensión fase-neutro U0<\/td><td>220 V<\/td>/);
  const s1 = { sistema: 'tri', U0: '220' }; dps.migrar(s1);
  assert.deepEqual(s1, { sistema: 'tri', V: '380' });
  const s2 = { sistema: 'mono', U0: '220' }; dps.migrar(s2);
  assert.deepEqual(s2, { sistema: 'mono', V: '220' });
  const s3 = { sistema: 'tri', V: '380', ascensor: 'si' }; dps.migrar(s3);
  assert.deepEqual(s3, { sistema: 'tri', V: '380', uso: 'ascensor' });
});
