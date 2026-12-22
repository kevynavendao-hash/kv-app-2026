// Sistemas de almacenamiento con baterías (BESS) según la instrucción técnica RGR N°06/2024 de la SEC
// (versión 4, con las modificaciones de la REX N°33.038/2025). Funciones puras: la interfaz está en app.js.

// La RGR N°06 cubre solo plomo ácido regulado por válvula (VRLA) e iones de litio (5.3). Con otra tecnología el
// proyecto se presenta a la SEC como especial (5.12 y 5.13).
export const QUIMICAS = { litio: 'Iones de litio (LFP, NMC)', plomo: 'Plomo ácido VRLA (AGM, GEL, OPzV)' };

export const UBICACIONES = {
  interior: 'Dentro de la vivienda o local de reunión de personas',
  exterior: 'Muro exterior o techumbre',
  anexa: 'Bodega, garaje u otra dependencia anexa',
  sala: 'Sala de acceso restringido (técnica o solo para baterías)',
  caseta: 'Caseta exclusiva o gabinete a la intemperie',
};

// Sobre esta capacidad rigen el punto 7.10 y la evaluación y gestión de peligros del 7.1
export const LIMITE_KWH = { litio: 20, plomo: 40 };
export const superaLimite = (quimica, kWh) => kWh > (LIMITE_KWH[quimica] ?? LIMITE_KWH.litio);

// Punto 7.9: apertura mínima (entrada y salida de aire) de un banco de plomo ácido no ensamblado de hasta 40 kWh,
// cuando el fabricante no da instrucciones de ventilación
export function aberturaMinima(kWh) {
  if (!(kWh > 0) || kWh > LIMITE_KWH.plomo) return null;
  return kWh <= 14.4 ? { cm2: 22, p: '7.9.1' } : kWh <= 28.8 ? { cm2: 44, p: '7.9.2' } : { cm2: 60, p: '7.9.3' };
}

// Punto 5.9 (REX N°33.038/2025): sobre 120 V CC se exigen medidas adicionales contra choque y arco;
// hasta 60 V CC sin riesgo de arco sostenido quedan exceptuados.
export function claseTension(V) {
  if (V == null) return null;
  if (V <= 60) return { id: 'mbt', txt: 'Hasta 60 V CC: exceptuado de las medidas adicionales si no hay riesgo de arco sostenido' };
  if (V <= 120) return { id: 'bt', txt: 'Entre 60 y 120 V CC: medidas normales de la RGR N°06 y del fabricante' };
  return { id: 'at', txt: 'Sobre 120 V CC: medidas adicionales contra choque eléctrico y arco eléctrico (aislamiento para desconectar el banco con seguridad y diseño que limite la energía de arco en los puntos de acceso)' };
}

// Anexo D: profundidad de descarga máxima (litio 90 %, plomo 80 %, recomendado 50 % en plomo)
export const DOD = { litio: 0.9, plomo: 0.8 };
export const DOD_RECOMENDADA_PLOMO = 0.5;

/**
 * Anexo D 4.1 (litio): módulos en paralelo para que la corriente del inversor no supere la de los módulos.
 * La RGR escribe la regla con 220 V; con bancos de menor tensión la corriente real es P / V del banco,
 * así que se usa la menor de las dos tensiones (la condición más exigente).
 */
export function modulosParalelo({ Pnom, Ppeak, Vbanco, Idc, Idp }) {
  const V = Math.min(Vbanco || 220, 220);
  const Inom = Pnom ? Pnom / V : null;
  const Ipeak = Ppeak ? Ppeak / V : null;
  const nNom = Inom && Idc ? Math.ceil(Inom / Idc - 1e-9) : null;
  const nPeak = Ipeak && Idp ? Math.ceil(Ipeak / Idp - 1e-9) : null;
  return { V, Inom, Ipeak, nNom, nPeak, n: Math.max(nNom ?? 0, nPeak ?? 0) || null };
}

// Anexo D 4.4 a 4.6 (plomo ácido): corriente de carga máxima 2 · I10, tensiones del banco = celda · N en serie
export function cargaPlomo({ C10, nParalelo = 1, nSerie = 1, Vabs, Vflot, compMv }) {
  const C = C10 * nParalelo;
  const I10 = C / 10;
  return {
    C, I10, Imax: 2 * I10,
    Vabs: Vabs ? Vabs * nSerie : null, Vflot: Vflot ? Vflot * nSerie : null,
    comp: compMv ? compMv * nSerie : null,
    paraleloMal: nParalelo > 1,
  };
}

