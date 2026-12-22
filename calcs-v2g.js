// Calculadora de los cargadores que inyectan a la red (V2G). Las reglas están en v2g.js y el trámite en conexion-nb.js;
// aquí van los campos y el resultado, con el formato de CALCS de app.js.
import * as V from './v2g.js';
import { RECONEXION_RI } from './declarar.js';
import { caja } from './que-hacer.js';
import { unido } from './filas.js';
import { LIMITE_NB } from './conexion-nb.js';

const fila = (a, b) => `<tr><td>${a}</td><td>${unido(b)}</td></tr>`;
const esc = (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lista = (xs) => `<ul class="small">${xs.filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;

export function calcsV2G({ fmt, ref }) {
  const kW = (x) => `${fmt(x, 2)} kW`;
  return [
    {
      id: 'v2g', grupo: 'ev', icon: '🔁', titulo: 'Vehículo que inyecta a la red (V2G)', sub: 'RIC N°15, sección 17 · trámite, protección RI y ajustes',
      nota: 'Para cargadores bidireccionales que entregan energía del vehículo a la red de distribución. El circuito del cargador se calcula en <a href="#/ev-cargador">Cargador de vehículo eléctrico</a>.',
      fields: [
        { id: 'red', label: 'Empalme', type: 'seg', options: [['BT', 'Baja tensión'], ['MT', 'Media tensión']], def: 'BT', hint: 'Si estás en baja tensión con un transformador de uso exclusivo, elige media tensión: en el procedimiento de conexión se te aplican esas exigencias (NT Netbilling, «Transformadores de uso exclusivo»).' },
        { id: 'sistema', label: 'Sistema', type: 'seg', options: [['mono', 'Monofásico'], ['tri', 'Trifásico']], def: 'mono', show: (v) => v.red !== 'MT' },
        { id: 'n', label: 'Cargadores que pueden inyectar', def: '1' },
        { id: 'kW', label: 'Potencia máxima que inyecta cada uno (kW)', hint: 'De la ficha del cargador bidireccional, en corriente alterna.' },
        { id: 'otra', label: 'Otra generación en el mismo empalme (kW)', def: '0', hint: 'Por ejemplo, paneles solares con TE4. 0 si no hay.' },
        { id: 'empalmeKw', label: 'Capacidad del empalme (kW)', hint: 'Por ejemplo, un empalme monofásico de 40 A son 8,8 kW (220 V × 40 A).' },
        { id: 'limite', label: 'Inyección máxima con equipo limitador (kW), opcional', hint: 'Solo si un limitador impide inyectar más que ese valor.' },
        { id: 'pctTrafo', label: 'Generación en el transformador, contando la tuya (% de su capacidad), opcional', hint: 'La informa la distribuidora en la respuesta a la Solicitud de Información.', show: (v) => v.red !== 'MT' },
        { id: 'pctAlim', label: 'Generación en el alimentador, contando la tuya (% de su capacidad), opcional', hint: 'La informa la distribuidora en la respuesta a la Solicitud de Información.', show: (v) => v.red === 'MT' },
        { id: 'Vn', label: 'Tensión nominal de la red (kV)', def: '13,2', hint: 'Por ejemplo 12, 13,2, 15 o 23 kV.', show: (v) => v.red === 'MT' },
        { id: 'medidaBT', label: 'Medidor de la distribuidora', type: 'seg', options: [['no', 'En media tensión'], ['si', 'En baja tensión']], def: 'no', show: (v) => v.red === 'MT' },
        { id: 'acople', label: 'Interruptor de acoplamiento', type: 'seg', options: [['junto', 'Junto a la protección RI'], ['aparte', 'En otro lugar']], def: 'junto' },
        { id: 'publico', label: 'Servicio', type: 'seg', options: [['no', 'Privado'], ['si', 'Recarga pública']], def: 'no' },
      ],
      ejemplo: { red: 'BT', sistema: 'mono', n: '1', kW: '7,4', otra: '0', empalmeKw: '8,8', limite: '', pctTrafo: '12', pctAlim: '', Vn: '13,2', medidaBT: 'no', acople: 'junto', publico: 'no' },
      ejemploTxt: 'Casa con empalme monofásico de 40 A (8,8 kW) y un cargador bidireccional de 7,4 kW.',
      calc(v) {
        const mt = v.red === 'MT';
        const r = V.revisarV2G({ red: v.red, sistema: v.sistema, n: v.n, kW: v.kW, otra: v.otra, limite: v.limite, empalmeKw: v.empalmeKw, pctTrafo: mt ? null : v.pctTrafo, pctAlim: mt ? v.pctAlim : null });
        if (!r) return null;
        const p = r.plan;
        const caso = { red: v.red, medidaBT: v.medidaBT === 'si', acopleAparte: v.acople === 'aparte', publico: v.publico === 'si', eg: r.eg };
        const sobreTope = r.eg > LIMITE_NB; // el DS N°57/2019 no llega a esa capacidad: sus plazos no valen
        const plazo = sobreTope ? `sin plazo: pasa de ${LIMITE_NB} kW` : p.caso === 1 ? '5 días hábiles, por el proceso expeditivo' : p.caso === 4 ? '20 días hábiles, o 30 donde la densidad es muy baja' : p.expeditivo.cumple ? '5 días hábiles si entra en el proceso expeditivo; si no, 10 o 20' : '10 días hábiles si cabe en la CIP y la IEP; si no, 20, o 30 donde la densidad es muy baja';
        const out = [`<div class="big">${kW(r.eg)} de capacidad instalada</div>
          <table class="kv">
            ${fila('Cargadores que inyectan', `${fmt(r.n)} × ${kW(v.kW)}`)}
            ${r.otra ? fila('Otra generación del empalme', kW(r.otra)) : ''}
            ${r.limitado ? fila('Inyección con el limitador', kW(r.iny)) : ''}
            ${r.empalme ? fila('Capacidad del empalme', kW(r.empalme)) : ''}
            ${fila('Respuesta de la distribuidora a la SC', plazo)}
            ${fila('Quién declara la inyección', 'Instalador clase A\u00a0o\u00a0B')}
          </table>`];

        if (r.fallas.includes('mono')) out.push(caja({ que: `con un empalme monofásico la capacidad instalada tiene que ser menor a 10 kW, y aquí suma ${kW(r.eg)}.`, pasos: ['<b>Pide un empalme trifásico</b> y conecta los cargadores como generador trifásico simétrico.', 'O usa menos cargadores bidireccionales, o de menor potencia.'], ref: 'NT Netbilling, capítulo 5, «Desbalance».' }));
        if (r.fallas.includes('empalme')) out.push(caja({ que: `la inyección (${kW(r.iny)}) no puede llegar a la capacidad del empalme (${kW(r.empalme)}): tiene que ser menor.`, pasos: ['<b>Amplía el empalme.</b> Se puede pedir junto con la Solicitud de Conexión, y la distribuidora evalúa las dos en 20 días hábiles (DS N°57/2019, art. 14).', `<b>O pon un equipo limitador</b> que deje la inyección bajo ${kW(r.empalme)}, en un tablero que sella la distribuidora.`], ref: 'NT Netbilling, capítulo 5, «Instalación de la conexión y desbalance».' }));
        if (r.empalme && r.eg > r.empalme && !r.fallas.includes('empalme')) out.push(`<p class="note">La capacidad instalada pasa la del empalme, pero el limitador deja la inyección en ${kW(r.iny)}. Los plazos de 5 y 10 días hábiles son para una capacidad instalada menor a la del empalme (DS N°57/2019, art. 15 a)).</p>`);
        if (sobreTope) out.push(`<p class="warn">⚠️ El RIC N°15 manda conectar con el proceso del DS N°57/2019 (17.1), y ese reglamento es para clientes regulados con hasta ${LIMITE_NB} kW de capacidad instalada (art. 2 a)). Con ${kW(r.eg)} no calza: pregunta a la distribuidora y a la SEC qué proceso corresponde.</p>`);
        else out.push(...p.avisos.map((a) => `<p class="note">${a}</p>`));

        out.push(`<h4>Qué tiene que llevar (RIC N°15)</h4>${lista(V.exigenciasV2G(caso).map(([t, x]) => `${t} (${x})`))}`);
        out.push(`<h4>Qué agrega la norma técnica (NT Netbilling, capítulo 5)</h4>${lista([
          ...V.detallesNT(caso),
          r.simetrico && 'Desde 10 kW la conexión es como generador trifásico simétrico, con un desbalance de 5 kVA por fase como máximo.',
          !r.mt && r.tri && r.eg < 10 && 'Con empalme trifásico y hasta 10 kW, los cargadores pueden ser monofásicos, bifásicos o trifásicos.',
          `Medidor bidireccional, que instala o habilita la distribuidora.${r.medidorSMMC ? ' Sobre 30 kW tiene que poder integrarse a su sistema de medición, monitoreo y control (SMMC).' : ''}`,
          'Si la capacidad instalada es mayor que la inyección permitida (IEP), va un equipo limitador en un tablero sellado por la distribuidora. Reduce la inyección en 5 segundos como máximo y, si falla, la deja bajo el límite (RGR N°01/2024, anexo N°2.4).',
        ])}`);

        // Ajustes de la protección RI: 17.4 manda usar los de la NT Netbilling
        if (r.mt) {
          const Vn = v.Vn > 0 ? v.Vn : 13.2;
          const rango = (a) => (a.hz ? '' : a.desde == null ? `menos de ${fmt(a.hasta * Vn, 2)} kV` : a.hasta == null ? `más de ${fmt(a.desde * Vn, 2)} kV` : `${fmt(a.desde * Vn, 2)} a ${fmt(a.hasta * Vn, 2)} kV`);
          out.push(`<h4>Ajustes de la protección RI (17.4)</h4><div class="scroll"><table class="grid"><tr><th>Rango</th><th>En ${fmt(Vn)} kV</th><th>Despeje</th></tr>
            ${V.AJUSTES_MT.map((a) => `<tr><td>${esc(a.t)}</td><td>${rango(a) || '–'}</td><td>${fmt(a.s, 2)} s</td></tr>`).join('')}</table></div>
            <p class="note">NT Netbilling, tablas 3 y 4, y RGR N°01/2024, anexo N°4.1B. ${RECONEXION_RI}</p>`);
        } else {
          out.push(`<h4>Ajustes de la protección RI (17.4)</h4><div class="scroll"><table class="grid"><tr><th>Función</th><th>Ajuste</th><th>Fase a neutro${r.tri ? ' / entre fases' : ''}</th></tr>
            ${V.AJUSTES_BT.map((a) => `<tr><td>${a.t} <b>${esc(a.f)}</b></td><td>${a.k ? `${fmt(a.k)} Vn` : `${fmt(a.hz)}\u00a0Hz`}</td><td>${a.k ? `${fmt(a.k * 220, 0)} V${r.tri ? ` / ${fmt(a.k * 380, 0)} V` : ''}` : '–'}</td></tr>`).join('')}</table></div>
            <p class="note">Cada función opera en 100 ms o menos, y la desconexión completa, con el interruptor, en 200 ms como máximo. Se reconecta cuando la red estuvo 60 segundos entre 0,85 y 1,1 Vn y entre 47,5 y 50,2 Hz, o 5 segundos si el corte duró 3 segundos o menos. Al volver, la potencia sube 10 % por minuto como máximo (NT Netbilling, tabla 2 y «Operación del EG»; RGR N°01/2024, anexo N°4.1A).</p>
            <p class="note">Si el cable entre el cargador y el empalme es largo, la tensión sube en el cargador cuando inyecta. Con la protección RI centralizada en 1,1 Vn, la NT Netbilling permite ajustar la V&gt; del equipo hasta 1,15 Vn, y pide analizar el efecto en la instalación.</p>`);
        }

        out.push(`<h4>Trámite</h4>${lista([
          'La conexión sigue el proceso del reglamento de generación distribuida, DS N°57/2019 (17.1): Solicitud de Conexión, respuesta, instalación y declaración, notificación y conexión.',
          'La distribuidora evalúa la factibilidad con el capítulo 4 de la NT Netbilling y considera al vehículo como un sistema basado en inversores con almacenamiento (17.2). Para esos sistemas la inyección permitida (IEP) es la menor entre la de día y la de noche.',
          p.expeditivo.cumple ? 'Criterio: como el RIC N°15 manda evaluar con el capítulo 4 (17.2), la distribuidora puede calcular la CIP y la IEP aunque la potencia sea de proceso expeditivo. En ese caso responde en 10 días hábiles.' : 'Criterio: la NT Netbilling pide estudios de conexión (título 4-2) para la generación que no calza en sus cuatro categorías, y da como ejemplo la solar que inyecta desde baterías. La distribuidora puede pedirlos también para un V2G.',
          r.otra > 0 && 'Ya hay generación en el empalme: se presenta una solicitud nueva que declara lo existente más el almacenamiento, y la respuesta no puede bajar lo que ya tenías permitido (NT Netbilling, «Incorporación de Sistemas de Almacenamiento a un EG»).',
          'Criterio: el cargador se declara con el TE6 y la inyección con el TE4, porque el TE4 comunica la energización de los equipos del artículo 149 bis de la Ley General de Servicios Eléctricos (RGR N°01/2024, 6.1), y la Ley 21.505 incluyó ahí los sistemas de almacenamiento «que forman parte de un vehículo eléctrico». Con baterías lo declara un instalador clase A o B (RGR N°01/2024, 6.2).',
          'Si ya hay un tablero general para el cargador (RIC N°15), no se pone otro tablero general aguas arriba para la generación: se usan los esquemas de los anexos N°6 y N°7 (RGR N°01/2024, 5.8).',
        ])}`);
        out.push(`<h4>Pruebas al conectar (NT Netbilling, «Pruebas de puesta en servicio»)</h4>${lista(V.PUESTA_EN_SERVICIO)}`);
        out.push(`<p class="warn">⚠️ <b>Por confirmar con la SEC (OIRS):</b> el RIC N°15 y la RGR N°01/2024 no dicen cómo se combinan el TE6 y el TE4 en un cargador que inyecta. Pregúntalo antes de declarar.</p>
          <p class="note">La sección 17 trata solo de inyectar a la red de distribución. Si el vehículo respalda la casa cuando se corta la luz, revisa también la RGR N°06/2024: su alcance incluye los vehículos con almacenamiento «destinados al respaldo energético de instalaciones de consumo reguladas».</p>
          <p><a class="linkbtn" href="#/conexion-nb">🔆 Etapas, formularios y adjuntos de la conexión ›</a></p>
          <p><a class="linkbtn" href="#/ev-cargador">🚗 Circuito, protección y diferencial del cargador ›</a></p>
          <p><a class="linkbtn" href="#/ev-te6">📝 Alimentador y trámite TE6 ›</a></p>
          ${ref('RIC N°15 (2024), 16.4.10, sección 17 y 18.3.1. NT Netbilling (CNE, 2019), capítulos 4 y 5: se cita por título o tabla porque su texto no trae los números de artículo. RGR N°01/2024, 5.6, 5.8, 6.1, 6.2 y anexos 2.4, 4.1A y 4.1B. DS N°57/2019. Ley 21.505, art. 149 bis.')}`);
        return out.join('');
      },
    },
  ];
}
