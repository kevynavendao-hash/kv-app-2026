import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as AU from '../automatizacion.js';
import { ladderSVG, EJEMPLOS_LADDER } from '../automatizacion-ui.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('4-20 mA: 12 mA en un transmisor de 0 a 10 bar', () => {
  const r = AU.escalar({ senal: '4-20', desde: 'senal', x: 12, lo: 0, hi: 10, cuentas: 's7' });
  near(r.valor, 5); near(r.pct, 50); assert.equal(r.cuentas, 13824); assert.equal(r.diagnostico.nivel, 'ok');
  near(AU.escalar({ senal: '4-20', desde: 'valor', x: 2.5, lo: 0, hi: 10 }).senal, 8);
  near(AU.escalar({ senal: '0-10', desde: 'cuentas', x: 27648, lo: -20, hi: 80 }).valor, 80);
});

test('En los equipos que miden desde 0, los 4 mA ya son el 20 % de las cuentas', () => {
  const c = (cuentas, x, senal = '4-20') => AU.escalar({ senal, x, lo: 0, hi: 10, cuentas }).cuentas;
  // S7-200 (EM 231): 4 mA son 6.400 y 20 mA son 32.000. LOGO! (AM2): de 200 a 1.000. Arduino con 250 Ω y 5 V: de 205 a 1.023
  assert.deepEqual([4, 12, 20].map((x) => c('s7200', x)), [6400, 19200, 32000]);
  assert.deepEqual([4, 12, 20].map((x) => c('logo', x)), [200, 600, 1000]);
  assert.deepEqual([c('arduino', 4), c('arduino', 1, '1-5'), c('arduino', 20)], [205, 205, 1023]);
  assert.deepEqual([c('s7200', 0, '0-20'), c('logo', 5, '0-10'), c('s7', 4)], [0, 500, 0]);
  near(AU.escalar({ senal: '4-20', desde: 'cuentas', x: 6400, lo: 0, hi: 10, cuentas: 's7200' }).valor, 0);
});

test('4-20 mA: diagnóstico NAMUR NE 43', () => {
  assert.equal(AU.diagnostico('4-20', 0).nivel, 'falla');
  assert.equal(AU.diagnostico('4-20', 3.7).nivel, 'aviso');
  assert.equal(AU.diagnostico('4-20', 20.7).nivel, 'aviso');
  assert.equal(AU.diagnostico('4-20', 22).nivel, 'falla');
});

test('lazo de corriente: 24 V y transmisor de 12 V admite 600 Ω', () => {
  const r = AU.lazo({ Vfuente: 24, Vmin: 12, Rcarga: 250, largo: 300, seccion: 0.5 });
  near(r.Rmax, 600); near(r.Rcable, 21); assert.ok(r.ok);
});

test('PT100: valores de la tabla IEC 60751', () => {
  near(AU.rtdR(0), 100, 1e-9); near(AU.rtdR(100), 138.5055, 0.001); near(AU.rtdR(-100), 60.2558, 0.001);
  near(AU.rtdT(138.5055), 100, 0.001); near(AU.rtdT(60.2558), -100, 0.001); near(AU.rtdT(1385.055, 1000), 100, 0.001);
  near(AU.toleranciaRTD(100, 'B'), 0.8); near(AU.toleranciaRTD(100, 'A'), 0.35);
});

test('termocuplas: tabla NIST y unión fría', () => {
  near(AU.tcMV('K', 100), 4.096); near(AU.tcT('K', 20.644), 500); near(AU.tcT('J', 5.269), 100);
  const r = AU.termocupla({ tipo: 'K', mV: 3.096, Tamb: 25 });
  near(r.E, 4.096); near(r.T, 100);
});

test('cilindro neumático de 50 mm a 6 bar', () => {
  const r = AU.cilindro({ D: 50, p: 6, carrera: 200, ciclos: 10 });
  near(r.Fa, 6e5 * Math.PI * 0.025 ** 2 * 0.9, 0.01); // ≈ 1.060 N
  assert.equal(r.vast, 20);
  near(r.Vciclo, (Math.PI * 0.025 ** 2 + Math.PI * (0.025 ** 2 - 0.01 ** 2)) * 0.2 * (7.013 / 1.013) * 1000, 1e-6);
  near(AU.diametroMinimo({ F: 600, p: 6 }).D, 46.07, 0.01); assert.equal(AU.diametroMinimo({ F: 600, p: 6 }).Dnorm, 50);
});

