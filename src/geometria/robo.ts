import { M, T, type Robo } from '../catalogo';
import type { Pincel } from '../catalogo/modelos';
import type { Item, Peca, Poligono, Ponto } from '../modelo/tipos';
import { base, trocadas } from './apoio';
import type { Geometria } from './derivar';
import { RAD, bb, dentro, poly } from './poligonos';

/** Lado do quadradinho em que o piso é dividido, em cm. */
export const PASSO = 2;
/** O móvel precisa ser um pouco mais alto que o robô para ele não raspar. */
export const FOLGA_ALTURA = 1;
/** Tapete e soleira até esta altura ele sobe. */
const DEGRAU = 2;
/**
 * Minutos por m² de robô com mapa: o normal, o rápido e o lento. A média de testes é 0,70 m² por minuto (Vacuum Wars),
 * e robôs parecidos ficam entre 0,62 e 0,83. Sem mapa ele repassa os mesmos lugares; o dobro ao triplo é estimativa.
 */
const RITMO = { mapa: [1.2, 1.6], semMapa: [2.8, 4.3] } as const;

export interface PisoDoRobo {
  /** colunas e linhas, a partir de (x0, y0) */
  nx: number;
  ny: number;
  x0: number;
  y0: number;
  /** 0 fora ou ocupado, 1 piso livre que ele não alcança, 2 piso limpo */
  piso: Uint8Array;
  /** número do cômodo em G.casa, mais 1; 0 é vão de porta ou fora */
  onde: Uint8Array;
}
export interface Limpeza extends PisoDoRobo {
  /** ele consegue sair da base */
  sai: boolean;
  /** m² limpos e m² de piso livre, sem as varandas */
  limpo: number;
  livre: number;
  /** m² limpos e livres de cada cômodo; as varandas não entram */
  comodos: { id: string; nome: string; limpo: number; livre: number }[];
  /** móveis altos do chão, mas não o bastante, e o vão de cada um */
  baixos: { id: string; nome: string; vao: number }[];
  /** do mais rápido ao mais lento, em minutos */
  minutos: [number, number];
}

interface Parte {
  p: Poligono;
  z0: number;
  z1: number;
  redonda: boolean;
  /** fração da peça que esta parte cobre */
  parte: number;
}
/** As partes do modelo 3D de uma peça, vistas de cima. É daí que saem os pés e o vão embaixo dela. */
function partes(i: Peca, z: number): Parte[] {
  const r: Parte[] = [];
  const c = Math.cos(i.r * RAD),
    s = Math.sin(i.r * RAD);
  const area = i.w * i.d || 1;
  const por = (q: Ponto[], z0: number, z1: number, a: number, redonda = false) =>
    r.push({
      redonda,
      p: q.map(([x, y]): Ponto => [i.x + x * c - y * s, i.y + x * s + y * c]),
      z0: z + Math.min(z0, z1),
      z1: z + Math.max(z0, z1),
      parte: a / area,
    });
  const caixa = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    por(
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      z0,
      z1,
      Math.abs((x1 - x0) * (y1 - y0)),
    );
  const b: Pincel = {
    cx: caixa,
    // vidro sem espessura ganha 1 cm
    vd: (x0, x1, y0, y1, z0, z1) => caixa(x0 - 0.5, x1 + 0.5, y0 - 0.5, y1 + 0.5, z0, z1),
    ci: (x, y, z0, z1, r0, r1, _c, _m, achata = 1) => {
      const R = Math.max(r0, r1);
      const q = Array.from({ length: 12 }, (_, k): Ponto => {
        const a = (k * Math.PI) / 6;
        return [x + Math.cos(a) * R, y + Math.sin(a) * R * achata];
      });
      por(q, z0, z1, Math.PI * R * R * achata, true);
    },
    im: () => {},
    qd: () => {},
  };
  M[i.t]?.(b, i.w / 2, i.d / 2, i.h || T[i.t]!.h, '#ffffff', i);
  return r;
}

