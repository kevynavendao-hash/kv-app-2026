// Diagnóstico de fallas en instalaciones domiciliarias: síntoma, causas probables, cómo encontrarla y solución.
// Mismo formato que la guía de fallas de motores (comandos.js), más un análisis de tensión con carga.

// Tensión nominal fase-neutro y rango de la NT de Calidad de Servicio para Sistemas de Distribución (art. 3-1):
// ±7,5 % en redes de densidad alta y media, ±10 % en densidad baja (rural).
export const VN = 220;
export const rangoTension = (rural = false) => { const t = rural ? 0.10 : 0.075; return [VN * (1 - t), VN * (1 + t)]; };

export const FALLAS_CASA = [
  {
    id: 'baja-con-carga', icon: '📉', titulo: 'La tensión baja al encender artefactos (220 a 180 V)',
    claves: 'voltaje baja cae baja tension 180 190 200 hervidor horno estufa neutro concentrico',
    causas: [
      'Neutro con mala conexión: unión floja, sulfatada o quemada en la acometida (concéntrico), en la mufa, en el medidor o en el tablero',
      'Neutro del concéntrico cortado o quemado: la corriente vuelve por la tierra o por la casa del vecino',
      'Unión floja o quemada en la fase (borne del medidor, automático general, empalmes de cables)',
      'Conductor de la acometida o del alimentador muy delgado o muy largo para la carga actual',
      'Carga mayor que la capacidad del empalme (se agregaron estufas, hornos, termos o un cargador de auto)',
      'Red de la distribuidora con tensión baja (transformador sobrecargado o red larga): baja también en las casas vecinas',
    ],
    pasos: [
      'Sin carga, mide fase-neutro en el tablero. Luego enciende la carga grande (hervidor, horno, estufa) y vuelve a medir. Anota los dos valores y la corriente con pinza.',
      'Con la carga encendida, mide con pinza la bajada al electrodo de tierra. En neutralización (TN-S, lo habitual en casas) el neutro y la tierra están unidos en el tablero: si por la bajada circula más de 1 A, la corriente está volviendo por tierra porque el neutro de la acometida está malo. En TT, mide neutro-tierra: si sube varios volts, el problema está en el neutro. Usa "Analizar tensión con carga" más abajo.',
      'Repite la medición en la salida del medidor (bornes del empalme). Si ahí también baja, la falla está en la acometida o en la red: es de la distribuidora. Si ahí está bien, la falla está entre el medidor y tu tablero.',
      'Toca con la mano (sin tensión) o mide con termómetro infrarrojo las uniones del neutro y la fase después de unos minutos con carga: una unión floja se calienta.',
      'Revisa visualmente el concéntrico en la mufa y en la caja del medidor: aislación derretida, hilos del neutro cortados, oxidación verde o negra.',
      'Pregunta a los vecinos o mide en su enchufe: si ellos también tienen baja tensión, el problema es de la red.',
    ],
    solucion: [
      'Si la falla está en la acometida, el concéntrico o la red: no la intervengas. Haz el reclamo a la distribuidora con las mediciones (fecha, hora, tensión sin y con carga).',
      'Dentro de la instalación: corta, limpia y rehace la unión con conector o terminal adecuado (nunca solo con huincha), y reaprieta los bornes del tablero y del automático general.',
      'Si la carga creció, calcula la demanda y la caída de tensión del alimentador. Si no cumple, aumenta la sección o pide un aumento de capacidad del empalme.',
      'Ordena el tablero: un conductor por borne, neutros en barra o regleta, sin uniones dentro de los automáticos.',
    ],
    alerta: 'Un neutro que se corta del todo puede mandar hasta 380 V a los artefactos (ver "Tensión alta o artefactos quemados"). Trátalo como urgente.',
    ric: 'RIC N°03, 5.1.3 (caída máxima 3 % en alimentadores y 5 % total); RIC N°01, 6.2 (conectores sin puntos calientes ni falsas conexiones); NT de Calidad de Servicio de Distribución, art. 3-1 (±7,5 %).',
    calc: ['caida', 'demanda'],
  },
  {
    id: 'sobretension', icon: '🔥', titulo: 'Tensión alta, ampolletas que se queman o artefactos quemados',
    claves: 'sobretension 240 250 300 380 quemo quemados televisor router fuente neutro abierto',
    causas: [
      'Neutro abierto en una instalación trifásica o en la red: las fases con menos carga suben hacia 380 V',
      'Neutro abierto o suelto en el empalme o en el tablero general',
      'Error de conexión: fase y fase en un enchufe (380 V) tras un trabajo en el tablero o en la red',
      'Rayos o maniobras de la distribuidora (sobretensión transitoria)',
    ],
    pasos: [
      'Mide fase-neutro en cada circuito con la casa funcionando. Más de 236 V sostenidos es anormal; más de 250 V desconecta los artefactos sensibles de inmediato.',
      'En trifásicos, mide las tres tensiones fase-neutro: si una sube mientras otra baja al cambiar la carga, el neutro está abierto o con alta resistencia.',
      'Mide fase-fase en el enchufe afectado: no debe haber 380 V entre sus bornes.',
      'Revisa el neutro en la barra del tablero, en el automático general y en el medidor (reapriete y estado).',
    ],
    solucion: [
      'Abre el automático general hasta resolver la falla para no seguir quemando artefactos.',
      'Rehace la conexión del neutro. Si el corte está en la acometida o la red, pide la reparación urgente a la distribuidora y deja constancia de los equipos dañados (puede corresponder compensación).',
      'Instala protección contra sobretensiones permanentes (relé o bloque POP, UNE-EN 50550) y transitorias (SPD, IEC 61643-11) en el tablero.',
    ],
    alerta: 'No midas ni reapretes el neutro del empalme con carga: al soltarlo puede quedar con tensión peligrosa.',
    ric: 'RIC N°06, 6.2.2 (protecciones de sobretensión permanente UNE-EN 50550 y transitoria IEC 61643-11); RIC N°07, 4.15.10 (definición de sobretensión).',
    calc: [],
  },
  {
    id: 'parpadeo', icon: '💡', titulo: 'Las luces parpadean o bajan de intensidad',
    claves: 'parpadea parpadeo titila flicker baja la luz ampolleta led dimmer',
    causas: [
      'Unión floja en el circuito de alumbrado, en el portalámparas o en el tablero (si parpadea solo un circuito)',
      'Neutro o fase floja en el empalme o en el tablero general (si parpadea toda la casa)',
      'Partida de un motor o compresor en la misma casa (refrigerador, bomba, lavadora, aire acondicionado)',
      'Ampolleta LED o driver de mala calidad, o dimmer que no es para LED',
      'Interruptor que corta el neutro en vez de la fase: el LED queda brillando débil o parpadea apagado',
      'Variaciones de la red de la distribuidora (lo notan también los vecinos)',
    ],
    pasos: [
      'Define si parpadea un solo punto, un circuito o toda la casa. Eso te dice dónde buscar.',
      'Con la luz apagada, comprueba con el detector o el multímetro que el interruptor corta la fase (el portalámparas debe quedar sin fase).',
      'Mide fase-neutro en el tablero mientras parte el equipo sospechoso: una caída breve sobre el 5 % indica conexión floja o acometida débil.',
      'Cambia la ampolleta por otra de buena marca o de filamento para descartar el driver.',
    ],
    solucion: [
      'Reaprieta o rehace las uniones del circuito afectado y del tablero.',
      'Conecta el interruptor en la fase. Usa dimmer compatible con LED o retíralo.',
      'Si el parpadeo es de toda la casa al partir un motor, revisa la caída de tensión del alimentador y la conexión del neutro (ver la primera falla).',
    ],
    ric: 'RIC N°03, 5.1.3 (caída de tensión); RIC N°10 (instalaciones de alumbrado).',
    calc: ['caida'],
  },
  {
    id: 'diferencial-salta', icon: '🟡', titulo: 'El diferencial salta (al conectar algo o sin razón aparente)',
    claves: 'diferencial salta dispara automatico ID fuga lluvia humedad ducha termo lavadora',
    causas: [
      'Artefacto con fuga a tierra: termo, ducha eléctrica, lavadora, hervidor, refrigerador o calefactor con resistencia dañada',
      'Humedad o agua en cajas exteriores, focos de patio, enchufes de terraza o canalizaciones enterradas (salta cuando llueve)',
      'Neutro unido a tierra después del diferencial (en una caja, un artefacto o una barra mal conectada)',
      'Neutros de dos circuitos cruzados o compartidos entre diferenciales distintos',
      'Muchos equipos electrónicos en el mismo diferencial (suman fugas normales)',
      'Diferencial dañado o muy sensible',
    ],
    pasos: [
      'Desenchufa todo lo del circuito y sube el diferencial. Si se mantiene, conecta un artefacto a la vez hasta encontrar el que lo hace saltar.',
      'Si salta sin nada enchufado, baja todos los automáticos que cuelgan del diferencial y súbelos de uno en uno para encontrar el circuito.',
      'En el circuito culpable, sin tensión, mide aislamiento con megger a 500 V entre fase y tierra y entre neutro y tierra. Debe ser al menos 0,5 MΩ (idealmente varios MΩ).',
      'Revisa que el neutro de cada circuito salga del mismo diferencial que su fase y que no toque la tierra en ninguna caja.',
      'Prueba el diferencial con su botón TEST y, si tienes instrumento, mide la corriente y el tiempo de disparo.',
    ],
    solucion: [
      'Repara o reemplaza el artefacto con fuga, o seca y sella la caja con humedad (usa el IP adecuado al exterior).',
      'Separa neutro y tierra después del diferencial y corrige los neutros cruzados.',
      'Reparte los circuitos con mucha electrónica en más de un diferencial de 30 mA.',
      'Si el diferencial falla la prueba o dispara con fugas muy bajas, cámbialo. Nunca lo puentees ni lo reemplaces por uno de más mA (menos sensible): en circuitos de alumbrado y enchufes va de 30 mA o menos.',
    ],
    ric: 'RIC N°10, 5.1.3.5 (todo circuito de alumbrado y enchufes con diferencial de 30 mA o menos); RIC N°05, 7.8.2; RIC N°19, tabla 19.1 (aislamiento mínimo 0,5 MΩ a 500 V).',
    calc: ['aislamiento'],
  },
  {
    id: 'diferencial-no-sube', icon: '⛔', titulo: 'El diferencial no se puede subir',
    claves: 'diferencial no sube no arma no rearma',
    causas: [
      'Fuga a tierra permanente en un circuito o artefacto conectado',
      'Neutro conectado a tierra aguas abajo del diferencial',
      'Diferencial con el mecanismo dañado',
    ],
    pasos: [
      'Baja todos los automáticos que dependen del diferencial y desenchufa los artefactos fijos (termo, horno).',
      'Sube el diferencial solo. Si no sube sin nada conectado, desconecta sus cables de salida: si así tampoco sube, está dañado.',
      'Si sube, ve subiendo los automáticos de uno en uno. El que lo hace caer es el circuito con falla: mide aislamiento con megger.',
    ],
    solucion: [
      'Reemplaza el diferencial dañado por uno de los mismos mA o menos (30 mA o menos en alumbrado y enchufes).',
      'Corrige la falla de aislamiento o la unión neutro-tierra del circuito encontrado.',
    ],
    ric: 'RIC N°10, 5.1.3.5; RIC N°19, tabla 19.1.',
    calc: ['aislamiento'],
  },
  {
    id: 'auto-sobrecarga', icon: '⏱️', titulo: 'El automático salta después de un rato de uso',
    claves: 'automatico salta rato sobrecarga termico estufa hervidor horno calienta',
    causas: [
      'Sobrecarga: demasiados artefactos de calor en el mismo circuito (estufa, hervidor, horno, plancha, secador)',
      'Automático de menor capacidad o curva equivocada para el circuito',
      'Conexión floja en el borne del automático que lo calienta y lo hace disparar antes',
      'Automático envejecido o dañado',
    ],
    pasos: [
      'Mide con pinza la corriente del circuito con los artefactos que usaban cuando saltó y compárala con la del automático.',
      'Suma las potencias de placa: con 220 V, cada 1.000 W son unos 4,5 A.',
      'Toca o mide la temperatura del automático y sus bornes con carga: caliente y con el borne oscuro indica unión floja.',
      'Revisa que la sección del conductor corresponda al automático (por ejemplo 2,5 mm² para 16 A en enchufes).',
    ],
    solucion: [
      'Reparte la carga en otro circuito o crea un circuito exclusivo para cocina, lavadero o calefacción.',
      'Reaprieta o reemplaza el automático. Nunca subas su capacidad sin verificar que el cable la soporta.',
    ],
    ric: 'RIC N°10 (circuitos exclusivos de cocina y lavadero y número mínimo de circuitos); RIC N°04 (capacidad de corriente de conductores).',
    calc: ['proteccion', 'cableprot'],
  },
  {
    id: 'auto-cortocircuito', icon: '⚡', titulo: 'El automático salta al instante al subirlo',
    claves: 'automatico salta inmediato cortocircuito chispa al subir',
    causas: [
      'Cortocircuito en el cableado: clavo o tornillo que perforó un cable, roedores, aislación quemada',
      'Cortocircuito dentro de un artefacto o en un enchufe o portalámparas quemado',
      'Fase unida a tierra en una caja metálica o en un artefacto',
    ],
    pasos: [
      'Desenchufa todo el circuito y sube el automático. Si se mantiene, la falla está en un artefacto: conéctalos de a uno.',
      'Si salta igual, sin tensión mide continuidad entre fase y neutro y entre fase y tierra del circuito: debe ser infinita (o muy alta) con todo desenchufado y ampolletas sacadas.',
      'Divide el circuito: abre una caja de la mitad del recorrido, separa las uniones y mide hacia cada lado hasta encerrar el tramo.',
      'Pregunta por trabajos recientes: cuadros colgados, muebles atornillados, perforaciones.',
    ],
    solucion: [
      'Reemplaza el tramo dañado de conductor (sin uniones dentro de la tubería) o el enchufe, interruptor o portalámparas quemado.',
      'Mide aislamiento con megger antes de volver a energizar.',
    ],
    ric: 'RIC N°04 (uniones solo en cajas, nunca dentro de tuberías); RIC N°19, tabla 19.1.',
    calc: ['aislamiento'],
  },
  {
    id: 'cosquilleo', icon: '🖐️', titulo: 'Da la corriente o cosquillea al tocar la lavadora, la ducha o una llave',
    claves: 'cosquilleo corriente da la corriente golpe electrico lavadora ducha llave refrigerador tierra',
    causas: [
      'El artefacto tiene fuga a la carcasa y la instalación no tiene tierra de protección o está cortada',
      'Enchufe sin conexión de tierra o adaptador que la elimina',
      'Puesta a tierra con resistencia muy alta o electrodo desconectado',
      'Fase y neutro invertidos en el enchufe con un artefacto mal aislado',
      'Neutro de la acometida cortado o quemado en neutralización (TN-S): la corriente vuelve por el electrodo y todas las masas de la casa quedan con tensión',
    ],
    pasos: [
      'Desconecta el artefacto y no lo uses hasta revisarlo.',
      'En el enchufe, mide fase-tierra: debe dar lo mismo que fase-neutro. Neutro-tierra debe ser cercano a 0 V (menos de 2 a 3 V).',
      'Mide continuidad entre la carcasa del artefacto y el pin de tierra de su enchufe.',
      'Mide la resistencia de la puesta a tierra y revisa la unión del conductor de protección en el tablero y en el electrodo.',
      'Comprueba que el diferencial del circuito dispare con su botón TEST.',
    ],
    solucion: [
      'Conecta la tierra de protección a todos los enchufes y artefactos con carcasa metálica.',
      'Repara o mejora la puesta a tierra hasta el valor que exige el esquema usado.',
      'Repara el artefacto con fuga y corrige la polaridad del enchufe.',
      'Si el circuito no tiene diferencial o este no dispara, instálalo o reemplázalo.',
    ],
    alerta: 'Un cosquilleo es una falla de aislamiento con tensión en partes que se tocan: puede volverse mortal con piel mojada.',
    ric: 'RIC N°05 (protección contra contactos indirectos); RIC N°06 (puesta a tierra); RIC N°10, 5.1.3.5.',
    calc: ['tierra', 'tt'],
  },
  {
    id: 'caliente', icon: '♨️', titulo: 'Enchufe, interruptor o automático caliente, olor a quemado',
    claves: 'caliente calienta olor quemado derretido humo enchufe interruptor alargador zapatilla',
    causas: [
      'Contacto flojo en el borne o en las pinzas del enchufe (pierde presión con el uso)',
      'Carga alta permanente en un enchufe (estufa, horno, cargador de auto) o en alargadores y zapatillas',
      'Unión con huincha o mal hecha dentro de la caja',
      'Enchufe o interruptor de mala calidad o de menor capacidad que la carga',
    ],
    pasos: [
      'Corta el circuito. Saca el enchufe y revisa bornes oscuros, plástico derretido o cobre ennegrecido.',
      'Con carga y con cuidado, mide la temperatura con termómetro infrarrojo: unos grados sobre el ambiente es normal, 20 °C o más por encima indica falla.',
      'Mide con pinza la corriente del artefacto y compárala con la capacidad del enchufe (10 A o 16 A).',
    ],
    solucion: [
      'Reemplaza el enchufe, interruptor o automático dañado. Corta el cobre ennegrecido hasta llegar a cobre limpio.',
      'Para cargas grandes, deja un enchufe de 16 A en circuito propio. Retira alargadores permanentes.',
      'Revisa los bornes del tablero en la misma visita: si uno se calentó, es probable que haya otros.',
    ],
    ric: 'RIC N°01, 6.2 (conexiones sin puntos calientes); RIC N°17, 6.1.1 y 6.1.3 (mantenimiento e inspección programada).',
    calc: [],
  },
  {
    id: 'sin-luz-parcial', icon: '🌓', titulo: 'Parte de la casa sin luz con los automáticos arriba',
    claves: 'sin luz parte de la casa media casa enchufes muertos no hay luz automaticos arriba fase',
    causas: [
      'Falta una fase del empalme (casa trifásica o bifásica): los circuitos de esa fase quedan sin energía',
      'Neutro cortado de un circuito en una unión o caja intermedia',
      'Unión suelta o quemada en una caja que alimenta los siguientes puntos',
      'Automático dañado que se ve arriba pero tiene el contacto abierto',
    ],
    pasos: [
      'Mide en la salida de cada automático contra neutro: el que no tiene tensión está dañado o sin fase de entrada.',
      'En trifásicos, mide las tres fases en el automático general y en el medidor.',
      'En el enchufe muerto, mide fase-tierra y neutro-tierra: si fase-tierra da 220 V y fase-neutro da 0, falta el neutro; si fase-tierra da 0, falta la fase.',
      'Sigue el circuito desde el último punto que funciona hasta el primero que no: la falla está en la caja entre ambos.',
    ],
    solucion: [
      'Rehace la unión en la caja encontrada con conector adecuado.',
      'Reemplaza el automático dañado.',
      'Si falta una fase del empalme, haz el reclamo a la distribuidora.',
    ],
    ric: 'RIC N°04 (uniones en cajas accesibles); RIC N°10.',
    calc: [],
  },
  {
    id: 'tension-fantasma', icon: '👻', titulo: 'El multímetro marca tensión en el neutro o en un cable desconectado',
    claves: 'tension fantasma inducida neutro tiene tension 90 100 110 detector marca',
    causas: [
      'Tensión inducida (fantasma) por un cable con tensión que va en la misma tubería: el multímetro digital marca 20 a 120 V sin carga real',
      'Neutro cortado: el cable trae la fase a través de los artefactos conectados',
      'Interruptor conectado en el neutro: el portalámparas queda con fase aunque la luz esté apagada',
    ],
    pasos: [
      'Repite la medición con un multímetro en modo LoZ (baja impedancia) o con una ampolleta de prueba: si la tensión desaparece, era inducida.',
      'Mide neutro-tierra con carga: más de 5 V en un circuito de casa indica neutro con mala conexión.',
      'Con la luz apagada, verifica qué conductor queda con fase en el portalámparas.',
    ],
    solucion: [
      'Si es inducida, no es falla: no la confundas con presencia de tensión real, pero trabaja igual como si estuviera energizado.',
      'Si el neutro está cortado, busca y rehace la unión. Si el interruptor corta el neutro, conéctalo en la fase.',
    ],
    ric: 'RIC N°17, 6.3.2 (5 reglas de oro: verificar ausencia de tensión con instrumento adecuado).',
    calc: [],
  },
  {
    id: 'consumo-alto', icon: '🧾', titulo: 'La cuenta sube o el medidor avanza con todo apagado',
    claves: 'cuenta alta consumo alto medidor avanza gira todo apagado fuga robo',
    causas: [
      'Fuga a tierra en un circuito (si el diferencial no está o no actúa)',
      'Artefacto que queda funcionando: termo con termostato malo, bomba que no corta, refrigerador con burlete dañado',
      'Conexión de otra casa o recinto en tu empalme',
      'Medidor con falla (lo revisa la distribuidora)',
    ],
    pasos: [
      'Con todo apagado y desenchufado, mira el medidor durante unos minutos. Luego baja los automáticos de uno en uno hasta que se detenga.',
      'Mide con pinza la corriente de la fase en el tablero con todo apagado: debería ser casi cero.',
      'Con pinza de fugas, abraza fase y neutro juntos: lo que marque es corriente que se va a tierra.',
      'Revisa si salen cables del tablero hacia otro recinto.',
    ],
    solucion: [
      'Repara el circuito o artefacto encontrado.',
      'Si el medidor avanza con la instalación desconectada en el automático general, pide la verificación a la distribuidora.',
    ],
    ric: 'RIC N°10, 5.1.3.5; RIC N°17, 6.1.3.',
    calc: [],
  },
];

