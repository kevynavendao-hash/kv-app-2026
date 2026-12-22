// Pantalla "Fallas domiciliarias": guía por síntoma y análisis de tensión con carga.
import * as F from './fallas-casa.js';
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';
import { generarPDFDiagnostico, nombreArchivoDiagnostico } from './pdf-diagnostico.js';
import { montarGuardarFicha } from './ficha-ui.js';

const fmt = (x, d = 1) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (s) => { const n = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
const CALCS = { caida: 'Caída de tensión', demanda: 'Demanda', aislamiento: 'Aislamiento', proteccion: 'Protección', cableprot: 'Cable y protección', tierra: 'Puesta a tierra', tt: 'Esquema TT' };

const STORE = 'fallas-casa-v1';
const st = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* sin almacenamiento */ } };

export function rutaFallasCasa(app, sub, { setTitle, state, save }) {
  if (sub === 'tension') return tension(app, setTitle);
  if (sub === 'informe' && state) return informe(app, setTitle, state, save);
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
      <a href="#/fallas-casa/informe"><span class="ic">📄</span><b>Informe para el cliente</b><small>PDF con lo revisado, las mediciones y el trabajo hecho</small></a>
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
      <li>Para tocar uniones o bornes: abre el automático, bloquéalo, etiquétalo, comprueba ausencia de tensión con un instrumento probado, pon a tierra la fase y delimita la zona.</li>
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
    <p><a href="#/fallas-casa/informe">📄 Armar el informe para el cliente con esta medición</a></p>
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

// ---------- Informe de diagnóstico para el cliente ----------
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

function informe(app, setTitle, state, save) {
  setTitle('Informe de diagnóstico');
  state.diagnostico ??= F.nuevoDiagnostico({ marc: st.marc, tension: st.tension });
  const d = () => state.diagnostico;
  let confirmar = false;
  const cot = () => { const c = leer('ric-cotiz-v1'); c.clientes ??= []; c.perfil ??= {}; return c; };
  const resumenTension = (t) => {
    const r = F.analizarTensionInforme(t); if (!r) return '';
    const est = { ok: 'caída normal', atencion: 'caída alta', falla: 'caída excesiva' }[r.nivel];
    return `${t.V0} V sin carga, ${t.Vc} V con carga: ${fmt(r.pct)} %, ${est}`;
  };
  const pintar = () => {
    const x = d(); const c = cot();
    const ultima = F.tensionParaInforme(st.tension);
    const distinta = ultima && JSON.stringify(ultima) !== JSON.stringify(x.tension);
    app.innerHTML = `<p class="intro">Arma el informe para dejarle al cliente: qué revisaste, lo que mediste, la causa y lo que hiciste. Los pasos vienen de lo que marcaste en la guía.</p>
      <form class="calc" autocomplete="off" onsubmit="return false">
        ${c.clientes.length ? `<label class="field"><span>Cliente</span><select data-dcli><option value="">Elegir de mis clientes…</option>${[...c.clientes].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es')).map((k) => `<option value="${k.id}" ${x.clienteId === k.id ? 'selected' : ''}>${esc(k.nombre || 'Sin nombre')}</option>`).join('')}</select></label>` : ''}
        <div class="g2"><label><span>Nombre</span><input data-d="cliente.nombre" value="${esc(x.cliente.nombre)}"></label><label><span>RUT</span><input data-d="cliente.rut" value="${esc(x.cliente.rut)}"></label></div>
        <div class="g2"><label><span>Dirección</span><input data-d="cliente.direccion" value="${esc(x.cliente.direccion)}"></label><label><span>Comuna</span><input data-d="cliente.comuna" value="${esc(x.cliente.comuna)}"></label></div>
        <label class="field"><span>Fecha</span><input type="date" data-d="fecha" value="${esc(x.fecha)}"></label>
        <h4>Problema informado</h4>
        ${F.FALLAS_CASA.map((f) => {
          const on = x.sintomas.includes(f.id);
          const n = f.pasos.filter((_, i) => x.marcas[`${f.id}-${i}`]).length;
          return `<label class="chk diag-s"><input type="checkbox" data-sint="${f.id}" ${on ? 'checked' : ''}> <span>${f.icon} ${f.titulo}</span></label>
            ${on ? `<details class="diag-pasos"><summary>Pasos revisados: ${n} de ${f.pasos.length}</summary>${f.pasos.map((p, i) => `<label class="ck"><input type="checkbox" data-mk="${f.id}-${i}" ${x.marcas[`${f.id}-${i}`] ? 'checked' : ''}><span>${p}</span></label>`).join('')}</details>` : ''}`;
        }).join('')}
        <h4>Tensión con carga</h4>
        ${x.tension ? `<label class="chk"><input type="checkbox" data-dchk="conTension" ${x.conTension ? 'checked' : ''}> <span>Incluir la medición: ${esc(resumenTension(x.tension))}</span></label>` : '<p class="note">Sin medición. Si mediste, hazlo en <a href="#/fallas-casa/tension">Analizar tensión con carga</a> y vuelve.</p>'}
        ${distinta ? `<button type="button" class="add" data-dact="tension">Usar la última medición (${esc(resumenTension(ultima))})</button>` : ''}
        <label class="field"><span>Causa encontrada</span><textarea data-d="causa" rows="3" placeholder="Por ejemplo: unión del neutro sulfatada en la mufa">${esc(x.causa)}</textarea></label>
        <label class="field"><span>Trabajo realizado</span><textarea data-d="trabajo" rows="3" placeholder="Por ejemplo: se rehízo la unión del neutro en el tablero y se reapretaron los bornes">${esc(x.trabajo)}</textarea></label>
        <label class="field"><span>Recomendaciones</span><textarea data-d="recomendaciones" rows="3" placeholder="Por ejemplo: pedir a la distribuidora revisar la acometida">${esc(x.recomendaciones)}</textarea></label>
      </form>
      <div class="actions"><button type="button" data-dact="pdf">Guardar PDF</button><button type="button" class="ghost" data-dact="compartir">Compartir</button></div>
      <p class="note" id="diag-msg"></p>
      <div id="diag-ficha"></div>
      <div class="actions"><button type="button" class="ghost" data-dact="nuevo">${confirmar ? 'Toca de nuevo: se borra este informe' : '↺ Nuevo informe con lo marcado en la guía'}</button></div>
      <p class="disclaimer">Revisa el informe antes de entregarlo: lo firmas tú.</p>`;
    montarGuardarFicha(app.querySelector('#diag-ficha'), {
      state, save, tipo: 'diagnostico', datos: () => d(), sugerido: () => d().cliente?.nombre,
      titulo: () => { const r = F.revisadoDiagnostico(d()); return `Diagnóstico${r.length ? `: ${r[0].titulo}` : ''}`; },
      resumen: () => String(d().causa || '').split('\n')[0].slice(0, 90),
    });
  };
  const set = (p, v) => { const ks = p.split('.'); const k = ks.pop(); ks.reduce((a, q) => a[q], d())[k] = v; };
  app.oninput = (e) => { const p = e.target.dataset.d; if (!p) return; set(p, e.target.value); save(); };
  app.onchange = (e) => {
    const el = e.target; const x = d();
    if (el.dataset.dcli != null) {
      const k = cot().clientes.find((y) => y.id === el.value); x.clienteId = el.value;
      if (k) x.cliente = { nombre: k.nombre || '', rut: k.rut || '', direccion: k.direccion || '', comuna: k.comuna || '' };
      save(); keep(pintar); return;
    }
    if (el.dataset.sint) {
      const id = el.dataset.sint;
      x.sintomas = el.checked ? [...new Set([...x.sintomas, id])] : x.sintomas.filter((y) => y !== id);
      if (el.checked) F.fallaCasa(id).pasos.forEach((_, i) => { if (st.marc?.[`${id}-${i}`]) x.marcas[`${id}-${i}`] = true; });
      save(); keep(pintar); return;
    }
    if (el.dataset.mk) { if (el.checked) x.marcas[el.dataset.mk] = true; else delete x.marcas[el.dataset.mk]; save(); const s2 = el.closest('details')?.querySelector('summary'); if (s2) { const id = el.dataset.mk.replace(/-\d+$/, ''); const f = F.fallaCasa(id); s2.textContent = `Pasos revisados: ${f.pasos.filter((_, i) => x.marcas[`${id}-${i}`]).length} de ${f.pasos.length}`; } return; }
    if (el.dataset.dchk) { x[el.dataset.dchk] = el.checked; save(); }
  };
  app.onclick = async (e) => {
    const b = e.target.closest('button[data-dact]'); if (!b) return;
    const a = b.dataset.dact;
    if (a === 'tension') { d().tension = F.tensionParaInforme(st.tension); d().conTension = true; save(); keep(pintar); return; }
    if (a === 'nuevo') {
      if (!confirmar && !F.diagnosticoVacio(d())) { confirmar = true; keep(pintar); setTimeout(() => { if (confirmar) { confirmar = false; if (app.isConnected) keep(pintar); } }, 4000); return; }
      confirmar = false; state.diagnostico = F.nuevoDiagnostico({ marc: st.marc, tension: st.tension }); save(); keep(pintar); return;
    }
    if (a === 'pdf' || a === 'compartir') await accionPDF(a);
  };
  const keep = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };

  async function accionPDF(modo) {
    const msg = (t) => { const el = app.querySelector('#diag-msg'); if (el) el.textContent = t; };
    msg('Generando PDF…');
    let blob;
    try { blob = (await generarPDFDiagnostico(d(), cot().perfil)).output('blob'); } catch (err) { console.error(err); msg('No se pudo generar el PDF. Abre la app con internet una vez para descargar el generador.'); return; }
    const nombre = nombreArchivoDiagnostico(d()); const titulo = 'Informe de diagnóstico';
    if (esNativo()) {
      try {
        if (modo === 'compartir') { await compartirArchivo(blob, nombre, titulo); msg('Listo.'); return; }
        await guardarArchivo(blob, nombre); msg(`PDF guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}).`);
      } catch (err) { console.error(err); try { await compartirArchivo(blob, nombre, titulo); msg('Elige dónde guardar o enviar el PDF.'); } catch { msg('No se pudo guardar el PDF.'); } }
      return;
    }
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if (modo === 'compartir' && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: titulo }); msg('Listo.'); return; } catch (err) { if (err.name === 'AbortError') { msg(''); return; } }
    }
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a'); el.href = url; el.download = nombre; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(`PDF descargado: ${nombre}`);
  }
  pintar();
}
