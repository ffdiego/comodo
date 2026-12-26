import type { Item, PrecoAnotado } from '../modelo/tipos';
import { T, divisoes } from './pecas';

/** Quando os preços foram pesquisados. */
export const DATA_PRECOS = 'dezembro de 2026';

/**
 * Como o preço cresce com a peça: un = por peça, m = por metro de largura, f = por m² de frente (largura x altura),
 * p = por m² de planta (largura x profundidade).
 */
type Por = 'un' | 'm' | 'f' | 'p';
interface Preco {
  /** reais, ou reais por metro ou m² */
  v: number;
  por: Por;
  /** menor preço, para peça pequena */
  min: number;
  /** o que já está na conta, ou o que ficou fora */
  o: string;
  /** visto em loja ou tabela. Sem isto, é um palpite */
  visto: boolean;
}
type Linha = [tipo: string, v: number, por?: Por, min?: number, o?: string];

const P: Record<string, Preco> = Object.create(null);
const add = (visto: boolean, lista: Linha[]) => {
  for (const [t, v, por = 'un', min = 0, o = ''] of lista) P[t] = { v, por, min, o, visto };
};

// Meio da faixa popular: nem o mais barato da busca, nem móvel de designer.
// Fontes: buscas da MadeiraMadeira e do Magalu, loja da Brastemp, Tecnoblog (TV) e Portal Lar Pontual (marcenaria,
// granito e box). As páginas lidas são de outubro a dezembro de 2026.
add(true, [
  ['robo', 950],
  ['roboe', 1900],
  ['sofa', 1300],
  ['sofa3', 1700],
  ['sofabed', 1550],
  ['arm', 550],
  ['armp', 700],
  ['chest', 2200],
  ['rack', 3500, 'un', 0, 'com a TV'],
  ['rackb', 600],
  ['rackp', 600],
  ['tvp', 2900, 'un', 0, '55 polegadas'],
  ['sbar', 600],
  ['subw', 400],
  ['side', 110],
  ['shelf', 500],
  ['shoe', 400],
  ['table', 450],
  ['table4', 550],
  ['chair', 220],
  ['fridge', 4500, 'un', 0, 'frost free preta, 460 L'],
  ['stove', 900],
  ['cook', 440],
  ['espr', 1900],
  ['stool', 300],
  ['carr', 440],
  ['barm', 390],
  ['bed', 1250, 'un', 0, 'com colchão'],
  ['night', 290],
  ['ward', 1500],
  ['esp', 450, 'f', 80],
  ['espc', 450],
  ['deskv', 500],
  ['aco', 340],
  ['metal', 650],
  ['office', 800],
  ['officeh', 1300],
  ['gabg', 3200],
  ['mon24', 620],
  ['mon242', 1450, 'un', 0, 'com o suporte'],
  ['flipm', 1700],
  ['guit', 950],
  ['guitp', 950],
  ['vitr', 1500],
  ['projt', 1500],
  ['wash', 1750, 'un', 0, '12 kg'],
  ['lava2', 3500, 'un', 0, '12 kg'],
  ['rug', 90, 'p', 40],
  ['rugr', 90, 'p', 40],
  ['quadro', 350, 'f', 60, 'impressão e moldura'],
  ['cort', 130, 'm', 100],
  ['mbal', 1500, 'f', 250, 'marcenaria em MDF'],
  ['maer', 1500, 'f', 250, 'marcenaria em MDF'],
  ['mrou', 1500, 'f', 250, 'marcenaria em MDF'],
  ['mest', 1500, 'f', 250, 'marcenaria em MDF'],
  ['pedra', 900, 'p', 250, 'granito instalado, sem os recortes'],
  ['vdiv', 570, 'f', 200, 'instalado'],
  ['boxv', 1300, 'un', 0, 'instalado'],
  ['track', 130, 'm', 100, 'com os spots'],
  ['pend', 130],
  ['cord', 120],
  ['arand', 90],
  ['stand', 300],
  ['neonr', 115],
  ['neonc', 160],
]);
add(false, [
  ['cortb', 170, 'm', 130],
  ['rolo', 170, 'f', 130],
  ['sofal', 2400],
  ['coffee', 350],
  ['escd', 350],
  ['sapa', 200],
  ['buffet', 700],
  ['round', 1100, 'p', 120],
  ['chesp', 1300],
  ['sofap', 900, 'un', 0, 'com almofadas'],
  ['cabi', 200],
  ['puff', 180],
  ['boot', 900],
  ['almo', 100],
  ['cuba', 650, 'un', 0, 'com torneira e recorte na pedra'],
  ['coifa', 900],
  ['cab', 900],
  ['cabh', 350],
  ['torre', 5000, 'un', 0, 'com forno e micro-ondas'],
  ['micro', 650],
  ['airf', 400],
  ['moed', 600, 'un', 0, 'moagem para espresso'],
  ['xica', 150],
  ['lavl', 3200],
  ['prat', 110, 'm', 50],
  ['queen', 1800, 'un', 0, 'com colchão'],
  ['single', 800, 'un', 0, 'com colchão'],
  ['cbai', 2200, 'un', 0, 'com colchão'],
  ['palet', 1600, 'un', 0, 'com colchão'],
  ['arara', 250],
  ['dress', 700],
  ['crib', 900],
  ['pent', 600],
  ['gab', 700],
  ['espa', 350],
  ['toa', 90],
  ['lix', 80],
  ['cesto', 120],
  ['desk', 4300, 'un', 0, 'com computador e monitor'],
  ['cava', 450],
  ['pran', 700],
  ['mapot', 1800],
  ['bibl', 400, 'f', 200, 'sem os livros'],
  ['lous', 180],
  ['pegb', 300, 'un', 0, 'sem as ferramentas'],
  ['gav', 350],
  ['impr', 900],
  ['tecl', 120],
  ['mouse', 150],
  ['rote', 300],
  ['tecm', 400],
  ['tecp', 1600],
  ['swit', 250],
  ['escp', 250],
  ['bent', 4000, 'un', 0, 'com as peças do computador'],
  ['rckh', 5000, 'un', 0, 'com equipamento usado'],
  ['osci', 2000],
  ['sold', 350],
  ['minipc', 1800],
  ['flip', 4500],
  ['crt', 300, 'un', 0, 'usada'],
  ['vgame', 500, 'un', 0, 'usado'],
  ['cart', 300],
  ['amp', 900],
  ['caix', 1500],
  ['lps', 400],
  ['telap', 500],
  ['cine', 2000],
  ['film', 200],
  ['claq', 60],
  ['pipo', 250],
  ['satl', 300],
  ['samo', 700],
  ['matr', 150],
  ['radi', 500],
  ['capa', 60],
  ['pont', 400],
  ['engr', 350],
  ['glob', 900],
  ['globm', 180],
  ['tubo', 200],
  ['lune', 900],
  ['garr', 250],
  ['bust', 200],
  ['pilh', 250],
  ['xadr', 200],
  ['maqu', 450],
  ['skat', 350],
  ['skap', 500],
  ['ramp', 600],
  ['boom', 600],
  ['bone', 500],
  ['gibi', 250],
  ['caph', 250],
  ['cabs', 700],
  ['varal', 200],
  ['tabua', 150],
  ['lounge', 450],
  ['bench', 400],
  ['rede', 250],
  ['bici', 1500],
  ['hort', 350],
  ['vaso', 300],
  ['ripa', 250, 'f', 150],
  ['jibo', 90],
  ['plant', 120],
  ['box', 400],
  ['tampo', 600, 'p', 80],
  ['plaf', 90],
  ['spot', 40],
  ['globo', 150],
  ['papel', 90],
  ['palha', 180],
  ['sput', 300],
  ['led', 30, 'm', 25],
  ['ledb', 80, 'm', 40],
  ['neon', 200],
  ['marq', 250],
  ['estre', 180],
  ['lamp', 120],
  ['refl', 400],
  ['arco', 600],
]);

