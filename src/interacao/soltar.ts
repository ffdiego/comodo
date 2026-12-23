import { T } from '../catalogo';
import { colocar } from '../acoes/pecas';
import { e } from '../estado/loja';
import type { Ponto } from '../modelo/tipos';
import { cena, cv, naTela, svg } from '../ui/vistas';
import { pontoNaPlanta } from './ponteiro2d';

/** Arrastar uma peça do catálogo e soltar na planta ou no 3D. */
export function ligarSoltar(): void {
  const receber = (el: GlobalEventHandlers, onde: (ev: DragEvent) => Ponto | undefined) => {
    el.addEventListener('dragover', (ev) => {
      if (e.edita) ev.preventDefault();
    });
    el.addEventListener('drop', (ev) => {
      ev.preventDefault();
      const [t, proprio] = (ev.dataTransfer?.getData('text/plain') ?? '').split('|');
      const p = onde(ev);
      if (e.edita && t && Object.hasOwn(T, t) && p) colocar(t, proprio, ...p);
    });
  };
  receber(svg, pontoNaPlanta);
  receber(cv, (ev) => {
    const v = naTela();
    // no corte não dá para saber a profundidade: vai para o meio do primeiro cômodo da vista
    return v.corte ? v.G.comodos[0]?.centro : cena?.noPlano(ev, 0);
  });
}
