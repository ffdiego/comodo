import { defineConfig, loadEnv } from 'vite';

/** Endereço do site, para a prévia do link. O Netlify define URL; sem ela, a página sai sem a prévia. */
const site = loadEnv('production', '.', 'URL').URL?.replace(/\/$/, '');

// A pasta dist funciona em qualquer endereço, até aberta direto do disco: base relativa e script comum no lugar
// de módulo. Sem minificar, para o código publicado continuar legível.
export default defineConfig({
  base: './',
  build: {
    minify: false,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: { format: 'iife', entryFileNames: 'js/app.js', assetFileNames: 'css/[name][extname]' },
    },
  },
  plugins: [
    {
      name: 'previa-do-link',
      transformIndexHtml: () =>
        site
          ? Object.entries({
              'og:type': 'website',
              'og:site_name': 'Cômodo3D',
              'og:locale': 'pt_BR',
              'og:title': 'Cômodo3D',
              'og:description': 'Monte a decoração da sua casa em cima da planta, em 2D e 3D.',
              'og:url': site + '/',
              'og:image': site + '/previa.jpg',
              'og:image:width': '1200',
              'og:image:height': '630',
            }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const }))
          : [],
    },
    {
      name: 'script-comum',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: (h) =>
          h
            .replace('<script type="module" crossorigin', '<script defer')
            .replace(' crossorigin href="./css', ' href="./css'),
      },
    },
  ],
});
