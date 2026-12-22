import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import * as C from '../conexion-nb.js';
import { construir, unir, buscar } from '../buscador.js';

test('Conexión NB: capacidad instalada es la menor entre módulos e inversor', () => {
  assert.equal(C.capacidadInstalada(1, 1.5), 1);
  assert.equal(C.capacidadInstalada(6.6, 6), 6);
  assert.equal(C.capacidadInstalada(null, 5), 5);
  assert.equal(C.capacidadInstalada(null, null), null);
});

test('Conexión NB: plazos del DS N°57/2019, art. 15', () => {
  const c1 = C.planConexion({ fv: true, inversor: true, red: 'BT', kw: 5, empalmeKw: 8, pctTrafo: 18 });
  assert.equal(c1.caso, 1); assert.equal(c1.dias, 5); assert.equal(c1.mc, false); // art. 21: sin manifestación de conformidad
  const c2 = C.planConexion({ rsi: true, kw: 5, cip: 20, iep: 20, iny: 5, empalmeKw: 8 });
  assert.equal(c2.caso, 2); assert.equal(c2.dias, 5); assert.equal(c2.mc, false);
  // La CIP y la IEP se pueden igualar («menor o igual»); la capacidad del empalme, no («menor»)
  assert.equal(C.planConexion({ rsi: true, kw: 10, cip: 10, iep: 10, empalmeKw: 12 }).caso, 2);
  assert.equal(C.planConexion({ rsi: true, kw: 10, cip: 20, iep: 20, empalmeKw: 10 }).caso, 4);
  // Sin el dato de la inyección se compara la IEP con todo lo que genera
  assert.equal(C.planConexion({ rsi: true, kw: 10, cip: 20, iep: 6, empalmeKw: 12 }).caso, 4);
  assert.equal(C.planConexion({ rsi: true, kw: 10, iny: 6, cip: 20, iep: 6, empalmeKw: 12 }).caso, 2);
  const c4 = C.planConexion({ rsi: true, kw: 12, cip: 10, iep: 10, rural: true });
  assert.equal(c4.caso, 4); assert.equal(c4.dias, 30); assert.equal(c4.mc, true);
  assert.equal(C.planConexion({ kw: 12, empalmeKw: 8.8 }).dias, 20); // hay que cambiar el empalme
  const s = C.planConexion({ fv: true, inversor: true, red: 'BT', kw: 15 });
  assert.equal(s.caso, null); assert.ok(s.avisos.some((a) => /caso 3/.test(a)));
  assert.ok(s.formularios.some((f) => /1\.SI/.test(f)));
  // Con datos pendientes no se promete el expeditivo: se dice qué falta
  const f = C.planConexion({ inversor: true, red: 'BT', kw: 5, empalmeKw: 8 });
  assert.equal(f.caso, null); assert.ok(f.avisos.some((a) => /expeditivo.*transformador/.test(a)));
  assert.ok(C.planConexion({ inversor: true, red: 'MT', kw: 400 }).avisos.some((a) => /300 kW/.test(a)));
});

test('Conexión NB: casos 5, 6 y 7 (arts. 14 y 16) y antecedentes', () => {
  assert.equal(C.planConexion({ conSuministro: true, kw: 3 }).caso, 5);
  const h = C.planConexion({ tipo: 'habitacional', kw: 50 });
  assert.equal(h.caso, 6); assert.ok(h.formularios.some((f) => /C\.3/.test(f))); assert.ok(h.adjuntos.some((a) => /DOM/.test(a)));
  // Los 40 días son solo para los proyectos inmobiliarios que necesitan obras en la red
  assert.equal(C.planConexion({ tipo: 'habitacional', modRed: true }).dias, 40);
  assert.equal(C.planConexion({ tipo: 'habitacional', conSuministro: true, modRed: true }).dias, 40);
  const m = C.planConexion({ tipo: 'multiple', modRed: true, redesNuevas: true });
  assert.equal(m.dias, 20); assert.ok(m.adjuntos.some((a) => /prelación/.test(a)));
  const pc = C.planConexion({ tipo: 'conjunta', tercero: true, rsi: true, kw: 4, cip: 20 });
  assert.ok(pc.formularios.some((f) => /B\.3/.test(f))); assert.ok(pc.adjuntos.some((a) => /Poder simple/.test(a)));
  assert.match(pc.pago, /no se pagan/);
  assert.ok(pc.adjuntosNC.some((a) => /Contrato de propiedad conjunta/.test(a)));
  const r = C.planConexion({ tipo: 'remotos', kw: 4 });
  assert.ok(r.adjuntosNC.some((a) => /dominio vigente.*30 días/.test(a)));
  // Fotos obligatorias en la plataforma de la SEC, también en BT
  assert.ok(['empalme', 'medidor', 'transformador'].every((x) => r.adjuntos.some((a) => a.includes(x))));
});

