// Lector de etiquetas: corre aparte para no trabar la pantalla. Se baja recién al usarlo y queda guardado.
let worker = null, turno = Promise.resolve();

export function leerEtiqueta(foto, onProgreso) {
  const tarea = () => new Promise((ok, mal) => {
    if (!worker) worker = new Worker(new URL('./lector.worker.js', import.meta.url), { type: 'module' });
    const fallar = m => { if (worker) worker.terminate(); worker = null; mal(new Error(m)); };
    worker.onerror = e => fallar(e.message || 'no se pudo abrir el lector');
    worker.onmessage = ({ data }) => {
      if (data.progreso != null) onProgreso(data.progreso);
      else if (data.error) fallar(data.error);
      else ok(data.renglones);
    };
    worker.postMessage(foto, [foto]);
  });
  const r = turno.then(tarea);
  turno = r.catch(() => {});
  return r;
}

// Libera la memoria (unos 100 MB) cuando ya no hace falta.
export function cerrarLector() {
  if (worker) worker.terminate();
  worker = null;
  turno = Promise.resolve();
}

// ¿Ya está en este teléfono? Si no, hay que avisar que se baja.
export async function lectorGuardado() {
  try { return (await (await caches.open('shoply-lector')).keys()).length >= 3; } catch (e) { return false; }
}

const MAX = 1600;
export function fotoDeVideo(video) {
  // object-fit: cover: se lee solo lo que se ve
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(video.clientWidth / vw, video.clientHeight / vh);
  const w = Math.min(vw, video.clientWidth / k), h = Math.min(vh, video.clientHeight / k), e = Math.min(1, MAX / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * e); c.height = Math.round(h * e);
  c.getContext('2d').drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, c.width, c.height);
  return c;
}
export async function fotoDeArchivo(archivo) {
  const b = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  const e = Math.min(1, MAX / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c;
}
