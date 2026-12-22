import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../ric02.js';
import { calcularInstalacion } from '../instalacion.js';
import * as T from '../tableros.js';
import { unilinealArbol } from '../unilineal-arbol.js';
import { calcularMemoria } from '../memoria.js';
import * as PS from '../pasos.js';

test('6.2.6: diferencial ≥ la termomagnética de arriba, o ≥ la suma de los automáticos de abajo', () => {
  // 40 A bajo una general de 40 A: cumple por arriba
  assert.equal(R.verificarDiferencial({ In: 40, InArriba: 40, InAbajo: [16, 16, 10] }).ok, true);
  // 25 A bajo una general de 63 A con 10 + 10 A abajo: cumple por la suma (20 ≤ 25)
  const v = R.verificarDiferencial({ In: 25, InArriba: 63, InAbajo: [10, 10] });
  assert.equal(v.ok, true); assert.equal(v.porSuma, true); assert.equal(v.porArriba, false);
  // 25 A bajo una general de 63 A con 16 + 16 A abajo: no cumple (32 > 25 y 25 < 63)
  assert.equal(R.verificarDiferencial({ In: 25, InArriba: 63, InAbajo: [16, 16] }).ok, false);
  // Sin ninguna termomagnética no queda protegido
  assert.equal(R.verificarDiferencial({ In: 40, InArriba: null, InAbajo: [] }).ok, false);
  // La In propuesta es la normal más chica que cumple
  assert.equal(R.inDiferencial([16, 16], 63), 40);
  assert.equal(R.inDiferencial([16, 16, 16], 40), 40);
  assert.equal(R.inDiferencial([10], 25), 25);
});

test('agrupar diferenciales: máximo 3 circuitos, trifásico aparte, grupos escritos y In escrita', () => {
  const c = (key, In, extra = {}) => ({ key, In, n: 1, tri: false, sens: 30, grupo: '', ...extra });
  const g = R.agruparDiferenciales([c('a', 10), c('b', 10), c('c', 16), c('d', 16), c('m', 16, { tri: true }), c('x', 32, { sens: null })], { InArriba: 63 });
  assert.deepEqual(g.map((x) => x.keys), [['a', 'b', 'c'], ['d'], ['m']]);
  assert.equal(g[0].In, 40); assert.equal(g[0].ok, true);
  assert.equal(g[2].polos, 4);
  // Grupo escrito y una In escrita que no cumple
  const h = R.agruparDiferenciales([c('a', 16, { grupo: '1', difIn: 25 }), c('b', 16, { grupo: '1' })], { InArriba: 40 });
  assert.equal(h.length, 1); assert.equal(h[0].In, 25); assert.equal(h[0].ok, false);
  // Ningún diferencial cubre todos los circuitos cuando hay más de uno
  assert.equal(R.agruparDiferenciales([c('a', 10), c('b', 10)], { InArriba: 25 }).length, 2);
});

test('verificación de un tablero y de la instalación', () => {
  const difs = R.agruparDiferenciales(Array.from({ length: 9 }, (_, i) => ({ key: i, In: 16, n: 1, sens: 30 })), { InArriba: 125 });
  const v = R.verificarTablero({ nombre: 'T.D.A.', In: 125, tri: true, nCirc: 30, difs, circuitos: [] });
  const refs = (e) => v.filter((x) => x.estado === e).map((x) => x.ref);
  assert.ok(refs('no').includes('6.6.1')); // más de 25 circuitos
  for (const r of ['6.2.13', '6.2.14 y 6.2.15', '6.2.12', '6.1.16.1', '6.10.2', '6.2.4.2', '6.2.4.1']) assert.ok(refs('exige').includes(r), r);
  assert.ok(v.some((x) => x.ref === '6.2.10' && /tabla 2\.3/.test(x.texto)));
  // Vivienda de 3 circuitos: sin luces piloto ni general obligatoria
  const casa = R.verificarTablero({ In: 25, nCirc: 3, domiciliario: true, difs: [] });
  assert.ok(casa.some((x) => x.ref === '6.2.14' && x.estado === 'info'));
  // 6.5.1 y 6.5.2
  assert.equal(R.verificarInstalacion([{ id: 'a', desde: '', nCirc: 4 }, { id: 'b', desde: '', nCirc: 3 }])[0].estado, 'no');
  assert.equal(R.verificarInstalacion([{ id: 'a', desde: '', nCirc: 4, L: 35 }])[0].estado, 'no');
  assert.equal(R.verificarInstalacion([{ id: 'a', desde: '', nCirc: 4, L: 20 }])[0].estado, 'ok');
  // Tabla 2.3: 400 A en barras pintadas
  assert.deepEqual(R.barraPara(400), { dim: '40x3', n: '1 barra', I: 460, pintada: true }); // la de menor sección que lleva 400 A
});

