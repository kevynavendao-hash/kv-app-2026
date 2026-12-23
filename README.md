# Calculadoras RIC

App web instalable (PWA) con cálculos para instalaciones de consumo según los pliegos técnicos RIC de la SEC (Chile). Funciona sin internet una vez abierta.

## Google Play: prueba gratis y suscripción

La app oficial pasa a Google Play como app aparte (`cl.ric.calculadoras.play`): se descarga gratis, trae **7 días de prueba** y luego se paga una suscripción **mensual ($5.990)** o **anual ($59.990)** con Google Play Billing. La APK de prueba (códigos que caducan) avisa y se bloquea el 17-12-2026 (se puede mover con `"cierrePrueba"` en `version.json`). La APK de GitHub (código fijo) sigue funcionando hasta que se ponga `"cierre"` en `version.json`, cuando la app de Play ya esté publicada. El bloqueo manda a Google Play y deja entrar a *Respaldo* para pasar los datos a la app nueva.

Pasos en Play Console (cuenta, perfil de pagos, productos, ficha, prueba cerrada) en [GOOGLE-PLAY.md](GOOGLE-PLAY.md). Cobro nativo en `android/app/src/main/java/cl/ric/calculadoras/SuscripcionPlugin.java`, pantalla en `suscripcion.js`, reglas en `suscripcion-core.js`, cierre de las APK en `cierre.js`. El AAB se compila con *Actions › App para Google Play (AAB)*. Política de privacidad: `privacidad.html`.

## Asistente "Nueva instalación"

Pregunta tipo de consumidor, empalme, canalizaciones (embutida, a la vista, intemperie, subterránea), recintos con centros y enchufes, y equipos. Entrega:
mínimos por recinto (RIC N°10), demanda (RIC N°03), circuitos con protección, curva, sección, conductor, ducto y caída de tensión, tablero de ejemplo con diferenciales (tipo A o B, RIC N°05 7.8.3) y reserva de 25% (RIC N°02 y N°10), alimentador con su neutro (50 % mayor con cargas no lineales, RIC N°04 5.3) y el tubo desde el medidor (32 mm o más y el doble de la sección, RIC N°01 7.15), materiales por tipo de canalización (RIC N°04) y datos faltantes. En ambientes explosivos la capacidad de los conductores baja un 15 % (RIC N°12, 11.1.5).

**Editar circuitos:** con *✏️ Editar circuitos* los circuitos propuestos pasan a ser editables. Se pueden agregar, quitar y ordenar circuitos, ponerles nombre y elegir qué lleva cada uno: centros y enchufes de cada recinto (todos o algunos) y equipos, con *Mover a…* o *Traer a este circuito*. Cada circuito muestra su automático de referencia (polos, corriente y curva, RIC N°10 5.1.4.1, 5.1.4.2 y 5.1.4.4), el diferencial que lo protege, el conductor, el ducto y la caída de tensión, y todo lo demás (tablero, diagrama, plano, memoria y materiales de la cotización) se recalcula con cada cambio. Los avisos del RIC no bloquean: mínimo de circuitos en viviendas (5.2 b), enchufes de cocina y lavadero en circuito exclusivo (5.2 d), horno o cocina eléctrica en circuito independiente (5.2 e), iluminación y enchufes separados en locales (5.3), carga sobre el 90% del automático (5.1.4.4) y cargas sin circuito. Si después cambian los recintos o equipos, lo nuevo se suma al circuito que ya tenía esa carga o queda "sin circuito" para asignarlo. *↺ Volver a los automáticos* descarta los cambios.

## Diagrama unilineal

En *Nueva instalación*, junto a los circuitos propuestos, la app dibuja un diagrama unilineal de referencia en SVG (funciona sin internet), con la simbología del anexo 18.3 y la forma del anexo 18.5 del RIC N°18: empalme con medidor e interruptor, puesta a tierra T.P. y T.S., alimentador, protección general, diferenciales, automáticos, sección y ducto de cada circuito y reserva. Se puede guardar o compartir como imagen PNG. Los datos que la app no calcula (poder de ruptura, marcas, valor medido de tierra) quedan indicados para completarlos.

## Plano y recorridos

En *Nueva instalación*, cada recinto acepta ancho y largo (la superficie se calcula sola). Después de calcular, aparece un plano simple con los recintos ubicados en filas. Con el dedo se pueden mover y cambiar de tamaño los recintos, y mover los centros, enchufes, interruptores, equipos con circuito propio y el tablero. Tiene zoom y queda guardado en el teléfono.

En el modo *Letras*, cada interruptor lleva una letra (a, b, c…) y los centros que enciende llevan la misma, como en los planos. Se toca un interruptor y luego sus centros; tocando la pared de un recinto se agrega otro interruptor. Dos interruptores con la misma letra se calculan como combinación (escalera).

En el modo *Embutido / sobrepuesto*, cada tramo se marca tocándolo (o todo un circuito de una vez). Por defecto toma el tipo de canalización de la instalación. En el plano, el tramo embutido va con línea continua y el sobrepuesto con línea de trazos. Cada tramo incluye la bajada al punto al que llega.

En ese mismo modo, al elegir un tramo se puede poner una caja de derivación (punto negro, símbolo 2.9 del anexo 18.3 del RIC N°18). La caja corta el tramo en dos partes y cada una puede ser de un tipo distinto; puesta justo sobre un enchufe o interruptor, separa el tramo por el cielo de la bajada por el muro. Las cajas se mueven en *Puntos* y se quitan tocándolas.

Además, la app cuenta sola una caja por centro, una caja rectangular por enchufe, interruptor o equipo, y una caja de derivación sobre cada enchufe o equipo desde el que sigue el recorrido. Cada caja es embutida o sobrepuesta según el tramo que llega a ella, y así pasan a la cotización.

Tocando un circuito (en los botones bajo el plano o en su fila de la tabla) se resalta en el plano con sus tramos, puntos y cajas, y el resto queda tenue; en *Embutido / sobrepuesto* solo se pueden tocar sus tramos. Tocándolo de nuevo se ven todos.

Con esas posiciones la app estima, por circuito, los metros de canalización y de cable y el punto más lejano. Los recorridos son en ángulo recto por el cielo desde el tablero (árbol de menor largo), con bajadas a enchufes (0,3 m), interruptores (1,1 m, RIC N°10 5.1.2.4) y equipos, fase, neutro y tierra por circuito y 10% extra. En iluminación, a cada interruptor baja fase y retorno (3 hilos en combinación) hasta el centro más cercano de su letra, y el retorno sigue a los demás centros de esa letra. Es una aproximación: no incluye el alimentador ni desvíos por vigas o puertas. Si la opción está marcada, *Cotizaciones › Importar desde Nueva instalación* usa estos metros para el cable y la tubería (separada en embutida y sobrepuesta, con abrazaderas cada 1,2 m para la sobrepuesta según la tabla 4.24 del RIC N°04), cobra la mano de obra por punto embutido o a la vista según el tramo, y el punto más lejano se puede usar como largo de circuito para la caída de tensión. Lógica en `plano.js`, interfaz en `plano-ui.js`.

## Memoria de cálculo

Para proyectos industriales y comerciales. Se arma por tableros (cada uno indica desde qué tablero se alimenta) y calcula:

- **Cuadro de cargas:** P, FP, rendimiento η, corriente y potencia reactiva por circuito. En motores la potencia es la absorbida (P eje / η), tanto para la corriente como para la reactiva.
- **Factor de potencia:** S = √(P² + Q²), FP = P / S, banco Qc = P · (tan φ1 − tan φ2) para el FP elegido y para 0,93, y capacidad por fase en triángulo (Qc / 3V²ω) y en estrella (Qc / V²ω).
- **Alimentadores:** demanda con factor de demanda por tablero, Ic = 1,25 · In, disyuntor inmediatamente superior, It = I disyuntor / (ft · fa · fs) y sección por la tabla 4.4 del RIC N°04 (series mm² o AWG). Sube la sección si la caída acumulada pasa del 3 % (RIC N°03). El neutro trifásico va 50 % mayor que la fase, salvo que se indique que es igual o que no lleva (RIC N°04, 5.3), y en ambientes explosivos la capacidad baja un 15 % (RIC N°12, 11.1.5).
- **Caída de tensión:** ΔV = k · I · L · (ρ / S · cos φ + x · sen φ), k = √3 trifásica y 2 monofásica (IEC 60364-5-52, anexo G), con el cos φ de cada circuito y alimentador, ρ del cobre en servicio (0,0225 Ω·mm²/m por defecto, se puede elegir otra) y x = 0,08 mΩ/m. Acumulada por tablero y, si se indica largo y sección del circuito, hasta el punto final (5 %). Es la misma fórmula y los mismos valores de la calculadora Caída de tensión, Tableros en árbol, Nueva instalación, cargador EV y fotovoltaica.
- **Cortocircuito:** desde la Ik del empalme, o con red (X = U2² / Sk), transformador (Z, R por pérdidas en el cobre, X = √(Z² − R²)) y cables, con Ik3 = c · U2 / (√3 · Z) en cada punto.
- **Bandeja:** ocupación hasta el 40 % del área útil (RIC N°04, 7.7.9).
- **Malla a tierra:** resistividad aparente Schlumberger, resistividad equivalente por Burgsdorf-Yakobs (sin redondear), sección por Onderdonk con mínimo de 25 mm² (RIC N°06, 8.7) y resistencia por Schwarz, comparada con 20 Ω, 5 Ω (subestación propia) y RTP = VS / I0. Con barras verticales (en el perímetro, primero las esquinas) suma R2 y la resistencia mutua Rm (Schwarz, IEEE Std 80 ec. 53 a 56). La malla se dibuja sola con sus datos: vista superior acotada (largo, ancho, retícula y barras) y vista 3D que se gira con el dedo o el mouse, se acerca con dos dedos, Ctrl + rueda o los botones, y se mueve con Shift + arrastrar. Las dos vistas salen también en el PDF, dibujadas con vectores, y aparecen en *Tensiones de paso y contacto*. Funciona sin internet y sigue el tema claro u oscuro. Lógica y dibujo en `malla-vista.js`.

