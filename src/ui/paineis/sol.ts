import { e, planta } from '../../estado/loja';
import { editar } from '../../estado/historico';
import { esc, hora } from '../../modelo/texto';
import { CIDADES } from '../../sol/cidades';
import { fachadas, solDoDia, type Fachada, type SolNaAbertura } from '../../sol/incidencia';
import { LADOS, azimuteDe, diaDoAno, ladoDo, lugarDa, norteDa } from '../../sol/posicao';

/** Abertura que a pessoa reconhece: a varanda, a porta de vidro ou a maior janela. */
function principal(): Fachada | undefined {
  const peso = { guarda: 3e3, vidro: 2e3 } as Record<string, number>;
  return fachadas(e.G)
    .filter((f) => f.v.fora)
    .sort((a, b) => (peso[b.v.ab.tipo] ?? 0) + b.v.L - (peso[a.v.ab.tipo] ?? 0) - a.v.L)[0];
}
const nomeDe = (f: Fachada) => (f.v.ab.tipo === 'guarda' ? f.comodo : f.v.ab.nome || f.comodo);

let feito: { G: unknown; chave: string; L: SolNaAbertura[] } | null = null;
function doDia(): SolNaAbertura[] {
  const p = planta();
  const chave = JSON.stringify([e.data, lugarDa(p), norteDa(p), p.vizinhos]);
  if (feito?.G !== e.G || feito.chave !== chave)
    feito = { G: e.G, chave, L: solDoDia(e.G, diaDoAno(e.data), lugarDa(p), norteDa(p)) };
  return feito.L;
}

/** Parte do módulo Iluminação: cidade, norte e quando bate sol em cada abertura. */
export function painelSol(): string {
  if (!e.sol) return '<p class="nota">Para ver a luz natural, aperte Sol, em cima da planta.</p>';
  const p = planta();
  const lugar = lugarDa(p);
  const f = principal();
  const fora = f ? '' : ' disabled';
  const trava = e.edita ? '' : ' disabled';
  const lado = f ? ladoDo(azimuteDe(f.fora, norteDa(p))) : '';
  const cidades = CIDADES.some((c) => c.nome === lugar.nome) ? CIDADES : [lugar, ...CIDADES];
  return (
    `<h3 id="ajustes">Sol</h3>` +
    (p.norte == null
      ? '<p class="nota alerta">Esta planta não diz onde fica o norte. Por enquanto, supus que ele é o alto do desenho. Escolha abaixo para que lado a casa olha.</p>'
      : '') +
    `<div class="f d2"><label>Cidade<select id="cidade"${trava}>${cidades
      .map((c) => `<option${c.nome === lugar.nome ? ' selected' : ''}>${esc(c.nome)}</option>`)
      .join('')}</select></label>` +
    `<label>${f ? esc(nomeDe(f)) + ' olha para' : 'Fachada'}<select id="olha"${trava || fora}>${
      p.norte == null ? '<option value="">Não sei</option>' : ''
    }${LADOS.map((l, k) => `<option value="${k * 45}"${p.norte != null && l === lado ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>` +
    `<div class="f d2"><label title="0 é o alto do desenho, 90 é a direita">Norte, em graus<input id="norte" type="number" min="0" max="359" value="${norteDa(p)}"${trava}></label></div>` +
    `<h3>Sol direto em ${esc(e.data.split('-').reverse().slice(0, 2).join('/'))}</h3>` +
    doDia()
      .map(
        (s) =>
          `<div class="li"><span class="n">${esc(s.v.ab.nome || s.comodo)}<small>${esc(s.comodo)}, olha para ${s.azimute === Math.round(s.azimute / 45) * 45 ? '' : 'perto de '}${ladoDo(s.azimute)}</small></span><span class="nota">${
            s.horas.map(([a, b]) => `${hora(a)} a ${hora(b)}`).join('<br>') || 'Não bate'
          }</span></div>`,
      )
      .join('') +
    '<p class="nota">Conta o próprio prédio, mas não as outras torres, árvores e nuvens.</p>'
  );
}
export function mudarSol(id: string, v: string): boolean {
  const gira = (n: number) => editar(() => (planta().norte = ((Math.round(n) % 360) + 360) % 360), '', 'p');
  if (id === 'cidade') {
    const c = CIDADES.find((q) => q.nome === v);
    if (c) editar(() => (planta().lugar = { ...c }), '', 'p');
  } else if (id === 'olha') {
    const f = principal();
    // gira o norte até a fachada olhar para o lado escolhido
    if (f && v) gira(azimuteDe(f.fora, 0) - +v);
  } else if (id === 'norte') {
    if (v.trim() && Number.isFinite(+v)) gira(+v);
  } else return false;
  return true;
}
