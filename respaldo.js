// Respaldo de todos los datos de la app en un archivo .json, para guardarlo en el PC, en Drive o en el correo,
// y restaurarlo en este u otro teléfono o computador.
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';

export const CLAVES = {
  'ric-calc-v1': 'Calculadoras, Nueva instalación, instalación fotovoltaica, memoria de cálculo, historial y copias guardadas en las fichas de clientes',
  'ric-cotiz-v1': 'Cotizaciones, clientes con sus mantenciones, mis datos, lista de precios y tarifas',
  'ric-cobros-v1': 'Cobros por obra: facturas, boletas y pagos',
  'ric-verif-v1': 'Informes de verificación inicial y de puesta a tierra, con sus fotos',
  'ric-iviv-v1': 'Informes visuales IVIV del TE4, con sus fotos y coordenadas',
  'ric-partidas-v1': 'Cotizador por partidas: tus precios y los últimos datos ingresados',
  'ric-bodega-v1': 'Bodega: materiales, stock y movimientos',
  'ric-compras-v1': 'Facturas de compra: proveedores, montos y detalle (sin las fotos)',
  'ric-permisos-v1': 'Permisos de trabajo energizado y registros de bloqueo, con sus firmas',
  'ric-inicio-v1': 'Favoritos y pantallas usadas hace poco',
  'ric-practica-v1': 'Modo práctica: niveles terminados y estrellas',
};
export const FORMATO = 'calculadoras-ric-respaldo';
const PREVIO = 'ric-respaldo-previo'; // copia de los datos que había antes de restaurar, para deshacer

export function armarRespaldo(storage, fecha = new Date()) {
  const datos = {};
  for (const k of Object.keys(CLAVES)) {
    const v = storage.getItem(k);
    if (v == null) continue;
    try { datos[k] = JSON.parse(v); } catch { /* dato dañado: se omite */ }
  }
  return { formato: FORMATO, version: 1, fecha: fecha.toISOString(), datos };
}

export const nombreRespaldo = (fecha = new Date()) => {
  const d = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return `respaldo-calculadoras-ric-${d}.json`;
};

// Valida el archivo y devuelve el respaldo; lanza un error con un mensaje para la persona
export function leerRespaldo(texto) {
  let r;
  try { r = JSON.parse(texto); } catch { throw new Error('El archivo no es un respaldo de Calculadoras RIC (no se pudo leer).'); }
  if (!r || r.formato !== FORMATO || typeof r.datos !== 'object' || r.datos == null) throw new Error('El archivo no es un respaldo de Calculadoras RIC.');
  if (!Object.keys(CLAVES).some((k) => r.datos[k])) throw new Error('El respaldo está vacío.');
  return r;
}

// Cuenta lo que trae un respaldo (o los datos actuales) para mostrarlo antes de restaurar
export function resumenRespaldo(r) {
  const c = r.datos['ric-cotiz-v1'] || {};
  const s = r.datos['ric-calc-v1'] || {};
  return {
    cotizaciones: c.cotizaciones?.length || 0,
    clientes: c.clientes?.length || 0,
    precios: c.precios?.length || 0,
    historial: s.historial?.length || 0,
    obras: r.datos['ric-cobros-v1']?.obras?.length || 0,
    informes: r.datos['ric-verif-v1']?.informes?.length || 0,
    iviv: r.datos['ric-iviv-v1']?.informes?.length || 0,
    bodega: r.datos['ric-bodega-v1']?.materiales?.length || 0,
    compras: r.datos['ric-compras-v1']?.docs?.length || 0,
    perfil: !!(c.perfil?.nombre || c.perfil?.empresa),
    instalacion: !!s.instalacion, fv: !!s.fv, memoria: !!s.memoria,
  };
}
export function textoResumen(x) {
  const p = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const partes = [p(x.cotizaciones, 'cotización', 'cotizaciones'), p(x.clientes, 'cliente', 'clientes'), p(x.precios, 'material', 'materiales'), p(x.historial, 'cálculo guardado', 'cálculos guardados')];
  if (x.obras) partes.push(p(x.obras, 'obra con cobros', 'obras con cobros'));
  if (x.informes) partes.push(p(x.informes, 'informe de verificación', 'informes de verificación'));
  if (x.iviv) partes.push(p(x.iviv, 'informe IVIV', 'informes IVIV'));
  if (x.bodega) partes.push(p(x.bodega, 'material en bodega', 'materiales en bodega'));
  if (x.compras) partes.push(p(x.compras, 'factura de compra', 'facturas de compra'));
  if (x.perfil) partes.push('tus datos de instalador');
  const proy = [x.instalacion && 'Nueva instalación', x.fv && 'fotovoltaica', x.memoria && 'memoria de cálculo'].filter(Boolean);
  if (proy.length) partes.push(`proyectos abiertos (${proy.join(', ')})`);
  return partes.join(', ');
}

