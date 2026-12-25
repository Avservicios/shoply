// Reemplazos de la cámara y de los catálogos: la muestra no puede usar ni una ni otros.
const espera = ms => new Promise(r => setTimeout(r, ms));
const CODIGO = '7790895000997';

function dibujo() {
  const k = document.createElement('canvas'), x = k.getContext('2d');
  k.width = 720; k.height = 720;
  const pintar = () => {
    x.fillStyle = '#6d7a86'; x.fillRect(0, 0, 720, 720);
    x.fillStyle = '#c41230'; x.fillRect(110, 60, 500, 600);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 64px sans-serif'; x.fillText('Coca Cola', 360, 180);
    x.font = '500 34px sans-serif'; x.fillText('Producto de ejemplo', 360, 240);
    x.fillRect(200, 280, 320, 190); x.fillStyle = '#111';
    for (let i = 0, p = 225; p < 490; i++) { const w = 2 + (i * 7) % 5; x.fillRect(p, 300, w, 120); p += w + 3 + (i * 5) % 4; }
    x.font = '26px monospace'; x.fillText(CODIGO, 360, 455);
  };
  pintar();
  k.reloj = setInterval(pintar, 200);
  return k;
}
export function camaraDeMentira() {
  const k = dibujo(), s = k.captureStream(8), pista = s.getTracks()[0], parar = pista.stop.bind(pista);
  pista.stop = () => { clearInterval(k.reloj); parar(); };
  return s;
}

export const normalizarCodigo = t => (/^\d{12}$/.test(t) ? '0' + t : t);
export async function iniciarEscaneo(video, onCodigo) {
  const s = camaraDeMentira();
  video.srcObject = s;
  await video.play().catch(() => {});
  const t = setTimeout(() => onCodigo(CODIGO), 2200);
  return { detener: () => { clearTimeout(t); s.getTracks().forEach(x => x.stop()); video.srcObject = null; }, linterna: null };
}

export const lectorGuardado = async () => true, cerrarLector = () => {};
export const leerEtiqueta = async () => { await espera(900); return [{ texto: 'Coca Cola', alto: 0.2 }]; };
const cuadro = () => { const c = document.createElement('canvas'); c.width = c.height = 8; c.getContext('2d'); return c; };
export const fotoDeVideo = cuadro, fotoDeArchivo = async () => cuadro();
export const nombreLeido = r => r[0].texto;

const CATALOGO = [['7790895000997', 'Coca Cola Sabor Original 2.25 Lt', 'COCA COLA'], ['7790895067570', 'Coca Cola Sin Azúcar 1.5 Lt', 'COCA COLA'], ['7793704000911', 'Yerba Mate Suave con Palo Playadito 500 Gr', 'PLAYADITO'], ['7792798003716', 'Cerveza en Botella No Retornable Corona 710 Cc', 'CORONA'], ['7790272001005', 'Aceite de Girasol Natura 900 Ml', 'NATURA'], ['7790742333605', 'Leche La Serenísima 1 Lt', 'LA SERENISIMA']];
export async function buscarProductos(renglones) {
  await espera(700);
  const palabras = renglones[0].texto.toLowerCase().split(/\s+/).filter(p => p.length > 2);
  return CATALOGO.filter(c => palabras.some(p => c[1].toLowerCase().includes(p))).map(([codigo, nombre, marca]) => ({ codigo, clave: codigo, nombre, marca, fuente: 'el catálogo de ejemplo' }));
}
export const buscarEnInternet = async () => null;
export const limpiar = t => t;
// Supermercados inventados, con la forma del servicio real
const SUPERS = [[1, 'Super Uno', 700, 0.94], [2, 'Super Dos', 1900, 0.88], [3, 'Mayorista Tres', 8200, 0.8]];
const PRECIOS = { 7790742333605: 1950, 7793704000911: 3900 };
export async function pedir(url) {
  await espera(400);
  const q = new URL(url).searchParams;
  if (url.includes('/sucursales')) return { sucursales: SUPERS.map(([n, nombre, m]) => ({ id: `${n}-1-1`, banderaDescripcion: nombre, direccion: 'Calle de ejemplo ' + n, lat: -34.6037 + m / 111000, lng: -58.3816 })) };
  if (url.includes('/producto?')) return { sucursales: SUPERS.map(([n, , , x]) => ({ comercioId: n, banderaId: 1, id: 1, preciosProducto: { precioLista: Math.round(PRECIOS[q.get('id_producto')] * x) } })) };
  return { features: [['Panadería El Sol', 'bakery', 0.001], ['Farmacia Central', 'pharmacy', -0.002], ['Kiosco 24', 'kiosk', 0.0025]].map(([name, osm_value, d]) => ({ properties: { name, osm_value, street: 'Calle de ejemplo', housenumber: '100' }, geometry: { coordinates: [-58.3816 + d, -34.6037 + d / 2] } })) };
}
