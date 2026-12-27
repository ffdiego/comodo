import type { Geometria } from '../geometria';
import type { Item } from '../modelo/tipos';
import { lugarDa } from '../sol/cidades';
import { bateSol } from '../sol/incidencia';
import { norteDa } from '../sol/posicao';
import { CALOR_FORTE, climaDe, diaTipo, naRua, type Clima, type DiaTipo, type Estacao } from './clima';
import { COBERTURA, construcaoDe } from './materiais';
import { aceitaAr, costumaTerAr, absorve, fatorDoVidro, zonas, type Exposta, type Zona } from './modelo';
import { solDoDia, type Instante } from './sol';

export type Janelas = 'abertas' | 'frescor' | 'fechadas';
export type UsoDoAr = 'sempre' | 'noite' | 'dia';
export const HORARIOS: Record<UsoDoAr, [number, number]> = { sempre: [0, 24], noite: [20, 7], dia: [8, 18] };
export interface Ajustes {
  janelas: Janelas;
  /** temperatura pedida no controle, em °C */
  ajuste: number;
  uso: UsoDoAr;
  /** dia de calor forte, em vez do típico */
  forte: boolean;
}
export const AJUSTES: Ajustes = { janelas: 'abertas', ajuste: 24, uso: 'sempre', forte: false };
/** Tamanhos de split à venda, em BTU/h. */
export const TAMANHOS = [9000, 12000, 18000, 24000, 30000];

export const PASSOS = 96;
const DT = 86400 / PASSOS;
const DIAS = 25; // dias iguais seguidos, até o prédio entrar no ritmo
const W_POR_BTU = 0.293;
/** O resto da capacidade vai para tirar umidade do ar. */
export const SENSIVEL = 0.8;
const AR = 1200; // J/K por m³

/** Mudanças para testar "e se". Valem para um cômodo. */
export interface Teste {
  comodo: string;
  /** cortina com este fator nos vidros */
  cortina?: number;
  /** fator do vidro multiplicado por isto */
  vidro?: number;
}
export interface Casa {
  G: Geometria;
  Z: Zona[];
  clima: Clima;
}
export function preparar(G: Geometria, itens: Item[]): Casa {
  const clima = climaDe(lugarDa(G.P));
  return { G, Z: zonas(G, itens), clima };
}
export function diaDe({ clima }: Casa, e: Estacao, forte: boolean): DiaTipo {
  const d = diaTipo(clima, e);
  // calor forte vem com céu limpo
  return forte ? { ...d, min: d.min + CALOR_FORTE, max: d.max + CALOR_FORTE, sol: 11 } : d;
}

/** Calor do sol por m² de uma superfície em pé, já contando a sombra. */
function noPlano(G: Geometria, s: Exposta, q: Instante): number {
  if (!q.v) return 0;
  const cos = q.v[0] * s.n[0] + q.v[1] * s.n[1];
  let direto = 0;
  if (cos > 0.02)
    direto = q.direto * cos * (s.pontos.filter(([p, z]) => bateSol(G, [...p, z], q.v!)).length / s.pontos.length);
  return direto + (q.difuso * 0.5 + q.global * 0.2 * 0.5) * (s.coberta ? 0.4 : 1);
}
interface Sol {
  /** W que chegam à parede de fora e temperatura extra dela, e W que entram pelo vidro sem cortina */
  parede: Float64Array[];
  vidro: Float64Array[][];
  telhado: Float64Array;
}
const guardado = new WeakMap<Geometria, Map<string, Sol>>();
/** Sol de cada cômodo em cada passo. É a parte cara da conta, por isso fica guardada. */
function solDaCasa(casa: Casa, d: DiaTipo): Sol {
  const { G, Z } = casa;
  if (!guardado.has(G)) guardado.set(G, new Map());
  const cache = guardado.get(G)!;
  const chave = `${d.dia}/${d.sol}`;
  const pronto = cache.get(chave);
  if (pronto) return pronto;
  const { g } = fatorDoVidro(G);
  const a = absorve(G);
  const dia = solDoDia(d, lugarDa(G.P), norteDa(G.P), PASSOS);
  const serie = (f: (q: Instante) => number) => Float64Array.from(dia, f);
  const novo: Sol = {
    parede: Z.map((z) => serie((q) => z.fachadas.reduce((s, p) => s + p.g * ((a * noPlano(G, p, q)) / 25), 0))),
    vidro: Z.map((z) => z.vidros.map((v) => serie((q) => v.area * g * noPlano(G, v, q)))),
    telhado: serie((q) => (0.7 * q.global) / 25),
  };
  cache.set(chave, novo);
  return novo;
}

