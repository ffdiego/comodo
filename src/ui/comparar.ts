import { aplicar } from '../acoes/decoracoes';
import { total } from '../acoes/precos';
import { moduloDe } from '../catalogo';
import { tomadasDe } from '../eletrica';
import { aoMudar, colecao, decoracaoDo, e, estiloDo, minhasDo, prontasDo } from '../estado/loja';
import { circular, isolar, type Circulacao, type ComodoG, type Geometria } from '../geometria';
import { nomeDe } from '../modelo/comodos';
import { dec, esc, num, reais } from '../modelo/texto';
import type { DecoracaoComodo, Item, Pronta } from '../modelo/tipos';
import { desenhar } from '../planta2d/desenhar';
import { $, alvo, htmlVivo } from './dom';
import { miniaturaComodo } from './miniaturas';
import { tomadasFaltando } from './rotulos';

/** Diferença de passagem menor que isto não quer dizer nada, em cm. */
const FOLGA_DA_CONTA = 3;

type Decoracao = DecoracaoComodo & Partial<Pronta>;
type Dupla<X> = [X, X];
/** O que está sendo comparado. Só desta tela: nada muda na casa até escolher um. */
let aberto: { comodo: string; ids: Dupla<string>; vista: '3d' | '2d' } | null = null;
const caixa = $<HTMLDialogElement>('comparar');

// ---------- as opções do cômodo ----------
/** Tudo o que dá para pôr no cômodo, em grupos. Os layouts do estilo em uso vêm primeiro. */
function grupos(comodo: string): [string, [string, Decoracao][]][] {
  const estilo = estiloDo(comodo);
  const { estilos } = colecao();
  const prontas = prontasDo(comodo);
  const layouts = prontas.filter((p) => p.estilo === estilo);
  const varios = layouts.length > 1;
  const resto = prontas.filter((p) => !varios || p.estilo !== estilo);
  const daCasa = (p: Pronta) => p.estilo in estilos && p.itens.length > 0;
  const L: [string, [string, Decoracao][]][] = [
    [varios ? `Layouts: ${layouts[0]!.nome}` : '', varios ? layouts.map((p) => [p.id, p]) : []],
    ['Suas', minhasDo(comodo)],
    ['Estilos', resto.filter(daCasa).map((p) => [p.id, p])],
    ['Arrumações deste cômodo', resto.filter((p) => !daCasa(p)).map((p) => [p.id, p])],
  ];
  return L.filter(([, q]) => q.length);
}
const opcoes = (comodo: string) => grupos(comodo).flatMap(([, L]) => L);
export const botaoComparar = (comodo: string): string =>
  opcoes(comodo).length > 1 ? `<button data-comparar="${esc(comodo)}">Comparar</button>` : '';

// ---------- as contas ----------
/** Decoração e planta são trocadas quando mudam, então a referência serve de chave. */
const guardadas = new WeakMap<Geometria, WeakMap<object, Circulacao>>();
function circulacao(c: ComodoG, d: Decoracao): Circulacao {
  let porDecoracao = guardadas.get(e.G);
  if (!porDecoracao) guardadas.set(e.G, (porDecoracao = new WeakMap()));
  let r = porDecoracao.get(d);
  if (!r) porDecoracao.set(d, (r = circular(e.G, c, d.itens)));
  return r;
}
interface Contas {
  preco: number;
  passa: Circulacao['passagem'];
  livre: number;
  tomadas: ReturnType<typeof tomadasDe>;
}
const contas = (c: ComodoG, d: Decoracao): Contas => {
  const { passagem, livre } = circulacao(c, d);
  return { preco: total(d.itens), passa: passagem, livre: Math.round(livre * 10) / 10, tomadas: tomadasDe(c, d.itens) };
};
/** Móveis que um tem e o outro não, ou tem em menor número. Medida diferente conta como outro, e aparece. */
function soNele(aqui: Item[], la: Item[]): string[] {
  const moveis = (L: Item[]) => L.filter((i) => moduloDe(i.t) === 'moveis');
  const chave = (i: Item) => `${i.n}|${Math.round(i.w)}|${Math.round(i.d)}`;
  const sobra = new Map<string, number>();
  for (const i of moveis(la)) sobra.set(chave(i), (sobra.get(chave(i)) ?? 0) + 1);
  const iguais = new Set(sobra.keys());
  const nomes = new Set(moveis(la).map((i) => i.n));
  const r = new Map<string, [number, boolean]>();
  for (const i of moveis(aqui)) {
    const n = sobra.get(chave(i)) ?? 0;
    if (n) {
      sobra.set(chave(i), n - 1);
      continue;
    }
    const repete = iguais.has(chave(i));
    const nome = nomes.has(i.n) && !repete ? `${i.n} de ${num(i.w)} × ${num(i.d)} cm` : i.n;
    r.set(nome, [(r.get(nome)?.[0] ?? 0) + 1, repete]);
  }
  return [...r].map(([nome, [n, repete]]) => (repete ? `${nome} (mais ${n})` : n > 1 ? `${n}× ${nome}` : nome));
}

