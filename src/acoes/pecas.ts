import { T, ehInterruptor, moduloDe, temSinal } from '../catalogo';
import { RAD, bb, naParede, poly } from '../geometria';
import { copia, novoId } from '../modelo/texto';
import type { Caixa, Item, Peca } from '../modelo/tipos';
import { LISTAS, acharCorte, acharItem, acharParte, e, itens, planta, versao } from '../estado/loja';
import { editar } from '../estado/historico';
import { excluirCorte } from './cortes';

export const criar = (t: string, o: Partial<Item> = {}): Item => {
  const q = T[t]!;
  return { id: novoId(), t, n: q.n, x: 0, y: 0, r: 0, w: q.w, d: q.d, h: q.h, c: q.c, ...copia(q.o ?? {}), ...o };
};
/** Cada módulo só mexe nas peças dele. */
export const editavel = (i: Peca | undefined): boolean => !!i && moduloDe(i.t) === e.modo;
/** Peça que pode ficar em qualquer altura: de parede, de teto ou apoiada. */
export const temAltura = (i: Peca): boolean => moduloDe(i.t) === 'luz' || /[ws]/.test(T[i.t]!.f);
const ocupaPiso = (i: Peca) => ['moveis', 'fixo'].includes(moduloDe(i.t)!) && !/[px]/.test(T[i.t]!.f);

/** Prende na parede o que é de parede e encosta o resto nos vizinhos a menos de 6 cm. */
export function encaixar(i: Item): void {
  const { G } = e;
  if (temSinal(i.t, 'w')) {
    const q = naParede(G, i.x, i.y, i.d, moduloDe(i.t) === 'eletrica' ? Infinity : 60);
    if (q) return void Object.assign(i, q);
  }
  const b = bb(poly(i));
  const vizinhos: Caixa[] = [
    ...G.pecas,
    ...G.blocos,
    ...G.vaos.filter((v) => ['janela', 'vidro', 'guarda'].includes(v.ab.tipo)),
  ].map((p) => bb(p.poly));
  if (ocupaPiso(i))
    for (const j of [...itens(), ...planta().fixos]) if (j.id !== i.id && ocupaPiso(j)) vizinhos.push(bb(poly(j)));
  let dx = 0;
  let dy = 0;
  let bx = 6;
  let by = 6;
  for (const o of vizinhos) {
    if (Math.min(b[3], o[3]) - Math.max(b[1], o[1]) > 2)
      for (const v of [o[2] - b[0], o[0] - b[2]])
        if (Math.abs(v) < bx) {
          bx = Math.abs(v);
          dx = v;
        }
    if (Math.min(b[2], o[2]) - Math.max(b[0], o[0]) > 2)
      for (const v of [o[3] - b[1], o[1] - b[3]])
        if (Math.abs(v) < by) {
          by = Math.abs(v);
          dy = v;
        }
  }
  i.x = Math.round((i.x + dx) * 10) / 10;
  i.y = Math.round((i.y + dy) * 10) / 10;
}

function circuitoSugerido(i: Item): string {
  const existe = (id: string) => (versao().circuitos.some((c) => c.id === id) ? id : '');
  if (ehInterruptor(i)) return existe('c1');
  const c = e.G.comodo(i.x, i.y);
  if (!c) return '';
  return existe(['cozinha', 'servico'].includes(c.tipo) ? 'c3' : c.tipo === 'banheiro' ? 'c4' : 'c2');
}
/** Coloca uma peça do catálogo (ou um móvel próprio) no ponto dado ou no meio do cômodo aproximado. */
export function colocar(t: string, proprio = '', x?: number, y?: number): void {
  const m = e.dados.catalogo[proprio];
  const mod = moduloDe(t);
  if (x == null || y == null) {
    const c = e.G.comodos.find((r) => r.id === e.foco) ?? e.G.comodos[0];
    const k = e.G.caixa;
    [x, y] = c ? c.centro : [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2];
  }
  const i = criar(t, { x: Math.round(x), y: Math.round(y) });
  if (m) Object.assign(i, { n: m.n, w: m.w, d: m.d, h: m.h, c: m.c ?? T[t]!.c });
  editar(
    () => {
      if (mod === 'fixo') {
        delete i.h;
        delete i.c;
        planta().fixos.push(i);
      } else {
        if (mod === 'eletrica') Object.assign(i, { st: 'ok', z: T[t]!.z, ci: circuitoSugerido(i) });
        if (temSinal(t, 'w')) Object.assign(i, naParede(e.G, i.x, i.y, i.d) ?? {});
        else encaixar(i);
        itens().push(i);
      }
      e.sel = i.id;
    },
    '',
    mod === 'fixo' ? 'p' : 'v',
  );
}
export function duplicar(i: Item): void {
  const n: Item = { ...copia(i), id: novoId(), x: i.x + 25, y: i.y + 25 };
  if (moduloDe(n.t) === 'eletrica') {
    n.x = i.x + Math.cos(i.r * RAD) * 15;
    n.y = i.y + Math.sin(i.r * RAD) * 15;
    Object.assign(n, naParede(e.G, n.x, n.y, n.d) ?? {});
    if (n.cmd) n.cmd = [];
  }
  editar(() => {
    itens().push(n);
    e.sel = n.id;
  });
}
export function remover(): void {
  const id = e.sel;
  if (id && acharCorte(id)) return excluirCorte(id);
  if (acharItem(id))
    editar(() => {
      versao().itens = itens().filter((i) => i.id !== id);
      for (const i of itens()) if (i.cmd) i.cmd = i.cmd.filter((q) => q !== id);
      e.sel = null;
    });
  else if (e.modo === 'planta' && e.destravada && acharParte(id))
    editar(
      () => {
        const p = planta();
        for (const k of LISTAS) (p[k] as { id: string }[]) = p[k].filter((o) => o.id !== id);
        p.aberturas = p.aberturas.filter((a) => a.parede !== id);
        e.sel = null;
      },
      '',
      'p',
    );
}
