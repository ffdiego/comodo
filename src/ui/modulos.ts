import { atualizar, e, limparFerramentas, type Vista } from '../estado/loja';
import type { Modulo } from '../modelo/tipos';
import { ehAnalise } from './rotulos';
import { enquadrar } from './vistas';

/** vista em que a pessoa estava antes de o módulo Robô abrir a planta */
let antes: Vista | null = null;
/** a luz de antes de a aba Sol acender o sol: true para noite */
let noiteAntes: boolean | null = null;
/** aba em que a pessoa estava, para o botão Análises voltar a ela */
let analise: Modulo = 'sol';
export const abrirAnalises = (): void => abrirModulo(analise);
export function abrirModulo(m: Modulo): void {
  if (ehAnalise(m)) analise = m;
  if (m === 'sol' && !e.sol) {
    noiteAntes = e.noite;
    e.sol = true;
    e.noite = false;
  } else if (m !== 'sol' && e.modo === 'sol') {
    if (noiteAntes != null && e.sol) {
      e.sol = false;
      e.noite = noiteAntes;
    }
    noiteAntes = null;
  }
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
