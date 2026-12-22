import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../partidas.js';

test('todas las partidas calculan y citan su referencia', () => {
  const casos = { zanja: { largo: 60, n: 6, W: 50 }, puntos: { enchufes: 20, centros: 15, interruptores: 10 }, circuito: { P: 3500, L: 18 }, tablero: { circuitos: 8 },
    empalme: { kW: 12 }, tramites: { kW: 15 }, ev: { L: 20 }, fv: { kWp: 5 }, spt: { barras: 2 }, motor: { kW: 5.5, L: 30, partida: 'yd' },
    mantencion: { tableros: 2 }, regularizar: { recablear: 40 }, generador: { kVA: 8 } };
  for (const p of P.PARTIDAS) {
    const r = P.calcularPartida(p.id, casos[p.id]);
    assert.ok(r, p.id);
    assert.ok(r.total > 0, p.id);
    assert.ok(r.tecnico.length >= 3, p.id);
    for (const [, , ref] of r.tecnico) assert.match(ref, /RIC|RGR|Ley/, `${p.id} sin referencia`);
    assert.ok(r.items.every((i) => ['mo', 'mat', 'otros'].includes(i.grupo) && i.cant > 0 && Number.isFinite(i.precio)), p.id);
  }
});
test('zanja: profundidad, ducto, mortero y cámaras según RIC N°04 7.9.7', () => {
  const r = P.calcularPartida('zanja', { largo: 60, n: 6, W: 50, reparto: 'repartida' }, { imprevistos: 0 });
  assert.equal(r.unidad, 'm'); assert.equal(r.cant, 60);
  assert.match(r.tecnico[0][1], /0,45 m bajo/);
  assert.ok(r.items.some((i) => /Mortero/.test(i.desc)));
  assert.ok(r.items.some((i) => /RV-K 3 x 2,5/.test(i.desc)));
  assert.equal(r.porUnidad, Math.round(r.total / 60));
  const v = P.calcularPartida('zanja', { largo: 60, zona: 'vehicular' });
  assert.match(v.tecnico[0][1], /0,8 m bajo/);
  assert.equal(P.calcularPartida('zanja', { largo: 15 }).camaras, undefined);
  assert.ok(!P.calcularPartida('zanja', { largo: 15 }).items.some((i) => i.clave === 'camara'));
  assert.equal(P.calcularPartida('zanja', { largo: '' }), null);
});
test('zanja: más carga y más largo suben la sección por caída de tensión', () => {
  const r = P.calcularPartida('zanja', { largo: 150, n: 10, W: 200, reparto: 'fin' });
  assert.ok(r.items.some((i) => /RV-K 3 x (10|16)/.test(i.desc)), r.items.map((i) => i.desc).join());
});
test('precios propios y sin materiales', () => {
  const a = P.calcularPartida('zanja', { largo: 30 }, { imprevistos: 0 });
  const b = P.calcularPartida('zanja', { largo: 30 }, { imprevistos: 0, precios: { exc_manual: 12000 } });
  assert.ok(b.total > a.total);
  assert.ok(b.editables.find((e) => e.clave === 'exc_manual').cambiado);
  const c = P.calcularPartida('zanja', { largo: 30 }, { sinMateriales: true });
  assert.equal(c.mat, 0);
  const t = P.calcularPartida('puntos', { enchufes: 2 }, { tarifas: [{ id: 'punto_embutido', precio: 30000 }], imprevistos: 0 });
  assert.equal(t.items.find((i) => i.clave === 'punto_embutido').precio, 30000);
});
test('puntos: circuitos y diferenciales según RIC N°10', () => {
  const r = P.calcularPartida('puntos', { enchufes: 26, centros: 20, interruptores: 8, cocina: true });
  // 20 centros x 100 W = 2000 W > 1980 W → 2 circuitos; 26 x 250 W = 6500 W / 3168 W → 3 circuitos; + cocina = 6 → 2 diferenciales
  assert.match(r.tecnico[0][1], /^2 de iluminación.*3 de enchufes/);
  assert.match(r.tecnico[1][1], /^2 de 30 mA/);
});
test('cargador EV y motor', () => {
  const ev = P.calcularPartida('ev', { kW: '7.4', L: 25, dc: 'tipoB' });
  assert.ok(ev.items.some((i) => /tipo B/.test(i.desc)));
  assert.match(ev.tecnico[0][1], /32 A/);
  const m = P.calcularPartida('motor', { kW: 7.5, L: 20, partida: 'vdf' });
  assert.ok(m.items.some((i) => i.clave === 'vdf_kw' && i.cant === 7.5));
  assert.ok(m.items.some((i) => i.clave === 'guardamotor'));
});

