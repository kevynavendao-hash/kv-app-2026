import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../fabricantes.js';
import * as M from '../memoria.js';
import * as R from '../memoria-ric.js';
import * as P from '../pasos.js';

test('catálogo: ids únicos, calibres ordenados y poder de corte', () => {
  const ids = F.MODELOS.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const m of F.MODELOS) {
    assert.ok(m.In.length > 0 && m.In.every((x, i) => i === 0 || x > m.In[i - 1]), m.id);
    assert.ok(F.pdcDe(m, m.In[0]) > 0, m.id);
  }
  // Icn de IEC 60898-1 manda cuando existe (iC60N: Icn 6 kA, Icu 10 kA a 400 V)
  assert.equal(F.pdcDe(F.modelo('se-ic60n'), 16), 6);
  assert.equal(F.icuDe(F.modelo('se-ic60n'), 16), 10);
  // iC60L: el Icu depende del calibre (guía Schneider, pág. A-197)
  assert.equal(F.pdcDe(F.modelo('se-ic60l'), 20), 25);
  assert.equal(F.pdcDe(F.modelo('se-ic60l'), 40), 20);
  assert.equal(F.pdcDe(F.modelo('se-ic60l'), 63), 15);
  // DPX3 160: magnético fijo 10 In, 400 A en 16 y 25 A (catálogo Legrand, pág. 46)
  assert.equal(F.imDe(F.modelo('lg-dpx3-160-25'), 25), 400);
  assert.equal(F.imDe(F.modelo('lg-dpx3-160-25'), 100), 1000);
});

test('selectividad Schneider: valores transcritos de la guía', () => {
  const sel = (a, b, Ik) => F.selectividadFabricante(a, b, Ik);
  // iC60 C40 sobre iC60 C16: 320 A (pág. A-31)
  let s = sel({ modelo: 'se-ic60n', In: 40, curva: 'C' }, { modelo: 'se-ic60n', In: 16, curva: 'C' }, 3);
  assert.equal(s.tipo, 'parcial'); assert.equal(s.Is, 0.32); assert.match(s.fuente, /A-31/);
  // iC60 D63 sobre iC60 B1: total (pág. A-33)
  s = sel({ modelo: 'se-ic60h', In: 63, curva: 'D' }, { modelo: 'se-ic60n', In: 1, curva: 'B' }, 3);
  assert.equal(s.tipo, 'total');
  // NG125 C63 sobre iC60 B16: 950 A (pág. A-46)
  s = sel({ modelo: 'se-ng125n', In: 63, curva: 'C' }, { modelo: 'se-ic60n', In: 16, curva: 'B' }, 5);
  assert.equal(s.Is, 0.95);
  // NSX160 TM125D sobre iC60: total (pág. A-66); NSX100 TM40D sobre iC60 16 A: 0,5 kA
  assert.equal(sel({ modelo: 'se-nsx160-f', In: 125 }, { modelo: 'se-ic60n', In: 32, curva: 'C' }, 8).tipo, 'total');
  s = sel({ modelo: 'se-nsx100-f', In: 40 }, { modelo: 'se-ic60n', In: 16, curva: 'C' }, 8);
  assert.equal(s.tipo, 'parcial'); assert.equal(s.Is, 0.5);
  // Si el límite supera la Ik del punto, la selectividad es total hasta esa Ik
  s = sel({ modelo: 'se-ng125n', In: 63, curva: 'C' }, { modelo: 'se-ic60n', In: 16, curva: 'B' }, 0.8);
  assert.equal(s.tipo, 'total'); assert.equal(s.Is, 0.95);
  // Sin selectividad: NSX100 TM100D sobre NG125 63 A (celda vacía, pág. A-67)
  assert.equal(sel({ modelo: 'se-nsx100-f', In: 100 }, { modelo: 'se-ng125n', In: 63, curva: 'C' }, 8).tipo, 'nula');
  // Marcas distintas o sin tabla: no hay dato
  assert.equal(sel({ modelo: 'se-ic60n', In: 40, curva: 'C' }, { modelo: 'lg-dx3-6000', In: 16, curva: 'C' }, 3).tipo, null);
  assert.equal(sel({ modelo: 'lg-dmx3-2500-n', In: 1000 }, { modelo: 'lg-dx3-6000', In: 16, curva: 'C' }, 30).tipo, 'total');
});

