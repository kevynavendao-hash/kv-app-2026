import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import * as IV from '../iviv.js';
import * as AP from '../alumbrado.js';
import { queNormaAplica, DISTRIBUIDORAS } from '../norma.js';
import * as V from '../verificacion.js';
import { construir, unir, buscar } from '../buscador.js';

// JPEG mínimo con EXIF y GPS 33°27'0" S, 70°39'36" W
function jpegConGPS() {
  const le = true; const b = new ArrayBuffer(200); const dv = new DataView(b);
  dv.setUint16(0, 0xFFD8); dv.setUint16(2, 0xFFE1); dv.setUint16(4, 190); dv.setUint32(6, 0x45786966); dv.setUint16(10, 0);
  const t = 12; dv.setUint16(t, 0x4949); dv.setUint16(t + 2, 42, le); dv.setUint32(t + 4, 8, le);
  // IFD0: 1 entrada -> GPS IFD en 26
  dv.setUint16(t + 8, 1, le); dv.setUint16(t + 10, 0x8825, le); dv.setUint16(t + 12, 4, le); dv.setUint32(t + 14, 1, le); dv.setUint32(t + 18, 26, le); dv.setUint32(t + 22, 0, le);
  const g = t + 26; dv.setUint16(g, 4, le);
  const ent = (i, tag, tipo, n, val) => { const e = g + 2 + i * 12; dv.setUint16(e, tag, le); dv.setUint16(e + 2, tipo, le); dv.setUint32(e + 4, n, le); dv.setUint32(e + 8, val, le); };
  ent(0, 1, 2, 2, 'S'.charCodeAt(0)); ent(1, 2, 5, 3, 80); ent(2, 3, 2, 2, 'W'.charCodeAt(0)); ent(3, 4, 5, 3, 104);
  const rac = (off, xs) => xs.forEach(([n, d], i) => { dv.setUint32(t + off + i * 8, n, le); dv.setUint32(t + off + i * 8 + 4, d, le); });
  rac(80, [[33, 1], [27, 1], [0, 1]]); rac(104, [[70, 1], [39, 1], [36, 1]]);
  return b;
}

