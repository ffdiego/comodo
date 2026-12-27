import { base, derivar, type Faixa, type Geometria } from '../geometria';
import { T } from '../catalogo';
import type {
  Aviso,
  Casa,
  Corte,
  Dados,
  DecoracaoComodo,
  Item,
  Minha,
  Modulo,
  Montagem,
  Peca,
  PecaFixa,
  Planta,
  Ponto,
  Pronta,
  TipoAbertura,
} from '../modelo/tipos';
import { AJUSTES, type Ajustes, type Estacao } from '../conforto';
import { juntar, type Parte } from '../modelo/comodos';
import { copia } from '../modelo/texto';
import { PLANTA_INICIAL, plantaIncluida } from '../plantas';
import { colecaoDe, type Colecao } from '../prontas';

export type Vista = '2d' | 'duplo' | '3d';
export type Ferramenta = 'parede' | 'comodo' | 'corte' | TipoAbertura;
export type ListaPlanta = 'paredes' | 'aberturas' | 'comodos' | 'blocos' | 'fixos';
export const LISTAS: ListaPlanta[] = ['paredes', 'aberturas', 'comodos', 'blocos', 'fixos'];

/** Estado da tela. O que é salvo fica em `dados`; o resto é só desta sessão. */
interface Estado {
  dados: Dados;
  /** planta aberta */
  planta: string;
  /** a casa montada, com a decoração de cada cômodo. É nela que as edições mexem */
  casa: Casa;
  /** cômodo de cada peça da casa montada */
  dono: Map<string, string>;
  /** cômodo que a pessoa tentou mudar e que está com uma decoração pronta */
  trava: string | null;
  /** mostra uma pessoa, para dar escala */
  pessoa: boolean;
  modo: Modulo;
  vista: Vista;
  noite: boolean;
  /** sol na posição do dia e da hora. Só de dia: exclui `noite` */
  sol: boolean;
  /** hora do relógio, com fração */
  hora: number;
  /** AAAA-MM-DD */
  data: string;
  inteiras: boolean;
  /** peça ou parte da planta selecionada */
  sel: string | null;
  /** cômodo isolado, ou '' para a casa toda */
  foco: string;
  /** corte aberto no lugar do 3D, ou '' */
  corte: string;
  edita: boolean;
  /** planta destravada para edição */
  destravada: boolean;
  ferramenta: Ferramenta | null;
  rascunho: Ponto[] | null;
  medida: Ponto[] | null;
  classe: string;
  busca: string;
  avisosAbertos: boolean;
  avisos: Aviso[];
  /** tinta na mão: '' branca, 'k' cimento queimado ou #rrggbb */
  tinta: string;
  /** o que um clique pinta */
  ambito: 'parede' | 'comodo';
  /** recado da última pintura */
  pintado: string;
  /** andando em primeira pessoa */
  andando: boolean;
  /** o que o módulo de conforto simula */
  conforto: Ajustes & { estacao: Estacao };
  /** modelo de robô aspirador que se compara enquanto a casa não tem um */
  robo: string;
  G: Geometria;
}

/** Dados de quem abre pela primeira vez: só a planta incluída. As decorações prontas dela já vêm no aplicativo. */
export const dadosIniciais = (): Dados => ({
  plantas: { [PLANTA_INICIAL]: plantaIncluida(PLANTA_INICIAL) },
  montagens: {},
  decoracoes: {},
  catalogo: {},
  precos: {},
});
/** Data de hoje no relógio da pessoa. */
const hoje = (): string => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-');
};
const dados = dadosIniciais();
export const e: Estado = {
  dados,
  planta: PLANTA_INICIAL,
  casa: { piso: {}, acab: {}, itens: [], circuitos: [] },
  dono: new Map(),
  trava: null,
  pessoa: false,
  modo: 'estilo',
  vista: '3d',
  noite: true,
  sol: false,
  hora: new Date().getHours(),
  data: hoje(),
  inteiras: false,
  sel: null,
  foco: '',
  corte: '',
  edita: true,
  destravada: false,
  ferramenta: null,
  rascunho: null,
  medida: null,
  classe: 'Sala',
  busca: '',
  avisosAbertos: false,
  avisos: [],
  tinta: 'k',
  ambito: 'parede',
  pintado: '',
  andando: false,
  conforto: { ...AJUSTES, estacao: 'verao' },
  robo: '',
  G: derivar(dados.plantas[PLANTA_INICIAL]!),
};

export const planta = (): Planta => e.dados.plantas[e.planta]!;
export const casa = (): Casa => e.casa;
export const itens = (): Item[] => e.casa.itens;

