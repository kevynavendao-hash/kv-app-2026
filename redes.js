// Fichas de redes industriales: topologías, direcciones IP, cables, protocolos, comparación, diagnóstico y casos. Aquí
// están los textos; los dibujos están en redes-dibujos.js, las cuentas en redes-calculo.js, las tablas en redes-datos.js
// y la pantalla en redes-ui.js.
// Las notas del RIC siguen la regla de la app: sin etiqueta, resumen del texto con su punto. Lo demás se marca con
// «Analogía:», «Criterio:» o «En la app:».
import * as D from './redes-dibujos.js';
import { ALCANCES } from './redes-dibujos.js';
import { miles } from './redes-calculo.js';

export const GRUPOS_REDES = [
  { id: 'base', titulo: 'Lo básico' },
  { id: 'protocolos', titulo: 'Protocolos' },
  { id: 'terreno', titulo: 'En terreno' },
];

const SIN_RIC = 'Criterio: el RIC no trata los protocolos de comunicación industrial. Los datos de esta ficha salen de las guías de cada red, que están abajo.';
const TENDIDO = 'En la app: las reglas del RIC para llevar cables de datos junto a los de fuerza están en la ficha Cables y conectores.';
const TABLERO = 'Equipos en el tablero: los dispositivos de control, los pilotos, los instrumentos de medida y otros similares se alimentan desde circuitos independientes, con una protección de 10 A como máximo y de la capacidad de ruptura adecuada (RIC N°02, 6.2.15).';
const FUNCIONAL = 'Prueba antes de entregar: los equipos, los motores, los mandos, los enclavamientos y los sistemas de monitoreo o control pasan por un ensayo funcional (RIC N°19, 7.11.1).';

