// Calculadora de bandejas portaconductores, escalerillas y canastillos (RIC N°04). Mismo formato que CALCS de app.js.
import * as BJ from './bandejas.js';
import { caja } from './que-hacer.js';

const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;

// Corte de la canalización con los cables dibujados (bandeja: rectángulo; escalerilla: base abierta)
function svgCorte(r, { ancho, alto, cables }) {
  const W = 320;
  const anchoMm = ancho || (r.tipo === 'bandeja' ? r.sugerida?.ancho : r.capas === 2 ? r.sugerida2 : r.sugerida1) || r.sumaD || 100;
  const altoMm = r.tipo === 'bandeja' ? (alto || r.sugerida?.alto || 100) : Math.max(60, r.dMax * 2.4);
  const k = (W - 40) / anchoMm;
  const H = altoMm * k + 40;
  const x0 = 20; const yb = H - 16;
  const ds = cables.flatMap((c) => Array.from({ length: c.n }, () => c.D)).sort((a, b) => b - a);
  const circ = [];
  if (r.tipo === 'bandeja') {
    // Acomoda los cables en filas desde abajo (vista ilustrativa)
    let x = 0; let y = 0; let filaH = 0;
    for (const d of ds) {
      if (x + d > anchoMm) { x = 0; y += filaH; filaH = 0; }
      circ.push([x + d / 2, y + d / 2, d]); x += d; filaH = Math.max(filaH, d);
    }
  } else {
    let x = 0; let capa = 0; let yCapa = 0; let alto1 = 0;
    for (const d of ds) {
      if (x + d > anchoMm) { x = 0; capa += 1; yCapa += alto1; alto1 = 0; }
      circ.push([x + d / 2, yCapa + d / 2, d, capa]); x += d; alto1 = Math.max(alto1, d);
    }
  }
  const caja = r.tipo === 'bandeja'
    ? `<path d="M${x0} ${yb - altoMm * k} V${yb} H${x0 + anchoMm * k} V${yb - altoMm * k}" fill="none" stroke="#5b6875" stroke-width="3"/>`
    : `<path d="M${x0 - 6} ${yb - 30} V${yb} H${x0 + anchoMm * k + 6} V${yb - 30}" fill="none" stroke="#5b6875" stroke-width="3"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="diag" role="img" aria-label="Corte de la canalización" style="max-width:420px;background:#fff;border:1px solid var(--line);border-radius:10px">
    ${caja}${circ.map(([cx, cy, d, capa]) => `<circle cx="${x0 + cx * k}" cy="${yb - cy * k}" r="${Math.max(1, (d / 2) * k - 0.4)}" fill="${capa >= 2 ? '#ffa8a8' : '#74c0fc'}" stroke="#1f5fbf" stroke-width="1"/>`).join('')}
    <text x="${x0}" y="14" font-size="11" fill="#5b6875">${r.tipo === 'bandeja' ? `Bandeja ${anchoMm} × ${altoMm} mm` : `${r.tipo === 'escalerilla' ? 'Escalerilla' : 'Canastillo'} de ${anchoMm} mm`} · corte ilustrativo</text></svg>`;
}

