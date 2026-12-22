// Pruebas de la auditoría de cálculos y reglamento (diciembre de 2026). Cada una cuida un error encontrado y corregido.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { calcularInstalacion, conductorPara, NOTA_TIPO_DIF, textoDuctoMedidor, TIPOS_INSTALACION } from '../instalacion.js';
import { exigenciasElectricas } from '../bess.js';
import { caidaTension, capacidadCorregida, ductoDesdeMedidor, RHO_CAIDA_CU, SECCIONES_MM2, X_CAIDA } from '../calc.js';
import { calcsBandejas } from '../calcs-bandejas.js';
import { calcsRespaldo } from '../calcs-respaldo.js';
import { calcsTerreno } from '../calcs-terreno.js';
import { neutroMinimoRIC } from '../calidad.js';
import { planDeclaracion } from '../declarar.js';
import * as CC from '../cortocircuito.js';
import * as FV from '../fv.js';
import { rMutua } from '../electrodos.js';
import { compensacion } from '../factor-potencia.js';
import { factorFt, metodoValido } from '../data.js';
import { grupoElectrogeno } from '../grupo-electrogeno.js';
import { recinto } from '../iluminacion.js';
import { FRANJA, limiteDeslumbramiento, viaEvacuacion } from '../iluminacion-emergencia.js';
import { TAREAS_SUGERIDAS } from '../mantenimiento.js';
import { calcularMemoria, factorExplosivo, memoriaDesdeInstalacion, tipoMemoria } from '../memoria.js';
import { contenidoExigido, llevaEmergencia, tipoDe } from '../memoria-ric.js';
import { evaluarAislamientoMotor, minimosIE } from '../motores.js';
import { calcularPartida } from '../partidas.js';
import * as PS from '../pasos.js';
import * as QH from '../que-hacer.js';
import { calcularArbol, EJEMPLO_ARBOL } from '../tableros.js';
import { limitesProteccion } from '../transformador.js';
import { ZONAS } from '../zonas.js';

