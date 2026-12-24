import { base, derivar, type Faixa, type Geometria } from '../geometria';
import { T } from '../catalogo';
import type {
  Aviso,
  Corte,
  Dados,
  Item,
  Modulo,
  Peca,
  PecaFixa,
  Planta,
  Ponto,
  TipoAbertura,
  Versao,
} from '../modelo/tipos';
import { decoracaoVazia } from '../modelo/validacao';
import { PLANTA_INICIAL, estilosIncluidos, plantaIncluida } from '../plantas';

export type Vista = '2d' | 'duplo' | '3d';
export type Ferramenta = 'parede' | 'comodo' | 'corte' | TipoAbertura;
export type ListaPlanta = 'paredes' | 'aberturas' | 'comodos' | 'blocos' | 'fixos';
export const LISTAS: ListaPlanta[] = ['paredes', 'aberturas', 'comodos', 'blocos', 'fixos'];

/** Estado da tela. O que é salvo fica em `dados`; o resto é só desta sessão. */
interface Estado {
  dados: Dados;
  /** versão aberta */
  atual: string;
  modo: Modulo;
  vista: Vista;
  noite: boolean;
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
  G: Geometria;
}

/** Dados de quem abre pela primeira vez: a planta incluída, com a decoração padrão e os outros estilos dela. */
export function dadosIniciais(): Dados {
  const planta = plantaIncluida(PLANTA_INICIAL);
  const estilos = estilosIncluidos(PLANTA_INICIAL).map((d, k): [string, Versao] => [
    `estilo-${k + 1}`,
    { ...d, nome: d.nome ?? `Estilo ${k + 1}`, ord: k + 1, planta: PLANTA_INICIAL },
  ]);
  return {
    plantas: { [PLANTA_INICIAL]: planta },
    versoes: { inicial: versaoPadrao(PLANTA_INICIAL, planta, 0), ...Object.fromEntries(estilos) },
    catalogo: {},
  };
}
/** Versão nova a partir da decoração padrão da planta, ou vazia se ela não tiver uma. */
export function versaoPadrao(id: string, planta: Planta, ord = Date.now()): Versao {
  const { nome, ...d } = structuredClone(planta.decoracaoPadrao) ?? { nome: 'Sem móveis', ...decoracaoVazia() };
  return { ...d, nome: nome ?? 'Decoração padrão', ord, planta: id };
}

const dados = dadosIniciais();
export const e: Estado = {
  dados,
  atual: 'inicial',
  modo: 'moveis',
  vista: 'duplo',
  noite: true,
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
  G: derivar(dados.plantas[PLANTA_INICIAL]!),
};

export const versao = (): Versao => e.dados.versoes[e.atual]!;
export const planta = (): Planta => e.dados.plantas[versao().planta]!;
export const itens = (): Item[] => versao().itens;
export const acharItem = (id: string | null): Item | undefined => itens().find((i) => i.id === id);
export const acharFixo = (id: string | null): PecaFixa | undefined => planta().fixos.find((i) => i.id === id);
export const cortes = (): Corte[] => planta().cortes ?? [];
export const acharCorte = (id: string | null): Corte | undefined => cortes().find((c) => c.id === id);
export const versoesEmOrdem = (): [string, Versao][] =>
  Object.entries(e.dados.versoes).sort((a, b) => a[1].ord - b[1].ord);
export const recalcular = (): void => {
  e.G = derivar(planta());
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
