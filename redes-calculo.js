// Cuentas de la pantalla Redes industriales: quién queda comunicado cuando algo falla, los bits de una dirección IP, los
// segmentos de PROFIBUS, la separación entre cables de datos y de fuerza, y los mensajes Modbus. Funciones puras; los
// textos están en redes.js y los dibujos en redes-dibujos.js.
import { ipv4, subred, mismaRed } from './automatizacion.js';

export const miles = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, '.'); // 1200 → 1.200

// ---------- Topologías ----------
// nodos: [id, tipo de aparato, x, y, nombre] en una hoja de 400 de ancho. enlaces: [desde, hasta].
// union: punto del bus donde se conecta un equipo. No es un aparato y no puede fallar.
// lado: dónde va el nombre del equipo cuando por debajo pasa un cable.
const N = (id, tipo, x, y, nombre, lado = 'abajo') => ({ id, tipo, x, y, nombre, lado });
export const TOPOLOGIAS = [
  {
    id: 'estrella', nombre: 'Estrella', h: 264,
    nodos: [N('plc', 'plc', 66, 48, 'PLC'), N('hmi', 'hmi', 334, 48, 'Pantalla HMI'), N('sw', 'sw', 200, 122, 'Switch', 'der'), N('es', 'es', 66, 190, 'E/S remota'), N('var', 'var', 200, 214, 'Variador'), N('med', 'med', 334, 190, 'Medidor')],
    enlaces: [['plc', 'sw'], ['hmi', 'sw'], ['es', 'sw'], ['var', 'sw'], ['med', 'sw']],
  },
  {
    id: 'linea', nombre: 'Línea', h: 128,
    nodos: [N('plc', 'plc', 46, 62, 'PLC', 'arriba'), N('es1', 'es', 126, 62, 'E/S 1', 'arriba'), N('es2', 'es', 202, 62, 'E/S 2', 'arriba'), N('var', 'var', 272, 62, 'Variador', 'arriba'), N('hmi', 'hmi', 352, 62, 'Pantalla HMI', 'arriba')],
    enlaces: [['plc', 'es1'], ['es1', 'es2'], ['es2', 'var'], ['var', 'hmi']],
  },
  {
    id: 'bus', nombre: 'Bus', h: 186, bus: true,
    nodos: [N('plc', 'plc', 46, 62, 'PLC', 'arriba'), N('es', 'es', 126, 62, 'E/S remota', 'arriba'), N('var1', 'var', 204, 62, 'Variador 1', 'arriba'), N('var2', 'var', 280, 62, 'Variador 2', 'arriba'), N('med', 'med', 354, 62, 'Medidor', 'arriba'),
      ...[46, 126, 204, 280, 354].map((x, i) => N(`u${i + 1}`, 'union', x, 136, ''))],
    enlaces: [['u1', 'u2'], ['u2', 'u3'], ['u3', 'u4'], ['u4', 'u5']],
    derivaciones: [['plc', 'u1'], ['es', 'u2'], ['var1', 'u3'], ['var2', 'u4'], ['med', 'u5']],
  },
  {
    id: 'anillo', nombre: 'Anillo', h: 266,
    camino: 'Los mensajes dan la vuelta por el otro lado, si el anillo tiene activado su protocolo de redundancia.',
    nodos: [N('plc', 'plc', 200, 42, 'PLC'), N('es1', 'es', 338, 108, 'E/S 1', 'arriba'), N('var', 'var', 284, 212, 'Variador'), N('es2', 'es', 116, 212, 'E/S 2'), N('hmi', 'hmi', 62, 108, 'Pantalla HMI', 'arriba')],
    enlaces: [['plc', 'es1'], ['es1', 'var'], ['var', 'es2'], ['es2', 'hmi'], ['hmi', 'plc']],
  },
  {
    id: 'arbol', nombre: 'Árbol', h: 342,
    nodos: [N('plc', 'plc', 200, 36, 'PLC', 'der'), N('sw1', 'sw', 200, 120, 'Switch 1', 'der'), N('sw2', 'sw', 92, 194, 'Switch 2', 'der'), N('sw3', 'sw', 308, 194, 'Switch 3', 'der'), N('es1', 'es', 48, 292, 'E/S 1'), N('var1', 'var', 136, 292, 'Variador 1'), N('es2', 'es', 264, 292, 'E/S 2'), N('hmi', 'hmi', 352, 292, 'Pantalla HMI')],
    enlaces: [['plc', 'sw1'], ['sw1', 'sw2'], ['sw1', 'sw3'], ['sw2', 'es1'], ['sw2', 'var1'], ['sw3', 'es2'], ['sw3', 'hmi']],
  },
  {
    id: 'malla', nombre: 'Malla', h: 256,
    camino: 'Los switches usan otro camino, si tienen activado su protocolo de redundancia.',
    nodos: [N('sw1', 'sw', 150, 76, 'Switch 1', 'arriba'), N('sw2', 'sw', 250, 76, 'Switch 2', 'arriba'), N('sw3', 'sw', 250, 196, 'Switch 3'), N('sw4', 'sw', 150, 196, 'Switch 4'), N('plc', 'plc', 50, 76, 'PLC'), N('hmi', 'hmi', 354, 76, 'Pantalla HMI'), N('es', 'es', 354, 196, 'E/S remota'), N('var', 'var', 46, 196, 'Variador')],
    enlaces: [['sw1', 'sw2'], ['sw2', 'sw3'], ['sw3', 'sw4'], ['sw4', 'sw1'], ['sw1', 'sw3'], ['sw2', 'sw4'], ['plc', 'sw1'], ['hmi', 'sw2'], ['es', 'sw3'], ['var', 'sw4']],
  },
];
export const topologiaPorId = (id) => TOPOLOGIAS.find((t) => t.id === id);
export const claveCable = (i) => `c${i}`;

