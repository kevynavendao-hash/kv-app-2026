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

test('armador: orden a mano y riel nuevo; la general y las luces piloto siguen primero', () => {
  const a = A.armar(vivienda(), { orden: ['d:d2', 'senal', 'd:d1'], nueva: { 'd:d1': true } });
  // los diferenciales van juntos en un peine antes de sus automáticos; el orden a mano manda entre los grupos
  assert.deepEqual(a.bloques.map((b) => b.id), ['gen', 'senal', 'difs:gen', 'd:d2', 'd:d1']);
  assert.equal(a.bloques.find((b) => b.id === 'd:d1').fila, 1);
  assert.ok(a.filas >= 2);
  // el número de cada circuito no cambia al moverlo
  assert.deepEqual(a.circuitos.map((c) => c.nombre), ['Iluminación', 'Enchufes (1/2)', 'Enchufes (2/2)', 'Cocina']);
  // cada diferencial con sus automáticos en grupos: la general alimenta dos diferenciales separados → repartidor
  const g = A.armar(vivienda(), { disposicion: 'grupos', orden: ['d:d2', 'd:d1'], nueva: { 'd:d1': true } });
  assert.deepEqual(g.bloques.map((b) => b.id), ['gen', 'senal', 'd:d2', 'd:d1']);
  assert.equal(g.repartidores, 1);
  assert.ok(devs(g).some((d) => d.rol === 'repartidor' && d.bloque === 'gen'));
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

// ---------- Revisión con la norma ----------
const local = () => ({
  id: 'tf', nombre: 'TDF', tri: true, In: 63, tipoGeneral: 'mcb', curva: 'C', pilotos: true, instrumentos: false, S: 16, icuMin: 6,
  salidas: [
    { key: 'i', nombre: 'Iluminación', In: 10, curva: 'B', cant: 3, kW: 1.5, dif: dif('x1') },
    { key: 'e', nombre: 'Enchufes', In: 16, curva: 'C', cant: 3, kW: 3, dif: dif('x2') },
    { key: 'm', nombre: 'Motor bomba', In: 16, curva: 'D', cant: 1, kW: 4, tri: true, dif: null },
    { key: 'k', nombre: 'Compresor', In: 20, curva: 'D', cant: 1, kW: 5, tri: true, dif: null },
    { key: 'h', nombre: 'Horno', In: 25, curva: 'C', cant: 1, kW: 6, tri: true, dif: null },
    { key: 'a', nombre: 'Amasadora', In: 16, curva: 'D', cant: 1, kW: 3, tri: true, dif: null },
  ],
});

test('norma 6.6.3: servicios en secciones, cada una en su riel con su general omnipolar y su 25 % de reserva', () => {
  const a = A.armar(local());
  assert.equal(a.seccionesAplica, true); assert.equal(a.secciones, true);
  assert.deepEqual(a.conSeccion, ['fuerza', 'alumbrado']);
  const secs = devs(a).filter((d) => d.rol === 'seccion');
  assert.equal(secs.length, 2);
  assert.ok(secs.every((d) => d.polos === 4 && d.cond.join() === 'L1,L2,L3,N' && d.fuente === 'gen'));
  // cada sección empieza en un riel nuevo, con su general primero
  for (const s of ['fuerza', 'alumbrado']) {
    const b = a.bloques.filter((x) => x.grupo === s);
    assert.equal(b[0].id, `sec:${s}`);
    assert.equal(a.gruposRiel[b[0].fila], s);
    assert.ok(b.every((x) => x.id === b[0].id || x.fuente === `sec:${s}`));
  }
  assert.deepEqual(a.reservas.map((r) => r.grupo).sort(), ['alumbrado', 'fuerza']);
  assert.ok(a.reservas.every((r) => r.ok && r.libre >= 0.25 * r.usado));
  assert.equal(a.avisos.find((x) => x.ref === '6.6.3').estado, 'ok');
  // corriente de la general de una sección escrita a mano
  const b = A.armar(local(), { inSeccion: { fuerza: 40 } });
  assert.equal(devs(b).find((d) => d.rol === 'seccion' && d.servicio === 'fuerza').In, 40);
  // sin secciones: la verificación lo marca
  const c = A.armar(local(), { secciones: 'no' });
  assert.equal(devs(c).filter((d) => d.rol === 'seccion').length, 0);
  assert.equal(c.avisos.find((x) => x.ref === '6.6.3').estado, 'no');
  // todo en una sola sección (la única luz va en un diferencial de fuerza): la general del tablero es la de la sección
  const t = local(); t.salidas = t.salidas.filter((x) => x.key !== 'e'); t.salidas[0].cant = 1; t.salidas[0].dif = null;
  t.salidas.push({ key: 'l', nombre: 'Luz bodega', In: 10, curva: 'B', cant: 1, kW: 0.2, dif: dif('x3') }, { key: 'p', nombre: 'Torno', In: 16, curva: 'D', cant: 1, kW: 2, dif: dif('x3') });
  t.salidas = t.salidas.filter((x) => x.key !== 'i');
  const u = A.armar(t);
  assert.equal(devs(u).filter((d) => d.rol === 'seccion').length, 0);
  assert.equal(u.avisos.find((x) => x.ref === '6.6.3').estado, 'ok');
});

test('norma 6.2.4: peine solo entre equipos contiguos, del mismo riel y con los mismos polos', () => {
  const d = (fila, x, cond, mod = cond.length) => ({ fila, x, mod, cond });
  const runs = A.tramosPeine([d(0, 0, ['L', 'N']), d(0, 2, ['L', 'N']), d(0, 5, ['L', 'N']), d(0, 7, ['L']), d(1, 0, ['L'])]);
  assert.deepEqual(runs.map((r) => r.length), [2, 1, 1, 1]); // hueco, otros polos y otro riel cortan el peine
  // En cada tablero armado, todo lo que alimenta una protección queda con cable (TM → diferencial), un solo peine o repartidor
  for (const t of [vivienda(), local()]) {
    for (const disposicion of ['grupos', 'peine']) {
      const a = A.armar(t, { disposicion });
      const ds = a.rieles.flatMap((f, i) => f.map((x) => ({ ...x, fila: i })));
      for (const f of [...new Set(ds.map((x) => x.fuente).filter(Boolean))]) {
        const cargas = ds.filter((x) => x.fuente === f);
        const rs = A.tramosPeine(cargas);
        const rep = ds.some((x) => x.rol === 'repartidor' && x.bloque === f);
        const cable = cargas.length === 1 && (f.startsWith('dif:') || cargas[0].rol === 'dif');
        assert.ok(rep || cable || rs.length === 1, `${t.id} ${disposicion} ${f}: ${rs.length} tramos`);
      }
    }
  }
});

test('norma: la disposición automática evita el repartidor cuando un peine alcanza', () => {
  const a = A.armar(vivienda());
  assert.equal(a.disposicion, 'peine'); assert.equal(a.repartidores, 0);
  assert.match(a.avisos.find((x) => x.ref === '6.2.4.1').texto, /peine/);
  const g = A.armar(vivienda(), { disposicion: 'grupos' });
  assert.equal(g.repartidores, 1);
  assert.ok(g.avisos.some((x) => x.ref === '6.2.3' && /Repartidor/.test(x.texto))); // barra con barrera
});

test('norma: automático sin diferencial en tablero monofásico lleva fase y neutro', () => {
  const t = vivienda();
  t.salidas.push({ key: 't', nombre: 'Termo', In: 16, curva: 'C', cant: 1, kW: 2, dif: null });
  const a = A.armar(t);
  const termo = devs(a).find((x) => x.rol === 'circuito' && x.n === 5);
  assert.equal(termo.polos, 2); assert.deepEqual(termo.cond, ['L', 'N']);
});

test('norma: barra de neutro solo para pilotos e instrumentos; neutros de diferenciales separados', () => {
  const a = A.armar(vivienda());
  assert.equal(a.barraN, true);
  assert.ok(a.avisos.some((x) => x.ref === 'Neutros'));
  const sin = A.armar({ ...vivienda(), pilotos: false });
  assert.equal(sin.barraN, false);
  assert.ok(!A.materiales(sin).some((x) => /Barra de neutro/.test(x.desc)));
  assert.equal(sin.avisos.find((x) => x.ref === '6.2.14').estado, 'info');
});

test('norma 6.2.2, 6.2.15 y 6.1.22: cableado interno, poder de corte y altura de montaje', () => {
  assert.equal(A.seccionInterna(10), 1.5);
  assert.equal(A.seccionInterna(16), 2.5);
  assert.equal(A.seccionInterna(25), 6);
  assert.equal(A.seccionInterna(0), null);
  const a = A.armar(local());
  assert.ok(a.cables.some((c) => c.In === 63 && c.txt === `${A.seccionInterna(63)} mm²`));
  assert.match(a.avisos.find((x) => x.ref === '6.2.14 y 6.2.15').texto, /6 kA/);
  assert.ok(A.materiales(a).filter((x) => /^Interruptor/.test(x.desc)).every((x) => /poder de corte ≥ 6 kA/.test(x.desc)));
  assert.equal(a.avisos.find((x) => x.ref === '6.1.22').estado, 'exige');
  const alto = A.armar(local(), { filas: 10 });
  assert.equal(alto.avisos.find((x) => x.ref === '6.1.22').estado, 'no');
  assert.equal(A.armar({ ...vivienda(), S: 35 }).avisos.find((x) => x.ref === 'RIC N°04 5.33').estado, 'exige');
});

// ---------- Nueva instalación ----------
import { paramsDesdeEstado, EJEMPLOS_INSTALACION } from '../asistente.js';
import { calcularInstalacion } from '../instalacion.js';
import { materialesDesdeInstalacion } from '../cotizacion.js';
import { conTableroDeInstalacion } from '../cotizaciones.js';
import { unilinealInstalacion } from '../armador-ui.js';

const inst = (k) => { const s = structuredClone(EJEMPLOS_INSTALACION[k].datos); const p = paramsDesdeEstado(s); return { s, p, r: calcularInstalacion(p) }; };

test('Nueva instalación: el tablero armado usa sus circuitos, diferenciales, general y fases', () => {
  for (const k of ['casa', 'local', 'reunion']) {
    const { p, r } = inst(k);
    const ts = A.tablerosDesdeInstalacion(r, p);
    assert.equal(ts.length, 1);
    const a = A.armar(ts[0]);
    assert.equal(a.circuitos.length, r.circuitos.length);
    assert.equal(devs(a).find((d) => d.rol === 'general').In, r.InGeneral);
    assert.equal(devs(a).filter((d) => d.rol === 'dif').length, r.diferenciales.length);
    assert.equal(devs(a).some((d) => d.rol === 'piloto'), !(p.tipo === 'vivienda' && r.circuitos.length <= 3));
    // cada circuito en la misma fase que en su unilineal
    if (p.sistema === 'tri') r.circuitos.forEach((c, j) => { if (c.fase && !c.trifasico) assert.equal(a.circuitos[j].fases[0], c.fase); });
    assert.ok(a.reservaOk);
  }
  // la fase escrita a mano sigue mandando
  const { p, r } = inst('reunion');
  const t = A.tablerosDesdeInstalacion(r, p)[0];
  const a = A.armar(t, { fase: { 'd:inst-1': 'L3' } });
  assert.equal(a.bloques.find((b) => b.id === 'd:inst-1').fase, 'L3');
});

test('Nueva instalación: la cotización lleva el armado y el unilineal, sin repetir el tablero en materiales', () => {
  const { s, p, r } = inst('casa');
  const x = conTableroDeInstalacion(s, r, p);
  assert.equal(x.tableros.length, 1);
  assert.match(x.unilineal.svg, /^<svg/);
  assert.equal(x.unilineal.svg, unilinealInstalacion(r, p).svg);
  const desc = x.items.map((i) => i.desc);
  assert.equal(desc.filter((d) => /^Gabinete/.test(d)).length, 1); // solo el del armado
  assert.ok(!desc.some((d) => /^Interruptor termomagnético/.test(d))); // los automáticos vienen del armado
  assert.ok(desc.some((d) => /^Interruptor automático general 2P 40 A/.test(d)));
  assert.equal(x.items.filter((i) => i.tarifa === 'tablero_armado').length, 1); // una sola mano de obra del tablero
  const base = materialesDesdeInstalacion(r, p, undefined, null, { tablero: false }).items;
  assert.ok(!base.some((i) => /^Gabinete de tablero|^Protector diferencial|^Interruptor termomagnético/.test(i.desc)));
  // los ajustes del armado guardados en la instalación se usan
  s.armador = { inst: { porFila: 24 } };
  assert.equal(conTableroDeInstalacion(s, r, p).tableros[0].porFila, 24);
});

// ---------- Árbol de tableros: diferencial compartido y termomagnética antes del diferencial ----------
import { agruparDiferenciales } from '../ric02.js';
import { unilinealArbol } from '../unilineal-arbol.js';

test('Árbol: sumar un circuito nuevo al diferencial de otro, con su largo y sección', () => {
  const d = structuredClone(T.EJEMPLO_ARBOL);
  Object.assign(d.nodos.find((n) => n.id === 'c1'), { dif: 30, difIn: 25, In: 10 });
  d.nodos.push({ id: 'c9', padre: 'tg', nombre: 'Luces patio', tipo: 'circuito', fases: 'mono', L: 35, S: 2.5, material: 'cu', kW: 1, fp: 0.95, In: 16 });
  let r = T.calcularArbol(d);
  d.nodos = T.juntarConDiferencial(d.nodos, 'c9', r.res.c1.uni.difG, r.res);
  assert.deepEqual(T.hijos(d.nodos, 'tg').map((n) => n.id), ['c1', 'c9', 'c2', 'st1']);
  r = T.calcularArbol(d);
  assert.equal(r.res.c9.uni.difG, r.res.c1.uni.difG);
  assert.equal(r.res.c9.uni.difN, 2);
  // el circuito conserva su largo, sección y caída propios
  const c9 = d.nodos.find((n) => n.id === 'c9');
  assert.equal(c9.L, 35); assert.equal(c9.S, 2.5);
  assert.ok(r.res.c9.caida > 0 && r.res.c9.caida !== r.res.c1.caida);
  // 25 A con 10 A + 16 A abajo y sin general escrita no cumple el 6.2.6; con una termomagnética de 25 A antes, sí
  assert.equal(r.res.c9.uni.difOk, false);
  for (const n of d.nodos) if (['c1', 'c9'].includes(n.id)) n.difTM = 25;
  r = T.calcularArbol(d);
  assert.equal(r.res.c9.uni.difOk, true); assert.equal(r.res.c9.uni.difTM, 25);
  // en el armado: la termomagnética va antes del diferencial y llega a él por cable
  const a = A.armar(A.tablerosDesdeArbol(d, r)[0]);
  const ds = devs(a);
  const tm = ds.find((x) => x.rol === 'difTM'); const df = ds.find((x) => x.rol === 'dif');
  assert.equal(tm.In, 25); assert.equal(df.fuente, `tm:${df.grupoDif}`);
  assert.equal(ds.filter((x) => x.fuente === `dif:${df.grupoDif}`).length, 2);
  assert.equal(a.avisos.find((x) => x.ref === '6.2.6').estado, 'ok');
  assert.ok(A.materiales(a).some((m) => /^Interruptor automático 2P 25 A curva C \(antes del diferencial\)/.test(m.desc)));
  // en el unilineal: la termomagnética de 2×25 A sobre el diferencial y sin «…» en lo que falta escribir
  const svg = unilinealArbol(d, r);
  assert.match(svg, /2×25 A/);
  assert.match(svg, /\(sug\.\)/);
  assert.doesNotMatch(svg, /×… A/);
  // subir y bajar entre los del mismo tablero
  assert.deepEqual(T.hijos(T.moverNodo(d.nodos, 'c9', 1), 'tg').map((n) => n.id), ['c1', 'c2', 'c9', 'st1']);
  assert.deepEqual(T.hijos(T.moverNodo(d.nodos, 'c1', -1), 'tg').map((n) => n.id), ['c1', 'c9', 'c2', 'st1']);
});

test('Árbol: al sacar el primer circuito de un diferencial compartido, el siguiente queda con ese diferencial', () => {
  const d = { fuente: { tri: true, Ik: 10 }, nodos: [
    { id: 'tg', padre: null, tipo: 'tablero', nombre: 'TG', fases: 'tri', L: 10, S: 16 },
    { id: 'a', padre: 'tg', tipo: 'circuito', nombre: 'A', L: 10, S: 2.5, kW: 1, In: 10, dif: 30 },
    { id: 'b', padre: 'tg', tipo: 'circuito', nombre: 'B', L: 10, S: 2.5, kW: 1, In: 10, dif: 30, difCon: true },
    { id: 'c', padre: 'tg', tipo: 'circuito', nombre: 'C', L: 10, S: 2.5, kW: 1, In: 10, dif: 30 },
  ] };
  const r = T.calcularArbol(d);
  const n = T.juntarConDiferencial(d.nodos, 'a', r.res.c.uni.difG, r.res);
  assert.deepEqual(T.hijos(n, 'tg').map((x) => x.id), ['b', 'c', 'a']);
  const r2 = T.calcularArbol({ ...d, nodos: n });
  assert.equal(r2.res.a.uni.difG, r2.res.c.uni.difG);
  assert.notEqual(r2.res.b.uni.difG, r2.res.c.uni.difG);
  // la termomagnética antes del diferencial cuenta como la de aguas arriba (6.2.6)
  const g = agruparDiferenciales([{ key: 'x', In: 16, sens: 30, grupo: 'x', difTM: 20 }, { key: 'y', In: 16, sens: 30, grupo: 'x' }]);
  assert.equal(g[0].In, 25); assert.equal(g[0].tm, 20); assert.equal(g[0].ok, true);
});

test('repartidor opcional: se pide a mano aunque un peine alcance, con un cable a cada equipo', () => {
  const auto = A.armar(vivienda());
  assert.equal(auto.repartidores, 0);
  const a = A.armar(vivienda(), { repartidor: 'si' });
  const rep = devs(a).filter((x) => x.rol === 'repartidor');
  assert.equal(rep.length, 1); assert.equal(a.auto, false); assert.equal(a.peinesFuente, 0);
  assert.equal(rep[0].polos, 2); assert.deepEqual(rep[0].cond, ['L', 'N']); // monofásico: fase y neutro
  const nDif = devs(a).filter((x) => x.fuente === 'gen').length;
  assert.deepEqual(a.reps, [{ fuente: 'gen', usadas: nDif, min: Math.ceil(nDif * 1.25) }]);
  assert.ok(a.reservaOk); // el gabinete cuenta los módulos del repartidor
  assert.ok(a.avisos.some((x) => x.ref === '6.2.3' && /Repartidor/.test(x.texto)));
  assert.match(a.avisos.find((x) => x.ref === '6.2.4.1').texto, /repartidor.*Lo elegiste tú/);
  assert.ok(A.materiales(a).some((m) => /^Repartidor modular 2P .*con tapa, \d+ salidas/.test(m.desc)));
});

test('repartidor opcional: tetrapolar en trifásico, uno por cada general que reparte, y el dibujo no se sale del gabinete', () => {
  const t = { id: 't', nombre: 'Taller', tri: true, In: 63, tipoGeneral: 'mcb', curva: 'C', pilotos: true, instrumentos: false, salidas: [
    ...[1, 2, 3, 4, 5].map((i) => ({ key: `l${i}`, nombre: `Enchufes ${i}`, In: 16, curva: 'C', cant: 1, kW: 1, dif: dif(`e${i}`) })),
    ...[1, 2, 3, 4].map((i) => ({ key: `m${i}`, nombre: `Motor ${i}`, In: 16, curva: 'C', cant: 1, kW: 3, tri: true, dif: { ...dif(`m${i}`), polos: 4 } })),
  ] };
  const a = A.armar(t, { repartidor: 'si' });
  assert.deepEqual(a.reps.map((q) => q.fuente).sort(), ['gen', 'sec:alumbrado', 'sec:fuerza']);
  for (const d of devs(a).filter((x) => x.rol === 'repartidor')) assert.deepEqual(d.cond, ['L1', 'L2', 'L3', 'N']);
  const xs = [...A.svgArmado(a).matchAll(/<path d="([^"]+)" fill="none"/g)].flatMap((m) => [...m[1].matchAll(/[ML](-?[\d.]+) /g)].map((q) => Number(q[1])));
  assert.ok(Math.min(...xs) >= 4, `cable en x = ${Math.min(...xs)}`);
});
