import type { Planta } from '../modelo/tipos';
import type { Lugar } from './posicao';

export type Cidade = Lugar & { nome: string };
/** Capitais do Brasil. O fuso é o de hoje, sem horário de verão. */
export const CIDADES: Cidade[] = (
  [
    ['Aracaju', -10.91, -37.07, -3],
    ['Belém', -1.46, -48.5, -3],
    ['Belo Horizonte', -19.92, -43.94, -3],
    ['Boa Vista', 2.82, -60.67, -4],
    ['Brasília', -15.78, -47.93, -3],
    ['Campo Grande', -20.44, -54.65, -4],
    ['Cuiabá', -15.6, -56.1, -4],
    ['Curitiba', -25.43, -49.27, -3],
    ['Florianópolis', -27.6, -48.55, -3],
    ['Fortaleza', -3.72, -38.54, -3],
    ['Goiânia', -16.68, -49.25, -3],
    ['João Pessoa', -7.12, -34.86, -3],
    ['Macapá', 0.03, -51.07, -3],
    ['Maceió', -9.67, -35.74, -3],
    ['Manaus', -3.12, -60.02, -4],
    ['Natal', -5.79, -35.21, -3],
    ['Palmas', -10.18, -48.33, -3],
    ['Porto Alegre', -30.03, -51.23, -3],
    ['Porto Velho', -8.76, -63.9, -4],
    ['Recife', -8.05, -34.88, -3],
    ['Rio Branco', -9.97, -67.81, -5],
    ['Rio de Janeiro', -22.91, -43.17, -3],
    ['Salvador', -12.97, -38.5, -3],
    ['São Luís', -2.53, -44.3, -3],
    ['São Paulo', -23.55, -46.63, -3],
    ['Teresina', -5.09, -42.8, -3],
    ['Vitória', -20.32, -40.34, -3],
  ] as [string, number, number, number][]
).map(([nome, lat, lon, fuso]) => ({ nome, lat, lon, fuso }));

/** Fusos que apontam para uma cidade. O Windows não separa os dois Mato Grosso: diz Cuiabá para os dois. */
const DO_FUSO: Record<string, string> = {
  Araguaina: 'Palmas',
  Bahia: 'Salvador',
  Belem: 'Belém',
  Boa_Vista: 'Boa Vista',
  Campo_Grande: 'Campo Grande',
  Cuiaba: 'Campo Grande',
  Fortaleza: 'Fortaleza',
  Maceio: 'Maceió',
  Manaus: 'Manaus',
  Porto_Velho: 'Porto Velho',
  Recife: 'Recife',
  Rio_Branco: 'Rio Branco',
};
/** Cidade provável de quem está usando, pelo fuso do aparelho. Sem pista, Brasília. */
export function cidadeProvavel(fuso = Intl.DateTimeFormat().resolvedOptions().timeZone): Cidade {
  const nome = DO_FUSO[fuso.replace('America/', '')] ?? 'Brasília';
  return CIDADES.find((c) => c.nome === nome)!;
}
/** Onde fica a casa: o que a planta diz ou, sem isso, a cidade provável. */
export const lugarDa = (p: Planta): Cidade => p.lugar ?? cidadeProvavel();