- **Canalizaciones:** lista de tramos con conductores, ducto o bandeja, largo y tipo.

Para viviendas y locales, *Nueva instalación › Abrir en Memoria de cálculo* trae el proyecto: circuitos con su largo (del plano o el típico) y sección, factor de demanda de la tabla 3.1, protección general, alimentador, canalizaciones y una barra de tierra. Sin motores el alimentador usa Ic = In y no se considera banco de condensadores si el FP cumple 0,93. El cortocircuito se calcula desde la Ik del empalme que informa la distribuidora (monofásico con ida y vuelta), y la tierra con barra, placa o conductor horizontal (tabla 6.4) además de la malla.

**Contenido según el tipo de instalación (RIC N°18, 6.2).** Se elige el tipo (vivienda, edificio o conjunto habitacional, comercio u oficinas, industria, local de reunión de personas, recinto asistencial o ambiente explosivo) y los sistemas que tiene (empalme en MT o subestación, emergencia, autogeneración en paralelo, fotovoltaica, carga de vehículos eléctricos). Con eso la app muestra la lista de lo que debe traer la memoria, marca lo que ya está y lo que falta, y el PDF agrega:

- **Descripción de la obra** (6.2.2): finalidad, ubicación con coordenadas (6.3.5), funcionamiento y criterios de diseño con los pliegos que aplican.
- **Sistema de alimentación** (6.2.3.1): distribuidora, empalme, potencia declarada, esquema de tierra y cortocircuito en el punto de suministro.
- **Cortocircuito en cada tablero y poder de corte** (6.2.3.2.7): a la impedancia de entrada se suma la de cada alimentador (ρ = 0,018, Ik máxima); el poder de corte proyectado se compara con la Ik.
- **Selectividad** entre la protección general de cada tablero y la del tablero que lo alimenta, hasta la Ik del tablero (6.2.3.2.8.1, sobre 20 kW o en MT).
- **Esfuerzos en barras** de tableros sobre 500 A (RIC N°02, 6.2.8; IEC 60865-1 simplificado).
- **Distancias de seguridad** (6.2.3.2.6) que aplican según el tipo: espacios de trabajo (RIC N°02, tabla 2.1), altura de mandos, gas, ductos subterráneos, cruces, escalerillas, baños, recinto de empalmes, zonas clasificadas y subestación (RIC N°13).
- **Iluminación** por recinto con el método de los lúmenes y los niveles del RIC N°10 (6.2.3.2.8.2).
- **Puesta a tierra completa** (6.2.3.2.8.3): fecha, método (Schlumberger o Wenner) e instrumento de la medición de resistividad, curva patrón, capas, resistividad equivalente, diseño, y la resistencia medida por caída de potencial con su curva y la meseta al 61,8 % (RIC N°06, anexo 6.3), más la descripción del sistema (6.2.4.3).
- **Emergencia y sistemas especiales:** fuente, grupo de consumos, transferencia, grupo electrógeno con combustible para 120 min (RIC N°08), listado de circuitos con su emergencia en recintos asistenciales (RIC N°11, 3.4.5), protecciones de autogeneración (RIC N°09, 6.2), fotovoltaica, puntos de carga (RIC N°15, 12.5) y clasificación de áreas (RIC N°12).
- **Especificaciones técnicas** (6.2.4): tableros, protecciones, poder de corte y alimentadores, otros componentes con su norma o certificado, recinto de empalmes y shaft en edificios (6.2.4.4), RIC N°14 y lista de láminas (6.3.8).
- **Cubicación de materiales** (6.2.5) calculada desde la memoria más los ítems que se agreguen, la lista de verificación del contenido con los documentos que se adjuntan (planos, informe de verificación inicial e informe de imágenes) y la firma del proyectista.

Trae un ejemplo con los datos de un taller metalmecánico y genera la memoria en PDF. Lógica en `memoria.js` y `memoria-ric.js`, interfaz en `memoria-ui.js` y `memoria-ric-ui.js`, PDF en `pdf-memoria.js` y `pdf-memoria-ric.js`.

## Esquemas de comandos de motores

Botón propio en el inicio (*Esquemas de comandos de motores*). Son 15 circuitos de fuerza y mando dibujados en SVG (funcionan sin internet). Usan la red chilena de 380/220 V 50 Hz, los colores del RIC N°04, 5.32 (L1 azul, L2 negro, L3 rojo, N blanco, PE verde/amarillo) y las protecciones del RIC N°07: automático y guardamotor dedicados (5.4.11), diferencial (5.6.2.9), asimetría desde 5 HP (5.6.2.8) y protección del mando (5.6.4). Los esquemas son:

- partida directa, con asimetría y desde dos lugares;
- bomba monofásica con boya, bomba o compresor con presostato, bomba de pozo con protección de marcha en seco y ventilador con termostato;
- partida con aviso sonoro y funcionamiento por tiempo;
- inversión de giro con doble enclavamiento y con finales de carrera;
- dos motores en secuencia manual y temporizada, y bombas principal y reserva;
- estrella-triángulo con el térmico a In/√3 (5.6.1.3).

Cada esquema trae su lógica paso a paso y una calculadora para dimensionarlo. Con kW, HP o la corriente de placa entrega el ajuste del guardamotor (o del térmico) y su máximo de 1,25 o 1,15 × In, el rango, el contactor AC-3, el automático, el conductor a 1,25 × In y la asimetría. También incluye materiales, pruebas antes de entregar, errores comunes y las fallas relacionadas.

- **Checklist de protecciones:** con los datos de placa indica qué exige el RIC al motor. Dice si se puede partir directo: hasta 3 kW siempre, y sobre eso según el límite de la distribuidora (5.6.3.2). Revisa el ajuste actual del térmico y deja marcar cada punto revisado.
- **Guía de fallas:** 15 síntomas con causas probables, pasos de medición con multímetro y pinza, buscador y seguridad antes de medir.
- **Tablas y símbolos:** ajustes orientativos por potencia (380 V y 220 V), categorías AC-1/AC-3/AC-4/AC-15, simbología IEC 60617 dibujada por la app y colores de pilotos y pulsadores (IEC 60204-1).

Datos y lógica en `comandos.js`, dibujo en `comandos-svg.js` y pantallas en `comandos-ui.js`.

## Motores y mantenimiento

Grupo propio en el inicio, pensado para el mantenimiento de motores monofásicos y trifásicos y sus tableros:

- **Motor: cable y protecciones:** In, conductor (1,25 × In o tabla 7.1), sección por corriente y caída, caída en la partida, ajuste y rango del relé térmico o guardamotor, contactor AC-3, automático dedicado, diferencial y asimetría (RIC N°07, 5.4.11, 5.5, 5.6.1 a 5.6.3). En estrella-triángulo el térmico y los contactores van a In/√3 (5.6.1.3).
- **Alimentador de un grupo de motores:** una fila por tipo de motor (cantidad, corriente de placa, régimen, partida y grupo de enclavamiento) y otras cargas. Corriente del RIC N°07, 5.5.5 a 5.5.7 (plena carga de los permanentes, tabla 7.1 para los demás y 25 % del motor de mayor potencia; con enclavamientos, el caso mayor), sección por corriente y caída que además deja sitio para un calibre comercial (RIC N°03, 5.2.2), y corriente al partir el motor que más pide. En `calc.js` (`alimentadorMotores`, `seccionConProteccion`) y `calcs-grupo.js`; las filas repetidas son el campo `filas` de `filas.js`.
- **Eficiencia y clase IE:** con datos de placa (clase IE según IEC 60034-30-1 a 50 Hz, pérdidas, costo anual y ahorro al cambiar a IE3 o IE4) o medida en terreno (potencia absorbida y carga por el método del deslizamiento).
- **Velocidad, deslizamiento y torque:** ns = 120 · f / p, deslizamiento, T = 9.550 · P / n y rpm con variador.
- **Tipo de partida:** corriente y torque en directa, estrella-triángulo, autotransformador, partidor suave y variador, y elementos del estrella-triángulo.
- **Condensador para el motor:** Qc para el cos φ deseado, límite de autoexcitación con la corriente en vacío, µF por fase y conductor al 135 % (RIC N°07, cap. 6).
- **Desbalance de tensión y corriente:** según NEMA MG 1, con el factor de reducción de potencia (asimetría obligatoria desde 5 HP, 5.6.2.8).
- **Aislamiento del motor:** megger corregido a 40 °C, DAR, índice de polarización (IEEE 43) y desbalance de resistencia de bobinas.
- **Motor monofásico: condensador:** prueba de µF con capacímetro o con tensión y corriente.
- **Checklist de mantenimiento** (se guarda en el teléfono, con las 5 reglas de oro del RIC N°17) y **Conexiones y planos de mando** (bornes Y/Δ, numeración de contactos, letras IEC 81346 y lectura de una partida directa).
- **Esquemas de placa de bornes** (en *Conexiones y planos de mando*): dibujos en SVG de la placa de 6 bornes en estrella y triángulo, Dahlander de par constante o variable (Δ/YY, Y/YY) y de potencia constante (YY/Δ) en baja y alta, y motor de dos devanados separados. Cada dibujo muestra a qué bornes llega L1, L2 y L3, las pletinas y los bornes que quedan libres, con marcas IEC 60034-8. Incluye cómo reconocer cada tipo y la protección por cada velocidad (RIC N°07, 5.2.4, 5.3.1 y 5.6.1.7). Datos y dibujo en `bornes.js`, pruebas en `tests/bornes.test.mjs` (revisan la conexión resultante de cada placa).