// ---------- a tela ----------
/** A planta do cômodo como imagem, com o lugar mais apertado marcado. */
function planta2d(c: ComodoG, d: Decoracao, passa: Contas['passa']): string {
  const [x0, y0, x1, y1] = c.caixa;
  // a mesma proporção da foto em 3D
  const l = Math.max(x1 - x0 + 40, ((y1 - y0 + 40) * 24) / 17);
  const a = (l * 17) / 24;
  const k = l / 480;
  const s = desenhar(
    {
      G: isolar(e.G, [], c.id).G,
      itens: d.itens,
      sel: null,
      modo: 'estilo',
      noite: false,
      piso: { [c.id]: d.piso },
      acab: d.acab,
      semNomes: true,
      medida: passa && !passa.fechado ? passa.linha : null,
    },
    k,
  );
  const janela = [(x0 + x1 - l) / 2, (y0 + y1 - a) / 2, l, a].map((v) => +v.toFixed(1)).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${janela}" width="960" height="680">${s}</svg>`;
  return `<img src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="">`;
}
const minuscula = (s: string) => (/^.[^A-ZÀ-Ý]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);
/** "cama de casal e parede" */
const aperta = ([a, b]: Dupla<string>): string => {
  const L = [a, b].filter(Boolean).map(minuscula);
  return L.length ? [...L, ...(L.length < 2 ? ['parede'] : [])].join(' e ') : 'uma parede e outra';
};

