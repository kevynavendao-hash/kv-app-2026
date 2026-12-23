// Esquemas de conexión: qué borne va con qué borne, paso a paso. Cada ficha tiene sus dibujos (esquemas-dibujos.js), los
// pasos, lo que pide el RIC con su punto y cómo probar antes de entregar. La pantalla está en esquemas-ui.js.
// Regla de la app: una nota que resume el pliego lleva su punto; las demás empiezan con «Analogía:», «Criterio:» o
// «En la app:». Lo revisa tests/esquemas.test.mjs. Las fichas de medición toman los pasos de guias-medicion.js.
// barra: título corto para la barra de arriba. alcance: qué no trata el RIC de este caso; va antes de las notas.
import * as D from './esquemas-dibujos.js';

export const GRUPOS_ESQUEMAS = [
  { id: 'alumbrado', titulo: 'Alumbrado y enchufes' },
  { id: 'medir', titulo: 'Conectar el instrumento para medir' },
  { id: 'plc', titulo: 'Transmisores al PLC' },
  { id: 'respaldo', titulo: 'Respaldo y autos eléctricos' },
  { id: 'cctv', titulo: 'Cámaras' },
];

// ---------- Notas que se repiten ----------
// Una nota del pliego empieza con su tema y dos puntos; la pantalla lo muestra en negrita.
const COLORES = 'Fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco y protección verde o verde/amarillo (RIC N°04, 5.32).';
const UNIONES = 'Uniones: siempre dentro de cajas; no se permite alimentar «de centro a centro» sin caja (RIC N°10, 5.1.2.2). No se hacen en la caja de un interruptor (RIC N°10, 5.1.2.3), dentro de un tablero ni en los ductos (RIC N°04, 5.34).';
const METODO = 'Cómo unir: se aceptan la soldadura, los conectores cónicos y los comprimidos con herramienta, y se evitan las uniones que dependen solo de la fuerza o la destreza de la mano (RIC N°04, 5.11). La soldadura de estaño y los cónicos llegan hasta 6 mm² (RIC N°04, 5.11.1 y 5.11.3). La unión se aísla hasta recuperar al menos el aislamiento del conductor (RIC N°04, 5.25).';
const TERMINALES = 'Terminales: el cable, o sea el conductor de varios alambres (RIC N°04, 4.21), lleva terminal, salvo que el borne esté hecho para no necesitarlo (RIC N°04, 5.9).';
const CAJAS = 'Cajas: queda libre el 25 % del volumen (RIC N°04, 5.23) y la ocupación de las entradas es de 50 % como máximo (RIC N°04, 5.12.3). En una de hasta 400 cm³ van hasta 12 conductores de 8,37 mm² o menos, por no más de 5 entradas (RIC N°10, 5.1.2.14). Si es metálica y las tuberías no, se conecta a la protección con un perno propio (RIC N°04, 5.13).';
const LLENA = 'Caja llena: en este esquema entran 12 conductores, el máximo de una caja de hasta 400 cm³ (RIC N°10, 5.1.2.14). Si agregas otro conductor, usa una caja más grande.';
const CENTRO = 'Centro de luz: termina en una caja de derivación, salvo las luminarias embutidas (RIC N°10, 5.1.2.12), y lleva conductor de protección (RIC N°10, 5.1.2.13). Los conductores no sostienen la luminaria (RIC N°10, 5.1.2.11).';
const PROTECCION = 'Protecciones: el circuito lleva automático, y todo lo conectado a él, como módulos, sensores y conductores, soporta al menos su corriente (RIC N°10, 5.1.3.4). Lleva además diferencial de 30 mA o menos (RIC N°10, 5.1.3.5).';
const CLASE = 'Es de clase A si la corriente de fuga puede no ser senoidal, como con cargas no lineales, y de clase B si la carga puede no tener paso por cero (RIC N°05, 7.8.3). La iluminación LED y los sistemas informáticos son cargas no lineales (RIC N°03, 6.4.3).';
const DIFERENCIAL = `Diferencial: su corriente nominal es igual o mayor que la del automático de aguas arriba, o que la suma de los de aguas abajo (RIC N°10, 5.1.3.6). De él salen hasta 3 circuitos y, si lleva más de uno, no puede cubrir toda la instalación; se exceptúa el de 300 mA que acompaña a la protección general (RIC N°10, 5.1.3.7). ${CLASE}`;
const NEUTRO = 'El neutro es como mínimo igual a la fase (RIC N°10, 5.1.5.3).';
const SECCION = `Conductores: 1,5 mm² como mínimo en circuitos de iluminación y 2,5 mm² en circuitos mixtos (RIC N°04, 5.4). ${NEUTRO} ${COLORES}`;
const SECCION_ENCHUFES = `Conductores: 2,5 mm² como mínimo en circuitos de enchufes (RIC N°04, 5.4). ${NEUTRO} ${COLORES}`;
const EXCLUSIVOS = 'Locales comerciales e industriales: la iluminación y los enchufes van en circuitos exclusivos, no mixtos (RIC N°10, 5.3.9).';
const ALTURA = 'Interruptor: va en su caja, salvo en molduras, bandejas livianas o pilares diseñados para montarlo (RIC N°10, 5.1.2.6). Queda en un punto accesible, entre 0,80 y 1,40 m del piso medidos desde su punto más bajo, y desde donde se vea su efecto; esto último no rige para luces de vigilancia, jardines y servicios comunes de edificios (RIC N°10, 5.1.2.4).';
const VIVIENDA = 'Viviendas: cada centro de luz tiene su propio interruptor y no se alimenta desde un enchufe. Los recintos de más de 10 m² llevan dos centros como mínimo (RIC N°10, 5.2.2 a).';
const POLARIDAD = 'Criterio: el interruptor corta la fase, nunca el neutro, para que la luminaria quede sin tensión al apagarla. Se comprueba con el ensayo de polaridad (RIC N°19, 7.8.1).';
const RETORNO = 'Criterio: el código de colores del RIC no nombra el retorno. En el dibujo va morado para distinguirlo; en la obra no uses blanco ni verde y marca las dos puntas.';
const BORNES = 'En la app: los bornes se llaman L, 1 y 2. Algunas marcas usan otras letras: confirma con el esquema impreso en el módulo.';
const INTEMPERIE = 'A la intemperie: rigen las reglas de local mojado (RIC N°11, 5.6.2), con canalizaciones estancas de uniones IPX4 como mínimo (RIC N°11, 5.6.3) y artefactos IPX4 (RIC N°11, 5.6.5). Los aparatos de mando, las protecciones y los enchufes van fuera de esa zona; si no se puede, son IPX4 o van en cajas que den ese grado (RIC N°11, 5.6.4). En viviendas, los equipos son de IP44 o más bajo alero y de IP54 o más si les llega la lluvia (RIC N°10, 5.2.4), con protección UV si les llega el sol (RIC N°10, 5.2.5).';
const ENERGIA = 'Control automático: de los pliegos, solo el RIC N°14 lo exige. Rige en edificios nuevos y en equipos nuevos de edificios existentes, salvo edificios residenciales u oficinas de menos de 2.500 m², departamentos de menos de 300 m² y áreas comunes de edificios de viviendas de menos de 5 pisos o de menos de 1.000 m² (RIC N°14, 2.1 a 2.3.3). Al entregar, el control se prueba calibrado, ajustado y programado según su manual (RIC N°14, 5.9.1).';
const EXTERIOR = 'Luz exterior: en los edificios donde rige ese pliego, se apaga sola cuando hay luz natural suficiente (RIC N°14, 5.3.4.2). La de fachada y paisaje se apaga además desde la medianoche o el cierre del negocio, lo que ocurra más tarde, hasta las 6:00 o la apertura, lo que ocurra primero, o en el horario que fije la autoridad. Se exceptúan la que se deje por seguridad y la que use energía almacenada de un sistema renovable o de cogeneración eficiente del edificio (RIC N°14, 5.3.4.3).';
const NOCHE = 'Reducción nocturna: en esos edificios, el resto de la luz exterior y la de señalización bajan su potencia 30 % como mínimo en al menos uno de estos casos: desde la medianoche o dentro de una hora del cierre, lo que ocurra más tarde, hasta las 6:00 o la apertura, lo que ocurra primero; o cuando no se detecta actividad en un tiempo de hasta 15 minutos (RIC N°14, 5.3.4.4). Los temporizadores guardan la hora y el programa al menos 10 horas sin energía (RIC N°14, 5.3.4.5). Criterio: la fotocelda sola no hace nada de esto, así que agrega un reloj o un sensor.';
const SUR = 'Criterio: orienta la fotocelda al sur, sin sol directo, y donde no le llegue la luz de la propia lámpara, porque quedaría encendiendo y apagando.';
const COLOR_FOTOCELDA = 'Criterio: negro, blanco y rojo son los colores del fabricante de la fotocelda, no los del RIC. Confírmalos en su etiqueta.';