Lógica en `motores.js`, pruebas en `tests/motores.test.mjs` y `tests/grupo-motores.test.mjs`.

## Terreno, iluminación y transformadores

- **Iluminación interior (lúmenes):** niveles mínimos del anexo 10.1 del RIC N°10 por recinto y tarea (Em, UGR, U0, Ra; en viviendas, valores orientativos), índice del local, factor de utilización (estimado o de la ficha), factor de mantenimiento, cantidad y distribución de luminarias, iluminancia lograda, W/m², VEEI y circuitos (RIC N°10, 5.3). En `iluminacion.js`.
- **Selectividad de protecciones:** curvas tiempo-corriente típicas de automáticos modulares (IEC 60898-1: térmico entre 1,13 y 1,45 In, magnético B, C o D), cajas moldeadas termomagnéticas (IEC 60947-2, Ir e Im ajustables) y relés electrónicos LSI (Ir y tr, corto retardo Isd y tsd, instantáneo Ii). Compara la banda de aguas arriba con la de aguas abajo hasta la Ik del tablero: selectividad total, parcial hasta Is o nula, con gráfico bilogarítmico y propuestas (curva D, automático mayor, corto retardo). También diferenciales en serie (tipo S y 3 veces la sensibilidad, RIC N°05 8.7.6.9 y 8.7.7.7). En `selectividad.js` y `calcs-protecciones.js` (RIC N°10, 5.1.4.2; RIC N°18, 6.2.3.2.8).
- **Tensiones de paso y contacto:** IEEE Std 80-2013 como pide el anexo 6.1 del RIC N°06 en instalaciones con transformador de media tensión. Tolerables para 50 o 70 kg con capa superficial (Cs), y en la malla rectangular Em = ρ · Km · Ki · IG / LM y Es = ρ · Ks · Ki · IG / LS, con barras en el perímetro o repartidas, GPR y la retícula que cumple. Validado con los ejemplos B.1 y B.2 de IEEE 80. También en la memoria, con subestación propia. En `paso-contacto.js`.
- **Grupo electrógeno:** potencia según el régimen de ISO 8528-1 (ESP, LTP, PRP, COP, con horas al año y carga media de 24 h), pérdida por altura y temperatura (RIC N°07, 5.4.7; tabla del fabricante o estimación), kVA por factor de potencia, caída de tensión al partir el motor mayor con la X'd del alternador frente a la clase G1, G2 o G3 de ISO 8528-5, grupo comercial y corriente nominal. Sistema de emergencia del RIC N°08 (grupos 0, 1 y 2, transferencia automática, 0,6 y 0,85 Un, UPS en grupo 2, 120 min de combustible, batería, cables RZ1-K (AS+), pruebas anuales), paralelo con la red (RIC N°09 y RGR N°05/2020), emisiones (DS 38/2020: horómetro y declaración anual en el RETC; PPDA), ruido en el receptor por zona y horario (DS 38/2011), estanque (DS 160: declaración TC4, pretil, tanques en edificios) y sala (OGUC 4.3.15). En `grupo-electrogeno.js` y `calcs-respaldo.js`.
- **Alumbrado de emergencia:** cantidad de equipos por cálculo punto por punto (óptica lambertiana, del lado seguro) para la tabla 8.3 del RIC N°08: evacuación 1 lux en el eje, antipánico 0,5 lux sin la franja de 0,5 m y trabajo riesgoso 10 % con mínimo 15 lux, con Emáx/Emín de 40 o 10. 5 lux en los puntos a) y h), puntos obligatorios del 10.7, autonomía de 1 o 2 h, encendido, montaje a 2 m (10.9), equipos autónomos (8.10) y distancia de identificación de la señal de salida (10.19). En `iluminacion-emergencia.js`.
- **Balance de fases:** lee los circuitos monofásicos de un texto («Cocina 3500 R; Enchufes 1,5 kW S; Termo 12 A T»), propone la repartición entre R, S y T con menos desequilibrio (mayor primero a la fase más liviana y luego movimientos e intercambios), la compara con la actual, lista los cambios y calcula la corriente del neutro (RIC N°10, 5.1.1.5).
- **Armónicos y neutro:** IN = 3 · h3 · Ib, factor de IEC 60364-5-52 anexo E (por fase o por neutro, 0,86), sección por la tabla 4.4 y neutro mínimo del RIC N°03, 6.4 (igual a la fase, o 50 % mayor con filtro concentrado o sin filtros).
- **Protección contra sobretensiones (DPS):** tipo 1, 1 + 2 o 2 según pararrayos y acometida, Iimp ≥ 12,5 kA, In ≥ 5 kA (y N-PE en TT), Uc según esquema (1,1 · U0; √3 · U0 en IT), Up ≤ 2,5 kV, categorías de sobretensión, conexión CT1 o CT2, cables ≤ 0,5 m y 6 o 16 mm², DPS adicional a más de 10 m y tipo 3 para electrónica (IEC 60364-4-44 y 5-53). Avisa cuando el RIC lo exige: tierra de servicio hasta 80 Ω (RIC N°06, 6.2.2), ascensores y centros de datos (RIC N°11, 8.3.12 y 9.5.3.3), centros de control de motores (RIC N°07, 5.6.2.10) y recarga pública de vehículos (RIC N°15, 12.7). Lógica en `calidad.js`, pantallas en `calcs-calidad.js`.
- **Eficiencia energética (RIC N°14):** edificios exentos (2.3.1 a 2.3.3), caída máxima de 2 % en alimentadores y 3 % en ramales (5.1), mediciones separadas por uso (5.2.1), sensores de presencia por zonas de hasta 200 m², zonas de estacionamiento de hasta 350 m², rieles a 100 W/m (5.3), alumbrado exterior y pruebas funcionales (5.9.2). En `eficiencia.js`. En la memoria de cálculo, la opción «Edificio obligado por el RIC N°14» revisa los alimentadores con 2 % acumulado y cada circuito con 3 % del tablero al punto, sin pasar el 5 % total.
- **Cortocircuito en un punto:** desde la Ik del empalme o un transformador propio, Ik máxima en el tablero contra el poder de ruptura del automático e Ik mínima de la falla a tierra, con la vuelta por la tierra de protección (RIC N°05, 8.7.6.2), al final del circuito contra el disparo magnético de la curva B, C o D, con el largo máximo del circuito. En `cortocircuito.js`.
- **Transformador** (en *Motores y transformadores*): corrientes y relación de placa, Ik en bornes, ensayos de vacío (Rfe, Xm, I0 %) y de cortocircuito (ucc, Req, Xeq, Pcu llevada a In), rendimiento, carga de máximo rendimiento y regulación. En `transformador.js`.
- **Termografía:** prioridad según ΔT con el criterio NETA MTS, contra un componente similar o contra el ambiente, y ΔT llevado a la corriente nominal.
- **Plan de mantenimiento** (en *Terreno*): rutinas por equipo (tablero, puesta a tierra, emergencia, motor, transformador y FV) con frecuencia y tipo, checklist que queda guardado, tipos de mantenimiento, 5 pasos para armar un plan y 5 reglas de oro (RIC N°17 5.3, 6.1 y 6.3.2; RIC N°06 12; RIC N°08 6.9 a 6.11). En `mantenimiento.js`.

Pantallas en `calcs-terreno.js`, pruebas en `tests/terreno.test.mjs`.

## Sondeo eléctrico vertical (SEV)

