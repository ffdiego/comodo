import { editar } from '../estado/historico';
import { atualizar, cortes, e, planta } from '../estado/loja';
import { novoId } from '../modelo/texto';
import type { Corte, Ponto } from '../modelo/tipos';
import { retaDoCorte } from '../geometria';

/** Abre a vista de um corte no lugar do 3D. '' volta ao 3D. */
export function abrirCorte(id: string): void {
  e.corte = id;
  if (id && e.vista === '2d') e.vista = matchMedia('(max-width:820px)').matches ? '3d' : 'duplo';
}
const nomeLivre = (): string => {
  const usados = new Set(cortes().map((c) => c.nome));
  for (let k = 0; k < 26; k++) {
    const nome = `Corte ${String.fromCharCode(65 + k)}`;
    if (!usados.has(nome)) return nome;
  }
  return `Corte ${usados.size + 1}`;
};
export function criarCorte(a: Ponto, b: Ponto): void {
  // sempre da esquerda para a direita, ou de baixo para cima: o lado inicial fica previsível
  const [p, q] = a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]) ? [a, b] : [b, a];
  const c: Corte = { id: novoId('k'), nome: nomeLivre(), x1: p[0], y1: p[1], x2: q[0], y2: q[1], lado: 1 };
  const { n } = retaDoCorte(c);
  const fundo = (m: number) => e.G.em((p[0] + q[0]) / 2 + n[0] * m * 40, (p[1] + q[1]) / 2 + n[1] * m * 40);
  if (!fundo(1) && fundo(-1)) c.lado = -1; // colado na parede: olha para dentro do cômodo
  editar(
    () => {
      (planta().cortes ??= []).push(c);
      e.sel = c.id;
      e.ferramenta = null;
      abrirCorte(c.id);
    },
    '',
    'p',
  );
}
export const inverterCorte = (c: Corte): void => editar(() => (c.lado = c.lado === -1 ? 1 : -1), '', 'p');
export function excluirCorte(id: string): void {
  editar(
    () => {
      planta().cortes = cortes().filter((c) => c.id !== id);
      if (e.corte === id) e.corte = '';
      e.sel = null;
    },
    '',
    'p',
  );
}
export function escolherCorte(id: string): void {
  if (e.sel && cortes().some((c) => c.id === e.sel)) e.sel = null;
  abrirCorte(id);
  atualizar();
}
