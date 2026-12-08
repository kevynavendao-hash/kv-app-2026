// Botones de ejemplo que se ven seleccionados: el ejemplo cargado queda marcado (relleno, ✓ y aria-pressed)
// hasta que se cambia un dato; los demás quedan como botón secundario. Así se ve qué ejemplo está en pantalla.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// clave: identifica el ejemplo; activo: si es el que está cargado; attrs: atributos extra del botón (data-*, id)
// solo: true si es el único botón de ejemplo (sin cargar queda como botón principal, no secundario)
// textoOn: texto cuando está cargado (si no, el mismo texto con ✓)
export function botonEjemplo(clave, texto, activo, attrs = '', solo = false, textoOn = texto) {
  const clase = activo ? 'ej-btn on' : solo ? 'ej-btn' : 'ej-btn ghost';
  return `<button type="button" ${attrs} class="${clase}" data-ej-clave="${esc(clave)}" data-ej-t="${esc(texto)}" data-ej-on="${esc(textoOn)}"${solo ? ' data-ej-solo' : ''} aria-pressed="${activo ? 'true' : 'false'}">${activo ? `✓ ${esc(textoOn)}` : esc(texto)}</button>`;
}

// Marca en pantalla, sin volver a dibujar, el ejemplo activo (clave) o ninguno (null)
export function marcarEjemplo(raiz, clave) {
  raiz?.querySelectorAll('button[data-ej-clave]').forEach((b) => {
    const on = clave != null && b.dataset.ejClave === String(clave);
    if (b.classList.contains('on') === on && b.getAttribute('aria-pressed') === String(on)) return;
    b.classList.toggle('on', on);
    b.classList.toggle('ghost', !on && !('ejSolo' in b.dataset));
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? `✓ ${b.dataset.ejOn ?? b.dataset.ejT}` : b.dataset.ejT;
  });
}