// ---------- decoração de cada cômodo ----------
let guardada: { chave: unknown[]; c: Colecao } | null = null;
/** Decorações prontas da planta aberta. */
export function colecao(): Colecao {
  const p = planta();
  const chave = [e.planta, p.colecao, p.decoracaoPadrao, p.comodos.map((c) => c.id).join()];
  if (!guardada || chave.some((v, k) => v !== guardada!.chave[k])) guardada = { chave, c: colecaoDe(e.planta, p) };
  return guardada.c;
}
export const montagem = (): Montagem => e.dados.montagens[e.planta] ?? { comodos: {}, circuitos: [] };
/** Id da decoração do que fica fora dos cômodos. Ela é sempre da pessoa. */
export const idFora = (): string => `fora-${e.planta}`;
export const prontasDo = (comodo: string): Pronta[] => colecao().prontas.filter((p) => p.comodo === comodo);
export const minhasDo = (comodo: string): [string, Minha][] =>
  Object.entries(e.dados.decoracoes)
    .filter(([, m]) => m.planta === e.planta && m.comodo === comodo)
    .sort((a, b) => a[1].ord - b[1].ord);
/** Decoração montada em um cômodo. Sem escolha, ou se a escolhida sumiu, vale a primeira pronta. */
export function decoracaoDo(comodo: string): { id: string; d: DecoracaoComodo & Partial<Pronta>; minha: boolean } {
  const id = comodo ? montagem().comodos[comodo] : idFora();
  const m = id ? e.dados.decoracoes[id] : undefined;
  if (m && m.planta === e.planta && m.comodo === comodo) return { id: id!, d: m, minha: true };
  if (!comodo) return { id: idFora(), d: { nome: 'Fora', comodo, piso: 'c', acab: {}, itens: [] }, minha: true };
  const L = prontasDo(comodo);
  const p = L.find((q) => q.id === id) ?? L[0]!;
  return { id: p.id, d: p, minha: false };
}
/** O cômodo está com uma decoração da pessoa, que pode mudar? */
export const livre = (comodo: string): boolean => decoracaoDo(comodo).minha;
export const donoDe = (i: Item): string => e.dono.get(i.id) ?? '';
/** Estilo da decoração do cômodo. O da pessoa é o da pronta de que ela partiu. */
export function estiloDo(comodo: string): string {
  const { d } = decoracaoDo(comodo);
  return d.estilo ?? prontasDo(comodo).find((p) => p.id === (d as Minha).de)?.estilo ?? '';
}
/** A peça pode ser mexida agora? */
export const mexivel = (i: Item | undefined): boolean => !!i && e.edita && livre(donoDe(i));

/** Refaz a casa a partir da decoração de cada cômodo. */
export function montar(): void {
  const partes: Record<string, Parte> = {};
  for (const c of ['', ...planta().comodos.map((c) => c.id)]) partes[c] = decoracaoDo(c).d;
  const { casa: nova, dono } = juntar(partes);
  // os circuitos são da casa: entram os que ela já tem e os que as peças pedem
  const circuitos = copia(montagem().circuitos);
  for (const { ci } of nova.itens)
    if (ci && !circuitos.some((c) => c.id === ci))
      circuitos.push({ ...(colecao().circuitos.find((c) => c.id === ci) ?? { id: ci, n: 'Circuito', v: 127 }) });
  e.casa = { ...nova, circuitos };
  e.dono = dono;
}
export const acharItem = (id: string | null): Item | undefined => itens().find((i) => i.id === id);
export const acharFixo = (id: string | null): PecaFixa | undefined => planta().fixos.find((i) => i.id === id);
export const cortes = (): Corte[] => planta().cortes ?? [];
export const acharCorte = (id: string | null): Corte | undefined => cortes().find((c) => c.id === id);
let derivada = '';
/** Refaz a geometria, se a planta mudou. */
export const recalcular = (): void => {
  const agora = JSON.stringify(planta());
  if (agora !== derivada) e.G = derivar(planta());
  derivada = agora;
};
/** altura da base e do topo de uma peça */
export const faixa = (i: Peca): Faixa => {
  const z = base(i, itens(), planta().fixos);
  return [z, z + (i.h || T[i.t]!.h)];
};
/** Maior altura da base para a peça não furar o teto. */
export const limiteDeAltura = (i: Peca): number => Math.max(0, e.G.H - (i.h || T[i.t]!.h));
/** Parte da planta base com este id, e a lista em que ela está. */
export function acharParte(id: string | null) {
  const p = planta();
  for (const lista of LISTAS) {
    const parte = p[lista].find((q) => q.id === id);
    if (parte) return { lista, parte };
  }
  return null;
}
export const limparFerramentas = (): void => {
  e.ferramenta = null;
  e.rascunho = null;
  e.medida = null;
};

// ---------- quem redesenha quando algo muda ----------
const ouvintes = new Set<() => void>();
export const aoMudar = (f: () => void): void => void ouvintes.add(f);
export const atualizar = (): void => ouvintes.forEach((f) => f());

montar();
