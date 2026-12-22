// Esquemas de comandos de motores adaptados a Chile: 380/220 V 50 Hz, colores RIC N°04 (5.32) y
// protecciones del RIC N°07 (5.4.11, 5.5 y 5.6). Contenido y dibujos propios: son los circuitos
// estándar de cualquier tablero de motores, explicados para aprender su lógica.
import * as D from './data.js';
import * as C from './calc.js';
import * as M from './motores.js';

// ---------- Piezas del circuito de mando ----------
const NA = (a, tag, pins, txt) => ({ t: 'na', a, tag, pins, txt });
const NC = (a, tag, pins, txt) => ({ t: 'nc', a, tag, pins, txt });
const BOB = (tag, txt, a) => ({ t: 'bobina', tag, txt, a });
const LUZ = (tag, color, txt) => ({ t: 'piloto', tag, color, txt });
const par = (...ramas) => ({ par: ramas });

const PARADA = NC('pulsador', 'S0', '11-12', 'Parada');
const EMERG = NC('emergencia', 'S9', '11-12', 'Emergencia');
const GM = (tag = 'Q2') => NA('aux', tag, '13-14', 'Guardamotor ON');
const RET = (km = 'KM1', pins = '13-14') => NA('aux', km, pins, 'Retención');
const FALLA = (q = 'Q2', h = 'H2', txt = 'Falla') => [NA('aux', q, '97-98', 'Disparó'), LUZ(h, 'ambar', txt)];
const MARCHA_LUZ = (km = 'KM1', h = 'H1', txt = 'En marcha') => [NA('aux', km, '43-44', 'Aux. NA'), LUZ(h, 'verde', txt)];

// Protecciones comunes a todos los esquemas (se repiten en cada ficha)
export const PROTECCIONES_RIC = [
  ['Automático dedicado (Q1)', 'Todo motor con In ≥ 3 A lleva termomagnético y guardamotor exclusivos (RIC N°07, 5.4.11). Curva D o K para que no opere en la partida (5.6.2.1 y 5.6.2.2).'],
  ['Diferencial (F1)', 'Todo motor debe contar con protector diferencial (5.6.2.9).'],
  ['Guardamotor o relé térmico', 'Ajuste a no más de 1,25 × In si el factor de servicio es ≥ 1,15, o 1,15 × In en otro caso (5.6.1.2). Protege cada conductor activo (5.6.1.9).'],
  ['Asimetría (falta de fase)', 'Obligatoria en motores de 5 HP o más y en cargas trifásicas críticas (5.6.2.8).'],
  ['Mando (F0)', 'El circuito de control lleva su protección de cortocircuito y un interruptor que lo separe de la alimentación (5.6.4.3 y 5.6.4.7).'],
  ['Rearranque', 'Con pulsadores y autorretención, el motor no vuelve a partir solo tras un corte de luz (5.6.3.14). En automático (boya, presostato) se permite si no hay riesgo de accidente.'],
  ['Conductor', 'Capacidad mínima 1,25 × In en régimen permanente (5.5.2); sobre 3 HP la sección mínima es 2,5 mm² (5.5.1).'],
  ['Colores', 'L1 azul, L2 negro, L3 rojo, neutro blanco y protección verde o verde/amarillo (RIC N°04, 5.32).'],
];

