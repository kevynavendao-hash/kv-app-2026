// Pantallas de "Facturas de compra": foto, subir o ingresar a mano, totales, IVA crédito, margen por cotización
// y precios por proveedor.
import { KEY_COMPRAS, TIPOS, iniciarCompras, nuevoDoc, nuevoItem, montoDoc, netoDoc, totalItems, resumen, proveedores, filtrar, ivaPorMes, aniosCon, margen, historialPrecios, sincronizarBodega, marcarBodega, nombreBodega } from './compras.js';
import { leerFactura, completarMontos } from './lector-factura.js';
import { leerBodega, guardarBodega, cantTxt } from './bodega-ui.js';
import { textoCambios, normal, hoyISO } from './bodega.js';
import { pesos, UNIDADES, formatearRut, validarRut } from './cotizacion.js';
import { esNativo, hayLectorTexto, leerTextoFoto, guardarFotoFactura, leerFotoFactura, borrarFotoFactura } from './nativo.js';

const KEY_COT = 'ric-cotiz-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const numCLP = (v) => { const s = String(v ?? '').replace(/[$\s.]/g, '').replace(',', '.'); if (s === '') return ''; const x = Number(s); return Number.isFinite(x) ? Math.round(x) : ''; };
const numDec = (v) => { const s = String(v ?? '').trim().replace(/\./g, (m, i, t) => (/,/.test(t) ? '' : '.')).replace(',', '.'); if (s === '') return ''; const n = Number(s); return Number.isFinite(n) ? n : ''; };
const miles = (x) => (x === '' || x == null ? '' : Number(x).toLocaleString('es-CL'));
const fechaCorta = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('-') : '');
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

let db = iniciarCompras({});
const cargar = () => { db = iniciarCompras(leer(KEY_COMPRAS)); return db; };
const guardar = () => { try { localStorage.setItem(KEY_COMPRAS, JSON.stringify(db)); return true; } catch { alert('No hay espacio para guardar en este equipo.'); return false; } };
const cot = () => { const d = leer(KEY_COT); d.cotizaciones ??= []; d.perfil ??= {}; return d; };
const firmaCot = (q) => `N° ${q.numero || 's/n'} · ${q.cliente?.nombre || 'Sin cliente'}`;

// Resumen para la tarjeta del inicio
export function subCompras() {
  cargar();
  if (!db.docs.length) return 'Compras, IVA crédito y precios';
  return `Este mes ${pesos(resumen(db.docs).mes)}`;
}

let borrador = null; // documento leído de una foto, esperando revisión: { doc, foto, leido, faltan }
let aviso = '';      // mensaje para mostrar al volver a la lista

export function rutaCompras(app, sub, ctx, params = new URLSearchParams()) {
  cargar();
  if (!sub) return lista(app, ctx);
  if (sub === 'iva') return vistaIva(app, ctx, params);
  if (sub === 'margen') return vistaMargen(app, ctx);
  if (sub === 'precios') return vistaPrecios(app, ctx, params);
  if (sub === 'nueva') { borrador = { doc: nuevoDoc({ cotId: params.get('cot') || '' }), foto: '', leido: false, faltan: [] }; location.replace('#/compras/revisar'); return; }
  if (sub === 'revisar') { if (!borrador) { location.replace('#/compras'); return; } return ficha(app, ctx, borrador); }
  const d = db.docs.find((x) => x.id === sub);
  if (!d) { location.replace('#/compras'); return; }
  return ficha(app, ctx, { doc: structuredClone(d), foto: '', leido: false, faltan: [], existente: true });
}

// ---------- Foto → datos ----------
function reducir(src, max, q, giro = 0) {
  return new Promise((ok, err) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * k); const h = Math.round(img.height * k);
      const cv = document.createElement('canvas');
      const de = giro % 180 !== 0;
      cv.width = de ? h : w; cv.height = de ? w : h;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      g.translate(cv.width / 2, cv.height / 2); g.rotate(giro * Math.PI / 180); g.drawImage(img, -w / 2, -h / 2, w, h);
      ok(cv.toDataURL('image/jpeg', q));
      if (typeof src !== 'string') URL.revokeObjectURL(img.src);
    };
    img.onerror = err;
    img.src = typeof src === 'string' ? src : URL.createObjectURL(src);
  });
}

