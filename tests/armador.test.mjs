import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../armador.js';
import { itemsCotizacion } from '../armador-ui.js';
import * as PS from '../pasos.js';
import * as M from '../memoria.js';
import * as T from '../tableros.js';

const dif = (key, In = 25, sens = 30) => ({ key, nombre: key.slice(-1), In, sens, polos: 2 });
const vivienda = () => ({
  id: 'td', nombre: 'Tablero vivienda', tri: false, In: 32, tipoGeneral: 'mcb', curva: 'C', pilotos: true, instrumentos: false,
  salidas: [
    { key: 'a', nombre: 'Iluminación', In: 10, curva: 'B', cant: 1, kW: 1, dif: dif('d1') },
    { key: 'b', nombre: 'Enchufes', In: 16, curva: 'C', cant: 2, kW: 2, dif: dif('d1') },
    { key: 'c', nombre: 'Cocina', In: 16, curva: 'C', cant: 1, kW: 2, dif: dif('d2') },
  ],
});
const devs = (a) => a.rieles.flat();

test('armador: vivienda monofásica con general 2P, diferenciales 2P y automáticos de 1 polo', () => {
  const a = A.armar(vivienda());
  const d = devs(a);
  assert.equal(d[0].rol, 'general'); assert.equal(d[0].polos, 2); assert.deepEqual(d[0].cond, ['L', 'N']);
  assert.equal(d.filter((x) => x.rol === 'dif').length, 2);
  const c = d.filter((x) => x.rol === 'circuito');
  assert.equal(c.length, 4); // los 2 de enchufes cuentan por separado
  assert.deepEqual(c.map((x) => x.n), [1, 2, 3, 4]);
  assert.ok(c.every((x) => x.polos === 1 && x.mod === 1 && x.cond[0] === 'L'));
  // general 2 + pilotos (C10 + luz) 2 + dif 2 + 3 automáticos + dif 2 + 1 automático = 12 módulos
  assert.equal(a.usado, 12);
  assert.ok(a.reservaOk && a.capacidad >= 1.25 * a.usado);
  assert.equal(a.porFila, 18); assert.equal(a.filas, 1);
  assert.equal(a.faseMono, 'L3'); // rojo por omisión
  assert.equal(a.regletas, false); assert.equal(a.bandejas, false);
  assert.equal(a.circuitos[0].dif.In, 25);
});

test('armador: automáticos de 2 polos y color de la fase elegidos a mano', () => {
  const a = A.armar(vivienda(), { polosMono: 2, faseMono: 'L1' });
  const c = devs(a).filter((x) => x.rol === 'circuito');
  assert.ok(c.every((x) => x.polos === 2 && x.mod === 2 && x.cond.join() === 'L,N'));
  assert.equal(a.usado, 16);
  assert.equal(a.faseMono, 'L1');
  assert.equal(a.auto, false);
  assert.match(A.svgArmado(a), new RegExp(A.COLORES.L1));
});

test('armador: reserva del 25 % (RIC N°02, 6.1.16.3)', () => {
  // 12 módulos ocupados en 1 riel de 12: no queda reserva
  const a = A.armar(vivienda(), { porFila: 12, filas: 1 });
  assert.equal(a.reservaOk, false);
  assert.equal(a.avisos.find((x) => x.ref === '6.1.16.3').estado, 'no');
  // en automático elige un gabinete que la deja
  const b = A.armar(vivienda());
  assert.equal(b.avisos.find((x) => x.ref === '6.1.16.3').estado, 'ok');
});

test('armador: orden a mano y riel nuevo; la general sigue primero', () => {
  const a = A.armar(vivienda(), { orden: ['d:d2', 'senal', 'd:d1'], nueva: { 'd:d1': true } });
  assert.deepEqual(a.bloques.map((b) => b.id), ['gen', 'd:d2', 'senal', 'd:d1']);
  assert.equal(a.bloques.find((b) => b.id === 'd:d1').fila, 1);
  assert.ok(a.filas >= 2);
  // el número de cada circuito no cambia al moverlo
  assert.deepEqual(a.circuitos.map((c) => c.nombre), ['Iluminación', 'Enchufes (1/2)', 'Enchufes (2/2)', 'Cocina']);
});

