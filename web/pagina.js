// Página web de Shoply: HTML estático, una página por idioma. Textos en textos.js, colores en estilo.css.
import fs from 'node:fs';
import path from 'node:path';
import textos from './textos.js';

const AQUI = import.meta.dirname;
const SITIO = 'https://avservicios.github.io/shoply/web/';
const PANEL = { anotar: 'celeste', conviene: 'naranja', comprando: 'rosa', cierre: 'lila' };
const plata = (n, t) => new Intl.NumberFormat(t.lang, { style: 'currency', currency: t.moneda, minimumFractionDigits: t.moneda === 'ARS' ? 0 : 2 }).format(n);
const tilde = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 12.500l4.200 4.200L18.500 8"/></svg>';
const marca = '<svg viewBox="0 0 76 76" width="40" height="40" aria-hidden="true" fill="none"><rect width="76" height="76" rx="21" fill="#465061"/><path d="M17 24h5.500l3 6M25.500 30h34l-4.500 16H31z" stroke="#f0e6dc" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="55" r="4" fill="#f0e6dc"/><circle cx="52" cy="55" r="4" fill="#f0e6dc"/><path d="M40 30V17.500a2.500 2.500 0 0 1 2.500-2.500H56a2.500 2.500 0 0 1 2.500 2.500V30" fill="#fff" stroke="#f97a5a" stroke-width="3.200" stroke-linejoin="round"/><path d="M45 21h9M45 26h6" stroke="#f97a5a" stroke-width="3" stroke-linecap="round"/></svg>';