async function leerFoto(src, giro = 0) {
  const grande = await reducir(src, 2000, 0.88, giro);
  const foto = await reducir(grande, 1400, 0.7);
  if (!hayLectorTexto()) return { foto, datos: null };
  const r = await leerTextoFoto(grande.split(',')[1]);
  const datos = leerFactura(r.lineas?.length ? r.lineas : String(r.texto || ''), { propioRut: cot().perfil.rut, proveedores: proveedores(db.docs) });
  return { foto, datos };
}

function docDesdeDatos(datos, base = nuevoDoc()) {
  const d = { ...base };
  if (datos) {
    for (const k of ['tipo', 'proveedor', 'rut', 'numero', 'fecha', 'neto', 'iva', 'exento', 'total']) if (datos[k] !== '' && datos[k] != null) d[k] = datos[k];
    d.items = datos.items.map((i) => nuevoItem(i));
    const b = leerBodega();
    if (b.activa) marcarBodega(b, db, d.items);
  }
  return d;
}

// ---------- Lista ----------
const filtro = { q: '', proveedor: '', tipo: '' };
function lista(app, ctx) {
  ctx.setTitle('Facturas de compra');
  const r = resumen(db.docs);
  const provs = proveedores(db.docs);
  const lector = hayLectorTexto();
  const host = document.createElement('div');
  app.replaceChildren(host);
  host.innerHTML = `
    <section class="result fac-cap">
      <div class="fac-bt">
        <label class="btn">📷 Tomar foto de factura<input type="file" accept="image/*" capture="environment" id="fcam" hidden></label>
        <label class="btn ghost">⬆️ Subir foto<input type="file" accept="image/*" id="fsub" hidden></label>
      </div>
      <div class="fac-bt"><a class="btn ghost" href="#/compras/nueva">＋ Ingresar a mano</a></div>
      <p class="note" id="fmsg">${lector ? 'La foto se lee en el teléfono, sin internet. Antes de guardar revisas y corriges los datos.' : esNativo() ? 'Esta versión de la app no trae el lector de fotos: actualízala. Mientras, puedes ingresar facturas a mano.' : 'La lectura automática de la foto funciona en la app Android. Aquí puedes subir la foto y completar los datos a mano.'}</p>
    </section>
    ${aviso ? `<p class="fac-aviso">${esc(aviso)}</p>` : ''}
    <div class="fac-st">
      <div><small>Compras este mes</small><b>${pesos(r.mes)}</b></div>
      <div><small>Compras ${r.anioTxt}</small><b>${pesos(r.anio)}</b></div>
      <div><small>Documentos</small><b>${r.documentos}</b></div>
      <div><small>Proveedores</small><b>${r.proveedores}</b></div>
    </div>
    <div class="fac-links">
      <a class="btn ghost" href="#/compras/iva">🧾 IVA crédito</a>
      <a class="btn ghost" href="#/compras/margen">📈 Margen por cotización</a>
      <a class="btn ghost" href="#/compras/precios">🏷️ Precios por proveedor</a>
    </div>
    <input id="fq" type="search" placeholder="Buscar proveedor, N° o material" value="${esc(filtro.q)}">
    <div class="g2 fac-fil">
      <select id="fprov"><option value="">Todos los proveedores</option>${provs.map((p) => `<option ${normal(p.nombre) === normal(filtro.proveedor) ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select>
      <select id="ftipo"><option value="">Todos los tipos</option>${Object.entries(TIPOS).map(([k, l]) => `<option value="${k}" ${filtro.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    </div>
    <section id="flista"></section>
    <p class="disclaimer">Es un control personal de tus compras: se guarda en este equipo y entra en tu <a href="#/respaldo">respaldo</a> (las fotos quedan solo en el teléfono). El registro oficial de tus compras es el Registro de Compras y Ventas del SII.</p>`;
  aviso = '';
  const pintar = () => {
    const xs = filtrar(db.docs, filtro);
    const suma = xs.reduce((a, d) => a + montoDoc(d), 0);
    host.querySelector('#flista').innerHTML = xs.length ? `${(filtro.q || filtro.proveedor || filtro.tipo) ? `<p class="note">${xs.length} documento${xs.length === 1 ? '' : 's'} · ${pesos(suma)}</p>` : ''}${xs.map((d) => `<a class="result cot fac-row" href="#/compras/${d.id}">
        <div class="cot-h"><b>${esc(d.proveedor || 'Sin proveedor')}</b><b class="${d.tipo === 'nc' ? 'ok' : ''}">${d.tipo === 'nc' ? '−' : ''}${pesos(d.total)}</b></div>
        <small>${TIPOS[d.tipo] || 'Factura'} N° ${esc(d.numero || 's/n')} · ${fechaCorta(d.fecha)} · ${(d.items || []).length} ítem${(d.items || []).length === 1 ? '' : 's'}${d.cotId ? ' · 🔗 cotización' : ''}${d.bodegaSum ? ' · 📦' : ''}</small></a>`).join('')}`
      : `<p class="placeholder">${db.docs.length ? 'Ningún documento coincide.' : 'Aún no tienes facturas de compra. Toma una foto de una factura o ingrésala a mano.'}</p>`;
  };
  pintar();
  host.querySelector('#fq').addEventListener('input', (e) => { filtro.q = e.target.value; pintar(); });
  host.querySelector('#fprov').onchange = (e) => { filtro.proveedor = e.target.value; pintar(); };
  host.querySelector('#ftipo').onchange = (e) => { filtro.tipo = e.target.value; pintar(); };
  const msg = (t) => { host.querySelector('#fmsg').textContent = t; };
  const alElegir = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    host.querySelectorAll('.fac-bt .btn').forEach((b) => b.classList.add('ocupado'));
    msg(lector ? 'Leyendo la factura…' : 'Abriendo la foto…');
    try {
      const { foto, datos } = await leerFoto(f);
      const doc = docDesdeDatos(datos);
      borrador = { doc, foto, leido: !!datos, faltan: datos?.faltan || [], original: f };
      location.hash = '#/compras/revisar';
    } catch (err) {
      console.error(err);
      host.querySelectorAll('.fac-bt .btn').forEach((b) => b.classList.remove('ocupado'));
      msg('No se pudo leer la foto. Prueba de nuevo o ingrésala a mano.');
    }
    e.target.value = '';
  };
  host.querySelector('#fcam').onchange = alElegir;
  host.querySelector('#fsub').onchange = alElegir;
}

// ---------- Ficha: revisar, ingresar o editar ----------
function ficha(app, ctx, est) {
  const d = est.doc;
  d.items ??= [];
  ctx.setTitle(est.existente ? `${TIPOS[d.tipo] || 'Factura'} N° ${d.numero || 's/n'}` : est.leido ? 'Revisar factura' : 'Nueva factura de compra');
  const b = leerBodega();
  const c = cot();
  const cots = c.cotizaciones.filter((q) => q.estado !== 'rechazada' || q.id === d.cotId).sort((x, y) => String(y.fecha || '').localeCompare(String(x.fecha || '')));
  const provs = proveedores(db.docs);
  let autoMontos = !est.existente; // mientras no toques el IVA o el total a mano, se calculan solos
  const host = document.createElement('div');
  host.className = 'fac-ficha';
  app.replaceChildren(host);

  const it = (i, x) => `<div class="item fac-it" data-i="${i}">
      <div class="cot-h"><input data-it="desc" value="${esc(x.desc)}" placeholder="Material o producto"><button type="button" class="del" data-a="delit" aria-label="Quitar ítem">✕</button></div>
      <div class="fac-it-g">
        <label><span>Cantidad</span><input data-it="cant" inputmode="decimal" value="${esc(String(x.cant ?? '').replace('.', ','))}"></label>
        <label><span>Unidad</span><select data-it="unidad">${UNIDADES.map((u) => `<option ${x.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
        <label><span>Precio unit. $</span><input data-it="precio" inputmode="numeric" value="${miles(x.precio)}"></label>
      </div>
      <small class="min" data-sub>${x.cant && x.precio ? `Total ${pesos(Number(x.cant) * Number(x.precio))}` : ''}</small>
      ${b.activa ? `<label class="fac-bod"><input type="checkbox" data-it="bodega" ${x.bodega ? 'checked' : ''}> ${d.tipo === 'nc' ? 'Descontar de la bodega (devolución)' : 'Sumar a la bodega'}</label>
      <label class="field fac-mat" ${x.bodega ? '' : 'hidden'}><span>En la bodega como</span><input data-it="mat" list="fbodl" value="${esc(nombreBodega(db, x))}" placeholder="Nombre del material en tu bodega"><small data-matinfo></small></label>` : ''}
    </div>`;

  const pintarItems = () => {
    host.querySelector('#fits').innerHTML = d.items.map((x, i) => it(i, x)).join('') || '<p class="note">Sin detalle. Agrégalo si quieres llevar precios por material, sumar a la bodega o comparar con tus cotizaciones.</p>';
    host.querySelectorAll('.fac-it').forEach(infoMat);
    revisarSuma();
  };
  const infoMat = (el) => {
    const x = d.items[el.dataset.i]; const s = el.querySelector('[data-matinfo]'); if (!s) return;
    const nom = nombreBodega(db, x);
    const m = b.materiales.find((y) => normal(y.desc) === normal(nom));
    s.textContent = !nom ? '' : m ? `En bodega: ${cantTxt(m.stock)} ${m.unidad}` : 'No está en tu bodega: se agregará como material nuevo.';
  };
  const revisarSuma = () => {
    const s = host.querySelector('#fsuma'); if (!s) return;
    const ti = totalItems(d);
    const ref = d.tipo === 'boleta' ? Number(d.total) || 0 : (Number(d.neto) || 0) + (Number(d.exento) || 0);
    s.innerHTML = d.items.length ? `Suma del detalle: <b>${pesos(ti)}</b>${ref && Math.abs(ti - ref) > Math.max(5, ref * 0.01) ? ` <span class="warn">no calza con el ${d.tipo === 'boleta' ? 'total' : 'neto'} (${pesos(ref)}): revisa cantidades y precios, o puede haber descuentos.</span>` : ref ? ' ✓' : ''}` : '';
  };
  const pintarMontos = () => {
    for (const k of ['neto', 'iva', 'exento', 'total']) { const el = host.querySelector(`[data-d="${k}"]`); if (el && document.activeElement !== el) el.value = miles(d[k]); }
    host.querySelectorAll('.fac-coniva').forEach((el) => { el.hidden = d.tipo === 'boleta'; });
    revisarSuma();
  };

  const faltan = est.faltan || [];
  host.innerHTML = `
    ${est.leido ? `<div class="result fac-leido"><b>Revisa los datos leídos de la foto</b><p class="note">${faltan.length ? `No se encontró o hay que revisar: ${esc(faltan.join(', '))}.` : 'Compara con la foto antes de guardar: el lector puede confundir algún número.'}</p></div>` : ''}
    ${est.foto || d.foto ? `<figure class="fac-foto"><img id="ffoto" alt="Foto de la factura" ${est.foto ? `src="${est.foto}"` : ''}><figcaption>${est.foto && est.original && hayLectorTexto() ? '<button type="button" class="ghost" id="fgirar">↻ Girar y leer otra vez</button>' : ''}<small>Toca la foto para agrandarla</small></figcaption></figure>` : ''}
    <section class="result">
      <label class="field"><span>Tipo de documento</span><select data-d="tipo">${Object.entries(TIPOS).map(([k, l]) => `<option value="${k}" ${d.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>Proveedor</span><input data-d="proveedor" list="fprovl" value="${esc(d.proveedor)}" placeholder="Ej: Ferretería El Rayo"></label>
      <datalist id="fprovl">${provs.map((p) => `<option value="${esc(p.nombre)}">`).join('')}</datalist>
      <div class="g2">
        <label><span>RUT proveedor</span><input data-d="rut" value="${esc(d.rut)}" placeholder="76.123.456-7"></label>
        <label><span>N° documento</span><input data-d="numero" inputmode="numeric" value="${esc(d.numero)}"></label>
      </div>
      <small class="min warn" id="frutw"></small>
      <label class="field"><span>Fecha de emisión</span><input type="date" data-d="fecha" value="${esc(d.fecha)}"></label>
      <div class="g2">
        <label class="fac-coniva"><span>Neto $</span><input data-d="neto" inputmode="numeric"></label>
        <label class="fac-coniva"><span>IVA (19%) $</span><input data-d="iva" inputmode="numeric"></label>
        <label class="fac-coniva"><span>Exento $</span><input data-d="exento" inputmode="numeric" placeholder="0"></label>
        <label><span>Total $</span><input data-d="total" inputmode="numeric"></label>
      </div>
      <small class="min" id="fbolnote">${d.tipo === 'boleta' ? 'La boleta no da crédito de IVA: se cuenta el total.' : ''}</small>
      <label class="field"><span>Para la cotización u obra (opcional)</span><select data-d="cotId"><option value="">Ninguna</option>${cots.map((q) => `<option value="${q.id}" ${d.cotId === q.id ? 'selected' : ''}>${esc(firmaCot(q))}${q.estado === 'aceptada' ? ' ✓' : ''}</option>`).join('')}</select>
        <small>Así la app calcula el margen real de esa cotización: lo que cobraste frente a lo que compraste.</small></label>
      <label class="field"><span>Nota (opcional)</span><input data-d="nota" value="${esc(d.nota)}" placeholder="Ej: pagada con tarjeta, garantía 6 meses"></label>
    </section>
    <section class="result">
      <h3>Detalle</h3>
      <div id="fits"></div>
      <button type="button" class="add" data-a="addit">+ Agregar ítem</button>
      <small class="min" id="fsuma"></small>
      ${b.activa ? `<datalist id="fbodl">${b.materiales.map((m) => `<option value="${esc(m.desc)}">`).join('')}</datalist><p class="note">📦 Los ítems marcados ${d.tipo === 'nc' ? 'se descuentan de' : 'suman stock en'} tu bodega al guardar. Si el nombre de la factura es distinto al de tu bodega, elige el material: la app lo recuerda para la próxima.</p>` : ''}
    </section>
    <p id="fmsg2" class="warn-s"></p>
    <div class="actions fac-guardar"><button type="button" data-a="guardar">${est.existente ? 'Guardar cambios' : 'Guardar factura'}</button>${est.existente ? '<button type="button" class="ghost danger" data-a="borrar">Eliminar</button>' : '<button type="button" class="ghost" data-a="cancelar">Cancelar</button>'}</div>`;
  pintarItems(); pintarMontos();

  if (d.foto && !est.foto && esNativo()) leerFotoFactura(d.id).then((src) => { est.foto = src; const im = host.querySelector('#ffoto'); if (im) im.src = src; }).catch(() => { host.querySelector('.fac-foto')?.remove(); });
  const img = host.querySelector('#ffoto');
  if (img) img.onclick = () => img.closest('figure').classList.toggle('grande');
  const bg = host.querySelector('#fgirar');
  if (bg) bg.onclick = async () => {
    bg.disabled = true; bg.textContent = 'Leyendo…';
    try {
      est.giro = ((est.giro || 0) + 90) % 360;
      const { foto, datos } = await leerFoto(est.original, est.giro);
      borrador = { ...est, doc: docDesdeDatos(datos, { ...nuevoDoc(), id: d.id, cotId: d.cotId, nota: d.nota }), foto, leido: true, faltan: datos?.faltan || [] };
      ficha(app, ctx, borrador);
    } catch { bg.disabled = false; bg.textContent = '↻ Girar y leer otra vez'; }
  };

  const msg = (t) => { host.querySelector('#fmsg2').textContent = t; };
  const revisarRut = () => { host.querySelector('#frutw').textContent = d.rut && !validarRut(d.rut) ? 'El RUT no es válido: revisa el dígito verificador.' : ''; };
  revisarRut();

  host.addEventListener('input', (e) => {
    const t = e.target;
    const k = t.dataset.d;
    if (k) {
      if (['neto', 'iva', 'exento', 'total'].includes(k)) {
        d[k] = numCLP(t.value);
        if (d.tipo !== 'boleta') {
          if (k === 'neto' || k === 'exento') { if (autoMontos) { d.iva = d.neto === '' ? '' : Math.round(Number(d.neto) * 0.19); d.total = d.neto === '' ? '' : Number(d.neto) + Number(d.iva) + (Number(d.exento) || 0); } }
          else if (k === 'total' && autoMontos) { const tmp = { total: d.total, exento: d.exento, neto: '', iva: '' }; completarMontos(tmp); d.neto = tmp.neto; d.iva = tmp.iva; }
          else if (k === 'iva') { autoMontos = false; if (d.neto !== '') d.total = Number(d.neto) + (Number(d.iva) || 0) + (Number(d.exento) || 0); }
        }
        pintarMontos();
      } else {
        d[k] = t.value;
        if (k === 'proveedor') { const p = provs.find((x) => normal(x.nombre) === normal(t.value)); if (p?.rut && !d.rut) { d.rut = p.rut; host.querySelector('[data-d=rut]').value = p.rut; revisarRut(); } }
        if (k === 'rut') revisarRut();
      }
      return;
    }
    const ik = t.dataset.it; if (!ik) return;
    const el = t.closest('.fac-it'); const x = d.items[el.dataset.i];
    if (ik === 'cant') x.cant = numDec(t.value);
    else if (ik === 'precio') x.precio = numCLP(t.value);
    else if (ik === 'mat') {
      x.mat = t.value; infoMat(el);
      const m = b.materiales.find((y) => normal(y.desc) === normal(x.mat));
      if (m && x.unidad === 'un' && m.unidad !== 'un') { x.unidad = m.unidad; el.querySelector('[data-it=unidad]').value = m.unidad; } // la unidad de la bodega
    }
    else if (ik !== 'bodega') x[ik] = t.value;
    if (ik === 'desc' && b.activa && !x.matTocado) { x.mat = ''; const inp = el.querySelector('[data-it=mat]'); if (inp) inp.value = nombreBodega(db, x); infoMat(el); }
    if (ik === 'mat') x.matTocado = true;
    el.querySelector('[data-sub]').textContent = x.cant && x.precio ? `Total ${pesos(Number(x.cant) * Number(x.precio))}` : '';
    revisarSuma();
  });
  host.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.d === 'tipo' || t.dataset.d === 'cotId') {
      d[t.dataset.d] = t.value;
      if (t.dataset.d === 'tipo') { if (d.tipo === 'boleta') { d.neto = ''; d.iva = ''; d.exento = ''; } else if (d.neto === '' && d.total !== '') completarMontos(d); host.querySelector('#fbolnote').textContent = d.tipo === 'boleta' ? 'La boleta no da crédito de IVA: se cuenta el total.' : ''; pintarMontos(); pintarItems(); }
      return;
    }
    if (t.dataset.d === 'rut' && validarRut(t.value)) { d.rut = formatearRut(t.value); t.value = d.rut; }
    if (t.dataset.it === 'unidad') d.items[t.closest('.fac-it').dataset.i].unidad = t.value;
    if (t.dataset.it === 'bodega') {
      const el = t.closest('.fac-it'); const x = d.items[el.dataset.i];
      x.bodega = t.checked; el.querySelector('.fac-mat').hidden = !t.checked; infoMat(el);
    }
  });
  host.addEventListener('click', async (e) => {
    const bt = e.target.closest('button[data-a]'); if (!bt) return;
    const a = bt.dataset.a;
    if (a === 'addit') { d.items.push(nuevoItem()); pintarItems(); host.querySelector(`.fac-it[data-i="${d.items.length - 1}"] [data-it=desc]`)?.focus(); return; }
    if (a === 'delit') { d.items.splice(Number(bt.closest('.fac-it').dataset.i), 1); pintarItems(); return; }
    if (a === 'cancelar') { borrador = null; location.hash = '#/compras'; return; }
    if (a === 'borrar') {
      if (!confirm(`¿Eliminar ${TIPOS[d.tipo].toLowerCase()} N° ${d.numero || 's/n'} de ${d.proveedor || 'sin proveedor'}?${d.bodegaSum ? ' Lo que sumó a la bodega se descontará.' : ''}`)) return;
      const bod = leerBodega();
      const orig = db.docs.find((x) => x.id === d.id);
      const cambios = orig ? sincronizarBodega(bod, db, orig, { eliminado: true }) : [];
      db.docs = db.docs.filter((x) => x.id !== d.id);
      if (!guardar()) return;
      if (cambios.length) guardarBodega(bod);
      if (orig?.foto && esNativo()) borrarFotoFactura(d.id);
      aviso = `Documento eliminado.${cambios.length ? ` ${textoCambios(cambios).replace('descontado', 'quitado')}.` : ''}`;
      location.hash = '#/compras'; return;
    }
    if (a === 'guardar') {
      d.proveedor = String(d.proveedor || '').trim();
      d.items = d.items.filter((x) => String(x.desc || '').trim() || x.precio);
      if (!d.proveedor && !(Number(d.total) > 0)) { msg('Escribe al menos el proveedor y el total.'); return; }
      if (!(Number(d.total) > 0)) { msg('Falta el total del documento.'); host.querySelector('[data-d=total]').focus(); return; }
      const dup = db.docs.find((x) => x.id !== d.id && x.tipo === d.tipo && d.numero && String(x.numero) === String(d.numero) && (normal(x.proveedor) === normal(d.proveedor) || (d.rut && x.rut && x.rut === d.rut)));
      if (dup && bt.dataset.conf !== '1') { bt.dataset.conf = '1'; bt.textContent = 'Guardar igual'; msg(`Ya tienes la ${TIPOS[d.tipo].toLowerCase()} N° ${d.numero} de ${dup.proveedor}. Si es otra, toca "Guardar igual".`); return; }
      for (const x of d.items) { delete x.matTocado; if (!x.bodega) x.mat = ''; else x.mat = nombreBodega(db, x); }
      if (est.foto && esNativo() && !d.foto) {
        try { await guardarFotoFactura(d.id, est.foto); d.foto = true; } catch (err) { console.error(err); }
      }
      const bod = leerBodega();
      const prev = db.docs.find((x) => x.id === d.id);
      d.bodegaSum = prev?.bodegaSum; if (!d.bodegaSum) delete d.bodegaSum;
      const cambios = sincronizarBodega(bod, db, d);
      if (prev) db.docs[db.docs.indexOf(prev)] = d; else db.docs.push(d);
      if (!guardar()) { db.docs = db.docs.filter((x) => x !== d); if (prev) db.docs.push(prev); return; }
      if (cambios.length) guardarBodega(bod);
      borrador = null;
      const entraron = cambios.filter((x) => x.cant > 0).length; const salieron = cambios.filter((x) => x.cant < 0).length;
      aviso = `${est.existente ? 'Cambios guardados' : `${TIPOS[d.tipo]} guardada`}.${entraron ? ` ${entraron} material${entraron === 1 ? '' : 'es'} sumado${entraron === 1 ? '' : 's'} a la bodega.` : ''}${salieron ? ` ${salieron} material${salieron === 1 ? '' : 'es'} descontado${salieron === 1 ? '' : 's'} de la bodega.` : ''}`;
      location.hash = '#/compras';
    }
  });
}

// ---------- IVA crédito por mes ----------
function vistaIva(app, ctx, params) {
  ctx.setTitle('IVA crédito fiscal');
  const anios = aniosCon(db.docs);
  const anio = params.get('anio') || anios[0];
  const xs = ivaPorMes(db.docs, anio);
  const tot = xs.reduce((a, m) => ({ neto: a.neto + m.neto, iva: a.iva + m.iva, docs: a.docs + m.docs }), { neto: 0, iva: 0, docs: 0 });
  const mesHoy = hoyISO().slice(0, 7);
  app.innerHTML = `
    <label class="field"><span>Año</span><select id="fanio">${anios.map((a) => `<option ${a === anio ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
    <section class="result cob-res"><small>IVA crédito ${anio}</small><div class="big">${pesos(tot.iva)}</div><small>${tot.docs} documento${tot.docs === 1 ? '' : 's'} · neto ${pesos(tot.neto)}</small></section>
    <section class="result"><table class="fac-tabla"><thead><tr><th>Mes</th><th>Doc.</th><th>Neto</th><th>IVA crédito</th></tr></thead><tbody>
      ${xs.map((m, i) => `<tr class="${m.mes === mesHoy ? 'hoy' : ''} ${m.docs ? '' : 'vacio'}"><td>${MESES[i]}</td><td>${m.docs || ''}</td><td>${m.docs ? pesos(m.neto) : ''}</td><td><b>${m.docs ? pesos(m.iva) : '—'}</b></td></tr>`).join('')}
      <tr class="tot"><td>Total</td><td>${tot.docs}</td><td>${pesos(tot.neto)}</td><td><b>${pesos(tot.iva)}</b></td></tr></tbody></table></section>
    <p class="disclaimer">Suma el IVA de tus facturas de compra por mes de emisión y resta las notas de crédito. Las boletas no dan crédito fiscal. Sirve para tener una idea del crédito antes de tu declaración mensual (F29), pero el SII toma lo que está en tu Registro de Compras y Ventas: compáralo con él antes de declarar.</p>`;
  app.querySelector('#fanio').onchange = (e) => { location.replace(`#/compras/iva?anio=${e.target.value}`); };
}

// ---------- Margen por cotización ----------
function vistaMargen(app, ctx) {
  ctx.setTitle('Margen por cotización');
  const c = cot();
  const conDocs = new Set(db.docs.map((d) => d.cotId).filter(Boolean));
  const qs = c.cotizaciones.filter((q) => conDocs.has(q.id) || q.estado === 'aceptada').sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  app.innerHTML = qs.length ? `<section>${qs.map((q) => {
    const m = margen(q, db.docs, c.perfil);
    const pctBar = m.cobrado ? Math.max(0, Math.min(100, Math.round(m.costo / m.cobrado * 100))) : 0;
    return `<div class="result fac-mg">
      <div class="cot-h"><b>${esc(firmaCot(q))}</b><a class="linkbtn" href="#/cotizaciones/${q.id}">Ver ›</a></div>
      ${m.docs.length ? `<div class="cob-g">
        <div><small>Cobrado ${m.conIva ? '(neto)' : ''}</small><b>${pesos(m.cobrado)}</b></div>
        <div><small>Compras</small><b>${pesos(m.costo)}</b></div>
        <div><small>Ganancia</small><b class="${m.ganancia < 0 ? 'warn' : 'ok'}">${pesos(m.ganancia)} <small>(${String(m.pct).replace('.', ',')}%)</small></b></div>
      </div>
      <div class="cob-bar" title="${pctBar}% se fue en compras"><i style="width:${pctBar}%"></i></div>
      <small class="min">Materiales cobrados ${pesos(m.matCobrado)} · comprados ${pesos(m.costo)} → ${m.matMargen >= 0 ? `ganas ${pesos(m.matMargen)} en materiales` : `<span class="warn">pierdes ${pesos(-m.matMargen)} en materiales</span>`}</small>
      <ul class="fac-docs">${m.docs.map((d) => `<li><a href="#/compras/${d.id}">${esc(d.proveedor || 'Sin proveedor')} · ${TIPOS[d.tipo]} N° ${esc(d.numero || 's/n')}</a> ${d.tipo === 'nc' ? '−' : ''}${pesos(m.conIva && d.tipo !== 'boleta' ? Math.abs(netoDoc(d)) : d.total)}</li>`).join('')}</ul>`
      : `<p class="note">Aceptada, sin compras asociadas. Al ingresar una factura, elige esta cotización en "Para la cotización u obra".</p><div class="actions"><a class="btn ghost" href="#/compras/nueva?cot=${q.id}">＋ Ingresar compra para esta obra</a></div>`}
    </div>`;
  }).join('')}</section>
    <p class="disclaimer">Si cobras con factura, se compara el neto cobrado con el neto comprado (el IVA de tus facturas de compra lo recuperas como crédito); las boletas cuentan con su IVA. Con boleta de honorarios o sin documento se cuenta todo con IVA. No incluye tus gastos fijos (vehículo, herramientas): para eso está <a href="#/partidas">¿Cuánto cobrar?</a>.</p>`
    : '<p class="placeholder">Aún no hay cotizaciones aceptadas ni compras asociadas a una cotización. Al ingresar una factura, elige la cotización en "Para la cotización u obra" y aquí verás cuánto ganaste.</p>';
}

// ---------- Precios por proveedor ----------
function vistaPrecios(app, ctx, params) {
  ctx.setTitle('Precios por proveedor');
  const hs = historialPrecios(db.docs);
  let q = params.get('q') || '';
  app.innerHTML = hs.length ? `<input id="fpq" type="search" placeholder="Buscar material" value="${esc(q)}"><section id="fpl"></section>
    <p class="disclaimer">Precio neto por unidad de cada compra (en boletas se le quita el IVA para compararlos). Sale del detalle de tus facturas: los materiales se juntan cuando el nombre es igual, sin contar mayúsculas ni tildes.</p>`
    : '<p class="placeholder">Aún no hay precios. Aparecen cuando ingresas facturas con su detalle (material, cantidad y precio).</p>';
  if (!hs.length) return;
  const pintar = () => {
    const k = normal(q);
    const xs = hs.filter((h) => !k || k.split(' ').every((w) => h.clave.includes(w)) || h.porProveedor.some((p) => normal(p.proveedor).includes(k)));
    app.querySelector('#fpl').innerHTML = xs.length ? xs.map((h) => `<details class="result bod fac-pr">
      <summary><span class="bod-d">${esc(h.desc)}<small>${h.porProveedor.length > 1 ? `${h.porProveedor.length} proveedores · ` : ''}${h.compras.length} compra${h.compras.length === 1 ? '' : 's'}</small></span>
        <span class="bod-s"><b>${pesos(h.mejor.precio)}</b><small>${esc(h.mejor.proveedor)}</small></span></summary>
      <div class="bod-f">
        ${h.porProveedor.length > 1 ? `<h4>Último precio por proveedor</h4><ul>${h.porProveedor.map((p, i) => `<li>${i === 0 ? '✓ ' : ''}<b>${esc(p.proveedor)}</b>: ${pesos(p.precio)} / ${esc(h.unidad)} <small>(${fechaCorta(p.fecha)})${i > 0 ? ` · ${Math.round((p.precio / h.mejor.precio - 1) * 100)}% más caro` : ''}</small></li>`).join('')}</ul>` : ''}
        <h4>Historial</h4><ul>${h.compras.slice(0, 12).map((x) => `<li>${fechaCorta(x.fecha)} · ${esc(x.proveedor)} · ${pesos(x.precio)} <small>× ${cantTxt(x.cant)}</small> <a href="#/compras/${x.docId}">N° ${esc(x.numero || 's/n')}</a></li>`).join('')}</ul>
      </div></details>`).join('') : '<p class="placeholder">Ningún material coincide.</p>';
  };
  app.querySelector('#fpq').addEventListener('input', (e) => { q = e.target.value; pintar(); });
  pintar();
}
