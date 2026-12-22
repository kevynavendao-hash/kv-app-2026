import assert from 'node:assert/strict';
import test from 'node:test';
import * as FV from '../fv.js';
import * as C from '../calc.js';
import * as REF from '../referencias.js';
import { filtrarDocumentos, DOCUMENTOS } from '../biblioteca.js';
import { construir } from '../buscador.js';
import { guardarEnHistorial, detalleDatos, MAX_HISTORIAL } from '../historial.js';
import { clientesPorImportar, mismoCliente } from '../cotizaciones.js';
import { MATERIALES_COMUNES, agregarComunes, coincideMaterial, catDe, aplicarPrecios } from '../cotizacion.js';
import * as R from '../respaldo.js';
import fs from 'node:fs';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

// ---------- Fotovoltaica ----------
test('paneles: 350 kWh/mes en Santiago con 550 W y PR 80 %', () => {
  const r = FV.dimensionarPaneles({ kWhMes: 350, hsp: 5, pr: 0.8, Wp: 550 });
  near(r.kWpNec, 4200 / (5 * 365 * 0.8));
  assert.equal(r.n, 6);
  near(r.kWp, 3.3);
  near(r.prodAnual, 3.3 * 5 * 365 * 0.8);
  assert.ok(r.cubre >= 100);
});

test('ángulo óptimo anual 3,7 + 0,69 · latitud', () => {
  const r = FV.anguloOptimo(-33.45);
  near(r.anual, 26.78);
  near(r.invierno, 48.45);
  near(r.verano, 18.45);
});

test('caída DC de un string de 10 paneles a 30 m en 4 mm²', () => {
  const r = FV.tramoDC({ Ns: 10, Vmp: 41.9, Imp: 13.13, Isc: 14, L: 30, S: 4, rho: 0.0206 });
  near(r.dV, (2 * 30 * 13.13 * 0.0206) / 4);
  near(r.pct, (r.dV / 419) * 100);
  assert.equal(r.cumple, true);
  near(r.Imax, 17.5); // RGR 02 punto 10: 1,25 · Isc
  near(r.Idis, 21.875); // punto 11: conductor para 1,25 · corriente máxima
  near(r.Iz, 37 * 0.71); // RIC N°04, tabla 4.4 (90 °C, B1) por el factor de la tabla N°1 de la RGR N°02 a 60 °C
  assert.equal(r.cumpleI, true);
  assert.equal(r.nec.S, 4);
});

test('caída DC: sube la sección cuando pasa de 1,5 %', () => {
  const r = FV.tramoDC({ Ns: 6, Vmp: 41.9, Imp: 13.13, Isc: 14, L: 60, S: 4, rho: 0.0206 });
  assert.equal(r.cumple, false);
  assert.equal(r.nec.S, 10);
});

test('protecciones DC: tres strings en paralelo requieren fusible gPV', () => {
  const r = FV.proteccionesDC({ Isc: 14, Voc: 49.6, Ns: 10, Np: 3, coefVoc: -0.27, Tmin: -5, Irev: 25, S: 4 });
  near(r.VocMax, 10 * 49.6 * (1 + (-0.27 / 100) * -30));
  assert.equal(r.requiereFusibles, true);
  near(r.Imax, 17.5);
  near(r.fusibleMin, 21.875); // punto 14: 1,25 · corriente máxima del string
  assert.equal(r.fusible, 25);
  assert.equal(r.fusibleOk, true);
  assert.equal(r.tensionFusible, 600);
  near(r.Isecc, 65.625);
  assert.equal(r.seccionador, 80);
  near(r.IcableArreglo, 1.25 ** 3 * 3 * 14); // circuito de salida: 10.2 (× 1,25 otra vez) y 11.17
});

