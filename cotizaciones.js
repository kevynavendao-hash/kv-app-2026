// Interfaz de la sección "Cotizaciones": historial, editor, mis datos y lista de precios.
import {
  GRUPOS, UNIDADES, TIPOS_TRABAJO, tipoTrabajoDe, ESTADOS, MODALIDADES, PLANTILLAS, CONDICIONES_DEFECTO, RETENCION_DEFECTO, actualizarRetencion,
  totales, pesos, validarRut, formatearRut, limpiarRut, nuevaCotizacion, nuevoId, materialesDesdeInstalacion, aplicarPrecios,
  CATEGORIAS_MO, TARIFAS_MO, RECARGOS_DEFECTO, VALOR_HORA_DEFECTO, valorHora, brutoParaLiquido, preciosDesdeTarifas,
  CATEGORIAS_MAT, catDe, agregarComunes, coincideMaterial,
} from './cotizacion.js';
import { calcularInstalacion } from './instalacion.js';
import { estimacionDesdeEstado } from './plano.js';
import { paramsDesdeEstado } from './asistente.js';
import { generarPDF, nombreArchivo, fechaLarga, sumarDias } from './pdf-cotizacion.js';
import { esNativo, guardarArchivo, compartirArchivo, abrirExterno } from './nativo.js';
import { obrasDeCliente, obraDeCotizacion } from './cobros-ui.js';
import { montarSeccionesFicha, avisosHTML } from './ficha-ui.js';
import { sincronizar, revisarCotizacion, textoCambios, porDesc, nivel } from './bodega.js';
import { leerBodega, guardarBodega, cantTxt } from './bodega-ui.js';
import { armados, proyectoParaCotizar, itemsCotizacion, unilinealInstalacion } from './armador-ui.js';
import { tablerosDesdeInstalacion } from './armador.js';

const KEY = 'ric-cotiz-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const numCLP = (v) => {
  const s = String(v ?? '').replace(/[$\s.]/g, '').replace(',', '.');
  if (s === '') return '';
  const n = Number(s);
  return Number.isFinite(n) ? n : '';
};
const numDec = (v) => { const s = String(v ?? '').trim().replace(',', '.'); if (s === '') return ''; const n = Number(s); return Number.isFinite(n) ? n : ''; };
const miles = (n) => (n === '' || n == null ? '' : Number(n).toLocaleString('es-CL'));

function cargar() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
let db = iniciar(cargar());
function iniciar(d) {
  d.perfil ??= { siguiente: 1, validez: 15, modalidad: 'factura', retencion: RETENCION_DEFECTO, condiciones: CONDICIONES_DEFECTO };
  actualizarRetencion(d.perfil);
  d.cotizaciones ??= [];
  d.precios ??= [];
  d.tarifas ??= structuredClone(TARIFAS_MO);
  d.recargos ??= structuredClone(RECARGOS_DEFECTO);
  d.valorHora ??= { ...VALOR_HORA_DEFECTO };
  d.clientes ??= [];
  return d;
}
// Precios de tu lista y de tus tarifas, para sugerir al escribir un ítem (tu lista tiene prioridad)
function fuentes() {
  const vistos = new Set(); const out = [];
  for (const x of [...db.precios, ...db.tarifas.map((t) => ({ desc: t.desc, unidad: t.unidad, precio: t.precio, grupo: t.grupo || 'mo', tarifa: t.id }))]) {
    const k = String(x.desc || '').trim().toLowerCase();
    if (!k || vistos.has(k)) continue; vistos.add(k); out.push(x);
  }
  return out;
}
const conPrecios = (items) => aplicarPrecios(preciosDesdeTarifas(items, db.tarifas), db.precios);
// A dónde vuelve el botón ‹ desde "Tarifas de mano de obra" si se abrió desde una cotización
let volver = null;
export const destinoAtras = () => { const v = volver; volver = null; return v || '#/cotizaciones'; };
// Cotización abierta en el editor: al guardar se deja la bodega al día con ella (si la bodega está activa)
let enEdicion = null;
const guardar = () => { enEdicion?.(); try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { alert('No hay espacio para guardar. Prueba con un logo más liviano.'); } };

export function rutaCotizaciones(app, sub, ctx) {
  db = iniciar(cargar());
  enEdicion = null;
  if (sub !== 'tarifas') volver = null;
  if (!sub) return lista(app, ctx);
  if (sub === 'perfil') return perfil(app, ctx);
  if (sub === 'precios') return precios(app, ctx);
  if (sub === 'tarifas') return tarifas(app, ctx);
  if (sub === 'nueva') { const c = crearNueva(); location.replace(`#/cotizaciones/${c.id}`); return; } // desde el buscador del inicio
  const c = db.cotizaciones.find((x) => x.id === sub);
  if (!c) { location.hash = '#/cotizaciones'; return; }
  return editor(app, c, ctx);
}

// ---------- Historial ----------
function lista(app, ctx) {
  ctx.setTitle('Cotizaciones');
  const p = db.perfil;
  const sinPerfil = !p.nombre && !p.empresa;
  const cs = [...db.cotizaciones].sort((a, b) => (b.fecha + b.numero).localeCompare(a.fecha + a.numero));
  app.innerHTML = `
    ${sinPerfil ? '<p class="example">Primero completa <b>Mis datos</b> (nombre, RUT, licencia SEC, contacto y logo). Aparecerán en todas tus cotizaciones.</p>' : ''}
    <div class="actions"><button type="button" id="nueva">+ Nueva cotización</button></div>
    <div class="actions"><a class="btn ghost" href="#/cotizaciones/perfil">Mis datos</a><a class="btn ghost" href="#/cotizaciones/precios">📦 Mis materiales y precios (${db.precios.length})</a></div>
    <div class="actions"><a class="btn ghost" href="#/clientes">👥 Mis clientes (${db.clientes.length})</a><a class="btn ghost" href="#/cobros">💵 Cobros</a><a class="btn ghost" href="#/respaldo">💾 Respaldo</a></div>
    <a class="result cot tar-link" href="#/partidas"><b>🧮 ¿Cuánto cobrar? Cotizar por partidas</b><small>Zanja por metro, puntos, tableros, empalmes, cargadores, solar, puesta a tierra, motores y más, con las exigencias del RIC. Crea la cotización con un toque.</small></a>
    <a class="result cot tar-link" href="#/cotizaciones/tarifas"><b>💲 Tarifas de mano de obra y valor hora</b><small>Precios de referencia para puntos embutidos o a la vista, tableros, visitas, mantenciones y reparaciones, recargos, y cuánto cobrar por hora.</small></a>
    <section class="cotiz-lista">
      ${cs.length ? cs.map((c) => {
        const tot = totales(c, p);
        return `<a class="result cot" href="#/cotizaciones/${c.id}">
          <div class="cot-h"><b>N° ${esc(c.numero)}</b><span class="est est-${c.estado}">${ESTADOS[c.estado] || c.estado}</span></div>
          <div>${esc(c.cliente?.nombre || 'Sin cliente')} · ${esc(c.tipoTrabajo)}</div>
          <div class="cot-f"><small>${fechaLarga(c.fecha)}</small><b>${pesos(tot.total)}</b></div></a>`;
      }).join('') : '<p class="placeholder">Aún no tienes cotizaciones.</p>'}
    </section>
    <p class="disclaimer">Las cotizaciones se guardan solo en este equipo. Para no perderlas, haz un <a href="#/respaldo">respaldo</a> de tus datos y guárdalo en el PC o en Drive.</p>`;
  app.querySelector('#nueva').onclick = () => { location.hash = `#/cotizaciones/${crearNueva().id}`; };
}
function crearNueva() {
  const c = nuevaCotizacion(db.perfil, db.perfil.siguiente || 1);
  db.perfil.siguiente = (db.perfil.siguiente || 1) + 1;
  db.cotizaciones.push(c); guardar();
  return c;
}
// Clientes y cotizaciones guardados, para el buscador del inicio
export function datosParaBuscar() { const d = iniciar(cargar()); return { clientes: d.clientes, cotizaciones: d.cotizaciones }; }