const PRUEBA_LUZ = [
  'Sin tensión: continuidad de la protección entre la barra PE del tablero y cada luminaria (RIC N°19, 7.2.1).',
  'Sin tensión y sin lámparas ni equipos electrónicos: aislamiento con 500 V CC entre fase, neutro y protección, de a pares, con 0,5 MΩ o más (RIC N°19, 7.3.1 y tabla 19.1). Deja los interruptores encendidos para incluir el retorno.',
];
const PRUEBA_DIFERENCIAL = 'Prueba el diferencial con instrumento (RIC N°19, 7.6.7.1).';
const PRUEBA_APAGADA = 'Con tensión y la luz apagada: entre el borne L de la luminaria y la protección no debe haber 220 V. Si los hay, el interruptor está cortando el neutro.';

// Transmisores
const SIN_RIC = 'Criterio: el RIC no trata cómo se conecta un transmisor a un PLC. Los bornes salen del manual del transmisor y del de la entrada analógica, que mandan sobre este dibujo.';
const TUBERIA = 'Tuberías: la señal no va en la misma que la fuerza, porque en una tubería solo van los conductores de un mismo circuito (RIC N°04, 5.27). En un conducto o shaft común, la canalización de control se separa de la eléctrica (RIC N°04, 7.1.7).';
const BORNERA = 'Bornera: en tableros de 8 circuitos o más, el cableado que alimenta consumos externos llega a regletas, no directo a los aparatos (RIC N°02, 6.2.12). Criterio: úsala también en tableros más chicos, para poder soltar y medir el lazo.';
const CONTROL_10A = 'Alimentación del control: el PLC y los instrumentos montados en el tablero van en circuitos independientes, con protección de 10 A como máximo (RIC N°02, 6.2.15).';
const EXTRA_BAJA = 'Extra baja tensión: si los 24 V se usan como medida de protección contra contactos, la fuente tiene aislación galvánica (RIC N°05, 8.6.2 a), el circuito no se pone a tierra ni se une a otro de mayor tensión (RIC N°05, 8.6.2 b) y las carcasas de sus equipos no se conectan a propósito a tierra ni a conductores de protección (RIC N°05, 8.6.2 c).';
const PANTALLA = 'Criterio: la pantalla del cable se conecta a tierra en un solo extremo, el del tablero. En el transmisor queda cortada y aislada.';
const FUSIBLE = 'Criterio: un fusible por lazo en el +24 V evita que un corto en un cable deje sin energía a los demás.';
const COLOR_24V = 'Criterio: el código de colores del RIC es para fases, neutro y protección, no para 24 V CC. Los del dibujo son solo para distinguir los hilos. El verde queda reservado para la protección (RIC N°04, 5.33).';
const PRUEBA_LAZO = [
  'Sin tensión y con el transmisor y el PLC sueltos: aislamiento con 250 V CC y 0,25 MΩ o más, por ser extra baja tensión (RIC N°19, 7.3.2, 7.3.5 y tabla 19.1).',
  'Con tensión: mide entre los bornes de alimentación del transmisor. No puede bajar del mínimo de su ficha, tampoco cuando entrega 20 mA.',
  'Ensayo funcional (RIC N°19, 7.11.1): aplica un valor conocido, por ejemplo el cero y el máximo, y comprueba que el PLC muestra lo mismo.',
];

// Respaldo
const NUNCA_JUNTAS = 'Una sola fuente: el tablero de transferencia garantiza que la red y el grupo jamás estén presentes a la vez en la carga (RIC N°02, 4.25.1.9).';
const TIERRA_GRUPO = 'Puesta a tierra del grupo: es obligatoria. El neutro de la alimentación va conectado directamente a tierra (RIC N°05, 6.4.1 en TN y 8.7.7.2 en TT) y la carcasa también (RIC N°07, 5.4.5 y RIC N°06, 7.2).';
const TNS = 'TN-S: la tierra de servicio y la de protección bajan por conductores separados y se unen en el electrodo y en el tablero principal. El diferencial va siempre después de esa unión (RIC N°05, 6.4.3).';
const OHMS = 'Valor de la tierra: la de servicio mide 20 Ω o menos (RIC N°06, 6.1), o hasta 80 Ω si se cumplen todas las condiciones del RIC N°06, 6.2.1 o 6.2.2.';
const FERIAS = 'Ferias, circos y eventos: en carnavales, circos, ferias, eventos masivos, parques de entretenciones y lugares similares (RIC N°11, 17.1.1), el generador trabaja solo con neutralización (RIC N°11, 17.4.7.2), la tierra de protección medida es de 20 Ω o menos (RIC N°11, 17.4.2.3), el neutro del punto de estrella se une a las partes metálicas expuestas del generador (RIC N°11, 17.4.7.3) y todas las termomagnéticas cortan a la vez los polos activos y la tierra de servicio, o sea el neutro (RIC N°11, 17.4.2.4). Cada circuito lleva diferencial de 30 mA o menos (RIC N°11, 17.3.1); en los finales de iluminación, enchufes y equipos portátiles de hasta 32 A es tipo A o tipo B, según la componente continua (RIC N°11, 17.4.2.5). No se usan conductores monopolares de menos de 10 mm² (RIC N°11, 17.3.2) y las uniones de cables o cordones van en cajas IP45 o más (RIC N°11, 17.4.5.8).';
const OMNIPOLAR = 'Corte general: la protección general corta la fase y el neutro a la vez (RIC N°06, 6.5). Cada tablero de distribución lleva además su general omnipolar, salvo los domiciliarios de hasta 3 circuitos (RIC N°02, 6.6.2). En la app: el dibujo no muestra la del tablero de las cargas.';
const FIJOS = 'Automáticos en vertical: la alimentación llega a los contactos fijos, para que los de abajo queden sin tensión al abrir. Si no es posible por una razón técnica, un letrero bajo cada uno lo advierte (RIC N°02, 6.3.2).';
const PILOTO = 'Luces piloto: el tablero las lleva en cada fase, conectadas a su entrada, y si tiene alimentación de emergencia distinguen qué fuente entrega la energía. Se exceptúan los domiciliarios de hasta 3 circuitos (RIC N°02, 6.2.14).';
const PEINE = 'Barra o peine: el paso del diferencial a dos o más automáticos se hace con barra de distribución o peine, no de aparato a aparato (RIC N°02, 6.2.4.2).';
const VENTILADO = 'Ubicación del grupo: en sistemas de emergencia va en un lugar ventilado, donde los gases de escape no puedan entrar a zonas ocupadas (RIC N°08, 8.4), y al que solo llegue personal calificado o instruido (RIC N°08, 8.5). Criterio: ventílalo igual en una casa, porque el monóxido de carbono mata.';
const ABIERTA = 'Transferencia abierta: la de este esquema pasa las cargas de una fuente a la otra sin unirlas (RIC N°09, 4.19), así que no le rigen las disposiciones técnicas del RIC N°09. A una transferencia cerrada sí le rigen (RIC N°09, 5.14).';
const CIRCUITOS = 'Cargas con respaldo: sus circuitos de iluminación y enchufes llevan diferencial de 30 mA o menos (RIC N°10, 5.1.3.5). En la app: el dibujo muestra uno solo; si respaldas toda la instalación, reparte los circuitos en dos o más.';
const TRAMOS = `Conductores: 4 mm² como mínimo si el tramo es alimentador y 2,5 mm² si es subalimentador (RIC N°04, 5.4). ${COLORES}`;
const UN_ELECTRODO = 'Criterio: si el grupo queda junto al tablero, puede usar la misma puesta a tierra de la instalación. El dibujo muestra dos porque suele quedar lejos.';

