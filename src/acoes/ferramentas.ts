import { atualizar, e, limparFerramentas, type Ferramenta } from '../estado/loja';

/** Pega uma ferramenta de desenho, ou larga a que já estava na mão. */
export function pegarFerramenta(f: Ferramenta): void {
  const nova = e.ferramenta === f ? null : f;
  limparFerramentas();
  e.ferramenta = nova;
  e.sel = null;
  if (nova && e.vista === '3d') e.vista = '2d'; // desenha-se na planta
  atualizar();
}
