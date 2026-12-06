// Diagramas y ejemplos de medición de resistividad (RIC N°06, anexo 6.6). SVG en línea para que funcione sin conexión.

const C_COR = '#c0392b'; // electrodos de corriente
const C_POT = '#1f6fb2'; // electrodos de potencial

function electrodo(x, label, color) {
  return `<g><line x1="${x}" y1="70" x2="${x}" y2="104" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="${x}" cy="66" r="5" fill="${color}"/>
    <text x="${x}" y="128" text-anchor="middle" font-size="14" font-weight="700" fill="${color}">${label}</text></g>`;
}
function cota(x1, x2, y, txt) {
  return `<g stroke="currentColor" stroke-width="1.2"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>
    <line x1="${x1}" y1="${y - 5}" x2="${x1}" y2="${y + 5}"/><line x1="${x2}" y1="${y - 5}" x2="${x2}" y2="${y + 5}"/></g>
    <text x="${(x1 + x2) / 2}" y="${y + 17}" text-anchor="middle" font-size="13" fill="currentColor">${txt}</text>`;
}
function equipo(xs) {
  // Telurómetro de 4 terminales al centro, con cables a cada electrodo
  const [c1, p1, p2, c2] = xs;
  const cx = (p1 + p2) / 2;
  const cab = (x, color, i) => `<path d="M${cx - 27 + i * 18} 34 C ${cx - 27 + i * 18} 50, ${x} 44, ${x} 61" fill="none" stroke="${color}" stroke-width="1.6"/>`;
  return `<rect x="${cx - 40}" y="6" width="80" height="28" rx="5" fill="#0f3d5e"/>
    <text x="${cx}" y="25" text-anchor="middle" font-size="12" fill="#fff" font-weight="700">Telurómetro</text>
    ${cab(c1, C_COR, 0)}${cab(p1, C_POT, 1)}${cab(p2, C_POT, 2)}${cab(c2, C_COR, 3)}`;
}
const suelo = `<rect x="0" y="86" width="560" height="60" fill="#a0784a" opacity=".18"/><line x1="0" y1="86" x2="560" y2="86" stroke="#7a5a35" stroke-width="2"/>`;

export function svgWenner() {
  const xs = [50, 203, 357, 510];
  return `<svg viewBox="0 0 560 172" class="diag" role="img" aria-label="Disposición de electrodos método Wenner">
    ${suelo}${equipo(xs)}
    ${electrodo(xs[0], 'C1', C_COR)}${electrodo(xs[1], 'P1', C_POT)}${electrodo(xs[2], 'P2', C_POT)}${electrodo(xs[3], 'C2', C_COR)}
    ${cota(xs[0], xs[1], 150, 'a')}${cota(xs[1], xs[2], 150, 'a')}${cota(xs[2], xs[3], 150, 'a')}
  </svg>`;
}
export function svgSchlumberger() {
  const xs = [40, 235, 325, 520];
  return `<svg viewBox="0 0 560 172" class="diag" role="img" aria-label="Disposición de electrodos método Schlumberger">
    ${suelo}${equipo(xs)}
    ${electrodo(xs[0], 'C1', C_COR)}${electrodo(xs[1], 'P1', C_POT)}${electrodo(xs[2], 'P2', C_POT)}${electrodo(xs[3], 'C2', C_COR)}
    ${cota(xs[0], xs[1], 150, 'n · a')}${cota(xs[1], xs[2], 150, 'a')}${cota(xs[2], xs[3], 150, 'n · a')}
  </svg>`;
}

const fmt = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });

// Ejemplos de sondeo (lecturas ilustrativas, terreno de dos capas: superficie húmeda sobre grava seca).
// Wenner: lecturas calculadas con un modelo de 55 Ω·m y 5 m sobre 350 Ω·m (redondeadas como en un telurómetro).
// Schlumberger: se ajustan a 41 Ω·m y 1,9 m sobre 158 Ω·m con 1,6 % de error. Comprobado en tests/ejemplos-reales.
export const EJ_WENNER = [[1, 8.8], [2, 4.5], [4, 2.6], [8, 1.93], [16, 1.53], [32, 1.11]];
export const EJ_SCHL = [[1, 1, 7.0], [1, 2, 2.6], [1, 4, 1.1], [1, 8, 0.42], [2, 8, 0.27], [2, 16, 0.085]];

