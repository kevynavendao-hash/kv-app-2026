// Exporta un SVG como imagen PNG (fondo blanco, 2,5 veces la resolución): en la app Android la guarda en
// Documentos › Calculadoras RIC; en el navegador la comparte o la descarga.
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';

export async function exportarSvgPng(svg, nombre, titulo, msgEl) {
  const msg = (t) => { if (msgEl) msgEl.textContent = t; };
  try {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    await new Promise((ok, err) => { img.onload = ok; img.onerror = err; img.src = url; });
    const k = 2.5;
    const cv = document.createElement('canvas');
    cv.width = img.width * k; cv.height = img.height * k;
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    if (esNativo()) {
      try { await guardarArchivo(blob, nombre); msg('Imagen guardada en Mis archivos › Documentos › Calculadoras RIC.'); }
      catch { await compartirArchivo(blob, nombre, titulo); }
      return;
    }
    const file = new File([blob], nombre, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: titulo }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    msg(`Imagen descargada: ${nombre}`);
  } catch (err) { console.error(err); msg('No se pudo generar la imagen.'); }
}

// SVG a PNG (data URL) para ponerlo en un PDF. Solo en el navegador; fuera de él devuelve null.
// tipo 'image/jpeg' pesa mucho menos en dibujos con muchos colores (el armado del tablero).
export async function svgADataUrl(svg, k = 2.5, tipo = 'image/png', calidad = 0.88) {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((ok, err) => { img.onload = ok; img.onerror = err; img.src = url; });
    const cv = document.createElement('canvas');
    cv.width = img.width * k; cv.height = img.height * k;
    const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL(tipo, calidad), w: img.width, h: img.height };
  } finally { URL.revokeObjectURL(url); }
}
