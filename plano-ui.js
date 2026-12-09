// Editor táctil del plano en "Nueva instalación": mover y redimensionar recintos, mover puntos y tablero,
// y ver la estimación de canalización y cable por circuito.
import { prepararPlano, estimarRecorridos, autoUbicar, repartir, dimensiones, absoluto, ALTO_DEFECTO, TIPOS_TRAMO, muros, vano, ABERTURAS, LADOS, MURO } from './plano.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { if (v == null || v === '') return null; const n = Number(String(v).trim().replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmt = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });
const r1 = (x) => Math.round(x * 10) / 10;
const coma = (x) => String(r1(x)).replace('.', ',');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ZOOMS = [1, 1.5, 2, 3];
let ultimoScroll = null; // posición dentro del plano ampliado, para no perderla al recalcular
const RELLENO = { dormitorio: '#e8f1fb', living: '#fdf3e1', comedor: '#fdf3e1', estar: '#fdf3e1', cocina: '#e9f7ef', bano: '#e6f6f8', lavadero: '#e6f6f8', pasillo: '#f2f2f2', exterior: '#eef6e4' };

/**
 * Dibuja la tarjeta del plano dentro de `slot` y la deja lista para editar.
 * ctx: { s: estado del asistente, r: resultado del cálculo, guardar(), recalcular() }
 */
