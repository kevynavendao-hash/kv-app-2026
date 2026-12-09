import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../comandos.js';
import * as S from '../simulador-mando.js';
import { svgMando } from '../comandos-svg.js';

const correr = (id, pasos) => {
  const e = K.esquema(id);
  const s = S.nuevoEstado(e);
  for (const p of pasos) {
    if (p.seg) for (let i = 0; i < p.seg * 10; i++) S.avanzar(e, s, 0.1);
    else S.accionar(e, s, p);
  }
  return { e, s, m: S.motores(e, s) };
};
const pulso = (tag) => [{ tipo: 'pulsar', tag, valor: true }, { tipo: 'pulsar', tag, valor: false }];

test('partida directa: S1 retiene, S0 para y el corte de luz no rearranca', () => {
  let r = correr('directa', pulso('S1'));
  assert.equal(r.s.bobinas.KM1, true);
  assert.equal(r.m[0].estado, 'gira');
  assert.ok(r.s.cargas.has('H1'));
  r = correr('directa', [...pulso('S1'), ...pulso('S0')]);
  assert.equal(r.s.bobinas.KM1, false);
  r = correr('directa', [...pulso('S1'), { tipo: 'luz' }, { tipo: 'luz' }]);
  assert.equal(r.s.bobinas.KM1, false, 'la retención se pierde con el corte');
  r = correr('directa', [...pulso('S1'), { tipo: 'disparo', tag: 'Q2' }]);
  assert.equal(r.s.bobinas.KM1, false);
  assert.ok(r.s.cargas.has('H2'), 'piloto de falla encendido');
  r = correr('directa', [{ tipo: 'emergencia', tag: 'S9' }, ...pulso('S1')]);
  assert.equal(r.s.bobinas.KM1, false, 'con la emergencia enclavada no parte');
});

test('inversión: el doble enclavamiento nunca deja KM1 y KM2 juntos', () => {
  const r = correr('inversion', [...pulso('S1'), ...pulso('S2')]);
  assert.equal(r.s.bobinas.KM1, false);
  assert.equal(r.s.bobinas.KM2, true);
  assert.equal(r.m[0].sentido, -1);
});

test('estrella-triángulo: parte en estrella y pasa a triángulo al cumplir KT1', () => {
  let r = correr('estrella-triangulo', pulso('S1'));
  assert.deepEqual([r.s.bobinas.KM1, r.s.bobinas.KM3, !!r.s.bobinas.KM2], [true, true, false]);
  r = correr('estrella-triangulo', [...pulso('S1'), { seg: S.T_TIMER + 0.3 }]);
  assert.deepEqual([r.s.bobinas.KM1, r.s.bobinas.KM3, r.s.bobinas.KM2], [true, false, true]);
  assert.match(r.m[0].txt, /triángulo/);
  r = correr('estrella-triangulo', [...pulso('S1'), { tipo: 'red' }]);
  assert.equal(r.s.bobinas.KM1, false, 'la falta de fase suelta todo');
});

test('portón: para solo en el final de carrera', () => {
  const r = correr('porton', [...pulso('S1'), { seg: 8 }]);
  assert.equal(r.s.pos, 1);
  assert.equal(r.s.bobinas.KM1, false);
  assert.equal(r.s.sensores.S3, true);
});

test('aviso con retardo y funcionamiento por tiempo', () => {
  let r = correr('aviso-retardo', pulso('S1'));
  assert.ok(r.s.cargas.has('H4') && !r.s.bobinas.KM1, 'suena la sirena y el motor espera');
  r = correr('aviso-retardo', [...pulso('S1'), { seg: S.T_TIMER + 0.3 }]);
  assert.ok(r.s.bobinas.KM1 && !r.s.cargas.has('H4'));
  r = correr('funcionamiento-temporizado', [...pulso('S1'), { seg: S.T_TIMER + 0.3 }]);
  assert.equal(r.s.bobinas.KM1, false, 'para solo al cumplir el tiempo');
  assert.equal(r.s.oscila, false);
});

test('bombas: boya, selector, marcha en seco y secuencia', () => {
  let r = correr('mono-boya', [{ tipo: 'selector', tag: 'S5', valor: 2 }, { tipo: 'sensor', tag: 'B1' }]);
  assert.equal(r.s.bobinas.KM1, true);
  r = correr('marcha-seco', [{ tipo: 'selector', tag: 'S5', valor: 1 }, { tipo: 'sensor', tag: 'B1' }, { tipo: 'agua' }]);
  assert.equal(r.s.bobinas.KM1, false);
  assert.ok(r.s.cargas.has('H3'));
  r = correr('secuencial', pulso('S2'));
  assert.equal(!!r.s.bobinas.KM2, false, 'M2 no parte sin M1');
  r = correr('alternancia', [{ tipo: 'selector', tag: 'S5', valor: 2 }, { tipo: 'sensor', tag: 'B1' }]);
  assert.deepEqual([!!r.s.bobinas.KM1, r.s.bobinas.KM2], [false, true]);
});

test('todos los esquemas se simulan y se dibujan sin errores', () => {
  for (const e of K.ESQUEMAS) {
    const s = S.nuevoEstado(e);
    const c = S.controles(e);
    for (const p of c.pulsadores) { S.accionar(e, s, { tipo: 'pulsar', tag: p.tag, valor: true }); S.accionar(e, s, { tipo: 'pulsar', tag: p.tag, valor: false }); }
    for (let i = 0; i < 50; i++) S.avanzar(e, s, 0.1);
    assert.equal(s.oscila, false, e.id);
    const svg = svgMando(e.mando, { sim: { luz: true, ramas: s.ramas, cerrado: (el) => S.cerrado(el, s), actuado: (el) => S.actuado(el, s), on: (t) => s.cargas.has(t), avance: () => 0.5 } });
    assert.match(svg, /^<svg/);
    assert.ok(!svg.includes('undefined') && !svg.includes('NaN'), e.id);
  }
});
