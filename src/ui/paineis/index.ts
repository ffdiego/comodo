import { T, moduloDe } from '../../catalogo';
import { sugerir } from '../../eletrica';
import { escolherCorte } from '../../acoes/cortes';
import { pegarFerramenta } from '../../acoes/ferramentas';
import { criar } from '../../acoes/criar';
import { colocar } from '../../acoes/pecas';
import { pintarComodo } from '../../acoes/pintura';
import { baixar } from '../../armazenamento/baixar';
import { marcar, anotar } from '../../estado/gravacao';
import { editar } from '../../estado/historico';
import {
  atualizar,
  e,
  itens,
  limparFerramentas,
  casa,
  livre,
  donoDe,
  planta,
  type Ferramenta,
  mexivel,
} from '../../estado/loja';
import { novoId } from '../../modelo/texto';
import type { Bloco, Construcao, Modulo, Piso } from '../../modelo/tipos';
import { $, alvo, copiar, esquecerHtml, html, htmlVivo, recado } from '../dom';
import { abrirModulo } from '../modulos';
import { ligarPrecos } from '../precos';
import { ANALISES, ehAnalise } from '../rotulos';
import { centro2d } from '../vistas';
import { cliqueEstilo, digitarEstilo, painelEstilo } from './estilo';
import { cliqueConforto, ligarConforto, mudarConforto, painelConforto } from './conforto';
import { ligarConta, mudarConta, painelConta } from './conta';
import { painelEletrica } from './eletrica';
import { painelLuz } from './luz';
import { painelMoveis } from './moveis';
import { aplicarCena } from './cenas';
import { painelPintura } from './pintura';
import { painelPlanta } from './planta';
import { cliqueRobo, painelRobo } from './robo';
import { mudarSol, painelSol } from './sol';
import { csv, linhas, painelResumo } from './resumo';

const PAINEIS: Record<Modulo, () => string> = {
  estilo: painelEstilo,
  planta: painelPlanta,
  pintura: painelPintura,
  moveis: painelMoveis,
  luz: painelLuz,
  eletrica: painelEletrica,
  sol: painelSol,
  conforto: painelConforto,
  conta: painelConta,
  robo: painelRobo,
  resumo: painelResumo,
};
const painel = $('painel');

/** Abas das análises, no alto do painel de cada uma. */
const abas = (): string =>
  ehAnalise(e.modo)
    ? `<div class="abas" role="group" aria-label="Análises">${ANALISES.map(([k, n]) => `<button id="aba-${k}" data-m="${k}" aria-pressed="${k === e.modo}">${n}</button>`).join('')}</div>`
    : '';

export function mostrarPainel(): void {
  const chave = e.modo + e.edita + (['estilo', 'conforto'].includes(e.modo) ? e.foco : '');
  if (painel.dataset.m !== chave) {
    $('lado').scrollTop = 0;
    painel.dataset.m = chave;
    esquecerHtml(painel);
  }
  (['estilo', 'resumo', 'conta'].includes(e.modo) ? htmlVivo : html)(painel, abas() + PAINEIS[e.modo]());
}

const INDIRETAS = ['lamp', 'stand', 'led', 'ledb', 'cord', 'arand'];
/** Acende ou apaga uma luminária, ou aplica uma cena: '1' tudo, '0' nada, 'a' só luz indireta. */
function acender(qual?: string, cena?: string): void {
  const f = () => {
    for (const i of itens()) {
      if (moduloDe(i.t) !== 'luz') continue;
      if (!qual || i.id === qual) delete i.br;
      if (!qual) i.off = cena === '0' || (cena === 'a' && !INDIRETAS.includes(i.t));
      else if (i.id === qual) i.off = !i.off;
    }
  };
  // em decoração pronta a luz só acende para testar, sem anotar
  if (e.edita && itens().every((i) => moduloDe(i.t) !== 'luz' || (qual && i.id !== qual) || livre(donoDe(i))))
    return editar(f);
  f(); // só vendo: testa a cena sem anotar
  atualizar();
}
function novoBloco(tipo: Bloco['tipo']): void {
  const [x, y] = centro2d();
  const id = novoId('b');
  editar(
    () => {
      const nome = tipo === 'sanca' ? 'Sanca' : 'Shaft';
      planta().blocos.push({ id, tipo, nome, x: Math.round(x), y: Math.round(y), l: 40, p: 40 });
      e.sel = id;
    },
    '',
    'p',
  );
}
function novoMovel(): void {
  const n = $<HTMLInputElement>('mn').value.trim();
  const [w, d, h] = ['mw', 'md', 'mh'].map((id) => +$<HTMLInputElement>(id).value) as [number, number, number];
  const base = $<HTMLSelectElement>('mb').value;
  if (!n) return $('mn').focus();
  if (!(w >= 2 && w <= 600 && d >= 2 && d <= 600 && h >= 1 && h <= 300)) return;
  const id = novoId('m');
  e.classe = $<HTMLSelectElement>('mc').value;
  e.busca = '';
  e.dados.catalogo[id] = { n, cl: e.classe, base, w, d, h, c: T[base]!.c };
  marcar('catalogo', id);
  anotar();
  atualizar();
}