// ---------- Auditoría de diciembre de 2026: lo que la cotización decía «según el reglamento» y no cumplía ----------
const texto = (r) => r.tecnico.map((t) => t.join(' | ')).join('\n');
test('cargador: protección de 1,10 veces su corriente y cable de 0,6/1 kV en trifásico (RIC N°15, 12.6.2 y 10.4)', () => {
  const ev = (kW) => P.calcularPartida('ev', { kW, L: 20 });
  for (const [kW, In] of [['3.7', 20], ['7.4', 40], ['11', 20], ['22', 40]]) {
    const r = ev(kW);
    assert.ok(r.items.some((i) => i.desc.includes(`Automático ${Number(kW) > 8 ? '4P' : '2P'} ${In} A`)), kW);
    assert.equal(r.items.some((i) => /RV-K 0,6\/1 kV 5 x/.test(i.desc)), Number(kW) > 8, kW);
    assert.equal(r.items.some((i) => /H07Z1-K/.test(i.desc)), Number(kW) < 8, kW);
    // el conductor aguanta la protección completa
    const S = Number((r.items.find((i) => /H07Z1-K|RV-K/.test(i.desc)).desc.match(/([\d,]+) mm²/)[1]).replace(',', '.'));
    assert.ok(P.conductorCircuito({ I: In, L: 1, sistema: Number(kW) > 8 ? 'tri' : 'mono', tipo: Number(kW) > 8 ? 90 : 70 }).S <= S, kW);
  }
});
test('empalme: capacidades normalizadas del RIC N°01, anexo 1.3', () => {
  assert.deepEqual(P.empalmeNormalizado(100, true), { A: 200, kW: 122 }); // antes decía 25 A
  assert.deepEqual(P.empalmeNormalizado(12), { A: 63, kW: 13 });
  assert.deepEqual(P.empalmeNormalizado(2, false, true), { A: 25, kW: 5 });
  assert.equal(P.empalmeNormalizado(14), null);
  assert.match(texto(P.calcularPartida('empalme', { kW: 100, trabajo: 'nuevo_tri' })), /200 A.*122 kW/);
  assert.match(P.calcularPartida('empalme', { kW: 15, trabajo: 'nuevo_mono' }).alertas.join(), /trifásico/);
});
test('puesta a tierra: varias barras separadas al menos el doble de su largo (RIC N°06, 8.3.2)', () => {
  assert.match(texto(P.calcularPartida('spt', { barras: 2 })), /doble de su largo.*8\.3\.2/);
});
test('diferenciales: dos como mínimo con más de un circuito, y nunca de menos corriente que el automático', () => {
  assert.equal(P.calcularPartida('regularizar', { circuitos: 3 }).items.find((i) => i.clave === 'diferencial_2p').cant, 2);
  const r = P.calcularPartida('circuito', { P: 9900, L: 10 }); // 45 A, 50 A con el 10 %
  assert.ok(r.items.some((i) => /Automático 1P 50 A/.test(i.desc)));
  assert.ok(r.items.some((i) => /Diferencial 2P 63 A/.test(i.desc)), r.items.map((i) => i.desc).join());
});
test('generador: la transferencia manual avisa que solo sirve para el grupo 0 (RIC N°08, 8.8.1)', () => {
  assert.match(P.calcularPartida('generador', { kVA: 8, transf: 'manual' }).alertas.join(), /grupo 0.*8\.8\.1/);
  assert.deepEqual(P.calcularPartida('generador', { kVA: 8, transf: 'auto' }).alertas, []);
});
