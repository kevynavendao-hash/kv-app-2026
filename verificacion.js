// Checklists editables para el informe de verificación inicial (RIC N°19) y el de puesta a tierra (RIC N°06).
// Plantillas y evaluación de mediciones, sin pantalla, para poder probarlas.

export const TIPOS_INFORME = {
  inicial: { titulo: 'Verificación inicial', sub: 'Inspección, pruebas y ensayos antes de la puesta en servicio · RIC N°19', icon: '📋', pliego: 'RIC N°19' },
  spt: { titulo: 'Puesta a tierra', sub: 'Inspección y medición del sistema de puesta a tierra · RIC N°06', icon: '⏚', pliego: 'RIC N°06' },
  emergF: { titulo: 'Vivienda de emergencia (Anexo F)', sub: 'Pruebas mínimas de verificación · procedimiento de excepción por catástrofe, Ñuble y Biobío (REX SEC 37325/2026)', icon: '🏕️', pliego: 'REX 37325 Anexo F' },
  fvRed: { titulo: 'FV conectada a la red (on-grid)', sub: 'Informe de ensayos y mediciones del generador, verificación inicial · RGR N°02/2024, punto 24', icon: '☀️', pliego: 'RGR N°02/2024' },
  irve: { titulo: 'Electromovilidad (cargador)', sub: 'Pruebas de la instalación de recarga de vehículos eléctricos antes del TE6 · RIC N°15 y RIC N°19', icon: '🔌', pliego: 'RIC N°15' },
  fvAislada: { titulo: 'FV aislada (off-grid)', sub: 'Verificación antes de la puesta en servicio de un sistema fotovoltaico aislado · ITG RIC N°9.1/2021, punto 18.3', icon: '🔋', pliego: 'ITG RIC N°9.1' },
  emergE: { titulo: 'Instalación apta para energización (Anexo E)', sub: 'Certificado para viviendas existentes con daños menores · procedimiento de excepción por catástrofe (REX SEC 37325/2026)', icon: '🔥', pliego: 'REX 37325 Anexo E' },
};
export const ESTADOS_ITEM = { ok: 'Cumple', no: 'No cumple', na: 'No aplica' };

