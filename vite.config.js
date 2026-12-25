import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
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
});