// Anexo C (plomo ácido): Q = v · q · s · n · Igas · Crt · 10⁻³ [m³/h], con v = 49 (2 % de H₂),
// q = 0,42·10⁻³ m³/Ah a 0 °C (× 1,095 a 25 °C) y s = 5. n son las celdas en serie: las ramas en paralelo ya
// están en la capacidad del banco.
export const IGAS = {
  vrla_float: { nombre: 'VRLA en flotación', v: 1 },
  vrla_boost: { nombre: 'VRLA en carga rápida', v: 8 },
  abierta_float: { nombre: 'Abierta (ventilada) en flotación', v: 5, fueraRGR: true },
  abierta_boost: { nombre: 'Abierta (ventilada) en carga rápida', v: 20, fueraRGR: true },
};
export function ventilacionPlomo({ nCeldas, C10, Igas, a25 = true, vAire = 0.1 }) {
  const q = 0.42e-3 * (a25 ? 1.095 : 1);
  const Q = 49 * q * 5 * nCeldas * Igas * C10 * 1e-3;
  // Área de cada abertura (entrada y salida): caudal / velocidad, en cm²
  const A = (Q / 3600 / vAire) * 1e4;
  return { q, Q, A };
}

// Secciones 7, 8, 9 y 15: exigencias según el lugar, la química y la capacidad. Cada una lleva su punto.
const E = (t, p) => ({ t, p });
const RF_PLOMO = (quimica) => (quimica === 'plomo' ? 'RF120' : 'RF60');

function delLugar(ubicacion, quimica, intemperie) {
  const plomo = quimica === 'plomo';
  const paredHabitable = E(`Si la pared donde se apoya tiene una zona habitable al otro lado, resistencia al fuego RF60 como mínimo${plomo ? ', o RF120 si es al interior de un local de reunión de personas' : ''}.`, '8.6.6');
  const confinado = E('Banco confinado en su propia carcasa o en un gabinete con llave u otro medio que restrinja el acceso.', '8.6.3');
  const gabinete = 'Carcasa o gabinete provisto o aprobado por el fabricante de los módulos.';
  const acceso = 'Acceso a todos los elementos sin estorbos: que abran completas puertas y ventanas, y sin muebles ni electrodomésticos delante.';
  const limpio = 'Recinto limpio, seco y ventilado.';
  const libre = '600 mm libres de otros materiales alrededor, y nada encima ni debajo.';
  if (ubicacion === 'interior') return [
    E('Solo un BESS integrado de fábrica o un banco de litio, si el fabricante lo permite y hasta 20 kWh nominales.', '8.5.2'),
    E('En cualquier habitación, menos entretechos, dormitorios, salas de clases, baños, cocinas o similares.', '8.5.1'),
    E(gabinete, '8.5.3'), E(acceso, '8.5.4'), E(limpio, '8.5.5'), E(libre, '8.5.6'),
    E('En un pasillo o vestíbulo que lleve a una salida de incendios, deja un paso de al menos 1 m.', '8.5.7'),
    E('Pared o tabique interior de apoyo con resistencia al fuego RF60 como mínimo.', '8.5.8'),
  ];
  if (ubicacion === 'anexa') return [
    confinado, E(gabinete, '8.6.5 y 8.5.3'), E(acceso, '8.6.5 y 8.5.4'), E(limpio, '8.6.5 y 8.5.5'), E(libre, '8.6.5 y 8.5.6'), paredHabitable,
  ];
  if (ubicacion === 'sala') return [
    E('Entrada solo para personal técnico o de mantenimiento, cerrada con llave o similar.', '8.7.1 y 9.17'),
    plomo ? E('Paredes de la sala con resistencia al fuego RF120 como mínimo.', '8.7.5 b)')
      : E('Paredes de la sala con resistencia al fuego RF60 como mínimo para un BESS integrado de litio. Analogía: lo mismo para un banco de litio no integrado, que el punto no trata.', '8.7.5 a)'),
    E('Junto a otros equipos solo si la ventilación, la temperatura y el espacio libre cumplen lo que pide cada fabricante.', '8.7.3'),
    E('Pasillos con el ancho del anexo N°7 y gabinetes IP41 como mínimo.', '9.18 y 9.20'),
    E('Iluminación según el RIC N°10, sin luminarias justo sobre partes activas expuestas.', '9.19'),
  ];
  if (ubicacion === 'caseta') return [
    E('Gabinete a la intemperie: IP55 como mínimo, sobre un radier de hormigón u otro anclaje adecuado.', '8.8.1'),
    E(`A 1 m o más de cualquier edificación o, en su defecto, con elementos cortafuego ${RF_PLOMO(quimica)}.`, '8.8.4'),
    E('Caseta que no viene del fabricante: baterías en rack o gabinete (nunca en el suelo) y a 25 mm de las paredes, inversor con 15 cm libres en todas direcciones, protecciones en tablero IP41, iluminación y enchufe de servicio.', '9.16'),
    E('Diagrama unilineal actualizado dentro de la caseta, sin importar la capacidad.', '15.14'),
  ];
  return [
    E('Protegido de la lluvia y del sol directo con una cubierta, estructura o solución similar.', '8.6.1'),
    ...(intemperie ? [E('A la intemperie, IP55 como mínimo y con medios de protección aprobados por el fabricante, sin lluvia constante ni agua acumulada.', '8.2.4')] : []),
    confinado, paredHabitable,
    E('Sobre un techo: con 2.000 kg o más cumple la NCh 433 o la NCh 2369, y si pesa el 10 % o más del peso sísmico de la estructura se presenta memoria de cálculo.', '9.21'),
  ];
}

