// Manual de usuario dentro de la app (#/ayuda). Funciona sin internet: todo el texto está en este archivo.
// Cada sección tiene:
//  - rutas: pantallas (#/<ruta>) cuyo botón ? abre esta sección.
//  - inicio: sección del inicio que explica; la lista de pantallas de esa sección se arma sola con
//    los títulos de la app, así lo nuevo aparece en el manual sin tocar este archivo.
//  - html: el texto, en lenguaje simple.
//  - resumen: la sección solo resume otras (Qué hay de nuevo); en la búsqueda queda después de ellas.

const pasos = (xs) => `<ol class="man-pasos">${xs.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const lista = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const ir = (ruta, txt) => `<a class="man-ir" href="#/${ruta}">${txt} ›</a>`;
const ver = (id, txt) => `<a href="#/ayuda?s=${id}">${txt}</a>`;
const tip = (t) => `<p class="man-tip">💡 ${t}</p>`;

export const GRUPOS_MANUAL = [
  { titulo: 'Para empezar', ids: ['primeros-pasos', 'novedades', 'ajustes', 'respaldo', 'suscripcion'] },
  { titulo: 'Paso a paso', ids: ['flujo-obra', 'pdf'] },
  { titulo: 'Proyectar', ids: ['paso-a-paso', 'instalacion', 'plano', 'instalacion-fv', 'arbol-tableros', 'memoria'] },
  { titulo: 'Calcular y consultar', ids: ['calculadoras', 'selectividad', 'sev', 'paso-contacto', 'grupo-electrogeno', 'iluminacion-emergencia', 'v2g', 'it-medico', 'calidad', 'ric14', 'circuitos', 'practica', 'historial', 'motores', 'automatizacion', 'redes', 'normativa'] },
  { titulo: 'En terreno y ante la SEC', ids: ['terreno', 'esquemas', 'zonas', 'seguridad', 'informes', 'iviv', 'tramites'] },
  { titulo: 'Mi negocio', ids: ['negocio', 'cotizaciones', 'bodega', 'compras', 'cobros', 'clientes', 'partidas'] },
  { titulo: 'Ayuda', ids: ['problemas'] },
];

export const MANUAL = [
  {
    id: 'primeros-pasos', icon: '🏠', titulo: 'Primeros pasos', rutas: [''],
    html: `<p>Calculadoras RIC reúne lo que necesitas para proyectar, calcular, verificar y cobrar instalaciones de consumo según los pliegos RIC de la SEC. <b>Funciona sin internet</b>: todo se calcula y se guarda en tu teléfono.</p>
    <h3>Las pestañas de abajo</h3>
    ${lista([
      '<b>🏠 Inicio:</b> el buscador, cuatro accesos rápidos (Nueva instalación, Nueva cotización, Informe de verificación y Preguntar al RIC), los avisos, tus favoritos y lo que usaste hace poco.',
      '<b>🧮 Calcular:</b> Proyectar, todas las calculadoras, Motores y transformadores y Automatización. Arriba hay filtros de un toque (Conductores, Protecciones, Tierra, Solar, Motores…) y un campo para filtrar por nombre. La app recuerda el último filtro que elegiste.',
      '<b>🔧 Terreno:</b> fallas domiciliarias, informes de verificación, IVIV, mantenimiento, termografía y seguridad eléctrica (zonas, trabajo seguro, permisos y arco).',
      '<b>📚 Norma:</b> Preguntas RIC, biblioteca, tablas rápidas (grado IP, colores, AWG y tuberías), trámites SEC y Aprender.',
      '<b>💼 Negocio:</b> cotizaciones, ¿Cuánto cobrar?, clientes, cobros, facturas de compra y bodega.',
      'Al abrir una pantalla la barra de abajo se esconde para darle todo el espacio; la flecha ‹ (o el botón atrás de Android) vuelve a la pestaña desde donde la abriste.',
    ])}
    <h3>Inicio</h3>
    ${lista([
      '<b>Buscador de arriba:</b> escribe lo que necesitas y, mientras escribes, aparecen las calculadoras y pantallas, acciones como <b>Nueva cotización</b> o <b>Nuevo cliente</b>, tus clientes (por nombre, RUT, comuna o teléfono) y tus cotizaciones (por número o cliente). No importan las tildes ni un error de tipeo, y entiende palabras de terreno como «voltaje» o «breaker». Enter abre el primer resultado. Si escribes una pregunta, por ejemplo "¿a qué altura va el tablero?", la primera opción busca en los pliegos.',
      '<b>⭐ Favoritos:</b> en cualquier calculadora o pantalla toca la <b>☆</b> de arriba y queda en Inicio; tócala de nuevo para quitarla. La app parte con Caída de tensión, Sección de conductor, Protecciones y Puesta a tierra.',
      '<b>🕘 Usados hace poco:</b> las últimas cinco pantallas que abriste (sin repetir las favoritas) y, al final, el Historial de cálculos.',
      '<b>⚠️ Avisos:</b> aparecen solo cuando hay algo pendiente: materiales con stock bajo en Bodega o tareas de mantenimiento vencidas o que vencen en 15 días.',
    ])}
    <h3>La barra de arriba</h3>
    ${lista([
      '<b>‹ Volver:</b> regresa a la pantalla anterior (el botón atrás de Android hace lo mismo).',
      '<b>☆ Favorito:</b> agrega la pantalla donde estás a los favoritos de Inicio (se pone amarilla). Tócala otra vez para quitarla.',
      '<b>? Ayuda:</b> abre este manual en la parte que explica la pantalla donde estás.',
      `<b>⚙ Ajustes:</b> tus datos, la apariencia, la bodega, el respaldo y la suscripción. Ver ${ver('ajustes', 'Ajustes')}.`,
    ])}
    <h3>Antes de usar un resultado</h3>
    <p>Los resultados, diagramas, planos y PDF son <b>referenciales</b>: compruébalos siempre con el pliego vigente. La app no reemplaza el proyecto firmado por un instalador autorizado.</p>
    ${tip('Si es tu primera vez, completa primero <b>Mis datos</b> en Ajustes: tu nombre, RUT, licencia SEC y logo salen solos en cotizaciones e informes.')}`,
  },
  {
    id: 'novedades', icon: '✨', titulo: 'Qué hay de nuevo (versión 1.74.0)', resumen: true,
    html: `<p>Lo que se agregó desde la versión 1.35. Toca cada enlace para ver cómo se usa.</p>
    <h3>Versión 1.74.0: repartidor opcional en el tablero</h3>
    ${lista([
      `<b>Agrega un repartidor cuando quieras:</b> en <b>Armado del tablero</b> (${ver('instalacion', 'Nueva instalación')}, ${ver('paso-a-paso', 'Proyecto paso a paso')}, ${ver('memoria', 'Memoria de cálculo')} y ${ver('arbol-tableros', 'Árbol de tableros')}) busca <b>Repartidor</b> y elige <b>Sí, ponerlo</b>. Es bipolar en monofásico (fase y neutro) y tetrapolar en trifásico (tres fases y neutro), y de él sale un cable a cada diferencial.`,
      '<b>En automático sigue igual:</b> la app lo pone sola cuando un peine no alcanza. De una termomagnética a más de un diferencial, el RIC N°02 (6.2.4.1) exige barra de distribución o conexiones prefabricadas; cualquiera de las dos sirve.',
      '<b>Se suma a todo:</b> cuenta en los módulos del gabinete y en la reserva, sale en el dibujo y en los PDF, y va a los materiales de la cotización con su corriente y sus salidas por polo.',
    ])}
    <h3>Versión 1.73.0: el modo práctica se ve funcionar</h3>
    ${lista([
      `<b>Escenas nuevas en el ${ver('practica', 'Modo práctica')}:</b> la casa, la planta de agua y la mina se ven desde arriba, como el valle, y crecen con cada nivel que terminas. Lo que falta sale en línea punteada.`,
      '<b>La corriente y las señales se mueven:</b> al probar un cableado ves por dónde pasa la corriente y hacia dónde, y la señal de 4 a 20 mA viaja del transmisor al controlador y de ahí a la válvula.',
      '<b>El error se nota en el dibujo:</b> un estanque rebalsa, una correa parte sola, un empalme estalla o alguien queda a oscuras, según lo que hiciste. Abajo sigue la explicación con su regla.',
      '<b>Las curvas se dibujan en vivo</b> en los niveles de sintonía, de baterías y de la central de agua.',
    ])}
    <h3>Versión 1.72.0: redes industriales, práctica de generación y textos del RIC</h3>
    ${lista([
      `<b>${ver('normativa', 'Preguntas RIC')}, corregida:</b> faltaban líneas en puntos de los pliegos RIC y RPTD, las RGR y la ITG RIC N°9.1 que citan otro pliego. El 7.1.6 del RIC N°04, sobre canalizaciones de comunicación junto a las eléctricas, se leía al revés. Ahora salen completos. Si copiaste un texto de ahí, vuelve a revisarlo.`,
      `<b>12 fichas de ${ver('redes', 'Redes industriales')}</b> en 🧮 Calcular › Automatización: topologías, direcciones IP, cables y conectores, PROFINET, PROFIBUS DP, RS-485 y Modbus, redes de sensores, datos a la nube, comparación, diagnóstico y casos de terreno. Traen dibujos, datos clave, fallas típicas y lo que pide el RIC.`,
      '<b>Siete herramientas:</b> toca un cable del dibujo y mira quién queda sin comunicación, revisa si dos equipos se ven por su IP, separa los datos de la fuerza, cuenta los segmentos de PROFIBUS, arma un mensaje Modbus, compara dos protocolos o busca una falla por el síntoma.',
      '<b>Láminas para compartir:</b> cada ficha y cada caso se guarda como una sola imagen, con sus dibujos y sus datos.',
      `<b>Ruta de generación eléctrica</b> en el ${ver('practica', 'Modo práctica')}: 10 niveles en un valle nevado, con el respaldo de un hospital, los paneles y las baterías de una escuela y una central chica de agua. Las reglas salen del RIC y de las instrucciones RGR N°02, N°04 y N°06.`,
      '<b>Modo práctica, corregido en las cuatro rutas:</b> si un punto no se alcanza a revisar porque falló otro, ya no aparece como bueno.',
    ])}
    <h3>Versión 1.71.0: práctica de minería e instrumentos según ISA</h3>
    ${lista([
      `<b>Ruta de minería</b> en el ${ver('practica', 'Modo práctica')}: 10 niveles en una mina chica de cobre, desde la subestación móvil hasta el primer día de producción. Las reglas salen de la sección 13 del RIC N°11 y de los pliegos que la completan.`,
      `<b>Señal de 4 a 20 mA, corregida</b> en ${ver('automatizacion', 'Automatización')}: en S7-200, LOGO! y Arduino los 4 mA ya son el 20 % de las cuentas, y antes la tabla partía en 0. Si escalaste un equipo con esos valores, revísalo.`,
      '<b>Símbolos y letras de instrumentos</b> según ANSI/ISA-5.1-2024. El círculo dentro de un cuadrado es una función del PLC o del DCS. El rombo dentro de un cuadrado es el sistema de seguridad (SIS), y en planos antiguos era el PLC.',
      '<b>Diagrama de lazo:</b> qué tiene que llevar, según ISA-5.4-1991, y una etapa nueva en la ruta de instrumentación para completarlo.',
    ])}
    <h3>Versión 1.70.0: modo práctica</h3>
    ${lista([
      `<b>${ver('practica', 'Modo práctica')}</b> en 📚 Norma › Aprender: dos rutas de 10 niveles, vivienda e instrumentación, para montar, cablear, ajustar y medir sobre un dibujo, sin riesgo.`,
      '<b>Cada error muestra qué pasa</b> y qué regla lo evita, con el pliego y el punto del RIC cuando existe. Lo que el RIC no fija lleva la etiqueta <b>Criterio</b>, como casi toda la ruta de instrumentación.',
      `<b>Estrellas, pistas y avance guardado:</b> la casa y la planta de agua se completan nivel a nivel. El avance también entra en el ${ver('respaldo', 'respaldo')}.`,
    ])}
    <h3>Versión 1.69.0: esquemas de conexión</h3>
    ${lista([
      `<b>18 ${ver('esquemas', 'Esquemas de conexión')}</b> en Terreno, borne por borne: interruptores 9/12, 9/15 y 9/24, sensor de movimiento, fotocelda, enchufes, transmisores de 2, 3 y 4 hilos al PLC, generador con transferencia manual y automática, cargador de auto eléctrico y cámaras con PoE.`,
      `<b>Medir con el dibujo a la vista:</b> cómo conectar el instrumento para el aislamiento, la puesta a tierra con el 62 %, el bucle de falla y el diferencial. También sale en <b>¿Cómo se mide?</b> de los ${ver('informes', 'informes')}.`,
      '<b>Cada esquema</b> trae los pasos, las pruebas antes de entregar y lo que pide el RIC con su punto. El dibujo se guarda o se comparte como imagen.',
    ])}
    <h3>Versión 1.68.0: conexión de transmisores de temperatura</h3>
    ${lista([
      `<b>Bornes según la marca</b> en ${ver('automatizacion', 'Automatización')}: elige el transmisor y el sensor (termocupla, mV o PT100 de 2, 3 y 4 hilos) y la app dibuja la conexión completa, con la fuente y la entrada del PLC. Trae cinco modelos de Novus, Endress+Hauser, WIKA y PR electronics, contrastados con sus hojas de datos.`,
      '<b>En terreno:</b> los pasos para conectarlo, qué significa cada falla del lazo y los colores de los cables de PT100 y termocupla.',
      '<b>RIC:</b> el reglamento no trata esta conexión. La ficha lo dice y reúne los puntos de la instalación que sí se aplican.',
    ])}
    <h3>Versión 1.67.0: los casos que faltaban del RIC</h3>
    <p>La auditoría de la 1.66.0 dejó una lista de instalaciones que la app no trataba. Ahora están, con cada cita contrastada con el texto de los pliegos.</p>
    ${lista([
      `<b>Todos los recintos del RIC N°11 tienen ficha</b> en ${ver('zonas', 'Zonas de seguridad')}. Se agregan grúas, ascensores y escaleras mecánicas, centros de datos, construcciones prefabricadas y flotantes, cercos eléctricos, faenas mineras, teatros y cines, letreros publicitarios, recintos deportivos e instalaciones inteligentes.`,
      '<b>Ascensores:</b> la ficha calcula la corriente del alimentador con el factor de demanda de la tabla 11.1 (RIC N°11, 8.6.1).',
      '<b>Cercos eléctricos:</b> la ficha revisa la distancia a una línea aérea (tabla 11.2), la altura del cerco cerca de ella y la cantidad de letreros.',
      `<b>Alimentador de un grupo de motores:</b> corriente, sección y protección del cable que alimenta varios motores, con su régimen, partida y enclavamientos (RIC N°07, 5.5.5 a 5.5.7). Ver ${ver('motores', 'Motores y transformadores')}.`,
      `<b>${ver('v2g', 'Vehículos que inyectan a la red (V2G)')}:</b> equipos, ajustes de la protección RI, plazo y trámite (RIC N°15, sección 17).`,
      `<b>${ver('it-medico', 'Sistema IT médico')}:</b> transformadores de aislación, vigilantes, circuitos y equipotencial de pabellones y cuidados intensivos (RIC N°11, 3.8.3).`,
      '<b>Buscador del inicio:</b> escribe el recinto, por ejemplo «ascensor», «data center» o «food truck», y aparece su ficha.',
    ])}
    <h3>Versión 1.66.0: auditoría completa de cálculos y reglamento</h3>
    <p>Se recalculó cada calculadora por separado y se contrastó cada cita con el texto de los pliegos RIC, las instrucciones RGR y los decretos. Si un proyecto guardado ahora da otro resultado, la razón está en esta lista.</p>
    <p><b>Protecciones, conductores y canalizaciones</b></p>
    ${lista([
      `<b>Diferenciales:</b> en la ${ver('memoria', 'Memoria de cálculo')}, «Automático» pone 30 mA a todos los circuitos, también a los trifásicos, que antes quedaban sin diferencial. Uno sin diferencial o con más de 30 mA queda ❌ con el punto que lo exige. Cada diferencial indica su tipo, A o B (RIC N°05, 7.8.3), y la memoria conserva los de ${ver('instalacion', 'Nueva instalación')}: en colegios, uno por circuito de enchufes (RIC N°11, 4.3.5).`,
      '<b>Corte por falla a tierra:</b> 0,4 s o menos en alimentadores y circuitos con 220 V a tierra (RIC N°05, 8.7.6.2 y tabla 5.1). Antes se aceptaban 5 s en los alimentadores, que es una regla de la IEC y no del RIC. La falla se calcula con la vuelta por la tierra de protección.',
      '<b>Alimentador desde el medidor:</b> el tubo admite el doble de la sección instalada y es de 32 mm o más (RIC N°01, 7.15), y la protección del empalme corta 1,2 veces el cortocircuito (8.2).',
      '<b>Neutro trifásico:</b> 50 % mayor que la fase si hay luces LED, computadores o variadores sin filtros de armónicos (RIC N°04, 5.3; RIC N°03, 6.4.3). Lo eliges en Nueva instalación y en la memoria.',
      '<b>Ambientes explosivos:</b> los conductores llevan un 15 % menos de corriente (RIC N°12, 11.1.5 y 12.3.3).',
      '<b>Ferias, carros de comida, eventos y faenas:</b> el alimentador en cordón H07RN-F se elige con la tabla 4.5 del RIC N°04. Antes se usaba la columna de 90 °C de la tabla 4.4 y salía más delgado: revisa los que hayas proyectado.',
      '<b>Escalerillas y canastillos:</b> avisa si eliges H07V o H07Z1, porque piden conductores con chaqueta y 1000 V (RIC N°04, 7.11.2 y 7.12.3).',
      '<b>Factor de potencia:</b> el 0,93 viene de la norma técnica de distribución y no del RIC, y un banco pasado se muestra como capacitivo.',
    ])}
    <p><b>Fotovoltaico y baterías</b></p>
    ${lista([
      `<b>Máximo 1.000 V en corriente continua</b> (RGR N°02, 5.7; ITG RIC N°9.1, 5.3): ${ver('instalacion-fv', 'Nueva instalación FV')} ya no arma strings que lo pasen en frío. Antes solo miraba el inversor, y el ejemplo de comercio daba 1.022 V.`,
      '<b>Sistemas aislados:</b> fusibles siempre en el positivo y el negativo de cada string (ITG RIC N°9.1, 9.6 y 14.3), largo máximo de los cables del banco de baterías y una lista de montaje y rotulación.',
      '<b>Cable de corriente continua:</b> el tramo de la caja al inversor se elige con la corriente de todos los strings, y su capacidad baja con la temperatura del lugar (RGR N°02, 11.23).',
      '<b>Lo que faltaba pedir:</b> requisitos del tablero donde se conecta (19.4 y 19.5), monitor de corriente residual (14.2) y, en baterías, su conexión, montaje y rotulación (RGR N°06).',
    ])}
    <p><b>Trámites</b></p>
    ${lista([
      `<b>TE4:</b> ${ver('tramites', 'Preparar TE1 a TE4')} dice qué clase de instalador puede declarar, pide el check list de autoevaluación y los instrumentos calibrados, y explica qué hacer si los paneles superan el empalme (RGR N°01/2024).`,
      '<b>Net billing:</b> casos, plazos y vigencias del DS N°57/2019. Antes seguía el DS N°71/2014, que está derogado.',
      '<b>Alumbrado público:</b> clases de los DS N°2/2014 y N°51/2015, contaminación lumínica según el DS N°1/2022 del Ministerio del Medio Ambiente y memoria del TE2 según la resolución SEC 43.184/2026.',
      '<b>TE1 con la NCh 4/2003:</b> pide la carta de la Dirección de Obras si el permiso de edificación es anterior al 12-07-2018 (oficio SEC 120076/2022).',
    ])}
    <p><b>Terreno, seguridad y equipos</b></p>
    ${lista([
      `<b>Tierra antes de tocar:</b> las fases se ponen a tierra siempre antes de tocarlas (RIC N°17, 6.3.2.4). La app lo pedía solo si el circuito podía energizarse por otra vía. Ver ${ver('seguridad', 'Seguridad eléctrica')}.`,
      '<b>Mediciones:</b> aislación por tramos de 100 m como máximo (RIC N°05, 8.2.2) y bucle de falla contra la tabla 19.2.1 del RIC N°19, o menos de 80 Ω en TT.',
      `<b>Zonas de seguridad:</b> se corrigieron y completaron colegios, recintos de salud, lugares públicos (portones), ambientes explosivos e islas de combustible. Ver ${ver('zonas', 'Zonas de seguridad')}.`,
      '<b>Cargadores de vehículos:</b> eliges si es vivienda, edificio, privado o recarga pública, y cambian los modos, conectores y grados IP (RIC N°15). Se agregan los electroterminales (14.4).',
      '<b>Equipos:</b> correcciones en motores (IE4 de 6 polos y aislación desde 1 kV), protecciones del transformador, barras de tierra en paralelo, DPS, grupo electrógeno en paralelo, baterías de emergencia, iluminación industrial y banco de condensadores.',
      `<b>${ver('partidas', '¿Cuánto cobrar?')}:</b> cargador, empalme, puesta a tierra, diferenciales y transferencia con los materiales que pide el RIC.`,
    ])}
    <p>Después de actualizar, vuelve a calcular los proyectos que aún no declaras, sobre todo sistemas fotovoltaicos, ferias y faenas, y memorias con circuitos trifásicos.</p>
    <h3>Versión 1.65.0: circuitos RLC mixtos</h3>
    ${lista([
      `<b>Impedancia y circuitos RLC</b> ahora tiene <b>Mixto (armar)</b>: combina resistencias, bobinas y condensadores en serie y en paralelo en el mismo circuito, por ejemplo un motor con su condensador en paralelo. Ver ${ver('circuitos', 'Circuitos y leyes')}.`,
      '<b>Edita el circuito tocando el esquema:</b> agrega un elemento al lado de otro, cambia su tipo o valor, quítalo o usa <b>Mover</b> para cambiarlo de lugar.',
      'El resultado muestra el paso a paso con números complejos y la tensión, corriente (con su ángulo) y potencia de cada elemento.',
    ])}
    <h3>Corregido en la versión 1.64.1</h3>
    ${lista([
      '<b>Guardar PDF de la memoria de cálculo:</b> con varios tableros (por ejemplo el del taller) el PDF pesaba más de 60 MB por el diagrama unilineal y el teléfono no lo alcanzaba a guardar ni compartir («No se pudo guardar el PDF»). Ahora el diagrama va comprimido y el PDF del ejemplo queda en unos 2 MB.',
    ])}
    <h3>Versión 1.64.0: pestañas abajo</h3>
    ${lista([
      `<b>Cinco pestañas fijas abajo:</b> Inicio, Calcular, Terreno, Norma y Negocio, como en las apps del teléfono. Ver ${ver('primeros-pasos', 'Primeros pasos')}.`,
      '<b>Inicio nuevo:</b> accesos rápidos a Nueva instalación, Nueva cotización, Informe de verificación y Preguntar al RIC, avisos de bodega y mantenimiento, tus favoritos y lo que usaste hace poco.',
      '<b>Favoritos:</b> toca la ☆ de arriba en cualquier calculadora o pantalla para tenerla en Inicio.',
      '<b>Calcular con filtros:</b> un toque en Conductores, Protecciones, Tierra, Solar, Motores… muestra solo ese grupo, y puedes filtrar escribiendo.',
      '<b>Tablas rápidas</b> (grado IP, colores, AWG y tuberías) pasan a la pestaña Norma. El Historial de cálculos está al final de Inicio.',
    ])}
    <h3>Versión 1.63.0: buscador general</h3>
    ${lista([
      `<b>Busca cualquier cosa desde el inicio:</b> escribe «caída de tensión» y aparece la calculadora; «nueva cotización» la crea al tocarla; el nombre, RUT o teléfono de un cliente abre su ficha, y el número de una cotización la abre. Ver ${ver('primeros-pasos', 'Primeros pasos')}.`,
      '<b>Sin tildes y con errores:</b> «caida de tenison», «cortosircuito» o «selectibidad» igual encuentran la calculadora, y entiende sinónimos como voltaje, breaker, presupuesto o jabalina.',
      '<b>Preguntas al RIC:</b> siempre está la opción de buscar lo escrito en los pliegos. Si escribes una pregunta, va primero.',
    ])}
    <h3>Versión 1.62.0: suministros provisorios</h3>
    ${lista([
      `<b>Food truck, ferias, eventos y faenas:</b> en ${ver('instalacion', 'Nueva instalación')} el tipo de consumidor trae cuatro instalaciones provisorias: carro de comida, stand o puesto de feria o fonda, evento masivo o circo, y faena de construcción. Las tres primeras se arman con el RIC N°11 sección 17 y la faena con la sección 16. Hay un ejemplo de food truck.`,
      '<b>Protecciones:</b> en ferias, eventos y carros los automáticos salen de 2 polos (fase y neutro), porque todas las termomagnéticas cortan los polos activos y el neutro (RIC N°11, 17.4.2.4). Diferenciales de 30 mA tipo A o B según la componente continua (17.4.2.5) y, a la intemperie, de 10 mA en los circuitos de enchufes y de equipos portátiles, uno por circuito (5.6.1).',
      '<b>Lo que pide el RIC:</b> un recuadro con el tablero metálico a prueba de lluvia y su parada de emergencia, la tierra de protección de 20 Ω o menos (17.4.2.3), cable multiconductor (17.3.2), cajas IP45 (17.4.5.8), tubería según el código del anexo 4.12, distancias al gas (RIC N°04, 5.47) y cómo declarar el TE1 provisorio. Lo que viene de otra sección va como analogía y la lectura de la app como criterio.',
      `<b>Cotizaciones:</b> nuevo tipo de trabajo «Suministro provisorio» y dos plantillas de materiales, una para food truck, stand o feria y otra para faena de construcción. Ver ${ver('cotizaciones', 'Cotizaciones')}.`,
    ])}
    <h3>Versión 1.61.1: tuberías en ferias y carros de comida</h3>
    ${lista([
      `<b>¿EMT o galvanizada?</b> La ficha de ferias y carros de comida en ${ver('zonas', 'Zonas de seguridad')} explica que el RIC no pide ninguna por nombre, sino un código mínimo impreso en la tubería. Para tubería metálica rígida a la vista es 432211542010, y en el exterior en ambientes húmedos o mojados con agentes químicos activos, o en zonas costeras, 432211544010 (RIC N°04, anexo 4.12). El 9.º dígito es la corrosión: 2 es protección media (placa electrozincada) y 4 es alta (galvanizado en caliente o acero inoxidable) (anexo 4.11).`,
      '<b>Tubería metálica:</b> el circuito completo en el mismo tubo, conectada a tierra pero sin usarla como conductor de protección, con salida para la condensación y soportes a 1,5 m como máximo (RIC N°04, 7.16.2 y 7.16.4.4). Como criterio de la app: galvanizada afuera del carro, EMT con uniones de compresión estancas adentro y flexible metálica estanca en la conexión a equipos que vibran.',
    ])}
    <h3>Nuevo en la versión 1.61.0: diagramas con las medidas del RIC</h3>
    ${lista([
      `<b>Zanja dibujada:</b> en ${ver('calculadoras', 'Ducto y llenado')} (ducto enterrado) y en la partida de zanja de ¿Cuánto cobrar?, el corte con la profundidad de 0,45 m u 0,80 m, el mortero coloreado, la cinta y la arena, el cruce con agua, gas o alcantarillado y las distancias entre cámaras (RIC N°04, 7.9).`,
      '<b>Corte del ducto:</b> los conductores dibujados dentro del tubo con su porcentaje de ocupación.',
      '<b>TN-S y TT:</b> en Diferencial y tierra, el esquema con la unión N–PE, las bajadas independientes, el diferencial aguas abajo y el camino que sigue la corriente de falla (RIC N°05, 6.4 y 6.5).',
      '<b>Electrodos de tierra en corte:</b> camarilla, profundidad, largo de las barras y separación. Corregido: la separación mínima entre barras es el doble de su largo (RIC N°06, 8.3.2); antes se aceptaba una vez el largo.',
      `<b>Empalmes:</b> en ${ver('normativa', 'Empalmes por distribuidora')}, el semicírculo de 15 m desde la puerta de acceso y las alturas de 0,80 a 2,10 m de las cajas en recintos y armarios (RIC N°01).`,
      `<b>Distancias de aproximación:</b> en ${ver('seguridad', 'Seguridad eléctrica')}, los límites limitado y restringido dibujados alrededor de la parte energizada (NFPA 70E, 130.4).`,
    ])}
    <h3>Versión 1.60.1: correcciones de la revisión completa</h3>
    ${lista([
      `<b>Ferias y carros de comida:</b> la ficha de ${ver('zonas', 'Zonas de seguridad')} agrega lo que exige el RIC N°11 en la sección 17: tierra de protección medida de 20 Ω como máximo (17.4.2.3), desconexión de fases y neutro (17.4.1.7), termomagnéticas que cortan polos activos y tierra de servicio (17.4.2.4), diferencial tipo A o tipo B de 30 mA (17.4.2.5) y de 10 mA para aparatos portátiles a la intemperie (5.6.1), y cajas IP45 para toda unión de cables, no solo a la intemperie (17.4.5.8). Faenas provisionales agrega el corte omnipolar por sector (16.4.3.7).`,
      '<b>Elegir el diferencial en ferias:</b> la ficha de ferias trae un selector. Indicas qué alimenta el circuito, si está a la intemperie, su protección y si tiene componente continua, y la app dice cuántos mA y qué tipo pide el RIC N°11 (17.3.1, 17.4.2.5 y 5.6.1). Al elegir 30 o 10 mA, te dice si cumple y para qué casos es ideal. Los aparatos portátiles a la intemperie van con 10 mA o tensión extra baja.',
      '<b>Cargadores de vehículos:</b> en modos 1, 2 y 4 el RIC N°15 pide un diferencial «al menos tipo A» (12.5.2, 12.5.3 y 12.5.6): la app ya no dice solo «tipo A».',
      '<b>Citas:</b> centros y enchufes de vivienda son el RIC N°10, 5.2.2 (antes decía 5.2.3, que es el de baños). IP44 e IP54 del 5.2.4 se marcan como analogía fuera de viviendas. El ejemplo del local comercial considera 250 W por enchufe (RIC N°10, 5.1.4.6); antes usaba 150 W.',
      '<b>Enchufes de 250 W:</b> si un circuito de enchufes usa menos de 250 W por enchufe, la memoria y Nueva instalación muestran «Revisar». El RIC N°10, 5.1.4.6 considera 250 W por enchufe, y permite usar otra potencia solo si se conoce la carga que se conectará.',
      '<b>Pantallas:</b> los accesos de Catástrofe ya no se salen de la pantalla, las tablas caben en teléfonos de 360 px y el PDF de la cotización dice «3 salidas a tableros» en vez de «0 circuitos» en el tablero general.',
    ])}
    <h3>Versión 1.60.0: zonas de seguridad</h3>
    ${lista([
      `<b>Zonas de seguridad para cada tipo de instalación:</b> baños y duchas, cocina y gas, colegios, locales húmedos y mojados, piscinas, fuentes, tableros y salas eléctricas, subestaciones, ambientes explosivos, islas de combustible, construcciones agrícolas, recintos asistenciales, ferias y carros de comida, faenas provisionales, muelles, lugares públicos, carga de vehículos eléctricos, alcance de la mano y líneas aéreas. Cada ficha dice dónde está cada zona y qué se permite, con el punto del RIC. Ver ${ver('zonas', 'Zonas de seguridad')}.`,
      '<b>¿En qué zona queda este punto?:</b> con la distancia y la altura, la app dice el volumen del baño, la zona de la piscina o fuente, la zona alrededor de una tapa o venteo de combustible, o si una parte queda al alcance de la mano, y lo marca en un esquema.',
    ])}
    <h3>Versión 1.59.1: locales y oficinas se diseñan por lux</h3>
    ${lista([
      `<b>Sin «mín. 0» en locales:</b> fuera de vivienda el RIC no fija una cantidad de centros, sino el nivel de iluminación del anexo 10.1 (RIC N°10, 5.3). En ${ver('instalacion', 'Nueva instalación')} cada recinto muestra cuántos lux pide (sala de ventas 300, bodega 100, baño 200, oficina 500…) y cuántos da con tus luminarias, con «Revisar» si queda corto y qué cambiar.`,
      '<b>Centros en blanco:</b> en locales y oficinas se estiman por el método de los lúmenes en vez de quedar en 0, para que el circuito de iluminación no se pierda.',
      '<b>Enchufes del local comercial completo:</b> 1 enchufe triple por cada 15 m² o fracción de la superficie total del local, con un mínimo de 3 (RIC N°10, 5.3). La fila «Local completo» lo verifica, y los recintos sin mínimo propio dicen «sin mínimo» o «suman al local» en vez de «mín. 0».',
    ])}
    <h3>Versión 1.59.0: diferenciales compartidos en el Árbol de tableros</h3>
    ${lista([
      `<b>Junto con…:</b> en el Árbol de tableros, el campo Diferencial de un circuito ofrece los diferenciales del mismo tablero que tienen espacio (máximo 3 circuitos). Al elegir uno, el circuito queda bajo ese diferencial con su propio largo, sección y caída. Ver ${ver('arbol-tableros', 'Árbol de tableros')}.`,
      '<b>▲ Subir y ▼ Bajar:</b> ordena los circuitos y subtableros de cada tablero.',
      '<b>Termomagnética antes del diferencial:</b> un automático propio delante del diferencial cuenta como la protección de aguas arriba del RIC N°02, 6.2.6. Se dibuja en el unilineal y en el armado, y va en los materiales.',
      '<b>Unilineal sin «…»:</b> las protecciones que no escribiste muestran la corriente sugerida con «(sug.)», y la general, el poder de corte mínimo de su barra.',
      `<b>Tableros fotovoltaicos armados:</b> en la instalación FV se dibujan la caja de conexión CC (fusibles gPV en + y − de cada string, DPS tipo 2 y seccionador bajo carga), el tablero FV de CA (general y diferencial tipo A o B) y, en los aislados, el tablero CC del banco de baterías. Cada uno con su revisión de la RGR N°02 o la ITG RIC N°9.1 y el RIC N°02, y sus materiales. Ver ${ver('instalacion-fv', 'Nueva instalación FV')}.`,
      '<b>La cotización fotovoltaica lleva los dibujos:</b> el diagrama unilineal y el armado de cada tablero van en el PDF, y los equipos de los tableros, uno por uno, en los materiales.',
    ])}
    <h3>Versión 1.58.0: tablero y unilineal en las cotizaciones</h3>
    ${lista([
      `<b>Armado del tablero en Nueva instalación:</b> bajo el diagrama unilineal aparece el tablero armado, con los mismos circuitos, diferenciales y fases. Con <b>🧾 Cotizar este tablero</b> haces una cotización solo del tablero. Ver ${ver('instalacion', 'Nueva instalación')}.`,
      '<b>El unilineal va en el PDF de la cotización:</b> junto al dibujo del tablero armado, al cotizar desde Nueva instalación (<b>💰 Cotizar esta instalación</b> o <b>🧾 Cotizar este tablero</b>), desde el Proyecto paso a paso o desde el Árbol de tableros, y con <b>🗄️ Agregar el tablero del proyecto</b>. Cada dibujo se puede quitar de la cotización.',
      '<b>Sin repetir equipos:</b> al cotizar la instalación, el gabinete y las protecciones salen del armado, con peines, luces piloto, regleta y cableado interno.',
    ])}
    <h3>Versión 1.57.0: armado del tablero</h3>
    ${lista([
      `<b>El tablero dibujado como se arma:</b> en el paso 6 del ${ver('paso-a-paso', 'Proyecto paso a paso')}, en la ${ver('memoria', 'Memoria de cálculo')} y en el ${ver('arbol-tableros', 'Árbol de tableros')} aparece <b>Armado del tablero</b>: la vista frontal con la general, los diferenciales, los automáticos, las luces piloto y los instrumentos en riel DIN, sacados de los circuitos y protecciones que ya calculaste (con marca y modelo si los elegiste).`,
      '<b>Cables con los colores del RIC N°04 (5.32):</b> fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco y protección verde o verde/amarillo, con la sección del cableado interno según la tabla 4.4 (RIC N°02, 6.2.2). Alimentación por arriba de cada protección (6.3.2), barra de tierra unida al gabinete y la puerta (6.1.15) y el neutro de cada diferencial por su propio borne.',
      '<b>Conexiones como pide el RIC N°02 (6.2.4):</b> cable solo entre termomagnética y diferencial; lo demás con peine, que une equipos seguidos del mismo riel y con los mismos polos, o con repartidor (barra de distribución con tapa, 6.2.3) cuando un peine no alcanza. La app elige entre poner cada diferencial con sus automáticos o los diferenciales juntos en un peine, lo que evite el repartidor.',
      '<b>Espacio según el RIC N°02:</b> elige el gabinete más chico que deja el 25 % de reserva (6.1.16.3) en cada sección, y desde 8 circuitos agrega regleta de salida (6.2.12) y bandejas (6.1.16.1). Con servicios distintos y 4 o más circuitos en alguno, los separa en secciones con su general (6.6.3). Revisa la altura de montaje entre 0,45 y 2,0 m (6.1.22) y da las medidas aproximadas del gabinete.',
      '<b>Luces piloto (6.2.14 y 6.2.15):</b> en cada fase, desde la entrada del alimentador, con su protección de 10 A y el poder de corte de la Ik del tablero.',
      '<b>Fases equilibradas:</b> en tableros trifásicos reparte los grupos monofásicos entre las fases y muestra la carga de cada una.',
      '<b>Ajuste a mano:</b> módulos por riel, cantidad de rieles, automáticos de 1 o 2 polos, color de la fase en monofásico, cómo van los diferenciales y las secciones por servicio; toca un equipo para moverlo dentro de su sección, pasarlo a otro riel o cambiarle la fase, o la general de una sección para elegir su corriente.',
      `<b>En los PDF:</b> el dibujo va en la memoria (sección Armado de los tableros) y en la cotización. Con <b>🧾 Cotizar este tablero</b> se crea una cotización con el dibujo y todos sus equipos como materiales; en una cotización abierta, <b>🗄️ Agregar el tablero del proyecto</b> hace lo mismo. Ver ${ver('cotizaciones', 'Cotizaciones')}.`,
    ])}
    <h3>Nuevo en la versión 1.56.0: paso y contacto más exigente</h3>
    ${lista([
      `<b>Corriente por la malla con Sf y Df:</b> escribe la falla fase-tierra de la distribuidora, el factor de división Sf y la X/R (o el Df): la app calcula IG = Df · Sf · 3I0 (IEEE 80, ec. 63, 64 y 79). En blanco quedan en 1, del lado seguro. Ver ${ver('paso-contacto', 'Tensiones de paso y contacto')}.`,
      '<b>Revisa el criterio:</b> la app avisa cuando usas 70 kg (y muestra cuánto baja la tolerable con 50 kg), que la gravilla solo cuenta si se mantiene (y la tolerable sin ella), cuando la corriente no tiene factor de división y cuando el terreno tiene capas muy distintas, para contrastar el diseño en un programa multicapa.',
      '<b>Qué hacer para que cumpla, en orden:</b> primero confirmar IG y ts con la distribuidora (con cuánta corriente o tiempo cumpliría), después fijar el criterio (50 o 70 kg, gravilla) y recién ahí la retícula o las barras en el perímetro, con su resultado para 50 kg.',
      'Sin capa superficial, la tolerable usa la ρ del suelo de la superficie (capa 1 del SEV) y no la ρ equivalente.',
      `En la ${ver('memoria', 'memoria de cálculo')} y su PDF: Sf, X/R y Df en la puesta a tierra, IG con sus factores y la nota de criterio.`,
    ])}
    <h3>Nuevo en la versión 1.55.0: tableros según el RIC N°02</h3>
    ${lista([
      `<b>Diferenciales que cumplen el 6.2.6:</b> todo diferencial queda protegido por una termomagnética: su In debe ser igual o mayor que la de la protección de arriba, o la suma de los automáticos que dependen de él no debe pasar su In. La app propone el diferencial más chico que cumple y marca con ❌ (y en rojo en el unilineal) el que no cumple, en ${ver('instalacion', 'Nueva instalación')}, ${ver('memoria', 'Memoria de cálculo')}, ${ver('paso-a-paso', 'Proyecto paso a paso')} y ${ver('arbol-tableros', 'Árbol de tableros')}.`,
      `<b>Diferenciales en la memoria:</b> cada circuito elige su diferencial (automático, 30 mA, 300 mA o sin diferencial), su grupo y su In. Los monofásicos llevan 30 mA de forma automática, de a 3 circuitos como máximo (RIC N°10, 5.1.3.7). Ver ${ver('memoria', 'Memoria de cálculo')}.`,
      `<b>Revisión del RIC N°02 por tablero:</b> lista de lo que cumple, lo que no cumple y lo que el tablero debe llevar, con el punto del pliego. Incluye 25 circuitos por general, general omnipolar, general por servicio, luces piloto con 10 A, instrumentos desde 100 A, regletas y bandejas desde 8 circuitos, reserva de 25 %, barras de la tabla 2.3, pruebas del anexo 2.3, placa, y tablero general con más de un tablero de distribución o a más de 30 m. Ver ${ver('arbol-tableros', 'Árbol de tableros')}.`,
      `<b>Unilineal más completo:</b> los circuitos que comparten diferencial cuelgan de él con su peine (6.2.4), y cada tablero lleva sus luces piloto con protección de 10 A, los instrumentos V y A desde 100 A y el diferencial general de 300 mA del 6.6.4 cuando corresponde.`,
      `<b>PDF de la memoria:</b> trae la sección «Tableros eléctricos (RIC N°02)», con los diferenciales de cada tablero y su revisión, y el diagrama unilineal. Ver ${ver('pdf', 'Informes y PDF')}.`,
    ])}
    <h3>Corregido en la versión 1.54.4</h3>
    ${lista([
      `<b>Ayuda al día:</b> ${ver('memoria', 'Memoria de cálculo')}, ${ver('paso-a-paso', 'Proyecto paso a paso')}, ${ver('arbol-tableros', 'Árbol de tableros')} y ${ver('pdf', 'Informes y PDF')} ahora explican el factor de potencia con su banco, el diagrama unilineal y cómo guardarlos como imagen.`,
    ])}
    <h3>Nuevo en la versión 1.54.3</h3>
    ${lista([
      `<b>Banco de condensadores en el unilineal:</b> si la memoria lleva banco (Datos generales) y el factor de potencia no llega al objetivo, el diagrama unilineal lo dibuja como una salida del tablero general, con su automático tripolar curva D, su cable y los kvar. La protección y la desconexión son de 135 % de la corriente del banco como mínimo y el cable se elige con la tabla 4.4 para que la soporte (RIC N°07, 6.2.4 a 6.2.6). Se ve en ${ver('paso-a-paso', 'Proyecto paso a paso')} (pasos 2 a 6, con botón para guardar la imagen) y en el resumen de la ${ver('memoria', 'Memoria de cálculo')}.`,
      `<b>Esquema del banco:</b> protección y desconexión general (Q0), cable, y por cada escalón su automático, su contactor para condensadores y el condensador con resistencias de descarga y carcasa a tierra; en un banco automático, el regulador de factor de potencia con su TC. Sale en ${ver('calidad', 'Compensación de reactivos')} (con botón para guardar la imagen), en el paso 4 del proyecto y en el PDF de la memoria, junto al factor de potencia.`,
      `<b>Banco en Nueva instalación:</b> en empalmes trifásicos hay un campo opcional con los kvar del banco: se dibuja en el tablero con su protección y su cable, sin diferencial, y suma 3 módulos al gabinete. Ver ${ver('instalacion', 'Nueva instalación')}.`,
    ])}
    <h3>Corregido en la versión 1.54.2</h3>
    ${lista([
      `<b>Unilineal del proyecto más claro:</b> en ${ver('paso-a-paso', 'Proyecto paso a paso')} y ${ver('memoria', 'Memoria de cálculo')}, los circuitos que todavía no tienen sección ni largo dicen «sección por definir» (antes salía «0 mm² · 0 m» y una caída de 0 %), la protección de caja moldeada ya no dice «curva caja moldeada» y cada subtablero muestra su nombre completo (T.D.A.1, T.D.A.2…) en vez de «T.D.» repetido. El mismo arreglo vale para ${ver('arbol-tableros', 'Árbol de tableros')}.`,
    ])}
    <h3>Corregido en la versión 1.54.1</h3>
    ${lista([
      `<b>La pantalla ya no salta al elegir:</b> en ${ver('paso-a-paso', 'Proyecto paso a paso')} la fila de pasos se queda donde la dejaste y el paso elegido queda a la vista, y al cambiar una opción de una lista (como el electrodo o la marca y modelo de una protección) la pantalla se queda en esa opción. También en ${ver('memoria', 'Memoria de cálculo')}.`,
    ])}
    <h3>Nuevo en la versión 1.54</h3>
    ${lista([
      `<b>Protecciones con marca y modelo:</b> en el paso 6 eliges la marca y el modelo de la protección general de cada tablero y de los automáticos de sus circuitos (Schneider Acti9 iC60, C120, NG125, ComPacT NSXm y NSX; Legrand TX3, DX3, DPX3, DRX y DMX3; BTicino BTDIN). El poder de corte sale del catálogo (Icn de IEC 60898-1 o Icu de IEC 60947-2) y la curva solo ofrece las que vienen. Ver ${ver('paso-a-paso', 'Proyecto paso a paso')}.`,
      `<b>Selectividad y filiación del fabricante:</b> con dos protecciones de la misma marca, la selectividad sale de la tabla del fabricante (guía de selectividad y filiación de Schneider de 2026 y tabla DMX3 de Legrand) con su página. Si el poder de corte de los automáticos no alcanza, la app revisa la filiación con la general. Si la combinación no está en la tabla, usa las curvas típicas y lo avisa. También en el PDF de la memoria. Ver ${ver('paso-a-paso', 'Proyecto paso a paso')}.`,
    ])}
    <h3>Nuevo en la versión 1.53</h3>
    ${lista([
      `<b>Proyecto paso a paso:</b> diseña la instalación en orden, desde el suministro hasta el PDF: suministro y cortocircuito de la distribuidora, cuadro de cargas, alimentadores y caída, factor de potencia, cortocircuito por tablero, protecciones y selectividad, puesta a tierra y el resto de la memoria. Cada paso usa lo calculado en los anteriores, muestra su unilineal, curvas o malla en 2D y 3D, y llena su sección de la memoria. Si cambias algo antes, los pasos siguientes quedan marcados 🔁 para revisar. Ver ${ver('paso-a-paso', 'Proyecto paso a paso')}.`,
      `<b>Revisión de cada protección:</b> Ib ≤ In ≤ Iz con el cable, poder de corte frente a la Ik máxima de su barra y tiempo de apertura con la Ik mínima al final de cada alimentador y circuito (0,4 s o menos, RIC N°05, 8.7.6.2 y tabla 5.1). Ver ${ver('paso-a-paso', 'Proyecto paso a paso')}.`,
      `<b>Usar con el proyecto:</b> Caída de tensión, Cortocircuito en un punto y Selectividad traen un tablero, un circuito o un par de tableros del proyecto, y desde Caída de tensión puedes agregar un circuito nuevo a un tablero (ampliaciones). Ver ${ver('paso-a-paso', 'Proyecto paso a paso')}.`,
      `<b>Nuevo ejemplo completo:</b> un local comercial con empalme en baja tensión que pasa todos los pasos. Ver ${ver('paso-a-paso', 'Proyecto paso a paso')}.`,
      `<b>Selectividad en la memoria con caja moldeada:</b> corregido el disparo magnético Im, que se tomaba como múltiplo de In y dejaba la curva muy a la derecha. Ver ${ver('memoria', 'Memoria de cálculo')}.`,
      `<b>Simbología IEC en los esquemas de comandos:</b> los circuitos de fuerza y de mando se dibujan con los símbolos IEC 60617 y la numeración de bornes de cada polo y contacto, y las tablas de símbolos traen los de fuerza con su letra de identificación. Ver ${ver('motores', 'Motores y transformadores')}.`,
      `<b>Una sola malla de tierra por proyecto:</b> el largo, el ancho, la profundidad, la retícula, el conductor y las barras son los mismos en el SEV, en Tensiones de paso y contacto y en la memoria de cálculo. Si cambias una medida en cualquiera, las otras la toman y la ρ equivalente y la resistencia se recalculan. Los ejemplos usan su propia malla y no la cambian. Ver ${ver('paso-contacto', 'Tensiones de paso y contacto')}.`,
      `<b>¿La malla sirve?</b> Tensiones de paso y contacto dice de entrada si la malla cumple, con el contacto, el paso y la resistencia frente a sus límites, y el SEV muestra con qué malla calculó la ρ equivalente y su resistencia por Schwarz frente a 20 Ω y 5 Ω. Ver ${ver('sev', 'SEV')}.`,
    ])}
    <h3>Nuevo en la versión 1.51</h3>
    ${lista([
      `<b>Traer del SEV en Tensiones de paso y contacto:</b> el botón 🪨 llena la ρ equivalente (Burgsdorf-Yakobs) con las capas del último sondeo y las medidas de la malla, y la recalcula si cambias el largo, el ancho o la profundidad. La capa 1 entra en Cs. Si la memoria tiene una malla, trae también sus medidas, conductor, barras y corriente. Cada dato traído muestra de dónde vino y se puede cambiar. Ver ${ver('paso-contacto', 'Tensiones de paso y contacto')}.`,
      `<b>Diseña la malla sin la memoria:</b> Tensiones de paso y contacto calcula ahora la resistencia por Schwarz (como la memoria, con Sverak para comparar), la compara con 5 Ω y con 📤 lleva la malla a la memoria cuando la quieras ahí. Ver ${ver('paso-contacto', 'Tensiones de paso y contacto')}.`,
    ])}
    <h3>Nuevo en la versión 1.50</h3>
    ${lista([
      `<b>Simulador de circuitos de mando:</b> en cada esquema de Automatización › Circuitos de mando, pulsa los botones, mueve los selectores y provoca fallas (térmico, falta de fase, emergencia). Los contactos cambian de estado, los conductores con tensión se pintan y el motor arranca, invierte o pasa de estrella a triángulo. Ver ${ver('automatizacion', 'Automatización')}.`,
      `<b>Calculadora de CCTV:</b> almacenamiento del grabador según cámaras, resolución, compresión, cuadros por segundo y días de grabación, más el consumo y la fuente PoE. Ver ${ver('calculadoras', 'Calculadoras')}.`,
      `<b>Electrodos de tierra:</b> varias barras en paralelo, en L, en anillo o conductor enterrado, sobre suelo uniforme o sobre las capas del SEV (botón nuevo en el SEV). Ver ${ver('calculadoras', 'Calculadoras')}.`,
      `<b>Bandejas y escalerillas:</b> ocupación de la bandeja (40 %) o la escalerilla (dos capas) con sus conductores, según el RIC N°04. Ver ${ver('calculadoras', 'Calculadoras')}.`,
      `<b>Cortocircuito por barra según IEC 60909</b> en el Árbol de tableros: corriente máxima y mínima, valor de cresta y revisión de cada protección (poder de corte, disparo magnético y sobrecarga). Ver ${ver('arbol-tableros', 'Árbol de tableros')}.`,
      `<b>Unilineal desde el árbol de tableros:</b> se dibuja solo con alimentadores, protecciones y diferenciales, y se exporta como imagen. Ver ${ver('arbol-tableros', 'Árbol de tableros')}.`,
      `<b>Muros, puertas y ventanas</b> en el plano de la Nueva instalación. Ver ${ver('plano', 'Plano y recorridos')}.`,
      `<b>Radiación del Explorador Solar</b> en la instalación fotovoltaica: pega los 12 valores mensuales de tu dirección y la app los usa en lugar de los de la ciudad. Ver ${ver('instalacion-fv', 'Nueva instalación FV')}.`,
      `<b>Compartir proyectos:</b> en la ficha de un cliente, 📤 envía una memoria, un SEV o un cálculo a otro instalador, y 📥 Recibir un proyecto lo agrega a su ficha. Ver ${ver('clientes', 'Clientes')}.`,
    ])}
    <h3>Para proyectar</h3>
    ${lista([
      `<b>Vista de la malla de tierra:</b> en la memoria de cálculo y en Tensiones de paso y contacto, la malla se dibuja sola con sus datos: vista superior acotada y vista 3D que se gira con el dedo y se acerca, con las barras verticales si las lleva. La vista también sale en el PDF de la memoria, y las barras ahora bajan la resistencia calculada por Schwarz. Ver ${ver('memoria', 'Memoria de cálculo')}.`,
      `<b>Memoria de cálculo completa según el RIC N°18:</b> eliges el tipo de instalación y sus sistemas, y la app te dice qué contenido exige el pliego, con ✅ lo que está y ⚠️ lo que falta. Suma cortocircuito y poder de corte por tablero, selectividad, esfuerzos en barras, distancias de seguridad, iluminación, resistencia de tierra medida, emergencia, especificaciones, láminas, cubicación y firma. Ver ${ver('memoria', 'Memoria de cálculo')}.`,
      `<b>Caída de tensión con reactancia:</b> toda la app usa ahora ΔV con resistencia y reactancia del cable y el cos φ de cada carga (IEC 60364-5-52, anexo G), con el cobre a temperatura de servicio. Algunas secciones pueden salir un número más grandes que antes.`,
      `<b>Plano más legible:</b> los nombres, medidas y equipos ya no se ven encimados en Android. Ver ${ver('plano', 'Plano y recorridos')}.`,
    ])}
    <h3>Calculadoras nuevas</h3>
    ${lista([
      `${ver('selectividad', 'Selectividad de protecciones')} con las dos curvas dibujadas.`,
      `${ver('paso-contacto', 'Tensiones de paso y contacto')} para mallas con transformador de MT (IEEE 80).`,
      `${ver('grupo-electrogeno', 'Grupo electrógeno')} y ${ver('iluminacion-emergencia', 'Alumbrado de emergencia')} (RIC N°08).`,
      `${ver('calidad', 'Balance de fases, armónicos y neutro, compensación de reactivos y DPS')}.`,
      `${ver('ric14', 'Eficiencia energética RIC N°14')}.`,
      `${ver('sev', 'Sondeo eléctrico vertical')}: ahora te dice qué curva patrón Orellana-Mooney corresponde, arma un informe en PDF y su gráfico sale en la memoria.`,
    ])}
    <h3>Seguridad y terreno</h3>
    ${lista([
      `Sección nueva <b>🦺 Seguridad eléctrica</b> con la NFPA 70E: energía de arco, categoría de EPP, distancias de aproximación, checklist de trabajo seguro y permisos y bloqueos con firma y PDF. Ver ${ver('seguridad', 'Seguridad eléctrica')}.`,
      `<b>Calendario de mantenimiento</b> con aviso de tareas vencidas e <b>informe de diagnóstico en PDF</b> desde Fallas domiciliarias. Ver ${ver('terreno', 'Terreno y mantenimiento')}.`,
      `<b>Informes de verificación:</b> marcas sobre las fotos y firmas del instalador y del propietario. Ver ${ver('informes', 'Informes de verificación')}.`,
    ])}
    <h3>En toda la app</h3>
    ${lista([
      `<b>Qué hacer para que cumpla:</b> cuando un resultado no cumple, aparece un recuadro con lo que significa, qué cambiar con valores ya calculados y el punto del pliego. Ver ${ver('calculadoras', 'Calculadoras')}.`,
      `<b>Ficha de cada cliente con el historial de su instalación:</b> cotizaciones, cobros, informes, copias de memorias y cálculos, y mantenciones. Ver ${ver('clientes', 'Clientes')}.`,
      `<b>Pasar datos entre secciones:</b> de la memoria al balance de fases, al grupo electrógeno y al RIC N°14, y de Nueva instalación a una cotización.`,
      '<b>Menú reordenado:</b> Puesta a tierra, Respaldo y emergencia y Otras instalaciones tienen su propio grupo en Calculadoras, y los circuitos CC y CA están en la sección nueva <b>🎓 Aprender</b>, al final del inicio.',
    ])}`,
  },
  {
    id: 'ajustes', icon: '⚙️', titulo: 'Ajustes', rutas: ['ajustes', 'cotizaciones/perfil'],
    html: `<p>Se abren con el botón ⚙ de arriba, desde cualquier pantalla. Al volver, regresas a donde estabas.</p>
    ${lista([
      '<b>👤 Mis datos:</b> nombre o empresa, RUT, licencia SEC, contacto, logo, cómo emites (factura con IVA o boleta de honorarios), validez y condiciones de tus cotizaciones. Se usan en cotizaciones, informes y PDF.',
      '<b>🎨 Apariencia:</b> elige entre 11 temas (Automático, Claro, Oscuro, Obra para usar al sol, Papel y otros). El cambio se ve al tiro y no borra nada.',
      `<b>📦 Bodega:</b> interruptor para llevar el stock de tus materiales. Si no tienes bodega, déjala apagada. Ver ${ver('bodega', 'Bodega')}.`,
      `<b>💾 Respaldo:</b> guarda o recupera todos tus datos. Ver ${ver('respaldo', 'Respaldo')}.`,
      `<b>📖 Manual de usuario:</b> este manual.`,
      `<b>⭐ Mi suscripción:</b> solo en la app de Google Play. Ver ${ver('suscripcion', 'Suscripción')}.`,
    ])}
    ${ir('ajustes', 'Abrir Ajustes')}`,
  },
  {
    id: 'respaldo', icon: '💾', titulo: 'Respaldar y recuperar tus datos', rutas: ['respaldo'],
    html: `<p>Todo lo que guardas queda <b>solo en este teléfono</b>. Si lo pierdes, lo cambias o borras la app, se pierde. Por eso conviene respaldar seguido, por ejemplo cada semana.</p>
    <h3>Guardar un respaldo</h3>
    ${pasos([
      'Abre ⚙ Ajustes › <b>Respaldo</b>.',
      'Toca <b>💾 Guardar en el teléfono</b> (en el computador: <b>Descargar respaldo</b>). Se crea un archivo <i>respaldo-calculadoras-ric-AAAA-MM-DD.json</i>.',
      'Toca <b>Enviar al PC o a Drive</b> para mandarlo a tu correo, Google Drive o WhatsApp. Así queda fuera del teléfono.',
    ])}
    <h3>Recuperar un respaldo</h3>
    ${pasos([
      'En el teléfono nuevo (o el mismo), abre <b>Respaldo</b>.',
      'Toca <b>📂 Elegir archivo</b> y busca el .json que guardaste.',
      'Revisa lo que trae (cotizaciones, clientes, informes, etc.) y toca <b>Restaurar este respaldo</b>.',
    ])}
    <p>Restaurar <b>reemplaza</b> lo que tienes ahora. Antes de hacerlo, la app guarda una copia de tus datos: si te equivocaste de archivo, toca <b>↩ Volver a mis datos anteriores</b>.</p>
    <h3>Qué incluye</h3>
    <p>Cálculos e historial, Nueva instalación, instalación FV, memoria de cálculo, calendario de mantenimiento, cotizaciones, clientes con sus mantenciones y las copias guardadas en su ficha, Mis datos, precios y tarifas, cobros, informes de verificación e IVIV con sus fotos, permisos de trabajo y registros de bloqueo con sus firmas, partidas, bodega y facturas de compra. <b>No incluye</b> las fotos de las facturas de compra (los datos sí).</p>
    ${ir('respaldo', 'Abrir Respaldo')}`,
  },
  {
    id: 'suscripcion', icon: '⭐', titulo: 'Suscripción y prueba gratis',
    html: `<p>La app de Google Play se descarga gratis y trae <b>7 días de prueba</b>. Después se paga una suscripción mensual o anual con tu cuenta de Google Play.</p>
    ${lista([
      'Para pagar, elige el plan en la pantalla de suscripción. El cobro lo hace Google Play.',
      'Si ya pagaste y la app no lo reconoce (por ejemplo, en un teléfono nuevo), toca <b>Ya pagué: restaurar compra</b> con la misma cuenta de Google.',
      'Para cancelar o cambiar de plan: ⚙ Ajustes › <b>⭐ Mi suscripción</b>, que abre Google Play.',
      'Si no carga, revisa tu conexión y que Google Play esté instalado y con tu cuenta iniciada. Solo esta pantalla necesita internet.',
    ])}
    ${tip(`Antes de pasar de la APK de prueba a la de Google Play, haz un ${ver('respaldo', 'respaldo')} y restáuralo en la app nueva.`)}`,
  },
  {
    id: 'flujo-obra', icon: '🧭', titulo: 'Una obra de principio a fin',
    html: `<p>Así se conectan las partes de la app en un trabajo típico de vivienda o local:</p>
    ${pasos([
      `<b>Proyecta:</b> en ${ver('instalacion', 'Nueva instalación')} ingresa recintos y equipos y toca <b>Calcular proyecto</b>. Obtienes circuitos, protecciones, conductores, tablero, diagrama unilineal y lista de materiales.`,
      `<b>Dibuja el plano</b> (opcional): ubica recintos y puntos para que la app calcule los metros de cable y tubería. Ver ${ver('plano', 'Plano y recorridos')}.`,
      `<b>Cotiza:</b> en ${ver('cotizaciones', 'Cotizaciones')} crea una nueva, toca <b>⬇ Importar materiales de "Nueva instalación"</b> y agrega la mano de obra desde tus tarifas. Genera el PDF y envíalo por WhatsApp.`,
      `<b>Cuando el cliente acepta:</b> cambia el estado a <b>Aceptada</b>. Si tienes la ${ver('bodega', 'bodega')} activa, los materiales se descuentan solos y la app te avisa si falta algo.`,
      `<b>Compra lo que falta:</b> fotografía la factura en ${ver('compras', 'Facturas de compra')}. El stock sube solo y puedes asociar la compra a la cotización para ver tu margen.`,
      `<b>Cobra:</b> en ${ver('cobros', 'Cobros')} crea la obra con el monto de la cotización y anota anticipos y pagos.`,
      `<b>Antes de intervenir un tablero:</b> recorre el ${ver('seguridad', 'checklist de trabajo seguro')} y anota el bloqueo con candado y tarjeta en <b>Permisos y bloqueos</b>.`,
      `<b>Verifica y entrega:</b> llena el ${ver('informes', 'informe de verificación')} con tus mediciones y descarga el PDF. Para el trámite usa ${ver('tramites', 'Preparar TE1 a TE4')}.`,
      `<b>Respalda</b> tus datos al terminar. Ver ${ver('respaldo', 'Respaldo')}.`,
    ])}
    <p>Para proyectos industriales o comerciales grandes, usa ${ver('memoria', 'Memoria de cálculo')}; para paneles solares, ${ver('instalacion-fv', 'Nueva instalación FV')}.</p>`,
  },
  {
    id: 'pdf', icon: '📑', titulo: 'Informes y PDF',
    html: `<p>Estas pantallas generan un PDF listo para enviar o imprimir:</p>
    ${lista([
      `<b>Cotización:</b> ${ver('cotizaciones', 'Cotizaciones')} › abre una › <b>📄 Generar PDF</b>. Antes de crearlo la app te recuerda revisar cantidades, precios y datos del cliente. El PDF no lleva avisos internos porque es para el cliente.`,
      `<b>Memoria de cálculo:</b> ${ver('memoria', 'Memoria de cálculo')} › <b>Guardar PDF</b>. Si el proyecto lleva banco de condensadores, trae su tabla y su esquema junto al factor de potencia. Trae también la sección «Tableros eléctricos (RIC N°02)», con los diferenciales de cada tablero y su revisión, el diagrama unilineal, y al final la lista de contenido que exige el RIC N°18 para ese tipo de instalación.`,
      `<b>Informe del sondeo eléctrico vertical:</b> ${ver('sev', 'SEV')} › <b>Guardar PDF</b>, con el gráfico bilogarítmico y la curva patrón.`,
      `<b>Permiso de trabajo energizado y registro de bloqueo:</b> ${ver('seguridad', 'Seguridad eléctrica')} › Permisos y bloqueos › abre uno › descarga el PDF con las firmas.`,
      `<b>Informe de diagnóstico</b> para el cliente: ${ver('terreno', 'Fallas domiciliarias')} › <b>📄 Informe para el cliente</b>.`,
      `<b>Informes de verificación</b> (inicial RIC N°19, puesta a tierra, FV, electromovilidad, catástrofe): ${ver('informes', 'Informes de verificación')} › abre uno › <b>📄 Descargar PDF</b>.`,
      `<b>Informe visual IVIV</b> para el TE4: ${ver('iviv', 'Informe visual IVIV')} › <b>📄 Descargar PDF</b>.`,
      '<b>Diagramas unilineales</b> de Nueva instalación y FV: <b>🖼 Guardar o compartir imagen</b> (PNG).',
      `<b>Unilineal del proyecto y esquema del banco:</b> el unilineal de ${ver('paso-a-paso', 'Proyecto paso a paso')}, ${ver('memoria', 'Memoria de cálculo')} y ${ver('arbol-tableros', 'Árbol de tableros')}, y el esquema del banco de condensadores de ${ver('calidad', 'Compensación de reactivos')}: <b>🖼️ Guardar como imagen</b> (PNG).`,
    ])}
    <h3>¿Dónde queda el archivo?</h3>
    <p>En el teléfono, el PDF se guarda en <b>Documentos › Calculadoras RIC</b> y además puedes compartirlo con el menú de Android (WhatsApp, correo, Drive). En el computador se descarga como cualquier archivo.</p>
    ${tip(`Tu logo, nombre, RUT y licencia salen en los PDF si los completaste en ${ver('ajustes', 'Mis datos')}.`)}`,
  },
  {
    id: 'instalacion', icon: '🏗️', titulo: 'Nueva instalación', rutas: ['instalacion'],
    html: `<p>Asistente para proyectar una vivienda, un local, un recinto de salud, un taller o un suministro provisorio paso a paso, según los RIC N°02, 03, 04, 05, 10 y 11.</p>
    <h3>Crear una instalación</h3>
    ${pasos([
      'Abre Proyectar › <b>Nueva instalación</b>. Si quieres ver cómo funciona, toca <b>Ejemplo casa</b>, <b>Ejemplo local</b> o <b>Ejemplo restaurante</b>.',
      '<b>1. Tipo de instalación:</b> elige el tipo de consumidor, el empalme y la canalización (embutida, a la vista, intemperie o subterránea). En trifásico indica si hay cargas no lineales (LED, computadores, variadores): define si el neutro va 50 % mayor que la fase (RIC N°04, 5.3). Si marcas ambiente explosivo, los conductores se calculan con un 15 % menos de corriente (RIC N°12, 11.1.5).',
      '<b>2. Alimentador y distancias:</b> largo desde el empalme al tablero y otros datos que pida.',
      '<b>3. Recintos:</b> toca <b>+ Agregar recinto</b> por cada pieza (dormitorio, cocina, baño…), con sus centros y enchufes. Si pones ancho y largo, la superficie se calcula sola y luego puedes dibujar el plano.',
      '<b>4. Equipos:</b> con <b>+ Agregar equipo</b> suma horno, calefont, aire acondicionado, bombas, etc. En trifásico, si el proyecto lleva banco de condensadores, escribe sus kvar (calcúlalos en Compensación de reactivos): se dibuja en el tablero con su automático y su cable al 135 % (RIC N°07, 6.2).',
      'Toca <b>Calcular proyecto</b>.',
    ])}
    <h3>Qué obtienes</h3>
    ${lista([
      'Mínimos por recinto del RIC N°10 y la demanda (RIC N°03). En vivienda, centros y enchufes mínimos (5.2.2); en locales y oficinas, el nivel de iluminación de cada recinto (5.3 y anexo 10.1) y, en locales comerciales, los enchufes del local completo.',
      'Circuitos propuestos con automático (polos, corriente y curva), diferencial, conductor, ducto y caída de tensión.',
      'Tablero de ejemplo con reserva del 25 %, diagrama unilineal y lista de materiales.',
      '<b>Alimentador:</b> sección de las fases, del neutro y de la tierra, caída de tensión y el tubo desde el medidor, que admite el doble de la sección y es de 32 mm o más (RIC N°01, 7.15).',
      '<b>Diferenciales según el RIC N°02, 6.2.6:</b> cada uno con su In igual o mayor que la general, o que la suma de los automáticos que protege, con ✅ o ❌. En el unilineal los circuitos de un mismo diferencial cuelgan de su peine, y el tablero lleva luces piloto con protección de 10 A (salvo una vivienda de hasta 3 circuitos).',
      '<b>Revisión del RIC N°02</b> bajo el tablero de ejemplo: lo que cumple, lo que no y lo que el tablero debe llevar (placa, luces piloto, regletas, tablero general si el alimentador pasa de 30 m, etc.).',
      'Datos que faltan y supuestos que tomó la app.',
    ])}
    <h3>Ajustar los circuitos</h3>
    <p>Con <b>✏️ Editar circuitos</b> puedes agregar, quitar, ordenar y renombrar circuitos y mover centros, enchufes o equipos entre ellos. Todo se recalcula y los avisos del RIC aparecen sin bloquearte. <b>↺ Volver a los automáticos</b> descarta los cambios.</p>
    <h3>Y después</h3>
    ${lista([
      '<b>🖼 Guardar o compartir imagen</b> del diagrama unilineal.',
      '<b>Armado del tablero:</b> bajo el unilineal aparece el T.D.A. armado en riel DIN, con los mismos circuitos, diferenciales y fases, los cables con los colores del RIC N°04 y la revisión del RIC N°02. Tócalo para ajustarlo. <b>🧾 Cotizar este tablero</b> crea una cotización solo del tablero, con su dibujo y el diagrama unilineal en el PDF.',
      `<b>📐 Abrir en Memoria de cálculo</b> para generar la memoria en PDF. Ver ${ver('memoria', 'Memoria de cálculo')}.`,
      `<b>💰 Cotizar esta instalación</b> (bajo Materiales) crea una cotización con los materiales, las cantidades estimadas y la mano de obra por punto con tus tarifas; el PDF lleva el diagrama unilineal y el dibujo del tablero armado, y los equipos del tablero salen del armado. También puedes usar <b>⬇ Importar materiales de "Nueva instalación"</b> dentro de una cotización que ya tengas. Ver ${ver('cotizaciones', 'Cotizaciones')}.`,
      '<b>Empezar de nuevo</b> borra la instalación actual. Lo que ingresas queda guardado aunque cierres la app.',
    ])}
    ${ir('instalacion', 'Abrir Nueva instalación')}`,
  },
  {
    id: 'plano', icon: '📏', titulo: 'Plano y recorridos', rutas: [],
    html: `<p>Aparece en Nueva instalación después de calcular, si los recintos tienen ancho y largo. Sirve para estimar los metros de canalización y cable de cada circuito.</p>
    ${lista([
      '<b>Mover y cambiar tamaño:</b> arrastra con el dedo recintos, centros, enchufes, interruptores, equipos y el tablero. Usa el zoom para precisión.',
      '<b>Modo Letras:</b> toca un interruptor y luego los centros que enciende; quedan con la misma letra (a, b, c…). Tocando la pared de un recinto agregas otro interruptor. Dos interruptores con la misma letra son una combinación (escalera).',
      '<b>Modo Embutido / sobrepuesto:</b> toca cada tramo para marcarlo. El embutido se dibuja con línea continua y el sobrepuesto con trazos. Ahí mismo puedes poner cajas de derivación.',
      '<b>Ver un circuito:</b> toca su botón bajo el plano y se resalta con sus tramos y cajas; tócalo de nuevo para ver todos.',
      '<b>Textos:</b> el nombre y las medidas de cada recinto se achican solos si no caben, y llevan un borde blanco para leerse sobre las líneas de los circuitos.',
    ])}
    <p>La app calcula por circuito los metros de tubería y cable (fase, neutro y tierra, con 10 % extra), las cajas y el punto más lejano. Al importar en una cotización, usa estos metros y separa tubería embutida y sobrepuesta. Es una aproximación: no incluye el alimentador ni desvíos por vigas o puertas.</p>`,
  },
  {
    id: 'instalacion-fv', icon: '☀️', titulo: 'Nueva instalación FV', rutas: ['instalacion-fv'],
    html: `<p>Proyecta un sistema fotovoltaico conectado a la red (RGR N°02/2024) o aislado (ITG RIC N°9.1).</p>
    ${pasos([
      'Elige <b>Conectado a la red (on-grid)</b> o <b>Aislado (off-grid)</b>. Puedes partir con <b>Ejemplo casa</b>, <b>Ejemplo comercio</b> o <b>Ejemplo parcela sin red</b>.',
      '<b>1. Consumo y lugar:</b> consumo mensual, ciudad, empalme, inclinación y orientación de los paneles.',
      '<b>2. Panel</b> y <b>3. Inversor</b> (o baterías y controlador en off-grid): elígelos de la lista de modelos o escribe los datos de la ficha. Con ⭐ guardas tus propios modelos.',
      '<b>4. Temperaturas y distancias:</b> la mínima del lugar define la Voc en frío, que no puede pasar de la tensión del inversor ni de 1.000 V (RGR N°02, 5.7), y la máxima donde va el cable de CC define cuánta corriente soporta.',
      'Toca <b>Calcular proyecto</b>.',
    ])}
    <p>Obtienes cantidad de paneles, strings, inversor sugerido, lado de corriente continua y alterna con sus protecciones, montaje, tierra y rotulación, documentos del TE4, diagrama unilineal, el armado de los tableros y materiales.</p>
    ${lista([
      '<b>Armado de los tableros:</b> la caja de conexión CC (si va), el tablero FV de CA y, en off-grid, el tablero CC del banco de baterías, con los equipos en riel DIN, los cables con sus colores, la revisión de la norma y los materiales de cada uno. Con un string por entrada MPPT (o 2 sin fusibles) los strings van directo al inversor (RGR N°02, 9.5.1 y 9.8); si tu inversor no trae seccionador de CC, marca esa opción en el paso 3 y se agrega la caja. En los sistemas aislados la caja siempre lleva fusibles en el positivo y el negativo de cada string (ITG RIC N°9.1, 9.6 y 14.3).',
      '<b>🧾 Crear cotización con estos materiales:</b> arma la cotización con materiales, mano de obra y trámite TE4, y el PDF lleva el unilineal y el armado de los tableros.',
      '<b>🖼 Guardar o compartir imagen</b> del unilineal.',
      '<b>En sistemas aislados</b> agrega el largo máximo de los cables del banco de baterías y una lista de montaje y rotulación (ITG RIC N°9.1).',
      `Para el informe de ensayos del punto 24 usa ${ver('informes', 'Informes de verificación')}.`,
    ])}
    ${ir('instalacion-fv', 'Abrir Nueva instalación FV')}`,
  },
  {
    id: 'paso-a-paso', icon: '🪜', titulo: 'Proyecto paso a paso', rutas: ['paso-a-paso'],
    html: `<p>Diseña la instalación en el orden en que se calcula, desde el primer dato hasta la memoria firmada. Es la misma memoria de la pantalla ${ver('memoria', 'Memoria de cálculo')}, mostrada de a un paso: lo que escribes en una se ve en la otra.</p>
    ${pasos([
      '<b>Proyecto y suministro:</b> tipo de instalación, descripción, distribuidora y empalme, tensiones y el <b>cortocircuito que informa la distribuidora</b> en el empalme (o la red de MT y el transformador propio).',
      '<b>Cuadro de cargas:</b> tableros, desde dónde se alimenta cada uno, factor de demanda y circuitos. Sale la potencia y la corriente de cada tablero.',
      '<b>Alimentadores, conductores y caída:</b> con esa corriente se elige el disyuntor y la sección (tabla 4.4 del RIC N°04 con sus factores) y se revisa la caída acumulada: 3 % hasta cada tablero y 5 % al final de cada circuito. Escribe el largo y la sección de cada circuito.',
      '<b>Factor de potencia:</b> mínimo 0,93 y el banco de condensadores si hace falta, con su protección, su cable al 135 % (RIC N°07, 6.2), su esquema y su salida en el unilineal del tablero general.',
      '<b>Cortocircuito:</b> IEC 60909 en la barra de cada tablero: Ik máxima (para el poder de corte) e Ik mínima de la falla a tierra, con la vuelta por la tierra de protección (para que la protección abra a tiempo). Si falta, la app propone poner el alimentador del tablero general como tramo.',
      '<b>Protecciones y selectividad:</b> por tablero y circuito revisa Ib ≤ In ≤ Iz, el poder de corte y el tiempo de apertura con la Ik mínima (0,4 s o menos en alimentadores y circuitos, RIC N°05, 8.7.6.2 y tabla 5.1; el RIC no recoge los 5 s que la IEC 60364-4-41 admite en algunos casos). En cada circuito eliges también su diferencial, su grupo y su In: la app revisa el RIC N°02, 6.2.6 y muestra la revisión del RIC N°02 de cada tablero y la del tablero general. Muestra las curvas tiempo-corriente de cada par de tableros.',
      '<b>Puesta a tierra:</b> mediciones, capas del SEV, malla (con su vista en 2D y 3D), conductor, resistencia y paso y contacto. La malla es la misma del SEV y de Tensiones de paso y contacto.',
      '<b>Resto de la memoria y PDF:</b> distancias, iluminación, emergencia, especificaciones, láminas, cubicación, resumen y PDF.',
    ])}
    <h3>Diagrama unilineal</h3>
    <p>Desde el paso 2 (cuadro de cargas) hasta el 6 (protecciones), debajo del paso se dibuja el unilineal de todos los tableros con sus alimentadores, protecciones y caídas, y el banco de condensadores como una salida del tablero general cuando hace falta. Se actualiza al cambiar los datos y se guarda con <b>🖼️ Guardar como imagen</b>. Los circuitos sin sección ni largo dicen «sección por definir».</p>
    <h3>Armado del tablero</h3>
    <p>En el paso 6, bajo el unilineal, cada tablero aparece armado en riel DIN con sus cables por colores (RIC N°04, 5.32) y la revisión del RIC N°02: reserva del 25 %, secciones por servicio (6.6.3), peines y repartidores (6.2.4), cableado interno (6.2.2), regletas, bandejas y altura de montaje. Toca un equipo para moverlo, pasarlo a otro riel o cambiarle la fase; arriba eliges módulos por riel, rieles, automáticos de 1 o 2 polos, cómo van los diferenciales y las secciones. <b>↺ Volver a lo automático</b> deshace los ajustes. El dibujo va en el PDF de la memoria y, con <b>🧾 Cotizar este tablero</b>, en una cotización con sus equipos como materiales.</p>
    <h3>Cómo se sabe si un paso está listo</h3>
    ${lista([
      '✅ guardado en la memoria y al día; 🟦 completo, falta tocar «Guardar en la memoria»; ⚠️ falta contenido que exige el RIC N°18; ❌ algo calculado no cumple (dice qué y dónde).',
      '🔁 <b>Revisar:</b> guardaste el paso, pero después cambiaste un dato de un paso anterior y sus resultados cambiaron. Revísalo y vuelve a guardarlo.',
      'Arriba de cada paso, «Datos que vienen de los pasos anteriores» muestra lo que usa: tensión, demanda e In, largo y sección de cada alimentador, Ik de cada barra.',
    ])}
    <h3>Ejemplos</h3>
    <p><b>Ver con ejemplo: local comercial</b> carga un proyecto completo con empalme en baja tensión (Ik de 5 kA de la distribuidora) que pasa todos los pasos. <b>Ver con ejemplo: taller</b> carga la memoria del taller con transformador propio, que muestra observaciones reales (por ejemplo, una caja moldeada que no abre a tiempo y cómo ajustar su Im).</p>
    <h3>Cálculos sueltos y ampliaciones</h3>
    <p>Las calculadoras se siguen usando solas. En Caída de tensión, Cortocircuito en un punto y Selectividad aparece <b>📂 Usar con el proyecto</b>:</p>
    ${lista([
      '<b>📥 Traer:</b> llena la calculadora con un tablero, un circuito o un par de tableros del proyecto. En Cortocircuito usa las impedancias de la barra, así da la misma Ik máxima y mínima que el paso a paso.',
      '<b>➕ Agregar al proyecto</b> (en Caída de tensión): agrega el circuito calculado a un tablero, con su potencia (V · I · FP), largo y sección, y abre el paso a paso para revisar el alimentador, el cortocircuito y las protecciones de aguas arriba.',
    ])}
    ${tip('Los resultados son referenciales: las curvas de las protecciones son las típicas de IEC 60898-1 e IEC 60947-2. Confírmalas con las del fabricante antes de firmar.')}
    ${ir('paso-a-paso', 'Abrir Proyecto paso a paso')}`,
  },
  {
    id: 'memoria', icon: '📐', titulo: 'Memoria de cálculo', rutas: ['memoria'],
    html: `<p>Arma la memoria explicativa que pide el <b>RIC N°18 (punto 6.2)</b> para cualquier tipo de instalación, desde una vivienda hasta una industria. Se arma por tableros y entrega el cuadro de cargas, factor de potencia y banco de condensadores, alimentadores, caída de tensión, cortocircuito y poder de corte por tablero, selectividad, bandejas, canalizaciones y malla a tierra. El contenido que aparece depende del tipo de instalación que elijas.</p>
    ${pasos([
      'Abre Proyectar › <b>Memoria de cálculo</b>. Para practicar toca <b>Cargar ejemplo: taller</b>; para partir en blanco, <b>Empezar de cero</b>.',
      'En <b>Tipo de instalación y contenido exigido</b> elige el tipo (vivienda, edificio, comercio, industria, local de reunión, recinto asistencial o ambiente explosivo) y marca los sistemas que tiene (MT, emergencia, autogeneración, fotovoltaica, autos eléctricos). Aparece la lista de lo que pide el RIC N°18 para ese caso, con ✅ lo que ya está y ⚠️ lo que falta.',
      'Completa la <b>Descripción de la obra y suministro</b>: finalidad, funcionamiento, comuna, coordenadas, distribuidora y empalme.',
      'Agrega cada tablero con <b>+ Tablero</b> e indica desde qué tablero se alimenta.',
      'Dentro de cada tablero suma sus circuitos con <b>+ Circuito</b> (potencia, FP, rendimiento, largo y sección si los tienes).',
      'Completa canalizaciones, cables, mediciones de resistividad (<b>+ Medición</b>, <b>+ Capa</b>, con fecha y método) y cortocircuito. En cada tablero escribe el <b>poder de corte</b> de sus protecciones: la app lo compara con la Ik de ese tablero.',
      'Revisa las <b>distancias de seguridad</b>, agrega los recintos de <b>iluminación</b>, la <b>resistencia de tierra medida</b> (+ Lectura) y, si aplica, la emergencia, las especificaciones, las láminas y los materiales.',
      'Toca <b>Guardar PDF</b> o <b>Compartir</b>.',
    ])}
    <h3>Qué calcula y revisa cada parte</h3>
    ${lista([
      '<b>Caída de tensión:</b> con la resistencia y la reactancia del cable y el cos φ de cada circuito y alimentador (IEC 60364-5-52, anexo G). Por defecto usa cobre a temperatura de servicio (0,0225 Ω·mm²/m) y 0,08 mΩ/m de reactancia; puedes cambiarlos en Datos generales.',
      '<b>Cortocircuito en cada tablero:</b> parte de la Ik del punto de suministro y suma la impedancia de cada alimentador. Compara cada Ik con el poder de corte que escribiste. Si eliges el tiempo de despeje, agrega la energía de arco y la ropa mínima por tablero.',
      '<b>Factor de potencia y banco de condensadores:</b> compara el cos φ con el objetivo de Datos generales (0,95 por defecto; el mínimo de la norma técnica de distribución es 0,93 inductivo). Si queda bajo y está marcado el banco (viene marcado), calcula los kvar normalizados, los escalones, la protección y el cable al 135 % de su corriente (RIC N°07, 6.2) y dibuja su esquema, también en el PDF.',
      '<b>Diagrama unilineal:</b> en el resumen se dibuja el unilineal de todos los tableros, con sus diferenciales y peines, las luces piloto, y el banco como salida del tablero general cuando lo lleva. Se guarda con <b>🖼️ Guardar como imagen</b> y también va en el PDF.',
      '<b>Diferenciales (RIC N°02, 6.2.6):</b> en cada circuito eliges Diferencial (Automático pone 30 mA a todos, y a los trifásicos su propio tetrapolar; también 10, 30 o 300 mA o Sin diferencial). Un circuito sin diferencial o con más de 30 mA queda ❌ con el punto que lo exige: RIC N°10, 5.1.3.5 (alumbrado y enchufes), RIC N°07, 5.6.2.9 (motores) y 7.4.5 (climatización) y RIC N°05, 8.7.6.3 (el resto). También eliges su Grupo dif. (mismo número = mismo diferencial). La In la propone la app: el diferencial más chico que es igual o mayor que la general del tablero o que la suma de sus automáticos. Si escribes una In menor, queda ❌ y en rojo en el unilineal.',
      '<b>Neutro y áreas clasificadas:</b> en cada alimentador trifásico eliges si el neutro va 50 % mayor que la fase por cargas no lineales (RIC N°04, 5.3) o igual. En una instalación con ambientes explosivos, la corriente de los conductores baja un 15 % (RIC N°12, 11.1.5); marca los que van completos fuera de las áreas clasificadas.',
      '<b>Revisión del RIC N°02</b> bajo cada tablero (lo que cumple, no cumple y debe llevar) y del tablero general (6.5.1 y 6.5.2). En Datos generales marca el edificio del punto 6.6.4 (aeropuerto, hotel grande, espectáculos, centro comercial, gran altura o ambiente explosivo) para agregar el diferencial general de 300 mA en cada tablero de distribución.',
      '<b>Selectividad:</b> sobre 20 kW o con media tensión revisa la protección de cada tablero contra la del tablero que lo alimenta (RIC N°18, 6.2.3.2.8 n.º 1).',
      '<b>Esfuerzos en barras</b> para tableros de más de 500 A (RIC N°02, 6.2.8).',
      '<b>Puesta a tierra:</b> resistividad por Schlumberger o Wenner con el gráfico del sondeo (mediciones, modelo, capas y la curva patrón que corresponde), malla, resistencia medida por caída de potencial con su curva y la meseta al 61,8 % (RIC N°06, anexo 6.3), y paso y contacto si hay subestación propia.',
      '<b>Distancias de seguridad</b> según el tipo de instalación (tableros, canalizaciones, baños, recinto de empalmes, zonas peligrosas y subestación).',
      '<b>Iluminación</b> por recinto con el método de los lúmenes (RIC N°10, anexo 10.1).',
      '<b>Emergencia y sistemas especiales:</b> grupo electrógeno y su combustible para 120 minutos (RIC N°08), autogeneración en paralelo, fotovoltaica, carga de autos eléctricos y ambientes explosivos, según lo que marcaste.',
      '<b>Especificaciones, láminas y cubicación:</b> especificaciones técnicas, lista de láminas del proyecto (6.3.8), cubicación de materiales calculada más tus propios ítems, y la firma con licencia y RUT del proyectista.',
    ])}
    <p>Si algo no cumple, bajo el resultado aparece el recuadro <b>Qué hacer para que cumpla</b> con la sección o el cambio que lo arregla.</p>
    <h3>Seguir en otra calculadora</h3>
    <p>En «Resumen y PDF» hay botones que abren otra calculadora con los datos de la memoria:</p>
    ${lista([
      `<b>🪨 Sondeo eléctrico vertical:</b> desde el ${ver('sev', 'SEV')} usa <b>Llevar capas y malla a la memoria de cálculo</b> para traer las capas del terreno.`,
      '<b>⚖️ Balance de fases</b> de cada tablero trifásico: lleva la corriente de cada circuito monofásico (uno por cada circuito igual) y de los subtableros monofásicos, y suma aparte lo trifásico.',
      '<b>🔋 Grupo electrógeno</b>: lleva la demanda total, el factor de potencia sin banco de condensadores y la tensión. Agrega el motor mayor y el régimen.',
      '<b>🌿 RIC N°14</b>: lleva la mayor caída acumulada en alimentadores y la mayor de un circuito. Completa la superficie del edificio.',
      `<b>📁 Guardar en la ficha de un cliente</b> deja una copia de la memoria en su ${ver('clientes', 'ficha')}.`,
    ])}
    ${tip('Desde Nueva instalación, el botón <b>📐 Abrir en Memoria de cálculo</b> trae el proyecto de una vivienda o local ya armado.')}
    ${ir('memoria', 'Abrir Memoria de cálculo')}`,
  },
  {
    id: 'arbol-tableros', icon: '🌳', titulo: 'Árbol de tableros', rutas: ['arbol-tableros'],
    html: `<p>Sirve para revisar rápido una instalación con varios tableros: muestra la caída de tensión de cada tramo y la acumulada desde el empalme, la demanda que pasa por cada alimentador y la corriente de cortocircuito en cada tablero.</p>
    ${pasos([
      'Abre Proyectar › <b>Árbol de tableros</b>. Viene armado un ejemplo con un tablero general, un subtablero y cuatro circuitos.',
      'Arriba indica el empalme: trifásico o monofásico, la tensión y la corriente de cortocircuito que informa la distribuidora (o la potencia y Ucc si tienes transformador propio).',
      'Toca un tablero o circuito para editarlo: nombre, largo, sección, material y potencia. En un tablero usa <b>+ Circuito</b> o <b>+ Subtablero</b> para colgar más cosas de él.',
      'Cada fila muestra en verde o rojo la caída acumulada: 3 % como máximo hasta cada tablero y 5 % hasta el final de cada circuito (RIC N°03).',
      'En cada circuito o tablero puedes poner un diferencial (30 o 300 mA) y su In. Para que varios circuitos cuelguen de uno (máximo 3), en <b>Diferencial</b> elige <b>Junto con…</b> el circuito que ya lo tiene: el circuito se ubica bajo ese diferencial y conserva su largo, sección y caída. También puedes marcar <b>Comparte el diferencial del circuito anterior</b>, y ordenar con <b>▲ Subir</b> y <b>▼ Bajar</b>. Si no escribes la In, la app pone la más chica que cumple el RIC N°02, 6.2.6; si escribes una menor, aparece ❌.',
      '<b>Termomagnética antes del diferencial (A):</b> opcional, un automático propio delante del diferencial. Con él, el diferencial cumple el 6.2.6 si su In es igual o mayor que ese automático; por ejemplo, un diferencial de 25 A con 10 A + 16 A abajo cumple con un automático de 25 A antes. Se dibuja en el unilineal y en el armado, y va en los materiales.',
      'En <b>Tableros según el RIC N°02</b> cada tablero tiene su lista de lo que cumple, lo que no y lo que debe llevar.',
      'Más abajo se dibuja el diagrama unilineal con los alimentadores, las protecciones, los diferenciales con su peine y las luces piloto. Guárdalo con <b>🖼️ Guardar como imagen</b>.',
      'Bajo el unilineal, <b>Armado del tablero</b> muestra cada tablero en riel DIN con sus cables por colores y la reserva del RIC N°02. Tócalo para ajustar y cotízalo con <b>🧾 Cotizar este tablero</b>.',
    ])}
    ${tip('Si un circuito queda en rojo, mira el % de cada tramo del camino: muchas veces conviene subir la sección del alimentador, porque ayuda a todos los circuitos que cuelgan de él.')}
    ${ir('arbol-tableros', 'Abrir Árbol de tableros')}`,
  },
  {
    id: 'calculadoras', icon: '🧮', titulo: 'Calculadoras', inicio: 'calculadoras', rutas: ['calcular'],
    html: `<p>Todas las calculadoras funcionan igual:</p>
    ${pasos([
      'Completa los datos. El resultado aparece apenas están todos; no hay que tocar un botón para calcular.',
      'Usa <b>Cargar ejemplo</b> para ver datos de prueba y <b>Limpiar</b> para borrar.',
      'Bajo el resultado aparece la referencia 📘 al pliego y punto que se aplicó.',
      `Con <b>🕘 Guardar en historial</b> lo guardas para abrirlo después con los mismos datos. Ver ${ver('historial', 'Historial')}.`,
      `Con <b>📁 Guardar en la ficha de un cliente</b> queda una copia en el historial de su instalación. Ver ${ver('clientes', 'Clientes')}.`,
    ])}
    <h3>Qué hacer para que cumpla</h3>
    <p>Cuando un resultado sale en rojo (no cumple), debajo aparece un recuadro que explica qué significa, <b>qué cambiar con valores ya calculados</b> (por ejemplo, la sección de cable que deja la caída bajo el 3 %, el largo de barra que baja la resistencia de tierra o los kvar que llevan el factor de potencia a 0,93) y el punto del pliego. Aparece en caída de tensión, factor de potencia, protección y conductor, TT y TN, puesta a tierra, ducto y bandeja, aislación, fotovoltaica, baterías, selectividad, paso y contacto, árbol de tableros, memoria e informes de verificación.</p>
    ${tip('En caída de tensión, sección de conductor y conductor vs protección puedes elegir mm² (IEC) o AWG / kcmil.')}`,
  },
  {
    id: 'grupo-electrogeno', icon: '⛽', titulo: 'Grupo electrógeno', rutas: ['grupo-electrogeno'],
    html: `<p>Dimensiona el grupo de respaldo o de emergencia y revisa lo que pide la norma: régimen y clase de desempeño de ISO 8528, sistema de emergencia del RIC N°08, operación en paralelo (RIC N°09 y RGR N°05/2020), emisiones y ruido (DS 38/2020 y DS 38/2011 del MMA), estanque (DS 160) y sala (OGUC).</p>
    ${pasos([
      'Abre Calculadoras › Respaldo y emergencia › <b>Grupo electrógeno</b>.',
      'Elige el <b>grupo de consumos del RIC N°08</b> (0, 1 o 2, según cuánto tiempo toleran sin energía), el <b>régimen</b> (ESP para respaldo, PRP o COP si trabaja a diario) y la <b>clase de desempeño</b> G1, G2 o G3.',
      'Escribe la <b>carga máxima simultánea</b> en kW y su factor de potencia, la reserva y, si hay, el <b>motor mayor</b> que parte con el grupo y su tipo de partida.',
      'Escribe la <b>altura</b> y la temperatura de la sala. Si tienes la tabla de pérdida del fabricante, pon ese porcentaje; si no, la app lo estima.',
      'La app da el grupo comercial en kVA y kW, la caída de tensión al partir el motor, el estanque, el ruido en la casa más cercana y la lista de requisitos de la sala, la transferencia y las emisiones.',
    ])}
    ${lista([
      'En emergencia el estanque alcanza al menos para 120 minutos a plena carga (RIC N°08, 8.8.2), y la transferencia es automática en los grupos 1 y 2 (8.8.1).',
      'Los consumos del grupo 2 no toleran ningún corte: además del grupo necesitan una UPS.',
      'Si la partida de un motor obliga a un grupo mucho más grande, prueba con partidor suave o variador, o pide un alternador más grande con el mismo motor diésel.',
      'El ruido se calcula en campo libre desde el dato de la ficha. De noche el límite es más bajo, y un grupo de emergencia puede partir a cualquier hora.',
    ])}
    ${ir('grupo-electrogeno', 'Abrir Grupo electrógeno')}`,
  },
  {
    id: 'iluminacion-emergencia', icon: '🚪', titulo: 'Alumbrado de emergencia', rutas: ['iluminacion-emergencia'],
    html: `<p>Calcula cuántos equipos de emergencia necesitas para la iluminancia mínima de la tabla 8.3 del RIC N°08 y lista los puntos donde el 10.7 pide uno.</p>
    ${pasos([
      'Abre Calculadoras › Respaldo y emergencia › <b>Alumbrado de emergencia</b>.',
      'Elige el <b>recinto</b> (define la autonomía de 1 o 2 h) y la <b>zona</b>: vía de evacuación (1 lux en el eje), local antipánico (0,5 lux) o trabajo riesgoso (10 % de la iluminación normal, mínimo 15 lux).',
      'Escribe el largo (y el ancho del local), el <b>flujo del equipo en modo emergencia</b> y la altura de montaje.',
      'Agrega cuántos extintores, puertas de salida, escaleras, cambios de nivel, giros, cruces y tableros hay: en cada uno va un equipo. Junto a extintores, alarmas, escaleras y cambios de nivel, a no más de 2 m medidos en horizontal.',
    ])}
    ${lista([
      'El cálculo es punto por punto con una óptica genérica (lambertiana), del lado seguro. Para el proyecto confírmalo con la fotometría del fabricante.',
      'Junto a extintores, alarmas y tableros se piden 5 lux; la app revisa si el equipo los da justo debajo.',
      'Con el alto del pictograma calcula hasta qué distancia se identifica la señal de salida (d = 200 · p con luz interna).',
      'Compara la intensidad del equipo con el límite de deslumbramiento de la tabla 8.4, según la altura de montaje.',
      'Abajo trae lo que pide el RIC N°08 (9.11) para la <b>red inerte de bomberos</b> en edificios de 5 o más niveles.',
    ])}
    ${ir('iluminacion-emergencia', 'Abrir Alumbrado de emergencia')}`,
  },
  {
    id: 'v2g', icon: '🔁', titulo: 'Vehículos que inyectan a la red (V2G)', rutas: ['v2g'],
    html: `<p>Para cargadores bidireccionales que entregan energía del vehículo a la red de distribución. Reúne lo que piden el RIC N°15 (sección 17), la norma técnica de Netbilling y la RGR N°01/2024.</p>
    ${pasos([
      'Abre Calculadoras › Otras instalaciones › <b>Vehículo que inyecta a la red (V2G)</b>.',
      'Elige si el empalme es de baja o media tensión, y escribe cuántos cargadores pueden inyectar y la potencia máxima de cada uno (sale de su ficha).',
      'Suma la otra generación del mismo empalme, por ejemplo paneles solares, y la capacidad del empalme. Si hay un equipo limitador, escribe la inyección máxima.',
      'La app da la capacidad instalada, el plazo de respuesta de la distribuidora, los equipos que tiene que llevar, los ajustes de la protección RI en volts y las pruebas al conectar.',
    ])}
    ${lista([
      'Con empalme monofásico la capacidad instalada tiene que ser menor a 10 kW, y la inyección siempre menor a la capacidad del empalme. Si no se cumple, la app dice qué cambiar.',
      'La capacidad instalada suma todos los cargadores que pueden inyectar, aunque no lo hagan a la vez.',
      'El RIC y la RGR N°01/2024 no dicen cómo se combinan el TE6 del cargador y el TE4 de la inyección: la app lo marca como punto por confirmar con la SEC.',
    ])}
    <p>El trámite completo está en ${ver('tramites', 'Trámites SEC')}, en Conexión net billing.</p>
    ${ir('v2g', 'Abrir V2G')}`,
  },
  {
    id: 'it-medico', icon: '🩺', titulo: 'Sistema IT médico', rutas: ['it-medico'],
    html: `<p>Dimensiona el esquema IT de los recintos médicos del grupo 2, como pabellones y cuidados intensivos: transformadores de aislación, vigilantes, circuitos y equipotencial (RIC N°11, 3.8.3, 3.8.4 y 3.9).</p>
    ${pasos([
      'Abre Calculadoras › Otras instalaciones › <b>Sistema IT médico</b>.',
      'Elige el tipo de sala, cuántas hay iguales y cuántos pacientes se atienden en cada una (mesas, camas o sillones).',
      'Escribe los equipos que funcionan sobre un mismo paciente con <b>+ Agregar equipo</b>: qué es cada uno, su potencia en VA y la cantidad. Los que no van en el IT (mesa de operaciones, rayos X, equipos de 5 kVA o más y no críticos) quedan aparte, con lo que pide el RIC para ellos.',
      'Ajusta la simultaneidad y la reserva. La app da cuántos transformadores van y de qué tamaño, su circuito, los enchufes mínimos, las alarmas y las pruebas.',
      'Escribe la distancia al equipo más lejano (25 m como máximo) y el largo del conductor equipotencial (0,2 Ω como máximo) para revisarlos.',
    ])}
    ${lista([
      'El RIC no da un método para la potencia del transformador: la simultaneidad, la reserva y los tamaños comerciales son criterio, y la app lo dice en el resultado.',
      'Las potencias del ejemplo son de muestra. Usa las de la placa de cada equipo.',
      `Las reglas de cada grupo de salas están en la ficha Recintos asistenciales de ${ver('zonas', 'Zonas de seguridad')}.`,
    ])}
    ${ir('it-medico', 'Abrir Sistema IT médico')}`,
  },
  {
    id: 'calidad', icon: '⚖️', titulo: 'Balance de fases, armónicos, factor de potencia y DPS', rutas: ['balance-fases', 'armonicos', 'compensacion', 'dps'],
    html: `<p>Cuatro herramientas para el tablero, en Calculadoras › Tableros, calidad y eficiencia y en Protecciones.</p>
    ${pasos([
      '<b>Balance de fases:</b> escribe los circuitos monofásicos con su potencia separados por punto y coma, por ejemplo «Cocina 3500 R; Enchufes 1,5 kW S; Termo 12 A T». La letra final es la fase actual (opcional). La app propone la repartición entre R, S y T con menos desequilibrio, dice qué circuitos cambiar y calcula la corriente del neutro (RIC N°10, 5.1.1.5).',
      '<b>Armónicos y neutro:</b> con la corriente de fase y el porcentaje de tercer armónico calcula la corriente del neutro (IN = 3 · h3 · Ib), por qué corriente se elige el cable (IEC 60364-5-52, anexo E) y el neutro mínimo: 50 % mayor que la fase con cargas no lineales sin filtros (RIC N°04, 5.3; RIC N°03, 6.4.3).',
      '<b>Compensación de reactivos:</b> con los kWh y kvarh de la boleta (o los kW y el cos φ medidos) calcula el cos φ medio, el recargo (1 % por cada 0,01 bajo 0,93, salvo en tarifas residenciales), cuánto se paga al año y el banco de condensadores normalizado, con sus escalones si conviene automático y la corriente de sus conductores (135 %, RIC N°07). Dibuja el esquema del banco de compensación: protección y desconexión general, y por escalón su automático, contactor y condensador, con el regulador de FP; se puede guardar como imagen.',
      '<b>Protección contra sobretensiones (DPS):</b> con el esquema de tierra, si hay pararrayos o línea aérea y equipos sensibles, da el tipo de DPS, Iimp, In, Uc, Up, la conexión y la sección de los cables, y avisa cuando el RIC lo exige: tierra de servicio sobre 20 Ω por el punto 6.2.2 del RIC N°06, ascensores y centros de datos (RIC N°11, 8.3.12 y 9.5.3.3), centros de control de motores (RIC N°07, 5.6.2.10) y recarga pública de vehículos (RIC N°15, 12.7).',
    ])}
    ${lista([
      'El RIC no fija un porcentaje de desequilibrio: la app usa 10 % como meta, y puedes cambiarla.',
      'El tercer armónico se mide con un analizador de redes. Con más de 33 % el neutro lleva casi tanta o más corriente que las fases.',
      'En TT el DPS va antes del diferencial, conectado 3+1 (fases a neutro y un chispero entre neutro y tierra).',
    ])}
    ${ir('balance-fases', 'Abrir Balance de fases')}`,
  },
  {
    id: 'ric14', icon: '🌿', titulo: 'Eficiencia energética (RIC N°14)', rutas: ['ric14'],
    html: `<p>Revisa si un edificio nuevo está obligado por el RIC N°14 y te dice lo que pide. Está en Calculadoras › Tableros, calidad y eficiencia.</p>
    ${pasos([
      'Elige el <b>uso</b> y escribe la <b>superficie construida</b>. Los edificios residenciales y de oficinas de menos de 2.500 m² quedan exentos (2.3.1); en residencial, también las viviendas de menos de 300 m² y los espacios comunes de edificios de menos de 5 pisos o 1.000 m² (2.3.2 y 2.3.3).',
      'Si ya tienes la memoria, escribe la <b>caída</b> de los alimentadores y de los ramales: el RIC N°14 pide 2 % y 3 % (5.1), más que el 3 % y 5 % del RIC N°03.',
      'Con la superficie con sensores, la de estacionamientos y los metros de rieles, la app da los sensores de presencia (zonas de hasta 200 m²), las zonas de estacionamiento (hasta 350 m²) y la potencia de los rieles (100 W/m).',
      'Marca los consumos que hay: la app arma la lista de mediciones separadas (5.2) y las exigencias de control del alumbrado interior y exterior (5.3).',
    ])}
    ${lista([
      'En la <b>memoria de cálculo</b> marca «Edificio obligado por el RIC N°14» en los datos generales: los alimentadores se revisan con 2 % acumulado y cada circuito con 3 %, sin pasar el 5 % total.',
      'En hospitales se aplica ANSI/ASHRAE/IES 90.1 (5.4).',
    ])}
    ${ir('ric14', 'Abrir Eficiencia energética')}`,
  },
  {
    id: 'selectividad', icon: '🪜', titulo: 'Selectividad de protecciones', rutas: ['selectividad'],
    html: `<p>Revisa si ante una falla en un circuito abre solo su protección y no la del tablero de arriba (RIC N°10, 5.1.4.2). Sobre 20 kW o en media tensión la memoria debe incluir este estudio (RIC N°18, 6.2.3.2.8).</p>
    ${pasos([
      'Abre Calculadoras › Protecciones › <b>Selectividad de protecciones</b>.',
      'Elige la protección de <b>aguas arriba</b> (general del tablero o del alimentador): automático modular con su curva, caja moldeada termomagnética con Ir e Im, o relé electrónico con largo retardo, corto retardo (Isd y tsd) e instantáneo.',
      'Elige la protección de <b>aguas abajo</b> (el circuito) y escribe el <b>cortocircuito</b> en el tablero donde está. Lo sacas de «Cortocircuito en un punto» o de la memoria de cálculo.',
      'La app dibuja las dos curvas tiempo-corriente y te dice si la selectividad es total, parcial (hasta qué corriente Is) o nula. Si no cumple, el recuadro «Qué hacer» propone curva D, un automático mayor o un general con corto retardo.',
      'Marca <b>diferenciales en serie</b> para revisar que el de arriba sea temporizado (tipo S) y tenga al menos 3 veces la sensibilidad del de abajo.',
    ])}
    ${lista([
      'Entre dos automáticos modulares, la selectividad por corriente llega como máximo hasta el magnético de arriba: un C32 sobre un C16 es selectivo hasta 160 A; con D32, hasta 320 A.',
      'Las curvas son típicas según IEC 60898-1 e IEC 60947-2. Para la memoria adjunta las curvas o tablas de selectividad del fabricante: entre protecciones de la misma marca suele haber selectividad por energía más allá del magnético.',
    ])}
    ${ir('selectividad', 'Abrir Selectividad de protecciones')}`,
  },
  {
    id: 'paso-contacto', icon: '🚶', titulo: 'Tensiones de paso y contacto', rutas: ['paso-contacto'],
    html: `<p>En toda instalación con transformador de media tensión la malla de tierra debe asegurar que una persona que camina o toca una estructura durante una falla no reciba una tensión peligrosa (RIC N°06, anexo 6.1). La app lo calcula con IEEE Std 80.</p>
    ${pasos([
      'Abre Calculadoras › Puesta a tierra › <b>Tensiones de paso y contacto</b>.',
      'Toca <b>🪨 Traer del SEV</b>: la app toma las capas de tu último sondeo y calcula la resistividad equivalente para la malla (Burgsdorf-Yakobs). La capa 1, la que queda bajo la gravilla, se usa para Cs. Si la memoria tiene una malla diseñada, también trae sus medidas, conductor, barras y corriente de falla. Cada dato traído muestra de dónde vino (↳) y lo puedes cambiar.',
      'Completa la capa de gravilla si la hay y la duración de la falla. Escribe la falla fase-tierra en media tensión que informa la distribuidora (3I0) y, si los tienes, el factor de división Sf y la X/R o el Df: la app calcula la corriente que de verdad entra a la malla, IG = Df · Sf · 3I0 (IEEE 80, ec. 63, 64 y 79). En blanco quedan en 1, del lado seguro.',
      'Escribe o ajusta las medidas de la malla: largo, ancho, retícula, profundidad, conductor y barras verticales. Si la ρ vino del SEV, se recalcula sola al cambiar el largo, el ancho o la profundidad.',
      'La app compara la tensión de contacto (Em) y de paso (Es) de la malla con las tolerables para un cuerpo de 50 o 70 kg. Usa 50 kg salvo que el mandante o el revisor acepten 70 kg: el RIC N°06 da las dos fórmulas e IEEE 80 toma 50 kg como el caso conservador.',
      'Lee <b>⚖️ Revisa el criterio</b>: avisa si usaste 70 kg (y cuánto baja la tolerable con 50 kg), que la gravilla solo cuenta si se construye y se mantiene (y la tolerable sin ella), si la corriente no tiene factor de división y si el terreno tiene capas muy distintas.',
      'Si no cumple, <b>Qué hacer para que cumpla</b> va en orden: 1) confirma IG y ts con la distribuidora (la app dice con cuánta corriente o tiempo cumpliría), 2) fija el criterio de 50 o 70 kg y la gravilla, 3) recién ahí la retícula o las barras en el perímetro (con el resultado para 50 kg si usaste 70), 4) con capas muy distintas, respalda el diseño en un programa multicapa.',
    ])}
    ${lista([
      'La malla es <b>una sola por proyecto</b>: sus medidas son las mismas en el SEV, aquí y en la memoria. Si cambias una en cualquier pantalla, las otras la toman. El ejemplo de IEEE 80 usa su propia malla; con Limpiar vuelves a la del proyecto.',
      'Sirve para diseñar la malla sin pasar por la memoria: entrega la resistencia por Schwarz (con Sverak para comparar) y la compara con 5 Ω (RIC N°06, 6.7.3). Con <b>📤 Llevar esta malla a la memoria de cálculo</b> la pasas a la memoria cuando la necesites.',
      'En la <b>memoria de cálculo</b>, al marcar subestación propia y escribir la corriente de falla, la sección de puesta a tierra calcula también paso y contacto y los agrega al PDF.',
      'Con su ejemplo (el B.1 de IEEE 80: 3.180 A con Sf 0,6, o sea IG 1.908 A) la malla de 70 × 70 m da 1.002 V de contacto contra 838 V tolerables: no cumple, y achicando la retícula sí. Esa corriente es del ejemplo: para diseñar usa la de la distribuidora.',
      'Las fórmulas son las de IEEE 80 para suelo uniforme, retícula de 2,5 m o más, profundidad de 0,25 a 2,5 m y n hasta 25. Fuera de ese rango o con capas muy distintas el resultado es orientativo: el diseño final conviene contrastarlo en un programa de mallas multicapa (ETAP, CYMGrd, CDEGS u otro).',
    ])}
    ${ir('paso-contacto', 'Abrir Tensiones de paso y contacto')}`,
  },
  {
    id: 'circuitos', icon: '⚖️', titulo: 'Circuitos y leyes de la electricidad', inicio: 'aprender',
    rutas: ['leyes', 'ficha-cc', 'ficha-ca', 'serie-paralelo', 'codigo-colores', 'rlc', 'estrella-triangulo', 'kirchhoff', 'joule', 'faraday'],
    html: `<p>Están en Aprender › <b>Circuitos CC y CA</b>. Sirven para entender y resolver circuitos de corriente continua y alterna, desde una resistencia hasta una red con varias fuentes.</p>
    <h3>Leyes de la electricidad en terreno</h3>
    <p>Una ficha con Ohm, las dos leyes de Kirchhoff, Joule, superposición, Thévenin, Faraday, Lenz y potencia en alterna. Cada ley trae su fórmula, la idea en pocas líneas, un caso real de terreno y el enlace a la calculadora donde se usa. Las fichas de <b>corriente continua</b> y <b>alterna</b> tienen la teoría más completa.</p>
    <h3>Serie y paralelo: R, C y L (armador de circuitos mixtos)</h3>
    ${pasos([
      'Elige el elemento: <b>Resistencias</b>, <b>Condensadores</b> o <b>Bobinas</b>.',
      'En <b>Serie</b> o <b>Paralelo</b> escribe los valores separados por espacio (acepta k y M: 4,7k = 4.700).',
      'Para un circuito mixto toca <b>Mixto (armar)</b>. Toca un elemento del esquema y usa <b>＋ En serie con…</b>, <b>＋ En paralelo con…</b>, <b>Cambiar</b> o <b>Quitar</b>. Sin nada seleccionado, el elemento nuevo se agrega con todo el circuito. También puedes escribirlo: + es serie, // es paralelo y los paréntesis agrupan.',
      'Si escribes la tensión aplicada, ves cómo se reparte en cada elemento: tensión, corriente y potencia en resistencias; carga y energía en condensadores; reactancia a 50 Hz en bobinas.',
    ])}
    <p>El resultado trae el esquema dibujado, el equivalente y el <b>paso a paso</b> de la reducción. Por ejemplo, 100 + (220 // 330) da 132 Ω en el paralelo y 232 Ω en total.</p>
    <h3>Impedancia y circuitos RLC mixtos</h3>
    ${pasos([
      'En <b>Serie</b> o <b>Paralelo</b> escribe R, L y C (deja en blanco el que no está).',
      'Para combinar varias R, L y C toca <b>Mixto (armar)</b>. Elige <b>Resistencia R</b>, <b>Bobina L</b> o <b>Condensador C</b>, escribe el valor y toca <b>＋ Agregar</b>.',
      'Toca un elemento del esquema para agregarle otro <b>en serie</b> o <b>en paralelo</b>, <b>Cambiar</b> su tipo o valor, o <b>Quitar</b>lo. Sin nada seleccionado, el elemento nuevo va con todo el circuito.',
      'Para cambiar un elemento de lugar, selecciónalo y toca <b>Mover</b>. Después toca el elemento junto al que va y elige <b>En serie con…</b> o <b>En paralelo con…</b> (o ponlo con todo el resto).',
      'También puedes escribirlo: cada elemento con su letra (R en Ω, L en mH, C en µF), + es serie, // es paralelo y los paréntesis agrupan. Por ejemplo, (R30 + L127) // C40.',
    ])}
    <p>El resultado trae la impedancia en forma polar y rectangular, el factor de potencia, la corriente, P, Q y S, el paso a paso con números complejos y la tensión, corriente (con su ángulo) y potencia de cada elemento. Con el ejemplo, un motor pequeño (30 Ω y 127 mH, cos φ 0,6) con un condensador de 40 µF en paralelo a 220 V queda en 79,857 Ω ∠ 16° con cos φ 0,961, y la corriente de la red baja de 4,407 A a 2,755 A.</p>
    <h3>Kirchhoff, superposición y Thévenin</h3>
    <p>Con <b>Armar mi circuito</b> resuelves cualquier red de resistencias y fuentes, aunque tenga varias mallas:</p>
    ${pasos([
      'Ponle nombre a cada punto de unión (A a F) y usa 0 V como referencia (tierra o negativo común).',
      'Elige <b>Resistencia</b>, <b>Fuente de tensión</b> o <b>Fuente de corriente</b>, indica entre qué nodos va (en una fuente de tensión, el polo + y el polo −) y su valor. Toca <b>＋ Agregar</b>. Con ✕ quitas un elemento.',
      'La app muestra la tensión de cada nodo, la corriente y potencia de cada elemento, la comprobación de Kirchhoff en cada nodo y el balance de potencias.',
      'Elige dos nodos en <b>Thévenin entre el nodo</b> y <b>y el nodo</b> para ver Vth, Rth, la corriente de Norton y la potencia máxima que recibiría una carga.',
    ])}
    ${lista([
      'Una corriente negativa significa que circula al revés. En una fuente, potencia negativa es que está recibiendo energía (por ejemplo, una batería cargándose).',
      'Para el Thévenin que ve una carga, quita esa resistencia y elige sus dos nodos: Vth queda como la tensión en vacío.',
      '<b>Dos fuentes y una carga</b> resuelve el caso típico (cargador y batería, o dos rectificadores en paralelo) por los tres métodos: Kirchhoff, superposición y Thévenin. Con su ejemplo (12 V con 2 Ω, 6 V con 4 Ω y carga de 8 Ω) el nodo A queda en 8,571 V, la carga lleva 1,071 A y la fuente de 6 V recibe 3,857 W. El Thévenin visto desde la carga es 10 V con 1,333 Ω.',
      '<b>Empezar de cero</b> vacía el circuito y <b>Circuito de ejemplo</b> carga ese mismo circuito armado elemento por elemento.',
    ])}
    <h3>Ley de Joule</h3>
    <p>Calcula el calor en <b>Una unión o contacto</b> (con su resistencia en mΩ) o en <b>Un cable</b> (largo, sección y sistema), con la energía perdida al día y al mes y su costo. Ejemplo: una unión floja de 50 mΩ con 20 A disipa 20 W; con 8 horas de uso al día pierde 4,8 kWh al mes. Sobre 5 W en una unión, la app te avisa que hay riesgo de incendio.</p>
    <h3>Ley de Faraday</h3>
    <p><b>Espiras de una bobina:</b> con la tensión, la frecuencia, la sección del núcleo y la inducción B calcula cuántas espiras lleva (220 V, 50 Hz, 10 cm² y 1,2 T dan 826 espiras). <b>Relación de un transformador:</b> con las espiras del primario y del secundario calcula la tensión y la corriente del otro lado.</p>
    <h3>Otras de esta sección</h3>
    <p><b>Código de colores</b> de resistencias de 4 y 5 bandas y <b>Estrella y triángulo</b> (conversión Y-Δ y cargas trifásicas).</p>
    ${tip('Estas calculadoras usan elementos ideales y circuitos lineales. Para la caída de tensión y el cortocircuito de una instalación real usa las calculadoras de esas secciones.')}
    ${ir('leyes', 'Abrir Leyes de la electricidad')}`,
  },
  {
    id: 'historial', icon: '🕘', titulo: 'Historial de cálculos', rutas: ['historial'],
    html: `<p>Cada calculadora tiene <b>🕘 Guardar en historial</b>. En Inicio, al final de «Usados hace poco», <b>🕘 Historial de cálculos</b> muestra todo lo que guardaste, por fecha, con un resumen de los datos. Tócalo para volver a abrir la calculadora con esos mismos datos.</p>
    <p>El historial entra en el ${ver('respaldo', 'respaldo')}.</p>
    ${ir('historial', 'Abrir Historial')}`,
  },
  {
    id: 'motores', icon: '🎛', titulo: 'Motores y transformadores', inicio: 'motores', rutas: ['comandos'],
    html: `<p>Herramientas para dimensionar, revisar y mantener motores monofásicos y trifásicos, sus tableros y transformadores (RIC N°07 y N°17).</p>
    <h3>Esquemas de comandos</h3>
    <p>15 circuitos de fuerza y mando dibujados (partida directa, inversión de giro, estrella-triángulo, bombas, secuencias…). Cada uno trae su lógica paso a paso, una calculadora para dimensionarlo con kW, HP o corriente de placa, materiales, pruebas antes de entregar y fallas comunes. Incluye además un <b>checklist de protecciones</b>, una <b>guía de fallas</b> por síntoma y <b>tablas y símbolos</b>.</p>
    <h3>Alimentador de un grupo de motores</h3>
    <p>Para el cable que alimenta varios motores, con otras cargas o sin ellas (RIC N°07, 5.5.5 a 5.5.7).</p>
    ${pasos([
      'Abre Motores › <b>Alimentador de un grupo de motores</b>. Elige el sistema y si el tramo es alimentador o subalimentador.',
      'Llena una fila por cada tipo de motor y suma más con <b>+ Agregar motor</b>: cantidad, corriente de la placa, régimen y partida. Si no tienes la corriente, la app la estima con la potencia y te avisa.',
      'Si hay motores que nunca funcionan a la vez por un enclavamiento, ponlos en grupos distintos (A, B o C): la app calcula cada caso y usa el mayor.',
      'Agrega las otras cargas del mismo cable y el largo. La app da la corriente, la sección con su caída de tensión, el calibre de la protección y la corriente al partir el motor que más pide.',
    ])}
    <h3>Conexiones y placa de bornes</h3>
    <p>En Motores › <b>Conexiones y planos de mando</b> están dibujadas las placas de bornes: a qué borne llega cada fase (L1 azul, L2 negro, L3 rojo, RIC N°04), dónde van las pletinas y qué bornes quedan libres.</p>
    ${lista([
      '<b>Motor de 6 bornes:</b> estrella (W2-U2-V2 unidos) cuando la red es la tensión mayor de la placa, y triángulo (U1-W2, V1-U2, W1-V2) cuando es la menor. Una placa 220/380 V va en estrella en red de 380 V; una 380/660 V va en triángulo y admite partida estrella-triángulo.',
      '<b>Dahlander de par constante o variable (Δ/YY, Y/YY):</b> en baja la red entra a 1U-1V-1W y 2U-2V-2W quedan libres; en alta la red entra a 2U-2V-2W y se unen 1U-1V-1W.',
      '<b>Dahlander de potencia constante (YY/Δ):</b> al revés: en baja la red entra a 1U-1V-1W y se unen 2U-2V-2W; en alta la red entra a 2U-2V-2W y 1U-1V-1W quedan libres.',
      '<b>Dos devanados separados:</b> la red entra al devanado de la velocidad elegida y el otro queda libre, sin puentes. Nunca se energizan los dos a la vez.',
    ])}
    <p>Las marcas son las de la IEC 60034-8 (en dos velocidades, la cifra va antes de la letra y crece con la velocidad). Más abajo hay una guía de motores de dos velocidades: cómo reconocerlos, un relé térmico por velocidad (RIC N°07, 5.3.1 y 5.6.1.7) y por qué no se pasa de alta a baja con el motor girando rápido.</p>
    ${tip('La posición física de los bornes de dos velocidades cambia según el fabricante: guíate por las marcas y por el esquema de la tapa de la caja de bornes.')}
    ${tip('El <b>Checklist de mantenimiento</b> queda guardado en el teléfono, con las 5 reglas de oro del RIC N°17.')}`,
  },
  {
    id: 'automatizacion', icon: '🤖', titulo: 'Automatización', inicio: 'automatizacion',
    html: `<p>Instrumentación, PLC, comunicaciones, neumática e hidráulica. Las calculadoras se usan igual que las demás (ver ${ver('calculadoras', 'Calculadoras')}) y las guías traen tablas, símbolos y diagramas para consultar en terreno.</p>
    ${lista([
      '<b>Señales 4-20 mA y 0-10 V:</b> escala entre señal, valor del proceso y cuentas del PLC, con tabla de calibración.',
      '<b>PT100 y termocuplas:</b> temperatura desde la resistencia o los mV, con tolerancia por clase y compensación de unión fría.',
      '<b>Conexión de transmisores de temperatura:</b> elige el modelo y el sensor, y conecta por el número de borne del dibujo. La numeración cambia con la marca: si la tuya no está en la lista, usa el esquema de su etiqueta.',
      '<b>ISA 5.1:</b> escribe un tag (por ejemplo TIC-101) y la app te dice qué significa. También trae los símbolos del P&ID y qué lleva un diagrama de lazo.',
      '<b>Sistemas PLC:</b> partes, direcciones por marca, sensores PNP/NPN, transmisores de 2, 3 y 4 hilos y diagramas ladder.',
      `<b>${ver('redes', 'Redes industriales')}:</b> fichas con dibujos para armar, revisar y reparar la comunicación entre PLC, pantallas, variadores y medidores.`,
      '<b>Direcciones IP y Modbus:</b> la calculadora de subred, de registros y del tiempo que tarda cada consulta.',
    ])}`,
  },
  {
    id: 'redes', icon: '📡', titulo: 'Redes industriales', rutas: ['redes'],
    html: `<p>Doce fichas para armar, revisar y reparar la red de un PLC. Cada una trae dibujos, datos clave, pasos, fallas típicas y lo que pide el RIC.</p>
    <h3>Qué trae</h3>
    ${lista([
      '<b>Lo básico:</b> topologías, direcciones IP, y cables y conectores (RJ45, PROFINET y DB9).',
      '<b>Protocolos:</b> PROFINET, PROFIBUS DP, RS-485 y Modbus RTU, Modbus TCP, redes de sensores (AS-i, IO-Link, HART, PROFIBUS PA, DeviceNet y CANopen) y datos a la nube.',
      '<b>En terreno:</b> comparar protocolos, diagnóstico con lista de revisión, y cuatro casos completos: una máquina, medidores de energía, un panel con dos PLC, e inversores fotovoltaicos con límite de inyección.',
    ])}
    <h3>Las herramientas</h3>
    ${lista([
      '<b>Prueba una falla</b> (Topologías de red): toca un cable o un equipo del dibujo y la app dice quién queda sin comunicación.',
      '<b>¿Se ven estos dos equipos?</b> (Direcciones IP): escribe las dos IP y elige la máscara. Si no se ven, dice por qué.',
      '<b>¿A qué distancia de la fuerza?</b> (Cables y conectores): la separación entre el cable de datos y los de fuerza, según la pantalla, la canalización y los circuitos.',
      '<b>¿Cuántos segmentos necesitas?</b> (PROFIBUS DP): repetidores y terminadores según la velocidad, el largo y los equipos.',
      '<b>Arma un mensaje Modbus</b> (Modbus TCP y mensajes): escribe el registro como sale en el manual y la app muestra los bytes que viajan por TCP y por RTU.',
      '<b>Compara dos</b> (Comparar protocolos): elige lo que necesitas resolver, o dos redes, y míralas lado a lado.',
      '<b>Busca la falla</b> (Diagnóstico de redes): elige la red y el síntoma, y revisa los puntos en orden.',
    ])}
    <h3>Cómo se usan</h3>
    ${pasos([
      'Pestaña 🧮 Calcular › Automatización › <b>Redes industriales</b>. Busca por palabra (terminador, GSD, 169.254) o toca una ficha. También las encuentras con el buscador del inicio.',
      'Mira el dibujo y los datos clave. Los títulos con flecha se tocan para abrir el detalle.',
      'Toca <b>🖼 Guardar o compartir lámina</b> para mandar la ficha completa como imagen, o dejarla en el teléfono.',
    ])}
    <p>El RIC no trata los protocolos industriales, y las fichas lo dicen. Los datos salen de las guías oficiales de cada red, que están en <b>Fuentes de esta ficha</b>. Lo que sí pide el RIC, como separar los datos de la fuerza o la parada de emergencia, lleva su punto. Lo que no es texto del RIC lleva la etiqueta <b>Criterio</b>, <b>Analogía</b> o <b>En la app</b>.</p>
    ${tip('Antes de cambiar algo en una red en marcha, guarda un respaldo del proyecto y avisa a la operación: un variador puede detenerse al perder la comunicación.')}
    ${ir('redes', 'Abrir Redes industriales')}`,
  },
  {
    id: 'normativa', icon: '📚', titulo: 'Normativa y preguntas RIC', inicio: 'normativa', rutas: ['norma', 'preguntas', 'biblioteca', 'norma-aplica', 'empalmes'],
    html: `<h3>Preguntas RIC</h3>
    <p>Escribe tu duda con palabras simples (por ejemplo "altura enchufes baño") y la app busca en el texto de los 19 pliegos RIC y las instrucciones RGR, sin internet. Muestra el pliego y el número de punto; toca <b>Ver punto completo</b> para leerlo entero. También puedes buscar desde el inicio.</p>
    <h3>Biblioteca</h3>
    <p>Los pliegos RIC, las instrucciones RGR y otros documentos, con enlace al PDF oficial de la SEC (ese enlace sí necesita internet). Busca por tema para ver qué pliego trata lo que necesitas.</p>
    <h3>¿NCh 4/2003 o RIC?</h3>
    <p>Responde las preguntas sobre el permiso de edificación y la app te dice qué norma aplica a la obra.</p>
    <h3>Empalmes por distribuidora</h3>
    <p>Estándares de empalme de cada distribuidora (RIC N°01).</p>
    <h3>Tablas rápidas</h3>
    <p>Grado IP, colores de conductores, tabla AWG vs mm² y diámetros de tuberías, para consultar en terreno. Están en la pestaña 📚 Norma.</p>`,
  },
  {
    id: 'terreno', icon: '🔧', titulo: 'Terreno y mantenimiento', inicio: 'terreno', rutas: ['terreno', 'fallas-casa', 'mant-plan', 'mant-calendario', 'termografia'],
    html: `<h3>Fallas domiciliarias</h3>
    <p>Elige el síntoma (salta el diferencial, parte de la casa sin luz, enchufe caliente u olor a quemado, la tensión baja…) y la app te muestra las causas probables, cómo medir con multímetro o pinza, la solución y qué dice el RIC. Empieza siempre por las indicaciones de seguridad.</p>
    <p><b>📄 Informe para el cliente:</b> arma un PDF con tus datos y logo, el cliente, el problema informado, los pasos que marcaste en la guía, la medición de tensión con carga y su análisis, la causa encontrada, el trabajo realizado y las recomendaciones. Puedes guardarlo en la ficha del cliente.</p>
    <h3>Plan de mantenimiento</h3>
    <p>Rutinas por equipo (tablero, puesta a tierra, emergencia, motor, transformador y FV) con frecuencia y checklist que queda guardado.</p>
    <h3>Calendario de mantenimiento</h3>
    <p>Anota cada tarea periódica (ensayo de guantes, medición de tierra, prueba de emergencia, termografía…) con su frecuencia en meses y la fecha en que se hizo. La app calcula la próxima fecha, ordena por urgencia y te avisa en Inicio cuando hay tareas vencidas o que vencen en 15 días. Toca <b>✓ Hecha hoy</b> al terminar una.</p>
    <h3>Termografía</h3>
    <p>Con la diferencia de temperatura que mediste, la app te dice qué tan grave es la falla y qué hacer.</p>
    ${tip(`Los informes con PDF están en ${ver('informes', 'Informes de verificación')} e ${ver('iviv', 'Informe visual IVIV')}.`)}`,
  },
  {
    id: 'practica', icon: '🔧', titulo: 'Modo práctica', rutas: ['practica'],
    html: `<p>Instalaciones dibujadas donde montas, cableas, ajustas y mides sin riesgo. Si algo queda mal, el dibujo muestra qué pasa y la app te dice qué regla lo evita.</p>
    <h3>Las cuatro rutas</h3>
    <p>Cada ruta tiene su escena. Lo que falta se ve en línea punteada, y cada nivel terminado pone su pieza.</p>
    ${lista([
      '<b>Vivienda:</b> empalme y alimentador, puesta a tierra, tablero, interruptores 9/12 y 9/24, enchufes, baño, cocina, patio y pruebas de entrega.',
      '<b>Instrumentación:</b> una planta de agua potable rural. Símbolos ISA, transmisor de 2 hilos y su hoja del lazo, rango de 4 a 20 mA, lazo con HART, Pt100, caudal, detectores, válvulas, sintonía de un controlador y puesta en marcha.',
      '<b>Minería:</b> una mina chica de cobre. Subestación móvil, cable de arrastre, neutro con resistencia, correa transportadora, protecciones de su motor, bloqueo con candado, luz del túnel, bomba de drenaje, zonas con vapores inflamables y puesta en marcha.',
      '<b>Generación:</b> un valle nevado. Grupo electrógeno, transferencia y UPS del hospital, paneles, inversor y baterías de la escuela, y una central chica de agua con su toma, sus transmisores de nivel, su regulador de velocidad, el sincronismo y un disparo de dos de tres.',
    ])}
    <h3>Cómo se hace un nivel</h3>
    ${pasos([
      'Pestaña 📚 Norma › Aprender › <b>Modo práctica</b>. Elige la ruta y toca el nivel que sigue.',
      'Lee el encargo y sus datos. Cada nivel tiene de una a tres etapas.',
      'Trabaja sobre el dibujo: elige la pieza de cada recuadro, une dos bornes tocándolos o arrastrando de uno a otro, mueve los ajustes, haz las maniobras o pon los pasos en orden.',
      'Toca el botón de abajo para probar lo que hiciste y mira el dibujo: la corriente y las señales se mueven por donde pasan, y si algo quedó mal se nota. Abajo sale cada consecuencia con su regla, y con <b>Corregir</b> sigues desde donde estabas.',
      'Si no sale, toca <b>Pista</b>. Después de dos intentos aparece <b>Muéstrame cómo va</b>, que deja puesta la respuesta para que la mires y la pruebes.',
    ])}
    <h3>Estrellas y avance</h3>
    <p>Un nivel da 3 estrellas si sale a la primera y sin pistas, 2 con uno o dos tropiezos y 1 con más. Cada intento fallido y cada pista cuentan como un tropiezo, y <b>Muéstrame cómo va</b> cuenta como tres. Queda guardada tu mejor marca de cada nivel, que también entra en el ${ver('respaldo', 'respaldo')}.</p>
    <p>Los niveles se abren en orden. Si prefieres elegir, marca <b>Abrir todos los niveles, sin seguir el orden</b>. <b>Borrar mi avance en esta ruta</b> parte de cero solo en esa ruta.</p>
    <h3>De dónde salen las reglas</h3>
    <p>Las reglas del RIC llevan su pliego y su punto, revisados contra el PDF. Lo que el RIC no fija lleva la etiqueta <b>Criterio</b>. El RIC no trata los transmisores, el lazo de 4 a 20 mA ni la sintonía: por eso en Instrumentación casi todo es criterio, y cada caso lo dice.</p>
    <p>En Minería las reglas salen de la sección 13 del RIC N°11 y de los pliegos que la completan. Una faena minera cumple además el Reglamento de Seguridad Minera, que esta ruta no revisa.</p>
    <p>En Generación mandan los pliegos del RIC para el respaldo del hospital y las instrucciones RGR de la SEC para los paneles, las baterías y la central. La de centrales de agua no da márgenes para el sincronismo: se usan por analogía los de cogeneración (RGR N°05/2020, 18.4). La sintonía del regulador y la votación de dos de tres no están en esos textos y van como criterio.</p>
    ${tip('Son casos simplificados para aprender. No reemplazan un curso ni la supervisión de un instalador autorizado. En una instalación real manda el texto vigente del RIC y el manual del equipo.')}
    ${ir('practica', 'Abrir el modo práctica')}`,
  },
  {
    id: 'esquemas', icon: '🔌', titulo: 'Esquemas de conexión', rutas: ['esquemas'],
    html: `<p>Dibujos que muestran qué conductor va en cada borne, con los pasos para conectar, las pruebas antes de entregar y lo que pide el RIC con su punto.</p>
    <h3>Qué esquemas trae</h3>
    ${lista([
      '<b>Alumbrado y enchufes:</b> interruptor simple (9/12), doble (9/15) y de escalera (9/24), sensor de movimiento, fotocelda sola y con contactor, y enchufes de un circuito.',
      '<b>Conectar el instrumento para medir:</b> aislamiento, puesta a tierra con el 62 %, bucle de falla en TN-S y en TT, y diferencial.',
      '<b>Transmisores al PLC:</b> de 2, 3 y 4 hilos, con la fuente de 24 V y la entrada analógica.',
      '<b>Respaldo y autos eléctricos:</b> generador con transferencia manual, grupo con transferencia automática y cargador en modo 3.',
      '<b>Cámaras:</b> cámaras IP con switch PoE, grabador y UPS.',
    ])}
    <h3>Cómo se usan</h3>
    ${pasos([
      'Pestaña 🔧 Terreno › <b>Esquemas de conexión</b>. Busca por palabra (9/24, fotocelda, generador, 4-20) o toca un esquema. También los encuentras con el buscador del inicio.',
      'Lee el aviso del comienzo: dice si se trabaja sin tensión, si hay más de una fuente que cortar o si la medición se hace con tensión.',
      'Sigue los pasos con el dibujo a la vista y haz las pruebas de la lista antes de entregar.',
      'Toca <b>🖼 Guardar o compartir imagen</b> para mandar el dibujo o dejarlo en el teléfono.',
    ])}
    <p>Los mismos dibujos están en <b>¿Cómo se mide?</b> de los ${ver('informes', 'informes de verificación')}, en <b>Sistemas PLC</b> y en las calculadoras de grupo electrógeno, cargador de vehículo eléctrico, CCTV, aislamiento y lazo de 4-20 mA. Los circuitos de motores están en <b>Esquemas de comandos</b>.</p>
    <p>Cada regla del RIC lleva su punto, revisado contra el PDF. Las que sirven para cualquier circuito, como uniones, cajas, protecciones y conductores, están plegadas en <b>Reglas generales</b>: toca ese título para abrirlas. Lo que no es texto del RIC lleva la etiqueta <b>Criterio</b> (práctica recomendada) o <b>En la app</b> (cómo leer el dibujo).</p>
    ${tip('Los bornes cambian de nombre con la marca. Antes de conectar, compara el dibujo con el esquema impreso en el equipo: el del fabricante manda.')}
    ${ir('esquemas', 'Abrir Esquemas de conexión')}`,
  },
  {
    id: 'zonas', icon: '🚿', titulo: 'Zonas de seguridad', rutas: ['zonas'],
    html: `<p>Las zonas y volúmenes de seguridad que fija el RIC para cada tipo de instalación, en un solo lugar: dónde empieza y termina cada zona y qué se permite en ella (grado IP, interruptores, enchufes, canalizaciones, diferencial de 30 o 10 mA, tensión extra baja y equipotencial), siempre con el pliego y el punto.</p>
    <h3>Qué tipos de instalación trae</h3>
    ${lista([
      '<b>Viviendas, locales y oficinas:</b> baños y duchas (volúmenes 0 a 3), cocina, lavadero y gas (lavaplatos, 0,6 m de tuberías de gas, 0,15 m de ductos calientes), jardines infantiles y colegios (enchufes a 1,5 m), construcciones prefabricadas e instalaciones inteligentes (domótica).',
      '<b>Agua:</b> locales húmedos y mojados, piscinas y spas (zonas 0, 1 y 2) y fuentes (volúmenes 0 y 1).',
      '<b>Industria:</b> espacio de trabajo frente a tableros y salas eléctricas, subestaciones, ambientes explosivos (zonas 0, 1, 2 y 20, 21, 22), islas de combustible, construcciones agrícolas, grúas y polipastos, centros de datos y faenas mineras.',
      '<b>Edificios, espectáculos y publicidad:</b> ascensores y escaleras mecánicas, teatros y cines, recintos deportivos y letreros publicitarios.',
      '<b>Especiales y temporales:</b> recintos asistenciales (grupos 0, 1 y 2 y área del paciente), ferias, eventos y carros de comida, faenas provisionales, muelles, construcciones flotantes, cercos eléctricos, lugares públicos y carga de vehículos eléctricos.',
      '<b>Para cualquier instalación:</b> alcance de la mano (volumen de accesibilidad) y alturas y separaciones de líneas aéreas y canalizaciones.',
    ])}
    <h3>Cómo se usa</h3>
    ${pasos([
      'Pestaña 🔧 Terreno › Seguridad eléctrica › <b>Zonas de seguridad</b>. Busca por palabra (ducha, gas, ascensor, food truck, 10 mA) o toca una ficha. También la encuentras con el buscador del inicio.',
      'En baños, lavaplatos, piscinas, fuentes, islas de combustible y alcance de la mano, escribe la distancia y la altura del punto (por ejemplo, donde quieres poner un enchufe): la app dice en qué zona queda, qué se permite ahí y lo marca en el esquema.',
      'En tableros y subestaciones eliges la condición o la tensión y la app da el espacio libre, la zona alcanzable y la distancia de las barreras.',
      'En ferias y carros de comida eliges qué alimenta el circuito, dónde está y el diferencial que quieres usar (30 o 10 mA). La app dice qué pide el RIC, si cumple y para qué casos es ideal: los portátiles a la intemperie van con 10 mA o tensión extra baja (RIC N°11, 5.6.1).',
      'En ascensores escribes cuántos son y su corriente de placa, y la app da la corriente del alimentador con el factor de la tabla 11.1. En cercos eléctricos escribes la tensión y la distancia de la línea: la app dice si cumple la tabla 11.2 y cuántos letreros van.',
      'Al final de algunas fichas hay un enlace a la calculadora que les sirve, por ejemplo grúas con <b>Alimentador de un grupo de motores</b> y recintos asistenciales con <b>Sistema IT médico</b>.',
    ])}
    ${tip('Una pared fija corta los volúmenes del baño; una mampara o un falso techo no. Si el punto queda en el límite, toma el volumen más exigente.')}
    <p>Cada regla termina con su punto del pliego, revisado contra el PDF. Lo que no es texto literal del RIC lleva una etiqueta: <b>Analogía</b> (regla de otra sección aplicada por similitud, por ejemplo en carros de comida, que el RIC no trata) o <b>Criterio</b> (interpretación o aproximación de la app).</p>
    <p>Es un resumen de apoyo: las figuras completas están en los pliegos de la Biblioteca.</p>`,
  },
  {
    id: 'seguridad', icon: '🦺', titulo: 'Seguridad eléctrica (arco y bloqueo)', inicio: 'seguridad', rutas: ['trabajo-seguro', 'permisos', 'arco-energia', 'arco-categoria', 'distancias-aprox', 'epp-arco'],
    html: `<p>Herramientas para trabajar seguro antes de abrir un tablero: riesgo de choque, riesgo de arco eléctrico, equipo de protección personal (EPP) y el procedimiento de bloqueo. Usan la <b>NFPA 70E 2021</b> como referencia técnica; en Chile lo obligatorio es el <b>RIC N°17</b> (programa de seguridad eléctrica y 5 reglas de oro) y la normativa de prevención de riesgos.</p>
    <h3>Checklist de trabajo seguro</h3>
    <p>Planificación, las 5 reglas de oro con bloqueo y etiquetado (candado y tarjeta) y la vuelta al servicio. Queda guardado mientras trabajas. Incluye en qué tareas es probable un arco y cuándo se permite trabajar con tensión.</p>
    <h3>Permisos y bloqueos</h3>
    ${pasos([
      'Toca <b>+ Nuevo: Registro de bloqueo y etiquetado</b> (o <b>Permiso de trabajo energizado</b> si es la excepción de trabajar con tensión).',
      'Bloqueo: anota cada fuente con su punto de aislamiento y candado, marca la verificación de ausencia de tensión y agrega a cada persona con su candado. <b>🕘 Poner ahora</b> y <b>Retirar ahora</b> anotan la hora.',
      'Permiso energizado: justificación, trabajo, riesgo de choque (la app pone los límites con la tensión), riesgo de arco, EPP (<b>Escribir el EPP sugerido</b> lo llena), restricción de acceso y charla previa.',
      'Firma con el dedo y descarga el PDF. Abajo la app te dice qué falta para que quede completo.',
    ])}
    <h3>Energía incidente por arco</h3>
    <p>Calcula la energía de arco en el punto donde vas a trabajar y la ropa que necesitas.</p>
    ${pasos([
      'Escribe la tensión y la <b>corriente de cortocircuito</b> en el punto (puedes sacarla de Calculadoras › Cortocircuito en un punto).',
      'Elige el <b>tiempo de despeje</b> de la protección de aguas arriba (o escribe el de su curva) y la <b>distancia de trabajo</b>.',
      'La app te da la energía en cal/cm², el <b>límite de arco</b> (donde baja a 1,2 cal/cm²), la ropa con arc rating que necesitas y los datos para la etiqueta del tablero.',
    ])}
    ${lista([
      'Hasta 600 V usa Doughty-Neal y sobre 600 V Ralph Lee (anexo D de la NFPA 70E). Si la corriente queda fuera de 16 a 50 kA, toma el mayor de los dos.',
      'Con el botón <b>Cargar ejemplo</b> ves el ejemplo de la norma: 20 kA, 0,2 s y 455 mm: unos 8,2 cal/cm² (la norma da 8,1 a 18", 457 mm).',
    ])}
    <h3>Categoría de EPP por tabla</h3>
    <p>Sin calcular la energía: eliges el equipo, la corriente y el tiempo de despeje, y si caben en la tabla 130.7(C)(15)(a) la app te da la categoría 1 a 4, el límite de arco y la ropa. Si no caben, te manda al cálculo de energía.</p>
    <h3>Distancias de aproximación</h3>
    <p>Límite limitado y restringido por riesgo de choque, en alterna o continua, y la clase de guantes aislantes.</p>
    <h3>EPP contra arco y guantes</h3>
    <p>Tabla de categorías, clases de guantes, ropa que no se puede usar y qué debe decir la etiqueta del tablero.</p>
    <p>El riesgo de arco también aparece en <b>Cortocircuito en un punto</b> y en la sección de cortocircuito de la <b>Memoria de cálculo</b> (una fila por tablero, también en el PDF) si eliges el tiempo de despeje.</p>
    ${tip('Primero siempre se busca desenergizar. Estos cálculos son estimaciones: en salas eléctricas, celdas de media tensión o industrias pide un estudio de arco formal (IEEE 1584).')}`,
  },
  {
    id: 'sev', icon: '🪨', titulo: 'Sondeo eléctrico vertical (SEV)', rutas: ['sev'],
    html: `<p>Interpreta la medición de resistividad del terreno (RIC N°06, anexo 6.6) como un terreno de capas: espesor y resistividad de cada una. Sirve para diseñar mallas de puesta a tierra y, con fines académicos, para prospección de agua subterránea.</p>
    ${pasos([
      'Abre Calculadoras › Puesta a tierra › <b>Sondeo eléctrico vertical (SEV)</b>. Con <b>Ejemplo: terreno de 3 capas</b> ves cómo funciona.',
      'Elige el arreglo (<b>Schlumberger</b> o <b>Wenner</b>) y si vas a escribir la lectura R del telurómetro o la ρa ya calculada.',
      'Ingresa cada lectura: AB/2, MN/2 y R (en Wenner, la separación a y R). Si mediste con n y a del RIC: AB/2 = (n + ½) · a y MN/2 = a / 2. También puedes <b>pegar desde una planilla</b>.',
      'La app dibuja los puntos en bilogarítmico y ajusta modelos de 1 a 5 capas por mínimos cuadrados. Bajo cada botón está el error: elige el menor número de capas que deje el error en 2 a 5 %.',
      'En <b>Curvas patrón (Orellana-Mooney)</b> elige la familia (dos capas, o tres capas con ρ2/ρ1 y ρ3/ρ1) y mueve la cruz con las flechas, como si deslizaras el papel transparente. La curva verde es la que mejor sigue los puntos; <b>Afinar esta lectura</b> la ajusta por mínimos cuadrados.',
      'Bajo el resultado la app te dice el <b>tipo de curva</b> (H, K, A, Q o combinaciones) y la <b>curva patrón de Orellana-Mooney que corresponde</b> (por ejemplo «Familia H 1 : 0,2 : 5, E2/E1 ≈ 5»), para que la busques en el libro.',
      'Con las capas listas, ingresa el largo, ancho y profundidad de la malla: la app calcula la <b>resistividad equivalente</b> por Burgsdorf-Yakobs. <b>Llevar capas y malla a la memoria de cálculo</b> las copia a la sección de puesta a tierra de la memoria, donde se calcula la resistencia de la malla.',
    ])}
    ${lista([
      '<b>Las curvas patrón se calculan</b> con el mismo modelo matemático del libro de Orellana y Mooney (filtro lineal), así que puedes ver cualquier combinación de capas, no solo las de las láminas impresas.',
      '<b>Incertidumbre (±):</b> si un espesor o resistividad tiene ± grande, los datos no lo definen bien. Pasa con capas delgadas (principio de equivalencia).',
      '<b>Probar mi propio modelo</b> te deja cambiar las capas a mano y ver cómo se mueve la curva: útil para clases.',
      '<b>Uso hidrogeológico:</b> marca <b>Mostrar el posible material de cada capa</b> y revisa la guía de interpretación y los parámetros de Dar Zarrouk (S y T). Confirma siempre con un pozo o sondaje cercano.',
    ])}
    <h3>Informe en PDF</h3>
    <p>Al final de la pantalla, <b>Guardar PDF</b> arma el informe del sondeo: tipo de curva y curva patrón, gráfico bilogarítmico (misma escala por década en ambos ejes, como el papel de las láminas) con las mediciones, la curva ajustada y la curva patrón, las capas con su incertidumbre, la resistividad equivalente de la malla y la tabla de mediciones. En <b>Datos del informe</b> agregas proyecto, lugar, fecha, quién midió y el instrumento.</p>
    ${tip('Mide con AB/2 creciendo en escala logarítmica (por ejemplo 1; 1,5; 2; 3; 4; 5; 6; 8; 10; 15; 20; 30; 40; 50; 70; 100 m). Para ver a una profundidad z necesitas AB/2 de unas 3 a 4 veces z.')}
    ${ir('sev', 'Abrir Sondeo eléctrico vertical')}`,
  },
  {
    id: 'informes', icon: '📋', titulo: 'Informes de verificación', rutas: ['verificacion'],
    html: `<p>Checklists con mediciones y PDF para: verificación inicial (RIC N°19), puesta a tierra (RIC N°06), FV conectada a la red (RGR N°02 punto 24), FV aislada, electromovilidad (RIC N°15) y los anexos E y F del procedimiento de catástrofe.</p>
    <h3>Hacer un informe</h3>
    ${pasos([
      'Abre Terreno › <b>Informes de verificación</b> y toca <b>+ Nuevo informe</b> del tipo que necesitas.',
      'Completa los datos de la instalación, del instalador y del instrumento (con su fecha de calibración). Con <b>📍 Usar mi ubicación (UTM)</b> se llenan las coordenadas.',
      'Recorre el <b>Checklist</b>: marca cada punto como Cumple, No cumple (con observación) o No aplica. <b>Marcar los pendientes de esta sección como Cumple</b> ahorra toques.',
      'Ingresa las <b>mediciones</b> con <b>+ Agregar circuito</b>, <b>+ Agregar lectura</b> o <b>+ Agregar string</b>. La app compara con el valor exigido y lo marca en verde o rojo.',
      'Agrega hasta 8 fotos. Con <b>✏️ Marcar en la foto</b> dibujas flechas, círculos, trazos o texto para mostrar la falla (por ejemplo, el borne suelto); <b>↶ Deshacer</b> quita la última marca.',
      'Toca <b>Escribir conclusión sugerida</b> y corrígela si hace falta.',
      'En <b>Firmas</b>, el instalador y el propietario firman con el dedo: la firma sale sobre la línea del PDF.',
      'Toca <b>📄 Descargar PDF</b> o <b>Compartir</b>.',
    ])}
    ${lista([
      '<b>¿Cómo se mide?</b> Cada informe trae el paso a paso de sus pruebas, con el instrumento, el dibujo de cómo conectarlo y el valor exigido.',
      '<b>✏️ Editar puntos</b> cambia, quita o agrega puntos. Con <b>💾 Usar estos puntos en mis próximos informes</b> queda como tu plantilla; <b>↺ Volver a la plantilla original</b> la deshace.',
      '<b>Duplicar</b> copia un informe para una obra parecida.',
    ])}
    ${ir('verificacion', 'Abrir Informes de verificación')}`,
  },
  {
    id: 'iviv', icon: '📸', titulo: 'Informe visual IVIV', rutas: ['iviv'],
    html: `<p>El informe visual que pide el TE4 (RGR N°01). Cada foto queda con su ubicación GPS.</p>
    ${pasos([
      'Abre Terreno › <b>Informe visual IVIV</b> y toca <b>+ Nuevo informe IVIV</b>.',
      'Completa los datos de la instalación y del instalador, e indica qué tiene la instalación (para que pida solo las fotos que corresponden).',
      'Toma cada foto en terreno con el GPS del teléfono activo (o súbela con <b>🖼️ Desde galería</b>). Con <b>Ver en el mapa ›</b> compruebas la ubicación y con <b>Corregir coordenadas</b> la ajustas.',
      'Agrega observaciones y toca <b>📄 Descargar PDF</b> o <b>Compartir</b>.',
    ])}
    ${ir('iviv', 'Abrir Informe visual IVIV')}`,
  },
  {
    id: 'tramites', icon: '📜', titulo: 'Trámites SEC', inicio: 'tramites', rutas: ['declarar', 'ev-te6', 'conexion-nb', 'alumbrado', 'catastrofe'],
    html: `${lista([
      '<b>Preparar TE1 a TE4:</b> responde unas preguntas sobre la obra y la app te dice qué formulario corresponde, qué adjuntos necesitas y un checklist para no olvidar nada antes de declarar en la SEC. En el TE4 dice también qué clase de instalador puede declarar y enlaza las planillas de revisión de la SEC.',
      '<b>Alimentador y trámite TE6:</b> para cargadores de autos eléctricos, con los errores frecuentes del TE6.',
      '<b>Conexión net billing:</b> pasos, plazos y documentos (SI, SC, proceso expeditivo) según la Ley 21.118 y su reglamento, el DS N°57/2019.',
      '<b>Alumbrado público:</b> clase de alumbrado (DS N°2/2014 y DS N°51/2015), prediseño, límites de contaminación lumínica (DS N°1/2022 del Ministerio del Medio Ambiente) y lo que debe traer la memoria del TE2 (resolución SEC 43.184/2026).',
      '<b>Catástrofe Ñuble y Biobío:</b> el procedimiento de excepción 2026 y sus anexos.',
    ])}
    ${tip('Estas guías resumen la normativa. Revisa siempre la versión vigente en la SEC antes de declarar.')}`,
  },
  {
    id: 'negocio', icon: '💼', titulo: 'Mi negocio', inicio: 'negocio', rutas: ['negocio'],
    html: `<p>Todo lo administrativo de tu trabajo: cotizar, cobrar, controlar materiales y compras.</p>
    ${lista([
      `${ver('cotizaciones', 'Cotizaciones')}: arma presupuestos con PDF.`,
      `${ver('partidas', '¿Cuánto cobrar?')}: precio por partidas con lo que exige el RIC.`,
      `${ver('clientes', 'Clientes')}: contactos con sus cotizaciones y el historial de su instalación (mantenciones, memorias e informes).`,
      `${ver('cobros', 'Cobros')}: lo que te deben por obra.`,
      `${ver('compras', 'Facturas de compra')}: lo que compras, escaneando la factura.`,
      `${ver('bodega', 'Bodega')}: stock de materiales.`,
    ])}`,
  },
  {
    id: 'cotizaciones', icon: '🧾', titulo: 'Cotizaciones', rutas: ['cotizaciones', 'cotizaciones/precios', 'cotizaciones/tarifas'],
    html: `<h3>Antes de la primera</h3>
    <p>Completa <b>Mis datos</b> (nombre, RUT, licencia, logo y si emites factura con IVA o boleta de honorarios). Opcional: en <b>📦 Mis materiales y precios</b> toca <b>📦 Cargar materiales comunes</b> y ponles tus precios; así se completan solos al cotizar.</p>
    <h3>Crear una cotización</h3>
    ${pasos([
      'Abre Mi negocio › <b>Cotizaciones</b> y toca <b>+ Nueva cotización</b>.',
      'Completa el cliente (la app valida el RUT) y el tipo de trabajo.',
      'Agrega ítems de una de estas formas:<br>• <b>⬇ Importar materiales de "Nueva instalación"</b> trae todo el proyecto, con metros del plano si los hay.<br>• <b>📦 Agregar materiales de mi lista</b> para buscar y elegir cantidades.<br>• <b>🛠 Agregar mano de obra desde mis tarifas</b>.<br>• <b>+ Agregar material</b> o la lista <b>Agregar desde plantilla…</b><br>• <b>🗄️ Agregar el tablero del proyecto</b> pone el diagrama unilineal y el dibujo del armado en el PDF y los equipos del tablero en materiales (del Proyecto paso a paso, del Árbol de tableros o de Nueva instalación)',
      'Revisa descuento, IVA o retención, validez y condiciones.',
      'Toca <b>📄 Generar PDF</b> y envíalo por <b>💬 WhatsApp</b> o <b>✉️ Correo</b>.',
      'Cambia el <b>Estado</b> a medida que avanza: Borrador, Enviada, Aceptada o Rechazada.',
    ])}
    <h3>Cotizar y descontar stock</h3>
    <p>Con la ${ver('bodega', 'bodega')} activa, cada cotización muestra cuánto material usa, cuánto hay y si falta algo. Al marcarla <b>Aceptada</b>, los materiales se descuentan solos; si cambias el estado o la eliminas, vuelven a la bodega. Si la aceptaste antes de activar la bodega, toca <b>Descontar ahora de la bodega</b>.</p>
    <p>Los materiales se reconocen por su nombre: usa el mismo nombre en tu lista de precios y en la bodega (con <b>📦 Traer de mis materiales</b> quedan iguales).</p>
    <h3>Tarifas de mano de obra</h3>
    <p>Tabla editable con valores de referencia del mercado chileno, recargos (altura, urgencia, fin de semana) y una calculadora de tu valor hora. <b>Restablecer valores de referencia</b> deshace tus cambios.</p>
    ${lista(['<b>Duplicar</b> copia una cotización.', '<b>Guardar precios en mis materiales</b> actualiza tu lista con los precios de esta cotización.'])}
    ${ir('cotizaciones', 'Abrir Cotizaciones')}`,
  },
  {
    id: 'bodega', icon: '📦', titulo: 'Bodega', rutas: ['bodega', 'bodega/movimientos'],
    html: `<p>Lleva el stock de los materiales que guardas y te avisa cuando algo está bajo el mínimo o falta para una cotización.</p>
    ${pasos([
      'Actívala en ⚙ Ajustes › <b>Bodega</b> (o con <b>Activar bodega</b>).',
      'Toca <b>📦 Traer de mis materiales</b> para copiar tu lista de precios, o <b>+ Nuevo material</b> uno a uno.',
      'En cada material escribe el stock que tienes y un <b>stock mínimo</b> si quieres alerta.',
    ])}
    <h3>Mover stock</h3>
    ${lista([
      '<b>+ Entrada:</b> compraste material (si lo ingresas con una factura de compra, suma solo).',
      '<b>− Salida:</b> lo usaste sin cotización.',
      '<b>= Contar:</b> deja el stock en lo que contaste físicamente.',
      'Las cotizaciones <b>Aceptadas</b> descuentan solas.',
    ])}
    <p>Cuando hay materiales con stock bajo, Inicio muestra un aviso ⚠️ con cuántos son. En <b>Movimientos</b> ves cada entrada y salida con su motivo.</p>
    ${tip('Si no tienes bodega, déjala apagada: así no hay alertas ni descuentos.')}
    ${ir('bodega', 'Abrir Bodega')}`,
  },
  {
    id: 'compras', icon: '🛒', titulo: 'Facturas de compra (escanear)', rutas: ['compras', 'compras/revisar', 'compras/iva', 'compras/margen', 'compras/precios'],
    html: `<p>Registra lo que compras a tus proveedores. La app lee la foto de la factura en el teléfono, sin internet.</p>
    <h3>Escanear una factura</h3>
    ${pasos([
      'Abre Mi negocio › <b>Facturas de compra</b>.',
      'Toca <b>📷 Tomar foto de factura</b> (o <b>⬆️ Subir foto</b> si ya la tienes). Fotografía el documento completo, derecho y con buena luz.',
      'Revisa lo que leyó: proveedor, RUT, N°, fecha, neto, IVA, total y el detalle. Lo que no encontró queda marcado para que lo completes.',
      'Si la foto salió de lado, toca <b>↻ Girar y leer otra vez</b>.',
      'Opcional: asocia la compra a una cotización y marca qué ítems entran a la bodega.',
      'Toca <b>Guardar factura</b>.',
    ])}
    <p>Sin foto, usa <b>＋ Ingresar a mano</b>. En el navegador del computador no hay lector: se sube la foto y se completa a mano.</p>
    <h3>Lo que te muestra</h3>
    ${lista([
      '<b>Totales</b> del mes y del año, con buscador por proveedor, N° o material.',
      '<b>IVA crédito</b> por mes (facturas menos notas de crédito). Es referencial: el SII usa el Registro de Compras y Ventas.',
      '<b>Margen por cotización:</b> lo que cobraste frente a lo que compraste para esa obra.',
      '<b>Precios por proveedor:</b> cuánto pagaste por cada material, el más barato primero.',
    ])}
    <p>Con la bodega activa, los ítems marcados suman stock y la nota de crédito descuenta. Si el nombre de la factura no coincide con tu bodega, eliges el material una vez y la app lo recuerda.</p>
    ${ir('compras', 'Abrir Facturas de compra')}`,
  },
  {
    id: 'cobros', icon: '💵', titulo: 'Cobros por obra', rutas: ['cobros', 'cobros/nueva'],
    html: `${pasos([
      'Abre Mi negocio › <b>Cobros</b> y toca <b>+ Nueva obra</b>. Si la asocias a una cotización, <b>Usar ese monto</b> toma su total.',
      'Con <b>+ Agregar factura, boleta o anticipo</b> anota cada documento o estado de pago con su vencimiento.',
      'Cuando te paguen, toca <b>✓ Marcar pagado</b> o anota el abono.',
      '<b>💬 Recordar cobro</b> arma un mensaje de WhatsApp para el cliente.',
    ])}
    <p>Arriba ves lo que te deben, lo vencido y lo cobrado en el mes. Filtra por <b>Por cobrar</b>, <b>Cerradas</b> o <b>Todas</b>. Es un control personal: no emite documentos tributarios.</p>
    ${ir('cobros', 'Abrir Cobros')}`,
  },
  {
    id: 'clientes', icon: '👥', titulo: 'Clientes', rutas: ['clientes'],
    html: `<p>Lista de tus clientes con su contacto y sus cotizaciones. Desde la ficha puedes <b>📞 Llamar</b>, escribir por <b>WhatsApp</b> o <b>✉️ Correo</b>, anotar notas y crear <b>+ Nueva cotización para este cliente</b>.</p>
    <p>Se agregan con <b>+ Nuevo cliente</b>, desde una cotización o al guardar algo en su ficha.</p>
    <h3>Historial de la instalación</h3>
    <p>La ficha de cada cliente junta todo lo de su instalación:</p>
    ${lista([
      '<b>Cotizaciones y cobros</b> del cliente.',
      '<b>🔧 Mantenciones:</b> toca <b>+ Registrar mantención</b>, elige el equipo (tablero, puesta a tierra, emergencia, motor, transformador o fotovoltaico), marca las tareas hechas de su rutina y anota la resistencia de tierra, la aislación y el disparo del diferencial. La app compara cada medición con la anterior, avisa si la tierra subió más de 20 % o la aislación quedó bajo 0,5 MΩ, y propone la fecha de la próxima (RIC N°17, 6.1.3; RIC N°06, 12.3; RIC N°08, 6.9).',
      '<b>📁 Memorias, sondeos y cálculos:</b> en la memoria de cálculo, el SEV o cualquier calculadora toca <b>📁 Guardar en la ficha de un cliente</b>. Queda una copia con la fecha; tócala en la ficha para volver a abrirla.',
      '<b>📋 Informes</b> de verificación e IVIV hechos para el cliente.',
    ])}
    <p>Las mantenciones vencidas o de los próximos 30 días aparecen arriba en la lista de clientes. Todo entra en el ${ver('respaldo', 'respaldo')}.</p>
    ${ir('clientes', 'Abrir Clientes')}`,
  },
  {
    id: 'partidas', icon: '🏷', titulo: '¿Cuánto cobrar? (partidas)', rutas: ['partidas'],
    html: `<p>Calcula el precio de un trabajo por partidas (puntos de enchufes y centros, tablero, empalme, puesta a tierra, cargador, paneles solares, motor o bomba, regularizaciones…), con <b>Detalle</b> de materiales y mano de obra, <b>Según el reglamento</b> (lo que exige el RIC para hacerlo bien) y <b>Cómo cobrar</b>.</p>
    ${lista(['Cambia los precios por los tuyos; quedan guardados. <b>↺ Volver a los precios de referencia</b> los deshace.', '<b>🧾 Crear cotización con esta partida</b> la pasa a una cotización nueva.'])}
    ${ir('partidas', 'Abrir ¿Cuánto cobrar?')}`,
  },
  {
    id: 'problemas', icon: '💬', titulo: 'Preguntas frecuentes',
    html: `<h3>¿Necesito internet?</h3>
    <p>No. Solo para abrir los PDF oficiales de la Biblioteca, enviar archivos y la pantalla de suscripción de Google Play.</p>
    <h3>Cambié de teléfono y no veo mis datos</h3>
    <p>Los datos viven en cada teléfono. Restaura un ${ver('respaldo', 'respaldo')} hecho en el teléfono anterior.</p>
    <h3>La app pide actualizar</h3>
    <p>Instala la versión nueva encima de la que tienes: tus datos se mantienen. Igual conviene respaldar antes.</p>
    <h3>No me cuadra un resultado</h3>
    <p>Revisa los datos ingresados y la referencia 📘 bajo el resultado. Los cálculos son referenciales: compruébalos con el pliego vigente. Si crees que hay un error, anota los datos y el resultado y avísanos.</p>
    <h3>La factura no se leyó bien</h3>
    <p>Saca la foto derecha, con buena luz y el documento completo. Puedes corregir cualquier dato antes de guardar o ingresarla a mano.</p>
    <h3>No se descontó el material de la bodega</h3>
    <p>Revisa que la bodega esté activa, que la cotización esté <b>Aceptada</b> y que el material se llame igual en la cotización y en la bodega.</p>
    <h3>Un resultado sale «No cumple»</h3>
    <p>Lee el recuadro <b>Qué hacer para que cumpla</b> que aparece debajo: trae el cambio con valores calculados. Ver ${ver('calculadoras', 'Calculadoras')}.</p>
    <h3>Después de actualizar, una sección de cable cambió</h3>
    <p>Desde la versión 1.40 la caída de tensión considera la reactancia del cable y el cobre a temperatura de servicio, que es más exacto y algo más exigente. Ver ${ver('novedades', 'Qué hay de nuevo')}.</p>
    <h3>¿Dónde quedó mi PDF?</h3>
    <p>En <b>Documentos › Calculadoras RIC</b> del teléfono. Ver ${ver('pdf', 'Informes y PDF')}.</p>`,
  },
];

// ---------- búsqueda ----------
export const normal = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export const textoPlano = (html) => String(html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Pantallas de cada sección del inicio, con su título y descripción (las entrega app.js)
// grupos: SECCIONES_INICIO; pantallas: Map id → { titulo, sub, icon }
export function pantallasDe(inicio, grupos = [], pantallas = new Map()) {
  const g = grupos.find((x) => x.id === inicio);
  if (!g) return [];
  const bloques = g.ids ? [{ titulo: '', ids: g.ids }] : g.grupos;
  return bloques.map((b) => ({ titulo: b.titulo, items: b.ids.map((id) => ({ id, ...(pantallas.get(id) || {}) })).filter((x) => x.titulo) }));
}

export function textoSeccion(s, grupos, pantallas) {
  const extra = s.inicio ? pantallasDe(s.inicio, grupos, pantallas).flatMap((b) => [b.titulo, ...b.items.map((x) => `${x.titulo} ${textoPlano(x.sub)}`)]).join(' ') : '';
  return `${textoPlano(s.html)} ${extra}`;
}

// Devuelve las secciones que contienen todas las palabras buscadas, de la más a la menos relevante.
export function buscarManual(q, grupos, pantallas) {
  const palabras = normal(q).split(' ').filter((w) => w.length > 1);
  if (!palabras.length) return [];
  const out = [];
  for (const s of MANUAL) {
    const tit = normal(s.titulo);
    const plano = textoSeccion(s, grupos, pantallas);
    const txt = normal(plano);
    let puntos = 0;
    let todas = true;
    for (const w of palabras) {
      const enTit = tit.includes(w);
      const veces = txt.split(w).length - 1;
      if (!enTit && !veces) { todas = false; break; }
      puntos += (enTit ? 10 : 0) + Math.min(veces, 5);
    }
    // La frase completa, tal como se escribió, vale más que las palabras sueltas
    if (todas && palabras.length > 1 && txt.includes(palabras.join(' '))) puntos += 20;
    // Un resumen (Qué hay de nuevo) nombra muchos temas: va después de la sección que explica cada uno
    if (s.resumen && !palabras.every((w) => tit.includes(w))) puntos /= 2;
    if (todas) out.push({ id: s.id, puntos, extracto: extracto(plano, palabras[0]) });
  }
  return out.sort((a, b) => b.puntos - a.puntos);
}

function extracto(plano, w) {
  const i = normal(plano).indexOf(w); // normal() conserva el largo en textos sin espacios dobles
  if (i < 0) return plano.slice(0, 140);
  const ini = Math.max(0, i - 60);
  return `${ini ? '…' : ''}${plano.slice(ini, ini + 160)}…`;
}

// Sección del manual para una pantalla de la app (botón ? de arriba).
// ruta: lo que va después de #/ (sin ?…); inicio: id de la sección del inicio que contiene esa pantalla.
export function seccionAyuda(ruta = '', inicio = '') {
  const base = ruta.split('/')[0];
  return MANUAL.find((s) => s.rutas?.includes(ruta))?.id
    || MANUAL.find((s) => s.rutas?.includes(base))?.id
    || MANUAL.find((s) => s.inicio && s.inicio === inicio)?.id
    || 'primeros-pasos';
}

// ---------- pantalla ----------
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const porId = (id) => MANUAL.find((s) => s.id === id);

function listaPantallas(s, grupos, pantallas) {
  if (!s.inicio) return '';
  const bloques = pantallasDe(s.inicio, grupos, pantallas);
  if (!bloques.length) return '';
  return `<h3>Qué hay en esta sección</h3>${bloques.map((b) => `${b.titulo ? `<h4>${esc(b.titulo)}</h4>` : ''}<ul class="man-pant">${b.items.map((x) => `<li data-c="${esc(x.id)}"><a href="#/${esc(x.id)}"><b>${esc(x.titulo)}</b></a>${x.sub ? `<small>${esc(textoPlano(x.sub))}</small>` : ''}</li>`).join('')}</ul>`).join('')}`;
}

export function vistaManual(app, setTitle, params, { grupos = [], pantallas = new Map() } = {}) {
  setTitle('Manual de usuario');
  const s = porId(params.get('s'));
  if (s) return vistaSeccion(app, s, params.get('c'), { grupos, pantallas });
  const indice = GRUPOS_MANUAL.map((g) => `<h3 class="grupo">${esc(g.titulo)}</h3><div class="man-indice">${g.ids.map(porId).filter(Boolean)
    .map((x) => `<a class="hero" href="#/ayuda?s=${x.id}"><span class="ic">${x.icon}</span><span><b>${esc(x.titulo)}</b></span></a>`).join('')}</div>`).join('');
  app.innerHTML = `<div class="manual">
    <form class="buscar-inicio" role="search" id="man-f"><input type="search" name="q" placeholder="Busca en el manual, ej: respaldo, factura, PDF" aria-label="Buscar en el manual" enterkeyhint="search" value="${esc(params.get('q') || '')}"></form>
    <div id="man-res"></div>
    <div id="man-ind">${indice}</div>
  </div>`;
  const f = app.querySelector('#man-f');
  const res = app.querySelector('#man-res');
  const ind = app.querySelector('#man-ind');
  const pintar = () => {
    const q = f.q.value.trim();
    ind.hidden = !!q;
    if (!q) { res.innerHTML = ''; return; }
    const r = buscarManual(q, grupos, pantallas);
    res.innerHTML = r.length ? `<p class="small">${r.length} resultado${r.length > 1 ? 's' : ''}</p>${r.map((x) => {
      const sec = porId(x.id);
      return `<a class="hero man-res" href="#/ayuda?s=${x.id}"><span class="ic">${sec.icon}</span><span><b>${esc(sec.titulo)}</b><small>${esc(x.extracto)}</small></span></a>`;
    }).join('')}` : '<p class="small">No encontré nada con esas palabras. Prueba con otras, por ejemplo "cotización", "stock" o "PDF".</p>';
  };
  f.q.addEventListener('input', pintar);
  f.onsubmit = (e) => { e.preventDefault(); f.q.blur(); };
  pintar();
}

function vistaSeccion(app, s, resaltar, { grupos, pantallas }) {
  const orden = GRUPOS_MANUAL.flatMap((g) => g.ids);
  const i = orden.indexOf(s.id);
  const ant = porId(orden[i - 1]);
  const sig = porId(orden[i + 1]);
  app.innerHTML = `<article class="manual man-sec">
    <h2><span class="ic">${s.icon}</span> ${esc(s.titulo)}</h2>
    ${s.html}
    ${listaPantallas(s, grupos, pantallas)}
    <nav class="man-nav">
      ${ant ? `<a class="btn ghost" href="#/ayuda?s=${ant.id}">‹ ${esc(ant.titulo)}</a>` : '<span></span>'}
      ${sig ? `<a class="btn ghost" href="#/ayuda?s=${sig.id}">${esc(sig.titulo)} ›</a>` : '<span></span>'}
    </nav>
    <p class="man-pie"><a href="#/ayuda">📖 Índice del manual</a></p>
  </article>`;
  if (resaltar) {
    const li = [...app.querySelectorAll('.man-pant li')].find((x) => x.dataset.c === resaltar);
    if (li) { li.classList.add('man-aqui'); setTimeout(() => li.scrollIntoView({ block: 'center' }), 60); }
  }
}