export function calcsBandejas({ fmt, ok, ref }) {
  return [{
    id: 'bandeja', icon: '🗄️', titulo: 'Bandejas y escalerillas', sub: 'RIC N°04 · 7.10, 7.11 y 7.12',
    nota: 'Tamaño de la bandeja portaconductores, escalerilla o canastillo para un grupo de cables: ocupación de la sección (bandeja, hasta 40 %) o ancho en una o dos capas (escalerilla y canastillo), con el peso aproximado para elegir los soportes.',
    fields: [
      { id: 'tipo', label: 'Canalización', type: 'seg', options: [['bandeja', 'Bandeja'], ['escalerilla', 'Escalerilla'], ['canastillo', 'Canastillo']], def: 'bandeja' },
      { id: 'familia', label: 'Diámetro de los cables', type: 'select', options: [['fuerza', 'RV-K / RZ1-K (tabla 4.19)'], ['dom', 'H07V / H07Z1 (tabla 4.17)']], def: 'fuerza' },
      { id: 'cables', label: 'Cables', type: 'text', placeholder: '3x50; 1x25; 4x10; 2 Ø24', hint: 'Cantidad x sección en mm² (unipolares, toma el diámetro de la tabla), o cantidad Ø diámetro en mm para multiconductores. Separa con punto y coma.' },
      { id: 'ancho', label: 'Ancho que tienes (mm), opcional', hint: 'Vacío: la app te sugiere el tamaño.' },
      { id: 'alto', label: 'Alto útil de la bandeja (mm)', show: (v) => v.tipo === 'bandeja' },
    ],
    ejemplo: { tipo: 'bandeja', familia: 'fuerza', cables: '4x50; 4x25; 8x10; 6x4', ancho: '200', alto: '100' },
    ejemploTxt: 'Bandeja que lleva tres alimentadores trifásicos de 50, 25 y 10 mm² y dos circuitos de 4 mm².',
    calc(v) {
      const { cables, errores } = BJ.leerCables(v.cables, v.familia);
      if (!cables.length) return errores.length ? `<p class="warn">No entendí: ${errores.join(', ')}. Escribe por ejemplo «3x50; 2 Ø24».</p>` : null;
      const r = BJ.canalizacion({ tipo: v.tipo, ancho: v.ancho, alto: v.alto, cables });
      // Escalerilla y canastillo: solo conductores con chaqueta y 1000 V (7.11.2 y 7.12.3); H07V y H07Z1 son de 450/750 V sin cubierta
      const sinChaqueta = v.tipo !== 'bandeja' && v.familia === 'dom' && cables.some((c) => c.S);
      const out = [];
      if (sinChaqueta) out.push(`<p class="warn">H07V y H07Z1 no van en ${v.tipo === 'escalerilla' ? 'escalerilla' : 'canastillo'}: los conductores deben tener chaqueta exterior (doble aislación) y 1000 V de servicio como mínimo (RIC N°04, 7.11.2${v.tipo === 'canastillo' ? ' y 7.12.3' : ''}). Usa RV-K o RZ1-K, o cambia a bandeja con tapa.</p>`);
      if (v.tipo === 'bandeja') {
        if (r.pct != null) out.push(`<div class="big">${fmt(r.pct, 1)} % ${ok(r.cumple)}</div><p class="formula">Ocupación de la bandeja de ${fmt(v.ancho)} × ${fmt(v.alto)} mm (máximo 40 %).</p>`);
        else out.push(r.sugerida ? `<div class="big">${r.sugerida.ancho} × ${r.sugerida.alto} mm</div><p class="formula">Bandeja mínima con los cables bajo el 40 % de la sección.</p>` : '<div class="big">Más de 600 mm</div><p class="formula">No cabe en una bandeja estándar: divide en dos.</p>');
      } else if (v.ancho) {
        out.push(`<div class="big">${r.capas} capa${r.capas > 1 ? 's' : ''} ${ok(r.cumple && !sinChaqueta)}</div><p class="formula">En ${v.tipo === 'escalerilla' ? 'la escalerilla' : 'el canastillo'} de ${fmt(v.ancho)} mm (máximo 2 capas).</p>`);
      } else out.push(`<div class="big">${r.sugerida1 ?? '> 900'} mm</div><p class="formula">Ancho para llevar los cables en una sola capa${r.sugerida2 ? ` (en dos capas bastan ${r.sugerida2} mm)` : ''}.</p>`);
      out.push(svgCorte(r, { ancho: v.ancho, alto: v.alto, cables }));
      const filas = [
        fila('Cables', `${r.n}`),
        ...cables.map((c) => fila(`&nbsp;&nbsp;${c.n} × ${c.S ? `${fmt(c.S)} mm²` : 'cable'}`, `Ø ${fmt(c.D, 1)} mm`)),
      ];
      if (v.tipo === 'bandeja') {
        filas.push(fila('Área de los cables (con aislación)', `${fmt(r.area, 0)} mm²`));
        if (r.util) filas.push(fila('Área útil · 40 %', `${fmt(r.util, 0)} mm² · ${fmt(r.util * 0.4, 0)} mm²`));
        if (r.sugerida && r.util) filas.push(fila('Bandeja mínima', `${r.sugerida.ancho} × ${r.sugerida.alto} mm`));
      } else {
        filas.push(fila('Suma de diámetros (1 capa)', `${fmt(r.ancho1, 0)} mm`));
        filas.push(fila('En 2 capas', `${fmt(r.ancho2, 0)} mm`));
        if (r.libre != null) filas.push(fila('Espacio libre', `${fmt(r.libre, 0)} mm`));
        filas.push(fila('Ancho estándar en 1 capa / 2 capas', `${r.sugerida1 ?? '> 900'} / ${r.sugerida2 ?? '> 900'} mm`));
      }
      filas.push(fila('Peso aproximado de los cables', `${fmt(r.peso, 1)} kg/m`));
      if (r.sMin != null) filas.push(fila(`Sección mínima ${fmt(r.minSeccion)} mm² (${v.tipo === 'bandeja' ? '7.10.10' : '7.11.12'})`, ok(r.sMin >= r.minSeccion)));
      out.push(`<table class="kv">${filas.join('')}</table>`);
      if (errores.length) out.push(`<p class="warn">No consideré: ${errores.join(', ')}.</p>`);
      if (r.cumple === false) {
        out.push(caja({
          que: v.tipo === 'bandeja' ? `los cables ocupan el ${fmt(r.pct, 1)} % y el máximo es 40 %.` : `los cables necesitan ${r.capas} capas y se permiten 2.`,
          pasos: v.tipo === 'bandeja'
            ? [r.sugerida ? `Usa una bandeja de <b>${r.sugerida.ancho} × ${r.sugerida.alto} mm</b>.` : 'Divide los cables en dos bandejas.', 'O lleva parte de los circuitos por otra canalización.']
            : [r.sugerida2 ? `Usa ${v.tipo === 'escalerilla' ? 'una escalerilla' : 'un canastillo'} de <b>${r.sugerida2} mm</b> o más.` : 'Divide los cables en dos escalerillas separadas al menos 0,3 m (7.11.21).'],
          ref: v.tipo === 'bandeja' ? 'RIC N°04, 7.10.19.' : 'RIC N°04, 7.11.16.',
        }));
      }
      if (r.sMin != null && r.sMin < r.minSeccion) out.push(`<p class="warn">Hay conductores bajo ${fmt(r.minSeccion)} mm²: ${v.tipo === 'bandeja' ? 'en bandeja solo se aceptan si son cables multiconductores' : 'en escalerilla solo se aceptan multiconductores o liados en haces por circuito'}.</p>`);
      out.push(`<h4>Al instalar</h4><ul>
        ${v.tipo === 'bandeja' ? `<li>Bandeja con tapa: no se acepta sin tapa (7.10.1).</li>
        <li>Bandeja metálica: lleva adentro un conductor de protección desnudo, común a todos los circuitos, según el cortocircuito y de 8,37 mm² como mínimo, unido con prensa de bronce a cada tramo y accesorio (7.10.27). El cuerpo de la bandeja no sirve como conductor de protección (7.10.28).</li>
        <li>Cables de comunicaciones solo en un compartimento separado (7.10.24). Al atravesar muros, sello cortafuego F60 (7.10.25).</li>${v.familia === 'dom' ? '<li>H07V y H07Z1: la tabla 4.2 los admite en bandeja de tipo liviana y en ambiente seco. En otra bandeja o con humedad, usa RV-K o RZ1-K.</li>' : ''}` : `<li>Conductores con chaqueta exterior (doble aislación) y 1000 V de servicio como mínimo (7.11.2), en dos capas como máximo y ordenados para minimizar el efecto inductivo (7.11.16).</li>
        <li>Fuera del alcance de personas no calificadas, y nunca en escotillas ni pozos de ascensores (7.11.10.1 y 7.11.10.2).</li>
        <li>Sin cables de comunicaciones junto a los de potencia, salvo que tengan blindaje a tierra o un separador en toda la longitud (7.11.10.3).</li>
        <li>Tramos verticales: cubierta removible desde el piso hasta 1,80 m como mínimo y conductores amarrados a los travesaños (7.11.18).</li>`}
        <li>Soportes cada 1,5 m como máximo (hasta 3 m justificado), sin soldar tensores a la estructura (7.10.12 y 7.10.14).</li>
        <li>0,30 m libres sobre el borde superior y 2 m sobre el piso de tránsito (7.10.18).</li>
        <li>Junta de dilatación en tramos rectos de más de 50 m (7.10.17); transposición de fases sobre 50 m (5.29).</li>
        <li>Partes metálicas unidas al conductor de protección en todo su recorrido${v.tipo === 'canastillo' ? ', cada 3 m como máximo (7.12.4)' : v.tipo === 'bandeja' ? ' (7.10.26)' : ' (7.11.19)'}.</li>
        <li>Alimentadores a departamentos, oficinas o locales en edificios de altura: RZ1 o RZ1-K de un solo tramo y sin ocupar más del 40 % de la sección, también en escalerilla y canastillo (RIC N°03, 5.1.7).</li>
        <li>Corrige la capacidad de los conductores por agrupamiento con la tabla 4.6${v.tipo === 'bandeja' ? ' (7.10.19)' : ' y por temperatura con la 4.7 (7.11.16)'}: usa <a href="#/conductor">Sección de conductor</a>.</li>
      </ul>
      <p class="note">Elige la bandeja o escalerilla con una carga admisible (kg/m, en la ficha del fabricante) mayor que el peso de los cables a la distancia entre soportes (7.10.5 y 7.11.8).</p>
      ${ref(`RIC N°04, ${v.tipo === 'bandeja' ? '7.7.9 y 7.10' : v.tipo === 'escalerilla' ? '7.11' : '7.11 y 7.12'}; diámetros de las tablas ${v.familia === 'dom' ? '4.17' : '4.19'}.`)}`);
      return out.join('');
    },
  }];
}