function deVentilacion(quimica, kWh) {
  if (quimica === 'plomo') {
    if (superaLimite(quimica, kWh)) return E('Ventilación según el fabricante. Si no da instrucciones, ventilación continua que limite el hidrógeno a 2 % del volumen (IEC 62485-2, anexo C), con su memoria de cálculo.', '7.10.2');
    const a = aberturaMinima(kWh);
    return E(`Ventilación según el fabricante. Si no da instrucciones y el banco no es ensamblado, entrada y salida de aire con ${a ? `${a.cm2} cm²` : '22, 44 o 60 cm² (según los kWh)'} libres como mínimo.`, a?.p ?? '7.9');
  }
  return superaLimite(quimica, kWh)
    ? E('Ventilación según el fabricante. Si no da instrucciones, ventilación continua que mantenga la temperatura de operación, con su memoria de cálculo.', '7.10.2')
    : E('Ventilación según el fabricante.', '7.8');
}

export function exigenciasUbicacion({ ubicacion, quimica, kWh, intemperie = false }) {
  const motivos = [];
  if (ubicacion === 'interior') {
    if (quimica !== 'litio') motivos.push('un banco de plomo ácido no va dentro de la vivienda o local de reunión: ahí solo se acepta un BESS integrado de fábrica o un banco de litio');
    if (kWh > 20) motivos.push(`la capacidad nominal no puede superar 20 kWh (tienes ${String(kWh).replace('.', ',')} kWh)`);
  }
  return {
    permitido: !motivos.length, motivos,
    avisos: delLugar(ubicacion, quimica, intemperie),
    comunes: [
      deVentilacion(quimica, kWh),
      E('Fácil acceso a conexiones, equipos, puertas y tableros.', '8.3'),
      E('Temperatura del lugar dentro del rango de operación del fabricante.', '7.4'),
      E('Todo anclado al piso o al muro y sin pasar de 2,2 m sobre el piso terminado.', '9.4 y 9.6'),
      E('Racks, gabinetes y carcasas metálicas conectados a la tierra de protección.', '9.9'),
      E('Placa de advertencia (70 × 40 mm como mínimo) en la unidad de medida o en el tablero general.', '15.15 y 15.16'),
    ],
    mayor: superaLimite(quimica, kWh) ? [
      E('Evaluación de peligros (anexo A) y gestión de peligros (anexo B) antes del diseño. Se presentan en la declaración.', '7.1'),
      E('En un lugar cerrado donde solo entre personal de mantenimiento, con el letrero «Peligro Área Restringida» y el diagrama unilineal a la vista.', '7.10.1, 15.13 y 15.14'),
      E('Sensor de flujo en la entrada de la ventilación, que dé alarma e interrumpa la recarga si falla.', '7.10.3'),
      E('Detección automática de humo, supervisada o con alarma audible en un lugar siempre atendido. Se exceptúan los lugares normalmente desocupados de menos de 140 m² brutos.', '7.10.4'),
      E('Iluminación de emergencia con unidades autoenergizadas.', '7.10.5'),
      E('Extintor que no reaccione con la química de la batería.', '7.10.6'),
      E('Alarma que advierta a una persona autorizada e instrucciones de qué hacer cuando se active.', '7.10.7'),
    ] : [],
    restringidas: [
      E('A menos de 600 mm a los lados de una salida o escape, o de calefones, aire acondicionado u otro aparato ajeno al BESS, ni a menos de 1200 mm por debajo de ellos.', '8.2.1 a) a c)'),
      E('En entretechos, debajo de escaleras o debajo de pasarelas de acceso.', '8.2.1 d) a f)'),
      E('Debajo de ventanas o de ingresos de ventilación o extracción, ni a menos de 600 mm de sus lados.', '8.2.1 g)'),
      E('Donde haya riesgo de explosión o incendio por gases, vapores, líquidos, polvos o fibras (RIC N°12).', '8.2.2'),
      E('Junto a fuentes de calor localizadas: generadores, tubos de escape, vapor o agua caliente.', '8.2.3'),
    ],
  };
}