// ---------- Mis datos ----------
function perfil(app, ctx) {
  ctx.setTitle('Mis datos');
  const p = db.perfil;
  const campo = (k, l, extra = '') => `<label class="field"><span>${l}</span><input data-k="${k}" value="${esc(p[k])}" ${extra}></label>`;
  app.innerHTML = `<form class="calc wiz" autocomplete="off">
    <h3>Instalador o empresa</h3>
    ${campo('empresa', 'Nombre de fantasía o razón social (opcional)')}
    ${campo('nombre', 'Nombre del instalador')}
    ${campo('rut', 'RUT', 'inputmode="text" placeholder="12.345.678-9"')}<small id="rutmsg" class="min"></small>
    ${campo('licencia', 'Licencia SEC (clase y número)', 'placeholder="Clase D N° 12345"')}
    ${campo('telefono', 'Teléfono', 'inputmode="tel" placeholder="+56 9 1234 5678"')}
    ${campo('email', 'Correo', 'inputmode="email"')}
    ${campo('direccion', 'Dirección')}
    ${campo('comuna', 'Comuna y ciudad')}
    <label class="field"><span>Logo (opcional)</span><input type="file" id="logo" accept="image/*"></label>
    <div id="logoprev">${p.logo ? `<img src="${p.logo}" alt="Logo" class="logo-prev"><button type="button" id="quitarlogo" class="del">Quitar logo</button>` : ''}</div>
    <h3>Valores por defecto</h3>
    <label class="field"><span>Validez de la cotización (días)</span><input data-k="validez" inputmode="numeric" value="${esc(p.validez)}"></label>
    <label class="field"><span>Modalidad de cobro</span><select data-k="modalidad">${Object.entries(MODALIDADES).map(([k, l]) => `<option value="${k}" ${p.modalidad === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="field"><span>Retención boleta de honorarios (%)</span><input data-k="retencion" inputmode="decimal" value="${esc(String(p.retencion ?? RETENCION_DEFECTO).replace('.', ','))}"><small>${String(RETENCION_DEFECTO).replace('.', ',')}% para boletas emitidas en ${new Date().getFullYear()} (Ley 21.133: 16% en 2027 y 17% desde 2028). Revisa la tasa vigente en el SII.</small></label>
    <label class="field"><span>Próximo número de cotización</span><input data-k="siguiente" inputmode="numeric" value="${esc(p.siguiente)}"></label>
    <label class="field"><span>Condiciones (una por línea)</span><textarea data-k="condiciones" rows="8">${esc(p.condiciones)}</textarea></label>
    <p class="note">Se guarda automáticamente.</p>
  </form>`;
  const rutmsg = app.querySelector('#rutmsg');
  const chkRut = () => { rutmsg.textContent = p.rut ? (validarRut(p.rut) ? `✓ RUT válido: ${formatearRut(p.rut)}` : '✗ RUT no válido, revisa el dígito verificador') : ''; };
  chkRut();
  app.querySelector('form').addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!k) return;
    let v = e.target.value;
    if (k === 'validez' || k === 'siguiente') v = Number(v) || '';
    if (k === 'retencion') v = numDec(v);
    p[k] = v; guardar(); if (k === 'rut') chkRut();
  });
  app.querySelector('#logo').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    p.logo = await reducirImagen(f, 400); guardar(); perfil(app, ctx);
  };
  const q = app.querySelector('#quitarlogo'); if (q) q.onclick = () => { delete p.logo; guardar(); perfil(app, ctx); };
}

function reducirImagen(file, max) {
  return new Promise((ok, err) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const g = cv.getContext('2d');
      const png = /png|svg/.test(file.type);
      if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
      g.drawImage(img, 0, 0, cv.width, cv.height);
      ok(png ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.85));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = err;
    img.src = URL.createObjectURL(file);
  });
}

// ---------- Lista de precios ----------
function precios(app, ctx) {
  ctx.setTitle('Mis materiales y precios');
  let q = '';
  const fila = (x, i) => `<div class="rec" data-i="${i}">
      <div class="rec-h"><input data-k="desc" value="${esc(x.desc)}" placeholder="Descripción"><button type="button" class="del" data-del aria-label="Quitar">✕</button></div>
      <div class="g3">
        <label><span>Categoría</span><select data-k="cat">${Object.entries(CATEGORIAS_MAT).map(([k, l]) => `<option value="${k}" ${catDe(x) === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label><span>Unidad</span><select data-k="unidad">${UNIDADES.map((u) => `<option ${x.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
        <label><span>Precio neto $</span><input data-k="precio" inputmode="numeric" value="${miles(x.precio)}" placeholder="sin precio"></label>
      </div></div>`;
  const listaHTML = () => {
    const xs = db.precios.map((x, i) => [x, i]).filter(([x]) => !q || coincideMaterial(x, q));
    if (!db.precios.length) return '<p class="placeholder">Tu lista está vacía. Carga los materiales comunes o agrégalos uno a uno. También puedes guardar los precios desde una cotización.</p>';
    if (!xs.length) return '<p class="placeholder">Ningún material coincide con la búsqueda.</p>';
    return Object.entries(CATEGORIAS_MAT).map(([k, l]) => {
      const de = xs.filter(([x]) => catDe(x) === k);
      return de.length ? `<details ${q || de.length <= 12 ? 'open' : ''}><summary>${l} (${de.length})</summary>${de.map(([x, i]) => fila(x, i)).join('')}</details>` : '';
    }).join('');
  };
  const sinPrecio = () => db.precios.filter((x) => x.precio === '' || x.precio == null).length;
  const render = () => {
    app.innerHTML = `<form class="calc" autocomplete="off">
      <p class="note">Tu base de materiales y mano de obra. Al escribir un ítem en una cotización la app te los sugiere y completa el precio, y con <b>📦 Agregar materiales de mi lista</b> los eliges con cantidades. Los precios de mano de obra por punto, visita u hora están en <a href="#/cotizaciones/tarifas">Tarifas de mano de obra</a>.</p>
      <label class="field"><span>Buscar</span><input id="qmat" type="search" value="${esc(q)}" placeholder="Ej: diferencial, tubería 20, THHN"></label>
      ${db.precios.length ? `<p class="min">${db.precios.length} ítems${sinPrecio() ? ` · ${sinPrecio()} sin precio` : ''}</p>` : ''}
      <div id="lmat">${listaHTML()}</div>
      <button type="button" class="add" id="addp">+ Agregar material</button>
      <button type="button" class="add" id="comunes">📦 Cargar materiales comunes (conductores, tuberías, protecciones…)</button>
      <p id="pmsg" class="note"></p>
    </form>`;
    bind();
  };
  function bind() {
    const form = app.querySelector('form');
    form.addEventListener('input', (e) => {
      if (e.target.id === 'qmat') { q = e.target.value; app.querySelector('#lmat').innerHTML = listaHTML(); return; }
      const r = e.target.closest('[data-i]'); if (!r || !e.target.dataset.k || e.target.tagName === 'SELECT') return;
      const k = e.target.dataset.k;
      db.precios[r.dataset.i][k] = k === 'precio' ? numCLP(e.target.value) : e.target.value; guardar();
    });
    form.addEventListener('change', (e) => {
      const r = e.target.closest('[data-i]'); if (!r || e.target.tagName !== 'SELECT') return;
      const x = db.precios[r.dataset.i]; const k = e.target.dataset.k;
      x[k] = e.target.value;
      if (k === 'cat') { x.grupo = x.cat === 'mo' ? 'mo' : x.cat === 'otros' ? 'otros' : 'mat'; guardar(); keepY(render); return; }
      guardar();
    });
    form.addEventListener('focusout', (e) => { if (e.target.dataset?.k === 'precio') e.target.value = miles(numCLP(e.target.value)); });
    form.addEventListener('click', (e) => {
      if (e.target.matches('[data-del]')) { db.precios.splice(e.target.closest('[data-i]').dataset.i, 1); guardar(); keepY(render); }
    });
    app.querySelector('#addp').onclick = () => { db.precios.push({ desc: '', unidad: 'un', precio: '', grupo: 'mat', cat: 'varios' }); guardar(); q = ''; render(); app.querySelector('[data-i]:last-of-type input')?.focus(); const xs = app.querySelectorAll('[data-k=desc]'); xs[xs.length - 1]?.focus(); };
    app.querySelector('#comunes').onclick = () => {
      const n = agregarComunes(db.precios); guardar(); render();
      app.querySelector('#pmsg').textContent = n ? `Se agregaron ${n} materiales comunes sin precio. Completa tus precios y borra los que no uses.` : 'Ya tienes todos los materiales comunes en tu lista.';
    };
  }
  const keepY = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };
  render();
}

// ---------- Tarifas de mano de obra, recargos y valor hora ----------
const rango = (t) => (t.min || t.max ? `${pesos(t.min)} a ${pesos(t.max)}` : '');
const pct = (n) => String(n ?? '').replace('.', ',');

function tarifas(app, ctx) {
  ctx.setTitle('Tarifas de mano de obra');
  const v = db.valorHora;
  const filaT = (t, i) => {
    const fuera = t.min && t.max && t.precio !== '' && (t.precio < t.min * 0.7 || t.precio > t.max * 1.5);
    return `<div class="rec" data-t="${i}">
      <div class="rec-h"><textarea data-k="desc" rows="${Math.min(3, Math.max(1, Math.ceil(String(t.desc || '').length / 38)))}" placeholder="Trabajo">${esc(t.desc)}</textarea><button type="button" class="del" data-del aria-label="Quitar">✕</button></div>
      ${rango(t) ? `<small class="tref">Referencia de mercado: ${rango(t)} por ${esc(t.unidad)}</small>` : ''}
      <div class="g2">
        <label><span>Unidad</span><select data-k="unidad">${UNIDADES.map((u) => `<option ${t.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
        <label><span>Mi precio $</span><input data-k="precio" inputmode="numeric" value="${miles(t.precio)}"></label>
      </div>
      ${fuera ? '<small class="warn-s">Muy lejos del rango de referencia: revisa que esté bien escrito.</small>' : ''}
    </div>`;
  };
  const cats = Object.entries(CATEGORIAS_MO).map(([ck, cn]) => {
    const ts = db.tarifas.map((t, i) => [t, i]).filter(([t]) => (CATEGORIAS_MO[t.cat] ? t.cat : 'propias') === ck);
    if (!ts.length && ck !== 'propias') return '';
    return `<h3>${cn}</h3>${ts.map(([t, i]) => filaT(t, i)).join('')}${ck === 'propias' ? '<button type="button" class="add" id="addt">+ Agregar tarifa propia</button>' : ''}`;
  }).join('');
  const gIn = (k, l) => `<label><span>${l}</span><input data-v="${k}" inputmode="numeric" value="${miles(v[k])}"></label>`;

  app.innerHTML = `<form class="calc wiz" autocomplete="off">
    <p class="example">Valores de referencia del mercado en Chile (2026), <b>solo mano de obra, sin materiales</b>. No son un arancel oficial: la SEC no fija precios. Ajusta <b>Mi precio</b> según tu zona, tu experiencia y lo que realmente te demoras. Se guarda en este teléfono.</p>

    <details class="guia" open><summary><b>¿Cuánto cobrar por hora?</b></summary>
      <p class="note">Valor hora = (lo que quieres ganar al mes + tus gastos del mes) ÷ horas que realmente cobras al mes.</p>
      <label class="field"><span>Lo que quieres ganar al mes, para ti ($)</span><input data-v="ingreso" inputmode="numeric" value="${miles(v.ingreso)}"></label>
      <div class="field"><span>Gastos del mes ($)</span>
        <div class="g2 gastos">${gIn('vehiculo', 'Vehículo, combustible y TAG')}${gIn('herramientas', 'Herramientas e instrumentos')}${gIn('telefono', 'Teléfono e internet')}${gIn('otros', 'Contador, seguros, publicidad')}</div>
      </div>
      <label class="field"><span>Horas facturables al mes</span><input data-v="horas" inputmode="numeric" value="${miles(v.horas)}">
        <small>100 es una meta realista al empezar. Un mes tiene unas 180 horas hábiles, pero parte se va en traslados, compras de materiales, cotizar y trámites, y esas horas no las paga nadie.</small></label>
      <div id="vh" class="result"></div>
      <div class="actions"><button type="button" id="aplicarvh">Usar en mi hora técnica, visita y jornada</button></div>
    </details>

    <details class="guia"><summary><b>Consejos para cobrar</b></summary><ul class="small">
      <li><b>Cobra siempre la visita.</b> Incluye traslado y diagnóstico. Si el cliente acepta el trabajo, puedes descontarla del total.</li>
      <li><b>Embutido cuesta más que a la vista:</b> hay que picar, pasar la tubería, tapar y limpiar. En tabique de volcanita o madera queda entre medio.</li>
      <li><b>Instalaciones nuevas, por punto</b> (cada centro, enchufe o interruptor). <b>Fallas, por hora</b>, porque no sabes cuánto demorarás: cobra la visita y cada hora adicional.</li>
      <li><b>Compara con tu valor hora:</b> si un punto embutido te toma 1,5 horas y tu hora vale $ 15.000, el punto no debería bajar de $ 22.500.</li>
      <li><b>El TE1 va en una línea aparte.</b> Ante la SEC, quien declara es el responsable de la instalación, y ese trabajo de oficina se cobra.</li>
      <li><b>Los recargos se avisan antes de ir</b>, no al llegar: altura, urgencia o fin de semana.</li>
      <li>Revisa si el trabajo cabe en tu clase de licencia SEC. Si no cabe, el precio debe incluir a quien sí puede firmarlo.</li>
    </ul></details>

    <h3>Recargos sobre la mano de obra</h3>
    <p class="note">Los activas en cada cotización y se suman como porcentaje del subtotal de mano de obra.</p>
    ${db.recargos.map((r, i) => `<div class="rec" data-r="${i}">
      <div class="rec-h"><textarea data-k="nombre" rows="${Math.min(3, Math.max(1, Math.ceil(String(r.nombre || '').length / 38)))}" placeholder="Recargo">${esc(r.nombre)}</textarea><button type="button" class="del" data-delr aria-label="Quitar">✕</button></div>
      <label class="field pct"><span>Porcentaje (%)</span><input data-k="pct" inputmode="decimal" value="${pct(r.pct)}"></label></div>`).join('')}
    <button type="button" class="add" id="addr">+ Agregar recargo</button>

    ${cats}
    <div class="actions"><button type="button" id="reset" class="ghost">Restablecer valores de referencia</button></div>
    <p id="msg" class="note"></p>
  </form>`;

  const msg = (s) => { app.querySelector('#msg').textContent = s; };
  const keep = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };
  const pintarVH = () => {
    const r = valorHora(v);
    const ret = db.perfil.retencion ?? RETENCION_DEFECTO;
    app.querySelector('#vh').innerHTML = `<table class="kv">
      <tr><td>Gastos del mes</td><td>${pesos(r.gastos)}</td></tr>
      <tr><td>Visita mínima (1,5 h)</td><td>${pesos(r.visita)}</td></tr>
      <tr><td>Jornada (8 h)</td><td>${pesos(r.jornada)}</td></tr></table>
      <div class="big">${pesos(r.hora)} por hora</div>
      <p class="note">Si emites boleta de honorarios y quieres recibir ${pesos(r.hora)} líquidos por hora, cobra ${pesos(brutoParaLiquido(r.hora, ret))} brutos (retención de ${pct(ret)}%). La retención no se pierde: con ella pagas tus cotizaciones de salud y previsión en la Operación Renta.</p>`;
  };
  pintarVH();

  const form = app.querySelector('form');
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.v) { v[el.dataset.v] = numCLP(el.value); guardar(); pintarVH(); return; }
    const k = el.dataset.k; if (!k) return;
    const rt = el.closest('[data-t]'); const rr = el.closest('[data-r]');
    if (rt) { const t = db.tarifas[rt.dataset.t]; t[k] = k === 'precio' ? numCLP(el.value) : el.value; }
    else if (rr) { const r = db.recargos[rr.dataset.r]; r[k] = k === 'pct' ? numDec(el.value) : el.value; }
    guardar();
  });
  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.v || el.dataset.k === 'precio') el.value = miles(numCLP(el.value));
  });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('[data-del]')) { db.tarifas.splice(b.closest('[data-t]').dataset.t, 1); guardar(); keep(() => tarifas(app, ctx)); }
    if (b.matches('[data-delr]')) { db.recargos.splice(b.closest('[data-r]').dataset.r, 1); guardar(); keep(() => tarifas(app, ctx)); }
  });
  app.querySelector('#addt').onclick = () => { db.tarifas.push({ id: 'p_' + nuevoId(), cat: 'propias', desc: '', unidad: 'un', min: '', max: '', precio: '', grupo: 'mo' }); guardar(); keep(() => tarifas(app, ctx)); };
  app.querySelector('#addr').onclick = () => { db.recargos.push({ id: 'r_' + nuevoId(), nombre: '', pct: 20 }); guardar(); keep(() => tarifas(app, ctx)); };
  app.querySelector('#aplicarvh').onclick = () => {
    const r = valorHora(v);
    const set = (id, precio) => { const t = db.tarifas.find((x) => x.id === id); if (t) t.precio = precio; };
    set('hora', r.hora); set('visita', r.visita); set('jornada', r.jornada); guardar();
    keep(() => tarifas(app, ctx));
    msg(`Listo: hora técnica ${pesos(r.hora)}, visita ${pesos(r.visita)} y jornada ${pesos(r.jornada)}.`);
  };
  app.querySelector('#reset').onclick = () => {
    if (!confirm('¿Volver a los valores de referencia? Se reemplazan tus precios de la tabla y tus recargos. Tus tarifas propias se mantienen.')) return;
    db.tarifas = [...structuredClone(TARIFAS_MO), ...db.tarifas.filter((t) => !TARIFAS_MO.some((d) => d.id === t.id) && String(t.id).startsWith('p_'))];
    db.recargos = structuredClone(RECARGOS_DEFECTO); guardar(); tarifas(app, ctx);
  };
}

