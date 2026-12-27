import { CameraCorte, CameraIsometrica, CameraPessoa } from '../cena/camera';
import { Cena } from '../cena/cena';
import { T } from '../catalogo';
import { acharCorte, acharItem, cortes, e, faixa, casa, itens, mexivel } from '../estado/loja';
import { editavel } from '../acoes/pecas';
import { cortar, isolar, type Visao } from '../geometria';
import { figura } from '../geometria';
import { solNoPiso } from '../sol/incidencia';
import type { Caixa, Ponto, Ponto3 } from '../modelo/tipos';
import { desenharCorte } from '../planta2d/corte';
import { desenhar } from '../planta2d/desenhar';
import { $ } from './dom';
import { giroDe } from './giro';
import { bussola2d, bussola3d, solAgora, solDaCena } from './sol';
import { baseSugerida, roboEscolhido } from '../estado/robo';

export const svg = document.getElementById('svg') as unknown as SVGSVGElement;
export const cv = $<HTMLCanvasElement>('iso');
export const camera = new CameraIsometrica();
export const cameraCorte = new CameraCorte();
export const pessoa = new CameraPessoa();
export const cena = Cena.criar(cv, camera);
const cotas = document.getElementById('cotas') as unknown as SVGSVGElement;

/** O que aparece na planta: a casa toda ou só o cômodo escolhido. */
export const visao2d = (): Visao => isolar(e.G, itens(), e.foco, e.sel);
/** O que aparece na outra vista: o corte aberto, a casa toda para quem anda, ou o mesmo que a planta. */
export function visao3d(): Visao {
  if (e.andando) return { G: e.G, itens: itens(), soLuz: [] };
  const c = acharCorte(e.corte);
  const v = c ? cortar(e.G, itens(), c) : visao2d();
  const quem = e.pessoa && figura(v.G, v.itens);
  return { ...v, itens: [...v.itens, ...baseSugerida(), ...(quem ? [quem] : [])] };
}
/** Última vista desenhada, para o que é clicado nela. */
let mostrada: Visao = { G: e.G, itens: [], soLuz: [] };
export const naTela = (): Visao => mostrada;
let mirada = '';
/** Aponta a câmera para o corte quando ele abre ou muda de lugar. */
function mirarCorte(v: Visao): void {
  const c = acharCorte(e.corte);
  const chave = c && v.corte ? [c.id, c.x1, c.y1, c.x2, c.y2, c.lado, v.corte.ini, v.corte.fim, v.G.H].join() : '';
  if (cena) cena.camera = e.andando ? pessoa : v.corte ? cameraCorte : camera;
  if (!v.corte || chave === mirada) return void (mirada = chave);
  mirada = chave;
  const { reta, ini, fim } = v.corte;
  const m = (ini + fim) / 2;
  const { H } = v.G;
  // sobra dos lados para o pé-direito e embaixo para as medidas dos cômodos
  const l = cv.clientWidth || 700;
  const a = cv.clientHeight || 450;
  cameraCorte.mirar(
    reta.n,
    [reta.p[0] + reta.d[0] * m, reta.p[1] + reta.d[1] * m, H / 2 - 12],
    (fim - ini) * (l / Math.max(l * 0.5, l - 100)),
    H * (a / Math.max(a * 0.4, a - 170)),
  );
}
function desenharCotas(): void {
  const v = mostrada.corte;
  if (!v) return void (cotas.innerHTML &&= '');
  const i = acharItem(e.sel);
  const [z0, z1] = i ? faixa(i) : [0, 0];
  const sel =
    i && mostrada.itens.includes(i) && T[i.t]!.mod !== 'eletrica' ? { centro: [i.x, i.y] as Ponto, z0, z1 } : null;
  cotas.innerHTML = desenharCorte(v, mostrada.G.H, cameraCorte, cv.clientWidth, cv.clientHeight, sel);
}
/** Quem anda, na planta: um ponto com o cone do que se vê. */
const marcaPessoa = () =>
  e.andando
    ? `<g id="eu" pointer-events="none" transform="${lugarDaPessoa()}"><path d="M0 0L-45 -80A92 92 0 0 1 45 -80Z" fill="#ffd24a" fill-opacity=".45"/><circle r="13" fill="#ffd24a" stroke="#10153a" stroke-width="4"/></g>`
    : '';
