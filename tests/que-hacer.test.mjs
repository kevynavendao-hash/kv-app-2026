// "Qué hacer para que cumpla": los valores que se recomiendan deben cumplir de verdad al recalcular.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as QH from '../que-hacer.js';
import * as C from '../calc.js';
import * as M from '../memoria.js';
import * as T from '../tableros.js';
import { verificarInversor, proteccionesDC } from '../fv.js';
import { evaluarCircuito, evaluarSPT } from '../verificacion.js';

const txt = (h) => h.replace(/<[^>]+>/g, '');

test('si el resultado cumple, no aparece el recuadro', () => {
  assert.equal(QH.qhCaida({ V: 220, I: 16, L: 35, S: 2.5, pct: 3.67, pctMax: 5, lista: C.SECCIONES_MM2 }), '');
  assert.equal(QH.qhFP({ fp: 0.95, Qc93: 0, Qc: 0 }), '');
  assert.equal(QH.qhTT({ RA: 60, Ia: 0.03 }), '');
  assert.equal(QH.qhTNdif({ Zs: 1.2, Ia: 0.03, lim: 1.375, tabla: true }), '');
  assert.equal(QH.qhTNaut({ Zs: 1, curva: 'C', In: 16 }), '');
  assert.equal(QH.qhTierra({ tipo: 'pica', rho: 30, R: 15, criterios: [{ max: 20, cumple: true }] }), '');
  assert.equal(QH.qhAislamiento({ MOhm: 2, min: 0.5 }), '');
  assert.equal(QH.qhProteccionConductor({ In: 16, Ic: 21, Ib: 12 }), '');
});

test('caída de tensión: la sección y el largo que propone cumplen el límite', () => {
  const p = { sistema: 'mono', V: 220, I: 16, L: 60, S: 2.5, fp: 1, rho: 0.018, X: 0 };
  const pct = C.caidaTension(p).pct; // 6,28 %
  const h = txt(QH.qhCaida({ ...p, pct, pctMax: 5, lista: C.SECCIONES_MM2 }));
  assert.match(h, /Sube la sección a 4 mm²/);
  assert.equal(C.caidaTension({ ...p, S: 4 }).pct <= 5, true);
  // Largo máximo con 2,5 mm²: 11 V / (2 · 16 · 0,018 / 2,5) = 47,7 m
  assert.match(h, /largo máximo es 47,7 m/);
  assert.ok(C.caidaTension({ ...p, L: 47.7 }).pct <= 5);
  assert.match(h, /RIC N°03, punto 5\.1\.3/);
  // Con reactancia la sección propuesta también cumple (usa la misma fórmula de la calculadora)
  const q = { sistema: 'tri', V: 380, I: 120, L: 150, S: 35, fp: 0.85, rho: 0.018, X: 0.08 };
  const s = QH.seccionQueCumple({ ...q, pctMax: 3, lista: C.SECCIONES_MM2 });
  assert.ok(C.caidaTension({ ...q, S: s.S }).pct <= 3);
  const prev = C.SECCIONES_MM2[C.SECCIONES_MM2.indexOf(s.S) - 1];
  assert.ok(C.caidaTension({ ...q, S: prev }).pct > 3);
});

test('factor de potencia: el ejemplo de la memoria (FP 0,861) da 23,97 kvar mínimo y 32,14 kvar para 0,95', () => {
  const f = M.factorPotencia({ P: 122810, Q: 72510, fpObj: 0.95, V: 380, f: 50 });
  assert.equal(Math.round(f.fp * 1000) / 1000, 0.861);
  const h = txt(QH.qhFP({ fp: f.fp, Qc93: f.Qc93, Qc: f.Qc, fpObj: 0.95, V: 380, conBanco: true }));
  assert.match(h, /al menos 23,97 kvar/);
  assert.match(h, /32,14 kvar/);
  assert.match(h, /es sin el banco/);
  // Con el banco recomendado el FP llega a 0,95
  const fp2 = 122810 / Math.hypot(122810, 72510 - f.Qc);
  assert.ok(Math.abs(fp2 - 0.95) < 1e-6);
  // Corriente del banco y conductor al 135 % (RIC N°07, 6.2.4)
  const b = QH.bancoCondensadores({ Qc: f.Qc, V: 380 });
  assert.ok(Math.abs(b.Ic - f.Qc / (Math.sqrt(3) * 380)) < 1e-9);
  assert.ok(Math.abs(b.Icond - 1.35 * b.Ic) < 1e-9);
  assert.match(h, /RIC N°07, puntos 6\.1\.3, 6\.1\.4, 6\.2\.2, 6\.2\.4 y 6\.2\.5/);
  assert.match(h, /resistencias de inserción/); // 6.1.4: todos los condensadores
});

