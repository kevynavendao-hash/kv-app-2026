// Pantallas de calidad de energía: compensación de reactivos con el recargo de la boleta y neutro con armónicas.
// Mismo formato que CALCS de app.js.
import * as Q from './calidad.js';
import { TIPOS_CABLE, METODOS, AMPACIDAD } from './data.js';
import { SECCIONES_MM2 } from './calc.js';

const pesos = (x) => `$${Math.round(x).toLocaleString('es-CL')}`;

export function calcsCalidad({ fmt, ok, ref }) {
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
      nota: 'Con el factor de potencia medio del mes calcula el recargo de la boleta y el banco de condensadores que lo elimina. En Chile, bajo 0,93 la facturación se recarga en 1 % por cada 0,01 que falte.',
      ejemplo: { modo: 'boleta', kWh: '12000', kvarh: '9500', horas: '220', monto: '1850000', fpObj: '0.95', V: '380' },
      ejemploTxt: 'Taller con 12.000 kWh y 9.500 kvarh en el mes, 220 horas de trabajo y $1.850.000 facturados.',
      calc(v) {
        const fp = v.modo === 'medicion' ? v.fp : Q.fpMedio({ kWh: v.kWh, kvarh: v.kvarh });
        const P = v.P > 0 ? v.P : v.modo !== 'medicion' && v.kWh > 0 && v.horas > 0 ? v.kWh / v.horas : null;
        if (!(fp > 0 && fp <= 1)) return null;
        const rec = Q.recargoFP(fp);
        const c = P ? Q.compensacion({ P, fp, fpObj: Number(v.fpObj) || 0.95, V: v.V || 380 }) : null;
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
          ${c.banco ? `<tr><td><b>Banco normalizado</b></td><td><b>${fmt(c.banco, 1)} kvar</b> → cos φ ${fmt(c.fpFinal, 3)}</td></tr>
          <tr><td>Corriente del banco a ${fmt(v.V || 380, 0)} V</td><td>${fmt(c.In, 1)} A</td></tr>
          <tr><td>Conductores, protección y desconexión ≥ 135 % de In</td><td>${fmt(c.I135, 1)} A</td></tr>
          <tr><td>Capacidad por fase (triángulo)</td><td>${fmt(c.Ctri, 0)} µF</td></tr>` : ''}` : ''}
          </table>
          ${!P ? '<p class="note">Escribe la potencia (o las horas de funcionamiento) para dimensionar el banco.</p>' : ''}
          ${c?.escalones ? `<h4>Banco automático sugerido</h4><p>${c.escalones.pasos.length} escalones: ${c.escalones.pasos.map((x) => fmt(x, 1)).join(' + ')} = ${fmt(c.escalones.total, 1)} kvar, con regulador de factor de potencia.</p>` : ''}
          <ul><li><b>Fijo o automático:</b> un banco fijo sirve si la carga es pareja todo el día o para compensar un motor o el vacío de un transformador. Si la carga cambia, usa uno automático por escalones: un banco fijo grande con poca carga sobrecompensa (cos φ capacitivo) y sube la tensión.</li>
          <li><b>Con armónicas</b> (variadores, LED, computadores, UPS) usa condensadores con reactancia de desintonía (por ejemplo 7 %) para no entrar en resonancia. Revisa <a href="#/armonicos">Armónicos y neutro</a>.</li>
          <li>Cada banco lleva protección de sobrecorriente y desconexión omnipolar, resistencias de descarga (75 V en 3 minutos o 50 V en 5) y carcasa a tierra.</li>
          <li>El recargo es sobre lo facturado del mes y lo calcula la distribuidora con los kWh y kvarh del medidor: confirma en tu boleta.</li></ul>
          ${ref('RIC N°07, capítulo 6 (6.1.4, 6.2.2, 6.2.4 a 6.2.6): condensadores. Recargo por factor de potencia bajo 0,93 según los decretos tarifarios de distribución (SEC, oficio circular 13190).')}`;
      },
    },
    {
      id: 'armonicos', icon: '〰️', titulo: 'Armónicos y neutro', sub: 'Sección del neutro con cargas no lineales · RIC N°03 y N°04',
      fields: [
        { id: 'I', label: 'Corriente eficaz en la fase (A)', hint: 'La que marca una pinza de verdadero valor eficaz (TRMS).' },
        { id: 'h3', label: 'Tercera armónica (% de la fundamental)', def: '30', hint: 'De un analizador de redes. Valores típicos: LED y computadores 50 a 80 %, oficinas 25 a 40 %, variadores trifásicos 0 a 5 %.' },
        { id: 'filtros', label: 'Filtros de armónicas', type: 'select', options: [['sin', 'Sin filtros'], ['concentrado', 'Filtro concentrado (en el tablero)'], ['distribuido', 'Filtros en cada carga o distribuidos']], def: 'sin' },
        { id: 'tipo', label: 'Tipo de cable', type: 'select', options: Object.entries(TIPOS_CABLE).map(([k, x]) => [k, typeof x === 'string' ? x : x.nombre ?? k]), def: '90' },
        { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(AMPACIDAD[v.tipo || 90]).map((k) => [k, METODOS[k]]), def: 'B1' },
        { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
        { id: 'Sfase', label: 'Sección de la fase que ya tienes (mm²), opcional', type: 'select', options: [['', 'Que la calcule la app'], ...SECCIONES_MM2.map((s) => [String(s), `${fmt(s)} mm²`])], def: '' },
      ],
      nota: 'Las cargas no lineales (LED, computadores, fuentes, UPS, variadores) generan armónicas. Las múltiplos de 3 no se anulan en el neutro: se suman, y el neutro puede llevar más corriente que las fases y calentarse sin que ninguna protección lo vea.',
      ejemplo: { I: '40', h3: '40', filtros: 'sin', tipo: '90', metodo: 'B1', temp: '30', Sfase: '' },
      ejemploTxt: 'Alimentador trifásico de oficinas con 40 A por fase y 40 % de tercera armónica, sin filtros.',
      calc(v) {
        const r = Q.neutroArmonicos({ I: v.I, h3: v.h3, filtros: v.filtros, tipo: v.tipo, metodo: v.metodo, temp: v.temp ?? 30, Sfase: v.Sfase });
        if (!r) return null;
        return `<div class="big">Neutro ${r.SN ? `${fmt(r.SN)} mm²` : '–'}${r.SF ? ` · fase ${fmt(r.SF)} mm²` : ''}</div>
          <table class="kv">
          <tr><td>Fundamental I1 = I / √(1 + h3²)</td><td>${fmt(r.I1, 1)} A</td></tr>
          <tr><td>Tercera armónica por fase I3</td><td>${fmt(r.I3, 1)} A</td></tr>
          <tr><td>Corriente en el neutro IN ≈ 3 · I3</td><td>${fmt(r.IN, 1)} A ${r.neutroMayor ? '<span class="badge bad">Mayor que la fase</span>' : ''}</td></tr>
          <tr><td>IEC 60364-5-52 anexo E</td><td>se elige por la ${r.iec.por} con factor ${fmt(r.iec.f, 2)} → ${fmt(r.Ibase, 1)} A</td></tr>
          <tr><td>Sección de fase${v.Sfase ? ' (la tuya)' : ''}</td><td>${r.SF ? `${fmt(r.SF)} mm²` : 'Fuera de la tabla'}${v.Sfase && r.SFcalc && r.SFcalc > r.SF ? ` <span class="badge bad">Se necesitan ${fmt(r.SFcalc)} mm²</span>` : ''}</td></tr>
          <tr><td>Mínimo del RIC para el neutro</td><td>${r.minRIC ? `${fmt(r.minRIC)} mm²` : '–'} (${v.filtros === 'distribuido' ? 'igual a la fase' : '50 % mayor que la fase'})</td></tr>
          <tr><td>Sección que lleva IN</td><td>${r.SN_IN ? `${fmt(r.SN_IN)} mm²` : '–'}</td></tr>
          </table>
          <ul><li>${v.filtros === 'sin' ? 'Sin filtros, el RIC N°04 (5.3) pide el neutro al menos 50 % mayor que la fase en circuitos trifásicos con cargas no lineales.' : v.filtros === 'concentrado' ? 'Con filtro concentrado, el neutro debe soportar la corriente armónica y ser al menos 50 % mayor que la fase (RIC N°03, 6.4.3 a).' : 'Con filtros en cada carga, el neutro debe soportar la corriente armónica y ser al menos igual a la fase (RIC N°03, 6.4.3 b).'}</li>
          <li>Nunca uses un neutro menor que la fase en circuitos con cargas no lineales, aunque el cálculo lo permita.</li>
          <li>Mide con un analizador: la pinza normal (no TRMS) marca de menos con corrientes deformadas.</li>
          <li>Con mucha armónica, el transformador también se calienta más (factor K) y los condensadores pueden entrar en resonancia: usa bancos con reactancia de desintonía.</li></ul>
          <p class="formula">I = √(I1² + I3²) · IN = 3 · I3 (sistema equilibrado, solo armónicas múltiplos de 3)</p>
          ${ref('RIC N°03, 6.4 (neutro de alimentadores) y RIC N°04, 5.3 (neutro con cargas no lineales). Factores de IEC 60364-5-52, anexo E. Capacidad de corriente de la tabla 4.4 del RIC N°04 con 3 conductores cargados.')}`;
      },
    },
  ];
}