const n = (x, d = 0) => Number(x).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });

export const fallaCasa = (id) => FALLAS_CASA.find((f) => f.id === id);

const sinTildes = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Busca por título, causas y palabras clave (sin tildes ni mayúsculas)
export function buscarFallasCasa(q) {
  const p = sinTildes(q).split(/\s+/).filter(Boolean);
  if (!p.length) return FALLAS_CASA;
  return FALLAS_CASA.filter((f) => { const t = sinTildes([f.titulo, f.claves, ...f.causas].join(' ')); return p.every((x) => t.includes(x)); });
}

// Analiza la caída de tensión al conectar carga y sugiere dónde está la falla.
//  V0: fase-neutro sin carga; Vc: fase-neutro con carga; I: corriente con carga (A, opcional)
//  Vlt: fase-tierra con carga; Vnt: neutro-tierra con carga; Ipe: corriente en la bajada al electrodo con carga (A)
//  esquema: 'TN-S' (neutralización, RIC N°05 6.4.3: neutro y tierra unidos en el tablero principal y en el electrodo) o 'TT'
//  donde: 'enchufe' (un circuito), 'tablero' (tablero general) o 'empalme' (salida del medidor)
//
// En TN-S el neutro y la tierra están unidos en el tablero general, así que ahí neutro-tierra siempre marca ~0 V
// y fase-tierra baja igual que fase-neutro: la tierra no sirve de referencia para ver la acometida. Si el neutro
// de la acometida está malo, parte de la corriente vuelve por el electrodo: eso se ve con pinza en la bajada a tierra.
// Aguas abajo (en un enchufe), neutro-tierra sí muestra la caída en el neutro del circuito.
// En TT la tierra de la casa es independiente: neutro-tierra con carga muestra la caída en todo el neutro.
export function analizarTension({ V0, Vc, I, Vlt, Vnt, Ipe, esquema = 'TN-S', donde = 'tablero', rural = false }) {
  if (!(V0 > 0) || !(Vc > 0)) return null;
  const dV = V0 - Vc;
  const pct = (dV / V0) * 100;
  const [vmin, vmax] = rangoTension(rural);
  const Z = I > 0 && dV > 0 ? dV / I : null;
  const nivel = pct <= 3 ? 'ok' : pct <= 5 ? 'atencion' : 'falla';
  const tn = esquema !== 'TT';
  const hallazgos = [];
  let sospecha = null;

  if (V0 < vmin) hallazgos.push(`Sin carga ya hay ${n(V0)} V, bajo el mínimo de ${n(vmin, 1)} V: la red llega baja. Mide en otras casas y haz el reclamo a la distribuidora.`);
  if (V0 > vmax) hallazgos.push(`Sin carga hay ${n(V0)} V, sobre el máximo de ${n(vmax, 1)} V.`);
  if (Vc < vmin) hallazgos.push(`Con carga quedan ${n(Vc)} V, bajo el mínimo de ${n(vmin, 1)} V.`);
  if (Vc > vmax) hallazgos.push(`Con carga sube a ${n(Vc)} V: si al conectar carga la tensión sube, piensa en neutro abierto en una instalación trifásica.`);

  const falla = dV > 0 && nivel !== 'ok';
  let parteNeutro = null;
  // Corriente que vuelve por el electrodo en TN-S (neutro de la acometida con alta resistencia)
  const retornoTierra = tn && Ipe != null && Ipe >= 1 && (!(I > 0) || Ipe >= 0.1 * I);

  if (tn) {
    if (donde === 'tablero' && Vnt != null && Vnt >= 2) hallazgos.push(`En TN-S el neutro y la tierra están unidos en el tablero general: ahí neutro-tierra debería marcar casi 0 V y mide ${n(Vnt)} V. Revisa el puente neutro-tierra y las barras del tablero.`);
    if (donde === 'enchufe' && Vnt != null && dV > 0) parteNeutro = Math.min(1, Vnt / dV);
    if (retornoTierra) sospecha = 'neutro-acometida';
    else if (donde === 'enchufe' && Vnt != null && Vnt >= 5 && parteNeutro >= 0.4) sospecha = 'neutro-circuito';
    else if (falla && Ipe != null && Ipe < 1) sospecha = 'fase';
  } else {
    if (Vnt != null && Vnt >= 0 && dV > 0) parteNeutro = Math.min(1, Vnt / dV);
    if (parteNeutro != null && Vnt >= 5 && parteNeutro >= 0.5) sospecha = 'neutro';
    else if (Vlt != null && Vlt > 0 && dV > 0 && V0 - Vlt >= 0.5 * dV) sospecha = 'fase';
    else if (Vnt != null && Vnt >= 10) sospecha = 'neutro';
  }

  if (falla) {
    if (sospecha === 'neutro-acometida') hallazgos.push(`Con carga circulan ${n(Ipe, 1)} A por la bajada a tierra: parte de la corriente está volviendo por el electrodo porque el neutro de la acometida (concéntrico, mufa o medidor) tiene alta resistencia o está cortado. Las masas de la casa pueden quedar con tensión.`);
    else if (sospecha === 'neutro-circuito') hallazgos.push(`Neutro-tierra en el enchufe marca ${n(Vnt)} V con carga: la caída está en el neutro de ese circuito. Revisa sus uniones y el borne del neutro en el tablero.`);
    else if (sospecha === 'neutro') hallazgos.push(`Neutro-tierra con carga marca ${n(Vnt)} V: la mayor parte de la caída está en el neutro. Revisa uniones del neutro en tablero, medidor, mufa y concéntrico.`);
    else if (sospecha === 'fase') hallazgos.push(tn ? 'Casi no circula corriente por la bajada a tierra: el neutro de la acometida conduce bien. La caída está en la fase, en un conductor delgado o en la red.' : `Fase-tierra también baja (${n(Vlt)} V): la caída está en la fase o en la red. Revisa bornes de fase, automático general y acometida.`);
    else if (tn && Ipe == null) hallazgos.push('En TN-S, para saber si es el neutro de la acometida, mide con pinza la bajada al electrodo con la carga encendida: más de 1 A indica que la corriente vuelve por tierra.');
    if (donde === 'empalme') hallazgos.push('Mediste en la salida del medidor: la falla está en la acometida o en la red. No la intervengas, es de la distribuidora.');
    else hallazgos.push('Repite la medición en la salida del medidor: si allí no baja, la falla está entre el medidor y el tablero.');
  }
  if (Z != null) {
    if (Z > 0.8) hallazgos.push(`La impedancia aparente del lazo es ${n(Z, 2)} Ω. En una casa urbana sana suele ser menor a 0,5 Ω: hay una unión de alta resistencia o un conductor muy delgado.`);
    else if (Z > 0.5) hallazgos.push(`La impedancia aparente del lazo es ${n(Z, 2)} Ω: algo alta, revisa conexiones y largo de la acometida.`);
  }
  if (dV > 0 && I > 0 && Z != null) {
    const P = dV * I;
    if (P >= 100) hallazgos.push(`En las uniones y conductores se están perdiendo unos ${n(P)} W en calor: eso es lo que quema el neutro.`);
  }
  return { dV, pct, nivel, Z, vmin, vmax, sospecha, parteNeutro, hallazgos };
}

