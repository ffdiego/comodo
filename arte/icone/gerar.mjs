// O ícone parece um modelo 3D, mas é um desenho leve: um cômodo em corte, com janela, poltrona, luminária e planta.
// Este arquivo tem as medidas das peças e as projeta em SVG. Nada disto roda no aplicativo, que só mostra a imagem.
//   node arte/icone/gerar.mjs
// Medidas: x para a direita, y para a esquerda (os dois na direção de quem olha), z para cima. O piso tem 10 x 10.
import { writeFileSync } from 'node:fs';

const LUZ = norma([-0.5, 0.35, 0.8]);
/** direção do sol que entra pela janela e faz as sombras no piso */
const SOL = [1, 0.28, -1.25];

function norma(v) {
  const m = Math.hypot(...v);
  return v.map((k) => k / m);
}
const menos = (a, b) => a.map((k, i) => k - b[i]);
const vezes = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tela = ([x, y, z]) => [(x - y) * Math.cos(Math.PI / 6), (x + y) / 2 - z];

/** Cor da face conforme a luz: clareia para o branco, escurece para o azul da marca. */
function tom(hex, n) {
  const k = vezes(n, LUZ),
    f = k > 0.55 ? (k - 0.55) * 0.55 : (0.55 - k) * -0.42,
    alvo = f > 0 ? [255, 255, 255] : [22, 22, 84],
    c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (
    '#' +
    c
      .map((v, i) =>
        Math.round(v + (alvo[i] - v) * Math.abs(f))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Sólido convexo: pontos e faces. As faces são viradas para fora aqui, então a ordem dos pontos não importa. */
function solido(cor, pontos, faces) {
  const meio = [0, 1, 2].map((i) => pontos.reduce((s, p) => s + p[i], 0) / pontos.length);
  return {
    pontos,
    faces: faces.map((f) => {
      const P = f.map((i) => pontos[i]);
      let n = norma(cruz(menos(P[1], P[0]), menos(P[2], P[0])));
      if (vezes(n, menos(P[0], meio)) < 0) n = n.map((k) => -k);
      return { P, n, cor };
    }),
  };
}
/** Prisma de base e topo quaisquer, com o mesmo número de pontos. */
function prisma(cor, baixo, cima) {
  const n = baixo.length,
    L = baixo.map((_, i) => i);
  return solido(
    cor,
    [...baixo, ...cima],
    [L, L.map((i) => i + n), ...L.map((i) => [i, (i + 1) % n, ((i + 1) % n) + n, i + n])],
  );
}
/** Caixa. `afina` encolhe o topo, para não parecer um bloco reto. */
function caixa(cor, x, y, z, l, p, h, afina = 0) {
  const r = (z, a) => [
    [x + a, y + a, z],
    [x + l - a, y + a, z],
    [x + l - a, y + p - a, z],
    [x + a, y + p - a, z],
  ];
  return prisma(cor, r(z, 0), r(z + h, afina));
}
const roda = (x, y, z, r, n, giro = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = giro + (i / n) * 2 * Math.PI;
    return [x + r * Math.cos(a), y + r * Math.sin(a), z];
  });
const tronco = (cor, x, y, z, r0, r1, h, n, giro) =>
  prisma(cor, roda(x, y, z, r0, n, giro), roda(x, y, z + h, r1, n, giro));
/** Copa da planta: dois anéis tortos e duas pontas, só com triângulos. */
function copa(cor, x, y, z, r, h) {
  const a = roda(x, y, z + h * 0.32, r, 5, 0.3),
    b = roda(x, y, z + h * 0.68, r * 0.86, 5, 0.3 + Math.PI / 5),
    F = [];
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    F.push([10, i, j], [i, j, 5 + i], [j, 5 + i, 5 + j], [11, 5 + i, 5 + j]);
  }
  return solido(cor, [...a, ...b, [x, y, z], [x, y, z + h]], F);
}

const COR = {
  piso: '#f0b765',
  parede: '#8fa6ff',
  poltrona: '#ff6a4d',
  sol: '#ffe08a',
  metal: '#2a2f5c',
  vaso: '#f4f1ea',
  folha: '#35b57c',
};
const E = 0.9, // espessura de piso e paredes
  H = 8.6; // altura das paredes

/** As peças não se cruzam, então basta desenhar nesta ordem, de trás para a frente. */
function modelo(simples) {
  const casca = [
    caixa(COR.piso, -E, -E, -E, 10 + E, 10 + E, E),
    caixa(COR.parede, -E, -E, 0, 10 + E, E, H),
    caixa(COR.parede, -E, 0, 0, E, 10, H),
  ];
  const planta = [tronco(COR.vaso, 1.75, 1.75, 0, 0.75, 1.05, 1.5, 6), copa(COR.folha, 1.75, 1.75, 1.3, 1.6, 4.3)];
  const luminaria = [
    tronco(COR.metal, 1.5, 8.1, 0, 0.95, 0.8, 0.3, 6),
    tronco(COR.metal, 1.5, 8.1, 0.3, 0.16, 0.16, 4.6, 4),
    tronco('#ffd24a', 1.5, 8.1, 4.4, 1.55, 0.75, 1.9, 6),
  ];
  // virada para o lado y: encosto na parede do fundo
  const k = simples ? 1.12 : 1,
    X = simples ? 3.6 : 4.1,
    Y = simples ? 1 : 1.3,
    c = (x, y, z, l, p, h, a) => caixa(COR.poltrona, X + x * k, Y + y * k, z * k, l * k, p * k, h * k, a);
  const poltrona = [
    c(0.4, 0, 0.5, 4.4, 1.3, 4.1, 0.22),
    c(0, 0.5, 0.5, 1.1, 4.1, 2.5, 0.14),
    c(1.1, 1.2, 0.5, 3, 3.3, 1.5, 0.08),
    c(4.1, 0.5, 0.5, 1.1, 4.1, 2.5, 0.14),
  ];
  return { casca, moveis: simples ? [poltrona] : [planta, poltrona, luminaria] };
}

const JANELA = { y0: 2.7, y1: 6.9, z0: 2.9, z1: 6.9 };

const n2 = (v) => String(+v.toFixed(2));
const poligono = (P, cor, extra = '') =>
  `<path fill="${cor}"${extra} d="M${P.map((p) => tela(p).map(n2).join(' ')).join('L')}Z"/>`;
// quem olha está em (1, 1, 1): só aparece a face virada para lá. O traço da mesma cor fecha a fresta entre vizinhas
const desenhar = (s) =>
  s.faces
    .filter((f) => vezes(f.n, [1, 1, 1]) > 1e-6)
    .map((f) => {
      const c = tom(f.cor, f.n);
      return poligono(f.P, c, ` stroke="${c}"`);
    })
    .join('');

/** Leva o ponto ao piso, pela direção do sol. */
const noPiso = ([x, y, z]) => [x + (SOL[0] * z) / -SOL[2], y + (SOL[1] * z) / -SOL[2], 0];
function contorno(P) {
  const Q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    lado = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    meia = (L) => {
      const o = [];
      for (const p of L) {
        while (o.length > 1 && lado(o.at(-2), o.at(-1), p) <= 0) o.pop();
        o.push(p);
      }
      return o.slice(0, -1);
    };
  return [...meia(Q), ...meia(Q.reverse())];
}
/** Corta no limite do piso. */
function noLimite(P) {
  for (const [i, s, lim] of [
    [0, 1, 0],
    [0, -1, -10],
    [1, 1, 0],
    [1, -1, -10],
  ]) {
    const o = [];
    P.forEach((a, k) => {
      const b = P[(k + 1) % P.length],
        da = a[i] * s - lim,
        db = b[i] * s - lim;
      if (da >= 0) o.push(a);
      if (da * db < 0) o.push(a.map((v, j) => v + ((b[j] - v) * da) / (da - db)));
    });
    P = o;
  }
  return P;
}

/** O cômodo todo. `simples` é para tamanhos de aba do navegador: menos peças, e maiores. */
function comodo(simples) {
  const { casca, moveis } = modelo(simples),
    { y0, y1, z0, z1 } = JANELA,
    vidro = [
      [0, y0, z0],
      [0, y1, z0],
      [0, y1, z1],
      [0, y0, z1],
    ],
    meio = (y0 + y1) / 2,
    alto = (z0 + z1) / 2,
    m = 0.16,
    f = 0.5;
  return [
    ...casca.map(desenhar),
    poligono(vidro, '#fff3c4'),
    simples
      ? ''
      : poligono(
          [
            [0, meio - m, z0],
            [0, meio + m, z0],
            [0, meio + m, z1],
            [0, meio - m, z1],
          ],
          '#ffffff',
        ) +
        poligono(
          [
            [0, y0, alto - m],
            [0, y1, alto - m],
            [0, y1, alto + m],
            [0, y0, alto + m],
          ],
          '#ffffff',
        ),
    // espessura da parede no vão: recuar f é o mesmo, na tela, que andar f para o lado e f para cima
    poligono(
      [
        [0, y0, z0],
        [0, y1, z0],
        [0, y1, z0 + f],
        [0, y0 + f, z0 + f],
      ],
      '#ffffff',
    ),
    poligono(
      [
        [0, y0, z0],
        [0, y0, z1],
        [0, y0 + f, z1],
        [0, y0 + f, z0 + f],
      ],
      '#c9d4ff',
    ),
    poligono(noLimite(vidro.map(noPiso)), COR.sol),
    // a sombra é da peça inteira, feita sólido por sólido
    `<g opacity=".34">${moveis
      .flat()
      .map((s) => poligono(noLimite(contorno(s.pontos.map(noPiso))), '#5a2a3c'))
      .join('')}</g>`,
    ...moveis.flat().map(desenhar),
  ].join('');
}

// caixa do desenho na tela
const larg = (10 + E) * 2 * Math.cos(Math.PI / 6),
  topo = -(H + E),
  alt = 10 + E - topo;
const grupo = (dentro, escala, cx, cy) =>
  `<g transform="translate(${n2(cx)} ${n2(cy - (topo + alt / 2) * escala)}) scale(${n2(escala)})" stroke-width=".06" stroke-linejoin="round">${dentro}</g>`;
const svg = (dentro) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><title>Cômodo3D</title>${dentro}</svg>\n`;
const cabe = (lado) => lado / Math.max(larg, alt);

const pub = new URL('../../public/', import.meta.url);
// aba do navegador e barra do aplicativo, sem fundo
writeFileSync(new URL('icone.svg', pub), svg(grupo(comodo(true), cabe(500), 256, 256)));
// tela inicial do celular e prévia do link, com todas as peças
writeFileSync(
  new URL('icone-app.svg', import.meta.url),
  svg(`<path fill="#2447c6" d="M0 0h512v512H0z"/>` + grupo(comodo(false), cabe(400), 256, 256)),
);
