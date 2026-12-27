import { T, brilhoMedio, lmBase, moduloDe } from '../../catalogo';
import { e, itens } from '../../estado/loja';
import { esc } from '../../modelo/texto';
import type { Item } from '../../modelo/tipos';
import { cenasDo } from './cenas';
import { painelSol } from './sol';
import { grade, soVer, titulo, travaDoFoco } from './partes';

/** Módulo Iluminação: cenas, luminárias por cômodo e catálogo. */
export function painelLuz(): string {
  const L = itens().filter((i) => moduloDe(i.t) === 'luz'),
    liga = (i: Item) =>
      `<div class="li"><button class="n" data-id="${esc(i.id)}">${esc(i.n)}<small>${i.lm || lmBase(i.t)} lm, ${i.k || 2700} K</small></button><span><button data-liga="${esc(i.id)}" aria-pressed="${!i.off}" aria-label="${i.off ? 'Acender' : 'Apagar'} ${esc(i.n)}">${i.off ? 'Apagada' : 'Acesa'}</button></span></div>`;
  return (
    titulo('Iluminação', 'Ligue e desligue para testar cenas. A sombra respeita paredes e móveis.') +
    painelSol() +
    `<h3>Cenas</h3>` +
    (e.edita ? travaDoFoco() : soVer) +
    `<div class="bt"><button data-cena="1">Acender tudo</button><button data-cena="0">Apagar tudo</button><button data-cena="a">Só luz indireta</button></div>` +
    e.G.comodos
      .map((c) => {
        const M2 = L.filter((i) => e.G.comodo(i.x, i.y)?.id === c.id),
          lm = M2.filter((i) => !i.off).reduce((s, i) => s + (i.lm || lmBase(i.t)) * brilhoMedio(i), 0);
        return `<h3>${esc(c.nome)}</h3>${cenasDo(c.id)}${M2.map(liga).join('')}<p class="nota">${M2.length ? `${Math.round(lm / c.area)} lm por m² com o que está aceso` : 'Sem luminária'}</p>`;
      })
      .join('') +
    `<p class="nota">Regra prática: perto de 100 lm/m² fica aconchegante, 200 a 300 serve para cozinhar e trabalhar. É uma soma simples, não mede a claridade real.</p>` +
    (e.edita
      ? ['Trilhos e teto', 'Parede e fitas', 'Piso e mesa']
          .map((c) => `<h3>${c}</h3>${grade((k) => T[k]!.mod === 'luz' && T[k]!.cl === c)}`)
          .join('')
      : '')
  );
}
