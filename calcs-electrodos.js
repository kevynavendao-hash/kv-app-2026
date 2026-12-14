// Calculadora "Electrodos de tierra": barras en paralelo, conductores en L, estrella, cruz y anillo, en suelo
// uniforme o con las capas del SEV. Mismo formato que CALCS de app.js.
import * as E from './electrodos.js';
import * as D from './data.js';
import { caja } from './que-hacer.js';
import { diagramaElectrodo } from './diagramas.js';

const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;

// Vista superior simple del electrodo, a escala
function svgPlanta(r, d) {
  const W = 320; const H = 200; const m = 26;
  let pts = []; let lineas = [];
  if (r.tipo === 'barras') {
    pts = r.pos;
    if (d.forma === 'linea') lineas = [[pts[0], pts.at(-1)]];
    if (d.forma === 'circulo' || d.forma === 'rectangulo') lineas = pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
    if (d.forma === 'rectangulo') lineas = [[[0, 0], [d.A, 0]], [[d.A, 0], [d.A, d.B]], [[d.A, d.B], [0, d.B]], [[0, d.B], [0, 0]]];
  } else {
    const L = d.Lb;
    const brazos = { recto: [[[-L / 2, 0], [L / 2, 0]]], L: [[[0, 0], [L, 0]], [[0, 0], [0, L]]], estrella3: [0, 120, 240].map((g) => [[0, 0], [L * Math.cos((g * Math.PI) / 180), L * Math.sin((g * Math.PI) / 180)]]), cruz: [0, 90, 180, 270].map((g) => [[0, 0], [L * Math.cos((g * Math.PI) / 180), L * Math.sin((g * Math.PI) / 180)]]) }[d.forma];
    if (d.forma === 'anillo') lineas = Array.from({ length: 48 }, (_, i) => [[(L / 2) * Math.cos((i * Math.PI) / 24), (L / 2) * Math.sin((i * Math.PI) / 24)], [(L / 2) * Math.cos(((i + 1) * Math.PI) / 24), (L / 2) * Math.sin(((i + 1) * Math.PI) / 24)]]);
    else lineas = brazos;
  }
  const todos = [...pts, ...lineas.flat()];
  if (!todos.length) return '';
  const xs = todos.map((p) => p[0]); const ys = todos.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const esc = Math.min((W - 2 * m) / Math.max(x1 - x0, 1e-6), (H - 2 * m) / Math.max(y1 - y0, 1e-6), 60);
  const cx = (W - (x1 - x0) * esc) / 2; const cy = (H - (y1 - y0) * esc) / 2;
  const X = (p) => cx + (p[0] - x0) * esc; const Y = (p) => H - (cy + (p[1] - y0) * esc);
  const cota = Math.max(x1 - x0, y1 - y0);
  return `<svg viewBox="0 0 ${W} ${H}" class="diag" role="img" aria-label="Vista superior del electrodo" style="max-width:420px;background:#f4efe6;border-radius:10px">
    ${lineas.map(([a, b]) => `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="#b5651d" stroke-width="3" stroke-linecap="round"/>`).join('')}
    ${pts.map((p) => `<circle cx="${X(p)}" cy="${Y(p)}" r="6" fill="#2e9d3a" stroke="#14202b" stroke-width="1.2"/>`).join('')}
    <text x="8" y="${H - 8}" font-size="11" fill="#5b6875">Vista superior · ${cota > 0 ? `${cota.toLocaleString('es-CL', { maximumFractionDigits: 1 })} m de lado a lado` : 'una barra'}</text></svg>`;
}

