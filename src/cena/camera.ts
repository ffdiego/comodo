import { RAD } from '../geometria';
import type { Caixa, Ponto, Ponto3 } from '../modelo/tipos';

/** Raio que sai da câmera e passa por um pixel. */
export interface Raio {
  o: Ponto3;
  /** aponta para a câmera */
  c: Ponto3;
  /** o raio começa no olho: o que está atrás dele não conta */
  olho?: boolean;
}
/**
 * O que a cena precisa saber de uma câmera: a isométrica, a do corte, que olha de frente, e a de quem anda.
 */
export interface Camera {
  /** matriz 4x4 em colunas, do mundo (cm) para a tela */
  matriz(largura: number, altura: number): Float32Array;
  /** pixels por cm (a 1 cm do olho, na perspectiva), para o tamanho dos brilhos */
  escala(largura: number, altura: number): number;
  /** o lado com esta normal está de costas para a câmera? As paredes desse lado ficam inteiras */
  longe(x: number, y: number): boolean;
  raio(px: number, py: number, largura: number, altura: number): Raio;
  /** quanto vidros e brilhos se adiantam: parte fixa e parte que cai com a distância */
  avanco: Ponto;
}
/** Direita, cima e para trás de quem olha, a partir do giro e da inclinação em graus. */
function eixos(az: number, el: number): { R: Ponto3; U: Ponto3; C: Ponto3 } {
  const ca = Math.cos(az * RAD);
  const sa = Math.sin(az * RAD);
  const ce = Math.cos(el * RAD);
  const se = Math.sin(el * RAD);
  return { R: [ca, -sa, 0], U: [-se * sa, -se * ca, ce], C: [ce * sa, ce * ca, se] };
}

export class CameraIsometrica implements Camera {
  /** giro e inclinação em graus, ponto central e cm visíveis na largura */
  az = -45;
  el = 35.26;
  ct: Ponto3 = [80, 290, 115];
  span = 1115;
  avanco: Ponto = [0.01, 0];
  /** proporção usada para caber na altura */
  constructor(readonly proporcao = 0.76) {}

  eixos() {
    return eixos(this.az, this.el);
  }
  escala(l: number, a: number): number {
    return Math.min(l / this.span, a / (this.span * this.proporcao));
  }
  matriz(l: number, a: number): Float32Array {
    const { R, U, C } = this.eixos();
    const s = this.escala(l, a);
    const linhas = [R.map((v) => (v * 2 * s) / l), U.map((v) => (v * 2 * s) / a), C.map((v) => -v / 3200)];
    const m = new Float32Array(16);
    linhas.forEach((k, j) => {
      for (let i = 0; i < 3; i++) m[i * 4 + j] = k[i]!;
      m[12 + j] = -(k[0]! * this.ct[0] + k[1]! * this.ct[1] + k[2]! * this.ct[2]);
    });
    m[15] = 1;
    return m;
  }
  longe(x: number, y: number): boolean {
    return x * Math.sin(this.az * RAD) + y * Math.cos(this.az * RAD) < -0.02;
  }
  raio(px: number, py: number, l: number, a: number): Raio {
    const s = this.escala(l, a);
    const { R, U, C } = this.eixos();
    const u = (px - l / 2) / s;
    const v = -(py - a / 2) / s;
    return { o: [0, 1, 2].map((k) => this.ct[k]! + R[k]! * u + U[k]! * v) as Ponto3, c: C };
  }
  /** Desloca a vista a partir de c0 e mantém o centro dentro da planta. */
  arrastar(c0: Ponto3, dx: number, dy: number, l: number, a: number, x: Caixa): void {
    const s = this.escala(l, a);
    const { R, U, C } = this.eixos();
    const q = [0, 1, 2].map((k) => c0[k]! - (R[k]! * dx) / s + (U[k]! * dy) / s);
    const t = (115 - q[2]!) / Math.max(0.2, C[2]);
    const p: Ponto = [q[0]! + C[0] * t, q[1]! + C[1] * t];
    this.ct = [Math.max(x[0] - 40, Math.min(x[2] + 40, p[0])), Math.max(x[1] - 40, Math.min(x[3] + 40, p[1])), 115];
  }
}

/** Câmera de um corte: olha na horizontal, sem perspectiva. */
export class CameraCorte extends CameraIsometrica {
  override el = 0;
  /** Olha para n, com a vista toda na tela. */
  mirar(n: Ponto, centro: Ponto3, largura: number, altura: number): void {
    this.az = Math.atan2(-n[0], -n[1]) / RAD;
    this.ct = centro;
    this.span = Math.max(largura, altura / 0.76);
  }
  override arrastar(c0: Ponto3, dx: number, dy: number, l: number, a: number): void {
    const s = this.escala(l, a);
    const { R } = this.eixos();
    this.ct = [c0[0] - (R[0] * dx) / s, c0[1] - (R[1] * dx) / s, c0[2] + dy / s];
  }
}

/** cm até o plano mais perto e o mais longe que aparecem */
const PERTO = 4;
const LONGE = 6000;
/** Câmera de quem anda pela casa: na altura dos olhos, em perspectiva. */
export class CameraPessoa implements Camera {
  /** giro e inclinação em graus; inclinação positiva olha para baixo */
  az = 0;
  el = 4;
  p: Ponto3 = [0, 0, 160];
  avanco: Ponto = [0, 2 * PERTO * 15];

  /** Distância focal, em metades da altura da tela. Em tela estreita abre mais, para não ficar um túnel. */
  private foco(l: number, a: number): number {
    return 1 / Math.min(1, Math.max(0.62, (0.62 * a) / l));
  }
  /** Para onde se olha, no chão. */
  frente(): Ponto {
    return [-Math.sin(this.az * RAD), -Math.cos(this.az * RAD)];
  }
  olhar(d: Ponto): void {
    this.az = Math.atan2(-d[0], -d[1]) / RAD;
    this.el = 4;
  }
  girar(dx: number, dy: number): void {
    this.az -= dx;
    this.el = Math.max(-85, Math.min(85, this.el + dy));
  }
  escala(l: number, a: number): number {
    return (this.foco(l, a) * a) / 2;
  }
  matriz(l: number, a: number): Float32Array {
    const { R, U, C } = eixos(this.az, this.el);
    const f = this.foco(l, a);
    const A = (LONGE + PERTO) / (LONGE - PERTO);
    const linhas = [
      R.map((v) => (v * f * a) / l),
      U.map((v) => v * f),
      C.map((v) => -v * A),
      C.map((v) => -v),
    ] as Ponto3[];
    const m = new Float32Array(16);
    linhas.forEach((k, j) => {
      for (let i = 0; i < 3; i++) m[i * 4 + j] = k[i]!;
      m[12 + j] = -(k[0] * this.p[0] + k[1] * this.p[1] + k[2] * this.p[2]);
    });
    m[14]! -= (2 * LONGE * PERTO) / (LONGE - PERTO);
    return m;
  }
  /** Por dentro, todas as paredes aparecem inteiras. */
  longe(): boolean {
    return true;
  }
  raio(px: number, py: number, l: number, a: number): Raio {
    const { R, U, C } = eixos(this.az, this.el);
    const s = this.escala(l, a);
    const u = (px - l / 2) / s;
    const v = -(py - a / 2) / s;
    return { o: [...this.p], c: [0, 1, 2].map((k) => C[k]! - R[k]! * u - U[k]! * v) as Ponto3, olho: true };
  }
}