test('Nueva instalación: cada diferencial cumple el 6.2.6 y trae la revisión del RIC N°02', () => {
  const r = calcularInstalacion({
    tipo: 'vivienda', sistema: 'mono', largoAlimentador: 35, largoCircuito: 15, canalizacion: 'embutida',
    recintos: [{ tipo: 'living', area: 20 }, { tipo: 'cocina', area: 10 }, { tipo: 'dormitorio', area: 12 }, { tipo: 'dormitorio', area: 10 }, { tipo: 'bano', area: 4 }],
    equipos: [],
  });
  assert.ok(r.diferenciales.length > 0);
  for (const d of r.diferenciales) assert.equal(d.ok, true);
  assert.ok(r.ric02.some((x) => x.ref === '6.5.2' && x.estado === 'no')); // 35 m del medidor
  assert.ok(r.ric02.some((x) => x.ref === '6.2.6' && x.estado === 'ok'));
});

test('Árbol de tableros: diferencial compartido, In propuesta y aviso en el unilineal', () => {
  const d = structuredClone(T.EJEMPLO_ARBOL);
  d.nodos.find((n) => n.id === 'tg').In = 63;
  Object.assign(d.nodos.find((n) => n.id === 'c1'), { dif: 30, In: 16 });
  Object.assign(d.nodos.find((n) => n.id === 'c2'), { dif: 30, In: 16, difCon: true });
  const r = T.calcularArbol(d);
  assert.equal(r.res.c1.uni.difG, r.res.c2.uni.difG);
  assert.equal(r.res.c1.uni.difIn, 40);
  assert.equal(r.res.c1.uni.difOk, true);
  let svg = unilinealArbol(d, r, { escala: 1 });
  assert.match(svg, /peine/); assert.match(svg, /2×40 A/); assert.doesNotMatch(svg, /✗6\.2\.6/);
  // In escrita que no cumple: queda marcada
  d.nodos.find((n) => n.id === 'c1').difIn = 25;
  const r2 = T.calcularArbol(d);
  assert.equal(r2.res.c1.uni.difOk, false);
  svg = unilinealArbol(d, r2, { escala: 1 });
  assert.match(svg, /✗6\.2\.6/);
  assert.ok(r2.ric02.tg.some((x) => x.ref === '6.2.6' && x.estado === 'no'));
});

test('Memoria y paso a paso: diferenciales propuestos, revisión y unilineal', () => {
  const m = PS.ejemploLocal({});
  const r = calcularMemoria(m);
  const ps = PS.proteccionesTableros(m, r);
  const tda = ps.find((p) => p.id === 'tda');
  assert.ok(tda.difs.length >= 2);
  for (const g of tda.difs) assert.equal(g.ok, true);
  assert.ok(tda.difs.every((g) => g.nCirc <= 3));
  // Automático: 30 mA en todos los circuitos. Los trifásicos del T.D.F. llevan su propio tetrapolar (RIC N°05, 8.7.6.3)
  const tdf = ps.find((p) => p.id === 'tdf');
  const horno = tdf.circuitos.find((c) => /Horno/.test(c.nombre)).dif;
  assert.equal(horno.sens, 30); assert.equal(horno.polos, 4); assert.equal(horno.n, tdf.difs.find((g) => g.nCirc === 1 && g.polos === 4).n);
  assert.equal(tdf.circuitos.find((c) => /Vitrinas/.test(c.nombre)).dif.sens, 30);
  assert.ok(Array.isArray(PS.ric02Instalacion(r)));
  const u = PS.unilinealDesdeMemoria(m, r, ps);
  const svg = unilinealArbol(u.d, u.r, { escala: 1 });
  assert.match(svg, /30 mA/); assert.match(svg, /peine/); assert.match(svg, /≤10 A/);
  // Un diferencial escrito chico (25 A, con 30 A de automáticos abajo y general de 63 A) queda en rojo
  m.tableros.find((t) => t.id === 'tda').Id = '63';
  m.tableros.find((t) => t.id === 'tda').circuitos[0].difIn = '25';
  const r2 = calcularMemoria(m);
  const ps2 = PS.proteccionesTableros(m, r2);
  assert.equal(ps2.find((p) => p.id === 'tda').difs[0].ok, false);
  const u2 = PS.unilinealDesdeMemoria(m, r2, ps2);
  assert.match(unilinealArbol(u2.d, u2.r, { escala: 1 }), /✗6\.2\.6/);
});

