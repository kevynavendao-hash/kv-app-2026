// Calculadoras de respaldo y emergencia: grupo electrógeno (ISO 8528, RIC N°07, N°08 y N°09, RGR N°05/2020,
// DS 38/2020 y DS 38/2011 del MMA, DS 160/2008 y OGUC) y alumbrado de emergencia (RIC N°08).
// Las definiciones usan el mismo formato que CALCS de app.js.
import * as GE from './grupo-electrogeno.js';
import * as AE from './iluminacion-emergencia.js';
import { caja } from './que-hacer.js';

const opc = (o) => Object.entries(o).map(([k, x]) => [k, x.nombre]);

export function calcsRespaldo({ fmt, ok, ref }) {
  const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const pct = (x, d = 1) => `${fmt(x * 100, d)} %`;
  return [
    {
      id: 'grupo-electrogeno', icon: '⛽', titulo: 'Grupo electrógeno', sub: 'ISO 8528 · RIC N°07, N°08 y N°09',
      esquemas: ['transferencia-manual', 'transferencia-auto'],
      nota: 'Potencia del grupo según el régimen y la clase de desempeño de ISO 8528, partida del motor mayor, transferencia y combustible (RIC N°08), operación en paralelo (RIC N°09 y RGR N°05/2020), emisiones y ruido (DS 38/2020 y DS 38/2011 del MMA), estanque (DS 160) y sala (OGUC).',
      fields: [
        { id: 'grupoRIC', label: 'Uso en emergencia (RIC N°08, 7.1)', type: 'select', options: [['1', 'Grupo 1: hasta 15 s sin energía'], ['0', 'Grupo 0: hasta 15 min sin energía'], ['2', 'Grupo 2: sin interrupción'], ['no', 'No es sistema de emergencia']], def: '1' },
        { id: 'regimen', label: 'Régimen de potencia (ISO 8528-1)', type: 'select', options: opc(GE.REGIMENES), def: 'esp', hint: 'ESP solo para respaldo cuando falla la red. Si el grupo trabaja a diario o en una faena sin red, PRP o COP.' },
        { id: 'clase', label: 'Clase de desempeño (ISO 8528-5)', type: 'select', options: [['G1', 'G1: alumbrado y calefacción'], ['G2', 'G2: como la red pública (motores, bombas)'], ['G3', 'G3: computación, telecomunicaciones']], def: 'G2' },
        { id: 'V', label: 'Tensión entre fases (V)', def: '380' },
        { id: 'P', label: 'Carga máxima simultánea (kW)', hint: 'La demanda de lo que alimentará el grupo, con todo lo que funciona a la vez.' },
        { id: 'fp', label: 'Factor de potencia de la carga', def: '0,85' },
        { id: 'margen', label: 'Reserva para crecer (%)', def: '10', hint: 'Criterio del proyectista. 0 si no se espera más carga.' },
        { id: 'media', label: 'Carga media en 24 h (% de la máxima), opcional', hint: 'ISO 8528-1: en ESP y PRP la media de 24 h no debe pasar el 70 % de la potencia del régimen.', show: (v) => v.regimen === 'esp' || v.regimen === 'prp' },
        { id: 'horas', label: 'Horas de uso al año, opcional', hint: 'Incluye pruebas y mantenciones. ESP hasta 200 h y LTP hasta 500 h.' },
        { id: 'noLineal', label: 'Carga no lineal: UPS, variadores, cargadores, LED (%)', def: '0' },
        { id: 'Pm', label: 'Motor mayor que parte con el grupo (kW), opcional', hint: 'El que parte con el resto de la carga ya conectada, por ejemplo una bomba o un compresor.' },
        { id: 'partida', label: 'Partida de ese motor', type: 'select', options: opc(GE.PARTIDAS_GE), def: 'directa', show: (v) => v.Pm > 0 },
        { id: 'kIa', label: 'Corriente de partida directa Ia / In', def: '7', show: (v) => v.Pm > 0 },
        { id: 'lim', label: 'Límite del partidor suave (× In)', def: '3,5', show: (v) => v.Pm > 0 && v.partida === 'suave' },
        { id: 'Xd', label: "Reactancia transitoria X'd del alternador (pu)", def: '0,2', hint: 'Está en la ficha del alternador. Si no la tienes, 0,2 a 0,3.', show: (v) => v.Pm > 0 },
        { id: 'h', label: 'Altura sobre el nivel del mar (m)', def: '0' },
        { id: 'T', label: 'Temperatura máxima del aire de la sala (°C)', def: '30' },
        { id: 'hBase', label: 'La ficha da la potencia hasta (m)', def: '1000', hint: 'Si la ficha la da en condiciones ISO 8528-1 (100 kPa, 25 °C, 30 % HR), escribe 110 m y 25 °C.' },
        { id: 'TBase', label: 'y hasta (°C)', def: '40' },
        { id: 'derr', label: 'Pérdida por altura y temperatura de la ficha (%), opcional', hint: 'De la tabla del fabricante para tu sitio. En blanco se estima: 1 % cada 100 m y 3 % cada 5 °C sobre la base.' },
        { id: 'consumo', label: 'Consumo a plena carga (L/h), opcional', hint: `De la ficha. En blanco se estima con ${String(GE.CONSUMO_L_KWH).replace('.', ',')} L/kWh.` },
        { id: 'autonomia', label: 'Autonomía que quieres (h)', def: '2', hint: 'RIC N°08, 8.8.2: mínimo 120 minutos a plena carga en sistemas de emergencia.' },
        { id: 'tToma', label: 'Tiempo en partir y tomar la carga (s)', def: '10', hint: 'De la ficha del grupo y del tablero de transferencia.', show: (v) => v.grupoRIC === 0 || v.grupoRIC === 1 },
        { id: 'ruido', label: 'Ruido del grupo, dB(A), opcional', hint: 'De la ficha, con la cabina que vas a usar.' },
        { id: 'dRef', label: 'Medido a (m)', def: '7', show: (v) => v.ruido > 0 },
        { id: 'dRec', label: 'Distancia a la vivienda o receptor más cercano (m)', show: (v) => v.ruido > 0 },
        { id: 'zona', label: 'Zona del receptor (DS 38/2011)', type: 'select', options: [['I', 'Zona I: residencial'], ['II', 'Zona II: residencial con equipamiento'], ['III', 'Zona III: mixta con actividades productivas'], ['IV', 'Zona IV: industrial']], def: 'II', show: (v) => v.ruido > 0 },
        { id: 'paralelo', label: 'Conexión con la red', type: 'seg', options: [['no', 'Transferencia abierta'], ['si', 'En paralelo con la red']], def: 'no' },
        { id: 'ubicacion', label: 'Ubicación', type: 'seg', options: [['sala', 'Sala dentro del edificio'], ['exterior', 'Exterior o caseta']], def: 'sala' },
      ],
      ejemplo: { grupoRIC: '1', regimen: 'esp', clase: 'G2', V: '380', P: '120', fp: '0,85', margen: '10', media: '', horas: '50', noLineal: '15', Pm: '15', partida: 'directa', kIa: '7', Xd: '0,2', h: '600', T: '32', hBase: '1000', TBase: '40', derr: '', consumo: '', autonomia: '8', tToma: '10', ruido: '75', dRef: '7', dRec: '20', zona: 'II', paralelo: 'no', ubicacion: 'sala' },
      ejemploTxt: 'Respaldo de un edificio de oficinas: 120 kW con una bomba de 15 kW en partida directa, a 600 m de altura, cabina de 75 dB(A) a 7 m y la casa más cercana a 20 m.',
      calc(v) {
        const r = GE.grupoElectrogeno({
          P: v.P, fp: v.fp, margen: v.margen, regimen: v.regimen, clase: v.clase, V: v.V, media: v.media, horas: v.horas, noLineal: v.noLineal,
          motor: v.Pm > 0 ? { PkW: v.Pm, kIa: v.kIa || 7, partida: v.partida, limiteSuave: v.lim || 3.5 } : null, Xd: v.Xd,
          h: v.h, T: v.T, hBase: v.hBase, TBase: v.TBase, derrateo: v.derr == null ? null : v.derr, consumo: v.consumo, autonomia: v.autonomia,
          grupoRIC: v.grupoRIC, tToma: v.tToma, ruido: v.ruido, dRef: v.dRef, dRec: v.dRec, zona: v.zona, paralelo: v.paralelo, ubicacion: v.ubicacion,
        });
        if (!r) return null;
        const R = r.regimen; const s = r.sitio; const cl = v.clase || 'G2';
        const motivo = { carga: 'la carga', fp: `el factor de potencia de la carga (${fmt(r.fp, 2)}, menor que el 0,8 del grupo)`, media: 'la carga media de 24 h', motor: 'la partida del motor mayor' }[r.manda];
        const out = [];
        out.push(r.Sgen
          ? `<div class="big">${fmt(r.Sgen, 0)} kVA · ${fmt(r.kWgen, 0)} kW ${R.corto}</div>
            <p class="formula">Grupo comercial inmediatamente superior a ${fmt(r.kVA, 1)} kVA, a cos φ 0,8. Manda ${motivo}.</p>`
          : `<div class="big">Más de ${fmt(GE.TAMANOS_KVA.at(-1), 0)} kVA</div><p class="warn">Sobre ${fmt(GE.TAMANOS_KVA.at(-1), 0)} kVA conviene repartir en varios grupos en paralelo.</p>`);

        // 1. Potencia
        out.push(`<h4>Potencia (ISO 8528-1)</h4><table class="kv">
          ${fila('Carga con reserva', `${fmt(r.Pd, 1)} kW · ${fmt(r.Pd / r.fp, 1)} kVA`)}
          ${!s.manual && !s.dAlt && !s.dTemp ? fila('Pérdida por altura y temperatura', 'ninguna: el sitio está dentro de la base de la ficha') : fila(s.manual ? 'Pérdida por sitio (ficha)' : `Pérdida por sitio estimada${s.dAlt ? `: altura ${pct(s.dAlt)}` : ''}${s.dTemp ? `${s.dAlt ? ',' : ':'} temperatura ${pct(s.dTemp)}` : ''}`, `factor ${fmt(s.f, 3)}`)}
          ${fila(`Potencia ${R.corto} necesaria = carga / factor`, `${fmt(r.kWcarga, 1)} kW`)}
          ${r.kWmedia ? fila(`Por la media de 24 h (máx. ${fmt(R.mediaMax * 100, 0)} % del ${R.corto})`, `${fmt(r.kWmedia, 1)} kW`) : ''}
          ${fila('kVA por carga y factor de potencia', `${fmt(r.kVAcarga, 1)} kVA`)}
          ${r.mot ? fila(`kVA para la partida del motor (caída ≤ ${fmt(r.dMax * 100, 0)} %)`, `${fmt(r.kVAmotor, 1)} kVA`) : ''}
          ${r.In ? fila('Corriente nominal del grupo', `${fmt(r.In, 0)} A a ${fmt(r.V, 0)} V`) : ''}
          ${r.carga != null ? fila('Carga del grupo en el sitio', `${fmt(r.carga * 100, 0)} %`) : ''}</table>
          <p class="note">${R.texto} Condiciones de referencia de ISO 8528-1: 100 kPa, 25 °C y 30 % de humedad. La capacidad se corrige por la altura del lugar (RIC N°07, 5.4.7): ${s.manual ? 'usaste la pérdida de la ficha.' : 'sin la tabla del fabricante se estima 1 % por cada 100 m y 3 % por cada 5 °C sobre la base; pide la tabla del motor y del alternador y usa la mayor pérdida.'}</p>`);
        const avisos = [];
        if (r.excedeHoras) avisos.push(`<b>${fmt(r.horas, 0)} h al año pasan las ${fmt(R.horasMax, 0)} h del régimen ${R.corto}</b>: elige ${R.corto === 'ESP' ? 'LTP (hasta 500 h) o PRP' : 'PRP o COP'} (ISO 8528-1).`);
        if (r.cargaBaja) avisos.push(`<b>La carga queda en ${fmt(r.carga * 100, 0)} % del grupo.</b> Los fabricantes piden no trabajar por largo tiempo bajo 30 %: el motor diésel quema mal y acumula hollín. Revisa la reserva o usa un banco de carga en las pruebas.`);
        if (r.avisoNoLineal) avisos.push(`<b>${fmt(r.noLineal, 0)} % de carga no lineal</b>: las corrientes armónicas calientan el alternador y deforman la tensión. Pide al fabricante el alternador para esa carga (suele ser uno más grande con el mismo motor) y un regulador con excitación PMG.`);
        if (avisos.length) out.push(`<ul class="ge-lista">${avisos.map((x) => `<li>${x}</li>`).join('')}</ul>`);

        // 2. Partida del motor
        if (r.mot) {
          const C = GE.CLASES[cl];
          out.push(`<h4>Partida del motor mayor (ISO 8528-5, clase ${cl})</h4><table class="kv">
            ${fila(`kVA en marcha = P / (η · cos φ), con η 0,9 y cos φ 0,85`, `${fmt(r.mot.Sn, 1)} kVA`)}
            ${fila(`kVA de partida (${r.mot.partida})`, `${fmt(r.mot.Sst, 1)} kVA`)}
            ${r.dU != null ? fila(`Caída transitoria con ${fmt(r.Sgen, 0)} kVA`, `${pct(r.dU)} (máx. ${fmt(r.dMax * 100, 0)} %) ${ok(r.cumpleCaida)}`) : ''}</table>
            <p class="formula">ΔU = X'd · s / (1 + X'd · s), con s = kVA de partida / kVA del grupo y X'd = ${fmt(r.Xd, 2)} pu</p>
            <p class="note">Clase ${cl} (${C.uso}): al tomar carga la tensión no baja más de ${fmt(C.dU * 100, 0)} % y vuelve en ${C.tU} s; la frecuencia no baja más de ${fmt(C.df * 100, 0)} % y vuelve en ${C.tf} s. La caída de frecuencia depende del motor diésel: pide al fabricante que confirme que acepta ese escalón de carga en la clase ${cl}.</p>`);
          if (r.manda === 'motor') out.push(caja({ titulo: 'Para no sobredimensionar el grupo', que: `la partida del motor de ${fmt(v.Pm, 1)} kW obliga a un grupo de ${fmt(r.Sgen, 0)} kVA, más grande que lo que pide la carga (${fmt(r.kVAcarga, 1)} kVA).`, pasos: [
            r.mot.partida === 'Directa' ? '<b>Parte el motor con partidor suave o variador</b>: la corriente de partida baja de 6 a 8 veces In a 3 o 1,5 veces, y con eso el grupo.' : '',
            '<b>Haz que ese motor parta primero</b>, con el grupo en vacío, o escalona la toma de carga en el tablero de transferencia.',
            '<b>Pide un alternador más grande con el mismo motor diésel</b>: la caída depende del alternador (X\'d) y no del motor.',
          ], ref: 'ISO 8528-5, clases de desempeño.' }));
        }

        // 3. Emergencia RIC N°08
        if (r.ric08) {
          const g = r.ric08;
          const pasos = [];
          if (g.ups) pasos.push('<b>Grupo 2: el grupo electrógeno solo no basta</b>, porque tarda segundos en partir. Pon una UPS (RIC N°08, 8.11) que alimente esos consumos hasta que el grupo tome la carga.');
          if (g.cumpleTiempo === false) pasos.push(`<b>El grupo tarda ${fmt(v.tToma, 0)} s y el ${g.nombre} admite ${g.max >= 60 ? `${g.max / 60} min` : `${g.max} s`}</b>: pide un grupo con partida más rápida (precalentador de motor, arranque automático) o agrega una UPS para esos consumos.`);
          out.push(`<h4>Sistema de emergencia (RIC N°08)</h4><table class="kv">
            ${fila(`${g.nombre} (7.1)`, g.texto)}
            ${fila('Transferencia (8.8.1)', g.automatica ? 'automática, con tablero de transferencia según RIC N°02, 6.7' : 'puede ser manual')}
            ${g.cumpleTiempo != null ? fila('Tiempo en tomar la carga', `${fmt(v.tToma, 0)} s ${ok(g.cumpleTiempo)}`) : ''}
            ${fila('Cambio a emergencia (8.14)', 'tensión bajo 0,6 · Un durante 0,5 s o más')}
            ${fila('Vuelta a la red (8.14)', 'tensión sobre 0,85 · Un')}
            ${fila('Batería de partida (8.8.3)', 'con cargador y control automáticos, y calefactor si hace falta')}
            ${fila('Baterías que alimentan consumos de emergencia, como las de una UPS (8.7.1)', 'estacionarias, nunca de vehículo, con cargador y en un recinto ventilado; con toda la carga mantienen el 85 % de su tensión nominal por 60 min, o 120 min en edificios de más de 5 pisos')}
            ${fila('Cables de bombas y detección de incendio, extracción de humos, ascensores de rescate e iluminación de seguridad centralizada (tabla 8.1)', 'RZ1-K (AS+)')}
            ${fila('Cables del alumbrado con unidades autoenergizadas y de las otras cargas de emergencia (tabla 8.1)', 'RZ1-K')}
            ${fila('Pruebas (6.9 y 6.10)', 'según el fabricante y al menos una vez al año, con registro escrito')}</table>
            ${pasos.length ? caja({ que: g.ups ? 'los consumos del grupo 2 no toleran ningún corte.' : 'el grupo no alcanza a tomar la carga en el tiempo que admiten esos consumos.', pasos, ref: 'RIC N°08, puntos 7.1, 8.8.1 y 8.11.' }) : ''}
            <p class="note">Los circuitos de fuerza de emergencia van totalmente independientes, salvo que el grupo esté dimensionado para la carga total de la instalación (9.7); los independientes de alumbrado de emergencia se canalizan aparte y se rotulan en cada derivación o paso (9.8). La canalización es retardante a la llama, no propagadora y libre de gases tóxicos y halógenos (9.4). No pasan por lugares con riesgo de incendio, salvo que sean resistentes al fuego, y en ningún caso por zonas con riesgo de explosión (9.9).</p>
            <p class="note">Con transferencia y partida automática, pon en el empalme y en el tablero general una placa que avise del sistema de emergencia y cómo desconectarlo en un siniestro (6.7). En edificios de más de 5 pisos, control a distancia con la botonera en la recepción o conserjería del primer piso, para bomberos (6.8). Los edificios de 5 o más niveles llevan además la red inerte de bomberos (9.11): está en <a href="#/iluminacion-emergencia">Alumbrado de emergencia</a>.</p>`);
        }

        // 4. Combustible
        if (r.consumo) {
          out.push(`<h4>Combustible (RIC N°08 y DS 160)</h4><table class="kv">
            ${fila(`Consumo a plena carga${r.consumoEstimado ? ' (estimado)' : ''}`, `${fmt(r.consumo, 1)} L/h`)}
            ${r.ric08 ? fila('Mínimo para 120 min a plena carga (RIC N°08, 8.8.2)', `${fmt(r.litrosRIC, 0)} L`) : ''}
            ${fila(`Estanque para ${fmt(r.autonomia, 1)} h`, `${fmt(r.litros, 0)} L`)}</table>
            <p class="note">${r.inscribe ? `Con ${fmt(r.litros, 0)} L la instalación de combustible se inscribe ante la SEC antes de ponerla en servicio (DS 160, art. 299; declaración TC4)` : 'Bajo 1.100 L de almacenamiento total no se inscribe ante la SEC, pero cumple igual las exigencias de seguridad del DS 160 (art. 300)'}. Suma todos los estanques del lugar, no solo este.</p>
            <p class="note">${r.tanque ? 'Sobre 227 L es un tanque según el DS 160 (art. 44): lleva venteo (art. 53) y protección de derrames, con una zona estanca impermeable que contenga al menos el volumen del tanque más grande o con conducción a un lugar alejado (arts. 66 a 69). Un tanque de superficie de doble pared con detección de fugas intersticial siempre operativa cumple esa protección y no necesita otra zona estanca (Circular SEC N°341.794 de 2026).' : 'Hasta 227 L no es un tanque para el DS 160 (art. 44).'} ${r.interior && r.tanque ? '<b>Dentro de un edificio</b> el tanque solo se acepta si es la única alternativa, con un proyecto ante la SEC basado en la NFPA 30 de 2003 (art. 91): si puedes, déjalo afuera y lleva al grupo solo el estanque de la base.' : ''}</p>`);
        }

        // 5. Ruido
        if (r.ruido) {
          const z = r.ruido;
          out.push(`<h4>Ruido (DS 38/2011)</h4><table class="kv">
            ${fila(`En el receptor, a ${fmt(z.dRec, 0)} m`, `${fmt(z.Lrec, 1)} dB(A)`)}
            ${fila(`Zona ${z.zona}, día (7 a 21 h)`, `${z.dia} dB(A) ${ok(z.cumpleDia)}`)}
            ${fila(`Zona ${z.zona}, noche (21 a 7 h)`, `${z.noche} dB(A) ${ok(z.cumpleNoche)}`)}</table>
            <p class="formula">L = L ficha − 20 · log(d / ${fmt(z.d1, 0)} m), en campo libre</p>
            <p class="note">En zonas rurales el máximo es el menor entre el ruido de fondo + 10 dB(A) y el de la zona III, de día y de noche por separado (art. 9). Un grupo de respaldo también cumple estos límites: la norma nombra a los generadores entre los dispositivos (art. 6 N°8), y los «sistemas de alarma y de emergencia» que excluye (art. 5 e) son los que avisan con sonido, como las sirenas (así los define el DS 14/2024).</p>
            ${!z.cumpleNoche ? caja({ que: `el grupo puede partir de noche, cuando falle la red, y en el receptor tendría ${fmt(z.Lrec, 1)} dB(A), sobre los ${z.noche} dB(A) de la noche en zona ${z.zona}.`, pasos: [
              `<b>Usa una cabina más silenciosa</b>: para cumplir de noche a ${fmt(z.dRec, 0)} m necesita ${fmt(z.noche + 20 * Math.log10(z.dRec / z.d1), 0)} dB(A) a ${fmt(z.d1, 0)} m.`,
              `O <b>aleja el grupo</b>: con la cabina actual cumple de noche desde unos ${fmt(z.dNoche, 0)} m (de día desde ${fmt(Math.max(z.d1, z.dDia), 0)} m).`,
              '<b>Pon una barrera acústica o sala con atenuadores</b> en la entrada de aire, la salida del radiador y el escape (silenciador residencial o crítico).',
              'Haz las pruebas periódicas de día.',
            ], ref: 'DS 38/2011 MMA (norma de emisión de ruidos). El DS 14/2024 MMA lo reemplaza desde el 27-08-2028 con los mismos límites urbanos (desde el 27-08-2027 para proyectos que entren a evaluación ambiental).' }) : ''}`);
        }

        // 6. Emisiones y ambiente
        out.push(`<h4>Emisiones (DS 38/2020 y PPDA)</h4>
          <p class="note">${r.ds38_2020 ? 'Un grupo diésel de este tamaño tiene motor de 19 kW o más: el DS 38/2020 del MMA le aplica.' : 'Revisa la potencia del motor en la ficha: el DS 38/2020 aplica desde 19 kW de motor.'} Al comprarlo nuevo, pide el certificado de cumplimiento de la norma de emisión (límites equivalentes a Tier o Stage según potencia). Debe tener <b>horómetro digital sellado</b> que no vuelva a cero, y el dueño declara cada abril en el RETC (Ventanilla Única) las horas y el combustible del año anterior (art. 9). Los importados desde el 15-09-2028 con motor de 130 kW o más tienen límites más estrictos (arts. 6 y 7). No aplica a los grupos de zonas sin acceso al Sistema Eléctrico Nacional cuyo uso principal es abastecer clientes residenciales (art. 2). Si el lugar tiene un Plan de Prevención o Descontaminación (PPDA), como el de Santiago (DS 31/2016), revisa además sus exigencias para grupos electrógenos.</p>`);

        // 7. Paralelo
        out.push(`<h4>Conexión con la red (RIC N°09 y RGR N°05/2020)</h4><p class="note">${r.paralelo
          ? 'En paralelo con la red aplica el RIC N°09: potencia no superior a la capacidad del empalme (5.2), informe de condiciones previas o factibilidad de la distribuidora antes de ejecutar (5.6) y comunicación de energización antes de la puesta en servicio (5.7).</p><ul class="ge-lista"><li>Sobrecorriente: termomagnético omnipolar, bipolar en monofásico o tetrapolar en trifásico, con corriente de cortocircuito superior a la que indique la distribuidora (6.3.1).</li><li>Falla a tierra: diferencial tipo A o B, de 30 mA como máximo si la generación es de menos de 10 kW y de 300 mA como máximo desde 10 kW (6.4.1).</li><li>Potencia inversa: relé que corta en 10 s hasta 300 kW, en 5 s hasta 1.500 kW y en 2 s sobre eso, con ajuste del 2 % de la potencia nominal (6.6.7).</li><li>Interruptor de acoplamiento con dos elementos en serie, que desconecta en 200 ms como máximo (6.5.7.5 y 6.5.7.6).</li><li>La protección de red e instalación, que vigila tensión, frecuencia e isla, no se exige a los grupos electrógenos (6.5.1), y el control de inyección cero es para sistemas con convertidores estáticos, como los inversores (6.7.1).</li><li>Sobre 30 kW, un equipo que registre solo la generación, montado en el tablero del grupo (8.2).</li></ul><p class="note">Si es cogeneración conectada a la red de distribución, rige la RGR N°05/2020: sincronización con diferencias de hasta 10°, 0,5 Hz y 10 % de tensión (18.3 y 18.4), protección anti-isla y de potencia inversa (11.3, 11.14 y 14.4.7). Un grupo en paralelo con otra generación necesita protección de potencia inversa o un bloqueo que lo impida (17.3).'
          : 'Con transferencia abierta el grupo nunca queda en paralelo con la red y no le rigen las disposiciones técnicas del RIC N°09 (RIC N°09, 5.14). El tablero de transferencia garantiza que la red y el grupo jamás estén presentes a la vez en la carga (RIC N°02, 4.25.1.9). Criterio: con enclavamiento mecánico y eléctrico entre los dos. Si hay además generación con disparo transferido, por ejemplo paneles solares, se evita que quede en paralelo con el grupo (RIC N°09, 6.5.7.8.3).'}</p>`);

        // 8. Sala
        out.push(`<h4>Sala o ubicación (RIC N°07, RIC N°08 y OGUC)</h4><ul class="ge-lista">
          <li>Carcasa del grupo conectada sólidamente a tierra (RIC N°07, 5.4.5) y grupo apropiado al uso y al ambiente del lugar (5.4.8).</li>
          <li>Lugar ventilado, de modo que los gases de escape no entren a recintos ocupados, y accesible solo para personal calificado (RIC N°08, 8.4 y 8.5).</li>
          <li>El escape sale en vertical al menos 1,5 m sobre la cubierta, como todo ducto de humo (OGUC, 4.3.15; en viviendas unifamiliares puede ser menos). Analogía: hazlo con resistencia al fuego F-60 y a 20 cm o más de cualquier madera, que el mismo artículo pide a los ductos de hornos, calderas y chimeneas industriales.</li>
          ${r.interior ? '<li>Muros y losa de la sala con la resistencia al fuego que pide la OGUC para el tipo de edificio (Título 4, Capítulo 3), y entradas de aire y salida del radiador con el caudal que indica el fabricante.</li>' : '<li>Cabina para intemperie con el grado de protección adecuado, sobre base firme y lejos de ventanas y tomas de aire del edificio.</li>'}</ul>
          ${ref('ISO 8528-1 y 8528-5. RIC N°07, 5.4. RIC N°08, 6.7 a 6.11, 7.1, 8.4, 8.5, 8.7, 8.8, 8.11, 8.14 y tabla 8.1. RIC N°09. RGR N°05/2020. DS 38/2020 y DS 38/2011 del MMA. DS 160/2008. OGUC, Título 4, Capítulo 3.')}`);
        return out.join('');
      },
    },
    {
      id: 'iluminacion-emergencia', icon: '🚪', titulo: 'Alumbrado de emergencia', sub: 'RIC N°08 · tabla 8.3',
      nota: 'Cantidad de equipos para la iluminancia mínima de la tabla 8.3 del RIC N°08 (evacuación, antipánico o trabajos riesgosos), los puntos donde el 10.7 pide un equipo, la autonomía y los tiempos de encendido.',
      fields: [
        { id: 'recinto', label: 'Recinto', type: 'select', options: opc(AE.RECINTOS), def: 'general' },
        { id: 'zona', label: 'Zona a iluminar', type: 'select', options: opc(AE.TABLA_8_3), def: 'evacuacion' },
        { id: 'L', label: 'Largo (m)', hint: 'De la vía de escape, en tramo recto hasta la salida (si dobla, calcula cada tramo: en cada giro va un equipo), o del local.' },
        { id: 'W', label: 'Ancho del local (m)', show: (v) => v.zona === 'antipanico' || v.zona === 'riesgo' },
        { id: 'En', label: 'Iluminancia normal de la zona (lux)', hint: 'La del alumbrado normal en esa tarea. La de emergencia es el 10 %, mínimo 15 lux.', show: (v) => v.zona === 'riesgo' },
        { id: 'phi', label: 'Flujo del equipo en emergencia (lm)', def: '200', hint: 'De la ficha, en modo emergencia (no el del modo normal).' },
        { id: 'h', label: 'Altura de montaje (m)', def: '2,5', hint: 'RIC N°08, 10.9: a 2 m o más del suelo.' },
        { id: 'fm', label: 'Factor de mantenimiento', def: '0,8', hint: 'Por suciedad y envejecimiento de la batería y la lámpara.' },
        ...AE.PUNTOS_10_7.map((p) => ({ id: p.id, label: `Puntos ${p.letra}): ${p.texto}`, show: (v) => v.zona !== 'riesgo' })),
        { id: 'pSen', label: 'Altura del pictograma de la señal de salida (cm), opcional' },
        { id: 'senal', label: 'Señal', type: 'seg', options: [['int', 'Con luz interna'], ['ext', 'Iluminada desde afuera']], def: 'int', show: (v) => v.pSen > 0 },
      ],
      ejemplo: { recinto: 'pisos', zona: 'evacuacion', L: '30', phi: '200', h: '2,5', fm: '0,8', nExt: '2', nPuertas: '1', nEsc: '1', nNivel: '0', nGiro: '1', nCruce: '2', nSalExt: '0', nTab: '0', pSen: '15', senal: 'int' },
      ejemploTxt: 'Pasillo de 30 m de un edificio de 8 pisos, con equipos de 200 lm a 2,5 m, dos extintores, una puerta de salida, una escalera, un giro y dos cruces.',
      calc(v) {
        const r = AE.alumbradoEmergencia(v);
        const T = r.T;
        if (!r.phi) return null;
        if (!r.r) {
          const faltan = r.zona === 'evacuacion' ? !(v.L > 0) : !(v.L > 0 && v.W > 0);
          if (faltan) return null;
          return `<p class="warn">Con equipos de ${fmt(r.phi, 0)} lm no se logra la iluminancia de la tabla 8.3 con una cantidad razonable. Usa equipos de más flujo o bájalos.</p>`;
        }
        const x = r.r;
        const out = [];
        out.push(`<div class="big">${x.n} equipos</div>
          <p class="formula">${r.zona === 'evacuacion' ? `Uno sobre la salida y uno cada ${fmt(x.s, 1)} m como máximo` : `Retícula de ${x.nx} × ${x.ny}, cada ${fmt(x.sx, 1)} × ${fmt(x.sy, 1)} m`}${r.nPuntos ? `, más los de los puntos obligatorios (${r.nPuntos})` : ''}.</p>`);
        out.push(`<table class="kv">
          ${fila(`Iluminancia mínima exigida, ${T.corto}`, `${fmt(r.E, 1)} lux${r.zona === 'antipanico' ? ', sin la franja de 0,5 m junto a los muros' : r.zona === 'evacuacion' ? ' en el eje de la vía' : ''}`)}
          ${fila('Mínima lograda', `${fmt(x.Emin, 2)} lux ${ok(true)}`)}
          ${x.Efranja != null ? fila('Mínima a 0,5 m del eje (nota 2: 0,5 lux)', `${fmt(x.Efranja, 2)} lux ${ok(true)}`) : ''}
          ${fila(`Emáx / Emín (máx. ${T.uni})`, `${fmt(x.uniformidad, 1)} ${ok(true)}`)}
          ${fila(`Intensidad entre 60° y 90° (tabla 8.4, montaje a ${fmt(r.h, 2)} m)`, `máx. ${fmt(r.Imax, 0)} cd; el equipo genérico da ${fmt(r.I60, 0)} cd ${ok(r.I60 <= r.Imax)}`)}
          ${fila('Bajo un equipo', `${fmt(r.Ebajo, 1)} lux${r.zona !== 'riesgo' ? ` (los puntos a y h piden ${AE.E_PUNTOS} lux) ${ok(r.cumplePuntos5)}` : ''}`)}
          ${r.autonomia ? fila('Autonomía', `${r.autonomia} h${r.autonomia === 2 ? ' (más de 5 pisos, asistencial, educacional o de reunión)' : ''}`) : fila('Autonomía', 'la necesaria para salir de la zona de riesgo')}
          ${r.zona === 'riesgo' ? fila('Encendido', 'ojalá instantáneo; máximo 0,5 s') : fila('Encendido', '50 % en 5 s y 100 % en 60 s')}</table>
          <p class="formula">E = Σ I0 · h² / (h² + r²)², con I0 = Φ · fm / π (equipo lambertiano)</p>
          <p class="note">Es un cálculo conservador con una óptica genérica. Para el proyecto confírmalo con la fotometría del fabricante. La falla de una sola lámpara no debe dejar ninguna zona totalmente oscura (10.8): por eso conviene que cada punto reciba luz de dos equipos.${r.zona === 'evacuacion' ? ' La condición es para una vía de hasta 2 m; una más ancha se trata como varias franjas de 2 m o como zona antipánico (nota 1; el pliego dice «de largo», pero la EN 1838, de donde viene la tabla, habla del ancho).' : ''}</p>`);
        if (r.bajo2m) out.push(`<p class="warn">Montaje a ${fmt(r.h, 2)} m: el RIC N°08 (10.9) pide 2 m o más, o a nivel de cielo si no hay esa altura.</p>`);
        if (r.cumplePuntos5 === false) out.push(caja({ que: `bajo un equipo hay ${fmt(r.Ebajo, 1)} lux y junto a extintores, alarmas y tableros se piden ${AE.E_PUNTOS} lux.`, pasos: [`<b>En esos puntos usa equipos de unos ${fmt(Math.ceil((AE.E_PUNTOS * Math.PI * r.h * r.h) / r.fm / 10) * 10, 0)} lm</b> o más, o móntalos más bajo (sin bajar de 2 m).`], ref: 'RIC N°08, tabla 8.3 y punto 10.7 a) y h).' }));
        if (r.puntos.length) out.push(`<h4>Puntos obligatorios (RIC N°08, 10.7)</h4><table class="kv">${r.puntos.map((p) => fila(`${p.letra}) ${p.texto}`, `${p.n}`)).join('')}</table>
          <p class="note">En extintores y alarmas (a), escaleras (c) y cambios de nivel (d), «cerca» es a no más de 2 m medidos en horizontal. Los demás van en el punto mismo: sobre la puerta de salida, en el giro, en el cruce, afuera junto a la salida y en el recinto de los tableros. Si un equipo de la vía ya cumple con eso, sirve para los dos.</p>`);
        if (r.senal) out.push(`<h4>Señal de salida (10.14 a 10.20)</h4><table class="kv">${fila(`Pictograma de ${fmt(r.senal.p, 0)} cm, ${v.senal === 'ext' ? 'iluminado desde afuera' : 'con luz interna'}`, `se identifica hasta ${fmt(r.senal.d, 0)} m`)}</table>
          <p class="note">d = s · p, con s = ${v.senal === 'ext' ? 100 : 200}. Luminancia de 2 cd/m² en el color de seguridad, razón máx/mín hasta 10, razón blanco/color entre 5 y 15, y colores según ISO 3864.</p>`);
        if (r.zona === 'antipanico') out.push('<p class="note">Junto a la iluminación antipánico se exige la de evacuación con paneles luminosos de señalización que guíen hacia las salidas (10.14).</p>');
        out.push(`<h4>Equipos autónomos (RIC N°08, 8.10)</h4><ul class="ge-lista">
          <li>Batería recargable sin mantención, con cargador y encendido automático al fallar la red (8.10.1). Mantiene el 87,5 % de su tensión durante ${r.autonomia === 2 ? '120' : '60'} min a plena carga (8.10.2).</li>
          <li>Montaje fijo, que no se saque sin herramientas, y conectados en forma permanente a un circuito normal, sin interruptor entre batería y lámparas (8.10.3, 8.10.5 y 8.10.6). Con certificación SEC (8.10.4).</li>
          <li>Cables: RZ1-K con unidades autoenergizadas y RZ1-K (AS+) si el alumbrado es centralizado, desde un grupo o un banco de baterías (tabla 8.1). Canalización retardante a la llama, no propagadora y libre de gases tóxicos y halógenos (9.4).</li>
          <li>Pruebas según el fabricante y al menos una vez al año, con registro escrito; baterías con mantención al menos anual (6.9 a 6.11).</li></ul>
          <details class="ej"><summary>🚒 Red inerte de bomberos (edificios de 5 o más niveles)</summary>
          <p class="note">Todo edificio de 5 o más niveles lleva un circuito de uso exclusivo de bomberos, independiente de la red del inmueble y siempre desenergizado: lo alimentan ellos desde afuera (RIC N°08, 9.11).</p>
          <ul class="ge-lista">${AE.RED_INERTE.map((x) => `<li>${x}</li>`).join('')}</ul></details>
          <p class="note">Los edificios de 7 o más pisos y los que tengan locales de reunión para 300 o más personas deben tener alumbrado de emergencia automático, independiente de la red pública, con canalizaciones y aparatos de resistencia al fuego F-60 (OGUC, 4.3.10).</p>
          ${ref('RIC N°08: 6.9 a 6.11, 8.10, 9.4, 9.11, tablas 8.1 a 8.4 y 10.7 a 10.20 y anexo 8.4. OGUC, 4.3.10.')}`);
        return out.join('');
      },
    },
  ];
}
