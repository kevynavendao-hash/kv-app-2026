// Tablas de la pantalla Redes industriales: la comparación de protocolos, qué red usar para cada necesidad, el
// diagnóstico por síntoma y las fuentes de cada dato. Las fichas que las muestran están en redes.js.

// ---------- Fuentes ----------
// Documentos donde se comprobó cada dato. url solo cuando es el documento mismo o la página que lo publica.
export const FUENTES = {
  modbusSerie: { nombre: 'Modbus sobre línea serie, guía V1.02 (Modbus Organization)', url: 'https://modbus.org/modbus-specifications' },
  modbusApp: { nombre: 'Protocolo de aplicación Modbus V1.1b3 y Modbus TCP (Modbus Organization)', url: 'https://modbus.org/modbus-specifications' },
  pbDiseno: { nombre: 'PROFIBUS, guía de diseño 8.012 V1.29 (PI)', url: 'https://se.profibus.com/fileadmin/media/downloadsection/installation_guide/PROFIBUS_Design_Guideline_8012_V129_Sep20.pdf' },
  pbMontaje: { nombre: 'PROFIBUS, guía de montaje 8.022 V1.47 (PI)', url: 'https://se.profibus.com/fileadmin/media/downloadsection/installation_guide/PROFIBUS_Assembling_8022_V147_Sep20.pdf' },
  pbConector: { nombre: 'Conector PROFIBUS, manual de Siemens', url: 'https://cache.industry.siemens.com/dl/files/857/109793857/att_1055387/v1/profibus_connector_manual_en-US_en-US.pdf' },
  pnMontaje: { nombre: 'PROFINET, guía de montaje 8.072 V2.12 (PI)', url: 'https://se.profibus.com/fileadmin/media/downloadsection/installation_guide/PROFINET_Assembling_8072_V212_Sept22.pdf' },
  pnCables: { nombre: 'PROFINET, guía de cableado 2.252 V5.3 (PI)', url: 'https://se.profibus.com/fileadmin/media/downloadsection/installation_guide/PN-Cabling-Guide_2252_V53_May23.pdf' },
  pnTipos: { nombre: 'Tipos de cable PROFINET A, B y C (PI Norteamérica)', url: 'https://us.profinet.com/copper-fiber-profinet-cables-network/' },
  pnManual: { nombre: 'Descripción del sistema PROFINET, manual de Siemens, 03/2012' },
  pbHMI: { nombre: 'Simatic OP/TP/PC integrado en Profibus, grupo EDCAI, IES Palau Ausit, 2005' },
  rfc: { nombre: 'RFC 1918 (rangos privados) y RFC 3927 (169.254.x.x)', url: 'https://www.rfc-editor.org/rfc/rfc1918' },
  puertos: { nombre: 'Registro de puertos de IANA', url: 'https://www.iana.org/assignments/service-names-port-numbers' },
  serie: { nombre: 'Guía de RS-232, RS-422 y RS-485 (Analog Devices)', url: 'https://www.analog.com/en/technical-articles/guide-to-selecting-and-using-rs232-rs422-and-rs485-serial-data-standards.html' },
  odva: { nombre: 'EtherNet/IP y DeviceNet, guías de ODVA' },
  asi: { nombre: 'AS-Interface, datos de AS-International para ASi-3 y ASi-5' },
  iolink: { nombre: 'IO-Link, descripción del sistema (IO-Link Community)', url: 'https://io-link.com/fileadmin/user_upload/Downloads/About_IO-Link/IO-Link_System_Description_eng_2018.pdf' },
  hart: { nombre: 'Protocolo HART (FieldComm Group)' },
  can: { nombre: 'CANopen, datos de CAN in Automation (CiA)', url: 'https://can-cia.org/can-knowledge/canopen-lower-layers' },
  ff: { nombre: 'Bus de campo H1 a 31,25 kbit/s, notas de medición de Fluke' },
  mqtt: { nombre: 'MQTT 3.1.1 (OASIS) y OPC UA (OPC Foundation)' },
  rgr02: { nombre: 'Instrucción técnica RGR N°02/2024 (SEC), instalaciones fotovoltaicas' },
  ric09: { nombre: 'RIC N°09, sistemas de autogeneración' },
  ric07: { nombre: 'RIC N°07, instalaciones de equipos' },
};

