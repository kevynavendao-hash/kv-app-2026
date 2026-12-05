// Pantalla "Fallas domiciliarias": guía por síntoma y análisis de tensión con carga.
import * as F from './fallas-casa.js';

const fmt = (x, d = 1) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (s) => { const n = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
const CALCS = { caida: 'Caída de tensión', demanda: 'Demanda', aislamiento: 'Aislamiento', proteccion: 'Protección', cableprot: 'Cable y protección', tierra: 'Puesta a tierra', tt: 'Esquema TT' };

const STORE = 'fallas-casa-v1';
const st = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* sin almacenamiento */ } };

export function rutaFallasCasa(app, sub, { setTitle }) {
  if (sub === 'tension') return tension(app, setTitle);
  return guia(app, setTitle);
}

function guia(app, setTitle) {
  setTitle('Fallas domiciliarias');
  const abrir = new URLSearchParams(location.hash.split('?')[1] || '').get('f');
  const marc = st.marc ||= {};
  app.innerHTML = `<p class="intro">Elige el síntoma que te cuenta el cliente. Las causas van de la más probable a la menos probable; sigue los pasos con el multímetro y la pinza y marca lo que ya revisaste.</p>
    <div class="atajos">
      <a href="#/fallas-casa/tension"><span class="ic">📉</span><b>Analizar tensión con carga</b><small>¿Neutro, fase o red? Con tus mediciones</small></a>
      <a href="#/comandos/fallas"><span class="ic">⚙️</span><b>Fallas de motores</b><small>Contactores, guardamotor y partidas</small></a>
    </div>
    <input id="fc-q" placeholder="Buscar síntoma, por ejemplo: baja la tensión, diferencial, cosquilleo" aria-label="Buscar síntoma">
    <div id="fc-lista">${F.FALLAS_CASA.map((f) => `<details class="result falla checklist" data-id="${f.id}" ${abrir === f.id ? 'open' : ''}>
      <summary><b>${f.icon} ${f.titulo}</b></summary>
      ${f.alerta ? `<p class="warn">⚠️ ${f.alerta}</p>` : ''}
      <h4>Causas probables</h4><ol>${f.causas.map((c) => `<li>${c}</li>`).join('')}</ol>
      <h4>Cómo encontrarla</h4>${f.pasos.map((p, i) => `<label class="ck"><input type="checkbox" data-ck="${f.id}-${i}" ${marc[`${f.id}-${i}`] ? 'checked' : ''}><span>${p}</span></label>`).join('')}
      <h4>Solución</h4><ul>${f.solucion.map((s) => `<li>${s}</li>`).join('')}</ul>
      ${f.id === 'baja-con-carga' ? '<p><a class="btn" href="#/fallas-casa/tension">📉 Analizar tensión con carga</a></p>' : ''}
      ${ref(f.ric)}
      ${f.calc.length ? `<p class="note">Calculadoras: ${f.calc.map((c) => `<a href="#/${c}">${CALCS[c] || c}</a>`).join(', ')}</p>` : ''}
    </details>`).join('')}</div>
    <p class="note" id="fc-nada" hidden>No hay síntomas con esas palabras. Prueba con otra, por ejemplo "salta" o "calienta".</p>
    <section class="result"><h4>Seguridad antes de medir</h4><ul>
      <li>Para tocar uniones o bornes: abre el automático, bloquéalo, etiquétalo y comprueba ausencia de tensión con un instrumento probado.</li>
      <li>Multímetro CAT III 300 V o superior en tableros y CAT IV en el empalme. Guantes y lentes.</li>
      <li>La acometida, el concéntrico y el medidor se conectan a la red de la distribuidora: no los intervengas, pide la revisión con tus mediciones.</li>
      <li>Diagnóstico y reparación hechos o supervisados por un instalador autorizado SEC.</li></ul>
      ${ref('RIC N°17, 6.3.2 (5 reglas de oro).')}</section>`;
  if (abrir) setTimeout(() => app.querySelector(`[data-id="${abrir}"]`)?.scrollIntoView({ block: 'start' }), 0);
  app.querySelector('#fc-q').addEventListener('input', (ev) => {
    const ids = new Set(F.buscarFallasCasa(ev.target.value).map((f) => f.id));
    app.querySelectorAll('.falla').forEach((d) => { d.hidden = !ids.has(d.dataset.id); });
    app.querySelector('#fc-nada').hidden = ids.size > 0;
  });
  app.addEventListener('change', (ev) => { const k = ev.target.dataset?.ck; if (!k) return; marc[k] = ev.target.checked; guardar(); });
}

