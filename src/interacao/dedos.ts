import type { Ponto } from '../modelo/tipos';

/** Ponteiros encostados na tela agora: mouse, caneta ou dedos. */
export class Dedos {
  private pontos = new Map<number, Ponto>();
  constructor(private el: Element) {}

  encostou(ev: PointerEvent): void {
    this.pontos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    try {
      this.el.setPointerCapture(ev.pointerId);
    } catch {
      /* ponteiro já solto */
    }
  }
  moveu(ev: PointerEvent): boolean {
    if (!this.pontos.has(ev.pointerId)) return false;
    this.pontos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    return true;
  }
  soltou(ev: PointerEvent): boolean {
    return this.pontos.delete(ev.pointerId);
  }
  get quantos(): number {
    return this.pontos.size;
  }
  /** Distância entre dois dedos e o meio deles. */
  pinca(): { abertura: number; meio: Ponto } {
    const [a, b] = [...this.pontos.values()] as [Ponto, Ponto];
    return {
      abertura: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
      meio: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    };
  }
}
/** Fator de zoom da roda do mouse, ou da pinça do touchpad (que chega com ctrl). */
export const roda = (ev: WheelEvent): number => Math.exp(ev.deltaY * (ev.ctrlKey ? 0.006 : 0.0012));
export const limitar = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
