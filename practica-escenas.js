// Escenas del modo práctica: la casa, la planta de agua, la mina y el valle, en isométrico. Crecen con cada nivel terminado y lo que
// falta se ve como en un plano, en línea punteada. Son ilustraciones: las medidas están en los niveles.
import { casa } from './practica-casa.js';
import { planta } from './practica-planta.js';
import { mina } from './practica-mina.js';
import { valle } from './practica-valle.js';

// marcas: dónde va el número de cada nivel. focos: dónde queda lo que agrega y el radio del círculo que lo señala al terminar
export const ESCENAS = {
  casa: {
    h: 316, dibujo: casa, alt: 'Casa de dos pisos vista desde arriba, sin techo ni muros de adelante, con su empalme, su puesta a tierra y su patio',
    marcas: { v1: [58, 176], v2: [78, 268], v3: [100, 124], v4: [280, 58], v5: [190, 42], v6: [146, 184], v7: [330, 84], v8: [226, 216], v9: [322, 216], v10: [166, 256] },
    focos: { v1: [64, 156, 38], v2: [78, 232, 32], v3: [128, 144, 20], v4: [252, 112, 34], v5: [206, 86, 28], v6: [150, 162, 36], v7: [298, 112, 38], v8: [255, 180, 42], v9: [276, 212, 56], v10: [148, 222, 38] },
  },
  planta: {
    h: 336, dibujo: planta, alt: 'Planta de agua potable rural vista desde arriba, con pozo, bomba, filtro, estanque elevado, sala de control y pueblo',
    marcas: { i1: [304, 122], i2: [234, 134], i3: [350, 146], i4: [264, 66], i5: [50, 160], i6: [92, 172], i7: [32, 264], i8: [138, 182], i9: [250, 206], i10: [182, 266] },
    focos: { i1: [284, 165, 24], i2: [226, 158, 26], i3: [330, 168, 24], i4: [250, 100, 56], i5: [66, 186, 24], i6: [104, 200, 26], i7: [32, 222, 26], i8: [154, 204, 20], i9: [238, 184, 26], i10: [204, 226, 52] },
  },
  mina: {
    h: 330, dibujo: mina, alt: 'Mina de cobre vista desde arriba, con el cerro cortado para ver el túnel, su pozo de drenaje y el patio con la subestación',
    marcas: { m1: [262, 176], m2: [56, 154], m3: [326, 252], m4: [116, 264], m5: [178, 196], m6: [224, 188], m7: [112, 178], m8: [60, 264], m9: [160, 102], m10: [240, 284] },
    focos: { m1: [298, 186, 38], m2: [56, 196, 34], m3: [276, 228, 36], m4: [124, 222, 40], m5: [172, 226, 17], m6: [222, 216, 18], m7: [74, 184, 46], m8: [74, 226, 26], m9: [122, 112, 36], m10: [208, 250, 46] },
  },
  valle: {
    h: 310, dibujo: valle, alt: 'Valle nevado visto desde arriba, con su río, un hospital, una escuela, un pueblo y una central de pasada en el cerro',
    marcas: { g1: [118, 250], g2: [226, 264], g3: [192, 279], g4: [299, 188], g5: [231, 214], g6: [262, 270], g7: [180, 54], g8: [118, 76], g9: [162, 182], g10: [334, 146] },
    focos: { g1: [141, 240, 24], g2: [211, 240, 21], g3: [192, 252, 21], g4: [282, 204, 32], g5: [238, 214, 20], g6: [246, 246, 21], g7: [186, 80, 30], g8: [148, 106, 40], g9: [198, 164, 38], g10: [312, 172, 54] },
  },
};
// hechos: niveles terminados de la ruta; total: cuántos tiene; nuevo: el que se acaba de terminar, cuya pieza cae en su lugar
export function escena(id, hechos, total, nuevo = '') {
  const e = ESCENAS[id]; const set = new Set(hechos);
  return { h: e.h, cuerpo: e.dibujo((x) => set.has(x), total ? set.size / total : 0, nuevo), alt: `${e.alt}. ${set.size === total ? 'Está terminada.' : `Lleva ${set.size} de ${total} partes.`}` };
}