test('protección vs conductor: baja al automático que el cable soporta o sube la sección', () => {
  const h = txt(QH.qhProteccionConductor({ In: 25, Ic: 21, Ib: 14, maxIn: 20, minS: '4 mm²' }));
  assert.match(h, /Baja el automático a 20 A/);
  assert.match(h, /sube la sección a 4 mm²/);
  assert.match(h, /RIC N°10, 5\.1\.3\.4/);
  // Si la corriente del circuito no cabe en el automático menor, no lo propone
  const h2 = txt(QH.qhProteccionConductor({ In: 25, Ic: 21, Ib: 22, maxIn: 20, minS: '4 mm²' }));
  assert.doesNotMatch(h2, /Baja el automático/);
});

test('TN con automático: la curva y corriente propuestas cumplen 220 / (k · In)', () => {
  // C16 con Zs 1,6 Ω no cumple (máx. 1,375 Ω)
  const h = txt(QH.qhTNaut({ Zs: 1.6, curva: 'C', In: 16 }));
  assert.match(h, /Baja Zs a 1,37 Ω/);
  assert.match(h, /curva B \(Zs máx\. 2,75 Ω\)/);
  assert.equal(QH.inMaxPorZs({ Zs: 1.6, curva: 'C' }), 10); // 220 / (10 · 10) = 2,2 ≥ 1,6
  assert.ok(220 / (10 * 10) >= 1.6 && 220 / (10 * 16) < 1.6);
  assert.equal(QH.inMaxPorZs({ Zs: 1.6, curva: 'B' }), 25);
});

test('TT: resistencia máxima y diferencial de 30 mA', () => {
  const h = txt(QH.qhTT({ RA: 200, Ia: 0.3, UL: 50 }));
  // 50 / 0,3 = 166,67 Ω, pero en TT el bucle completo debe ser inferior a 80 Ω (RIC N°19, anexo 19.2)
  assert.match(h, /79 Ω o menos/);
  assert.match(h, /1\.666 Ω/); // lo que aceptaría la fórmula sola con 30 mA
  assert.match(txt(QH.qhTT({ RA: 90, Ia: 0.5, UL: 24 })), /48 Ω o menos/); // 24 / 0,5: manda la fórmula
  // 100 Ω con 30 mA: la tensión da 3 V, pero el bucle pasa los 80 Ω
  assert.match(txt(QH.qhTT({ RA: 100, Ia: 0.03, UL: 50 })), /inferior a 80 Ω/);
});

test('TN con diferencial: el bucle cumple la tabla 19.2.1 u 80 Ω con doble protección diferencial (RIC N°19, 7.6.6.4)', () => {
  // C16: 220 / 160 = 1,375 Ω. Con 30 mA la fórmula del RIC N°05 aceptaría 1.666 Ω
  const a = C.verificarTNDif({ Zs: 5, Ia: 0.03, curva: 'C', In: 16 });
  assert.equal(a.cumpleUL, true); assert.equal(a.cumple, false); assert.equal(a.tabla, true);
  assert.match(txt(QH.qhTNdif({ Zs: 5, Ia: 0.03, lim: a.lim, tabla: a.tabla })), /doble protección diferencial/);
  assert.equal(C.verificarTNDif({ Zs: 5, Ia: 0.03, doble: true }).cumple, true);
  assert.equal(C.verificarTNDif({ Zs: 90, Ia: 0.03, doble: true }).cumple, false);
  assert.equal(C.verificarTNDif({ Zs: 1.2, Ia: 0.03, curva: 'C', In: 16 }).cumple, true);
  // Sin el automático no se puede decir que cumple; sobre 80 Ω no cumple en ningún caso
  assert.equal(C.verificarTNDif({ Zs: 5, Ia: 0.03 }).cumple, null);
  assert.equal(C.verificarTNDif({ Zs: 90, Ia: 0.03 }).cumple, false);
});

