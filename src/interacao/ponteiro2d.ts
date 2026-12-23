import { editavel, encaixar } from '../acoes/pecas';
import { pintarClique } from '../acoes/pintura';
import { facePerto } from '../geometria';
import { fotografar, guardar, mudou, type Foto } from '../estado/historico';
import { acharCorte, acharFixo, acharItem, atualizar, e, planta, recalcular } from '../estado/loja';
import { abrirCorte } from '../acoes/cortes';
import type { Corte, Item, Parede, Peca, Ponto } from '../modelo/tipos';
import { conferirTudo } from '../ui/tela';
import { desenharVistas, escala2d, janela, svg } from '../ui/vistas';
import { Dedos, limitar, roda } from './dedos';
import { grudar, usarFerramenta } from './desenho';

type Janela = typeof janela.v;
type Gesto =
  | { tipo: 'pinca'; abertura: number; de: Janela }
  /** clique: usa a ferramenta ali; selecionou: soltar sem mover não tira a seleção */
  | { tipo: 'mapa'; x: number; y: number; de: Janela; mexeu: boolean; clique?: Ponto; selecionou?: boolean }
  | {
      tipo: 'peca';
      peca: Peca;
      fixa: boolean;
      dx: number;
      dy: number;
      x: number;
      y: number;
      foto: Foto;
      mexeu: boolean;
    }
  | { tipo: 'ponta'; linha: Parede | Corte; ponta: 1 | 2; foto: Foto; mexeu: boolean }
  | { tipo: 'corte'; corte: Corte; de: Corte; p: Ponto; x: number; y: number; foto: Foto; mexeu: boolean };

const dedos = new Dedos(svg);
let gesto: Gesto | null = null;
let quadro = 0;
export const arrastando2d = (): boolean => !!gesto;

