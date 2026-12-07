// Lienzos a pantalla completa: firma con el dedo y anotaciones sobre fotos (flechas, círculos, trazos y texto).
// Devuelven una imagen en data URL, o null si se cancela. Solo DOM y canvas, sin dependencias.

const COLORES = [['#e4002b', 'Rojo'], ['#ffd400', 'Amarillo'], ['#00a651', 'Verde'], ['#111111', 'Negro'], ['#ffffff', 'Blanco']];

function modal(html) {
  const el = document.createElement('div');
  el.className = 'lienzo-modal';
  el.innerHTML = html;
  document.body.appendChild(el);
  document.body.classList.add('sin-scroll');
  const cerrar = () => { el.remove(); document.body.classList.remove('sin-scroll'); };
  return { el, cerrar };
}

// Posición del puntero en coordenadas del canvas (el canvas se muestra escalado con CSS)
const punto = (cv, e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * cv.width) / r.width, y: ((e.clientY - r.top) * cv.height) / r.height }; };

// ---------- Firma ----------
export function pedirFirma({ titulo = 'Firma' } = {}) {
  return new Promise((resolver) => {
    const { el, cerrar } = modal(`<div class="lienzo-caja">
      <div class="lienzo-top"><b>${titulo}</b><small>Firma con el dedo dentro del recuadro</small></div>
      <canvas class="lienzo-firma" width="900" height="360"></canvas>
      <div class="actions"><button type="button" data-a="ok">✓ Usar firma</button><button type="button" class="ghost" data-a="borrar">Borrar</button><button type="button" class="ghost" data-a="no">Cancelar</button></div></div>`);
    const cv = el.querySelector('canvas'); const g = cv.getContext('2d');
    g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0b2a4a';
    let dibujando = false; let algo = false;
    cv.addEventListener('pointerdown', (e) => { dibujando = true; algo = true; cv.setPointerCapture(e.pointerId); const p = punto(cv, e); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + 0.1, p.y); g.stroke(); });
    cv.addEventListener('pointermove', (e) => { if (!dibujando) return; const p = punto(cv, e); g.lineTo(p.x, p.y); g.stroke(); });
    const fin = () => { dibujando = false; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    el.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'borrar') { g.clearRect(0, 0, cv.width, cv.height); algo = false; }
      if (a === 'no') { cerrar(); resolver(null); }
      if (a === 'ok') { cerrar(); resolver(algo ? recortar(cv) : null); }
    });
  });
}