test('protecciones DC: dos strings se pueden omitir solo si la suma no supera la corriente inversa', () => {
  assert.equal(FV.proteccionesDC({ Isc: 10, Voc: 49, Ns: 10, Np: 2, Irev: 25 }).puedeOmitir, true);
  assert.equal(FV.proteccionesDC({ Isc: 14, Voc: 49, Ns: 10, Np: 2, Irev: 25 }).puedeOmitir, false);
  assert.equal(FV.proteccionesDC({ Isc: 14, Voc: 49, Ns: 10, Np: 1, Irev: 25 }).puedeOmitir, true);
});

test('inversor de 6 kW con dos strings de 6 paneles', () => {
  const r = FV.verificarInversor({ Wp: 550, Voc: 49.6, Vmp: 41.9, Isc: 14, coefVoc: -0.27, coefP: -0.35, Tmin: -5, Tcel: 70, Ns: 6, Np: 1, nMppt: 2, Pac: 6, Vmax: 600, mpptMin: 90, mpptMax: 560, ImaxMppt: 16 });
  assert.equal(r.n, 12);
  near(r.ratio, 1.1);
  near(r.VocFrio, 6 * 49.6 * 1.081);
  near(r.VmpCalor, 6 * 41.9 * (1 - 0.0035 * 45));
  assert.equal(r.cumple, true);
  assert.equal(r.NsMax, 11);
  assert.equal(r.NsMin, 3);
});

test('inversor: string demasiado largo supera la tensión máxima en frío', () => {
  const r = FV.verificarInversor({ Wp: 550, Voc: 49.6, Vmp: 41.9, Isc: 14, coefVoc: -0.27, coefP: -0.35, Tmin: -5, Ns: 12, Np: 1, nMppt: 1, Pac: 6, Vmax: 600, mpptMin: 90, mpptMax: 560, ImaxMppt: 16 });
  assert.equal(r.ok.vmax, false);
  assert.equal(r.cumple, false);
});

// ---------- Climatización ----------
test('aire acondicionado: living de 25 m² con mucho sol', () => {
  const r = C.climatizacion({ area: 25, sol: 'alto', personas: 4, equiposW: 300, eer: 3.2 });
  near(r.BTU, 25 * 700 + 1200 + 300 * 3.412);
  assert.equal(r.equipo, 24000);
  near(r.Pel, 24000 / 3.412 / 3.2, 0.5);
  near(r.I, r.Pel / (220 * 0.95));
  assert.equal(r.In, 16);
});

test('aire acondicionado: altura sobre 2,5 m aumenta la carga', () => {
  const a = C.climatizacion({ area: 20, alto: 2.5 }); const b = C.climatizacion({ area: 20, alto: 3 });
  near(b.base, a.base * 1.2);
  assert.equal(a.equipo, 12000);
});

// ---------- Referencias ----------
test('grado IP: IP65 sirve para intemperie IP54 pero no para piscina IPX8', () => {
  assert.equal(REF.cumpleIP('IP65', 'IP54').cumple, true);
  assert.equal(REF.cumpleIP('IP65', 'IPX8').cumple, false);
  assert.equal(REF.cumpleIP('IP44', 'IP54').cumple, false);
  assert.equal(REF.cumpleIP('IPX4', 'IP44').cumple, false);
  assert.equal(REF.cumpleIP('IP2X', 'IP2X').cumple, true);
});

test('grado IP: IP67 no asegura chorros de agua (IPX5)', () => {
  const r = REF.cumpleIP('IP67', 'IPX5');
  assert.equal(r.cumple, false);
  assert.equal(r.revisar, true);
});

test('AWG: 12 AWG lo cubre 4 mm² y 4/0 lo cubre 120 mm²', () => {
  const t = Object.fromEntries(REF.AWG_MM2.map(([a, mm]) => [a, mm]));
  assert.equal(REF.metricaQueCubre(t['12']), 4);
  assert.equal(REF.metricaQueCubre(t['4/0']), 120);
  assert.equal(REF.metricaQueCubre(t['14']), 2.5);
});