test('puesta a tierra: el largo de barra propuesto cumple R = ρ / L', () => {
  const R = C.resistenciaElectrodo({ tipo: 'pica', rho: 100, L: 2 }); // 50 Ω
  const h = txt(QH.qhTierra({ tipo: 'pica', rho: 100, R, L: 2, criterios: [{ id: 'servicio', max: 20, cumple: false }] }));
  assert.match(h, /Barra de 5 m o más/);
  assert.match(h, /80 Ω/); // condiciones del punto 6.2
  assert.match(h, /RIC N°06, puntos 6\.1, 6\.2, 7\.3, 8\.3\.2/);
  assert.equal(QH.medidaElectrodo({ tipo: 'horizontal', rho: 100, Rmax: 20 }).L, 10);
  assert.equal(QH.medidaElectrodo({ tipo: 'placa', rho: 100, Rmax: 20 }).P, 4);
  // Solo falla la de protección: sugiere el diferencial de 30 mA
  const h2 = txt(QH.qhTierra({ tipo: 'pica', rho: 100, R: 50, criterios: [{ id: 'servicio', max: 80, cumple: true }, { id: 'proteccion', max: 1 / 0.3 * 50 / 50 * 10, cumple: false, texto: 'RTP' }] }));
  assert.match(h2, /30 mA/);
});

test('malla: el tamaño propuesto cumple y uno menor no', () => {
  const t = M.ejemploTaller().tierra;
  const r = M.tierra(t);
  const Rmax = r.R * 0.6;
  const g = M.mallaParaCumplir({ A: M.n(t.A), B: M.n(t.B), he: M.n(t.he, 0.6), s: M.n(t.ret, 1), Sc: r.Sc, rho: M.n(t.rhoManual), capas: t.capas || [], Rmax });
  assert.ok(g && g.R <= Rmax);
  const chico = M.tierra({ ...t, A: String(g.A * 0.9), B: String(g.B * 0.9) });
  assert.ok(chico.R > Rmax);
  const comp = M.tierra({ ...t, A: String(g.A), B: String(g.B) });
  assert.ok(Math.abs(comp.R - g.R) < 1e-9);
});

test('ducto y bandeja: el tamaño propuesto deja el llenado dentro del límite', () => {
  const r = C.ocupacionDucto({ dDucto: 20, conductores: [{ cantidad: 10, diametro: 5 }] });
  const h = txt(QH.qhDucto({ Acond: r.Acond, pct: r.pct, limite: r.limite, dDucto: 20 }));
  assert.match(h, /ducto de 28 mm/);
  assert.ok(C.ocupacionDucto({ dDucto: 28, conductores: [{ cantidad: 10, diametro: 5 }] }).cumple);
  assert.ok(!C.ocupacionDucto({ dDucto: 27, conductores: [{ cantidad: 10, diametro: 5 }] }).cumple);
  const b = M.bandeja({ ancho: 100, alto: 50, cables: [{ D: 20, n: 8 }] }); // 2.513 / 5.000 = 50 %
  const hb = txt(QH.qhBandeja({ ...b, ancho: 100, alto: 50 }));
  assert.match(hb, /126 mm de ancho/);
  assert.ok(M.bandeja({ ancho: 126, alto: 50, cables: [{ D: 20, n: 8 }] }).cumple);
});

test('inversor: propone los paneles por string y strings por MPPT que sí cumplen', () => {
  const base = { Wp: 550, Voc: 49.9, Vmp: 41.96, Isc: 14, Imp: 13.11, coefVoc: -0.275, coefP: -0.35, Tmin: -5, Tcel: 70, Np: 1, nMppt: 2, Pac: 6, Vmax: 550, mpptMin: 80, mpptMax: 550, ImaxMppt: 13.5, IscMppt: 16.9 };
  const r = verificarInversor({ ...base, Ns: 11 });
  assert.equal(r.ok.vmax, false);
  const h = txt(QH.qhInversor({ r, Ns: 11, Np: 1, Isc: 14, IscMppt: 16.9, ImaxMppt: 13.5, Wp: 550, Pac: 6 }));
  assert.match(h, new RegExp(`Pon ${r.NsMax} paneles por string como máximo`));
  assert.ok(verificarInversor({ ...base, Ns: r.NsMax }).ok.vmax);
  // Dos strings en una entrada de 16,9 A de Isc: máximo 1 por MPPT
  const r2 = verificarInversor({ ...base, Ns: 6, Np: 2 });
  assert.equal(r2.ok.corriente, false);
  assert.match(txt(QH.qhInversor({ r: r2, Ns: 6, Np: 2, Isc: 14, IscMppt: 16.9, ImaxMppt: 13.5, Wp: 550, Pac: 6 })), /Conecta 1 string por entrada MPPT como máximo/);
  assert.ok(verificarInversor({ ...base, Ns: 6, Np: 1 }).ok.corriente);
});

test('fusible de string sobre la corriente inversa del módulo', () => {
  const p = proteccionesDC({ Isc: 18, Voc: 49.6, Ns: 10, Np: 3, Irev: 25 });
  assert.equal(p.fusibleOk, false);
  const h = txt(QH.qhFusibleFV({ fusible: p.fusible, fusibleMin: p.fusibleMin, Irev: 25, Np: 3 }));
  assert.match(h, /2 strings por entrada MPPT/);
});