// ---------- Editor ----------
function editor(app, c, ctx) {
  ctx.setTitle(`Cotización N° ${c.numero}`);
  const p = db.perfil;
  c.cliente ??= {};
  // Bodega: descuenta lo que usa la cotización cuando queda aceptada y lo devuelve si cambia de estado
  const syncBodega = (op = {}) => { const b = leerBodega(); if (!b.activa) return []; const ch = sincronizar(b, c, op); if (ch.length) guardarBodega(b); return ch; };
  enEdicion = () => syncBodega();
  const itemHTML = (i, idx) => `<div class="item" data-i="${idx}">
      <div class="rec-h"><textarea data-k="desc" rows="${Math.min(4, Math.max(1, Math.ceil(String(i.desc || '').length / 34)))}" placeholder="Descripción del ítem">${esc(i.desc)}</textarea><button type="button" class="del" data-del="item" aria-label="Quitar">✕</button></div>
      <div class="sugs"></div>
      <div class="g4">
        <label><span>Unid.</span><select data-k="unidad">${UNIDADES.map((u) => `<option ${i.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
        <label><span>Cant.</span><input data-k="cant" inputmode="decimal" value="${esc(String(i.cant ?? '').replace('.', ','))}"></label>
        <label><span>Precio unit. $</span><input data-k="precio" inputmode="numeric" value="${miles(i.precio)}"></label>
        <label><span>Total</span><output class="it-tot">${pesos((Number(i.cant) || 0) * (Number(i.precio) || 0))}</output></label>
      </div></div>`;
  const grupoHTML = (g) => {
    const its = c.items.map((i, idx) => [i, idx]).filter(([i]) => (i.grupo || 'mat') === g);
    return `<h3>${GRUPOS[g]}</h3>${its.map(([i, idx]) => itemHTML(i, idx)).join('')}
      <button type="button" class="add" data-add="${g}">+ Agregar ${g === 'mat' ? 'material' : g === 'mo' ? 'mano de obra' : 'ítem'}</button>
      ${g === 'mo' ? recargosHTML() : ''}`;
  };
  c.recargos ??= [];
  const recargosHTML = () => {
    const lista = [...db.recargos, ...c.recargos.filter((r) => !db.recargos.some((x) => x.id === r.id))];
    if (!lista.length) return '';
    return `<div class="recq"><b>Recargos sobre la mano de obra</b>
      ${lista.map((r) => { const on = c.recargos.find((x) => x.id === r.id); return `<label class="chk"><input type="checkbox" data-rec="${esc(r.id)}" ${on ? 'checked' : ''}> ${esc(r.nombre || 'Recargo')} (+${pct((on || r).pct)}%)</label>`; }).join('')}
      <small class="min">Se calculan sobre el subtotal de mano de obra. Cambia los porcentajes en Tarifas de mano de obra.</small></div>`;
  };
  const cl = c.cliente;
  const cIn = (k, l, extra = '') => `<label class="field"><span>${l}</span><input data-c="${k}" value="${esc(cl[k])}" ${extra}></label>`;

  const render = () => {
    app.innerHTML = `<form class="calc wiz" autocomplete="off">
      <div class="g2">
        <label class="field"><span>N° cotización</span><input data-q="numero" value="${esc(c.numero)}"></label>
        <label class="field"><span>Estado</span><select data-q="estado">${Object.entries(ESTADOS).map(([k, l]) => `<option value="${k}" ${c.estado === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Fecha</span><input type="date" data-q="fecha" value="${esc(c.fecha)}"></label>
        <label class="field"><span>Validez (días)</span><input data-q="validez" inputmode="numeric" value="${esc(c.validez)}"></label>
      </div>
      <h3>Cliente</h3>
      ${db.clientes.length ? `<div class="plant"><select id="elegircl"><option value="">Elegir de mis clientes…</option>${[...db.clientes].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es')).map((x) => `<option value="${x.id}" ${c.clienteId === x.id ? 'selected' : ''}>${esc(x.nombre || 'Sin nombre')}${x.comuna ? ` · ${esc(x.comuna)}` : ''}</option>`).join('')}</select></div>` : ''}
      ${cIn('nombre', 'Nombre o razón social')}
      ${cIn('rut', 'RUT', 'placeholder="12.345.678-9"')}<small id="rutc" class="min"></small>
      ${cIn('direccion', 'Dirección de la obra')}
      ${cIn('comuna', 'Comuna')}
      <div class="g2">${cIn('telefono', 'Teléfono', 'inputmode="tel"')}${cIn('email', 'Correo', 'inputmode="email"')}</div>
      <button type="button" class="add" id="guardarcl">👥 ${c.clienteId && db.clientes.some((x) => x.id === c.clienteId) ? 'Actualizar en' : 'Guardar en'} mis clientes</button>
      <h3>Trabajo</h3>
      <label class="field"><span>Tipo de trabajo</span><select data-q="tipoTrabajo">${TIPOS_TRABAJO.map((t) => `<option ${c.tipoTrabajo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="field"><span>Descripción del trabajo</span><textarea data-q="descripcion" rows="4" placeholder="Qué se hará, dónde y con qué alcance">${esc(c.descripcion)}</textarea></label>
      <div class="plant">
        <select id="plant"><option value="">Agregar desde plantilla…</option>${Object.entries(PLANTILLAS).map(([k, x]) => `<option value="${k}">${x.nombre}</option>`).join('')}</select>
        <button type="button" id="addplant">Agregar</button>
      </div>
      <button type="button" class="add" id="importar">⬇ Importar materiales de "Nueva instalación"</button>
      <button type="button" class="add" id="tabproy">🗄️ Agregar el tablero del proyecto (dibujo, unilineal y equipos)</button>
      ${(c.tableros || []).length || (c.unilineales || []).length ? `<div class="cot-tabs"><p class="note">Dibujos en el PDF:</p>${(c.unilineales || []).map((u, i) => `<span class="chip">${esc(u.titulo || 'Diagrama unilineal')} <button type="button" class="link" data-quitar-uni="${i}" aria-label="Quitar ${esc(u.titulo || 'Diagrama unilineal')}">✕</button></span>`).join(' ')} ${(c.tableros || []).map((a, i) => `<span class="chip">Armado ${esc(a.nombre)} <button type="button" class="link" data-quitar-tab="${i}" aria-label="Quitar ${esc(a.nombre)}">✕</button></span>`).join(' ')}</div>` : ''}
      <button type="button" class="add" id="matl">📦 Agregar materiales de mi lista</button>
      <button type="button" class="add" id="tarif">🛠 Agregar mano de obra desde mis tarifas</button>
      <div id="picker"></div>
      ${Object.keys(GRUPOS).map(grupoHTML).join('')}
      <div id="bodbox"></div>
      <h3>Totales</h3>
      <div class="g2">
        <label class="field"><span>Modalidad</span><select data-q="modalidad">${Object.entries(MODALIDADES).map(([k, l]) => `<option value="${k}" ${c.modalidad === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Descuento (%)</span><input data-q="descuento" inputmode="decimal" value="${esc(String(c.descuento || '').replace('.', ','))}"></label>
      </div>
      <div id="tot" class="result"></div>
      <h3>Condiciones</h3>
      <label class="field"><span>Una por línea</span><textarea data-q="condiciones" rows="7">${esc(c.condiciones)}</textarea></label>
      <p class="aviso-ref">⚠️ Antes de generar el PDF, revisa cantidades, precios y datos del cliente: los materiales importados o estimados por la app pueden tener errores.</p>
    </form>
    <div class="actions sticky">
      <button type="button" id="pdf">📄 Generar PDF</button>
      <button type="button" id="share" class="ghost">Compartir</button>
      <button type="button" id="wsp" class="ghost">WhatsApp</button>
    </div>
    <div class="actions varias">
      <button type="button" id="guardarprecios" class="ghost">Guardar precios en mis materiales</button>
      <a class="btn ghost" href="#/cobros/nueva?cot=${c.id}">💵 ${obraDeCotizacion(c.id) ? 'Ver cobros' : 'Llevar cobros'}</a>
      <button type="button" id="dup" class="ghost">Duplicar</button>
      <button type="button" id="del" class="ghost danger">Eliminar</button>
    </div>
    <p id="msg" class="note"></p>`;
    pintarTotales(); chkRut(); bind();
  };

  const pintarTotales = () => {
    const t = totales(c, p);
    const fila = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td>${b}</td></tr>`;
    let h = Object.entries(GRUPOS).map(([g, n]) => (t.sub[g] ? fila(n.split(' (')[0], pesos(t.sub[g])) : '')
      + (g === 'mo' ? t.recargos.filter((r) => r.monto).map((r) => fila(`Recargo ${esc(String(r.nombre).split(' (')[0].toLowerCase())} (${pct(r.pct)}%)`, pesos(r.monto))).join('') : '')).join('');
    h += fila('Subtotal', pesos(t.subtotal));
    if (t.descuento) h += fila(`Descuento ${String(t.pctDesc).replace('.', ',')}%`, `- ${pesos(t.descuento)}`);
    if (t.modalidad === 'factura') h += fila('Neto', pesos(t.neto)) + fila('IVA 19%', pesos(t.iva));
    if (t.modalidad === 'honorarios') h += fila('Total bruto', pesos(t.bruto)) + fila(`Retención ${String(t.pctRet).replace('.', ',')}%`, `- ${pesos(t.retencion)}`) + fila('Líquido a recibir', pesos(t.liquido));
    const sinPrecio = c.items.filter((i) => i.desc && (i.precio === '' || i.precio == null)).length;
    document.getElementById('tot').innerHTML = `<table class="kv">${h}</table><div class="big">Total ${pesos(t.total)}</div>
      ${sinPrecio ? `<p class="warn">${sinPrecio} ítem${sinPrecio > 1 ? 's' : ''} sin precio.</p>` : ''}`;
    pintarBodega();
  };
  const pintarBodega = () => {
    const el = document.getElementById('bodbox'); if (!el) return;
    const b = leerBodega();
    if (!b.activa || !b.materiales.length) { el.innerHTML = ''; return; }
    const r = revisarCotizacion(b, c);
    if (!r.length) { el.innerHTML = '<p class="min">📦 Ningún material de esta cotización está en tu bodega (se enlazan por el mismo nombre).</p>'; return; }
    const faltan = r.filter((x) => x.falta);
    const descontada = c.estado === 'aceptada' && c.bodegaDesc;
    const pl = (n) => `${n} material${n === 1 ? '' : 'es'}`;
    el.innerHTML = `<div class="result bod-cot${faltan.length ? ' bod-falta' : ''}">
      <b>${faltan.length ? `⚠️ Falta stock en bodega de ${pl(faltan.length)}` : `📦 Hay stock en bodega para ${r.length === 1 ? 'el material' : `los ${r.length} materiales`} de tu bodega`}</b>
      <ul>${r.map((x) => `<li${x.falta ? ' class="warn"' : ''}>${esc(x.desc)}: usas ${cantTxt(x.cant)}, ${descontada ? 'tenías' : 'hay'} ${cantTxt(x.hay)} ${esc(x.unidad)}${x.falta ? ` · <b>faltan ${cantTxt(x.falta)}</b>` : x.bajoMin ? ` · <span class="warn-s">queda bajo el mínimo</span>` : ''}</li>`).join('')}</ul>
      <small class="min">${descontada ? 'Estos materiales ya se descontaron de la bodega. Si cambias el estado o eliminas la cotización, vuelven.'
        : c.estado === 'aceptada' ? 'Esta cotización se aceptó antes de activar la bodega, por eso no descontó materiales.' : 'Se descuentan de la bodega cuando marques la cotización como Aceptada.'}</small>
      ${c.estado === 'aceptada' && !c.bodegaDesc ? '<div class="actions"><button type="button" id="boddesc" class="ghost">Descontar ahora de la bodega</button></div>' : ''}
    </div>`;
    const bd = el.querySelector('#boddesc');
    if (bd) bd.onclick = () => { const ch = syncBodega({ forzar: true }); guardar(); pintarBodega(); msg(ch.length ? `Listo: ${textoCambios(ch)}.` : 'No había materiales que descontar.'); };
  };
  const chkRut = () => {
    const el = document.getElementById('rutc');
    if (el) el.textContent = cl.rut ? (validarRut(cl.rut) ? '✓ RUT válido' : '✗ RUT no válido') : '';
  };
  const msg = (s) => { const m = document.getElementById('msg'); if (m) m.textContent = s; };
  const keep = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };

  function bind() {
    const form = app.querySelector('form');
    form.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.c) { cl[el.dataset.c] = el.value; if (el.dataset.c === 'rut') chkRut(); }
      else if (el.dataset.q) {
        const k = el.dataset.q;
        c[k] = k === 'validez' ? (Number(el.value) || '') : k === 'descuento' ? numDec(el.value) : el.value;
        if (k === 'numero') ctx.setTitle(`Cotización N° ${c.numero}`);
        if (k === 'descuento' || k === 'modalidad') pintarTotales();
      } else {
        const row = el.closest('[data-i]'); if (!row || !el.dataset.k) return;
        const it = c.items[row.dataset.i]; const k = el.dataset.k;
        it[k] = k === 'precio' ? numCLP(el.value) : k === 'cant' ? numDec(el.value) : el.value;
        if (k === 'desc') {
          el.rows = Math.min(4, Math.max(1, Math.ceil(el.value.length / 34)));
          const q = el.value.trim().toLowerCase();
          const fs = fuentes();
          const ms = q.length < 2 ? [] : fs.filter((x) => x.desc.toLowerCase().includes(q) && x.desc.toLowerCase() !== q).slice(0, 4);
          row.querySelector('.sugs').innerHTML = ms.map((x) => `<button type="button" class="chip" data-sug="${fs.indexOf(x)}">${esc(x.desc)} · ${x.precio === '' || x.precio == null ? 'sin precio' : `${pesos(x.precio)}/${esc(x.unidad)}`}</button>`).join('');
        }
        row.querySelector('.it-tot').textContent = pesos((Number(it.cant) || 0) * (Number(it.precio) || 0));
        pintarTotales();
      }
      guardar();
    });
    form.addEventListener('change', (e) => {
      const el = e.target;
      if (el.tagName === 'SELECT' && el.dataset.q) {
        const antes = c.estado;
        c[el.dataset.q] = el.value;
        if (el.dataset.q === 'estado' && antes !== c.estado) {
          const ch = syncBodega({ forzar: c.estado === 'aceptada' });
          if (ch.length) msg(`📦 ${textoCambios(ch)}.`);
        }
        guardar(); pintarTotales(); return;
      }
      if (el.dataset.rec !== undefined) {
        const id = el.dataset.rec;
        if (el.checked) { const r = db.recargos.find((x) => x.id === id); if (r && !c.recargos.some((x) => x.id === id)) c.recargos.push({ id, nombre: r.nombre, pct: Number(r.pct) || 0 }); }
        else c.recargos = c.recargos.filter((x) => x.id !== id);
        guardar(); pintarTotales(); return;
      }
      if (el.dataset.k === 'unidad') { c.items[el.closest('[data-i]').dataset.i].unidad = el.value; guardar(); return; }
      if (el.dataset.k === 'precio') { el.value = miles(numCLP(el.value)); return; }
      if (el.dataset.k === 'desc') {
        const it = c.items[el.closest('[data-i]').dataset.i];
        const m = fuentes().find((x) => x.desc.trim().toLowerCase() === el.value.trim().toLowerCase());
        if (m) { if (it.precio === '' || it.precio == null) it.precio = m.precio; if (m.tarifa) it.tarifa = m.tarifa; it.unidad = m.unidad || it.unidad; if (it.cant === '' || it.cant == null) it.cant = 1; guardar(); keep(render); }
      }
      if (el.dataset.c === 'rut' && validarRut(el.value)) { cl.rut = formatearRut(el.value); el.value = cl.rut; guardar(); }
    });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sug) {
        const x = fuentes()[b.dataset.sug]; const it = c.items[b.closest('[data-i]').dataset.i];
        Object.assign(it, { desc: x.desc, unidad: x.unidad || it.unidad, precio: x.precio, grupo: it.grupo });
        if (x.tarifa) it.tarifa = x.tarifa; else delete it.tarifa;
        if (it.cant === '' || it.cant == null) it.cant = 1;
        guardar(); keep(render); return;
      }
      if (b.dataset.add) { c.items.push({ grupo: b.dataset.add, desc: '', unidad: b.dataset.add === 'mat' ? 'un' : 'gl', cant: 1, precio: '' }); guardar(); keep(render); }
      if (b.dataset.del === 'item') { c.items.splice(b.closest('[data-i]').dataset.i, 1); guardar(); keep(render); }
    });
    app.querySelector('#addplant').onclick = () => {
      const k = app.querySelector('#plant').value; if (!k) return;
      const pl = PLANTILLAS[k];
      c.items.push(...conPrecios(structuredClone(pl.items)));
      if (!c.descripcion) c.descripcion = pl.descripcion;
      if (pl.tipoTrabajo && c.tipoTrabajo === TIPOS_TRABAJO[0]) c.tipoTrabajo = pl.tipoTrabajo;
      guardar(); keep(render); msg(`Se agregaron ${pl.items.length} ítems de "${pl.nombre}". Completa los precios.`);
    };
    app.querySelector('#tabproy').onclick = () => {
      // Del Proyecto paso a paso o del Árbol de tableros; si no hay, el tablero de "Nueva instalación"
      let x = proyectoParaCotizar(ctx.state);
      if (!x) { const ti = tableroDeInstalacion(ctx.state.instalacion); if (ti) x = { tableros: ti.tableros, unilineal: ti.unilineal }; }
      if (!x?.tableros.length) { msg('Primero arma el proyecto en "Proyecto paso a paso", en el Árbol de tableros o en "Nueva instalación": de ahí salen los circuitos y protecciones.'); return; }
      const as = x.tableros;
      c.tableros = structuredClone(as);
      c.unilineales = x.unilineal ? [x.unilineal] : [];
      c.items = (c.items || []).filter((i) => i.origen !== 'tablero');
      c.items.push(...conPrecios(itemsCotizacion(as)));
      guardar(); keep(render); msg(`Se agregaron ${as.length > 1 ? `${as.length} tableros` : `el ${as[0].nombre}`}: el dibujo del armado${x.unilineal ? ' y el diagrama unilineal van' : ' va'} en el PDF y sus equipos quedaron en materiales. Completa los precios.`);
    };
    app.querySelectorAll('[data-quitar-tab]').forEach((b) => { b.onclick = () => { c.tableros.splice(Number(b.dataset.quitarTab), 1); guardar(); keep(render); }; });
    app.querySelectorAll('[data-quitar-uni]').forEach((b) => { b.onclick = () => { c.unilineales.splice(Number(b.dataset.quitarUni), 1); guardar(); keep(render); }; });
    app.querySelector('#importar').onclick = () => {
      const inst = ctx.state.instalacion;
      if (!inst || !(inst.recintos || []).length) { msg('Primero completa un proyecto en "Nueva instalación".'); return; }
      let r; const pr = paramsDesdeEstado(inst);
      try { r = calcularInstalacion(pr); } catch { msg('No se pudo calcular el proyecto de "Nueva instalación". Revísalo.'); return; }
      let plano = null;
      try { plano = estimacionDesdeEstado(inst, r); } catch (err) { console.error(err); }
      const x = conTableroDeInstalacion(inst, r, pr, plano);
      if (x.tableros.length) {
        c.items = (c.items || []).filter((i) => i.origen !== 'tablero');
        c.tableros = structuredClone(x.tableros); c.unilineales = x.unilineal ? [x.unilineal] : [];
      }
      c.items.push(...conPrecios(x.items));
      if (!c.descripcion) c.descripcion = x.descripcion;
      c.tipoTrabajo = tipoTrabajoDe(pr);
      guardar(); keep(render); msg(`Se importaron ${x.items.length} ítems con cantidades estimadas${plano ? ' (cable y canalización según el plano)' : ''}${x.tableros.length ? ', con el armado del tablero y el diagrama unilineal en el PDF' : ''}. La mano de obra usa tus tarifas por punto. Revisa cantidades y completa los precios de materiales.`);
    };
    const elegir = app.querySelector('#elegircl');
    if (elegir) elegir.onchange = () => {
      const x = db.clientes.find((k) => k.id === elegir.value); if (!x) return;
      for (const k of CAMPOS_CLIENTE) cl[k] = x[k] || '';
      c.clienteId = x.id; guardar(); keep(render); msg(`Datos de ${x.nombre} cargados.`);
    };
    app.querySelector('#guardarcl').onclick = () => {
      if (!String(cl.nombre || '').trim()) { msg('Escribe al menos el nombre del cliente.'); return; }
      let x = db.clientes.find((k) => k.id === c.clienteId) || db.clientes.find((k) => mismoCliente(k, c));
      const nuevo = !x;
      if (!x) { x = nuevoCliente(); db.clientes.push(x); }
      for (const k of CAMPOS_CLIENTE) x[k] = cl[k] || '';
      c.clienteId = x.id; guardar(); keep(render); msg(nuevo ? `${x.nombre} quedó en Mis clientes.` : `Datos de ${x.nombre} actualizados en Mis clientes.`);
    };
    app.querySelector('#tarif').onclick = () => abrirPicker();
    app.querySelector('#matl').onclick = () => abrirPickerMat();
    app.querySelector('#pdf').onclick = () => accionPDF('descargar');
    app.querySelector('#share').onclick = () => accionPDF('compartir');
    app.querySelector('#wsp').onclick = () => {
      const t = totales(c, p);
      const txt = [`*Cotización N° ${c.numero}*${p.empresa || p.nombre ? ` · ${p.empresa || p.nombre}` : ''}`,
        cl.nombre ? `Cliente: ${cl.nombre}` : null, `Trabajo: ${c.tipoTrabajo}`, c.descripcion || null,
        `*Total: ${pesos(t.total)}*${t.modalidad === 'factura' ? ' (IVA incluido)' : ''}`,
        `Válida hasta el ${fechaLarga(sumarDias(c.fecha, c.validez))}.`, 'Te envío el detalle en PDF.'].filter(Boolean).join('\n');
      let tel = String(cl.telefono || '').replace(/\D/g, '');
      if (tel.length === 9 && tel.startsWith('9')) tel = '56' + tel;
      abrirExterno(`https://wa.me/${tel}?text=${encodeURIComponent(txt)}`);
      if (c.estado === 'borrador') { c.estado = 'enviada'; guardar(); }
    };
    app.querySelector('#guardarprecios').onclick = () => {
      let n = 0;
      for (const i of c.items) {
        if (!i.desc || i.precio === '' || i.precio == null) continue;
        const t = i.tarifa && db.tarifas.find((x) => x.id === i.tarifa);
        if (t) { t.precio = i.precio; n++; continue; }
        const m = db.precios.find((x) => x.desc.trim().toLowerCase() === i.desc.trim().toLowerCase());
        if (m) Object.assign(m, { precio: i.precio, unidad: i.unidad, grupo: i.grupo }); else db.precios.push({ desc: i.desc, unidad: i.unidad, precio: i.precio, grupo: i.grupo });
        n++;
      }
      guardar(); msg(`${n} precio${n === 1 ? '' : 's'} guardado${n === 1 ? '' : 's'} en tus materiales y tus tarifas.`);
    };
    app.querySelector('#dup').onclick = () => {
      const d = { ...structuredClone(c), id: nuevoId(), numero: String(db.perfil.siguiente || 1).padStart(4, '0'), fecha: new Date().toISOString().slice(0, 10), estado: 'borrador' };
      delete d.bodegaDesc;
      db.perfil.siguiente = (db.perfil.siguiente || 1) + 1;
      db.cotizaciones.push(d); guardar(); location.hash = `#/cotizaciones/${d.id}`;
    };
    app.querySelector('#del').onclick = () => {
      if (!confirm(`¿Eliminar la cotización N° ${c.numero}? No se puede deshacer.${c.bodegaDesc && Object.keys(c.bodegaDesc).length ? ' Sus materiales vuelven a la bodega.' : ''}`)) return;
      syncBodega({ eliminada: true }); enEdicion = null;
      db.cotizaciones = db.cotizaciones.filter((x) => x.id !== c.id); guardar(); location.hash = '#/cotizaciones';
    };
  }


  // Selector de materiales de "Mis materiales y precios": busca, elige cantidades y agrégalos a la cotización
  function abrirPickerMat() {
    const box = app.querySelector('#picker');
    if (box.dataset.tipo === 'mat' && box.innerHTML) { box.innerHTML = ''; return; }
    box.dataset.tipo = 'mat';
    const sel = {};
    const bod = leerBodega();
    const enBodega = (x) => { if (!bod.activa) return ''; const m = porDesc(bod, x.desc); return m ? ` · <span class="${nivel(m) === 'ok' ? '' : 'warn'}">En bodega: ${cantTxt(m.stock)} ${esc(m.unidad)}</span>` : ''; };
    const filas = (q) => Object.entries(CATEGORIAS_MAT).map(([k, l]) => {
      const xs = db.precios.map((x, i) => [x, i]).filter(([x]) => x.desc && catDe(x) === k && (!q || coincideMaterial(x, q)));
      return xs.length ? `<details ${q || xs.length <= 8 ? 'open' : ''}><summary>${l} (${xs.length})</summary>${xs.map(([x, i]) => `<div class="pk" data-pk="${i}">
        <div class="pk-d">${esc(x.desc)}<small>${x.precio === '' || x.precio == null ? 'Sin precio' : `${pesos(x.precio)} / ${esc(x.unidad)}`}${enBodega(x)}</small></div>
        <div class="step"><button type="button" data-pm="-1" aria-label="Menos">−</button><input data-pq inputmode="decimal" placeholder="0" value="${sel[i] ? String(sel[i]).replace('.', ',') : ''}"><button type="button" data-pm="1" aria-label="Más">+</button></div>
      </div>`).join('')}</details>` : '';
    }).join('') || '<p class="placeholder">Ningún material coincide.</p>';
    if (!db.precios.length) {
      box.innerHTML = `<div class="picker"><p class="note">Aún no tienes materiales guardados. Carga una lista de materiales comunes (conductores, tuberías, protecciones, artefactos y fotovoltaica) y después completa tus precios.</p>
        <div class="actions"><button type="button" id="pkcomunes">📦 Cargar materiales comunes</button><button type="button" id="pkcerrar" class="ghost">Cerrar</button></div></div>`;
      box.querySelector('#pkcomunes').onclick = () => { agregarComunes(db.precios); guardar(); box.innerHTML = ''; abrirPickerMat(); };
      box.querySelector('#pkcerrar').onclick = () => { box.innerHTML = ''; };
      return;
    }
    box.innerHTML = `<div class="picker">
      <p class="note">Elige cuántos de cada uno. Los precios vienen de <a href="#/cotizaciones/precios" id="edmat">tus materiales</a> y puedes cambiarlos después en cada ítem.</p>
      <input id="pkq" type="search" placeholder="Buscar: diferencial, tubería 20, THHN…">
      <div id="pkl">${filas('')}</div>
      <div class="actions"><button type="button" id="pkadd" disabled>Agregar</button><button type="button" id="pkcerrar" class="ghost">Cerrar</button></div>
    </div>`;
    const btn = box.querySelector('#pkadd');
    const pintar = () => {
      const ks = Object.keys(sel).filter((k) => sel[k] > 0);
      const tot = ks.reduce((a, k) => a + sel[k] * (Number(db.precios[k].precio) || 0), 0);
      btn.disabled = !ks.length;
      btn.textContent = ks.length ? `Agregar ${ks.length} ítem${ks.length > 1 ? 's' : ''}${tot ? ` · ${pesos(tot)}` : ''}` : 'Agregar';
    };
    box.querySelector('#edmat').onclick = () => { volver = `#/cotizaciones/${c.id}`; };
    box.querySelector('#pkq').addEventListener('input', (e) => { e.stopPropagation(); box.querySelector('#pkl').innerHTML = filas(e.target.value); });
    box.onclick = (e) => {
      const b = e.target.closest('button[data-pm]'); if (!b) return;
      const row = b.closest('[data-pk]'); const k = row.dataset.pk; const inp = row.querySelector('[data-pq]');
      sel[k] = Math.max(0, (Number(sel[k]) || 0) + Number(b.dataset.pm));
      inp.value = sel[k] ? String(sel[k]).replace('.', ',') : ''; pintar();
    };
    box.oninput = (e) => {
      if (e.target.dataset.pq === undefined) return;
      e.stopPropagation();
      sel[e.target.closest('[data-pk]').dataset.pk] = Math.max(0, Number(numDec(e.target.value)) || 0); pintar();
    };
    box.querySelector('#pkcerrar').onclick = () => { box.innerHTML = ''; };
    btn.onclick = () => {
      let n = 0;
      for (const [k, q] of Object.entries(sel)) {
        if (!(q > 0)) continue;
        const x = db.precios[k];
        c.items.push({ grupo: x.grupo || 'mat', desc: x.desc, unidad: x.unidad, cant: q, precio: x.precio }); n++;
      }
      guardar(); keep(render); msg(n === 1 ? 'Se agregó 1 ítem desde tus materiales.' : `Se agregaron ${n} ítems desde tus materiales.`);
    };
  }

  // Selector de tarifas de mano de obra: elige cantidades y agrégalas a la cotización
  function abrirPicker() {
    const box = app.querySelector('#picker');
    if (box.dataset.tipo === 'mo' && box.innerHTML) { box.innerHTML = ''; return; }
    box.dataset.tipo = 'mo'; box.onclick = null; box.oninput = null;
    const sel = {};
    const cats = Object.entries(CATEGORIAS_MO).map(([ck, cn], n) => {
      const ts = db.tarifas.map((t, i) => [t, i]).filter(([t]) => t.desc && (CATEGORIAS_MO[t.cat] ? t.cat : 'propias') === ck);
      if (!ts.length) return '';
      return `<details ${n < 2 ? 'open' : ''}><summary>${cn}</summary>${ts.map(([t, i]) => `<div class="pk" data-pk="${i}">
        <div class="pk-d">${esc(t.desc)}<small>${t.precio === '' ? 'Sin precio' : `${pesos(t.precio)} / ${esc(t.unidad)}`}</small></div>
        <div class="step"><button type="button" data-pm="-1" aria-label="Menos">−</button><input data-pq inputmode="decimal" placeholder="0"><button type="button" data-pm="1" aria-label="Más">+</button></div>
      </div>`).join('')}</details>`;
    }).join('');
    box.innerHTML = `<div class="picker">
      <p class="note">Elige cuántos de cada uno. Los precios vienen de tus tarifas y puedes cambiarlos después en cada ítem. <a href="#/cotizaciones/tarifas" id="edtar">Editar mis tarifas</a></p>
      ${cats}
      <div class="actions"><button type="button" id="pkadd" disabled>Agregar</button><button type="button" id="pkcerrar" class="ghost">Cerrar</button></div>
    </div>`;
    const btn = box.querySelector('#pkadd');
    const pintar = () => {
      const ks = Object.keys(sel).filter((k) => sel[k] > 0);
      const tot = ks.reduce((a, k) => a + sel[k] * (Number(db.tarifas[k].precio) || 0), 0);
      btn.disabled = !ks.length;
      btn.textContent = ks.length ? `Agregar ${ks.length} ítem${ks.length > 1 ? 's' : ''} · ${pesos(tot)}` : 'Agregar';
    };
    box.querySelector('#edtar').onclick = () => { volver = `#/cotizaciones/${c.id}`; };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-pm]'); if (!b) return;
      const row = b.closest('[data-pk]'); const k = row.dataset.pk; const inp = row.querySelector('[data-pq]');
      sel[k] = Math.max(0, (Number(sel[k]) || 0) + Number(b.dataset.pm));
      inp.value = sel[k] ? String(sel[k]).replace('.', ',') : ''; pintar();
    });
    box.addEventListener('input', (e) => {
      if (e.target.dataset.pq === undefined) return;
      e.stopPropagation();
      sel[e.target.closest('[data-pk]').dataset.pk] = Math.max(0, Number(numDec(e.target.value)) || 0); pintar();
    });
    box.querySelector('#pkcerrar').onclick = () => { box.innerHTML = ''; };
    btn.onclick = () => {
      let n = 0;
      for (const [k, q] of Object.entries(sel)) {
        if (!(q > 0)) continue;
        const t = db.tarifas[k];
        c.items.push({ grupo: t.grupo || 'mo', desc: t.desc, unidad: t.unidad, cant: q, precio: t.precio, tarifa: t.id }); n++;
      }
      guardar(); keep(render); msg(n === 1 ? 'Se agregó 1 ítem de mano de obra desde tus tarifas.' : `Se agregaron ${n} ítems de mano de obra desde tus tarifas.`);
    };
  }

  async function accionPDF(modo) {
    msg('Generando PDF…');
    let blob;
    try { blob = (await generarPDF(c, p)).output('blob'); } catch (err) { console.error(err); msg('No se pudo generar el PDF. Abre la app con internet una vez para descargar el generador.'); return; }
    const nombre = nombreArchivo(c);
    const enviada = () => { if (c.estado === 'borrador') { c.estado = 'enviada'; guardar(); } };
    if (esNativo()) {
      const titulo = `Cotización N° ${c.numero}`;
      try {
        if (modo === 'compartir') { await compartirArchivo(blob, nombre, titulo); msg('Listo.'); enviada(); return; }
        await guardarArchivo(blob, nombre);
        msg(`PDF guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}). Para enviarlo, toca Compartir.`);
      } catch (err) {
        console.error(err);
        try { await compartirArchivo(blob, nombre, titulo); msg('Elige dónde guardar o enviar el PDF.'); } catch { msg('No se pudo guardar el PDF.'); }
      }
      return;
    }
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if (modo === 'compartir' && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: `Cotización N° ${c.numero}` }); msg('Listo.'); if (c.estado === 'borrador') { c.estado = 'enviada'; guardar(); } return; } catch (e) { if (e.name === 'AbortError') { msg(''); return; } }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(modo === 'compartir' ? 'Tu teléfono no permite compartir archivos desde aquí; se descargó el PDF.' : `PDF descargado: ${nombre}`);
  }

  render();
}

