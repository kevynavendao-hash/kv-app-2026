import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../memoria.js';
import * as P from '../pasos.js';
import * as Q from '../factor-potencia.js';
import { figuraBanco, svgBanco, escalonesBanco } from '../banco-esquema.js';
import { unilinealArbol } from '../unilineal-arbol.js';
import { calcularInstalacion } from '../instalacion.js';
import { diagramaUnilineal } from '../unilineal.js';
import { PROTECCIONES } from '../data.js';

const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);

test('circuito del banco a mano: 40 kvar a 380 V → 60,8 A, 135 % = 82 A, protección 100 A curva D (RIC N°07, 6.2.4 a 6.2.6)', () => {
  const c = Q.circuitoBanco({ kvar: 40, V: 380, protecciones: PROTECCIONES, secciones: [2.5, 4, 6, 10, 16, 25, 35], iz: (S) => ({ 2.5: 24, 4: 37, 6: 48, 10: 66, 16: 88, 25: 117, 35: 144 })[S] });
  cerca(c.In, 40000 / (Math.sqrt(3) * 380), 1e-9); // 60,77 A
  cerca(c.I135, 1.35 * c.In, 1e-9); // 82,04 A
  assert.equal(c.prot, 100);
  assert.equal(c.curva, 'D');
  assert.equal(c.S, 25); // B1 90 °C: 16 mm² = 88 A < 100 A; 25 mm² = 117 A
  assert.equal(Q.circuitoBanco({ kvar: 0, protecciones: PROTECCIONES }), null);
});

test('memoria del taller: banco de 40 kvar automático (5 + 5 + 10 + 10 + 10) en el T.G., 3×100 A y 25 mm² en D1 a 20 °C', () => {
  const r = M.calcularMemoria(M.ejemploTaller());
  const b = P.bancoMemoria(r);
  assert.equal(b.tablero, 'tg');
  cerca(b.Qc, 32.14, 0.01);
  assert.equal(b.kvar, 40);
  assert.deepEqual(b.escalones.pasos, [5, 5, 10, 10, 10]);
  assert.equal(b.prot, 100);
  assert.equal(b.S, 25); // tabla 4.4, 90 °C, D1: 16 mm² = 89 A, 25 mm² = 113 A
  assert.equal(b.Iz, 113);
  cerca(b.fpFinal, 0.967, 0.001);
});

test('sin banco marcado o con FP que cumple, no hay banco', () => {
  const m = M.ejemploTaller(); m.datos.banco = false;
  assert.equal(P.bancoMemoria(M.calcularMemoria(m)), null);
  const tierra = M.ejemploTaller().tierra;
  assert.equal(P.bancoMemoria(M.calcularMemoria(P.ejemploLocal({ med: tierra.med, capas: tierra.capas }))), null);
});

test('unilineal de la memoria: el banco cuelga del T.G. con su protección y no se numera como circuito', () => {
  const m = M.ejemploTaller(); const r = M.calcularMemoria(m);
  const u = P.unilinealDesdeMemoria(m, r);
  const n = u.d.nodos.find((x) => x.banco);
  assert.equal(n.padre, 'tg'); assert.equal(n.In, 100); assert.equal(n.curva, 'D'); assert.equal(n.S, 25);
  const svg = unilinealArbol(u.d, u.r, { escala: 1 });
  assert.ok(svg.includes('Banco condensad.'));
  assert.ok(svg.includes('40 kvar automático'));
  assert.ok(svg.includes('3×100 A'));
  assert.ok(svg.includes('5 esc.'));
});

test('esquema del banco: Q0, un escalón con protección y contactor por cada paso, regulador si es automático', () => {
  const f = figuraBanco({ kvar: 40, pasos: [5, 5, 10, 10, 10], V: 380, prot: 100, curva: 'D', S: 25, In: 60.8, I135: 82 });
  const textos = f.fig.filter((x) => x.t === 'tx').map((x) => x.s);
  assert.ok(textos.includes('Q0  3×100 A curva D'));
  for (let i = 1; i <= 5; i++) { assert.ok(textos.includes(`Q${i}`)); assert.ok(textos.includes(`KM${i}`)); }
  assert.ok(textos.includes('cos φ'));
  // 5 kvar: 7,6 A → 1,35 · 7,6 = 10,3 A → 16 A; 10 kvar: 15,2 A → 20,5 A → 25 A
  assert.deepEqual(escalonesBanco({ kvar: 40, pasos: [5, 10] }).map((e) => e.prot), [16, 25]);
  // Banco fijo: sin contactores ni regulador, Q0 lo protege
  const g = figuraBanco({ kvar: 15, V: 380 });
  const tg = g.fig.filter((x) => x.t === 'tx').map((x) => x.s);
  assert.ok(!tg.some((s) => /^KM/.test(s)) && !tg.includes('cos φ'));
  assert.ok(tg.includes('Q0  3×32 A curva D'));
  assert.ok(svgBanco({ kvar: 15 }).startsWith('<svg'));
});

test('Nueva instalación trifásica con banco: salida propia sin diferencial, 3 módulos más y aviso', () => {
  const p = { tipo: 'comercio', sistema: 'tri', canalizaciones: ['embutido'], largoAlimentador: 20, largoCircuito: 15, temp: 30, recintos: [{ tipo: 'oficina', area: 40 }], equipos: [{ nombre: 'Motor', W: 4000, motor: true }] };
  const sin = calcularInstalacion(p);
  const con = calcularInstalacion({ ...p, bancoKvar: 15 });
  assert.equal(sin.banco, null);
  assert.equal(con.banco.prot, 32); // 22,8 A · 1,35 = 30,8 A
  assert.equal(con.banco.S, 6); // A1, 90 °C: 4 mm² = 31 A < 32 A
  assert.equal(con.tablero.modulos, sin.tablero.modulos + 3);
  assert.ok(con.avisos.some((a) => a.includes('Banco de condensadores de 15 kvar')));
  assert.ok(diagramaUnilineal(con, { ...p, bancoKvar: 15 }).includes('Banco condensad.'));
  assert.ok(!diagramaUnilineal(sin, p).includes('Banco condensad.'));
  // Monofásico: no se dibuja y se avisa
  const mono = calcularInstalacion({ ...p, sistema: 'mono', bancoKvar: 5 });
  assert.equal(mono.banco, null);
  assert.ok(mono.avisos.some((a) => a.includes('solo en empalmes trifásicos')));
});