- **Mediciones** Schlumberger (AB/2, MN/2 y R, con MN finito) o Wenner (a y R), o ρa directa; se pueden pegar desde una planilla.
- **Modelo directo** por filtro lineal (método de Ghosh) con coeficientes propios de 63 puntos (8 por década) para Schlumberger ideal (núcleo J1) y potencial (núcleo J0). Validado contra la serie de imágenes exacta de dos capas (error < 0,01 %) y superpuesto sobre las láminas de Orellana-Mooney.
- **Ajuste por mínimos cuadrados** (Levenberg-Marquardt en logaritmos) de 1 a 5 capas con varios modelos de partida, error RMS e incertidumbre de cada parámetro.
- **Curvas patrón** de dos y tres capas (familias H, K, A y Q de las láminas, una curva por E2/E1) calculadas y trasladadas a una cruz que se mueve sobre los puntos; muestra la curva que mejor sigue los datos y permite afinarla.
- **Resistividad equivalente** por Burgsdorf-Yakobs para la malla y traspaso de capas, mediciones y medidas a la memoria de cálculo.
- **Curva patrón que corresponde** (tipo H, K, A, Q y razones de las láminas) e **informe PDF** con gráfico bilogarítmico, capas, ρ equivalente y mediciones (`pdf-sev.js`).
- **Uso académico e hidrogeológico:** tipo de curva, parámetros de Dar Zarrouk (S y T), rangos típicos de resistividad y guía de interpretación.

Cálculo en `sev.js`, pantalla en `sev-ui.js`, pruebas en `tests/sev.test.mjs`.

## Seguridad eléctrica (NFPA 70E 2021 como referencia)

Sección del inicio para trabajar seguro antes de abrir un tablero. En Chile la NFPA 70E no es obligatoria: lo exigible es el RIC N°17 (programa de seguridad eléctrica y 5 reglas de oro, 6.3.2); la app lo aclara en cada pantalla.

- **Energía incidente por arco:** Doughty-Neal (anexo D.3) hasta 600 V, en caja o al aire, y Ralph Lee (D.2) sobre 600 V; fuera de 16 a 50 kA usa el mayor de los dos. Límite de arco a 1,2 cal/cm², ropa con arc rating según la tabla 130.5(G), datos para la etiqueta del tablero (130.5(H)) y tiempos de despeje típicos pasados a 50 Hz.
- **Categoría de EPP por tabla:** tabla 130.7(C)(15)(a) con sus máximos de corriente y tiempo, reducción por protección limitadora de 200 A o menos y EPP de la tabla 130.7(C)(15)(c).
- **Distancias de aproximación:** límites limitado y restringido en alterna y continua (tablas 130.4(E)(a) y (b)) y clase de guantes aislantes.
- **Checklist de trabajo seguro:** planificación, 5 reglas de oro con bloqueo y etiquetado (RIC N°17 6.3.2 y NFPA 70E 120.5), vuelta al servicio, tareas con arco probable (tabla 130.5(C)) y permiso de trabajo energizado.
- **EPP contra arco y guantes:** categorías 1 a 4, clases de guantes 00 a 4, ropa prohibida y contenido de la etiqueta.

Cálculo en `seguridad.js`, pantallas en `seguridad-ui.js`, pruebas en `tests/seguridad.test.mjs` (comprueban los ejemplos resueltos del anexo D).

- **Permisos y bloqueos:** registro de bloqueo y etiquetado (fuentes, candado por persona con hora, verificación y liberación) y permiso de trabajo energizado (130.2(B)), con firma en pantalla y PDF (`permisos.js`, `permisos-ui.js`, `pdf-permisos.js`).
- **Riesgo de arco conectado:** Cortocircuito en un punto y la memoria de cálculo (pantalla y PDF) muestran la energía, el límite de arco y la ropa mínima en cada punto si se elige el tiempo de despeje.

## Factor de potencia y mantenimiento

- **Compensación de reactivos:** cos φ medio desde kWh y kvarh de la boleta, recargo de 1 % por cada 0,01 bajo 0,93, costo anual, banco normalizado, escalones del banco automático y circuito al 135 % (RIC N°07, 6.2) (`factor-potencia.js`, `compensacion-ui.js`). Está junto a Balance de fases y Armónicos y neutro.
- **Calendario de mantenimiento:** tareas periódicas con frecuencia y última fecha; la tarjeta del inicio avisa las vencidas y las que vencen en 15 días (`mantenimiento.js`).
- **Fotos con marcas y firmas** en los informes de verificación: flechas, círculos, trazos y texto sobre la foto, y firma del instalador y del propietario en el PDF (`lienzo.js`).

Pruebas en `tests/ideas-1-38.test.mjs`.

## Automatización

Sección propia en el inicio:

- **Señal 4-20 mA y 0-10 V:** escalamiento entre señal, valor del proceso y cuentas del PLC (Siemens, 12/15/16 bits, Arduino), tabla de calibración en 5 puntos y diagnóstico NAMUR NE 43. **Lazo de 4-20 mA:** carga máxima de la fuente y caída en el cable.
- **PT100 y termocuplas:** Callendar-Van Dusen (IEC 60751) con tolerancia por clase y error a 2 hilos; termocuplas K, J y T con la tabla NIST y compensación de unión fría.
- **Conexión de transmisores de temperatura:** bornes de cinco transmisores de cabezal a 2 hilos (Novus, Endress+Hauser, WIKA y PR electronics) para termocupla, mV y PT100 de 2, 3 y 4 hilos, con dibujo del lazo completo, datos de cada hoja, comprobaciones, fallas, colores de cables y los puntos del RIC que sí se aplican. Cada borne sale de la hoja de datos citada en `transmisor.js`; pruebas en `tests/transmisor.test.mjs`.
- **Instrumentos ISA 5.1 y P&ID:** traductor de tags (TIC-101, PDT, LSHH…), tabla de letras y símbolos según ISA-5.1-2024, contenido de un diagrama de lazo (ISA-5.4-1991) y sensores habituales.
- **Sistemas PLC:** partes, direcciones por marca, sensores PNP/NPN, salidas relé o transistor, lógica en ladder y diagramas ladder en SVG (autorretención, inversión de giro, TON y CTU), y seguridad.
- **Cilindros neumáticos e hidráulicos** (fuerza, aire libre por ciclo, diámetro mínimo, velocidad y potencia de la bomba) y guía de **neumática e hidráulica** (válvulas, accionamientos, FRL, electroneumática y fallas).
- **Direcciones IP y Modbus** (subred, misma red, desplazamiento de registros, tiempo de trama RTU). La guía de comunicaciones está en *Redes industriales*.

Lógica en `automatizacion.js`, pantallas en `automatizacion-ui.js`, pruebas en `tests/automatizacion.test.mjs`.

## Redes industriales

Pantalla `#/redes` (Calcular › Automatización): 12 fichas con dibujos propios, datos clave, pasos, fallas típicas y lo que pide el RIC con su punto.

- **Lo básico:** topologías, direcciones IP, y cables y conectores. **Protocolos:** PROFINET, PROFIBUS DP, RS-485 y Modbus RTU, Modbus TCP, redes de sensores y campo, y datos a la nube. **En terreno:** comparar 13 protocolos, diagnóstico de 6 redes por síntoma con lista de revisión, y 4 casos completos.
- **Herramientas** (`herramienta` de cada ficha): `falla` (a quién deja sin comunicación un cable cortado), `ip`, `separacion` (de los cables de fuerza, guía de montaje PROFINET según la EN 50174-2), `segmentos` (PROFIBUS), `mensaje` (Modbus TCP y RTU, con CRC), `comparar` y `diagnostico`.
- **Láminas:** cada ficha y cada caso se guarda o comparte como un PNG, que arma `lamina()` con los mismos dibujos y datos.
- El RIC no trata los protocolos industriales: las fichas lo dicen, y los datos salen de las guías oficiales que están en `FUENTES`. Las notas del RIC siguen la regla de las etiquetas (Criterio, Analogía, En la app).

Textos en `redes.js`, tablas en `redes-datos.js`, cuentas en `redes-calculo.js`, dibujos en `redes-dibujos.js`, pantalla en `redes-ui.js`, pruebas en `tests/redes.test.mjs`.

## Circuitos CC y CA

En *Calculadoras*: fichas de corriente continua (magnitudes, prefijos, Ohm, Kirchhoff, mallas, nodos, Thevenin y Norton, uso del multímetro) y de corriente alterna (senoidal, valores eficaz y peak, reactancias, impedancia, fasores, triángulo de potencias y trifásico), y calculadoras de resistencias en serie y paralelo, código de colores (4 y 5 bandas, series E12 y E24), impedancia RLC con resonancia y estrella-triángulo (conversión y carga trifásica). Lógica en `fundamentos.js`, pantallas en `fundamentos-ui.js`.

## Fotovoltaica (RGR N°02/2024)