// Con lo que está fallando (ids de equipos y claves de cables), qué equipos siguen comunicados con el PLC.
// Estado de cada equipo: 'ok', 'roto', 'sin' (no se comunica) o 'duda' (en un bus que quedó sin terminador puede fallar).
export function estadoRed(id, fallas = []) {
  const t = topologiaPorId(id); const mal = new Set(fallas);
  const enlaces = [...t.enlaces.map((e, i) => [...e, claveCable(i)]), ...(t.derivaciones || []).map((e) => [...e, null])];
  const llega = new Set(); const cola = mal.has('plc') ? [] : ['plc'];
  while (cola.length) {
    const a = cola.pop();
    if (llega.has(a)) continue;
    llega.add(a);
    for (const [x, y, k] of enlaces) {
      const b = x === a ? y : y === a ? x : null;
      if (b && !llega.has(b) && !mal.has(b) && !(k && mal.has(k))) cola.push(b);
    }
  }
  const equipos = t.nodos.filter((q) => q.tipo !== 'union');
  // Un bus cortado o con el equipo del extremo apagado queda sin terminador en esa punta: hay rebotes en todo el tramo
  const rebota = !!t.bus && (t.enlaces.some((_, i) => mal.has(claveCable(i))) || mal.has(equipos.at(-1).id));
  const nodos = Object.fromEntries(equipos.map((q) => [q.id, mal.has(q.id) ? 'roto' : !llega.has(q.id) ? 'sin' : rebota && q.id !== 'plc' ? 'duda' : 'ok']));
  const de = (e) => equipos.filter((q) => nodos[q.id] === e && q.id !== 'plc' && q.tipo !== 'sw').map((q) => q.nombre);
  const rotos = equipos.filter((q) => nodos[q.id] === 'roto').map((q) => q.nombre);
  return { nodos, rotos, sin: de('sin'), duda: de('duda'), siguen: de('ok'), falla: mal.size > 0, plcCaido: mal.has('plc') };
}

