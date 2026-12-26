import { ROBOS, roboDe } from '../catalogo';
import { FOLGA_ALTURA, type Limpeza } from '../geometria';
import { e, mexivel } from '../estado/loja';
import { limpeza } from '../estado/robo';
import { dec, esc, num } from '../modelo/texto';
import type { Item } from '../modelo/tipos';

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
/** Quanto da casa o robô limpa, em quanto tempo, e a comparação dos modelos. */
export function fichaRobo(i: Item): string {
  const robo = roboDe(i.rob);
  const R = limpeza(i);
  const topo = R.sai
    ? `<div class="num"><div><b>${Math.round((R.minutos[0] + R.minutos[1]) / 2)}</b><span>minutos, em média</span></div><div><b>${dec(R.limpo, 1)}</b><span>m² limpos</span></div><div><b>${Math.round((R.limpo / (R.livre || 1)) * 100)}%</b><span>do piso livre</span></div></div>${pendencias(R, robo.h)}`
    : `<p class="mau">Ele não consegue sair da base. Deixe pelo menos ${Math.ceil(robo.l + 6)} cm livres na frente dela.</p>`;
  const modelos = ROBOS.map((m) => {
    const q = limpeza(i, m);
    return `<button data-robo="${m.id}" aria-pressed="${m === robo}" ${mexivel(i) ? '' : 'disabled'}><span>${esc(m.nome)}<small>${num(m.l)} cm de largura, ${num(m.h)} de altura; ${esc(m.nota)}</small></span><span>${q.sai ? `${dec(q.limpo, 1)} m²<small>${minutos(q.minutos)}</small>` : 'preso'}</span></button>`;
  }).join('');
  return (
    topo +
    (e.vista === '3d' ? '<div class="bt"><button data-a="rplanta">Ver o caminho na planta</button></div>' : '') +
    `<h3>Modelos nesta casa</h3><div class="robos">${modelos}</div>` +
    '<p class="nota">Conta com as portas internas abertas e o chão sem fios. Varanda, box e o que passa da porta de vidro ficam de fora. O tempo é uma estimativa, e o vão dos móveis é o do modelo 3D: confira na loja.</p>' +
    '<p class="nota">Deixe 1,5 m livre na frente da base e 50 cm de cada lado, como pede o manual da Xiaomi.</p>'
  );
}
