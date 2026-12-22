import assert from 'node:assert/strict';
import test from 'node:test';
import * as C from '../calc.js';
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('corriente trifásica', () => near(C.corrienteDesdePotencia({ P: 15000, V: 380, fp: 0.9, sistema: 'tri' }), 25.32));
test('corriente monofásica', () => near(C.corrienteDesdePotencia({ P: 2200, V: 220, fp: 1, sistema: 'mono' }), 10));
test('ley de Ohm', () => { const r = C.leyOhm({ V: 220, P: 2000 }); near(r.I, 9.09); near(r.R, 24.2); });
test('caída mono', () => { const r = C.caidaTension({ sistema: 'mono', V: 220, I: 16, L: 35, S: 2.5, rho: 0.018 }); near(r.dV, 8.064); near(r.pct, 3.665); });
test('caída tri', () => { const r = C.caidaTension({ sistema: 'tri', V: 380, I: 45, L: 60, S: 10, fp: 0.9, rho: 0.018 }); near(r.dV, Math.sqrt(3) * 45 * 60 * 0.0018 * 0.9); });
test('sección por caída', () => { const r = C.seccionPorCaida({ sistema: 'mono', V: 220, I: 16, L: 35, rho: 0.018, pctMax: 3 }); near(r.Smin, 3.054); assert.equal(r.Snorm, 3.31); });
test('ampacidad corregida', () => { const r = C.capacidadCorregida({ S: 2.5, tipo: 70, metodo: 'B1', temp: 35, nConductores: 4 }); assert.equal(r.It, 21); near(r.Ic, 21 * 0.8 * 0.94); });
test('sección por corriente 90°C B1 35°C', () => { const r = C.seccionPorCorriente({ I: 45, tipo: 90, metodo: 'B1', temp: 35, nConductores: 3 }); assert.equal(r.S, 6); near(r.Ic, 46.08); });
test('método F sin secciones chicas', () => { const r = C.seccionPorCorriente({ I: 10, tipo: 90, metodo: 'F', temp: 30, nConductores: 3 }); assert.equal(r.S, 4); });
test('dimensionar alimentador', () => { const r = C.dimensionarConductor({ sistema: 'tri', uso: 'alimentador', I: 45, V: 380, L: 60, fp: 0.9, pctMax: 3, tipo: 90, metodo: 'B1', temp: 35, nConductores: 3, rho: 0.018 }); assert.equal(r.porCorriente.S, 6); assert.equal(r.S, 8.37); assert.ok(r.caida.pct <= 3); });
test('conductor protección', () => { assert.equal(C.seccionProteccion(16), 16); assert.equal(C.seccionProteccion(35), 25); assert.equal(C.seccionProteccion(120), 70); assert.equal(C.seccionProteccion(150), 95); });
// La tierra se elige en la misma serie que la fase: mm² con mm² y AWG con AWG (RIC N°06, anexo 6.7: 25 mm² hasta 50 y S/2 sobre 50)
test('conductor protección en AWG', () => { assert.equal(C.seccionProteccion(33.6), 26.7); assert.equal(C.seccionProteccion(107.2), 67.4); for (const S of [...C.SECCIONES_MM2, ...C.SECCIONES_AWG]) { const pe = C.seccionProteccion(S); if (S <= 25) assert.equal(pe, S); else assert.ok(pe >= Math.max(25, S > 50 ? S / 2 : 0) - 1e-9, `${S} → ${pe}`); } });
test('demanda casa 12 kW', () => { const r = C.demandaAlumbrado({ tipo: 'casa', kW: 12 }); near(r.total, 3 + 9 * 0.35); });
test('demanda casa 150 kW', () => { const r = C.demandaAlumbrado({ tipo: 'casa', kW: 150 }); near(r.total, 3 + 117 * 0.35 + 30 * 0.25); });
test('demanda hotel', () => { const r = C.demandaAlumbrado({ tipo: 'hotel', kW: 120 }); near(r.total, 20 * 0.5 + 80 * 0.4 + 20 * 0.3); });
test('simultaneidad', () => { near(C.demandaViviendas({ n: 10, kWPorVivienda: 5 }).fs, 0.85); near(C.demandaViviendas({ n: 30, kWPorVivienda: 5 }).fs, (15.3 + 4.5) / 30); });
test('circuito alumbrado', () => { const r = C.circuitoAlumbrado({ P: 2500, V: 220 }); near(r.Ib, 12.5); assert.equal(r.In, 16); });
test('centros', () => assert.equal(C.centrosMaximos({ In: 10, V: 220, Pcentro: 100 }).n, 19));
test('TT', () => {
  const r = C.verificarTT({ RA: 60, Ia: 0.3, UL: 50 }); near(r.Ut, 18); assert.ok(r.cumple); near(r.RAmaxUL, 166.67); assert.equal(r.RAmax, 80);
  // RIC N°19, anexo 19.2: en TT la impedancia del bucle debe ser inferior a 80 Ω, y RA es parte del bucle
  const s = C.verificarTT({ RA: 80, Ia: 0.03, UL: 50 }); assert.equal(s.cumpleUL, true); assert.equal(s.cumple, false);
  assert.equal(C.verificarTT({ RA: 60, Ia: 0.03, UL: 50, Zs: 82 }).cumple, false);
  near(C.verificarTT({ RA: 60, Ia: 0.5, UL: 24 }).RAmax, 48); // 24 V / 0,5 A: manda la tensión de contacto
});
test('Wenner', () => near(C.resistividadWenner({ a: 2, R: 4 }), 50.27));
test('Schlumberger', () => near(C.resistividadSchlumberger({ a: 1, n: 2, R: 5 }), Math.PI * 6 * 5));
test('electrodos', () => { near(C.resistenciaElectrodo({ tipo: 'pica', rho: 50, L: 1.5 }), 33.33); near(C.resistenciaElectrodo({ tipo: 'horizontal', rho: 100, L: 20 }), 10); near(C.resistenciaElectrodo({ tipo: 'placa', rho: 100, P: 4 }), 20); });
test('motor 10 HP', () => { const In = C.corrienteMotor({ PkW: 7.46, V: 380, fp: 0.85, eta: 0.88, sistema: 'tri' }); near(In, 15.15); near(C.conductorMotor({ In }).Idis, In * 1.25); assert.equal(C.conductorMotor({ In, regimen: 'intermitente', periodo: 3 }).factor, 1.4); });
test('grupo de motores permanentes: suma más 25 % del mayor (RIC N°07, 5.5.5)', () => near(C.alimentadorMotores({ motores: [10, 20, 5].map((I) => ({ n: 1, I })) }).I, 40));
test('ducto', () => { const r = C.ocupacionDucto({ dDucto: 16.4, conductores: [{ cantidad: 4, diametro: 3.6 }] }); near(r.pct, 19.27); assert.ok(r.cumple); });
test('aislamiento', () => { assert.ok(C.verificarAislamiento({ id: 'bt', MOhm: 0.8 }).cumple); assert.ok(!C.verificarAislamiento({ id: 'bt', MOhm: 0.3 }).cumple); });
test('ducto subterráneo tabla 4.29', () => {
  assert.equal(C.dimensionarDucto([{ familia: 'fuerza', S: 4, n: 3 }], { subterraneo: true }).d, 40);
  assert.equal(C.dimensionarDucto([{ familia: 'dom', S: 2.5, n: 3 }], { subterraneo: true }).d, 32);
  assert.ok(C.dimensionarDucto([{ familia: 'fuerza', S: 10, n: 4 }, { familia: 'fuerza', S: 6, n: 1 }], { subterraneo: true }).d >= 40);
});
test('ducto embutido tabla 4.17', () => assert.equal(C.dimensionarDucto([{ familia: 'dom', S: 2.5, n: 3 }]).d, 20));

