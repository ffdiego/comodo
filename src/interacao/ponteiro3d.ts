import { editavel, encaixar, temAltura } from '../acoes/pecas';
import { focar } from '../acoes/decoracoes';
import { pintarClique } from '../acoes/pintura';
import { fotografar, guardar, mudou, type Foto } from '../estado/historico';
import { atualizar, e, faixa, limiteDeAltura, mexivel } from '../estado/loja';
import type { Item, Ponto, Ponto3 } from '../modelo/tipos';
import { conferirTudo } from '../ui/tela';
import { camera as isometrica, cameraCorte, cena, cv, desenharVistas, naTela, pararVoo } from '../ui/vistas';
import { Dedos, limitar, roda } from './dedos';

type Gesto =
  | { tipo: 'pinca'; abertura: number; span: number; meio: Ponto; ct: Ponto3 }
  /** gira a câmera, ou desliza com shift ou botão direito; id = peça embaixo do ponteiro */
  | {
      tipo: 'camera';
      x: number;
      y: number;
      az: number;
      el: number;
      ct: Ponto3;
      desliza: boolean;
      id: string | null;
      mexeu: boolean;
    }
  /** z = altura do plano em que a peça desliza; no corte, a altura dela no começo. subiu = mudou de altura */
  | {
      tipo: 'peca';
      x: number;
      y: number;
      peca: Item;
      z: number;
      dx: number;
      dy: number;
      foto: Foto;
      mexeu: boolean;
      subiu?: boolean;
    };

const dedos = new Dedos(cv);
let gesto: Gesto | null = null;
let quadro = 0;
export const arrastando3d = (): boolean => !!gesto;

const camera = () => (naTela().corte ? cameraCorte : isometrica);
const zoom = (v: number) => (camera().span = limitar(v, 120, 4000));
const deslizar = (de: Ponto3, dx: number, dy: number) =>
  camera().arrastar(de, dx, dy, cv.clientWidth, cv.clientHeight, e.G.caixa);

export function ligarPonteiro3d(): void {
  if (!cena) return;
  const c = cena;
  /** Grava o que foi arrastado. Devolve se havia algo. */
  const terminarEdicao = () => {
    const g = gesto;
    gesto = null;
    if (g?.tipo !== 'peca' || !g.mexeu) return false;
    mudou();
    return true;
  };

  cv.addEventListener('pointerdown', (ev) => {
    if (e.andando) return; // quem cuida é andar.ts
    cv.focus({ preventScroll: true });
    pararVoo();
    c.rapido = false;
    dedos.encostou(ev);
    if (dedos.quantos === 2) {
      terminarEdicao();
      gesto = { tipo: 'pinca', ...dedos.pinca(), span: camera().span, ct: [...camera().ct] };
      return;
    }
    const naPlanta = e.modo === 'planta';
    const i = c.escolher(ev, naPlanta ? naTela().G.P.fixos : naTela().itens.filter(editavel));
    const corte = naTela().corte;
    const desliza = !!corte || ev.shiftKey || ev.button > 0;
    const { clientX: x, clientY: y } = ev;
    // só arrasta a peça já selecionada; as outras deixam girar a câmera
    if (i && i.id === e.sel && mexivel(i as Item) && !naPlanta && !ev.shiftKey && ev.button === 0) {
      if (corte) {
        const [z] = faixa(i);
        gesto = { tipo: 'peca', x, y, peca: i as Item, z, dx: i.x, dy: i.y, foto: fotografar(), mexeu: false };
        return;
      }
      const z = c.caixa(i)[2];
      const p = c.noPlano(ev, z);
      gesto = { tipo: 'peca', x, y, peca: i, z, dx: p[0] - i.x, dy: p[1] - i.y, foto: fotografar(), mexeu: false };
    } else {
      const { az, el, ct } = camera();
      gesto = { tipo: 'camera', x, y, az, el, ct: [...ct], desliza, id: i?.id ?? null, mexeu: false };
    }
  });

  cv.addEventListener('pointermove', (ev) => {
    if (!dedos.moveu(ev) || !gesto) return;
    const g = gesto;
    if (g.tipo === 'pinca') {
      if (dedos.quantos !== 2) return;
      const { abertura, meio } = dedos.pinca();
      zoom((g.span * g.abertura) / abertura);
      deslizar(g.ct, meio[0] - g.meio[0], meio[1] - g.meio[1]);
      c.rapido = true;
      return c.pedir(false);
    }
    const dx = ev.clientX - g.x;
    const dy = ev.clientY - g.y;
    if (!g.mexeu) {
      if (Math.hypot(dx, dy) < 5) return;
      g.mexeu = true;
      if (g.tipo === 'peca') guardar(g.foto);
    }
    c.rapido = true;
    if (g.tipo === 'peca') {
      const corte = naTela().corte;
      if (corte) {
        // de lado, anda ao longo do corte; para cima e para baixo, muda a altura
        const s = cameraCorte.escala(cv.clientWidth, cv.clientHeight);
        const { d } = corte.reta;
        g.peca.x = Math.round(g.dx + (d[0] * dx) / s);
        g.peca.y = Math.round(g.dy + (d[1] * dx) / s);
        g.subiu ||= Math.abs(dy) > 12;
        if (g.subiu && temAltura(g.peca)) g.peca.z = Math.round(limitar(g.z - dy / s, 0, limiteDeAltura(g.peca)));
      } else {
        const p = c.noPlano(ev, g.z);
        g.peca.x = Math.round(p[0] - g.dx);
        g.peca.y = Math.round(p[1] - g.dy);
      }
      encaixar(g.peca);
      quadro ||= requestAnimationFrame(() => {
        quadro = 0;
        conferirTudo();
        desenharVistas();
      });
      return;
    }
    if (g.desliza) deslizar(g.ct, dx, dy);
    else {
      isometrica.az = g.az - dx * 0.35;
      isometrica.el = limitar(g.el + dy * 0.25, 12, 88);
    }
    c.pedir(false);
  });

  const soltar = (ev: PointerEvent) => {
    if (!dedos.soltou(ev)) return;
    c.rapido = false;
    const g = gesto;
    if (!g || terminarEdicao()) return;
    if (g.tipo !== 'pinca' && !g.mexeu && ev.type === 'pointerup') {
      if (e.modo === 'pintura') {
        const face = c.escolherFace(ev);
        // sem parede embaixo, vale o chão; no corte, que olha de lado, não há chão para clicar
        const chao = face || naTela().corte ? undefined : e.G.em(...c.noPlano(ev, 0))?.id;
        c.pedir(false);
        return pintarClique(face, chao);
      }
      if (e.modo === 'estilo' && !e.foco && !naTela().corte) return focar(e.G.em(...c.noPlano(ev, 0))?.id ?? '');
      // clicar de novo na peça selecionada tira a seleção
      e.sel = g.tipo === 'camera' && g.id !== e.sel ? g.id : null;
      return atualizar();
    }
    c.pedir(false);
  };
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', soltar);
  cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
  cv.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      if (e.andando) return;
      pararVoo();
      zoom(camera().span * roda(ev));
      c.pedir(false);
    },
    { passive: false },
  );
}