test('Nueva instalación: la caída que se muestra del alimentador nunca pasa el límite elegido (RIC N°03, 5.1.3)', () => {
  let revisados = 0;
  for (const sistema of ['mono', 'tri']) {
    for (const canalAlimentador of ['embutido', 'subterraneo', 'vista']) {
      for (const L of [5, 20, 35, 50, 73, 90, 120, 160]) {
        for (const W of [800, 2500, 4000, 7000]) {
          const r = calcularInstalacion({ tipo: 'comercio', sistema, canalizaciones: ['embutido'], canalAlimentador, largoAlimentador: L, largoCircuito: 15, temp: 30,
            recintos: [{ tipo: 'local', area: 60, centros: 8, wCentro: 36 }], equipos: [{ nombre: 'A', W }, { nombre: 'B', W }] });
          const al = r.alimentador;
          if (!al?.S) continue;
          revisados++;
          assert.ok(al.caidaMm <= 3 + 1e-9, `${sistema} ${canalAlimentador} ${L} m ${W} W: ${al.Smm} mm² da ${al.caidaMm} %`);
          // La caída mostrada sale de la misma sección, con la resistividad a temperatura de servicio y la reactancia
          const pct = caidaTension({ sistema, V: sistema === 'tri' ? 380 : 220, I: r.InGeneral, L, S: al.Smm, fp: 1, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct;
          assert.ok(Math.abs(pct - al.caidaMm) < 1e-9);
          assert.ok(al.cap.Ic >= r.InGeneral - 1e-9);
        }
      }
    }
  }
  assert.ok(revisados > 100);
});

test('«Qué hacer»: la sección propuesta por caída cumple con la misma resistividad del resultado', () => {
  const lista = SECCIONES_MM2;
  for (const [V, I, L, S, sistema] of [[220, 32, 45, 6, 'mono'], [380, 63, 90, 16, 'tri'], [220, 16, 52, 2.5, 'mono'], [380, 125, 140, 50, 'tri']]) {
    const pct = caidaTension({ sistema, V, I, L, S, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct;
    assert.ok(pct > 3);
    const html = QH.qhCaida({ sistema, V, I, L, S, pct, pctMax: 3, lista });
    const sug = Number(html.match(/Sube la sección a ([\d.,]+) mm²/)[1].replace(',', '.'));
    assert.ok(caidaTension({ sistema, V, I, L, S: sug, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct <= 3 + 1e-9, `${sug} mm²`);
    // y es la primera que cumple
    const ant = lista[lista.indexOf(sug) - 1];
    assert.ok(caidaTension({ sistema, V, I, L, S: ant, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct > 3);
  }
});

// Falla a tierra al final de un tramo: la vuelta es por la tierra de protección (RIC N°05, 8.7.6.2), que en cobre es de
// 25 mm² entre 25 y 50 mm² de fase y la mitad sobre 50 (RIC N°06, anexo 6.7). Antes se contaba dos veces la fase.
test('Ik mínima: la vuelta de la falla usa la tierra de protección mínima, no otra fase', () => {
  const d = structuredClone(EJEMPLO_ARBOL);
  const st = d.nodos.find((n) => n.id === 'st1'); Object.assign(st, { L: 40, S: 50 });
  const r = calcularArbol(d);
  const U0 = 380 / Math.sqrt(3); const Zf = (1.05 * 380) / (Math.sqrt(3) * 10); // mΩ, 10 kA en el empalme
  const R = 2 * 22.5 * 25 / 16 + 22.5 * 40 * (1 / 50 + 1 / 25); const X = Zf + 2 * 0.08 * (25 + 40);
  assert.ok(Math.abs(r.res.st1.IkMin - (0.95 * U0) / Math.hypot(R, X)) < 1e-9);
  // Aluminio: la tierra de protección es igual a la fase (nota del anexo 6.7)
  st.material = 'al';
  const Ral = 2 * 22.5 * 25 / 16 + 2 * 36 * 40 / 50;
  assert.ok(Math.abs(calcularArbol(d).res.st1.IkMin - (0.95 * U0) / Math.hypot(Ral, X)) < 1e-9);
  // Cortocircuito en un punto: circuito de 70 mm² con tierra de 35 mm²
  const src = CC.fuente({ modo: 'empalme', tri: true, Ik: 10, U: 380 });
  const p = CC.cortocircuitoPunto({ src, alim: { L: 0, S: 16 }, circ: { L: 60, S: 70 }, curva: 'C', In: 125 });
  assert.ok(Math.abs(p.IkMin - (0.95 * U0) / Math.hypot(22.5 * 60 * (1 / 70 + 1 / 35), Zf + 2 * 0.08 * 60)) < 1e-9);
  const lim = CC.cortocircuitoPunto({ src, alim: { L: 0, S: 16 }, circ: { L: p.LmaxCirc, S: 70 }, curva: 'C', In: 125 });
  assert.ok(Math.abs(lim.IkMin * 1000 - 1250) < 0.5, 'en el largo máximo dispara justo');
});

test('Memoria: el bucle de los alimentadores de más de 25 mm² baja la Ik mínima', () => {
  const m = PS.ejemploLocal({});
  const T = m.tableros.find((t) => t.id === 'tda'); T.Id = '125'; T.L = '60';
  const r = calcularMemoria(m);
  const t = r.tab.tableros.find((x) => x.id === 'tda'); const S = t.alim.S;
  assert.ok(S > 25);
  const z = PS.bucleTableros(r); const x = r.tab.datos.x ?? 0.08;
  assert.ok(Math.abs(z.tda.R - (z[t.desde].R + 22.5 * 60 * (1 / S + 1 / (S <= 50 ? 25 : { 70: 35, 95: 50 }[S])))) < 1e-9);
  assert.ok(Math.abs(z.tda.X - (z[t.desde].X + 2 * x * 60)) < 1e-9);
});

// Media tensión: fusible 1,5 · I1 o automático 3 · I1 (RIC N°13, 13.2); sin protección propia, tabla N°13.3 según Ucc
test('Transformador: límites de la protección del primario y del secundario', () => {
  const l = limitesProteccion({ I1: 10, I2: 200, ucc: 4 });
  assert.deepEqual([l.fusible, l.auto], [15, 30]);
  assert.deepEqual([l.alimentador.auto, l.alimentador.fusible, l.alimentador.sec], [60, 30, 500]);
  const m = limitesProteccion({ I1: 10, I2: 200, ucc: 8 });
  assert.deepEqual([m.alimentador.auto, m.alimentador.fusible], [40, 20]);
  assert.equal(limitesProteccion({ I1: 10, I2: 200 }).alimentador, null);
});

test('Motores: IE4 de 6 polos en potencias altas y aislación según la tensión', () => {
  assert.deepEqual([200, 250, 315, 500].map((PkW) => minimosIE({ PkW, polos: 6 })[3]), [96.3, 96.5, 96.6, 96.6]);
  // IEEE 43: 5 MΩ bajo 1 kV y 100 MΩ desde 1 kV. Antes 5 MΩ se aceptaban también en media tensión
  assert.equal(evaluarAislamientoMotor({ Vn: 380, R1: 6, T: 40 }).cumple, true);
  assert.equal(evaluarAislamientoMotor({ Vn: 6600, R1: 50, T: 40 }).cumple, false);
  assert.equal(evaluarAislamientoMotor({ Vn: 6600, R1: 150, T: 40 }).cumple, true);
});

test('Barras de tierra en paralelo: la resistencia mutua no salta al separarlas más que su largo', () => {
  const R = (s) => rMutua({ rho: 100, L: 3, s });
  let previo = Infinity;
  for (let s = 0.5; s <= 12; s += 0.05) { const x = R(s); assert.ok(x > 0 && x < previo, `s = ${s}`); previo = x; }
  assert.ok(Math.abs(R(2.999) - R(3.001)) < 0.01);
});

test('Alumbrado de emergencia: 0,5 lux fuera del eje (tabla 8.3) y deslumbramiento (tabla 8.4)', () => {
  for (const phi of [150, 300, 600]) for (const h of [2.2, 2.6, 3.4]) {
    const r = viaEvacuacion({ L: 24, h, phi });
    assert.ok(r.Efranja >= FRANJA.E - 1e-9, `${phi} lm a ${h} m`);
    assert.ok(r.Emin >= 1 - 1e-9 && r.uniformidad <= 40 + 1e-9);
  }
  assert.deepEqual([2.4, 2.5, 3.2, 4.6].map((h) => limiteDeslumbramiento({ h, zona: 'evacuacion' })), [500, 900, 1600, 5000]);
  assert.equal(limiteDeslumbramiento({ h: 2.4, zona: 'riesgo' }), 1000);
});

test('Grupo electrógeno: el combustible se inscribe desde 1.100 litros (DS 160/2008)', () => {
  const g = (autonomia) => grupoElectrogeno({ P: 100, fp: 0.9, consumo: 100, autonomia });
  assert.deepEqual([6, 10.9, 11].map((h) => [Math.round(g(h).litros), g(h).inscribe]), [[600, false], [1090, false], [1100, true]]);
});

test('Puesta a tierra: la falla no puede durar más de 0,5 s (RIC N°06, 8.8)', () => {
  const m = PS.ejemploLocal({});
  Object.assign(m.tierra, { electrodo: 'malla', A: '6', B: '6', he: '0.6', ret: '2', Sc: '', If: '1', t: '0.5' });
  assert.equal(calcularMemoria(m).ti.tExcede, false);
  m.tierra.t = '0.6';
  assert.equal(calcularMemoria(m).ti.tExcede, true);
});

test('Iluminación industrial: UGR del anexo 10.1 (2.13)', () => {
  assert.deepEqual(['ind-mecanizado', 'ind-soldadura'].map((id) => recinto(id).UGR), [22, 25]);
});

test('Calendario de mantenimiento: donde la norma no fija el plazo se dice que es criterio', () => {
  for (const [tarea, , ref] of TAREAS_SUGERIDAS) assert.match(ref, /Criterio:|1 año|cada 5 años|NFPA 70E, tabla/, tarea);
});

test('Factor de potencia: el límite es de la norma técnica de distribución, no del RIC N°03, y el banco no puede sobrecompensar', () => {
  const m = PS.ejemploLocal({});
  const fp = contenidoExigido(m, calcularMemoria(m)).items.find((x) => x.id === 'fp');
  assert.match(fp.ref, /Norma técnica de distribución.*art\. 3-10/);
  assert.doesNotMatch(fp.ref, /RIC/);
  assert.match(QH.qhFP({ fp: 0.85, Qc93: 5000, Qc: 6000 }), /art\. 3-10[\s\S]*DS 4T\/2026/);
  // 2 kW con cos φ 0,8 piden 1,5 kvar: el banco más chico (2,5) deja 0,89 capacitivo, bajo el 0,95 del art. 3-10
  const chico = compensacion({ P: 2, fp: 0.8 });
  assert.deepEqual([chico.banco, chico.capacitivo, chico.finalCumple], [2.5, true, false]);
  assert.ok(Math.abs(chico.fpFinal - 0.8944) < 1e-3 && chico.Qmax < 2.5);
  const taller = compensacion({ P: 50, fp: 0.8 });
  assert.deepEqual([taller.capacitivo, taller.finalCumple], [false, true]);
});

test('Bandejas: conductor de protección desnudo de 8,37 mm² o más y agrupamiento del punto de cada canalización (RIC N°04, 7.10 y 7.11)', () => {
  const [bandeja] = calcsBandejas({ fmt: (x) => String(x), ok: () => '', ref: (x) => x }).filter((c) => c.id === 'bandeja');
  const html = bandeja.calc({ ...bandeja.ejemplo, ancho: 200, alto: 100 });
  assert.match(html, /8,37 mm²/);
  assert.match(html, /7\.10\.27/);
});

test('Cordones de uso móvil: tabla 4.5 del RIC N°04, solo al aire y con el factor de temperatura de 70 °C', () => {
  const tabla = { 1.5: 18.5, 2.5: 25, 4: 34, 6: 43, 10: 60, 16: 80, 25: 101, 35: 126, 50: 153, 70: 196, 95: 238, 120: 276, 150: 319, 185: 364, 240: 430, 300: 497 };
  for (const [S, I] of Object.entries(tabla)) assert.equal(capacidadCorregida({ S: Number(S), tipo: 60, metodo: 'E', temp: 30, nConductores: 3 }).Ic, I, `${S} mm²`);
  assert.equal(capacidadCorregida({ S: 6, tipo: 60, metodo: 'B1', temp: 30, nConductores: 3 }), null);
  assert.equal(factorFt(45, 60, 'E'), factorFt(45, 70, 'E'));
  // Al cambiar el tipo de cable, el método queda en uno que esa tabla trae
  assert.deepEqual([metodoValido(70, 'D1'), metodoValido(60, 'B1'), metodoValido(90, 'D1')], ['B1', 'E', 'D1']);
});

test('Provisorios: el alimentador en cordón H07RN-F no se calcula con la columna de 90 °C', () => {
  const caso = (tipo, sistema, canalAlimentador, n) => ({ tipo, sistema, canalizaciones: ['vista'], canalAlimentador, largoAlimentador: 10, largoCircuito: 6, temp: 30,
    recintos: [{ tipo: 'local', area: 20, centros: 2, enchufes: 2 }], equipos: Array.from({ length: n }, (_, i) => ({ nombre: `Equipo ${i + 1}`, W: 2500 })) });
  for (const tipo of ['carro', 'feria', 'evento', 'faena']) for (const n of [1, 3, 6, 12, 24]) for (const sistema of ['mono', 'tri']) {
    const p = caso(tipo, sistema, 'intemperie', n);
    const r = calcularInstalacion(p); const al = r.alimentador;
    if (!al?.S) continue;
    assert.equal(al.tipoCable, 70);
    // En tubería (criterio) y al aire (tabla 4.5) el cordón cubre la protección general
    assert.ok(al.cap.Ic >= r.InGeneral && al.alAire.cap.Ic >= r.InGeneral, `${tipo} ${sistema} ${n}`);
    assert.ok(al.alAire.S <= al.Smm);
    // La memoria parte con el mismo cable
    const m = memoriaDesdeInstalacion(p, r);
    assert.deepEqual([m.tableros[0].tipo, m.tableros[0].metodo], ['70', al.metodo]);
    const a = calcularMemoria(m).tab.tableros[0].alim;
    assert.ok(a.Id === r.InGeneral && a.Iz >= a.Id - 1e-9);
  }
  const sub = calcularInstalacion(caso('feria', 'tri', 'subterraneo', 6)).alimentador;
  assert.match(sub.conductor, /multiconductor RV-K/);
  assert.deepEqual([sub.tipoCable, sub.metodo], [90, 'D1']);
});

test('Memoria: la capacidad Iz de los circuitos sale de su cable y no del alimentador', () => {
  const p = { tipo: 'vivienda', sistema: 'mono', canalizaciones: ['embutido'], canalAlimentador: 'subterraneo', largoAlimentador: 20, largoCircuito: 12, temp: 30,
    recintos: [{ tipo: 'living', area: 18 }, { tipo: 'cocina', area: 9 }], equipos: [{ nombre: 'Horno', W: 5000 }] };
  const r = calcularInstalacion(p);
  const m = memoriaDesdeInstalacion(p, r);
  const [t] = PS.proteccionesTableros(m, calcularMemoria(m));
  assert.deepEqual(t.cableC, { tipo: 70, metodo: 'A1', temp: 30, fEx: 1 });
  // Antes salía 33 A para 2,5 mm² (90 °C enterrado, como el alimentador) con conductores H07V-K embutidos, que soportan 18 A
  t.circuitos.forEach((c, i) => {
    const S = r.circuitos[i].S;
    assert.equal(c.Iz, capacidadCorregida({ S, tipo: 70, metodo: 'A1', temp: 30, nConductores: 2 }).Ic);
    assert.equal(c.sobrecargaOk, true);
  });
  // Un circuito de 32 A en 4 mm² de 70 °C no queda protegido, aunque el alimentador sea de 90 °C
  const j = m.tableros[0].circuitos.findIndex((c) => Number(c.S) >= 4);
  Object.assign(m.tableros[0].circuitos[j], { S: '4', In: '32' });
  assert.equal(PS.proteccionesTableros(m, calcularMemoria(m))[0].circuitos[j].sobrecargaOk, false);
  // Si no se eligió, 70 °C en ducto a la vista; y se puede cambiar por el que se instala
  assert.deepEqual(PS.cableCircuitos({ tipo: '90', metodo: 'E', temp: '40' }), { tipo: 70, metodo: 'B1', temp: 40 });
  assert.deepEqual(PS.cableCircuitos({ tipo: '90', metodo: 'D1', temp: '15', tipoC: '90', metodoC: 'E' }), { tipo: 90, metodo: 'E', temp: 30 });
});

test('De Nueva instalación a la memoria: mismo tipo, mismos automáticos y misma sección del alimentador', () => {
  const tipos = { vivienda: 'vivienda', comercio: 'comercio', oficina: 'comercio', reunion: 'reunion', salud: 'asistencial', hotel: 'hotel', bodega: 'bodega', industrial: 'industrial', carro: 'provisorio', feria: 'provisorio', evento: 'provisorio', faena: 'faena' };
  assert.deepEqual(Object.keys(tipos), Object.keys(TIPOS_INSTALACION));
  for (const [tipo, esperado] of Object.entries(tipos)) for (const sistema of ['mono', 'tri']) {
    const p = { tipo, sistema, canalizaciones: ['vista'], canalAlimentador: 'subterraneo', largoAlimentador: 40, largoCircuito: 15, temp: 30,
      recintos: [{ tipo: 'cocina', area: 12 }, { tipo: 'local', area: 40, centros: 6, enchufes: 6 }], equipos: [{ nombre: 'Horno', W: 1500 }, { nombre: 'Bomba', W: 1100, motor: true }] };
    const r = calcularInstalacion(p);
    const m = memoriaDesdeInstalacion(p, r);
    assert.equal(tipoDe(m), esperado); // hasta la 1.65.0 todos salvo los de reunión quedaban como «Vivienda unifamiliar»
    const res = calcularMemoria(m); const [t] = PS.proteccionesTableros(m, res);
    assert.deepEqual(t.circuitos.map((c) => [c.In, c.curva]), r.circuitos.map((c) => [c.In, c.curva]), `${tipo} ${sistema}`);
    assert.ok(res.tab.tableros[0].alim.S === r.alimentador.Smm, `${tipo} ${sistema}: ${res.tab.tableros[0].alim.S} y ${r.alimentador.Smm} mm²`);
    assert.equal(PS.tramoRaizFalta(m, res), null);
  }
  assert.equal(tipoMemoria('comercio', { edificio: true }), 'edificio');
  assert.equal(tipoMemoria('reunion', { edificio: true }), 'reunion');
  assert.equal(tipoMemoria('industrial', { explosivo: true }), 'explosivo');
  // RIC N°08, 6.1: hoteles, recintos asistenciales y locales como restaurantes o teatros llevan sistema de emergencia
  assert.deepEqual(['hotel', 'asistencial', 'reunion', 'comercio'].map((tipo) => llevaEmergencia({ tipo })), [true, true, true, false]);
});

test('Vivienda: aviso si el circuito de cocina, lavadero u horno queda bajo 16 A (RIC N°10, 5.2 d y e)', () => {
  const m = PS.ejemploLocal({}); m.tipo = 'vivienda'; m.tableros = [{ ...m.tableros[0], desde: '' }];
  const base = { cant: '1', centros: '1', W: '900', fp: '1', eta: '1', fases: '1', L: '10', S: '2.5', curva: 'C' };
  const avisos = (circuitos) => { m.tableros[0].circuitos = circuitos; return PS.estadoPasos(m, calcularMemoria(m)).find((p) => p.id === 'prot').avisos.filter((a) => /5\.2 d y e/.test(a)); };
  assert.equal(avisos([{ ...base, id: 'a', nombre: 'Enchufes cocina' }]).length, 1);
  assert.equal(avisos([{ ...base, id: 'a', nombre: 'Enchufes cocina', In: '16' }, { ...base, id: 'b', nombre: 'Iluminación cocina' }]).length, 0);
});

test('FV: ningún string pasa 1.000 V en frío, aunque el inversor o el controlador acepten más (RGR N°02, 5.7; ITG RIC N°9.1, 5.3)', () => {
  for (const panel of FV.MODELOS_PANEL) for (const Tmin of [5, -5, -15]) for (const kWhMes of [900, 1500, 2300]) {
    const r = FV.fvInstalacion({ kWhMes, ciudad: 'Santiago', sistema: 'tri', panel, Tmin, inversor: { Vmax: 1100, mpptMin: 180, mpptMax: 1000, ImaxMppt: 32, IscMppt: 40, nMppt: 2 } });
    assert.ok(r.cfg, r.error);
    assert.ok(r.invr.VocFrio <= 1000 && r.invr.ok.limite && r.prot.limiteOk, `${panel.nombre} ${Tmin} °C: ${r.invr.VocFrio} V`);
  }
  assert.ok(FV.fvAislada({ kWhMes: 1500, ciudad: 'Chillán', Psim: 5, Vbanco: 48, VmaxCtrl: 1500, Ldc: 10 }).VocFrio <= 1000);
  // 19 paneles: 1.022 V. El inversor de 1.100 V los acepta, la norma no
  const p = { Wp: 550, Voc: 49.6, Vmp: 41.9, Isc: 14, coefVoc: -0.28, coefP: -0.35, Tmin: -5, Ns: 19, Pac: 10, Vmax: 1100, mpptMin: 180, mpptMax: 1000, ImaxMppt: 20 };
  const v = FV.verificarInversor(p);
  assert.deepEqual([v.ok.vmax, v.ok.limite, v.cumple, v.NsMax], [true, false, false, 18]);
  assert.match(QH.qhInversor({ r: v, Ns: 19, Isc: 14, ImaxMppt: 20 }), /pasa los 1\.000 V que la RGR N°02 admite.*Pon 18 paneles por string/s);
  assert.equal(FV.proteccionesDC({ Isc: 14, Voc: 49.6, Ns: 19 }).limiteOk, false);
});

test('FV: capacidad del cable de CC canalizado según el RIC N°04 y con el factor por temperatura de la RGR N°02 (11.1 y 11.23)', () => {
  const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} y ${b}`);
  cerca(FV.capacidadCC(4), 37 * 0.71); cerca(FV.capacidadCC(4, { T: 40 }), 37 * 0.91); cerca(FV.capacidadCC(4, { T: 38 }), 37 * 0.91); cerca(FV.capacidadCC(16, { T: 70 }), 88 * 0.58);
  cerca(FV.capacidadCC(4, { canal: 'aire' }), 44); cerca(FV.capacidadCC(4, { canal: 'aire', T: 70 }), 44 * 0.92); // EN 50618, + y − juntos
  assert.equal(FV.capacidadCC(4, { T: 90 }), null);
  // Cada cable del proyecto lleva la corriente que le toca, a cualquier temperatura
  for (const Tcc of [30, 40, 60, 70]) for (const nMppt of [1, 2]) for (const sinSeccInv of [false, true]) {
    const r = FV.fvInstalacion({ kWhMes: 2200, ciudad: 'Rancagua', sistema: 'tri', Ldc: 25, Tcc, sinSeccInv, inversor: { ImaxMppt: 60, IscMppt: 70, nMppt, Pac: 17 } });
    assert.ok(FV.capacidadCC(r.Sdc, { T: Tcc }) >= r.prot.Icable - 1e-9);
    if (r.Ssalida) assert.ok(FV.capacidadCC(r.Ssalida, { T: Tcc }) >= r.prot.IcableArreglo - 1e-9);
  }
});

// ---------- Parte 7: exigencias del reglamento que la app no pedía ----------
const TIENDA = { tipo: 'comercio', sistema: 'tri', canalizaciones: ['vista'], canalAlimentador: 'vista', largoAlimentador: 25, largoCircuito: 20, temp: 30,
  recintos: [{ tipo: 'local', area: 65, centros: 12, wCentro: 36 }], equipos: [{ nombre: 'Compresor', W: 9000, motor: true }] };

test('Tubo entre el medidor y el primer tablero: 32 mm o más y con lugar para el doble de sección (RIC N°01, 7.15)', () => {
  const d = (S, n = 3) => ductoDesdeMedidor([{ familia: 'fuerza', S, n }]);
  for (const S of [4, 6, 10, 16, 25, 35, 50, 70, 95, 120]) {
    const x = d(S);
    assert.ok(x.d >= 32 && x.d >= x.dHoy, `${S} mm²: ${x.d} mm`);
    assert.ok(x.Sfuturo >= 2 * S, `${S} mm²: solo permite ${x.Sfuturo} mm²`);
  }
  assert.equal(d(240).d, null); // el doble no está en la tabla: no se inventa un tubo
  const al = calcularInstalacion(TIENDA).alimentador;
  assert.ok(al.ducto.d >= 32 && al.ducto.d > al.ducto.dHoy);
  assert.match(textoDuctoMedidor(al.ducto, al.Smm), /RIC N°01, 7\.15/);
  assert.ok(calcularPartida('empalme').tecnico.some(([k, t]) => /Tubo entre el medidor/.test(k) && /32 mm/.test(t)));
});

test('Protección del empalme: poder de corte de 1,2 veces la Ik (RIC N°01, 8.2)', () => {
  const cc = calcsTerreno({ fmt: (x, n = 2) => Number(x).toFixed(n), ok: () => '', ref: (x) => x }).find((c) => c.id === 'cortocircuito');
  const h = cc.calc({ origen: 'empalme', sistema: 'tri', U: 380, Ik: 5, L1: 25, S1: 16, mat1: 'cu', L2: 35, S2: 2.5, curva: 'C', In: 16, Icu: 6, tArco: 'no' });
  assert.match(h, /1,2 × Ik o más \(RIC N°01, 8\.2\)<\/td><td>6[.,]0/);
  const t = cc.calc({ origen: 'trafo', S: 300, ucc: 4, U: 380, L1: 25, S1: 95, mat1: 'cu', L2: 35, S2: 2.5, curva: 'C', In: 16, Icu: 25, tArco: 'no' });
  assert.doesNotMatch(t, /1,2 × Ik/); // desde un transformador propio no hay empalme en baja tensión
});

test('Ambientes explosivos: los cables llevan un 15 % menos de corriente (RIC N°12, 11.1.5)', () => {
  const a = calcularInstalacion(TIENDA); const b = calcularInstalacion({ ...TIENDA, explosivo: true });
  const c = conductorPara('comercio', 'vista', 'alimentador');
  assert.ok(c && b.alimentador.cap.Ic >= b.InGeneral);
  assert.ok(b.alimentador.S >= a.alimentador.S);
  const Ic = (x, S) => capacidadCorregida({ S, tipo: '90', metodo: 'B1', temp: 30, nConductores: 3, fEx: x }).Ic;
  assert.ok(Math.abs(Ic(0.85, 16) / Ic(1, 16) - 0.85) < 1e-9);
  const m = memoriaDesdeInstalacion({ ...TIENDA, explosivo: true }, b);
  assert.equal(factorExplosivo(m), 0.85);
  assert.equal(factorExplosivo(m, 'no'), 1); // circuito fuera de la zona clasificada
  assert.equal(calcularMemoria(m).tab.tableros[0].alim.fEx, 0.85);
  assert.equal(factorExplosivo(memoriaDesdeInstalacion(TIENDA, a)), 1);
});

test('Neutro del alimentador trifásico: 50 % mayor con cargas no lineales (RIC N°04, 5.3; RIC N°03, 6.4.3 a)', () => {
  const con = (neutro) => calcularInstalacion({ ...TIENDA, neutro }).alimentador;
  assert.ok(con('nl').SnMm >= 1.5 * con('nl').Smm);
  assert.equal(con(undefined).SnMm, con('nl').SnMm); // sin responder se supone lo más exigente
  for (const k of ['dist', 'lin']) assert.equal(con(k).SnMm, con(k).Smm);
  const mono = calcularInstalacion({ ...TIENDA, sistema: 'mono', equipos: [] }).alimentador;
  assert.equal(mono.SnMm, mono.Smm); // monofásico: misma sección (RIC N°03, 6.4.1)
  assert.equal(neutroMinimoRIC({ noLineal: true, filtros: 'conc' }).k, 1.5); // el filtro concentrado no exime
  const r = calcularInstalacion(TIENDA); const al = calcularMemoria(memoriaDesdeInstalacion(TIENDA, r)).tab.tableros[0].alim;
  assert.equal(al.Sn, r.alimentador.SnMm);
});

test('Diferenciales: siempre se indica el tipo (RIC N°05, 7.8.3) y la memoria conserva los de Nueva instalación', () => {
  assert.match(NOTA_TIPO_DIF, /A cuando.*y B si.*RIC N°05, 7\.8\.3/);
  const p = { tipo: 'reunion', sistema: 'mono', canalizaciones: ['embutido'], largoAlimentador: 15, largoCircuito: 15,
    recintos: [{ tipo: 'aula', ancho: 6, largo: 8, centros: 4, wCentro: 36, enchufes: 3 }, { tipo: 'aula', ancho: 6, largo: 8, centros: 4, wCentro: 36, enchufes: 6 },
      { tipo: 'pasillo', ancho: 2, largo: 12, centros: 3, wCentro: 36, enchufes: 5 }], equipos: [] };
  const r = calcularInstalacion(p);
  assert.ok(r.diferenciales.every((d) => d.tipoDif === 'A' && d.sens === 30));
  // RIC N°11, 4.3.5: cada circuito de enchufes de un colegio con su propio diferencial, también en la memoria
  const enchufes = r.circuitos.filter((c) => /enchufes/i.test(c.tipo));
  assert.ok(enchufes.length > 1);
  const m = memoriaDesdeInstalacion(p, r); const [t] = PS.proteccionesTableros(m, calcularMemoria(m));
  for (const [grupos, id] of [[r.diferenciales.map((d) => d.circuitos.map((c) => c.id)), (c) => c.id], [t.difs.map((g) => g.keys.map((k) => r.circuitos[k].id)), (c) => c.id]]) {
    for (const c of enchufes) assert.deepEqual(grupos.find((g) => g.includes(id(c))), [c.id]);
  }
});

test('Fichas de zonas: portones, colegios, salud, baños, combustibles y explosivos', () => {
  const txt = (id) => JSON.stringify(ZONAS.find((z) => z.id === id));
  assert.match(txt('publico'), /30 mA como máximo, sin la excepción de 300 mA \(19\.6\.1\)/);
  assert.match(txt('educacional'), /cada 5 m² o fracción \(4\.3\.6\)/);
  assert.match(txt('medico'), /4 como mínimo en áreas generales y 6 en áreas críticas \(3\.9\.5\.1\)/);
  assert.match(txt('bano'), /RIC N°10, 5\.1\.2\.10/);
  for (const [id, punto] of [['explosivo', '11\\.1\\.5'], ['isla', '12\\.3\\.3'], ['isla', '12\\.7\\.3']]) assert.match(txt(id), new RegExp(punto), `${id} ${punto}`);
  const luzEnchufes = calcularInstalacion({ ...TIENDA, tipo: 'salud', equipos: [] });
  assert.match(luzEnchufes.materiales.generales.join(' '), /diferencial tipo A de hasta 30 mA \(RIC N°11, 3\.8\.1\.1\)/);
});

test('Baterías y grupo electrógeno: exigencias eléctricas que faltaban (RGR N°06, RIC N°08 y N°09)', () => {
  const litio = exigenciasElectricas('litio'); const plomo = exigenciasElectricas('plomo');
  assert.ok(litio.some((x) => /BMS/.test(x.t)) && !plomo.some((x) => /BMS/.test(x.t)));
  assert.ok(litio.every((x) => x.t && /\d/.test(x.p)));
  const ge = calcsRespaldo({ fmt: (x) => String(x), ok: () => '', ref: (x) => x }).find((c) => c.id === 'grupo-electrogeno');
  const base = { grupoRIC: '1', regimen: 'esp', clase: 'G2', V: 380, P: 60, fp: 0.85, margen: 10, consumo: null, autonomia: 8, ubicacion: 'exterior' };
  const con = ge.calc({ ...base, paralelo: 'si' });
  assert.match(con, /diferencial tipo A o B, de 30 mA[^.]*menos de 10 kW[^.]*300 mA/);
  assert.match(con, /no se exige a los grupos electrógenos \(6\.5\.1\)/);
  assert.match(con, /\(8\.7\.1\)/);
  assert.doesNotMatch(ge.calc({ ...base, paralelo: 'no' }), /potencia inversa/i);
});

test('FV aislada: largo máximo de los cables del banco con 1,5 % de caída (RGR N°06, 10.7)', () => {
  const r = FV.fvAislada({ kWhMes: 150, ciudad: 'Chillán', Psim: 2.5, Vbanco: 48, quimica: 'litio', autonomia: 2, Ldc: 10, LacA: 2 });
  const pct = (L, S, I) => (2 * L * I * r.rho / S) / 48 * 100; // cobre en servicio a unos 70 °C
  for (const [L, S, I] of [[r.LmaxInv, Math.min(r.Sbat, r.Sinv), r.Ibat], [r.LmaxCtrl, Math.min(r.Sbat, r.Sctrl), r.Ictrl]]) {
    assert.ok(L > 1 && pct(L, S, I) <= 1.5 + 1e-9 && pct(L * 1.1, S, I) > 1.5, `${L} m con ${S} mm²: ${pct(L, S, I)} %`);
  }
  const ui = readFileSync(new URL('../fv-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /menor a 3 % \(11\.19\)/);
});

test('TE4: quién lo declara, check list de autoevaluación y calibración (RGR N°01/2024, 6.1, 6.2, 6.14.2.1, 7.3.4 y 8.2)', () => {
  const plan = (x) => planDeclaracion({ tramite: 'TE4', potencia: '8', gda: true, ...x });
  const texto = (r, tipo) => r.avisos.filter((a) => !tipo || a.tipo === tipo).map((a) => a.texto).join('\n');
  assert.ok(plan({}).adjuntos.some((a) => /Check list de autoevaluación/.test(a.nombre) && a.obligatorio && /7\.3\.4 y 8\.2/.test(a.motivo)));
  assert.match(texto(plan({ clase: 'D', bess: true, kwh: '10' }), 'error'), /solo instaladores clase A o B \(RGR N°01\/2024, 6\.2\)/);
  assert.match(texto(plan({ clase: 'D', potencia: '12' }), 'error'), /más de 10 kW/);
  assert.match(texto(plan({ clase: 'C' }), 'info'), /microinversores, de hasta 60 V .* más de 100 m/);
  assert.equal(texto(plan({ clase: 'A' }), 'error'), '');
  assert.match(texto(plan({})), /36 meses como máximo \(RGR N°01\/2024, 6\.14\.2\.1\)/);
});
