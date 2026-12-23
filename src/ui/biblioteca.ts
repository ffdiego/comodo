import {
  abrirPlanta,
  adicionarPlanta,
  definirPadrao,
  duplicarVersao,
  excluirPlanta,
  excluirVersao,
  importarArquivo,
  importarTexto,
  novaDaPadrao,
  plantaVazia,
  podeExcluirPlanta,
  tirarPadrao,
} from '../acoes/versoes';
import { baixar } from '../armazenamento/baixar';
import { editar } from '../estado/historico';
import { atualizar, e, planta, versao, versoesEmOrdem } from '../estado/loja';
import { comDecoracaoPadrao, escreverPlanta, nomeDoArquivo, type Leitura } from '../modelo/arquivo';
import { esc } from '../modelo/texto';
import { $, alvo, confirmar, html, recado } from './dom';

const caixa = $('menucx');
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function conteudo(): string {
  const v = versao();
  const p = planta();
  const todas = versoesEmOrdem();
  const padrao = p.decoracaoPadrao;
  const plantas = Object.entries(e.dados.plantas)
    .map(([id, q]) => {
      const n = todas.filter(([, x]) => x.planta === id).length;
      const nota = `${contar(n, 'versão', 'versões')}${q.decoracaoPadrao ? ', com decoração padrão' : ''}`;
      return `<div class="li"><button class="n" data-planta="${esc(id)}" aria-current="${id === v.planta}">${esc(q.nome)}<small>${nota}</small></button><span>${id === v.planta ? 'Aberta' : ''}</span></div>`;
    })
    .join('');
  const exportar =
    '<h3>Exportar esta planta</h3><p class="nota">Gera um arquivo .planta.json com a casa. Serve de cópia de segurança e de modelo para outras plantas.</p>' +
    '<div class="bt"><button data-exp="base">Só a planta</button><button data-exp="tudo">Planta com esta decoração</button></div>';
  if (!e.edita)
    return `<h2>Plantas</h2><div class="lib">${plantas}</div>${exportar}<p class="nota">Toque em Editar para importar ou mudar.</p>`;
  return (
    `<h2>Versão aberta</h2><p class="nota">Cada versão é uma decoração em cima da mesma planta.</p>` +
    `<label>Nome<input id="vn" maxlength="60" value="${esc(v.nome)}"></label>` +
    `<div class="bt"><button id="vdup" class="forte">Duplicar</button><button id="vdel" class="risco" ${todas.length < 2 ? 'disabled' : ''}>Excluir versão</button></div>` +
    `<h3>Decoração padrão</h3><p class="nota">${
      padrao
        ? `Toda versão nova desta planta começa com “${esc(padrao.nome ?? 'Decoração padrão')}”: ${contar(padrao.itens.length, 'item', 'itens')}.`
        : 'Esta planta ainda não tem. Versões novas começam sem móveis.'
    }</p><div class="bt"><button id="dusar">Usar a versão aberta como padrão</button><button id="dnova">${padrao ? 'Nova versão a partir da padrão' : 'Nova versão sem móveis'}</button>${padrao ? '<button id="dtira" class="risco">Tirar a padrão</button>' : ''}</div>` +
    `<h3>Plantas</h3><div class="lib">${plantas}</div>` +
    `<div class="bt"><button id="pimporta" class="forte">Importar planta de um arquivo</button><button id="pnova">Desenhar uma nova</button>${podeExcluirPlanta() ? '<button id="pdel" class="risco">Excluir a planta aberta</button>' : ''}</div>` +
    `<p class="nota">Você também pode arrastar o arquivo para a tela.</p><p class="erro" id="perro" role="alert"></p>` +
    `<details id="dcola"><summary>Colar a planta em texto</summary><textarea id="pcola" rows="5" aria-label="Planta em JSON"></textarea><div class="bt"><button id="pcolar">Importar o texto</button></div></details>` +
    exportar
  );
}