- **Paneles según consumo:** kWp = consumo anual · cobertura / (HSP · 365 · PR), con horas sol pico referenciales por ciudad (o las del Explorador Solar).
- **Ángulo de los paneles:** radiación sobre el plano del panel con el modelo de Duffie y Beckman (día típico de cada mes de Klein, índice de claridad que reproduce las horas sol pico del lugar, fracción difusa de Erbs, reparto horario de Collares-Pereira y Rabl y Liu y Jordan, cielo anisotrópico HDKR y albedo 0,2). Da la inclinación óptima anual (Santiago ≈ 32°), la de invierno y verano, la pérdida por inclinación (0° a 60°) y por orientación (norte a sur), y la pérdida del techo real con su pendiente en grados o en % y su azimut. Latitud de cualquier lugar escribiéndola. Compara con la fórmula de Lorenzo (3,7 + 0,69 · |latitud|), trae recomendaciones revisadas con la RGR N°02 y pasa la inclinación y la orientación a la instalación fotovoltaica.
- **Caída de tensión DC:** 2 · L · I · ρ / S, menor a 1,5 % en CC (3 % en CA hasta el empalme). Sugiere la sección mínima que cumple la caída y la corriente, con la caída de las secciones vecinas y un botón para usarla. La corriente máxima del string es 1,25 · Isc (punto 10) y el conductor se dimensiona para 1,25 veces esa corriente (punto 11), es decir 1,5625 · Isc; mínimo 2,5 mm². La capacidad del cable canalizado es la de la tabla 4.4 del RIC N°04 a 90 °C (método B1, criterio de la app) por el factor de temperatura de la tabla N°1 de la RGR N°02 (11.23), a 60 °C si no se cambia; para el tramo afianzado a la estructura (11.9) usa la EN 50618.
- **Protecciones DC:** fusible gPV de al menos 1,25 veces la corriente máxima del string (1,5625 · Isc) y no mayor que la corriente inversa del módulo, en el polo positivo y en el negativo; se puede omitir con hasta dos strings por MPPT si la suma de sus corrientes máximas no supera la corriente inversa ni la del cable. Voc máxima corregida por la temperatura mínima, que no puede pasar de 1.000 V (RGR N°02, 5.7), seccionador bajo carga y DPS tipo 2.
- **Inversor:** relación kWp / kW, Voc en frío contra la tensión máxima del inversor y contra 1.000 V (el máximo en CC de la RGR N°02, 5.7), Vmp en calor y en frío contra el rango MPPT, corriente de trabajo por MPPT (strings · Impp contra la corriente máxima de entrada: si la pasa, el inversor recorta), cortocircuito por MPPT (strings · Isc contra la Isc máxima, o la corriente máxima si no se conoce) y rango de módulos en serie.
- **Modelos de paneles e inversores:** lista de modelos comunes en Chile con los datos de su ficha (JA Solar, Canadian Solar, Jinko, LONGi; Huawei, Growatt, Fronius) en las calculadoras de paneles, caída DC, protecciones, inversor y en la instalación fotovoltaica. Siempre se pueden escribir los datos a mano, y guardar los propios (⭐, en `state.fvModelos`, entran en el respaldo). Lógica en `modelos-fv.js`. Recuerda el AFCI exigido desde 2026.

### Nueva instalación fotovoltaica

Pestaña ☀️ de *Nueva instalación* (`#/instalacion-fv`). Con el consumo mensual, la ciudad, el empalme y los datos del panel y del inversor:

- Dimensiona los paneles y sugiere un inversor comercial (paneles hasta 1,25 veces el inversor).
- Con la inclinación y la orientación de los paneles (escritas o traídas de la calculadora de ángulo) usa la radiación sobre su plano en vez de la horizontal, así la cantidad de paneles se ajusta, y muestra la pérdida frente a la mejor posición. El panel y el inversor se eligen de la lista de modelos o se escriben a mano.
- Arma los strings: módulos en serie dentro del rango MPPT en calor y, en frío, bajo la tensión máxima del inversor y bajo 1.000 V (RGR N°02, 5.7), strings por entrada según la corriente máxima, prefiriendo menos strings y más largos.
- Lado CC: cable solar por corriente (1,5625 · Isc, con la capacidad a la temperatura del lugar) y caída menor a 1,5 %, fusibles por string si corresponden, seccionador bajo carga y DPS tipo 2.
- Lado CA (punto 14): interruptor general bipolar o tetrapolar para 1,25 veces la corriente del inversor, diferencial de 30, 100 o 300 mA según la potencia (hasta 5 kW, hasta 10 kW, hasta 300 kW) y tipo A o B según la inyección de CC, conductor según RIC N°04 tabla 4.4 con caída menor a 3 % y tierra mínima de 4 mm²; tablero fotovoltaico si el inversor queda a más de 30 m.
- Montaje del inversor, puesta a tierra y rotulación (puntos 12, 17 y 18), y documentos del TE4 según la tabla N°1 de la RGR N°01/2024 (memoria explicativa desde 10 kW, cálculo estructural desde 30 kW o cuando el generador pesa el 10 % o más del peso sísmico de la estructura, RGR N°02 7.2).
- Lista de materiales y botón para crear la cotización con materiales, mano de obra y trámite TE4.
- Actualizado con la RGR N°02/2024 V11 y la REX N°33.038/2025: desde el 01-01-2026 solo inversores con AFCI integrado (o proyecto especial con AFCI externo), Modbus sobre 5 kW por inversor o 20 kW sumando varios, canalización conjunta de CC (punto 11.3) y sensibilidad del diferencial según potencia (punto 14.16).

- **Tipo de sistema:** selector *Conectado a la red (on-grid)* / *Aislado (off-grid)*.
- **Off-grid (ITG RIC N°9.1/2021, arquitectura T2I):** con el consumo, la potencia que se usa a la vez, los días de autonomía, la tensión y el tipo de batería dimensiona los paneles para junio (horas sol pico sobre el plano de los paneles con un factor de invierno de 0,65, o las que se escriban del Explorador Solar), arma strings lo más largos posible para el controlador MPPT (Voc en frío bajo su tensión máxima y Vmp en calor sobre 1,2 veces el banco), el controlador, el banco de baterías (kWh y Ah con descarga de 80 % en litio y 50 % en plomo), el inversor aislado, las protecciones de CC del controlador, del banco y del inversor (con fusibles en + y − de cada string, 9.6 y 14.3), el largo máximo de los cables del banco, el montaje y la rotulación, y el lado CA (general bipolar, diferencial de hasta 300 mA tipo A, o AC hasta 3 kW, tablero a no más de 2 m). Avisos por banco de 12 o 24 V con mucha potencia, controlador sobre 250 A o tablero lejos. Materiales y cotización propios.
- **Diagrama unilineal de referencia** (SVG, se guarda o comparte como PNG), según el tipo:
  - *On-grid:* sigue los diagramas tipo de la RGR N°02/2024 (anexos 1 y 2) y RGR N°01/2024 (punto 5 f y anexo 2.1): empalme con medidor bidireccional e interruptor, puesta a tierra T.P. y T.S., T.D.A. con la general y la neutralización TN-S (RIC N°05 6.4.3), interruptor de desconexión con la red y diferencial del circuito FV, tablero FV junto al inversor si está a más de 30 m (punto 14.21), conductor de CA, inversor con AFCI y RI, conductor de CC, caja de conexión CC (seccionador, DPS tipo 2 y fusibles gPV si corresponden) y strings, con las estructuras a T.P.
  - *Off-grid:* sigue el anexo 7 de la ITG RIC N°9.1: strings, caja CC, controlador de carga, barra CC con el banco de baterías (fusible y seccionador), protección e inversor aislado, tablero CA con general, neutralización TN-S (ITG 15.5) y diferencial, circuitos de consumo y puesta a tierra. Sin empalme ni medidor.

Lógica en `fv.js` (`fvInstalacion`, `configurarStrings`, `ladoCA`, `documentosTE4`, `materialesFV`, `fvAislada`, `materialesFVAislada`), diagramas en `unilineal-fv.js`, exportación a PNG en `exportar-svg.js` e interfaz en `fv-ui.js`.

## Baterías (RGR N°06/2024 v4)

- **Baterías: ubicación y banco:** ubicación permitida según lugar, química y kWh (litio hasta 20 kWh dentro de la vivienda, RF60/RF120, distancias de 600 y 1200 mm, IP55 a la intemperie), clase de tensión del banco (hasta 60 V, 60 a 120 V y sobre 120 V CC con medidas adicionales, REX N°33.038/2025), energía utilizable con DoD de 90 % (litio) u 80 % (plomo) y módulos en paralelo según la corriente del inversor (anexo D 4.1). Lista lo que piden la conexión, el montaje y la rotulación según la química. En `bess.js`.
- **Baterías de plomo: carga y ventilación:** corriente de carga máxima 2 · I10, tensiones de absorción, flotación y compensación del banco, y caudal y área de ventilación para mantener el hidrógeno bajo 2 % (anexo C).

## Electromovilidad (RIC N°15, 2024)

- **Cargador de vehículo eléctrico:** circuito exclusivo con protección a 1,10 · In, polos, diferencial según modo de carga (tipo B, o tipo A 30 mA con RDC-DD de 6 mA; 300 mA sobre 100 kW), conductor por corriente y caída, aislación 450/750 V o 0,6/1 kV, IP/IK, conexión a tablero existente o nuevo (termografía sobre 10 kW), montaje e iluminación. El servicio (vivienda, edificio, privado o recarga pública) cambia los modos permitidos, los conectores y las exigencias (sección 14). En `ev.js`.
- **Alimentador y trámite TE6:** potencia instalada y demanda con los factores de la tabla N°15.1 cuando hay gestión de carga, alimentador de cobre de mínimo 4 mm², y lista de errores frecuentes del TE6 según la guía de la SEC. En electroterminales y centros de carga agrega el respaldo, los dos transformadores sobre 1 MW y los protocolos (14.4).

