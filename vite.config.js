import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { archivos } from './web/pagina.js';

// La muestra (npm run muestra) es la misma app con datos inventados: cambia la base, la cámara y los catálogos.
const REEMPLAZOS = { 'src/db.js': 'db.js', 'src/lib/escaner.js': 'lectores.js', 'src/lib/lector.js': 'lectores.js', 'src/lib/buscador.js': 'lectores.js', 'src/lib/catalogos.js': 'lectores.js', 'src/lib/avisos.js': 'avisos.js' };
const datosDeMuestra = {
  name: 'muestra', enforce: 'pre',
  async resolveId(id, quien, op) {
    if (!quien || !id.startsWith('.')) return null;
    const r = await this.resolve(id, quien, { ...op, skipSelf: true });
    const cual = r && Object.keys(REEMPLAZOS).find(k => r.id.endsWith('/' + k) && !r.id.includes('/muestra/'));
    return cual ? r.id.replace(cual, 'src/muestra/' + REEMPLAZOS[cual]) : r;
  },
};

// La página web (carpeta web/) sale junto con la app, en /shoply/web/.
const paginaWeb = {
  name: 'pagina-web', apply: 'build',
  generateBundle() { for (const [fileName, source] of archivos()) this.emitFile({ type: 'asset', fileName: 'web/' + fileName, source }); },
};

export default defineConfig(({ mode }) => (mode === 'muestra' ? {
  base: './',
  publicDir: false,
  build: { outDir: 'dist-muestra', rollupOptions: { input: 'muestra.html' } },
  plugins: [datosDeMuestra, react()],
} : {
  base: '/shoply/', // GitHub Pages sirve la app en /shoply/
  worker: { format: 'es' },
  plugins: [
    react(),
    paginaWeb,
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: false, // ya está escrito a mano en public/manifest.json
      workbox: {
        // precachea el shell (JS/CSS/HTML/íconos) para que la app abra sin señal
        globPatterns: ['**/*.{js,css,html,png,svg,json,wasm}'],
        importScripts: ['avisos-sw.js'], // muestra los avisos con la app cerrada
        globIgnores: ['**/ort-wasm*', 'web/**', 'avisos-sw.js'], // el lector de etiquetas pesa 30 MB: se baja recién al usarlo
        navigateFallbackDenylist: [/\/web(\/|$)/], // la página web no es la app
      },
    }),
  ],
}));