// [texto, referencia]
export const PLANTILLAS = {
  inicial: [
    { titulo: 'Revisión documental del proyecto', items: [
      ['El proyecto cumple con los pliegos técnicos RIC que le aplican', 'RIC N°19 6.2.1'],
      ['Lo ejecutado en terreno coincide con el proyecto declarado', 'RIC N°19 6.2.2'],
      ['Materiales y equipos elegidos e instalados según el pliego y las instrucciones del fabricante', 'RIC N°19 6.2.3'],
      ['Materiales y equipos con la certificación o autorización exigida (sello SEC)', 'RIC N°19 6.2.4'],
      ['Fichas técnicas e instrucciones de los fabricantes concuerdan con lo instalado', 'RIC N°19 6.2.5'],
      ['La instalación no presenta daños ni riesgos visibles para personas o cosas', 'RIC N°19 6.2.6'],
    ] },
    { titulo: 'Inspección visual (sin tensión)', items: [
      ['Protección contra contactos directos: barreras, envolventes, obstáculos y distancias de seguridad', 'RIC N°19 6.3.1'],
      ['Barreras cortafuego y sellos contra propagación del fuego, si corresponde', 'RIC N°19 6.3.2'],
      ['Conductores de sección adecuada a la corriente, la caída de tensión y la puesta a tierra', 'RIC N°19 6.3.3'],
      ['Protecciones y dispositivos de control presentes, bien elegidos, instalados y regulados', 'RIC N°19 6.3.4'],
      ['Dispositivos de seccionamiento y mando presentes y bien instalados', 'RIC N°19 6.3.5'],
      ['Equipos y protecciones adecuados al ambiente (humedad, polvo, sol, altura, explosividad)', 'RIC N°19 6.3.6'],
      ['Código de colores: neutro, tierra de protección y fases identificados; circuitos rotulados', 'RIC N°19 6.3.7'],
      ['Seccionamiento unipolar, bipolar, tripolar o tetrapolar correcto en fases y neutro', 'RIC N°19 6.3.8'],
      ['Esquema TN-S (obligatorio en viviendas): neutro y tierra de protección unidos solo en el tablero principal y en el electrodo, con los diferenciales aguas abajo de esa unión; después, neutro y tierra no se tocan', 'RIC N°05 6.4.3 y RIC N°10 5.2 f'],
      ['Tableros rotulados, diagrama unilineal en el tablero y señalética de advertencia', 'RIC N°19 6.3.9'],
      ['Circuitos, protecciones, bornes, barras y alimentadores identificados', 'RIC N°19 6.3.10'],
      ['Conexiones firmes y aisladas, con terminales adecuados', 'RIC N°19 6.3.11'],
      ['Conductores de protección y uniones equipotenciales presentes y bien conectados', 'RIC N°19 6.3.12'],
      ['Sistemas de emergencia y respaldo operativos y señalizados, si existen', 'RIC N°19 6.3.13'],
      ['Canalizaciones bien ubicadas y fijadas según el ambiente', 'RIC N°19 6.3.14'],
      ['Acceso cómodo para operar y mantener; distancias de seguridad respetadas', 'RIC N°19 6.3.15'],
    ] },
    { titulo: 'Pruebas y ensayos', items: [
      ['Continuidad de conductores de protección y equipotenciales (fuente 4 a 24 V, mín. 0,2 A)', 'RIC N°19 7.2'],
      ['Resistencia de aislamiento de cada circuito, con los equipos desconectados', 'RIC N°19 7.3 y tabla 19.1'],
      ['Separación de circuitos MBTS, MBTP o separación eléctrica, si existe', 'RIC N°19 7.4'],
      ['Aislamiento de suelos y paredes, si se usa como medida de protección', 'RIC N°19 7.5'],
      ['Resistencia de la puesta a tierra medida con corriente alterna', 'RIC N°19 7.6.5 y RIC N°06'],
      ['Impedancia del bucle de falla (instrumento IEC 61557-3); en TN-S se cumple Zs × Ia ≤ UL', 'RIC N°19 7.6.2 y 7.6.6, RIC N°05 8.7.6.2'],
      ['Disparo de protectores diferenciales con instrumento (IEC 61557-6), no solo con el botón', 'RIC N°19 7.6.7 y 7.7'],
      ['Polaridad: los interruptores unipolares cortan solo la fase', 'RIC N°19 7.8'],
      ['Orden de fases en circuitos trifásicos (IEC 61557-7)', 'RIC N°19 7.9'],
      ['Caída de tensión dentro de lo permitido', 'RIC N°19 7.10 y RIC N°03'],
      ['Funcionamiento de equipos, motores, enclavamientos, mandos y protecciones', 'RIC N°19 7.11'],
    ] },
    { titulo: 'Cierre del informe', items: [
      ['Resultados registrados para cada tablero de la instalación', 'RIC N°19 8.1.2.3'],
      ['Registro fotográfico de cada prueba y de las etapas de ejecución (tableros, protecciones, canalizaciones)', 'RIC N°19 8.1.2.3'],
      ['Toda falta u omisión detectada quedó corregida antes de declarar la instalación', 'RIC N°19 8.1.2.2'],
      ['Instrumentos con certificado de calibración vigente', 'RIC N°19 7.1'],
    ] },
  ],
  emergF: [
    { titulo: 'Pruebas mínimas de verificación', items: [
      ['Instalación 100 % ejecutada y terminada: alimentador (medidor a TDA) instalado; aparatos, canalización y TDA de la vivienda instalados', 'RIC N°01 5.4.3'],
      ['Polaridad y tensión nominal de 220 V en el TDA', 'RIC N°19 5.1 y 7.8'],
      ['Existen puestas a tierra de servicio y de protección (verificación visual)', 'RIC N°06 5.5'],
      ['Conductores protegidos por las protecciones y con sección mínima: 1,5 mm² en iluminación y 2,5 mm² en enchufes', 'RIC N°04 6.1.1'],
      ['Todo circuito de iluminación y enchufes protegido por un diferencial de 30 mA o menos', 'RIC N°10 5.1.2.9'],
      ['El protector diferencial opera correctamente con el botón de prueba', 'RIC N°19 7.6.7 y 7.11.2'],
      ['Canalizaciones y aparatos sin daños mecánicos ni conductores sin aislación', 'RIC N°04 7.1.3.2 y 7.16.1.3, RIC N°05 5.3, RIC N°19 7.11.1'],
      ['La capacidad de los módulos de enchufe no es menor que la protección del circuito', 'RIC N°10 5.1.2.9'],
    ] },
    { titulo: 'Estándar base de la vivienda de emergencia (Anexo A, I)', items: [
      ['Mínimo 4 centros de iluminación (2 interiores, 1 baño, 1 exterior) con interruptores propios, circuito exclusivo de 10 A y conductor de tierra', 'Anexo A I.1'],
      ['Luminaria del baño IPX4 y del exterior IPX5; nada dentro del volumen 2 (0,6 m del borde de la ducha)', 'Anexo A I.2 y RIC N°11'],
      ['Mínimo 4 enchufes dobles o triples (3 en la vivienda y 1 en el baño), circuito exclusivo de 10 A, o 16 A con módulos 10/16 A', 'Anexo A I.3'],
      ['Moldura o tubo de 16 mm mínimo; sin tubo no metálico expuesto al sol salvo que esté aprobado y marcado', 'Anexo A I.5'],
      ['Conductores unipolares con código de colores: 1,5 mm² iluminación y 2,5 mm² enchufes (THHN, H07V-U, H07Z1-U o RV-K)', 'Anexo A I.6'],
      ['TDA de 8 puestos: general 20 A curva C, diferencial 2×25 A 30 mA, iluminación 10 A B o C, enchufes 10 o 16 A C, barras de distribución y de tierra, circuitos rotulados', 'Anexo A I.7 y I.8'],
      ['Barra copperweld 5/8" × 1 m con tierra de protección y de servicio de 4 mm², neutralización (TN-S), camarilla accesible y chicote para medir', 'Anexo A I.9'],
      ['Caja de conexión exterior IP54 de 100 × 100 mm mínimo, fuera del alcance de niños y bajo el alero; aterrizada si es metálica', 'Anexo A I.10'],
      ['Conductor TDA a caja exterior (fase, neutro y tierra) de 4 mm² RV-K, con 20 cm de largo dentro de la caja', 'Anexo A I.11'],
      ['Uniones aisladas al nivel del conductor (cinta de goma más cinta aislante)', 'Anexo A I.12'],
    ] },
  ],
  fvRed: [
    { titulo: 'Montaje y rotulación', items: [
      ['UG, módulos, tableros, conductores y componentes con el etiquetado, rotulación y señalética de la instrucción técnica', 'RGR N°02 24'],
      ['Fijación de la estructura', 'RGR N°02 24'],
      ['Fijación de los módulos fotovoltaicos a la estructura', 'RGR N°02 24'],
      ['Módulos fotovoltaicos sin daños', 'RGR N°02 24'],
    ] },
    { titulo: 'Conductores y puesta a tierra', items: [
      ['Todas las partes metálicas (estructuras de soporte y carcasas de equipos) conectadas a la tierra de protección', 'RGR N°02 24'],
      ['Conductores y conexiones sin esfuerzos mecánicos permanentes ni accidentales', 'RGR N°02 24'],
      ['Conductores y canalización según RIC N°03 y N°04 y la sección 11 de la instrucción', 'RGR N°02 24 y 11'],
      ['La capacidad del conductor CC de la UG es mayor que la de su protección de sobrecorriente', 'RGR N°02 24'],
      ['Código de colores CC: rojo positivo, negro negativo, verde o verde/amarillo tierra', 'RGR N°02 24 y 11.25'],
      ['Código de colores de CA según el RIC N°04', 'RGR N°02 24'],
      ['Conductor fotovoltaico H1Z2Z2-K o equivalente, aislación de 1.000 V o más en CC', 'RGR N°02 24 y 11'],
    ] },
    { titulo: 'Tablero donde se conecta', items: [
      ['Tablero existente: todos sus circuitos con diferencial (en instalaciones inscritas antes del DS 8, solo los de enchufes)', 'RGR N°02 19.4.1'],
      ['Tablero existente: las protecciones de cada circuito protegen la capacidad de sus conductores', 'RGR N°02 19.4.2'],
      ['Tablero existente sin puntos calientes: inspección visual hasta 10 kW, termografía sobre 10 kW', 'RGR N°02 19.4.3'],
      ['Tablero general nuevo: general bipolar o tetrapolar y protección de la instalación de consumo, las dos de la capacidad del empalme, y general del fotovoltaico', 'RGR N°02 19.5.2'],
      ['Tablero general nuevo: diferencial de 30 mA o menos para el consumo si la instalación se declaró antes de 2003 y no lo tiene', 'RGR N°02 19.5.3'],
    ] },
    { titulo: 'Equipos, cajas y tableros', items: [
      ['Caja de diodos de los módulos, inversores y demás componentes con el grado IP exigido', 'RGR N°02 24'],
      ['Tableros con el grado IP del lugar donde están instalados', 'RGR N°02 24'],
      ['Conexiones eléctricas según la sección 9', 'RGR N°02 24 y 9'],
      ['Funcionamiento del seccionador y de las cajas de conexión (junction box)', 'RGR N°02 24'],
      ['Cajas de conexión según los puntos 9.9, 9.11, 9.12 y 9.13', 'RGR N°02 24'],
      ['Corriente y tensión máximas del string dentro de los rangos de entrada del inversor', 'RGR N°02 24'],
      ['La potencia de generación no supera la capacidad del empalme ni la del alimentador', 'RGR N°02 24 y 11'],
      ['La UG tiene en el tablero general o de distribución un automático y un diferencial de 300 mA o menos propios', 'RGR N°02 24'],
    ] },
    { titulo: 'Pruebas y mediciones', items: [
      ['Verificación de polaridad de cada string', 'RGR N°02 24'],
      ['Resistencia de aislamiento del generador según la tabla 2', 'RGR N°02 24 y 11, tabla 2'],
      ['Continuidad del sistema de puesta a tierra y de la red equipotencial', 'RGR N°02 24'],
      ['Puesta a tierra de servicio y protección dentro de lo exigido por el RIC N°06', 'RGR N°02 24'],
      ['Corriente, tensión y frecuencia en los lados CC y CA del inversor (con microinversores, solo CA)', 'RGR N°02 24'],
      ['Tensión de circuito abierto de cada string bajo 1.000 V', 'RGR N°02 24'],
    ] },
    { titulo: 'Pruebas al inversor y protecciones', items: [
      ['Arranque y paro automático del inversor', 'RGR N°02 24 a'],
      ['Prueba básica anti-isla: al abrir el automático del empalme, el inversor se desconecta solo', 'RGR N°02 24 b'],
      ['El inversor se reconecta en un tiempo no inferior a 60 segundos', 'RGR N°02 24 c'],
      ['Protección RI centralizada: botón de prueba, acoplamiento normal y desacoplamiento ante falla del enlace (si existe)', 'RGR N°02 24'],
      ['Limitación de inyección: ante pérdida de comunicación, señal o alimentación reduce la inyección en 5 s o menos (si existe)', 'RGR N°02 24'],
      ['Protección diferencial electrónica con su transformador toroidal y contactor (si existe)', 'RGR N°02 24 y 14.19'],
      ['Frecuencia, tensión y ajuste de protecciones según la NT Net Billing', 'RGR N°02 24'],
    ] },
    { titulo: 'Documentación en el lugar', items: [
      ['Procedimiento de apagado de emergencia, que parte desconectando la corriente alterna', 'RGR N°02 24'],
      ['Diagrama unilineal y, si hay baterías, su conexionado y procedimientos de carga, descarga y emergencia', 'RGR N°02 24'],
      ['Instrucción o procedimiento de lectura del medidor', 'RGR N°02 24'],
    ] },
  ],
  irve: [
    { titulo: 'Tablero existente donde se conecta (si aplica)', items: [
      ['Todos los circuitos del tablero intervenido con protección diferencial (en instalaciones inscritas antes del DS 8, al menos los enchufes)', 'RIC N°15 13.2.1'],
      ['Las protecciones de cada circuito existente protegen la capacidad de sus conductores', 'RIC N°15 13.2.2'],
      ['Tablero sin puntos calientes: inspección visual en instalaciones de menos de 10 kW, termografía en las de más de 10 kW', 'RIC N°15 13.2.3'],
      ['Si no se interviene el tablero: nuevo tablero general con general omnipolar, protección de la instalación de consumo (con diferencial de 300 mA o menos si no los tiene en todos sus circuitos) y general omnipolar de la IRVE', 'RIC N°15 13.3.1 a 13.3.3'],
      ['Alimentador continuo entre el tablero nuevo y el existente, o con una sola unión', 'RIC N°15 13.3.4'],
    ] },
    { titulo: 'Circuitos y protecciones', items: [
      ['Circuito exclusivo e individual para cada SAVE o PCS', 'RIC N°15 12.1 y 12.2'],
      ['Conductores de 2,5 mm² o más, protegidos por su protección de sobrecorriente', 'RIC N°15 12.3 y 12.4'],
      ['Protección de cada cargador ajustada a 1,10 veces su corriente nominal, bipolar en monofásico o tetrapolar en trifásico', 'RIC N°15 12.6.2 y 12.6.4'],
      ['Conductores de 450/750 V en monofásico o de 0,6/1 kV en trifásico, canalizados en todo su recorrido', 'RIC N°15 10.3 y 10.4'],
      ['Estudio de coordinación y selectividad entre la protección general y la de cada cargador', 'RIC N°15 12.6.5'],
      ['Modo 1 y 2: diferencial al menos tipo A (o de tipo superior, como el B) de 30 mA o menos', 'RIC N°15 12.5.2 y 12.5.3'],
      ['Modo 3: diferencial tipo B, o tipo A de 30 mA más detección de fuga CC de 6 mA (en el cargador o aparte)', 'RIC N°15 12.5.4 y 12.5.5'],
      ['Modo 4: diferencial al menos tipo A (o de tipo superior, como el B) de 30 mA (hasta 300 mA sobre 100 kW)', 'RIC N°15 12.5.6'],
      ['Protección general del tablero de la IRVE con corte omnipolar', 'RIC N°15 13.3.2'],
      ['Tablero con puerta, cubierta cubre equipos, placa «Alimentación de infraestructura de recarga de vehículos eléctricos IRVE» y protecciones identificadas', 'RIC N°15 8.3 y 8.4'],
      ['DPS tipo 2 en el tablero o en cada cargador (obligatorio en recarga pública)', 'RIC N°15 12.7'],
    ] },
    { titulo: 'Montaje y rotulación del cargador', items: [
      ['Cargador y cables de carga autorizados por la SEC, con el grado IP e IK del lugar', 'RIC N°15 16.1, 16.3.5, 16.3.6, 16.4.3 y 16.4.4'],
      ['A más de 10 cm del suelo y a no más de 5 m de la entrada de carga del vehículo', 'RIC N°15 15.2 y 15.3'],
      ['Conectores entre 1 y 1,3 m del piso en muro, o entre 0,6 y 1,3 m en tótem, con soporte para que el cable no toque el suelo', 'RIC N°15 15.4 y 15.6'],
      ['Protegido de golpes de vehículos: ubicación sin riesgo, topes de rueda o barreras', 'RIC N°15 15.8'],
      ['Iluminación de 20 lux en exterior o 50 lux en interior, a nivel de suelo', 'RIC N°15 15.1'],
      ['Placa del cargador con sus parámetros eléctricos', 'RIC N°15 18.2'],
      ['Edificios: potencia gestionable con SGC y SPA remoto, y autorización del administrador si usa los servicios comunes', 'RIC N°15 14.2.7 y 7.3'],
      ['Recarga pública: conectores exigidos, comunicación OCPP, parada de emergencia o aviso remoto, señalética, numeración e instrucciones', 'RIC N°15 14.3, 16.3.9, 16.4.11 y 18.3'],
    ] },
    { titulo: 'Puesta a tierra', items: [
      ['Tomas de modo 1 y PCS en esquema TN-S; SAVE en TN-S o TT', 'RIC N°15 11.2 y 11.3'],
      ['Todas las partes metálicas de la IRVE conectadas a la tierra de protección', 'RIC N°15 11.4'],
      ['Resistencia de puesta a tierra medida por caída de potencial (o pinza si aplica) y dentro de lo exigido por el RIC N°05 y N°06', 'RIC N°15 11.5 a 11.7'],
      ['Si hay tierra nueva junto a una existente, ambas unidas con soldadura exotérmica o compresión', 'RIC N°15 11.7.2'],
    ] },
    { titulo: 'Pruebas y ensayos (RIC N°19)', items: [
      ['Continuidad de los conductores de protección', 'RIC N°19 7.2'],
      ['Resistencia de aislamiento del circuito del cargador, con el equipo desconectado', 'RIC N°19 7.3'],
      ['Impedancia del bucle de falla (Zs) en el punto de conexión del cargador', 'RIC N°19 7.6.6'],
      ['Disparo del diferencial con instrumento, según su tipo (A o B)', 'RIC N°19 7.6.7'],
      ['Polaridad y tensión en el punto de conexión', 'RIC N°19 7.8'],
      ['Orden de fases en cargadores trifásicos', 'RIC N°19 7.9'],
      ['Prueba de carga: el cargador inicia, carga y corta con el vehículo o con un simulador de vehículo', 'RIC N°19 7.11'],
    ] },
  ],
  fvAislada: [
    { titulo: 'Montaje y rotulación', items: [
      ['UG, módulos, tableros, conductores y componentes con el etiquetado, rotulación y señalética de la instrucción técnica', 'ITG RIC N°9.1 18.3.1 y sección 16'],
      ['Fijación de la estructura', 'ITG RIC N°9.1 18.3.2 y sección 7'],
      ['Fijación de los módulos fotovoltaicos a la estructura', 'ITG RIC N°9.1 18.3.3'],
      ['Módulos fotovoltaicos sin daños', 'ITG RIC N°9.1 18.3.4'],
    ] },
    { titulo: 'Conductores y puesta a tierra', items: [
      ['Todas las partes metálicas (estructuras y carcasas de equipos) conectadas a la tierra de protección', 'ITG RIC N°9.1 18.3.5 y 15.1'],
      ['Conductores y conexiones sin esfuerzos mecánicos permanentes ni accidentales', 'ITG RIC N°9.1 18.3.6'],
      ['Conductores y canalización según RIC N°03 y N°04 y la sección 11', 'ITG RIC N°9.1 18.3.7'],
      ['La capacidad del conductor CC es mayor que la de su protección de sobrecorriente', 'ITG RIC N°9.1 18.3.11'],
      ['Código de colores de CC según el punto 11.24', 'ITG RIC N°9.1 18.3.12'],
      ['Código de colores de CA según el RIC N°04', 'ITG RIC N°9.1 18.3.13'],
      ['Conductor fotovoltaico H1Z2Z2-K o equivalente', 'ITG RIC N°9.1 18.3.14'],
    ] },
    { titulo: 'Equipos, cajas y tableros', items: [
      ['Caja de diodos de los módulos, inversores y demás componentes con el grado IP exigido', 'ITG RIC N°9.1 18.3.8'],
      ['Tableros con el grado IP del lugar donde están instalados', 'ITG RIC N°9.1 18.3.9'],
      ['Conexiones eléctricas según la sección 9', 'ITG RIC N°9.1 18.3.10'],
      ['Funcionamiento del seccionador y de las cajas de conexión de arreglos', 'ITG RIC N°9.1 18.3.19'],
      ['Cajas de conexión de arreglos según la sección 9', 'ITG RIC N°9.1 18.3.20'],
      ['Corriente y tensión máximas del string dentro de los rangos de entrada del inversor o controlador de carga', 'ITG RIC N°9.1 18.3.21'],
      ['La UG tiene en el tablero general o de distribución un automático y un diferencial de 300 mA o menos', 'ITG RIC N°9.1 18.3.24 y 14.10'],
    ] },
    { titulo: 'Pruebas y mediciones', items: [
      ['Verificación de polaridad', 'ITG RIC N°9.1 18.3.15'],
      ['Resistencia de aislamiento', 'ITG RIC N°9.1 18.3.16'],
      ['Continuidad del sistema de puesta a tierra y de la red equipotencial', 'ITG RIC N°9.1 18.3.17'],
      ['Puesta a tierra de servicio y protección dentro de lo exigido por el RIC N°06', 'ITG RIC N°9.1 18.3.18'],
      ['Medición de corriente, tensión y frecuencia en los lados CC y CA del inversor', 'ITG RIC N°9.1 18.3.22'],
      ['Tensión de circuito abierto de cada string sin superar la tensión máxima de entrada del inversor o controlador', 'ITG RIC N°9.1 18.3.23'],
      ['Pruebas al inversor según su manual de instalación', 'ITG RIC N°9.1 18.3.25'],
      ['Prueba de la protección diferencial electrónica con su transformador toroidal y contactor', 'ITG RIC N°9.1 18.3.26 y 14.17'],
    ] },
    { titulo: 'Documentación', items: [
      ['Procedimiento de apagado de emergencia en el lugar, que parte desconectando la corriente alterna', 'ITG RIC N°9.1 18.3.27'],
      ['Diagrama unilineal, conexionado de baterías y procedimientos de funcionamiento, carga, descarga y emergencia', 'ITG RIC N°9.1 18.3.28'],
    ] },
  ],
  emergE: [
    { titulo: 'Diagnóstico y reparación', items: [
      ['Revisión de daños en empalme, alimentador, tablero, canalizaciones, conductores y aparatos', 'Procedimiento de excepción, caso 3'],
      ['Reparaciones y normalizaciones ejecutadas o supervisadas por el instalador autorizado', 'Procedimiento de excepción, caso 3'],
      ['Sin conductores quemados, derretidos o sin aislación; sin aparatos dañados', 'RIC N°19 6.3'],
    ] },
    { titulo: 'Pruebas y ensayos (RIC N°19)', items: [
      ['Continuidad de los conductores de protección', 'RIC N°19 7.2'],
      ['Resistencia de aislamiento de cada circuito', 'RIC N°19 7.3'],
      ['Resistencia de la puesta a tierra', 'RIC N°19 7.6.5'],
      ['Disparo de los diferenciales con instrumento', 'RIC N°19 7.6.7'],
      ['Polaridad y tensión', 'RIC N°19 7.8'],
      ['Funcionamiento de protecciones, mandos y equipos', 'RIC N°19 7.11'],
    ] },
  ],
  spt: [
    { titulo: 'Inspección visual', items: [
      ['Punto de medición accesible: camarilla de 160 mm de diámetro o cámara de 30 × 30 cm como mínimo', 'RIC N°06 5.15 y 11.3'],
      ['Borne principal de tierra; cada conductor se desconecta por separado y solo con herramienta', 'RIC N°06 5.11 y 5.14'],
      ['Electrodos y conductores desnudos de cobre nuevo; sin aluminio, fierro ni acero sin protección en contacto con el suelo', 'RIC N°06 8.9'],
      ['Conductor desnudo del electrodo de 25 mm² como mínimo', 'RIC N°06 8.7'],
      ['Malla o electrodo enterrado a 0,5 m de profundidad como mínimo', 'RIC N°06 8.11'],
      ['Uniones enterradas con soldadura exotérmica o conector apto para enterrar', 'RIC N°06 7.11 c'],
      ['Conductor de tierra al tablero de igual sección que el alimentador, mínimo 4 mm²', 'RIC N°06 7.11 b'],
      ['Sin interruptores ni fusibles en el conductor de protección', 'RIC N°06 7.6'],
      ['No se usan cañerías de agua o gas, estructuras, ductos flexibles ni bandejas como conductor de protección', 'RIC N°06 5.12 y 7.10'],
      ['Neutro conectado a la tierra de servicio lo más cerca posible del empalme', 'RIC N°06 6.3 y 6.4'],
      ['TN-S: bajadas independientes de tierra de servicio y de protección, unidas en el electrodo y en el tablero principal, aguas arriba de los diferenciales', 'RIC N°05 6.4.3 y 8.7.6.6'],
      ['Protección general con corte omnipolar (fase y neutro)', 'RIC N°06 6.5'],
      ['Masas metálicas de equipos y tableros conectadas a la tierra de protección', 'RIC N°06 7.2'],
      ['Estructura metálica del edificio conectada al sistema de puesta a tierra', 'RIC N°06 5.9'],
      ['Uniones a la vista identificables, accesibles y protegidas de golpes y corrosión', 'RIC N°06 8.10'],
    ] },
    { titulo: 'Pruebas', items: [
      ['Ensayo de equipotencialidad', 'RIC N°06 12.2 a'],
      ['Medición de la resistencia de puesta a tierra (anexo 6.3, IEEE 81 o IEC 61557-5)', 'RIC N°06 11.1 y 12.2 b'],
      ['Medición de corrientes falsas o no deseadas por el conductor de tierra', 'RIC N°06 12.2 c'],
      ['Prueba de continuidad de los conductores de protección', 'RIC N°06 12.2 d'],
    ] },
    { titulo: 'Registro de la inspección', items: [
      ['Instrumento con certificado de calibración vigente (24 meses o menos; el anexo 6.3 pide no más de 1 año al medir)', 'RIC N°06 11.4 y anexo 6.3'],
      ['Registro fotográfico de la medición', 'RIC N°06 11.4 y 12.3 h'],
      ['Estado general de los conductores y nivel de corrosión', 'RIC N°06 12.3 a y b'],
      ['Estado de las uniones y componentes', 'RIC N°06 12.3 c'],
      ['Desviaciones respecto de los requisitos y cambios desde la última inspección', 'RIC N°06 12.3 e y f'],
      ['Mejoras o rediseño propuestos, si se requieren', 'RIC N°06 12.3 i'],
    ] },
  ],
};

