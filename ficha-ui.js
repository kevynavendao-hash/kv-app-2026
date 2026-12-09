// Historial por instalación: botón «Guardar en la ficha de un cliente» (memoria, SEV y calculadoras) y las
// secciones de la ficha del cliente (mantenciones, memorias y cálculos guardados, informes).
import * as F from './ficha.js';
import { PLANES, FRECUENCIAS } from './mantenimiento.js';
import { memoriaVacia } from './memoria.js';
import { TIPOS_INFORME } from './verificacion.js';
import { diagnosticoVacio } from './fallas-casa.js';
import { esNativo, compartirArchivo } from './nativo.js';

const KEY_COT = 'ric-cotiz-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const fmt = (x, d = 2) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });
const fechaLarga = (iso) => { if (!iso) return ''; const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }); };
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ordenar = (cs) => [...cs].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));

// Lo que está abierto sin datos no se pierde al abrir otra copia
const VACIO = {
  memoria: (m) => JSON.stringify(m) === JSON.stringify(memoriaVacia()),
  sev: (s) => !(s.filas || []).some((f) => String(f.v ?? '').trim() !== ''),
  diagnostico: diagnosticoVacio,
};

// ---------- Botón «Guardar en la ficha de un cliente» ----------
// opts: { state, save, tipo, titulo(), resumen(), datos(), calc, icon, sugerido() }
export function montarGuardarFicha(div, opts) {
  if (!div) return;
  let abierto = false; let msg = '';
  const pintar = () => {
    const cot = leer(KEY_COT); const cs = ordenar(cot.clientes || []);
    const sug = norm(opts.sugerido?.());
    const elegido = cs.find((k) => sug && norm(k.nombre) === sug)?.id || '';
    div.innerHTML = !abierto
      ? `<div class="actions"><button type="button" class="ghost" data-f="abrir">📁 Guardar en la ficha de un cliente</button></div>${msg ? `<p class="note">${msg}</p>` : ''}`
      : `<div class="ficha-g">
        <label class="field"><span>Cliente</span><select data-f="cliente">
          <option value="">${cs.length ? 'Elegir de mis clientes…' : 'Aún no tienes clientes'}</option>
          ${cs.map((k) => `<option value="${k.id}" ${k.id === elegido ? 'selected' : ''}>${esc(k.nombre || 'Sin nombre')}${k.comuna ? ` · ${esc(k.comuna)}` : ''}</option>`).join('')}
          <option value="+">+ Cliente nuevo…</option></select></label>
        <label class="field" data-f="nuevo" hidden><span>Nombre del cliente nuevo</span><input data-f="nombre" value="${esc(opts.sugerido?.() || '')}" autocomplete="off"></label>
        <div class="actions"><button type="button" data-f="guardar">Guardar copia</button><button type="button" class="ghost" data-f="cerrar">Cancelar</button></div>
        <p class="note">Se guarda una copia con la fecha de hoy. Después la abres desde Clientes › ficha del cliente.</p></div>`;
  };
  div.onclick = (e) => {
    const b = e.target.closest('button[data-f]'); if (!b) return;
    if (b.dataset.f === 'abrir') { abierto = true; msg = ''; pintar(); return; }
    if (b.dataset.f === 'cerrar') { abierto = false; pintar(); return; }
    if (b.dataset.f !== 'guardar') return;
    let id = div.querySelector('[data-f="cliente"]').value;
    let nombre = '';
    if (id === '+') {
      nombre = div.querySelector('[data-f="nombre"]').value.trim();
      if (!nombre) { div.querySelector('[data-f="nombre"]').focus(); return; }
      const cot = leer(KEY_COT); cot.clientes ??= [];
      const k = { id: nuevoId(), creado: new Date().toISOString().slice(0, 10), notas: '', nombre, rut: '', direccion: '', comuna: '', telefono: '', email: '' };
      cot.clientes.push(k);
      try { localStorage.setItem(KEY_COT, JSON.stringify(cot)); } catch { msg = 'No hay espacio para guardar en este equipo.'; abierto = false; pintar(); return; }
      id = k.id;
    }
    if (!id) { div.querySelector('[data-f="cliente"]').focus(); return; }
    nombre ||= (leer(KEY_COT).clientes || []).find((k) => k.id === id)?.nombre || 'el cliente';
    const r = F.guardarEnArchivo(opts.state, { clienteId: id, tipo: opts.tipo, titulo: opts.titulo(), resumen: opts.resumen?.() || '', datos: opts.datos(), calc: opts.calc || null, icon: opts.icon || null });
    if (r.error) { msg = r.error; pintar(); return; }
    opts.save();
    abierto = false;
    msg = r.repetido ? `Esta misma copia ya estaba en la ficha de ${esc(nombre)}.` : `✓ Guardada en la ficha de <a href="#/clientes/${id}">${esc(nombre)}</a>.`;
    pintar();
  };
  div.onchange = (e) => {
    if (e.target.dataset.f === 'cliente') { const n = div.querySelector('[data-f="nuevo"]'); n.hidden = e.target.value !== '+'; if (!n.hidden) n.querySelector('input').focus(); }
  };
  pintar();
}