export const REDES = [
  // ============================== LO BÁSICO ==============================
  {
    id: 'topologias', grupo: 'base', titulo: 'Topologías de red', sub: 'Estrella, línea, bus, anillo, árbol y malla',
    claves: 'topologia estrella linea bus anillo arbol malla redundancia mrp dlr switch forma de la red',
    resumen: 'La topología es la forma en que los cables unen los equipos. De ella depende cuánto cable usas y, sobre todo, qué se detiene cuando algo falla.',
    herramienta: 'falla',
    datos: [
      ['Estrella', 'Cada equipo con su cable al switch. Si se corta uno, los demás siguen.'],
      ['Línea', 'Poco cable. Un corte deja aislado todo lo que viene después.'],
      ['Bus', 'Un cable común con terminador en las dos puntas: PROFIBUS y RS-485.'],
      ['Anillo', 'Aguanta un corte, si los equipos manejan redundancia.'],
      ['Árbol', 'Estrellas unidas entre sí, una por tablero o área.'],
      ['Malla', 'Varios caminos entre switches. Para lo que no puede parar.'],
    ],
    dibujos: [['Las seis formas', () => D.dibujoSeisTopologias()]],
    enPantalla: [],
    partes: [
      { t: 'Cómo elegir', tabla: { cab: ['Si tienes', 'Usa'], filas: [
        ['Pocos equipos cerca de un tablero', 'Estrella, con un switch en el tablero'],
        ['Equipos a lo largo de una cinta o máquina', 'Línea, con equipos de dos puertos'],
        ['Una red que debe aguantar un cable cortado', 'Anillo, con todos los equipos compatibles con la redundancia'],
        ['Varios tableros o áreas', 'Árbol, con un switch en cada uno'],
        ['PROFIBUS o RS-485', 'Bus: el cable entra y sale de cada equipo'],
      ] } },
      { t: 'La línea y la energía', p: ['En una línea Ethernet el switch va dentro de cada equipo. Si apagas uno para mantenerlo, también cortas a los que siguen.', 'Criterio: alimenta la electrónica de los equipos con 24 V separados de la fuerza. Así la red sigue viva cuando cortas la fuerza.'] },
      { t: 'Cómo trabaja un anillo', p: ['Un equipo hace de administrador y mantiene bloqueado uno de sus puertos, para que los mensajes no den vueltas sin fin. Si se corta un cable, abre ese puerto y la red queda como una línea.', 'En PROFINET se llama MRP: la red se rearma en unos 200 ms y el anillo acepta hasta 50 equipos, todos con MRP activado. El tiempo de vigilancia de los equipos tiene que ser mayor que ese rearme. En EtherNet/IP se llama DLR.', '**Un anillo hecho con switches comunes, sin redundancia, satura la red y la bota completa.**'] },
    ],
    fallas: [
      ['Toda la red se pone lenta o se cae al agregar un cable', 'Se cerró un lazo entre switches sin redundancia', 'Saca ese cable, o configura la redundancia en todos'],
      ['Al apagar un equipo se pierden los que siguen', 'Están en línea por sus dos puertos', 'Mantén su electrónica en 24 V, o pásalos a estrella'],
      ['Al sacar un conector falla el bus entero', 'Ahí se unían los dos tramos, o estaba el terminador', 'Deja el conector puesto y saca solo el equipo'],
    ],
    ric: [
      'Criterio: el RIC no fija una topología para las redes industriales.',
      'Analogía: en las instalaciones inteligentes el pliego acepta anillo, árbol, barra o lineal, estrella, o combinaciones de ellas (RIC N°11, 22.3.4).',
      TENDIDO,
    ],
    fuentes: ['pnManual', 'pbDiseno', 'odva'], enlaces: [['redes/profinet', 'PROFINET'], ['redes/rs485', 'RS-485 y Modbus RTU']],
  },
  {
    id: 'ip', grupo: 'base', titulo: 'Direcciones IP', sub: 'Máscara, rango y por qué dos equipos no se ven',
    claves: 'ip mascara subred gateway puerta de enlace dhcp ping 192.168 169.254 notebook conectar plc red privada',
    resumen: 'En una red Ethernet cada equipo necesita una IP distinta y la misma máscara. La máscara dice qué parte de la IP es la red y qué parte es el equipo.',
    herramienta: 'ip',
    datos: [
      ['IP', 'Cuatro números de 0 a 255, distinta en cada equipo'],
      ['Máscara', '255.255.255.0 se escribe /24 y da 254 equipos'],
      ['Rangos privados', '10.x.x.x, 172.16.x.x a 172.31.x.x y 192.168.x.x'],
      ['No se usan', 'La primera del rango (la red) y la última (difusión)'],
      ['169.254.x.x', 'El equipo no recibió una IP: revisa el cable y el DHCP'],
      ['Puerta de enlace', 'Solo hace falta para salir a otra red'],
    ],
    dibujos: [['IP, máscara y red', () => D.dibujoIP()]],
    enPantalla: [],
    partes: [
      { t: 'Conectar el notebook a un PLC', ol: [
        'Averigua la IP del PLC en su pantalla, en la etiqueta o en el proyecto. Si no está, búscalo con el software del fabricante.',
        'Pon en el notebook una IP libre de la misma red. Si el PLC es 192.168.0.10, puedes usar 192.168.0.200.',
        'Usa la misma máscara, 255.255.255.0. La puerta de enlace puede quedar vacía.',
        'Apaga el WiFi del notebook si usa el mismo rango que el cable.',
        'Prueba con ping 192.168.0.10. Si responde, abre el software.',
        'Al terminar, vuelve a dejar la tarjeta de red en automático.',
      ] },
      { t: 'Máscaras más usadas', tabla: { cab: ['Prefijo', 'Máscara', 'Equipos'], filas: [['/16', '255.255.0.0', '65.534'], ['/23', '255.255.254.0', '510'], ['/24', '255.255.255.0', '254'], ['/25', '255.255.255.128', '126'], ['/26', '255.255.255.192', '62'], ['/27', '255.255.255.224', '30'], ['/28', '255.255.255.240', '14'], ['/29', '255.255.255.248', '6'], ['/30', '255.255.255.252', '2']] }, p: ['Los manuales antiguos hablan de clases A, B y C según el primer número. Hoy la red la define la máscara.'] },
      { t: 'Un orden para repartirlas', tabla: { cab: ['Último número', 'Equipos'], filas: [['1 a 9', 'Router y switches'], ['10 a 19', 'PLC'], ['20 a 29', 'Pantallas y SCADA'], ['30 a 39', 'E/S remotas'], ['40 a 49', 'Variadores'], ['50 a 99', 'Medidores y pasarelas'], ['200 a 250', 'Notebooks e IP automáticas']] }, p: ['Criterio: es un ejemplo. Lo importante es seguir un orden y anotarlo en un listado con IP, máscara, nombre y ubicación, guardado en el tablero.'] },
      { t: 'IP fija o automática', p: ['Los equipos de control llevan IP fija, o la reciben del PLC en PROFINET. Si hay un router que reparte direcciones (DHCP), déjale un rango aparte, para que no entregue la de un PLC.'] },
    ],
    fallas: [
      ['El ping no responde', 'IP de otra red, o cable sin enlace', 'Compara las dos IP con la herramienta y mira la luz del puerto. Algunos equipos no responden ping aunque estén bien'],
      ['Se conecta y se pierde a ratos', 'Dos equipos con la misma IP', 'Apaga uno y haz ping a esa IP. Si algo responde, está repetida'],
      ['El notebook muestra 169.254.x.x', 'Está en automático y nadie le dio una IP', 'Ponle una IP fija de la red del PLC, o revisa el router'],
      ['El ping responde, pero no se ve la otra red', 'Falta la puerta de enlace', 'Pon la IP del router que une las dos redes'],
    ],
    ric: ['Criterio: el RIC no trata las direcciones de las redes de datos.'],
    fuentes: ['rfc', 'pnManual'], enlaces: [['redes-ip', 'Calcular subred y rango de equipos'], ['redes/profinet', 'PROFINET: nombre e IP']],
  },
  {
    id: 'cables', grupo: 'base', titulo: 'Cables y conectores', sub: 'RJ45, PROFINET, DB9 y separación con la fuerza',
    claves: 'rj45 t568a t568b colores conector m12 db9 cable utp apantallado pantalla ponchar crimpear separacion bandeja canastillo interferencia variador fuerza',
    resumen: 'Un par mal armado, la pantalla suelta o el cable de datos pegado a la salida de un variador bastan para que una red falle a ratos. Aquí están los pines, los colores y la distancia a los cables de fuerza.',
    herramienta: 'separacion',
    datos: [
      ['Ethernet en cobre', '100 m por tramo, entre switch y equipo'],
      ['Colores del RJ45', 'T568B en las dos puntas, o T568A en las dos'],
      ['PROFINET', 'Amarillo 1, naranjo 2, blanco 3 y azul 6'],
      ['PROFIBUS', 'Rojo es B (pin 3) y verde es A (pin 8)'],
      ['Pantalla', 'Ethernet y PROFIBUS, a tierra en cada equipo. RS-485 con Modbus, en un solo extremo'],
      ['Cruce con la fuerza', 'En ángulo recto'],
    ],
    dibujos: [
      ['RJ45: orden de los hilos', () => D.dibujoRJ45(), 'RJ45'],
      ['PROFINET: hilos y pines', () => D.dibujoPinesProfinet(), 'PROFINET'],
      ['PROFIBUS: conector DB9', () => D.dibujoDB9(), 'PROFIBUS'],
    ],
    partes: [
      { t: 'Armar un RJ45', ol: [
        'Pela la cubierta sin marcar los hilos y ordénalos según T568B.',
        'Corta parejo y mételos hasta el fondo. Con los contactos hacia ti y la pestaña por atrás, el 1 queda a la izquierda.',
        'La cubierta del cable tiene que quedar apretada dentro del conector.',
        'Aprieta con la crimpeadora y prueba los 8 hilos con un probador de cables.',
        'Arma igual la otra punta: con las dos iguales, el cable es directo.',
      ] },
      { t: 'Qué cable usar', tabla: { cab: ['Red', 'Cable'], filas: [
        ['Ethernet de oficina', 'Cat 5e o Cat 6, de 4 pares'],
        ['Ethernet cerca de variadores', 'Industrial con pantalla, y switch de riel DIN en 24 V'],
        ['PROFINET', 'Tipo A para instalación fija, B si se mueve de vez en cuando y C para movimiento, como cadenas portacables'],
        ['PROFIBUS DP', 'Tipo A de 2 hilos, cubierta violeta'],
        ['RS-485', 'Par trenzado con pantalla, más un hilo para el común'],
        ['AS-i', 'Plano amarillo de 2 hilos'],
      ] } },
      { t: 'Al tenderlo', ul: [
        'Aléjalo primero del cable entre el variador y el motor, que es el que más ruido mete.',
        'Si tiene que cruzar un cable de fuerza, que sea en ángulo recto.',
        'Mantén el trenzado hasta cerca del borne.',
        'Aprieta la pantalla con una abrazadera ancha, no con una cola de hilo.',
        'PROFIBUS: radio de curvatura de 10 veces el diámetro si se dobla una vez, y de 20 veces si se dobla seguido.',
        'Ethernet y PROFIBUS llevan la pantalla a tierra en todos los equipos. Eso funciona si las tierras están unidas entre sí. Entre edificios conviene la fibra óptica.',
      ] },
    ],
    fallas: [
      ['Enlace a 10 Mbit/s o sin enlace', 'Un par cortado o mal ordenado', 'Prueba los 8 hilos y vuelve a armar la punta'],
      ['Falla cuando parte un motor', 'Cable de datos junto al del variador, o pantalla suelta', 'Sepáralo y revisa la pantalla en las dos puntas'],
      ['Falla al mover la máquina', 'Cable de instalación fija en una cadena móvil', 'Cámbialo por uno tipo C'],
    ],
    ric: [
      'Misma tubería: solo pueden ir los conductores de un mismo circuito, así que el cable de datos va en su propia tubería (RIC N°04, 5.27).',
      'Mismo ducto, shaft o canal de la construcción: solo pueden compartirlo las canalizaciones eléctricas y las de comunicación o control. Van separadas y distanciadas para evitar interferencias, y las de comunicación cuidan además que no aparezcan tensiones peligrosas (RIC N°04, 7.1.6 y 7.1.7).',
      'Bandeja: el cable de datos va en un compartimento separado de la fuerza, con las medidas necesarias contra las interferencias y las tensiones peligrosas (RIC N°04, 7.10.24).',
      'Moldura o bandeja con divisiones: puede llevar fuerza y datos, cada uno por separado en su propia sección (RIC N°04, 7.7.8).',
      'Escalerilla o canastillo: no pueden ser el soporte común de fuerza y comunicaciones, salvo que el cable de datos tenga un blindaje puesto a tierra. También se acepta con un separador en todo su largo y medidas contra las interferencias y las tensiones peligrosas (RIC N°04, 7.11.10.3 y 7.12.3).',
      'Pilar de servicio: el cable de datos baja por un compartimento separado del de alimentación (RIC N°04, 7.8.5).',
      'Cerca de una subestación: para no sacar tensiones peligrosas de su puesta a tierra, los cables de comunicación y de control no se cruzan con el electrodo ni corren paralelos a 5 m o menos. Si no se puede evitar, se aíslan para la mayor elevación de potencial del electrodo, o llevan transformadores de aislación a la entrada y a la salida de esa zona (RIC N°13, 14.1.10.1 y 14.1.10.4).',
      'Cubierta verde: el RIC reserva el verde y el verde/amarillo para los conductores de protección, y no permite cables multiconductores con cubierta verde para otros usos (RIC N°04, 5.33). Criterio: el pliego no nombra los cables de datos, pero al pie de la letra también los alcanza, y el cable PROFINET es verde. Lo más seguro es usar Ethernet industrial con cubierta de otro color. Si ya hay uno verde, identifícalo en las dos puntas y en las cajas, y consúltalo con la SEC.',
      'Criterio: el RIC pide separar y distanciar, sin dar una medida. La distancia de la calculadora viene de la guía de montaje PROFINET, basada en la norma EN 50174-2.',
      'Analogía: el RIC fija para los cables apantallados un radio de curvatura de 12 veces el diámetro exterior como mínimo (RIC N°04, 6.2.8.3). Si el fabricante del cable de datos pide más, manda el fabricante.',
      'Analogía: en las instalaciones inteligentes, si el cable de señal va en la misma canalización que uno de baja tensión, su aislamiento tiene que ser equivalente (RIC N°11, 22.4.4).',
    ],
    fuentes: ['pnMontaje', 'pnCables', 'pnTipos', 'pbMontaje', 'modbusSerie'], enlaces: [['redes/profibus', 'PROFIBUS DP'], ['redes/rs485', 'RS-485 y Modbus RTU']],
  },
  // ============================== PROTOCOLOS ==============================
  {
    id: 'profinet', grupo: 'protocolos', titulo: 'PROFINET', sub: 'Nombre, IP, archivo GSD y puesta en marcha',
    claves: 'profinet siemens nombre de dispositivo gsd gsdml rt irt mrp controlador supervisor bf sf profisafe',
    resumen: 'PROFINET lleva por Ethernet los datos entre el PLC y sus E/S, variadores y pantallas. Lo que más confunde al partir es que el PLC reconoce a cada equipo por su nombre, no por su IP.',
    datos: [
      ['Red', 'Ethernet a 100 Mbit/s, 100 m por tramo de cobre'],
      ['Identidad', 'Nombre del dispositivo. El PLC lo busca y le da su IP'],
      ['Roles', 'Controlador (PLC), dispositivo (E/S, variador) y supervisor (notebook)'],
      ['Archivo GSD', 'Describe el equipo. Debe calzar con el modelo y sus módulos'],
      ['Ciclo de datos', '2 ms o más con el ajuste automático de STEP 7'],
      ['Cable', 'Verde de 4 hilos, con RJ45 o M12 de codificación D'],
    ],
    dibujos: [['La red', () => D.dibujoProfinet(), 'red'], ['Cómo entra un equipo nuevo', () => D.dibujoNombrePN(), 'nombre']],
    partes: [
      { t: 'Puesta en marcha', ol: [
        'Arma el proyecto con los mismos equipos y módulos que hay en terreno. Si falta uno en el catálogo, instala su archivo GSD.',
        'Dale a cada equipo un nombre corto, en minúsculas y sin espacios, como es-llenado, y una IP de la misma red.',
        'Conecta el notebook y haz parpadear cada equipo desde el software, para saber cuál es cuál.',
        'Graba el nombre en el equipo. Tiene que ser idéntico al del proyecto.',
        'Carga el proyecto en el PLC. La luz de falla de bus (BF) debe quedar apagada.',
        'Prueba las señales una por una y guarda un respaldo del proyecto fuera del PLC.',
      ] },
      { t: 'Cambiar un equipo dañado', p: ['Si en el proyecto está cargada la topología real, basta con poner un equipo igual, nuevo o restablecido de fábrica: el PLC reconoce el lugar por sus vecinos y le da el nombre.', 'Si no está cargada, graba tú el nombre antiguo en el equipo nuevo.'] },
      { t: 'RT, IRT y clases', tabla: { cab: ['Clase', 'Qué agrega'], filas: [['CC-A', 'Tiempo real (RT). Sirve para la mayoría de las máquinas'], ['CC-B', 'RT con diagnóstico de red: ve los vecinos y los errores de cada puerto'], ['CC-C', 'IRT, para ejes sincronizados, con variación menor que 1 µs. Todo el camino debe soportarlo'], ['CC-D', 'Redes TSN']] } },
    ],
    fallas: [
      ['Luz BF encendida o parpadeando', 'El nombre del equipo no coincide con el del proyecto, o no hay enlace', 'Búscalo en los equipos accesibles y graba el nombre exacto'],
      ['Comunica, pero con luz de falla SF', 'Un módulo o una versión distinta a la del proyecto', 'Compara módulo por módulo y revisa el archivo GSD'],
      ['El equipo de repuesto no parte', 'Trae el nombre de otra máquina', 'Restablécelo de fábrica y graba el nombre'],
      ['Se cae a ratos', 'Conector mal armado, IP repetida o cable junto a un variador', 'Mira los errores de cada puerto en la página web del PLC'],
    ],
    ric: [SIN_RIC, TABLERO, FUNCIONAL, TENDIDO],
    fuentes: ['pnManual', 'pnMontaje', 'pnCables'], enlaces: [['redes/ip', 'Direcciones IP'], ['redes/casos', 'Caso: máquina con PROFINET'], ['plc', 'PLC: tipos y entradas']],
  },
  {
    id: 'profibus', grupo: 'protocolos', titulo: 'PROFIBUS DP', sub: 'Largos, direcciones y terminadores',
    claves: 'profibus dp violeta terminador esclavo maestro repetidor segmento direccion db9 bf siemens',
    resumen: 'PROFIBUS DP une al PLC maestro con sus esclavos por un cable violeta de dos hilos, de equipo en equipo. Sigue trabajando en muchas plantas, y para mantenerlo hay que dominar tres cosas: largo, direcciones y terminadores.',
    herramienta: 'segmentos',
    datos: [
      ['Largo por segmento', '200 m a 1,5 Mbit/s y 100 m a 12 Mbit/s'],
      ['Equipos', '32 por segmento, contando los repetidores'],
      ['Direcciones', '0 a 125. La 126 es la que traen de fábrica'],
      ['Terminador', 'En ON solo en las dos puntas, y con energía'],
      ['Hilos', 'Rojo es B (pin 3) y verde es A (pin 8)'],
      ['Derivaciones', 'Sin ramales: el cable entra y sale de cada conector'],
    ],
    dibujos: [['La red', () => D.dibujoProfibus(), 'red'], ['El terminador por dentro', () => D.dibujoTerminadorPB(), 'terminador'], ['Largo según la velocidad', () => D.dibujoLargosPB(), 'largos']],
    partes: [
      { t: 'El conector y su interruptor', p: ['En las dos puntas, el cable llega a los bornes de entrada y el interruptor va en ON. En los del medio, un cable entra, el otro sale y el interruptor va en OFF.', 'En muchos conectores, ponerlo en ON desconecta el cable de salida. Sirve para aislar un tramo y buscar la falla, pero si queda en ON en el medio, todo lo que sigue desaparece.', 'El terminador necesita los 5 V del equipo donde está enchufado. Si apagas el equipo de la punta, la red queda sin terminador.'] },
      { t: 'Direcciones', p: ['Se fijan con los interruptores del esclavo o por software, y no se pueden repetir. Muchos esclavos leen el cambio solo al encender.', 'Criterio: es común dejar la 0 para el equipo de programación, la 1 para el panel, la 2 para el PLC maestro y desde la 3 los esclavos.'] },
      { t: 'Revisar el cable con el multímetro', ol: [
        'Apaga los equipos y saca todos los conectores, con los terminadores en OFF.',
        'Mide entre A y B: tiene que marcar abierto. Si marca, hay hilos en contacto.',
        'Une A con B en una punta y mide en la otra. El lazo tiene unos 110 Ω por kilómetro de cable tipo A.',
        'Deja los conectores sueltos y pon en ON solo los dos de las puntas. Criterio: por cálculo deben marcar cerca de 110 Ω, porque son dos resistencias de 220 Ω en paralelo. Si marca 220 Ω, falta uno.',
      ] },
      { t: 'Más equipos o más largo', p: ['Un repetidor une dos segmentos y cuenta como un equipo en cada uno. La guía acepta hasta 9 segmentos en línea.'] },
    ],
    fallas: [
      ['Se pierden varios esclavos desde un punto', 'Terminador en ON en el medio, o cable cortado', 'Pon en OFF los conectores del medio y revisa ese tramo'],
      ['Falla toda la red al apagar un equipo', 'Era el de la punta y alimentaba el terminador', 'Mantenlo con energía, o usa un terminador activo'],
      ['Un esclavo no aparece', 'Dirección distinta a la del proyecto, o repetida', 'Revisa los interruptores y vuelve a encenderlo'],
      ['Falla a ratos', 'Pantalla suelta, segmento muy largo o cable junto a la fuerza', 'Prueba a menor velocidad. Si mejora, el problema es el cable'],
    ],
    ric: [SIN_RIC, TABLERO, FUNCIONAL, TENDIDO],
    fuentes: ['pbDiseno', 'pbMontaje', 'pbConector'], enlaces: [['redes/casos', 'Caso: panel, dos PLC y E/S remota'], ['redes/cables', 'Conector DB9 y separación con la fuerza']],
  },
  {
    id: 'rs485', grupo: 'protocolos', titulo: 'RS-485 y Modbus RTU', sub: 'Cadena, terminadores, polaridad y parámetros',
    claves: 'rs485 rs-485 rs232 rs422 modbus rtu esclavo maestro a b d0 d1 paridad baudios velocidad terminador 120 ohm polarizacion 8n1 8e1',
    resumen: 'RS-485 es el cable y su señal. Modbus RTU es el idioma que va por él: un maestro pregunta y cada esclavo responde cuando lo llaman por su número. Lo encuentras en medidores, variadores, inversores y controladores.',
    datos: [
      ['Conexión', 'En cadena, par trenzado con pantalla, más el común'],
      ['Equipos', '32 sin repetidor. Direcciones 1 a 247, sin repetir'],
      ['Largo', '1.000 m a 9.600 bit/s, con derivaciones de 20 m como máximo'],
      ['Terminador', '120 Ω solo en las dos puntas'],
      ['Parámetros', 'Velocidad, paridad y parada iguales en todos'],
      ['Pantalla', 'A tierra en un solo extremo'],
    ],
    dibujos: [['El bus', () => D.dibujoRS485(), 'bus'], ['En cadena, no en estrella', () => D.dibujoCadena(), 'cadena'], ['Dos medidas que ayudan', () => D.dibujoMedir485(), 'medidas']],
    partes: [
      { t: 'A, B, + y −: cada marca los nombra distinto', tabla: { cab: ['Norma Modbus', 'También se llama', 'En reposo'], filas: [['D1', 'B, B′ o Data\u00a0+', 'El más positivo'], ['D0', 'A, A′ o Data\u00a0−', 'El más negativo'], ['Común', 'C, C′, GND o SG', 'Referencia']] }, p: ['Varias marcas usan las letras al revés y llaman A al positivo. Guíate por el signo + y −, o mide en reposo.', 'Si los hilos están cruzados, el equipo no se daña, pero no comunica. Por eso cruzarlos es una buena prueba.'] },
      { t: 'Parámetros', p: ['La norma parte en 19.200 bit/s con paridad par (8E1). Si usas sin paridad, pide 2 bits de parada (8N2), aunque muchos equipos trabajan en 9.600 con 8N1.', 'No importa cuál uses, mientras sea igual en todos. Si subes la velocidad, el largo permitido baja.'] },
      { t: 'Si no comunica, revisa en este orden', ol: [
        'A y B: cruza los hilos y prueba.',
        'Velocidad, paridad y bits de parada iguales en todos.',
        'Dirección del esclavo correcta y sin repetir.',
        'Terminadores: con todo apagado mide cerca de 60 Ω entre A y B.',
        'Común conectado y pantalla a tierra en un solo extremo.',
        'Registro bien direccionado: el desfase de 1.',
      ] },
      { t: 'Polarización', p: ['Cuando nadie habla, el par queda suelto y puede tomar ruido como si fuera un mensaje. Se corrige con dos resistencias de 450 a 650 Ω: una sube D1 a 5 V y la otra baja D0 al común. Van en un solo punto de la red, y muchos maestros ya las traen.'] },
      { t: 'RS-232, RS-422 y RS-485', tabla: { cab: ['Norma', 'Para qué'], filas: [['RS-232', 'Dos equipos, a corta distancia, como el puerto de programación'], ['RS-422', 'Uno que habla y hasta diez que escuchan'], ['RS-485', 'Varios equipos que hablan por turnos en el mismo par']] } },
    ],
    fallas: [
      ['No responde nadie', 'Hilos cruzados en el maestro, u otra velocidad o paridad', 'Deja el maestro con un solo esclavo y prueba'],
      ['No responde uno', 'Su dirección, o sus hilos cruzados', 'Corrige solo ese equipo'],
      ['Responden a ratos', 'Estrella, terminadores de más o común suelto', 'Pásalo a cadena y mide la resistencia'],
      ['Errores de CRC', 'Dos equipos con la misma dirección, o ruido', 'Apaga equipos de a uno hasta que desaparezca'],
    ],
    ric: [
      'Inyección cero con más de un inversor: la comunicación entre ellos es por cable, con RS485, Ethernet o el equivalente del fabricante, y con un largo menor que el recomendado por el protocolo y el fabricante (RIC N°09, 6.7.2).',
      SIN_RIC.replace('el RIC no trata', 'en lo demás, el RIC no trata'), TABLERO, TENDIDO,
    ],
    fuentes: ['modbusSerie', 'serie'], enlaces: [['redes/modbus-tcp', 'Armar un mensaje Modbus'], ['redes/casos', 'Caso: medidores de energía'], ['redes-ip', 'Pasar un registro del manual a la trama']],
  },
  {
    id: 'modbus-tcp', grupo: 'protocolos', titulo: 'Modbus TCP y mensajes', sub: 'Puerto 502, funciones, registros y errores',
    claves: 'modbus tcp puerto 502 funcion 03 04 06 16 registro holding input coil excepcion trama crc unidad pasarela gateway scada escala',
    resumen: 'Modbus TCP lleva por Ethernet las mismas consultas del RTU. El cliente pregunta al puerto 502 y el servidor responde. Arma un mensaje y mira qué significa cada byte.',
    herramienta: 'mensaje',
    datos: [
      ['Puerto', 'TCP 502'],
      ['Encabezado', '7 bytes: transacción, protocolo, largo y unidad'],
      ['Unidad', '255 directo al equipo, y 1 a 247 si hay una pasarela'],
      ['Leer', '03 registros de retención, 04 de entrada, 01 y 02 bits'],
      ['Escribir', '06 un registro, 16 varios, 05 un bit y 15 varios'],
      ['Desfase de 1', 'El registro 40108 del manual viaja como 107'],
    ],
    dibujos: [['La red', () => D.dibujoModbusTCP(), 'red'], ['El mensaje, byte por byte', () => D.dibujoTramas(), 'mensaje']],
    enPantalla: [0],
    partes: [
      { t: 'Funciones', tabla: { cab: ['Código', 'Qué hace', 'Máximo por mensaje'], filas: [['01', 'Lee bits de salida (coils)', '2.000'], ['02', 'Lee entradas discretas', '2.000'], ['03', 'Lee registros de retención', '125'], ['04', 'Lee registros de entrada', '125'], ['05', 'Escribe un bit', '1'], ['06', 'Escribe un registro', '1'], ['15', 'Escribe varios bits', '1.968'], ['16', 'Escribe varios registros', '123']] } },
      { t: 'Si responde con un error', tabla: { cab: ['Código', 'Qué pasa', 'Qué probar'], filas: [['01', 'No tiene esa función', 'Cambia 03 por 04, o al revés'], ['02', 'No existe ese registro', 'Resta o suma 1, y revisa el manual'], ['03', 'La cantidad no es válida', 'Pide menos registros'], ['04', 'Falló el equipo', 'Mira sus alarmas'], ['06', 'Está ocupado', 'Baja el ritmo de las consultas'], ['0A', 'La pasarela no tiene camino', 'Revisa la configuración de la pasarela'], ['0B', 'El esclavo detrás de la pasarela no contestó', 'Revisa su dirección y el cable RS-485']] }, p: ['En un error, el código de función vuelve con 80 sumado, en hexadecimal: 83 es un error de la función 03.'] },
      { t: 'De registros a valores', ul: ['Escala: si el manual dice 0,1 y lees 2304, son 230,4 V.', 'Un valor grande o con decimales ocupa dos registros. Si sale absurdo, cambia el orden de las dos palabras.', 'Un valor negativo puede venir como un número cercano a 65.535: hay que leerlo con signo.'] },
      { t: 'Seguridad', p: ['Modbus TCP no pide clave ni cifra los datos: quien llega al puerto 502 puede leer y también escribir. Déjalo en una red separada y nunca abierto a internet.'] },
    ],
    fallas: [
      ['No conecta al puerto 502', 'IP, cortafuegos o Modbus TCP deshabilitado', 'Haz ping y habilita Modbus TCP en el equipo'],
      ['Conecta, pero no responde', 'Unidad equivocada', 'Prueba 255, 1 y la dirección del esclavo'],
      ['El valor no calza', 'Registro corrido en 1, palabras cambiadas o escala', 'Compara con lo que muestra la pantalla del equipo'],
    ],
    ric: [
      'Inversores fotovoltaicos: los de más de 5 kW, o varios que sumen más de 20 kW, deben contar con Modbus (RTU, TCP/IP o RS485) o con un sistema basado en la norma IEC 61850 (RGR N°02/2024, 12.3).',
      'Generación de más de 100 kW: además necesita un equipo gestor de datos que se comunique con los inversores por ese protocolo (RGR N°02/2024, 5.14).',
      SIN_RIC, TENDIDO,
    ],
    fuentes: ['modbusApp', 'puertos'], enlaces: [['redes-ip', 'Pasar un registro del manual a la trama'], ['redes/casos', 'Caso: inversores fotovoltaicos']],
  },
  {
    id: 'campo', grupo: 'protocolos', titulo: 'Redes de sensores y campo', sub: 'AS-i, IO-Link, HART, PROFIBUS PA, CANopen y DeviceNet',
    claves: 'as-i asi io-link iolink hart profibus pa foundation fieldbus canopen can devicenet sensor inteligente cable amarillo comunicador 250 ohm piramide cim',
    resumen: 'Cerca de los sensores y las válvulas se usan redes más simples que las del PLC. Ahorran cables y muestran el estado de cada aparato.',
    datos: [
      ['AS-i', 'Cable amarillo de 2 hilos con datos y energía, 100 m, 62 equipos'],
      ['IO-Link', 'Un cable de sensor común por aparato, de hasta 20 m'],
      ['HART', 'Datos sobre el lazo 4-20 mA, con 250 Ω o más en el lazo'],
      ['PROFIBUS PA y FF', '1.900 m y 32 equipos, con energía por el mismo par'],
      ['DeviceNet', '64 equipos, 500 m a 125 kbit/s, lleva 24 V en el cable'],
      ['CANopen', '500 m a 125 kbit/s, con 120 Ω en las dos puntas'],
    ],
    dibujos: [['Dónde va cada red', () => D.dibujoPiramide(), 'niveles'], ['AS-i', () => D.dibujoASi(), 'AS-i'], ['IO-Link', () => D.dibujoIOLink(), 'IO-Link'], ['HART', () => D.dibujoHART(), 'HART']],
    partes: [
      { t: 'AS-i', ul: ['Los módulos perforan el cable plano: no hay que pelar ni cortar.', 'Un módulo nuevo viene normalmente con la dirección 0. Grábale una libre con la consola o desde el maestro.', 'Con 31 equipos el ciclo dura 5 ms y con 62 dura 10 ms. La versión ASi-5 llega a 96 equipos y es más rápida.', 'La forma de la red es libre, y se suman todas las ramas para el largo.'] },
      { t: 'IO-Link', ul: ['No es un bus: cada aparato tiene su puerto en el maestro, y el maestro se conecta a la red del PLC.', 'El archivo IODD describe el sensor, igual que el GSD en PROFINET.', 'Al cambiar un sensor, el maestro puede guardar y devolverle sus ajustes.'] },
      { t: 'HART', ul: ['La medida sigue en 4-20 mA. Los datos van encima, en una señal de 1.200 bit/s que no altera el promedio.', 'Conecta el comunicador en los bornes del transmisor o de la resistencia, sin abrir el lazo.', 'Si el lazo tiene menos de 250 Ω, agrega una resistencia en serie.'] },
      { t: 'PROFIBUS PA y Foundation Fieldbus', ul: ['Un par lleva datos y energía a los transmisores, a 31,25 kbit/s.', 'Terminador en las dos puntas del tronco.', 'Existen en seguridad intrínseca para zonas con riesgo de explosión.'] },
      { t: 'CANopen y DeviceNet', ul: ['Las dos usan la señal CAN: CAN_H y CAN_L, con 120 Ω en cada punta del tronco.', 'DeviceNet: 500 m a 125 kbit/s, 250 m a 250 y 100 m a 500, con cable grueso. Derivaciones de hasta 6 m.', 'CANopen: 500 m a 125 kbit/s, 250 m a 250 y 100 m a 500.'] },
    ],
    fallas: [
      ['AS-i: un módulo nuevo no aparece', 'Sigue en la dirección 0, u otro usa la suya', 'Grábale una dirección libre'],
      ['HART: no encuentra el transmisor', 'Menos de 250 Ω en el lazo', 'Agrega una resistencia de 250 Ω en serie'],
      ['IO-Link: el puerto marca error', 'IODD de otro modelo, o puerto configurado como entrada común', 'Elige el modelo exacto y pon el puerto en IO-Link'],
      ['CAN: errores en toda la red', 'Un equipo con otra velocidad, o terminadores', 'Mide 60 Ω entre CAN_H y CAN_L con todo apagado'],
    ],
    ric: [
      'Zonas con riesgo de explosión: en las instalaciones de seguridad intrínseca, el cableado cumple las normas UNE-EN 60079-14, 60079-25 y 60079-27, y UNE-CLC IEC/TS 60079-39 (RIC N°12, 11.1.1).',
      SIN_RIC, TABLERO, TENDIDO,
    ],
    fuentes: ['asi', 'iolink', 'hart', 'ff', 'odva', 'can'], enlaces: [['redes/comparar', 'Comparar las redes'], ['senal-analogica', 'Escalar una señal 4-20 mA']],
  },
  {
    id: 'nube', grupo: 'protocolos', titulo: 'Datos a la nube y seguridad', sub: 'MQTT, OPC UA, acceso remoto y red separada',
    claves: 'iiot mqtt opc ua nube internet vpn cortafuegos firewall seguridad clave esp32 broker topic ubidots thingspeak node-red grafana acceso remoto',
    resumen: 'Mandar los datos de la planta al celular es fácil. Lo que hay que cuidar es que nadie más pueda entrar por el mismo camino.',
    datos: [
      ['MQTT', 'Publica y suscribe por temas. Puerto 1883, o 8883 con cifrado'],
      ['OPC UA', 'Cliente y servidor, con usuario y cifrado. Puerto 4840'],
      ['Acceso remoto', 'Por VPN, nunca un PLC directo a internet'],
      ['Red de planta', 'Separada de la oficina por un cortafuegos'],
      ['Claves', 'Cambia las de fábrica en PLC, HMI, routers y cámaras'],
      ['Paros y enclavamientos', 'En terreno, sin depender de internet'],
    ],
    dibujos: [['MQTT', () => D.dibujoMQTT(), 'MQTT'], ['La red en zonas', () => D.dibujoZonasRed(), 'zonas']],
    partes: [
      { t: 'MQTT en simple', p: ['Un PLC, una pasarela o un microcontrolador con WiFi (ESP32 o ESP8266) publica cada valor en un tema, por ejemplo planta/bomba1/corriente. El servidor se llama broker y se lo entrega a todos los que están suscritos a ese tema.', 'Es liviano y funciona con conexiones malas. Para mostrar los datos hay paneles como Node-RED, Grafana, Ubidots o ThingSpeak.'] },
      { t: 'OPC UA en simple', p: ['Es un idioma común entre PLC, SCADA y sistemas de gestión de distintas marcas. Trae usuario, clave y cifrado, y ordena las variables con nombre y unidad.'] },
      { t: 'Mandar órdenes desde la nube', p: ['El equipo se suscribe a un tema de órdenes. **Los paros, los enclavamientos y las protecciones quedan siempre en terreno**: la conexión se puede caer en cualquier momento.', 'Criterio: programa qué hace el equipo si pierde la conexión, por ejemplo mantener el último valor por un tiempo y después detenerse.'] },
      { t: 'Lista de seguridad', ul: ['Separa la red de control de la oficina, las cámaras y el WiFi de visitas.', 'Cambia las claves de fábrica y no uses la misma en todos.', 'Entra desde afuera solo por VPN, con un usuario por persona.', 'Deshabilita los puertos y servicios que no uses.', 'Mantén un listado de equipos y un respaldo de cada programa.', 'Revisa con antivirus los notebooks y pendrives que entran a la planta.'] },
    ],
    fallas: [
      ['El panel no recibe el dato', 'El tema está escrito distinto: distingue mayúsculas', 'Copia el tema letra por letra'],
      ['Funciona en la oficina y en terreno no', 'El cortafuegos cierra el puerto', 'Pide abrir la salida al 8883 hacia el broker'],
      ['Se conecta y se desconecta sin parar', 'Dos equipos con el mismo nombre de cliente', 'Dale un nombre distinto a cada uno'],
    ],
    ric: [
      'Cargadores públicos de autos eléctricos: deben poder comunicar su estado y el de los conectores, su activación, la energía, la potencia y los errores, con fecha y hora, por el protocolo OCPP 1.6 o superior compatible (RIC N°15, 14.3.2).',
      'Criterio: el RIC no trata la seguridad informática ni la conexión a la nube. Lo de esta ficha es práctica recomendada.',
    ],
    fuentes: ['mqtt', 'puertos'], enlaces: [['redes/modbus-tcp', 'Modbus TCP'], ['redes/casos', 'Casos de terreno']],
  },
  // ============================== EN TERRENO ==============================
  {
    id: 'comparar', grupo: 'terreno', titulo: 'Comparar protocolos', sub: 'Largo, velocidad, equipos y dónde conviene cada uno',
    claves: 'comparar protocolo cual elegir diferencia profinet profibus modbus ethernet/ip devicenet canopen largo velocidad ethercat bacnet knx',
    resumen: 'No hay una red mejor que todas. Depende del PLC, de la distancia y de lo que quieras leer. Parte por lo que necesitas y compara dos lado a lado.',
    herramienta: 'comparar',
    datos: [
      ['PLC Siemens nuevo', 'PROFINET'],
      ['PLC Allen-Bradley', 'EtherNet/IP'],
      ['Medidores, variadores e inversores', 'Modbus RTU o TCP'],
      ['Botones, sensores y pilotos', 'AS-i, o IO-Link si quieres ajustes y diagnóstico'],
      ['Transmisores 4-20 mA', 'HART'],
      ['Datos a la nube', 'MQTT. Entre PLC y SCADA, OPC UA'],
    ],
    dibujos: [['Largo máximo de un tramo, sin repetidores', () => D.dibujoAlcances()]],
    partes: [
      { t: 'Largo máximo por tramo', tabla: { cab: ['Red', 'Largo', 'Condición'], filas: ALCANCES.map(([nom, m, sub]) => [nom, `${miles(m)}\u00a0m`, sub || '']) } },
      { t: 'Otras que puedes encontrar', ul: ['EtherCAT, en servos y máquinas rápidas.', 'BACnet y KNX, en climatización, iluminación y edificios.', 'Ethernet por fibra, para distancias largas y entre edificios.'] },
      { t: 'Unir dos redes distintas', p: ['Una pasarela traduce entre dos protocolos, por ejemplo Modbus RTU a Modbus TCP o PROFIBUS a PROFINET. Agrega un poco de demora y un punto más que puede fallar, así que anótala en el plano y respalda su configuración.'] },
    ],
    fallas: [],
    ric: ['Criterio: el RIC no exige un protocolo para las redes industriales. La normativa sí lo nombra en los inversores (RIC N°09, 6.7.2 y RGR N°02/2024, 12.3) y en los cargadores públicos de autos eléctricos (RIC N°15, 14.3.2).'],
    fuentes: ['pnManual', 'pbDiseno', 'modbusSerie', 'asi', 'iolink', 'hart', 'ff', 'odva', 'can'], enlaces: [['redes/campo', 'Redes de sensores y campo'], ['redes/diagnostico', 'Diagnóstico']],
  },
  {
    id: 'diagnostico', grupo: 'terreno', titulo: 'Diagnóstico de redes', sub: 'Qué revisar primero según el síntoma',
    claves: 'diagnostico falla no comunica perdida comunicacion ping luz bf sf led medir revisar lista checklist mantenimiento',
    resumen: 'Busca la falla en orden, de lo físico a los datos. Elige la red y el síntoma, y revisa los puntos de a uno.',
    herramienta: 'diagnostico',
    datos: [
      ['1. Energía y luces', 'Hay 24 V y ningún equipo marca falla'],
      ['2. Cable y conector', 'Luz de enlace, terminadores y pantalla'],
      ['3. Dirección', 'IP, nombre o número correcto y sin repetir'],
      ['4. Configuración', 'Velocidad, paridad, GSD y módulos iguales al proyecto'],
      ['5. Datos', 'Registro, escala y tiempo de respuesta'],
      ['Regla de oro', 'Cambia una sola cosa a la vez y anótala'],
    ],
    dibujos: [['De lo físico a los datos', () => D.dibujoEscaleraDiag()]],
    partes: [
      { t: 'Qué llevar', ul: ['Notebook con el software del PLC, el proyecto y los cables de cada red.', 'Multímetro y probador de cables RJ45.', 'Un convertidor USB a RS-485, para hablar con un esclavo Modbus sin el PLC.', 'Un switch chico y un cable bueno, para probar por partes.'] },
      { t: 'Partir por la mitad', p: ['Si la red tiene muchos equipos, desconecta la mitad. Si la otra mitad vuelve a comunicar, la falla está en la que sacaste. Repite hasta que quede un tramo o un equipo.', 'En los buses recuerda poner el terminador en la punta provisoria.'] },
    ],
    revision: true,
    fallas: [],
    ric: [
      'Trabajo en el tablero: las partes energizadas se dejan en condición de trabajo segura antes de intervenir, con las 5 reglas de oro (RIC N°17, 6.3.1 y 6.3.2).',
      'Medir aislamiento: se hace con los aparatos desconectados. Antes se desconectan los equipos que puedan dañarse o alterar la medida y, si el circuito tiene dispositivos electrónicos, la fase y el neutro van unidos (RIC N°19, 7.3.2, 7.3.4 y 7.3.5). Criterio: desconecta siempre los puertos de red del PLC, los variadores y los medidores.',
      FUNCIONAL,
      'Criterio: avisa a la operación antes de desconectar una red en marcha. Un variador o una válvula pueden detenerse, o quedar en su última posición.',
    ],
    fuentes: ['pbMontaje', 'modbusSerie', 'pnManual'], enlaces: [['trabajo-seguro', 'Checklist de trabajo seguro'], ['redes/casos', 'Casos de terreno']],
  },
  {
    id: 'casos', grupo: 'terreno', titulo: 'Casos de terreno', sub: 'Máquina, medidores, panel con dos PLC e inversores',
    claves: 'caso ejemplo proyecto maquina envasadora medidores energia hmi panel plc maestro esclavo inversores fotovoltaicos inyeccion cero limitacion',
    resumen: 'Cuatro redes completas, con sus direcciones, los pasos y las fallas que más se repiten. Úsalas como punto de partida para la tuya.',
    datos: [],
    dibujos: [],
    casos: [
      {
        id: 'maquina', titulo: 'Máquina envasadora con PROFINET', corto: 'máquina',
        intro: 'Un PLC maneja la cinta con un variador, lee el sensor de botella en una E/S remota y muestra todo en una pantalla.',
        fuentes: ['pnManual', 'ric07'],
        dibujo: () => D.dibujoCasoMaquina(),
        tabla: { cab: ['Equipo', 'Nombre', 'IP'], filas: [['PLC', 'plc-envasadora', '192.168.0.10'], ['Pantalla', 'hmi-envasadora', '192.168.0.20'], ['E/S remota', 'es-llenado', '192.168.0.30'], ['Variador', 'var-cinta', '192.168.0.40']] },
        pasos: ['Arma el proyecto con los cuatro equipos y sus nombres.', 'Cablea en línea, de puerto a puerto, lejos del cable entre el variador y el motor.', 'Graba el nombre en cada equipo y carga el PLC.', 'Prueba las entradas de a una y mueve la cinta a baja velocidad, sin producto.', 'Desconecta la red del variador con la cinta andando y confirma que se detiene. Criterio: configura esa reacción en el variador.'],
        errores: ['El variador no parte: su mando quedó en local y no en red.', 'La E/S se pierde al apagar el variador: están en línea.', 'La cinta sigue andando al perder la red: falta configurar la reacción a la pérdida de comunicación.'],
        ric: [
          'Parada de emergencia: es obligatoria cuando el motor implica un riesgo mecánico y el control no está al alcance del operario. Va cerca y a la vista del operario. También es obligatoria en las bandas transportadoras, cada 20 m como máximo, en los juegos mecánicos y en las demás máquinas con rodillos o elementos cortantes (RIC N°07, 5.4.9).',
          'Vuelta de la energía: si la partida espontánea del motor puede provocar un accidente o dañarlo, necesita un corte automático por falta de tensión (RIC N°07, 5.6.3.14).',
          'Criterio: el pliego no dice cómo conectar la parada de emergencia. Hazla por cable a un relé de seguridad, o con PROFIsafe y equipos de seguridad, nunca con una señal común de la red.',
          FUNCIONAL,
        ],
      },
      {
        id: 'medidores', titulo: 'Medidores de energía con Modbus RTU', corto: 'medidores',
        intro: 'Cuatro medidores en los tableros, en cadena por RS-485. Una pasarela los une al SCADA por Ethernet.',
        fuentes: ['modbusSerie'],
        dibujo: () => D.dibujoCasoMedidores(),
        tabla: { cab: ['Dato', 'Valor'], filas: [['Parámetros', '9.600 bit/s, 8 bits, paridad par, 1 de parada'], ['Direcciones', '1 general, 2 fuerza, 3 clima y 4 bombas'], ['Pasarela', '192.168.0.50, puerto 502'], ['Lectura de ejemplo', 'Función 03, registro 40108, escala 0,1: 2304 son 230,4 V']] },
        pasos: ['Programa dirección y parámetros en la pantalla de cada medidor.', 'Cablea en cadena A con A, B con B y el común, con 120 Ω en las dos puntas.', 'Con todo apagado, mide cerca de 60 Ω entre A y B.', 'Lee primero un solo medidor desde el notebook, y compara con lo que marca su pantalla.', 'Agrega los demás de a uno y anota el mapa de registros.'],
        errores: ['El valor sale diez veces mayor: falta la escala.', 'Un medidor marca potencia negativa: el transformador de corriente está al revés.', 'Se pierden dos a la vez: tienen la misma dirección.'],
        ric: [TABLERO, 'Criterio: nunca abras el secundario de un transformador de corriente con carga, porque aparece una tensión peligrosa. Cortocircuítalo antes de cambiar el medidor.', TENDIDO],
      },
      {
        id: 'panel', titulo: 'Panel, dos PLC y E/S remota en PROFIBUS', corto: 'panel',
        intro: 'Un panel táctil, un PLC maestro, un PLC esclavo y una E/S remota en el mismo cable violeta. Está basado en un ejercicio del grupo de profesores EDCAI.',
        fuentes: ['pbHMI', 'pbDiseno'],
        dibujo: () => D.dibujoCasoHMI(),
        tabla: { cab: ['Equipo', 'Dirección', 'Papel'], filas: [['Panel táctil', '1', 'Pide valores a los PLC'], ['PLC maestro', '2', 'Lee y escribe a los esclavos en cada ciclo'], ['PLC esclavo', '3', 'Trabaja solo e intercambia datos con el maestro'], ['E/S remota', '4', 'Solo entradas y salidas, sin programa']] },
        pasos: ['Configura en el proyecto el maestro, el esclavo y la E/S, con sus direcciones.', 'Define las zonas de intercambio: lo que el maestro escribe en sus salidas llega a las entradas del esclavo, y al revés.', 'Declara los dos PLC en el panel. Las señales de la E/S remota se leen en el PLC maestro, porque ella no puede responderle al panel.', 'Carga los dos PLC y el panel, y prueba una entrada y una salida por equipo.', 'Para crecer, sigue con la dirección 5 y mueve el terminador a la nueva punta.'],
        errores: ['El panel no muestra la E/S remota: se buscó directo en ella y no en el maestro.', 'El esclavo no recibe datos: las zonas de intercambio están cruzadas.', 'Al agregar un equipo cae la red: el terminador quedó en ON en el medio.'],
        ric: [SIN_RIC, TABLERO, FUNCIONAL],
      },
      {
        id: 'inversores', titulo: 'Inversores fotovoltaicos con límite de inyección', corto: 'inversores',
        intro: 'Tres inversores en cadena por RS-485. Un controlador lee el medidor del empalme y baja la potencia para no inyectar más de lo autorizado.',
        fuentes: ['rgr02', 'ric09', 'modbusSerie'],
        dibujo: () => D.dibujoCasoInversores(),
        tabla: { cab: ['Dato', 'Valor'], filas: [['Potencia', '3 × 5 kW, 15 kW en total'], ['Direcciones', '1, 2 y 3, y el medidor en su propio puerto'], ['Comunicación', 'En señales dentro de una ventana de 1 segundo'], ['Si se corta', 'Bajar la inyección en una ventana de 5 segundos'], ['También lleva', 'Protección de potencia inversa en el empalme']] },
        pasos: ['Programa la dirección de cada inversor y activa el control externo.', 'Cablea en cadena desde el controlador, con terminador en las dos puntas.', 'Instala el medidor en el empalme y confirma el sentido: inyectar y consumir tienen signo distinto.', 'Fija el límite autorizado y prueba con carga baja y buen sol.', 'Desconecta el cable de comunicación y mide que la inyección baje dentro de los 5 segundos. Repite apagando el medidor.'],
        errores: ['Limita al revés: el medidor está invertido.', 'Un inversor sigue a plena potencia: no tiene activado el control externo.', 'Al cortar la red no baja: falta configurar la reacción a la pérdida de comunicación en cada inversor.'],
        ric: [
          'Limitación de inyección: los inversores y el medidor se comunican en una ventana de 1 segundo, y la inyección baja a lo autorizado en 5 segundos como máximo (RGR N°02/2024, 16.3.2 y 16.3.3).',
          'Pérdida de comunicación: si falla un componente, la señal o la alimentación, la potencia inyectada baja a lo autorizado, o menos, en una ventana de 5 segundos (RGR N°02/2024, 16.3.4).',
          'Más de un inversor: se comunican por cable con RS485, Ethernet o el equivalente del fabricante, o con un convertidor de RS485 a óptico o inalámbrico que cumpla esos tiempos. El cable debe ser más corto que lo recomendado por el protocolo y el fabricante (RGR N°02/2024, 16.3.1).',
          'Protección de potencia inversa: es obligatoria además del control. Actúa sobre un contactor, el interruptor de acoplamiento o el reconectador, y va en la caja del empalme o en un tablero adosado a ella, sellado por la distribuidora (RGR N°02/2024, 16.2, 16.4.1 y 16.4.3).',
          'Datos del sistema: se deben poder extraer, por su comunicación, un datalogger u otro medio (RGR N°02/2024, 16.3.5).',
          'Inyección cero: el sistema debe estar autorizado por la SEC, y con más de un inversor la comunicación es por cable (RIC N°09, 6.7.2). Actúa en 5 segundos como máximo, o en 2 si la generación pasa de 1.500 kW, con un ajuste de hasta el 2 % de la potencia nominal (RIC N°09, 6.7.3). Las señales van en una ventana de 1 segundo, y ante una falla la potencia baja a cero en 5 segundos (RIC N°09, 6.7.4 y 6.7.5).',
          'Protocolo del inversor: Modbus o IEC 61850 cuando cada uno pasa de 5 kW, o cuando entre todos pasan de 20 kW (RGR N°02/2024, 12.3).',
        ],
      },
    ],
    partes: [], fallas: [], ric: [],
    fuentes: [], enlaces: [['redes/diagnostico', 'Diagnóstico de redes'], ['redes/comparar', 'Comparar protocolos']],
  },
];
REDES.forEach((r, i) => { r.n = String(i + 1).padStart(2, '0'); });
export const redPorId = (id) => REDES.find((r) => r.id === id);

// Notas del RIC de una ficha, con las de sus casos
export const notasDe = (r) => [...r.ric, ...(r.casos || []).flatMap((c) => c.ric)];

const normal = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const textoDe = (r) => normal([r.titulo, r.sub, r.claves, r.resumen, ...r.datos.flat(), ...r.partes.map((p) => p.t), ...(r.casos || []).map((c) => `${c.titulo} ${c.intro}`)].join(' '));
// Fichas que contienen todas las palabras. Sin palabras, todas
export function buscarRedes(q) {
  const ps = normal(q).split(/[^a-z0-9./-]+/).filter(Boolean);
  return REDES.filter((r) => { const t = textoDe(r); return ps.every((p) => t.includes(p)); });
}