const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// Copia de la plantilla (la de fábrica o la que guardó el instalador) para un informe nuevo
export function seccionesDesde(plantilla) {
  return plantilla.map((s) => ({ titulo: s.titulo, items: s.items.map((it) => (Array.isArray(it) ? { id: nid(), texto: it[0], ref: it[1] || '', estado: '', nota: '' } : { id: nid(), texto: it.texto, ref: it.ref || '', estado: '', nota: '' })) }));
}
// Guarda la estructura de un informe como plantilla propia (sin resultados)
export const plantillaDesde = (secciones) => secciones.map((s) => ({ titulo: s.titulo, items: s.items.map((i) => ({ texto: i.texto, ref: i.ref })) }));

export function nuevoInforme(tipo, { plantilla, perfil = {}, hoy = new Date().toISOString().slice(0, 10) } = {}) {
  const base = { id: nid(), tipo, fecha: hoy, numero: '', clienteId: '', cliente: { nombre: '', rut: '', direccion: '', comuna: '' }, obraId: '',
    instrumento: { marca: '', serie: '', calibracion: '' }, secciones: seccionesDesde(plantilla || PLANTILLAS[tipo]), observaciones: '', conclusion: '', fotos: [],
    inspector: { nombre: perfil.nombre || '', licencia: perfil.licencia || '', rut: perfil.rut || '' } };
  if (tipo === 'inicial') Object.assign(base, { datos: { tension: '220', sistema: 'mono', esquema: 'TN-S', potencia: '', tensionEnsayo: '500', rTierra: '', mediciones: [] } });
  else if (tipo === 'irve') Object.assign(base, { datos: { tension: '220', sistema: 'mono', esquema: 'TN-S', potencia: '', tensionEnsayo: '500', rTierra: '', mediciones: [], modo: '3', difTipo: 'A6', cargador: '', instalacion: 'existente' } });
  else if (tipo === 'fvRed') Object.assign(base, { datos: { kwp: '', kwInv: '', inversor: '', empalme: '', vocStc: '', metodo: '1', rTierra: '', tReconexion: '', tLimitacion: '', strings: [] } });
  else if (tipo === 'fvAislada') Object.assign(base, { datos: { kwp: '', kwh: '', vbanco: '', quimica: 'litio', inversor: '', controlador: '', voc: '', rTierra: '', vocStc: '', metodo: '1', strings: [] } });
  else if (tipo === 'emergF' || tipo === 'emergE') Object.assign(base, { datos: { numCliente: '', region: '', fibe: '', utm: '', hora: '', celular: '', profesion: '', clase: '' } });
  else Object.assign(base, { datos: { uso: 'ambas', electrodo: 'Barra copperweld', metodo: 'Caída de potencial (62%)', suelo: 'seco', lecturas: [], rFinal: '', cond62: false, vs: '50', i0: '0,03' } });
  return base;
}