- **Vehículo que inyecta a la red (V2G):** capacidad instalada (suma de los cargadores que pueden inyectar y la otra generación del empalme), plazo de la distribuidora con el proceso del DS N°57/2019, límites del empalme y del sistema monofásico (NT Netbilling, capítulo 5), equipos del RIC N°15 (16.4.10 y sección 17), ajustes de la protección RI en BT y MT con su valor en volts, pruebas de puesta en servicio y puntos por confirmar con la SEC. En `v2g.js` y `calcs-v2g.js`, pruebas en `tests/v2g.test.mjs`.

## Esquemas de conexión

Pantalla `#/esquemas` (Terreno): 18 fichas con dibujo borne por borne, pasos, pruebas antes de entregar y lo que pide el RIC con su punto.

- **Alumbrado y enchufes:** interruptores 9/12, 9/15 y 9/24, sensor de movimiento, fotocelda sola y con contactor, y enchufes de un circuito.
- **Conectar el instrumento para medir:** aislamiento, puesta a tierra con el 62 %, bucle de falla en TN-S y TT, y diferencial. Toman los pasos de `guias-medicion.js`, y el mismo dibujo sale en *¿Cómo se mide?* de los informes.
- **Transmisores al PLC** de 2, 3 y 4 hilos, **generador** con transferencia manual y automática, **cargador** en modo 3 y **cámaras** IP con PoE.
- Los dibujos son SVG propios, en papel blanco y con los colores del RIC N°04, 5.32, y se guardan o comparten como PNG. Las calculadoras que tienen un esquema (`esquemas: [ids]`) lo muestran plegado.

Datos en `esquemas.js`, dibujos en `esquemas-dibujos.js` con las piezas de `esquemas-svg.js`, pantalla en `esquemas-ui.js`, pruebas en `tests/esquemas.test.mjs`.

## Modo práctica

Pantalla `#/practica` (Norma › Aprender): cuatro rutas de 10 niveles, vivienda, instrumentación, minería y generación, donde se monta, se cablea, se ajusta y se mide sobre un dibujo. Al probar, el dibujo muestra lo que pasa y cada punto mal resuelto trae su consecuencia y su regla: el pliego y punto del RIC, o la etiqueta Criterio o Analogía. En instrumentación el RIC casi no tiene puntos que citar, y cada caso lo dice. En minería manda la sección 13 del RIC N°11. En generación mandan el RIC N°08 y la sección 3 del RIC N°11 para el hospital, y las instrucciones RGR N°02, N°04 y N°06 para los paneles, la central de pasada y las baterías.

- **Un nivel** es un objeto con `titulo`, `sub`, `pieza` (lo que aparece en la escena al terminarlo), `orden`, `datos`, `etapas`, `aprendiste` y `enlaces` a otras pantallas.
- **Una etapa** tiene un `tipo`: `montar` (la pieza de cada recuadro), `ubicar` (el lugar de cada pieza), `cablear` (borne con borne), `ajustar` (deslizadores y listas), `ordenar` (pasos en orden), `medir` (instrumento y diagnóstico, o con `uno: true` instrumentos ya puestos que se leen tocándolos) o `maniobrar` (secuencia de maniobras: válvulas, interruptores, candados). En `maniobrar`, `voz` pone las palabras de cada mando e `impide(respuesta, id)` devuelve por qué un movimiento no se puede hacer. Su función `revisar(respuesta)` devuelve los puntos revisados, cada uno con título, consecuencia y regla. Los que llevan `aviso` se muestran, pero no impiden pasar. Un punto en `null` todavía no se puede revisar, porque falló otro del que depende: no se muestra ni se cuenta como bueno.
- **El dibujo de una etapa** sale de `dibujo(respuesta, opciones)`, que devuelve `{ h, cuerpo, alt }`. `viva` llega en verdadero después de probar, `hecho` cuando la respuesta pasó y `mandos` trae lo que se movió después; `mandos0` es cómo parten. En las etapas de cablear, `vivos` devuelve los cables con corriente y `senales` los que llevan una señal, cada uno con su sentido; `corrientes`, en `practica-motor.js`, resuelve el circuito para saberlo. Toda respuesta mala tiene que notarse en el dibujo. Las líneas que se mueven usan trazos que suman un divisor de 16, para que el movimiento no salte al repetirse. En el conductor de protección no se dibuja corriente en servicio normal.
- **Avance:** 3 estrellas sin tropiezos, 2 con uno o dos y 1 con más. Se guarda en `localStorage` (`ric-practica-v1`) y entra en el respaldo.
- **Para sumar una ruta** se agregan sus niveles en `practica-<ruta>.js`, su escena en `practica-escenas.js` y una entrada en `RUTAS`. La escena recibe el nivel recién terminado y pone su pieza en un grupo con clase `pr-nueva`, para que caiga en su lugar. Lo que falta se dibuja en línea punteada con `obra`, de `practica-iso.js`. El índice, los candados, las estrellas y el paso de un nivel a otro salen de esa lista. Los archivos nuevos van también en `sw.js`.

Rutas en `practica.js`, revisión y cálculos en `practica-motor.js`, niveles en `practica-vivienda-1.js`, `practica-vivienda-2.js`, `practica-instrumentacion-1.js`, `practica-instrumentacion-2.js`, `practica-mineria-1.js`, `practica-mineria-2.js`, `practica-generacion-1.js` y `practica-generacion-2.js`, piezas de los dibujos en `practica-dibujos.js`, escenas en `practica-escenas.js` con la vista isométrica de `practica-iso.js` (`practica-casa.js`, `practica-planta.js`, `practica-mina.js` y `practica-valle.js`), pantalla en `practica-ui.js`, pruebas en `tests/practica.test.mjs`.

## Zonas de seguridad e instalaciones especiales (RIC N°11)

`#/zonas`: una ficha por recinto con dónde está cada zona, qué se permite, y el pliego y punto de cada regla. Las secciones 3 a 22 del RIC N°11 tienen ficha, además de ambientes explosivos e islas de combustible (RIC N°12), tableros (RIC N°02), subestaciones (RIC N°13), carga de vehículos (RIC N°15), alcance de la mano (RIC N°05) y líneas (RIC N°04). Datos y cálculos en `zonas.js`, pantalla en `zonas-ui.js`, pruebas en `tests/zonas.test.mjs`. El buscador del inicio también encuentra las fichas.

- **Herramientas dentro de las fichas:** en qué volumen o zona queda un punto (baños, piscinas, fuentes, islas de combustible, alcance de la mano), espacio de trabajo frente a tableros, distancias en subestaciones, diferencial en ferias, corriente del alimentador de ascensores (tabla 11.1) y distancia de un cerco eléctrico a una línea aérea (tabla 11.2).
- **Sistema IT médico:** transformadores de aislación por sala o por puesto de paciente (0,5 a 10 kVA, 3.9.1.6 y 3.9.1.7), equipos que quedan fuera (anexo 11.3.1 y 3.9.6.1), circuitos y enchufes mínimos, vigilante, equipotencial de 0,2 Ω, respaldo y verificaciones. El RIC no da un método para la potencia: la simultaneidad, la reserva y los tamaños comerciales son criterio. En `it-medico.js` y `calcs-medico.js`, pruebas en `tests/it-medico.test.mjs`.

## Aire acondicionado

Carga referencial en BTU/h por m² según el sol (500, 600 o 700), corregida por altura, personas y equipos; equipo comercial, potencia eléctrica según EER, corriente, y las exigencias del RIC N°07 sección 7 (circuito exclusivo, 1,25 · I, mínimo 2,5 mm², termomagnético y diferencial).

## Referencias rápidas

Grado IP (RIC N°04 anexo 4.1) con los lugares donde los pliegos exigen cada grado, colores de conductores (RIC N°04 5.30 a 5.33, comparado con el código IEC importado), tabla AWG vs mm² (RIC N°04 tabla 4.1) y diámetros de tuberías en pulgadas y milímetros. Datos en `referencias.js`.

## Biblioteca, clientes e historial

