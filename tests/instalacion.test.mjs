import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularInstalacion, minimosRecinto, conductorPara } from '../instalacion.js';

const casa = {
  tipo: 'vivienda', sistema: 'mono', canalizaciones: ['embutido'], largoAlimentador: 20, largoCircuito: 18,
  recintos: [{ tipo: 'living', area: 18, wCentro: 15 }, { tipo: 'cocina', area: 9, wCentro: 15 }, { tipo: 'dormitorio', area: 12, wCentro: 12 }, { tipo: 'bano', area: 4, wCentro: 10 }],
  equipos: [{ nombre: 'Horno', W: 2500 }],
};

test('mínimos vivienda (RIC N°10 5.2.3)', () => {
  assert.deepEqual([minimosRecinto('vivienda', { tipo: 'living', area: 18 }).centros, minimosRecinto('vivienda', { tipo: 'living', area: 18 }).enchufes], [2, 3]);
  assert.equal(minimosRecinto('vivienda', { tipo: 'cocina', area: 9 }).enchufes, 3);
  assert.equal(minimosRecinto('vivienda', { tipo: 'dormitorio', area: 9 }).centros, 1);
});
test('mínimos local y oficina (RIC N°10 5.3)', () => {
  // En el local comercial la regla es del local completo; por recinto solo se sugiere
  assert.equal(minimosRecinto('comercio', { tipo: 'local', area: 20 }).enchufes, null);
  assert.equal(minimosRecinto('comercio', { tipo: 'local', area: 65 }).enchufesSug, 5);
  assert.equal(minimosRecinto('oficina', { tipo: 'oficina', area: 100 }).enchufes, 5 + 3 * 2);
});
test('casa: circuitos, general mínima 25 A y alimentador ≥ 4 mm²', () => {
  const r = calcularInstalacion(casa);
  assert.ok(r.circuitos.length >= 3);
  assert.ok(r.InGeneral >= 25);
  assert.ok(r.alimentador.Smm >= 4);
  assert.ok(r.circuitos.some((c) => c.tipo.startsWith('Enchufes cocina')));
  assert.ok(r.circuitos.every((c) => c.caida <= 2 + 1e-9));
  assert.ok(r.diferenciales.every((d) => d.circuitos.length <= 3));
});
test('lugar de reunión usa conductores libres de halógenos', () => {
  assert.match(conductorPara('reunion', 'embutido', 'circuito').nombre, /H07Z1/);
  assert.match(conductorPara('salud', 'vista', 'alimentador').nombre, /RZ1-K/);
  assert.match(conductorPara('vivienda', 'subterraneo', 'circuito').nombre, /RV-K/);
});
test('subterráneo: ducto mínimo 25 mm', () => {
  const r = calcularInstalacion({ ...casa, canalAlimentador: 'subterraneo' });
  assert.ok(r.alimentador.ducto.d >= 25);
});
test('trifásico reparte en fases', () => {
  const r = calcularInstalacion({ ...casa, tipo: 'comercio', sistema: 'tri', recintos: [{ tipo: 'local', area: 80, centros: 10, wCentro: 36 }], equipos: [{ nombre: 'A', W: 3000 }, { nombre: 'B', W: 3000 }] });
  assert.ok(r.fases.L1 > 0 && r.fases.L2 > 0 && r.fases.L3 > 0);
  assert.equal(r.tablero.general.polos, 4);
});
test('faltantes', () => {
  const r = calcularInstalacion({ tipo: 'vivienda', sistema: 'mono', recintos: [{ tipo: 'living' }] });
  assert.ok(r.faltantes.some((f) => f.includes('alimentador')));
  assert.ok(r.faltantes.some((f) => f.includes('Superficie')));
});

// ---------- Circuitos editados a mano ----------
import { manualDesdeAutomaticos, moverCarga, conciliarCircuitos, textoParte } from '../instalacion.js';

const casaIds = {
  ...casa,
  recintos: casa.recintos.map((r, i) => ({ ...r, id: `r${i}` })),
  equipos: [{ nombre: 'Horno', W: 2500, id: 'h' }, { nombre: 'Refrigerador', W: 300, id: 'f', motor: true }],
};
const conManual = (m) => calcularInstalacion({ ...casaIds, circuitosManual: m });
const resumen = (r) => r.circuitos.map((c) => [c.id, c.tipo, c.In, c.curva, c.S, Math.round(c.W)].join('|'));

test('manual: al pasar los automáticos a editables, el cálculo no cambia', () => {
  const auto = calcularInstalacion(casaIds);
  const m = manualDesdeAutomaticos(auto);
  assert.equal(m.lista.length, auto.circuitos.length);
  const r = conManual(m);
  assert.deepEqual(resumen(r), resumen(auto));
  assert.equal(r.avisosCirc.length, 0);
  assert.ok(r.circuitos.every((c) => c.dif && c.dif.In >= c.In && c.polos === 1));
  assert.equal(r.InGeneral, auto.InGeneral);
});

