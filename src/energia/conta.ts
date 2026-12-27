import { T, wattsBase } from '../catalogo';
import { ESTACOES, costumaTerAr, type Estacao } from '../conforto';
import type { Zona } from '../conforto/modelo';
import type { Item, Planta } from '../modelo/tipos';
import { BANDEIRAS, IMPOSTOS, TARIFA } from './tarifa';

export const DIAS = 30;

/** Número que a pessoa pode trocar. `v` é o que vale agora. */
export interface Campo {
  chave: string;
  nome: string;
  padrao: number;
  v: number;
  max: number;
  passo: number;
  /** quando são só algumas escolhas */
  opcoes?: [number, string][];
}
export interface Linha {
  id: string;
  nome: string;
  nota: string;
  /** por mês, nesta estação */
  kwh: number;
  campos: Campo[];
}
/** kWh de calor que o ar tira de um cômodo em um dia. Vem da simulação do conforto. */
export type Frio = (comodo: string, horario: [number, number], graus: number, estacao: Estacao) => number;

export interface Entrada {
  planta: Pick<Planta, 'fixos'>;
  zonas: Pick<Zona, 'id' | 'nome' | 'tipo' | 'ar' | 'trabalho'>[];
  itens: Item[];
  /** o que a pessoa informou */
  usos: Record<string, number>;
  frio: Frio;
}

const campo =
  (usos: Record<string, number>) =>
  (chave: string, nome: string, padrao: number, max: number, passo = 1, opcoes?: Campo['opcoes']): Campo => {
    const c: Campo = { chave, nome, padrao, max, passo, v: Math.min(max, usos[chave] ?? padrao) };
    return opcoes ? { ...c, opcoes } : c;
  };

/** Das `de` horas, por `horas` horas. */
export const horarioDe = (de: number, horas: number): [number, number] =>
  horas >= 24 ? [0, 24] : [de, (de + horas) % 24];
/** Quando o ar costuma ligar: à noite no quarto, à tarde em quem trabalha, no fim do dia na sala. */
export const ligaAs = (z: Pick<Zona, 'tipo' | 'trabalho'>): number => (z.trabalho ? 13 : z.tipo === 'quarto' ? 22 : 18);

/** Aparelhos que só entram quando estão na decoração: minutos por dia e o nome na conta. */
const CURTOS: [string, string, number][] = [
  ['micro', 'Micro-ondas', 10],
  ['airf', 'Air fryer', 15],
  ['espr', 'Máquina de espresso', 15],
];

export interface Geral {
  tarifa: Campo;
  bandeira: Campo;
  iluminacao: Campo;
  idrs: Campo;
  ventilador: Campo;
  chuveiro: Campo;
  computador: Campo;
  tv: Campo;
}
/** O que vale para o ano todo e quase nunca muda. */
export function gerais(usos: Record<string, number>): Geral {
  const c = campo(usos);
  return {
    tarifa: c('tarifa', 'kWh, com impostos (R$)', TARIFA, 5, 0.01),
    bandeira: c(
      'bandeira',
      'Bandeira',
      0,
      3,
      1,
      BANDEIRAS.map(([n], k) => [k, n]),
    ),
    iluminacao: c('iluminacao', 'Iluminação pública (R$)', 0, 500, 0.01),
    idrs: c('idrs', 'Ar-condicionado', 6, 8, 1, [
      [8, 'Inverter, dos melhores'],
      [6, 'Inverter comum'],
      [3.2, 'Sem inverter'],
    ]),
    ventilador: c('w.ventilador', 'Ventilador (W)', 120, 500),
    chuveiro: c('w.chuveiro', 'Chuveiro (W)', 5500, 9000, 100),
    computador: c('w.computador', 'Computador (W)', 150, 1500),
    tv: c('w.tv', 'TV (W)', 100, 1000),
  };
}
/** Quanto custa um kWh, com a bandeira. */
export const precoDoKwh = (g: Geral): number => g.tarifa.v + (BANDEIRAS[g.bandeira.v]?.[1] ?? 0) * IMPOSTOS;
export const eletricos = (calor: number, g: Geral): number => calor / Math.max(1, g.idrs.v);