export interface Resultado {
  /** temperatura do ar de cada cômodo, a cada 15 min */
  ar: Record<string, Float64Array>;
  rua: Float64Array;
  /** W de calor que os aparelhos ligados tiram */
  carga: Float64Array;
}
export interface Opcoes extends Ajustes {
  /** cômodos com ar ligado, e a capacidade em BTU/h (Infinity para dimensionar) */
  ar?: { comodo: string; btu: number }[];
  /** cômodo sem ar próprio que recebe o dos outros, com as portas entre eles abertas */
  ate?: string;
  /** hora em que o ar liga e em que desliga, no lugar de `uso` */
  horario?: [number, number];
  teste?: Teste;
}
const entre = ([de, ate]: [number, number], hora: number): boolean =>
  de < ate ? hora >= de && hora < ate : hora >= de || hora < ate;
export const ligadoEm = (uso: UsoDoAr, hora: number): boolean => entre(HORARIOS[uso], hora);

/** Os cômodos dados e os que se abrem para eles sem porta. Com ar ligado, janelas e portas em volta ficam fechadas. */
function abertosPara(Z: Zona[], L: number[]): Set<number> {
  const r = new Set<number>(L.filter((i) => i >= 0));
  for (const k of r) for (const [j, p] of Z[k]!.para) if (p.vao > 0) r.add(j);
  return r;
}

/** Cômodos com ar que têm porta para este ou para os que se abrem para ele. */
export function arPertoDe({ Z }: Casa, comodo: string): Zona[] {
  const perto = abertosPara(Z, [Z.findIndex((z) => z.id === comodo)]);
  return Z.filter((z, i) => z.ar && !perto.has(i) && [...z.para].some(([j, p]) => perto.has(j) && p.porta > 0));
}

/** m³/s por m² de porta aberta. Com ar de um lado só, o ar frio sai por baixo e o quente entra por cima. */
const pelaPorta = (dt: number) => Math.max(0.05, 0.035 * Math.sqrt(Math.abs(dt)));

/** Repete o mesmo dia até a casa entrar no ritmo e devolve o último. */
export function simular(casa: Casa, estacao: Estacao, o: Opcoes): Resultado {
  const { G, Z, clima } = casa;
  const d = diaDe(casa, estacao, o.forte);
  const sol = solDaCasa(casa, d);
  const k = construcaoDe(G.P);
  const { u } = fatorDoVidro(G);
  const chao = (clima.min.reduce((s, v) => s + v, 0) + clima.max.reduce((s, v) => s + v, 0)) / 24;
  const cap = Z.map((z) => (o.ar?.find((a) => a.comodo === z.id)?.btu ?? 0) * W_POR_BTU * SENSIVEL);
  const comAparelho = cap.flatMap((w, i) => (w > 0 ? [i] : []));
  const n = Z.length;
  const rua = Float64Array.from({ length: PASSOS }, (_, s) => naRua(d, ((s + 0.5) * 24) / PASSOS));
  const media = rua.reduce((s, v) => s + v, 0) / PASSOS;
  const tm = new Float64Array(n).fill(media + 1);
  const tl = Float64Array.from(tm);
  const ta = Float64Array.from(tm);
  const ar = Z.map(() => new Float64Array(PASSOS));
  const carga = new Float64Array(PASSOS);
  const junto = abertosPara(Z, [...comAparelho, Z.findIndex((z) => z.id === o.ate)]);
  const vizinhos = Z.map((z) => [...z.para].map(([j, p]) => ({ j, ...p })));
  const entra = Z.map((z, i) => {
    const t = o.teste?.comodo === z.id ? o.teste : null;
    return Float64Array.from({ length: PASSOS }, (_, s) =>
      z.vidros.reduce(
        (q, v, w) => q + sol.vidro[i]![w]![s]! * (t?.vidro ?? 1) * Math.min(v.cortina, t?.cortina ?? 1),
        0,
      ),
    );
  });
  const gFora = Z.map((z) => z.fachadas.reduce((q, p) => q + p.g, 0));
  const rTeto = 1 / COBERTURA.u - 0.17;
  const gTeto = Z.map((z) => (k.acima === 'cobertura' ? z.piso / (rTeto / 2 + 0.04) : 0));
  const gChao = Z.map((z) => (k.abaixo === 'solo' ? z.piso / 0.6 : 0));
  const gVidro = Z.map((z) => z.vidros.reduce((q, v) => q + v.area * u, 0));
  const gFresta = Z.map((z) => (0.6 * z.volume * AR) / 3600);
  // vento médio de 2 m/s por uma face só: 0,05 m³/s por m² aberto
  const gAberta = Z.map((z) => z.vidros.reduce((q, v) => q + v.abre, 0) * 0.05 * AR);

  for (let dia = 0; dia < DIAS; dia++)
    for (let s = 0; s < PASSOS; s++) {
      const hora = Math.floor((s * 24) / PASSOS);
      const to = rua[s]!;
      const ligado = comAparelho.length > 0 && entre(o.horario ?? HORARIOS[o.uso], hora);
      const tira = new Float64Array(n);
      // o ar é leve e responde na hora: resolve o equilíbrio entre os cômodos
      for (let volta = 0; volta < 8; volta++)
        for (let i = 0; i < n; i++) {
          const z = Z[i]!;
          const comAr = ligado && cap[i]! > 0;
          const fechado = ligado && junto.has(i);
          const abre = !fechado && (o.janelas === 'abertas' || (o.janelas === 'frescor' && to < ta[i]!));
          const gf = gVidro[i]! + gFresta[i]! + (abre ? gAberta[i]! : 0);
          let g = z.gma + z.gLaje + gf;
          let soma = z.gma * tm[i]! + z.gLaje * tl[i]! + gf * to + 0.4 * entra[i]![s]! + z.ganhos[hora]!;
          for (const p of vizinhos[i]!) {
            // porta fechada em volta do ar ligado; vão livre mistura o ar dos dois lados
            const fechada = ligado && junto.has(i) !== junto.has(p.j);
            const porta = fechada ? 0.005 : ligado && o.ate ? pelaPorta(ta[p.j]! - ta[i]!) : 0.05;
            const m = (p.porta * porta + p.vao * 0.1) * AR;
            g += m;
            soma += m * ta[p.j]!;
          }
          let t = soma / g;
          if (comAr) {
            tira[i] = Math.min(Math.max(0, (t - o.ajuste) * g), cap[i]!);
            t -= tira[i]! / g;
          }
          ta[i] = t;
        }
      for (let i = 0; i < n; i++) {
        const z = Z[i]!;
        let w = z.gma * (ta[i]! - tm[i]!) + gFora[i]! * (to - tm[i]!) + sol.parede[i]![s]! + 0.2 * entra[i]![s]!;
        for (const p of vizinhos[i]!) w += p.parede * (tm[p.j]! - tm[i]!);
        tm[i]! += (w * DT) / z.c;
        const l =
          z.gLaje * (ta[i]! - tl[i]!) +
          gTeto[i]! * (to + sol.telhado[s]! - tl[i]!) +
          gChao[i]! * (chao - tl[i]!) +
          0.4 * entra[i]![s]!;
        tl[i]! += (l * DT) / z.cLaje;
        ar[i]![s] = ta[i]!;
      }
      carga[s] = tira.reduce((a, b) => a + b, 0);
    }
  return { ar: Object.fromEntries(Z.map((z, i) => [z.id, ar[i]!])), rua, carga };
}

