import { remover } from '../acoes/pecas';
import { salvar } from '../estado/gravacao';
import { desfazer, editar, refazer } from '../estado/historico';
import { acharItem, atualizar, e, limparFerramentas } from '../estado/loja';
import { abrirMenu, menuAberto } from '../ui/biblioteca';
import { pararAndar } from './andar';
import { cv, svg } from '../ui/vistas';

const SETAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
/** Esc fecha o que estiver por cima, uma coisa por vez. */
function sair(): void {
  if (menuAberto()) return abrirMenu(false);
  if (e.andando) return pararAndar();
  if (e.ferramenta || e.medida) limparFerramentas();
  else if (e.sel) e.sel = null;
  else return;
  atualizar();
}
export function ligarTeclado(): void {
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') return sair();
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      return void salvar();
    }
    const alvo = ev.target as HTMLElement;
    if (/INPUT|SELECT|TEXTAREA/.test(alvo.tagName) || !e.edita) return;
    const tecla = ev.key.toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && tecla === 'z') {
      ev.preventDefault();
      return ev.shiftKey ? refazer() : desfazer();
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (e.andando && (SETAS[ev.key] || 'wasd'.includes(tecla))) return; // são os passos
    const i = acharItem(e.sel);
    const seta = SETAS[ev.key];
    if (seta && i && [svg, cv, document.body].includes(alvo as never)) {
      ev.preventDefault();
      const passo = ev.shiftKey ? 10 : 1;
      editar(() => {
        i.x += seta[0] * passo;
        i.y += seta[1] * passo;
      }, 'mv' + i.id);
    } else if ((tecla === 'delete' || tecla === 'backspace') && e.sel) {
      ev.preventDefault();
      remover();
    } else if (tecla === 'r' && i) editar(() => (i.r = (i.r + 90) % 360));
  });
}