test('Un circuito sin diferencial queda marcado con el punto que lo exige (RIC N°05, 07 y 10)', () => {
  const rev = (circuitos, x = {}) => R.verificarTablero({ nombre: 'T', In: 63, tri: true, nCirc: circuitos.length, circuitos, difs: [], ...x }).filter((i) => i.estado === 'no');
  const uno = (nombre, o = {}, x = {}) => rev([{ nombre, tri: false, n: 1, sens: null, ...o }], x)[0];
  assert.equal(uno('Alumbrado').ref, 'RIC N°10, 5.1.3.5');
  assert.equal(uno('Enchufes', {}, { domiciliario: true, nCirc: 4 }).ref, 'RIC N°10, 5.2 c)');
  assert.equal(uno('Motor compresor', { tri: true }).ref, 'RIC N°07, 5.6.2.9');
  assert.equal(uno('Aire acondicionado').ref, 'RIC N°07, 7.4.5');
  assert.equal(uno('Horno', { tri: true }).ref, 'RIC N°05, 8.7.6.3');
  assert.equal(uno('Horno', { tri: true }, { esquema: 'TT' }).ref, 'RIC N°05, 8.7.7.4');
  assert.equal(uno('Cámara de frío', { tri: true }).ref, 'RIC N°07, 5.6.2.9'); // lleva motor
  assert.equal(uno('Cámaras CCTV').ref, 'RIC N°05, 8.7.6.3'); // cámaras de video: no llevan motor
  // 300 mA en un circuito: sobre el máximo de 30 mA
  assert.match(uno('Enchufes', { sens: 300 }).texto, /300 mA.*máximo es 30 mA/);
  // Con 30 mA cumple; sin el dato no se dice nada; en IT no se revisa
  assert.equal(rev([{ nombre: 'Alumbrado', n: 1, sens: 30 }]).length, 0);
  assert.equal(rev([{ nombre: 'Alumbrado', n: 1 }]).length, 0);
  assert.equal(rev([{ nombre: 'Alumbrado', n: 1, sens: null }], { esquema: 'IT' }).length, 0);
});

test('Sobre 125 A no hay diferencial normal: relé diferencial con toroide para ese circuito', () => {
  const [g] = R.agruparDiferenciales([{ key: 0, In: 160, n: 1, tri: true, sens: 30, grupo: '' }], { InArriba: 400 });
  assert.equal(g.rele, true); assert.equal(g.In, 160); assert.equal(g.ok, true); assert.equal(g.polos, 4);
  const v = R.verificarTablero({ nombre: 'T', In: 400, tri: true, nCirc: 1, circuitos: [{ nombre: 'Motor', tri: true, n: 1, sens: 30 }], difs: [g] });
  assert.ok(v.some((x) => /relé diferencial de 30 mA con toroide/.test(x.texto)));
  assert.ok(!v.some((x) => x.estado === 'no'));
  // Hasta 125 A, el normal
  assert.equal(R.agruparDiferenciales([{ key: 0, In: 125, n: 1, tri: true, sens: 30, grupo: '' }], { InArriba: 400 })[0].rele, false);
});
