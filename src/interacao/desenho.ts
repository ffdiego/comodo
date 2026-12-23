import { criarCorte } from '../acoes/cortes';
import { editar } from '../estado/historico';
import { e, planta, type Ferramenta } from '../estado/loja';
import { novoId } from '../modelo/texto';
import type { Abertura, Parede, Ponto, TipoAbertura } from '../modelo/tipos';
import { ABERTURAS } from '../ui/rotulos';
import { desenharVistas, escala2d } from '../ui/vistas';

const LARGURA: Record<TipoAbertura, number> = { porta: 72, janela: 120, vidro: 150, vao: 90, guarda: 200 };
const cinco = (v: number) => Math.round(v / 5) * 5;

/** Ferramentas de linha: começo e fim, sempre retas. */
const linha = () => e.ferramenta === 'parede' || e.ferramenta === 'corte';
/** Arredonda para 5 cm. Linhas ficam retas, e paredes grudam nas pontas das outras. */
export function grudar(p: Ponto, de: Ponto | null = null): Ponto {
  let r: Ponto = [cinco(p[0]), cinco(p[1])];
  if (de && linha()) r = Math.abs(r[0] - de[0]) < Math.abs(r[1] - de[1]) ? [de[0], r[1]] : [r[0], de[1]];
  if (e.ferramenta !== 'parede') return r;
  let perto = 14 / escala2d();
  for (const w of planta().paredes)
    for (const q of [
      [w.x1, w.y1],
      [w.x2, w.y2],
    ] as Ponto[]) {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < perto && (!de || q[0] === de[0] || q[1] === de[1])) {
        perto = d;
        r = q;
      }
    }
  return r;
}
function parede(a: Ponto, b: Ponto): void {
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 10) return desenharVistas(false);
  const id = novoId('p');
  const L = planta().paredes;
  editar(
    () => {
      L.push({ id, nome: `Parede ${L.length + 1}`, x1: a[0], y1: a[1], x2: b[0], y2: b[1], e: 10 });
    },
    '',
    'p',
  );
}
function comodo(a: Ponto, b: Ponto): void {
  const l = Math.abs(a[0] - b[0]);
  const p = Math.abs(a[1] - b[1]);
  if (l < 20 || p < 20) return desenharVistas(false);
  const id = novoId('c');
  const L = planta().comodos;
  editar(
    () => {
      const area = { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), l, p };
      L.push({ id, nome: `Cômodo ${L.length + 1}`, tipo: 'sala', areas: [area] });
    },
    '',
    'p',
  );
}
/** Abre uma porta, janela ou vão na parede mais próxima do clique. */
function abertura(tipo: TipoAbertura, p: Ponto): void {
  let perto = 40;
  let w: Parede | null = null;
  let onde = 0;
  let L = 0;
  for (const q of planta().paredes) {
    const c = Math.hypot(q.x2 - q.x1, q.y2 - q.y1);
    if (!c) continue;
    const ux = (q.x2 - q.x1) / c;
    const uy = (q.y2 - q.y1) / c;
    const t = Math.max(0, Math.min(c, (p[0] - q.x1) * ux + (p[1] - q.y1) * uy));
    const d = Math.hypot(p[0] - q.x1 - ux * t, p[1] - q.y1 - uy * t);
    if (d < perto) [perto, w, onde, L] = [d, q, t, c];
  }
  if (!w) return;
  const l = Math.min(L, LARGURA[tipo]);
  const nova: Abertura = {
    id: novoId('a'),
    tipo,
    nome: ABERTURAS[tipo],
    parede: w.id,
    pos: Math.round(Math.max(0, Math.min(L - l, onde - l / 2))),
    l: Math.round(l),
    h: tipo === 'janela' ? 105 : tipo === 'guarda' ? 108 : 212,
    ...(tipo === 'janela' && { peitoril: 110 }),
    ...(tipo === 'porta' && { dobradica: 'inicio' as const, lado: 1 }),
  };
  editar(
    () => {
      planta().aberturas.push(nova);
      e.sel = nova.id;
      e.ferramenta = null;
    },
    '',
    'p',
  );
}
/** Clique na planta com uma ferramenta de desenho na mão. */
export function usarFerramenta(f: Ferramenta, p: Ponto): void {
  if (f !== 'parede' && f !== 'comodo' && f !== 'corte') return abertura(f, p);
  const a = e.rascunho?.[0];
  if (!a) {
    e.rascunho = [grudar(p)];
    return desenharVistas(false);
  }
  const b = grudar(p, a);
  e.rascunho = null;
  if (f !== 'corte') return (f === 'parede' ? parede : comodo)(a, b);
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 20) return desenharVistas(false);
  criarCorte(a, b);
  // o nome já fica pronto para ser trocado
  document.querySelector<HTMLInputElement>('#k_nome')?.select();
}
