// Integración con la app Android (Capacitor). En el navegador estas funciones no hacen nada especial.
export const APK_URL = 'https://github.com/kevynavendao-hash/kv-app-2026/releases/latest/download/calculadoras-ric.apk';
const VERSION_WEB = 'https://kevynavendao-hash.github.io/kv-app-2026/version.json';

export const esNativo = () => !!window.Capacitor?.isNativePlatform?.();
const nativo = (plugin, metodo, opciones = {}) => window.Capacitor.nativePromise(plugin, metodo, opciones);

const aBase64 = (blob) => new Promise((ok, err) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => err(r.error);
  r.readAsDataURL(blob);
});

// Guarda un archivo en Documentos/Calculadoras RIC del teléfono
export async function guardarArchivo(blob, nombre) {
  const data = await aBase64(blob);
  const r = await nativo('Filesystem', 'writeFile', { path: `Calculadoras RIC/${nombre}`, data, directory: 'DOCUMENTS', recursive: true });
  return r.uri;
}

// Abre el menú "Compartir" de Android con el archivo (WhatsApp, correo, Drive…)
export async function compartirArchivo(blob, nombre, titulo) {
  const data = await aBase64(blob);
  const { uri } = await nativo('Filesystem', 'writeFile', { path: nombre, data, directory: 'CACHE' });
  await nativo('Share', 'share', { title: titulo, dialogTitle: titulo, files: [uri] });
}

// Lector de texto del teléfono (ML Kit, sin internet): plugin propio LectorTextoPlugin.java.
// Devuelve { texto, lineas: [{ t, x, y, w, h }] }. imagen = JPEG en base64 (sin "data:...,").
export const hayLectorTexto = () => esNativo() && !!window.Capacitor?.isPluginAvailable?.('LectorTexto');
export const leerTextoFoto = (imagen) => nativo('LectorTexto', 'leer', { imagen });

// Fotos de las facturas de compra: quedan como archivo dentro de la app (no ocupan el espacio de los datos)
const rutaFoto = (id) => `facturas/${id}.jpg`;
export async function guardarFotoFactura(id, dataUrl) {
  await nativo('Filesystem', 'writeFile', { path: rutaFoto(id), data: String(dataUrl).split(',')[1], directory: 'DATA', recursive: true });
}
export async function leerFotoFactura(id) {
  const r = await nativo('Filesystem', 'readFile', { path: rutaFoto(id), directory: 'DATA' });
  return `data:image/jpeg;base64,${r.data}`;
}
export async function borrarFotoFactura(id) {
  try { await nativo('Filesystem', 'deleteFile', { path: rutaFoto(id), directory: 'DATA' }); } catch { /* no había foto */ }
}

// Abre un enlace externo: en la app, en la aplicación que corresponda (WhatsApp, navegador)
export function abrirExterno(url) {
  if (esNativo()) location.href = url;
  else window.open(url, '_blank');
}

const comparar = (a, b) => {
  const x = String(a).split('.').map(Number); const y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); }
  return 0;
};

// Botón atrás de Android, y aviso cuando hay una versión nueva del APK
export function iniciarNativo({ atras }) {
  if (!esNativo()) return;
  document.documentElement.classList.add('nativo');
  // Íconos claros sobre la barra azul de arriba y oscuros abajo, donde el fondo es claro
  nativo('SystemBars', 'setStyle', { bar: 'StatusBar', style: 'DARK' }).catch(() => {});
  nativo('SystemBars', 'setStyle', { bar: 'NavigationBar', style: 'LIGHT' }).catch(() => {});
  try { window.Capacitor.nativeCallback('App', 'addListener', { eventName: 'backButton' }, () => atras(() => nativo('App', 'minimizeApp'))); } catch { /* sin plugin App */ }
}

// Versión de Google Play (con suscripción): la arma tools/www.mjs con PLAY=1 y carga suscripcion.js.
export const esPlay = () => esNativo() && !!document.querySelector('script[src="suscripcion.js"]');
export const gestionarSuscripcion = () => nativo('Suscripcion', 'gestionar');

export async function versionNueva() {
  if (!esNativo() || !navigator.onLine) return null;
  try {
    const [local, web] = await Promise.all([
      fetch('./version.json').then((r) => r.json()),
      fetch(VERSION_WEB, { cache: 'no-store' }).then((r) => r.json()),
    ]);
    return comparar(web.version, local.version) > 0 ? web.version : null;
  } catch { return null; }
}
