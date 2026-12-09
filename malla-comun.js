// Una sola malla de tierra por proyecto, compartida por el SEV (ρ equivalente), Tensiones de paso y contacto y la
// memoria de cálculo: si se cambia una medida en cualquiera de ellas, las otras la toman al abrirse. Funciones puras.
// state.malla = { A, B, he, ret, Sc, nB, Lr } como texto con punto decimal.

export const CAMPOS = ['A', 'B', 'he', 'ret', 'Sc', 'nB', 'Lr'];
// Nombre de cada medida en cada pantalla
export const MAPAS = {
  sev: { A: 'A', B: 'B', he: 'he' },
  paso: { A: 'Lx', B: 'Ly', he: 'h', ret: 'D', Sc: 'S', nB: 'nB', Lr: 'Lr' },
  memoria: { A: 'A', B: 'B', he: 'he', ret: 'ret', Sc: 'Sc', nB: 'nB', Lr: 'Lr' },
};
const COMA = { paso: true }; // pantallas que muestran coma decimal

const norm = (x) => String(x ?? '').trim().replace(',', '.');
const num = (x) => { const v = parseFloat(norm(x)); return Number.isFinite(v) ? v : null; };
const mismo = (a, b) => { const x = num(a); const y = num(b); return x != null && y != null ? Math.abs(x - y) < 1e-9 : norm(a) === norm(b); };
const tieneMedidas = (o, m) => o && num(o[m.A]) > 0 && num(o[m.B]) > 0;

// La malla del proyecto. La primera vez se arma con la que ya exista: la de la memoria, la de paso y contacto
// (si no es su ejemplo) o la del SEV.
export function mallaComun(state) {
  if (state.malla) return state.malla;
  const t = state.memoria?.tierra;
  const pc = state['paso-contacto'];
  const desde = !state.memoria?._ej && (t?.electrodo || 'malla') === 'malla' && tieneMedidas(t, MAPAS.memoria) ? ['memoria', t]
    : pc && !pc._ej && tieneMedidas(pc, MAPAS.paso) ? ['paso', pc]
      : tieneMedidas(state.sev?.malla, MAPAS.sev) ? ['sev', state.sev.malla] : null;
  if (!desde) return null;
  state.malla = {};
  guardarComun(state, desde[0], desde[1]);
  return state.malla;
}

// Copia la malla del proyecto a una pantalla (obj: sus datos). Solo pone las medidas que la malla tiene escritas.
// Devuelve las medidas que cambiaron.
export function traerComun(state, pantalla, obj) {
  const mc = mallaComun(state);
  if (!mc || !obj) return [];
  const cambios = [];
  for (const [k, campo] of Object.entries(MAPAS[pantalla])) {
    const v = norm(mc[k]);
    if (v === '' || mismo(v, obj[campo])) continue;
    obj[campo] = COMA[pantalla] ? v.replace('.', ',') : v;
    cambios.push(campo);
  }
  return cambios;
}

// Guarda en la malla del proyecto lo escrito en una pantalla. campos: solo esos (nombres de la pantalla), o todos.
export function guardarComun(state, pantalla, obj, campos = null) {
  if (!obj) return;
  state.malla ??= {};
  for (const [k, campo] of Object.entries(MAPAS[pantalla])) {
    if (campos && !campos.includes(campo)) continue;
    if (obj[campo] === undefined) continue;
    state.malla[k] = norm(obj[campo]);
  }
}

// Campo de una pantalla que es parte de la malla del proyecto
export const esDeMalla = (pantalla, campo) => Object.values(MAPAS[pantalla]).includes(campo);

// Texto corto: «20 × 20 m a 0,6 m, retícula 3 m»
export function textoMalla(mc) {
  if (!mc || !(num(mc.A) > 0 && num(mc.B) > 0)) return '';
  const c = (x) => String(num(x)).replace('.', ',');
  return `${c(mc.A)} × ${c(mc.B)} m${num(mc.he) > 0 ? ` a ${c(mc.he)} m` : ''}${num(mc.ret) > 0 ? `, retícula ${c(mc.ret)} m` : ''}${num(mc.Sc) > 0 ? `, ${c(mc.Sc)} mm²` : ''}${num(mc.nB) > 0 ? `, ${c(mc.nB)} barras de ${c(mc.Lr || 3)} m` : ''}`;
}
