// Cargadores de vehículos eléctricos que inyectan a la red (IRVE-V2G): RIC N°15 versión 2024, sección 17 y puntos
// 16.4.10 y 18.3.1. El pliego manda usar el proceso del DS N°57/2019 (17.1, en conexion-nb.js) y la norma técnica de
// conexión y operación de equipamiento de generación, NT Netbilling (CNE, 2019). El texto de esa norma no trae los
// números de sus artículos, así que se cita por capítulo, título o tabla. Los ajustes de la protección RI están
// también en la RGR N°01/2024, anexos N°4.1A (BT) y N°4.1B (MT), que son los informes de ensayo que pide la SEC.
import { planConexion } from './conexion-nb.js';

// Baja tensión (NT Netbilling, tabla 2). k: veces la tensión nominal; hz: frecuencia. Todos operan en 100 ms o menos.
export const AJUSTES_BT = [
  { f: 'V<', t: 'Caída de tensión', k: 0.8 },
  { f: 'V>', t: 'Sobretensión, media de 10 minutos', k: 1.1 },
  { f: 'V>>', t: 'Sobretensión breve', k: 1.15 },
  { f: 'f<', t: 'Baja frecuencia', hz: 47.5 },
  { f: 'f>', t: 'Alta frecuencia', hz: 51.5 },
];

// Media tensión (NT Netbilling, tablas 3 y 4): tiempo de despeje en segundos según el rango
export const AJUSTES_MT = [
  { t: 'V < 0,5 Vn', hasta: 0.5, s: 0.16 },
  { t: '0,5 Vn ≤ V ≤ 0,9 Vn', desde: 0.5, hasta: 0.9, s: 2 },
  { t: '1,1 Vn < V < 1,2 Vn', desde: 1.1, hasta: 1.2, s: 1 },
  { t: '1,2 Vn < V', desde: 1.2, s: 0.16 },
  { t: 'f < 47,5 Hz', hz: true, s: 0.1 },
  { t: '47,5 ≤ f ≤ 49,0 Hz', hz: true, s: 90 },
  { t: '51,0 ≤ f ≤ 51,5 Hz', hz: true, s: 90 },
  { t: '51,5 Hz < f', hz: true, s: 0.1 },
];

/** Lo que pide el RIC N°15 para inyectar, según el caso. Devuelve [texto, punto] por línea. */
export function exigenciasV2G({ red = 'BT', medidaBT = false, acopleAparte = false, publico = false } = {}) {
  return [
    ['<b>Cargador (SAVE)</b> que cumpla la norma IEC 62909-2, la UL 9741 o una equivalente.', '16.4.10'],
    ['<b>Protección RI</b> (de red e instalación) externa al cargador, e <b>interruptor de acoplamiento</b> según la NT Netbilling.', '17.3'],
    ['<b>Protección anti-isla</b> en el cargador, en la protección RI externa o en los dos, del tipo ROCOF, Vector Shift u otro método equivalente o superior. Si se corta la red, la instalación se desconecta en 2 segundos como máximo.', '17.5'],
    ['La protección RI va en un gabinete especial o en el tablero de punto de conexión, que puede llevar también el interruptor de acoplamiento, lo más cerca posible del equipo de medida.', '17.6'],
    ['Botón de prueba en la protección RI: al presionarlo se tiene que ver cómo actúa el interruptor de acoplamiento.', '17.7'],
    ['La información de la protección RI se lee en cualquier condición de operación del cargador y sin medios auxiliares.', '17.8'],
    red === 'MT' && (medidaBT
      ? ['Con empalme en media tensión y punto de medición en baja tensión, la protección RI no está obligada a medir en media tensión.', '17.9']
      : ['Con empalme en media tensión, la protección RI mide en media tensión, salvo que el equipo compacto de medida no lo permita por su burden.', '17.9']),
    acopleAparte && ['El interruptor de acoplamiento centralizado queda en otro lugar: la protección RI lo abre con un sistema de disparo transferido.', '17.10'],
    publico && ['Recarga pública: el procedimiento que se muestra en el cargador, paso a paso y en español, incluye la operación V2G.', '18.3.1'],
  ].filter(Boolean);
}

