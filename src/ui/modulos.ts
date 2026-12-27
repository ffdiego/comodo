import { atualizar, e, limparFerramentas, type Vista } from '../estado/loja';
import type { Modulo } from '../modelo/tipos';
import { enquadrar } from './vistas';

/** vista em que a pessoa estava antes de o módulo Robô abrir a planta */
let antes: Vista | null = null;
export function abrirModulo(m: Modulo): void {
  if (m === 'robo' && e.modo !== 'robo') {
    // o caminho dele se vê na planta da casa toda
    antes = e.vista === '3d' ? '3d' : null;
    if (antes) e.vista = '2d';
    if (e.foco) {
      e.foco = '';
      enquadrar(false);
    }
  } else if (m !== 'robo' && e.modo === 'robo') {
    if (antes && e.vista === '2d') e.vista = antes;
    antes = null;
  }
  e.modo = m;
  e.sel = null;
  e.trava = null;
  limparFerramentas();
  atualizar();
}
