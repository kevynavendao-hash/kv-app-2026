// Pasar resultados entre secciones: arma los datos de una calculadora con lo calculado en otra
// (memoria de cálculo → balance de fases, grupo electrógeno y RIC N°14). Funciones puras.

const coma = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');

// Balance de fases de un tablero trifásico: sus circuitos monofásicos (cada uno de los «cant» iguales) y los
// subtableros monofásicos que alimenta van como cargas en A; lo trifásico se suma aparte en kW.
// t: un tablero de calcularTableros(m).tableros; tab: el resultado completo.
export function balanceDesdeTablero(t, tab) {
  if (!t || String(t.tablero?.fases ?? '3') === '1') return null;
  const cargas = []; let Ptri = 0; let Stri = 0;
  for (const c of t.circ || []) {
    if (c.tri) { Ptri += c.P * c.cant; Stri += c.S * c.cant; continue; }
    if (!(c.I > 0)) continue;
    const nombre = (c.nombre || 'Circuito').replace(/[;\n]+/g, ' ').trim();
    for (let i = 1; i <= c.cant; i++) cargas.push(`${nombre}${c.cant > 1 ? ` (${i} de ${c.cant})` : ''} ${coma(c.I)} A`);
  }
  for (const h of tab?.tableros || []) {
    if (h.desde !== t.id) continue;
    if (String(h.tablero?.fases ?? '3') === '1') { if (h.alim?.In > 0) cargas.push(`${(h.nombre || 'Subtablero').replace(/[;\n]+/g, ' ')} ${coma(h.alim.In)} A`); }
    else { Ptri += h.Pd; Stri += Math.hypot(h.Pd, h.Qd); }
  }
  if (cargas.length < 2) return null;
  return {
    cargas: cargas.join('; '), V: String(tab?.datos?.Vf ?? 220),
    tri: Ptri > 0 ? coma(Ptri / 1000, 2) : '', fp: Ptri > 0 && Stri > 0 ? coma(Ptri / Stri, 2) : '1',
    n: cargas.length,
  };
}

// Tableros trifásicos que tienen algo para repartir entre R, S y T
export const tablerosParaBalance = (tab) => (tab?.tableros || []).filter((t) => balanceDesdeTablero(t, tab));

// Grupo electrógeno: la demanda total con su factor de potencia sin banco (el banco no se deja conectado al grupo)
export function grupoDesdeMemoria(tab) {
  if (!(tab?.P > 0)) return null;
  const S = Math.hypot(tab.P, tab.Q || 0);
  return { P: coma(tab.P / 1000, 1), fp: coma(S > 0 ? tab.P / S : 1, 2), V: String(tab.datos?.V ?? 380) };
}

// RIC N°14: la mayor caída acumulada en alimentadores y la mayor de un circuito (del tablero al punto)
export function ric14DesdeMemoria(tab) {
  const ts = tab?.tableros || [];
  if (!ts.length) return null;
  const alim = Math.max(...ts.map((t) => t.pctAcum || 0));
  const ramales = ts.flatMap((t) => (t.circ || []).map((c) => c.caida?.pct).filter((x) => x != null));
  return { dvAlim: coma(alim, 2), ...(ramales.length ? { dvRamal: coma(Math.max(...ramales), 2) } : {}) };
}
