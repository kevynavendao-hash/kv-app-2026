import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../simbolos.js';

const todos = [S.ISA_SIMBOLOS, S.VALVULAS, S.ACCIONAMIENTOS, S.COMPONENTES, S.LADDER, S.SENSORES];

test('cada símbolo es un SVG completo', () => {
  for (const grupo of todos) for (const [k, v] of Object.entries(grupo)) {
    assert.match(v, /^<svg class="simb"[^>]*viewBox="0 0 \d+ \d+"/, k);
    assert.ok(v.endsWith('</svg>'), k);
    assert.doesNotMatch(v, /NaN|undefined/, k);
  }
});

test('las válvulas tienen tantos cuadros como posiciones', () => {
  const cuadros = (s) => (s.match(/<rect x="\d+" y="14" width="40" height="40"\/>/g) || []).length;
  for (const [nombre, svg] of Object.entries(S.VALVULAS)) assert.equal(cuadros(svg), Number(nombre.split('/')[1]), nombre);
});

test('están los símbolos de la tabla P&ID', () => {
  for (const k of ['campo', 'panel', 'oculto', 'local', 'dcs', 'computador', 'sis', 'electrica', 'neumatica', 'interno', 'software', 'proceso', 'falla']) assert.ok(S.ISA_SIMBOLOS[k], k);
});