// ---------- Comparación ----------
export const CAMPOS = [['medio', 'Cable'], ['velocidad', 'Velocidad'], ['largo', 'Largo por tramo'], ['equipos', 'Equipos'], ['topologia', 'Conexión'], ['energia', 'Energía por el mismo cable'], ['identidad', 'Cómo se identifica'], ['uso', 'Dónde se usa']];
export const PROTOCOLOS = [
  { id: 'profinet', nombre: 'PROFINET', medio: 'Ethernet industrial, 4 hilos con pantalla, o fibra', velocidad: '100 Mbit/s', largo: '100 m en cobre', equipos: 'Los que admita el PLC', topologia: 'Estrella, línea, árbol o anillo', energia: 'No', identidad: 'Nombre del dispositivo, y la IP que le da el PLC', uso: 'PLC Siemens y otros con E/S, variadores, robots y pantallas', ficha: 'profinet' },
  { id: 'ethernetip', nombre: 'EtherNet/IP', medio: 'Ethernet, 2 o 4 pares, o fibra', velocidad: '100 Mbit/s o más', largo: '100 m en cobre', equipos: 'Los que admita el PLC', topologia: 'Estrella, línea o anillo (DLR)', energia: 'No', identidad: 'Dirección IP', uso: 'PLC Allen-Bradley, Omron y otros con E/S y variadores', ficha: 'topologias' },
  { id: 'modbustcp', nombre: 'Modbus TCP', medio: 'Ethernet, o fibra', velocidad: 'La de la red Ethernet', largo: '100 m en cobre', equipos: 'Los que admita el cliente', topologia: 'Estrella o árbol', energia: 'No', identidad: 'Dirección IP, puerto 502 y unidad', uso: 'SCADA, medidores, variadores e inversores de cualquier marca', ficha: 'modbus-tcp' },
  { id: 'modbusrtu', nombre: 'Modbus RTU', medio: 'RS-485: par trenzado con pantalla y común', velocidad: '9,6 a 115 kbit/s', largo: '1.000 m a 9,6 kbit/s', equipos: '32 por tramo, direcciones 1 a 247', topologia: 'Cadena, con terminador en las dos puntas', energia: 'No', identidad: 'Dirección de esclavo', uso: 'Medidores de energía, variadores, inversores y controladores', ficha: 'rs485' },
  { id: 'profibusdp', nombre: 'PROFIBUS DP', medio: 'Cable violeta de 2 hilos con pantalla', velocidad: '9,6 kbit/s a 12 Mbit/s', largo: '1.200 m a 100 m, según la velocidad', equipos: '32 por segmento, direcciones 0 a 125', topologia: 'Cadena, con terminador en las dos puntas', energia: 'No', identidad: 'Dirección en interruptores', uso: 'Plantas existentes con PLC Siemens y E/S remota', ficha: 'profibus' },
  { id: 'pa', nombre: 'PROFIBUS PA y Foundation Fieldbus', medio: 'Par trenzado con pantalla', velocidad: '31,25 kbit/s', largo: '1.900 m, sumando las ramas', equipos: 'Hasta 32', topologia: 'Tronco con ramas', energia: 'Sí', identidad: 'Dirección', uso: 'Transmisores y válvulas de proceso, también en zonas con riesgo de explosión', ficha: 'campo' },
  { id: 'asi', nombre: 'AS-i', medio: 'Cable plano amarillo de 2 hilos', velocidad: 'Ciclo de 5 ms con 31 equipos y 10 ms con 62', largo: '100 m, o 200 m con terminador', equipos: '62 en ASi-3 y 96 en ASi-5', topologia: 'Libre: línea, árbol o ramas', energia: 'Sí', identidad: 'Dirección que se graba en el módulo', uso: 'Botones, sensores, pilotos y válvulas de encendido y apagado', ficha: 'campo' },
  { id: 'iolink', nombre: 'IO-Link', medio: 'Cable de sensor común, de 3 a 5 hilos', velocidad: '4,8, 38,4 o 230,4 kbit/s', largo: '20 m', equipos: 'Uno por puerto del maestro', topologia: 'Punto a punto', energia: 'Sí', identidad: 'El puerto donde se conecta', uso: 'Sensores y actuadores con ajustes y diagnóstico', ficha: 'campo' },
  { id: 'hart', nombre: 'HART', medio: 'Los 2 hilos del lazo de 4-20 mA', velocidad: '1.200 bit/s', largo: 'El del lazo', equipos: 'Uno por lazo, o varios en paralelo', topologia: 'Punto a punto o multipunto', energia: 'Sí, por el lazo', identidad: 'Dirección y tag del transmisor', uso: 'Configurar y diagnosticar transmisores 4-20 mA', ficha: 'campo' },
  { id: 'devicenet', nombre: 'DeviceNet', medio: 'Cable de 4 hilos con pantalla: 2 de datos y 2 de 24 V', velocidad: '125, 250 o 500 kbit/s', largo: '500, 250 o 100 m con cable grueso', equipos: 'Hasta 64', topologia: 'Tronco con derivaciones de 6 m como máximo', energia: 'Sí, 24 V', identidad: 'Número de nodo', uso: 'Plantas existentes con PLC Allen-Bradley', ficha: 'campo' },
  { id: 'canopen', nombre: 'CANopen', medio: 'Par trenzado y común', velocidad: '125 kbit/s a 1 Mbit/s', largo: '500 m a 125 kbit/s y 100 m a 500 kbit/s', equipos: 'Direcciones 1 a 127', topologia: 'Cadena, con 120 Ω en las dos puntas', energia: 'No', identidad: 'Número de nodo', uso: 'Variadores, servos, máquinas móviles y grúas', ficha: 'campo' },
  { id: 'mqtt', nombre: 'MQTT', medio: 'Cualquier red IP: cable, WiFi o celular', velocidad: 'La de la conexión', largo: 'Sin límite, va por la red', equipos: 'Los que admita el broker', topologia: 'Todos conectados a un broker', energia: 'No', identidad: 'Tema y nombre de cliente', uso: 'Mandar datos a la nube, paneles y celulares', ficha: 'nube' },
  { id: 'opcua', nombre: 'OPC UA', medio: 'Ethernet', velocidad: 'La de la red Ethernet', largo: '100 m en cobre', equipos: 'Los que admita el servidor', topologia: 'Cliente y servidor', energia: 'No', identidad: 'IP, puerto 4840 y usuario', uso: 'Unir PLC de distintas marcas con SCADA y sistemas de gestión', ficha: 'nube' },
];
export const protocoloPorId = (id) => PROTOCOLOS.find((p) => p.id === id);

