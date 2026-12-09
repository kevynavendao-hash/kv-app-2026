// Sistemas de CCTV: almacenamiento del grabador, discos, ancho de banda, PoE y respaldo con UPS.
// Funciones puras. Los bitrates son valores típicos de catálogo: si conoces el configurado en la cámara, úsalo.

// Bitrate típico en H.264 a 25 cuadros por segundo con escena de movimiento medio (kbps), por resolución
export const RESOLUCIONES = [
  { id: '1', nombre: '1 MP (720p)', kbps: 2048 },
  { id: '2', nombre: '2 MP (1080p)', kbps: 4096 },
  { id: '4', nombre: '4 MP (1440p)', kbps: 6144 },
  { id: '5', nombre: '5 MP', kbps: 7168 },
  { id: '8', nombre: '8 MP (4K)', kbps: 12288 },
];
// Cuánto reduce el códec frente a H.264
export const CODECS = { h264: { nombre: 'H.264', f: 1 }, h265: { nombre: 'H.265', f: 0.55 }, smart: { nombre: 'H.265 con códec inteligente (H.265+, Zip, Smart)', f: 0.35 } };
export const ESCENAS = { baja: { nombre: 'Poco movimiento (bodega, pasillo)', f: 0.6 }, media: { nombre: 'Movimiento normal', f: 1 }, alta: { nombre: 'Mucho movimiento (calle, caja, estacionamiento)', f: 1.4 } };
export const DISCOS_TB = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20];
export const POE = [
  { id: 'af', nombre: 'PoE (802.3af)', w: 15.4, util: 12.95 },
  { id: 'at', nombre: 'PoE+ (802.3at)', w: 30, util: 25.5 },
  { id: 'bt', nombre: 'PoE++ (802.3bt)', w: 60, util: 51 },
];
const USABLE_DISCO = 0.93; // lo que queda tras el formato del grabador (aprox. 931 GB útiles por TB)
const RESERVA = 0.9; // no llenar el disco sobre el 90 %

// Bitrate estimado de una cámara (kbps). Los cuadros por segundo no escalan lineal: los cuadros clave pesan igual.
export function bitrate({ res = '2', codec = 'h265', fps = 15, escena = 'media' } = {}) {
  const r = RESOLUCIONES.find((x) => x.id === String(res)) || RESOLUCIONES[1];
  const fFps = 0.35 + 0.65 * Math.min(Math.max(fps, 1), 30) / 25;
  return r.kbps * (CODECS[codec]?.f ?? 1) * fFps * (ESCENAS[escena]?.f ?? 1);
}

// d: { n, kbps (opcional, si no se estima), res, codec, fps, escena, horas, actividad (% del tiempo que graba),
//      dias, discoTB, discos (los que ya tiene, opcional), wCam, poe, wNvr, autonomiaMin }
export function cctv(d) {
  const n = Math.max(1, Math.round(d.n || 1));
  const kbps = d.kbps > 0 ? d.kbps : bitrate(d);
  const horas = Math.min(Math.max(d.horas ?? 24, 0), 24);
  const act = Math.min(Math.max((d.actividad ?? 100) / 100, 0.01), 1);
  const dias = Math.max(d.dias || 30, 1);
  const gbDiaCam = (kbps * 1000 / 8) * 3600 * horas * act / 1e9;
  const gbDia = gbDiaCam * n;
  const necesarioTB = gbDia * dias / 1000;
  const tb = d.discoTB || 4;
  const utilDisco = tb * USABLE_DISCO * RESERVA;
  const discos = Math.max(1, Math.ceil(necesarioTB / utilDisco - 1e-9));
  const diasCon = d.discos ? (d.discos * utilDisco * 1000) / gbDia : null;
  const mbps = (n * kbps) / 1000;
  // PoE: consumo de cámaras y presupuesto del switch con 20 % de margen
  const wCam = d.wCam ?? 6;
  const poe = POE.find((x) => x.id === d.poe) || POE.find((x) => x.util >= wCam) || POE.at(-1);
  const wPoe = n * wCam;
  const presupuesto = wPoe * 1.2;
  // Grabador: consumo propio + 6 W por disco si no se indica
  const wNvr = d.wNvr ?? 15 + 6 * discos;
  const wTotal = wPoe / 0.85 + wNvr; // la fuente del switch tiene ~85 % de rendimiento
  const autonomia = d.autonomiaMin ?? 30;
  const wh = (wTotal * autonomia) / 60 / 0.85 / 0.8; // inversor 85 % y no descargar más del 80 %
  const va = wTotal / 0.6; // UPS de línea interactiva típica: FP 0,6
  const vaUps = [600, 800, 1000, 1200, 1500, 2000, 3000].find((x) => x >= va * 1.25) ?? Math.ceil(va * 1.25 / 500) * 500;
  const bat7 = Math.ceil(wh / (12 * 7));
  const I = wTotal / 220;
  return {
    n, kbps, gbDiaCam, gbDia, necesarioTB, tb, discos, diasCon, mbps,
    uplink: mbps > 70 ? 1000 : 100, poe, wCam, wPoe, presupuesto, puertoOk: wCam <= poe.util,
    wNvr, wTotal, autonomia, wh, va, vaUps, bat7, I,
  };
}