/** Passos em que o ar está ligado, sem as duas primeiras horas, que são de esfriar o cômodo. */
export const valendo = (uso: UsoDoAr): number[] =>
  Array.from({ length: PASSOS }, (_, s) => s).filter((s) => {
    const h = (s * 24) / PASSOS;
    return ligadoEm(uso, h) && (uso === 'sempre' || ligadoEm(uso, (h + 22) % 24));
  });
export const faixaDe = (L: Float64Array, onde?: number[]): [number, number] => {
  const v = onde ? onde.map((s) => L[s]!) : [...L];
  return [Math.min(...v), Math.max(...v)];
};

export interface Aparelho {
  /** BTU/h que a conta pede */
  pede: number;
  /** tamanho de loja que atende; null se passa do maior */
  tamanho: number | null;
}
/** Capacidade para segurar a temperatura pedida em um dia de calor forte, na estação mais quente. */
export function dimensionar(casa: Casa, comodo: string, a: Ajustes): Aparelho {
  const onde = valendo(a.uso);
  const w = Math.max(
    ...(['verao', 'primavera'] as const).map((e) => {
      const r = simular(casa, e, { ...a, forte: true, ar: [{ comodo, btu: Infinity }] });
      return faixaDe(r.carga, onde)[1];
    }),
  );
  const pede = w / W_POR_BTU / SENSIVEL;
  return { pede, tamanho: TAMANHOS.find((t) => t >= pede) ?? null };
}
/** Até quanto o cômodo esquenta com um aparelho, em um dia de calor forte. */
export const picoCom = (casa: Casa, comodo: string, btu: number, a: Ajustes): number =>
  Math.max(
    ...(['verao', 'primavera'] as const).map(
      (e) => faixaDe(simular(casa, e, { ...a, forte: true, ar: [{ comodo, btu }] }).ar[comodo]!, valendo(a.uso))[1],
    ),
  );
/** Área que o aparelho esfria: o cômodo e os que se abrem para ele, em m². */
export const areaAberta = ({ Z }: Casa, comodo: string): number =>
  [...abertosPara(Z, [Z.findIndex((z) => z.id === comodo)])].reduce((s, i) => s + Z[i]!.piso, 0);
/** Conta de loja, para comparar: 600 BTU/h por m². */
export const BTU_POR_M2 = 600;
/** O máximo que o vento compensa, em °C, na ASHRAE 55 (5.2.3.1, até 0,8 m/s). O ar do cômodo não esfria. */
export const VENTILADOR = 3;
export { aceitaAr, costumaTerAr };