/** Quadrado da distância de cada casa até a casa marcada mais próxima (Felzenszwalb e Huttenlocher). */
function distancias(marcada: (k: number) => boolean, nx: number, ny: number): Float64Array {
  const LONGE = 1e9;
  const D = new Float64Array(nx * ny);
  for (let k = 0; k < D.length; k++) D[k] = marcada(k) ? 0 : LONGE;
  const n = Math.max(nx, ny);
  const f = new Float64Array(n),
    v = new Int32Array(n),
    z = new Float64Array(n + 1);
  const linha = (ini: number, salto: number, m: number) => {
    for (let q = 0; q < m; q++) f[q] = D[ini + q * salto]!;
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < m; q++) {
      const corte = () => (f[q]! + q * q - f[v[k]!]! - v[k]! * v[k]!) / (2 * q - 2 * v[k]!);
      let s = corte();
      while (s <= z[k]!) {
        k--;
        s = corte();
      }
      v[++k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < m; q++) {
      while (z[k + 1]! < q) k++;
      D[ini + q * salto] = (q - v[k]!) ** 2 + f[v[k]!]!;
    }
  };
  for (let x = 0; x < nx; x++) linha(x, nx, ny);
  for (let y = 0; y < ny; y++) linha(y * nx, 1, nx);
  return D;
}

/**
 * Por onde um robô que sai da base passa, e quanto tempo leva. Portas internas contam como abertas, e a de entrada, como
 * fechada. A porta de vidro barra: o trilho dela costuma ser alto demais.
 */