- **Biblioteca:** los 19 pliegos RIC y las 6 instrucciones RGR con enlace al PDF oficial de la SEC, búsqueda por tema y cantidad de puntos del texto que responden la búsqueda (abre *Preguntas RIC* filtrado por pliego). En `biblioteca.js`.
- **Clientes:** lista de clientes con contacto (llamar, WhatsApp, correo), notas y sus cotizaciones; se agregan desde una cotización o se importan de las existentes, y desde un cliente se crea una cotización nueva.
- **Pasar resultados entre secciones:** la memoria de cálculo abre *Balance de fases* de cada tablero trifásico (corriente de cada circuito monofásico, uno por cada circuito igual, y de los subtableros monofásicos; lo trifásico aparte en kW), *Grupo electrógeno* (demanda total, factor de potencia sin banco y tensión) y *RIC N°14* (mayor caída acumulada en alimentadores y mayor caída de un circuito). *Nueva instalación* tiene *💰 Cotizar esta instalación*, que crea la cotización con materiales, cantidades del plano y mano de obra por punto. *Fallas domiciliarias* arma un **informe de diagnóstico en PDF** para el cliente con el problema, los pasos revisados, la medición de tensión con carga y su análisis, la causa, el trabajo realizado y las recomendaciones; se puede guardar en la ficha del cliente. El SEV ya llevaba capas y malla a la memoria.
- **Historial de la instalación:** la ficha de cada cliente junta cotizaciones, cobros, informes de verificación e IVIV, copias de la memoria de cálculo, del SEV y de cualquier calculadora (botón *📁 Guardar en la ficha de un cliente*; al abrir una copia avisa si lo que estaba abierto no quedó guardado) y el registro de mantenciones: equipo según las rutinas de *Mantenimiento*, tareas hechas, resistencia de tierra, aislación (mínimo 0,5 MΩ a 500 V, tabla 19.1) y disparo del diferencial (300 ms), comparación con la medición anterior (aviso si la tierra sube más de 20 %, RIC N°06 12.3) y próxima fecha por equipo (RIC N°17 6.1.3; RIC N°08 6.9). La lista de clientes muestra las mantenciones vencidas o de los próximos 30 días. En `ficha.js` y `ficha-ui.js`.
- **Historial:** cada calculadora tiene *Guardar en historial*; el botón 🕘 de arriba muestra los cálculos guardados y los abre con los mismos datos. En `historial.js`.

## Cotizaciones

Cotizaciones para trabajos domiciliarios, mantenciones y proyectos: datos del instalador (con logo y licencia SEC) y del cliente con validación de RUT, ítems de materiales, mano de obra y otros, descuento, factura con IVA 19% o boleta de honorarios con retención, condiciones, historial con estados, lista de precios propia, plantillas, importación de materiales desde "Nueva instalación" y PDF profesional (jsPDF, licencia MIT, en `vendor/`) para descargar o compartir por WhatsApp. Los datos se guardan solo en el teléfono (localStorage).

**Mis materiales y precios:** base de materiales y mano de obra con categorías y buscador. Trae una lista de 54 materiales comunes sin precio (conductores en mm² y AWG, tuberías, tableros y protecciones, artefactos, puesta a tierra y fotovoltaica) con los mismos nombres que usan "Nueva instalación" y la instalación fotovoltaica, así el precio se completa solo al importar. En la cotización, **📦 Agregar materiales de mi lista** permite buscarlos y elegir cantidades.

Antes de generar el PDF la app recuerda revisar cantidades, precios y datos del cliente. El PDF de la cotización no lleva avisos, porque es para el cliente.

**Tarifas de mano de obra:** tabla editable con valores de referencia del mercado chileno (2026, solo mano de obra) para visitas y horas, puntos a la vista, embutidos o en tabique, canalización por metro, tableros, mantenciones, reparaciones, puesta a tierra y TE1. Incluye recargos opcionales sobre la mano de obra (altura, urgencia, fin de semana, TE1), una calculadora de valor hora ((ingreso deseado + gastos) ÷ horas facturables, 100 por defecto) y un selector para agregar tarifas a una cotización. Al importar desde "Nueva instalación", la mano de obra se calcula por punto según la canalización. Son valores de referencia, no un arancel.

## Cobros por obra

*Cobros* (atajo en el inicio, en Cotizaciones y en la ficha del cliente) lleva el seguimiento de lo que te pagan por cada obra o proyecto: monto acordado (se toma de la cotización aceptada), facturas, boletas, anticipos y estados de pago con su vencimiento y lo abonado. Muestra lo que te deben en total, lo vencido, lo que falta por cobrar y lo cobrado en el mes, y arma un recordatorio de cobro por WhatsApp. Es un control personal: no emite documentos tributarios. Lógica en `cobros.js`, pantallas en `cobros-ui.js`.

## Facturas de compra

*Mi negocio › Facturas de compra* lleva lo que compras a tus proveedores. Cada factura, boleta o nota de crédito se ingresa con **📷 Tomar foto**, **⬆️ Subir foto** o **＋ Ingresar a mano**. La foto se lee en el teléfono con ML Kit (el modelo va dentro de la app: sin internet y sin servicios pagados) y abre una pantalla para revisar y corregir proveedor, RUT, N°, fecha, neto, IVA, total y el detalle antes de guardar; lo que no se encontró queda marcado. Si la foto salió de lado, *↻ Girar y leer otra vez*. En el navegador no hay lector: se sube la foto y se completa a mano.

- **Totales:** compras del mes y del año, documentos y proveedores, con buscador (proveedor, N° o material) y filtros por proveedor y tipo.
- **Bodega:** con la bodega activa, los ítems marcados suman stock al guardar (la nota de crédito descuenta), se ajusta la diferencia si editas la factura y se descuenta si la eliminas. Si el nombre de la factura no es el de tu bodega, eliges el material y la app lo recuerda para la próxima. Con la bodega apagada no se toca nada.
- **IVA crédito:** por mes de emisión, facturas menos notas de crédito (las boletas no dan crédito). Es referencial: el SII toma el Registro de Compras y Ventas.
- **Margen por cotización:** cada compra se puede asociar a una cotización. Con factura se compara neto cobrado con neto comprado (las boletas cuentan con IVA); con honorarios o sin documento, todo con IVA. También muestra materiales cobrados frente a comprados.
- **Precios por proveedor:** precio neto por unidad de cada material en cada compra, el más barato primero.

Las facturas entran en el respaldo; las fotos quedan como archivo dentro de la app (no en el respaldo). Lectura en `lector-factura.js`, lógica en `compras.js`, pantallas en `compras-ui.js` y lector nativo en `android/app/src/main/java/cl/ric/calculadoras/LectorTextoPlugin.java`.

## Informes de verificación y pruebas

*Informes de verificación* (en Terreno) trae checklists editables con sus mediciones y PDF:

- **Verificación inicial (RIC N°19):** revisión documental (6.2), inspección visual (6.3.1 a 6.3.15), pruebas y ensayos (7.2 a 7.11) y cierre del informe (8.1.2). Mediciones por circuito: aislación F-F, F-N, F-T y N-T contra la tabla 19.1 según la tensión de ensayo, continuidad del PE, impedancia de bucle, disparo del diferencial (300 ms a IΔn) y caída de tensión (5% total).
- **Puesta a tierra (RIC N°06):** inspección (5.11 a 8.11), pruebas (12.2) y registro (11.4 y 12.3). Lecturas con método y distancia; compara con 20 Ω u 80 Ω para la tierra de servicio (6.1 y 6.2) y con RTP = Vs / I0 para la de protección (7.3). Avisa si la calibración del instrumento tiene más de 24 meses.
- **FV conectada a la red (RGR N°02/2024, punto 24):** el "Informe de Ensayos y Mediciones del Generador – Verificación Inicial". Checklist del punto 24, tabla por string (Voc esperada y medida, Isc, polaridad y aislación + y − a tierra, o + y − en cortocircuito) con la tensión de ensayo y el mínimo de la tabla 2 según Voc STC × 1,25, y tiempos de reconexión (60 s o más) y de limitación de inyección (5 s o menos). Atajo desde el TE4 de *Nueva instalación FV*.
- **FV aislada (ITG RIC N°9.1, 18.3):** el checklist del 18.3 más la misma tabla de strings (tabla N°2, punto 11.28).
- **Electromovilidad (RIC N°15):** tablero existente (13.2 y 13.3), circuito y diferencial según el modo de carga (12.5: en modo 3, tipo B o tipo A con detección CC de 6 mA), puesta a tierra (11) y las pruebas del RIC N°19 con la tabla de mediciones por circuito. Atajo desde la calculadora del cargador.
- **¿Cómo se mide?:** cada informe trae el paso a paso de sus pruebas (aislación, continuidad del PE, puesta a tierra al 62 %, diferencial, Zs, polaridad, orden de fases, aislación FV, Voc/Isc, anti-isla y cargador), con el instrumento, la referencia y el valor exigido. En `guias-medicion.js`.

Cada punto se marca Cumple, No cumple (con observación) o No aplica. Los puntos se pueden cambiar, quitar o agregar, y guardar como plantilla propia. Admite hasta 8 fotos por informe y sugiere la conclusión. Lógica en `verificacion.js`, pantallas en `verificacion-ui.js`, PDF en `pdf-verificacion.js`.

## Respaldo de datos

`#/respaldo` (atajo 💾 en el inicio): guarda en un archivo `.json` todo lo de la app (cotizaciones, clientes, mis datos, precios, tarifas, proyectos abiertos e historial) para tenerlo en el PC, en Drive o en el correo, y lo restaura en este u otro equipo. Antes de restaurar guarda una copia de los datos que había, para poder volver atrás. En `respaldo.js`.

## Manual de usuario