test('armador: tablero trifásico reparte las fases y respeta la fase escrita', () => {
  const t = { id: 't', nombre: 'TDA', tri: true, In: 40, tipoGeneral: 'mcb', curva: 'C', pilotos: true, instrumentos: false, salidas: [
    { key: 'a', nombre: 'A', In: 16, cant: 1, kW: 3, dif: dif('g1') },
    { key: 'b', nombre: 'B', In: 16, cant: 1, kW: 2, dif: dif('g2') },
    { key: 'c', nombre: 'C', In: 16, cant: 1, kW: 1, dif: dif('g3') },
    { key: 'm', nombre: 'Motor', In: 20, curva: 'D', cant: 1, kW: 6, tri: true, dif: null },
  ] };
  const a = A.armar(t);
  const fases = a.bloques.filter((b) => b.fase).map((b) => b.fase);
  assert.equal(new Set(fases).size, 3); // tres grupos, uno por fase
  assert.equal(a.fasesKW.L1 + a.fasesKW.L2 + a.fasesKW.L3, 12);
  const motor = devs(a).find((x) => x.rol === 'circuito' && x.polos === 3);
  assert.deepEqual(motor.cond, ['L1', 'L2', 'L3']);
  assert.equal(devs(a).find((x) => x.rol === 'general').polos, 4);
  assert.equal(devs(a).filter((x) => x.rol === 'piloto').length, 3);
  const b = A.armar(t, { fase: { 'd:g1': 'L2', 'd:g2': 'L2' } });
  assert.equal(b.bloques.find((x) => x.id === 'd:g1').fase, 'L2');
  assert.equal(b.bloques.find((x) => x.id === 'd:g2').fase, 'L2');
  assert.ok(b.fasesKW.L2 >= 5);
});

test('armador: regletas y bandejas desde 8 circuitos (6.2.12 y 6.1.16.1); C120 ocupa 1,5 módulos por polo', () => {
  const t = vivienda();
  t.salidas[1].cant = 6; // 9 circuitos
  const a = A.armar(t);
  assert.equal(a.regletas, true); assert.equal(a.bandejas, true);
  assert.ok(a.avisos.some((x) => x.ref === '6.2.12' && x.estado === 'exige'));
  assert.ok(a.avisos.some((x) => x.ref === 'RIC N°10 5.1.3.7' && x.estado === 'no')); // 7 circuitos en el diferencial 1
  const g = A.armar({ ...vivienda(), tri: true, In: 100, familiaG: 'C120' });
  assert.equal(devs(g).find((x) => x.rol === 'general').mod, 6);
});

test('armador: tableros de la memoria del proyecto (ejemplo del local comercial)', () => {
  const tt = M.ejemploTaller().tierra;
  const m = PS.ejemploLocal({ med: tt.med, capas: tt.capas, rpt: tt.rpt, rptC: tt.rptC, rptD: '8.5' });
  const r = M.calcularMemoria(m);
  const prot = PS.proteccionesTableros(m, r);
  const ts = A.tablerosDesdeMemoria(m, r, prot);
  assert.equal(ts.length, r.tab.tableros.length);
  for (const t of ts) {
    const tab = r.tab.tableros.find((x) => x.id === t.id);
    const a = A.armar(t);
    // un automático por cada circuito (con su cantidad) y uno por cada subtablero
    assert.equal(a.circuitos.length, tab.circ.reduce((s, c) => s + (c.cant || 1), 0));
    assert.equal(devs(a).filter((x) => x.rol === 'sub').length, r.tab.tableros.filter((x) => x.desde === t.id).length);
    // la general es la del alimentador del paso 3 y los diferenciales los del paso 6
    assert.equal(devs(a).find((x) => x.rol === 'general').In, tab.alim.Id);
    const p = prot.find((x) => x.id === t.id);
    assert.equal(devs(a).filter((x) => x.rol === 'dif').length, p.difs.length);
    assert.ok(a.reservaOk);
    const svg = A.svgArmado(a);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  }
});

test('armador: árbol de tableros, materiales e ítems de la cotización', () => {
  const d = T.EJEMPLO_ARBOL; const r = T.calcularArbol(d);
  const ts = A.tablerosDesdeArbol(d, r);
  assert.deepEqual(ts.map((t) => t.id), ['tg', 'st1']);
  const tg = A.armar(ts[0]);
  assert.equal(devs(tg).filter((x) => x.rol === 'sub').length, 1);
  assert.equal(tg.circuitos.length, 2);
  const mat = A.materiales(A.armar(vivienda()));
  const cant = (re) => mat.filter((x) => re.test(x.desc)).reduce((s, x) => s + x.cant, 0);
  assert.equal(cant(/^Interruptor automático 1P 16 A curva C$/), 3);
  assert.equal(cant(/^Protector diferencial 2P 25 A 30 mA$/), 2);
  assert.equal(cant(/^Gabinete modular 1 × 18/), 1);
  assert.equal(cant(/^Peine/), 2); // general a diferenciales y diferencial 1 a sus 3 automáticos
  const items = itemsCotizacion([A.armar(vivienda())]);
  assert.ok(items.some((i) => i.grupo === 'mo' && i.tarifa === 'tablero_armado'));
  assert.ok(items.every((i) => i.origen === 'tablero'));
});