test('IVIV: lee el GPS del EXIF de la foto', () => {
  const r = IV.leerExifGPS(jpegConGPS());
  assert.ok(Math.abs(r.lat + 33.45) < 1e-9);
  assert.ok(Math.abs(r.lon + 70.66) < 1e-9);
  assert.equal(IV.leerExifGPS(new ArrayBuffer(10)), null);
});
test('IVIV: secciones según condiciones y avance', () => {
  const inf = IV.nuevoIVIV({ hoy: '2026-12-05' });
  const ids = IV.seccionesVisibles(inf).map((s) => s.id);
  assert.deepEqual(ids, ['I', 'II', 'III', 'IV', 'VI']);
  inf.cond.bess = true; inf.cond.regularizacion = true;
  assert.ok(IV.seccionesVisibles(inf).some((s) => s.id === 'VII'));
  assert.deepEqual(IV.seccionesVisibles(inf).find((s) => s.id === 'X').items.map((i) => i.id), ['X-c1']);
  inf.items['I-a1'] = { fotos: [{ src: 'x', lat: -33.45, lon: -70.66 }] };
  inf.items['I-a2'] = { fotos: [{ src: 'x' }] };
  inf.items['II-a4'] = { na: true };
  const a = IV.avanceIVIV(inf);
  assert.equal(a.listos, 3); assert.equal(a.sinGPS, 1); assert.equal(a.fotos, 2);
});
test('IVIV: fotos lejanas y distancia', () => {
  assert.ok(Math.abs(IV.distanciaM({ lat: -33, lon: -70 }, { lat: -33.001, lon: -70 }) - 111.2) < 1);
  const inf = IV.nuevoIVIV();
  inf.items.a = { fotos: [{ lat: -33.45, lon: -70.66 }, { lat: -33.4501, lon: -70.6601 }] };
  inf.items.b = { fotos: [{ lat: -33.5, lon: -70.66 }] };
  assert.equal(IV.fotosLejanas(inf).length, 1);
  assert.equal(IV.leerCoord('-33,4567', 90), -33.4567); assert.equal(IV.leerCoord('200', 180), null);
});
test('Alumbrado: clases y niveles DS 2 y DS 51', () => {
  assert.equal(AP.clasePeatonal(500), 'P1'); assert.equal(AP.clasePeatonal(300), 'P2'); assert.equal(AP.clasePeatonal(121), 'P3');
  assert.equal(AP.clasePeatonal(60), 'P4'); assert.equal(AP.clasePeatonal(30, true), 'P5'); assert.equal(AP.clasePeatonal(30), 'P6');
  assert.equal(AP.claseAcera('M1', 500), 'P1'); assert.equal(AP.claseAcera('M3', 200), 'P4'); assert.equal(AP.claseAcera('M5', 50), 'P6');
  assert.equal(AP.claseConflictiva('M4'), 'C3'); assert.equal(AP.claseConflictiva('M1'), 'C0');
  // Zona de conservación histórica: el DS 2 da P5 con cualquier tránsito peatonal; el DS 51, solo bajo 60 peatones/h
  assert.equal(AP.clasePeatonal(500, true, 'DS2'), 'P5'); assert.equal(AP.clasePeatonal(null, true, 'DS2'), 'P5');
  assert.equal(AP.clasePeatonal(500, true, 'DS51'), 'P1'); assert.equal(AP.clasePeatonal(30, true, 'DS51'), 'P5');
  // Áreas conflictivas: primero luminancia, una clase M arriba y con tope en M1 (DS 2 art. 22)
  assert.equal(AP.claseConflictivaM('M4'), 'M3'); assert.equal(AP.claseConflictivaM('M1'), 'M1'); assert.equal(AP.claseConflictivaM('M2'), 'M1');
  // DS 2, tabla I: la fila 2 es «igual o mayor a 100 km/h»
  assert.match(AP.VIAS_M[1].texto, /100 km\/h o más/);
  assert.equal(AP.fuMinimo(1.25), 41.5); assert.equal(AP.fuMinimo(3), 50);
});
test('Alumbrado: método del flujo', () => {
  const r = AP.metodoFlujo({ flujo: 12000, fu: 40, fm: 0.85, ancho: 7, vano: 30, altura: 8, disposicion: 'unilateral' });
  assert.ok(Math.abs(r.Em - 19.43) < 0.01);
  assert.equal(r.fuOk, true);
  const ev = AP.evaluarClase('P2', r.Em); assert.equal(ev.cumple, false); assert.equal(ev.sobre, true);
  const evm = AP.evaluarClase('M4', r.Em, 'R3'); assert.ok(Math.abs(evm.valor - 1.36) < 0.01); assert.equal(evm.cumple, false);
  assert.ok(Math.abs(AP.vanoMaximo({ flujo: 12000, fu: 40, fm: 0.85, ancho: 7 }, 10) - 58.29) < 0.01);
});
test('Alumbrado: máximos de contaminación lumínica (DS 1/2022 MMA) y memoria de la R.E. SEC 43.184/2026', () => {
  assert.deepEqual(Object.keys(AP.MAX_EMISION).sort(), [...Object.keys(AP.LUMINANCIAS), ...Object.keys(AP.CONFLICTIVAS), ...Object.keys(AP.ILUMINANCIAS_P)].sort());
  // En P1 la norma de emisión (18 lux) queda bajo la media del reglamento (20 lux)
  const p1 = AP.evaluarClase('P1', 21); assert.equal(p1.cumple, true); assert.equal(p1.sobreEmision, true);
  assert.equal(AP.evaluarClase('C3', 18).sobreEmision, false); assert.equal(AP.evaluarClase('C3', 25).sobreEmision, true);
  assert.equal(AP.evaluarClase('plaza', 40).sobreEmision, false);
  assert.deepEqual(AP.MEMORIA_TE2.vehicular.map(([k]) => k).join(''), 'abcdefghijklmn');
  assert.deepEqual(AP.MEMORIA_TE2.peatonal.map(([k]) => k), [...'abcdefghijkl', 'pmp']);
  assert.ok(AP.MEMORIA_TE2.peatonal.some(([, t]) => /GE%/.test(t)));
});
test('¿NCh 4 o RIC?', () => {
  assert.equal(queNormaAplica({ obra: 'modificacion' }).norma, 'RIC');
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2021-05-01' }).norma, 'NCh4');
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'solicitado', fecha: '2021-07-20' }).norma, 'RIC');
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2019-01-01', caducado: true }).norma, 'RIC');
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2020-01-01', etapas: true, inicioEtapa: 'no', hoy: '2027-01-02' }).norma, 'RIC');
  const e = queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2020-01-01', etapas: true, inicioEtapa: 'no', hoy: '2026-12-05' });
  assert.equal(e.norma, 'NCh4'); assert.ok(e.aviso); assert.equal(e.docs.length, 4);
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'ninguno', mop: true, fechaMOP: '2021-03-01' }).norma, 'NCh4');
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'ninguno' }).norma, 'RIC');
  // OC 120076/2022: con permiso anterior al 12-07-2018 se pide además una carta de la DOM
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2018-07-12' }).docs.length, 1);
  const v = queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2018-07-11' });
  assert.equal(v.norma, 'NCh4'); assert.match(v.docs[1], /Dirección de Obras Municipales/);
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2017-01-01', etapas: true, inicioEtapa: 'si', hoy: '2026-12-05' }).docs.length, 5);
  // Prórroga de 30 meses (OGUC transitorio): solo puede alcanzar a permisos solicitados antes y otorgados después
  assert.match(queNormaAplica({ obra: 'nueva', permiso: 'solicitado', fecha: '2021-05-01', caducado: true }).aviso, /30 meses/);
  assert.equal(queNormaAplica({ obra: 'nueva', permiso: 'otorgado', fecha: '2019-01-01', caducado: true }).aviso, undefined);
  assert.equal(DISTRIBUIDORAS.length, 20);
  assert.ok(DISTRIBUIDORAS.every((d) => d.url.startsWith('https://')));
});
test('Catástrofe: Anexo F y UTM', () => {
  const inf = V.nuevoInforme('emergF', { hoy: '2026-12-05' });
  assert.equal(V.avance(inf).total, 18);
  for (const s of inf.secciones) for (const i of s.items) i.estado = 'ok';
  assert.match(V.conclusionSugerida(inf), /5 días hábiles/);
  inf.secciones[0].items[0].estado = 'no';
  assert.match(V.conclusionSugerida(inf), /SENAPRED/);
  const u = V.aUTM(-36.6066, -72.1034);
  assert.equal(u.zona, 18); assert.equal(u.hemisferio, 'S');
  assert.ok(Math.abs(u.este - 759082) < 5 && Math.abs(u.norte - 5944860) < 5);
});
test('Buscador: incluye las consultas respondidas por la SEC', () => {
  const ric = JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url)));
  const faq = JSON.parse(fs.readFileSync(new URL('../faq-sec.json', import.meta.url)));
  assert.ok(faq.chunks.length >= 50);
  const idx = construir(unir(ric, faq));
  const r = buscar(idx, 'circuitos mixtos domiciliarias', 5);
  assert.ok(r.some((x) => x.pliego === 'Consulta SEC'));
  assert.ok(buscar(idx, 'filtro magnetico electrodo', 3).some((x) => x.pliego === 'Oficio SEC'));
});