export function avance(inf) {
  const its = inf.secciones.flatMap((s) => s.items);
  const r = { total: its.length, hechos: 0, ok: 0, no: 0, na: 0 };
  for (const i of its) if (i.estado) { r.hechos++; r[i.estado]++; }
  return r;
}

const num = (v) => { const s = String(v ?? '').trim().replace(',', '.'); if (s === '') return null; const x = Number(s); return Number.isFinite(x) ? x : null; };
export { num };

// Resistencia de aislamiento mínima según la tensión de ensayo (tabla N°19.1)
export const MIN_AISLACION = { 250: 0.25, 500: 0.5, 1000: 1.0 };
export const T_DIF_MAX = 300; // ms, disparo a IΔn de un diferencial de tipo general (IEC 61008/61009)
export const CAIDA_MAX = 5; // %, total al punto más desfavorable (RIC N°03)

// Evalúa una fila de mediciones de un circuito: devuelve los valores fuera de rango
// Protección escrita como "C16", "2x25 C" o "B 10": curva y corriente nominal
export function leerProteccion(txt) {
  const s = String(txt || '').toUpperCase().replace(/\s+/g, '');
  const m = s.match(/(?:^|[^A-Z])([BCD])(\d+(?:[.,]\d+)?)A?$/) || s.match(/^(?:\d+[X×P])?([BCD])?(\d+(?:[.,]\d+)?)A?([BCD])$/);
  if (!m) return null;
  const curva = m[3] || m[1]; const In = Number(String(m[2]).replace(',', '.'));
  return curva && In > 0 ? { curva, In } : null;
}
// Zs máxima en TN-S con el automático del circuito (RIC N°19, tabla 19.2.1: 220 V / Ia, Ia = 5, 10 o 20 × In)
export function zsMaxCircuito(prot) {
  const p = leerProteccion(prot);
  if (!p) return null;
  return Math.round((220 / ({ B: 5, C: 10, D: 20 }[p.curva] * p.In)) * 100) / 100;
}