// Deja solo el área firmada (con un margen) para que no quede un PNG enorme y casi vacío
function recortar(cv) {
  const g = cv.getContext('2d');
  const { data, width, height } = g.getImageData(0, 0, cv.width, cv.height);
  let x0 = width; let y0 = height; let x1 = 0; let y1 = 0;
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (data[(y * width + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0 || y1 <= y0) return cv.toDataURL('image/png');
  const m = 12; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(width, x1 + m); y1 = Math.min(height, y1 + m);
  const out = document.createElement('canvas'); out.width = x1 - x0; out.height = y1 - y0;
  out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
}

// ---------- Anotar foto ----------
// Herramientas: flecha, círculo (elipse), trazo libre y texto. Cada marca se guarda como objeto para poder deshacer.
export function dibujarMarca(g, m, escala = 1) {
  g.save();
  g.strokeStyle = m.color; g.fillStyle = m.color; g.lineWidth = m.grosor * escala; g.lineCap = 'round'; g.lineJoin = 'round';
  // Contorno oscuro para que se lea sobre cualquier fondo
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 3 * escala;
  if (m.tipo === 'trazo' && m.pts.length) {
    g.beginPath(); g.moveTo(m.pts[0].x, m.pts[0].y); for (const p of m.pts.slice(1)) g.lineTo(p.x, p.y); g.stroke();
  } else if (m.tipo === 'circulo') {
    const cx = (m.a.x + m.b.x) / 2; const cy = (m.a.y + m.b.y) / 2;
    g.beginPath(); g.ellipse(cx, cy, Math.max(2, Math.abs(m.b.x - m.a.x) / 2), Math.max(2, Math.abs(m.b.y - m.a.y) / 2), 0, 0, Math.PI * 2); g.stroke();
  } else if (m.tipo === 'flecha') {
    const ang = Math.atan2(m.b.y - m.a.y, m.b.x - m.a.x); const L = Math.max(14, m.grosor * 4) * escala;
    g.beginPath(); g.moveTo(m.a.x, m.a.y); g.lineTo(m.b.x, m.b.y); g.stroke();
    g.beginPath(); g.moveTo(m.b.x, m.b.y);
    g.lineTo(m.b.x - L * Math.cos(ang - 0.45), m.b.y - L * Math.sin(ang - 0.45));
    g.lineTo(m.b.x - L * Math.cos(ang + 0.45), m.b.y - L * Math.sin(ang + 0.45)); g.closePath(); g.fill();
  } else if (m.tipo === 'texto' && m.texto) {
    const t = Math.round(m.grosor * 5 * escala);
    g.font = `bold ${t}px system-ui, sans-serif`; g.textBaseline = 'top';
    const w = g.measureText(m.texto).width;
    g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(m.a.x - 4, m.a.y - 4, w + 8, t + 8);
    g.fillStyle = m.color; g.fillText(m.texto, m.a.x, m.a.y);
  }
  g.restore();
}

export function anotarFoto(src) {
  return new Promise((resolver) => {
    const img = new Image();
    img.onerror = () => resolver(null);
    img.onload = () => {
      const { el, cerrar } = modal(`<div class="lienzo-caja lienzo-foto">
        <div class="lienzo-herr">
          <div class="seg">${[['flecha', '➚ Flecha'], ['circulo', '◯ Círculo'], ['trazo', '✎ Lápiz'], ['texto', 'T Texto']].map(([k, l], i) => `<button type="button" data-h="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
          <div class="lienzo-colores">${COLORES.map(([c, n], i) => `<button type="button" data-c="${c}" title="${n}" aria-label="${n}" class="${i ? '' : 'on'}" style="background:${c}"></button>`).join('')}</div>
        </div>
        <input class="lienzo-txt" maxlength="60" placeholder="Escribe el texto y toca la foto donde va" hidden>
        <canvas class="lienzo-lamina"></canvas>
        <div class="actions"><button type="button" data-a="ok">✓ Guardar marcas</button><button type="button" class="ghost" data-a="deshacer">↶ Deshacer</button><button type="button" class="ghost" data-a="no">Cancelar</button></div></div>`);
      const cv = el.querySelector('canvas'); const g = cv.getContext('2d'); const txt = el.querySelector('.lienzo-txt');
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const escala = Math.max(1, Math.max(cv.width, cv.height) / 800);
      const marcas = []; let actual = null; let herr = 'flecha'; let color = COLORES[0][0];
      const pintar = () => { g.drawImage(img, 0, 0); for (const m of marcas) dibujarMarca(g, m, escala); if (actual) dibujarMarca(g, actual, escala); };
      pintar();
      cv.addEventListener('pointerdown', (e) => {
        const p = punto(cv, e);
        if (herr === 'texto') {
          const t = txt.value.trim();
          if (t) { marcas.push({ tipo: 'texto', a: p, texto: t, color, grosor: 5 }); pintar(); } else txt.focus();
          return;
        }
        cv.setPointerCapture(e.pointerId);
        actual = herr === 'trazo' ? { tipo: 'trazo', pts: [p], color, grosor: 5 } : { tipo: herr, a: p, b: p, color, grosor: 5 };
      });
      cv.addEventListener('pointermove', (e) => {
        if (!actual) return;
        const p = punto(cv, e);
        if (actual.tipo === 'trazo') actual.pts.push(p); else actual.b = p;
        pintar();
      });
      const fin = () => {
        if (!actual) return;
        const chico = actual.tipo !== 'trazo' && Math.hypot(actual.b.x - actual.a.x, actual.b.y - actual.a.y) < 6 * escala;
        if (!chico) marcas.push(actual);
        actual = null; pintar();
      };
      cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.h) { herr = b.dataset.h; el.querySelectorAll('[data-h]').forEach((x) => x.classList.toggle('on', x === b)); txt.hidden = herr !== 'texto'; if (herr === 'texto') txt.focus(); }
        if (b.dataset.c) { color = b.dataset.c; el.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); }
        if (b.dataset.a === 'deshacer') { marcas.pop(); pintar(); }
        if (b.dataset.a === 'no') { cerrar(); resolver(null); }
        if (b.dataset.a === 'ok') { cerrar(); resolver(marcas.length ? cv.toDataURL('image/jpeg', 0.8) : null); }
      });
    };
    img.src = src;
  });
}
