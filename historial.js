// Historial de cálculos: guarda los datos y el resultado de una calculadora para volver a abrirlos.
import { copiar } from './filas.js';

export const MAX_HISTORIAL = 200;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function guardarEnHistorial(state, { calc, titulo, icon, valores, resumen, detalle }, ahora = new Date()) {
  state.historial ??= [];
  const e = { id: `h${ahora.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, fecha: ahora.toISOString(), calc, titulo, icon, valores: copiar(valores), resumen, detalle };
  delete e.valores._ej;
  state.historial.unshift(e);
  if (state.historial.length > MAX_HISTORIAL) state.historial.length = MAX_HISTORIAL;
  return e;
}

// Resumen de los datos ingresados: "Tensión 220 · Corriente 16 · …"
export function detalleDatos(calc, raw, max = 5) {
  const out = [];
  for (const f of calc.fields) {
    if (f.show && !f.show(raw)) continue;
    const v = raw[f.id];
    if (v == null || v === '') continue;
    if (f.type === 'filas') { if (v.length) out.push(`${f.label}: ${v.length}`); if (out.length >= max) break; continue; }
    let txt = String(v);
    const opts = typeof f.options === 'function' ? f.options(raw) : f.options;
    if (opts && (f.type === 'select' || f.type === 'seg')) {
      const o = opts.find(([k]) => String(k) === String(v));
      if (o) txt = String(o[1]).split(' (')[0];
    } else txt = txt.replace('.', ',');
    out.push(`${f.label.split(' (')[0].split(',')[0]}: ${txt}`);
    if (out.length >= max) break;
  }
  return out.join(' · ');
}

const DIA = 86400000;
function etiquetaDia(iso, hoy = new Date()) {
  const d = new Date(iso);
  const a = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (a === b) return 'Hoy';
  if (a - b === DIA) return 'Ayer';
  return d.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() === hoy.getFullYear() ? undefined : 'numeric' });
}

export function vistaHistorial(app, state, save, setTitle, calcs) {
  setTitle('Historial de cálculos');
  const host = document.createElement('div');
  app.replaceChildren(host);
  let confirmar = false;
  const pintar = () => {
    const hs = state.historial || [];
    let dia = '';
    const filas = hs.map((h) => {
      const d = etiquetaDia(h.fecha);
      const cab = d !== dia ? `<h3 class="grupo">${d.charAt(0).toUpperCase() + d.slice(1)}</h3>` : '';
      dia = d;
      const hora = new Date(h.fecha).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
      const existe = calcs.some((c) => c.id === h.calc);
      return `${cab}<article class="hist">
        <button type="button" class="hist-b" data-abrir="${h.id}" ${existe ? '' : 'disabled'}>
          <span class="ic">${h.icon || '🧮'}</span>
          <span class="hist-t"><b>${esc(h.titulo)}</b>${h.resumen ? `<span class="hist-r">${esc(h.resumen)}</span>` : ''}<small>${esc(h.detalle || '')}</small></span>
          <small class="hist-h">${hora}</small>
        </button>
        <button type="button" class="del" data-quitar="${h.id}" aria-label="Quitar del historial">✕</button>
      </article>`;
    }).join('');
    host.innerHTML = hs.length
      ? `<p class="note">Toca un cálculo para abrirlo con los mismos datos. Para guardar uno, usa el botón <b>Guardar en historial</b> de cada calculadora.</p>${filas}
        <div class="actions"><button type="button" id="hborrar" class="ghost danger">${confirmar ? 'Toca de nuevo para borrar todo' : 'Borrar todo el historial'}</button></div>`
      : '<p class="placeholder">Aún no guardas cálculos. En cada calculadora, después de ver el resultado, toca <b>Guardar en historial</b>.</p>';
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.abrir) {
      const h = state.historial.find((x) => x.id === b.dataset.abrir);
      if (!h) return;
      state[h.calc] = { ...copiar(h.valores), _ej: false };
      save();
      location.hash = `#/${h.calc}`;
    } else if (b.dataset.quitar) {
      state.historial = state.historial.filter((x) => x.id !== b.dataset.quitar);
      save(); pintar();
    } else if (b.id === 'hborrar') {
      if (!confirmar) { confirmar = true; pintar(); setTimeout(() => { if (confirmar) { confirmar = false; if (host.isConnected) pintar(); } }, 4000); return; }
      state.historial = []; confirmar = false; save(); pintar();
    }
  });
  pintar();
}