const lista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
const segun = (xs, uno, varios) => (xs.length ? `${xs.length === 1 ? uno : varios}: ${lista(xs)}.` : '');
export function resumenFalla(id, fallas = []) {
  const t = topologiaPorId(id); const e = estadoRed(id, fallas);
  if (!e.falla) return 'Todos los equipos se comunican con el PLC. Toca un equipo o un cable para que falle.';
  if (e.plcCaido) return 'Sin el PLC no hay quien pida los datos, en cualquier topología. Por eso es el equipo que más se cuida.';
  return [segun(e.rotos, 'Fuera de servicio', 'Fuera de servicio'), segun(e.sin, 'Sin comunicación con el PLC', 'Sin comunicación con el PLC'),
    segun(e.duda, 'Puede fallar, porque una punta del bus quedó sin terminador', 'Pueden fallar, porque una punta del bus quedó sin terminador'),
    segun(e.siguen, 'Sigue comunicado', 'Siguen comunicados'), t.camino && e.siguen.length && !e.sin.length ? t.camino : ''].filter(Boolean).join(' ');
}

// ---------- Dirección IP ----------
export function bitsIP(ip, prefijo) {
  const v = ipv4(ip);
  if (v == null || !(prefijo >= 0 && prefijo <= 32)) return null;
  return { octetos: [24, 16, 8, 0].map((s) => (v >>> s) & 255), bits: v.toString(2).padStart(32, '0').split(''), prefijo };
}
// Dos equipos con la misma máscara: qué les falta para verse. null si algún dato no sirve
export function seVen(a, b, prefijo) {
  const x = subred({ ip: a, prefijo }); const y = subred({ ip: b, prefijo });
  if (!x || !y) return null;
  if (ipv4(a) === ipv4(b)) return { ok: false, motivo: 'Los dos equipos tienen la misma dirección: se estorban y la red falla a ratos.' };
  const sinIP = [a, b].find((q) => q.startsWith('169.254.'));
  if (sinIP) return { ok: false, motivo: `${sinIP} es una IP automática: el equipo no recibió ninguna. Ponle una fija de la misma red.` };
  const mala = [[a, x], [b, y]].find(([, r]) => r.esRed || r.esBroadcast);
  if (mala) return { ok: false, motivo: `${mala[0]} es la dirección ${mala[1].esRed ? 'de la red' : 'de difusión'}: no se le puede poner a un equipo.` };
  return mismaRed(a, b, prefijo) ? { ok: true, motivo: `Están en la misma red (${x.red}/${prefijo}): se ven directo.` }
    : { ok: false, motivo: `Están en redes distintas (${x.red} y ${y.red}): no se ven sin un router.` };
}

// ---------- PROFIBUS DP ----------
// Largo máximo de un segmento con cable tipo A (guía de diseño PROFIBUS 8.012, tabla 2-2)
export const PROFIBUS_LARGOS = [
  { v: '93.75', nombre: '9,6 a 93,75 kbit/s', m: 1200 }, { v: '187.5', nombre: '187,5 kbit/s', m: 1000 }, { v: '500', nombre: '500 kbit/s', m: 400 },
  { v: '1500', nombre: '1,5 Mbit/s', m: 200 }, { v: '12000', nombre: '3 a 12 Mbit/s', m: 100 },
];
export const PROFIBUS_MAX = { equiposTramo: 32, segmentos: 9, direcciones: 126 };
// Segmentos en línea para un largo y una cantidad de equipos. El repetidor ocupa un lugar en cada segmento que une
export function segmentosProfibus({ v, largo, equipos }) {
  const f = PROFIBUS_LARGOS.find((x) => x.v === String(v));
  if (!f || !(largo > 0) || !(equipos >= 2)) return null;
  const porLargo = Math.ceil(largo / f.m);
  const { equiposTramo: max } = PROFIBUS_MAX;
  const porEquipos = equipos <= max ? 1 : 1 + Math.ceil((equipos - max) / (max - 2));
  const segmentos = Math.max(porLargo, porEquipos);
  return { tramo: f.m, segmentos, repetidores: segmentos - 1, manda: porLargo >= porEquipos ? 'largo' : 'equipos', cabe: segmentos <= PROFIBUS_MAX.segmentos && equipos <= PROFIBUS_MAX.direcciones };
}

