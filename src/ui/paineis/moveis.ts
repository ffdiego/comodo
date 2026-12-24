import { CLASSES, T, moduloDe } from '../../catalogo';
import { e, itens } from '../../estado/loja';
import { esc, num, semAcento } from '../../modelo/texto';
import { cartao, soVer, titulo, travaDoFoco } from './partes';

const casa = (q: { n: string; cl: string }) => semAcento(q.n + ' ' + q.cl).includes(semAcento(e.busca));
/** Módulo Móveis: catálogo por classe, móveis próprios e lista do projeto. */
export function painelMoveis(): string {
  const { busca, classe } = e;
  const meus = Object.entries(e.dados.catalogo).filter(([, m]) => T[m.base] && (busca ? casa(m) : m.cl === classe));
  const na = itens().filter((i) => moduloDe(i.t) === 'moveis');
  return (
    titulo('Móveis', e.edita ? 'Clique para colocar, ou arraste para a planta.' : '') +
    (e.edita ? travaDoFoco() : soVer) +
    `<div class="ed"><input id="busca" type="search" placeholder="Buscar no catálogo" aria-label="Buscar no catálogo" value="${esc(busca)}"><div class="chips">${CLASSES.map((c) => `<button data-cl="${c}" aria-pressed="${!busca && c === classe}">${c}</button>`).join('')}</div><div class="cat">${meus.map(([id, m]) => cartao(m.base, m, id)).join('')}${Object.keys(
      T,
    )
      .filter((k) => T[k]!.mod === 'moveis' && (busca ? casa(T[k]) : T[k]!.cl === classe))
      .map((k) => cartao(k))
      .join('')}</div>` +
    `<details id="dn"><summary>Criar um móvel meu</summary><p class="nota">Use as medidas da loja. O modelo 3D se ajusta ao tamanho.</p><label>Nome<input id="mn" maxlength="40" placeholder="Ex.: Sofá retrátil da loja"></label><div class="f d2"><label>Classe<select id="mc">${CLASSES.map((c) => `<option ${c === classe ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label>Parecido com<select id="mb">${CLASSES.map(
      (c) =>
        `<optgroup label="${c}">${Object.keys(T)
          .filter((k) => T[k]!.mod === 'moveis' && T[k]!.cl === c)
          .map((k) => `<option value="${k}">${T[k]!.n}</option>`)
          .join('')}</optgroup>`,
    ).join(
      '',
    )}</select></label></div><div class="f"><label>Largura<input id="mw" type="number" min="2" max="600" value="180"></label><label>Profund.<input id="md" type="number" min="2" max="600" value="90"></label><label>Altura<input id="mh" type="number" min="1" max="300" value="78"></label></div><button id="mok" class="forte">Guardar no catálogo</button></details></div>` +
    `<h3>No projeto (${na.length})</h3>${
      e.G.comodos
        .map((c) => {
          const L = na.filter((i) => e.G.comodo(i.x, i.y)?.id === c.id);
          return L.length
            ? `<p class="nota" style="margin:12px 0 0">${esc(c.nome)}</p>` +
                L.map(
                  (i) =>
                    `<div class="li"><button class="n" data-id="${esc(i.id)}">${esc(i.n)}</button><span class="nota">${num(i.w)} × ${num(i.d)}</span></div>`,
                ).join('')
            : '';
        })
        .join('') || '<p class="nota">Nenhum móvel ainda.</p>'
    }`
  );
}