// Límite del bucle: TT menos de 80 Ω (RIC N°19, anexo 19.2); TN, tabla 19.2.1 del automático, u 80 Ω con doble protección
// diferencial, la del circuito y la principal, de 300 mA o menos (7.6.6.4)
export function limiteZs(prot, esquema = 'TN-S', doble = false) {
  if (esquema === 'TT') return 80;
  if (!String(esquema).startsWith('TN')) return null;
  return doble ? 80 : zsMaxCircuito(prot);
}

export function evaluarCircuito(m, tensionEnsayo = '500', esquema = 'TN-S', doble = false) {
  const min = MIN_AISLACION[tensionEnsayo] ?? 0.5;
  const malos = [];
  const zsMax = limiteZs(m.prot, esquema, doble);
  const zs = num(m.zs); if (zs != null && zsMax != null && (esquema === 'TT' ? zs >= zsMax : zs > zsMax)) malos.push('zs');
  for (const k of ['aFF', 'aFN', 'aFT', 'aNT']) { const v = num(m[k]); if (v != null && v < min) malos.push(k); }
  const t = num(m.tdis); if (t != null && t > T_DIF_MAX) malos.push('tdis');
  const c = num(m.caida); if (c != null && c > CAIDA_MAX) malos.push('caida');
  const hay = ['aFF', 'aFN', 'aFT', 'aNT', 'tdis', 'caida', 'cont', 'zs'].some((k) => num(m[k]) != null);
  return { malos, cumple: hay ? malos.length === 0 : null, min, zsMax };
}

