import { defineConfig } from 'vite';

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
