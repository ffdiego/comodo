import { CameraIsometrica } from '../cena/camera';
import { Cena } from '../cena/cena';
import { e, itens, versao } from '../estado/loja';
import type { Caixa, Ponto, Ponto3 } from '../modelo/tipos';
import { desenhar } from '../planta2d/desenhar';
import { $ } from './dom';

export const svg = document.getElementById('svg') as unknown as SVGSVGElement;
export const cv = $<HTMLCanvasElement>('iso');
export const camera = new CameraIsometrica();
export const cena = Cena.criar(cv, camera);

/** Parte visível da planta: x, y, largura e altura em cm. */
export const janela = { v: [0, 0, 100, 100] as [number, number, number, number] };
/** pixels por cm na planta */
export const escala2d = (): number =>
  Math.min((svg.clientWidth || 700) / janela.v[2], (svg.clientHeight || 450) / janela.v[3]);
export const centro2d = (): Ponto => [janela.v[0] + janela.v[2] / 2, janela.v[1] + janela.v[3] / 2];

/** Redesenha as duas vistas. refaz = algo além da câmera mudou. */
export function desenharVistas(refaz = true): void {
  const { G, sel, modo, noite, vista } = e;
  const { piso, acab } = versao();
  if (vista !== '3d') {
    svg.setAttribute('viewBox', janela.v.join(' '));
    svg.innerHTML = desenhar(
      {
        G,
        itens: itens(),
        sel,
        modo,
        noite,
        piso,
        acab,
        alerta: new Set(e.avisos.map((a) => a[0])),
        medida: e.medida,
        rascunho: e.rascunho && { t: e.ferramenta, p: e.rascunho },
      },
      1 / escala2d(),
    );
  }
  if (cena && vista !== '2d') {
    cena.estado({ G, itens: itens(), noite, sel, piso, acab, modo, paredes: e.inteiras ? 'inteiras' : 'cortadas' });
    cena.pedir(refaz);
  }
}

// ---------- enquadramento ----------
let animacao = 0;
export const pararVoo = (): void => cancelAnimationFrame(animacao);
/** Leva a câmera isométrica até outra posição. */
export function voar(az: number, el: number, ct: Ponto3, span: number): void {
  if (!cena) return;
  pararVoo();
  const de = { az: camera.az, el: camera.el, ct: [...camera.ct] as Ponto3, span: camera.span };
  const inicio = performance.now();
  const dura = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 420;
  const quadro = (agora: number) => {
    const u = Math.min(1, Math.max(0, (agora - inicio) / dura));
    const k = u * u * (3 - 2 * u);
    camera.az = de.az + (az - de.az) * k;
    camera.el = de.el + (el - de.el) * k;
    camera.ct = de.ct.map((v, j) => v + (ct[j]! - v) * k) as Ponto3;
    camera.span = de.span + (span - de.span) * k;
    cena!.rapido = u < 1;
    cena!.pedir(false);
    if (u < 1) animacao = requestAnimationFrame(quadro);
  };
  animacao = requestAnimationFrame(quadro);
}
/** Mostra a planta toda ou o cômodo em foco nas duas vistas. */
export function enquadrar(jaNoLugar = true): void {
  const c = e.G.comodos.find((r) => r.id === e.foco);
  const k: Caixa = c ? c.caixa : e.G.caixa;
  const w = k[2] - k[0];
  const h = k[3] - k[1];
  janela.v = [k[0] - 25, k[1] - 25, w + 50, h + 50];
  const ct: Ponto3 = [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2, c ? 90 : 115];
  const span = Math.max(300, (w + h) * (c ? 0.86 : 0.735));
  if (jaNoLugar) Object.assign(camera, { ct, span });
  else voar(camera.az, camera.el, ct, span);
}
export const girar = (): void =>
  voar((Math.round((camera.az - 45) / 90) + 1) * 90 + 45, camera.el, [...camera.ct], camera.span);