test('colores RIC N°04: azul, negro y rojo en fases; blanco neutro', () => {
  assert.deepEqual(REF.COLORES_RIC.map((c) => c.color).slice(0, 4), ['Azul', 'Negro', 'Rojo', 'Blanco']);
});

// ---------- Biblioteca ----------
test('biblioteca: 19 pliegos RIC y 6 RGR con enlace a la SEC', () => {
  assert.equal(DOCUMENTOS.filter((d) => d.tipo === 'RIC').length, 19);
  assert.equal(DOCUMENTOS.filter((d) => d.tipo === 'RGR').length, 6);
  for (const d of DOCUMENTOS.filter((x) => x.tipo !== 'DOC')) assert.match(d.url, /^https:\/\/www\.sec\.cl\/sitio-web\/wp-content\/uploads\/.+\.pdf$/);
});

test('biblioteca: buscar por tema, por número y en el texto', () => {
  assert.deepEqual(filtrarDocumentos('empalme').filter((d) => d.coincide && d.tipo !== 'DOC').map((d) => d.cod), ['RIC N°01']);
  assert.deepEqual(filtrarDocumentos('ric 4').map((d) => d.cod), ['RIC N°04']);
  assert.deepEqual(filtrarDocumentos('4').map((d) => d.cod).sort(), ['RGR N°04', 'RIC N°04']);
  assert.deepEqual(filtrarDocumentos('inversor').filter((d) => d.coincide).map((d) => d.cod), ['RGR N°02']);
  const idx = construir(JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url))));
  const r = filtrarDocumentos('bañera', idx);
  assert.ok(r.some((d) => d.cod === 'RIC N°11' && d.puntos > 0));
});

// ---------- Historial ----------
test('historial: guarda arriba, sin la marca de ejemplo, y limita la cantidad', () => {
  const st = {};
  const e = guardarEnHistorial(st, { calc: 'caida', titulo: 'Caída', valores: { V: '220', _ej: true }, resumen: '2 %' });
  assert.equal(st.historial[0], e);
  assert.equal(e.valores._ej, undefined);
  for (let i = 0; i < MAX_HISTORIAL + 5; i++) guardarEnHistorial(st, { calc: 'x', titulo: 'x', valores: {} });
  assert.equal(st.historial.length, MAX_HISTORIAL);
});

test('historial: resumen de datos con etiquetas cortas y opciones', () => {
  const calc = { fields: [
    { id: 'sistema', label: 'Sistema', type: 'seg', options: [['mono', 'Monofásico'], ['tri', 'Trifásico']] },
    { id: 'V', label: 'Tensión (V)' }, { id: 'I', label: 'Corriente (A)', show: (v) => v.modo === 'x' },
    { id: 'S', label: 'Sección (mm²)', type: 'select', options: [['2.5', '2,5 mm² (14 AWG)']] },
  ] };
  assert.equal(detalleDatos(calc, { sistema: 'mono', V: '220', I: '10', S: '2.5' }), 'Sistema: Monofásico · Tensión: 220 · Sección: 2,5 mm²');
});

// ---------- Clientes ----------
test('clientes: une cotizaciones por enlace, RUT o nombre', () => {
  const k = { id: 'k1', nombre: 'Juan Pérez', rut: '11.111.111-1' };
  assert.equal(mismoCliente(k, { clienteId: 'k1', cliente: {} }), true);
  assert.equal(mismoCliente(k, { clienteId: 'otro', cliente: { nombre: 'Juan Pérez' } }), false);
  assert.equal(mismoCliente(k, { cliente: { rut: '111111111', nombre: 'J. Pérez' } }), true);
  assert.equal(mismoCliente(k, { cliente: { nombre: 'juan perez' } }), true);
  assert.equal(mismoCliente(k, { cliente: { nombre: 'Juan Pérez', rut: '22.222.222-2' } }), false);
});

