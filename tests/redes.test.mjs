import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../redes.js';
import * as D from '../redes-dibujos.js';
import * as C from '../redes-calculo.js';
import * as T from '../redes-datos.js';
import { rutaRedes, laminaDe } from '../redes-ui.js';
import { hoja } from '../esquemas-svg.js';
import { MANUAL, seccionAyuda } from '../manual.js';
import { indice, buscarEnApp } from '../buscar-app.js';

const RAIZ = new URL('../', import.meta.url);
const leer = (f) => fs.readFileSync(new URL(f, RAIZ), 'utf8');
const una = R.redPorId;
const ids = R.REDES.map((r) => r.id);
const casos = una('casos').casos;
const caso = (id) => casos.find((c) => c.id === id);
const svgCompleto = (s, quien, minimo = 40) => {
  assert.match(s, new RegExp(`^<svg [^>]*viewBox="0 0 400 \\d+"[^>]*role="img" aria-label="[^"]{${minimo},}"`), quien);
  assert.doesNotMatch(s, /NaN|undefined|null|\[object/, quien);
  for (const t of ['g', 'text', 'svg']) assert.equal(s.split(`<${t}`).filter((x) => /^[ >]/.test(x)).length, s.split(`</${t}>`).length - 1, `${quien}: <${t}> sin cerrar`);
};

// ============================== CONTENIDO ==============================
test('Hay 12 fichas en tres grupos, y cada una está completa', () => {
  assert.deepEqual(ids, ['topologias', 'ip', 'cables', 'profinet', 'profibus', 'rs485', 'modbus-tcp', 'campo', 'nube', 'comparar', 'diagnostico', 'casos']);
  assert.deepEqual(R.REDES.map((r) => r.n), ids.map((_, i) => String(i + 1).padStart(2, '0')));
  assert.deepEqual([...new Set(R.REDES.map((r) => r.grupo))], R.GRUPOS_REDES.map((g) => g.id));
  for (const r of R.REDES) {
    for (const k of ['titulo', 'sub', 'claves', 'resumen']) assert.ok(r[k], `${r.id}: falta ${k}`);
    assert.ok(r.enlaces.length, r.id);
    if (r.casos) continue;
    assert.ok(r.datos.length >= 5 && r.dibujos.length && r.partes.length >= 2 && r.ric.length && r.fuentes.length, r.id);
    for (const p of r.partes) assert.ok(p.t && (p.p || p.ul || p.ol || p.tabla), `${r.id}: ${p.t}`);
    for (const f of r.fallas) { assert.equal(f.length, 3, r.id); for (const t of f) assert.doesNotMatch(t, /\.$/, `${r.id}: la pantalla pone el punto en «${t}»`); }
    for (const { tabla } of r.partes.filter((p) => p.tabla)) for (const f of tabla.filas) assert.equal(f.length, tabla.cab.length, r.id);
  }
  assert.deepEqual(casos.map((c) => c.id), ['maquina', 'medidores', 'panel', 'inversores']);
  for (const c of casos) {
    assert.ok(c.pasos.length >= 5 && c.errores.length >= 3 && c.ric.length >= 3 && c.fuentes.length, c.id);
    for (const f of c.tabla.filas) assert.equal(f.length, c.tabla.cab.length, c.id);
  }
});

test('Los textos no usan rayas ni llaman buena práctica a nada', () => {
  for (const f of ['redes.js', 'redes-datos.js', 'redes-ui.js', 'redes-calculo.js', 'redes-dibujos.js']) assert.doesNotMatch(leer(f), /—|buena práctica/i, f);
});

test('Cada nota cita pliego y punto, o dice que es analogía, criterio o ayuda de la app', () => {
  const punto = /(?:RIC N°\d\d|RGR N°\d\d\/\d{4}), (?:tabla |anexo |sección )?\d/;
  const etiqueta = /^(Analogía|Criterio|En la app): /;
  for (const r of R.REDES) {
    assert.equal(new Set(r.ric).size, r.ric.length, `${r.id}: nota repetida`);
    for (const c of r.casos || []) assert.equal(new Set(c.ric).size, c.ric.length, `${c.id}: nota repetida`);
    for (const t of R.notasDe(r)) {
      assert.ok(etiqueta.test(t) || (punto.test(t) && /^[A-ZÁÉÍÓÚÑ][^:.(<]{1,60}: /.test(t)), `${r.id}: «${t.slice(0, 70)}»`);
      if (/^Analogía: /.test(t)) assert.match(t, punto, `${r.id}: la analogía dice de qué punto sale`);
      // Ningún punto suelto: siempre con su pliego
      const resto = t.replace(/(?:RIC N°\d\d|RGR N°\d\d\/\d{4}),(?: ?(?:y|a|o|,))*(?: ?\d+(?:\.\d+)+(?: ?(?:y|a|o|,))*)+/g, '');
      assert.doesNotMatch(resto, /\d+\.\d+\.\d+/, `${r.id}: punto sin pliego en «${t.slice(0, 70)}»`);
    }
  }
});

test('Lo que el RIC exige está como norma, completo y no como criterio', () => {
  const norma = (r) => r.ric.filter((t) => !/^(Criterio|Analogía|En la app)/.test(t)).join(' ');
  const cables = norma(una('cables'));
  // Canalización de datos y fuerza: los puntos del RIC N°04, con sus excepciones
  for (const n of ['5.27', '7.1.6 y 7.1.7', '7.10.24', '7.7.8', '7.11.10.3 y 7.12.3', '7.8.5', '5.33']) assert.ok(cables.includes(`RIC N°04, ${n})`), n);
  assert.match(cables, /salvo que el cable de datos tenga un blindaje puesto a tierra\. También se acepta con un separador/);
  assert.match(cables, /interferencias y las tensiones peligrosas/);
  assert.match(cables, /no se cruzan con el electrodo ni corren paralelos a 5 m o menos[^']*\(RIC N°13, 14\.1\.10\.1 y 14\.1\.10\.4\)/);
  // La medida en milímetros no es del RIC, y se dice
  assert.match(una('cables').ric.join(' '), /Criterio: el RIC pide separar y distanciar, sin dar una medida/);
  // Circuito de los equipos del tablero
  for (const id of ['profinet', 'profibus', 'rs485', 'campo']) assert.match(norma(una(id)), /circuitos independientes, con una protección de 10 A como máximo y de la capacidad de ruptura adecuada \(RIC N°02, 6\.2\.15\)/, id);
  // Parada de emergencia con sus tres alcances (RIC N°07, 5.4.9)
  const maquina = norma(caso('maquina'));
  assert.match(maquina, /es obligatoria cuando el motor implica un riesgo mecánico/);
  assert.match(maquina, /bandas transportadoras, cada 20 m como máximo, en los juegos mecánicos y en las demás máquinas con rodillos o elementos cortantes \(RIC N°07, 5\.4\.9\)/);
  // Inversores: protocolo con sus dos opciones, tiempos y respuesta a la falla
  const inv = norma(caso('inversores'));
  for (const n of ['12.3', '16.3.1', '16.3.2 y 16.3.3', '16.3.4', '16.3.5', '16.2, 16.4.1 y 16.4.3']) assert.ok(inv.includes(`RGR N°02/2024, ${n})`), n);
  assert.match(inv, /Protección de potencia inversa: es obligatoria además del control/);
  assert.match(inv, /ventana de 1 segundo/); assert.match(inv, /ventana de 5 segundos/); assert.match(inv, /RIC N°09, 6\.7\.2/); assert.match(inv, /o en 2 si la generación pasa de 1\.500 kW, con un ajuste de hasta el 2 % de la potencia nominal \(RIC N°09, 6\.7\.3\)/); assert.match(inv, /RIC N°09, 6\.7\.4 y 6\.7\.5/);
  assert.match(norma(una('modbus-tcp')), /Modbus \(RTU, TCP\/IP o RS485\) o con un sistema basado en la norma IEC 61850/);
  // Donde el RIC no trata el tema, la ficha lo dice
  for (const id of ['topologias', 'ip', 'profinet', 'profibus', 'rs485', 'modbus-tcp', 'campo', 'nube', 'comparar']) assert.match(una(id).ric.join(' '), /Criterio: (?:en lo demás, )?el RIC no (?:trata|fija|exige)/, id);
});

test('Los datos de cada red son los de las guías, y los mismos en la ficha, la tabla y la herramienta', () => {
  const dato = (id, k) => una(id).datos.find(([x]) => x === k)[1];
  assert.match(dato('profibus', 'Largo por segmento'), /200 m a 1,5 Mbit\/s y 100 m a 12 Mbit\/s/);
  assert.equal(C.PROFIBUS_LARGOS.find((f) => f.v === '1500').m, 200);
  assert.equal(D.ALCANCES.find(([n]) => n === 'PROFIBUS DP')[1], C.PROFIBUS_LARGOS[0].m);
  assert.match(dato('profibus', 'Hilos'), /Rojo es B \(pin 3\) y verde es A \(pin 8\)/);
  assert.match(dato('cables', 'PROFINET'), /Amarillo 1, naranjo 2, blanco 3 y azul 6/);
  assert.match(dato('rs485', 'Equipos'), /32 sin repetidor\. Direcciones 1 a 247/);
  assert.match(dato('modbus-tcp', 'Desfase de 1'), /40108 del manual viaja como 107/);
  assert.equal(C.desplazamientoModbus(3, 40108), 107);
  assert.deepEqual(D.T568B, ['blanco-naranjo', 'naranjo', 'blanco-verde', 'azul', 'blanco-azul', 'verde', 'blanco-café', 'café']);
  // La T568A cambia los pares naranjo y verde de la T568B
  assert.deepEqual(D.T568A, D.T568B.map((c) => (c.includes('naranjo') ? c.replace('naranjo', 'verde') : c.replace('verde', 'naranjo'))));
  // Máximos de la tabla de funciones y de la calculadora
  const tabla = una('modbus-tcp').partes.find((p) => p.t === 'Funciones').tabla.filas;
  assert.deepEqual(tabla.map(([c, , m]) => [Number(c), Number(m.replace('.', ''))]), C.FUNCIONES_MODBUS.map((f) => [f.fn, f.max]));
  // Equipos por máscara
  for (const [p, , n] of una('ip').partes.find((x) => x.t === 'Máscaras más usadas').tabla.filas) assert.equal(Number(n.replace('.', '')), 2 ** (32 - Number(p.slice(1))) - 2, p);
});

test('La comparación y el diagnóstico tienen todas sus casillas', () => {
  for (const p of T.PROTOCOLOS) { for (const [k] of T.CAMPOS) assert.ok(p[k], `${p.id}: falta ${k}`); assert.ok(una(p.ficha), p.id); }
  assert.equal(new Set(T.PROTOCOLOS.map((p) => p.id)).size, T.PROTOCOLOS.length);
  for (const n of T.NECESIDADES) { assert.ok(n.txt && n.por && n.usa.length >= 1 && n.usa.length <= 2, n.id); for (const k of n.usa) assert.ok(T.protocoloPorId(k), `${n.id} → ${k}`); }
  for (const d of T.DIAGNOSTICO) { assert.ok(una(d.ficha), d.id); for (const [k] of T.SINTOMAS) assert.ok(d[k].length >= 2, `${d.id}: ${k}`); }
  assert.deepEqual(T.REVISION.map(([t]) => t), ['Conectividad', 'Direccionamiento', 'Configuración', 'Diagnóstico', 'Rendimiento', 'Seguridad']);
});

test('Los enlaces y las fuentes de las fichas existen', () => {
  const pantallas = new Set();
  for (const f of fs.readdirSync(RAIZ).filter((x) => x === 'app.js' || x.startsWith('calcs-') || x.endsWith('-ui.js'))) for (const m of leer(f).matchAll(/id: '([a-z0-9-]+)',(?: grupo: '[a-z-]+',)? icon:/g)) pantallas.add(m[1]);
  const usadas = new Set();
  for (const r of R.REDES) {
    for (const [ruta, t] of r.enlaces) { const [id, sub] = ruta.split('/'); assert.ok(t && pantallas.has(id), `${r.id} → ${ruta}`); if (id === 'redes') assert.ok(una(sub) && sub !== r.id, `${r.id} → ${ruta}`); }
    for (const k of [...r.fuentes, ...(r.casos || []).flatMap((c) => c.fuentes)]) { assert.ok(T.FUENTES[k]?.nombre, `${r.id}: fuente ${k}`); usadas.add(k); }
  }
  assert.deepEqual(Object.keys(T.FUENTES).filter((k) => !usadas.has(k)), [], 'fuentes que nadie usa');
  for (const [k, f] of Object.entries(T.FUENTES)) if (f.url) assert.match(f.url, /^https:\/\/[^\s"]+$/, k);
  const enIndice = leer('redes-ui.js').match(/También te sirve[\s\S]*?<\/p>/)[0];
  for (const [, id] of enIndice.matchAll(/href="#\/([a-z0-9-]+)"/g)) assert.ok(pantallas.has(id), id);
});

// ============================== DIBUJOS ==============================
test('Cada dibujo es un SVG completo, con su descripción', () => {
  const todos = [...R.REDES.flatMap((r) => r.dibujos.map(([pie, f]) => [`${r.id}: ${pie}`, f])), ...casos.map((c) => [c.id, c.dibujo])];
  for (const [quien, f] of todos) svgCompleto(hoja(f()), quien);
  const usados = leer('redes.js') + leer('redes-ui.js');
  assert.deepEqual(Object.keys(D).filter((k) => k.startsWith('dibujo') && !usados.includes(`D.${k}(`)), [], 'dibujos sin ficha');
  for (const id of ids) { const m = D.miniatura(id); assert.match(m, /^<svg viewBox="0 0 160 92" aria-hidden="true"/, id); assert.doesNotMatch(m, /NaN|undefined|\[object/, id); }
});

test('El verde se usa para PROFINET y el violeta para PROFIBUS, como sus cables', () => {
  assert.notEqual(D.CABLE.pn, D.CABLE.eth);
  assert.ok(hoja(D.dibujoProfinet()).includes(D.CABLE.pn)); assert.ok(!hoja(D.dibujoProfinet()).includes(D.CABLE.pb));
  assert.ok(hoja(D.dibujoProfibus()).includes(D.CABLE.pb)); assert.ok(!hoja(D.dibujoProfibus()).includes(D.CABLE.pn));
});

test('Lo que dicen los dibujos lleva su etiqueta o su punto', () => {
  assert.match(hoja(D.dibujoCasoMaquina()), />Parada de emergencia<[\s\S]*>Obligatoria \(RIC N°07, 5\.4\.9\)\.<[\s\S]*>Criterio: por cable o por red de</);
  assert.match(hoja(D.dibujoCasoInversores()), /5 segundos[\s\S]*RGR N°02\/2024, 16\.3\.4/);
});

test('Las láminas llevan número, título, datos, fuentes y el nombre de la app', () => {
  for (const r of R.REDES) for (const c of r.casos || [null]) {
    const s = hoja(laminaDe(r, c)); const quien = c ? c.id : r.id;
    svgCompleto(s, quien, 10);
    const plano = s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.ok(plano.includes(` ${r.n} `), quien);
    for (const p of (c || r).titulo.split(' ')) assert.ok(plano.includes(p), `${quien}: ${p}`);
    assert.match(plano, /Datos clave/, quien); assert.match(plano, /Fuentes:/, quien); assert.match(plano, /Calculadoras RIC · lámina referencial/, quien);
  }
  // Las líneas largas se cortan entre palabras, sin perder ninguna
  const t = 'Un PLC maneja la cinta con un variador y muestra todo en una pantalla';
  const l = D.partirTexto(t, 150, 11.5); assert.ok(l.length > 1); assert.equal(l.join(' '), t);
});

// ============================== CUENTAS ==============================
test('Una falla deja sin comunicación a quien corresponde en cada topología', () => {
  const e = (id, ...mal) => C.estadoRed(id, mal);
  assert.deepEqual(C.TOPOLOGIAS.map((t) => t.id), ['estrella', 'linea', 'bus', 'anillo', 'arbol', 'malla']);
  for (const t of C.TOPOLOGIAS) {
    const libre = e(t.id); assert.equal(libre.falla, false); assert.equal(libre.sin.length + libre.duda.length, 0, t.id);
    assert.ok(e(t.id, 'plc').plcCaido); assert.match(C.resumenFalla(t.id, ['plc']), /Sin el PLC/);
    for (const [a, b] of t.enlaces) for (const x of [a, b]) assert.ok(t.nodos.some((q) => q.id === x), `${t.id}: ${x}`);
  }
  // Estrella: un cable corta a un solo equipo, y el switch a todos
  const est = C.topologiaPorId('estrella'); const cable = (t, x, y) => C.claveCable(t.enlaces.findIndex(([a, b]) => a === x && b === y));
  assert.deepEqual(e('estrella', cable(est, 'var', 'sw')).sin, ['Variador']);
  assert.equal(e('estrella', 'sw').sin.length, 4);
  // Línea: se pierde todo lo que sigue
  assert.deepEqual(e('linea', 'c1').sin, ['E/S 2', 'Variador', 'Pantalla HMI']); assert.deepEqual(e('linea', 'c1').siguen, ['E/S 1']);
  // Bus: cortado, lo que sigue se pierde y lo demás queda sin terminador
  assert.deepEqual(e('bus', 'c2').sin, ['Variador 2', 'Medidor']); assert.deepEqual(e('bus', 'c2').duda, ['E/S remota', 'Variador 1']);
  // Apagar un equipo del medio no corta el bus; apagar el de la punta quita el terminador
  assert.deepEqual(e('bus', 'var1').sin, []); assert.deepEqual(e('bus', 'var1').duda, []); assert.equal(e('bus', 'med').duda.length, 3);
  // Anillo: aguanta un corte y no dos
  assert.deepEqual(e('anillo', 'c1').sin, []); assert.match(C.resumenFalla('anillo', ['c1']), /protocolo de redundancia/);
  assert.deepEqual(e('anillo', 'c1', 'c3').sin, ['Variador', 'E/S 2']);
  // Árbol: se pierde la rama. Malla: hay otro camino
  assert.deepEqual(e('arbol', 'sw2').sin, ['E/S 1', 'Variador 1']);
  for (let i = 0; i < 6; i++) assert.deepEqual(e('malla', C.claveCable(i)).sin, [], `malla c${i}`);
});

test('Dos equipos se ven o no, y se dice por qué', () => {
  const v = (a, b, p = 24) => C.seVen(a, b, p);
  assert.equal(v('192.168.0.10', '192.168.0.200').ok, true);
  assert.match(v('192.168.0.10', '192.168.1.200').motivo, /redes distintas \(192\.168\.0\.0 y 192\.168\.1\.0\)/);
  assert.equal(v('192.168.0.10', '192.168.1.200', 23).ok, true); // con /23 son la misma red
  assert.match(v('192.168.0.10', '192.168.0.10').motivo, /misma dirección/);
  assert.match(v('192.168.0.10', '192.168.0.255').motivo, /dirección de difusión/); assert.match(v('192.168.0.0', '192.168.0.5').motivo, /dirección de la red/);
  assert.match(v('192.168.0.10', '169.254.3.4').motivo, /IP automática/);
  for (const mala of ['192.168.0', '192.168.0.256', 'hola', '']) assert.equal(v('192.168.0.10', mala), null, mala);
  const { octetos, bits } = C.bitsIP('192.168.0.10', 24);
  assert.deepEqual(octetos, [192, 168, 0, 10]); assert.equal(bits.join(''), '11000000101010000000000000001010');
});

test('Segmentos de PROFIBUS por largo y por cantidad de equipos', () => {
  const s = (v, largo, equipos) => C.segmentosProfibus({ v, largo, equipos });
  // Guía de diseño 8.012, tabla 2-2, cable tipo A
  assert.deepEqual(C.PROFIBUS_LARGOS.map((f) => f.m), [1200, 1000, 400, 200, 100]);
  assert.deepEqual([s('1500', 200, 32).segmentos, s('1500', 201, 32).segmentos, s('1500', 450, 18).segmentos], [1, 2, 3]);
  // 32 lugares por segmento, y cada repetidor ocupa uno en los dos que une
  assert.deepEqual([32, 33, 62, 63, 92, 93].map((n) => s('1500', 50, n).segmentos), [1, 2, 2, 3, 3, 4]);
  assert.equal(s('1500', 50, 40).manda, 'equipos'); assert.equal(s('1500', 450, 18).repetidores, 2);
  assert.equal(s('12000', 900, 20).cabe, true); assert.equal(s('12000', 901, 20).cabe, false); assert.equal(s('1500', 100, 127).cabe, false);
  for (const malo of [['1500', 0, 5], ['1500', 100, 1], ['777', 100, 5], ['1500', NaN, 5]]) assert.equal(s(...malo), null);
});

test('Separación de la fuerza: S por el factor de circuitos, y el doble recomendado', () => {
  const s = (o) => C.separacionDatos(o);
  // Guía 8.072, tablas 3 y 4: 10 mm sin barrera con pantalla doble; hasta 12 circuitos, factor 0,8
  assert.deepEqual(s({ pantalla: 'doble', barrera: 'nada', mono: 10 }), { s: 10, circuitos: 10, p: 0.8, minimo: 8, recomendado: 16 });
  // Un trifásico cuenta por 3 y cada 20 A cuenta uno: 5 trifásicos de 63 A son 60
  assert.equal(s({ pantalla: 'otra', barrera: 'nada', tri: 5, A: 63 }).circuitos, 60);
  assert.deepEqual(s({ pantalla: 'otra', barrera: 'nada', tri: 5, A: 63 }).minimo, 400);
  assert.equal(s({ pantalla: 'otra', barrera: 'nada', mono: 76 }).p, 6);
  // Se redondea hacia arriba, al milímetro
  assert.deepEqual([s({ pantalla: 'doble', barrera: 'malla', mono: 8 }).minimo, s({ pantalla: 'doble', barrera: 'malla', mono: 8 }).recomendado], [5, 10]);
  assert.equal(s({ pantalla: 'otra', barrera: 'cerrada', mono: 100 }).minimo, 0);
  for (const malo of [{ mono: 0, tri: 0 }, { mono: 5, pantalla: 'x' }, { mono: 5, A: 0 }]) assert.equal(s(malo), null);
  // Más barrera, menos distancia
  for (const p of Object.keys(C.PANTALLAS_DATOS)) { const xs = ['nada', 'malla', 'perforada', 'cerrada'].map((b) => s({ pantalla: p, barrera: b, mono: 10 }).minimo); assert.deepEqual(xs, [...xs].sort((a, b) => b - a)); }
});

test('Los mensajes Modbus son los de la norma, byte por byte', () => {
  // Ejemplo clásico: leer 3 registros desde el 40108 en el esclavo 17
  const m = C.mensajeModbus({ fn: 3, unidad: 17, dir: 107, cantidad: 3 });
  assert.equal(C.hex(C.bytesDe(m.rtu)), '11 03 00 6B 00 03 76 87');
  assert.equal(C.hex(C.bytesDe(m.tcp)), '00 01 00 00 00 06 11 03 00 6B 00 03');
  assert.deepEqual(m.respuesta, { tcp: 15, rtu: 11 });
  assert.equal(C.hex(C.crcModbus([1, 3, 0, 0, 0, 10])), 'C5 CD');
  assert.equal(C.hex(C.bytesDe(C.mensajeModbus({ fn: 5, unidad: 17, dir: 172, valor: 1 }).rtu)), '11 05 00 AC FF 00 4E 8B');
  assert.equal(C.hex(C.bytesDe(C.mensajeModbus({ fn: 6, unidad: 17, dir: 1, valor: 3 }).rtu)), '11 06 00 01 00 03 9A 9B');
  assert.equal(C.mensajeModbus({ fn: 1, unidad: 1, dir: 0, cantidad: 9 }).respuesta.rtu, 7); // 9 bits son 2 bytes
  // La dirección 0 es para todos y nadie responde; sobre 247 no hay RTU
  assert.equal(C.mensajeModbus({ fn: 6, unidad: 0, dir: 1, valor: 3 }).respuesta.rtu, 0);
  const directo = C.mensajeModbus({ fn: 3, unidad: 255, dir: 0 }); assert.equal(directo.rtu, null); assert.match(directo.tcp.find(([k]) => k === 'Unidad')[2], /sin pasarela/);
  // Lo que no cabe se explica
  assert.match(C.mensajeModbus({ fn: 3, dir: 0, cantidad: 126 }).error, /1 a 125 registros/); assert.match(C.mensajeModbus({ fn: 1, dir: 0, cantidad: 2001 }).error, /1 a 2\.000 bits/);
  assert.match(C.mensajeModbus({ fn: 6, dir: 0, valor: 70000 }).error, /0 a 65\.535/); assert.match(C.mensajeModbus({ fn: 4, dir: -1 }).error, /30001/); assert.match(C.mensajeModbus({ fn: 3, dir: 65535, cantidad: 2 }).error, /última dirección/);
  // Las tres formas de numerar llegan al mismo desplazamiento
  assert.deepEqual([C.desplazamientoModbus(3, 40108), C.desplazamientoModbus(3, 400108), C.desplazamientoModbus(3, 108, 'uno'), C.desplazamientoModbus(3, 107, 'cero')], [107, 107, 107, 107]);
  assert.equal(C.desplazamientoModbus(4, 40108), null); assert.equal(C.desplazamientoModbus(4, 30001), 0); assert.equal(C.desplazamientoModbus(2, 10001), 0); assert.equal(C.desplazamientoModbus(1, 1), 0);
});

// ============================== PANTALLA ==============================
// Un DOM mínimo: lee los valores iniciales del HTML que escribe la pantalla y guarda lo que se dibuja en cada caja
function caja() {
  const hijos = new Map(); let oye = null;
  const el = {
    innerHTML: '', textContent: '', hidden: false, disabled: false, value: '', dataset: {}, classList: { toggle() {} }, setAttribute() {}, focus() {}, addEventListener() {},
    cambia: () => oye?.(),
    querySelector(s) {
      if (!hijos.has(s)) {
        const h = caja(); const id = s.match(/^#([\w-]+)$/)?.[1];
        const sel = id && el.innerHTML.match(new RegExp(`<select id="${id}">(.*?)</select>`, 's'))?.[1];
        h.value = sel ? (sel.match(/value="([^"]*)" selected/) || sel.match(/value="([^"]*)"/))[1] : (id && el.innerHTML.match(new RegExp(`<input id="${id}" value="([^"]*)"`))?.[1]) || '';
        hijos.set(s, h);
      }
      return hijos.get(s);
    },
    querySelectorAll: (s) => (s === 'input,select' ? [{ addEventListener: (_, f) => { oye = f; } }] : []),
  };
  return el;
}
const abrir = (sub) => { const el = caja(); let titulo = ''; rutaRedes(el, sub, { setTitle: (t) => { titulo = t; } }); return { el, html: el.innerHTML, titulo, herr: el.querySelector('#rd-herr') }; };

test('El índice y cada ficha se dibujan con sus partes y sus etiquetas', () => {
  const i = abrir(); assert.equal(i.titulo, 'Redes industriales'); assert.equal(abrir('no-existe').titulo, 'Redes industriales');
  for (const r of R.REDES) { assert.ok(i.html.includes(`href="#/redes/${r.id}"`), r.id); assert.ok(i.html.includes(`>${r.n}<`), r.id); }
  for (const r of R.REDES) {
    const { html, titulo } = abrir(r.id);
    assert.equal(titulo, r.titulo);
    assert.doesNotMatch(html, /undefined|NaN|\[object|\*\*/, r.id);
    assert.doesNotMatch(html, /<li>(Criterio|Analogía|En la app):/, r.id); // salen con su etiqueta de color
    assert.match(html, /resumen del texto del RIC con su punto/, r.id); assert.match(html, /Fuentes de esta ficha/, r.id);
    assert.equal(html.split('data-lamina=').length - 1, r.casos ? r.casos.length : 1, r.id);
    for (const p of r.partes) assert.ok(html.includes(`<summary>${p.t.replace(/&/g, '&amp;')}</summary>`), `${r.id}: ${p.t}`);
  }
  assert.equal(abrir('diagnostico').html.split('type="checkbox"').length - 1, T.REVISION.flatMap(([, xs]) => xs).length);
});

test('Las siete herramientas parten con un ejemplo y responden a los cambios', () => {
  assert.deepEqual(R.REDES.map((r) => r.herramienta).filter(Boolean), ['falla', 'ip', 'separacion', 'segmentos', 'mensaje', 'comparar', 'diagnostico']);
  const q = (h, id) => h.querySelector(id);
  const falla = abrir('topologias').herr; assert.match(q(falla, '#rd-topo').innerHTML, /role="group"[\s\S]*data-falla="c0"/); assert.match(q(falla, '#rd-quien').textContent, /Todos los equipos se comunican/);
  const ip = abrir('ip').herr; assert.match(q(ip, '#rd-ve').innerHTML, /badge ok">Se ven/);
  q(ip, '#rd-ip2').value = '192,168,1,7'; ip.cambia(); assert.match(q(ip, '#rd-ve').innerHTML, /badge bad">No se ven/); // coma del teclado numérico
  q(ip, '#rd-ip2').value = ''; ip.cambia(); assert.match(q(ip, '#rd-ve').innerHTML, /cuatro números de 0 a 255/); assert.equal(q(ip, '#rd-ipfig').hidden, true);
  const sep = abrir('cables').herr; assert.match(q(sep, '#rd-sep').innerHTML, /10 mm/);
  q(sep, '#rd-mono').value = ''; q(sep, '#rd-tri').value = '0'; sep.cambia(); assert.match(q(sep, '#rd-sep').innerHTML, /al menos un circuito/);
  const seg = abrir('profibus').herr; assert.match(q(seg, '#rd-seg').innerHTML, /3 segmentos/); assert.match(q(seg, '#rd-seg').innerHTML, /Terminadores en ON<\/td><td>6</);
  q(seg, '#rd-largo').value = '1.800'; seg.cambia(); assert.match(q(seg, '#rd-seg').innerHTML, /9 segmentos/); q(seg, '#rd-largo').value = '1.900'; seg.cambia(); assert.match(q(seg, '#rd-seg').innerHTML, /No cabe en una sola red/);
  const msg = abrir('modbus-tcp').herr; assert.match(q(msg, '#rd-tr').innerHTML, /01 03 00 6B 00 01 F5 D6/);
  q(msg, '#rd-fn').value = '4'; msg.cambia(); assert.equal(q(msg, '#rd-dir').value, '30108'); assert.match(q(msg, '#rd-tr').innerHTML, /01 04 00 6B/);
  q(msg, '#rd-dir').value = '40108'; msg.cambia(); assert.match(q(msg, '#rd-tr').innerHTML, /su tabla parte en 30001/);
  const cmp = abrir('comparar').herr; assert.match(q(cmp, '#rd-cmp').innerHTML, /Modbus RTU[\s\S]*Modbus TCP/);
  const dg = abrir('diagnostico').herr; assert.match(q(dg, '#rd-dg').innerHTML, /luces del switch/); q(dg, '#rd-red').value = 'can'; q(dg, '#rd-sin').value = 'ratos'; dg.cambia(); assert.match(q(dg, '#rd-dg').innerHTML, /derivaciones de 6 m/);
});

test('El buscador de la pantalla y el del inicio encuentran las fichas', () => {
  const b = (t) => R.buscarRedes(t).map((r) => r.id);
  assert.equal(b('').length, ids.length); assert.deepEqual(b('xyzzy'), []);
  assert.deepEqual(b('169.254'), ['ip']); assert.ok(b('GSD').includes('profinet')); assert.ok(b('terminador').includes('profibus') && b('terminador').includes('rs485'));
  assert.ok(b('topologia').includes('topologias')); assert.ok(b('ESP32').includes('nube')); assert.ok(b('inversores').includes('casos'));
  const items = indice({ redes: R.REDES });
  const primera = (t) => buscarEnApp(items, t).find((x) => x.tipo === 'red')?.ruta;
  assert.equal(primera('profibus'), '#/redes/profibus'); assert.equal(primera('rj45'), '#/redes/cables'); assert.equal(primera('mqtt'), '#/redes/nube');
});

test('La pantalla está en Automatización, en el manual y guardada para usarse sin internet', () => {
  const app = leer('app.js');
  assert.match(app, /id === 'redes' \|\| id\.startsWith\('redes\/'\)/); assert.match(app, /ids: \['plc', 'redes', 'redes-ip'\]/);
  assert.equal(seccionAyuda('redes'), 'redes'); assert.equal(seccionAyuda('redes/profinet'), 'redes');
  const guia = MANUAL.find((s) => s.id === 'redes').html;
  for (const t of ['Prueba una falla', '¿Se ven estos dos equipos?', '¿A qué distancia de la fuerza?', '¿Cuántos segmentos necesitas?', 'Arma un mensaje Modbus', 'Compara dos', 'Busca la falla']) { assert.ok(guia.includes(`<b>${t}</b>`), t); assert.ok(leer('redes-ui.js').includes(`>${t}</h3>`), t); }
  const sw = leer('sw.js'); for (const f of ['redes.js', 'redes-ui.js', 'redes-datos.js', 'redes-calculo.js', 'redes-dibujos.js']) assert.ok(sw.includes(`'./${f}'`), f);
  // La guía vieja de comunicaciones se reemplazó por las fichas
  assert.doesNotMatch(leer('automatizacion-ui.js'), /id: 'redes',/);
});