// Crea una cotización con los materiales y la mano de obra por punto de "Nueva instalación"
// inst: estado de "Nueva instalación" (sus ajustes del armado del tablero están en inst.armador)
export function cotizarInstalacion(r, pr, plano = null, inst = null) {
  db = iniciar(cargar());
  const { items, descripcion, tableros, unilineal } = conTableroDeInstalacion(inst, r, pr, plano);
  const c = nuevaCotizacion(db.perfil, db.perfil.siguiente || 1);
  db.perfil.siguiente = (db.perfil.siguiente || 1) + 1;
  Object.assign(c, { tipoTrabajo: tipoTrabajoDe(pr), descripcion, items: conPrecios(items) });
  if (tableros.length) { c.tableros = structuredClone(tableros); if (unilineal) c.unilineales = [unilineal]; }
  db.cotizaciones.push(c); guardar();
  return c.id;
}

// Tablero armado y unilineal de "Nueva instalación"
export function tableroDeInstalacion(inst, r = null, pr = null) {
  if (!r) {
    if (!inst || !(inst.recintos || []).length) return null;
    try { pr = paramsDesdeEstado(inst); r = calcularInstalacion(pr); } catch { return null; }
  }
  const tableros = armados(tablerosDesdeInstalacion(r, pr), inst?.armador || {});
  return tableros.length ? { tableros, unilineal: unilinealInstalacion(r, pr) } : null;
}
// Materiales de "Nueva instalación" con el tablero armado: el gabinete y las protecciones salen del armado (con peines,
// luces piloto, regleta y cableado interno) y no se repiten; la mano de obra sigue con tus tarifas por punto.
export function conTableroDeInstalacion(inst, r, pr, plano = null) {
  const t = tableroDeInstalacion(inst, r, pr);
  const { items, descripcion } = materialesDesdeInstalacion(r, pr, db.tarifas, plano, { tablero: !t });
  const deTablero = t ? itemsCotizacion(t.tableros).filter((i) => i.grupo === 'mat') : [];
  return { items: [...deTablero, ...items], descripcion, tableros: t?.tableros || [], unilineal: t?.unilineal || null };
}

