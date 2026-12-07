// Placas de bornes de motores trifásicos de 6 bornes: velocidad única (Y/Δ) y dos velocidades
// (Dahlander y dos devanados separados). Marcas según IEC 60034-8: en los motores de dos
// velocidades la cifra va antes de la letra y crece con la velocidad (1U… baja, 2U… alta).
// Dibujo propio con currentColor, así se ve en tema claro y oscuro.

// Cada placa: dos filas de 3 bornes. red: fila a la que llegan L1, L2 y L3 (en ese orden de columnas).
// puentes: pares de bornes unidos con pletina. libres: bornes que quedan sin conectar (aislados).
const UNICA = { arriba: ['W2', 'U2', 'V2'], abajo: ['U1', 'V1', 'W1'] };
const DOS = { arriba: ['2U', '2V', '2W'], abajo: ['1U', '1V', '1W'] };

export const PLACAS = [
  {
    id: 'unica', titulo: 'Un devanado, velocidad única', sub: 'Motor normal de 6 bornes (U1-V1-W1 / U2-V2-W2)',
    esquemas: [
      { id: 'estrella', nombre: 'Estrella (Y)', conexion: 'red = tensión mayor de la placa', placa: UNICA, red: 'abajo',
        puentes: [['W2', 'U2'], ['U2', 'V2']], libres: [],
        nota: 'Una pletina horizontal une W2-U2-V2 (punto estrella). Cada bobina recibe la tensión de la red dividida por √3. Se usa cuando la red es la tensión mayor de la placa (placa 220/380 V en red de 380 V).' },
      { id: 'triangulo', nombre: 'Triángulo (Δ)', conexion: 'red = tensión menor de la placa', placa: UNICA, red: 'abajo',
        puentes: [['W2', 'U1'], ['U2', 'V1'], ['V2', 'W1']], libres: [],
        nota: 'Tres pletinas verticales: U1-W2, V1-U2 y W1-V2. Cada bobina recibe la tensión de la red. Se usa cuando la red es la tensión menor de la placa (placa 380/660 V en red de 380 V).' },
    ],
  },
  {
    id: 'dahlander-par', titulo: 'Dahlander de par constante o par variable', sub: 'Un devanado, dos velocidades 1:2 (Δ/YY o Y/YY)',
    esquemas: [
      { id: 'dpc-baja', nombre: 'Baja velocidad', conexion: 'Δ (par constante) o Y (par variable)', placa: DOS, red: 'abajo',
        puentes: [], libres: ['2U', '2V', '2W'],
        nota: 'La red entra a 1U, 1V y 1W. 2U, 2V y 2W quedan libres y aislados entre sí: no llevan puentes ni van a tierra.' },
      { id: 'dpc-alta', nombre: 'Alta velocidad', conexion: 'YY (doble estrella)', placa: DOS, red: 'arriba',
        puentes: [['1U', '1V'], ['1V', '1W']], libres: [],
        nota: 'La red entra a 2U, 2V y 2W y 1U-1V-1W se unen entre sí (en el tablero lo hace un tercer contactor). Así las dos mitades de cada fase quedan en paralelo: doble estrella. Comprueba el sentido de giro en las dos velocidades: en motores antiguos o rebobinados que no siguen la IEC 60034-8, la alta puede girar al revés y hay que cruzar dos fases en el contactor de alta.' },
    ],
  },
  {
    id: 'dahlander-pot', titulo: 'Dahlander de potencia constante', sub: 'Un devanado, dos velocidades 1:2 (YY/Δ)',
    esquemas: [
      { id: 'dpp-baja', nombre: 'Baja velocidad', conexion: 'YY (doble estrella)', placa: DOS, red: 'abajo',
        puentes: [['2U', '2V'], ['2V', '2W']], libres: [],
        nota: 'La red entra a 1U, 1V y 1W y se unen 2U-2V-2W. Es al revés que el de par constante: el puente va en la baja velocidad.' },
      { id: 'dpp-alta', nombre: 'Alta velocidad', conexion: 'Δ (triángulo)', placa: DOS, red: 'arriba',
        puentes: [], libres: ['1U', '1V', '1W'],
        nota: 'La red entra a 2U, 2V y 2W. 1U, 1V y 1W quedan libres y aislados entre sí. Comprueba el sentido de giro en las dos velocidades: si el motor no sigue la IEC 60034-8, cruza dos fases en el contactor de alta.' },
    ],
  },
  {
    id: 'dos-devanados', titulo: 'Dos devanados separados', sub: 'Dos velocidades en cualquier relación (por ejemplo 4/6 polos)',
    esquemas: [
      { id: 'dd-baja', nombre: 'Baja velocidad', conexion: 'Devanado 1 (Y interna)', placa: DOS, red: 'abajo',
        puentes: [], libres: ['2U', '2V', '2W'],
        nota: 'La red entra al devanado de baja: 1U, 1V y 1W. El devanado de alta (2U, 2V, 2W) queda libre y sin puentes.' },
      { id: 'dd-alta', nombre: 'Alta velocidad', conexion: 'Devanado 2 (Y interna)', placa: DOS, red: 'arriba',
        puentes: [], libres: ['1U', '1V', '1W'],
        nota: 'La red entra al devanado de alta: 2U, 2V y 2W. El devanado de baja queda libre y sin puentes.' },
    ],
  },
];

