import assert from 'node:assert/strict';
import test from 'node:test';
import * as K from '../comandos.js';
import { svgFuerza, svgMando } from '../comandos-svg.js';
import { evaluarMotor } from '../comandos-ui.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('cada esquema dibuja fuerza y mando y enlaza fallas que existen', () => {
  const ids = new Set();
  for (const e of K.ESQUEMAS) {
    assert.ok(!ids.has(e.id), `id repetido ${e.id}`); ids.add(e.id);
    assert.match(svgFuerza(e.fuerza), /^<svg[\s\S]*<\/svg>$/);
    assert.match(svgMando(e.mando), /^<svg[\s\S]*<\/svg>$/);
    for (const f of e.fallas) assert.ok(K.falla(f), `${e.id}: falla ${f} no existe`);
    assert.ok(e.logica.length && e.materiales.length && e.pruebas.length);
  }
});
test('colores RIC N°04 en la fuerza: L1 azul, L2 negro, L3 rojo', () => {
  const s = svgFuerza('dir3');
  for (const c of ['#1f5fbf', '#1b1b1b', '#c62828', '#2e9d3a']) assert.ok(s.includes(c));
});
test('dimensionar partida directa: 1,25 × In, rango y contactor', () => {
  const r = K.dimensionar({ In: 15.5, hp: 10 });
  near(r.ajusteMax, 19.375); assert.deepEqual(r.rango, [13, 18]);
  assert.equal(r.contactor, 18); assert.equal(r.Iaut, 20); assert.equal(r.S, 2.5); assert.equal(r.asimetria, true);
  near(K.dimensionar({ In: 10, fs115: false }).ajusteMax, 11.5);
});
test('estrella-triángulo: térmico a In/√3 (RIC N°07, 5.6.1.3)', () => {
  const r = K.dimensionar({ In: 30, partida: 'yd', hp: 20 });
  near(r.Iterm, 17.32); near(r.ajusteMax, 21.65);
  assert.equal(r.contactor, 18); assert.equal(r.contactorEstrella, 12);
});
test('checklist: asimetría desde 5 HP y partida directa hasta 3 kW', () => {
  const est = (items, id) => items.find((i) => i.id === id)?.estado;
  assert.equal(est(evaluarMotor({ PkW: 2.2, In: 5 }), 'directa'), 'cumple');
  assert.equal(est(evaluarMotor({ PkW: 7.5, In: 15.5 }), 'directa'), 'revisar');
  assert.equal(est(evaluarMotor({ PkW: 7.5, In: 15.5, limiteKW: 5.5 }), 'directa'), 'no-cumple');
  assert.equal(est(evaluarMotor({ PkW: 7.5, In: 15.5 }), 'asim'), 'exige');
  assert.equal(est(evaluarMotor({ PkW: 2.2, In: 5 }), 'asim'), 'recomendado');
  assert.equal(est(evaluarMotor({ PkW: 7.5, In: 15.5, ajuste: 21 }), 'ajuste'), 'no-cumple');
  assert.equal(est(evaluarMotor({ PkW: 7.5, In: 15.5, ajuste: 15.5 }), 'ajuste'), 'cumple');
  assert.equal(est(evaluarMotor({ PkW: 0.37, In: 2, sistema: 'mono' }), 'aut'), 'recomendado');
});
test('fuerza con simbología IEC: bornes numerados, guardamotor en caja, motor con PE y puntos de unión', async () => {
  const { svgSimboloFuerza, SIMBOLOS_FUERZA } = await import('../comandos-svg.js');
  for (const t of ['dir3', 'inv', 'yd', 'dos']) {
    const s = svgFuerza(t);
    for (const n of ['>1<', '>2<', '>3<', '>4<', '>5<', '>6<', '>U1<', '>V1<', '>W1<', '>PE<', 'I&gt;']) assert.ok(s.includes(n), `${t}: falta ${n}`);
    assert.ok(/<circle [^>]*r="2.8"/.test(s), `${t}: sin puntos de unión`);
    // el ancho del dibujo alcanza para los rótulos de la derecha
    const W = Number(s.match(/viewBox="0 0 (\d+)/)[1]);
    for (const m of s.matchAll(/<text x="([\d.]+)"[^>]*font-size="9.5"[^>]*>([^<]*)</g)) assert.ok(Number(m[1]) + m[2].length * 9.5 * 0.5 <= W, `${t}: "${m[2]}" se corta`);
  }
  const yd = svgFuerza('yd');
  for (const b of ['U2', 'V2', 'W2', '95-96']) assert.ok(yd.includes(`>${b}<`), `yd: falta ${b}`);
  for (const [t] of SIMBOLOS_FUERZA) assert.match(svgSimboloFuerza(t), /^<svg[\s\S]*<\/svg>$/);
});
test('mando IEC: el rótulo de la última rama no se corta', () => {
  for (const e of K.ESQUEMAS) {
    const s = svgMando(e.mando);
    const W = Number(s.match(/viewBox="0 0 (\d+)/)[1]);
    for (const m of s.matchAll(/<text x="([\d.]+)"[^>]*font-size="9.5"[^>]*>([^<]*)</g)) assert.ok(Number(m[1]) + m[2].length * 9.5 * 0.5 <= W, `${e.id}: "${m[2]}" se corta`);
  }
});