// ---------- Separación entre cables de datos y de fuerza ----------
// Guía de montaje PROFINET 8.072, tablas 3 y 4, y PROFIBUS 8.022, tablas 2 y 3, tomadas de la EN 50174-2
export const PANTALLAS_DATOS = { doble: 'Cinta y malla (PROFINET)', otra: 'Otra, o no lo sé' };
export const BARRERAS = { nada: 'Ninguna, o no metálica', malla: 'Canastillo de malla', perforada: 'Bandeja perforada', cerrada: 'Ducto de acero cerrado' };
const S_MM = { doble: { nada: 10, malla: 8, perforada: 5, cerrada: 0 }, otra: { nada: 100, malla: 75, perforada: 50, cerrada: 0 } };
const FACTOR_P = [[3, 0.2], [6, 0.4], [9, 0.6], [12, 0.8], [15, 1], [30, 2], [45, 3], [60, 4], [Infinity, 6]];
// Un circuito trifásico cuenta como 3 monofásicos, y cada 20 A, o parte, cuenta como uno
export function separacionDatos({ pantalla = 'otra', barrera = 'nada', mono = 0, tri = 0, A = 20 }) {
  const s = S_MM[pantalla]?.[barrera];
  const n = (Number(mono) || 0) + 3 * (Number(tri) || 0);
  if (s == null || !(n > 0) || !(A > 0)) return null;
  const circuitos = Math.ceil(n) * Math.ceil(A / 20);
  const p = FACTOR_P.find(([hasta]) => circuitos <= hasta)[1];
  const arriba = (x) => Math.ceil(Math.round(x * 100) / 100); // al milímetro entero, hacia el lado seguro
  return { s, circuitos, p, minimo: arriba(s * p), recomendado: arriba(2 * s * p) };
}

// ---------- Mensajes Modbus ----------
// max: cuántos datos caben en una consulta. leer: 'bits' o 'registros'
export const FUNCIONES_MODBUS = [
  { fn: 1, nombre: 'Leer coils', que: 'Salidas digitales', leer: 'bits', max: 2000, base: 0 },
  { fn: 2, nombre: 'Leer entradas discretas', que: 'Entradas digitales', leer: 'bits', max: 2000, base: 10000 },
  { fn: 3, nombre: 'Leer registros de retención', que: 'Medidas, ajustes y consignas', leer: 'registros', max: 125, base: 40000 },
  { fn: 4, nombre: 'Leer registros de entrada', que: 'Medidas de solo lectura', leer: 'registros', max: 125, base: 30000 },
  { fn: 5, nombre: 'Escribir un coil', que: 'Encender o apagar una salida', max: 1, base: 0 },
  { fn: 6, nombre: 'Escribir un registro', que: 'Cambiar un ajuste', max: 1, base: 40000 },
  { fn: 15, nombre: 'Escribir varios coils', que: 'Varias salidas a la vez', max: 1968, base: 0 },
  { fn: 16, nombre: 'Escribir varios registros', que: 'Varios ajustes, o uno de 32 bits', max: 123, base: 40000 },
];
const funcion = (fn) => FUNCIONES_MODBUS.find((f) => f.fn === Number(fn));