test('manual: mover centros a un circuito nuevo y elegir qué lleva', () => {
  const m = manualDesdeAutomaticos(calcularInstalacion(casaIds));
  const iLuz = m.lista.findIndex((x) => x.cargas['r0:c']);
  assert.ok(moverCarga(m, iLuz, 'r0:c', 1, 'nuevo'));
  const nuevo = m.lista.length - 1;
  // Se trae el refrigerador al circuito nuevo
  const iRef = m.lista.findIndex((x) => x.cargas['q:f']);
  assert.ok(moverCarga(m, iRef, 'q:f', null, nuevo));
  m.lista[nuevo].nombre = 'Living';
  const r = conManual(m);
  const c = r.circuitos.find((x) => x.nombre === 'Living');
  assert.equal(c.tipo, 'Iluminación y equipos');
  assert.deepEqual(c.partes.map(textoParte), ['Living: 1 centro', 'Refrigerador']);
  assert.equal(c.In, 16);
  assert.equal(c.curva, 'C');
  assert.equal(c.S, 2.5);
  assert.equal(r.circuitos.at(-1), c);
  assert.equal(c.id, `C${r.circuitos.length}`);
});

test('manual: avisos del RIC sin bloquear', () => {
  const m = manualDesdeAutomaticos(calcularInstalacion(casaIds));
  const iCoc = m.lista.findIndex((x) => x.cargas['r1:e']);
  const iLuz = m.lista.findIndex((x) => x.cargas['r0:c']);
  const iHorno = m.lista.findIndex((x) => x.cargas['q:h']);
  moverCarga(m, iCoc, 'r1:e', null, iLuz); // enchufes de cocina con la iluminación
  moverCarga(m, iHorno, 'q:h', null, iLuz); // y el horno también
  const r = conManual(m);
  const c = r.circuitos.find((x) => x.partes.some((p) => p.k === 'q:h'));
  assert.ok(c.avisos.some((a) => a.includes('5.2 d')));
  assert.ok(c.avisos.some((a) => a.includes('5.2 e')));
  assert.ok(r.avisosCirc.some((a) => a.includes('5.2 d')));
  // 15·5 + 12 + 10 + 3·250 + 2500 W > 90 % de 16 A: sube el automático y lo avisa
  assert.ok(c.In > 16);
  assert.ok(c.avisos.some((a) => a.includes('5.1.4.4')));
  assert.ok(r.avisosCirc.some((a) => a.includes('5.2 b')));
});

test('manual: quitar un circuito deja sus cargas sin circuito, con aviso', () => {
  const m = manualDesdeAutomaticos(calcularInstalacion(casaIds));
  const iHorno = m.lista.findIndex((x) => x.cargas['q:h']);
  moverCarga(m, iHorno, 'q:h', null, 'libre');
  m.lista.splice(iHorno, 1);
  const r = conManual(m);
  assert.deepEqual(r.manual.libres, { 'q:h': 1 });
  assert.ok(!r.circuitos.some((c) => c.partes.some((p) => p.k === 'q:h')));
  assert.ok(r.avisosCirc.some((a) => a.includes('sin circuito')));
  assert.equal(r.Ptotal, calcularInstalacion(casaIds).Ptotal);
});

test('manual: si cambian las cantidades, lo nuevo va al circuito que ya tiene esa carga', () => {
  const cargas = [{ k: 'a:c', n: 5 }, { k: 'b:e', n: 2 }, { k: 'n:c', n: 1 }];
  const m = { lista: [{ nombre: 'X', cargas: { 'a:c': 1, 'b:e': 3 } }, { nombre: '', cargas: { 'a:c': 2, 'z:e': 4 } }], libres: {} };
  const c = conciliarCircuitos(m, cargas);
  assert.deepEqual(c.lista[0].cargas, { 'a:c': 1, 'b:e': 2 });
  assert.deepEqual(c.lista[1].cargas, { 'a:c': 4 });
  assert.deepEqual(c.libres, { 'n:c': 1 });
});

test('manual: en un local, iluminación y enchufes juntos avisan el 5.3', () => {
  const p = { tipo: 'comercio', sistema: 'mono', largoAlimentador: 20, recintos: [{ id: 'l', tipo: 'local', area: 40, centros: 6, wCentro: 36 }], equipos: [] };
  const r = calcularInstalacion({ ...p, circuitosManual: { lista: [{ cargas: { 'l:c': 6, 'l:e': 3 } }], libres: {} } });
  assert.equal(r.circuitos[0].tipo, 'Iluminación y enchufes');
  assert.ok(r.circuitos[0].avisos.some((a) => a.includes('5.3')));
});
