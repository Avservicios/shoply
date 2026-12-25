import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// La muestra (npm run muestra) es la misma app con datos inventados: cambia la base, la cámara y los catálogos.
const REEMPLAZOS = { 'src/db.js': 'db.js', 'src/lib/escaner.js': 'lectores.js', 'src/lib/lector.js': 'lectores.js', 'src/lib/buscador.js': 'lectores.js', 'src/lib/catalogos.js': 'lectores.js' };
const datosDeMuestra = {
  name: 'muestra', enforce: 'pre',
  async resolveId(id, quien, op) {
    if (!quien || !id.startsWith('.')) return null;
    const r = await this.resolve(id, quien, { ...op, skipSelf: true });
    const cual = r && Object.keys(REEMPLAZOS).find(k => r.id.endsWith('/' + k) && !r.id.includes('/muestra/'));
    return cual ? r.id.replace(cual, 'src/muestra/' + REEMPLAZOS[cual]) : r;
  },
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
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: false, // ya está escrito a mano en public/manifest.json
      workbox: {
        // precachea el shell (JS/CSS/HTML/íconos) para que la app abra sin señal
        globPatterns: ['**/*.{js,css,html,png,svg,json,wasm}'],
        globIgnores: ['**/ort-wasm*'], // el lector de etiquetas pesa 30 MB: se baja recién al usarlo
      },
    }),
  ],
}));