// Reglas de cualquier circuito o tablero: si una ficha trae tres o más, la pantalla las pliega para que se vean primero las del
// esquema. El título del pliegue nombra sus temas.
export const GENERALES = new Set([UNIONES, METODO, TERMINALES, CAJAS, PROTECCION, DIFERENCIAL, SECCION, SECCION_ENCHUFES, EXCLUSIVOS, TRAMOS, FIJOS, PILOTO, PEINE]);

export const ESQUEMAS = [
  // ============================== 1. ALUMBRADO Y ENCHUFES ==============================
  {
    id: 'interruptor-simple', grupo: 'alumbrado', icon: '💡', titulo: 'Interruptor simple (9/12)', sub: 'Una luz desde un lugar',
    claves: '9/12 un efecto luz lampara ampolleta foco apagador punto de luz centro dormitorio retorno',
    resumen: 'Un interruptor enciende una luz. La fase pasa por el interruptor; el neutro y la protección van directo a la luminaria.',
    dibujos: [[null, D.dibujoSimple]],
    pasos: [
      'Lleva fase, neutro y protección desde el tablero a la caja de derivación.',
      'Baja la fase al borne L del interruptor.',
      'Del borne 1 sube el retorno a la caja y de ahí sigue al borne L de la luminaria.',
      'Une en la caja el neutro y la protección con los que van a la luminaria. No pasan por el interruptor.',
    ],
    notas: [UNIONES, METODO, TERMINALES, CAJAS, CENTRO, PROTECCION, DIFERENCIAL, SECCION, EXCLUSIVOS, ALTURA, VIVIENDA, POLARIDAD, RETORNO, BORNES],
    prueba: [...PRUEBA_LUZ, PRUEBA_APAGADA, PRUEBA_DIFERENCIAL],
    calcs: [['conductor', 'Sección de conductor'], ['caida', 'Caída de tensión'], ['zonas/bano', 'Dónde puede ir en un baño']],
  },
  {
    id: 'interruptor-doble', grupo: 'alumbrado', icon: '💡', titulo: 'Interruptor doble (9/15)', sub: 'Dos luces desde una caja',
    claves: '9/15 dos efectos luz lampara ampolleta foco apagador dos teclas living comedor retorno',
    resumen: 'Una caja con dos teclas enciende dos luces por separado. Entra una sola fase y salen dos retornos.',
    dibujos: [[null, D.dibujoDoble]],
    pasos: [
      'Lleva fase, neutro y protección desde el tablero a la caja de derivación.',
      'Baja la fase al borne L. En el 9/15 ese borne alimenta las dos teclas.',
      'Del borne 1 sale el retorno de la luz 1 y del borne 2, el de la luz 2. Márcalos para no cruzarlos.',
      'El neutro y la protección van directo a las dos luminarias.',
    ],
    notas: [UNIONES, METODO, TERMINALES, CAJAS, LLENA, CENTRO, PROTECCION, DIFERENCIAL, SECCION, EXCLUSIVOS, ALTURA, VIVIENDA,
      'Criterio: si armas el doble con dos módulos 9/12, une sus bornes L con un puente de borne a borne, sin empalme.', POLARIDAD, RETORNO, BORNES],
    prueba: [...PRUEBA_LUZ, PRUEBA_APAGADA, 'Enciende cada tecla por separado: la otra luz no debe cambiar.', PRUEBA_DIFERENCIAL],
    calcs: [['conductor', 'Sección de conductor'], ['caida', 'Caída de tensión'], ['zonas/bano', 'Dónde puede ir en un baño']],
  },
  {
    id: 'escalera', grupo: 'alumbrado', icon: '💡', titulo: 'Escalera o combinación (9/24)', barra: 'Escalera (9/24)', sub: 'Una luz desde dos lugares',
    claves: '9/24 conmutado combinacion viajeros pasillo dormitorio cama dos puntos tres puntos cruzamiento interruptor de escalera',
    resumen: 'Dos interruptores 9/24 encienden y apagan la misma luz, por ejemplo al pie y al final de la escalera, o en la puerta y junto a la cama.',
    dibujos: [[null, D.dibujoEscalera]],
    pasos: [
      'Lleva la fase al borne L (común) del primer interruptor.',
      'Une los dos interruptores con dos viajeros: borne 1 con 1 y borne 2 con 2.',
      'Del borne L (común) del segundo sale el retorno al borne L de la luminaria.',
      'El neutro y la protección van directo a la luminaria.',
    ],
    notas: [UNIONES, METODO, TERMINALES, CAJAS, LLENA, CENTRO, PROTECCION, DIFERENCIAL, SECCION, EXCLUSIVOS, ALTURA,
      'Señal luminosa: en escalas y pasillos de edificios multivivienda, oficinas, locales de reunión y otros recintos cerrados con luz de uso esporádico, el interruptor lleva una permanente para ubicarlo a oscuras (RIC N°10, 5.1.2.5).',
      'Criterio: no lleves fase y neutro a los interruptores para ahorrar un conductor, como en algunas instalaciones antiguas. La luminaria puede quedar con fase aunque esté apagada.',
      'Criterio: para tres o más puntos, intercala un interruptor de cruzamiento por cada punto extra entre los viajeros, con un 9/24 en cada extremo.',
      POLARIDAD, 'Criterio: el código de colores del RIC no nombra el retorno ni los viajeros. En el dibujo van morado y café para distinguirlos; en la obra no uses blanco ni verde y marca las puntas.', BORNES],
    prueba: [...PRUEBA_LUZ, 'Prueba las cuatro combinaciones: cada interruptor debe cambiar la luz sin importar cómo quedó el otro. Si funciona solo a veces, hay un viajero conectado al borne L.', PRUEBA_APAGADA, PRUEBA_DIFERENCIAL],
    calcs: [['conductor', 'Sección de conductor'], ['caida', 'Caída de tensión']],
  },
  {
    id: 'sensor-movimiento', grupo: 'alumbrado', icon: '📡', titulo: 'Sensor de movimiento', sub: 'Enciende al detectar a alguien',
    claves: 'pir detector presencia ocupacion pasillo estacionamiento bano automatico luz',
    resumen: 'Sensor de tres hilos: necesita fase y neutro para funcionar, y su salida L’ entrega la fase a la luminaria cuando detecta movimiento.',
    dibujos: [[null, D.dibujoSensor]],
    pasos: [
      'Conecta la fase al borne L y el neutro al borne N del sensor.',
      'La salida L’ va al borne L de la luminaria. En otras marcas se llama A, LOAD o trae una flecha.',
      'El neutro y la protección van directo a la luminaria.',
      'Para encender a mano, conecta un interruptor en paralelo con el sensor: un lado en L y el otro en L’.',
      'Ajusta el tiempo de encendido y el nivel de luz (TIME y LUX), y camina por la zona para comprobar el alcance.',
    ],
    notas: [ENERGIA,
      'Encendido a mano: en esos edificios, el sensor de luz interior debe permitirlo, con un interruptor al menos en el acceso (RIC N°14, 5.3.2.1): ahí el interruptor en paralelo no es opcional. El dispositivo de control es de fácil acceso y queda donde se vea la luz que controla (RIC N°14, 5.3.2.4).',
      'Sensor: en esos edificios es IP20 como mínimo en recintos cerrados, IP42 en pasillos e IP44 en recintos húmedos (RIC N°14, 5.3.2.3), y cumple el protocolo de la SEC o, si no lo hay, la IEC 60669-2-1 (RIC N°14, 5.3.2.6).',
      'Zonas: en esos edificios, cada sensor cubre hasta 200 m² si la superficie total es de 1.000 m² o menos (RIC N°14, 5.3.2.2). Las áreas comunes llevan control automático que actúa tras 20 minutos sin actividad (RIC N°14, 5.3.2.7). En estacionamientos, cada luminaria baja 30 % como mínimo tras 20 minutos sin actividad, en zonas de hasta 350 m²; apagar algunas para llegar a ese 30 % se acepta solo en casos justificados, sin perder seguridad (RIC N°14, 5.3.3.2).',
      'Entrega: en esos edificios se certifica que cada sensor quedó instalado y dirigido como pide su fabricante (RIC N°14, 5.9.2.1.1). Si el proyecto tiene hasta siete sensores de ocupación se prueban todos, y queda en un protocolo firmado por el instalador (RIC N°14, 5.9.2.1.2). Con más de siete, se prueba cada combinación distinta de tipo de sensor y forma del espacio, con el mismo protocolo (RIC N°14, 5.9.2.1.3).',
      UNIONES, METODO, TERMINALES, CAJAS, CENTRO, PROTECCION, DIFERENCIAL, SECCION, EXCLUSIVOS, INTEMPERIE,
      'Criterio: móntalo a unos 2 m de altura y a 50 cm o más de la lámpara, lejos de calefactores y del sol directo.',
      'Criterio: compara la potencia de las luminarias con el máximo del sensor. Para LED suele ser menor que para ampolletas incandescentes.',
      'Criterio: el sensor de dos hilos, sin neutro, se conecta en serie como un interruptor simple y no siempre sirve con LED.', RETORNO],
    prueba: [...PRUEBA_LUZ, 'Con tensión, espera el minuto de arranque del sensor y camina por la zona. La luz enciende y se apaga al cumplirse el tiempo.', 'Prueba el interruptor a mano con el sensor en reposo.', PRUEBA_DIFERENCIAL],
    calcs: [['conductor', 'Sección de conductor'], ['iluminacion', 'Cuántas luminarias necesito']],
  },
  {
    id: 'fotocelda', grupo: 'alumbrado', icon: '🔆', titulo: 'Fotocelda', sub: 'Enciende sola al oscurecer',
    claves: 'fotocontrol crepuscular luz exterior patio jardin noche dia fachada negro blanco rojo',
    resumen: 'La fotocelda de tres cables recibe fase y neutro, y entrega la fase a la luminaria cuando oscurece.',
    dibujos: [[null, D.dibujoFotocelda]],
    pasos: [
      'Conecta el cable negro a la fase del circuito y el blanco al neutro.',
      'Conecta el cable rojo al borne L de la luminaria.',
      'El neutro y la protección van directo a la luminaria.',
      'Haz todas las uniones dentro de la caja de derivación.',
    ],
    notas: [COLOR_FOTOCELDA, SUR, ENERGIA, EXTERIOR, NOCHE, INTEMPERIE, UNIONES, METODO, TERMINALES, CAJAS, CENTRO, PROTECCION, DIFERENCIAL, SECCION, EXCLUSIVOS,
      'Criterio: suma la potencia de las luminarias y compárala con el máximo de la fotocelda. Si lo pasa, usa el esquema de fotocelda con contactor.', RETORNO],
    prueba: [...PRUEBA_LUZ, 'De día y con tensión, tapa la fotocelda: la luz enciende entre unos segundos y 5 minutos, según el modelo. Destápala y debe apagarse.', PRUEBA_DIFERENCIAL],
    calcs: [['esquemas/fotocelda-contactor', 'Fotocelda con contactor'], ['conductor', 'Sección de conductor']],
  },
  {
    id: 'fotocelda-contactor', grupo: 'alumbrado', icon: '🎛️', titulo: 'Fotocelda con contactor', sub: 'Para varias luminarias',
    claves: 'fotocontrol crepuscular alumbrado exterior estacionamiento cancha letrero proyectores bobina a1 a2 mucha carga',
    resumen: 'Cuando la carga pasa lo que aguanta la fotocelda, esta solo manda la bobina de un contactor y el contacto lleva la corriente de las luminarias.',
    dibujos: [[null, D.dibujoFotoceldaContactor]],
    pasos: [
      'Arma un circuito solo para el mando, con su automático de 10 A como máximo.',
      'Lleva la fase del mando al cable negro de la fotocelda, y el cable rojo al borne A1 de la bobina.',
      'Conecta al neutro del mando el cable blanco de la fotocelda y el borne A2 de la bobina.',
      'Lleva la fase del circuito de luces al borne 1 del contactor. Del borne 2 sale a todas las luminarias, en paralelo.',
      'El neutro y la protección del circuito de luces van directo a cada luminaria.',
    ],
    notas: [
      'Circuito de mando: la bobina y los demás dispositivos de control montados en el tablero se alimentan desde un circuito independiente, con protección de 10 A como máximo (RIC N°02, 6.2.15).',
      'Dentro del tablero: no se unen conductores (RIC N°04, 5.34). Las derivaciones del dibujo, marcadas con un punto negro, se hacen en una bornera.',
      'Bornera: en tableros de 8 circuitos o más, los conductores que van a las luminarias salen de regletas, no directo del contactor (RIC N°02, 6.2.12).',
      'Encender y apagar: no se hace con el automático (RIC N°10, 5.1.3.8). De eso se encarga el contactor.',
      'Criterio: elige el contactor por la tabla de alumbrado LED del fabricante, no solo por los amperes, porque las fuentes LED piden un golpe de corriente al encender. La bobina del dibujo es de 220 V.',
      'Criterio: para encender a mano, agrega un selector de tres posiciones (manual, 0, automático) que lleve a A1 la fase o el cable rojo.',
      'Criterio: si repartes las luminarias en más circuitos, cada uno lleva su automático y un polo propio del contactor.',
      COLOR_FOTOCELDA, SUR, ENERGIA, EXTERIOR, NOCHE, INTEMPERIE, UNIONES, METODO, TERMINALES, CAJAS, CENTRO, PROTECCION, DIFERENCIAL, SECCION, EXCLUSIVOS],
    prueba: [...PRUEBA_LUZ, 'De día y con tensión, tapa la fotocelda: el contactor cierra y encienden todas las luminarias. Destápala y deben apagarse.', PRUEBA_DIFERENCIAL],
    calcs: [['comandos', 'Más esquemas de comandos con contactor'], ['alumbrado', 'Alumbrado público'], ['conductor', 'Sección de conductor']],
  },
  {
    id: 'enchufes', grupo: 'alumbrado', icon: '🔌', titulo: 'Enchufes de un circuito', sub: 'En paralelo, con la unión en la caja',
    claves: 'enchufe toma corriente tomacorriente 10 a 16 a hembra doble triple paralelo circuito tierra al centro',
    resumen: 'Todos los enchufes van en paralelo: fase con fase, neutro con neutro y protección con protección.',
    dibujos: [[null, D.dibujoEnchufes]],
    pasos: [
      'Lleva fase, neutro y protección desde el tablero a la primera caja, y de caja en caja a las siguientes.',
      'En cada caja une el conductor que llega, el que sigue y un tramo corto que va al enchufe.',
      'Conecta la protección al borne del centro, y la fase y el neutro a los bornes de los lados.',
      'Deja la fase del mismo lado en todos los enchufes.',
    ],
    notas: [
      'Unión en la caja del enchufe: se permite si es una caja de derivación, con no más de 3 entradas y volumen libre suficiente (RIC N°10, 5.1.2.3).',
      METODO, TERMINALES, CAJAS,
      'Cuántos enchufes: cada uno, simple, doble o triple, cuenta como 250 W si no conoces la carga (RIC N°10, 5.1.4.6), y el circuito se llena hasta el 90 % de su capacidad (RIC N°10, 5.1.4.4): con 16 A en 220 V caben 12.',
      'Módulos: su corriente no puede ser menor que la del automático (RIC N°10, 5.1.2.9): con 16 A no sirve uno de 10 A. Todos llevan alvéolos protegidos (RIC N°10, 5.1.2.8).',
      PROTECCION, DIFERENCIAL,
      SECCION_ENCHUFES, EXCLUSIVOS,
      'Montaje: los enchufes van en su caja, salvo en molduras, bandejas livianas o pilares diseñados para montarlos (RIC N°10, 5.1.2.6), en puntos accesibles y a la altura que pida el uso (RIC N°10, 5.1.2.7). En jardines infantiles, salas de párvulos y salas cuna no pueden ir a menos de 1,5 m del piso (RIC N°11, 4.3.4).',
      INTEMPERIE,
      'Diferencial a la intemperie: de 30 mA o menos, y de 10 mA o menos si el circuito alimenta aparatos móviles o portátiles, salvo que uses tensión extra baja (RIC N°11, 5.6.1).',
      'Criterio: con la unión en la caja y un tramo corto, puedes sacar un enchufe sin cortar la protección de los que siguen.',
      'Criterio: el RIC no dice de qué lado va la fase. Elige uno y repítelo en toda la instalación.'],
    prueba: [
      'Sin tensión: continuidad de la protección entre la barra PE del tablero y el borne de tierra de cada enchufe (RIC N°19, 7.2.1).',
      'Sin tensión y sin nada enchufado: aislamiento con 500 V CC entre fase, neutro y protección, de a pares, con 0,5 MΩ o más (RIC N°19, 7.3.1 y tabla 19.1).',
      'Con tensión, en cada enchufe: cerca de 220 V entre fase y neutro y entre fase y protección, y casi 0 V entre neutro y protección.',
      'Prueba el diferencial en el último enchufe (RIC N°19, 7.6.7.1) y mide ahí el bucle de falla (RIC N°19, anexo 19.2).',
    ],
    calcs: [['zonas/bano', 'Dónde puede ir un enchufe en un baño'], ['conductor', 'Sección de conductor'], ['caida', 'Caída de tensión'], ['esquemas/medir-diferencial', 'Cómo probar el diferencial']],
  },

  // ============================== 2. CONECTAR EL INSTRUMENTO ==============================
  {
    id: 'medir-aislacion', grupo: 'medir', icon: '🧪', titulo: 'Medir aislamiento', sub: 'Megóhmetro, sin tensión', guia: 'aislacion',
    claves: 'megger megohmetro meger aislacion resistencia fuga megaohm te1 informe',
    resumen: 'Se mide sin tensión, circuito por circuito, entre cada par de conductores. El neutro del circuito se suelta de su barra para separarlo de la protección.',
    dibujos: [[null, D.dibujoAislacion]],
    notas: [
      'Qué se mide: entre fases, entre fase y neutro, entre fase y protección y entre neutro y protección (RIC N°19, 7.3.1.1 a 7.3.1.4).',
      'Cómo: cada medición dura un minuto y se hace con los aparatos desconectados (RIC N°19, 7.3.2).',
      'Neutro: se separa de la protección para medir (RIC N°19, 7.3.6, nota 1).',
      'Circuitos con electrónica: la fase y el neutro permanecen unidos durante la medición (RIC N°19, 7.3.4): es el último par del dibujo.',
      'Más de 100 m: la instalación se separa en tramos de 100 m o menos, y cada uno cumple el mínimo (RIC N°05, 8.2.2).',
      'Criterio: deja encendidos los interruptores de luz para que la medición incluya los retornos.'],
    calcs: [['verificacion', 'Informe de verificación inicial']],
  },
  {
    id: 'medir-tierra', grupo: 'medir', icon: '⏚', titulo: 'Medir la puesta a tierra (62 %)', barra: 'Medir la tierra (62 %)', sub: 'Telurómetro y dos estacas', guia: 'spt',
    claves: 'telurometro geometro caida de potencial estaca jabalina barra malla ohm camarilla spt',
    resumen: 'El instrumento hace pasar corriente entre el electrodo y una estaca lejana, y mide la tensión con otra estaca al 62 % de la distancia.',
    dibujos: [[null, D.dibujoTierra62]],
    notas: [
      'Estacas: la de corriente Z va a 6 veces la diagonal mayor de la puesta a tierra, o más, y la de potencial Y a cerca del 62 % de esa distancia (RIC N°06, anexo 6.3).',
      'Lecturas: dos o tres seguidas casi iguales dan el valor. El anexo aconseja repetir en otra dirección, de preferencia perpendicular (RIC N°06, anexo 6.3).',
      'Instrumento: es de cuatro terminales, con resolución de 0,01 Ω o menos (RIC N°06, anexo 6.3).',
      'En la app: los bornes son E, ES, S y H. En otros equipos se llaman C1, P1, P2 y C2, en ese orden.',
      'Criterio: mover la estaca Y al 52 % y al 72 % es una forma práctica de comprobar que la lectura no cambia.',
      'Punto para medir: la puesta a tierra tiene uno accesible, con camarilla de 160 mm de diámetro o más, o con caja de 30 × 30 cm o más (RIC N°06, 5.15).',
      'Registro: la medición queda respaldada con fotos y un informe (RIC N°06, 11.4).'],
    calcs: [['tierra', 'Calcular la puesta a tierra'], ['electrodos', 'Electrodos de tierra'], ['verificacion', 'Informe de puesta a tierra']],
  },
  {
    id: 'medir-bucle', grupo: 'medir', icon: '🔁', titulo: 'Medir el bucle de falla (Zs)', barra: 'Bucle de falla (Zs)', sub: 'En el último enchufe, con tensión', guia: 'zs', aviso: 'tension',
    claves: 'impedancia lazo de falla zs loop bucle tns tt neutralizacion ultima toma corriente de falla',
    resumen: 'El medidor se enchufa en la última toma del circuito y mide el camino completo que haría una falla a tierra. El camino cambia con el esquema de tierra.',
    dibujos: [['Esquema TN-S (neutralización)', D.dibujoBucleTNS, 'TN-S'], ['Esquema TT', D.dibujoBucleTT, 'TT']],
    notas: [
      'TN-S: es el esquema de tierra obligatorio en viviendas (RIC N°10, 5.2.1 f). La falla vuelve solo por conductores metálicos y es un cortocircuito (RIC N°05, 6.4.2).',
      'TT: las masas van a una tierra separada de la de la alimentación (RIC N°05, 6.5.1), y la corriente de falla puede ser menor que la de un cortocircuito (RIC N°05, 6.5.2). Por eso el corte lo da un diferencial de 30 mA o menos; el automático solo sirve si la resistencia a tierra es muy baja (RIC N°05, 8.7.7.4).',
      'Orden: primero se comprueba la continuidad (RIC N°19, 7.6.6.1), y después se mide el bucle en la última toma de cada circuito (RIC N°19, anexo 19.2).',
      'Qué esquema hay: el anexo lo distingue midiendo entre neutro y protección: menos de 2 Ω indica TN y más de 10 Ω indica TT (RIC N°19, anexo 19.2).',
      'Doble diferencial: con el del circuito y el principal, de 300 mA o menos, en el camino de la falla se acepta hasta 80 Ω (RIC N°19, 7.6.6.4).',
      'Sin medir el bucle: si tienes el cálculo de su impedancia o de la resistencia de los conductores de protección, y se puede verificar su largo y su sección, basta con la continuidad del conductor de protección (RIC N°19, 7.6.6.3, nota).'],
    calcs: [['tt', 'Diferencial y tierra según el esquema'], ['verificacion', 'Informe de verificación inicial']],
  },
  {
    id: 'medir-diferencial', grupo: 'medir', icon: '⏱️', titulo: 'Probar el diferencial', sub: 'Probador en un enchufe, con tensión', guia: 'diferencial', aviso: 'tension',
    claves: 'rcd disyuntor diferencial salta no salta tiempo de disparo ms rampa 30 ma probador',
    resumen: 'El probador hace pasar una corriente de la fase a la protección. Como no vuelve por el neutro, el diferencial ve la diferencia y abre.',
    dibujos: [[null, D.dibujoPruebaDiferencial]],
    notas: [
      'Instrumento: cumple la IEC 61557-6 (RIC N°19, 7.6.7.1).',
      'Disparo: abre con una corriente menor que su sensibilidad nominal (RIC N°19, anexo 19.3).',
      'Sensibilidad: 30 mA o menos en circuitos de iluminación y enchufes (RIC N°10, 5.1.3.5), y 10 mA o menos en locales mojados o a la intemperie si el circuito alimenta aparatos móviles o portátiles, salvo que se usen tensiones extra bajas (RIC N°11, 5.6.1).',
      `${CLASE.replace('Es de clase', 'Clase:')} En la app: elige en el probador la clase que dice el diferencial.`,
      'No basta solo: el diferencial se usa junto con otra de las medidas de protección del pliego (RIC N°05, 7.8.1).',
      'Criterio: los tiempos de 300 ms con la corriente nominal y 40 ms con cinco veces esa corriente son de las normas IEC 61008 y 61009. El RIC no los da.'],
    calcs: [['tt', 'Diferencial y tierra según el esquema'], ['fallas-casa', 'El diferencial salta: cómo encontrar la falla'], ['verificacion', 'Informe de verificación inicial']],
  },

  // ============================== 3. TRANSMISORES AL PLC ==============================
  {
    id: 'transmisor-2h', grupo: 'plc', icon: '🧭', titulo: 'Transmisor de 2 hilos', sub: 'Lazo de 4 a 20 mA',
    claves: 'transmisor presion nivel caudal temperatura 4-20 ma lazo plc entrada analogica pasivo dos hilos sensor',
    resumen: 'El transmisor se alimenta con el mismo lazo: por los dos hilos van la energía y la señal de 4 a 20 mA.',
    dibujos: [[null, D.dibujoTx2]],
    pasos: [
      'Lleva los +24 V de la fuente, por un fusible, al borne + del transmisor.',
      'Conecta el borne − del transmisor a la entrada AI + del PLC.',
      'Conecta AI − al 0 V de la fuente: así se cierra el lazo.',
      'Conecta la pantalla del cable a tierra solo en el tablero.',
      'Configura el canal del PLC para 4 a 20 mA.',
    ],
    alcance: SIN_RIC,
    notas: ['Criterio: hay entradas de PLC que ya entregan los 24 V al transmisor. En ese caso no pongas otra fuente y sigue el esquema del módulo.',
      TUBERIA, BORNERA, TERMINALES, CONTROL_10A, EXTRA_BAJA, PANTALLA, FUSIBLE, COLOR_24V],
    prueba: [...PRUEBA_LAZO, 'Con el multímetro en serie lees entre 4 y 20 mA. Con 0 mA, busca un cable cortado o el + y el − cruzados.'],
    calcs: [['transmisor-temp', 'Bornes por marca para PT100 y termocupla'], ['lazo-corriente', 'Lazo de 4-20 mA: ¿alcanza la fuente?'], ['senal-analogica', 'Escala de la señal en el PLC']],
  },
  {
    id: 'transmisor-3h', grupo: 'plc', icon: '🧭', titulo: 'Transmisor de 3 hilos', sub: '4 a 20 mA o 0 a 10 V, con 0 V común',
    claves: 'transmisor presion nivel ultrasonico 0-10 v 4-20 ma plc entrada analogica activo tres hilos sensor comun',
    resumen: 'Dos hilos alimentan el transmisor y el tercero lleva la señal. El 0 V es común para la fuente, el transmisor y la entrada del PLC.',
    dibujos: [[null, D.dibujoTx3]],
    pasos: [
      'Lleva los +24 V de la fuente, por un fusible, al borne + del transmisor.',
      'Conecta el 0 V de la fuente al borne − del transmisor y a AI − del PLC.',
      'Conecta el borne S (señal) del transmisor a AI + del PLC.',
      'Conecta la pantalla del cable a tierra solo en el tablero.',
      'Configura el canal del PLC según la salida: 4 a 20 mA o 0 a 10 V.',
    ],
    alcance: SIN_RIC,
    notas: ['Criterio: con salida de 0 a 10 V, el cable largo agrega error y ruido. Para distancias largas prefiere 4 a 20 mA.',
      TUBERIA, BORNERA, TERMINALES, CONTROL_10A, EXTRA_BAJA, PANTALLA, FUSIBLE, COLOR_24V],
    prueba: [...PRUEBA_LAZO, 'Mide la señal en AI +: en serie si es 4 a 20 mA, o en paralelo con AI − si es 0 a 10 V.'],
    calcs: [['senal-analogica', 'Escala de la señal en el PLC'], ['plc', 'Sistemas PLC: sensores PNP y NPN']],
  },
  {
    id: 'transmisor-4h', grupo: 'plc', icon: '🧭', titulo: 'Transmisor de 4 hilos', sub: 'Alimentación y señal separadas',
    claves: 'transmisor caudalimetro electromagnetico nivel radar 4-20 ma plc entrada analogica salida activa cuatro hilos sensor 220 v',
    resumen: 'Dos hilos son solo para la alimentación y otros dos solo para la señal. Es lo usual en equipos que consumen más, como un caudalímetro.',
    dibujos: [[null, D.dibujoTx4]],
    pasos: [
      'Alimenta el transmisor en sus bornes + y −, con su propio cable y su fusible.',
      'Conecta S + del transmisor a AI + del PLC y S − a AI −. Estos dos hilos no pasan por la fuente.',
      'Conecta la pantalla del cable de señal a tierra solo en el tablero.',
      'Configura el canal del PLC para una señal activa, sin que la entrada entregue 24 V.',
    ],
    alcance: SIN_RIC,
    notas: [
      'Criterio: no conectes una salida activa a una entrada que también entrega 24 V. Son dos fuentes enfrentadas y se puede dañar el equipo.',
      'Criterio: si el transmisor se alimenta con 220 V, lleva fase, neutro y protección en vez de los 24 V.',
      'Tuberías: la alimentación de 220 V y la señal son circuitos distintos, así que no van en la misma (RIC N°04, 5.27). En un conducto o shaft común, la canalización de control se separa de la eléctrica (RIC N°04, 7.1.7).',
      BORNERA, TERMINALES, CONTROL_10A, EXTRA_BAJA, PANTALLA, FUSIBLE, COLOR_24V],
    prueba: [...PRUEBA_LAZO, 'Mide la señal en serie: entre 4 y 20 mA.'],
    calcs: [['senal-analogica', 'Escala de la señal en el PLC'], ['lazo-corriente', 'Lazo de 4-20 mA: ¿alcanza la fuente?']],
  },

  // ============================== 4. RESPALDO Y AUTOS ELÉCTRICOS ==============================
  {
    id: 'transferencia-manual', grupo: 'respaldo', icon: '🔀', titulo: 'Generador con transferencia manual', barra: 'Transferencia manual', sub: 'Conmutador I-0-II, monofásico', aviso: 'fuentes',
    claves: 'generador grupo electrogeno respaldo corte de luz conmutador inversor 1-0-2 casa local enclavamiento tierra del generador',
    resumen: 'Un conmutador de tres posiciones deja pasar la red (I) o el grupo (II), nunca los dos. En 0 las cargas quedan sin energía.',
    dibujos: [[null, D.dibujoTransferManual]],
    pasos: [
      'Desde el automático general de la red, lleva fase y neutro a la entrada I del conmutador.',
      'Desde el automático del grupo, lleva fase y neutro a la entrada II.',
      'Conecta la salida del conmutador al diferencial y a los automáticos de las cargas con respaldo.',
      'Une el neutro del grupo a su carcasa y a su puesta a tierra, antes del diferencial.',
      'Lleva la protección directo a la barra PE de las cargas, sin pasar por el conmutador.',
      'No unas neutro y protección en el tablero de las cargas: esa unión va solo en cada fuente.',
    ],
    notas: [NUNCA_JUNTAS, TIERRA_GRUPO, TNS, OHMS, FERIAS, OMNIPOLAR, CIRCUITOS, DIFERENCIAL, TRAMOS,
      'Neutro: en alimentadores y subalimentadores monofásicos es de la misma sección que la fase (RIC N°03, 6.4.1).',
      TERMINALES, FIJOS,
      'Tablero de transferencia: puede ser manual o automático según la instalación. Sus dispositivos de maniobra llevan operación automática y manual y cumplen la IEC 61439-1 y la 61439-2, según corresponda (RIC N°02, 6.7.4).',
      PILOTO, PEINE, VENTILADO,
      'Placa: con transferencia y partida automáticas, o con un sistema de autogeneración, el empalme y el tablero general llevan una placa que avisa del sistema y dice cómo desconectarlo (RIC N°08, 6.7). Criterio: le corresponde también a un grupo de partida manual, porque calza con la definición de autogeneración: generar para el consumo propio, con independencia de la red o en paralelo con ella (RIC N°09, 4.17).',
      ABIERTA,
      'Criterio: el conmutador es de 2 polos para que corte también el neutro. Así no quedan unidas las dos tierras de servicio ni se dispara el diferencial por tener dos uniones entre neutro y protección. El RIC no fija los polos de la transferencia.',
      'Criterio: nunca conectes el grupo a un enchufe de la casa. Queda en paralelo con la red y energiza la calle.',
      UN_ELECTRODO],
    prueba: [
      'Sin tensión: con el conmutador en 0, comprueba que las cargas no tienen continuidad con la red ni con el grupo. En I solo con la red, y en II solo con el grupo.',
      'Mide la puesta a tierra del grupo antes de usarlo (RIC N°06, 11.1).',
      'Con el grupo en marcha y el conmutador en II: 220 V entre fase y neutro y entre fase y protección, y casi 0 V entre neutro y protección.',
      'Prueba el diferencial alimentado desde la red y después desde el grupo (RIC N°19, 7.6.7.1).',
      'Para cambiar de fuente: apaga las cargas con sus propios interruptores, pasa por 0, espera que el grupo se estabilice y recién ahí pasa a II.',
    ],
    calcs: [['grupo-electrogeno', 'Calcular el grupo electrógeno'], ['esquemas/medir-tierra', 'Cómo medir la puesta a tierra'], ['zonas/feria', 'Ferias, eventos y recintos móviles']],
  },
  {
    id: 'transferencia-auto', grupo: 'respaldo', icon: '🔄', titulo: 'Grupo con transferencia automática', barra: 'Transferencia automática', sub: 'ATS trifásico de 4 polos', aviso: 'fuentes',
    claves: 'ats tta transferencia automatica generador grupo electrogeno contactores enclavamiento edificio emergencia partida remota control',
    resumen: 'El control mide la red. Cuando falla, hace partir el grupo, abre el contactor de la red y cierra el del grupo.',
    dibujos: [[null, D.dibujoTransferAuto]],
    pasos: [
      'Conecta la red y el grupo a sus contactores, cada uno por su automático de 4 polos.',
      'Une las salidas de los dos contactores en barras, fase con fase y neutro con neutro, y de ahí a las cargas.',
      'Conecta la medición del control: las tres fases de la red y al menos una del grupo.',
      'Lleva la orden de partida del control al tablero del grupo.',
      'Monta el enclavamiento mecánico entre los contactores y cablea el eléctrico: el contacto cerrado de uno en la bobina del otro.',
      'Une el neutro del grupo a su carcasa y a su puesta a tierra, y lleva la protección directo a las cargas.',
      'Comprueba que la red y el grupo tengan el mismo orden de fases antes de conectar motores.',
    ],
    notas: [NUNCA_JUNTAS, TIERRA_GRUPO, TNS, OHMS, OMNIPOLAR, CIRCUITOS, DIFERENCIAL, TRAMOS,
      'Neutro en trifásico: igual a la fase o mayor si las cargas son lineales (RIC N°03, 6.4.2). Con cargas no lineales, como la iluminación LED, los sistemas informáticos y los variadores de frecuencia, es al menos 50 % mayor que la fase; si cada carga tiene filtros de armónicas, basta que sea igual. En los dos casos soporta la corriente armónica de la carga (RIC N°03, 6.4.3 y RIC N°04, 5.3).',
      TERMINALES, FIJOS,
      'Sistemas de emergencia: los consumos de los grupos 1 y 2 llevan transferencia automática; en el grupo 0 puede ser manual (RIC N°08, 8.8.1). El cambio parte si la tensión baja de 0,6 veces la nominal por 0,5 s o más, y vuelve sobre 0,85 (RIC N°08, 8.14).',
      'Pruebas y combustible: los sistemas de emergencia se prueban cuando lo indica el fabricante y al menos una vez al año (RIC N°08, 6.9), con registro escrito (RIC N°08, 6.10), y el mando para probarlos queda en el tablero general, en el de transferencia, en el control a distancia o en otro lugar igual de accesible (RIC N°08, 6.8). El estanque alcanza para 120 minutos o más a plena carga (RIC N°08, 8.8.2). La batería de partida lleva monitoreo y carga automática (RIC N°08, 8.8.3), y mantenimiento al menos una vez al año (RIC N°08, 6.11).',
      'Circuitos de emergencia: los de fuerza son totalmente independientes, salvo que el grupo esté dimensionado para toda la carga de la instalación (RIC N°08, 9.7). Van en canalización retardante y no propagadora de la llama, libre de gases tóxicos y halógenos (RIC N°08, 9.4), con los conductores de la tabla 8.1: RZ1-K (AS+) en servicios de seguridad, como bombas de incendio, extracción de humos y ascensores de rescate, y RZ1-K en las otras cargas (RIC N°08, 9.5). Sus interruptores y protecciones quedan al alcance solo de personal calificado (RIC N°08, 9.10).',
      'Placa y botonera: el empalme y el tablero general llevan una placa que avisa del sistema y dice cómo desconectarlo en un siniestro (RIC N°08, 6.7). En edificios de más de 5 pisos hay además una botonera en el acceso principal que desconecta todas las fuentes (RIC N°02, 6.7.5 y RIC N°08, 6.8).',
      'Respaldo por razones económicas: el que una industria instala para no perder producción no es sistema de emergencia, y queda solo en las disposiciones generales del RIC N°09 (RIC N°08, 6.4).',
      ABIERTA,
      'Control: el que va montado en el tablero se alimenta desde un circuito independiente, con protección de 10 A como máximo (RIC N°02, 6.2.15). En la app: el dibujo no muestra esa protección.',
      PILOTO, PEINE, VENTILADO,
      'Tablero de transferencia: sus dispositivos de maniobra llevan operación automática y manual y cumplen la IEC 61439-1 y la 61439-2, según corresponda (RIC N°02, 6.7.4).',
      'Criterio: los contactores son de 4 polos para cortar también el neutro. Así no quedan unidas las dos tierras de servicio ni se dispara el diferencial. El RIC no fija los polos de la transferencia.',
      'Criterio: el enclavamiento mecánico es el que asegura que no cierren los dos contactores; el eléctrico y el control son el segundo respaldo.',
      UN_ELECTRODO],
    prueba: [
      'Sin tensión: empuja a mano un contactor y comprueba que el otro no puede cerrar.',
      'Verifica el orden de las fases de la red y del grupo con instrumento (RIC N°19, 7.9.1).',
      'Ensayo funcional (RIC N°19, 7.11.1): corta la red en su automático. El grupo parte, el contactor de la red abre y después cierra el del grupo. Devuelve la red y comprueba el retorno.',
      'Prueba el diferencial alimentado desde la red y después desde el grupo (RIC N°19, 7.6.7.1).',
      'Mide la puesta a tierra del grupo (RIC N°06, 11.1).',
    ],
    calcs: [['grupo-electrogeno', 'Calcular el grupo electrógeno'], ['iluminacion-emergencia', 'Alumbrado de emergencia'], ['esquemas/medir-tierra', 'Cómo medir la puesta a tierra'], ['comandos', 'Más esquemas de comandos']],
  },
  {
    id: 'cargador-modo3', grupo: 'respaldo', icon: '🚗', titulo: 'Cargador de auto eléctrico (modo 3)', barra: 'Cargador modo 3', sub: 'Circuito exclusivo, monofásico',
    claves: 'wallbox save irve electromovilidad modo 3 tipo 2 7,4 kw 32 a diferencial tipo a tipo b 6 ma auto vehiculo electrico',
    resumen: 'El cargador va en un circuito propio, con su automático y su diferencial. La protección llega directo a su borne PE.',
    dibujos: [[null, D.dibujoCargador]],
    pasos: [
      'Toma la alimentación de barras o de borneras dedicadas del tablero, nunca de otro circuito.',
      'Pon un automático bipolar (tetrapolar en trifásico) de 1,10 veces la corriente nominal del cargador.',
      'Pon el diferencial: tipo B, o tipo A de 30 mA si un equipo corta con fuga de corriente continua mayor a 6 mA.',
      'Lleva fase, neutro y protección a los bornes L, N y PE del cargador, todo canalizado.',
      'Configura en el cargador la corriente máxima del circuito, según su manual.',
    ],
    notas: [
      `Circuito: es de uso exclusivo (RIC N°15, 12.1), uno por cargador (RIC N°15, 12.2), y se conecta en un tablero, en barras o borneras dedicadas (RIC N°15, 8.2). Conductores de 2,5 mm² como mínimo (RIC N°15, 12.4), para 450/750 V o más en monofásico y 0,6/1 kV o más en trifásico (RIC N°15, 10.4), con el código de colores. ${COLORES}`,
      'Automático: se ajusta a 1,10 veces la corriente nominal del cargador (RIC N°15, 12.6.2) y es omnipolar: bipolar en monofásico y tetrapolar en trifásico, o tripolar si el cargador ya trae protecciones tetrapolares (RIC N°15, 12.6.4).',
      'Diferencial en modo 3: tipo B, o tipo A de hasta 30 mA más un equipo que desconecte ante una fuga de corriente continua mayor a 6 mA (RIC N°15, 12.5.4). Si el cargador ya trae uno de esos sistemas, el del circuito puede ser tipo A de hasta 30 mA, o de hasta 300 mA si la potencia total pasa de 100 kW (RIC N°15, 12.5.5).',
      'Tablero: lleva puerta, cubierta y la placa «Alimentación de infraestructura de recarga de vehículos eléctricos IRVE» (RIC N°15, 8.3), con las protecciones y barras de la recarga identificadas (RIC N°15, 8.4).',
      'Sobretensiones: en recarga pública es obligatorio un DPS, tipo 2 como mínimo (RIC N°15, 12.7.1). Va en el tablero o dentro del cargador (RIC N°15, 12.7.2), después de una protección contra sobrecorriente que recomiende su fabricante (RIC N°15, 12.7.3).',
      'Puesta a tierra: el cargador se conecta a un esquema TN-S o TT (RIC N°15, 11.3) y todas sus partes metálicas van a la tierra de protección (RIC N°15, 11.4). Se puede usar la puesta a tierra existente si se mide y cumple junto con la instalación de recarga (RIC N°15, 11.7.1). Si haces una nueva, se une a la existente; va separada solo si no se pueden unir y la construcción lo permite (RIC N°15, 11.7.2).',
      'Canalización: todo el circuito va canalizado, salvo el cable de salida del cargador (RIC N°15, 10.3). No la comparte con circuitos de otros sistemas, salvo que las aislaciones sean del mismo material o vayan en bandeja, escalerilla o canastillo (RIC N°15, 10.6). Los conductores son continuos entre tablero, cajas y equipo (RIC N°04, 5.34). A la intemperie, todo entra por abajo al tablero y a las cajas, salvo los tableros bajo techo (RIC N°15, 8.5).',
      TERMINALES, FIJOS,
      'Tablero existente: todos sus circuitos llevan diferencial; en instalaciones inscritas antes del DS N°8, al menos los de enchufes (RIC N°15, 13.2.1). También se debe verificar que no tenga puntos calientes: a la vista en instalaciones de menos de 10 kW y con termografía en las de más (RIC N°15, 13.2.3).',
      'En la app: el dibujo es monofásico. En trifásico son tres fases y neutro, con automático y diferencial de 4 polos. El grado IP, la altura, los golpes y el montaje del cargador están en su calculadora.'],
    prueba: [
      'Continuidad de la protección hasta el borne PE del cargador (RIC N°19, 7.2.1) y aislamiento con el cargador desconectado (RIC N°19, 7.3.2).',
      'Prueba el diferencial con instrumento, con la corriente de prueba de su tipo, A o B (RIC N°19, 7.6.7.1).',
      'Haz una carga de prueba con el vehículo o con un simulador, y revisa que el cargador no pase la corriente configurada.',
    ],
    calcs: [['ev-cargador', 'Calcular el circuito del cargador'], ['verificacion/nueva?tipo=irve', 'Informe de pruebas del cargador'], ['ev-te6', 'Alimentador y trámite TE6']],
  },

  // ============================== 5. CÁMARAS ==============================
  {
    id: 'cctv-poe', grupo: 'cctv', icon: '📸', titulo: 'Cámaras IP con switch PoE', barra: 'Cámaras con PoE', sub: 'Cámaras, switch, grabador y UPS',
    claves: 'cctv camara ip nvr grabador poe rj45 t568b utp cat5e cat6 router ups videovigilancia red',
    resumen: 'Cada cámara va con un solo cable UTP al switch PoE, que le entrega datos y energía. El switch se conecta al grabador y al router.',
    dibujos: [[null, D.dibujoCCTV]],
    pasos: [
      'Lleva un cable UTP desde cada cámara directo a un puerto PoE del switch, sin uniones y de 100 m como máximo.',
      'Arma los conectores RJ45 con el orden T568B en las dos puntas.',
      'Une el switch con el grabador (NVR) por su puerto LAN, y con el router si quieres verlo desde afuera.',
      'Conecta el switch, el grabador y el router a la UPS, y la UPS a un enchufe con tierra.',
      'Cambia la clave de fábrica de las cámaras y del grabador.',
    ],
    alcance: 'Criterio: ningún pliego del RIC trata las cámaras por su nombre. Las reglas que siguen son las de cualquier canalización, artefacto o circuito.',
    notas: [
      'Instalación inteligente: si las cámaras son parte de una, que recoge datos y da órdenes a otros equipos, rige la sección 22 (RIC N°11, 22.2.1). Ahí, las conexiones en extra baja tensión cumplen el RIC N°05, 8.6.2 (RIC N°11, 22.4.3), y un cable de señal que comparte canalización con uno de baja tensión lleva un aislamiento equivalente (RIC N°11, 22.4.4).',
      'Tuberías: el UTP no va en la misma que los 220 V, porque en una tubería solo van los conductores de un mismo circuito (RIC N°04, 5.27). En un conducto o shaft común, la canalización de comunicación se separa de la eléctrica (RIC N°04, 7.1.7).',
      'Bandejas y molduras: en bandeja, los circuitos de comunicaciones van en un compartimento separado de los de alimentación (RIC N°04, 7.10.24). En molduras y bandejas compuestas, cada servicio va en su propia sección (RIC N°04, 7.7.8).',
      INTEMPERIE,
      `Circuito de los equipos: lleva automático (RIC N°10, 5.1.3.4) y diferencial de 30 mA o menos (RIC N°10, 5.1.3.5). ${CLASE}`,
      'Criterio: los 100 m y el orden T568B vienen de las normas de cableado de red, no del RIC. Usa UTP de cobre, no de aluminio cobreado, para no perder tensión en el PoE.',
      'Criterio: suma los watts de las cámaras y compáralos con el presupuesto PoE del switch, no solo con el máximo de cada puerto.',
      'Criterio: hay grabadores con puertos PoE propios. Las cámaras van directo a ellos, sin switch externo.'],
    prueba: [
      'Prueba cada cable con un comprobador de red: los 8 hilos en orden y sin cortes.',
      'Revisa que cada cámara encienda y se vea en el grabador, también de noche con los infrarrojos encendidos, que es cuando más consume.',
      'Corta la energía de la UPS y comprueba que las cámaras siguen grabando.',
    ],
    calcs: [['cctv', 'Calcular disco, PoE y UPS'], ['zonas/inteligente', 'Instalaciones inteligentes'], ['redes-ip', 'Red IP de las cámaras']],
  },
];

export const esquemaPorId = (id) => ESQUEMAS.find((e) => e.id === id);

const plano = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Fichas que contienen todas las palabras escritas (sin tildes ni mayúsculas)
export function buscarEsquemas(q) {
  const palabras = plano(q).split(/\s+/).filter(Boolean);
  if (!palabras.length) return ESQUEMAS;
  return ESQUEMAS.filter((e) => {
    const t = plano([e.titulo, e.sub, e.claves, e.resumen, GRUPOS_ESQUEMAS.find((g) => g.id === e.grupo).titulo].join(' '));
    return palabras.every((p) => t.includes(p));
  });
}

// Pliegos que nombra una ficha, para la línea de referencia
export const pliegosDe = (e) => [...new Set([...(e.notas || []), ...(e.prueba || [])].join(' ').match(/RIC N°\d\d/g) || [])].sort();
