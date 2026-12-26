import type { Lugar } from '../sol/posicao';

export type Estacao = 'verao' | 'outono' | 'inverno' | 'primavera';
export const ESTACOES: [Estacao, string][] = [
  ['verao', 'Verão'],
  ['outono', 'Outono'],
  ['inverno', 'Inverno'],
  ['primavera', 'Primavera'],
];
/** Médias mensais, de janeiro a dezembro. */
export interface Clima extends Lugar {
  nome: string;
  min: number[];
  max: number[];
  /** horas de sol por dia */
  sol: number[];
}
/** Um dia que representa a estação. */
export interface DiaTipo {
  dia: number;
  min: number;
  max: number;
  sol: number;
}

/** Normais de 1991 a 2020. Fonte: climatestotravel.com/climate/brazil/campo-grande */
export const CLIMAS: Clima[] = [
  {
    nome: 'Campo Grande',
    lat: -20.44,
    lon: -54.65,
    fuso: -4,
    min: [22, 21.9, 21.5, 20.1, 17.3, 16.8, 16.1, 17.8, 19.3, 20.9, 21.1, 21.8],
    max: [31.8, 31.8, 31.9, 31.3, 28.7, 28.4, 28.9, 31.1, 32.4, 32.6, 32.2, 32],
    sol: [6.5, 6.5, 7, 7.5, 7, 7, 7.5, 7, 5.5, 7, 7.5, 6.5],
  },
];
/** Quanto um dia de calor forte passa da média, em °C. */
export const CALOR_FORTE = 4;

/** Distância aproximada, em km. */
export const distancia = (a: Pick<Lugar, 'lat' | 'lon'>, b: Pick<Lugar, 'lat' | 'lon'>): number =>
  111 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180)));
/** O clima conhecido mais perto. */
export const climaDe = (l: Pick<Lugar, 'lat' | 'lon'>): Clima =>
  CLIMAS.reduce((m, c) => (distancia(l, c) < distancia(l, m) ? c : m));

/** Dia do meio da estação e os três meses dela, no hemisfério sul. No norte, as estações trocam. */
const MESES: Record<Estacao, [number, [number, number, number]]> = {
  verao: [15, [11, 0, 1]],
  outono: [105, [2, 3, 4]],
  inverno: [196, [5, 6, 7]],
  primavera: [288, [8, 9, 10]],
};
const OPOSTA: Record<Estacao, Estacao> = {
  verao: 'inverno',
  outono: 'primavera',
  inverno: 'verao',
  primavera: 'outono',
};
export function diaTipo(c: Clima, e: Estacao): DiaTipo {
  const [dia, meses] = MESES[c.lat > 0 ? OPOSTA[e] : e];
  const media = (L: number[]) => meses.reduce((s, m) => s + L[m]!, 0) / 3;
  return { dia, min: media(c.min), max: media(c.max), sol: media(c.sol) };
}
/** Temperatura da rua: mais fria às 6h e mais quente às 15h. */
export function naRua(d: Pick<DiaTipo, 'min' | 'max'>, hora: number): number {
  const h = (hora + 24 - 6) % 24;
  const f = h < 9 ? (1 - Math.cos((h / 9) * Math.PI)) / 2 : (1 + Math.cos(((h - 9) / 15) * Math.PI)) / 2;
  return d.min + (d.max - d.min) * f;
}