export function calcsElectrodos({ fmt, ok, ref }) {
  const barras = (v) => E.esBarras(v.forma);
  return [{
    id: 'electrodos', icon: '🔩', titulo: 'Electrodos de tierra', sub: 'Barras en paralelo, L, cruz y anillo · RIC N°06',
    nota: 'Resistencia de electrodos que no son una malla: varias barras unidas (en línea, en anillo o alrededor de un recinto) o un conductor desnudo enterrado en L, estrella, cruz o anillo. Sirve con suelo uniforme o con las capas que entrega el SEV.',
    fields: [
      { id: 'forma', label: 'Electrodo', type: 'select', options: E.FORMAS, def: 'linea' },
      { id: 'suelo', label: 'Terreno', type: 'seg', options: [['uniforme', 'Una resistividad'], ['capas', 'Capas del SEV']], def: 'uniforme' },
      { id: 'rho', label: 'Resistividad del terreno ρ (Ω·m)', type: 'combo', options: D.RESISTIVIDAD_MEDIA.map((x) => [String(x.rho), `${x.rho} · ${x.nombre}`]), show: (v) => v.suelo !== 'capas' },
      { id: 'capas', label: 'Capas: ρ (Ω·m) y espesor (m) de cada una', type: 'text', placeholder: '300 2; 60 10; 1200', hint: 'Separa las capas con punto y coma; la última va sin espesor. En <a href="#/sev">SEV</a> el botón «Usar en Electrodos de tierra» las trae solas.', show: (v) => v.suelo === 'capas' },
      { id: 'n', label: 'Cantidad de barras', def: '3', show: (v) => barras(v) && v.forma !== 'barra' },
      { id: 'L', label: 'Largo de cada barra (m)', def: '3', show: barras },
      { id: 'dBarra', label: 'Diámetro de la barra (mm)', def: '16', hint: 'Copperweld de 5/8" = 16 mm; de 3/4" = 19 mm.', show: barras },
      { id: 's', label: 'Separación entre barras (m)', def: '6', hint: 'Como mínimo el doble del largo de cada barra (RIC N°06, 8.3.2).', show: (v) => v.forma === 'linea' || v.forma === 'circulo' },
      { id: 'A', label: 'Largo del rectángulo (m)', def: '10', show: (v) => v.forma === 'rectangulo' },
      { id: 'B', label: 'Ancho del rectángulo (m)', def: '6', show: (v) => v.forma === 'rectangulo' },
      { id: 'Lb', label: 'Largo (m)', def: '10', hint: 'Recto: largo total. L, estrella y cruz: largo de cada brazo. Anillo: diámetro.', show: (v) => !barras(v) },
      { id: 'dCond', label: 'Diámetro del conductor (mm)', def: '8', hint: 'Cobre desnudo 33,6 mm² ≈ 7,4 mm; 53,5 mm² ≈ 9,4 mm.', show: (v) => !barras(v) },
      { id: 'h', label: 'Profundidad de entierro (m)', def: '0,6', hint: 'Del conductor horizontal, o de la cabeza de las barras.' },
      { id: 'Robj', label: 'Resistencia que necesitas (Ω), opcional', hint: 'Ej. 20 Ω para tierra de servicio, o 50 V / I0 para tierra de protección.' },
    ],
    ejemplo: { forma: 'linea', suelo: 'capas', capas: '300 2; 60 10; 1200', n: '3', L: '3', dBarra: '16', s: '6', h: '0,6', Robj: '20' },
    ejemploTxt: 'Tres barras Copperweld de 3 m en línea, separadas 6 m, en el terreno de 3 capas del ejemplo del SEV.',
    calc(v) {
      const capas = v.suelo === 'capas' ? E.leerCapas(v.capas) : null;
      if (v.suelo === 'capas' && !capas) return '<p class="placeholder">Escribe las capas: resistividad y espesor de cada una, por ejemplo «300 2; 60 10; 1200».</p>';
      if (!capas && !v.rho) return null;
      const b = barras(v);
      if (b && !v.L) return null;
      if (!b && !v.Lb) return null;
      if ((v.forma === 'linea' || v.forma === 'circulo') && !v.s) return null;
      if (v.forma === 'rectangulo' && !(v.A && v.B)) return null;
      const d = { forma: v.forma, rho: v.rho, capas, n: v.n, L: v.L, dBarra: v.dBarra || 16, s: v.s, A: v.A, B: v.B, Lb: v.Lb, dCond: v.dCond || 8, h: v.h ?? 0.6 };
      const r = E.electrodo(d);
      const out = [`<div class="big">${fmt(r.R, 1)} Ω</div>`, svgPlanta(r, d)];
      const filas = [];
      if (capas) filas.push(fila(`ρ aparente (${r.metodoRho})`, `${fmt(r.rho, 1)} Ω·m`));
      if (r.tipo === 'barras') {
        if (r.n > 1) {
          filas.push(fila('Una barra sola', `${fmt(r.R1, 1)} Ω`));
          filas.push(fila(`${r.n} barras unidas`, `<b>${fmt(r.R, 1)} Ω</b>`));
          filas.push(fila('Rendimiento del grupo (R1 / n · R)', `${fmt(r.eficiencia * 100, 0)} %`));
          filas.push(fila('Separación mínima (RIC N°06, 8.3.2: 2 × largo)', `${fmt(r.sMin, 2)} m ${ok(r.sMin >= 2 * v.L - 1e-9, 'Cumple', 'Muy juntas')}`));
          filas.push(fila('Conductor de unión (aprox.)', `${fmt(r.largoCond, 1)} m`));
        }
        if (r.rhoInfo) filas.push(fila('Capas que atraviesa la barra', r.rhoInfo.tramos.map((t) => `${fmt(t.l, 2)} m en ${fmt(t.rho)} Ω·m`).join(' · ')));
      } else filas.push(fila('Conductor enterrado', `${fmt(r.largoCond, 1)} m`));
      if (v.Robj) filas.push(fila(`Objetivo ≤ ${fmt(v.Robj)} Ω`, ok(r.R <= v.Robj)));
      filas.push(fila('Tierra de servicio ≤ 20 Ω', ok(r.R <= 20)));
      out.push(`<table class="kv">${filas.join('')}</table>`);
      out.push(diagramaElectrodo({ forma: v.forma, n: r.n ?? 1, L: v.L, s: r.sMin ?? v.s, h: d.h }));
      if (v.Robj && r.R > v.Robj) {
        const mas = E.barrasParaLlegar(d, v.Robj);
        const pasos = [];
        if (mas) pasos.push(`Con <b>${mas.n} barras</b> en la misma forma y separación llegas a ${fmt(mas.R, 1)} Ω.`);
        if (r.tipo === 'barras' && r.n > 1 && r.sMin < 2 * v.L) pasos.push(`Sepáralas más: el RIC pide al menos ${fmt(2 * v.L, 1)} m (dos veces su largo, RIC N°06, 8.3.2), y así cada barra rinde más.`);
        if (r.tipo === 'barras') pasos.push('Usa barras más largas o barras acoplables para llegar a una capa de menor resistividad.');
        else pasos.push('Alarga el conductor, pasa a una cruz o un anillo, o agrega barras en los extremos de los brazos.');
        pasos.push('Si no se logra, calcula una malla en <a href="#/paso-contacto">Tensiones de paso y contacto</a> o en la memoria de cálculo, o mejora el terreno con aditivos certificados.');
        out.push(caja({ que: `el electrodo da ${fmt(r.R, 1)} Ω y necesitas ${fmt(v.Robj)} Ω o menos.`, pasos, ref: 'RIC N°06, 6.1, 6.2 y 7.3.' }));
      }
      out.push(`<p class="formula">${r.tipo === 'barras' ? 'Una barra: R1 = ρ / (2πL) · (ln(4L/a) − 1). Varias: resistencias mutuas de Dwight con todas las barras al mismo potencial.' : 'Fórmulas de Dwight para conductores enterrados (s = 2 × profundidad).'}</p>
        <p class="note">Es una estimación para elegir el electrodo. El valor real se mide al poner en servicio con el método de caída de potencial (62 %). ${capas ? 'En suelo de capas la resistividad aparente es una aproximación: compárala con la medición.' : ''}</p>
        ${ref('IEEE Std 142 (fórmulas de Dwight). RIC N°06: tabla 6.4 y puntos 6.1, 6.2, 7.3, 8.14 y 9.2.')}`);
      return out.join('');
    },
  }];
}
