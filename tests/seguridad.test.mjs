import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from '../seguridad.js';
import { calcsSeguridad, refsSeguridad } from '../seguridad-ui.js';
import { buscarManual, seccionAyuda } from '../manual.js';

const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} ± ${tol}`);

test('Doughty-Neal reproduce los ejemplos resueltos del anexo D.3 (20 kA, 0,2 s, 18")', () => {
  // D.3.2b: arco al aire 5,098 cal/cm²; D.3.3b: arco en caja 8,144 cal/cm²
  cerca(S.doughtyNeal({ F: 20, t: 0.2, D: 18 * 25.4, caja: false }), 5.098, 0.05);
  cerca(S.doughtyNeal({ F: 20, t: 0.2, D: 18 * 25.4, caja: true }), 8.144, 0.03);
  // En el límite de arco la energía vuelve a ser 1,2 cal/cm²
  const D = S.distanciaDoughtyNeal({ F: 20, t: 0.2, caja: true });
  cerca(S.doughtyNeal({ F: 20, t: 0.2, D, caja: true }), 1.2, 1e-6);
});

test('Lee: energía y límite de arco coinciden con Dc = √(2,65 · MVAbf · t) del anexo D.2.1', () => {
  const V = 13200; const F = 10; const t = 0.1;
  const D = S.distanciaLee({ V, F, t }); // mm
  const MVA = Math.sqrt(3) * (V / 1000) * F;
  cerca(D / 304.8, Math.sqrt(2.65 * MVA * t), 0.01); // pies
  cerca(S.lee({ V, F, t, D }), 1.2, 1e-6);
  // 2,142·10⁶ J·mm²/cm² equivalen a 793 cal·in²/cm² (forma clásica de Lee)
  cerca(S.lee({ V: 1000, F: 1, t: 1, D: 25.4 }), 793, 1);
});

test('energiaArco elige el método y es conservadora fuera del rango de Doughty-Neal', () => {
  const r = S.energiaArco({ V: 380, Ibf: 20, t: 0.2, D: 455, caja: true });
  assert.equal(r.metodo, 'dn'); cerca(r.E, 8.22, 0.02); // 455 mm es apenas menos que 18" (457 mm) assert.equal(r.avisos.length, 0);
  const bajo = S.energiaArco({ V: 380, Ibf: 5, t: 0.03, D: 455 });
  assert.ok(bajo.avisos.some((a) => /16 y 50 kA/.test(a)));
  assert.equal(bajo.E, Math.max(bajo.eDN, bajo.eLee));
  const mt = S.energiaArco({ V: 13200, Ibf: 10, t: 0.1, D: 910 });
  assert.equal(mt.metodo, 'lee'); assert.equal(mt.bt, false);
  assert.equal(S.energiaArco({ V: 380, Ibf: 0, t: 0.1 }), null);
});

test('EPP por energía incidente (tabla 130.5(G))', () => {
  assert.equal(S.eppPorEnergia(0.8).nivel, 0);
  assert.equal(S.eppPorEnergia(1.2).ratingMin, 4);
  assert.equal(S.eppPorEnergia(8.14).ratingMin, 12);
  assert.equal(S.eppPorEnergia(8).ratingMin, 8);
  assert.equal(S.eppPorEnergia(12.5).nivel, 2);
  assert.equal(S.eppPorEnergia(12.5).ratingMin, 25);
  assert.equal(S.eppPorEnergia(45).nivel, 3);
});

test('límites de aproximación de las tablas 130.4(E)(a) y (b)', () => {
  const bt = S.limitesAproximacion({ V: 380 });
  assert.equal(bt.fijo, 1.0); assert.equal(bt.restringido, 0.3); assert.equal(bt.movil, 3.0);
  assert.ok(S.limitesAproximacion({ V: 220 }).restringido === 0.3); // 220 V entre fases cae en 151 a 750 V
  assert.equal(S.limitesAproximacion({ V: 120 }).evitarContacto, true);
  const mt = S.limitesAproximacion({ V: 13200 });
  assert.equal(mt.fijo, 1.5); assert.equal(mt.restringido, 0.7);
  assert.equal(S.limitesAproximacion({ V: 23000 }).fijo, 1.8);
  assert.equal(S.limitesAproximacion({ V: 24 }).noEspecificado, true);
  // corriente continua: 48 V sin límite, 1.000 V de strings FV en 301 V a 1 kV
  assert.equal(S.limitesAproximacion({ V: 48, cc: true }).noEspecificado, true);
  assert.equal(S.limitesAproximacion({ V: 1000, cc: true }).restringido, 0.3);
  assert.equal(S.limitesAproximacion({ V: 1500, cc: true }).restringido, 0.5);
  // monofásico de más de 250 V: fase-tierra × 1,732
  cerca(S.limitesAproximacion({ V: 277, monoFaseTierra: true }).Ve, 479.8, 0.1);
});

test('categoría por tabla 130.7(C)(15)(a): límites, reducción y fuera de rango', () => {
  const r = S.categoriaPorTabla({ equipo: 'tab600', Ik: 10, t: 0.03 });
  assert.equal(r.aplica, true); assert.equal(r.categoria, 2); assert.equal(r.afb, 900);
  assert.equal(S.categoriaPorTabla({ equipo: 'tab600', Ik: 10, t: 0.03, limitador: true }).categoria, 1);
  assert.equal(S.categoriaPorTabla({ equipo: 'tab240', Ik: 10, t: 0.03, limitador: true }).categoria, 1); // no baja de 1
  assert.equal(S.categoriaPorTabla({ equipo: 'mt-metal', Ik: 20, t: 0.2, limitador: true }).categoria, 4); // MT no se reduce
  const fuera = S.categoriaPorTabla({ equipo: 'tab600', Ik: 30, t: 0.06 });
  assert.equal(fuera.aplica, false); assert.ok(fuera.fueraIk && fuera.fueraT);
  assert.equal(S.categoriaPorTabla({ equipo: 'ccm-lento', Ik: 40, t: 0.33 }).categoria, 4);
});

test('clase de guante aislante', () => {
  assert.equal(S.claseGuante({ V: 380 })[0], '00');
  assert.equal(S.claseGuante({ V: 1000, cc: true })[0], '0');
  assert.equal(S.claseGuante({ V: 13200 })[0], '2');
  assert.equal(S.claseGuante({ V: 23000 })[0], '3');
});

test('pantallas: calculan con su ejemplo y avisan que la NFPA 70E es referencia', () => {
  const fmt = (x, d = 2) => Number(x).toFixed(d);
  const ok = (b) => (b ? 'OK' : 'NO');
  const ref = (t) => t;
  const num = (x) => (typeof x === 'string' && /^-?[\d,.]+$/.test(x) ? Number(x.replace(',', '.')) : x);
  for (const c of calcsSeguridad({ fmt, ok, ref })) {
    const v = Object.fromEntries(c.fields.map((f) => [f.id, num(c.ejemplo[f.id] ?? f.def)]));
    const html = c.calc(v);
    assert.ok(html && html.includes('class="big"'), c.id);
    assert.match(c.nota, /no es obligatoria/);
  }
  const arco = calcsSeguridad({ fmt, ok, ref }).find((c) => c.id === 'arco-energia');
  assert.match(arco.calc({ V: 380, Ibf: 20, tdesp: 'otro', tOtro: 0.2, D: '455', caja: 'caja' }), /8\.2\d cal\/cm²/);
  const refs = refsSeguridad({ st: () => ({}), save: () => {}, ref });
  for (const r of refs) assert.ok(r.html().length > 500, r.id);
});

test('la sección está en el inicio, el manual y el modo sin conexión', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /\{ id: 'seguridad', titulo: '🦺 Seguridad eléctrica', ids: \['zonas', 'trabajo-seguro', 'permisos', 'arco-energia', 'arco-categoria', 'distancias-aprox', 'epp-arco'\] \}/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("'./seguridad.js'") && sw.includes("'./seguridad-ui.js'"));
  for (const id of ['trabajo-seguro', 'permisos', 'arco-energia', 'arco-categoria', 'distancias-aprox', 'epp-arco']) assert.equal(seccionAyuda(id, 'seguridad'), 'seguridad', id);
  assert.equal(buscarManual('arco electrico')[0]?.id, 'seguridad');
});
