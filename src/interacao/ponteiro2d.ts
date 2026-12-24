import { editavel, encaixar, esticar } from '../acoes/pecas';
import { pintarClique } from '../acoes/pintura';
import { temSinal } from '../catalogo';
import { facePerto, pontas } from '../geometria';
import { fotografar, guardar, mudou, type Foto } from '../estado/historico';
import { acharCorte, acharFixo, acharItem, atualizar, donoDe, e, mexivel, planta, recalcular } from '../estado/loja';
import { focar } from '../acoes/decoracoes';
import { abrirCorte } from '../acoes/cortes';
import type { Corte, Item, Parede, Peca, Ponto } from '../modelo/tipos';
import { conferirTudo } from '../ui/tela';
import { desenharVistas, escala2d, janela, svg } from '../ui/vistas';
import { Dedos, limitar, roda } from './dedos';
import { grudar, usarFerramenta } from './desenho';

type Janela = typeof janela.v;
type Gesto =
  | { tipo: 'pinca'; abertura: number; de: Janela }
  /** clique: usa a ferramenta ali; selecionou: soltar sem mover não tira a seleção; presa: cômodo da peça pronta */
  | {
      tipo: 'mapa';
      x: number;
      y: number;
      de: Janela;
      mexeu: boolean;
      clique?: Ponto;
      selecionou?: boolean;
      presa?: string;
    }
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
      /** peça embaixo desta: um clique parado na que já estava selecionada passa para ela */
      debaixo?: string;
    }
  | { tipo: 'estica'; peca: Item; lado: 1 | -1; fixa: Ponto; foto: Foto; mexeu: boolean }
  | { tipo: 'ponta'; linha: Parede | Corte; ponta: 1 | 2; foto: Foto; mexeu: boolean }
  | { tipo: 'corte'; corte: Corte; de: Corte; p: Ponto; x: number; y: number; foto: Foto; mexeu: boolean };

const dedos = new Dedos(svg);
let gesto: Gesto | null = null;
let quadro = 0;
/** peça escolhida por baixo de outra: é ela que o arrasto move enquanto estiver selecionada */
let funda = '';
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
    if (g === 'peca' || g === 'estica') conferirTudo();
    desenharVistas(!!g && g !== 'mapa' && g !== 'pinca');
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
  const puxada = acharItem(e.sel);
  if (mexivel(puxada) && puxada && editavel(puxada) && temSinal(puxada.t, 'e')) {
    const P = pontas(puxada);
    const q = P.map((o) => Math.hypot(o[0] - p[0], o[1] - p[1])) as Ponto;
    const k = q[0] < q[1] ? 0 : 1;
    // em peça curta na tela, o meio continua servindo para arrastar
    if (q[k] < Math.min(14 / escala2d(), puxada.w / 3)) {
      const lado = k ? 1 : -1;
      gesto = { tipo: 'estica', peca: puxada, lado, fixa: P[k ? 0 : 1], foto: fotografar(), mexeu: false };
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
  const nesta = new Set(alvos.map((a) => a.closest<SVGElement>('.it')?.dataset.id));
  const pilha = [...nesta].filter((k): k is string => !!k && editavel(acharItem(k)));
  const id = naPlanta
    ? alvos.map((a) => a.closest<SVGElement>('[data-el]')?.dataset.el).find(Boolean)
    : pilha.find((k) => k === funda && k === e.sel) || pilha[0];
  if (!id) return;
  const debaixo = id === e.sel && pilha.length > 1 ? pilha[(pilha.indexOf(id) + 1) % pilha.length] : undefined;
  if (id !== funda) funda = '';
  e.sel = id;
  const peca = naPlanta ? acharFixo(id) : acharItem(id);
  if (peca && podeMover && (naPlanta || mexivel(peca)))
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
      debaixo,
    };
  else {
    mapa.selecionou = true;
    if (podeMover && !naPlanta) mapa.presa = donoDe(acharItem(id)!);
  }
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
    if (g.presa) {
      // tentou arrastar um móvel de uma decoração pronta
      e.trava = g.presa;
      gesto = null;
      return atualizar();
    }
    g.mexeu = true;
    const s = escala2d();
    janela.v = [g.de[0] - x / s, g.de[1] - y / s, janela.v[2], janela.v[3]];
  } else {
    if (g.tipo !== 'ponta' && g.tipo !== 'estica' && !g.mexeu && Math.hypot(ev.clientX - g.x, ev.clientY - g.y) < 4)
      return;
    if (!g.mexeu) guardar(g.foto);
    g.mexeu = true;
    const p = pontoNaPlanta(ev);
    if (g.tipo === 'corte') {
      const cinco = (v: number) => Math.round(v / 5) * 5;
      const dx = cinco(p[0] - g.p[0]);
      const dy = cinco(p[1] - g.p[1]);
      const { x1, y1, x2, y2 } = g.de;
      Object.assign(g.corte, { x1: x1 + dx, y1: y1 + dy, x2: x2 + dx, y2: y2 + dy });
    } else if (g.tipo === 'estica') esticar(g.peca, g.lado, g.fixa, p);
    else if (g.tipo === 'peca') {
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
  mudou(g.tipo === 'estica' || (g.tipo === 'peca' && !g.fixa) ? 'v' : 'p');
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
      if (e.modo === 'estilo' && !e.foco) return focar(e.G.em(...pontoNaPlanta(ev))?.id ?? '');
      e.sel = null;
      return atualizar();
    }
  }
  if (g.tipo === 'peca' && g.debaixo && ev.type === 'pointerup') {
    e.sel = funda = g.debaixo;
    return atualizar();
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
