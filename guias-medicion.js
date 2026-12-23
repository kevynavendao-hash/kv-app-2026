// "¿Cómo se mide?": paso a paso de cada prueba de los informes de verificación, con su referencia normativa.
// Son guías prácticas; los valores exigidos salen del pliego citado en cada una.
// esquema: id del dibujo de esquemas.js que muestra cómo conectar el instrumento.

export const GUIAS_MEDICION = {
  aislacion: {
    titulo: 'Resistencia de aislamiento (megóhmetro)', ref: 'RIC N°19 7.3 y tabla 19.1; RIC N°05 8.2', esquema: 'medir-aislacion',
    equipo: 'Megóhmetro según IEC 61557-2, capaz de entregar la tensión de ensayo con 1 mA.',
    pasos: [
      'Trabaja sin tensión: abre el automático general, bloquéalo y comprueba ausencia de tensión con el tester.',
      'Desconecta todo lo que se pueda dañar o falsear la lectura: equipos, ampolletas LED, cargadores, timers y protectores de sobretensión (RIC N°19, 7.3.5).',
      'Separa el neutro del conductor de protección para medir (RIC N°19, 7.3, nota 1). En TN-S, suelta el neutro del circuito en la barra de neutro.',
      'Elige la tensión de ensayo (RIC N°19, tabla 19.1): 500 V CC para circuitos de 220 V o 380 V (250 V si es MBTS o MBTP, 1000 V sobre 500 V).',
      'Si la instalación tiene más de 100 m de extensión, sepárala en tramos de 100 m o menos y mide cada uno: todos deben llegar al mínimo (RIC N°05, 8.2.2).',
      'Mide durante 1 minuto entre fase y fase, fase y neutro, fase y tierra, y neutro y tierra. Anota cada valor en MΩ.',
      'Si el circuito tiene electrónica que no puedes sacar, une fase y neutro y mide ese par contra tierra (RIC N°19, 7.3.4).',
      'Si hay un enchufe con protector de sobretensión que no se puede desconectar, ensaya a 250 V y exige 1 MΩ o más (RIC N°19, 7.3.6).',
      'Al terminar, descarga el circuito con el mismo instrumento y vuelve a apretar el neutro.',
    ],
    criterio: 'Mínimo 0,5 MΩ a 500 V (0,25 MΩ a 250 V en MBTS y MBTP; 1 MΩ a 1000 V). Una instalación nueva normalmente da cientos de MΩ: si un circuito da cerca del mínimo, busca la causa (RIC N°19, 7.3, nota 4).',
  },
  continuidad: {
    titulo: 'Continuidad del conductor de protección', ref: 'RIC N°19 7.2',
    equipo: 'Instrumento de continuidad de baja resistencia (función RLO o "200 mA"), de 4 a 24 V en vacío y 0,2 A como mínimo. Un tester común no sirve porque mide con muy poca corriente.',
    pasos: [
      'Sin tensión. Anula la resistencia de las puntas (función "cero" o "null").',
      'Pon una punta en la barra de tierra del tablero y la otra en el terminal de tierra de cada enchufe, luminaria metálica, carcasa o estructura.',
      'Método práctico: en el tablero, puentea la fase del circuito con su tierra y mide fase-tierra en cada enchufe. Así mides fase + tierra (R1 + R2) de una vez.',
      'Revisa también las uniones equipotenciales: cañerías metálicas, estructura y, en FV, marcos y estructura de los módulos.',
      'Quita el puente al terminar.',
    ],
    criterio: 'El pliego no fija un máximo: anota el valor. Debe ser bajo (normalmente bajo 1 Ω) y parejo entre puntos del mismo circuito. Un valor alto o inestable es una unión floja o un conductor cortado.',
  },
  spt: {
    titulo: 'Resistencia de puesta a tierra (caída de potencial 62 %)', ref: 'RIC N°06 anexo 6.3 y 11', esquema: 'medir-tierra',
    equipo: 'Telurómetro de cuatro bornes (RIC N°06, anexo 6.3), según IEC 61557-5, con dos estacas auxiliares. La pinza de tierra solo se acepta para inspeccionar una puesta a tierra existente, no para la recepción inicial (RIC N°06, anexo 6.3, 3).',
    pasos: [
      'Con la instalación sin tensión, suelta en la cámara de inspección el conductor que une el electrodo con la instalación, para medir solo el electrodo.',
      'Clava la estaca de corriente (Z) en línea recta, a 6 veces o más la diagonal mayor de la puesta a tierra (RIC N°06, anexo 6.3, 1). Criterio: para una barra sola o una malla chica, unos 20 a 40 m.',
      'Clava la estaca de potencial (Y) cerca del 62 % de esa distancia, en la misma línea (RIC N°06, anexo 6.3, 1).',
      'Conecta los bornes E y ES al electrodo (X), S a la estaca Y y H a la estaca Z, y lee la resistencia. En otros equipos se llaman C1, P1, P2 y C2.',
      'Mueve la estaca Y un 10 % hacia adelante y hacia atrás (52 % y 72 %). Si las tres lecturas son parecidas, el valor es válido. Si cambian mucho, aleja la estaca Z y repite.',
      'Repite la medición en otra dirección, ojalá perpendicular a la primera: lo aconseja el pliego para que el resultado sea más confiable (RIC N°06, anexo 6.3, 1).',
      'Con pinza de tierra (solo en una inspección): mide si el electrodo forma un lazo con otras tierras en paralelo, por ejemplo el neutro de la red. En un electrodo solo no sirve.',
      'Vuelve a apretar la unión y anota la condición del terreno (seco o húmedo). Toma una foto de la medición y guarda el certificado de calibración del instrumento: hasta 24 meses (RIC N°06, 11.4), pero el anexo 6.3 pide que no tenga más de 1 año al medir.',
    ],
    criterio: 'Tierra de servicio: 20 Ω o menos (RIC N°06, 6.1), o hasta 80 Ω si se cumple el 6.2.1 o el 6.2.2 del RIC N°06. Tierra de protección: RTP ≤ Vs / I0 (RIC N°06, 7.3), con Vs de 50 V en lugar seco y 24 V en húmedo o mojado (RIC N°05, 5.8).',
  },
  diferencial: {
    titulo: 'Prueba del protector diferencial', ref: 'RIC N°19 7.6.7 y anexo 19.3', esquema: 'medir-diferencial',
    equipo: 'Probador de diferenciales según IEC 61557-6 (la mayoría de los multifunción lo traen). El botón de prueba solo comprueba el mecanismo, no reemplaza esta medición.',
    pasos: [
      'Avisa que se cortará la energía y desconecta equipos sensibles del circuito.',
      'Conecta el instrumento en un enchufe del circuito, idealmente el más lejano, y elige la corriente nominal (IΔn) y el tipo (AC, A o B) del diferencial.',
      'Prueba a ½ × IΔn: el diferencial NO debe disparar.',
      'Prueba a 1 × IΔn: debe disparar. Anota el tiempo en ms.',
      'Prueba a 5 × IΔn: debe disparar más rápido. Anota el tiempo.',
      'Repite en los dos semiciclos (0° y 180°). Con tipo A prueba también con corriente pulsante; con tipo B, también con corriente continua.',
      'Prueba de rampa: el instrumento sube la corriente hasta que dispara. Debe abrir bajo IΔn (RIC N°19, anexo 19.3).',
    ],
    criterio: 'Diferencial general (IEC 61008 y 61009): dispara a IΔn en 300 ms o menos y a 5 × IΔn en 40 ms o menos; no dispara a ½ IΔn.',
  },
  zs: {
    titulo: 'Impedancia del bucle de falla (Zs)', ref: 'RIC N°19 7.6.6, tabla 19.2.1, y RIC N°05 8.7.6.2', esquema: 'medir-bucle',
    equipo: 'Medidor de bucle según IEC 61557-3.',
    pasos: [
      'Haz antes la prueba de continuidad del conductor de protección (RIC N°19, 7.6.6.1).',
      'Se mide con tensión, en la última toma de cada circuito (RIC N°19, anexo 19.2).',
      'Usa el modo "sin disparo" (no trip) para que no salte el diferencial.',
      'Mide fase-tierra (Zs). Si el instrumento lo permite, anota también la corriente de cortocircuito prevista.',
      'Compara con el máximo: Zs ≤ 220 V / Ia, con Ia = 5 × In (curva B), 10 × In (curva C) o 20 × In (curva D). La app lo calcula al escribir la protección (ej: C16).',
    ],
    criterio: 'En TN-S, Zs ≤ 220 V / Ia (RIC N°19, tabla 19.2.1), o hasta 80 Ω si hay doble protección diferencial: la del circuito y la principal, de 300 mA o menos (RIC N°19, 7.6.6.4). En TT, Zs inferior a 80 Ω (RIC N°19, anexo 19.2). Si no cumple, el automático no corta a tiempo una falla a tierra: revisa el conductor de protección, sube la sección, acorta el circuito o baja la protección.',
  },
  polaridad: {
    titulo: 'Polaridad y tensión', ref: 'RIC N°19 7.8',
    equipo: 'Multímetro CAT III o probador de enchufes.',
    pasos: [
      'Con tensión, en cada enchufe mide fase-neutro (unos 220 V), fase-tierra (unos 220 V) y neutro-tierra (cerca de 0 V).',
      'Si fase-tierra da 0 V y neutro-tierra da 220 V, la fase y el neutro están invertidos.',
      'Con cada interruptor de iluminación abierto, comprueba que no llega fase al portalámparas: los interruptores unipolares deben cortar la fase.',
    ],
    criterio: 'Los interruptores unipolares cortan solo la fase; neutro-tierra casi 0 V en TN-S.',
  },
  fases: {
    titulo: 'Orden de fases', ref: 'RIC N°19 7.9',
    equipo: 'Secuencímetro según IEC 61557-7.',
    pasos: [
      'Con tensión, conecta L1, L2 y L3 en el tablero general y anota el sentido de giro.',
      'Repite en cada tablero y enchufe trifásico: todos deben tener el mismo orden.',
    ],
    criterio: 'Mismo orden de fases en toda la instalación, para que los motores giren igual.',
  },
  aislacionFV: {
    titulo: 'Aislación del generador fotovoltaico', ref: 'RGR N°02 tabla 2 (ITG RIC N°9.1 11.28 en aislados)',
    equipo: 'Megóhmetro apto para FV, que soporte la tensión del string conectado, o comprobador de instalaciones FV.',
    pasos: [
      'Los módulos generan tensión siempre que hay luz: no existe "sin tensión" en el lado CC. Usa guantes y herramienta aislada para 1000 V CC.',
      'Abre el seccionador CC y deja el string desconectado del inversor. Nunca desconectes un conector MC4 con corriente circulando.',
      'Calcula la tensión del sistema: Voc STC del string × 1,25. La app elige la tensión de ensayo y el mínimo.',
      'Método 1 (recomendado): mide el polo + contra la tierra (estructura o barra de tierra) y luego el polo − contra la tierra.',
      'Método 2: une + y − con un dispositivo de cortocircuito apto para CC y mide ese punto contra tierra. Ábrelo solo con el dispositivo diseñado para eso, porque hace arco.',
      'Mide con los módulos secos; el rocío o la lluvia bajan mucho la lectura.',
      'Al terminar, descarga el string con el instrumento antes de tocar los conductores.',
    ],
    criterio: 'Bajo 120 V: ensayo a 250 V y mínimo 0,5 MΩ. De 120 a 500 V: ensayo a 500 V y mínimo 1 MΩ. Sobre 500 V: ensayo a 1000 V y mínimo 1 MΩ.',
  },
  vocIsc: {
    titulo: 'Voc, Isc y polaridad de cada string', ref: 'RGR N°02 24 (buena práctica IEC 62446-1)',
    equipo: 'Multímetro CAT III 1000 V CC y pinza amperimétrica de CC, o comprobador FV.',
    pasos: [
      'Con el seccionador CC abierto, mide la tensión entre + y − de cada string. Con la punta roja en el +, la lectura debe ser positiva: si es negativa, la polaridad está invertida y puede dañar el inversor.',
      'Voc esperada = Voc STC del módulo × módulos en serie. Con frío la tensión sube y con calor baja.',
      'Strings iguales deben dar casi la misma Voc. Una diferencia sobre 5 % indica un módulo invertido, mal conectado o con un diodo dañado.',
      'Verifica que ningún string supere 1000 V ni la tensión máxima de entrada del inversor.',
      'Isc: con el comprobador FV o con un dispositivo de cortocircuito apto para CC (nunca con un cable), y con sol parejo. Compárala con Isc STC × irradiancia / 1000.',
      'Con el sistema funcionando, mide tensión y corriente CC a la entrada y tensión, corriente y frecuencia CA a la salida del inversor.',
    ],
    criterio: 'Voc de cada string bajo 1000 V y dentro del rango del inversor; polaridad correcta; strings iguales con Voc parecidas.',
  },
  antiIsla: {
    titulo: 'Anti-isla, reconexión y limitación de inyección', ref: 'RGR N°02 24',
    equipo: 'Cronómetro y pinza amperimétrica.',
    pasos: [
      'Con el inversor inyectando, abre el automático del empalme. El inversor debe dejar de inyectar por sí solo: mira la pantalla y comprueba con la pinza que la corriente CA del inversor cae a 0.',
      'Cierra el automático y cronometra: el inversor no debe reconectarse antes de 60 segundos.',
      'Si hay limitador de inyección, corta su comunicación, señal o alimentación (por ejemplo, el cable del medidor del limitador) y cronometra cuánto tarda en bajar la potencia inyectada: 5 s o menos.',
      'Si hay protección RI centralizada, aprieta su botón de prueba y comprueba que abre el interruptor de acoplamiento; luego corta el enlace y verifica que desacopla.',
    ],
    criterio: 'Desconexión automática al faltar la red, reconexión en 60 s o más y reducción de la inyección en 5 s o menos.',
  },
  irve: {
    titulo: 'Diferencial y prueba de carga del cargador', ref: 'RIC N°15 12.5 y RIC N°19 7.11',
    equipo: 'Probador de diferenciales con prueba tipo A y B, y simulador de vehículo (adaptador de prueba de cargador) si lo tienes.',
    pasos: [
      'Revisa en la ficha del cargador si trae detección de fuga CC de 6 mA (RDC-DD o RCM). Si no la trae, en modo 3 el diferencial debe ser tipo B.',
      'Prueba el diferencial del circuito del cargador como cualquier diferencial (½, 1 y 5 × IΔn), en modo tipo A; si es tipo B, también con corriente continua.',
      'Con el simulador o con el vehículo, comprueba que el cargador pasa por sus estados (conectado, cargando, terminado) y que corta al simular una falla del conductor de protección.',
      'Mide aislación, continuidad, Zs y polaridad del circuito como en la verificación inicial, con el cargador desconectado para la aislación.',
    ],
    criterio: 'Modo 3: tipo B, o tipo A de 30 mA más detección CC de 6 mA. Modos 1, 2 y 4: al menos tipo A (o de tipo superior, como el B) de 30 mA.',
  },
};

// Guías que se muestran en cada tipo de informe
export const GUIAS_TIPO = {
  inicial: ['continuidad', 'aislacion', 'spt', 'zs', 'diferencial', 'polaridad', 'fases'],
  spt: ['spt', 'continuidad'],
  fvRed: ['vocIsc', 'aislacionFV', 'continuidad', 'spt', 'antiIsla', 'diferencial'],
  fvAislada: ['vocIsc', 'aislacionFV', 'continuidad', 'spt', 'diferencial'],
  irve: ['continuidad', 'aislacion', 'spt', 'zs', 'irve', 'diferencial', 'polaridad'],
  emergF: ['polaridad', 'diferencial'],
  emergE: ['continuidad', 'aislacion', 'spt', 'diferencial', 'polaridad'],
};
