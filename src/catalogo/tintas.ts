/** Cor da parede sem pintura. */
export const BRANCA = '#ece8e1';
export const CIMENTO = '#8f8f91';

/** Acabamentos de parede: '' tira a pintura, 'k' é cimento queimado, o resto é cor lisa. */
export const TINTAS: [string, string][] = [
  ['', 'Branca'],
  ['k', 'Cimento queimado'],
  ['#e3dac6', 'Areia clara'],
  ['#d3bd9c', 'Areia'],
  ['#c3c4c6', 'Cinza claro'],
  ['#7d8086', 'Cinza médio'],
  ['#44474e', 'Grafite'],
  ['#25262b', 'Preta'],
  ['#b4634a', 'Terracota'],
  ['#c08a7c', 'Rosa queimado'],
  ['#c89a3c', 'Mostarda'],
  ['#868c69', 'Verde oliva'],
  ['#3e5548', 'Verde escuro'],
  ['#2e5563', 'Azul petróleo'],
  ['#8ea3b5', 'Azul acinzentado'],
];
export const nomeDaTinta = (v: string): string => TINTAS.find(([k]) => k === v)?.[1] ?? 'Outra cor';
/** Cor para mostrar uma tinta na tela. */
export const corDaTinta = (v: string): string => (v === 'k' ? CIMENTO : v || BRANCA);

type Acabamentos = Record<string, string>;
export const chaveDaFace = (dono: string, comodo: string): string => `${dono}@${comodo}`;
/** Tinta de uma face. A chave só com o id da parede vale para os dois lados e perde para a do lado. */
export function tintaDaFace(acab: Acabamentos, dono: string, comodo: string): string {
  const v = acab[chaveDaFace(dono, comodo)] ?? acab[dono] ?? '';
  return v === BRANCA ? '' : v;
}
/** Pinta uma face. Tirar a pintura de um lado não mexe no outro. */
export function pintarFace(acab: Acabamentos, dono: string, comodo: string, tinta: string): void {
  const k = chaveDaFace(dono, comodo);
  if (tinta) acab[k] = tinta;
  else if (acab[dono]) acab[k] = BRANCA;
  else delete acab[k];
}