export function limpar(G: Geometria, itens: Item[], doca: Item, robo: Robo): Limpeza {
  const [cx0, cy0, cx1, cy1] = G.caixa;
  const x0 = cx0 - PASSO,
    y0 = cy0 - PASSO,
    nx = Math.ceil((cx1 - cx0) / PASSO) + 2,
    ny = Math.ceil((cy1 - cy0) / PASSO) + 2;
  const centro = (k: number): Ponto => [x0 + ((k % nx) + 0.5) * PASSO, y0 + (Math.floor(k / nx) + 0.5) * PASSO];
  const casa = (x: number, y: number) => {
    const i = Math.floor((x - x0) / PASSO),
      j = Math.floor((y - y0) / PASSO);
    return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
  };
  /** Chama f em cada quadradinho dentro do contorno. */
  const cobrir = (p: Poligono, f: (k: number) => void) => {
    const [a, b, c, d] = bb(p);
    const reto = p.every((q, k) => q[0] === p[(k + 1) % p.length]![0] || q[1] === p[(k + 1) % p.length]![1]);
    // peça mais fina que uma casa não pode sumir entre os centros
    if (c - a < PASSO || d - b < PASSO)
      for (let x = a; x <= c + 0.01; x += Math.max(0.5, Math.min(PASSO, c - a) / 2))
        for (let y = b; y <= d + 0.01; y += Math.max(0.5, Math.min(PASSO, d - b) / 2)) {
          const k = casa(x, y);
          if (k >= 0) f(k);
        }
    for (let y = Math.floor((b - y0) / PASSO); y <= (d - y0) / PASSO; y++)
      for (let x = Math.floor((a - x0) / PASSO); x <= (c - x0) / PASSO; x++) {
        if (x < 0 || y < 0 || x >= nx || y >= ny) continue;
        const k = y * nx + x;
        const [u, v] = centro(k);
        if (reto && p.length === 4 ? u >= a && u <= c && v >= b && v <= d : dentro(u, v, p)) f(k);
      }
  };

  const onde = new Uint8Array(nx * ny);
  G.casa.forEach((c, n) =>
    c.areas.forEach((a) =>
      cobrir(
        [
          [a.x, a.y],
          [a.x + a.l, a.y],
          [a.x + a.l, a.y + a.p],
          [a.x, a.y + a.p],
        ],
        (k) => (onde[k] = n + 1),
      ),
    ),
  );
  const chao = onde.map((n) => (n ? 1 : 0));
  for (const v of G.vaos)
    if ((v.ab.tipo === 'porta' && !v.ab.fechada) || v.ab.tipo === 'vao') cobrir(v.poly, (k) => (chao[k] = 1));
  const tapar = (p: Poligono) => cobrir(p, (k) => (chao[k] = 0));
  for (const p of [...G.pecas, ...G.blocos]) tapar(p.poly);
  for (const { porta, ab } of G.vaos)
    if (porta && !ab.fechada) {
      const [e, a] = [porta.eixo, porta.aberta];
      const L = Math.hypot(a[0] - e[0], a[1] - e[1]) || 1;
      const n: Ponto = [((e[1] - a[1]) / L) * 2, ((a[0] - e[0]) / L) * 2];
      tapar([
        [e[0] - n[0], e[1] - n[1]],
        [a[0] - n[0], a[1] - n[1]],
        [a[0] + n[0], a[1] + n[1]],
        [e[0] + n[0], e[1] + n[1]],
      ]);
    }

  const novas = trocadas(itens, G.P.fixos);
  const baixos: Limpeza['baixos'] = [];
  const passa = robo.h + FOLGA_ALTURA;
  for (const i of [...itens, ...G.P.fixos] as Peca[]) {
    const t = T[i.t];
    if (!t || !['moveis', 'luz', 'fixo'].includes(t.mod) || t.f.includes('p') || novas.has(i.id)) continue;
    if (i.t === 'fxbox') {
      tapar(poly(i)); // área molhada
      continue;
    }
    const z = base(i, itens, G.P.fixos);
    if (z >= passa) continue;
    let vao = Infinity;
    for (const q of partes(i, z)) {
      if (i.id === doca.id && q.redonda) continue; // é ele mesmo, que sai dali
      if (q.z1 <= DEGRAU || q.z0 >= passa) continue;
      tapar(q.p);
      if (q.parte > 0.4) vao = Math.min(vao, q.z0);
    }
    if (t.mod === 'moveis' && vao >= 5 && vao < passa && i.w * i.d >= 2500) baixos.push({ id: i.id, nome: i.n, vao });
  }

  // o centro dele cabe onde não há nada a menos de meio robô; meia casa é a precisão da conta
  const raio = (robo.l / 2 / PASSO - 0.5) ** 2;
  const D = distancias((k) => !chao[k], nx, ny);
  const cabe = (k: number) => k >= 0 && D[k]! >= raio;
  const frente = doca.d / 2 + robo.l / 2 + 3;
  const [sx, sy] = [doca.x - Math.sin(doca.r * RAD) * frente, doca.y + Math.cos(doca.r * RAD) * frente];
  let inicio = -1;
  let perto = 15;
  for (let dy = -14; dy <= 14; dy += PASSO)
    for (let dx = -14; dx <= 14; dx += PASSO) {
      const k = casa(sx + dx, sy + dy);
      if (cabe(k) && Math.hypot(dx, dy) < perto) {
        perto = Math.hypot(dx, dy);
        inicio = k;
      }
    }
  const foi = new Uint8Array(nx * ny);
  if (inicio >= 0) {
    const fila = [inicio];
    foi[inicio] = 1;
    for (let k = fila.pop(); k != null; k = fila.pop())
      for (const v of [k - 1, k + 1, k - nx, k + nx])
        if (v >= 0 && v < foi.length && !foi[v] && cabe(v)) {
          foi[v] = 1;
          fila.push(v);
        }
  }
  const R = distancias((k) => !!foi[k], nx, ny);
  const alcance = (robo.l / 2 / PASSO) ** 2;
  const piso = chao.map((c, k) => (!c ? 0 : inicio >= 0 && R[k]! <= alcance ? 2 : 1));

  const m2 = PASSO ** 2 / 1e4;
  const comodos = G.casa.map((c) => ({ id: c.id, nome: c.nome, limpo: 0, livre: 0 }));
  piso.forEach((v, k) => {
    const c = comodos[onde[k]! - 1];
    if (!c || !v) return;
    c.livre += m2;
    if (v === 2) c.limpo += m2;
  });
  // a varanda em que ele não chega fica sem cor na planta: ele não foi feito para ela
  const semCor = new Set(G.casa.flatMap((c, n) => (c.tipo === 'varanda' && !comodos[n]!.limpo ? [n + 1] : [])));
  piso.forEach((_, k) => semCor.has(onde[k]!) && (piso[k] = 0));
  const dentroDeCasa = comodos.filter((_, n) => G.casa[n]!.tipo !== 'varanda');
  const soma = (f: 'limpo' | 'livre') => dentroDeCasa.reduce((s, c) => s + c[f], 0);
  const limpo = soma('limpo');
  const [rapido, lento] = robo.mapa ? RITMO.mapa : RITMO.semMapa;
  return {
    nx,
    ny,
    x0,
    y0,
    piso,
    onde,
    sai: inicio >= 0,
    limpo,
    livre: soma('livre'),
    comodos: dentroDeCasa,
    baixos,
    minutos: [limpo * rapido, limpo * lento],
  };
}
