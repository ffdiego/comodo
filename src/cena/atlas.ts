import { COLUNAS, LINHAS, OBRAS } from '../catalogo/obras';

const arquivos = import.meta.glob<string>('../../arte/*.{svg,jpg,png,webp}', {
  query: '?inline',
  import: 'default',
  eager: true,
});
const CASA = 512;

async function montar(): Promise<HTMLCanvasElement> {
  const tela = document.createElement('canvas');
  tela.width = CASA * COLUNAS;
  tela.height = CASA * LINHAS;
  const g = tela.getContext('2d')!;
  await Promise.all(
    Object.entries(arquivos).map(async ([caminho, src]) => {
      const id = caminho.split('/').pop()!.split('.')[0];
      const k = OBRAS.findIndex((o) => o.id === id);
      if (k < 0) return;
      const img = new Image();
      img.src = src;
      try {
        await img.decode();
      } catch {
        return; // sem a imagem, o quadro fica com o fundo liso
      }
      g.drawImage(img, (k % COLUNAS) * CASA, Math.floor(k / COLUNAS) * CASA, CASA, CASA);
    }),
  );
  return tela;
}
/** Todas as imagens dos quadros em uma textura só. */
export let atlas: HTMLCanvasElement | null = null;
export const atlasPronto: Promise<void> = montar().then((t) => void (atlas = t));
