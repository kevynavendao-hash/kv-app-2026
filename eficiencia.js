// Exigencias de eficiencia energética para edificios (RIC N°14). Funciones puras, sin interfaz.

// 2.3: edificios exentos
export function aplicaRIC14({ uso = 'oficinas', sup = 0, supVivienda = 0, pisos = 0, supComun = 0 } = {}) {
  const razones = [];
  if ((uso === 'residencial' || uso === 'oficinas') && sup > 0 && sup < 2500) razones.push('2.3.1: edificio residencial o de oficinas de menos de 2.500 m² construidos');
  const viviendaExenta = uso === 'residencial' && supVivienda > 0 && supVivienda < 300; // 2.3.2
  const comunExento = uso === 'residencial' && ((pisos > 0 && pisos < 5) || (supComun > 0 && supComun < 1000)); // 2.3.3
  return { aplica: razones.length === 0, razones, viviendaExenta, comunExento, hospital: uso === 'hospital' };
}

// 5.1: caída máxima 2 % en alimentadores y 3 % en ramales (más exigente que el 3 % y 5 % del RIC N°03)
export const CAIDA_RIC14 = { alim: 2, ramal: 3 };

// 5.2.1: medición separada por uso
export const MEDICION = [
  { id: 'total', punto: '5.2.1.1', texto: 'Energía total del edificio', siempre: true },
  { id: 'clima', punto: '5.2.1.2', texto: 'Climatización y agua caliente sanitaria' },
  { id: 'luzInt', punto: '5.2.1.3', texto: 'Alumbrado interior', siempre: true },
  { id: 'luzExt', punto: '5.2.1.4', texto: 'Alumbrado exterior' },
  { id: 'enchufes', punto: '5.2.1.5', texto: 'Circuitos de enchufes', siempre: true },
  { id: 'sanitario', punto: '5.2.1.6', texto: 'Sistemas sanitarios (bombas)' },
  { id: 'ascensor', punto: '5.2.1.7', texto: 'Ascensores' },
];

// Cálculo de controles, zonas y potencia de rieles
export function ric14(p = {}) {
  const ap = aplicaRIC14(p);
  const supCtrl = Number(p.supCtrl) || 0;
  const sensores = supCtrl > 0 ? Math.ceil(supCtrl / 200) : 0; // 5.3.2.2: zonas de hasta 200 m² (área total ≤ 1.000 m²)
  const zonasEst = Number(p.supEst) > 0 ? Math.ceil(Number(p.supEst) / 350) : 0; // 5.3.3.2
  const Priel = Number(p.rieles) > 0 ? Number(p.rieles) * 100 : 0; // 5.3.1.3: mínimo 100 W/m
  const PrielTotal = Math.max(Priel, Number(p.rielesW) || 0);
  const dvA = p.dvAlim == null || p.dvAlim === '' ? null : Number(p.dvAlim);
  const dvR = p.dvRamal == null || p.dvRamal === '' ? null : Number(p.dvRamal);
  const medicion = MEDICION.filter((m) => m.siempre || p[m.id]);
  return {
    ...ap, sensores, sobre1000: supCtrl > 1000, zonasEst, Priel: PrielTotal, medicion,
    caida: { alim: dvA, ramal: dvR, cumpleAlim: dvA == null ? null : dvA <= CAIDA_RIC14.alim + 1e-9, cumpleRamal: dvR == null ? null : dvR <= CAIDA_RIC14.ramal + 1e-9 },
    pruebas: sensores > 7 ? 'muestra' : sensores > 0 ? 'todos' : null, // 5.9.2.1
  };
}