// ---------- Fotovoltaica: aislación del generador y strings (RGR N°02 tabla 2; ITG RIC N°9.1 11.28) ----------
export const VOC_MAX_STRING = 1000; // V, RGR N°02 punto 24
export const DESVIO_VOC = 5; // %, buena práctica (IEC 62446-1): strings iguales no deberían diferir más que esto
// Tensión del sistema = Voc STC del string × 1,25; define la tensión de ensayo y el mínimo
export function ensayoAislacionFV(vocStc) {
  const v = num(vocStc);
  if (v == null || v <= 0) return null;
  const sistema = Math.round(v * 1.25 * 10) / 10;
  const r = sistema < 120 ? { tension: 250, min: 0.5 } : sistema <= 500 ? { tension: 500, min: 1 } : { tension: 1000, min: 1 };
  return { sistema, ...r };
}
// Una fila de string: Voc y Isc medidos, polaridad y aislación (+ a tierra, − a tierra, o + y − en cortocircuito a tierra)
export function evaluarString(s, vocStc, metodo = '1') {
  const e = ensayoAislacionFV(num(s.vocStc) ?? vocStc);
  const min = e ? e.min : 1;
  const malos = [];
  const voc = num(s.voc); const esp = num(s.vocEsp);
  if (voc != null && voc > VOC_MAX_STRING) malos.push('voc');
  else if (voc != null && esp && Math.abs(voc - esp) / esp * 100 > DESVIO_VOC) malos.push('voc');
  if (s.pol === 'no') malos.push('pol');
  const ks = metodo === '2' ? ['aCorto'] : ['aPos', 'aNeg'];
  for (const k of ks) { const v = num(s[k]); if (v != null && v < min) malos.push(k); }
  const hay = ['voc', 'isc', ...ks].some((k) => num(s[k]) != null) || !!s.pol;
  return { malos, cumple: hay ? malos.length === 0 : null, min, tension: e?.tension ?? null };
}
// Pruebas de tiempo del inversor (RGR N°02 punto 24): reconexión de 60 s o más y limitación de inyección en 5 s o menos
export function evaluarTiemposFV(d) {
  const tr = num(d.tReconexion); const tl = num(d.tLimitacion);
  return { reconexion: tr == null ? null : tr >= 60, limitacion: tl == null ? null : tl <= 5 };
}
const stringsMalos = (d) => (d.strings || []).filter((x) => evaluarString(x, d.vocStc, d.metodo).cumple === false).length;

