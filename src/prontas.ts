import { derivar } from './geometria';
import { criar } from './acoes/criar';
import { repartir } from './modelo/comodos';
import { semAcento } from './modelo/texto';
import type { CenaLuz, Circuito, Item, Piso, Planta, Pronta } from './modelo/tipos';
import { limparItens } from './modelo/validacao';

/** Arquivo plantas/nome.decoracoes.json. Nas peças, o que faltar vale o do catálogo. */
export interface ArquivoDecoracoes {
  /** nomes dos estilos que podem valer para a casa toda */
  estilos: Record<string, string>;
  circuitos: Circuito[];
  /** cômodos iguais aos de outra planta: usam as decorações do arquivo dela, sem copiar */
  herda?: { de: string; comodos: string[] };
  decoracoes: {
    comodo: string;
    estilo: string;
    nome: string;
    nota?: string;
    /** outro arranjo do mesmo estilo no mesmo cômodo. O nome entra no id: trocar o nome troca o id */
    layout?: string;
    /** id do layout de outro cômodo que completa este */
    com?: string;
    cenas?: CenaLuz[];
    piso: Piso;
    acab?: Record<string, string>;
    itens: (Pick<Item, 't' | 'x' | 'y'> & Partial<Item>)[];
  }[];
}
const arquivos = import.meta.glob<ArquivoDecoracoes>('../plantas/*.decoracoes.json', {
  import: 'default',
  eager: true,
});

export interface Colecao {
  estilos: Record<string, string>;
  circuitos: Circuito[];
  prontas: Pronta[];
}
const emId = (s: string) => semAcento(s).replace(/[^a-z0-9]+/g, '-');
/** Decorações que vêm no aplicativo para uma planta. As peças ganham id pelo cômodo e pela posição na lista. */
function doArquivo(nome: string): Colecao {
  const a = arquivos[`../plantas/${nome}.decoracoes.json`];
  if (!a) return { estilos: {}, circuitos: [], prontas: [] };
  const proprias = a.decoracoes.map(({ itens, acab, ...d }): Pronta => ({
    ...d,
    id: [d.comodo, d.estilo, ...(d.layout ? [emId(d.layout)] : [])].join('/'),
    acab: Object.fromEntries(Object.entries(acab ?? {}).map(([k, v]) => [`${k}@${d.comodo}`, v])),
    itens: limparItens(itens.map((i, k) => criar(i.t, { id: `${d.comodo}-${k}`, ...i }))),
  }));
  if (!a.herda) return { estilos: a.estilos, circuitos: a.circuitos, prontas: proprias };
  const { de, comodos } = a.herda;
  const outra = doArquivo(de);
  const daqui = new Set(a.circuitos.map((c) => c.id));
  return {
    estilos: { ...outra.estilos, ...a.estilos },
    circuitos: [...a.circuitos, ...outra.circuitos.filter((c) => !daqui.has(c.id))],
    prontas: [...proprias, ...outra.prontas.filter((d) => comodos.includes(d.comodo))],
  };
}
const VAZIO = 'vazio';
/** Todas as decorações prontas de uma planta: as do aplicativo, a que veio no arquivo dela e o cômodo vazio. */
export function colecaoDe(id: string, p: Planta): Colecao {
  const c = doArquivo(p.colecao ?? id);
  const estilos = { ...c.estilos };
  const prontas = [...c.prontas];
  const padrao = p.decoracaoPadrao;
  const nome = padrao?.nome ?? 'Decoração da planta';
  if (padrao && !Object.values(estilos).includes(nome)) {
    const estilo = `planta-${emId(nome)}`;
    estilos[estilo] = nome;
    for (const [comodo, parte] of Object.entries(repartir(derivar(p), padrao)))
      prontas.push({ id: `${comodo}/${estilo}`, estilo, comodo, nome, ...parte });
  }
  estilos[VAZIO] = 'Sem móveis';
  for (const q of p.comodos)
    prontas.push({
      id: `${q.id}/${VAZIO}`,
      estilo: VAZIO,
      comodo: q.id,
      nome: 'Vazio',
      nota: 'Para começar do zero.',
      piso: 'c',
      acab: {},
      itens: [],
    });
  return { estilos, circuitos: [...c.circuitos, ...(padrao?.circuitos ?? [])], prontas };
}