test('árbol de tableros: la sección que propone deja el tramo dentro del límite', () => {
  const d = { fuente: { modo: 'empalme', tri: true, U: 380, Ik: 10 }, nodos: [
    { id: 'tg', padre: null, nombre: 'TG', tipo: 'tablero', fases: 'tri', L: 10, S: 16, material: 'cu', fd: 1 },
    { id: 'c1', padre: 'tg', nombre: 'Bomba', tipo: 'circuito', fases: 'mono', L: 80, S: 2.5, material: 'cu', kW: 2.5, fp: 1 },
  ] };
  const r = T.calcularArbol(d);
  assert.ok(r.fallas.includes('c1'));
  const a = T.arreglarCaida(d.nodos[1], r.res.c1);
  assert.ok(a.S > 2.5);
  const d2 = { ...d, nodos: [d.nodos[0], { ...d.nodos[1], S: a.S }] };
  assert.ok(T.calcularArbol(d2).res.c1.ok);
  const d3 = { ...d, nodos: [d.nodos[0], { ...d.nodos[1], L: Math.floor(a.Lmax * 10) / 10 }] };
  assert.ok(T.calcularArbol(d3).res.c1.ok);
});

test('verificación inicial y puesta a tierra medida: explica cada valor fuera de rango', () => {
  const m = { prot: 'C16', zs: '1,6', aFT: '0,2', tdis: '450', caida: '6' };
  const e = evaluarCircuito(m);
  const h = txt(QH.qhMedicionCircuito(e, m));
  for (const x of [/Aislación bajo 0,5 MΩ/, /Zs sobre 1,38 Ω/, /curva C sirve hasta 10 A/, /Diferencial lento/, /Caída de tensión sobre 5 %/]) assert.match(h, x);
  const s = evaluarSPT({ rFinal: '35', uso: 'servicio' });
  assert.match(txt(QH.qhSPT(s)), /35 Ω/);
  assert.match(txt(QH.qhSPT(s)), /20 Ω/);
});

test('recintos bajo el mínimo: dice cuántos agregar y dónde', () => {
  const h = txt(QH.qhRecintos([{ nombre: 'Cocina', nC: 1, nE: 1, min: { centros: 1, enchufes: 3, ref: 'RIC N°10, 5.2.2' } }]));
  assert.match(h, /Cocina: agrega 2 enchufes \(RIC N°10, 5\.2\.2\)/);
});

test('cada pantalla con resultados "no cumple" muestra el recuadro', () => {
  const usa = (f, re) => assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), re, f);
  usa('app.js', /QH\.qhCaida\(/); usa('app.js', /QH\.qhTNaut\(/); usa('app.js', /QH\.qhTT\(/); usa('app.js', /QH\.qhTNdif\(/);
  usa('app.js', /QH\.qhTierra\(/); usa('app.js', /QH\.qhDucto\(/); usa('app.js', /QH\.qhAislamiento\(/); usa('app.js', /QH\.qhProteccionConductor\(/);
  usa('app.js', /QH\.qhInversor\(/); usa('app.js', /QH\.qhFusibleFV\(/); usa('app.js', /QH\.qhCaidaDC\(/);
  usa('memoria-ui.js', /QH\.qhFP\(/); usa('memoria-ui.js', /QH\.qhBandeja\(/); usa('memoria-ui.js', /qhMalla\(/);
  usa('fv-ui.js', /QH\.qhInversor\(/); usa('tableros-ui.js', /arreglarCaida/); usa('asistente.js', /qhRecintos\(/);
  usa('verificacion-ui.js', /qhMedicionCircuito/); usa('sw.js', /que-hacer\.js/);
});

test('TN con automático: la corriente del mensaje es la misma del criterio (220 V / Zs)', () => {
  // C16 con Zs 1,42 Ω: 220 / 1,42 = 155 A < 160 A. Antes mostraba 164 A (con 1,06) y decía que no alcanzaba.
  const h = txt(QH.qhTNaut({ Zs: 1.42, curva: 'C', In: 16 }));
  assert.match(h, /sería 155 A/);
  assert.match(h, /necesita 160 A/);
  for (let Zs = 1.38; Zs < 1.46; Zs += 0.01) {
    const m = txt(QH.qhTNaut({ Zs, curva: 'C', In: 16 })).match(/sería ([\d.]+) A/);
    assert.ok(Number(m[1].replace('.', '')) < 160, `Zs ${Zs}`);
  }
});