const h = (n: number) => `${n % 24}h`;
/** Consumo do mês em uma estação, por aparelho. */
export function consumo({ planta, zonas, itens, usos, frio }: Entrada, est: Estacao): Linha[] {
  const c = campo(usos);
  const g = gerais(usos);
  const L: Linha[] = [];
  const tem = (...t: string[]) => itens.some((i) => t.includes(i.t));
  const mes = (w: number, horas: number) => (w * horas * DIAS) / 1000;
  const linha = (id: string, nome: string, nota: string, kwh: number, ...campos: Campo[]) =>
    L.push({ id, nome, nota, kwh, campos });
  const inverno = est === 'inverno';

  const comAr = zonas.filter((z) => z.ar);
  if (comAr.length) {
    const graus = c('graus', 'Temperatura (°C)', 24, 28);
    graus.v = Math.max(16, graus.v);
    const horas = comAr.map((z) => {
      const padrao = inverno ? 0 : z.trabalho ? 4 : z.tipo === 'quarto' ? 8 : 0;
      return c(`ar.${z.id}.${est}`, `${z.nome} (h por dia)`, padrao, 24);
    });
    let calor = 0;
    const quando: string[] = [];
    comAr.forEach((z, k) => {
      const n = Math.round(horas[k]!.v);
      if (!n) return;
      const de = ligaAs(z);
      calor += frio(z.id, horarioDe(de, n), graus.v, est);
      quando.push(`${z.nome} ${n >= 24 ? 'o dia todo' : `das ${h(de)} às ${h(de + n)}`}`);
    });
    linha('ar', 'Ar-condicionado', quando.join(', ') || 'desligado', eletricos(calor, g) * DIAS, ...horas, graus);
  }
  const vento = zonas
    .filter((z) => costumaTerAr(z.tipo))
    .map((z) => c(`vento.${z.id}.${est}`, `${z.nome} (h por dia)`, !inverno && z.tipo === 'sala' ? 4 : 0, 24, 0.5));
  if (vento.length) {
    const horas = vento.reduce((s, v) => s + v.v, 0);
    linha('vento', 'Ventilador', `${g.ventilador.v} W`, mes(g.ventilador.v, horas), ...vento);
  }
  if (planta.fixos.some((f) => f.t === 'fxbox')) {
    const minutos = c('banho', 'Minutos por dia', 10, 240);
    const posicao = c(`agua.${est}`, 'Água', inverno ? 100 : 60, 100, 1, [
      [100, 'Quente'],
      [60, 'Morna'],
      [0, 'Fria'],
    ]);
    const w = (g.chuveiro.v * posicao.v) / 100;
    linha('banho', 'Chuveiro', `${w.toLocaleString('pt-BR')} W`, mes(w, minutos.v / 60), minutos, posicao);
  }

  // daqui para baixo, igual o ano todo
  const gela = c('geladeira', 'kWh por mês, da etiqueta', 45, 200);
  linha('geladeira', 'Geladeira', 'ligada o tempo todo', gela.v, gela);
  if (itens.some((i) => ['desk', 'gabg', 'bent', 'minipc'].includes(i.t)) || zonas.some((z) => z.trabalho)) {
    const horas = c('computador', 'Horas por dia', 8, 24, 0.5);
    linha('computador', 'Computador', `${g.computador.v} W`, mes(g.computador.v, horas.v), horas);
  }
  if (tem('rack', 'tvp', 'crt', 'projt')) {
    const horas = c('tv', 'Horas por dia', 3, 24, 0.5);
    linha('tv', 'TV', `${g.tv.v} W`, mes(g.tv.v, horas.v), horas);
  }
  const watts = itens.reduce((s, i) => s + (T[i.t]?.mod === 'luz' ? (i.pw ?? wattsBase(i.t)) : 0), 0);
  if (watts) {
    const horas = c('luzes', 'Horas por dia, cada uma', 3, 24, 0.5);
    linha('luzes', 'Luzes', `${watts} W com todas acesas`, mes(watts, horas.v), horas);
  }
  const vezes = c('roupa', 'Lavagens por semana', 3, 30);
  linha('roupa', 'Máquina de lavar', 'com água fria, sem secar', (vezes.v * 0.5 * DIAS) / 7, vezes);
  for (const [t, nome, padrao] of CURTOS)
    if (tem(t)) {
      const minutos = c(`min.${t}`, 'Minutos por dia', padrao, 600);
      const { va } = T[t]!.tom!;
      linha(t, nome, `${va.toLocaleString('pt-BR')} W`, mes(va, minutos.v / 60), minutos);
    }
  const outros = c('outros', 'kWh por mês', 15, 1000);
  linha('outros', 'Outros', 'roteador, ferro, carregadores, aparelhos em espera', outros.v, outros);
  return L;
}

export interface Mes {
  linhas: Linha[];
  kwh: number;
  reais: number;
}
export function mesDe(x: Entrada, est: Estacao): Mes {
  const linhas = consumo(x, est);
  const g = gerais(x.usos);
  const kwh = linhas.reduce((s, l) => s + l.kwh, 0);
  return { linhas, kwh, reais: kwh * precoDoKwh(g) + g.iluminacao.v };
}
/** Média dos meses do ano: as quatro estações têm três meses cada. */
export const mediaDoAno = (x: Entrada): number =>
  ESTACOES.reduce((s, [v]) => s + mesDe(x, v).reais, 0) / ESTACOES.length;
