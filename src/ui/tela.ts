import { moduloDe } from '../catalogo';
import { conferirEletrica, doComodo, tomadasDe } from '../eletrica';
import { comodoDaPeca, conferir } from '../geometria';
import { editavel } from '../acoes/pecas';
import { escolherCorte } from '../acoes/cortes';
import { pegarFerramenta } from '../acoes/ferramentas';
import { aplicarEstilo, editarCopia, estiloAtual, estilosDaCasa, focar } from '../acoes/decoracoes';
import { descartar, salvar } from '../estado/gravacao';
import { desfazer, esquecer, podeDesfazer, podeRefazer, refazer } from '../estado/historico';
import {
  acharCorte,
  acharItem,
  casa,
  cortes,
  atualizar,
  e,
  faixa,
  itens,
  limparFerramentas,
  planta,
  type Vista,
} from '../estado/loja';
import { esc } from '../modelo/texto';
import type { Aviso, Modulo } from '../modelo/tipos';
import { atualizarMenu } from './biblioteca';
import { $, alvo, confirmar, html } from './dom';
import { ligarSol, mostrarSol } from './sol';
import { recadoTrava } from './trava';
import { mostrarInspetor } from './inspetor';
import { abrirAnalises, abrirModulo } from './modulos';
import { mostrarPainel } from './paineis';
import { DICAS, MODULOS, ehAnalise, tomadasFaltando } from './rotulos';
import { cena, desenharVistas, enquadrar, girar, svg } from './vistas';

export const pequeno = matchMedia('(max-width:820px)');

export function conferirTudo(): void {
  const { G, modo } = e;
  const semLuz = (): Aviso[] =>
    G.comodos
      .filter(
        (c) => c.tipo !== 'varanda' && c.area > 1.5 && !doComodo(G, itens(), c).some((i) => moduloDe(i.t) === 'luz'),
      )
      .map((c) => ['', c.nome + ' está sem luminária (mostro uma luz provisória)']);
  const tomadas = (): Aviso[] =>
    G.comodos.flatMap((c): Aviso[] => {
      const falta = tomadasFaltando(tomadasDe(c, doComodo(G, itens(), c)).faltam);
      return falta ? [['', `${c.nome}: ${falta}`]] : [];
    });
  e.avisos =
    modo === 'eletrica'
      ? [...tomadas(), ...conferirEletrica(G, itens(), casa().circuitos)]
      : modo === 'luz'
        ? semLuz()
        : modo === 'moveis'
          ? conferir(G, itens(), faixa)
          : [];
}

const TUDO_CERTO: Partial<Record<Modulo, string>> = {
  moveis: 'Tudo cabe, sem bloquear portas',
  luz: 'Todos os cômodos têm luz',
  eletrica: 'Nenhuma pendência elétrica',
};
function avisos(): string {
  const { avisos: L, avisosAbertos } = e;
  const bom = TUDO_CERTO[e.modo];
  if (!bom) return '';
  const lista =
    avisosAbertos && L.length
      ? `<ul>${L.map((a) => `<li><button data-id="${esc(a[0])}">${esc(a[1])}</button></li>`).join('')}</ul>`
      : '';
  const texto = !L.length ? bom : L.length === 1 ? '1 aviso' : `${L.length} avisos`;
  return `${lista}<button class="${L.length ? 'tem' : ''}" id="abre" aria-expanded="${avisosAbertos}">${texto}</button>`;
}
const apertado = (id: string, v: boolean) => $(id).setAttribute('aria-pressed', String(v));
const escolha = (id: string, opcoes: [string, string][], atual: string) => {
  html($(id), opcoes.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join(''));
  $<HTMLSelectElement>(id).value = atual;
};

