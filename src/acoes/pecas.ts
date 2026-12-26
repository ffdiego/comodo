import { T, ehInterruptor, moduloDe, temSinal } from '../catalogo';
import { RAD, bb, faces, hit, naParede, poly } from '../geometria';
import { criar } from './criar';
import { copia, novoId } from '../modelo/texto';
import type { Caixa, Item, Peca, Ponto } from '../modelo/tipos';
import { LISTAS, acharCorte, acharItem, acharParte, e, casa, itens, livre, planta } from '../estado/loja';
import { editar } from '../estado/historico';
import { excluirCorte } from './cortes';

/** Peça que muda a temperatura: ar-condicionado, cortina ou persiana. */
const ehClima = (t: string) => t === 'ar' || T[t]?.sol != null;
/** Cada módulo só mexe nas peças dele. */
export const editavel = (i: Peca | undefined): boolean =>
  !!i && (moduloDe(i.t) === e.modo || (e.modo === 'conforto' && ehClima(i.t)));
/** Peça que pode ficar em qualquer altura: de parede, de teto ou apoiada. */
export const temAltura = (i: Peca): boolean => moduloDe(i.t) === 'luz' || /[wse]/.test(T[i.t]!.f);
const ocupaPiso = (i: Peca) => ['moveis', 'fixo'].includes(moduloDe(i.t)!) && !/[px]/.test(T[i.t]!.f);

/** Contornos em que a peça pode encostar. */
function vizinhos(i: Item): Caixa[] {
  const L: Caixa[] = [
    ...e.G.pecas,
    ...e.G.blocos,
    ...e.G.vaos.filter((v) => ['janela', 'vidro', 'guarda'].includes(v.ab.tipo)),
  ].map((p) => bb(p.poly));
  if (ocupaPiso(i))
    for (const j of [...itens(), ...planta().fixos]) if (j.id !== i.id && ocupaPiso(j)) L.push(bb(poly(j)));
  return L;
}
/** Prende na parede o que é de parede e encosta o resto nos vizinhos a menos de 6 cm. */
export function encaixar(i: Item): void {
  if (temSinal(i.t, 'w')) {
    const q = naParede(e.G, i.x, i.y, i.d, moduloDe(i.t) === 'eletrica' ? Infinity : 60);
    if (q) return void Object.assign(i, q);
  }
  const b = bb(poly(i));
  let dx = 0;
  let dy = 0;
  let bx = 6;
  let by = 6;
  for (const o of vizinhos(i)) {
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

/** Puxa uma ponta (-1 esquerda, 1 direita) até p. A outra fica onde está, e a medida gruda no que estiver a 6 cm. */
export function esticar(i: Item, lado: 1 | -1, fixa: Ponto, p: Ponto): void {
  const u: Ponto = [Math.cos(i.r * RAD) * lado, Math.sin(i.r * RAD) * lado];
  let w = Math.round((p[0] - fixa[0]) * u[0] + (p[1] - fixa[1]) * u[1]);
  const k = Math.abs(u[0]) > 0.999 ? 0 : Math.abs(u[1]) > 0.999 ? 1 : null;
  if (k != null) {
    const o = k ? 0 : 1; // o outro eixo
    const b = bb(poly(i));
    const ponta = fixa[k] + w * u[k];
    let perto = 6;
    for (const v of vizinhos(i)) {
      if (Math.min(b[o + 2]!, v[o + 2]!) - Math.max(b[o], v[o]) <= Math.min(2, i.d / 2)) continue;
      for (const q of [v[k], v[k + 2]!])
        if (Math.abs(q - ponta) < perto) {
          perto = Math.abs(q - ponta);
          w = Math.round((q - fixa[k]) * u[k] * 10) / 10;
        }
    }
  }
  i.w = Math.min(800, Math.max(10, w));
  i.x = Math.round((fixa[0] + (u[0] * i.w) / 2) * 100) / 100;
  i.y = Math.round((fixa[1] + (u[1] * i.w) / 2) * 100) / 100;
}

function circuitoSugerido(i: Item): string {
  const existe = (id: string) => (casa().circuitos.some((c) => c.id === id) ? id : '');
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
    const c = e.G.comodos.find((r) => r.id === e.foco) ?? e.G.comodos.find((r) => livre(r.id)) ?? e.G.comodos[0];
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
        if (temSinal(t, 'w')) Object.assign(i, naParede(e.G, i.x, i.y, i.d) ?? {});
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
/** Põe um ar-condicionado no cômodo aberto. */
export function colocarAr(btu: number): void {
  const c = e.G.comodos.find((r) => r.id === e.foco);
  if (!c || !livre(c.id)) return;
  const i = criar('ar', { x: c.centro[0], y: c.centro[1], btu });
  const alto = (z: number, h: number) => z + h > T.ar!.z;
  const cheio = [
    ...e.G.vaos.map((v) => v.poly),
    ...itens()
      .filter((j) => alto(j.z ?? T[j.t]!.z, j.h || T[j.t]!.h))
      .map(poly),
  ];
  // no meio de um pedaço livre de parede, de preferência na de fora, perto de onde vai a outra unidade
  const lugares = faces(e.G)
    .filter((f) => f.comodo === c.id && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) >= i.w + 10)
    .map((f) => {
      const k = i.d / 2;
      const x = (f.a[0] + f.b[0]) / 2 + f.n[0] * k;
      const y = (f.a[1] + f.b[1]) / 2 + f.n[1] * k;
      const p = { x, y, r: (Math.round(Math.atan2(-f.n[0], f.n[1]) / RAD) + 360) % 360 };
      const fora = e.G.pecas.some((t) => t.parede.id === f.dono && t.fora);
      return { p, nota: (cheio.some((q) => hit(q, poly({ ...i, ...p }))) ? 0 : 2) + (fora ? 1 : 0) };
    })
    .sort((a, b) => b.nota - a.nota);
  Object.assign(i, lugares[0]?.p ?? naParede(e.G, i.x, i.y, i.d) ?? {});
  // sem selecionar: as propriedades cobririam o painel, e é nele que o efeito aparece
  editar(() => itens().push(i));
}
/** Põe uma cortina em cada vidro do cômodo aberto que ainda não tem. */
export function colocarCortinas(t: string, vidros: string[]): void {
  const c = e.G.comodos.find((r) => r.id === e.foco);
  if (!c || !livre(c.id)) return;
  const novas = e.G.vaos
    .filter((v) => vidros.includes(v.ab.id))
    .map((v) => {
      // para dentro do cômodo aberto, e virada para ele
      const o = v.e / 2 + 10;
      const m = e.G.em(v.c[0] + v.n[0] * o, v.c[1] + v.n[1] * o)?.id === c.id ? 1 : -1;
      const n: Ponto = [v.n[0] * m, v.n[1] * m];
      const k = v.e / 2 + T[t]!.d / 2 + 1;
      const r = (Math.round(Math.atan2(-n[0], n[1]) / RAD) + 360) % 360;
      return criar(t, { x: v.c[0] + n[0] * k, y: v.c[1] + n[1] * k, r, w: Math.round(v.L + 20) });
    });
  if (!novas.length) return;
  editar(() => itens().push(...novas));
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
      casa().itens = itens().filter((i) => i.id !== id);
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