export function montarPlano(slot, ctx) {
  const { s, r } = ctx;
  if (!slot || !(s.recintos || []).length) return;
  let modelo = prepararPlano(s, r);
  let est = estimarRecorridos(modelo, r);
  ctx.guardar();
  s.plano.modo ??= 'ver';
  s.plano.usar ??= true; // por defecto los materiales usan los metros del plano
  s.plano.rutas ??= true;
  // Recinto seleccionado (posición en s.recintos)
  const sel = () => (s.plano.sel != null && modelo.salas.some((x) => x.k === s.plano.sel) ? s.plano.sel : null);
  const salaDe = (k) => modelo.salas.find((x) => x.k === k);
  // Interruptor elegido en el modo "Letras" (guardado como "recinto|n")
  const swSel = () => {
    const [k, j] = String(s.plano.sw ?? '').split('|').map(Number);
    const sa = salaDe(k); const l = sa?.let?.i?.[j];
    return l ? { sa, j, letra: l } : null;
  };
  let nuevoSw = null; // lugar tocado para agregar un interruptor
  const colorDe = new Map();
  est.lista.forEach((c) => c.nodos.forEach((n) => colorDe.set(n, c.color)));

  // Detalle de metros sobrepuestos cuando el circuito no es todo del mismo tipo
  // (los metros embutidos se muestran como el total redondeado menos los sobrepuestos, para que sumen)
  const mixto = (pt, total) => {
    if (!pt) return '';
    const v = Math.min(total, Math.ceil(pt.vista)); const e = Math.max(0, total - v);
    if (!v) return '';
    return e ? `<small class="tipo-t">${e} emb. · ${v} sob.</small>` : '<small class="tipo-t">sobrepuesto</small>';
  };
  slot.innerHTML = `<div class="result plano-card">
    <h3>Plano y recorridos (aproximado)</h3>
    <p class="aviso-ref">⚠️ Plano referencial: puede tener errores. Comprueba siempre medidas, recorridos y cantidades en la obra.</p>
    <p class="note">Ordena los recintos como quedan en la obra y ajusta sus medidas. Los centros, enchufes e interruptores se reparten solos y los puedes mover. Con eso calculo cuánta canalización y cable lleva cada circuito.</p>
    <div class="seg plano-modo">${[['ver', 'Ver'], ['recintos', 'Recintos'], ['puntos', 'Puntos'], ['letras', 'Letras a, b…'], ['tramos', 'Embutido / sobrepuesto']].map(([k, l]) => `<button type="button" data-modo="${k}" class="${s.plano.modo === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="plano-box">
      <div class="plano-wrap"><svg class="plano ${s.plano.modo !== 'ver' ? 'edit' : ''}" id="plano-svg" xmlns="http://www.w3.org/2000/svg"><g id="plano-g"></g></svg></div>
      <div class="plano-zoom"><button type="button" data-z="-1" aria-label="Alejar">−</button><button type="button" data-z="1" aria-label="Acercar">+</button></div>
    </div>
    <div class="plano-ley">
      <span><svg viewBox="-1 -1 2 2"><circle r=".8" fill="#fff" stroke="currentColor" stroke-width=".25"/><path d="M-.55-.55.55.55M.55-.55-.55.55" stroke="currentColor" stroke-width=".25"/></svg> Centro</span>
      <span><svg viewBox="-1 -1 2 2"><path d="M-.8.3A.8.8 0 0 1 .8.3Z" fill="currentColor"/><line x1="-1" y1=".3" x2="1" y2=".3" stroke="currentColor" stroke-width=".2"/></svg> Enchufe</span>
      <span><svg viewBox="-1 -1 2 2"><circle r=".45" fill="#fff" stroke="currentColor" stroke-width=".25"/><path d="M.3-.3.9-.9" stroke="currentColor" stroke-width=".25"/></svg> Interruptor</span>
      <span><svg viewBox="-1 -1 2 2"><rect x="-.8" y="-.8" width="1.6" height="1.6" fill="#fff" stroke="currentColor" stroke-width=".25"/><text y=".45" text-anchor="middle" font-size="1.2" fill="currentColor">Q</text></svg> Equipo</span>
      <span><svg viewBox="-1 -1 2 2"><rect x="-.9" y="-.5" width="1.8" height="1" fill="currentColor"/></svg> Tablero</span>
      <span><svg viewBox="-1 -1 2 2"><circle r=".55" fill="currentColor"/></svg> Caja de derivación</span>
      <span><svg viewBox="0 -1 4 2"><line x1="0" y1="0" x2="4" y2="0" stroke="currentColor" stroke-width=".35"/></svg> Embutido</span>
      <span><svg viewBox="0 -1 4 2"><line x1="0" y1="0" x2="4" y2="0" stroke="currentColor" stroke-width=".35" stroke-dasharray=".8 .5"/></svg> Sobrepuesto</span>
      <span><b class="plano-l">a</b> Letra: el interruptor «a» enciende los centros «a»</span>
    </div>
    <div class="plano-circ">${est.lista.filter((c) => c.puntos).map((c) => `<button type="button" data-foco="${c.id}" style="--c:${c.color}">● ${c.id} ${esc(c.nombre)}</button>`).join('')}</div>
    <p class="min" id="plano-foco-txt"></p>
    <div id="plano-sel"></div>
    <div class="g2 plano-op">
      <label class="field"><span>Altura de cielo (m)</span><input id="plano-alto" inputmode="decimal" value="${esc(s.plano.alto ?? '')}" placeholder="${coma(ALTO_DEFECTO)}"></label>
      <label class="chk"><input type="checkbox" id="plano-rutas" ${s.plano.rutas ? 'checked' : ''}> Ver recorridos</label>
      <label class="chk"><input type="checkbox" id="plano-muros" ${s.plano.muros !== false ? 'checked' : ''}> Muros, puertas y ventanas</label>
    </div>
    <div class="actions"><button type="button" class="ghost" id="plano-auto">Reordenar recintos</button><button type="button" class="ghost" id="plano-rep">Repartir puntos</button></div>
    <h4>Estimación por circuito</h4>
    <table class="grid plano-tab"><tr><th>Circuito</th><th>Puntos</th><th>Canaliz.</th><th>Cable</th><th>Más lejos</th></tr>
      ${est.lista.map((c) => `<tr data-foco="${c.id}"><td><b style="color:${c.color}">${c.id}</b> ${esc(c.nombre)}</td><td>${c.puntos}</td><td>${c.canal} m${mixto(c.porTipo, c.canal)}</td><td>${c.cable} m</td><td>${c.masLejano} m</td></tr>`).join('')}
      <tr class="tot"><td><b>Total</b></td><td></td><td><b>${est.total.canal} m</b>${mixto(est.total.porTipo, est.total.canal)}</td><td><b>${est.total.cable} m</b></td><td></td></tr>
    </table>
    ${(() => {
      const ct = est.cajasTipo; if (!ct) return '';
      const n = (g) => ct[g].embutido + ct[g].vista;
      const emb = ct.centro.embutido + ct.artefacto.embutido + ct.derivacion.embutido;
      const sob = ct.centro.vista + ct.artefacto.vista + ct.derivacion.vista;
      return `<p class="min">Cajas: ${n('centro')} de centro, ${n('artefacto')} rectangulares (enchufes, interruptores y equipos) y ${n('derivacion')} de derivación en uniones${est.cajas ? `, de ellas ${est.cajas === 1 ? 'una puesta' : `${est.cajas} puestas`} en el plano` : ''}.${sob ? ` ${emb} embutidas y ${sob} sobrepuestas.` : ''}</p>`;
    })()}
    <label class="chk"><input type="checkbox" id="plano-usar" ${s.plano.usar ? 'checked' : ''}> Usar estos metros en los materiales de la cotización</label>
    ${est.masLejano && Math.abs(est.masLejano - (num(s.largoCircuito) || 15)) >= 2 ? `<button type="button" class="add" id="plano-largo">Usar ${est.masLejano} m (el punto más lejano) como largo de circuito para la caída de tensión</button>` : ''}
    <p class="note">Aproximado: recorridos en ángulo recto por el cielo desde el tablero, bajadas a enchufes (${coma(0.3)} m), interruptores (${coma(1.1)} m, RIC N°10 5.1.2.4) y equipos, fase, neutro y tierra en cada circuito y 10% extra para conexiones. En iluminación, a cada interruptor baja fase y retorno (3 hilos si dos interruptores tienen la misma letra, combinación) y el retorno sigue a los centros de su letra. Para un interruptor doble, pon dos interruptores juntos. Línea continua: tramo embutido; de trazos: sobrepuesto (cada tramo toma el tipo del punto al que llega, con su bajada). No incluye el alimentador ni desvíos por vigas o puertas: agrega un margen según la obra.</p>
  </div>`;

  const svg = slot.querySelector('#plano-svg');
  const g = slot.querySelector('#plano-g');
  const wrap = slot.querySelector('.plano-wrap');

  // ---------- Zoom ----------
  const nivel = () => (ZOOMS.includes(s.plano.zoom) ? s.plano.zoom : 1);
  function aplicarZoom() {
    const z = nivel();
    svg.style.width = `${z * 100}%`;
    svg.classList.toggle('zoom', z > 1);
    slot.querySelector('[data-z="-1"]').disabled = z === ZOOMS[0];
    slot.querySelector('[data-z="1"]').disabled = z === ZOOMS[ZOOMS.length - 1];
  }
  slot.querySelector('.plano-zoom').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-z]'); if (!b) return;
    const k = clamp(ZOOMS.indexOf(nivel()) + Number(b.dataset.z), 0, ZOOMS.length - 1);
    // mantiene el centro de lo que se ve
    const fx = (wrap.scrollLeft + wrap.clientWidth / 2) / wrap.scrollWidth; const fy = (wrap.scrollTop + wrap.clientHeight / 2) / wrap.scrollHeight;
    s.plano.zoom = ZOOMS[k]; ctx.guardar(); aplicarZoom();
    wrap.scrollLeft = fx * wrap.scrollWidth - wrap.clientWidth / 2; wrap.scrollTop = fy * wrap.scrollHeight - wrap.clientHeight / 2;
    ultimoScroll = [wrap.scrollLeft, wrap.scrollTop];
  });
  wrap.addEventListener('scroll', () => { ultimoScroll = [wrap.scrollLeft, wrap.scrollTop]; }, { passive: true });

  // ---------- Dibujo ----------
  let vb = null;
  function limites() {
    const xs = []; const ys = [];
    for (const sa of modelo.salas) { xs.push(sa.x, sa.x + sa.w); ys.push(sa.y, sa.y + sa.h); }
    xs.push(modelo.tablero[0]); ys.push(modelo.tablero[1]);
    for (const e of modelo.equipos) { xs.push(e.x); ys.push(e.y); }
    const m = 0.8;
    return { x: Math.floor(Math.min(...xs) - m), y: Math.floor(Math.min(...ys) - m), w: Math.ceil(Math.max(...xs) - Math.min(...xs) + 2 * m) + 1, h: Math.ceil(Math.max(...ys) - Math.min(...ys) + 2 * m) + 1 };
  }
  function encuadrar() {
    vb = limites();
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  }
  // Textos del plano. El dibujo está en metros, así que un texto mide ~0,3 unidades; algunos WebView de
  // Android calculan el avance de cada letra con un tamaño mínimo y las letras quedan una encima de otra
  // (se ven como manchas). Se dibujan a 100 unidades y se reducen con scale(), con un borde blanco para
  // que se lean sobre las líneas de los circuitos.
  const K = 100;
  const texto = (x, y, tam, contenido, attrs = '') => `<text transform="translate(${x} ${y}) scale(${tam / K})" font-size="${K}" ${attrs}>${contenido}</text>`;
  const halo = `stroke="#fff" stroke-width="${0.16 * K}" stroke-linejoin="round" paint-order="stroke"`;
  // Ancho aproximado de un texto (sans-serif) en metros, para que el nombre y las medidas quepan en el recinto
  const anchoTexto = (str, tam, negrita) => String(str).length * tam * (negrita ? 0.6 : 0.55);
  const ajustar = (str, tam, max, negrita, min = 0.14) => Math.max(min, Math.min(tam, max / Math.max(anchoTexto(str, 1, negrita), 0.01)));
  const simbolo = (t, x, y, color, extra = "") => {
    const c = color || '#555';
    if (t === 'c') return `<g ${extra}><circle cx="${x}" cy="${y}" r=".2" fill="#fff" stroke="${c}" stroke-width=".05"/><path d="M${x - 0.14} ${y - 0.14}L${x + 0.14} ${y + 0.14}M${x + 0.14} ${y - 0.14}L${x - 0.14} ${y + 0.14}" stroke="${c}" stroke-width=".05"/></g>`;
    if (t === 'e') return `<g ${extra}><path d="M${x - 0.18} ${y + 0.05}A.18 .18 0 0 1 ${x + 0.18} ${y + 0.05}Z" fill="${c}"/><line x1="${x - 0.22}" y1="${y + 0.05}" x2="${x + 0.22}" y2="${y + 0.05}" stroke="${c}" stroke-width=".04"/></g>`;
    if (t === 'i') return `<g ${extra}><circle cx="${x}" cy="${y}" r=".1" fill="#fff" stroke="${c}" stroke-width=".05"/><path d="M${x + 0.07} ${y - 0.07}L${x + 0.22} ${y - 0.22}" stroke="${c}" stroke-width=".05"/></g>`;
    if (t === 'q') return `<g ${extra}><rect x="${x - 0.2}" y="${y - 0.2}" width=".4" height=".4" fill="#fff" stroke="${c}" stroke-width=".05"/>${texto(x, y + 0.11, 0.3, 'Q', `text-anchor="middle" fill="${c}" stroke="none"`)}</g>`;
    return `<g ${extra}><rect x="${x - 0.3}" y="${y - 0.15}" width=".6" height=".3" fill="#14202b"/>${texto(x, y - 0.25, 0.28, 'T', 'text-anchor="middle" fill="#14202b" stroke="none"')}</g>`;
  };
  function etiquetaSala(sa) {
    const max = Math.max(sa.w - 0.24, 0.4);
    const medida = `${coma(sa.w)} × ${coma(sa.h)} m`;
    const t1 = ajustar(sa.nombre, 0.3, max, true); const t2 = ajustar(medida, 0.24, max, false, 0.12);
    const y1 = sa.y + 0.12 + t1 * 0.85; const y2 = y1 + 0.08 + t2 * 0.95;
    return `<g pointer-events="none">${texto(sa.x + 0.12, y1, t1, esc(sa.nombre), `font-weight="700" fill="#14202b" ${halo}`)}${texto(sa.x + 0.12, y2, t2, medida, `fill="#5b6875" ${halo}`)}</g>`;
  }
  function dibujar() {
    const L = [];
    const modo = s.plano.modo;
    const H = []; // zonas táctiles (puntos y esquinas para cambiar tamaño), encima de todo
    // Cuadrícula de 1 m
    for (let x = vb.x; x <= vb.x + vb.w; x++) L.push(`<line x1="${x}" y1="${vb.y}" x2="${x}" y2="${vb.y + vb.h}" stroke="#0001" stroke-width=".02"/>`);
    for (let y = vb.y; y <= vb.y + vb.h; y++) L.push(`<line x1="${vb.x}" y1="${y}" x2="${vb.x + vb.w}" y2="${y}" stroke="#0001" stroke-width=".02"/>`);
    // Recintos
    for (const sa of modelo.salas) {
      const elegido = sel() === sa.k;
      L.push(`<g data-room="${sa.i}"><rect x="${sa.x}" y="${sa.y}" width="${sa.w}" height="${sa.h}" fill="${RELLENO[sa.tipo] || '#f6f1fb'}" stroke="${elegido ? '#f2a900' : '#14202b'}" stroke-width="${elegido ? 0.1 : 0.06}"/>
        ${etiquetaSala(sa)}</g>`);
      if (modo === 'recintos') H.push(`<rect data-handle="${sa.i}" x="${sa.x + sa.w - 0.28}" y="${sa.y + sa.h - 0.28}" width=".42" height=".42" rx=".06" fill="#f2a900" stroke="#14202b" stroke-width=".03"/>`);
    }
    // Muros (20 cm) y tabiques (10 cm), con las puertas y ventanas de cada recinto
    if (s.plano.muros !== false) {
      L.push('<g pointer-events="none">');
      for (const m of muros(modelo.salas)) L.push(`<line x1="${m.x1}" y1="${m.y1}" x2="${m.x2}" y2="${m.y2}" stroke="#3d4650" stroke-width="${m.esp}" stroke-linecap="square"/>`);
      const elegida = sel() != null ? salaDe(sel()) : null;
      if (elegida) L.push(`<rect x="${elegida.x}" y="${elegida.y}" width="${elegida.w}" height="${elegida.h}" fill="none" stroke="#f2a900" stroke-width=".1"/>`);
      for (const sa of modelo.salas) {
        (s.recintos[sa.k]?.aberturas || []).forEach((ab) => {
          const v = vano(sa, ab);
          const fondo = RELLENO[sa.tipo] || '#f6f1fb';
          L.push(`<line x1="${v.x1}" y1="${v.y1}" x2="${v.x2}" y2="${v.y2}" stroke="${fondo}" stroke-width="${MURO + 0.04}"/>`);
          if (ab.tipo === 'ventana') {
            const [dx, dy] = v.dentro; const o = 0.06;
            for (const k of [-1, 0, 1]) L.push(`<line x1="${v.x1 + dx * o * k}" y1="${v.y1 + dy * o * k}" x2="${v.x2 + dx * o * k}" y2="${v.y2 + dy * o * k}" stroke="#3d4650" stroke-width=".02"/>`);
          } else {
            // Hoja abierta 90° hacia el interior y su arco de giro
            const [dx, dy] = v.dentro; const r = v.ancho;
            const px = v.x1 + dx * r; const py = v.y1 + dy * r;
            const barrido = (dx === 0 ? dy > 0 : dx < 0) ? 1 : 0;
            L.push(`<line x1="${v.x1}" y1="${v.y1}" x2="${px}" y2="${py}" stroke="#3d4650" stroke-width=".04"/>`);
            L.push(`<path d="M${px} ${py} A${r} ${r} 0 0 ${barrido} ${v.x2} ${v.y2}" fill="none" stroke="#3d4650" stroke-width=".02" stroke-dasharray=".08 .05"/>`);
          }
        });
      }
      L.push('</g>');
    }
    // Recorridos y símbolos no reciben toques: en "Mover recintos" el toque llega al recinto de abajo
    L.push('<g pointer-events="none">');
    // Circuito resaltado: el resto se ve tenue y en "Embutido / sobrepuesto" solo se tocan sus tramos
    const foco = est.lista.find((c) => c.id === s.plano.foco) || null;
    const enFoco = foco ? new Set([...foco.nodos.map((n) => n.clave), ...foco.tramos.map((x) => x.b.clave)]) : null;
    const tenue = (clave) => (enFoco && !enFoco.has(clave) ? 'opacity=".22"' : '');
    if (s.plano.rutas || modo === 'tramos' || foco) {
      const marcado = modo === 'tramos' ? s.plano.circTr : null;
      for (const c of foco ? [...est.lista.filter((x) => x !== foco), foco] : est.lista) {
        const op = foco ? (c === foco ? 1 : 0.12) : 0.8; const ancho = foco === c ? 0.03 : 0;
        if (foco && c !== foco && !s.plano.rutas) continue;
        for (const tr of c.tramos) {
          const { a, b } = tr; const pts = `${a.x},${a.y} ${b.x},${a.y} ${b.x},${b.y}`;
          const vista = tr.tipo === 'vista';
          if (marcado === c.id) L.push(`<polyline points="${pts}" fill="none" stroke="#f2a900" stroke-width=".2" opacity=".35"/>`);
          if (modo === 'tramos' && s.plano.trSel?.c === c.id && s.plano.trSel?.clave === tr.clave) L.push(`<polyline points="${pts}" fill="none" stroke="#f2a900" stroke-width=".3" opacity=".9"/>`);
          L.push(`<polyline points="${pts}" fill="none" stroke="${c.color}" stroke-width="${(vista ? 0.06 : 0.05) + ancho}" ${vista ? 'stroke-dasharray=".2 .12"' : ''} opacity="${op}"/>`);
          if (modo === 'tramos' && (!foco || c === foco)) H.push(`<polyline data-tr="${tr.clave}" data-c="${c.id}" points="${pts}" fill="none" stroke="transparent" stroke-width=".4" pointer-events="stroke"/>`);
        }
      }
    }
    // Puntos, con la letra de comando junto a interruptores y centros
    const tocable = (t) => modo === 'puntos' || (modo === 'letras' && (t === 'c' || t === 'i'));
    const hit = (attr, x, y, t) => (tocable(t) ? `<circle ${attr} cx="${x}" cy="${y}" r=".45" fill="transparent"/>` : '');
    const sw = modo === 'letras' ? swSel() : null;
    for (const sa of modelo.salas) {
      for (const t of ['c', 'e', 'i']) {
        (sa.pts[t] || []).forEach((f, j) => {
          const [x, y] = absoluto(sa, f);
          const nodo = est.lista.flatMap((c) => c.nodos).find((n) => n.sala === sa.i && n.tipo === t && n.j === j);
          const l = t === 'e' ? null : sa.let?.[t]?.[j];
          if (sw && l === sw.letra) L.push(`<circle cx="${x}" cy="${y}" r="${t === 'i' ? 0.24 : 0.32}" fill="#f2a90055" stroke="#f2a900" stroke-width="${sw.sa === sa && sw.j === j && t === 'i' ? 0.09 : 0.05}"/>`);
          const op = tenue(`${sa.i}|${t}|${j}`);
          L.push(simbolo(t, x, y, nodo ? colorDe.get(nodo) : null, op));
          if (l) L.push(texto(x + (t === 'i' ? 0.14 : 0.2), y - (t === 'i' ? 0.14 : 0.18), t === 'i' ? 0.32 : 0.28, esc(l), `font-weight="700" font-style="italic" fill="#14202b" ${halo} ${op}`));
          H.push(hit(`data-pt="${sa.i}|${t}|${j}"`, x, y, t));
        });
      }
    }
    modelo.equipos.forEach((e, n) => {
      const nodo = est.lista.flatMap((c) => c.nodos).find((x) => x.tipo === 'q' && x.k === e.k);
      L.push(simbolo('q', e.x, e.y, nodo ? colorDe.get(nodo) : null, tenue(`q|${n}`)));
      L.push(texto(e.x + 0.28, e.y + 0.08, 0.22, esc(e.nombre), `fill="#14202b" ${halo} ${tenue(`q|${n}`)}`));
      H.push(hit(`data-pt="q|${n}"`, e.x, e.y, 'q'));
    });
    const [tx, ty] = modelo.tablero;
    L.push(simbolo('t', tx, ty)); H.push(hit('data-pt="t"', tx, ty, 't'));
    // Cajas de derivación (punto negro, RIC N°18 anexo 18.3, símbolo 2.9); en gris si no quedan en un recorrido
    (modelo.cajas || []).forEach((k, n) => {
      const usada = est.cajasUsadas?.has(`k|${n}`);
      if ((modo === 'tramos' || modo === 'puntos') && s.plano.cajaSel === n) L.push(`<circle cx="${k.x}" cy="${k.y}" r=".26" fill="#f2a90055" stroke="#f2a900" stroke-width=".06"/>`);
      L.push(`<circle cx="${k.x}" cy="${k.y}" r=".12" fill="${usada ? '#14202b' : '#9aa7b3'}" stroke="#fff" stroke-width=".03" ${tenue(`k|${n}`)}/>`);
      if (modo === 'tramos' || modo === 'puntos') H.push(`<circle data-pt="k|${n}" cx="${k.x}" cy="${k.y}" r=".38" fill="transparent"/>`);
    });
    // Escala
    L.push(`<g><line x1="${vb.x + 0.3}" y1="${vb.y + vb.h - 0.3}" x2="${vb.x + 1.3}" y2="${vb.y + vb.h - 0.3}" stroke="#14202b" stroke-width=".05"/>${texto(vb.x + 0.8, vb.y + vb.h - 0.4, 0.24, '1 m', 'text-anchor="middle" fill="#14202b"')}</g>`);
    L.push('</g>');
    g.innerHTML = L.join('') + H.join('');
  }

  const AYUDA = {
    recintos: 'Toca un recinto para cambiar sus medidas. Arrástralo para moverlo y usa el cuadrado amarillo para cambiar su tamaño.',
    puntos: 'Arrastra los centros, enchufes, interruptores, equipos, cajas de derivación o el tablero (T) a su lugar.',
    letras: 'Toca un interruptor y después los centros que enciende: quedan con su misma letra. Para agregar otro interruptor, toca la pared del recinto donde va.',
    tramos: 'Toca un tramo para elegirlo. Puedes cambiarlo entre embutido (línea continua) y sobrepuesto (de trazos), o ponerle una caja de derivación para cambiar de tipo a mitad de camino. Cada tramo incluye la bajada al punto donde llega.',
  };
  function panelSeleccion() {
    const box = slot.querySelector('#plano-sel');
    if (s.plano.modo === 'letras') { panelLetras(box); return; }
    if (s.plano.modo === 'tramos') { panelTramos(box); return; }
    const i = sel();
    if (i == null) { box.innerHTML = AYUDA[s.plano.modo] ? `<p class="min">${AYUDA[s.plano.modo]}</p>` : ''; return; }
    const rec = s.recintos[i]; const d = dimensiones(rec);
    box.innerHTML = `<div class="rec plano-ed"><div class="rec-h"><b>${esc(salaDe(i)?.nombre || rec.tipo)}</b><button type="button" class="del" id="plano-x" aria-label="Cerrar">✕</button></div>
      <div class="g3"><label><span>Ancho (m)</span><input id="pl-w" inputmode="decimal" value="${coma(d.w)}"></label><label><span>Largo (m)</span><input id="pl-h" inputmode="decimal" value="${coma(d.h)}"></label><label><span>Superficie</span><output>${fmt(d.w * d.h)} m²</output></label></div>
      <div class="actions"><button type="button" class="ghost" id="pl-girar">↻ Girar</button><button type="button" class="ghost" id="pl-aplicar">Aplicar medidas</button></div>
      <h5 class="pl-ab-t">Puertas y ventanas</h5>
      ${(rec.aberturas || []).map((ab, n) => `<div class="g4 pl-ab" data-ab="${n}">
        <label><span>${ABERTURAS[ab.tipo]?.nombre || 'Puerta'}</span><select data-abk="lado">${Object.entries(LADOS).map(([k, t]) => `<option value="${k}"${ab.lado === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <label><span>Posición (%)</span><input data-abk="pos" inputmode="decimal" value="${Math.round((num(ab.pos) ?? 0.5) * 100)}"></label>
        <label><span>Ancho (m)</span><input data-abk="ancho" inputmode="decimal" value="${coma(num(ab.ancho) ?? ABERTURAS[ab.tipo]?.ancho ?? 0.8)}"></label>
        <button type="button" class="del" data-abdel="${n}" aria-label="Quitar">✕</button></div>`).join('')}
      <div class="actions"><button type="button" class="ghost" data-abadd="puerta">＋ Puerta</button><button type="button" class="ghost" data-abadd="ventana">＋ Ventana</button></div></div>`;
    const redib = () => { ctx.guardar(); dibujar(); };
    box.querySelectorAll('[data-abadd]').forEach((b) => { b.onclick = () => { (rec.aberturas ??= []).push({ tipo: b.dataset.abadd, lado: b.dataset.abadd === 'puerta' ? 's' : 'n', pos: 0.5, ancho: ABERTURAS[b.dataset.abadd].ancho }); redib(); panelSeleccion(); }; });
    box.querySelectorAll('[data-abdel]').forEach((b) => { b.onclick = () => { rec.aberturas.splice(Number(b.dataset.abdel), 1); redib(); panelSeleccion(); }; });
    box.querySelectorAll('[data-ab] [data-abk]').forEach((inp) => {
      inp.onchange = () => {
        const ab = rec.aberturas[Number(inp.closest('[data-ab]').dataset.ab)]; const k = inp.dataset.abk;
        if (k === 'lado') ab.lado = inp.value;
        else if (k === 'pos') { const v = num(inp.value); if (v != null) ab.pos = clamp(v / 100, 0, 1); } else { const v = num(inp.value); if (v > 0) ab.ancho = v; }
        redib();
      };
    });
    box.querySelector('#plano-x').onclick = () => { s.plano.sel = null; ctx.guardar(); dibujar(); panelSeleccion(); };
    box.querySelector('#pl-girar').onclick = () => { fijarMedidas(i, d.h, d.w); };
    box.querySelector('#pl-aplicar').onclick = () => {
      const w = num(box.querySelector('#pl-w').value); const h = num(box.querySelector('#pl-h').value);
      if (w > 0 && h > 0) fijarMedidas(i, w, h);
    };
  }
  function panelLetras(box) {
    const sw = swSel();
    if (nuevoSw) {
      const sa = salaDe(nuevoSw.k);
      box.innerHTML = `<div class="rec plano-ed"><div class="rec-h"><b>${esc(sa?.nombre || '')}</b><button type="button" class="del" id="plano-x" aria-label="Cerrar">✕</button></div>
        <div class="actions"><button type="button" id="pl-addsw">+ Agregar interruptor aquí</button></div></div>`;
      box.querySelector('#plano-x').onclick = () => { nuevoSw = null; panelSeleccion(); };
      box.querySelector('#pl-addsw').onclick = () => {
        const rec = s.recintos[nuevoSw.k];
        rec.pts.i.push(nuevoSw.f); rec.let.i.push(null); // la letra libre se asigna al recalcular
        s.plano.sw = `${nuevoSw.k}|${rec.pts.i.length - 1}`; nuevoSw = null; s.plano.usar = true;
        ctx.guardar(); ctx.recalcular();
      };
      return;
    }
    if (!sw) { box.innerHTML = `<p class="min">${AYUDA.letras}</p>`; return; }
    const n = modelo.salas.reduce((a, x) => a + (x.let?.c || []).filter((l) => l === sw.letra).length, 0);
    const otros = modelo.salas.reduce((a, x) => a + (x.let?.i || []).filter((l) => l === sw.letra).length, 0) - 1;
    const enSala = (sw.sa.let?.i || []).length;
    const letras = [...new Set([...Array.from({ length: 26 }, (_, k) => String.fromCharCode(97 + k)), sw.letra])];
    box.innerHTML = `<div class="rec plano-ed"><div class="rec-h"><b>Interruptor «${esc(sw.letra)}» · ${esc(sw.sa.nombre)}</b><button type="button" class="del" id="plano-x" aria-label="Cerrar">✕</button></div>
      <p class="min">Enciende ${n} ${n === 1 ? 'centro' : 'centros'}. Toca un centro para que quede con la letra «${esc(sw.letra)}».${otros > 0 ? ` Otro interruptor tiene la misma letra: se calcula como combinación (escalera).` : ''}</p>
      <div class="g2"><label><span>Letra</span><select id="pl-letra">${letras.map((l) => `<option ${l === sw.letra ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="actions"><button type="button" class="ghost" id="pl-quitar" ${enSala < 2 ? 'disabled title="Cada recinto con centros necesita al menos un interruptor"' : ''}>Quitar</button></div></div></div>`;
    box.querySelector('#plano-x').onclick = () => { s.plano.sw = null; ctx.guardar(); dibujar(); panelSeleccion(); };
    box.querySelector('#pl-letra').onchange = (ev) => {
      const nueva = ev.target.value; const vieja = sw.letra;
      sw.sa.let.i[sw.j] = nueva;
      // Si ningún otro interruptor usa la letra anterior, sus centros pasan a la nueva
      if (otros <= 0) for (const x of modelo.salas) x.let.c = x.let.c.map((l) => (l === vieja ? nueva : l));
      s.plano.usar = true; ctx.guardar(); ctx.recalcular();
    };
    box.querySelector('#pl-quitar').onclick = () => {
      if (enSala < 2) return;
      sw.sa.pts.i.splice(sw.j, 1); sw.sa.let.i.splice(sw.j, 1); sw.sa.can?.i?.splice(sw.j, 1);
      s.plano.sw = null; s.plano.usar = true; ctx.guardar(); ctx.recalcular();
    };
  }
  // Tipo del tramo que llega a un punto ("sala|tipo|n" o "q|n"); null vuelve al de la instalación
  function fijarCan(clave, v) {
    const [a, t, j] = clave.split('|');
    if (a === 'q') { const e = modelo.equipos[t]; if (e) s.equipos[e.k].can = v; return; }
    if (a === 'k') { const k = s.plano.cajas?.[t]; if (k) k.can = v; return; }
    const sa = modelo.salas[a]; if (!sa) return;
    const rec = s.recintos[sa.k]; rec.can ??= {}; (rec.can[t] ??= [])[Number(j)] = v;
  }
  let toque = null; // punto tocado sobre el tramo (para poner ahí la caja)
  const tramoSel = () => {
    const v = s.plano.trSel; if (!v) return null;
    const c = est.lista.find((x) => x.id === v.c); const tr = c?.tramos.find((x) => x.clave === v.clave);
    return tr ? { c, tr } : null;
  };
  const nombreNodo = (n) => {
    const sala = n.sala != null ? ` · ${modelo.salas[n.sala]?.nombre || ''}` : '';
    if (n.tipo === 'c') return `centro${n.letra ? ` «${n.letra}»` : ''}${sala}`;
    if (n.tipo === 'e') return `enchufe${sala}`;
    if (n.tipo === 'i') return `interruptor${n.letra ? ` «${n.letra}»` : ''}${sala}`;
    if (n.tipo === 'q') return modelo.equipos.find((e) => e.k === n.k)?.nombre || 'equipo';
    if (n.tipo === 'k') return 'caja de derivación';
    return 'tablero';
  };
  // Punto del recorrido en L (horizontal desde a y luego vertical hasta b) más cercano a p
  function sobreTramo(tr, p) {
    const { a, b } = tr; const q = { x: b.x, y: a.y };
    const cerca = (u, v) => { // segmento horizontal o vertical
      const x = clamp(p.x, Math.min(u.x, v.x), Math.max(u.x, v.x)); const y = clamp(p.y, Math.min(u.y, v.y), Math.max(u.y, v.y));
      return { x, y, d: Math.abs(p.x - x) + Math.abs(p.y - y) };
    };
    const c1 = cerca(a, q); const c2 = cerca(q, b);
    const m = c1.d <= c2.d ? c1 : c2;
    return { x: Math.round(m.x * 100) / 100, y: Math.round(m.y * 100) / 100 };
  }
  function panelTramos(box) {
    const c = est.lista.find((x) => x.id === s.plano.circTr);
    const pt = est.total.porTipo;
    const otro = (tipo) => (tipo === 'embutido' ? 'sobrepuesto' : 'embutido');
    let html = `<p class="min">${AYUDA.tramos}</p>`;
    const kSel = Number.isInteger(s.plano.cajaSel) ? modelo.cajas?.[s.plano.cajaSel] : null;
    const sel = kSel ? null : tramoSel();
    if (kSel) {
      const usada = est.cajasUsadas?.has(`k|${s.plano.cajaSel}`);
      const cc = est.lista.find((x) => x.id === kSel.c);
      html += `<div class="rec plano-ed"><div class="rec-h"><b>● Caja de derivación${cc ? ` · <span style="color:${cc.color}">${cc.id} ${esc(cc.nombre)}</span>` : ''}</b><button type="button" class="del" id="plano-x" aria-label="Cerrar">✕</button></div>
        ${usada ? '<p class="min">Toca el tramo antes o después de la caja para cambiar su tipo.</p>' : '<p class="min warn-s">Esta caja no queda en ningún recorrido de su circuito: muévela sobre un tramo en «Puntos» o quítala.</p>'}
        <div class="actions"><button type="button" class="ghost" id="pl-qcaja">Quitar caja</button></div></div>`;
    } else if (sel) {
      const { tr } = sel;
      const conCajaSw = (tr.b.tipo === 'k' && tr.b.sw) || (tr.b.tipo === 'i' && tr.a.tipo === 'k');
      html += `<div class="rec plano-ed"><div class="rec-h"><b>Tramo de <span style="color:${sel.c.color}">${sel.c.id}</span> hasta ${esc(nombreNodo(tr.b))}</b><button type="button" class="del" id="plano-x" aria-label="Cerrar">✕</button></div>
        <p class="min">${coma(tr.largo)} m, ${tr.tipo === 'vista' ? 'sobrepuesto' : 'embutido'}${tr.b.tipo !== 'k' && tr.b.tipo !== 'c' ? ' (incluye la bajada)' : ''}.</p>
        <div class="actions"><button type="button" class="ghost" id="pl-cambiar">Cambiar a ${otro(tr.tipo)}</button>${conCajaSw ? '' : '<button type="button" class="ghost" id="pl-caja">+ Caja de derivación aquí</button>'}</div>
        ${conCajaSw ? '' : '<p class="min">La caja corta el tramo en dos partes y cada una puede ser de un tipo distinto. Si la pones justo sobre un enchufe o interruptor, separa el tramo por el cielo de la bajada por el muro.</p>'}</div>`;
    }
    if (c) {
      html += `<div class="rec plano-ed"><div class="rec-h"><b style="color:${c.color}">${c.id} ${esc(c.nombre)}</b>${sel || kSel ? '' : '<button type="button" class="del" id="plano-x" aria-label="Cerrar">✕</button>'}</div>
        <p class="min">${Math.max(0, c.canal - Math.ceil(c.porTipo.vista))} m embutido · ${Math.ceil(c.porTipo.vista)} m sobrepuesto${c.cajas ? ` · ${c.cajas} ${c.cajas === 1 ? 'caja' : 'cajas'} de derivación` : ''}</p>
        <div class="actions"><button type="button" class="ghost" data-todo="embutido">Todo ${c.id} embutido</button><button type="button" class="ghost" data-todo="vista">Todo ${c.id} sobrepuesto</button></div></div>`;
    }
    html += `<p class="min">Toda la instalación: ${Math.max(0, est.total.canal - Math.ceil(pt.vista))} m embutido · ${Math.ceil(pt.vista)} m sobrepuesto${est.cajas ? ` · ${est.cajas} ${est.cajas === 1 ? 'caja' : 'cajas'} de derivación` : ''}.</p>
      <div class="actions"><button type="button" class="ghost" id="pl-reset">Volver todo a ${TIPOS_TRAMO[est.defecto].toLowerCase()}</button></div>`;
    box.innerHTML = html;
    box.querySelector('#plano-x')?.addEventListener('click', () => {
      if (kSel || sel) { s.plano.cajaSel = null; s.plano.trSel = null; } else s.plano.circTr = null;
      ctx.guardar(); dibujar(); panelSeleccion();
    });
    box.querySelector('#pl-qcaja')?.addEventListener('click', () => {
      s.plano.cajas.splice(s.plano.cajaSel, 1);
      s.plano.cajaSel = null; s.plano.trSel = null; s.plano.usar = true; ctx.guardar(); ctx.recalcular();
    });
    box.querySelector('#pl-cambiar')?.addEventListener('click', () => {
      const nuevo = sel.tr.tipo === 'embutido' ? 'vista' : 'embutido';
      fijarCan(sel.tr.clave, nuevo === est.defecto ? null : nuevo);
      s.plano.usar = true; ctx.guardar(); ctx.recalcular();
    });
    box.querySelector('#pl-caja')?.addEventListener('click', () => {
      const { tr, c: cc } = sel;
      const p = toque && toque.clave === tr.clave ? toque.p : { x: (tr.a.x + tr.b.x) / 2, y: tr.a.y };
      const { x, y } = sobreTramo(tr, p);
      const sw = tr.b.tipo === 'i' ? tr.clave : null;
      s.plano.cajas.push({ x, y, c: cc.id, ctipo: cc.tipo, can: tr.tipo === est.defecto ? null : tr.tipo, ...(sw ? { sw } : {}) });
      // queda elegido el tramo que sigue después de la caja, para cambiarlo si hace falta
      s.plano.trSel = { c: cc.id, clave: tr.clave }; s.plano.cajaSel = null; s.plano.usar = true;
      ctx.guardar(); ctx.recalcular();
    });
    box.querySelectorAll('[data-todo]').forEach((b) => { b.onclick = () => {
      for (const tr of c.tramos) fijarCan(tr.clave, b.dataset.todo === est.defecto ? null : b.dataset.todo);
      s.plano.usar = true; ctx.guardar(); ctx.recalcular();
    }; });
    box.querySelector('#pl-reset').onclick = () => {
      for (const x of est.lista) for (const tr of x.tramos) fijarCan(tr.clave, null);
      s.plano.usar = true; ctx.guardar(); ctx.recalcular();
    };
  }
  function tocarTramo(a) {
    const c = est.lista.find((x) => x.id === a.circ); const tr = c?.tramos.find((x) => x.clave === a.clave);
    if (!tr) return;
    toque = { clave: tr.clave, p: a.p };
    s.plano.trSel = { c: c.id, clave: tr.clave }; s.plano.circTr = c.id; s.plano.cajaSel = null;
    ctx.guardar(); dibujar(); panelSeleccion();
  }

  // Toque en el modo "Letras": elegir interruptor, asignar centro o preparar un interruptor nuevo
  function tocarLetras(a) {
    if (a.tipo === 'toqueSala') {
      const { sa, p } = a;
      let fx = clamp((p.x - sa.x) / sa.w, 0, 1); let fy = clamp((p.y - sa.y) / sa.h, 0, 1);
      // se pega a la pared más cercana
      const dist = [fx * sa.w, (1 - fx) * sa.w, fy * sa.h, (1 - fy) * sa.h];
      const k = dist.indexOf(Math.min(...dist));
      if (k === 0) fx = 0; else if (k === 1) fx = 1; else if (k === 2) fy = 0; else fy = 1;
      nuevoSw = { k: sa.k, f: [Math.round(fx * 100) / 100, Math.round(fy * 100) / 100] };
      s.plano.sw = null; dibujar(); panelSeleccion(); return;
    }
    nuevoSw = null;
    const [a0, t, j] = a.id.split('|'); const sa = modelo.salas[a0];
    if (t === 'i') {
      const v = `${sa.k}|${j}`; s.plano.sw = s.plano.sw === v ? null : v;
      ctx.guardar(); dibujar(); panelSeleccion(); return;
    }
    if (t === 'c') {
      const sw = swSel();
      if (!sw) { slot.querySelector('#plano-sel').innerHTML = '<p class="min warn-s">Primero toca el interruptor que enciende este centro.</p>'; return; }
      if (sa.let.c[j] === sw.letra) return;
      sa.let.c[j] = sw.letra; s.plano.usar = true;
      ctx.guardar(); ctx.recalcular();
    }
  }
  function fijarMedidas(i, w, h) {
    const rec = s.recintos[i];
    rec.ancho = coma(w); rec.largo = coma(h); rec.area = coma(r1(w * h));
    ctx.guardar(); ctx.recalcular();
  }

  // ---------- Arrastre ----------
  const aPlano = (ev) => {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
    const q = pt.matrixTransform(m.inverse()); return { x: q.x, y: q.y };
  };
  const pegar = (i, x, y, w, h) => { // ajusta a los bordes de otros recintos cercanos (30 cm)
    let bx = null; let by = null;
    for (const o of modelo.salas) {
      if (o.i === i) continue;
      for (const [a, b] of [[x, o.x], [x, o.x + o.w], [x + w, o.x], [x + w, o.x + o.w]]) if (Math.abs(a - b) < 0.3 && (bx == null || Math.abs(a - b) < Math.abs(bx))) bx = b - a;
      for (const [a, b] of [[y, o.y], [y, o.y + o.h], [y + h, o.y], [y + h, o.y + o.h]]) if (Math.abs(a - b) < 0.3 && (by == null || Math.abs(a - b) < Math.abs(by))) by = b - a;
    }
    return [r1(x + (bx || 0)), r1(y + (by || 0))];
  };
  let arr = null;
  svg.addEventListener('pointerdown', (ev) => {
    const modo = s.plano.modo; if (modo === 'ver') return;
    const t = ev.target.closest('[data-handle],[data-room],[data-pt]');
    const kz = modo === 'tramos' ? ev.target.closest('[data-pt^="k|"]') : null;
    const tr = modo === 'tramos' && !kz ? ev.target.closest('[data-tr]') : null;
    if (kz || tr) {
      arr = kz ? { tipo: 'toqueCaja', n: Number(kz.dataset.pt.split('|')[1]) } : { tipo: 'toqueTr', clave: tr.dataset.tr, circ: tr.dataset.c, p: aPlano(ev) };
      Object.assign(arr, { x0: ev.clientX, y0: ev.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop, mov: false });
      ev.preventDefault(); svg.setPointerCapture(ev.pointerId); return;
    }
    if (modo === 'letras' && t) {
      arr = t.dataset.pt ? { tipo: 'toque', id: t.dataset.pt } : { tipo: 'toqueSala', sa: modelo.salas[t.closest('[data-room]').dataset.room], p: aPlano(ev) };
      Object.assign(arr, { x0: ev.clientX, y0: ev.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop, mov: false });
      ev.preventDefault(); svg.setPointerCapture(ev.pointerId); return;
    }
    if (!t || modo === 'tramos' || (modo === 'puntos' && !t.dataset.pt)) { // zona vacía: desplaza el plano ampliado
      if (nivel() === 1) return;
      arr = { tipo: 'pan', x0: ev.clientX, y0: ev.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop, mov: false };
      ev.preventDefault(); svg.setPointerCapture(ev.pointerId); return;
    }
    const p = aPlano(ev);
    if (modo === 'recintos' && t.dataset.handle != null) {
      const sa = modelo.salas[t.dataset.handle]; arr = { tipo: 'tam', sa, p0: p, w0: sa.w, h0: sa.h };
    } else if (modo === 'recintos' && t.closest('[data-room]')) {
      const sa = modelo.salas[t.closest('[data-room]').dataset.room];
      const dentro = (k) => k.x >= sa.x - 0.01 && k.x <= sa.x + sa.w + 0.01 && k.y >= sa.y - 0.01 && k.y <= sa.y + sa.h + 0.01;
      arr = { tipo: 'sala', sa, dx: p.x - sa.x, dy: p.y - sa.y, cajas: (s.plano.cajas || []).filter(dentro).map((k) => [k, k.x - sa.x, k.y - sa.y]) };
    } else if (modo === 'puntos' && t.dataset.pt) {
      arr = { tipo: 'pt', id: t.dataset.pt };
    } else return;
    Object.assign(arr, { x0: ev.clientX, y0: ev.clientY, mov: false });
    ev.preventDefault();
    svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!arr) return;
    if (arr.tipo === 'pan') { wrap.scrollLeft = arr.sl - (ev.clientX - arr.x0); wrap.scrollTop = arr.st - (ev.clientY - arr.y0); return; }
    // Un toque con un leve temblor del dedo no cuenta como arrastre
    if (!arr.mov && Math.hypot(ev.clientX - arr.x0, ev.clientY - arr.y0) < 6) return;
    arr.mov = true;
    if (arr.tipo === 'toque' || arr.tipo === 'toqueSala' || arr.tipo === 'toqueTr' || arr.tipo === 'toqueCaja') { // en "Letras" y "Tramos" arrastrar desplaza el plano
      wrap.scrollLeft = arr.sl - (ev.clientX - arr.x0); wrap.scrollTop = arr.st - (ev.clientY - arr.y0); return;
    }
    const p = aPlano(ev);
    if (arr.tipo === 'sala') {
      const { sa } = arr; const [x, y] = pegar(sa.i, p.x - arr.dx, p.y - arr.dy, sa.w, sa.h);
      sa.x = x; sa.y = y; s.recintos[sa.k].px = x; s.recintos[sa.k].py = y;
      for (const [k, ox, oy] of arr.cajas) { k.x = Math.round((x + ox) * 100) / 100; k.y = Math.round((y + oy) * 100) / 100; }
    } else if (arr.tipo === 'tam') {
      const { sa } = arr;
      sa.w = Math.max(1, r1(arr.w0 + p.x - arr.p0.x)); sa.h = Math.max(1, r1(arr.h0 + p.y - arr.p0.y));
    } else {
      const [a, b, c] = arr.id.split('|');
      if (a === 't') modelo.tablero = s.plano.tablero = [r1(p.x), r1(p.y)];
      else if (a === 'q') { const e = modelo.equipos[b]; e.x = r1(p.x); e.y = r1(p.y); s.equipos[e.k].px = e.x; s.equipos[e.k].py = e.y; }
      else if (a === 'k') { const k = s.plano.cajas[b]; k.x = r1(p.x); k.y = r1(p.y); }
      else {
        const sa = modelo.salas[a];
        sa.pts[b][c] = [Math.round(clamp((p.x - sa.x) / sa.w, 0, 1) * 100) / 100, Math.round(clamp((p.y - sa.y) / sa.h, 0, 1) * 100) / 100];
      }
    }
    est = estimarRecorridos(modelo, r);
    colorDe.clear(); est.lista.forEach((c) => c.nodos.forEach((n) => colorDe.set(n, c.color)));
    dibujar();
  });
  const soltar = () => {
    if (!arr) return;
    const a = arr; arr = null;
    if (a.tipo === 'pan') return;
    if (a.tipo === 'toque' || a.tipo === 'toqueSala') { if (!a.mov) tocarLetras(a); return; }
    if (a.tipo === 'toqueTr') { if (!a.mov) tocarTramo(a); return; }
    if (a.tipo === 'toqueCaja') { if (!a.mov) { s.plano.cajaSel = a.n; s.plano.trSel = null; ctx.guardar(); dibujar(); panelSeleccion(); } return; }
    if (!a.mov) { if (a.tipo === 'sala') { s.plano.sel = sel() === a.sa.k ? null : a.sa.k; ctx.guardar(); dibujar(); panelSeleccion(); } return; }
    s.plano.usar = true;
    if (a.tipo === 'tam') { fijarMedidas(a.sa.k, a.sa.w, a.sa.h); return; }
    ctx.guardar(); ctx.recalcular();
  };
  svg.addEventListener('pointerup', soltar);
  svg.addEventListener('pointercancel', soltar);

  // ---------- Resaltar un circuito (chips y filas de la tabla) ----------
  function marcarFoco() {
    const f = est.lista.find((c) => c.id === s.plano.foco);
    slot.querySelectorAll('[data-foco]').forEach((el) => el.classList.toggle('on', el.dataset.foco === f?.id));
    slot.querySelector('.plano-circ').classList.toggle('foco', !!f);
    slot.querySelector('.plano-tab').classList.toggle('foco', !!f);
    slot.querySelector('#plano-foco-txt').textContent = f ? `Mostrando ${f.id} ${f.nombre}: ${f.puntos} puntos, ${f.canal} m de canalización y ${f.cable} m de cable. Tócalo de nuevo para ver todos.` : 'Toca un circuito para resaltarlo en el plano.';
  }
  slot.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-foco]'); if (!el) return;
    s.plano.foco = s.plano.foco === el.dataset.foco ? null : el.dataset.foco;
    ctx.guardar(); marcarFoco(); dibujar();
    if (el.tagName === 'TR' && s.plano.foco) slot.querySelector('.plano-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // ---------- Controles ----------
  slot.querySelector('.plano-modo').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-modo]'); if (!b) return;
    s.plano.modo = b.dataset.modo; nuevoSw = null; ctx.guardar();
    slot.querySelectorAll('[data-modo]').forEach((x) => x.classList.toggle('on', x === b));
    svg.classList.toggle('edit', s.plano.modo !== 'ver');
    dibujar(); panelSeleccion();
  });
  slot.querySelector('#plano-rutas').onchange = (ev) => { s.plano.rutas = ev.target.checked; ctx.guardar(); dibujar(); };
  slot.querySelector('#plano-muros').onchange = (ev) => { s.plano.muros = ev.target.checked; ctx.guardar(); dibujar(); };
  slot.querySelector('#plano-usar').onchange = (ev) => { s.plano.usar = ev.target.checked; ctx.guardar(); };
  slot.querySelector('#plano-alto').onchange = (ev) => { const v = num(ev.target.value); s.plano.alto = v > 1.8 && v < 12 ? coma(v) : ''; ctx.guardar(); ctx.recalcular(); };
  slot.querySelector('#plano-auto').onclick = () => {
    const recs = s.recintos.filter((x) => x && x.tipo);
    autoUbicar(recs, true); s.plano.tablero = null; s.plano.cajas = []; s.equipos.forEach((e) => { delete e.px; delete e.py; });
    ctx.guardar(); ctx.recalcular();
  };
  slot.querySelector('#plano-rep').onclick = () => {
    for (const rec of s.recintos) if (rec.pts) { const d = dimensiones(rec); for (const t of ['c', 'e', 'i']) rec.pts[t] = repartir(t, (rec.pts[t] || []).length, d.w, d.h); }
    ctx.guardar(); ctx.recalcular();
  };
  const bl = slot.querySelector('#plano-largo');
  if (bl) bl.onclick = () => { s.largoCircuito = String(est.masLejano); ctx.guardar(); ctx.recalcular(true); };

  encuadrar(); aplicarZoom(); marcarFoco(); dibujar(); panelSeleccion();
  if (ultimoScroll && nivel() > 1) [wrap.scrollLeft, wrap.scrollTop] = ultimoScroll;
}