/** Lo que agrega la NT Netbilling sobre el interruptor de acoplamiento y la protección RI. */
export function detallesNT({ red = 'BT', medidaBT = false, acopleAparte = false, eg = 0 } = {}) {
  return [
    'Interruptor de acoplamiento centralizado: dos elementos de corte galvánico en serie, con criterio N-1. Si es integrado, va en el lado de alterna del cargador y una falla interna del equipo no puede dejarlo sin funcionar. Corta todos los polos y soporta la corriente de cortocircuito.',
    acopleAparte && 'Disparo transferido: si falla el enlace, el interruptor desacopla de inmediato; se protege contra interferencias, no deja funcionar a la vez un grupo de emergencia y los cargadores que inyectan, y se habilitan también las protecciones RI integradas en los equipos.',
    'El tablero de la protección RI centralizada es exclusivo para ella y la distribuidora lo puede sellar. Si la protección pierde su alimentación auxiliar, el interruptor de acoplamiento abre de inmediato.',
    red === 'MT' ? 'En media tensión la protección RI mide la tensión entre las tres fases, y el disparo por frecuencia también abre las tres.'
      : eg > 100 ? 'Sobre 100 kVA, las funciones de tensión son trifásicas y miden las tres tensiones de fase a neutro.'
        : 'Hasta 100 kVA, la protección RI mide la tensión de cada fase respecto al neutro.',
    red === 'MT' && medidaBT && 'Si la protección RI no mide en media tensión, verifica que la caída entre el transformador y el punto donde mide sea menor a 3 %.',
  ].filter(Boolean);
}

export const PUESTA_EN_SERVICIO = [
  'Revisar los ajustes de la protección RI. La sobretensión V> de la más cercana a la red queda en 1,1 Vn.',
  'Prueba de desconexión: con los cargadores inyectando, se abre el interruptor general del empalme y sus terminales quedan sin tensión antes de 2 segundos.',
  'Probar el botón de la protección RI y ver que actúa el interruptor de acoplamiento.',
  'Prueba de reconexión y, si hay limitador, prueba de limitación de inyección.',
  'Completar y firmar el protocolo de conexión. La distribuidora deja sellada la protección RI, o con contraseña si es integrada.',
];

/**
 * Revisa la conexión de los cargadores que inyectan. d: { red:'BT'|'MT', sistema:'mono'|'tri', n, kW, otra, limite,
 * empalmeKw, pctTrafo, pctAlim }. n: cargadores que pueden inyectar; kW: potencia máxima que inyecta cada uno; otra:
 * generación que ya hay en el mismo empalme; limite: inyección máxima si hay un equipo limitador.
 * La capacidad instalada (eg) es la suma de la potencia máxima de todas las unidades de generación (RGR N°01/2024,
 * terminología), aunque no inyecten a la vez. Devuelve además la inyección (iny), el plan del trámite y las fallas.
 */
export function revisarV2G(d) {
  if (!(d.kW > 0)) return null;
  const n = d.n > 0 ? Math.round(d.n) : 1;
  const otra = d.otra > 0 ? d.otra : 0;
  const v2g = n * d.kW;
  const eg = v2g + otra;
  const limitado = d.limite > 0 && d.limite < eg;
  const iny = limitado ? d.limite : eg;
  const mt = d.red === 'MT';
  const tri = mt || d.sistema === 'tri';
  const empalme = d.empalmeKw > 0 ? d.empalmeKw : null;
  const plan = planConexion({ tipo: 'individual', inversor: true, red: mt ? 'MT' : 'BT', kw: eg, iny, empalmeKw: empalme, pctTrafo: d.pctTrafo, pctAlim: d.pctAlim });
  const fallas = [];
  // NT Netbilling, capítulo 5, «Desbalance»: con empalme monofásico la capacidad instalada es menor a 10 kW
  if (!tri && eg >= 10) fallas.push('mono');
  // NT Netbilling, capítulo 5: la inyección permitida es menor que la capacidad del empalme
  if (empalme && (iny > empalme || (iny === empalme && !plan.expeditivo.cumple))) fallas.push('empalme');
  return { n, otra, v2g, eg, limitado, iny, mt, tri, empalme, plan, fallas, simetrico: !mt && tri && eg >= 10, medidorSMMC: eg > 30 };
}
