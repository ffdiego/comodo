import type { Planta, Ponto, Ponto3 } from '../modelo/tipos';

const RAD = Math.PI / 180;
/** Onde fica a casa. Latitude e longitude em graus, negativas para o sul e o oeste; fuso em horas do UTC. */
export interface Lugar {
  lat: number;
  lon: number;
  fuso: number;
}
export interface PosicaoSol {
  /** graus acima do horizonte; negativa à noite */
  altura: number;
  /** graus a partir do norte, no sentido horário: 90 é leste, 270 é oeste */
  azimute: number;
}

/** Dia do ano, de 1 a 366, de uma data AAAA-MM-DD. */
export function diaDoAno(data: string): number {
  const [a, m, d] = data.split('-').map(Number) as [number, number, number];
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(a, 0, 1)) / 864e5) + 1;
}
/** Declinação do sol em graus e equação do tempo em minutos (série de Fourier de Spencer, usada pela NOAA). */
function anual(dia: number, hora: number): { dec: number; eq: number } {
  const g = ((2 * Math.PI) / 365) * (dia - 1 + (hora - 12) / 24);
  const [c, s, c2, s2, c3, s3] = [g, 2 * g, 3 * g].flatMap((v) => [Math.cos(v), Math.sin(v)]) as number[] as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return {
    dec: (0.006918 - 0.399912 * c + 0.070257 * s - 0.006758 * c2 + 0.000907 * s2 - 0.002697 * c3 + 0.00148 * s3) / RAD,
    eq: 229.18 * (0.000075 + 0.001868 * c - 0.032077 * s - 0.014615 * c2 - 0.040849 * s2),
  };
}
/** Posição do sol. `hora` é a do relógio do lugar, com fração: 14.5 é 14h30. */
export function posicaoDoSol(dia: number, hora: number, l: Lugar): PosicaoSol {
  const { dec, eq } = anual(dia, hora);
  const angulo = (hora * 60 + eq + 4 * l.lon - 60 * l.fuso) / 4 - 180; // 0 ao meio-dia solar
  const [f, d, h] = [l.lat * RAD, dec * RAD, angulo * RAD];
  const leste = -Math.cos(d) * Math.sin(h);
  const norte = Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.cos(h) * Math.sin(f);
  const cima = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(h) * Math.cos(f);
  return {
    altura: Math.asin(Math.max(-1, Math.min(1, cima))) / RAD,
    azimute: (Math.atan2(leste, norte) / RAD + 360) % 360,
  };
}
/** Horas em que o sol nasce e se põe, no relógio do lugar. null onde ele não nasce ou não se põe nesse dia. */
export function nascerEPor(dia: number, l: Lugar): [number, number] | null {
  const { dec, eq } = anual(dia, 12);
  // 0,833 grau: raio do disco e refração do ar
  const c =
    (Math.sin(-0.833 * RAD) - Math.sin(l.lat * RAD) * Math.sin(dec * RAD)) /
    (Math.cos(l.lat * RAD) * Math.cos(dec * RAD));
  if (Math.abs(c) > 1) return null;
  const meioDia = (720 - eq - 4 * l.lon + 60 * l.fuso) / 60;
  const metade = Math.acos(c) / RAD / 15;
  return [meioDia - metade, meioDia + metade];
}

// ---------- na planta ----------
/**
 * Direção de um azimute nos eixos da planta (x para a direita, y para baixo). `norte` é para onde o norte aponta no
 * desenho: 0 é para cima, 90 é para a direita.
 */
export function naPlanta(azimute: number, norte: number): Ponto {
  const a = (azimute + norte) * RAD;
  return [Math.sin(a), -Math.cos(a)];
}
/** Contrário de naPlanta: azimute de uma direção da planta, como a normal de uma fachada. */
export const azimuteDe = ([x, y]: Ponto, norte: number): number =>
  (((Math.atan2(x, -y) / RAD - norte) % 360) + 360) % 360;
/** Vetor de tamanho 1 que aponta para o sol, em x, y e altura. */
export function paraOSol(p: PosicaoSol, norte: number): Ponto3 {
  const [x, y] = naPlanta(p.azimute, norte);
  const c = Math.cos(p.altura * RAD);
  return [x * c, y * c, Math.sin(p.altura * RAD)];
}

export const LADOS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'] as const;
export const ladoDo = (azimute: number): string => LADOS[Math.round(azimute / 45) % 8]!;

/** Usado enquanto a planta não diz onde fica. */
export const LUGAR_PADRAO: Lugar & { nome: string } = { nome: 'Brasília', lat: -15.78, lon: -47.93, fuso: -3 };
export const lugarDa = (p: Planta): Lugar & { nome: string } => p.lugar ?? LUGAR_PADRAO;
export const norteDa = (p: Planta): number => p.norte ?? 0;
