/** Robô aspirador que dá para comparar com a casa. Medidas em cm. */
export interface Robo {
  id: string;
  nome: string;
  /** diâmetro */
  l: number;
  /** altura com a torre, quando ela não recolhe */
  h: number;
  /** faz o mapa da casa e anda em linhas; sem mapa, vai batendo e voltando */
  mapa: boolean;
  /** o que pesa na escolha */
  nota: string;
}
/** Modelos vendidos no Brasil em dezembro de 2026, com as medidas dos fabricantes. O primeiro é o que vem escolhido. */
export const ROBOS: Robo[] = [
  { id: 's40c', nome: 'Xiaomi S40C', l: 34, h: 9.7, mapa: true, nota: 'volta sozinho para a base' },
  { id: 'q7l5', nome: 'Roborock Q7 L5+', l: 32.5, h: 9.9, mapa: true, nota: 'a base esvazia o pó' },
  {
    id: 'slim',
    nome: 'Roborock Qrevo Slim',
    l: 35,
    h: 8.2,
    mapa: true,
    nota: 'sem torre; a base esvazia o pó e lava o pano',
  },
  { id: 'w90', nome: 'WAP Robot W90', l: 28.5, h: 8, mapa: false, nota: 'sem mapa e sem base: recarrega no cabo' },
];
export const roboDe = (id: string | undefined): Robo => ROBOS.find((r) => r.id === id) ?? ROBOS[0]!;
/** Peças do catálogo que são a base de um robô. */
export const ehRobo = (i: { t: string }) => i.t === 'robo' || i.t === 'roboe';