test('clientes: importa una vez cada cliente de las cotizaciones', () => {
  const cs = [
    { cliente: { nombre: 'Ana Soto', telefono: '912345678' } },
    { cliente: { nombre: 'ana soto' } },
    { cliente: { nombre: '' } },
    { cliente: { nombre: 'Pedro Rojas', rut: '12.345.678-5' } },
  ];
  const r = clientesPorImportar(cs, [{ id: 'p', nombre: 'Pedro R.', rut: '12345678-5' }]);
  assert.deepEqual(r.map((k) => k.nombre), ['Ana Soto']);
  assert.equal(r[0].telefono, '912345678');
});

// ---------- Nueva instalación fotovoltaica ----------
test('configurarStrings prefiere strings largos y completa el último', () => {
  assert.deepEqual(FV.configurarStrings({ n: 6, NsMin: 3, NsMax: 11, nMppt: 2, NpMax: 1 }), { Ns: 6, Np: 1, m: 1, strings: 1, total: 6 });
  assert.deepEqual(FV.configurarStrings({ n: 38, NsMin: 6, NsMax: 20, nMppt: 2, NpMax: 1 }), { Ns: 19, Np: 1, m: 2, strings: 2, total: 38 });
  assert.equal(FV.configurarStrings({ n: 50, NsMin: 6, NsMax: 20, nMppt: 2, NpMax: 1 }), null);
});

test('fvInstalacion: casa de 350 kWh en Santiago', () => {
  const r = FV.fvInstalacion({ kWhMes: 350, ciudad: 'Santiago', sistema: 'mono', Ldc: 20, Lac: 15, Iempalme: 25 });
  assert.equal(r.cfg.total, 6);
  near(r.kWp, 3.3);
  assert.equal(r.Pac, 3);
  near(r.invr.ratio, 1.1);
  assert.equal(r.invr.cumple, true);
  assert.equal(r.prot.puedeOmitir, true);
  assert.equal(r.Sdc, 4);
  assert.equal(r.dc.cumple, true);
  assert.equal(r.ac.In, 20); // 1,25 · 13,6 A = 17 A
  assert.equal(r.ac.polos, 2);
  assert.equal(r.ac.IDn, 30);
  assert.equal(r.ac.S, 2.5);
  assert.equal(r.empalmeExcedido, false);
  assert.ok(!r.docs.some((d) => d.ref === 'e')); // sin memoria explicativa bajo 10 kW
});

test('fvInstalacion: comercio trifásico de 2.400 kWh exige memoria explicativa', () => {
  const r = FV.fvInstalacion({ kWhMes: 2400, ciudad: 'Rancagua', sistema: 'tri', Ldc: 35, Lac: 40 });
  assert.equal(r.cfg.Ns, 18); // con 19 la Voc en frío pasa 1.000 V (RGR N°02, 5.7)
  assert.ok(r.invr.VocFrio <= 1000);
  assert.equal(r.cfg.m, 2);
  assert.equal(r.Pac, 17);
  assert.equal(r.ac.polos, 4);
  assert.equal(r.ac.In, 40);
  assert.equal(r.ac.IDn, 300);
  assert.equal(r.exig.tableroFV, true); // inversor a más de 30 m de sus protecciones CA
  assert.equal(r.exig.modbus, true);
  assert.ok(r.docs.some((d) => d.ref === 'e'));
  assert.match(r.docs.find((d) => d.ref === 'f').doc, /solo si .* 10 % o más del peso sísmico/); // estructural: desde 30 kW siempre
});

test('fvInstalacion: avisa datos faltantes y capacidad del inversor', () => {
  assert.deepEqual(FV.fvInstalacion({ ciudad: 'Santiago' }).faltan, ['el consumo mensual']);
  assert.match(FV.fvInstalacion({ kWhMes: 9000, ciudad: 'Santiago', sistema: 'tri' }).error, /caben como máximo 36 paneles/);
});

