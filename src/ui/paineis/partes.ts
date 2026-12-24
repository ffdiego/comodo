import { T } from '../../catalogo';
import { esc, num } from '../../modelo/texto';
import type { MovelProprio } from '../../modelo/tipos';
import { e, livre } from '../../estado/loja';
import { miniatura } from '../miniaturas';
import { oferta } from '../trava';

/** Botão do catálogo. id = móvel criado pela pessoa. */
export const cartao = (t: string, o: Partial<MovelProprio> = {}, id = '') => {
  const q = { ...T[t]!, ...o };
  return `<button data-add="${esc(t)}" ${id ? `data-meu="${esc(id)}"` : ''} draggable="true">${miniatura(t, id ? { w: o.w, d: o.d, h: o.h, c: o.c } : {})}<span>${esc(q.n)}<small>${T[t]!.mod === 'eletrica' ? `a ${num(q.z)} cm do piso` : `${num(q.w)} × ${num(q.d)} × ${num(q.h)} cm`}</small></span></button>`;
};
export const grade = (f: (t: string) => boolean) =>
  `<div class="cat ed">${Object.keys(T)
    .filter(f)
    .map((k) => cartao(k))
    .join('')}</div>`;
export const titulo = (t: string, p = '') => `<h2>${t}</h2>${p ? `<p class="nota">${p}</p>` : ''}`;
export const soVer = '<p class="nota so-ver">Toque em Editar, no alto, para mudar.</p>';
/** Com um cômodo aberto e decoração pronta nele, oferece criar uma cópia para mudar. */
export const travaDoFoco = () => (e.foco && !livre(e.foco) ? oferta(e.foco) : '');
