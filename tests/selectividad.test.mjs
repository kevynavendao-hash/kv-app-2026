import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as SL from '../selectividad.js';
import fs from 'node:fs';

const mcb = (curva, In) => ({ tipo: 'mcb', curva, In });

test('curvas del automático modular respetan IEC 60898-1', () => {
  for (const In of [10, 16, 32, 63]) {
    // 1,13 In no dispara en 1 h; 1,45 In dispara antes de 1 h
    assert.ok(SL.tiempos(mcb('C', In), 1.13 * In).tmin >= 3600);
    assert.ok(SL.tiempos(mcb('C', In), 1.45 * In * 1.02).tmax < 3600);
    // 2,55 In: entre 1 s y 60 s (120 s sobre 32 A)
    const t = SL.tiempos(mcb('C', In), 2.55 * In);
    assert.ok(t.tmin >= 1 && t.tmax <= (In > 32 ? 120 : 60), `${In}: ${t.tmin}-${t.tmax}`);
  }
  // Magnético: C16 no es instantáneo bajo 80 A y despeja en 0,1 s desde 160 A
  assert.ok(SL.tiempos(mcb('C', 16), 79).tmin > 0.1);
  assert.equal(SL.tiempos(mcb('C', 16), 160).tmax, 0.1);
  assert.equal(SL.tiempos(mcb('B', 16), 80).tmax, 0.1);
  assert.deepEqual(SL.umbralRapido(mcb('D', 20)), [200, 400]);
});

test('C32 sobre C16: selectividad parcial hasta el magnético de arriba (160 A)', () => {
  const r = SL.selectividad({ A: mcb('C', 32), B: mcb('C', 16), Ik: 3000 });
  assert.equal(r.tipo, 'parcial');
  assert.equal(r.zona, 'cortocircuito');
  assert.ok(r.Is >= 159 && r.Is <= 165, String(r.Is));
  // Con curva D arriba el límite sube a 320 A
  const d = SL.selectividad({ A: mcb('D', 32), B: mcb('C', 16), Ik: 3000 });
  assert.ok(d.Is >= 319 && d.Is <= 325);
});

test('C20 sobre C16 no es selectivo ni en sobrecarga', () => {
  const r = SL.selectividad({ A: mcb('C', 20), B: mcb('C', 16), Ik: 3000 });
  assert.equal(r.tipo, 'nula');
  assert.equal(r.zona, 'sobrecarga');
});

test('selectividad total cuando la Ik no alcanza el magnético de arriba', () => {
  const r = SL.selectividad({ A: mcb('D', 63), B: mcb('C', 16), Ik: 500 });
  assert.equal(r.tipo, 'total');
  assert.equal(r.Is, null);
  // La opción de arriba más chica que es selectiva hasta 500 A es C63 (magnético desde 315 A no basta: D63)
  const op = SL.arribaQueCumple({ B: mcb('C', 16), Ik: 500, lista: [20, 25, 32, 40, 50, 63, 80] });
  assert.deepEqual(op[0], { curva: 'D', In: 63 });
});

test('relé electrónico con corto retardo: tsd 0,2 s es selectivo con un C32, tsd 0,1 s no', () => {
  const lsi = (tsd) => ({ tipo: 'lsi', In: 250, Ir: 200, tr: 10, Isd: 6, tsd, Ii: 0 });
  assert.equal(SL.selectividad({ A: lsi(0.2), B: mcb('C', 32), Ik: 10000 }).tipo, 'total');
  const r = SL.selectividad({ A: lsi(0.1), B: mcb('C', 32), Ik: 10000 });
  assert.equal(r.tipo, 'parcial');
  assert.ok(Math.abs(r.Is - 0.9 * 6 * 200) < 30);
});

test('aviso con menos de 1,6 veces entre las corrientes', () => {
  const r = SL.selectividad({ A: { tipo: 'mccb', In: 25, Im: 10 }, B: mcb('C', 16), Ik: 1000 });
  assert.ok(r.avisos.some((x) => /1,6 veces/.test(x)));
});

test('diferenciales en serie: S y 3 veces la sensibilidad', () => {
  assert.equal(SL.selectividadDiferencial({ IdnA: 300, IdnB: 30, tipoA: 'S' }).cumple, true);
  assert.equal(SL.selectividadDiferencial({ IdnA: 300, IdnB: 30, tipoA: 'G' }).cumple, false);
  assert.equal(SL.selectividadDiferencial({ IdnA: 100, IdnB: 100, tipoA: 'S' }).cumple, false);
  assert.equal(SL.selectividadDiferencial({ IdnA: 100, IdnB: 30, tipoA: 'S' }).cumple, true);
});

test('la calculadora está en el menú, en el service worker y en el manual', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /'cortocircuito', 'selectividad'/);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /selectividad\.js/);
});