test('diferencial del lado CA según potencia (RGR N°02 punto 14)', () => {
  assert.equal(FV.sensibilidadDiferencial(5), 30);
  assert.equal(FV.sensibilidadDiferencial(8), 100);
  assert.equal(FV.sensibilidadDiferencial(10), 100);
  assert.equal(FV.sensibilidadDiferencial(50), 300);
  assert.equal(FV.ladoCA({ Pac: 3, sistema: 'mono', inyeccionDC: true }).tipoDif, 'B');
});

test('materiales FV: fusibles en ambos polos cuando hay strings en paralelo', () => {
  const r = FV.fvInstalacion({ kWhMes: 2400, ciudad: 'Rancagua', sistema: 'tri', Ldc: 35, Lac: 40, inversor: { ImaxMppt: 40, nMppt: 1, Pac: 17 } });
  assert.equal(r.cfg.Np, 2);
  assert.equal(r.prot.requiereFusibles, true);
  const m = FV.materialesFV(r);
  assert.equal(m.find((i) => i.desc.startsWith('Fusible gPV')).cant, 4);
  assert.equal(m.find((i) => i.desc.startsWith('Panel')).cant, r.cfg.total);
  assert.ok(m.some((i) => i.grupo === 'otros' && /TE4/.test(i.desc)));
});

// ---------- Calibres AWG y aluminio ----------
test('calibres: listas métricas y AWG separadas', () => {
  assert.ok(C.SECCIONES_MM2.includes(2.5) && !C.SECCIONES_MM2.includes(3.31));
  assert.ok(C.SECCIONES_AWG.includes(3.31) && !C.SECCIONES_AWG.includes(2.5));
  assert.equal(C.SECCIONES_MM2.length + C.SECCIONES_AWG.length, 34);
});

test('sección de conductor en AWG o en mm²', () => {
  const p = { sistema: 'mono', uso: 'circuito', I: 18, V: 220, L: 20, fp: 1, pctMax: 3, tipo: 70, metodo: 'B1', temp: 30, nConductores: 2, rho: 0.018 };
  const mm = C.dimensionarConductor({ ...p, lista: C.SECCIONES_MM2 });
  const awg = C.dimensionarConductor({ ...p, lista: C.SECCIONES_AWG });
  assert.ok(C.SECCIONES_MM2.includes(mm.S) && C.SECCIONES_MM2.includes(mm.Spe));
  assert.ok(C.SECCIONES_AWG.includes(awg.S) && C.SECCIONES_AWG.includes(awg.Spe));
  assert.equal(C.dimensionarConductor(p).S, C.dimensionarConductor({ ...p, lista: undefined }).S); // sin lista, como antes
});

test('aluminio: resistividad y sección por caída', () => {
  near(C.rhoAluminio(20), 0.02826, 1e-6);
  near(C.rhoAluminio(70), 0.0340, 1e-4);
  const al = C.seccionPorCaida({ sistema: 'mono', V: 220, I: 30, L: 150, rho: 0.028, pctMax: 3, lista: C.SECCIONES_AL });
  const cu = C.seccionPorCaida({ sistema: 'mono', V: 220, I: 30, L: 150, rho: 0.018, pctMax: 3, lista: C.SECCIONES_MM2 });
  assert.equal(cu.Snorm, 25); // 2·30·150·0,018 / 6,6 = 24,5
  assert.equal(al.Snorm, 50); // 38,2 mm² → 50
  assert.deepEqual(C.PREENSAMBLADO.map(([x]) => x), [16, 25, 35, 50, 70, 95]);
});