// Reemplaza los datos por los del respaldo. Guarda antes una copia de lo que había, si cabe, para poder deshacer.
export function restaurarRespaldo(storage, r) {
  try { storage.setItem(PREVIO, JSON.stringify(armarRespaldo(storage))); } catch { try { storage.removeItem(PREVIO); } catch { /* nada */ } }
  for (const k of Object.keys(CLAVES)) if (r.datos[k] != null) storage.setItem(k, JSON.stringify(r.datos[k]));
}
export function hayPrevio(storage) { return storage.getItem(PREVIO) != null; }
export function deshacerRestauracion(storage) {
  const r = leerRespaldo(storage.getItem(PREVIO));
  for (const k of Object.keys(CLAVES)) { if (r.datos[k] != null) storage.setItem(k, JSON.stringify(r.datos[k])); else storage.removeItem(k); }
  storage.removeItem(PREVIO);
}

const fechaTexto = (iso) => { try { return new Date(iso).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' }); } catch { return iso; } };

export function vistaRespaldo(app, setTitle) {
  setTitle('Respaldo de datos');
  const actual = armarRespaldo(localStorage);
  const previo = hayPrevio(localStorage);
  app.innerHTML = `<div class="result">
      <h3>Guardar un respaldo</h3>
      <p>Crea un archivo con todo lo que guardaste en la app: ${textoResumen(resumenRespaldo(actual))}.</p>
      <div class="actions">${esNativo()
        ? '<button type="button" id="rguardar">💾 Guardar en el teléfono</button><button type="button" id="rcompartir" class="ghost">Enviar al PC o a Drive</button>'
        : '<button type="button" id="rguardar">💾 Descargar respaldo</button>'}</div>
      <p class="note">${esNativo()
        ? 'Queda en Mis archivos › Documentos › Calculadoras RIC. Con "Enviar" puedes mandarlo a tu correo, a Drive o por WhatsApp para tenerlo en el PC.'
        : 'Se descarga un archivo .json. Guárdalo en el PC, en Drive o en un pendrive.'} Haz un respaldo cada cierto tiempo: los datos de la app viven solo en este equipo.</p>
    </div>
    <div class="result">
      <h3>Restaurar un respaldo</h3>
      <p>Elige un archivo de respaldo de Calculadoras RIC, de este u otro teléfono o computador.</p>
      <label class="btn ghost file-btn">📂 Elegir archivo<input type="file" id="rarchivo" accept=".json,application/json" hidden></label>
      <div id="rinfo"></div>
      ${previo ? '<p class="note">Restauraste un respaldo hace poco. Si no era el que querías, puedes volver a los datos que tenías antes.</p><div class="actions"><button type="button" id="rdeshacer" class="ghost">↩ Volver a mis datos anteriores</button></div>' : ''}
    </div>
    <p id="rmsg" class="note"></p>`;
  const msg = (t) => { app.querySelector('#rmsg').textContent = t; };
  const blob = () => new Blob([JSON.stringify(armarRespaldo(localStorage))], { type: 'application/json' });

  app.querySelector('#rguardar').onclick = async () => {
    const nombre = nombreRespaldo();
    if (esNativo()) {
      try { await guardarArchivo(blob(), nombre); msg(`Respaldo guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}).`); }
      catch (err) { console.error(err); try { await compartirArchivo(blob(), nombre, 'Respaldo Calculadoras RIC'); } catch { msg('No se pudo guardar el respaldo.'); } }
      return;
    }
    const url = URL.createObjectURL(blob());
    const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(`Respaldo descargado: ${nombre}`);
  };
  const bc = app.querySelector('#rcompartir');
  if (bc) bc.onclick = async () => {
    try { await compartirArchivo(blob(), nombreRespaldo(), 'Respaldo Calculadoras RIC'); msg('Listo.'); }
    catch (err) { console.error(err); msg('No se pudo compartir el respaldo.'); }
  };

  app.querySelector('#rarchivo').onchange = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const info = app.querySelector('#rinfo');
    let r;
    try { r = leerRespaldo(await f.text()); } catch (err) { info.innerHTML = `<p class="warn">${err.message}</p>`; return; }
    info.innerHTML = `<p>Respaldo del <b>${fechaTexto(r.fecha)}</b> con ${textoResumen(resumenRespaldo(r))}.</p>
      <p class="warn-s">Restaurar reemplaza los datos que tienes ahora en la app por los del respaldo.</p>
      <div class="actions"><button type="button" id="rrestaurar">Restaurar este respaldo</button></div>`;
    const b = info.querySelector('#rrestaurar');
    b.onclick = () => {
      if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca otra vez para reemplazar tus datos'; return; }
      try { restaurarRespaldo(localStorage, r); } catch (err) { console.error(err); info.innerHTML = '<p class="warn">No hay espacio para guardar el respaldo en este equipo.</p>'; return; }
      location.replace(location.href.split('#')[0]); // recarga sin pasar por las rutas, para no guardar datos viejos encima
    };
  };
  const bd = app.querySelector('#rdeshacer');
  if (bd) bd.onclick = () => {
    try { deshacerRestauracion(localStorage); } catch (err) { console.error(err); msg('No se pudo volver a los datos anteriores.'); return; }
    location.replace(location.href.split('#')[0]); // recarga sin pasar por las rutas, para no guardar datos viejos encima
  };
}