function tension(app, setTitle) {
  setTitle('Tensión con carga');
  const v = st.tension ||= {};
  v.esquema ||= 'TN-S'; v.donde ||= 'tablero'; v.rural ||= 'no';
  const tn = v.esquema !== 'TT';
  const campo = (k, label, hint) => `<label class="field"><span>${label}</span><input inputmode="decimal" data-in="${k}" value="${String(v[k] ?? '').replace(/"/g, '')}"><small>${hint}</small></label>`;
  const seg = (k, ops) => `<div class="seg" data-seg="${k}">${ops.map(([x, l]) => `<button type="button" data-v="${x}" class="${v[k] === x ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  app.innerHTML = `<p class="intro">Mide sin carga y luego con la carga grande encendida (hervidor, horno, estufa). Con la corriente por la tierra o la tensión neutro-tierra, la app te dice si la caída está en el neutro, en la fase o en la red.</p>
    <form class="calc" autocomplete="off" onsubmit="return false">
      <label class="field"><span>Esquema de tierra</span>${seg('esquema', [['TN-S', 'TN-S (neutralización)'], ['TT', 'TT']])}</label>
      <label class="field"><span>Dónde mides</span>${seg('donde', [['enchufe', 'Enchufe'], ['tablero', 'Tablero general'], ['empalme', 'Salida medidor']])}</label>
      ${campo('V0', 'Fase-neutro sin carga (V)', 'Por ejemplo 220')}
      ${campo('Vc', 'Fase-neutro con carga (V)', 'Por ejemplo 180')}
      ${campo('I', 'Corriente con carga (A)', 'Opcional: con pinza en la fase')}
      ${tn ? campo('Ipe', 'Corriente en la bajada a tierra con carga (A)', 'Pinza en el conductor que va al electrodo: es la medición que delata el neutro de la acometida en TN-S') : campo('Vlt', 'Fase-tierra con carga (V)', 'Opcional')}
      ${campo('Vnt', 'Neutro-tierra con carga (V)', tn ? 'Opcional: en un enchufe muestra la caída del neutro de ese circuito' : 'Opcional: es la medición que delata el neutro')}
      <label class="field"><span>Zona</span>${seg('rural', [['no', 'Urbana (±7,5 %)'], ['si', 'Rural (±10 %)']])}</label>
    </form>
    <div id="fc-res"></div>
    <section class="result"><h4>Cómo leer las mediciones</h4>
      ${tn ? `<p class="note">En neutralización (TN-S) el neutro y la tierra de protección se unen en el tablero principal y en el electrodo (RIC N°05, 6.4.3). Por eso en el tablero general neutro-tierra marca casi 0 V aunque el neutro de la acometida esté malo, y fase-tierra baja igual que fase-neutro.</p>
      <table class="grid"><tr><th>Con carga</th><th>Lo más probable</th></tr>
      <tr><td>Circula corriente por la bajada a tierra (más de 1 A)</td><td>Neutro de la acometida, mufa o medidor con mala conexión o cortado</td></tr>
      <tr><td>Neutro-tierra sube en un enchufe, pero no en el tablero</td><td>Neutro del circuito con mala conexión</td></tr>
      <tr><td>Neutro-tierra distinto de 0 en el tablero general</td><td>Falta o está suelto el puente neutro-tierra</td></tr>
      <tr><td>Sin corriente por tierra y baja igual en la salida del medidor</td><td>Fase de la acometida o red: reclamo a la distribuidora</td></tr>
      <tr><td>Al conectar carga una fase sube y otra baja</td><td>Neutro abierto en trifásico: peligro de sobretensión</td></tr></table>`
    : `<p class="note">En TT la tierra de la casa es independiente del neutro (RIC N°05, 6.5.1), así que sirve de referencia para ver dónde cae la tensión.</p>
      <table class="grid"><tr><th>Con carga</th><th>Lo más probable</th></tr>
      <tr><td>Fase-tierra ≈ 220 V y neutro-tierra sube</td><td>Neutro con mala conexión o cortado</td></tr>
      <tr><td>Fase-tierra baja y neutro-tierra ≈ 0 V</td><td>Unión floja en la fase, conductor delgado o red baja</td></tr>
      <tr><td>Baja igual en la salida del medidor</td><td>Acometida o red: reclamo a la distribuidora</td></tr>
      <tr><td>Al conectar carga una fase sube y otra baja</td><td>Neutro abierto en trifásico: peligro de sobretensión</td></tr></table>`}
      <p class="note">Si también baja en las casas vecinas, es la red o el transformador de la distribuidora. Confirma siempre encontrando la unión caliente o dañada.</p>
      ${ref('RIC N°05, 6.4.3 y 6.5.1 (esquemas TN-S y TT); RIC N°03, 5.1.3 (caída máxima 3 % en alimentadores y 5 % total); NT de Calidad de Servicio para Sistemas de Distribución, art. 3-1.')}</section>
    <p><a href="#/fallas-casa?f=baja-con-carga">‹ Volver a la guía: la tensión baja al encender artefactos</a></p>`;
  const res = app.querySelector('#fc-res');
  const pintar = () => {
    const r = F.analizarTension({ V0: num(v.V0), Vc: num(v.Vc), I: num(v.I), Vlt: tn ? null : num(v.Vlt), Ipe: tn ? num(v.Ipe) : null, Vnt: num(v.Vnt), esquema: v.esquema, donde: v.donde, rural: v.rural === 'si' });
    if (!r) { res.innerHTML = '<p class="note">Ingresa al menos la tensión sin carga y con carga.</p>'; return; }
    const est = { ok: ['ok', '✅ Caída normal'], atencion: ['warn', '⚠️ Caída alta'], falla: ['bad', '⛔ Caída excesiva: hay falla'] }[r.nivel];
    const sosp = { neutro: '🔎 Sospecha: el neutro', 'neutro-acometida': '🔎 Sospecha: el neutro de la acometida', 'neutro-circuito': '🔎 Sospecha: el neutro del circuito', fase: '🔎 Sospecha: la fase o la red' }[r.sospecha] || '';
    res.innerHTML = `<section class="result">
      <p class="big"><span class="badge ${est[0]}">${est[1]}</span></p>
      <table class="grid"><tr><td>Caída</td><td><b>${fmt(r.dV)} V (${fmt(r.pct)} %)</b></td></tr>
      <tr><td>Rango permitido</td><td>${fmt(r.vmin)} a ${fmt(r.vmax)} V</td></tr>
      ${r.Z != null ? `<tr><td>Impedancia aparente</td><td>${fmt(r.Z, 2)} Ω</td></tr>` : ''}
      ${r.parteNeutro != null ? `<tr><td>Parte de la caída en el neutro</td><td>${fmt(r.parteNeutro * 100, 0)} %</td></tr>` : ''}</table>
      ${sosp ? `<h4>${sosp}</h4>` : ''}
      ${r.hallazgos.length ? `<ul>${r.hallazgos.map((h) => `<li>${h}</li>`).join('')}</ul>` : '<p class="note">La tensión se mantiene dentro de lo esperado con esa carga.</p>'}
    </section>`;
  };
  app.querySelector('form').addEventListener('input', (ev) => { const k = ev.target.dataset.in; if (!k) return; v[k] = ev.target.value; guardar(); pintar(); });
  app.querySelectorAll('[data-seg] button').forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('[data-seg]').dataset.seg; v[k] = b.dataset.v; guardar();
    if (k === 'esquema') { const y = window.scrollY; tension(app, setTitle); window.scrollTo(0, y); return; }
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); pintar();
  }));
  pintar();
}