function coluna(c: ComodoG, lado: 0 | 1, D: Dupla<Decoracao>, C: Dupla<Contas>): string {
  const { ids, vista } = aberto!;
  const [d, q, o] = [D[lado], C[lado], C[lado ? 0 : 1]];
  const emUso = decoracaoDo(c.id).id === ids[lado];
  const linha = (nome: string, valor: string, melhor = '', nota = '', ruim = false) =>
    `<div><dt>${nome}</dt><dd><b>${valor}</b>${melhor && `<em>${melhor}</em>`}${nota && `<small${ruim ? ' class="ruim"' : ''}>${esc(nota)}</small>`}</dd></div>`;
  const menos = Math.round(o.preco) - Math.round(q.preco);
  const [cm, cmDeLa] = [q, o].map((v) => (v.passa ? Math.round(v.passa.cm) : null)) as Dupla<number | null>;
  const { tem, precisa, faltam } = q.tomadas;
  const so = soNele(d.itens, D[lado ? 0 : 1].itens);
  const par = d.com ? colecao().prontas.find((p) => p.id === d.com) : undefined;
  const nomePar = par && e.G.comodos.find((p) => p.id === par.comodo)?.nome;
  const lista = grupos(c.id)
    .map(
      ([nome, L]) =>
        `<optgroup label="${esc(nome)}">${L.map(([id, p]) => `<option value="${esc(id)}"${id === ids[lado] ? ' selected' : ''}>${esc(nome.startsWith('Layouts') ? (p.layout ?? 'Original') : nomeDe(p))}</option>`).join('')}</optgroup>`,
    )
    .join('');
  return (
    `<section aria-label="${lado ? 'Segunda' : 'Primeira'} opção"><select id="cmp${lado}" data-lado="${lado}" aria-label="${lado ? 'Segunda' : 'Primeira'} opção">${lista}</select>` +
    `<div class="foto">${vista === '3d' ? miniaturaComodo(c.id, d, 2) : planta2d(c, d, q.passa)}</div>` +
    `<dl>` +
    linha('Preço', reais(q.preco), menos > 0 ? `${reais(menos)} a menos` : '') +
    (cm == null
      ? linha('Passagem mais estreita', '—')
      : q.passa!.fechado
        ? linha('Passagem mais estreita', 'Fechada', '', `não dá para chegar a: ${q.passa!.fechado}`, true)
        : linha(
            'Passagem mais estreita',
            `${cm} cm`,
            cmDeLa != null && cm - cmDeLa >= FOLGA_DA_CONTA ? `${cm - cmDeLa} cm a mais` : '',
            `entre ${aperta(q.passa!.entre)}`,
          )) +
    linha(
      'Piso livre',
      `${dec(q.livre, 1)} m²`,
      q.livre > o.livre ? `${dec(q.livre - o.livre, 1)} m² a mais` : '',
    ) +
    linha(
      'Tomadas',
      tem == null ? `usa ${precisa}` : `usa ${precisa} de ${tem}`,
      '',
      faltam ? tomadasFaltando(faltam) : tem != null && tem === precisa ? 'sem folga' : '',
      !!faltam,
    ) +
    `<div><dt>Só neste</dt><dd class="so">${so.length ? esc(so.join(', ')) : 'Nada'}</dd></div></dl>` +
    (par ? `<p class="nota">Conta com “${esc(nomeDe(par))}” em ${esc(nomePar)}, que não entra neste preço.</p>` : '') +
    `<button class="forte" data-usar="${esc(ids[lado])}"${emUso ? ' disabled' : ''}>${emUso ? 'Em uso' : 'Usar este'}</button></section>`
  );
}
function mostrar(): void {
  if (!aberto) return;
  const c = e.G.comodos.find((q) => q.id === aberto!.comodo);
  const L = c && opcoes(c.id);
  if (!c || !L || L.length < 2) return caixa.close();
  // a decoração pode ter sido excluída em outra aba
  aberto.ids = aberto.ids.map((id, k) => (L.some(([q]) => q === id) ? id : L[k]![0])) as Dupla<string>;
  const D = aberto.ids.map((id) => L.find(([q]) => q === id)![1]) as Dupla<Decoracao>;
  const C = D.map((d) => contas(c, d)) as Dupla<Contas>;
  const vista = (v: '3d' | '2d', nome: string) =>
    `<button data-vista="${v}" aria-pressed="${aberto!.vista === v}">${nome}</button>`;
  htmlVivo(
    caixa,
    `<header><h2 id="cmptitulo">Comparar: ${esc(c.nome)}</h2><div class="seg" role="group" aria-label="Vista">${vista('3d', '3D')}${vista('2d', 'Planta')}</div><button data-fechar="1" aria-label="Fechar">✕</button></header>` +
      `<div class="lados">${coluna(c, 0, D, C)}${coluna(c, 1, D, C)}</div>` +
      `<p class="nota">A passagem é o ponto mais apertado do caminho entre as portas e o que se usa no cômodo, como cama, sofá e guarda-roupa. Cadeiras contam onde estão desenhadas. A Planta mostra onde ela fica. Preços estimados.</p>`,
  );
  // a escolha da pessoa vale mais que o atributo, então o campo é acertado à parte
  for (const k of [0, 1] as const) $<HTMLSelectElement>(`cmp${k}`).value = aberto.ids[k];
}

/** Abre a comparação do cômodo: o que está em uso e o próximo da lista. */
function abrir(comodo: string): void {
  const atual = decoracaoDo(comodo).id;
  const outra = opcoes(comodo).find(([id]) => id !== atual)?.[0];
  if (!outra) return;
  aberto = { comodo, ids: [atual, outra], vista: aberto?.vista ?? '3d' };
  mostrar();
  caixa.showModal();
  caixa.scrollTop = 0;
}
export function ligarComparar(): void {
  aoMudar(mostrar);
  document.addEventListener('click', (ev) => {
    const comodo = alvo(ev, '[data-comparar]')?.dataset.comparar;
    if (comodo) abrir(comodo);
  });
  caixa.addEventListener('close', () => (aberto = null));
  // as teclas daqui não mexem na casa que está atrás
  caixa.addEventListener('keydown', (ev) => ev.stopPropagation());
  caixa.addEventListener('click', (ev) => {
    if (ev.target === caixa) return caixa.close(); // clicou fora
    const d = alvo(ev, 'button')?.dataset;
    if (!d || !aberto) return;
    if (d.fechar) caixa.close();
    else if (d.vista) {
      aberto.vista = d.vista as '3d' | '2d';
      mostrar();
    } else if (d.usar) {
      const { comodo } = aberto;
      caixa.close();
      aplicar(comodo, d.usar);
    }
  });
  caixa.addEventListener('change', (ev) => {
    const t = ev.target as HTMLSelectElement;
    if (!aberto || !t.dataset.lado) return;
    aberto.ids[+t.dataset.lado as 0 | 1] = t.value;
    mostrar();
  });
}
