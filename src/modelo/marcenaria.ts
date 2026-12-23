import type { Coluna, Frente, Nicho } from './tipos';

/** Menor largura de coluna e menor altura de vão, em cm. */
export const MENOR = 10;
export const MAX_PARTES = 8;
/** Rodapé recuado de quem fica no chão. */
export const RODAPE = 8;
/** Espessura da chapa. */
export const CHAPA = 1.8;
export const FRENTES: [Frente, string][] = [
  ['porta', 'Com porta'],
  ['vazado', 'Vazado'],
];
export const nicho = (f: Frente, a = 1): Nicho => ({ a, f });
export const coluna = (l: number, ...v: Nicho[]): Coluna => ({ l, v: v.length ? v : [nicho('porta')] });

/** Transforma proporções em trechos [começo, fim] que somam `total`. */
function repartir(pesos: number[], total: number): [number, number][] {
  const soma = pesos.reduce((s, p) => s + p, 0) || 1;
  let x = 0;
  return pesos.map((p) => [x, (x += (p / soma) * total)]);
}
/** Vão já em cm: x a partir da esquerda de quem olha de frente, z a partir da base do armário. */
export interface VaoMedido {
  c: number;
  k: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  v: Nicho;
}
/** Todos os vãos de um armário de largura w e altura h, de cima para baixo em cada coluna. */
export const vaosDoArmario = (arm: Coluna[], w: number, h: number, pe: number): VaoMedido[] =>
  repartir(
    arm.map((c) => c.l),
    w,
  ).flatMap(([x0, x1], c) =>
    repartir(
      arm[c]!.v.map((v) => v.a),
      h - pe,
    ).map(([a, b], k) => ({ c, k, x0, x1, z0: h - b, z1: h - a, v: arm[c]!.v[k]! })),
  );

/** Põe a parte k com `cm`; a vizinha cede ou recebe a diferença, e o total não muda. */
export function medir(pesos: number[], total: number, k: number, cm: number): number[] {
  const r = repartir(pesos, total).map(([a, b]) => b - a);
  const viz = k + 1 < r.length ? k + 1 : k - 1;
  if (viz < 0) return r;
  const junto = r[k]! + r[viz]!;
  const novo = Math.min(Math.max(cm, MENOR), Math.max(MENOR, junto - MENOR));
  r[k] = novo;
  r[viz] = junto - novo;
  return r.map((v) => Math.round(v * 10) / 10);
}
const trocar = <X>(L: X[], k: number, ...por: X[]): X[] => [...L.slice(0, k), ...por, ...L.slice(k + 1)];

/** Divide a coluna c em duas iguais. */
export function maisColuna(arm: Coluna[], c: number): Coluna[] {
  const q = arm[c]!;
  if (arm.length >= MAX_PARTES) return arm;
  const meia = () => ({ l: q.l / 2, v: q.v.map((v) => ({ ...v })) });
  return trocar(arm, c, meia(), meia());
}
/** Divide o vão k da coluna c em dois, um em cima do outro. */
export function maisVao(arm: Coluna[], c: number, k: number): Coluna[] {
  const q = arm[c]!;
  const v = q.v[k]!;
  if (q.v.length >= MAX_PARTES) return arm;
  return trocar(arm, c, { ...q, v: trocar(q.v, k, { ...v, a: v.a / 2 }, { ...v, a: v.a / 2 }) });
}
/** Tira a coluna c; a vizinha fica com o espaço. */
export function menosColuna(arm: Coluna[], c: number): Coluna[] {
  if (arm.length < 2) return arm;
  const viz = c ? c - 1 : 1;
  return trocar(arm, viz, { ...arm[viz]!, l: arm[viz]!.l + arm[c]!.l }).filter((_, j) => j !== c);
}
/** Tira o vão k; o vizinho fica com o espaço. */
export function menosVao(arm: Coluna[], c: number, k: number): Coluna[] {
  const q = arm[c]!;
  if (q.v.length < 2) return arm;
  const viz = k ? k - 1 : 1;
  const v = trocar(q.v, viz, { ...q.v[viz]!, a: q.v[viz]!.a + q.v[k]!.a }).filter((_, j) => j !== k);
  return trocar(arm, c, { ...q, v });
}
export const mudarVao = (arm: Coluna[], c: number, k: number, o: Partial<Nicho>): Coluna[] =>
  trocar(arm, c, { ...arm[c]!, v: trocar(arm[c]!.v, k, { ...arm[c]!.v[k]!, ...o }) });

const positivo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
/** Aproveita divisões que vieram de um arquivo. Sem nada que sirva, devolve undefined. */
export function limparArmario(v: unknown): Coluna[] | undefined {
  if (!Array.isArray(v)) return;
  const r = v.slice(0, MAX_PARTES).flatMap((c: Partial<Coluna> | null): Coluna[] => {
    if (!c || !positivo(c.l) || !Array.isArray(c.v)) return [];
    const vaos = c.v
      .slice(0, MAX_PARTES)
      .filter((q) => q && positivo(q.a) && FRENTES.some(([f]) => f === q.f))
      .map((q) => nicho(q.f, q.a));
    return vaos.length ? [{ l: c.l, v: vaos }] : [];
  });
  return r.length ? r : undefined;
}

/** Descrição para levar ao marceneiro: largura de cada coluna e os vãos dela, de cima para baixo. */
export function descreverArmario(arm: Coluna[], w: number, h: number, pe: number): string {
  const L = vaosDoArmario(arm, w, h, pe);
  return arm
    .map((_, c) => {
      const v = L.filter((q) => q.c === c);
      const partes = v.map((q) => `${q.v.f === 'porta' ? 'com porta' : 'vazado'} ${Math.round(q.z1 - q.z0)}`);
      return `coluna de ${Math.round(v[0]!.x1 - v[0]!.x0)} cm: ${partes.join(', ')}`;
    })
    .join('; ');
}