// ---------- Electromovilidad: diferencial según el modo de carga (RIC N°15 12.5) ----------
export const DIF_IRVE = { A: 'Tipo A 30 mA', A6: 'Tipo A 30 mA + detección CC 6 mA', B: 'Tipo B 30 mA' };
export function difIRVE(modo, tipo) {
  if (modo === '3') return tipo === 'B' || tipo === 'A6' ? { ok: true, txt: 'Cumple 12.5.4' } : { ok: false, txt: 'En modo 3 el tipo A solo sirve si el cargador o un equipo aparte detecta fuga CC de 6 mA (12.5.4)' };
  return { ok: true, txt: `Modo ${modo}: al menos tipo A (o de tipo superior, como el B) de 30 mA (${modo === '4' ? '12.5.6' : '12.5.2 y 12.5.3'})` };
}

// Puesta a tierra: valor final, límites y si cumple
export function evaluarSPT(d) {
  const lects = (d.lecturas || []).map((l) => num(l.r)).filter((x) => x != null);
  const rFinal = num(d.rFinal) ?? (lects.length ? Math.round((lects.reduce((a, b) => a + b, 0) / lects.length) * 100) / 100 : null);
  const limServicio = d.cond62 ? 80 : 20; // RIC N°06 6.1 y 6.2
  const vs = num(d.vs) || 50; const i0 = num(d.i0);
  const limProteccion = i0 ? Math.round((vs / i0) * 10) / 10 : null; // RIC N°06 7.3: RTP = Vs / I0
  const cumpleS = rFinal == null || d.uso === 'proteccion' ? null : rFinal <= limServicio;
  const cumpleP = rFinal == null || d.uso === 'servicio' || limProteccion == null ? null : rFinal <= limProteccion;
  const partes = [cumpleS, cumpleP].filter((x) => x != null);
  return { rFinal, limServicio, limProteccion, cumpleS, cumpleP, cumple: partes.length ? partes.every(Boolean) : null, promedio: !num(d.rFinal) && lects.length > 0 };
}

// Avisos sobre el método con que se midió la puesta a tierra
export function avisoMetodoSPT(metodo) {
  if (/^Pinza/.test(metodo || '')) return 'La pinza solo se acepta para inspeccionar una puesta a tierra existente: no es un método válido para la recepción inicial (RIC N°06, anexo 6.3, 3). Para una instalación nueva mide por caída de potencial.';
  if (/^Wenner/.test(metodo || '')) return 'Wenner mide la resistividad del terreno, no la resistencia de la puesta a tierra. La resistencia se mide por caída de potencial (RIC N°06, anexo 6.3, 1).';
  return '';
}

// Calibración vigente: 24 meses o menos (RIC N°06 11.4). Con años = 1, el límite del anexo 6.3 para medir la puesta a tierra.
export function calibracionVigente(fechaCal, hoy = new Date().toISOString().slice(0, 10), anos = 2) {
  if (!fechaCal) return null;
  const [y, m, d] = fechaCal.split('-').map(Number);
  const vence = new Date(y + anos, m - 1, d);
  const [hy, hm, hd] = hoy.split('-').map(Number);
  return new Date(hy, hm - 1, hd) <= vence;
}