test('triángulo de potencias: P y cos φ entregan Q, S e I (trifásico)', () => {
  const r = C.trianguloPotencias({ sistema: 'tri', V: 380, P: 15000, fp: 0.9 });
  near(r.S, 16666.67); near(r.Q, 7264.83); near(r.I, 25.32);
});
test('triángulo de potencias: P y Q, S y P, o V, I y cos φ', () => {
  let r = C.trianguloPotencias({ sistema: 'mono', V: 220, P: 3000, Q: 4000 });
  near(r.S, 5000); near(r.fp, 0.6); near(r.I, 22.73);
  r = C.trianguloPotencias({ sistema: 'mono', S: 5000, P: 4000 });
  near(r.Q, 3000); near(r.fp, 0.8); assert.equal(r.I, null);
  r = C.trianguloPotencias({ sistema: 'mono', V: 220, I: 10, fp: 0.8 });
  near(r.P, 1760); near(r.Q, 1320); near(r.S, 2200);
  r = C.trianguloPotencias({ sistema: 'tri', Q: 3000, fp: 0.8 });
  near(r.S, 5000); near(r.P, 4000);
});
test('triángulo de potencias: solo P toma cos φ = 1; datos imposibles o incoherentes se avisan', () => {
  const r = C.trianguloPotencias({ sistema: 'mono', V: 220, P: 2200 });
  assert.equal(r.supuestoFp, true); near(r.I, 10); near(r.Q, 0);
  assert.ok(C.trianguloPotencias({ P: 5000, S: 4000 }).error);
  assert.ok(C.trianguloPotencias({ P: 1000, fp: 1.2 }).error);
  assert.equal(C.trianguloPotencias({ V: 220, P: 3000, Q: 4000, S: 6000 }).incoherente, true);
  assert.equal(C.trianguloPotencias({ V: 220 }), null);
});
