// Manda a los celulares los avisos de pedidos que la base dejó anotados (avisos_cola, en supabase/panel_comercios.sql).
// La app la llama después de cada movimiento. Quien llama no elige qué se manda ni a quién: solo despierta el envío.
// Sin dependencias, para poder pegarla en el editor de Supabase. Las claves se crean solas la primera vez y quedan en la base.

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-region' };
const texto = new TextEncoder();
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const juntar = (...p) => { const r = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };

// ─────────────── Base ───────────────
async function rpc(nombre, datos = {}) {
  const nuevas = Deno.env.get('SUPABASE_SECRET_KEYS');
  const clave = (nuevas && JSON.parse(nuevas).default) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const headers = { apikey: clave, 'content-type': 'application/json' };
  if (clave.startsWith('ey')) headers.authorization = 'Bearer ' + clave; // las nuevas no son JWT: van solo en apikey
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/' + nombre, { method: 'POST', headers, body: JSON.stringify(datos) });
  if (!r.ok) throw new Error(nombre + ': ' + r.status + ' ' + await r.text());
  return r.status === 204 ? null : r.json();
}

async function claves() {
  const hay = await rpc('avisos_clave');
  if (hay) return hay;
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return rpc('avisos_clave', { p_publica: b64(await crypto.subtle.exportKey('raw', par.publicKey)), p_privada: await crypto.subtle.exportKey('jwk', par.privateKey) });
}

// ─────────────── Web Push: firma (RFC 8292) y cifrado (RFC 8291) ───────────────
async function firmar(origen, { publica, privada }) {
  const parte = (o) => b64(texto.encode(JSON.stringify(o)));
  const jwt = parte({ typ: 'JWT', alg: 'ES256' }) + '.' + parte({ aud: origen, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://avservicios.github.io/shoply/' });
  const clave = await crypto.subtle.importKey('jwk', privada, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clave, texto.encode(jwt));
  return `vapid t=${jwt}.${b64(firma)}, k=${publica}`;
}

async function hkdf(sal, material, info, largo) {
  const k = await crypto.subtle.importKey('raw', material, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, largo * 8));
}

async function cifrar(mensaje, p256dh, auth) {
  const suya = deB64(p256dh), sal = crypto.getRandomValues(new Uint8Array(16));
  const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const mia = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const publica = await crypto.subtle.importKey('raw', suya, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secreto = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: publica }, par.privateKey, 256));
  const ikm = await hkdf(deB64(auth), secreto, juntar(texto.encode('WebPush: info\0'), suya, mia), 32);
  const clave = await crypto.subtle.importKey('raw', await hkdf(sal, ikm, texto.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(sal, ikm, texto.encode('Content-Encoding: nonce\0'), 12);
  const cuerpo = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, juntar(texto.encode(mensaje), new Uint8Array([2]))));
  return juntar(sal, new Uint8Array([0, 0, 16, 0, mia.length]), mia, cuerpo);
}

// ─────────────── Qué dice ───────────────
const TEXTOS = {
  es: {
    nuevo: (d) => ['Pedido nuevo', `${d.productos === 1 ? '1 producto' : d.productos + ' productos'}, a ${d.lejos}`], cancelado: () => ['Pedido cancelado', 'La casa canceló un pedido.'],
    aceptado: (d) => [d.comercio, 'Aceptó tu pedido y lo está preparando.'], en_camino: (d) => [d.comercio, 'Tu pedido está en camino.'], rechazado: (d) => [d.comercio, 'No puede llevar tu pedido.'],
  },
  en: {
    nuevo: (d) => ['New order', `${d.productos === 1 ? '1 product' : d.productos + ' products'}, ${d.lejos} away`], cancelado: () => ['Order cancelled', 'The customer cancelled an order.'],
    aceptado: (d) => [d.comercio, 'Your order was accepted and is being prepared.'], en_camino: (d) => [d.comercio, 'Your order is on its way.'], rechazado: (d) => [d.comercio, "They can't deliver your order."],
  },
  pt: {
    nuevo: (d) => ['Pedido novo', `${d.productos === 1 ? '1 produto' : d.productos + ' produtos'}, a ${d.lejos}`], cancelado: () => ['Pedido cancelado', 'O cliente cancelou um pedido.'],
    aceptado: (d) => [d.comercio, 'Aceitou seu pedido e está preparando.'], en_camino: (d) => [d.comercio, 'Seu pedido está a caminho.'], rechazado: (d) => [d.comercio, 'Não pode entregar seu pedido.'],
  },
};

function mensaje({ idioma, datos }) {
  const m = datos.metros || 0, lejos = m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', idioma === 'en' ? '.' : ',') + ' km';
  const [titulo, cuerpo] = (TEXTOS[idioma] || TEXTOS.es)[datos.tipo]({ ...datos, lejos });
  return JSON.stringify({ titulo, cuerpo, pedido: datos.pedido, abrir: ['nuevo', 'cancelado'].includes(datos.tipo) ? 'comercio' : 'envios' });
}

async function mandar(aviso, vapid) {
  const r = await fetch(aviso.endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { authorization: await firmar(new URL(aviso.endpoint).origin, vapid), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '10800', urgency: 'high' },
    body: await cifrar(mensaje(aviso), aviso.p256dh, aviso.auth),
  });
  if (r.status === 404 || r.status === 410) await rpc('avisos_olvidar', { p_endpoint: aviso.endpoint }); // ese celular ya no los recibe
  else if (!r.ok) console.error('aviso', new URL(aviso.endpoint).host, r.status, (await r.text()).slice(0, 200));
  return r.ok;
}

Deno.serve(async (pedido) => {
  if (pedido.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const responder = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'content-type': 'application/json' } });
  try {
    const vapid = await claves();
    const avisos = await rpc('avisos_tomar');
    const listos = await Promise.allSettled(avisos.map((a) => mandar(a, vapid)));
    listos.forEach((x) => { if (x.status === 'rejected') console.error('aviso', x.reason && x.reason.message); });
    return responder({ clave: vapid.publica });
  } catch (e) {
    console.error(e);
    return responder({ error: 'no se pudo' }, 500);
  }
});
