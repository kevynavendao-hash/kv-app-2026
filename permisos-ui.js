// Pantallas del permiso de trabajo energizado y del registro de bloqueo y etiquetado, con firma y PDF.
import { KEY_PERMISOS, TIPOS_PERMISO, nuevoPermiso, choquePermiso, faltantes, bloqueoActivo, nombreArchivoPermiso } from './permisos.js';
import { generarPDFPermiso } from './pdf-permisos.js';
import { fechaLarga } from './pdf-cotizacion.js';
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';
import { pedirFirma } from './lienzo.js';
import { CATEGORIAS_CA, EPP_CATEGORIA, eppPorEnergia } from './seguridad.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
let db = { permisos: [] };
const cargar = () => { db = leer(KEY_PERMISOS); db.permisos ??= []; return db; };
const guardar = () => { try { localStorage.setItem(KEY_PERMISOS, JSON.stringify(db)); return true; } catch { alert('No hay espacio para guardar en este equipo. Borra permisos antiguos (después de respaldarlos).'); return false; } };
const perfil = () => leer('ric-cotiz-v1').perfil || {};
const getP = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setP = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v; };
const hoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const ahora = () => new Date().toTimeString().slice(0, 5);

export function rutaPermisos(app, sub, ctx, params = new URLSearchParams()) {
  cargar();
  if (!sub) return lista(app, ctx);
  if (sub === 'nuevo') {
    const tipo = TIPOS_PERMISO[params.get('tipo')] ? params.get('tipo') : 'bloqueo';
    const p = nuevoPermiso(tipo, { hoy: hoy(), perfil: perfil() });
    db.permisos.push(p); guardar();
    location.replace(`#/permisos/${p.id}`); return;
  }
  const p = db.permisos.find((x) => x.id === sub);
  if (!p) { location.replace('#/permisos'); return; }
  return editor(app, p, ctx);
}

function lista(app, ctx) {
  ctx.setTitle('Permisos y bloqueos');
  const ps = [...db.permisos].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  app.innerHTML = `<p class="intro">Documentos para trabajar seguro, con firma en la pantalla y PDF: el registro de cada bloqueo con candado y tarjeta, y el permiso para el caso excepcional de trabajar con tensión.</p>
    ${Object.entries(TIPOS_PERMISO).map(([k, x]) => `<a class="hero verif-hero" href="#/permisos/nuevo?tipo=${k}"><span class="ic">${x.icon}</span><span><b>+ Nuevo: ${x.titulo}</b><small>${x.sub}</small></span></a>`).join('')}
    ${ps.length ? `<h3 class="grupo">Mis documentos</h3>${ps.map((p) => `<a class="cot" href="#/permisos/${p.id}"><div class="cot-h"><b>${TIPOS_PERMISO[p.tipo].icon} ${esc(p.equipo || 'Sin equipo')}</b>${bloqueoActivo(p) ? '<span class="badge warn">Bloqueo activo</span>' : ''}</div><div class="cot-f"><small>${TIPOS_PERMISO[p.tipo].titulo} · ${fechaLarga(p.fecha)}${p.cliente?.nombre ? ` · ${esc(p.cliente.nombre)}` : ''}</small></div></a>`).join('')}` : ''}
    <p class="disclaimer">Se guardan solo en este equipo; inclúyelos en tu <a href="#/respaldo">respaldo</a>. Formato basado en el RIC N°17 (5 reglas de oro) y en la NFPA 70E 2021 como referencia técnica.</p>`;
}