// Qué red usar según lo que hay que resolver. Son criterios de la app, no una exigencia
export const NECESIDADES = [
  { id: 'medidores', txt: 'Leer medidores, variadores o inversores de varias marcas', usa: ['modbusrtu', 'modbustcp'], por: 'Casi todas las marcas traen Modbus. RTU si están repartidos a lo largo del tablero o de la planta, y TCP si ya hay red Ethernet.' },
  { id: 'maquina', txt: 'Una máquina nueva con PLC, variadores y E/S', usa: ['profinet', 'ethernetip'], por: 'Elige la que trae tu PLC: PROFINET en Siemens y EtherNet/IP en Allen-Bradley. El cable y los switches son parecidos.' },
  { id: 'existente', txt: 'Ampliar una planta que ya tiene cable violeta', usa: ['profibusdp'], por: 'Sigue con PROFIBUS si quedan direcciones, largo y repuestos. Para pasar por partes a PROFINET existen pasarelas entre las dos redes.' },
  { id: 'botones', txt: 'Muchos botones, sensores y pilotos repartidos', usa: ['asi', 'iolink'], por: 'AS-i ahorra cable porque un solo par lleva datos y energía. IO-Link conviene cuando además quieres ajustar el sensor o ver su diagnóstico.' },
  { id: 'transmisor', txt: 'Configurar un transmisor de 4-20 mA sin desmontarlo', usa: ['hart'], por: 'Usa los mismos dos hilos del lazo. Necesitas un comunicador o módem HART y al menos 250 Ω en el lazo.' },
  { id: 'explosivo', txt: 'Transmisores en una zona con riesgo de explosión', usa: ['pa', 'hart'], por: 'Las dos existen en versión de seguridad intrínseca. El cableado y las barreras los define el proyecto según el RIC N°12.' },
  { id: 'nube', txt: 'Ver los datos en el celular o en la nube', usa: ['mqtt', 'opcua'], por: 'MQTT para enviar datos por internet a un panel. OPC UA para unir PLC y SCADA dentro de la planta con usuario y cifrado.' },
  { id: 'lejos', txt: 'Llegar a más de 100 m con Ethernet', usa: ['profinet', 'modbustcp'], por: 'Pon un switch cada 100 m como máximo, o pasa a fibra. Entre edificios conviene la fibra, porque no conduce y evita problemas por diferencia de tierras y sobretensiones.' },
];

