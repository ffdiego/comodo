import { T } from '../catalogo';
import { criar } from '../acoes/criar';
import { CameraIsometrica } from '../cena/camera';
import { atlasPronto } from '../cena/atlas';
import { Cena } from '../cena/cena';
import { esc } from '../modelo/texto';
import type { Item } from '../modelo/tipos';

type Medidas = Partial<Pick<Item, 'w' | 'd' | 'h' | 'c'>>;
/** imagens prontas; '' = ainda na fila ou sem 3D */
const prontas = new Map<string, string>();
const fila: { chave: string; t: string; o: Medidas }[] = [];
const camera = new CameraIsometrica(1);
let tela: HTMLCanvasElement | null = null;
let cena: Cena | null = null;

function fotografar(t: string, o: Medidas): string {
  if (!tela) {
    tela = document.createElement('canvas');
    tela.width = 240;
    tela.height = 160;
    cena = Cena.criar(tela, camera, true);
  }
  if (!cena) return '';
  const q = T[t]!;
  const i = criar(t, o);
  const h = (i.h ?? q.h) + (t === 'rack' ? 80 : t === 'pend' ? -40 : 0);
  const z = q.f.includes('s') ? 0 : q.z;
  Object.assign(camera, {
    az: -34,
    el: 26,
    ct: [0, 0, z + h / 2 - (t === 'pend' ? 18 : 0)],
    span: Math.max((i.w * 0.83 + i.d * 0.56) * 0.74, h * 0.9 + (i.w * 0.56 + i.d * 0.83) * 0.44, 9) * 1.16,
  });
  cena.estado({ itens: [i], noite: false, piso: 'p' });
  cena.pintarJa();
  return tela.toDataURL();
}
/** Uma por vez, para a tela não travar. */
function proxima(): void {
  const f = fila.shift();
  if (!f) return;
  const src = fotografar(f.t, f.o);
  prontas.set(f.chave, src);
  if (src)
    for (const vaga of document.querySelectorAll(`i[data-m="${CSS.escape(f.chave)}"]`)) {
      const img = new Image();
      img.src = src;
      img.alt = '';
      vaga.replaceWith(img);
    }
  if (fila.length) setTimeout(proxima, 8);
}
/** HTML da miniatura 3D de uma peça, ou de um lugar reservado que é preenchido depois. */
export function miniatura(t: string, o: Medidas = {}): string {
  const chave = [t, o.w ?? 0, o.d ?? 0, o.h ?? 0, o.c ?? ''].join('_');
  const src = prontas.get(chave);
  if (src) return `<img src="${src}" alt="">`;
  if (src == null) {
    prontas.set(chave, '');
    fila.push({ chave, t, o: { ...o } });
    if (fila.length === 1) void atlasPronto.then(() => setTimeout(proxima, 30));
  }
  return `<i data-m="${esc(chave)}"></i>`;
}
