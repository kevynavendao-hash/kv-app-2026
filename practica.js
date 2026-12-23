// Modo práctica: las rutas y sus niveles. Cada ruta trae su escena, que crece con los niveles terminados. Para sumar una
// ruta (minería, generación…) se agregan sus niveles en un archivo practica-<ruta>.js, su escena en practica-escenas.js y
// una línea aquí: el índice, el avance, las estrellas y el paso de un nivel a otro salen de esta lista.
import { VIVIENDA_1 } from './practica-vivienda-1.js';
import { VIVIENDA_2 } from './practica-vivienda-2.js';
import { INSTRUMENTACION_1 } from './practica-instrumentacion-1.js';
import { INSTRUMENTACION_2 } from './practica-instrumentacion-2.js';

export const RUTAS = [
  {
    id: 'vivienda', icono: 'house', nombre: 'Vivienda', escena: 'casa', niveles: [...VIVIENDA_1, ...VIVIENDA_2],
    resumen: 'Una casa de dos pisos, desde el empalme hasta la entrega.',
    alcance: 'Las reglas salen de los pliegos del RIC y cada una lleva su punto. Lo que el pliego no fija va marcado como criterio.',
  },
  {
    id: 'instrumentacion', icono: 'gauge', nombre: 'Instrumentación', escena: 'planta', niveles: [...INSTRUMENTACION_1, ...INSTRUMENTACION_2],
    resumen: 'Una planta de agua potable rural, desde el plano hasta el agua en el pueblo.',
    alcance: 'El RIC casi no trata la instrumentación. Donde no hay un punto que citar, la regla va marcada como criterio y dice de dónde sale: una norma internacional o el manual del equipo.',
  },
];
export const rutaPorId = (id) => RUTAS.find((r) => r.id === id) || null;
// El nivel con su ruta y su lugar en ella, o null si no existe
export function nivelPorId(id) {
  for (const ruta of RUTAS) {
    const i = ruta.niveles.findIndex((n) => n.id === id);
    if (i >= 0) return { ruta, nivel: ruta.niveles[i], i, siguiente: ruta.niveles[i + 1] || null };
  }
  return null;
}