// Crea una cotización con ítems armados en otra sección (por ejemplo, la instalación fotovoltaica)
// tableros: armados de armador.js; su dibujo va en el PDF
export function crearCotizacionCon({ tipoTrabajo, descripcion, items, tableros = null, unilineales = null }) {
  db = iniciar(cargar());
  const c = nuevaCotizacion(db.perfil, db.perfil.siguiente || 1);
  db.perfil.siguiente = (db.perfil.siguiente || 1) + 1;
  Object.assign(c, { tipoTrabajo, descripcion, items: conPrecios(items) });
  if (tableros?.length) c.tableros = structuredClone(tableros);
  if (unilineales?.filter(Boolean).length) c.unilineales = unilineales.filter(Boolean);
  db.cotizaciones.push(c); guardar();
  return c.id;
}

// ---------- Clientes ----------
const CAMPOS_CLIENTE = ['nombre', 'rut', 'direccion', 'comuna', 'telefono', 'email'];
const normTxt = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
// Una cotización es del cliente si quedó enlazada, o si coincide el RUT, o el nombre cuando no está enlazada a otro
export function mismoCliente(k, c) {
  if (c.clienteId) return c.clienteId === k.id;
  const r1 = limpiarRut(k.rut); const r2 = limpiarRut(c.cliente?.rut);
  if (r1 && r2) return r1 === r2;
  return !!normTxt(k.nombre) && normTxt(k.nombre) === normTxt(c.cliente?.nombre);
}
const cotizacionesDe = (k) => db.cotizaciones.filter((c) => mismoCliente(k, c)).sort((a, b) => (b.fecha + b.numero).localeCompare(a.fecha + a.numero));
function nuevoCliente(datos = {}) {
  return { id: nuevoId(), creado: new Date().toISOString().slice(0, 10), notas: '', ...Object.fromEntries(CAMPOS_CLIENTE.map((k) => [k, datos[k] || ''])) };
}
// Clientes que aparecen en cotizaciones y aún no están en la lista
export function clientesPorImportar(cotizaciones, clientes) {
  const out = [];
  for (const c of cotizaciones) {
    if (!String(c.cliente?.nombre || '').trim()) continue;
    const sinId = { ...c, clienteId: null };
    if (c.clienteId && clientes.some((k) => k.id === c.clienteId)) continue;
    if (clientes.some((k) => mismoCliente(k, sinId)) || out.some((k) => mismoCliente(k, sinId))) continue;
    out.push(nuevoCliente(c.cliente));
  }
  return out;
}
const telWsp = (t) => { let tel = String(t || '').replace(/\D/g, ''); if (tel.length === 9 && tel.startsWith('9')) tel = '56' + tel; return tel; };