/** Ponto da planta, em cm, embaixo do ponteiro. */
export function pontoNaPlanta(ev: MouseEvent): Ponto {
  const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  return [q.x, q.y];
}
/** Redesenho durante o gesto, no máximo um por quadro. */
function acompanhar(): void {
  quadro ||= requestAnimationFrame(() => {
    quadro = 0;
    const g = gesto?.tipo;
    if (g === 'peca') conferirTudo();
    desenharVistas(g === 'peca' || g === 'ponta' || g === 'corte');
  });
}
function comecar(ev: PointerEvent): void {
  svg.focus({ preventScroll: true });
  dedos.encostou(ev);
  if (dedos.quantos === 2) {
    terminarEdicao();
    gesto = { tipo: 'pinca', abertura: dedos.pinca().abertura, de: [...janela.v] };
    return;
  }
  const p = pontoNaPlanta(ev);
  const mapa: Gesto = { tipo: 'mapa', x: ev.clientX, y: ev.clientY, de: [...janela.v], mexeu: false };
  gesto = mapa;
  if (ev.button > 0) {
    mapa.selecionou = true;
    return;
  }
  if (e.medida) {
    e.medida = e.medida.length === 1 ? [e.medida[0]!, p] : [p];
    mapa.selecionou = true;
    return desenharVistas(false);
  }
  if (e.ferramenta) {
    mapa.clique = p;
    return;
  }
  const naPlanta = e.modo === 'planta';
  const podeMover = e.edita && (!naPlanta || e.destravada);
  const corteSel = acharCorte(e.sel);
  if (e.edita && (corteSel || (naPlanta && podeMover))) {
    const w = corteSel ?? planta().paredes.find((q) => q.id === e.sel);
    const alcance = 14 / escala2d();
    if (w)
      for (const ponta of [1, 2] as const)
        if (Math.hypot(w[`x${ponta}`] - p[0], w[`y${ponta}`] - p[1]) < alcance) {
          gesto = { tipo: 'ponta', linha: w, ponta, foto: fotografar(), mexeu: false };
          return;
        }
  }
  const alvos = document.elementsFromPoint(ev.clientX, ev.clientY);
  const corte = acharCorte(
    alvos.map((a) => a.closest<SVGElement>('[data-corte]')?.dataset.corte).find(Boolean) ?? null,
  );
  // com um móvel por cima da linha, o móvel ganha
  const cobre = !naPlanta && alvos.some((a) => editavel(acharItem(a.closest<SVGElement>('.it')?.dataset.id ?? null)));
  if (corte && !cobre) {
    e.sel = corte.id;
    abrirCorte(corte.id);
    mapa.selecionou = true;
    if (e.edita)
      gesto = {
        tipo: 'corte',
        corte,
        de: { ...corte },
        p,
        x: ev.clientX,
        y: ev.clientY,
        foto: fotografar(),
        mexeu: false,
      };
    return atualizar();
  }
  const id = naPlanta
    ? alvos.map((a) => a.closest<SVGElement>('[data-el]')?.dataset.el).find(Boolean)
    : alvos.map((a) => a.closest<SVGElement>('.it')?.dataset.id).find((k) => k && editavel(acharItem(k)));
  if (!id) return;
  e.sel = id;
  const peca = naPlanta ? acharFixo(id) : acharItem(id);
  if (peca && podeMover)
    gesto = {
      tipo: 'peca',
      peca,
      fixa: naPlanta,
      dx: p[0] - peca.x,
      dy: p[1] - peca.y,
      x: ev.clientX,
      y: ev.clientY,
      foto: fotografar(),
      mexeu: false,
    };
  else mapa.selecionou = true;
  atualizar();
}
function mover(ev: PointerEvent): void {
  if (e.rascunho && e.ferramenta && !dedos.quantos) {
    const a = e.rascunho[0]!;
    e.rascunho = [a, grudar(pontoNaPlanta(ev), a)];
    return acompanhar();
  }
  if (!dedos.moveu(ev) || !gesto) return;
  const g = gesto;
  if (g.tipo === 'pinca') {
    if (dedos.quantos !== 2) return;
    const [x, y, w0, h0] = g.de;
    const w = limitar((w0 * g.abertura) / dedos.pinca().abertura, 100, 4000);
    const h = (w * h0) / w0;
    janela.v = [x + (w0 - w) / 2, y + (h0 - h) / 2, w, h];
  } else if (g.tipo === 'mapa') {
    const x = ev.clientX - g.x;
    const y = ev.clientY - g.y;
    if (!g.mexeu && Math.hypot(x, y) <= 4) return;
    g.mexeu = true;
    const s = escala2d();
    janela.v = [g.de[0] - x / s, g.de[1] - y / s, janela.v[2], janela.v[3]];
  } else {
    if (g.tipo !== 'ponta' && !g.mexeu && Math.hypot(ev.clientX - g.x, ev.clientY - g.y) < 4) return;
    if (!g.mexeu) guardar(g.foto);
    g.mexeu = true;
    const p = pontoNaPlanta(ev);
    if (g.tipo === 'corte') {
      const cinco = (v: number) => Math.round(v / 5) * 5;
      const dx = cinco(p[0] - g.p[0]);
      const dy = cinco(p[1] - g.p[1]);
      const { x1, y1, x2, y2 } = g.de;
      Object.assign(g.corte, { x1: x1 + dx, y1: y1 + dy, x2: x2 + dx, y2: y2 + dy });
    } else if (g.tipo === 'peca') {
      g.peca.x = Math.round(p[0] - g.dx);
      g.peca.y = Math.round(p[1] - g.dy);
      if (g.fixa) recalcular();
      else encaixar(g.peca as Item);
    } else {
      const { linha: w, ponta } = g;
      const outra = ponta === 1 ? 2 : 1;
      for (const [k, v] of [
        ['x', p[0]],
        ['y', p[1]],
      ] as const) {
        const cm = Math.round(v / 5) * 5;
        const reto = w[`${k}${outra}`];
        w[`${k}${ponta}`] = Math.abs(cm - reto) < 12 ? reto : cm;
      }
      recalcular();
    }
  }
  acompanhar();
}
/** Grava o que foi arrastado. Devolve se havia algo. */
function terminarEdicao(): boolean {
  const g = gesto;
  gesto = null;
  if (!g || g.tipo === 'pinca' || g.tipo === 'mapa' || !g.mexeu) return false;
  mudou(g.tipo === 'peca' && !g.fixa ? 'v' : 'p');
  return true;
}
function soltar(ev: PointerEvent): void {
  if (!dedos.soltou(ev)) return;
  const g = gesto;
  if (!g || terminarEdicao()) return;
  if (g.tipo === 'mapa' && !g.mexeu && ev.type === 'pointerup') {
    if (g.clique && e.ferramenta) return usarFerramenta(e.ferramenta, g.clique);
    if (!g.selecionou && e.modo === 'pintura') {
      const [x, y] = pontoNaPlanta(ev);
      return pintarClique(facePerto(e.G, x, y, e.ambito === 'parede' ? 45 : 25), e.G.em(x, y)?.id);
    }
    if (!g.selecionou) {
      e.sel = null;
      return atualizar();
    }
  }
  desenharVistas(false);
}
export function ligarPonteiro2d(): void {
  svg.addEventListener('pointerdown', comecar);
  svg.addEventListener('pointermove', mover);
  svg.addEventListener('pointerup', soltar);
  svg.addEventListener('pointercancel', soltar);
  svg.addEventListener('contextmenu', (ev) => ev.preventDefault());
  svg.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      const p = pontoNaPlanta(ev);
      const [x, y, w0, h] = janela.v;
      const w = limitar(w0 * roda(ev), 100, 4000);
      const f = w / w0;
      janela.v = [p[0] - (p[0] - x) * f, p[1] - (p[1] - y) * f, w, h * f];
      acompanhar();
    },
    { passive: false },
  );
}