const lugarDaPessoa = () => `translate(${pessoa.p[0]} ${pessoa.p[1]}) rotate(${-pessoa.az})`;
if (cena)
  cena.aoPintar = () => {
    desenharCotas();
    bussola3d(mostrada.corte ? null : (e.andando ? pessoa : camera).az);
    if (e.andando) document.getElementById('eu')?.setAttribute('transform', lugarDaPessoa());
  };

/** Parte visível da planta: x, y, largura e altura em cm. */
export const janela = { v: [0, 0, 100, 100] as [number, number, number, number] };
/** pixels por cm na planta */
export const escala2d = (): number =>
  Math.min((svg.clientWidth || 700) / janela.v[2], (svg.clientHeight || 450) / janela.v[3]);
export const centro2d = (): Ponto => [janela.v[0] + janela.v[2] / 2, janela.v[1] + janela.v[3] / 2];

/** Redesenha as duas vistas. refaz = algo além da câmera mudou. */
export function desenharVistas(refaz = true): void {
  const { sel, modo, noite, vista } = e;
  const { piso, acab } = casa();
  if (vista !== '3d') {
    const v = visao2d();
    svg.setAttribute('viewBox', janela.v.join(' '));
    svg.innerHTML =
      desenhar(
        {
          G: v.G,
          itens: [...v.itens, ...baseSugerida()],
          cortes: cortes().filter((c) => (modo === 'planta' && !e.foco) || c.id === e.corte || c.id === sel),
          corte: e.corte,
          sel,
          modo,
          noite,
          sol: e.sol ? solNoPiso(e.G, solAgora().dir) : [],
          piso,
          acab,
          alerta: new Set(e.avisos.map((a) => a[0])),
          medida: e.medida,
          puxar: mexivel(acharItem(sel)) && editavel(acharItem(sel)),
          robo: roboEscolhido(),
          rascunho: e.rascunho && { t: e.ferramenta, p: e.rascunho },
        },
        1 / escala2d(),
      ) + marcaPessoa();
    bussola2d();
  }
  if (cena && vista !== '2d') {
    if (refaz || !mostrada.itens.length) mostrada = visao3d();
    mirarCorte(mostrada);
    const { G, itens: L, soLuz } = mostrada;
    cena.estado({
      G,
      itens: L,
      soLuz,
      noite,
      sol: solDaCena(L.filter((i) => i.t === 'pessoa')),
      sel,
      piso,
      acab,
      modo,
      paredes: e.andando ? 'dentro' : e.inteiras || mostrada.corte ? 'inteiras' : 'cortadas',
    });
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
/** Enquadra a casa toda ou o cômodo escolhido nas duas vistas. */
export function enquadrar(jaNoLugar = true): void {
  const c = e.G.comodos.find((r) => r.id === e.foco);
  const k: Caixa = c ? c.caixa : e.G.caixa;
  const w = k[2] - k[0];
  const h = k[3] - k[1];
  janela.v = [k[0] - 25, k[1] - 25, w + 50, h + 50];
  const ct: Ponto3 = [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2, c ? e.G.H / 2 - 6 : 115];
  // o cômodo inteiro, com as paredes do fundo
  const alto = (w + h) * 0.41 + e.G.H * 0.82 + 25;
  const span = c ? Math.max((w + h) * 0.72 + 30, alto / camera.proporcao) : (w + h) * 0.735;
  if (jaNoLugar) return void Object.assign(camera, { ct, span });
  // pelo caminho mais curto até o lado de onde o cômodo aparece melhor
  const falta = ((((giroDe(e.foco) - camera.az) % 360) + 540) % 360) - 180;
  voar(camera.az + falta, camera.el, ct, span);
}
export const girar = (): void =>
  voar((Math.round((camera.az - 45) / 90) + 1) * 90 + 45, camera.el, [...camera.ct], camera.span);