export const esquemaBornes = (id) => PLACAS.flatMap((p) => p.esquemas).find((e) => e.id === id);

// Nodos eléctricos de la placa: grupos de bornes unidos por pletinas, con la fase de red que les llega.
export function nodosPlaca(e) {
  const todos = [...e.placa.arriba, ...e.placa.abajo];
  const padre = Object.fromEntries(todos.map((b) => [b, b]));
  const raiz = (b) => (padre[b] === b ? b : (padre[b] = raiz(padre[b])));
  for (const [a, b] of e.puentes) padre[raiz(a)] = raiz(b);
  const fila = e.placa[e.red];
  const grupos = {};
  for (const b of todos) (grupos[raiz(b)] ??= { bornes: [], fase: null }).bornes.push(b);
  fila.forEach((b, i) => {
    const g = grupos[raiz(b)];
    if (g.fase) throw new Error(`${e.id}: dos fases en el mismo nodo (${g.fase} y L${i + 1})`);
    g.fase = `L${i + 1}`;
  });
  return Object.values(grupos);
}

const FASE = { L1: '#1f5fbf', L2: 'currentColor', L3: '#c62828' }; // RIC N°04, 5.32 (L2 negro: toma el color del texto)

export function svgPlaca(e) {
  const W = 230; const H = 170;
  const xs = [70, 115, 160];
  const yA = 70; const yB = 110; // filas de bornes
  const r = 7;
  const libres = new Set(e.libres);
  let s = `<rect x="44" y="50" width="146" height="80" rx="6" stroke-dasharray="4 3" opacity=".55"/>`;
  // Conductores de red: llegan por arriba a la fila superior o por abajo a la inferior
  const arriba = e.red === 'arriba';
  xs.forEach((x, i) => {
    const f = `L${i + 1}`;
    const y1 = arriba ? yA - r : yB + r;
    s += `<line x1="${x}" y1="${arriba ? 20 : H - 20}" x2="${x}" y2="${y1}" stroke="${FASE[f]}" stroke-width="2.6"/>`;
    s += `<text x="${x}" y="${arriba ? 14 : H - 6}" class="f">${f}</text>`;
  });
  // Pletinas
  const pos = {};
  e.placa.arriba.forEach((b, i) => { pos[b] = [xs[i], yA]; });
  e.placa.abajo.forEach((b, i) => { pos[b] = [xs[i], yB]; });
  for (const [a, b] of e.puentes) {
    const [x1, y1] = pos[a]; const [x2, y2] = pos[b];
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="pl" stroke-width="7" stroke-linecap="round"/>`;
  }
  // Bornes
  for (const [b, [x, y]] of Object.entries(pos)) {
    const libre = libres.has(b);
    s += `<circle cx="${x}" cy="${y}" r="${r}" class="${libre ? 'lib' : 'bo'}"${libre ? ' stroke-dasharray="2.5 2"' : ''}/>`;
    s += `<circle cx="${x}" cy="${y}" r="2" fill="currentColor" stroke="none"/>`;
    s += `<text x="${x + 10}" y="${y === yA ? y - 9 : y + 17}" class="b">${b}</text>`;
  }
  if (e.libres.length) s += `<text x="${W / 2}" y="${arriba ? 148 : 42}" class="m">${e.libres.join(', ')} libres y aislados</text>`;
  return `<svg class="simb bornes" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Placa de bornes, ${e.nombre}: ${descripcion(e)}" fill="none" stroke="currentColor" stroke-width="1.6"><style>.bornes text{fill:currentColor;stroke:none;font:600 10px system-ui,sans-serif;text-anchor:middle}.bornes text.b{text-anchor:start}.bornes text.f{font-weight:700;font-size:11px}.bornes text.m{font-weight:500;font-size:9.5px;font-style:italic;opacity:.8}.bornes .bo{fill:var(--card,#fff)}.bornes .lib{fill:none;opacity:.7}.bornes .pl{stroke:#b8862b}</style>${s}</svg>`;
}

// Texto que describe la conexión (para lectores de pantalla y para las pruebas)
export function descripcion(e) {
  const fila = e.placa[e.red];
  const red = fila.map((b, i) => `L${i + 1}→${b}`).join(', ');
  const nodos = nodosPlaca(e).filter((g) => g.bornes.length > 1 && !g.fase).map((g) => g.bornes.join('-'));
  const pl = e.puentes.length && !nodos.length ? e.puentes.map((p) => p.join('-')).join(', ') : nodos.join(', ');
  return `${red}${pl ? `; puentes ${pl}` : ''}${e.libres.length ? `; libres ${e.libres.join(', ')}` : ''}`;
}

export function htmlPlacas() {
  return PLACAS.map((p) => `<h4>${p.titulo}</h4><p class="note">${p.sub}</p>
    <div class="simb-par bornes-par">${p.esquemas.map((e) => `<figure>${svgPlaca(e)}<figcaption><b>${e.nombre}</b> · ${e.conexion}<br>${e.nota}</figcaption></figure>`).join('')}</div>`).join('');
}