export function rutaClientes(app, sub, ctx) {
  db = iniciar(cargar());
  if (!sub) return listaClientes(app, ctx);
  if (sub === 'nuevo') { const k = nuevoCliente(); db.clientes.push(k); guardar(); location.replace(`#/clientes/${k.id}`); return; }
  const k = db.clientes.find((x) => x.id === sub);
  if (!k) { location.replace('#/clientes'); return; }
  return fichaCliente(app, k, ctx);
}

function listaClientes(app, ctx) {
  ctx.setTitle('Clientes');
  const vacio = (k) => !CAMPOS_CLIENTE.some((f) => String(k[f] || '').trim()) && !String(k.notas || '').trim();
  if (db.clientes.some(vacio)) { db.clientes = db.clientes.filter((k) => !vacio(k)); guardar(); }
  const host = document.createElement('div');
  app.replaceChildren(host);
  host.innerHTML = `<div class="actions"><a class="btn" href="#/clientes/nuevo">+ Nuevo cliente</a></div>
    <div id="climp"></div>
    ${avisosHTML(db.clientes)}
    <label class="field"><span>Buscar</span><input id="clq" type="search" placeholder="Nombre, RUT, comuna o teléfono" autocomplete="off"></label>
    <section id="cllista"></section>
    <p class="disclaimer">Los clientes se guardan solo en este teléfono, junto con tus cotizaciones.</p>`;
  const q = host.querySelector('#clq');
  const pintarImp = () => {
    const pend = clientesPorImportar(db.cotizaciones, db.clientes);
    host.querySelector('#climp').innerHTML = pend.length ? `<button type="button" class="add" id="importarcl">⬇ Agregar ${pend.length} cliente${pend.length > 1 ? 's' : ''} de tus cotizaciones</button>` : '';
    const b = host.querySelector('#importarcl');
    if (b) b.onclick = () => { db.clientes.push(...clientesPorImportar(db.cotizaciones, db.clientes)); guardar(); pintarImp(); pintar(); };
  };
  const pintar = () => {
    const t = normTxt(q.value);
    const ks = [...db.clientes].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
      .filter((k) => !t || normTxt(`${k.nombre} ${k.rut} ${k.comuna} ${k.telefono} ${k.email} ${k.direccion}`).includes(t) || limpiarRut(k.rut).includes(limpiarRut(t)) && limpiarRut(t).length > 3);
    host.querySelector('#cllista').innerHTML = ks.length ? ks.map((k) => {
      const cs = cotizacionesDe(k);
      const acept = cs.filter((c) => c.estado === 'aceptada').reduce((a, c) => a + totales(c, db.perfil).total, 0);
      return `<a class="result cot" href="#/clientes/${k.id}">
        <div class="cot-h"><b>${esc(k.nombre || 'Sin nombre')}</b>${k.rut ? `<small>${esc(k.rut)}</small>` : ''}</div>
        <div>${[k.comuna, k.telefono].filter(Boolean).map(esc).join(' · ') || '<span class="min">Sin datos de contacto</span>'}</div>
        <div class="cot-f"><small>${cs.length} cotizaci${cs.length === 1 ? 'ón' : 'ones'}</small>${acept ? `<b>${pesos(acept)} aceptado</b>` : ''}</div></a>`;
    }).join('') : `<p class="placeholder">${db.clientes.length ? 'No hay clientes que coincidan.' : 'Aún no tienes clientes. Agrega uno o guárdalo desde una cotización.'}</p>`;
  };
  q.addEventListener('input', pintar);
  pintarImp(); pintar();
}