// ---------- Secciones de la ficha del cliente ----------
// ctx: { state, save (estado de calculadoras), guardar (clientes), k (cliente) }
export function montarSeccionesFicha(div, { k, state, save, guardar }) {
  if (!div) return;
  k.mantenciones ??= [];
  let form = null; // borrador de la mantención que se está registrando
  let confirmar = ''; // id que espera el segundo toque
  let aviso = ''; // resultado de compartir o recibir un proyecto
  const archivo = () => (state ? F.archivoDe(state, k.id) : []);

  const chipProx = (p) => `<span class="est ${p.estado === 'vencida' ? 'est-rechazada' : p.estado === 'pronto' ? 'est-enviada' : ''}">${esc(p.nombre)}: ${p.estado === 'vencida' ? `vencida hace ${-p.dias} día${p.dias === -1 ? '' : 's'}` : p.dias === 0 ? 'hoy' : `${fechaLarga(p.proxima)}${p.estado === 'pronto' ? ` (en ${p.dias} día${p.dias === 1 ? '' : 's'})` : ''}`}</span>`;

  const formHTML = () => {
    const tareas = PLANES[form.plan]?.tareas || [];
    return `<div class="ficha-g">
      <div class="g2"><label><span>Fecha</span><input type="date" data-m="fecha" value="${esc(form.fecha)}"></label>
        <label><span>Tipo</span><select data-m="tipo">${Object.entries(F.TIPOS_MANT).map(([id, n]) => `<option value="${id}" ${form.tipo === id ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <label class="field"><span>Equipo o sistema</span><select data-m="plan">${Object.entries(F.PLANES_MANT).map(([id, n]) => `<option value="${id}" ${form.plan === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      ${tareas.length ? `<p class="note">Tareas hechas (rutinas de Mantenimiento):</p>${tareas.map(([fr, , txt], i) => `<label class="chk"><input type="checkbox" data-t="${i}" ${form.hechas.includes(i) ? 'checked' : ''}> <span>${esc(txt)} <small class="min">· ${FRECUENCIAS[fr].toLowerCase()}</small></span></label>`).join('')}` : ''}
      <label class="field"><span>Trabajo realizado y observaciones</span><textarea data-m="trabajo" rows="3" placeholder="Por ejemplo: reapriete de bornes en T.G., cambio de diferencial del circuito 4">${esc(form.trabajo)}</textarea></label>
      <div class="g2"><label><span>Resistencia de tierra (Ω)</span><input data-m="Rt" inputmode="decimal" value="${esc(form.Rt)}"></label>
        <label><span>Aislación mínima (MΩ)</span><input data-m="aislacion" inputmode="decimal" value="${esc(form.aislacion)}"></label></div>
      <div class="g2"><label><span>Disparo del diferencial a IΔn (ms)</span><input data-m="tDif" inputmode="decimal" value="${esc(form.tDif)}"></label>
        <label><span>Próxima mantención en</span><select data-m="meses">${[1, 3, 6, 12, 24, 0].map((n) => `<option value="${n}" ${Number(form.meses) === n ? 'selected' : ''}>${n ? `${n} mes${n === 1 ? '' : 'es'}` : 'Sin fecha'}</option>`).join('')}</select></label></div>
      <div class="actions"><button type="button" data-a="mguardar">Guardar mantención</button><button type="button" class="ghost" data-a="mcancelar">Cancelar</button></div></div>`;
  };

  const mantHTML = () => {
    const ms = [...k.mantenciones].sort((a, b) => b.fecha.localeCompare(a.fecha));
    const prox = F.proximas(k.mantenciones);
    return `${prox.length ? `<div class="ficha-prox"><small>Próxima mantención</small><div class="ficha-chips">${prox.map(chipProx).join('')}</div></div>` : ''}
      ${form ? formHTML() : '<button type="button" class="add" data-a="mnueva">+ Registrar mantención</button>'}
      ${ms.length ? ms.map((m) => {
        const tareas = PLANES[m.plan]?.tareas || [];
        const obs = F.revisarMediciones(m);
        const tRt = F.tendencia(k.mantenciones, 'Rt', m.id); const tAis = F.tendencia(k.mantenciones, 'aislacion', m.id);
        const med = [
          m.Rt != null ? `Tierra ${fmt(m.Rt)} Ω${tRt ? ` (${tRt.pct >= 0 ? '+' : ''}${fmt(tRt.pct, 0)} % desde ${fechaLarga(tRt.fechaAntes)})` : ''}` : '',
          m.aislacion != null ? `Aislación ${fmt(m.aislacion)} MΩ${tAis ? ` (${tAis.pct >= 0 ? '+' : ''}${fmt(tAis.pct, 0)} %)` : ''}` : '',
          m.tDif != null ? `Diferencial ${fmt(m.tDif, 0)} ms` : '',
        ].filter(Boolean);
        return `<article class="ficha-m">
          <div class="cot-h"><b>${esc(F.PLANES_MANT[m.plan] || m.plan)}</b><small>${fechaLarga(m.fecha)}</small></div>
          <small class="min">${F.TIPOS_MANT[m.tipo] || ''}${tareas.length ? ` · ${m.hechas.length} de ${tareas.length} tareas` : ''}${m.proxima ? ` · próxima: ${fechaLarga(m.proxima)}` : ''}</small>
          ${m.trabajo ? `<p>${esc(m.trabajo).replace(/\n/g, '<br>')}</p>` : ''}
          ${m.hechas.length && tareas.length ? `<details><summary>Tareas hechas</summary><ul class="ge-lista">${m.hechas.filter((i) => tareas[i]).map((i) => `<li>${esc(tareas[i][2])}</li>`).join('')}</ul></details>` : ''}
          ${med.length ? `<div class="chips">${med.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
          ${tRt && tRt.pct > 20 ? '<p class="note">⚠️ La resistencia de tierra subió más de 20 % desde la medición anterior: revisa uniones, conectores y la humedad del terreno (RIC N°06, 12.3).</p>' : ''}
          ${obs.map((o) => `<p class="note">⚠️ ${o}</p>`).join('')}
          <div class="actions"><button type="button" class="ghost danger" data-mborrar="${m.id}">${confirmar === m.id ? 'Toca de nuevo para borrar' : 'Borrar'}</button></div>
        </article>`;
      }).join('') : '<p class="placeholder">Sin mantenciones registradas.</p>'}`;
  };

  const archivoHTML = () => {
    const xs = archivo();
    if (!xs.length) return '<p class="placeholder">Nada guardado todavía. En la memoria de cálculo, el SEV, el informe de diagnóstico de Fallas domiciliarias o cualquier calculadora toca <b>📁 Guardar en la ficha de un cliente</b>.</p>';
    return xs.map((x) => {
      const T = F.TIPOS_ARCHIVO[x.tipo];
      return `<article class="hist">
        <button type="button" class="hist-b" data-abrir="${x.id}"><span class="ic">${x.icon || T.icon}</span>
          <span class="hist-t"><b>${esc(x.titulo)}</b>${x.resumen ? `<span class="hist-r">${esc(x.resumen)}</span>` : ''}<small>${confirmar === x.id ? `Lo que tienes abierto en ${T.donde} no está guardado en ninguna ficha. Toca de nuevo para reemplazarlo.` : `${T.nombre} · ${fechaLarga(x.fecha)}`}</small></span></button>
        <button type="button" class="del comp" data-acomp="${x.id}" aria-label="Compartir con otro instalador" title="Compartir">📤</button>
        <button type="button" class="del" data-aquitar="${x.id}" aria-label="Quitar de la ficha">${confirmar === `q${x.id}` ? '¿Quitar?' : '✕'}</button></article>`;
    }).join('');
  };

  const informesHTML = () => {
    const ver = F.informesDe(k, leer('ric-verif-v1').informes);
    const iv = F.informesDe(k, leer('ric-iviv-v1').informes);
    const filas = [
      ...ver.map((x) => { const T = TIPOS_INFORME[x.tipo] || { icon: '📋', titulo: 'Informe' }; return { fecha: x.fecha, html: `<a class="result cot" href="#/verificacion/${x.id}"><div class="cot-h"><b>${T.icon} ${esc(T.titulo)}</b><small>${fechaLarga(x.fecha)}</small></div>${x.cliente?.direccion ? `<div>${esc(x.cliente.direccion)}</div>` : ''}</a>` }; }),
      ...iv.map((x) => ({ fecha: x.fecha, html: `<a class="result cot" href="#/iviv/${x.id}"><div class="cot-h"><b>📸 IVIV${x.folio ? ` · folio ${esc(x.folio)}` : ''}</b><small>${fechaLarga(x.fecha)}</small></div></a>` })),
    ].sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
    return filas.length ? filas.map((f) => f.html).join('') : '<p class="placeholder">Sin informes de verificación ni IVIV.</p>';
  };

  const pintar = () => {
    div.innerHTML = `<h3>🔧 Mantenciones</h3><section>${mantHTML()}</section>
      <p class="min">Registro de las mantenciones y mediciones de la instalación, para compararlas en el tiempo (RIC N°17, 6.1.3; RIC N°06, 12.3; RIC N°08, 6.9 y 6.10).</p>
      <h3>📁 Memorias, sondeos y cálculos</h3><section>${archivoHTML()}</section>
      <div class="actions"><label class="btn ghost file-btn">📥 Recibir un proyecto<input type="file" id="fproyecto" accept=".json,application/json" hidden></label></div>
      <p class="min" id="fproy-msg">${esc(aviso)}</p><p class="min">📤 envía una copia a otro instalador (WhatsApp, correo, Drive). Quien la recibe la abre con <b>📥 Recibir un proyecto</b> en la ficha de su cliente.</p>
      <h3>📋 Informes</h3><section>${informesHTML()}</section>`;
  };

  const leerForm = () => {
    for (const el of div.querySelectorAll('[data-m]')) form[el.dataset.m] = el.value;
    form.hechas = [...div.querySelectorAll('[data-t]')].filter((el) => el.checked).map((el) => Number(el.dataset.t));
  };

  div.onchange = async (e) => {
    if (e.target.id === 'fproyecto') {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const p = F.leerProyecto(await f.text());
        const r = F.importarProyecto(state, p, k.id);
        aviso = r.repetido ? `«${p.titulo}» ya estaba en esta ficha.` : `✅ «${p.titulo}» quedó en esta ficha${p.obra?.nombre ? ` (lo envió con el nombre ${p.obra.nombre})` : ''}. Tócalo para abrirlo.`;
        if (!r.repetido) save();
      } catch (err) { aviso = err.message; }
      pintar(); return;
    }
    if (!form) return;
    if (e.target.dataset.m === 'plan') { leerForm(); form.hechas = []; form.meses = F.MESES_PLAN[form.plan]; pintar(); }
  };
  div.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const esperar = (id) => { confirmar = id; pintar(); setTimeout(() => { if (confirmar === id) { confirmar = ''; if (div.isConnected) pintar(); } }, 4000); };
    if (b.dataset.a === 'mnueva') { const hoy = new Date(); form = { fecha: new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10), tipo: 'preventivo', plan: 'tablero', hechas: [], trabajo: '', Rt: '', aislacion: '', tDif: '', meses: F.MESES_PLAN.tablero }; pintar(); return; }
    if (b.dataset.a === 'mcancelar') { form = null; pintar(); return; }
    if (b.dataset.a === 'mguardar') {
      leerForm();
      k.mantenciones.push(F.nuevaMantencion(form));
      guardar(); form = null; pintar(); return;
    }
    if (b.dataset.mborrar) {
      if (confirmar !== b.dataset.mborrar) { esperar(b.dataset.mborrar); return; }
      k.mantenciones = k.mantenciones.filter((m) => m.id !== b.dataset.mborrar); guardar(); confirmar = ''; pintar(); return;
    }
    if (b.dataset.aquitar) {
      const id = `q${b.dataset.aquitar}`;
      if (confirmar !== id) { esperar(id); return; }
      F.quitarDelArchivo(state, b.dataset.aquitar); save(); confirmar = ''; pintar(); return;
    }
    if (b.dataset.acomp) {
      const x = archivo().find((y) => y.id === b.dataset.acomp); if (!x) return;
      const nombre = F.nombreProyecto(x);
      const blob = new Blob([JSON.stringify(F.exportarProyecto(x, k))], { type: 'application/json' });
      if (esNativo()) { compartirArchivo(blob, nombre, x.titulo).catch(() => { aviso = 'No se pudo compartir.'; pintar(); }); return; }
      const file = typeof File === 'function' ? new File([blob], nombre, { type: 'application/json' }) : null;
      if (file && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file], title: x.titulo }).catch(() => {}); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      aviso = `Descargado: ${nombre}. Envíalo por correo o WhatsApp.`; pintar(); return;
    }
    if (b.dataset.abrir) {
      const x = archivo().find((y) => y.id === b.dataset.abrir); if (!x) return;
      if (x.tipo !== 'calculo' && confirmar !== x.id && F.abiertoSinGuardar(state, x.tipo, VACIO[x.tipo])) { esperar(x.id); return; }
      const a = F.abrirCopia(x);
      state[a.clave] = a.valor; save();
      location.hash = `#/${a.ruta}`;
    }
  };
  pintar();
}

// Aviso en la lista de clientes: mantenciones vencidas o de los próximos 30 días
export function avisosHTML(clientes) {
  const xs = F.avisosMantencion(clientes);
  if (!xs.length) return '';
  return `<div class="ficha-prox"><small>🔧 Mantenciones por hacer</small>${xs.map((x) => `<a class="result cot" href="#/clientes/${x.clienteId}"><div class="cot-h"><b>${esc(x.cliente || 'Sin nombre')}</b><span class="est ${x.estado === 'vencida' ? 'est-rechazada' : 'est-enviada'}">${x.estado === 'vencida' ? 'Vencida' : x.dias === 0 ? 'Hoy' : `En ${x.dias} día${x.dias === 1 ? '' : 's'}`}</span></div><div>${esc(x.nombre)} · ${fechaLarga(x.proxima)}</div></a>`).join('')}</div>`;
}