// ---------- Mis materiales ----------
test('materiales comunes: se cargan sin repetir y calzan con Nueva instalación', () => {
  const l = [{ desc: 'Panel fotovoltaico 550 wp', precio: 120000, unidad: 'un', grupo: 'mat' }];
  const n = agregarComunes(l);
  assert.equal(n, MATERIALES_COMUNES.length - 1);
  assert.equal(agregarComunes(l), 0);
  assert.equal(l[0].precio, 120000); // no pisa lo que ya tenías
  const it = aplicarPrecios([{ desc: 'Protector diferencial 2P 25 A 30 mA tipo A', precio: '' }], [{ ...l.find((x) => x.desc === 'Protector diferencial 2P 25 A 30 mA tipo A'), precio: 18000 }]);
  assert.equal(it[0].precio, 18000);
  // un precio guardado antes de la 1.66.0, sin el tipo, sigue calzando; el de un tipo B no toma ese precio
  const viejo = [{ desc: 'Protector diferencial 2P 25 A 30 mA', precio: 17000 }];
  assert.equal(aplicarPrecios([{ desc: 'Protector diferencial 2P 25 A 30 mA tipo A', precio: '' }], viejo)[0].precio, 17000);
  assert.equal(aplicarPrecios([{ desc: 'Protector diferencial 2P 25 A 30 mA tipo B', precio: '' }], viejo)[0].precio, '');
  assert.ok(MATERIALES_COMUNES.every((x) => x.precio === '' && x.grupo === 'mat'));
});

test('materiales: búsqueda sin tildes y categoría por defecto', () => {
  assert.equal(coincideMaterial({ desc: 'Tubería Ø 20 mm (embutida en muros o losas)' }, 'tuberia 20'), true);
  assert.equal(coincideMaterial({ desc: 'Tubería Ø 20 mm' }, 'tuberia 25'), false);
  assert.equal(catDe({ grupo: 'mo' }), 'mo');
  assert.equal(catDe({ grupo: 'mat' }), 'varios');
  assert.equal(catDe({ cat: 'tab', grupo: 'mat' }), 'tab');
});

// ---------- Respaldo ----------
const memoria = (datos = {}) => {
  const m = new Map(Object.entries(datos));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};

test('respaldo: arma, lee, restaura y deshace', () => {
  const a = memoria({ 'ric-calc-v1': JSON.stringify({ historial: [1, 2] }), 'ric-cotiz-v1': JSON.stringify({ cotizaciones: [{ id: 'x' }], clientes: [], precios: [{ desc: 'a' }] }), otra: '1' });
  const r = R.armarRespaldo(a, new Date('2026-11-30T12:00:00Z'));
  assert.equal(r.formato, R.FORMATO);
  assert.deepEqual(Object.keys(r.datos).sort(), ['ric-calc-v1', 'ric-cotiz-v1']);
  const x = R.resumenRespaldo(r);
  assert.equal(x.cotizaciones, 1); assert.equal(x.historial, 2); assert.equal(x.precios, 1);
  assert.match(R.textoResumen(x), /1 cotización, 0 clientes, 1 material, 2 cálculos guardados/);

  const leido = R.leerRespaldo(JSON.stringify(r));
  const b = memoria({ 'ric-cotiz-v1': JSON.stringify({ cotizaciones: [] }) });
  R.restaurarRespaldo(b, leido);
  assert.equal(JSON.parse(b.getItem('ric-cotiz-v1')).cotizaciones[0].id, 'x');
  assert.equal(R.hayPrevio(b), true);
  R.deshacerRestauracion(b);
  assert.deepEqual(JSON.parse(b.getItem('ric-cotiz-v1')).cotizaciones, []);
  assert.equal(b.getItem('ric-calc-v1'), null); // no estaba antes
  assert.equal(R.hayPrevio(b), false);
});

test('respaldo: rechaza archivos que no son respaldos', () => {
  assert.throws(() => R.leerRespaldo('hola'), /no es un respaldo/);
  assert.throws(() => R.leerRespaldo(JSON.stringify({ formato: 'otro', datos: {} })), /no es un respaldo/);
  assert.throws(() => R.leerRespaldo(JSON.stringify({ formato: R.FORMATO, datos: {} })), /vacío/);
  assert.match(R.nombreRespaldo(new Date(2026, 10, 30, 10)), /^respaldo-calculadoras-ric-2026-11-30\.json$/);
});
