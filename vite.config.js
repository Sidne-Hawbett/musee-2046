import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La police du site est demandée dès la lecture de la page : les chiffres du cadran ne sautent pas.
const prechargerPolice = () => ({
  name: 'precharger-police',
  transformIndexHtml(_html, { bundle }) {
    const police = Object.keys(bundle ?? {}).find((f) => /archivo-latin-wght-normal.*\.woff2$/.test(f));
    return police
      ? [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${police}`, crossorigin: true }, injectTo: 'head' }]
      : [];
  },
});

export default defineConfig({
  root: 'client',
  plugins: [react(), prechargerPolice()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2020',
  },
  server: {
    port: 5173,
    // L'en-tête « Host » est gardé : l'espace admin le compare à l'origine de la page.
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: false } },
  },
});
