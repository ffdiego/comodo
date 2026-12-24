import { T } from '../catalogo';
import { colecao, e, prontasDo } from '../estado/loja';
import { faces, RAD, type Geometria } from '../geometria';

/** Giro de costume, com a varanda e a fachada das janelas na frente. */
export const GIRO = -45;
/** Quanto outro lado precisa mostrar a mais para valer a troca. */
const VANTAGEM = 1.35;

let base: unknown[] = [];
const guardados = new Map<string, number>();
/**
 * Lado de onde se vê melhor um cômodo: o que mostra de frente mais quadros, armários e paredes pintadas, somando as
 * decorações prontas dele. É o mesmo para todas, para dar para comparar uma com a outra.
 */
export function giroDe(comodo: string, G: Geometria = e.G): number {
  if (!comodo) return GIRO;
  const c = colecao();
  if (base[0] !== c || base[1] !== G) {
    base = [c, G];
    guardados.clear();
  }
  if (!guardados.has(comodo)) guardados.set(comodo, melhor(comodo, G));
  return guardados.get(comodo)!;
}
function melhor(comodo: string, G: Geometria): number {
  const lados = faces(G).filter((f) => f.comodo === comodo);
  const pontos = (az: number) => {
    const [x, y] = [Math.sin(az * RAD), Math.cos(az * RAD)];
    let n = 0;
    for (const d of prontasDo(comodo)) {
      for (const i of d.itens) {
        const t = T[i.t]!;
        const alto = i.h ?? t.h;
        if (t.mod !== 'moveis' || !(t.f.includes('w') || alto > 120)) continue;
        if (-Math.sin(i.r * RAD) * x + Math.cos(i.r * RAD) * y > 0.1) n += i.w * alto;
      }
      for (const f of lados)
        if (d.acab[`${f.dono}@${comodo}`] && f.n[0] * x + f.n[1] * y > 0.1)
          n += Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) * 20;
    }
    return n;
  };
  const [az, n] = [45, 135, -135].map((a) => [a, pontos(a)] as const).reduce((a, b) => (b[1] > a[1] ? b : a));
  return n > pontos(GIRO) * VANTAGEM ? az : GIRO;
}
