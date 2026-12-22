// Pruebas de la auditoría de cálculos y reglamento (diciembre de 2026). Cada una cuida un error encontrado y corregido.
import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularInstalacion } from '../instalacion.js';
import { caidaTension, RHO_CAIDA_CU, SECCIONES_MM2, X_CAIDA } from '../calc.js';
import * as CC from '../cortocircuito.js';
import { calcularMemoria } from '../memoria.js';
import * as PS from '../pasos.js';
import * as QH from '../que-hacer.js';
import { calcularArbol, EJEMPLO_ARBOL } from '../tableros.js';

test('Nueva instalación: la caída que se muestra del alimentador nunca pasa el límite elegido (RIC N°03, 5.1.3)', () => {
  let revisados = 0;
  for (const sistema of ['mono', 'tri']) {
    for (const canalAlimentador of ['embutido', 'subterraneo', 'vista']) {
      for (const L of [5, 20, 35, 50, 73, 90, 120, 160]) {
        for (const W of [800, 2500, 4000, 7000]) {
          const r = calcularInstalacion({ tipo: 'comercio', sistema, canalizaciones: ['embutido'], canalAlimentador, largoAlimentador: L, largoCircuito: 15, temp: 30,
            recintos: [{ tipo: 'local', area: 60, centros: 8, wCentro: 36 }], equipos: [{ nombre: 'A', W }, { nombre: 'B', W }] });
          const al = r.alimentador;
          if (!al?.S) continue;
          revisados++;
          assert.ok(al.caidaMm <= 3 + 1e-9, `${sistema} ${canalAlimentador} ${L} m ${W} W: ${al.Smm} mm² da ${al.caidaMm} %`);
          // La caída mostrada sale de la misma sección, con la resistividad a temperatura de servicio y la reactancia
          const pct = caidaTension({ sistema, V: sistema === 'tri' ? 380 : 220, I: r.InGeneral, L, S: al.Smm, fp: 1, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct;
          assert.ok(Math.abs(pct - al.caidaMm) < 1e-9);
          assert.ok(al.cap.Ic >= r.InGeneral - 1e-9);
        }
      }
    }
  }
  assert.ok(revisados > 100);
});

test('«Qué hacer»: la sección propuesta por caída cumple con la misma resistividad del resultado', () => {
  const lista = SECCIONES_MM2;
  for (const [V, I, L, S, sistema] of [[220, 32, 45, 6, 'mono'], [380, 63, 90, 16, 'tri'], [220, 16, 52, 2.5, 'mono'], [380, 125, 140, 50, 'tri']]) {
    const pct = caidaTension({ sistema, V, I, L, S, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct;
    assert.ok(pct > 3);
    const html = QH.qhCaida({ sistema, V, I, L, S, pct, pctMax: 3, lista });
    const sug = Number(html.match(/Sube la sección a ([\d.,]+) mm²/)[1].replace(',', '.'));
    assert.ok(caidaTension({ sistema, V, I, L, S: sug, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct <= 3 + 1e-9, `${sug} mm²`);
    // y es la primera que cumple
    const ant = lista[lista.indexOf(sug) - 1];
    assert.ok(caidaTension({ sistema, V, I, L, S: ant, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct > 3);
  }
});

// Falla a tierra al final de un tramo: la vuelta es por la tierra de protección (RIC N°05, 8.7.6.2), que en cobre es de
// 25 mm² entre 25 y 50 mm² de fase y la mitad sobre 50 (RIC N°06, anexo 6.7). Antes se contaba dos veces la fase.
test('Ik mínima: la vuelta de la falla usa la tierra de protección mínima, no otra fase', () => {
  const d = structuredClone(EJEMPLO_ARBOL);
  const st = d.nodos.find((n) => n.id === 'st1'); Object.assign(st, { L: 40, S: 50 });
  const r = calcularArbol(d);
  const U0 = 380 / Math.sqrt(3); const Zf = (1.05 * 380) / (Math.sqrt(3) * 10); // mΩ, 10 kA en el empalme
  const R = 2 * 22.5 * 25 / 16 + 22.5 * 40 * (1 / 50 + 1 / 25); const X = Zf + 2 * 0.08 * (25 + 40);
  assert.ok(Math.abs(r.res.st1.IkMin - (0.95 * U0) / Math.hypot(R, X)) < 1e-9);
  // Aluminio: la tierra de protección es igual a la fase (nota del anexo 6.7)
  st.material = 'al';
  const Ral = 2 * 22.5 * 25 / 16 + 2 * 36 * 40 / 50;
  assert.ok(Math.abs(calcularArbol(d).res.st1.IkMin - (0.95 * U0) / Math.hypot(Ral, X)) < 1e-9);
  // Cortocircuito en un punto: circuito de 70 mm² con tierra de 35 mm²
  const src = CC.fuente({ modo: 'empalme', tri: true, Ik: 10, U: 380 });
  const p = CC.cortocircuitoPunto({ src, alim: { L: 0, S: 16 }, circ: { L: 60, S: 70 }, curva: 'C', In: 125 });
  assert.ok(Math.abs(p.IkMin - (0.95 * U0) / Math.hypot(22.5 * 60 * (1 / 70 + 1 / 35), Zf + 2 * 0.08 * 60)) < 1e-9);
  const lim = CC.cortocircuitoPunto({ src, alim: { L: 0, S: 16 }, circ: { L: p.LmaxCirc, S: 70 }, curva: 'C', In: 125 });
  assert.ok(Math.abs(lim.IkMin * 1000 - 1250) < 0.5, 'en el largo máximo dispara justo');
});

test('Memoria: el bucle de los alimentadores de más de 25 mm² baja la Ik mínima', () => {
  const m = PS.ejemploLocal({});
  const T = m.tableros.find((t) => t.id === 'tda'); T.Id = '125'; T.L = '60';
  const r = calcularMemoria(m);
  const t = r.tab.tableros.find((x) => x.id === 'tda'); const S = t.alim.S;
  assert.ok(S > 25);
  const z = PS.bucleTableros(r); const x = r.tab.datos.x ?? 0.08;
  assert.ok(Math.abs(z.tda.R - (z[t.desde].R + 22.5 * 60 * (1 / S + 1 / (S <= 50 ? 25 : { 70: 35, 95: 50 }[S])))) < 1e-9);
  assert.ok(Math.abs(z.tda.X - (z[t.desde].X + 2 * x * 60)) < 1e-9);
});