export const ESQUEMAS = [
  {
    id: 'directa', nivel: 1, icon: '▶️', titulo: 'Partida directa con autorretención', sub: 'Motor trifásico, partida y parada con pulsadores',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Bombas, ventiladores, compresores y cintas de hasta unos pocos kW (bajo el límite de partida directa de la distribuidora).',
    mando: [
      [EMERG, PARADA, GM(), par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET()]), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
      FALLA(),
    ],
    logica: [
      'Al pulsar S1 la corriente pasa por S9, S0 y el contacto auxiliar del guardamotor Q2 hasta la bobina de KM1. El contactor cierra sus contactos de fuerza y el motor parte.',
      'Junto con los contactos de fuerza cierra el auxiliar 13-14 de KM1, que está en paralelo con S1. Al soltar S1 la bobina sigue alimentada por ese contacto: es la autorretención (o enclavamiento).',
      'Cualquier contacto NC en serie corta la bobina y para el motor: la parada S0, la emergencia S9 o el auxiliar 13-14 de Q2 cuando el guardamotor dispara por sobrecarga o cortocircuito.',
      'Si se corta la luz, KM1 se suelta y la retención se pierde: al volver la energía el motor no parte hasta que alguien pulse S1 (RIC N°07, 5.6.3.14).',
      'H1 (verde) se enciende con un auxiliar NA de KM1. H2 (ámbar) usa el contacto de señal de disparo del guardamotor.',
    ],
    materiales: [
      ['Q1', 'Automático tripolar curva D, dedicado al motor'], ['F1', 'Diferencial tetrapolar'], ['F0', 'Automático bipolar 2 a 6 A para el mando'],
      ['Q2', 'Guardamotor con bloque auxiliar 13-14 y señal de disparo 97-98'], ['KM1', 'Contactor AC-3, bobina 220 V 50 Hz, con auxiliares 13-14 y 43-44'],
      ['S0, S1, S9', 'Pulsador rojo NC, pulsador verde NA y emergencia tipo hongo con enclavamiento'], ['H1, H2', 'Pilotos verde y ámbar 220 V'],
    ],
    pruebas: [
      'Sin fuerza (Q2 abierto o motor desconectado), prueba el mando: S1 debe cerrar KM1 y quedar retenido; S0 y S9 deben soltarlo.',
      'Dispara Q2 con su botón de prueba (o ábrelo): KM1 se suelta y se enciende H2.',
      'Con fuerza, verifica el sentido de giro y mide la corriente en las tres fases: deben ser parecidas y bajo la de placa.',
    ],
    errores: [
      'Conectar el auxiliar de retención en paralelo con S0 en vez de S1: el motor no se puede parar.',
      'Usar un auxiliar NC (21-22) para la retención: el contactor vibra o no retiene.',
      'Ajustar el guardamotor a la corriente de arranque o "un poco más por si acaso": deja al motor sin protección de sobrecarga.',
    ],
    fallas: ['no-arranca', 'no-retiene', 'no-para', 'termico', 'zumba'],
  },
  {
    id: 'directa-asimetria', nivel: 2, icon: '⚖️', titulo: 'Partida directa de 5 HP o más', sub: 'Con relé de asimetría y falta de fase',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Motores de 5 HP o más, donde el RIC N°07 exige protección de asimetría (5.6.2.8).',
    mando: [
      [EMERG, PARADA, GM(), NA('asimetria', 'KF1', '11-14', 'Red OK'), par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET()]), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
      FALLA(),
      [NC('asimetria', 'KF1', '11-12', 'Falla red'), LUZ('H3', 'ambar', 'Falta fase')],
    ],
    logica: [
      'Es la partida directa básica con un contacto más en serie: el NA 11-14 del relé de asimetría KF1, que está cerrado solo mientras las tres fases están presentes, en secuencia correcta y equilibradas.',
      'Si falta una fase o el desequilibrio pasa del ajuste, KF1 abre 11-14, se suelta KM1 y su contacto NC 11-12 enciende H3.',
      'Un motor que sigue girando con dos fases se quema en minutos: la corriente sube en las fases que quedan y el guardamotor puede tardar en verlo.',
      'KF1 se alimenta con las tres fases después de Q1 y F1. Ajusta el umbral de desequilibrio (típico 5 a 10 %) y el retardo (1 a 5 s) según el manual del relé.',
    ],
    materiales: [
      ['Q1, F1, F0, Q2, KM1', 'Igual que la partida directa'], ['KF1', 'Relé de control de fases (falta, secuencia y asimetría) 380 V'], ['H3', 'Piloto ámbar 220 V'],
    ],
    pruebas: [
      'Con el motor en marcha, abre un polo del fusible o borne de alimentación de KF1: el motor debe parar y encender H3.',
      'Invierte dos fases a la entrada: con control de secuencia activado, el motor no debe partir.',
    ],
    errores: [
      'Alimentar KF1 antes del automático Q1: si Q1 abre una sola fase (por ejemplo con fusibles), el relé no lo ve.',
      'Dejar el relé de asimetría con el ajuste de fábrica más alto: no protege desbalances moderados que igual calientan el motor.',
    ],
    fallas: ['asimetria', 'zumba', 'calienta', 'no-arranca'],
  },
  {
    id: 'dos-puntos', nivel: 1, icon: '🔀', titulo: 'Mando desde dos lugares', sub: 'Dos botoneras para un mismo motor',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Cintas largas, portones o equipos que se manejan desde el tablero y desde la máquina.',
    mando: [
      [PARADA, NC('pulsador', 'S10', '11-12', 'Parada 2'), GM(), par([NA('pulsador', 'S1', '13-14', 'Partida')], [NA('pulsador', 'S11', '13-14', 'Partida 2')], [RET()]), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
    ],
    logica: [
      'Las paradas van en serie: cualquiera de las dos abre el circuito y detiene el motor.',
      'Las partidas van en paralelo entre sí y con la retención: cualquiera de las dos hace partir el motor.',
      'La regla sirve para tres o más lugares: todas las paradas en serie y todas las partidas en paralelo.',
    ],
    materiales: [['S10, S11', 'Segunda botonera (caja con pulsador rojo NC y verde NA)'], ['Cable de mando', 'Multiconductor o conductores de 1,5 mm² en su canalización (RIC N°07, 5.6.4.6)']],
    pruebas: ['Prueba cada partida y cada parada por separado.', 'Con el motor en marcha desde S1, para con S10, y al revés.'],
    errores: ['Poner las dos paradas en paralelo: para detener el motor habría que pulsar las dos a la vez.', 'Llevar el mando de la botonera remota sin protección ni canalización: si va fuera del tablero necesita protección de cortocircuito (5.6.4.3).'],
    fallas: ['no-para', 'no-arranca'],
  },
  {
    id: 'mono-boya', nivel: 1, icon: '💧', titulo: 'Bomba monofásica con boya', sub: 'Llenado de estanque, selector Manual-0-Automático',
    fuerza: 'dir1', sistema: 'mono', partida: 'directa', aplicacion: 'Bomba de 220 V que llena un estanque elevado o una cisterna.',
    mando: [
      [GM(), par([NA('selector', 'S5', '13-14', 'Manual'), PARADA, par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET()])], [NA('selector', 'S5', '23-24', 'Auto'), NA('boya', 'B1', '1-2', 'Cierra nivel bajo')]), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
      FALLA(),
    ],
    logica: [
      'El selector S5 tiene tres posiciones. En 0 los dos contactos están abiertos y la bomba no puede partir.',
      'En Manual se usa la partida directa con autorretención: S1 parte y S0 para.',
      'En Automático manda la boya B1: su contacto cierra cuando el agua baja y abre cuando el estanque se llena. La bomba parte y para sola.',
      'En automático la bomba vuelve a partir sola al volver la luz si el estanque está bajo. El RIC lo permite cuando el arranque automático no puede causar un accidente (5.6.3.14 b).',
      'La boya maneja solo la bobina del contactor, no la corriente del motor: así dura más y sirve para motores de cualquier potencia.',
    ],
    materiales: [['Q1, F1', 'Automático y diferencial bipolares'], ['Q2', 'Guardamotor (el monofásico se pasa por dos polos en serie, según el fabricante)'], ['KM1', 'Contactor AC-3 bobina 220 V'], ['S5', 'Selector de tres posiciones Manual-0-Auto'], ['B1', 'Interruptor de nivel tipo pera con cable para estanque (llenado)']],
    pruebas: ['En Auto, levanta la boya con la mano: la bomba debe parar. Bájala: debe partir.', 'En 0, ni S1 ni la boya deben hacer partir la bomba.'],
    errores: ['Usar una boya de vaciado (cierra con nivel alto) para llenar: la bomba hace lo contrario.', 'Conectar la boya directo al motor sin contactor en bombas grandes: el contacto se quema.'],
    fallas: ['no-arranca', 'no-para', 'no-bombea', 'arranca-solo'],
  },
  {
    id: 'presostato', nivel: 1, icon: '🧭', titulo: 'Bomba o compresor con presostato', sub: 'Trifásico, selector Manual-0-Automático',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Hidropack, sistemas de presión y compresores de aire.',
    mando: [
      [EMERG, GM(), par([NA('selector', 'S5', '13-14', 'Manual'), PARADA, par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET()])], [NA('selector', 'S5', '23-24', 'Auto'), NC('presion', 'B2', '1-2', 'Abre a P máx.')]), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
      FALLA(),
    ],
    logica: [
      'En Automático el presostato B2 está cerrado mientras la presión está bajo el ajuste de corte. La bomba trabaja hasta llegar a la presión máxima, ahí B2 abre y la bomba para.',
      'Cuando la presión baja hasta el ajuste de partida (corte menos el diferencial), B2 vuelve a cerrar y la bomba parte.',
      'La emergencia S9 queda antes del selector: corta en cualquier modo.',
      'En Manual el presostato no actúa: úsalo solo para pruebas y nunca dejes un compresor en manual sin vigilancia.',
    ],
    materiales: [['B2', 'Presostato con contacto NC (abre con presión alta), con rango y diferencial ajustables'], ['S5', 'Selector Manual-0-Auto'], ['Q1, F1, F0, Q2, KM1, S9', 'Igual que la partida directa']],
    pruebas: ['Abre una llave de consumo: la bomba debe partir a la presión de partida y parar a la de corte.', 'Revisa que no haga más partidas por hora de las que permite el motor (ciclos cortos = estanque sin aire o diferencial muy chico).'],
    errores: ['Diferencial del presostato muy chico: el motor parte y para muchas veces por minuto y se calienta.', 'Conectar el motor directo al presostato sin contactor en un trifásico.'],
    fallas: ['no-para', 'ciclos', 'termico', 'no-arranca'],
  },
  {
    id: 'marcha-seco', nivel: 2, icon: '🏜️', titulo: 'Bomba de pozo con protección de marcha en seco', sub: 'Relé de nivel con electrodos y boya de estanque',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Bomba sumergible o de pozo que llena un estanque. Evita que trabaje sin agua.',
    mando: [
      [BOB('KF2', 'Relé de nivel')],
      [GM(), NA('selector', 'S5', '13-14', 'Auto'), NA('boya', 'B1', '1-2', 'Estanque bajo'), NA('nivel', 'KF2', '15-18', 'Hay agua'), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
      [NC('nivel', 'KF2', '15-16', 'Pozo seco'), LUZ('H3', 'ambar', 'Sin agua')],
    ],
    logica: [
      'El relé de nivel KF2 mide entre electrodos dentro del pozo. Cuando el agua cubre los electrodos, su contacto 15-18 cierra y 15-16 abre.',
      'La bomba solo parte si el estanque pide agua (B1 cerrado) y además hay agua en el pozo (KF2 15-18 cerrado). Son dos condiciones en serie: una función Y.',
      'Si el pozo se vacía, KF2 abre 15-18 y la bomba para antes de trabajar en seco. Con el contacto 15-16 se enciende H3.',
      'El relé usa dos electrodos (alto y bajo) y uno de referencia: no vuelve a partir hasta que el agua sube al electrodo alto. Esa histéresis evita que la bomba parta y pare seguido.',
      'Otra forma de hacerlo es con un flujostato en la descarga: si a los pocos segundos de partir no hay flujo, un temporizador desconecta la bomba.',
    ],
    materiales: [['KF2', 'Relé de nivel por electrodos 220 V con sondas y cable'], ['B1', 'Boya de llenado en el estanque'], ['S5', 'Selector 0-Auto'], ['Q1, F1, F0, Q2, KM1', 'Igual que la partida directa']],
    pruebas: ['Saca los electrodos del agua (o desconéctalos): la bomba debe parar y encender H3.', 'Con el pozo lleno y el estanque bajo, la bomba debe partir sola.'],
    errores: ['Invertir los electrodos alto y bajo: la bomba parte y para muy seguido.', 'Pasar los cables de los electrodos junto a los de fuerza: la inducción puede engañar al relé.'],
    fallas: ['no-arranca', 'no-bombea', 'ciclos'],
  },
  {
    id: 'termostato', nivel: 1, icon: '🌡️', titulo: 'Ventilador o extractor con termostato', sub: 'Arranque por temperatura',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Extracción de salas eléctricas, galpones, cámaras o torres de enfriamiento.',
    mando: [
      [GM(), par([NA('selector', 'S5', '13-14', 'Manual')], [NA('selector', 'S5', '23-24', 'Auto'), NA('temperatura', 'B3', '1-2', 'Cierra T alta')]), BOB('KM1', 'Contactor')],
      MARCHA_LUZ(),
      FALLA(),
    ],
    logica: [
      'En Automático el termostato B3 cierra cuando la temperatura sube del ajuste y abre cuando baja (menos su diferencial). Así el ventilador trabaja solo cuando hace falta.',
      'En Manual el ventilador funciona continuo mientras el selector esté en esa posición: el selector mantiene su posición y no hace falta retención.',
      'Si el ventilador es de un sistema de seguridad (por ejemplo extracción de gases), revisa si debe quedar en el sistema de emergencia (RIC N°08).',
    ],
    materiales: [['B3', 'Termostato de ambiente o de ducto con contacto NA (cierra con calor)'], ['S5', 'Selector Manual-0-Auto'], ['Q1, F1, F0, Q2, KM1', 'Igual que la partida directa']],
    pruebas: ['Baja el ajuste del termostato bajo la temperatura actual: el ventilador debe partir. Súbelo: debe parar.'],
    errores: ['Usar un termostato de calefacción (cierra con frío): funciona al revés.', 'Ubicar el sensor en la corriente de aire del propio ventilador: mide mal.'],
    fallas: ['no-arranca', 'no-para'],
  },
  {
    id: 'aviso-retardo', nivel: 2, icon: '📢', titulo: 'Partida con aviso sonoro y retardo', sub: 'Suena la alarma y después parte el motor',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Cintas transportadoras, molinos o máquinas donde puede haber personas cerca del equipo al partir.',
    mando: [
      [EMERG, PARADA, GM(), par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET('KA1')]), par([BOB('KA1', 'Relé auxiliar')], [BOB('KT1', 'Retardo 5 a 10 s', 'timer')])],
      [NA('timer', 'KT1', '17-18', 'Pasó el tiempo'), BOB('KM1', 'Contactor')],
      [NA('aux', 'KA1', '23-24', 'Pedido'), NC('aux', 'KM1', '21-22', 'Aún parado'), { t: 'sirena', tag: 'H4', txt: 'Aviso' }],
      MARCHA_LUZ(),
    ],
    logica: [
      'S1 no hace partir el motor: activa el relé auxiliar KA1, que se retiene con su 13-14, y el temporizador a la conexión KT1.',
      'Mientras KT1 cuenta, suena la sirena H4 (KA1 cerrado y KM1 todavía abierto). Es el aviso para que nadie esté en la máquina.',
      'Cuando termina el tiempo, el contacto temporizado 17-18 de KT1 cierra y entra KM1. Al cerrar KM1 su NC 21-22 abre y la sirena se calla.',
      'S0, S9 o el disparo de Q2 sueltan KA1; con él caen KT1 y KM1. La próxima partida vuelve a empezar con el aviso.',
    ],
    materiales: [['KA1', 'Relé auxiliar o contactor auxiliar 220 V con 2 NA'], ['KT1', 'Temporizador a la conexión (on-delay) 220 V'], ['H4', 'Sirena o baliza sonora 220 V'], ['Q1, F1, F0, Q2, KM1', 'Igual que la partida directa']],
    pruebas: ['Pulsa S1 y cronometra: la sirena debe sonar el tiempo ajustado y callarse justo cuando parte el motor.', 'Pulsa S0 durante el aviso: debe cortarse todo.'],
    errores: ['Usar un temporizador a la desconexión (off-delay): el motor parte de inmediato.', 'Tomar la sirena de un contacto de KT1: queda sonando con el motor en marcha.'],
    fallas: ['no-arranca', 'timer'],
  },
  {
    id: 'funcionamiento-temporizado', nivel: 2, icon: '⏲️', titulo: 'Funcionamiento por tiempo', sub: 'Parte con un pulso y para solo',
    fuerza: 'dir3', sistema: 'tri', partida: 'directa', aplicacion: 'Extractores, bombas de recirculación o equipos que deben trabajar un tiempo fijo.',
    mando: [
      [PARADA, GM(), NC('timer', 'KT1', '55-56', 'Abre al cumplir'), par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET()]), par([BOB('KM1', 'Contactor')], [BOB('KT1', 'Tiempo de trabajo', 'timer')])],
      MARCHA_LUZ(),
    ],
    logica: [
      'S1 activa KM1, que se retiene, y al mismo tiempo el temporizador KT1, que está en paralelo con la bobina.',
      'El contacto NC temporizado 55-56 de KT1 está en serie con todo el circuito. Cuando se cumple el tiempo abre, suelta KM1 y a KT1 mismo, y el circuito queda listo para otra partida.',
      'S0 permite parar antes de que termine el tiempo.',
    ],
    materiales: [['KT1', 'Temporizador a la conexión con contacto NC temporizado'], ['Q1, F1, F0, Q2, KM1', 'Igual que la partida directa']],
    pruebas: ['Ajusta un tiempo corto para probar, verifica que pare solo y vuelve al tiempo de trabajo.'],
    errores: ['Usar el contacto NA temporizado en vez del NC: el motor no parte.'],
    fallas: ['timer', 'no-para'],
  },
  {
    id: 'inversion', nivel: 2, icon: '🔁', titulo: 'Inversión de giro con doble enclavamiento', sub: 'Dos contactores, derecha e izquierda',
    fuerza: 'inv', sistema: 'tri', partida: 'directa', aplicacion: 'Portones, elevadores de carga, tecles y máquinas que giran en ambos sentidos.',
    mando: [
      [EMERG, PARADA, GM(), par(
        [par([NA('pulsador', 'S1', '13-14', 'Derecha')], [RET('KM1')]), NC('pulsador', 'S2', '21-22', 'Bloq. pulsador'), NC('aux', 'KM2', '21-22', 'Bloq. eléctrico'), BOB('KM1', 'Derecha')],
        [par([NA('pulsador', 'S2', '13-14', 'Izquierda')], [RET('KM2')]), NC('pulsador', 'S1', '21-22', 'Bloq. pulsador'), NC('aux', 'KM1', '21-22', 'Bloq. eléctrico'), BOB('KM2', 'Izquierda')],
      )],
      MARCHA_LUZ('KM1', 'H1', 'Derecha'),
      MARCHA_LUZ('KM2', 'H2', 'Izquierda'),
    ],
    logica: [
      'En fuerza, KM2 alimenta el motor con L1 y L3 cruzadas. Al cambiar dos fases cualquiera se invierte el campo giratorio y el motor gira al revés.',
      'Si KM1 y KM2 cerraran juntos habría un cortocircuito entre L1 y L3. Por eso se usan tres enclavamientos:',
      'Enclavamiento eléctrico: el NC 21-22 de KM2 está en serie con la bobina de KM1, y el de KM1 con la de KM2. Mientras uno esté cerrado, el otro no puede recibir tensión.',
      'Enclavamiento por pulsadores: cada pulsador de partida tiene un NC que abre el circuito del sentido contrario. Al pulsar S2 se suelta KM1 antes de que cierre KM2.',
      'Enclavamiento mecánico: un accesorio entre los dos contactores que impide físicamente que cierren a la vez. Úsalo siempre, aunque esté el eléctrico.',
      'Con carga pesada o mucha inercia, para con S0 y espera a que el motor se detenga antes de invertir: el contramarcha produce corrientes muy altas.',
    ],
    materiales: [['KM1, KM2', 'Dos contactores AC-3 iguales con enclavamiento mecánico y auxiliares NA y NC'], ['S1, S2', 'Pulsadores con bloque NA + NC'], ['H1, H2', 'Pilotos de sentido'], ['Q1, F1, F0, Q2', 'Igual que la partida directa']],
    pruebas: ['Sin fuerza, intenta cerrar los dos contactores a mano: el enclavamiento mecánico debe impedirlo.', 'Pulsa S1 y luego S2 sin parar: debe soltarse KM1 antes de cerrar KM2.', 'Comprueba con fuerza que cada sentido sea el que dice el rótulo.'],
    errores: ['Cruzar dos fases a la entrada de KM2 y además a la salida: los dos sentidos quedan iguales.', 'Olvidar el NC del contactor contrario: un pulso doble produce cortocircuito.'],
    fallas: ['cortocircuito-inversion', 'no-arranca', 'no-retiene'],
  },
  {
    id: 'porton', nivel: 3, icon: '🚪', titulo: 'Inversión con finales de carrera', sub: 'Portón o carro que para solo en cada extremo',
    fuerza: 'inv', sistema: 'tri', partida: 'directa', aplicacion: 'Portones corredizos, carros, compuertas y mesas que se mueven entre dos topes.',
    mando: [
      [EMERG, PARADA, GM(), par(
        [par([NA('pulsador', 'S1', '13-14', 'Abrir')], [RET('KM1')]), NC('final', 'S3', '21-22', 'Fin abierto'), NC('aux', 'KM2', '21-22', 'Bloqueo'), BOB('KM1', 'Abrir')],
        [par([NA('pulsador', 'S2', '13-14', 'Cerrar')], [RET('KM2')]), NC('final', 'S4', '21-22', 'Fin cerrado'), NC('aux', 'KM1', '21-22', 'Bloqueo'), BOB('KM2', 'Cerrar')],
      )],
      MARCHA_LUZ('KM1', 'H1', 'Abriendo'),
      MARCHA_LUZ('KM2', 'H2', 'Cerrando'),
    ],
    logica: [
      'Es la inversión de giro con un final de carrera NC en cada sentido. Cuando el portón llega al extremo, pisa el final, que abre y suelta el contactor de ese sentido.',
      'Con el final pisado, el pulsador de ese mismo sentido no hace nada; solo se puede mover hacia el otro lado.',
      'Para mayor seguridad se agrega un segundo final de "sobrecarrera" o un tope mecánico, por si el primero falla.',
      'Si el portón es de uso público, se agregan una fotocelda y un borde sensible en serie con el sentido de cierre.',
    ],
    materiales: [['S3, S4', 'Finales de carrera con contacto NC, grado IP para intemperie (RIC N°04 anexo 4.1)'], ['KM1, KM2', 'Contactores con enclavamiento mecánico'], ['Q1, F1, F0, Q2', 'Igual que la partida directa']],
    pruebas: ['Pisa cada final a mano con el motor andando en ese sentido: debe parar.', 'Comprueba que cada final corte el sentido que corresponde (si está al revés, el portón no para y choca).'],
    errores: ['Final de carrera conectado en el sentido contrario: el portón llega al tope y sigue empujando.'],
    fallas: ['no-para', 'cortocircuito-inversion'],
  },
  {
    id: 'secuencial', nivel: 2, icon: '⛓️', titulo: 'Dos motores en secuencia', sub: 'M2 solo parte si M1 está funcionando',
    fuerza: 'dos', sistema: 'tri', partida: 'directa', aplicacion: 'Cintas en cadena, bomba de lubricación antes que la máquina, ventilador antes que el quemador.',
    mando: [
      [EMERG, PARADA, GM('Q12'), par(
        [par([NA('pulsador', 'S1', '13-14', 'Partida M1')], [RET('KM1')]), BOB('KM1', 'Motor 1')],
        [NA('aux', 'KM1', '23-24', 'M1 en marcha'), GM('Q22'), NC('pulsador', 'S20', '11-12', 'Parada M2'), par([NA('pulsador', 'S2', '13-14', 'Partida M2')], [RET('KM2')]), BOB('KM2', 'Motor 2')],
      )],
    ],
    logica: [
      'Cada motor tiene sus propias protecciones (automático, diferencial y guardamotor dedicados, RIC N°07 5.4.11) y su contactor.',
      'La rama de KM2 pasa por un contacto NA de KM1: mientras M1 no esté en marcha, S2 no hace nada.',
      'Si M1 para (S0, emergencia o disparo de Q12), se abre KM1 23-24 y también para M2. Así nunca queda la segunda cinta funcionando sin la primera.',
      'S20 detiene solo M2. Al revés de lo que parece, en cintas se parte primero la que descarga (la última) para que el material no se acumule.',
    ],
    materiales: [['Q11, F11, Q12, KM1', 'Protecciones y contactor del motor 1'], ['Q21, F21, Q22, KM2', 'Protecciones y contactor del motor 2'], ['S0, S1, S2, S20, S9', 'Botonera con dos partidas, dos paradas y emergencia']],
    pruebas: ['Con M1 parado, pulsa S2: M2 no debe partir.', 'Con los dos en marcha, dispara Q12: deben parar ambos.'],
    errores: ['Tomar la condición de M1 de un contacto de Q12 en vez de KM1: M2 podría partir con M1 detenido.'],
    fallas: ['no-arranca', 'no-para'],
  },
  {
    id: 'secuencia-tiempo', nivel: 3, icon: '⏱️', titulo: 'Secuencia automática temporizada', sub: 'M2 parte unos segundos después de M1',
    fuerza: 'dos', sistema: 'tri', partida: 'directa', aplicacion: 'Reparte el golpe de corriente de dos motores y ordena la partida de una línea de proceso.',
    mando: [
      [EMERG, PARADA, GM('Q12'), GM('Q22'), par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET('KM1')]), par([BOB('KM1', 'Motor 1')], [BOB('KT1', 'Retardo M2', 'timer')], [NA('timer', 'KT1', '17-18', 'Tiempo'), BOB('KM2', 'Motor 2')])],
    ],
    logica: [
      'Un solo pulsador hace partir la línea: KM1 cierra y se retiene, y KT1 empieza a contar.',
      'Al cumplirse el tiempo, el contacto temporizado 17-18 de KT1 cierra y entra KM2.',
      'Los auxiliares de los dos guardamotores están en serie: si cualquiera dispara, paran los dos motores. Es lo que se busca en cintas en cadena.',
      'Las dos partidas no coinciden, así que la caída de tensión en la partida es la de un solo motor.',
    ],
    materiales: [['KT1', 'Temporizador a la conexión 220 V'], ['Q11 a KM2', 'Protecciones y contactor de cada motor']],
    pruebas: ['Cronometra el retardo entre KM1 y KM2.', 'Dispara Q22 con los dos en marcha: deben parar los dos.'],
    errores: ['Ajustar el retardo más corto que la aceleración de M1: los dos golpes de corriente se suman.'],
    fallas: ['timer', 'no-arranca'],
  },
  {
    id: 'alternancia', nivel: 2, icon: '🔄', titulo: 'Bombas principal y reserva', sub: 'Selector de bomba y boya común',
    fuerza: 'dos', sistema: 'tri', partida: 'directa', aplicacion: 'Agua potable, aguas servidas o presurización donde una bomba debe poder reemplazar a la otra.',
    mando: [
      [NA('boya', 'B1', '1-2', 'Pide agua'), par(
        [NA('selector', 'S5', '13-14', 'Bomba 1'), GM('Q12'), NC('aux', 'KM2', '21-22', 'Bloqueo'), BOB('KM1', 'Bomba 1')],
        [NA('selector', 'S5', '23-24', 'Bomba 2'), GM('Q22'), NC('aux', 'KM1', '21-22', 'Bloqueo'), BOB('KM2', 'Bomba 2')],
      )],
      FALLA('Q12', 'H1', 'Falla B1'),
      FALLA('Q22', 'H2', 'Falla B2'),
    ],
    logica: [
      'La boya B1 (o un presostato) da la orden. El selector S5 elige qué bomba la cumple.',
      'Cada rama tiene el auxiliar de su guardamotor y un NC del otro contactor: nunca funcionan las dos a la vez con este esquema.',
      'Cambia el selector cada semana para repartir las horas de uso. Si una bomba falla (piloto ámbar), pasa a la otra.',
      'Para alternancia automática se usa un relé alternador en lugar del selector: cambia de bomba en cada partida y pasa sola a la de reserva si una no responde.',
    ],
    materiales: [['S5', 'Selector B1-0-B2'], ['B1', 'Boya o presostato'], ['Q11 a KM2', 'Protecciones y contactor de cada bomba'], ['H1, H2', 'Pilotos ámbar de falla']],
    pruebas: ['Con cada posición del selector, simula la demanda con la boya.', 'Dispara un guardamotor: debe encender su piloto y la bomba no debe partir.'],
    errores: ['Dejar siempre la misma bomba: la de reserva se agarrota por falta de uso.'],
    fallas: ['no-arranca', 'no-bombea', 'termico'],
  },
  {
    id: 'estrella-triangulo', nivel: 3, icon: '⭐', titulo: 'Partida estrella-triángulo', sub: 'Tres contactores y temporizador',
    fuerza: 'yd', sistema: 'tri', partida: 'yd', aplicacion: 'Motores sobre el límite de partida directa que parten en vacío o con poca carga. Placa 380/660 V (triángulo en 380 V).',
    mando: [
      [EMERG, PARADA, GM(), NC('termico', 'F2', '95-96', 'Sobrecarga'), NA('asimetria', 'KF1', '11-14', 'Red OK'), par([NA('pulsador', 'S1', '13-14', 'Partida')], [RET()]),
        par([BOB('KM1', 'Línea')], [BOB('KT1', 'Tiempo Y→Δ', 'timer')], [NC('timer', 'KT1', '55-56', 'Abre al cumplir'), NC('aux', 'KM2', '21-22', 'Bloqueo'), BOB('KM3', 'Estrella')], [NA('timer', 'KT1', '67-68', 'Cierra al cumplir'), NC('aux', 'KM3', '21-22', 'Bloqueo'), BOB('KM2', 'Triángulo')])],
      MARCHA_LUZ(),
      [NA('termico', 'F2', '97-98', 'Disparó'), LUZ('H2', 'ambar', 'Sobrecarga')],
    ],
    logica: [
      'Solo sirve para motores con 6 bornes cuya tensión de triángulo es la de la red: en Chile, placa 380/660 V. Un motor 220/380 V en red de 380 V trabaja en estrella y no admite esta partida.',
      'Al pulsar S1 entran KM1 (línea) y KM3 (estrella) y empieza a contar KT1. Cada bobinado recibe 380/√3 = 220 V, así que la corriente y el torque de partida bajan a un tercio de la partida directa.',
      'Cuando el motor llega cerca de su velocidad (3 a 10 s), KT1 abre su NC 55-56 y suelta KM3; luego cierra su NA 67-68 y entra KM2: el motor queda en triángulo con la tensión plena.',
      'KM2 y KM3 tienen enclavamiento eléctrico (y mecánico): si cerraran juntos harían un cortocircuito entre fases.',
      'El relé térmico F2 va en los conductores del triángulo, después de KM1. Por él pasa la corriente de fase del bobinado, In/√3, y así se ajusta (RIC N°07, 5.6.1.3).',
      'Como en estrella el torque es un tercio, el motor no debe partir con plena carga: si no acelera, al pasar a triángulo el golpe de corriente es casi como una partida directa.',
    ],
    materiales: [['KM1, KM2', 'Contactores AC-3 a In/√3 (línea y triángulo)'], ['KM3', 'Contactor AC-3 a In/3 (estrella), con enclavamiento mecánico con KM2'], ['KT1', 'Temporizador estrella-triángulo (con pausa entre contactos) 220 V'], ['F2', 'Relé térmico ajustado a In/√3'], ['Q2', 'Guardamotor (protección magnética dedicada)'], ['KF1', 'Relé de asimetría (obligatorio desde 5 HP)'], ['Q1, F1, F0', 'Automático curva D, diferencial y protección de mando']],
    pruebas: ['Sin fuerza, verifica la secuencia: KM1 + KM3, pausa, KM1 + KM2, y que KM2 y KM3 nunca cierren juntos.', 'Con fuerza, mide la corriente en estrella y en triángulo y el tiempo de aceleración. Ajusta KT1 a lo que el motor demora en llegar a régimen.', 'Comprueba que el sentido de giro no cambie al pasar a triángulo.'],
    errores: ['Conectar el triángulo con el orden de bornes equivocado: al pasar a triángulo el motor frena o da un golpe fuerte.', 'Ajustar el térmico a In cuando está en el triángulo: queda un 73 % alto y no protege.', 'Usar un temporizador común sin pausa entre contactos: KM3 y KM2 se traslapan y hay arco o cortocircuito.'],
    fallas: ['yd', 'termico', 'cortocircuito-inversion', 'dispara-partida'],
  },
];