function editor(app, p, ctx) {
  const T = TIPOS_PERMISO[p.tipo];
  ctx.setTitle(T.titulo);
  app.innerHTML = '<div class="permiso"></div>';
  const host = app.firstElementChild; // se reemplaza al cambiar de pantalla: los eventos no quedan pegados en #app
  const msg = (s) => { const el = host.querySelector('#pmsg'); if (el) el.textContent = s; };
  const f = (path, label, extra = '') => `<label class="field"><span>${label}</span><input data-p="${path}" value="${esc(getP(p, path))}" autocomplete="off" ${extra}></label>`;
  const area = (path, label, ph = '') => `<label class="field"><span>${label}</span><textarea data-p="${path}" rows="3" placeholder="${esc(ph)}">${esc(getP(p, path))}</textarea></label>`;
  const chk = (path, label) => `<label class="chk"><input type="checkbox" data-p="${path}" ${getP(p, path) ? 'checked' : ''}> ${label}</label>`;
  const firma = (k, n) => `<div class="firma-box">${p.firmas?.[k] ? `<img src="${p.firmas[k]}" alt="Firma ${esc(n)}">` : '<span class="min">Sin firma</span>'}<small>${esc(n)}</small><div class="actions"><button type="button" class="ghost" data-a="firmar" data-quien="${k}">✍️ ${p.firmas?.[k] ? 'Firmar de nuevo' : 'Firmar'}</button>${p.firmas?.[k] ? `<button type="button" class="ghost" data-a="sinfirma" data-quien="${k}">Quitar</button>` : ''}</div></div>`;

  const cuerpoEnergizado = () => {
    const ch = choquePermiso(p);
    const e = Number(String(p.energia).replace(',', '.'));
    const sug = p.metodoArco === 'energia' ? (e > 0 ? eppPorEnergia(e) : null) : null;
    const cat = p.metodoArco === 'categoria' ? EPP_CATEGORIA[p.categoria?.match(/\d/)?.[0]] : null;
    return `<p class="warn">Trabajar con tensión es una excepción: solo si desenergizar crea un riesgo mayor (por ejemplo, apaga equipos de soporte vital o alarmas) o si la tarea lo exige (medir, diagnosticar). Que sea más rápido no es justificación.</p>
      <div class="g2">${f('horaInicio', 'Hora de inicio', 'type="time"')}${f('horaFin', 'Hora de término', 'type="time"')}</div>
      ${f('ejecutores', 'Personas calificadas que ejecutan')}
      ${area('trabajo', '1. Trabajo a realizar', 'Ej: medir corrientes y tensiones en el TG para diagnóstico')}
      ${area('justificacion', '2. Por qué no se puede desenergizar', 'Ej: el tablero alimenta equipos de soporte vital')}
      ${area('practicas', '3. Prácticas de trabajo seguro', 'Ej: herramientas aisladas 1000 V, una mano a la vez, cubrir partes energizadas cercanas, vigía')}
      <h3>4. Riesgo de choque</h3>
      <div class="g2">${f('V', 'Tensión (V)', 'inputmode="decimal"')}<label class="chk"><input type="checkbox" data-p="cc" ${p.cc ? 'checked' : ''}> Corriente continua</label></div>
      <p class="note" id="pchoque">${ch ? `Límite limitado ${ch.limitado} · restringido ${ch.restringido}${ch.guante ? ` · guantes ${ch.guante}` : ''}` : 'Escribe la tensión.'}</p>
      <h3>5. Riesgo de arco</h3>
      <div class="seg">${[['energia', 'Energía incidente'], ['categoria', 'Categoría por tabla']].map(([k, l]) => `<button type="button" data-a="metodo" data-val="${k}" class="${p.metodoArco === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${p.metodoArco === 'energia' ? f('energia', 'Energía incidente (cal/cm²)', 'inputmode="decimal" placeholder="Calcúlala en Energía incidente por arco"')
        : `<label class="field"><span>Categoría de EPP</span><select data-p="categoria"><option value="">Elegir…</option>${[1, 2, 3, 4].map((c) => `<option ${String(p.categoria).startsWith(`Categoría ${c}`) ? 'selected' : ''}>Categoría ${c} (${EPP_CATEGORIA[c].rating} cal/cm²)</option>`).join('')}</select><small>Solo si el equipo cabe en la tabla: ${CATEGORIAS_CA.length} tipos de equipo en <a href="#/arco-categoria">Categoría de EPP por tabla</a>.</small></label>`}
      ${f('limiteArco', 'Límite de arco', 'placeholder="Ej: 1,7 m"')}
      <p class="min"><a href="#/arco-energia">⚡ Calcular energía y límite de arco</a></p>
      ${area('epp', '6. EPP', 'Ropa con arc rating, careta o capucha, guantes aislantes clase…')}
      ${sug?.ratingMin || cat ? `<button type="button" class="linkbtn" data-a="eppsug">Escribir el EPP sugerido${sug?.ratingMin ? ` (arc rating ${sug.ratingMin} cal/cm²)` : ''}</button>` : ''}
      ${area('restriccion', '7. Cómo se impide el paso de personas no calificadas')}
      ${chk('charla', '8. Se hizo la charla previa con todo el personal')}
      <h3>Aprobación</h3>
      ${f('responsable.nombre', 'Responsable del trabajo')}
      <div class="g2">${f('autoriza.nombre', 'Quién autoriza')}${f('autoriza.cargo', 'Cargo', 'placeholder="Jefe de mantenimiento, propietario"')}</div>
      <div class="firmas">${firma('responsable', 'Responsable del trabajo')}${firma('autoriza', 'Autoriza')}</div>`;
  };

  const cuerpoBloqueo = () => `
      ${f('motivo', 'Motivo del bloqueo', 'placeholder="Ej: cambio de protección del circuito 4"')}
      <h3>1. Fuentes de energía</h3>
      <p class="note">Todas: red, generador, FV, UPS, baterías y condensadores. Un candado por punto de aislamiento.</p>
      ${p.fuentes.map((x, i) => `<div class="item" data-arr="fuentes" data-i="${i}"><div class="g2"><label><span>Fuente</span><input data-k="fuente" value="${esc(x.fuente)}" placeholder="Red Enel, FV, generador"></label><label><span>Punto de aislamiento</span><input data-k="punto" value="${esc(x.punto)}" placeholder="Interruptor general TG"></label></div>
        <div class="g2"><label><span>Candado N°</span><input data-k="candado" value="${esc(x.candado)}"></label><label class="chk"><input type="checkbox" data-k="verificado" ${x.verificado ? 'checked' : ''}> Ausencia de tensión verificada</label></div>
        <button type="button" class="del" data-a="quitar" aria-label="Quitar">✕</button></div>`).join('')}
      <button type="button" class="add" data-a="agregar" data-arr="fuentes">+ Fuente</button>
      <h3>2. Condición segura</h3>
      ${chk('energiaAcumulada', 'Energía acumulada liberada y energía no eléctrica bloqueada')}
      ${chk('tierraTemporal', 'Fases puestas a tierra (y en cortocircuito) antes de tocarlas (RIC N°17, 6.3.2.4: siempre)')}
      ${chk('zona', 'Zona delimitada y señalizada')}
      <h3>3. Candados por persona</h3>
      <p class="note">Cada persona que trabaja pone su propio candado y lo retira ella misma al terminar.</p>
      ${p.personas.map((x, i) => `<div class="item" data-arr="personas" data-i="${i}"><div class="g2"><label><span>Nombre</span><input data-k="nombre" value="${esc(x.nombre)}"></label><label><span>Candado N°</span><input data-k="candado" value="${esc(x.candado)}"></label></div>
        <div class="g2"><label><span>Puesto</span><input type="time" data-k="puesto" value="${esc(x.puesto)}"></label><label><span>Retirado</span><input type="time" data-k="retirado" value="${esc(x.retirado)}"></label></div>
        <div class="actions"><button type="button" class="ghost" data-a="hora" data-k="${x.puesto ? 'retirado' : 'puesto'}">🕘 ${x.puesto ? 'Retirar ahora' : 'Poner ahora'}</button></div>
        <button type="button" class="del" data-a="quitar" aria-label="Quitar">✕</button></div>`).join('')}
      <button type="button" class="add" data-a="agregar" data-arr="personas">+ Persona</button>
      <h3>4. Liberación</h3>
      ${chk('liberacion.herramientas', 'Herramientas, puentes y materiales retirados; tapas puestas')}
      ${chk('liberacion.tierras', 'Tierras temporales retiradas')}
      ${chk('liberacion.personal', 'Personal fuera de la zona y avisado')}
      ${f('liberacion.hora', 'Hora de energización', 'type="time"')}
      ${f('responsable.nombre', 'Responsable del bloqueo')}
      <div class="firmas">${firma('responsable', 'Responsable del bloqueo')}${firma('libera', 'Libera y energiza')}</div>`;

  const render = () => {
    const fal = faltantes(p);
    host.innerHTML = `<form class="calc wiz vf" autocomplete="off" onsubmit="return false">
      <p class="note">${T.sub}. Todo se guarda solo.</p>
      <div class="g2">${f('numero', 'N°')}<label class="field"><span>Fecha</span><input type="date" data-p="fecha" value="${esc(p.fecha)}"></label></div>
      ${f('cliente.nombre', 'Cliente o instalación')}${f('cliente.direccion', 'Dirección')}
      ${f('equipo', 'Equipo o circuito', 'placeholder="Ej: TG, CCM 2, circuito 4 del TDA"')}${f('ubicacion', 'Ubicación', 'placeholder="Sala eléctrica piso 1"')}
      ${p.tipo === 'energizado' ? cuerpoEnergizado() : cuerpoBloqueo()}
    </form>
    <p class="${fal.length ? 'warn' : 'note'}" id="pfal">${fal.length ? `Falta: ${fal.join(', ')}.` : '✓ Documento completo.'}</p>
    <div class="actions sticky"><button type="button" data-a="pdf">📄 Descargar PDF</button><button type="button" class="ghost" data-a="share">Compartir</button></div>
    <p id="pmsg" class="note"></p>
    <div class="actions"><button type="button" class="ghost" data-a="dup">Duplicar</button><button type="button" class="ghost danger" data-a="del">Eliminar</button></div>`;
  };
  const keep = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  const actualizarFaltan = () => { const fal = faltantes(p); const el = host.querySelector('#pfal'); if (el) { el.className = fal.length ? 'warn' : 'note'; el.textContent = fal.length ? `Falta: ${fal.join(', ')}.` : '✓ Documento completo.'; } };

  const alCambiar = (e) => {
    const t = e.target;
    const item = t.closest('[data-arr]');
    if (item && t.dataset.k) { p[item.dataset.arr][item.dataset.i][t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; guardar(); actualizarFaltan(); return; }
    if (!t.dataset.p) return;
    setP(p, t.dataset.p, t.type === 'checkbox' ? t.checked : t.value); guardar();
    if (t.dataset.p === 'V' || t.dataset.p === 'cc') { const ch = choquePermiso(p); const el = host.querySelector('#pchoque'); if (el) el.textContent = ch ? `Límite limitado ${ch.limitado} · restringido ${ch.restringido}${ch.guante ? ` · guantes ${ch.guante}` : ''}` : 'Escribe la tensión.'; }
    if (e.type === 'change' && (t.dataset.p === 'energia' || t.dataset.p === 'categoria')) keep(); else actualizarFaltan();
  };
  host.addEventListener('input', alCambiar);
  host.addEventListener('change', alCambiar);
  let confirmar = false;
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'metodo') { p.metodoArco = b.dataset.val; guardar(); keep(); }
    if (a === 'agregar') { p[b.dataset.arr].push(b.dataset.arr === 'fuentes' ? { fuente: '', punto: '', candado: '', verificado: false } : { nombre: '', candado: '', puesto: '', retirado: '' }); guardar(); keep(); }
    if (a === 'quitar') { const it = b.closest('[data-arr]'); p[it.dataset.arr].splice(Number(it.dataset.i), 1); guardar(); keep(); }
    if (a === 'hora') { const it = b.closest('[data-arr]'); p.personas[it.dataset.i][b.dataset.k] = ahora(); guardar(); keep(); }
    if (a === 'eppsug') {
      const e2 = Number(String(p.energia).replace(',', '.'));
      const s = p.metodoArco === 'energia' ? eppPorEnergia(e2) : null;
      const c = EPP_CATEGORIA[p.categoria?.match(/\d/)?.[0]];
      const ch = choquePermiso(p);
      const lista = s ? [`Ropa con arc rating mínimo ${s.ratingMin} cal/cm²`, ...s.items] : c ? [...c.ropa, ...c.equipo] : [];
      if (ch?.guante) lista.push(`Guantes aislantes ${ch.guante} con protector de cuero`);
      p.epp = lista.join('; '); guardar(); keep();
    }
    if (a === 'firmar') {
      const quien = b.dataset.quien;
      const fr = await pedirFirma({ titulo: { responsable: 'Firma del responsable', autoriza: 'Firma de quien autoriza', libera: 'Firma de quien libera y energiza' }[quien] });
      if (fr) { p.firmas ??= {}; p.firmas[quien] = fr; if (!guardar()) delete p.firmas[quien]; keep(); }
    }
    if (a === 'sinfirma') { delete p.firmas?.[b.dataset.quien]; guardar(); keep(); }
    if (a === 'pdf' || a === 'share') accionPDF(a);
    if (a === 'dup') {
      const n = structuredClone(p); n.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); n.fecha = hoy(); n.firmas = {}; n.numero = '';
      if (n.tipo === 'bloqueo') { n.personas.forEach((x) => { x.puesto = ''; x.retirado = ''; }); n.fuentes.forEach((x) => { x.verificado = false; }); n.liberacion = { herramientas: false, personal: false, tierras: false, hora: '' }; } else n.charla = false;
      db.permisos.push(n); guardar(); location.hash = `#/permisos/${n.id}`;
    }
    if (a === 'del') {
      if (!confirmar) { confirmar = true; b.textContent = 'Toca de nuevo para eliminar'; setTimeout(() => { confirmar = false; if (b.isConnected) b.textContent = 'Eliminar'; }, 4000); return; }
      db.permisos = db.permisos.filter((x) => x.id !== p.id); guardar(); location.hash = '#/permisos';
    }
  });

  async function accionPDF(modo) {
    msg('Generando PDF…');
    let blob;
    try { blob = (await generarPDFPermiso(p, perfil())).output('blob'); } catch (err) { console.error(err); msg('No se pudo generar el PDF. Abre la app con internet una vez para descargar el generador.'); return; }
    const nombre = nombreArchivoPermiso(p);
    if (esNativo()) {
      try {
        if (modo === 'share') { await compartirArchivo(blob, nombre, T.titulo); msg('Listo.'); return; }
        await guardarArchivo(blob, nombre); msg(`PDF guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}).`);
      } catch (err) { console.error(err); try { await compartirArchivo(blob, nombre, T.titulo); msg('Elige dónde guardar o enviar el PDF.'); } catch { msg('No se pudo guardar el PDF.'); } }
      return;
    }
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if (modo === 'share' && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: T.titulo }); msg('Listo.'); return; } catch (err) { if (err.name === 'AbortError') { msg(''); return; } }
    }
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a'); el.href = url; el.download = nombre; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(`PDF descargado: ${nombre}`);
  }

  render();
}
