import { TINTAS, corDaTinta, nomeDaTinta, tintaDaFace } from '../../catalogo';
import { e, versao } from '../../estado/loja';
import { faces } from '../../geometria';
import { esc } from '../../modelo/texto';
import { soVer, titulo } from './partes';

const PISOS = [
  ['p', 'Porcelanato claro'],
  ['c', 'Madeira clara'],
  ['n', 'Madeira escura'],
  ['q', 'Cimento queimado'],
];
/** Módulo Pintura: tintas das paredes e piso. É decoração, muda de versão para versão. */
export function painelPintura(): string {
  const { tinta, ambito, edita, pintado } = e;
  const { acab, piso } = versao();
  const F = faces(e.G);
  const usadas = (id: string) => [
    ...new Set(F.filter((f) => f.comodo === id).map((f) => tintaDaFace(acab, f.dono, f.comodo))),
  ];
  return (
    titulo('Pintura', edita ? 'Escolha a tinta e clique na parede, no 3D ou na planta.' : '') +
    (edita ? '' : soVer) +
    `<div class="ed"><div class="sw">${TINTAS.map(
      ([v, n]) =>
        `<button data-tinta="${v}" aria-label="${n}" title="${n}" aria-pressed="${v === tinta}" class="${v === 'k' ? 'cimento' : ''}" style="background-color:${corDaTinta(v)}"></button>`,
    ).join(
      '',
    )}<input type="color" id="tintahex" aria-label="Outra cor" title="Outra cor" value="${corDaTinta(tinta)}"></div>` +
    `<p class="nota">Na mão: <b>${nomeDaTinta(tinta)}</b></p>` +
    `<div class="bt" role="group" aria-label="O que pintar"><button data-ambito="parede" aria-pressed="${ambito === 'parede'}">Uma parede</button><button data-ambito="comodo" aria-pressed="${ambito === 'comodo'}">Cômodo todo</button></div>` +
    `<p class="nota" role="status">${pintado ? esc(pintado) : 'Cada lado da parede tem a sua cor.'}</p></div>` +
    `<h3>Cômodos</h3>${e.G.comodos
      .map((c) => {
        const cores = usadas(c.id)
          .map((v) => `<i title="${nomeDaTinta(v)}" style="background:${corDaTinta(v)}"></i>`)
          .join('');
        return `<div class="li"><span>${esc(c.nome)}</span><span class="tintas">${cores}<button class="ed" data-pinta="${esc(c.id)}" aria-label="Pintar ${esc(c.nome)}">Pintar</button></span></div>`;
      })
      .join('')}` +
    `<h3>Piso</h3><label>Quartos, sala e circulação<select id="piso" ${edita ? '' : 'disabled'}>${PISOS.map(
      ([k, n]) => `<option value="${k}" ${piso === k ? 'selected' : ''}>${n}</option>`,
    ).join('')}</select></label>`
  );
}
