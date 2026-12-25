// Lee el texto de una foto adentro del teléfono (modelos PP-OCRv4). La foto no sale de acá.
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import detUrl from '../../node_modules/@gutenye/ocr-models/assets/ch_PP-OCRv4_det_infer.onnx?url';
import recUrl from '../../node_modules/@gutenye/ocr-models/assets/ch_PP-OCRv4_rec_infer.onnx?url';
import letras from '../../node_modules/@gutenye/ocr-models/assets/ppocr_keys_v1.txt?raw';

const PESO = 30416692; // bytes de los tres archivos, para el porcentaje
const LADO = 736, RENGLONES = 12, ALTO = 48;
const LETRAS = ['', ...letras.split(/\r?\n/)];

async function bajar(url, avance) {
  const caja = self.caches && await caches.open('shoply-lector').catch(() => null);
  const guardado = caja && await caja.match(url);
  if (guardado) return new Uint8Array(await guardado.arrayBuffer());
  const r = await fetch(url);
  if (!r.ok) throw new Error('no se pudo bajar el lector');
  const lector = r.body.getReader(), partes = [];
  let n = 0;
  for (let p; !(p = await lector.read()).done;) { partes.push(p.value); n += p.value.length; avance(p.value.length); }
  const todo = new Uint8Array(n);
  n = 0;
  partes.forEach(p => { todo.set(p, n); n += p.length; });
  if (caja) await caja.put(url, new Response(todo)).catch(() => {}); // sin lugar en el teléfono: se vuelve a bajar otro día
  return todo;
}

let listo = null;
async function preparar() {
  let bajado = 0;
  const avance = n => { bajado += n; postMessage({ progreso: Math.min(99, Math.round(bajado * 100 / PESO)) }); };
  const [wasm, det, rec] = await Promise.all([wasmUrl, detUrl, recUrl].map(u => bajar(u, avance)));
  // versiones viejas del lector
  if (self.caches) caches.open('shoply-lector').then(async c => { for (const k of await c.keys()) if (![wasmUrl, detUrl, recUrl].some(u => k.url.endsWith(u))) c.delete(k); }).catch(() => {});
  ort.env.wasm.wasmBinary = wasm;
  ort.env.wasm.numThreads = 1;
  const a = await ort.InferenceSession.create(det);
  return { det: a, rec: await ort.InferenceSession.create(rec) };
}

function lienzo(foto, w, h, x0 = 0, y0 = 0, x1 = foto.width, y1 = foto.height) {
  const c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  c.drawImage(foto, x0, y0, x1 - x0, y1 - y0, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h).data;
  return (media, desvio) => {
    const o = new Float32Array(3 * w * h);
    for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) o[k * w * h + i] = (d[i * 4 + 2 - k] / 255 - media[k]) / desvio[k];
    return new ort.Tensor('float32', o, [1, 3, h, w]);
  };
}

// Zonas con texto, de la más grande a la más chica.
function zonas(mapa, w, h) {
  const visto = new Uint8Array(w * h), salida = [];
  for (let i = 0; i < w * h; i++) {
    if (visto[i] || mapa[i] <= 0.3) continue;
    const cola = [i];
    let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, suma = 0;
    visto[i] = 1;
    while (cola.length) {
      const p = cola.pop(), x = p % w, y = (p / w) | 0;
      n++; suma += mapa[p];
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w < w * h ? p + w : -1]) {
        if (q >= 0 && !visto[q] && mapa[q] > 0.3) { visto[q] = 1; cola.push(q); }
      }
    }
    if (n < 24 || suma / n < 0.55 || x1 - x0 < 8 || y1 - y0 < 5) continue;
    const m = (y1 - y0) * 0.45 + 2; // el modelo marca el centro del renglón
    salida.push({ x0: Math.max(0, x0 - m), y0: Math.max(0, y0 - m), x1: Math.min(w, x1 + m), y1: Math.min(h, y1 + m) });
  }
  return salida.sort((a, b) => (b.y1 - b.y0) * (b.x1 - b.x0) - (a.y1 - a.y0) * (a.x1 - a.x0)).slice(0, RENGLONES);
}

async function leer(foto) {
  if (!listo) { listo = preparar(); listo.catch(() => { listo = null; }); }
  const { det, rec } = await listo;
  postMessage({ progreso: 100 });
  const e = Math.min(1, LADO / Math.max(foto.width, foto.height));
  const w = Math.max(32, Math.round(foto.width * e / 32) * 32), h = Math.max(32, Math.round(foto.height * e / 32) * 32);
  const mapa = (await det.run({ [det.inputNames[0]]: lienzo(foto, w, h)([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]) }))[det.outputNames[0]].data;
  const kx = foto.width / w, ky = foto.height / h, renglones = [];
  for (const z of zonas(mapa, w, h)) {
    const ancho = Math.min(640, Math.max(ALTO, Math.round(ALTO * (z.x1 - z.x0) / (z.y1 - z.y0))));
    const o = (await rec.run({ [rec.inputNames[0]]: lienzo(foto, ancho, ALTO, z.x0 * kx, z.y0 * ky, z.x1 * kx, z.y1 * ky)([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]) }))[rec.outputNames[0]];
    const [, pasos, clases] = o.dims;
    let texto = '', antes = 0, seguro = 0, n = 0;
    for (let t = 0; t < pasos; t++) {
      let mejor = 0, v = -1;
      for (let j = 0; j < clases; j++) { const x = o.data[t * clases + j]; if (x > v) { v = x; mejor = j; } }
      if (mejor && mejor !== antes) { texto += LETRAS[mejor] || ' '; seguro += v; n++; }
      antes = mejor;
    }
    if (n > 1 && seguro / n > 0.6) renglones.push({ texto: texto.trim(), alto: (z.y1 - z.y0) / h });
  }
  return renglones;
}

self.onmessage = async e => {
  try { postMessage({ renglones: await leer(e.data) }); } catch (err) { postMessage({ error: String(err && err.message || err) }); }
};