test('Conexión NB: nada del reglamento derogado (DS N°71/2014)', () => {
  const todo = JSON.stringify([C.CASOS, C.PASOS, C.VIGENCIA_SC, C.EXPEDITIVO, C.PODER_SIMPLE]);
  assert.ok(!/27 bis|29341|rural|segundo transitorio/.test(todo));
  assert.equal(C.CASOS[7].dias, 40);
  assert.ok(C.VIGENCIA_SC.some((x) => /24 meses.*conjunto/.test(x)) && C.VIGENCIA_SC.some((x) => /3 años/.test(x)));
  const faq = JSON.parse(fs.readFileSync(new URL('../faq-sec.json', import.meta.url)));
  const gd = faq.chunks.filter((c) => c.p === 'Conexión GD');
  assert.equal(gd.length, 4);
  assert.ok(gd.every((c) => /DS N°57\/2019/.test(c.x) && !/29341|rurales/.test(c.x)));
});

test('Conexión NB: proceso expeditivo', () => {
  const ok = C.revisarExpeditivo({ inversor: true, red: 'BT', kw: 6, empalmeKw: 8, pctTrafo: 15 });
  assert.equal(ok.cumple, true); assert.equal(ok.seguro, true);
  const r = C.revisarExpeditivo({ inversor: true, red: 'BT', kw: 10, empalmeKw: 8, pctTrafo: 25 });
  assert.equal(r.cumple, false); assert.equal(r.fallas.length, 3);
  const mt = C.revisarExpeditivo({ inversor: true, red: 'MT', kw: 25, pctAlim: 10 });
  assert.equal(mt.cumple, true); assert.equal(mt.seguro, false); assert.deepEqual(mt.faltan, ['la capacidad del empalme']);
  assert.equal(C.revisarExpeditivo({ inversor: false, red: 'MT', kw: 25, pctAlim: 20 }).fallas.length, 2);
});

test('Buscador: encuentra plazos de conexión net billing', () => {
  const faq = JSON.parse(fs.readFileSync(new URL('../faq-sec.json', import.meta.url)));
  const idx = construir(unir(JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url))), faq));
  const r = buscar(idx, 'plazo respuesta solicitud de conexión net billing');
  assert.ok(r.slice(0, 3).some((x) => /Conexión GD|SC/.test(`${x.pliego} ${x.punto}`)), JSON.stringify(r.slice(0, 3).map((x) => [x.pliego, x.punto])));
  const e = buscar(idx, 'proceso expeditivo transformador 20%');
  assert.ok(e.slice(0, 3).some((x) => /expeditivo/i.test(x.punto)));
});

test('Buscador: encuentra artículos del DS N°8', () => {
  const ex = JSON.parse(fs.readFileSync(new URL('../normas-extra.json', import.meta.url)));
  const idx = construir(unir(JSON.parse(fs.readFileSync(new URL('../ric-index.json', import.meta.url))), ex));
  const r = buscar(idx, 'modificación de una instalación de consumo cambio de diseño topología');
  assert.ok(r.slice(0, 5).some((x) => x.pliego === 'DS N°8' && /18°/.test(x.punto)), JSON.stringify(r.slice(0, 5).map((x) => [x.pliego, x.punto])));
  assert.ok(!ex.chunks.some((c) => c.p === 'DS N°8' && /CVE \d|Página \d+ de/.test(c.x)));
});

test('Biblioteca: documentos SEC con enlace oficial', async () => {
  const B = await import('../biblioteca.js');
  const docs = B.DOCUMENTOS.filter((d) => d.tipo === 'DOC');
  assert.ok(docs.length >= 15);
  assert.ok(docs.every((d) => /^https:\/\/www\.sec\.cl\//.test(d.url)));
  assert.ok(B.filtrarDocumentos('decreto').some((d) => d.cod === 'DS N°8'));
  assert.ok(B.filtrarDocumentos('reglamento net billing').some((d) => d.cod === 'DS N°57'));
  assert.ok(B.filtrarDocumentos('aislada').some((d) => d.cod === 'ITG RIC N°9.1'));
});
