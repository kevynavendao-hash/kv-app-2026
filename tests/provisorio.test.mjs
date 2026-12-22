import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularInstalacion, TIPOS_INSTALACION, provisorioDe, exigenciasProvisorio } from '../instalacion.js';
import { paramsDesdeEstado, EJEMPLOS_INSTALACION } from '../asistente.js';
import * as A from '../armador.js';
import { materialesDesdeInstalacion, TIPOS_TRABAJO, PLANTILLAS, tipoTrabajoDe, TRABAJO_PROVISORIO } from '../cotizacion.js';

const base = (tipo, extra = {}) => calcularInstalacion({
  tipo, sistema: 'mono', canalizaciones: ['vista', 'intemperie'], canalAlimentador: 'intemperie', largoAlimentador: 20, largoCircuito: 6,
  recintos: [{ tipo: 'cocina', area: 8, centros: 3, wCentro: 18, enchufes: 3 }],
  equipos: [{ nombre: 'Freidora', W: 2500, portatil: true }, { nombre: 'Refrigerador', W: 300, motor: true }, { nombre: 'Foco fijo', W: 1600 }],
  ...extra,
});
const dif = (c) => c.dif;

test('provisorios: carro, feria y evento siguen el RIC N°11 §17 y faena el §16, con demanda al 100 %', () => {
  for (const t of ['carro', 'feria', 'evento']) assert.equal(provisorioDe(t), 'feria');
  assert.equal(provisorioDe('faena'), 'faena');
  assert.equal(provisorioDe('vivienda'), null);
  for (const t of ['carro', 'feria', 'evento', 'faena']) assert.equal(TIPOS_INSTALACION[t].demanda, 'otro');
});

test('carro a la intemperie: 10 mA en enchufes y portátiles (RIC N°11 5.6.1), 30 mA tipo A en el resto (17.4.2.5)', () => {
  const r = base('carro');
  for (const c of r.circuitos) {
    const portatil = c.partes.some((x) => x.clase === 'ench' || x.portatil);
    assert.equal(dif(c).sens, portatil ? 10 : 30, c.tipo);
    assert.equal(dif(c).tipoDif, 'A');
  }
  assert.ok(r.circuitos.some((c) => dif(c).sens === 30)); // el foco fijo y la iluminación
  // Criterio: cada diferencial de 10 mA protege un solo circuito
  for (const d of r.diferenciales.filter((x) => x.sens === 10)) assert.equal(d.circuitos.length, 1);
});

test('ferias: las termomagnéticas cortan fase y neutro (RIC N°11, 17.4.2.4); en faenas no se exige', () => {
  assert.ok(base('feria').circuitos.every((c) => c.polos === 2));
  assert.ok(base('faena').circuitos.every((c) => c.polos === 1));
});

test('componente continua: tipo B; bajo techo todos con 30 mA', () => {
  assert.ok(base('feria', { cc: 'si' }).diferenciales.every((d) => d.tipoDif === 'B'));
  assert.ok(base('feria', { cc: 'nose' }).diferenciales.every((d) => d.tipoDif === 'A o B'));
  assert.ok(base('evento', { intemperie: false }).diferenciales.every((d) => d.sens === 30));
  // faenas: el §16 no fija el tipo, así que rige la regla general del RIC N°05, 7.8.3 (tipo A); 10 mA a la intemperie por el 5.6.1
  const f = base('faena');
  assert.ok(f.diferenciales.every((d) => d.tipoDif === 'A'));
  assert.ok(f.diferenciales.some((d) => d.sens === 10));
});

test('provisorios: cable multiconductor, sin ducto calculado y aviso si queda algo embutido', () => {
  const r = base('carro', { canalizaciones: ['embutido'] });
  assert.ok(r.circuitos.every((c) => /multiconductor/.test(c.conductor) && c.ducto == null));
  assert.match(r.alimentador.conductor, /multiconductor/);
  assert.ok(r.avisos.some((a) => /a la vista/.test(a) && /17\.4\.5\.1/.test(a)));
  assert.ok(r.materiales.conductores.some((x) => /17\.3\.2/.test(x.tipo)));
  assert.ok(r.materiales.canal.some((x) => x.titulo === 'Instalación provisoria' && x.items.some((i) => /432211544010/.test(i))));
});

test('exigencias del provisorio: cada texto cita su punto y lo de otra sección va como analogía', () => {
  for (const tipo of ['carro', 'feria', 'evento', 'faena']) {
    const x = base(tipo).provisorio;
    assert.ok(x && x.secciones.length >= 3);
    const textos = x.secciones.flatMap((s) => s.items);
    for (const t of textos.filter((y) => !/^(En la app|Criterio):/.test(y))) assert.match(t, /\d+\.\d+/, `sin punto citado: ${t}`);
    if (x.tipo === 'feria') {
      // puntos del §16 (faenas) en una feria: solo como analogía
      for (const t of textos.filter((y) => /\b16\.\d/.test(y))) assert.match(t, /Analogía:/, t);
      const todo = textos.join(' ');
      for (const p of ['17.3.1', '17.3.2', '17.4.1.4', '17.4.1.5', '17.4.1.7', '17.4.2.3', '17.4.2.4', '17.4.2.5', '17.4.5.8', '5.6.1']) assert.ok(todo.includes(p), p);
    } else {
      for (const t of textos.filter((y) => /\b17\.\d/.test(y))) assert.match(t, /Analogía:/, t);
      const todo = textos.join(' ');
      for (const p of ['16.3.5', '16.4.2.4', '16.4.3.4', '16.4.3.5', '16.4.3.7', '16.4.4.3']) assert.ok(todo.includes(p), p);
    }
    assert.ok(x.te1.some((t) => /Suministro provisorio: SÍ/.test(t)));
  }
  assert.ok(base('carro').provisorio.secciones.some((s) => s.titulo === 'Gas y calor' && s.items.some((i) => /5\.47/.test(i))));
  assert.equal(exigenciasProvisorio({ tipo: 'vivienda' }), null);
  assert.equal(base('comercio').provisorio, null);
});