// De la dirección como la escribe el manual al número que viaja en el mensaje, que parte de 0.
// numera: 'prefijo' (40108 o 400108: la primera cifra es la tabla), 'uno' (108) o 'cero' (107). null si no calza
export function desplazamientoModbus(fn, escrito, numera = 'prefijo') {
  const f = funcion(fn); const d = Number(escrito);
  if (!f || !Number.isInteger(d)) return null;
  let r = numera === 'cero' ? d : d - 1;
  if (numera === 'prefijo' && f.base) {
    const larga = f.base * 10;
    r = d > f.base && d <= f.base + 9999 ? d - f.base - 1 : d > larga && d <= larga + 65536 ? d - larga - 1 : -1;
  }
  return r >= 0 && r <= 65535 ? r : null;
}

// CRC-16 de Modbus RTU. Se envía primero el byte bajo
export function crcModbus(bytes) {
  let c = 0xffff;
  for (const b of bytes) { c ^= b; for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1; }
  return [c & 255, c >>> 8];
}
const dosBytes = (v) => [(v >>> 8) & 255, v & 255];
export const hex = (bytes) => bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

// La misma consulta en Modbus TCP y en Modbus RTU, por partes: [parte, bytes, qué dice]. o: { error }
export function mensajeModbus({ fn, unidad = 1, dir, cantidad = 1, valor = 0, transaccion = 1 }) {
  const f = funcion(fn);
  if (!f || f.fn > 6) return { error: 'Elige una función de la 01 a la 06.' };
  if (!Number.isInteger(dir) || dir < 0 || dir > 65535) return { error: f.base ? `Esa dirección no calza con la función ${String(f.fn).padStart(2, '0')}. Con prefijo, su tabla parte en ${f.base + 1}.` : 'Esa dirección no calza: el mensaje admite 65.536, desde la 0.' };
  if (!Number.isInteger(unidad) || unidad < 0 || unidad > 255) return { error: 'El número de equipo va de 1 a 247. En TCP directo se usa 255.' };
  let dato;
  if (f.leer) {
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > f.max) return { error: `En una consulta caben de 1 a ${miles(f.max)} ${f.leer}.` };
    if (dir + cantidad > 65536) return { error: 'La consulta se pasa de la última dirección, la 65.536.' };
    dato = ['Cantidad', dosBytes(cantidad), `${miles(cantidad)} ${cantidad === 1 ? f.leer.slice(0, -1) : f.leer}`];
  } else if (f.fn === 5) dato = ['Valor', valor ? [0xff, 0] : [0, 0], valor ? 'Encender' : 'Apagar'];
  else {
    if (!Number.isInteger(valor) || valor < 0 || valor > 65535) return { error: 'Un registro guarda un entero de 0 a 65.535.' };
    dato = ['Valor', dosBytes(valor), `Escribe ${miles(valor)}`];
  }
  const pdu = [['Función', [f.fn], f.nombre], ['Dirección', dosBytes(dir), `Desplazamiento ${miles(dir)}`], dato];
  const bytesPDU = pdu.flatMap(([, b]) => b);
  const tcp = [['Transacción', dosBytes(transaccion), 'Número de la consulta: vuelve igual en la respuesta'], ['Protocolo', [0, 0], 'Siempre 0 en Modbus'],
    ['Largo', dosBytes(bytesPDU.length + 1), `${bytesPDU.length + 1} bytes desde aquí`], ['Unidad', [unidad], unidad === 255 ? 'Directo al equipo, sin pasarela' : `Equipo ${unidad}, detrás de una pasarela`], ...pdu];
  // En RTU la dirección 0 es para todos y nadie responde; 248 a 255 están reservadas
  const rtu = unidad > 247 ? null : [['Esclavo', [unidad], unidad ? `Equipo ${unidad}` : 'Para todos; nadie responde'], ...pdu, ['CRC', crcModbus([unidad, ...bytesPDU]), 'Control de errores']];
  const datos = f.leer === 'bits' ? 1 + Math.ceil(cantidad / 8) : f.leer ? 1 + 2 * cantidad : 4;
  return { tcp, rtu, respuesta: { tcp: 8 + datos, rtu: unidad ? 4 + datos : 0 } };
}
export const bytesDe = (partes) => partes.flatMap(([, b]) => b);
