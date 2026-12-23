import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buscarEnApp, indice, normalizar, distancia, CLAVES, CLAVES_FICHAS, ACCIONES, esPregunta } from '../buscar-app.js';
import { ZONAS } from '../zonas.js';
import { ESQUEMAS } from '../esquemas.js';

// Pantallas reales de la app, leídas de las fuentes (id, ícono, título y subtítulo)
const fuentes = fs.readdirSync(new URL('..', import.meta.url)).filter((f) => f.endsWith('.js'));
const pantallas = [];
const vistos = new Set();
for (const f of fuentes) {
  const src = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const re = /id: '([a-z0-9-]+)',(?: grupo: '[a-z-]+',)? icon: '([^']+)', titulo: '([^']+)'(?:, sub: '([^']*)')?/g;
  let m;
  while ((m = re.exec(src))) if (!vistos.has(m[1]) && (f === 'app.js' || f.startsWith('calcs-') || /-ui\.js$/.test(f))) { vistos.add(m[1]); pantallas.push({ id: m[1], icon: m[2], titulo: m[3], sub: m[4] || '' }); }
}
const clientes = [
  { id: 'k1', nombre: 'Juan Pérez', rut: '12.345.678-5', comuna: 'Concepción', telefono: '+56 9 8765 4321' },
  { id: 'k2', nombre: 'Ferretería Muñoz Ltda.', rut: '76.543.210-K', comuna: 'Chillán', telefono: '' },
];
const cotizaciones = [
  { id: 'c1', numero: '0015', fecha: '2026-12-01', cliente: { nombre: 'Juan Pérez', rut: '12.345.678-5' }, tipoTrabajo: 'Instalación eléctrica nueva', estado: 'enviada' },
  { id: 'c2', numero: '0016', fecha: '2026-12-10', cliente: { nombre: 'Ferretería Muñoz Ltda.' }, tipoTrabajo: 'Mantención', estado: 'borrador' },
];
const idx = indice({ pantallas, fichas: ZONAS, esquemas: ESQUEMAS, clientes, cotizaciones });
const primero = (q) => buscarEnApp(idx, q)[0]?.ruta;
const rutas = (q) => buscarEnApp(idx, q).map((r) => r.ruta);

test('lee las pantallas de la app y cada clave corresponde a una pantalla que existe', () => {
  assert.ok(pantallas.length > 90, `solo ${pantallas.length} pantallas`);
  const ids = new Set(pantallas.map((p) => p.id));
  for (const id of Object.keys(CLAVES)) assert.ok(ids.has(id), `CLAVES.${id} no es una pantalla`);
});

test('normaliza tildes, mayúsculas y ²', () => {
  assert.equal(normalizar('Caída de TENSIÓN 2,5 mm²'), 'caida de tension 2 5 mm2');
  assert.equal(distancia('tenison', 'tension'), 1);
  assert.equal(distancia('caida', 'caida'), 0);
});

test('lleva a la calculadora aunque falten tildes o haya errores de tipeo', () => {
  for (const q of ['caída de tensión', 'caida de tension', 'CAIDA TENSION', 'caida de tenison', 'calcular caída de tensión', 'caida de voltaje', 'caí'])
    assert.equal(primero(q), '#/caida', q);
  assert.equal(primero('puesta a tierra'), '#/tierra');
  assert.equal(primero('resistividad'), '#/tierra');
  assert.equal(primero('seccion del cable'), '#/conductor');
  assert.equal(primero('cortocircuito'), '#/cortocircuito');
  assert.equal(primero('cortosircuito'), '#/cortocircuito');
  assert.equal(primero('diferencial'), '#/tt');
  assert.ok(rutas('breaker').slice(0, 3).includes('#/proteccion'));
  assert.ok(rutas('paneles solares').slice(0, 3).includes('#/fv-paneles'));
  assert.ok(rutas('generador').slice(0, 2).includes('#/grupo-electrogeno'));
  assert.ok(rutas('cargador auto electrico').slice(0, 2).includes('#/ev-cargador'));
  assert.ok(rutas('baño').slice(0, 3).includes('#/zonas'));
  assert.ok(rutas('presupuesto').slice(0, 3).includes('#/cotizaciones'));
  assert.ok(rutas('ducto').slice(0, 2).includes('#/ducto'));
  for (const q of ['transmisor', 'transmisor de temperatura', 'conectar pt100', 'pt100 3 hilos', 'conexión termocupla', 'novus', 'tmt71'])
    assert.equal(primero(q), '#/transmisor-temp', q);
  assert.equal(primero('pt100'), '#/sensor-temp');
  for (const q of ['hoja de lazo', 'simbolos isa', 'tag de instrumento', 'p&id']) assert.equal(primero(q), '#/isa', q);
  assert.ok(rutas('termopar').slice(0, 2).includes('#/sensor-temp'));
});