test('cilindro hidráulico: velocidad y potencia de la bomba', () => {
  const r = AU.hidraulico({ D: 63, d: 36, p: 150, Q: 20 });
  near(r.va, 20 / 60000 / (Math.PI * 0.0315 ** 2), 1e-9);
  near(r.Phid, 5); near(r.Pmotor, 5 / 0.85);
});

test('IP: subred, máscara y misma red', () => {
  const r = AU.subred({ ip: '192.168.0.10', prefijo: 24 });
  assert.equal(r.red, '192.168.0.0'); assert.equal(r.broadcast, '192.168.0.255'); assert.equal(r.hosts, 254); assert.ok(r.privada);
  assert.equal(AU.mascaraAPrefijo('255.255.255.192'), 26); assert.equal(AU.mascaraAPrefijo('255.0.255.0'), null);
  assert.equal(AU.subred({ ip: '10.0.0.77', prefijo: 26 }).primera, '10.0.0.65');
  assert.equal(AU.mismaRed('192.168.0.10', '192.168.1.20', 24), false);
  assert.equal(AU.ipv4('300.1.1.1'), null);
});

test('Modbus: dirección del manual y tiempo de trama', () => {
  const r = AU.direccionModbus(40001); assert.equal(r.offset, 0); assert.match(r.tabla.fc, /03/);
  assert.equal(AU.direccionModbus(30010).offset, 9);
  near(AU.tramaRTU({ baudios: 9600, bytes: 8 }).tTrama, (11.5 * 11) / 9.6, 1e-6);
});

test('ISA 5.1: tags habituales', () => {
  assert.deepEqual(AU.decodificarTag('TIC-101'), { variable: 'Temperatura', modif: [], funciones: ['Indicador', 'Controlador'], lazo: '101' });
  assert.deepEqual(AU.decodificarTag('PDT-205').modif, ['diferencial']);
  assert.deepEqual(AU.decodificarTag('LSHH').funciones, ['Interruptor (switch)', 'Alto', 'Alto']);
  assert.deepEqual(AU.decodificarTag('LSL-1').funciones, ['Interruptor (switch)', 'Bajo']);
  assert.equal(AU.decodificarTag('12-AB'), null);
  // Protecciones que actúan solas (nota 12), sistema instrumentado de seguridad (nota 28) y ejes de una vibración
  for (const t of ['FSV', 'PSV', 'TSV']) assert.deepEqual(AU.decodificarTag(t).funciones, ['Válvula de seguridad o alivio'], t);
  assert.deepEqual(['PSE-1', 'TSE-1', 'PSL-1'].map((t) => AU.decodificarTag(t).funciones[0]), ['Disco de ruptura', 'Eslabón fusible', 'Interruptor (switch)']);
  assert.deepEqual(['PZT-10', 'VZT-10', 'ZT-10'].map((t) => AU.decodificarTag(t).modif), [['sistema instrumentado de seguridad'], ['eje Z'], []]);
  // Después de un interruptor o una alarma, la letra es un estado o un límite
  assert.deepEqual(['ZSC-109', 'ZSO-109', 'ZSH-109', 'PDAD-7', 'YL-3'].map((t) => AU.decodificarTag(t).funciones.at(-1)), ['Cerrada', 'Abierta', 'Abierta (alto)', 'Desviación', 'Luz piloto']);
  assert.deepEqual(AU.decodificarTag('TJR-3').funciones, ['Exploración (scan)', 'Registrador']);
});

test('ISA 5.1-2024: cada letra tiene significado y la ficha explica los símbolos de la tabla 2', () => {
  assert.equal(AU.ISA_LETRAS.map(([l]) => l).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  for (const [l, a, ...b] of AU.ISA_LETRAS) assert.ok(a && (b.some(Boolean) || l === 'F'), l);
  const ficha = fs.readFileSync(new URL('../automatizacion-ui.js', import.meta.url), 'utf8');
  assert.match(ficha, /IS\.sis\}<small>Rombo dentro de un cuadrado<\/small><\/td><td>Sistema instrumentado de seguridad/);
  assert.match(ficha, /pantalla compartida: PLC, DCS/); assert.match(ficha, /ISA-5\.1-2024/); assert.match(ficha, /ISA-5\.4-1991/);
});

test('ladder: cada ejemplo dibuja un SVG con sus bobinas', () => {
  for (const e of EJEMPLOS_LADDER) {
    const s = ladderSVG(e.peldanos);
    assert.match(s, /^<svg/);
    for (const p of e.peldanos) assert.ok(s.includes(p.bobina.dir));
  }
});
