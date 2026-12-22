// Campo «filas» de las calculadoras: una lista de elementos con los mismos datos, como los motores de un grupo o
// los equipos de una sala. En la definición de la calculadora:
//   { id, type: 'filas', label, hint, uno: 'Motor', agregar: 'Agregar motor', max, def: [{…}],
//     cols: [{ id, label, type: 'text' | 'select' (si no, número), options, def, ancho, show(fila) }] }
// Se guarda como una lista de objetos con los textos tal como se escriben. Cada dato lleva en data-fc su clave
// «campo.fila.columna»; app.js escucha los cambios.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const MAX_FILAS = 40;
// Une con un espacio duro cada número con su unidad, para que una celda angosta no los corte en dos líneas
export const unido = (s) => String(s).replace(/(\d) (?=(?:A|V|VA|kVA|kW|Hz|m|mm²|%|Ω)(?![\p{L}²]))/gu, '$1\u00a0');
// Copia completa: los ejemplos, los valores iniciales y el historial no comparten filas con lo que se está escribiendo
export const copiar = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
export const filaNueva = (f) => Object.fromEntries(f.cols.map((c) => [c.id, c.def ?? '']));

export function filasHTML(f, filas) {
  const lista = (Array.isArray(filas) ? filas : []).map((r) => r ?? {});
  const celda = (c, r, i) => {
    if (c.show && !c.show(r)) return '';
    const clave = `data-fc="${f.id}.${i}.${c.id}"`;
    const val = String(r[c.id] ?? '');
    const input = c.type === 'select'
      ? `<select ${clave}>${c.options.map(([k, l]) => `<option value="${esc(k)}" ${val === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : `<input ${clave} value="${esc(val)}" autocomplete="off"${c.type === 'text' ? (c.placeholder ? ` placeholder="${esc(c.placeholder)}"` : '') : ' inputmode="decimal"'}>`;
    return `<label${c.ancho ? ' class="todo"' : ''}><span>${esc(c.label)}</span>${input}</label>`;
  };
  const tope = f.max || MAX_FILAS;
  return `<div class="filas" role="group" aria-label="${esc(f.label)}"><p class="filas-t">${esc(f.label)}</p>${f.hint ? `<p class="filas-h">${f.hint}</p>` : ''}
    ${lista.map((r, i) => `<div class="rec"><div class="fila-h"><b>${esc(f.uno || 'Fila')} ${i + 1}</b>${lista.length > 1 ? `<button type="button" class="del" data-fila-quitar="${f.id}.${i}" aria-label="Quitar ${esc(f.uno || 'fila')} ${i + 1}">✕</button>` : ''}</div>
      <div class="g2">${f.cols.map((c) => celda(c, r, i)).join('')}</div></div>`).join('')}
    ${lista.length < tope ? `<button type="button" class="add" data-fila-agregar="${f.id}">+ ${esc(f.agregar || 'Agregar')}</button>` : `<p class="note">Máximo ${tope}.</p>`}</div>`;
}

// Filas con los números convertidos; los textos y las listas quedan como están
export const valoresFilas = (f, filas, num) => (Array.isArray(filas) ? filas : []).map((r) => Object.fromEntries(
  f.cols.map((c) => [c.id, c.type === 'text' || c.type === 'select' ? String(r?.[c.id] ?? '') : num(r?.[c.id])])));

// Escribe un dato con su clave «campo.fila.columna». Devuelve false si la fila ya no está.
export function escribirFila(raw, clave, valor) {
  const [campo, i, col] = String(clave).split('.');
  const fila = raw[campo]?.[Number(i)];
  if (!fila || !col) return false;
  fila[col] = valor;
  return true;
}
export function agregarFila(raw, f) {
  if (!Array.isArray(raw[f.id])) raw[f.id] = [];
  if (raw[f.id].length < (f.max || MAX_FILAS)) raw[f.id].push(filaNueva(f));
}
export function quitarFila(raw, f, i) {
  if ((raw[f.id]?.length || 0) > 1) raw[f.id].splice(i, 1);
}
