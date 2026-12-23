// Calculadora de sistemas de CCTV: cuánto disco necesita el grabador, cuántos discos y para cuántos días
// alcanzan, ancho de banda, presupuesto PoE del switch y UPS de respaldo. Mismo formato que CALCS de app.js.
import * as V from './cctv.js';
import { caja } from './que-hacer.js';

const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;

export function calcsCctv({ fmt, ok, ref }) {
  const gb = (x) => (x >= 1000 ? `${fmt(x / 1000, 2)} TB` : `${fmt(x, x < 10 ? 1 : 0)} GB`);
  return [{
    id: 'cctv', icon: '📹', titulo: 'Sistemas CCTV', sub: 'Disco, días de grabación, PoE y UPS',
    esquemas: ['cctv-poe'],
    nota: 'Cuánto almacenamiento necesita el grabador (NVR o DVR) según las cámaras, su resolución y los días que quieres guardar, o para cuántos días alcanzan los discos que ya tienes. Opcional: consumo PoE del switch y UPS para que siga grabando con corte de luz.',
    fields: [
      { id: 'n', label: 'Cantidad de cámaras', def: '8' },
      { id: 'res', label: 'Resolución', type: 'select', options: V.RESOLUCIONES.map((r) => [r.id, r.nombre]), def: '4' },
      { id: 'codec', label: 'Compresión', type: 'seg', options: [['h264', 'H.264'], ['h265', 'H.265'], ['smart', 'H.265+']], def: 'h265' },
      { id: 'fps', label: 'Cuadros por segundo', def: '15', hint: 'Para vigilancia bastan 10 a 15. 25 o 30 solo donde importa el detalle del movimiento (cajas, patentes).' },
      { id: 'escena', label: 'Movimiento en la imagen', type: 'select', options: Object.entries(V.ESCENAS).map(([k, x]) => [k, x.nombre]), def: 'media' },
      { id: 'kbps', label: 'Bitrate de cada cámara (kbps), opcional', hint: 'Si lo sabes (menú de video de la cámara o del grabador), escríbelo: es más exacto que la estimación.' },
      { id: 'modo', label: 'Grabación', type: 'seg', options: [['continua', 'Continua'], ['movimiento', 'Por movimiento']], def: 'continua' },
      { id: 'actividad', label: 'Tiempo con movimiento (%)', def: '30', hint: 'Oficina o casa 10 a 30 %. Comercio o acceso con tránsito 40 a 70 %.', show: (v) => v.modo === 'movimiento' },
      { id: 'horas', label: 'Horas de grabación al día', def: '24' },
      { id: 'dias', label: 'Días que debe guardar', def: '30' },
      { id: 'discoTB', label: 'Tamaño de cada disco', type: 'select', options: V.DISCOS_TB.map((t) => [String(t), `${t} TB`]), def: '4' },
      { id: 'discos', label: 'Discos que ya tienes, opcional', hint: 'Para saber cuántos días alcanzan.' },
      { id: 'extra', label: 'Calcular también PoE y UPS', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no' },
      { id: 'wCam', label: 'Consumo de cada cámara (W)', def: '6', hint: 'Bala o domo 4 a 8 W; con IR y audio hasta 12 W; PTZ 20 a 60 W. Está en la ficha de la cámara.', show: (v) => v.extra === 'si' },
      { id: 'wNvr', label: 'Consumo del grabador (W), opcional', hint: 'Vacío: 15 W más 6 W por disco.', show: (v) => v.extra === 'si' },
      { id: 'autonomiaMin', label: 'Autonomía con corte de luz (min)', def: '30', show: (v) => v.extra === 'si' },
    ],
    ejemplo: { n: '8', res: '4', codec: 'h265', fps: '15', escena: 'media', modo: 'continua', horas: '24', dias: '30', discoTB: '4', extra: 'si', wCam: '6', autonomiaMin: '30' },
    ejemploTxt: 'Local comercial con 8 cámaras de 4 MP en H.265 grabando todo el día, 30 días de respaldo y UPS de media hora.',
    calc(v) {
      if (!v.n || !v.dias) return null;
      const r = V.cctv({ ...v, res: String(v.res ?? '2'), discoTB: Number(v.discoTB) || 4, actividad: v.modo === 'movimiento' ? v.actividad ?? 30 : 100, wCam: v.wCam ?? 6, wNvr: v.wNvr ?? undefined, autonomiaMin: v.autonomiaMin ?? 30 });
      const out = [`<div class="big">${fmt(r.necesarioTB, 2)} TB</div><p class="formula">Disco para ${fmt(v.dias)} días: ${r.discos} disco${r.discos > 1 ? 's' : ''} de ${r.tb} TB.</p>`];
      out.push(`<table class="kv">
        ${fila(`Bitrate por cámara${v.kbps ? '' : ' (estimado)'}`, `${fmt(r.kbps, 0)} kbps`)}
        ${fila('Por cámara al día', gb(r.gbDiaCam))}
        ${fila(`Todas las cámaras al día (${r.n})`, gb(r.gbDia))}
        ${fila(`Total para ${fmt(v.dias)} días`, `${fmt(r.necesarioTB, 2)} TB`)}
        ${fila(`Discos de ${r.tb} TB necesarios`, `<b>${r.discos}</b>`)}
        ${r.diasCon != null ? fila(`Con ${fmt(v.discos)} disco${v.discos > 1 ? 's' : ''} que tienes alcanzan`, `<b>${fmt(r.diasCon, 0)} días</b> ${ok(r.diasCon >= v.dias)}`) : ''}
        ${fila('Ancho de banda total que entra al grabador', `${fmt(r.mbps, 1)} Mbps`)}
        ${fila('Enlace del switch al grabador', r.uplink === 1000 ? 'Gigabit (1000 Mbps)' : '100 Mbps alcanza (mejor Gigabit)')}
      </table>`);
      out.push('<p class="note">Revisa que el grabador tenga bahías para esos discos y que su ancho de banda de entrada (en la ficha, «incoming bandwidth») sea mayor que el total. Se deja un 10 % del disco libre y se considera el espacio que pierde el formato.</p>');
      if (v.extra === 'si') {
        out.push(`<h4>PoE y respaldo</h4><table class="kv">
          ${fila('Consumo PoE de las cámaras', `${fmt(r.wPoe, 0)} W`)}
          ${fila('Presupuesto PoE mínimo del switch (+20 %)', `<b>${fmt(r.presupuesto, 0)} W</b>`)}
          ${fila('Estándar por puerto', `${r.poe.nombre}: hasta ${fmt(r.poe.util, 1)} W en la cámara ${ok(r.puertoOk)}`)}
          ${fila('Grabador', `${fmt(r.wNvr, 0)} W`)}
          ${fila('Consumo total del sistema', `${fmt(r.wTotal, 0)} W · ${fmt(r.I, 2)} A en 220 V`)}
          ${fila(`UPS para ${fmt(r.autonomia)} min`, `<b>${r.vaUps} VA</b> o más`)}
          ${fila('Energía en baterías', `${fmt(r.wh, 0)} Wh ≈ ${r.bat7} batería${r.bat7 > 1 ? 's' : ''} de 12 V 7 Ah`)}
        </table>
        <p class="note">Las UPS chicas traen 1 o 2 baterías de 12 V 7 Ah y dan pocos minutos con carga plena: para ${fmt(r.autonomia)} min busca una de autonomía extendida o con baterías externas. Revisa en su tabla de autonomía los minutos que da con ${fmt(r.wTotal, 0)} W. El cable UTP de cada cámara PoE puede tener hasta 100 m.</p>`);
        if (!r.puertoOk) out.push(caja({ que: `cada cámara pide ${fmt(r.wCam, 1)} W y un puerto ${r.poe.nombre} entrega hasta ${fmt(r.poe.util, 1)} W.`, pasos: ['Usa un switch con puertos PoE+ (802.3at) o PoE++ (802.3bt) para esas cámaras.', 'O alimenta las PTZ con su propia fuente o inyector.'] }));
      }
      out.push(`<p class="formula">GB al día = kbps × 1000 / 8 × 3600 × horas × % de actividad / 10⁹, por cámara.</p>
        <p class="note">Alimenta el grabador, el switch PoE y la UPS desde un circuito del tablero con su protección y diferencial, y conecta todo a tierra. En el exterior, los artefactos y sus conexiones llevan IPX4 como mínimo (RIC N°11, 5.6.3 a 5.6.5); en viviendas, IP44 bajo alero e IP54 expuestos a la lluvia (RIC N°10, 5.2.4). Criterio: cámaras IP65 o más, por el polvo y la lluvia con viento.</p>
        ${ref('Estimación con bitrates típicos de catálogo. Puertos PoE según IEEE 802.3af, 802.3at y 802.3bt. Grado IP: RIC N°11, 5.6 (instalaciones a la intemperie), RIC N°10, 5.2.4 (viviendas) y RIC N°04, anexo 4.1.')}`);
      return out.join('');
    },
  }];
}