/** Botões com id, por módulo. */
const BOTOES: Record<string, (b: HTMLButtonElement) => void> = {
  // planta
  trava: () => {
    e.destravada = !e.destravada;
    limparFerramentas();
    atualizar();
  },
  pcopia: (b) => void copiar(b, $<HTMLTextAreaElement>('pj').value),
  // móveis
  mok: novoMovel,
  // elétrica
  esug: (b) => {
    const s = sugerir(e.G, itens(), casa().circuitos, criar);
    if (!s.itens.length) return recado(b, 'Nada faltando');
    editar(() => {
      itens().push(...s.itens);
      casa().circuitos = s.circuitos;
      e.sel = null;
    });
  },
  elimpa: () =>
    editar(() => {
      const v = casa();
      v.itens = v.itens.filter((i) => i.st !== 'sugestao' || !mexivel(i));
      const usados = new Set(v.itens.map((i) => i.ci));
      v.circuitos = v.circuitos.filter((c) => usados.has(c.id) || /^c\d$/.test(c.id));
      e.sel = null;
    }),
  cnovo: () => editar(() => casa().circuitos.push({ id: novoId('c'), n: 'Novo circuito', v: 127 })),
  // resumo
  rcopia: (b) =>
    void copiar(
      b,
      linhas()
        .map((l) => l.join('\t'))
        .join('\n'),
    ),
  rcsv: async (b) => {
    if (!(await baixar('resumo-do-projeto.csv', csv(), 'text/csv'))) recado(b, 'Não baixou. Use Copiar tudo.');
  },
};

export function ligarPaineis(): void {
  ligarConforto(painel);
  ligarPrecos(painel);
  ligarConta(painel);
  painel.addEventListener('click', (ev) => {
    const b = alvo(ev, 'button');
    if (!b) return;
    const d = b.dataset;
    if (d.m) return abrirModulo(d.m as Modulo);
    if (cliqueRobo(b) || cliqueEstilo(b) || cliqueConforto(b)) return;
    if (d.add) {
      // com um cômodo aproximado a peça vai para o meio dele; senão, para o meio do que está na tela
      const [x, y] = e.foco || e.vista === '3d' ? [] : centro2d();
      colocar(d.add, d.meu, x, y);
    } else if (d.id || d.el) {
      e.sel = (d.id || d.el)!;
      atualizar();
    } else if (d.cl) {
      e.classe = d.cl;
      e.busca = '';
      atualizar();
    } else if (d.tinta != null) {
      e.tinta = d.tinta;
      atualizar();
    } else if (d.ambito) {
      e.ambito = d.ambito as typeof e.ambito;
      atualizar();
    } else if (d.pinta != null) pintarComodo(d.pinta);
    else if (d.f) {
      pegarFerramenta(d.f as Ferramenta);
    } else if (d.corte) escolherCorte(e.corte === d.corte ? '' : d.corte);
    else if (d.bloco) novoBloco(d.bloco as Bloco['tipo']);
    else if (d.cenade != null) aplicarCena(d.cenade, d.qual ?? '');
    else if (d.liga || d.cena) acender(d.liga, d.cena);
    else if (d.cx)
      editar(() => {
        casa().circuitos = casa().circuitos.filter((c) => c.id !== d.cx);
      });
    else BOTOES[b.id]?.(b);
  });
  painel.addEventListener('input', (ev) => {
    const t = ev.target as HTMLInputElement;
    if (digitarEstilo(t)) return;
    if (t.id !== 'busca') return;
    e.busca = t.value;
    atualizar();
  });
  painel.addEventListener('change', (ev) => {
    const t = ev.target as HTMLInputElement;
    const v = t.value;
    if (mudarSol(t.id, v)) return;
    const circuito = casa().circuitos.find((c) => c.id === (t.dataset.cn ?? t.dataset.cv));
    if (mudarConforto(t) || mudarConta(t)) return;
    const { poear } = t.dataset;
    if (poear) editar(() => (planta().comodos.find((c) => c.id === poear)!.ar = t.checked), '', 'p');
    else if (t.dataset.cons) {
      const { cons } = t.dataset;
      editar(
        () => {
          const k: Record<string, string> = { ...planta().construcao };
          if (v) k[cons] = v;
          else delete k[cons];
          planta().construcao = k as Construcao;
        },
        '',
        'p',
      );
    } else if (t.id === 'tintahex') {
      e.tinta = v;
      atualizar();
    } else if (t.dataset.piso) editar(() => (casa().piso[t.dataset.piso!] = v as Piso));
    else if (t.id === 'pd' && +v >= 200 && +v <= 600) editar(() => (planta().peDireito = +v), '', 'p');
    else if (t.id === 'pn' && v.trim()) editar(() => (planta().nome = v.trim()), '', 'p');
    else if (t.id === 'mb') {
      const q = T[v]!;
      $<HTMLInputElement>('mw').value = String(q.w);
      $<HTMLInputElement>('md').value = String(q.d);
      $<HTMLInputElement>('mh').value = String(q.h);
    } else if (circuito && t.dataset.cn && v.trim()) editar(() => (circuito.n = v.trim()));
    else if (circuito && t.dataset.cv) editar(() => (circuito.v = +v));
  });
  painel.addEventListener('dragstart', (ev) => {
    const b = alvo<HTMLElement>(ev, '[data-add]');
    if (b) ev.dataTransfer?.setData('text/plain', `${b.dataset.add}|${b.dataset.meu ?? ''}`);
  });
}
