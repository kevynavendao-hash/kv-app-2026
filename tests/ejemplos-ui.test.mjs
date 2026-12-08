import test from 'node:test';
import assert from 'node:assert/strict';
import { botonEjemplo } from '../ejemplos-ui.js';

test('el ejemplo cargado se ve seleccionado (on, ✓ y aria-pressed) y los demás quedan secundarios', () => {
  const on = botonEjemplo('ej2', 'Ejemplo: mediciones de la memoria', true, 'data-act="ej2"');
  assert.match(on, /class="ej-btn on"/);
  assert.match(on, /aria-pressed="true"/);
  assert.match(on, />✓ Ejemplo: mediciones de la memoria</);
  assert.match(on, /data-act="ej2"/);
  const off = botonEjemplo('ej1', 'Ejemplo: terreno de 3 capas', false, 'data-act="ej1"');
  assert.match(off, /class="ej-btn ghost"/);
  assert.match(off, /aria-pressed="false"/);
  assert.doesNotMatch(off, /✓/);
});

test('botón único de ejemplo: sin cargar es el botón principal y cargado cambia su texto', () => {
  assert.match(botonEjemplo('1', 'Cargar ejemplo', false, 'id="ej"', true, 'Ejemplo cargado'), /class="ej-btn"[^>]*>Cargar ejemplo</);
  assert.match(botonEjemplo('1', 'Cargar ejemplo', true, 'id="ej"', true, 'Ejemplo cargado'), />✓ Ejemplo cargado</);
});