test('ejemplo food truck: tablero armado con automáticos de 2 polos y diferenciales con su tipo', () => {
  const s = structuredClone(EJEMPLOS_INSTALACION.carro.datos);
  const p = paramsDesdeEstado(s);
  const r = calcularInstalacion(p);
  const [t] = A.tablerosDesdeInstalacion(r, p);
  assert.equal(t.cortaNeutro, true);
  const a = A.armar(t);
  const circ = a.rieles.flat().filter((d) => d.rol === 'circuito');
  assert.equal(circ.length, r.circuitos.length);
  assert.ok(circ.every((d) => d.polos === 2));
  const mats = A.materiales(a).map((m) => m.desc);
  assert.ok(mats.some((d) => /10 mA tipo A/.test(d)));
  assert.ok(mats.some((d) => /a prueba de lluvia/.test(d)));
});

test('cotización: tipo de trabajo y plantillas de suministro provisorio', () => {
  assert.ok(TIPOS_TRABAJO.includes(TRABAJO_PROVISORIO));
  assert.match(TRABAJO_PROVISORIO, /provisorio/i);
  assert.equal(tipoTrabajoDe({ tipo: 'carro' }), TRABAJO_PROVISORIO);
  assert.equal(tipoTrabajoDe({ tipo: 'vivienda' }), TIPOS_TRABAJO[0]);
  for (const k of ['provisorio', 'faena']) {
    assert.equal(PLANTILLAS[k].tipoTrabajo, TRABAJO_PROVISORIO);
    assert.ok(PLANTILLAS[k].items.some((i) => /10 mA/.test(i.desc)));
  }
  assert.ok(PLANTILLAS.provisorio.items.some((i) => /IP45/.test(i.desc) && /17\.4\.5\.8/.test(i.desc)));
  assert.ok(PLANTILLAS.provisorio.items.some((i) => /20 Ω/.test(i.desc)));
  const p = paramsDesdeEstado(structuredClone(EJEMPLOS_INSTALACION.carro.datos));
  const r = calcularInstalacion(p);
  const desc = materialesDesdeInstalacion(r, p).items.map((i) => i.desc);
  assert.ok(desc.some((d) => /Protector diferencial 2P \d+ A 10 mA tipo A/.test(d)));
  assert.ok(desc.some((d) => /Interruptor termomagnético 2P/.test(d)));
  assert.ok(desc.some((d) => /H07RN-F.*3×2,5 mm²/.test(d)));
  assert.ok(desc.some((d) => /Parada de emergencia/.test(d)));
  assert.ok(!desc.some((d) => /^Tubería Ø/.test(d)));
});

test('memoria de cálculo: toma los 10 mA, el tipo A/B y los grupos de Nueva instalación', async () => {
  const M = await import('../memoria.js');
  const PS = await import('../pasos.js');
  const { unilinealArbol } = await import('../unilineal-arbol.js');
  const p = paramsDesdeEstado(structuredClone(EJEMPLOS_INSTALACION.carro.datos));
  const r = calcularInstalacion(p);
  const m = M.memoriaDesdeInstalacion(p, r, null, { tipo: r.tipoInfo.nombre });
  assert.equal(m.tipoInstalacion, 'carro');
  const res = M.calcularMemoria(m);
  const [t] = PS.proteccionesTableros(m, res);
  // mismos diferenciales que en Nueva instalación: sensibilidad, tipo y cantidad de circuitos
  const esperado = r.diferenciales.map((d) => [d.sens, d.tipoDif, d.circuitos.length]);
  assert.deepEqual(t.difs.map((g) => [g.sens, g.tipoDif, g.nCirc]), esperado);
  assert.ok(t.difs.some((g) => g.sens === 10));
  // el armado del tablero de la memoria corta fase y neutro y lleva el tipo
  const [ta] = A.tablerosDesdeMemoria(m, res, PS.proteccionesTableros(m, res));
  assert.equal(ta.cortaNeutro, true);
  const mats = A.materiales(A.armar(ta)).map((x) => x.desc);
  assert.ok(mats.some((d) => /10 mA tipo A/.test(d)));
  // y el unilineal de la memoria muestra el tipo
  const u = PS.unilinealDesdeMemoria(m, res, PS.proteccionesTableros(m, res));
  assert.match(unilinealArbol(u.d, u.r), /10 mA/);
  // desde la 1.66.0 pasa igual en las demás instalaciones: la memoria y el tablero de ejemplo muestran los mismos diferenciales
  for (const k of ['casa', 'local', 'reunion']) {
    const pv = paramsDesdeEstado(structuredClone(EJEMPLOS_INSTALACION[k].datos));
    const rv = calcularInstalacion(pv);
    const mv = M.memoriaDesdeInstalacion(pv, rv, null, {});
    const [tv] = PS.proteccionesTableros(mv, M.calcularMemoria(mv));
    assert.deepEqual(tv.difs.map((g) => [g.In, g.sens, g.tipoDif, g.nCirc]), rv.diferenciales.map((d) => [d.In, d.sens, d.tipoDif, d.circuitos.length]), k);
  }
});