// ---------- Diagnóstico de fallas ----------
export const FALLAS = [
  {
    id: 'no-arranca', titulo: 'El motor no parte y el contactor no cierra', icon: '⛔',
    causas: ['No llega tensión al mando (F0 abierto o neutro cortado)', 'Guardamotor o térmico disparado', 'Parada o emergencia enclavada o con contacto abierto', 'Selector en 0 o en el modo equivocado', 'Bobina cortada o de otra tensión', 'Condición de automático no cumplida (boya, presostato, relé de nivel, asimetría)'],
    pasos: ['Mide 220 V entre L1 y N a la salida de F0. Si no hay, revisa F0 y el neutro.', 'Revisa Q2 (y F2 si hay térmico): si está disparado, busca la causa antes de rearmar.', 'Con el mando energizado, mide tensión contra neutro contacto por contacto bajando por la rama: donde desaparece la tensión está el contacto abierto.', 'Con todo desenergizado, mide la bobina entre A1 y A2: típicamente decenas a cientos de ohms. Infinito = bobina cortada.', 'Confirma que la bobina sea de 220 V 50 Hz (no 24 V ni 380 V).'],
    ric: 'RIC N°07, 5.6.4 (circuitos de control) y RIC N°17 (mantenimiento).',
  },
  {
    id: 'no-retiene', titulo: 'Parte, pero para al soltar el pulsador', icon: '↩️',
    causas: ['Falta el contacto de retención o está mal conectado', 'Se usó un auxiliar NC en vez de NA', 'Auxiliar desgastado o bloque auxiliar suelto'],
    pasos: ['Verifica que el 13-14 de KM1 esté en paralelo exacto con S1 (mismos dos puntos).', 'Con KM1 cerrado a mano (sin fuerza), mide continuidad del 13-14: debe cerrar.', 'Aprieta o cambia el bloque auxiliar.'],
    ric: 'RIC N°07, 5.6.3.14 (la retención es la que impide el rearranque espontáneo).',
  },
  {
    id: 'no-para', titulo: 'El motor no para con la parada', icon: '🛑',
    causas: ['La retención está en paralelo con la parada en vez de con la partida', 'Contactor con contactos de fuerza soldados', 'Parada con contacto NA conectado por error', 'En automático: boya, presostato o termostato pegado o mal ajustado'],
    pasos: ['Corta F0: si el motor sigue girando, los contactos de fuerza de KM1 están soldados. Abre Q1 y cambia el contactor (o sus contactos).', 'Si el motor para al cortar F0, el problema está en el mando: revisa que S0 sea NC (11-12) y que la retención esté sobre S1.', 'En automático, simula la condición de parada (levanta la boya, sube la presión) y mide el contacto del sensor.'],
    ric: 'RIC N°07, 5.6.3.9 a 5.6.3.12: debe existir un interruptor que desconecte el motor y todos sus conductores activos.',
  },
  {
    id: 'zumba', titulo: 'El motor zumba, no parte o gira lento', icon: '〰️',
    causas: ['Falta una fase (fusible, polo del automático, borne suelto o contacto quemado del contactor)', 'Tensión baja en la partida (cable largo o delgado)', 'Carga trabada o rodamientos dañados', 'Condensador de partida malo (monofásico)'],
    pasos: ['Mide tensión entre fases a la entrada y a la salida de Q1, Q2 y KM1: deben ser iguales (unos 380 V).', 'Con pinza, mide la corriente de las tres fases: una en cero confirma la falta de fase.', 'Desacopla la carga y gira el eje a mano: debe girar suave.', 'En monofásicos, mide el condensador con la calculadora de "Motor monofásico: condensador".'],
    ric: 'RIC N°07, 5.6.2.8: asimetría obligatoria desde 5 HP.',
  },
  {
    id: 'asimetria', titulo: 'Dispara el relé de asimetría', icon: '⚖️',
    causas: ['Falta de fase real aguas arriba', 'Secuencia de fases invertida (tras un trabajo de la distribuidora o un cambio de cables)', 'Desequilibrio de tensión mayor al ajuste', 'Ajuste demasiado sensible'],
    pasos: ['Mide las tres tensiones entre fases y calcula el desequilibrio con la calculadora de "Desbalance de tensión".', 'Si el relé indica secuencia, intercambia dos fases a la entrada del tablero (no en el motor) y verifica el giro.', 'Si la red está bien, ajusta el umbral al valor que recomienda el fabricante del motor.'],
    ric: 'RIC N°07, 5.6.2.8.',
  },
  {
    id: 'termico', titulo: 'Dispara el guardamotor o el térmico en marcha', icon: '🔥',
    causas: ['Sobrecarga mecánica (bomba fuera de curva, cinta sobrecargada, rodamientos)', 'Ajuste menor que la corriente de placa', 'Falta de fase o tensión desequilibrada', 'Temperatura alta en el tablero', 'Partidas muy seguidas'],
    pasos: ['Compara la corriente medida con la de placa. Si es mayor, el problema es la carga o la red, no el térmico.', 'Revisa el ajuste: igual a In (In/√3 en estrella-triángulo) y nunca sobre 1,25 × In.', 'Mide las tres tensiones y corrientes buscando desequilibrio.', 'Cuenta las partidas por hora: si el presostato o la boya hacen ciclos cortos, corrige eso.'],
    ric: 'RIC N°07, 5.6.1.2 y 5.6.1.3.',
  },
  {
    id: 'dispara-partida', titulo: 'Dispara el automático o el guardamotor al partir', icon: '⚡',
    causas: ['Curva del automático muy rápida (B o C en un motor)', 'Magnético del guardamotor bajo para la corriente de partida', 'Cortocircuito en el motor o en el cable', 'En estrella-triángulo: paso a triángulo antes de tiempo o bornes mal conectados'],
    pasos: ['Con todo desenergizado y el motor desconectado, mide aislamiento con megger entre fases y a tierra (ver "Aislamiento del motor").', 'Verifica la curva del automático. Criterio: para motores, D o K; el RIC N°10, 5.1.4.2 nombra como referencia la curva MA para los circuitos con guardamotor.', 'Mide la corriente de partida con pinza en modo máximo (inrush) y compárala con el disparo magnético.'],
    ric: 'RIC N°07, 5.6.2.1 y 5.6.2.2: la protección de cortocircuito debe soportar la partida sin operar.',
  },
  {
    id: 'diferencial', titulo: 'Dispara el diferencial', icon: '🟡',
    causas: ['Falla de aislamiento en el motor o en el cable (humedad, bobinado dañado)', 'Neutro del mando conectado a tierra o mezclado con otro circuito', 'Variador o filtro con fugas a tierra altas'],
    pasos: ['Desconecta el motor y mide aislamiento con megger: bajo 1 MΩ no lo energices.', 'Revisa que el neutro del mando salga del mismo diferencial y no toque la tierra en ningún punto.', 'Con variador, usa el diferencial tipo que pide su fabricante.'],
    ric: 'RIC N°07, 5.6.2.9 y RIC N°05.',
  },
  {
    id: 'calienta', titulo: 'El motor se calienta en operación normal', icon: '🌡️',
    causas: ['Ventilación tapada o ventilador roto', 'Tensión baja o desequilibrada', 'Conexión equivocada (estrella en vez de triángulo o al revés)', 'Sobrecarga sostenida', 'Muchas partidas por hora'],
    pasos: ['Limpia aletas y rejilla del ventilador.', 'Revisa la conexión de la placa contra la tensión de la red (ver "Conexiones y planos de mando").', 'Mide corriente y tensión en las tres fases.'],
    ric: 'RIC N°07, 5.4.1: el motor debe tener ventilación adecuada.',
  },
  {
    id: 'cortocircuito-inversion', titulo: 'Cortocircuito al invertir o al pasar a triángulo', icon: '💥',
    causas: ['Falta el enclavamiento eléctrico o mecánico', 'Contactor lento en abrir (arco que se traslapa)', 'Temporizador estrella-triángulo sin pausa'],
    pasos: ['Revisa que cada bobina tenga en serie el NC del contactor contrario.', 'Instala el enclavamiento mecánico del fabricante.', 'Usa un temporizador estrella-triángulo con pausa (50 a 100 ms) entre los contactos.'],
    ric: 'RIC N°07, 5.6.3.',
  },
  {
    id: 'yd', titulo: 'El estrella-triángulo no pasa a triángulo', icon: '⭐',
    causas: ['KT1 sin ajustar, dañado o sin alimentación', 'NC de KM3 abierto en la rama de KM2', 'Bobina de KM2 cortada'],
    pasos: ['Mira si KT1 enciende su indicador al partir.', 'Mide tensión en la bobina de KM2 al cumplirse el tiempo.', 'Si el motor queda en estrella mucho rato con carga, se calienta: corta y revisa antes de seguir.'],
    ric: 'RIC N°07, 5.6.3.1.',
  },
  {
    id: 'timer', titulo: 'El temporizador no actúa o actúa al revés', icon: '⏱️',
    causas: ['Tipo equivocado: a la conexión (on-delay) vs a la desconexión (off-delay)', 'Contacto NA y NC intercambiados (15-16 es NC, 15-18 es NA)', 'Escala de tiempo mal elegida (s, min, h)'],
    pasos: ['Lee el diagrama impreso en el temporizador y compáralo con el plano.', 'Prueba con un tiempo corto y mide el contacto con el multímetro.'],
    ric: 'Numeración de contactos según IEC 60947 (ver "Conexiones y planos de mando").',
  },
  {
    id: 'no-bombea', titulo: 'La bomba gira pero no entrega agua', icon: '🚱',
    causas: ['Giro invertido (trifásico)', 'Falta de cebado o aire en la succión', 'Válvula de pie o de retención trabada', 'Nivel del pozo bajo la succión'],
    pasos: ['Verifica el sentido de giro con la flecha de la carcasa. Si está al revés, cambia dos fases.', 'Ceba la bomba y revisa fugas en la succión.', 'Agrega protección de marcha en seco (esquema "Bomba de pozo").'],
    ric: 'RIC N°17 (operación y mantenimiento).',
  },
  {
    id: 'ciclos', titulo: 'La bomba parte y para muy seguido', icon: '🔂',
    causas: ['Estanque hidroneumático sin aire o con membrana rota', 'Diferencial del presostato muy chico', 'Electrodos de nivel muy juntos o invertidos', 'Fuga en la red o en la válvula de retención'],
    pasos: ['Revisa la precarga del estanque (10 a 20 % bajo la presión de partida).', 'Aumenta el diferencial del presostato.', 'Separa los electrodos alto y bajo.'],
    ric: 'Las partidas seguidas calientan el motor (RIC N°07, 5.6.1).',
  },
  {
    id: 'arranca-solo', titulo: 'El motor parte solo al volver la luz', icon: '🔌',
    causas: ['Está en automático (boya o presostato): es normal', 'Se usa un selector o interruptor en vez de pulsadores con retención en un equipo manual'],
    pasos: ['Si el arranque espontáneo puede causar un accidente, cambia a pulsadores con autorretención o agrega un relé de falta de tensión.'],
    ric: 'RIC N°07, 5.6.3.14.',
  },
];