/** Redesenha tudo a partir do estado. */
export function tela(): void {
  conferirTudo();
  desenharVistas();
  const { vista, modo } = e;
  document.body.classList.toggle('ver', !e.edita);
  // barra do alto
  $('titulo').textContent = planta().nome || 'Planta';
  const estilo = estiloAtual();
  const opcoes = estilosDaCasa();
  escolha('estilo', estilo ? opcoes : [['', 'Misturada'], ...opcoes], estilo);
  $<HTMLButtonElement>('undo').disabled = !podeDesfazer();
  $<HTMLButtonElement>('redo').disabled = !podeRefazer();
  $('editar').hidden = !pequeno.matches;
  apertado('editar', e.edita);
  html(
    $('mods'),
    MODULOS.map(
      ([k, n, s]) =>
        `<button data-m="${k}" aria-pressed="${k === (ehAnalise(modo) ? 'analises' : modo)}"><svg viewBox="0 0 24 24">${s}</svg>${n}</button>`,
    ).join(''),
  );
  // barra das vistas
  $('vistas').className = { '2d': 'so2', '3d': 'so3', duplo: '' }[vista];
  for (const b of document.querySelectorAll<HTMLElement>('.seg button'))
    b.setAttribute('aria-pressed', String(b.dataset.v === vista));
  apertado('noite', e.noite);
  mostrarSol();
  apertado('muros', e.inteiras);
  apertado('pessoa', e.pessoa);
  $('pessoa').hidden = vista === '2d' || e.andando;
  apertado('medir', !!e.medida);
  apertado('andar', e.andando);
  $('andar').textContent = e.andando ? 'Sair do passeio' : 'Andar';
  $('andar').hidden = !cena || !e.G.comodos.length;
  $('mira').hidden = $('alavanca').hidden = !e.andando;
  $('girar').hidden = $('muros').hidden = vista === '2d' || e.andando || !!acharCorte(e.corte);
  $('medir').hidden = vista === '3d';
  escolha('foco', [['', 'Planta toda'], ...e.G.comodos.map((c): [string, string] => [c.id, c.nome])], e.foco);
  const corte = acharCorte(e.corte);
  escolha(
    'corte',
    [
      ['', cortes().length ? 'Sem corte' : 'Cortes'],
      ...cortes().map((c): [string, string] => [c.id, c.nome]),
      ...(e.edita ? [['+', 'Desenhar um corte…'] as [string, string]] : []),
    ],
    corte ? e.corte : '',
  );
  $('corte').hidden = !e.edita && !cortes().length;
  $('fechacorte').hidden = !corte;
  $('fechacorte').textContent = corte ? `${corte.nome}  ✕` : '';
  // vistas
  const travado = e.G.comodos.find((c) => c.id === e.trava);
  $('trava').hidden = !travado;
  html($('trava'), travado ? recadoTrava(travado.id) : '');
  svg.classList.toggle('mira', !!(e.ferramenta || e.medida) || (modo === 'pintura' && e.edita));
  $('iso').classList.toggle('mira', modo === 'pintura' && e.edita);
  $('dica').textContent = e.medida ? 'Clique em dois pontos para medir.' : e.ferramenta ? DICAS[e.ferramenta] : '';
  $('sem3d').hidden = !!cena;
  html($('avisos'), avisos());
  mostrarPainel();
  mostrarInspetor();
  atualizarMenu();
}

export function ligarTela(): void {
  const clique = (id: string, f: (ev: MouseEvent) => void) => $(id).addEventListener('click', f);
  clique('mods', (ev) => {
    const b = alvo(ev, 'button');
    if (!b) return;
    if (b.dataset.m === 'analises') return abrirAnalises();
    const m = b.dataset.m as Modulo;
    abrirModulo(m);
    if (m === 'planta' && pequeno.matches && e.vista === '3d') {
      e.vista = '2d';
      atualizar();
    }
  });
  clique('avisos', (ev) => {
    const b = alvo(ev, 'button');
    if (!b) return;
    if (b.id === 'abre') e.avisosAbertos = !e.avisosAbertos && e.avisos.length > 0;
    else if (b.dataset.id) {
      e.sel = b.dataset.id;
      const i = acharItem(e.sel);
      if (i && e.foco && comodoDaPeca(e.G, i)?.id !== e.foco) {
        e.foco = ''; // a peça está em um cômodo escondido
        enquadrar(false);
      }
      if (i && !editavel(i)) e.modo = moduloDe(i.t) as Modulo;
      if (pequeno.matches) e.avisosAbertos = false;
    }
    atualizar();
  });
  document.querySelector('.seg')!.addEventListener('click', (ev) => {
    const v = alvo(ev, 'button')?.dataset.v;
    if (!v) return;
    e.vista = v as Vista;
    atualizar();
  });
  clique('noite', () => {
    e.noite = !e.noite;
    if (e.noite) e.sol = false;
    atualizar();
  });
  ligarSol();
  clique('muros', () => {
    e.inteiras = !e.inteiras;
    atualizar();
  });
  clique('medir', () => {
    const medindo = !!e.medida;
    limparFerramentas();
    e.medida = medindo ? null : [];
    e.sel = null;
    atualizar();
  });
  clique('girar', girar);
  clique('salvar', () => void salvar());
  clique('descartar', () => {
    if (!confirmar($('descartar'), 'Perder as mudanças?')) return;
    esquecer();
    descartar();
    atualizar();
  });
  clique('undo', desfazer);
  clique('redo', refazer);
  clique('editar', () => {
    e.edita = !e.edita;
    if (!e.edita) {
      e.destravada = false;
      limparFerramentas();
    }
    atualizar();
  });
  $('foco').addEventListener('change', (ev) => {
    focar((ev.target as HTMLSelectElement).value);
  });
  $('corte').addEventListener('change', (ev) => {
    const v = (ev.target as HTMLSelectElement).value;
    if (v === '+') pegarFerramenta('corte');
    else escolherCorte(v);
  });
  clique('fechacorte', () => escolherCorte(''));
  $('estilo').addEventListener('change', (ev) => aplicarEstilo((ev.target as HTMLSelectElement).value));
  // o botão de criar uma cópia aparece em mais de um lugar
  document.addEventListener('click', (ev) => {
    const b = alvo(ev, '[data-copiar],[data-destrava]');
    if (b?.dataset.copiar) editarCopia(b.dataset.copiar);
    else if (b) {
      e.trava = null;
      atualizar();
    }
  });
  clique('pessoa', () => {
    e.pessoa = !e.pessoa;
    atualizar();
  });
  pequeno.addEventListener('change', () => {
    e.edita = !pequeno.matches;
    if (pequeno.matches) {
      e.destravada = false;
      limparFerramentas();
      if (e.vista === 'duplo') e.vista = '3d';
    }
    atualizar();
  });
  const tamanho = new ResizeObserver(() => desenharVistas(false));
  tamanho.observe($('vistas'));
  tamanho.observe(svg);
}
