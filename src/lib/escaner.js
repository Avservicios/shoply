// Lectura de códigos de barras de productos desde un <video>.
// En cada cuadro prueba el lector del propio celular, si existe (BarcodeDetector:
// Chrome en Android), y si no encuentra nada, zxing-wasm sobre lo que se ve en pantalla.

// Sin pedir resolución, muchos celulares entregan 640×480: las barras quedan de
// uno o dos píxeles y no se pueden leer. 'ideal' no falla si la cámara da menos.
const VIDEO = {
  facingMode: { ideal: 'environment' },
  width: { ideal: 1920 },
  height: { ideal: 1080 },
};
const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];
const PAUSA_MS = 100;

// El mismo producto puede leerse como UPC-A (12 dígitos) o EAN-13 con 0 adelante.
export function normalizarCodigo(texto) {
  const t = (texto || '').trim();
  return /^\d{12}$/.test(t) ? '0' + t : t;
}

async function lectorNativo() {
  if (!('BarcodeDetector' in window)) return null;
  try {
    const soportados = await window.BarcodeDetector.getSupportedFormats();
    if (!soportados.includes('ean_13')) return null;
    const detector = new window.BarcodeDetector({ formats: FORMATOS.filter(f => soportados.includes(f)) });
    return async video => {
      const r = await detector.detect(video);
      return r.length ? r[0].rawValue : null;
    };
  } catch (e) { return null; }
}

async function lectorZxing() {
  // en su propio chunk: solo hace falta acá. El .wasm se sirve desde la app, no desde un CDN.
  const [{ prepareZXingModule, readBarcodes }, { default: wasmUrl }] =
    await Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')]);
  await prepareZXingModule({ overrides: { locateFile: () => wasmUrl }, fireImmediately: true });
  const opciones = { formats: ['EAN-13', 'EAN-8', 'UPC-A', 'UPC-E', 'Code128'], tryHarder: true, maxNumberOfSymbols: 1 };
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let reducir = false;
  return async video => {
    // el video va con object-fit: cover; se analiza solo la parte visible
    const vw = video.videoWidth, vh = video.videoHeight;
    const k = Math.max(video.clientWidth / vw, video.clientHeight / vh);
    const w = Math.min(vw, video.clientWidth / k), h = Math.min(vh, video.clientHeight / k);
    // alterna tamaño completo (códigos chicos) y mitad (los borrosos se leen mejor así)
    const f = reducir ? 0.5 : 1;
    reducir = !reducir && w > 900;
    canvas.width = Math.round(w * f);
    canvas.height = Math.round(h * f);
    ctx.drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
    const r = await readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), opciones);
    return r.length && r[0].isValid ? r[0].text : null;
  };
}

// Abre la cámara y llama a onCodigo una sola vez. Devuelve { detener, linterna }:
// linterna es null si el equipo no la ofrece.
export async function iniciarEscaneo(video, onCodigo) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Este navegador no permite usar la cámara');
  const stream = await navigator.mediaDevices.getUserMedia({ video: VIDEO });
  let activo = true;
  let timer = null;
  const detener = () => {
    activo = false;
    clearTimeout(timer);
    stream.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  };
  try {
    const track = stream.getVideoTracks()[0];
    const cap = track.getCapabilities ? track.getCapabilities() : {};
    if ((cap.focusMode || []).includes('continuous')) {
      await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    }
    video.srcObject = stream;
    await video.play();

    const nativo = await lectorNativo();
    let zxing = null;
    const carga = lectorZxing().then(l => { zxing = l; });
    if (nativo) carga.catch(e => console.warn('[escaner] zxing', e)); // alcanza con el nativo
    else await carga;

    let anterior = null; // un cuadro borroso puede dar un número falso: se exige leerlo igual dos veces
    const ciclo = async () => {
      if (!activo) return;
      let texto = null;
      if (video.readyState >= 2 && video.videoWidth) {
        for (const leer of [nativo, zxing]) {
          if (!leer || texto) continue;
          try { texto = await leer(video); } catch (e) { /* cuadro ilegible: se prueba el siguiente */ }
        }
      }
      if (!activo) return;
      const codigo = texto && normalizarCodigo(texto);
      if (codigo && codigo === anterior) { onCodigo(codigo); return; }
      if (codigo) anterior = codigo;
      timer = setTimeout(ciclo, PAUSA_MS);
    };
    ciclo();
    return {
      detener,
      linterna: cap.torch ? on => track.applyConstraints({ advanced: [{ torch: on }] }) : null,
    };
  } catch (e) { detener(); throw e; }
}