// ---------- Corrientes típicas (orientativas) ----------
// Valores habituales de catálogo para motores de 4 polos a 50 Hz. Usa siempre la corriente de placa.
export const TIPICOS_380 = [
  [0.75, 1, 2], [1.1, 1.5, 2.7], [1.5, 2, 3.6], [2.2, 3, 5], [3, 4, 6.6], [4, 5.5, 8.6], [5.5, 7.5, 11.5], [7.5, 10, 15.5],
  [11, 15, 22], [15, 20, 30], [18.5, 25, 37], [22, 30, 44], [30, 40, 60], [37, 50, 72], [45, 60, 85], [55, 75, 105],
];
export const TIPICOS_220_MONO = [[0.37, 0.5, 3.6], [0.55, 0.75, 4.9], [0.75, 1, 6.2], [1.1, 1.5, 8.6], [1.5, 2, 11], [2.2, 3, 15.5]];

// Dimensionamiento de un esquema con criterio RIC N°07
export function dimensionar({ In, sistema = 'tri', partida = 'directa', fs115 = true, hp = null, tipo = 90, metodo = 'B1', temp = 30 }) {
  if (!In || In <= 0) return null;
  const yd = partida === 'yd';
  const et = yd ? M.elementosEstrellaTriangulo({ In }) : null;
  const Iterm = yd ? et.termico : In;
  const s = C.protectorSobrecarga({ In: Iterm, fs115 });
  const Icond = In * 1.25;
  const Iaut = D.PROTECCIONES.find((x) => x >= Icond - 1e-9) ?? null;
  const n = sistema === 'tri' ? 3 : 2;
  const porI = C.seccionPorCorriente({ I: Icond, tipo, metodo, temp, nConductores: n, lista: C.SECCIONES_MM2 });
  const Smin = hp != null && hp > 3 ? 2.5 : 1.5;
  const S = porI ? Math.max(porI.S, Smin) : null;
  return {
    In, Iterm, ajusteMax: s.Imax, factor: s.factor,
    rango: M.rangoTermico(Iterm),
    contactor: M.contactorAC3(yd ? et.linea : In),
    contactorEstrella: yd ? M.contactorAC3(et.estrella) : null,
    Icond, Iaut, S, Spe: S ? C.seccionProteccion(S) : null,
    asimetria: sistema === 'tri' && hp != null && hp >= 5,
    dedicadas: In >= 3,
  };
}

export const esquema = (id) => ESQUEMAS.find((e) => e.id === id);
export const falla = (id) => FALLAS.find((f) => f.id === id);