test('las fichas de Zonas de seguridad se encuentran por su nombre y por las palabras de terreno', () => {
  // Cada ficha tiene sus palabras clave y no quedan claves de fichas que ya no existen
  assert.deepEqual(Object.keys(CLAVES_FICHAS).sort(), ZONAS.map((z) => z.id).sort());
  const casos = { ascensor: 'ascensor', montacargas: 'ascensor', 'puente grua': 'grua', 'puente grúa': 'grua', 'data center': 'datacenter', servidores: 'datacenter', mina: 'mineria', 'cerco electrico': 'cerco', gimnasio: 'deportivo', teatro: 'teatro', letrero: 'letrero', domotica: 'inteligente', 'casa modular': 'prefabricada', 'casa flotante': 'flotante', 'food truck': 'feria', bencinera: 'isla' };
  for (const [q, id] of Object.entries(casos)) assert.equal(primero(q), `#/zonas/${id}`, q);
  // Si una calculadora calza igual, va antes que la ficha
  assert.equal(primero('tablero'), '#/arbol-tableros');
  // Y las calculadoras de esta versión
  for (const [q, id] of [['v2g', 'v2g'], ['auto que inyecta', 'v2g'], ['hospital', 'it-medico'], ['transformador de aislacion', 'it-medico'], ['varios motores', 'motor-grupo'], ['grupo de motores', 'motor-grupo']]) assert.equal(primero(q), `#/${id}`, q);
  const una = idx.find((it) => it.ruta === '#/zonas/ascensor');
  assert.equal(una.tipo, 'ficha'); assert.match(una.sub, /RIC N°11 sección 8/);
});

test('los esquemas de conexión se encuentran por su nombre, su número y las palabras de terreno', () => {
  const casos = { 'interruptor simple': 'interruptor-simple', '9/12': 'interruptor-simple', 'interruptor doble': 'interruptor-doble', '9/24': 'escalera', combinacion: 'escalera', fotocelda: 'fotocelda', 'sensor de movimiento': 'sensor-movimiento', enchufe: 'enchufes', telurometro: 'medir-tierra', 'bucle de falla': 'medir-bucle', 'probar diferencial': 'medir-diferencial', 'transmisor de presion': 'transmisor-2h', 'transmisor 3 hilos': 'transmisor-3h', ats: 'transferencia-auto', 'transferencia manual': 'transferencia-manual' };
  for (const [q, id] of Object.entries(casos)) assert.equal(primero(q), `#/esquemas/${id}`, q);
  // Las calculadoras del mismo tema siguen primero
  for (const [q, id] of [['cctv', 'cctv'], ['wallbox', 'ev-cargador'], ['diferencial', 'tt'], ['puesta a tierra', 'tierra'], ['transmisor', 'transmisor-temp'], ['iluminacion', 'iluminacion']]) assert.equal(primero(q), `#/${id}`, q);
  assert.ok(rutas('camaras').slice(0, 2).includes('#/cctv'));
  assert.equal(primero('esquema de conexion'), '#/esquemas');
});

test('acciones: nueva cotización, nuevo cliente y respaldo', () => {
  assert.equal(primero('nueva cotización'), '#/cotizaciones/nueva');
  assert.equal(primero('nueva cotizacion'), '#/cotizaciones/nueva');
  assert.equal(primero('nueva cotisacion'), '#/cotizaciones/nueva');
  assert.equal(primero('nuevo cliente'), '#/clientes/nuevo');
  assert.equal(primero('respaldo'), '#/respaldo');
  assert.equal(primero('mis datos'), '#/cotizaciones/perfil');
  for (const a of ACCIONES) assert.match(a.ruta, /^#\/[a-z]/);
});

test('busca clientes por nombre, RUT y teléfono, y cotizaciones por número o cliente', () => {
  assert.equal(primero('juan perez'), '#/clientes/k1');
  assert.equal(primero('Juan'), '#/clientes/k1');
  assert.equal(primero('munoz'), '#/clientes/k2');
  assert.equal(primero('12.345.678-5'), '#/clientes/k1');
  assert.equal(primero('12345678'), '#/clientes/k1');
  assert.equal(primero('87654321'), '#/clientes/k1');
  assert.equal(primero('cotización 15'), '#/cotizaciones/c1');
  assert.equal(primero('16'), '#/cotizaciones/c2');
  assert.ok(rutas('juan').includes('#/cotizaciones/c1'));
  assert.ok(rutas('chillan').includes('#/clientes/k2'));
});

test('las preguntas van primero a los pliegos y siempre está la opción de preguntar', () => {
  assert.ok(esPregunta('¿a qué altura va el enchufe?'));
  assert.ok(esPregunta('cuantos circuitos puede tener un diferencial'));
  assert.ok(!esPregunta('caida de tension'));
  assert.equal(primero('¿a qué altura va el enchufe?'), `#/preguntas?q=${encodeURIComponent('¿a qué altura va el enchufe?')}`);
  assert.equal(buscarEnApp(idx, 'caida de tension').at(-1).tipo, 'ric');
  assert.equal(primero('xyzqw'), '#/preguntas?q=xyzqw');
  assert.deepEqual(buscarEnApp(idx, '   '), []);
});

test('el inicio usa el buscador general y las rutas nuevas existen', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /from '\.\/buscar-app\.js'/);
  const cot = fs.readFileSync(new URL('../cotizaciones.js', import.meta.url), 'utf8');
  assert.match(cot, /sub === 'nueva'/);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /'\.\/buscar-app\.js'/);
});