test('Declarar: memoria y adjuntos del TE1 según RIC N°18 6.2.1', async () => {
  const D = await import('../declarar.js');
  assert.equal(D.DESTINOS.length, 16);
  assert.equal(D.GIROS.length, 18);
  let r = D.planDeclaracion({ tramite: 'TE1', potencia: '8' });
  assert.equal(r.memoria, null);
  assert.ok(r.adjuntos.every((a) => !a.obligatorio));
  r = D.planDeclaracion({ tramite: 'TE1', potencia: '12' });
  assert.match(r.memoria, /10 kW/);
  const obl = r.adjuntos.filter((a) => a.obligatorio).map((a) => a.nombre);
  assert.deepEqual(obl, ['Memoria explicativa', 'Informe de verificación inicial', 'Informe de imágenes (DOC o PDF)']);
  assert.match(D.planDeclaracion({ tramite: 'TE1', potencia: '3', edificio: true }).memoria, /6\.2\.1\.2/);
  assert.match(D.planDeclaracion({ tramite: 'TE1', reunion: true }).memoria, /reunión/);
  assert.match(D.planDeclaracion({ tramite: 'TE1', empalmeMT: true }).memoria, /6\.2\.1\.4/);
  // NCh 4/2003: memoria desde 20 kW y documento que acredita que no aplica DS8
  r = D.planDeclaracion({ tramite: 'TE1', potencia: '15', nch4: true, fechaDoc: '2021-03-01' });
  assert.equal(r.memoria, null);
  assert.ok(r.adjuntos.some((a) => a.nombre.startsWith('Documento que acredite') && a.obligatorio));
  assert.ok(!r.avisos.some((a) => a.tipo === 'error'));
  assert.ok(D.planDeclaracion({ tramite: 'TE1', nch4: true, fechaDoc: '2021-08-01' }).avisos.some((a) => a.tipo === 'error'));
  assert.match(D.planDeclaracion({ tramite: 'TE1', potencia: '20', nch4: true }).memoria, /20 kW/);
  const carta = (f) => D.planDeclaracion({ tramite: 'TE1', nch4: true, fechaDoc: f }).adjuntos.some((x) => /Dirección de Obras/.test(x.nombre));
  assert.equal(carta('2018-07-11'), true); assert.equal(carta('2018-07-12'), false);
  // Ambientes explosivos: solo clase A o B
  assert.ok(D.planDeclaracion({ tramite: 'TE1', explosivos: true, clase: 'C' }).avisos.some((a) => a.tipo === 'error'));
  assert.ok(!D.planDeclaracion({ tramite: 'TE1', explosivos: true, clase: 'B' }).avisos.some((a) => a.tipo === 'error'));
  // Siempre recuerda que dirección y propietario no se corrigen por adendum
  assert.ok(r.avisos.some((a) => /12\.397/.test(a.texto)));
});

