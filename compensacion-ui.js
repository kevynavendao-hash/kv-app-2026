// Pantalla de compensación de reactivos con el recargo de la boleta por bajo factor de potencia.
// Mismo formato que CALCS de app.js.
import * as Q from './factor-potencia.js';
import { svgBanco } from './banco-esquema.js';
import { exportarSvgPng } from './exportar-svg.js';
import { PROTECCIONES } from './data.js';

// Datos del esquema del banco: kvar normalizado, escalones si es automático y su protección general (RIC N°07, 6.2)
function datosBanco(v) {
  const fp = v.modo === 'medicion' ? v.fp : Q.fpMedio({ kWh: v.kWh, kvarh: v.kvarh });
  const P = v.P > 0 ? v.P : v.modo !== 'medicion' && v.kWh > 0 && v.horas > 0 ? v.kWh / v.horas : null;
  if (!(fp > 0 && fp <= 1) || !P) return null;
  const V = v.V || 380;
  const c = Q.compensacion({ P, fp, fpObj: Number(v.fpObj) || 0.95, V });
  if (!c?.banco) return null;
  const k = Q.circuitoBanco({ kvar: c.banco, V, protecciones: PROTECCIONES });
  return { ...k, pasos: c.escalones?.pasos || null };
}

const pesos = (x) => `$${Math.round(x).toLocaleString('es-CL')}`;

