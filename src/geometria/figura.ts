import type { Item } from '../modelo/tipos';
import { entrada } from './caminhar';
import type { Geometria } from './derivar';
import { RAD } from './poligonos';

/** Onde dá para sentar, em ordem de preferência: tipo, altura do assento e quanto a pessoa vai para a frente. */
const ASSENTOS: [string, number, number][] = [
  ['officeh', 51, 4],
  ['office', 51, 4],
  ['cine', 46, 6],
  ['armp', 42, 6],
  ['arm', 44, 10],
  ['sofa', 44, 10],
  ['sofabed', 44, 10],
  ['sofa3', 44, 10],
  ['lounge', 46, 6],
  ['chair', 47, 2],
  ['bench', 45, 0],
];
const base = { id: 'figura', n: 'Pessoa', w: 46, d: 30 };
/** Uma pessoa de 1,75 m no que está à mostra: sentada, se houver onde, ou de pé no lugar mais livre. */
export function figura(G: Geometria, itens: Item[]): Item | null {
  for (const [t, z, frente] of ASSENTOS) {
    const i = itens.find((q) => q.t === t);
    if (!i) continue;
    // no sofá, senta em uma das almofadas e não no vão entre elas
    const lado = t.startsWith('sofa') ? -i.w / 4 + 6 : 0;
    const [s, c] = [Math.sin(i.r * RAD), Math.cos(i.r * RAD)];
    return { ...base, t: 'sentada', x: i.x + c * lado - s * frente, y: i.y + s * lado + c * frente, r: i.r, h: 88, z };
  }
  const c = [...G.comodos].sort((a, b) => b.area - a.area)[0];
  if (!c) return null;
  const { p, olha } = entrada(G, itens, c);
  return { ...base, t: 'pessoa', x: p[0], y: p[1], r: Math.atan2(-olha[0], olha[1]) / RAD, h: 175, z: 0 };
}
