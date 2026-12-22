// Alimentador de un grupo de motores (RIC N°07, 5.5.5 a 5.5.10) y el campo «filas» con que se ingresan los motores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../calc.js';
import * as D from '../data.js';
import { calcsGrupoMotores, motoresDelGrupo } from '../calcs-grupo.js';
import { filasHTML, valoresFilas, filaNueva, escribirFila, agregarFila, quitarFila, copiar } from '../filas.js';
import { guardarEnHistorial, detalleDatos } from '../historial.js';
import { seccionAyuda, buscarManual } from '../manual.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
const fmt = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (v) => { if (v == null || v === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const [calc] = calcsGrupoMotores({ fmt, ok: (b) => (b ? '[CUMPLE]' : '[NO CUMPLE]'), ref: (t) => t, secLabel: (s) => `${fmt(s)} mm²` });
const campoMotores = calc.fields.find((f) => f.id === 'motores');
const valores = (raw) => Object.fromEntries(calc.fields.map((f) => [f.id, f.type === 'filas' ? valoresFilas(f, raw[f.id] ?? f.def, num) : f.type === 'seg' || f.type === 'select' ? raw[f.id] ?? f.def : num(raw[f.id] ?? f.def)]));
const texto = (raw) => calc.calc(valores(raw)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const motor = (o) => ({ ...filaNueva(campoMotores), ...o });

const grupo = (motores, otras) => C.alimentadorMotores({ motores: motores.map((m) => ({ n: 1, regimen: 'permanente', kp: 7, ...m })), otras });

test('motores permanentes: la suma más el 25 % del mayor (5.5.5)', () => {
  const r = grupo([{ I: 10 }, { I: 20 }, { I: 5 }]);
  near(r.I, 40); near(r.suma, 35); near(r.Iarr, 155); // parte el de 20 A a 7 veces, con los otros en marcha
  near(grupo([{ I: 20, n: 3 }]).I, 65); // tres iguales: el 25 % es de uno solo
  near(grupo([{ I: 10 }, { I: 20 }], 8).I, 43); // las otras cargas se suman completas
});

test('con motores no permanentes: permanentes + factor de la tabla 7.1 + 25 % del mayor (5.5.6)', () => {
  const f = D.FACTORES_MOTOR.intermitente.f;
  near(f[1], 0.85); near(f[2], 0.9); // períodos de 15 y de 30 a 60 minutos
  near(grupo([{ I: 20 }, { I: 10 }, { I: 15, regimen: 'intermitente', periodo: 1 }]).I, 30 + 15 * 0.85 + 5);
  // Si el mayor es el no permanente, su 25 % va con el factor aplicado
  near(grupo([{ I: 20 }, { I: 10 }, { I: 40, regimen: 'intermitente', periodo: 1 }]).I, 30 + 34 + 8.5);
});

test('un solo motor: 1,25 si es permanente (5.5.2) y solo el factor de la tabla si no lo es (5.5.3)', () => {
  near(grupo([{ I: 20 }]).I, 25);
  near(grupo([{ I: 20, regimen: 'intermitente', periodo: 2 }]).I, 18);
});

test('motores enclavados: manda el grupo de más corriente y no se suman entre sí (5.5.7)', () => {
  const igual = grupo([{ I: 20, enclav: 'A' }, { I: 20, enclav: 'B' }]);
  near(igual.I, 25); near(igual.suma, 20);
  const r = grupo([{ I: 12 }, { I: 20, enclav: 'A' }, { I: 30, enclav: 'B' }], 4);
  near(r.I, 12 + 30 + 7.5 + 4); near(r.suma, 46); near(r.Iarr, 226);
  assert.equal(r.elegida.grupo, 'B'); assert.equal(r.combos.length, 2);
  assert.equal(C.alimentadorMotores({ motores: [{ n: 0, I: 5 }] }), null);
});

test('la sección deja sitio para una protección que no pase de la capacidad del conductor (RIC N°03, 5.2.2)', () => {
  const capacidad = (S) => ({ 10: 40, 16: 55, 25: 88 }[S]);
  const lista = [10, 16, 25];
  // 52 A caben en 16 mm² (55 A), pero no hay calibre entre 52 y 55 A: sube a 25 mm² con 63 A
  assert.deepEqual(C.seccionConProteccion({ I: 52, lista, capacidad, calibres: [40, 50, 63, 80] }), { S: 25, Iz: 88, In: 63 });
  // Si lo que funciona a la vez es menos que I, basta un calibre que lo deje pasar
  assert.deepEqual(C.seccionConProteccion({ I: 52, suma: 45, lista, capacidad, calibres: [40, 50, 63, 80] }), { S: 16, Iz: 55, In: 50 });
  assert.equal(C.seccionConProteccion({ I: 100, lista, capacidad, calibres: [100] }), null);
  for (let I = 5; I < 200; I += 7) {
    const r = C.seccionConProteccion({ I, capacidad: (S) => S * 5 });
    assert.ok(r.In <= r.Iz && r.In >= I && r.Iz >= I, `${I} A`);
  }
});

test('ejemplo: sala de máquinas con dos bombas, un ventilador y un compresor intermitente', () => {
  const t = texto(calc.ejemplo);
  assert.match(t, /66,9 A para el alimentador/); // 38,5 + 18,7 + 4,675 + 5
  assert.match(t, /25 % del motor de mayor potencia: Compresor, 22 A × 0,85 \(5\.5\.6 c\)/);
  assert.match(t, /Sección de cada fase 16 mm²/);
  assert.match(t, /Calibre 80 A curva C/);
  assert.match(t, /80 A ≤ 88 A \[CUMPLE\]/);
  assert.match(t, /Corriente al partir el motor que más pide, con los demás en marcha 156 A/);
  assert.match(t, /Protección de asimetría obligatoria en los motores de 5 HP o más/);
  assert.match(t, /otras cargas entran completas \(RIC N°03, 6\.1\).*solo alumbrado/);
  assert.match(t, /Criterio: el RIC pide que la protección no pase de la capacidad/); // el calibre no sale del texto del RIC
  assert.doesNotMatch(t, /NaN|undefined|Infinity/);
});

test('la corriente de placa manda; sin ella se estima con la potencia y se avisa (5.3.1)', () => {
  const v = valores({ ...calc.ejemplo, unidad: 'HP', motores: [motor({ Pot: '10' }), motor({ Pot: '10', I: '14' })] });
  const [a, b] = motoresDelGrupo(v);
  near(a.PkW, 7.46); assert.equal(a.estimada, true); near(a.I, C.corrienteMotor({ PkW: 7.46, V: 380, fp: 0.85, eta: 0.88, sistema: 'tri' }));
  assert.equal(b.estimada, false); assert.equal(b.I, 14);
  assert.match(texto({ ...calc.ejemplo, motores: [motor({ Pot: '4' })] }), /es estimada.*5\.3\.1.*pide dimensionar con la corriente de la placa/);
  assert.equal(calc.calc(valores({ motores: campoMotores.def })), null); // sin datos no hay resultado
});

test('casos con aviso: un solo motor, enclavamientos y partidas que no caben en curva D', () => {
  assert.match(texto({ ...calc.ejemplo, motores: [motor({ I: '15' })] }), /Con un solo motor rigen los puntos 5\.5\.2 y 5\.5\.3/);
  const e = texto({ ...calc.ejemplo, motores: [motor({ I: '15', enclav: 'A' }), motor({ I: '18', enclav: 'B' })] });
  assert.match(e, /Enclavamientos \(5\.5\.7\)/); assert.match(e, /Con el grupo B funcionando .* manda/);
  // El conductor de un subalimentador puede partir en 2,5 mm² y el de un alimentador en 4 mm² (RIC N°03, 5.1.2)
  const chico = { ...calc.ejemplo, otras: '', L: '', motores: [motor({ I: '4' }), motor({ I: '3' })] };
  assert.match(texto(chico), /Sección de cada fase 4 mm²/);
  assert.match(texto({ ...chico, alim: 'subalimentador' }), /Sección de cada fase 2,5 mm²/);
  // Partida directa de 12 veces: el calibre se elige por el conductor, y se avisa que el magnético no la deja pasar
  assert.match(texto({ ...calc.ejemplo, kIa: '12', otras: '', motores: [motor({ I: '60' })] }), /ni una curva D|caja moldeada/);
});

test('filas: agregar, escribir, quitar y convertir los números', () => {
  const raw = { motores: copiar(campoMotores.def) };
  agregarFila(raw, campoMotores);
  assert.equal(raw.motores.length, 2);
  assert.ok(escribirFila(raw, 'motores.1.I', '8,5'));
  assert.equal(escribirFila(raw, 'motores.7.I', '1'), false); // esa fila no existe
  assert.equal(valoresFilas(campoMotores, raw.motores, num)[1].I, 8.5);
  assert.equal(valoresFilas(campoMotores, raw.motores, num)[1].regimen, 'permanente');
  quitarFila(raw, campoMotores, 0); assert.equal(raw.motores.length, 1); assert.equal(raw.motores[0].I, '8,5');
  quitarFila(raw, campoMotores, 0); assert.equal(raw.motores.length, 1); // siempre queda una
  assert.equal(campoMotores.def[0].I, ''); // los valores iniciales no se tocan
  const chica = { ...campoMotores, max: 2 };
  const tope = { motores: [{}, {}] }; agregarFila(tope, chica); assert.equal(tope.motores.length, 2);
  assert.match(filasHTML(chica, tope.motores), /Máximo 2/);
});

test('filas: el formulario lleva la clave de cada dato, escapa el texto y muestra el período solo si corresponde', () => {
  const h = filasHTML(campoMotores, [motor({ nombre: '<b>"Bomba"</b>' }), motor({ regimen: 'intermitente' })]);
  assert.match(h, /data-fc="motores\.0\.nombre" value="&lt;b&gt;&quot;Bomba&quot;&lt;\/b&gt;"/);
  assert.doesNotMatch(h, /data-fc="motores\.0\.periodo"/);
  assert.match(h, /data-fc="motores\.1\.periodo"/);
  assert.match(h, /data-fila-quitar="motores\.1"/); assert.match(h, /data-fila-agregar="motores"/);
  assert.doesNotMatch(filasHTML(campoMotores, [motor({})]), /data-fila-quitar/); // con una sola no se puede quitar
});

test('historial: guarda una copia de las filas y resume cuántas hay', () => {
  const state = {}; const raw = copiar(calc.ejemplo);
  const e = guardarEnHistorial(state, { calc: calc.id, titulo: calc.titulo, icon: calc.icon, valores: raw, resumen: '66,9 A', detalle: detalleDatos(calc, raw) });
  raw.motores[0].I = '99';
  assert.equal((e ?? state.historial[0]).valores.motores[0].I, '15');
  assert.match(String(state.historial[0].detalle), /Motores: 3/);
});

test('está registrada en la app, el inicio, el manual y el modo sin conexión', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /\.\.\.calcsGrupoMotores\(/); assert.match(app, /'motor', 'motor-grupo'/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['filas.js', 'calcs-grupo.js']) assert.ok(sw.includes(`'./${f}'`), f);
  assert.equal(seccionAyuda('motor-grupo', 'motores'), 'motores');
  assert.ok(buscarManual('grupo de motores').some((s) => s.id === 'motores'));
});