test('Declarar: TE2 y TE3', async () => {
  const D = await import('../declarar.js');
  let r = D.planDeclaracion({ tramite: 'TE2', potencia: '6' });
  assert.equal(r.memoria, null);
  assert.ok(r.adjuntos.find((a) => a.nombre === 'Informe de puesta a tierra').obligatorio);
  // R.E. SEC 43.184/2026: memoria de cálculo sin mínimo de potencia, certificado lumínico y clase A o B
  r = D.planDeclaracion({ tramite: 'TE2', potencia: '6', apVehicular: true, clase: 'C' });
  assert.ok(r.adjuntos.find((a) => /vías vehiculares/.test(a.nombre)).obligatorio);
  assert.ok(!r.adjuntos.some((a) => /peatonales/.test(a.nombre)));
  assert.ok(r.adjuntos.find((a) => /contaminación lumínica/.test(a.nombre)).obligatorio);
  assert.ok(r.avisos.some((a) => a.tipo === 'error' && /clase A o B/.test(a.texto)));
  assert.ok(r.avisos.some((a) => /TE1/.test(a.texto) && /condominio/.test(a.texto)));
  assert.ok(D.planDeclaracion({ tramite: 'TE2' }).adjuntos.filter((a) => /Memoria de cálculo/.test(a.nombre)).every((a) => !a.obligatorio));
  r = D.planDeclaracion({ tramite: 'TE2', potencia: '6', empalmeMT: true, apoyo: true });
  assert.match(r.memoria, /MT/);
  assert.ok(r.adjuntos.some((a) => a.nombre === 'Autorización de apoyo'));
  r = D.planDeclaracion({ tramite: 'TE3', destino: 'Bodega' });
  assert.equal(r.adjuntos.length, 0);
  assert.ok(r.avisos.some((a) => /verificación inicial/.test(a.texto)));
});

