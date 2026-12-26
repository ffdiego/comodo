import type { Ponto3 } from '../modelo/tipos';
import { posicaoDoSol, paraOSol, type Lugar } from '../sol/posicao';
import type { DiaTipo } from './clima';

/** Sol em um passo do dia. */
export interface Instante {
  /** vetor que aponta para o sol, ou null à noite */
  v: Ponto3 | null;
  /** W/m² de frente para o sol, do céu no chão, e total no chão */
  direto: number;
  difuso: number;
  global: number;
}
/** Quanto sol faz em cada passo de um dia típico, pelas horas de sol (Ångström e Erbs). */
export function solDoDia(d: DiaTipo, l: Lugar, norte: number, passos: number): Instante[] {
  const extra = 1367 * (1 + 0.033 * Math.cos((2 * Math.PI * d.dia) / 365));
  const pos = Array.from({ length: passos }, (_, k) => posicaoDoSol(d.dia, ((k + 0.5) * 24) / passos, l));
  const claras = (pos.filter((p) => p.altura > 0).length * 24) / passos || 1;
  const kt = 0.25 + 0.5 * Math.min(1, d.sol / claras);
  const fd = Math.min(1, 1 + 0.2832 * kt - 2.5557 * kt ** 2 + 0.8448 * kt ** 3);
  return pos.map((p) => {
    if (p.altura <= 0) return { v: null, direto: 0, difuso: 0, global: 0 };
    const s = Math.sin((p.altura * Math.PI) / 180);
    const global = extra * s * kt;
    const difuso = global * fd;
    // com o sol rente ao horizonte o ar filtra quase tudo
    return { v: paraOSol(p, norte), direto: (global - difuso) / Math.max(s, 0.1), difuso, global };
  });
}