// ---------- Informe de diagnóstico para el cliente ----------
const num = (s) => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
const idDeMarca = (k) => k.replace(/-\d+$/, '');

// Mediciones de «Tensión con carga» con lo mínimo para analizarlas, o null
export function tensionParaInforme(v) {
  if (!v || !(num(v.V0) > 0) || !(num(v.Vc) > 0)) return null;
  const tn = v.esquema !== 'TT';
  return { esquema: v.esquema || 'TN-S', donde: v.donde || 'tablero', rural: v.rural || 'no', V0: v.V0, Vc: v.Vc, I: v.I ?? '', Vnt: v.Vnt ?? '', ...(tn ? { Ipe: v.Ipe ?? '' } : { Vlt: v.Vlt ?? '' }) };
}
export function analizarTensionInforme(t) {
  if (!t) return null;
  const tn = t.esquema !== 'TT';
  return analizarTension({ V0: num(t.V0), Vc: num(t.Vc), I: num(t.I), Vlt: tn ? null : num(t.Vlt), Ipe: tn ? num(t.Ipe) : null, Vnt: num(t.Vnt), esquema: t.esquema, donde: t.donde, rural: t.rural === 'si' });
}

// Informe nuevo con los síntomas que tienen pasos marcados en la guía y la última medición de tensión
export function nuevoDiagnostico({ marc = {}, tension = null } = {}, hoy = new Date()) {
  const sintomas = FALLAS_CASA.filter((f) => f.pasos.some((_, i) => marc[`${f.id}-${i}`])).map((f) => f.id);
  const marcas = Object.fromEntries(Object.entries(marc).filter(([k, v]) => v && sintomas.includes(idDeMarca(k))));
  const t = tensionParaInforme(tension);
  const fecha = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return { fecha, clienteId: '', cliente: { nombre: '', rut: '', direccion: '', comuna: '' }, sintomas, marcas, tension: t, conTension: !!t, causa: '', trabajo: '', recomendaciones: '' };
}

// Por cada síntoma del informe: los pasos revisados (texto) y la referencia del pliego
export function revisadoDiagnostico(d) {
  return (d?.sintomas || []).map(fallaCasa).filter(Boolean).map((f) => ({
    id: f.id, icon: f.icon, titulo: f.titulo, ric: f.ric,
    pasos: f.pasos.filter((_, i) => d.marcas?.[`${f.id}-${i}`]), total: f.pasos.length,
  }));
}

export const diagnosticoVacio = (d) => !d || (!(d.sintomas || []).length && !String(d.causa || '').trim() && !String(d.trabajo || '').trim() && !String(d.recomendaciones || '').trim());
