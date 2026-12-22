// Sistema IT médico (RIC N°11, sección 3): transformador de aislación, circuitos y equipotencial.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as IT from '../it-medico.js';
import { calcsMedico } from '../calcs-medico.js';
import { valoresFilas } from '../filas.js';
import { seccionAyuda, buscarManual } from '../manual.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
const fmt = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (x) => { const n = parseFloat(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const [calc] = calcsMedico({ fmt, ok: (b) => (b ? '[CUMPLE]' : '[NO CUMPLE]'), ref: (t) => t, secLabel: (s) => `${fmt(s)} mm²` });
const valores = (raw) => Object.fromEntries(calc.fields.map((f) => [f.id, f.type === 'filas' ? valoresFilas(f, raw[f.id] ?? f.def, num) : f.type === 'select' ? raw[f.id] ?? f.def : num(raw[f.id] ?? f.def)]));
const texto = (o = {}) => calc.calc(valores({ ...calc.ejemplo, ...o })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const equipo = (VA, n = 1, tipo = 'it') => ({ nombre: '', tipo, VA, n });

test('límites del pliego: 0,5 a 10 kVA, 250 V, 25 m, 0,2 Ω y 4 mm² (3.8.4.2, 3.9.1.1, 3.9.1.4 y 3.9.1.6)', () => {
  assert.deepEqual(IT.LIMITES_IT, { kVAmin: 0.5, kVAmax: 10, Vmax: 250, Lmax: 25, Req: 0.2, Seq: 4, VAgrande: 5000, circuitos: 2 });
  assert.ok(IT.TRAFOS_IT.every(([S]) => S >= 0.5 && S <= 10));
  // El fusible previo pasa la corriente nominal del transformador a 220 V
  for (const [S, gG] of IT.TRAFOS_IT) assert.ok(gG > (S * 1000) / 220, `${S} kVA`);
});

test('salas de operaciones: un transformador por sala como mínimo (3.9.1.7)', () => {
  const r = IT.sistemaIT({ sala: 'operaciones', salas: 2, puestos: 1, equipos: [equipo(3350)] });
  near(r.kVA, 4.02); assert.equal(r.S, 5); assert.equal(r.n, 2); assert.equal(r.gG, 50); near(r.I, 22.73);
  assert.equal(r.circuitos, 4); assert.equal(r.enchufes, 12); // 2 circuitos y 6 enchufes por puesto
  // Aunque la carga de las dos quepa en uno, no se juntan
  assert.equal(IT.sistemaIT({ sala: 'operaciones', salas: 2, equipos: [equipo(500)] }).n, 2);
});

test('cuidados intensivos: los puestos se reparten sin dividir ninguno (3.9.1.6)', () => {
  const r = IT.sistemaIT({ sala: 'intensivo', salas: 1, puestos: 8, equipos: [equipo(300), equipo(100), equipo(50, 6), equipo(600)] });
  near(r.kVA, 1.56); assert.equal(r.n, 2); assert.equal(r.pt, 4); near(r.carga, 6.24); assert.equal(r.S, 6.3); assert.equal(r.enchufes, 48);
  for (const puestos of [1, 3, 5, 7, 11, 20]) for (const VA of [400, 1500, 3000, 4500]) {
    const x = IT.sistemaIT({ sala: 'intensivo', puestos, equipos: [equipo(VA)] });
    assert.ok(x.S <= 10 && x.S >= x.carga - 1e-9, `${puestos} × ${VA}`);
    assert.ok(x.n * x.pt >= puestos && Number.isInteger(x.pt)); // todos los puestos caben, enteros
  }
});

test('fuera del IT: mesa, rayos X, equipos de 5 kVA o más y no críticos (anexo 11.3.1)', () => {
  const r = IT.sistemaIT({ sala: 'operaciones', equipos: [equipo(1000), equipo(1000, 1, 'mesa'), equipo(2500, 1, 'rx'), equipo(5000), equipo(4999), equipo(200, 1, 'nocritico')] });
  assert.deepEqual(r.fuera.map((e) => e.motivo), ['mesa', 'rx', 'grande', 'nocritico']);
  assert.equal(r.VA, 5999);
  assert.equal(IT.sistemaIT({ sala: 'operaciones', equipos: [equipo(6000)] }).sinCarga, true);
  assert.equal(IT.sistemaIT({ sala: 'operaciones', equipos: [] }), null);
});

test('si un puesto no cabe en 10 kVA no se propone repartirlo: sobre el paciente actúa un solo transformador', () => {
  const r = IT.sistemaIT({ sala: 'operaciones', equipos: [equipo(4000, 3)] });
  near(r.kVA, 14.4); assert.equal(r.imposible, true); assert.equal(r.n, undefined);
  const t = texto({ equipos: [{ nombre: 'X', tipo: 'it', VA: '4500', n: '3' }] });
  assert.match(t, /no cabe en un transformador/); assert.match(t, /no se conectan en paralelo/);
});

test('conductores: el primario lleva completo el fusible y el secundario, la corriente nominal', () => {
  const c = IT.conductoresIT({ gG: 50, I: 22.7 });
  assert.equal(c.primario.S, 10); assert.ok(c.primario.Iz >= 50); assert.equal(c.secundario.S, 2.5); assert.ok(c.secundario.Iz >= 22.7);
});

test('equipotencial: 0,2 Ω como máximo y 4 mm² como mínimo (3.8.4.2)', () => {
  const r = IT.equipotencialIT({ L: 12, S: 4 });
  near(r.R, 0.054, 0.001); near(r.Lmax, 44.4, 0.1); assert.equal(r.cumple, true);
  assert.equal(IT.equipotencialIT({ L: 50, S: 4 }).cumple, false);
  assert.equal(IT.equipotencialIT({ L: 5, S: 2.5 }).cumple, false); // por la sección, aunque la resistencia alcance
});

test('ejemplo: dos pabellones, 2 transformadores de 5 kVA', () => {
  const t = texto();
  assert.match(t, /2 transformadores de 5 kVA/); assert.match(t, /3\.350 VA × 100 % \+ 20 % de reserva = 4,02 kVA/);
  assert.match(t, /Fusible previo de referencia gG de 50 A/);
  assert.match(t, /Mesa de operaciones: en circuitos comunes/); assert.match(t, /Arco en C: los rayos X/);
  assert.match(t, /doble aislación; conductor de protección .* 220 V; 24 V o menos; o diferencial tipo A o B de 30 mA/); // las cuatro opciones del 3.9.6.1
  assert.match(t, /100 kΩ o más en alterna, tensión de prueba de 25 V CC o menos/);
  assert.match(t, /baja de 50 kΩ/);
  // Lo que el RIC no fija va marcado
  assert.match(t, /Criterio: el RIC no da un método para la potencia/); assert.match(t, /Criterio: el transformador se protege solo contra cortocircuito/);
  assert.doesNotMatch(t, /NaN|undefined|Infinity/);
});

test('avisos: más de 25 m, secundario sobre 250 V y salas donde el pliego y su tabla guía no coinciden', () => {
  assert.match(texto({ L: '32' }), /el máximo es 25 m/);
  assert.match(texto({ V: '380' }), /no puede pasar de 250 V/);
  assert.match(texto({ sala: 'parto' }), /punto 3\.4\.4\.3 pone esta sala en el grupo 2, y la tabla guía del anexo 11\.3\.2 en el grupo 1/);
  assert.match(texto({ sala: 'resonancia' }), /en el grupo 1 y en el 2/);
  assert.match(texto({ sala: 'grupo1' }), /diferencial tipo A de hasta 30 mA \(3\.8\.1\.1\)/);
  // Cada sala da un resultado completo
  for (const sala of Object.keys(IT.SALAS_IT)) assert.doesNotMatch(texto({ sala }), /NaN|undefined|Infinity/, sala);
  assert.equal(calc.calc(valores({})), null); // sin equipos no hay resultado
});

test('está registrada en la app, el inicio, la ficha médica, el manual y el modo sin conexión', () => {
  const leer = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(leer('app.js'), /\.\.\.calcsMedico\(/);
  assert.match(leer('zonas.js'), /calcs: \[\['it-medico',/);
  assert.match(leer('instalacion.js'), /se dimensiona en la calculadora Sistema IT médico/);
  for (const f of ['it-medico.js', 'calcs-medico.js']) assert.ok(leer('sw.js').includes(`'./${f}'`), f);
  assert.equal(seccionAyuda('it-medico', 'calculadoras'), 'it-medico');
  assert.ok(buscarManual('sistema it').some((s) => s.id === 'it-medico'));
});