export function guiaMedicion(metodo) {
  if (metodo === 'schl') {
    const filas = EJ_SCHL.map(([a, n, R]) => {
      const rho = Math.PI * n * (n + 1) * a * R;
      return `<tr><td>${fmt(a)}</td><td>${n}</td><td>${fmt((n + 0.5) * a)}</td><td>${fmt(R, 3)}</td><td>${fmt(rho)}</td></tr>`;
    }).join('');
    return `<div class="guia">
      <h4>Cómo medir con el método Schlumberger</h4>
      ${svgSchlumberger()}
      <ol>
        <li>Clava los 4 electrodos en línea recta. Los de potencial (P1, P2) quedan juntos al centro, separados una distancia <b>a</b>.</li>
        <li>Los de corriente (C1, C2) van hacia afuera, a <b>n · a</b> de cada electrodo de potencial.</li>
        <li>Conecta C1, P1, P2 y C2 a los bornes del telurómetro y anota la lectura <b>R</b>.</li>
        <li>Para medir más profundo, aleja solo C1 y C2 (sube n). P1 y P2 se mueven pocas veces, por eso es más rápido que Wenner.</li>
      </ol>
      <p class="formula">ρ = π · n · (n + 1) · a · R</p>
      <h4>Ejemplo de sondeo</h4>
      <table class="grid"><tr><th>a (m)</th><th>n</th><th>AB/2 (m)</th><th>R (Ω)</th><th>ρ (Ω·m)</th></tr>${filas}</table>
      <p class="note">AB/2 es la distancia del centro a C1 o C2, que se usa como referencia de profundidad. Cálculo de la primera fila: ρ = π · 1 · 2 · 1 · 7,0 = 44 Ω·m. La resistividad sube de 44 a 145 Ω·m a medida que se abren C1 y C2, lo que indica un suelo más resistivo en profundidad. Lecturas ilustrativas, no de un terreno real.</p>
    </div>`;
  }
  const filas = EJ_WENNER.map(([a, R]) => `<tr><td>${fmt(a)}</td><td>${fmt(a)}</td><td>${fmt(R, 2)}</td><td>${fmt(2 * Math.PI * a * R)}</td></tr>`).join('');
  return `<div class="guia">
    <h4>Cómo medir con el método Wenner</h4>
    ${svgWenner()}
    <ol>
      <li>Clava los 4 electrodos en línea recta, todos separados la <b>misma distancia a</b>. Enterrados poco, a no más de a/20.</li>
      <li>Los de los extremos (C1, C2) inyectan corriente; los del centro (P1, P2) miden potencial.</li>
      <li>Conecta cada electrodo a su borne del telurómetro y anota la lectura <b>R</b>.</li>
      <li>Repite aumentando a (1, 2, 4, 8, 16, 32 m...). Cada lectura representa el terreno hasta una profundidad aproximada igual a a.</li>
    </ol>
    <p class="formula">ρ = 2 · π · a · R</p>
    <h4>Ejemplo de sondeo</h4>
    <table class="grid"><tr><th>a (m)</th><th>Prof. aprox. (m)</th><th>R (Ω)</th><th>ρ (Ω·m)</th></tr>${filas}</table>
    <p class="note">Cálculo de la segunda fila: ρ = 2 · π · 2 · 4,5 = 56,5 Ω·m. La resistividad sube con la profundidad (de 55 a 223 Ω·m), lo que indica una capa húmeda sobre suelo más seco. Lecturas ilustrativas, no de un terreno real.</p>
  </div>`;
}

export const NOTA_RIC_MEDICION = 'RIC N°06, anexo 6.6: se aceptan Wenner o Schlumberger, uno solo por medición; electrodos en línea recta con alas de hasta 100 m (50 m aceptable, 30 m en casos extremos); en lomas, sobre una misma línea de nivel, o en dos rectas con un ángulo de 15° como máximo; telurómetro de 4 terminales con escala mínima de 1 Ω, resolución de 0,01 Ω o mejor y escala máxima de 100 Ω o más.';