`#/ayuda`: manual dentro de la app, sin internet. Se abre desde *⚙ Ajustes › Manual de usuario* o con el botón **?** de la barra, que lleva a la sección que explica la pantalla actual (en una calculadora, la resalta en la lista). Tiene índice por temas, buscador sin tildes y flujos paso a paso (una obra de principio a fin, cotizar y descontar stock, informes y PDF, respaldo y escanear facturas). Las listas de pantallas de cada sección del inicio se arman solas desde `SECCIONES_INICIO`, así una pantalla nueva aparece en el manual sin tocarlo. Incluye *Circuitos y leyes de la electricidad* (armador de circuitos mixtos, Kirchhoff y Thévenin con circuito propio, Joule y Faraday), el *Árbol de tableros*, el *Sondeo eléctrico vertical*, las placas de bornes de motores, la *Seguridad eléctrica* (NFPA 70E), la *Memoria de cálculo* según el RIC N°18 y una sección *Qué hay de nuevo* con lo agregado desde la 1.35. Texto y búsqueda en `manual.js`, pruebas en `tests/manual.test.mjs` (los números de ejemplo del manual se comprueban contra las calculadoras).

## Avisos de resultado referencial

Los resultados de las calculadoras, Nueva instalación, el plano, la instalación fotovoltaica y el diagrama unilineal (también en la imagen que se exporta) indican que son referenciales y que hay que comprobarlos. En la memoria de cálculo y en la cotización, el aviso está en la app, antes de generar el PDF, y no dentro del documento.

## Preguntas RIC

Buscador sin conexión sobre el texto de los 19 pliegos RIC y las 6 instrucciones RGR (`ric-index.json`, generado con `tools/indexar.py` desde los PDF con `pdftotext -layout`; los textos se nombran `RIC-N-04….txt` o `RGR-N-02-2024.txt`). Muestra los puntos numerados que responden la pregunta, con pliego y número. El extractor salta el índice de contenidos y los pies de página, pero conserva las líneas que citan otro pliego (`tests/ric-index.test.mjs`).

## Calculadoras

| Calculadora | Fuente |
|---|---|
| Corriente, potencia y tensión (mono/trifásico) | Fórmulas generales |
| Ley de Ohm | Fórmulas generales |
| Caída de tensión (3% y 5%) con R · cos φ + X · sen φ y ρ en servicio, en cobre (mm² o AWG), aluminio o preensamblado de aluminio | RIC N°03, 5.1.3; RIC N°04, 7.3.1 y 7.3.2; IEC 60364-5-52, anexo G |
| Sección de conductor (capacidad + caída + mínimos + conductor de protección), en mm² o AWG/kcmil | RIC N°04 tablas 4.4, 4.6, 4.7; RIC N°03 5.1.2; RIC N°06 anexo 6.7 |
| Demanda de alimentadores | RIC N°03 tablas 3.1 y 3.2 |
| Protecciones y curvas | RIC N°10 5.1.3 y 5.1.4; curvas IEC 60898-1 |
| Diferencial y tierra (TN-S o TT) | RIC N°05 5.8, 6.4, 8.7.6, 8.7.7, tabla 5.1; RIC N°10 5.2 f; RIC N°19 7.6.6 y tabla 19.2.1 |
| Puesta a tierra (Wenner, Schlumberger, electrodos) | RIC N°06 tablas 6.2 a 6.4, 6.1, 6.2, 7.3, anexo 6.6 |
| Motores | RIC N°07 5.4.11, 5.5, tabla 7.1, 5.6.1.2, 5.6.1.3, 5.6.2, 5.6.3, cap. 6 |
| Alimentador de un grupo de motores | RIC N°07 5.5.5 a 5.5.7 y tabla 7.1; RIC N°03 5.1.2, 5.1.3 y 5.2.2 |
| Vehículo que inyecta a la red (V2G) | RIC N°15 16.4.10 y sección 17; NT Netbilling, capítulos 4 y 5; RGR N°01/2024; DS N°57/2019 |
| Sistema IT médico | RIC N°11 sección 3 y anexos 11.3.1 y 11.3.2; RIC N°05 8.7.8 |
| Ducto y llenado | RIC N°04 tablas 4.17, 4.19 y 4.21 |
| Resistencia de aislamiento (por tramos de 100 m como máximo) | RIC N°19 tabla 19.1; RIC N°05 8.2.2 |
| Conductor vs protección (Ib ≤ In ≤ Ic), en mm² o AWG/kcmil | RIC N°10 5.1.3.4; RIC N°03 5.2.2; RIC N°04 tablas 4.4, 4.6 y 4.7 |

## Volver atrás sin perder el lugar

Al volver con la flecha ‹, el botón atrás de Android o el del navegador, cada pantalla queda en la posición donde estaba (por ejemplo, la lista del inicio en la tarjeta que se abrió). Una pantalla que se abre de nuevo desde un enlace parte arriba. Las secciones abiertas del inicio ya se recordaban. En `app.js` (pila de pantallas con su posición, junto a `route`).

## Ejemplos que se ven seleccionados

Al cargar un ejemplo, su botón queda marcado (relleno, con ✓ y borde) hasta que se cambia un dato; los otros ejemplos quedan como botón secundario. Aplica al Sondeo eléctrico vertical (terreno de 3 capas y mediciones de la memoria), Nueva instalación (casa, local, restaurante), Fotovoltaica (casa, comercio, parcela sin red), la Memoria de cálculo (taller) y el "Cargar ejemplo" de todas las calculadoras ("✓ Ejemplo cargado"). En el árbol de tableros, con la fuente monofásica el botón Trifásico de cada tablero queda desactivado en vez de no hacer nada. En `ejemplos-ui.js`.

## La tensión sigue al sistema monofásico o trifásico

Al cambiar el selector Sistema entre monofásico y trifásico, la tensión pasa de 220 V a 380 V (o al revés) si tenía el valor típico; si se escribió otra tensión a mano, se respeta. Aplica a todas las calculadoras con campo de tensión (V, U y la tensión medida del motor en terreno) y a los informes de verificación (inicial e IRVE). En Protección contra sobretensiones (DPS) ahora se ingresa la tensión del sistema (220 mono, 380 tri) y la U0 fase-neutro se calcula y se muestra en el resultado; los datos guardados con la U0 anterior se convierten solos. En `app.js`, `calcs-calidad.js`, `calidad.js` y `verificacion-ui.js`.

## Uso local

```
python3 -m http.server 8000
```

Abrir http://localhost:8000. Para instalar en el celular se debe servir por HTTPS (por ejemplo GitHub Pages) y usar "Agregar a pantalla de inicio".

## Pruebas

```
npm test
```

## Archivos

- `data.js`: tablas de los pliegos.
- `calc.js`: funciones de cálculo puras.
- `instalacion.js`, `asistente.js`: asistente de nueva instalación.
- `fv.js`, `fv-ui.js`: cálculos fotovoltaicos y nueva instalación fotovoltaica.
- `plano.js`, `plano-ui.js`: plano editable y estimación de canalización y cable.
- `memoria.js`, `memoria-ui.js`, `pdf-memoria.js`: memoria de cálculo industrial y comercial, y su PDF.
- `unilineal.js`: diagrama unilineal de referencia.
- `unilineal-fv.js`: diagramas unilineales fotovoltaicos (on-grid y off-grid). `exportar-svg.js`: guarda un SVG como PNG.
- `cotizacion.js`, `cotizaciones.js`, `pdf-cotizacion.js`: cotizaciones y PDF.
- `ficha.js`, `ficha-ui.js`: historial de la instalación de cada cliente (copias guardadas, informes y mantenciones).
- `llevar.js`: datos que la memoria de cálculo pasa a Balance de fases, Grupo electrógeno y RIC N°14. `pdf-diagnostico.js`: informe de diagnóstico de Fallas domiciliarias.
- `lector-factura.js`, `compras.js`, `compras-ui.js`: facturas de compra (lectura de la foto, IVA crédito, margen y precios).
- `zonas.js`, `zonas-ui.js`: fichas de zonas de seguridad e instalaciones especiales.
- `filas.js`: campo de filas repetidas de las calculadoras (motores de un grupo, equipos de una sala).
- `calcs-grupo.js`, `v2g.js`, `calcs-v2g.js`, `it-medico.js`, `calcs-medico.js`: grupo de motores, V2G y sistema IT médico.
- `app.js`: interfaz.
- `sw.js`, `manifest.webmanifest`: funcionamiento sin conexión e instalación.

## App Android

La misma app empaquetada con [Capacitor](https://capacitorjs.com/) en `android/`. Funciona sin navegador y sin internet; el PDF se guarda en *Documentos › Calculadoras RIC* o se comparte con el menú de Android.

- `npm run android` copia la app web a `www/` y la sincroniza con el proyecto Android.
- GitHub Actions (`.github/workflows/android.yml`) compila el APK. Al ejecutarlo a mano (*Actions › App Android › Run workflow*) o con una etiqueta `vX.Y.Z`, lo firma y lo publica en *Releases* como `calculadoras-ric.apk`, con la versión de `version.json`.
- La firma usa `android/firma/calculadoras-ric.p12` (cifrado) y el secreto `ANDROID_KEY_PASSWORD` del repositorio.
- Para una versión nueva: subir la versión en `version.json`, hacer commit y ejecutar el flujo. La app instalada avisa cuando la versión publicada en GitHub Pages es mayor que la suya.
- `tools/iconos_android.py` regenera los íconos y pantallas de inicio.