/** Split inverter de parede, por BTU/h: o meio dos preços no Magalu em dezembro de 2026. Entre dois tamanhos, proporcional. */
const AR: [btu: number, v: number][] = [
  [9000, 2200],
  [12000, 2350],
  [18000, 3800],
  [24000, 3900],
  [30000, 5300],
];
function precoDoAr(btu: number): number {
  const k = Math.max(
    1,
    AR.findIndex(([b]) => btu <= b),
  );
  const [[b0, v0], [b1, v1]] = btu > AR.at(-1)![0] ? [AR.at(-2)!, AR.at(-1)!] : [AR[k - 1]!, AR[k]!];
  return Math.max(AR[0]![1], v0 + ((v1 - v0) * (btu - b0)) / (b1 - b0));
}
const btuDe = (i: Medida): number => i.btu ?? T.ar!.o!.btu!;

type Medida = Pick<Item, 't' | 'w' | 'd' | 'h' | 'btu'>;
const altura = (i: Medida) => i.h || T[i.t]!.h;
/** Todo quadro com imagem custa como um quadro comum do mesmo tamanho. */
const tabela = (t: string): Preco | undefined => P[t] ?? (T[t]?.o?.arte ? P.quadro : undefined);
/** A peça entra no orçamento? Pontos elétricos, pintura e piso são obra, e ficam fora. */
export const temPreco = (i: { t: string }): boolean => i.t === 'ar' || !!tabela(i.t);

export interface Estimativa {
  v: number;
  /** o que está na conta */
  o: string;
  visto: boolean;
}
/** Preço estimado de uma peça, em reais, arredondado para a dezena. */
export function estimar(i: Medida): Estimativa {
  if (i.t === 'ar') {
    const btu = btuDe(i);
    const o = `${btu.toLocaleString('pt-BR')} BTU/h, sem a instalação`;
    return { v: Math.round(precoDoAr(btu) / 10) * 10, o, visto: true };
  }
  const p = tabela(i.t);
  if (!p) return { v: 0, o: '', visto: false };
  const [w, d, h] = [i.w / 100, i.d / 100, altura(i) / 100];
  const quanto = { un: 1, m: w, f: w * h, p: w * d }[p.por];
  return { v: Math.round(Math.max(p.min, p.v * quanto) / 10) * 10, o: p.o, visto: p.visto };
}

/**
 * O preço que a pessoa anota vale para a mesma peça com as mesmas medidas, em qualquer decoração. O armário sob medida
 * também conta as divisões, e o ar-condicionado, a capacidade.
 */
export function chavePreco(i: Medida & Pick<Item, 'arm'>): string {
  const medidas = [i.w, i.d, altura(i)].map((v) => Math.round(v * 10) / 10).join('x');
  const vaos = T[i.t]?.o?.arm
    ? `-${divisoes(i)
        .map((c) => c.v.map((n) => n.f[0]).join(''))
        .join('-')}`
    : '';
  const potencia = i.t === 'ar' ? `-${btuDe(i)}` : '';
  return `${i.t}-${medidas}${vaos}${potencia}`.replace(/\./g, ',');
}
type Anotados = Record<string, PrecoAnotado>;
export const precoDe = (i: Item, anotados: Anotados): number => anotados[chavePreco(i)]?.v ?? estimar(i).v;
export const somar = (L: Item[], anotados: Anotados): number =>
  L.reduce((s, i) => s + (temPreco(i) ? precoDe(i, anotados) : 0), 0);
