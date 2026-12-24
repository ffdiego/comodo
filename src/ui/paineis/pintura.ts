import { TINTAS, corDaTinta, nomeDaTinta, tintaDaFace } from '../../catalogo';
import { casa, e } from '../../estado/loja';
import { faces } from '../../geometria';
import { esc } from '../../modelo/texto';
import { soVer, titulo, travaDoFoco } from './partes';

const PISOS = [
  ['p', 'Porcelanato claro'],
  ['c', 'Madeira clara'],
  ['n', 'Madeira escura'],
  ['q', 'Cimento queimado'],
];
/** Módulo Pintura: tintas das paredes e piso. É decoração, muda de cômodo para cômodo. */
export function painelPintura(): string {
  const { tinta, ambito, edita, pintado } = e;
  const { acab, piso } = casa();
  const F = faces(e.G);
  const usadas = (id: string) => [
    ...new Set(F.filter((f) => f.comodo === id).map((f) => tintaDaFace(acab, f.dono, f.comodo))),
  ];
  return (
    titulo('Pintura', edita ? 'Escolha a tinta e clique na parede, no 3D ou na planta.' : '') +
    (edita ? travaDoFoco() : soVer) +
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
    `<h3>Piso</h3>${e.G.comodos
      .filter((c) => !['banheiro', 'cozinha', 'varanda', 'servico'].includes(c.tipo))
      .map(
        (c) =>
          `<label>${esc(c.nome)}<select data-piso="${esc(c.id)}" ${edita ? '' : 'disabled'}>${PISOS.map(
            ([k, n]) => `<option value="${k}" ${piso[c.id] === k ? 'selected' : ''}>${n}</option>`,
          ).join('')}</select></label>`,
      )
      .join('')}`
  );
}