// Conclusión sugerida según lo marcado y medido
export function conclusionSugerida(inf) {
  const a = avance(inf);
  const d = inf.datos || {};
  const t = evaluarTiemposFV(d);
  const malas = inf.tipo === 'inicial' || inf.tipo === 'irve'
    ? (d.mediciones || []).filter((m) => evaluarCircuito(m, d.tensionEnsayo, d.esquema, d.dobleDif).cumple === false).length + (inf.tipo === 'irve' && !difIRVE(d.modo, d.difTipo).ok ? 1 : 0)
    : inf.tipo === 'fvRed' ? stringsMalos(d) + (t.reconexion === false ? 1 : 0) + (t.limitacion === false ? 1 : 0)
      : inf.tipo === 'fvAislada' ? stringsMalos(d)
        : inf.tipo === 'spt' ? (evaluarSPT(d).cumple === false ? 1 : 0) : 0;
  const detalle = () => `${a.no ? `${a.no} punto${a.no > 1 ? 's' : ''} de inspección con observaciones` : ''}${a.no && malas ? ' y ' : ''}${malas ? `${malas} medición${malas > 1 ? 'es' : ''} fuera de rango` : ''}`;
  if (inf.tipo === 'fvAislada' || inf.tipo === 'fvRed') {
    if (a.hechos < a.total) return `Faltan ${a.total - a.hechos} puntos por revisar.`;
    if (a.no || malas) return `La instalación NO cumple: ${detalle()}. Deben corregirse y repetirse las pruebas antes de la puesta en marcha (${inf.tipo === 'fvRed' ? 'RGR N°02/2024, punto 24' : 'ITG RIC N°9.1, 18.2'}).`;
    return inf.tipo === 'fvRed'
      ? 'Se realizaron las verificaciones, ensayos y mediciones del punto 24 de la Instrucción Técnica RGR N°02/2024 (continuidad, aislamiento, puesta a tierra, protecciones y funcionamiento del inversor) con resultados conformes. El generador fotovoltaico está en condiciones de declararse (TE4) y de realizar el protocolo de conexión con la empresa distribuidora.'
      : 'Se verificaron los aspectos del punto 18.3 de la ITG RIC N°9.1/2021 con resultados conformes. El sistema fotovoltaico aislado está en condiciones de ponerse en servicio.';
  }
  if (inf.tipo === 'irve') {
    if (a.hechos < a.total) return `Faltan ${a.total - a.hechos} puntos por revisar.`;
    if (a.no || malas) return `La instalación NO cumple: ${detalle()}. Deben corregirse y repetirse los ensayos afectados antes de declararla (RIC N°19 7.1.6).`;
    return 'Se verificó la instalación de recarga de vehículos eléctricos según el Pliego Técnico RIC N°15 y se realizaron las pruebas del RIC N°19 con resultados conformes. La instalación está en condiciones de declararse (TE6) y ponerse en servicio.';
  }
  if (inf.tipo === 'emergF' || inf.tipo === 'emergE') {
    if (a.hechos < a.total) return `Faltan ${a.total - a.hechos} puntos por revisar.`;
    if (a.no) return inf.tipo === 'emergF'
      ? 'La instalación NO cumple las pruebas mínimas. Queda desconectada y se informa a SENAPRED para coordinar la reparación (procedimiento de excepción, caso 2).'
      : 'La instalación NO está apta para energización: deben corregirse las observaciones y repetirse las pruebas.';
    return inf.tipo === 'emergF'
      ? 'La instalación cumple las pruebas mínimas de verificación y no presenta riesgo para las personas. Se declara mediante TE1 "Proceso Catástrofe" dentro de 5 días hábiles desde las pruebas y la conexión.'
      : 'Se revisó la instalación, se hicieron las reparaciones y normalizaciones necesarias y las pruebas del RIC N°19 con resultados satisfactorios. La instalación está apta para su puesta en servicio y no presenta riesgos para las personas y cosas.';
  }
  if (a.hechos < a.total) return `Faltan ${a.total - a.hechos} puntos por revisar.`;
  if (a.no || malas) return `La instalación NO cumple: ${detalle()}. Deben corregirse y repetirse los ensayos afectados antes de declarar la instalación (RIC N°19 7.1.6 y 8.1.2.2).`;
  return inf.tipo === 'inicial'
    ? 'Se realizó la inspección, las pruebas y los ensayos indicados en el Pliego Técnico RIC N°19, con resultados conformes. La instalación está en condiciones de ser declarada y puesta en servicio.'
    : 'Se inspeccionó y midió el sistema de puesta a tierra según el Pliego Técnico RIC N°06, con resultados conformes.';
}

// Coordenadas geográficas a UTM WGS84 (el Anexo F pide la coordenada en UTM). Chile: husos 18 y 19 sur.
export function aUTM(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const a = 6378137; const f = 1 / 298.257223563; const k0 = 0.9996;
  const e2 = f * (2 - f); const ep2 = e2 / (1 - e2);
  const zona = Math.floor((lon + 180) / 6) + 1;
  const lon0 = ((zona - 1) * 6 - 180 + 3) * Math.PI / 180;
  const φ = lat * Math.PI / 180; const λ = lon * Math.PI / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2); const T = Math.tan(φ) ** 2; const C = ep2 * Math.cos(φ) ** 2; const A = Math.cos(φ) * (λ - lon0);
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * φ - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * φ) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * φ) - (35 * e2 ** 3 / 3072) * Math.sin(6 * φ));
  const este = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  let norte = k0 * (M + N * Math.tan(φ) * (A ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720));
  if (lat < 0) norte += 10000000;
  return { zona, hemisferio: lat < 0 ? 'S' : 'N', este: Math.round(este), norte: Math.round(norte) };
}
export const textoUTM = (u) => (u ? `Huso ${u.zona}${u.hemisferio} · E ${u.este.toLocaleString('es-CL')} · N ${u.norte.toLocaleString('es-CL')} (WGS84)` : '');