export function calcsCompensacion({ fmt, ok, ref }) {
  return [
    {
      id: 'compensacion', icon: '🔋', titulo: 'Compensación de reactivos', sub: 'Recargo por bajo cos φ y banco de condensadores',
      fields: [
        { id: 'modo', label: 'Datos de partida', type: 'seg', options: [['boleta', 'Boleta: kWh y kvarh del mes'], ['medicion', 'Medición: kW y cos φ']], def: 'boleta' },
        { id: 'kWh', label: 'Energía activa del mes (kWh)', show: (v) => v.modo !== 'medicion' },
        { id: 'kvarh', label: 'Energía reactiva del mes (kvarh)', show: (v) => v.modo !== 'medicion', hint: 'Aparece en la boleta de clientes con medidor de reactiva (tarifas BT2, BT3, BT4, AT).' },
        { id: 'horas', label: 'Horas de funcionamiento en el mes', def: '200', show: (v) => v.modo !== 'medicion', hint: 'Para pasar de energía a potencia media: un turno de 8 h, 25 días = 200 h. Si conoces la demanda en kW, escríbela abajo.' },
        { id: 'P', label: 'Potencia activa (kW)', hint: 'La demanda que se quiere compensar. En modo boleta es opcional.' },
        { id: 'fp', label: 'Factor de potencia medido (cos φ)', show: (v) => v.modo === 'medicion' },
        { id: 'monto', label: 'Monto facturado del mes sin IVA ($), opcional', hint: 'El total neto de la boleta, que ya trae el recargo. Sirve para estimar cuánto se paga por el mal factor de potencia.' },
        { id: 'fpObj', label: 'Factor de potencia que se quiere lograr', type: 'select', options: [['0.93', '0,93 (mínimo sin recargo)'], ['0.95', '0,95 (con margen, lo habitual)'], ['0.97', '0,97']], def: '0.95' },
        { id: 'V', label: 'Tensión entre fases (V)', def: '380' },
      ],
      nota: 'Con el factor de potencia medio del mes calcula el recargo de la boleta y el banco de condensadores que lo elimina. La norma técnica de distribución pide entre 0,93 inductivo y 0,95 capacitivo en el empalme; bajo 0,93 la facturación se recarga en 1 % por cada 0,01 que falte. Las tarifas residenciales no pagan ese cargo.',
      ejemplo: { modo: 'boleta', kWh: '12000', kvarh: '9500', horas: '220', monto: '1850000', fpObj: '0.95', V: '380' },
      ejemploTxt: 'Taller con 12.000 kWh y 9.500 kvarh en el mes, 220 horas de trabajo y $1.850.000 facturados.',
      accion(a, { v, boton }) {
        if (a !== 'banco-png') return;
        const b = datosBanco(v);
        if (b) exportarSvgPng(svgBanco(b, { tinta: '#14202b', fondo: '#ffffff', escala: 1 }), 'banco-condensadores.png', 'Banco de condensadores', boton.closest('.actions')?.nextElementSibling);
      },
      calc(v) {
        const fp = v.modo === 'medicion' ? v.fp : Q.fpMedio({ kWh: v.kWh, kvarh: v.kvarh });
        const P = v.P > 0 ? v.P : v.modo !== 'medicion' && v.kWh > 0 && v.horas > 0 ? v.kWh / v.horas : null;
        if (!(fp > 0 && fp <= 1)) return null;
        const rec = Q.recargoFP(fp);
        const c = P ? Q.compensacion({ P, fp, fpObj: Number(v.fpObj) || 0.95, V: v.V || 380 }) : null;
        const b = datosBanco(v);
        const $rec = v.monto > 0 && rec > 0 ? (v.monto * rec) / (100 + rec) : null;
        return `<div class="big">cos φ ${fmt(fp, 3)} ${ok(rec === 0, 'Sin recargo', `Recargo ${fmt(rec, 2)} %`)}</div>
          <table class="kv">
          ${v.modo !== 'medicion' ? `<tr><td>cos φ medio = kWh / √(kWh² + kvarh²)</td><td>${fmt(fp, 3)}</td></tr>` : ''}
          <tr><td>Recargo en la boleta</td><td>${rec ? `${fmt(rec, 2)} % de la facturación` : 'No hay (0,93 o más)'}</td></tr>
          ${$rec ? `<tr><td>Recargo estimado del mes</td><td>${pesos($rec)} · ${pesos($rec * 12)} al año</td></tr>` : ''}
          ${P ? `<tr><td>Potencia activa usada</td><td>${fmt(P, 1)} kW${v.P > 0 ? '' : ' (kWh / horas)'}</td></tr>` : ''}
          ${c ? `<tr><td>Potencia reactiva actual</td><td>${fmt(c.Q, 1)} kvar</td></tr>
          <tr><td>Mínimo para llegar a 0,93</td><td>${fmt(c.Q93, 1)} kvar</td></tr>
          <tr><td>Para llegar a ${fmt(Number(v.fpObj), 2)}: Qc = P · (tan φ1 − tan φ2)</td><td>${fmt(c.Qc, 1)} kvar</td></tr>
          ${c.banco ? `<tr><td><b>Banco normalizado</b></td><td><b>${fmt(c.banco, 1)} kvar</b> → cos φ ${fmt(c.fpFinal, 3)}${c.capacitivo ? ' capacitivo' : ''}</td></tr>
          <tr><td>Corriente del banco a ${fmt(v.V || 380, 0)} V</td><td>${fmt(c.In, 1)} A</td></tr>
          <tr><td>Conductores, protección y desconexión ≥ 135 % de In</td><td>${fmt(c.I135, 1)} A</td></tr>
          <tr><td>Capacidad por fase (triángulo)</td><td>${fmt(c.Ctri, 0)} µF</td></tr>` : ''}` : ''}
          </table>
          ${c?.banco && !c.finalCumple && !c.escalones ? `<p class="warn-s">El banco normalizado más chico sobrecompensa: el cos φ quedaría en ${fmt(c.fpFinal, 3)} capacitivo y la norma técnica pide 0,95 o más (art. 3-10). Con esta carga no pongas más de ${fmt(c.Qmax, 1)} kvar: arma el banco con condensadores más chicos.</p>` : ''}
          ${!P ? '<p class="note">Escribe la potencia (o las horas de funcionamiento) para dimensionar el banco.</p>' : ''}
          ${c?.escalones ? `<h4>Banco automático sugerido</h4><p>${c.escalones.pasos.length} escalones: ${c.escalones.pasos.map((x) => fmt(x, 1)).join(' + ')} = ${fmt(c.escalones.total, 1)} kvar, con regulador de factor de potencia.</p>` : ''}
          ${b ? `<h4>Esquema del banco</h4>
          <table class="kv"><tr><td>Protección y desconexión del banco (Q0)</td><td>3×${b.prot ?? '…'} A curva D, de ${fmt(b.I135, 1)} A o más</td></tr></table>
          <div class="unifilar-wrap">${svgBanco(b)}</div>
          <div class="actions"><button type="button" class="ghost" data-accion="banco-png">🖼️ Guardar como imagen</button></div><p class="note" id="banco-msg"></p>
          <p class="note">La sección del cable depende del método de instalación: elige la que soporte la protección Q0 en <a href="#/conductor">Conductor</a>. Para dibujarlo en el tablero, escribe los kvar en <a href="#/instalacion">Nueva instalación</a> o marca el banco en la <a href="#/memoria">Memoria de cálculo</a>.</p>` : ''}
          <ul><li><b>Fijo o automático:</b> un banco fijo sirve si la carga es pareja todo el día o para compensar un motor o el vacío de un transformador. Si la carga cambia, usa uno automático por escalones: un banco fijo grande con poca carga sobrecompensa (cos φ capacitivo) y sube la tensión. La norma técnica también limita ese lado: 0,95 capacitivo o más (art. 3-10).</li>
          <li><b>Con armónicas</b> (variadores, LED, computadores, UPS) usa condensadores con reactancia de desintonía (por ejemplo 7 %) para no entrar en resonancia. Revisa <a href="#/armonicos">Armónicos y neutro</a>.</li>
          <li>Cada banco lleva protección de sobrecorriente en cada fase y desconexión de todas las fases a la vez (6.2.5 y 6.2.6), resistencias de descarga (75 V en 3 minutos o 50 V en 5, 6.2.2) y carcasa a tierra (6.1.3).</li>
          <li><b>Resistencias de inserción:</b> el RIC pide que todos los condensadores se conecten a través de ellas (6.1.4); limitan el golpe de corriente al conectar. Criterio: las traen incorporadas los contactores para condensadores (categoría AC-6b). Un banco fijo conectado directo a su automático no las tiene.</li>
          <li>El recargo es sobre lo facturado del mes y lo calcula la distribuidora con los kWh y kvarh del medidor: confirma en tu boleta. Antes de cobrarlo debe avisarte con la boleta, y puede cobrar desde el mes siguiente. Los clientes residenciales quedan fuera (art. 3-11).</li></ul>
          ${ref(`RIC N°07, capítulo 6 (6.1.3, 6.1.4, 6.2.2, 6.2.4 a 6.2.6): condensadores. ${Q.REF_FP}: límites y aviso. Recargo: decreto de precio de nudo vigente, punto 5.2 (DS 4T/2026).`)}`;
      },
    },
  ];
}