export const menuAberto = (): boolean => !caixa.hidden;
export function abrirMenu(v: boolean): void {
  caixa.hidden = !v;
  $('menu').setAttribute('aria-expanded', String(v));
  if (v) html(caixa, conteudo());
}
/** Mantém o menu em dia, sem apagar o que a pessoa está escrevendo nele. */
export function atualizarMenu(): void {
  if (menuAberto() && !$<HTMLTextAreaElement>('pcola')?.value) html(caixa, conteudo());
}
function resultado(r: Leitura): void {
  if (r.ok) return abrirMenu(false);
  abrirMenu(true);
  const el = $('perro');
  if (!el) return;
  el.textContent = 'Não importei. ' + r.erros.slice(0, 4).join(' ');
  el.scrollIntoView({ block: 'nearest' });
}
const receber = async (f: File) => resultado(await importarArquivo(f));

async function exportar(b: HTMLElement, comDecoracao: boolean): Promise<void> {
  const { decoracaoPadrao: _, ...base } = planta();
  const p = comDecoracao ? comDecoracaoPadrao(base, versao(), versao().nome) : base;
  if (!(await baixar(nomeDoArquivo(p), escreverPlanta(p), 'application/json'))) recado(b, 'Não consegui baixar');
}
function desenharNova(): void {
  Object.assign(e, { modo: 'planta', destravada: true });
  if (e.vista === '3d') e.vista = '2d';
  adicionarPlanta(plantaVazia());
  e.ferramenta = 'parede';
  abrirMenu(false);
  atualizar();
}
const fecharE = (f: () => void) => () => {
  f();
  abrirMenu(false);
};
const BOTOES: Record<string, (b: HTMLButtonElement) => void> = {
  vdup: fecharE(duplicarVersao),
  vdel: (b) => {
    if (confirmar(b, 'Clique de novo para excluir')) fecharE(excluirVersao)();
  },
  dusar: definirPadrao,
  dnova: fecharE(novaDaPadrao),
  dtira: tirarPadrao,
  pimporta: () => $('arquivo').click(),
  pnova: desenharNova,
  pdel: (b) => {
    if (confirmar(b, 'Exclui também as versões dela. Clique de novo')) fecharE(excluirPlanta)();
  },
  pcolar: () => resultado(importarTexto($<HTMLTextAreaElement>('pcola').value)),
};

export function ligarBiblioteca(): void {
  $('menu').addEventListener('click', () => abrirMenu(!menuAberto()));
  document.addEventListener('pointerdown', (ev) => {
    if (menuAberto() && !alvo(ev, '#menucx,#menu')) abrirMenu(false);
  });
  caixa.addEventListener('click', (ev) => {
    const b = alvo(ev, 'button');
    if (!b) return;
    if (b.dataset.planta) fecharE(() => abrirPlanta(b.dataset.planta!))();
    else if (b.dataset.exp) void exportar(b, b.dataset.exp === 'tudo');
    else BOTOES[b.id]?.(b);
  });
  caixa.addEventListener('input', (ev) => {
    const t = ev.target as HTMLInputElement;
    if (t.id === 'vn' && t.value.trim()) editar(() => (versao().nome = t.value), 'vn');
  });
  const arquivo = $<HTMLInputElement>('arquivo');
  arquivo.addEventListener('change', () => {
    const f = arquivo.files?.[0];
    arquivo.value = ''; // permite escolher o mesmo arquivo de novo
    if (f) void receber(f);
  });

  // arquivo arrastado do computador para qualquer lugar da tela
  const traz = (ev: DragEvent) => e.edita && !!ev.dataTransfer?.types.includes('Files');
  addEventListener('dragover', (ev) => {
    if (!traz(ev)) return;
    ev.preventDefault();
    $('solte').hidden = false;
  });
  addEventListener('dragleave', (ev) => {
    if (!ev.relatedTarget) $('solte').hidden = true;
  });
  addEventListener('drop', (ev) => {
    $('solte').hidden = true;
    if (!traz(ev)) return;
    ev.preventDefault();
    const f = ev.dataTransfer!.files[0];
    if (f) void receber(f);
  });
}
