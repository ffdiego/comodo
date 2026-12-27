import { T } from '../catalogo';
import { criar } from '../acoes/criar';
import { CameraIsometrica } from '../cena/camera';
import { atlasPronto } from '../cena/atlas';
import { Cena } from '../cena/cena';
import { giroDe } from './giro';
import { esc } from '../modelo/texto';
import { e } from '../estado/loja';
import { isolar, type Geometria } from '../geometria';
import type { DecoracaoComodo, Item } from '../modelo/tipos';

type Medidas = Partial<Pick<Item, 'w' | 'd' | 'h' | 'c'>>;
/** imagens prontas; '' = ainda na fila ou sem 3D */
const prontas = new Map<string, string>();
const fila: { chave: string; foto: () => string }[] = [];
const camera = new CameraIsometrica(1);
let tela: HTMLCanvasElement | null = null;
let cena: Cena | null = null;

/** Prepara a tela das miniaturas. null = sem 3D neste navegador. */
function preparar(l: number, a: number): Cena | null {
  if (!tela) {
    tela = document.createElement('canvas');
    cena = Cena.criar(tela, camera, true);
  }
  tela.width = l;
  tela.height = a;
  return cena;
}
/** O cômodo decorado, visto de cima e de lado. */
function fotografarComodo(comodo: string, d: DecoracaoComodo, G: Geometria, az: number, vezes: number): string {
  const cena = preparar(480 * vezes, 340 * vezes);
  if (!cena) return '';
  const { G: so } = isolar(G, [], comodo);
  const c = so.comodos[0];
  if (!c) return '';
  const [x0, y0, x1, y1] = c.caixa;
  Object.assign(camera, {
    az,
    el: 35.26,
    ct: [(x0 + x1) / 2, (y0 + y1) / 2, G.H / 2 - 6],
    // altura que ocupam o chão e as paredes, ou a largura, em uma tela de 480 x 340
    span: Math.max((x1 - x0 + y1 - y0) * 0.41 + G.H * 0.82 + 45, (x1 - x0 + y1 - y0) * 0.53),
  });
  const { acab, itens } = d;
  cena.estado({ G: so, itens, noite: false, piso: { [comodo]: d.piso }, acab, paredes: 'cortadas' });
  cena.pintarJa();
  return tela!.toDataURL('image/webp', 0.85);
}
function fotografar(t: string, o: Medidas): string {
  const cena = preparar(240, 160);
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
  cena.estado({ itens: [i], noite: false, piso: {} });
  cena.pintarJa();
  return tela!.toDataURL();
}
/** Uma por vez, para a tela não travar. */
function proxima(): void {
  const f = fila.shift();
  if (!f) return;
  const src = f.foto();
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
/** HTML de uma miniatura, ou de um lugar reservado que é preenchido depois. */
function vaga(chave: string, foto: () => string): string {
  const src = prontas.get(chave);
  if (src) return `<img src="${src}" alt="">`;
  if (src == null) {
    prontas.set(chave, '');
    fila.push({ chave, foto });
    if (fila.length === 1) void atlasPronto.then(() => setTimeout(proxima, 30));
  }
  return `<i data-m="${esc(chave)}"></i>`;
}
/** Miniatura 3D de uma peça. */
export function miniatura(t: string, o: Medidas = {}): string {
  const medidas = { ...o };
  return vaga([t, o.w ?? 0, o.d ?? 0, o.h ?? 0, o.c ?? ''].join('_'), () => fotografar(t, medidas));
}
/** Decoração e planta são trocadas quando mudam, então a referência serve de chave. */
const numeros = new WeakMap<object, number>();
let seguinte = 0;
const numero = (o: object) => {
  if (!numeros.has(o)) numeros.set(o, seguinte++);
  return numeros.get(o)!;
};
/** Miniatura 3D de um cômodo com uma decoração. `vezes` maior dá uma foto maior. */
export function miniaturaComodo(comodo: string, d: DecoracaoComodo, vezes = 1): string {
  const { G } = e;
  const az = giroDe(comodo);
  return vaga(`c_${numero(G)}_${numero(d)}_${az}_${vezes}`, () => fotografarComodo(comodo, d, G, az, vezes));
}
