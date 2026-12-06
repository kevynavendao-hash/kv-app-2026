// Los ejemplos precargados y los datos de fichas deben ser reales y coherentes: lo que la app muestra como
// ejemplo tiene que salir de sus propios cálculos y de las fichas de los fabricantes o del pliego.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as S from '../sev.js';
import { EJ_WENNER, EJ_SCHL } from '../medicion.js';
import { MODELOS_PANEL, MODELOS_INVERSOR, verificarInversor } from '../fv.js';
import { demandaIRVE } from '../ev.js';

const num = (x) => Number(String(x).replace(',', '.'));

test('guía de resistividad: las lecturas de ejemplo calzan con un terreno de dos capas', () => {
  const w = EJ_WENNER.map(([a, R]) => ({ ...S.geometriaWenner(a), rho: 2 * Math.PI * a * R }));
  const rw = S.invertir(w, 2);
  assert.ok(rw.rms < 1, `Wenner: error ${rw.rms} %`);
  // La resistividad aparente sube en cada lectura, como dice el texto (de 55 a 223 Ω·m)
  w.forEach((d, i) => { if (i) assert.ok(d.rho > w[i - 1].rho); });
  assert.equal(Math.round(w[0].rho), 55); assert.equal(Math.round(w.at(-1).rho), 223);
  const s = EJ_SCHL.map(([a, n, R]) => ({ ...S.geometriaNA(n, a), rho: Math.PI * n * (n + 1) * a * R }));
  const rs = S.invertir(s, 2);
  assert.ok(rs.rms < 2, `Schlumberger: error ${rs.rms} %`);
});

test('fichas de inversores: Huawei SUN2000-L1 según la ficha del fabricante (01-202410)', () => {
  for (const id of ['hw-3ktl-l1', 'hw-4ktl-l1', 'hw-5ktl-l1', 'hw-6ktl-l1']) {
    const m = MODELOS_INVERSOR.find((x) => x.id === id);
    assert.deepEqual([m.Vmax, m.mpptMin, m.mpptMax, m.ImaxMppt, m.IscMppt], [600, 90, 560, 12.5, 18], id);
  }
  // Con un panel de 13,11 A en el punto de máxima potencia, un L1 recorta un poco (12,5 A por MPPT)
  const p = MODELOS_PANEL.find((x) => x.id === 'ja-jam72s30-550');
  const inv = MODELOS_INVERSOR.find((x) => x.id === 'hw-6ktl-l1');
  const r = verificarInversor({ ...p, coefVoc: -p.coefVoc, coefP: -p.coefP, Tmin: -5, Tcel: 70, Ns: 6, Np: 1, nMppt: 2, ...inv });
  assert.equal(r.ok.operacion, false); assert.equal(r.ok.corriente, true);
});

test('ejemplo de la calculadora de inversor: datos iguales a las fichas que nombra y resultado compatible', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const lin = app.split('\n').find((l) => l.includes("ejemplo: { modeloPanel: 'ja-jam72s30-550'"));
  const ej = Object.fromEntries([...lin.matchAll(/(\w+): '([^']*)'/g)].map((m) => [m[1], m[2]]));
  const p = MODELOS_PANEL.find((x) => x.id === ej.modeloPanel);
  const inv = MODELOS_INVERSOR.find((x) => x.id === ej.modeloInv);
  for (const k of ['Wp', 'Voc', 'Vmp', 'Isc', 'Imp', 'coefVoc', 'coefP']) assert.equal(num(ej[k]), p[k], k);
  for (const k of ['Pac', 'Vmax', 'mpptMin', 'mpptMax', 'ImaxMppt', 'IscMppt']) assert.equal(num(ej[k]), inv[k], k);
  const r = verificarInversor({ ...p, coefVoc: -p.coefVoc, coefP: -p.coefP, Tmin: -5, Tcel: 70, Ns: 6, Np: 1, nMppt: 2, ...inv });
  assert.ok(r.cumple); assert.equal(r.ok.operacion, true);
  assert.match(app, /inversor Growatt MIN 6000TL-X de 6 kW y dos MPPT/);
});

test('IRVE con SGC: la demanda del alimentador puede superar la potencia instalada (RIC N°15, 7.5 y 9.4.1)', () => {
  const d = demandaIRVE({ tipo: 'privado', kWSave: 6 * 7.4, sgc: true, fGestion: 0.5 });
  assert.ok(Math.abs(d.instalada - 22.2) < 1e-9);
  assert.ok(Math.abs(d.demanda - 27.2) < 1e-9); // 10 kW × 1 + 34,4 kW × 0,5
});
