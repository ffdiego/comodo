import { T, type Robo } from '../catalogo';
import type { Item, Peca, Poligono, Ponto, TipoComodo } from '../modelo/tipos';
import { base } from './apoio';
import type { Geometria } from './derivar';
import { RAD, dentro, hit, poly } from './poligonos';
import { limpar } from './robo';

/** Espaço livre que os manuais pedem na frente e de cada lado da base, em cm. */
export const FRENTE = 150;
export const LADOS = 50;
/** Onde a base costuma ficar, do melhor para o pior. */
const ONDE: TipoComodo[] = ['sala', 'circulacao', 'servico', 'cozinha', 'escritorio', 'quarto'];
/** Quantos dos melhores lugares se testam com o robô andando. */
const TESTES = 4;

/** O melhor lugar para a base na casa como ela está: encostada em uma parede, com espaço e longe das portas. */
export function lugarDaBase(G: Geometria, itens: Item[], base0: Item, robo: Robo): Item | null {
  const paredes = [...G.pecas, ...G.blocos].map((p) => p.poly);
  const moveis = ([...itens, ...G.P.fixos] as Peca[])
    .filter((i) => {
      const t = T[i.t];
      return t && ['moveis', 'luz', 'fixo'].includes(t.mod) && !t.f.includes('p') && base(i, itens, G.P.fixos) < 20;
    })
    .map((i) => poly(i));
  const cheio = [...paredes, ...moveis];
  const passagens = G.vaos.flatMap((v) => [
    ...(v.ab.tipo === 'janela' ? [] : [v.poly]),
    ...(v.porta ? [v.porta.arco] : []),
  ]);
  const { w, d } = base0;
  const lugares: { i: Item; nota: number }[] = [];
  for (const c of G.casa) {
    const ordem = ONDE.indexOf(c.tipo);
    if (ordem < 0) continue;
    for (const a of c.areas)
      for (const r of [0, 90, 180, 270]) {
        const n: Ponto = [-Math.round(Math.sin(r * RAD)), Math.round(Math.cos(r * RAD))];
        const comprido = n[1] ? a.l : a.p;
        for (let s = w / 2 + 2; s <= comprido - w / 2 - 2; s += 8) {
          const [x, y] = n[1]
            ? [a.x + s, n[1] > 0 ? a.y + d / 2 : a.y + a.p - d / 2]
            : [n[0] > 0 ? a.x + d / 2 : a.x + a.l - d / 2, a.y + s];
          const faixa = (frente: number, lado: number, larg: number, fundo: number): Poligono =>
            poly({ x: x + n[0] * frente - n[1] * lado, y: y + n[1] * frente + n[0] * lado, r, w: larg, d: fundo });
          // precisa de parede atrás das duas pontas
          const atras = [-1, 1].every((q) => {
            const [px, py] = [
              x - n[0] * (d / 2 + 4) - (n[1] * q * w) / 2.2,
              y - n[1] * (d / 2 + 4) + (n[0] * q * w) / 2.2,
            ];
            return paredes.some((p) => dentro(px, py, p));
          });
          if (!atras) continue;
          const corpo = faixa(0, 0, w, d);
          if (cheio.some((p) => hit(corpo, p)) || passagens.some((p) => hit(faixa(0, 0, w + 20, d + 12), p))) continue;
          /** cm livres a partir da base, em uma direção */
          const livre = (p: Poligono, u: Ponto, meio: number, ate: number) =>
            Math.min(
              ate,
              ...cheio
                .filter((q) => hit(p, q))
                .map((q) => Math.max(0, Math.min(...q.map((o) => (o[0] - x) * u[0] + (o[1] - y) * u[1])) - meio)),
            );
          const frente = livre(faixa(d / 2 + FRENTE / 2, 0, robo.l, FRENTE), n, d / 2, FRENTE);
          const lado = Math.min(
            ...[-1, 1].map((q) =>
              livre(faixa(0, q * (w / 2 + LADOS / 2), LADOS, d), [-n[1] * q, n[0] * q], w / 2, LADOS),
            ),
          );
          lugares.push({
            i: { ...base0, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r },
            nota: frente + lado * 1.5 - ordem * 25,
          });
        }
      }
  }
  let melhor: Item | null = null;
  let mais = 0;
  for (const { i } of lugares.sort((p, q) => q.nota - p.nota).slice(0, TESTES)) {
    const { limpo } = limpar(G, [...itens, i], i, robo);
    // os primeiros têm mais espaço: só perdem para quem limpa bem mais
    if (limpo > mais * 1.1) [melhor, mais] = [i, limpo];
  }
  return melhor;
}