function fichaCliente(app, k, ctx) {
  ctx.setTitle(k.nombre || 'Nuevo cliente');
  const host = document.createElement('div');
  app.replaceChildren(host);
  let confirmar = false;
  const campo = (f, l, extra = '') => `<label class="field"><span>${l}</span><input data-k="${f}" value="${esc(k[f])}" ${extra}></label>`;
  const contacto = () => {
    const tel = String(k.telefono || '').replace(/[^\d+]/g, '');
    const bs = [];
    if (tel) bs.push(`<button type="button" class="ghost" data-ir="tel:${esc(tel)}">📞 Llamar</button>`, `<button type="button" class="ghost" data-ir="https://wa.me/${telWsp(k.telefono)}">💬 WhatsApp</button>`);
    if (k.email) bs.push(`<button type="button" class="ghost" data-ir="mailto:${esc(String(k.email).trim())}">✉️ Correo</button>`);
    return bs.length ? `<div class="actions">${bs.join('')}</div>` : '';
  };
  const cotHTML = () => {
    const cs = cotizacionesDe(k);
    return cs.length ? cs.map((c) => `<a class="result cot" href="#/cotizaciones/${c.id}">
        <div class="cot-h"><b>N° ${esc(c.numero)}</b><span class="est est-${c.estado}">${ESTADOS[c.estado] || c.estado}</span></div>
        <div>${esc(c.tipoTrabajo)}</div><div class="cot-f"><small>${fechaLarga(c.fecha)}</small><b>${pesos(totales(c, db.perfil).total)}</b></div></a>`).join('')
      : '<p class="placeholder">Sin cotizaciones todavía.</p>';
  };
  const obrasHTML = () => {
    const os = obrasDeCliente(k.id);
    if (!os.length) return '<p class="placeholder">Sin obras con cobros todavía.</p>';
    const deben = os.filter((o) => o.estado !== 'cerrada').reduce((a, o) => a + o.r.teDeben, 0);
    return `${deben ? `<p><b>Te debe ${pesos(deben)}</b></p>` : ''}${os.map((o) => `<a class="result cot" href="#/cobros/${o.id}"><div class="cot-h"><b>${esc(o.nombre || 'Obra')}</b>${o.r.vencido ? '<span class="est est-rechazada">Vencido</span>' : ''}</div>
      <div class="cot-f"><small>Pagado ${pesos(o.r.pagado)}${o.r.acordado ? ` de ${pesos(o.r.acordado)}` : ''}</small><b>${o.r.teDeben ? `Debe ${pesos(o.r.teDeben)}` : '✓ Al día'}</b></div></a>`).join('')}`;
  };
  const render = () => {
    host.innerHTML = `<form class="calc wiz" autocomplete="off">
      ${campo('nombre', 'Nombre o razón social')}
      ${campo('rut', 'RUT', 'placeholder="12.345.678-9"')}<small id="clrut" class="min"></small>
      ${campo('direccion', 'Dirección')}
      ${campo('comuna', 'Comuna')}
      <div class="g2">${campo('telefono', 'Teléfono', 'inputmode="tel" placeholder="+56 9 1234 5678"')}${campo('email', 'Correo', 'inputmode="email"')}</div>
      <label class="field"><span>Notas</span><textarea data-k="notas" rows="3" placeholder="Por ejemplo: empalme, tipo de instalación, cómo llegar">${esc(k.notas)}</textarea></label>
      <p class="note">Se guarda automáticamente.</p>
    </form>
    <div id="clcont">${contacto()}</div>
    <div class="actions"><button type="button" id="clcot">+ Nueva cotización para este cliente</button></div>
    <h3>Cotizaciones</h3>
    <section id="clcots">${cotHTML()}</section>
    <h3>Cobros</h3>
    <section>${obrasHTML()}</section>
    <div class="actions"><a class="btn ghost" href="#/cobros/nueva?cliente=${k.id}">+ Nueva obra para cobrar</a><a class="btn ghost" href="#/verificacion/nueva?tipo=inicial&cliente=${k.id}">📋 Informe de verificación</a></div>
    <div id="clficha"></div>
    <div class="actions"><button type="button" id="cldel" class="ghost danger">${confirmar ? 'Toca de nuevo para eliminar' : 'Eliminar cliente'}</button></div>
    <p class="min">Al eliminar el cliente, sus cotizaciones se mantienen.</p>`;
    chk();
    montarSeccionesFicha(host.querySelector('#clficha'), { k, state: ctx.state, save: ctx.save || (() => {}), guardar });
  };
  const chk = () => { const el = host.querySelector('#clrut'); if (el) el.textContent = k.rut ? (validarRut(k.rut) ? '✓ RUT válido' : '✗ RUT no válido') : ''; };
  host.addEventListener('input', (e) => {
    const f = e.target.dataset.k; if (!f) return;
    k[f] = e.target.value; guardar();
    if (f === 'rut') chk();
    if (f === 'nombre') ctx.setTitle(k.nombre || 'Nuevo cliente');
    if (f === 'telefono' || f === 'email') host.querySelector('#clcont').innerHTML = contacto();
    // Mantiene al día los datos del cliente en sus cotizaciones en borrador
    if (CAMPOS_CLIENTE.includes(f)) { for (const c of db.cotizaciones) if (c.clienteId === k.id && c.estado === 'borrador') c.cliente[f] = k[f]; guardar(); }
  });
  host.addEventListener('change', (e) => {
    if (e.target.dataset.k === 'rut' && validarRut(e.target.value)) { k.rut = formatearRut(e.target.value); e.target.value = k.rut; guardar(); }
  });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ir) { abrirExterno(b.dataset.ir); return; }
    if (b.id === 'clcot') {
      const c = nuevaCotizacion(db.perfil, db.perfil.siguiente || 1);
      db.perfil.siguiente = (db.perfil.siguiente || 1) + 1;
      c.cliente = Object.fromEntries(CAMPOS_CLIENTE.map((f) => [f, k[f] || '']));
      c.clienteId = k.id;
      db.cotizaciones.push(c); guardar();
      location.hash = `#/cotizaciones/${c.id}`;
    }
    if (b.id === 'cldel') {
      if (!confirmar) { confirmar = true; b.textContent = 'Toca de nuevo para eliminar'; setTimeout(() => { confirmar = false; if (b.isConnected) b.textContent = 'Eliminar cliente'; }, 4000); return; }
      for (const c of db.cotizaciones) if (c.clienteId === k.id) delete c.clienteId;
      db.clientes = db.clientes.filter((x) => x.id !== k.id); guardar();
      location.hash = '#/clientes';
    }
  });
  render();
}