// ---------- Diagnóstico ----------
export const SINTOMAS = [['nadie', 'No comunica ningún equipo'], ['uno', 'Falta un solo equipo'], ['ratos', 'Se cae a ratos'], ['datos', 'Comunica, pero el dato está mal']];
const DATOS_ES = ['El orden de los módulos en el proyecto es el mismo que en terreno.', 'Las direcciones de entrada y salida del programa son las que asignó el proyecto.', 'El canal está configurado para la señal real: 4-20 mA, 0-10 V o termorresistencia.'];
const DATOS_MODBUS = ['Registro corrido en uno: prueba con uno más y uno menos.', 'Valores de 32 bits: cambia el orden de las dos palabras.', 'Escala y unidad del manual: décimas, centésimas, W o kW.', 'Función correcta: 03 lee registros de retención y 04 registros de entrada.'];
export const DIAGNOSTICO = [
  { id: 'ethernet', nombre: 'Ethernet y Modbus TCP', ficha: 'ip',
    nadie: ['Mira las luces del switch. Sin luz de enlace, el problema es energía, cable o puerto.', 'Compara la IP y la máscara del notebook con las del equipo.', 'Haz ping a cada IP. Si responde uno y los otros no, revisa máscara y direcciones repetidas.', 'Si el ping responde y el programa no, revisa el puerto (502 en Modbus TCP) y el cortafuegos del notebook.'],
    uno: ['Mira su luz de enlace y prueba con otro cable y en otro puerto del switch.', 'Confirma su IP en la pantalla del equipo o con el software del fabricante.', 'Apaga ese equipo y haz ping a su IP. Si algo responde, la dirección está repetida.', 'En Modbus TCP, prueba con la unidad 255, con la 1 y con la dirección del esclavo si hay una pasarela.'],
    ratos: ['Busca una IP repetida: dos equipos con la misma se pisan y se pierden por turnos.', 'Revisa si alguien unió dos switches con un segundo cable, sin redundancia configurada.', 'Mira el recorrido: cable junto a la salida de un variador, aplastado o doblado en una cadena móvil.', 'En un switch administrable, mira los errores del puerto y deja la velocidad en automático en los dos lados.'],
    datos: DATOS_MODBUS },
  { id: 'profinet', nombre: 'PROFINET', ficha: 'profinet',
    nadie: ['Luz de enlace en el PLC y en el switch.', 'El PLC está en RUN y su proyecto es el de esta máquina.', 'Busca los equipos accesibles con el software. Si aparecen, el cable está bien.', 'Compara el nombre de cada equipo con el del proyecto, letra por letra.'],
    uno: ['Energía de 24 V y luz de enlace del equipo.', 'Nombre: sin nombre, o con el de otra máquina, el PLC no lo toma.', 'Modelo, módulos y archivo GSD iguales a los del proyecto.', 'Si está en línea, revisa que el equipo anterior tenga energía, porque el switch va dentro.'],
    ratos: ['Mira los errores de cada puerto en la página web del PLC o del switch.', 'Vuelve a armar el conector del puerto que acumula errores.', 'Busca un nombre o una IP repetidos.', 'Aleja el cable de la salida del variador y revisa la pantalla en las dos puntas.', 'Si el tiempo de actualización es muy corto para esa red, auméntalo.'],
    datos: DATOS_ES },
  { id: 'profibus', nombre: 'PROFIBUS DP', ficha: 'profibus',
    nadie: ['El maestro está en RUN y con 24 V.', 'Terminadores en ON solo en los dos extremos, y esos dos equipos con energía.', 'Desconecta la mitad de la red. Si la otra mitad vuelve, la falla está en la que sacaste. Repite hasta encontrarla.', 'Largo del segmento dentro del máximo para la velocidad del proyecto.'],
    uno: ['24 V y luz de falla del esclavo.', 'Dirección de sus interruptores igual a la del proyecto. Muchos la leen solo al encender.', 'Conector: rojo en B, verde en A, pantalla apretada y terminador en OFF si está en el medio.', 'Modelo y archivo GSD iguales a los del proyecto.'],
    ratos: ['Un terminador sin energía, porque se apagó el equipo del extremo.', 'Dos equipos con la misma dirección.', 'Pantalla suelta, o cable pegado a los de fuerza.', 'Prueba a menor velocidad, por ejemplo 187,5 kbit/s. Si se arregla, revisa largo, conectores y terminadores.'],
    datos: DATOS_ES },
  { id: 'rs485', nombre: 'RS-485 y Modbus RTU', ficha: 'rs485',
    nadie: ['Velocidad, paridad y bits de parada iguales en el maestro y en todos los esclavos.', 'Cruza los dos hilos en el maestro: A y B no se nombran igual en todas las marcas.', 'Con todo apagado, mide entre A y B: cerca de 60 Ω con los dos terminadores de 120 Ω.', 'Deja solo el maestro y un esclavo con un cable corto, y agrega equipos de a uno.'],
    uno: ['Dirección del esclavo correcta y sin repetir.', 'Cruza los hilos solo en ese equipo.', 'Revisa que tenga Modbus habilitado en ese puerto.', 'Prueba con un registro que el manual muestre como ejemplo.'],
    ratos: ['Conexión en estrella o ramales largos: pásala a cadena.', 'Terminadores solo en las dos puntas, ni uno más ni uno menos.', 'Conecta el común entre los equipos y la pantalla a tierra en un solo extremo.', 'Sube el tiempo de espera y baja el ritmo de las consultas.', 'Aleja el cable de la salida de los variadores.'],
    datos: DATOS_MODBUS },
  { id: 'asi', nombre: 'AS-i', ficha: 'campo',
    nadie: ['Fuente AS-i encendida. La red clásica usa una fuente propia, no una común de 24 V.', 'Un cortocircuito en el cable amarillo apaga toda la red: desconecta por tramos hasta encontrarlo.', 'Largo total dentro del máximo, sumando las ramas.'],
    uno: ['Dirección: los módulos nuevos vienen en 0 y hay que grabarles una libre.', 'Las puntas del módulo tienen que perforar bien el cable plano.', 'El perfil del módulo es el mismo del proyecto.'],
    ratos: ['Largo de más, o un módulo con las puntas flojas.', 'Cable amarillo junto a los cables de un motor con variador.', 'Fuente AS-i chica para el consumo de todos los módulos.'],
    datos: ['Los bits de cada módulo están en el orden que indica su hoja de datos.', 'En redes de 62 direcciones, la A y la B del mismo número son equipos distintos.'] },
  { id: 'can', nombre: 'CANopen y DeviceNet', ficha: 'campo',
    nadie: ['Con todo apagado, mide entre CAN_H y CAN_L: cerca de 60 Ω con los dos terminadores de 120 Ω.', 'Velocidad igual en todos. Uno distinto puede botar la red completa.', 'En DeviceNet, revisa la fuente de 24 V del bus.'],
    uno: ['Número de nodo correcto y sin repetir.', 'Velocidad del equipo en sus interruptores o parámetros.', 'Archivo EDS del modelo exacto.'],
    ratos: ['Largo del tronco dentro del máximo para la velocidad.', 'En DeviceNet, derivaciones de 6 m como máximo.', 'Terminadores solo en las dos puntas del tronco.', 'Cable lejos de la salida de los variadores.'],
    datos: ['El mapa de datos del equipo es el mismo que espera el maestro.', 'El orden de los bytes y la escala son los del manual.'] },
];
export const diagnosticoPorId = (id) => DIAGNOSTICO.find((d) => d.id === id);

// Lista de revisión para recibir o revisar una red, por tema
export const REVISION = [
  ['Conectividad', ['Todas las luces de enlace encendidas', 'Terminadores solo donde corresponde y con energía', 'Conectores firmes y pantalla conectada como pide cada red', 'Cables de datos separados de los de fuerza']],
  ['Direccionamiento', ['Listado con IP, máscara, nombre o número de cada equipo', 'Ninguna dirección repetida', 'Un rango aparte para notebooks y equipos con IP automática']],
  ['Configuración', ['Proyecto igual a lo instalado: modelos, módulos y versión', 'Velocidad y paridad iguales en toda la red serie', 'Respaldo del proyecto guardado fuera del PLC']],
  ['Diagnóstico', ['Sin luces de falla en ningún equipo', 'Contadores de errores de los puertos sin aumentar', 'Alarma en la pantalla cuando se pierde un equipo']],
  ['Rendimiento', ['Tiempo de actualización acorde al proceso', 'Cámaras y archivos grandes fuera de la red de control', 'Consultas Modbus agrupadas, no de a un registro']],
  ['Seguridad', ['Claves de fábrica cambiadas', 'Red de planta separada de la oficina', 'Acceso remoto solo por VPN', 'Puertos sin uso deshabilitados']],
];