test('Buscador: encuentra la regla del adendum (R.E. 12.397)', () => {
  const faq = JSON.parse(fs.readFileSync(new URL('../faq-sec.json', import.meta.url)));
  const idx = construir(unir(JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url))), faq));
  const r = buscar(idx, 'cambiar dirección propietario adendum declaración');
  assert.ok(r.slice(0, 3).some((x) => /12\.397/.test(x.punto)));
});

test('Declarar: enlaces oficiales y checklist habitacional SEC', async () => {
  const D = await import('../declarar.js');
  assert.equal(D.totalItemsHabitacional(), 59);
  const ids = D.CHECK_HABITACIONAL.flatMap(([, , it]) => it.map(([id]) => id));
  assert.equal(new Set(ids).size, ids.length);
  for (const k of ['TE1', 'TE1N4', 'TE2', 'TE3']) assert.ok(D.CHECKLISTS_SEC[k].every(([, u]) => u.startsWith('https://www.sec.cl/')));
  assert.match(D.INGRESO_EDECLARADOR, /^https:\/\/wlhttp\.sec\.cl\/edeclarador\//);
});

test('TE4: plan de declaración y checklists SEC', async () => {
  const D = await import('../declarar.js');
  const C = await import('../check-te4.js');
  assert.deepEqual(Object.keys(C.CHECKS_TE4), ['fv', 'micro', 'cogen', 'gral']);
  assert.equal(C.totalItemsTE4('fv'), 78);
  for (const k of Object.keys(C.CHECKS_TE4)) {
    const ids = C.CHECKS_TE4[k].secciones.flatMap(([, it]) => it.map(([id]) => id));
    assert.equal(new Set(ids).size, ids.length, k);
  }
  let r = D.planDeclaracion({ tramite: 'TE4', potencia: '5', gda: true });
  assert.ok(!r.adjuntos.some((a) => a.obligatorio && /Memoria explicativa/.test(a.nombre)));
  assert.ok(!r.adjuntos.find((a) => /Formularios SCR/.test(a.nombre)).obligatorio);
  r = D.planDeclaracion({ tramite: 'TE4', potencia: '5', gda: false, bess: true, kwh: '25', quimica: 'litio' });
  assert.ok(r.adjuntos.find((a) => /Formularios SCR/.test(a.nombre)).obligatorio);
  // RGR N°01/2024 tabla N°1 nota e): litio bajo 10 kW sin memoria obligatoria; plomo ácido siempre
  assert.equal(r.adjuntos.find((a) => a.nombre === 'Memoria explicativa').obligatorio, false);
  assert.ok(r.adjuntos.some((a) => /ventilación/.test(a.nombre)));
  // RGR N°06 7.1, 7.10, 16.2.2 y 16.5.1
  assert.ok(r.adjuntos.some((a) => /Evaluación de peligros/.test(a.nombre)));
  assert.ok(r.adjuntos.some((a) => /Manual de operación/.test(a.nombre) && a.obligatorio));
  assert.ok(r.adjuntos.some((a) => /anexo N°11/.test(a.nombre) && a.obligatorio));
  const pb = D.planDeclaracion({ tramite: 'TE4', potencia: '5', bess: true, kwh: '25', quimica: 'plomo' });
  assert.ok(pb.adjuntos.find((a) => a.nombre === 'Memoria explicativa').obligatorio);
  assert.ok(!pb.adjuntos.some((a) => /ventilación/.test(a.nombre)));
  // «superior a 20 kWh»: con 20 justos todavía no rige el 7.10
  assert.ok(!D.planDeclaracion({ tramite: 'TE4', potencia: '5', bess: true, kwh: '20', quimica: 'litio' }).adjuntos.some((a) => /ventilación|peligros/.test(a.nombre)));
  // nota g): con almacenamiento el informe de ensayos va siempre, y una sola vez
  for (const potencia of ['2', '5', '50']) assert.equal(D.planDeclaracion({ tramite: 'TE4', potencia, bess: true, kwh: '5', quimica: 'litio' }).adjuntos.filter((a) => /ensayos y mediciones/.test(a.nombre)).length, 1, potencia);
  r = D.planDeclaracion({ tramite: 'TE4', potencia: '50', empalmeMT: true, clase: 'B' });
  assert.ok(r.adjuntos.some((a) => /RI en MT/.test(a.nombre)));
  assert.ok(r.avisos.some((a) => a.tipo === 'error' && /clase A/.test(a.texto)));
  assert.equal(D.AJUSTES_RI_MT.length, 8);
});

test('Buscador: pliegos RPTD, norma net billing y guía FV', () => {
  const lee = (f) => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url)));
  const extra = lee('normas-extra.json');
  for (let i = 1; i <= 16; i++) assert.ok(extra.titulos[`RPTD N°${String(i).padStart(2, '0')}`], `RPTD ${i}`);
  const idx = construir(unir(unir(lee('ric-index.json'), lee('faq-sec.json')), extra));
  assert.ok(buscar(idx, 'apoyo en postes de la distribuidora por terceros').slice(0, 5).some((x) => x.pliego === 'RPTD N°14'));
  assert.ok(buscar(idx, 'inyección de excedentes permitida IEP').slice(0, 5).some((x) => x.pliego === 'NT Net Billing'));
  assert.ok(buscar(idx, 'conectores MC4 cerrados mismo tipo').slice(0, 5).some((x) => x.pliego === 'Guía FV SEC'));
  // Las preguntas de instalaciones interiores siguen respondiendo con los RIC
  assert.match(buscar(idx, 'cuántos circuitos puede tener un diferencial')[0].pliego, /RIC/);
});