// Secciones 9 a 13 y 15: lado eléctrico, montaje y rotulación, iguales para cualquier ubicación
export function exigenciasElectricas(quimica) {
  return [
    E('Cables de CC con doble aislación, para la tensión del banco o más, canalizados según el RIC N°04 y sin otros circuitos en la misma canalización, salvo con una separación del mismo material.', '10.1, 10.3 y 10.4'),
    E('Cables de CC para 1,25 veces la corriente máxima del inversor o del controlador y con caída menor a 1,5 %. Positivo rojo y negativo negro, de la misma sección.', '10.7 a 10.10'),
    E('Fusible o disyuntor de CC en uno de los polos hacia cada inversor o controlador, y un medio para aislar el banco del resto de los equipos.', '13.2, 13.4.2 y 13.4.3'),
    E('Interruptores de CC no polarizados y de tensión mayor que la máxima del banco (IEC 60947-2 o IEC 60947-3). Fusibles IEC 60269-1 en portafusible.', '13.4.5 y 13.4.7'),
    E('En el lado de CA del inversor, protección diferencial e interruptor general termomagnético, bipolar en monofásica o tetrapolar en trifásica, con cable para 1,25 veces la corriente máxima y caída menor a 3 %.', '10.12, 10.13 y 13.5'),
    E('Protecciones de CC y de CA en uno o más tableros específicos, con puerta, cubierta cubre equipos y placa.', '13.7'),
    E('Si se conecta a la red, inversor con protección anti-isla IEC 62116 siempre activa.', '11.10.1'),
    E('Inversor con su base a 0,60 m del piso o más, su parte superior a 2,0 m como máximo y 15 cm libres en todas direcciones, salvo que el fabricante indique otras distancias. A la intemperie, IP55 como mínimo; dentro de una sala, caseta o gabinete, IP20.', '11.9.4 a 11.9.6'),
    E('Baterías sobre rack, gabinete o caseta, nunca en el suelo. El soporte es de aluminio, acero inoxidable o acero galvanizado en caliente. Se exceptúan los equipos que vienen de fábrica en su carcasa.', '9.7, 9.8 y 12.15'),
    ...(quimica === 'litio' ? [E('Banco con BMS compatible con el inversor, validado por los fabricantes de ambos.', '12.22.2 y 12.22.3')] : []),
    E('Señal permanente con los pasos de apagado y un teléfono de emergencia, junto al inversor o en el tablero si está a menos de 3 m.', '15.6'),
    E('Placa en los tableros de CC y CA con los kWh, la química, la corriente de carga máxima, la tensión y la corriente máximas de CC, y si hay generador o modo isla.', '15.2 y 15.3'),
    E('En edificios y locales de reunión, un plano con la ubicación del banco en el acceso principal o junto al tablero de control de incendios.', '15.12'),
  ];
}

export function resumenBESS({ quimica = 'litio', kWh, Vbanco, ubicacion = 'exterior', intemperie = false }) {
  const dod = DOD[quimica] ?? 0.9;
  return {
    util: kWh ? kWh * dod : null,
    utilRecomendada: quimica === 'plomo' && kWh ? kWh * DOD_RECOMENDADA_PLOMO : null,
    dod,
    tension: claseTension(Vbanco),
    ubic: exigenciasUbicacion({ ubicacion, quimica, kWh: kWh ?? 0, intemperie }),
    electricas: exigenciasElectricas(quimica),
  };
}