function pagina(id, app) {
  const t = textos[id];
  const raiz = t.carpeta ? '../' : '';
  const enlaceApp = app || raiz + '../';
  const gasto = t.productos.reduce((s, p) => s + (p[3] ? p[2] : 0), 0);
  const img = (n, alt) => `<img src="${raiz}img/${id}-${n}.webp" alt="${alt}" width="750" height="1480" loading="lazy" decoding="async">`;
  const idiomas = Object.entries(textos).map(([k, x]) => `<a href="${raiz}${x.carpeta}index.html" lang="${x.lang}" hreflang="${x.lang}"${k === id ? ' aria-current="page"' : ''}>${x.nombre}</a>`).join('');
  const lista = (titulo, cosas) => `<div><h3>${titulo}</h3><ul>${cosas.map(c => `<li>${c}</li>`).join('')}</ul></div>`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<title>${t.titulo}</title>
<meta name="description" content="${t.descripcion}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#2e3643">
<link rel="canonical" href="${SITIO}${t.carpeta}">
${Object.values(textos).map(x => `<link rel="alternate" hreflang="${x.lang}" href="${SITIO}${x.carpeta}">`).join('\n')}
<meta property="og:title" content="${t.titulo}">
<meta property="og:description" content="${t.descripcion}">
<meta property="og:image" content="${SITIO}../icon-512.png">
<meta property="og:url" content="${SITIO}${t.carpeta}">
<link rel="icon" href="${SITIO}../icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${raiz}estilo.css">
</head>
<body>
<a class="saltar" href="#contenido">${t.saltar}</a>
<header class="tapa">
  <div class="ancho barra">
    <span class="logo">${marca}Shoply</span>
    <nav aria-label="${t.menu}">${t.nav.map(([a, n]) => `<a href="#${a}">${n}</a>`).join('')}</nav>
    <a class="boton chico" href="${enlaceApp}">${t.abrir}</a>
  </div>
  <div class="ancho">
    <h1>${t.h1}</h1>
    <div class="entrada">
      <div>
        <p class="bajada">${t.bajada}</p>
        <a class="boton" href="${enlaceApp}">${t.cta}</a>
        <p class="nota">${t.ctaNota}</p>
      </div>
      <p class="queda" id="queda" aria-live="polite"><span>${t.quedan}</span><strong>${plata(t.presupuesto - gasto, t)}</strong></p>
    </div>
  </div>
</header>
<main id="contenido">
  <form class="ancho demo" id="demo" autocomplete="off">
    <fieldset>
      <legend>${t.demo}</legend>
      <div class="gasto"><b id="gastado">${t.gastado} ${plata(gasto, t)}</b><span>${t.de} ${plata(t.presupuesto, t)}</span></div>
      <div class="pista"><i id="avance" style="transform:scaleX(${(gasto / t.presupuesto).toFixed(3)})"></i></div>
      <div class="productos">${t.productos.map(([n, q, p, si], i) => `
        <label><input type="checkbox" id="p${i}" value="${p}"${si ? ' checked' : ''}><span class="redondo">${tilde}</span><span class="que"><b>${n}</b><small>${q}</small></span><span class="cuanto">${plata(p, t)}</span></label>`).join('')}
      </div>
    </fieldset>
  </form>

  <section class="ancho" id="como">
    <h2>${t.comoTitulo}</h2>
    <div class="pasos">${t.pasos.map(([k, titulo, texto, alt]) => `
      <article><div class="panel ${PANEL[k]} ${k}">${img(k, alt)}</div><h3>${titulo}</h3><p>${texto}</p></article>`).join('')}
    </div>
  </section>

  <section class="comercios" id="comercios">
    <div class="ancho">
      <div>
        <h2>${t.comTitulo}</h2>
        <p class="bajada">${t.comTexto}</p>
        <dl>${t.comLista.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <p>${t.comComo}</p>
        <a class="boton claro" href="${enlaceApp}">${t.comCta}</a>
      </div>
      <div class="telefono">${img('comercio', t.comAlt)}</div>
    </div>
  </section>

  <section class="ancho privacidad" id="privacidad">
    <div><h2>${t.privTitulo}</h2><p>${t.privTexto}</p></div>
    ${lista(t.siTitulo, t.si)}
    ${lista(t.noTitulo, t.no)}
  </section>

  <section class="ancho ayuda">
    <div>
      <h2>${t.instTitulo}</h2>
      <p>${t.instTexto}</p>
      ${t.inst.map(([a, b]) => `<h3>${a}</h3><p>${b}</p>`).join('')}
    </div>
    <div>
      <h2>${t.pregTitulo}</h2>
      ${t.preg.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}
    </div>
  </section>
</main>
<footer>
  <div class="ancho">
    <h2>${t.finTitulo}</h2>
    <p class="bajada">${t.fin}</p>
    <a class="boton" href="${enlaceApp}">${t.cta}</a>
    <div class="pie"><span>${t.pie}</span><nav aria-label="${t.idiomas}">${idiomas}</nav></div>
  </div>
</footer>
<script>
{
  const T = ${JSON.stringify({ lang: t.lang, moneda: t.moneda, tope: t.presupuesto, quedan: t.quedan, pasaste: t.pasaste, gastado: t.gastado })};
  const $ = i => document.getElementById(i);
  const plata = n => new Intl.NumberFormat(T.lang, { style: 'currency', currency: T.moneda, minimumFractionDigits: T.moneda === 'ARS' ? 0 : 2 }).format(n);
  const sumar = () => {
    const g = [...$('demo').querySelectorAll('input:checked')].reduce((s, e) => s + +e.value, 0);
    const pasado = g > T.tope;
    $('queda').classList.toggle('pasado', pasado);
    $('queda').children[0].textContent = pasado ? T.pasaste : T.quedan;
    $('queda').children[1].textContent = plata(Math.abs(T.tope - g));
    $('gastado').textContent = T.gastado + ' ' + plata(g);
    $('avance').style.transform = 'scaleX(' + Math.min(1, g / T.tope) + ')';
    $('avance').classList.toggle('pasado', pasado);
  };
  $('demo').addEventListener('change', sumar);
  $('demo').addEventListener('submit', e => e.preventDefault());
  sumar();
}
</script>
</body>
</html>
`;
}

// Todos los archivos de la página. «app» es la dirección de la app; sin ella, la de la carpeta de arriba.
export function archivos(app) {
  const img = path.join(AQUI, 'img');
  return [
    ...Object.entries(textos).map(([id, t]) => [t.carpeta + 'index.html', pagina(id, app)]),
    ['estilo.css', fs.readFileSync(path.join(AQUI, 'estilo.css'), 'utf8')],
    ...fs.readdirSync(img).map(f => ['img/' + f, fs.readFileSync(path.join(img, f))]),
  ];
}