test('Verificación FV aislada (ITG RIC N°9.1, 18.3)', () => {
  assert.ok(V.TIPOS_INFORME.fvAislada);
  const inf = V.nuevoInforme('fvAislada', { hoy: '2026-12-05' });
  const items = inf.secciones.flatMap((s) => s.items);
  assert.equal(items.length, 28);
  assert.ok(items.every((it) => /ITG RIC N°9\.1 18\.3\.\d+/.test(it.ref)), 'cada punto cita su 18.3.x');
  const refs = new Set(items.map((it) => it.ref.match(/18\.3\.(\d+)/)[1]));
  assert.equal(refs.size, 28);
  assert.equal(inf.datos.quimica, 'litio');
  assert.match(V.conclusionSugerida(inf), /Faltan 28/);
  items.forEach((it) => { it.estado = 'ok'; });
  assert.match(V.conclusionSugerida(inf), /ITG RIC N°9\.1/);
  items[0].estado = 'no';
  assert.match(V.conclusionSugerida(inf), /NO cumple/);
});

test('Buscador: ITG 9.1 y guía de almacenamiento', () => {
  const lee = (f) => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url)));
  const idx = construir(unir(unir(lee('ric-index.json'), lee('faq-sec.json')), lee('normas-extra.json')));
  assert.ok(buscar(idx, 'controlador de carga PWM sistema aislado').slice(0, 5).some((x) => x.pliego === 'ITG RIC N°9.1'));
  assert.ok(buscar(idx, 'baterías plomo ácido VRLA abiertas cerradas electrolito').slice(0, 8).some((x) => /Guía almacenamiento|RGR N°06|ITG/.test(x.pliego)));
});
