import { ROBOS } from '../../catalogo';
import { FOLGA_ALTURA, type Limpeza } from '../../geometria';
import { atualizar, donoDe, e, itens, mexivel, planta } from '../../estado/loja';
import { editar } from '../../estado/historico';
import { baseDaCasa, limpeza, naCasa, roboDaBase } from '../../estado/robo';
import { dec, esc, novoId, num } from '../../modelo/texto';
import type { Item } from '../../modelo/tipos';
import { titulo } from './partes';

const minutos = ([a, b]: [number, number]) => `${Math.round(a)} a ${Math.round(b)} min`;
const lista = (L: string[]) => [...new Set(L)].map(esc).join(', ');

function pendencias(R: Limpeza, altura: number): string {
  const fora = R.comodos.filter((c) => c.livre > 0.3 && c.limpo < c.livre * 0.1).map((c) => c.nome);
  const parte = R.comodos.filter((c) => c.limpo >= c.livre * 0.1 && c.limpo < c.livre * 0.75).map((c) => c.nome);
  const p = (t: string) => `<p class="nota">${t}</p>`;
  return (
    (fora.length ? `<p class="mau">Não chega: ${lista(fora)}.</p>` : '') +
    (parte.length ? p(`Limpa só uma parte: ${lista(parte)}.`) : '') +
    (R.baixos.length
      ? p(
          `Não entra embaixo: ${lista(R.baixos.map((b) => `${b.nome} (vão de ${num(b.vao)} cm)`))}. Ele precisa de ${num(altura + FOLGA_ALTURA)} cm.`,
        )
      : '')
  );
}
/** Cômodo em que a base está, ou em que ela ficaria. */
const comodoDa = (i: Item) => (naCasa(i) ? donoDe(i) : (e.G.comodo(i.x, i.y)?.id ?? ''));

function lugar(i: Item): string {
  const c = comodoDa(i);
  const nome = esc(planta().comodos.find((q) => q.id === c)?.nome ?? 'fora dos cômodos');
  if (naCasa(i))
    return `<div class="li"><span>Base<small>${nome}</small></span>${e.edita ? '<button data-base="mudar">Mudar de lugar</button>' : ''}</div>`;
  return (
    `<div class="li"><span>Lugar sugerido para a base<small>${nome}, onde há mais espaço livre</small></span><span></span></div>` +
    (e.edita ? '<div class="bt"><button data-base="por">Pôr na decoração</button></div>' : '')
  );
}
/** Módulo Robô: quanto da casa ele limpa, em quanto tempo, e a comparação dos modelos. */
export function painelRobo(): string {
  const i = baseDaCasa();
  const nota = 'Quanto da casa um robô aspirador limpa, com os móveis como estão.';
  if (!i) return titulo('Robô aspirador', nota) + '<p class="mau">Não achei uma parede livre para a base dele.</p>';
  const robo = roboDaBase(i);
  const R = limpeza(i);
  const topo = R.sai
    ? `<div class="num"><div><b>${Math.round((R.minutos[0] + R.minutos[1]) / 2)}</b><span>minutos, em média</span></div><div><b>${dec(R.limpo, 1)}</b><span>m² limpos</span></div><div><b>${Math.round((R.limpo / (R.livre || 1)) * 100)}%</b><span>do piso livre</span></div></div>` +
      `<p class="nota legrobo"><i></i>limpa <i class="nao"></i>não alcança</p>${pendencias(R, robo.h)}`
    : `<p class="mau">Ele não consegue sair da base. Deixe pelo menos ${Math.ceil(robo.l + 6)} cm livres na frente dela.</p>`;
  const modelos = ROBOS.map((m) => {
    const q = limpeza(i, m);
    return `<button data-robo="${m.id}" aria-pressed="${m === robo}" ${naCasa(i) && !mexivel(i) ? 'disabled' : ''}><span>${esc(m.nome)}<small>${num(m.l)} cm de largura, ${num(m.h)} de altura; ${esc(m.nota)}</small></span><span>${q.sai ? `${dec(q.limpo, 1)} m²<small>${minutos(q.minutos)}</small>` : 'preso'}</span></button>`;
  }).join('');
  return (
    titulo('Robô aspirador', nota) +
    topo +
    `<h3>Modelos nesta casa</h3><div class="robos">${modelos}</div>` +
    lugar(i) +
    '<p class="nota">Conta com as portas internas abertas e o chão sem fios. Varanda e box ficam de fora. O tempo é uma estimativa, e o vão dos móveis é o do modelo 3D: confira na loja.</p>' +
    '<p class="nota">Os manuais pedem 1,5 m livre na frente da base e 50 cm de cada lado.</p>'
  );
}
export function cliqueRobo(b: HTMLElement): boolean {
  const { robo, base } = b.dataset;
  const i = robo || base ? baseDaCasa() : null;
  if (!i) return false;
  if (robo && naCasa(i)) editar(() => (i.rob = robo));
  else if (robo) {
    e.robo = robo;
    atualizar();
  } else if (base === 'por')
    editar(() => {
      itens().push({ ...i, id: novoId(), rob: roboDaBase(i).id });
    });
  else {
    Object.assign(e, { modo: 'moveis', sel: i.id });
    atualizar();
  }
  return true;
}