test('filiación Schneider', () => {
  assert.equal(F.filiacion({ modelo: 'se-nsx100-f', In: 100 }, { modelo: 'se-ic60n', In: 16 }).kA, 25);
  assert.equal(F.filiacion({ modelo: 'se-ic60l', In: 40 }, { modelo: 'se-ic60n', In: 16 }).kA, 20);
  assert.equal(F.filiacion({ modelo: 'se-ng125n', In: 80 }, { modelo: 'se-c120n', In: 100 }).kA, 25);
  assert.equal(F.filiacion({ modelo: 'se-ic60n', In: 40 }, { modelo: 'se-ic60n', In: 16 }), null);
});

// Proyecto: empalme de 8 kA, T.G. con NSX160F y circuitos iC60N; un subtablero con iC60N 40 A
function proyecto() {
  const m = M.memoriaVacia();
  m.cc = { modo: 'empalme', fases: '3', IkEmp: '8', c: '1.05', tramos: [{ id: 'x', nombre: 'Alimentador T.G.', L: '5', S: '50', x: '0.08' }] };
  const circ = (In) => ({ id: `c${In}`, nombre: `Circuito ${In}`, cant: '1', centros: '1', W: '2000', fp: '1', eta: '1', fases: '1', L: '20', S: '4', In: String(In), curva: 'C' });
  m.tableros[0] = { ...m.tableros[0], L: '5', Id: '125', modelo: 'se-nsx160-f', modeloCirc: 'se-ic60n', circuitos: [circ(16), circ(32)] };
  m.tableros.push({ ...m.tableros[0], id: 'td', nombre: 'T.D.', desde: m.tableros[0].id, L: '30', Id: '40', curva: 'C', modelo: 'se-ic60n', modeloCirc: 'se-ic60n', circuitos: [circ(16)] });
  return m;
}

test('memoria: poder de corte del catálogo con filiación y selectividad del fabricante', () => {
  const m = proyecto();
  const r = M.calcularMemoria(m);
  const ik = R.ikTableros(r);
  const tg = m.tableros[0].id;
  // T.G.: general NSX160F (36 kA) y circuitos iC60N (6 kA) reforzados a 25 kA por filiación (pág. A-200)
  assert.equal(ik[tg].pdcInfo.origen, 'catalogo');
  assert.equal(ik[tg].pdcInfo.pdcCirc, 6);
  assert.equal(ik[tg].pdcInfo.pdcCircFil, 25);
  assert.equal(ik[tg].pdc, 25);
  assert.equal(ik[tg].cumplePdc, true);
  // Escrito a mano manda
  m.tableros[0].pdc = '10';
  assert.equal(R.ikTableros(M.calcularMemoria(m))[tg].pdc, 10);
  m.tableros[0].pdc = '';
  // Selectividad T.G. (NSX160 TM125D) → T.D. (iC60N C40): total según la tabla (pág. A-66)
  const s = R.selectividadTableros(r, ik)[0];
  assert.equal(s.s.tipo, 'total'); assert.match(s.s.fuente, /A-66/);
  assert.ok(s.curvas);
  // Paso 6: la general del T.D. (C40) con su circuito de 16 A: límite 320 A según la tabla
  const p = P.proteccionesTableros(m, r).find((x) => x.id === 'td');
  assert.equal(p.modelo.id, 'se-ic60n');
  assert.equal(p.selCirc.s.tipo, p.selCirc.s.Is / 1000 >= ik.td.Ik ? 'total' : 'parcial');
  assert.equal(p.selCirc.s.Is, 320);
  // Sin modelo vuelve a las curvas típicas
  m.tableros[1].modelo = '';
  const s2 = R.selectividadTableros(M.calcularMemoria(m))[0];
  assert.equal(s2.s.fuente, undefined);
});
