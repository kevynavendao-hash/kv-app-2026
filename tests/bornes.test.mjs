import assert from 'node:assert/strict';
import test from 'node:test';
import { PLACAS, esquemaBornes, nodosPlaca, svgPlaca, descripcion } from '../bornes.js';

const nodo = (e, b) => nodosPlaca(e).find((g) => g.bornes.includes(b));
const set = (a) => [...a].sort().join(',');

test('cada placa tiene sus 6 bornes una sola vez y ningún nodo junta dos fases', () => {
  for (const p of PLACAS) for (const e of p.esquemas) {
    const todos = [...e.placa.arriba, ...e.placa.abajo];
    assert.equal(new Set(todos).size, 6, e.id);
    for (const [a, b] of e.puentes) assert.ok(todos.includes(a) && todos.includes(b), e.id);
    const ns = nodosPlaca(e); // lanza error si un puente une dos fases
    assert.equal(ns.filter((g) => g.fase).length, 3, e.id);
    for (const l of e.libres) assert.equal(nodo(e, l).bornes.length, 1, `${e.id}: ${l} libre no debe tener puentes`);
    assert.ok(!e.libres.some((l) => e.placa[e.red].includes(l)), `${e.id}: un borne libre recibe red`);
  }
});

test('velocidad única: estrella y triángulo según IEC 60034-8', () => {
  const y = esquemaBornes('estrella');
  assert.deepEqual(y.placa[y.red], ['U1', 'V1', 'W1']);
  assert.equal(set(nodo(y, 'U2').bornes), 'U2,V2,W2');
  assert.equal(nodo(y, 'U2').fase, null);
  const d = esquemaBornes('triangulo');
  // Triángulo: L1 en U1-W2, L2 en V1-U2, L3 en W1-V2
  assert.deepEqual(['U1', 'V1', 'W1'].map((b) => set(nodo(d, b).bornes)), ['U1,W2', 'U2,V1', 'V2,W1']);
  assert.deepEqual(['U1', 'V1', 'W1'].map((b) => nodo(d, b).fase), ['L1', 'L2', 'L3']);
  // Las pletinas del triángulo son verticales (bornes en la misma columna)
  for (const [a, b] of d.puentes) assert.equal(d.placa.arriba.indexOf(a), d.placa.abajo.indexOf(b));
});

const unos = ['1U', '1V', '1W']; const dos = ['2U', '2V', '2W'];
const redEn = (e, bs) => assert.deepEqual(e.placa[e.red], bs, e.id);
const unidos = (e, bs) => { const g = nodo(e, bs[0]); assert.equal(set(g.bornes), set(bs), e.id); assert.equal(g.fase, null, e.id); };
const abiertos = (e, bs) => { assert.equal(set(e.libres), set(bs), e.id); for (const b of bs) assert.equal(nodo(e, b).bornes.length, 1); };

test('Dahlander par constante o variable: baja Δ/Y en 1UVW con 2UVW abiertos; alta YY en 2UVW con 1UVW unidos', () => {
  const b = esquemaBornes('dpc-baja'); redEn(b, unos); abiertos(b, dos); assert.equal(b.puentes.length, 0);
  const a = esquemaBornes('dpc-alta'); redEn(a, dos); unidos(a, unos);
});

test('Dahlander potencia constante: baja YY en 1UVW con 2UVW unidos; alta Δ en 2UVW con 1UVW abiertos', () => {
  const b = esquemaBornes('dpp-baja'); redEn(b, unos); unidos(b, dos);
  const a = esquemaBornes('dpp-alta'); redEn(a, dos); abiertos(a, unos); assert.equal(a.puentes.length, 0);
});

test('dos devanados: cada velocidad en su devanado y el otro abierto, sin puentes', () => {
  const b = esquemaBornes('dd-baja'); redEn(b, unos); abiertos(b, dos); assert.equal(b.puentes.length, 0);
  const a = esquemaBornes('dd-alta'); redEn(a, dos); abiertos(a, unos); assert.equal(a.puentes.length, 0);
});

test('el dibujo muestra todos los bornes, las fases y los puentes', () => {
  for (const p of PLACAS) for (const e of p.esquemas) {
    const s = svgPlaca(e);
    for (const b of [...e.placa.arriba, ...e.placa.abajo]) assert.ok(s.includes(`>${b}</text>`), `${e.id} ${b}`);
    for (const f of ['L1', 'L2', 'L3']) assert.ok(s.includes(`>${f}</text>`));
    assert.equal((s.match(/class="pl"/g) || []).length, e.puentes.length, e.id);
    if (e.libres.length) assert.ok(s.includes('libres y aislados'), e.id);
  }
  assert.equal(descripcion(esquemaBornes('dpc-alta')), 'L1→2U, L2→2V, L3→2W; puentes 1U-1V-1W');
  assert.equal(descripcion(esquemaBornes('triangulo')), 'L1→U1, L2→V1, L3→W1; puentes W2-U1, U2-V1, V2-W1');
});
