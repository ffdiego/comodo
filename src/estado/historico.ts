import { comodoDaPeca } from '../geometria';
import { assinatura, separar, type Parte } from '../modelo/comodos';
import { copia } from '../modelo/texto';
import type { Minha, Montagem, Planta } from '../modelo/tipos';
import { marcar, anotar } from './gravacao';
import {
  acharCorte,
  acharItem,
  acharParte,
  atualizar,
  casa,
  decoracaoDo,
  donoDe,
  e,
  livre,
  montagem,
  montar,
  planta,
  recalcular,
} from './loja';

/** Retrato da planta aberta e das decorações dela. Decoração e montagem são trocadas por inteiro, nunca alteradas. */
export interface Foto {
  id: string;
  planta: Planta;
  montagem: Montagem | undefined;
  minhas: Record<string, Minha>;
}
const LIMITE = 80;
let desfeitas: Foto[] = [];
let feitas: Foto[] = [];
let etiqueta = '';
let quando = 0;

const minhas = () => Object.fromEntries(Object.entries(e.dados.decoracoes).filter(([, m]) => m.planta === e.planta));
export const fotografar = (): Foto => ({
  id: e.planta,
  planta: copia(planta()),
  montagem: e.dados.montagens[e.planta],
  minhas: minhas(),
});
/** Guarda um passo para desfazer. Passos seguidos com a mesma etiqueta (digitação, setas) viram um só. */
export function guardar(f: Foto, nome = ''): boolean {
  const agora = Date.now();
  const junto = nome && nome === etiqueta && agora - quando < 900;
  etiqueta = nome;
  quando = agora;
  if (junto) return false;
  feitas.push(f);
  if (feitas.length > LIMITE) feitas.shift();
  desfeitas = [];
  return true;
}

/**
 * Leva o que mudou na casa montada para a decoração de cada cômodo. Se a mudança pega um cômodo com decoração pronta,
 * desfaz tudo e devolve false: a tela então oferece criar uma cópia.
 */
function distribuir(): boolean {
  const { dono, G } = e;
  for (const i of casa().itens) if (!dono.has(i.id)) dono.set(i.id, comodoDaPeca(G, i)?.id ?? '');
  // peça levada para outro cômodo muda de dono, se a decoração de lá também for da pessoa
  const i = acharItem(e.sel);
  const la = i && !i.cmd?.length ? comodoDaPeca(G, i)?.id : undefined;
  if (i && la && la !== donoDe(i) && livre(la)) dono.set(i.id, la);

  const comodos = new Set(['', ...planta().comodos.map((c) => c.id)]);
  // o que era de um cômodo que não existe mais fica fora
  for (const [k, c] of dono) if (!comodos.has(c)) dono.set(k, '');
  const mudaram: [string, Parte][] = [];
  for (const c of comodos) {
    const parte = separar(casa(), dono, c);
    const { d, minha } = decoracaoDo(c);
    if (assinatura(d) === assinatura(parte) && (!minha || JSON.stringify(d.itens) === JSON.stringify(parte.itens)))
      continue;
    if (!minha) {
      e.trava = c;
      montar();
      return false;
    }
    mudaram.push([c, parte]);
  }
  for (const [c, parte] of mudaram) {
    const { id, d } = decoracaoDo(c);
    const base = e.dados.decoracoes[id] ?? { ...d, planta: e.planta, ord: 0 };
    e.dados.decoracoes[id] = { ...base, ...copia(parte) };
    marcar('decoracoes', id);
  }
  const circuitos = casa().circuitos;
  if (JSON.stringify(circuitos) !== JSON.stringify(montagem().circuitos))
    trocarMontagem({ circuitos: copia(circuitos) });
  return true;
}
export function trocarMontagem(m: Partial<Montagem>): void {
  e.dados.montagens[e.planta] = { ...montagem(), ...m };
  marcar('montagens', e.planta);
}
const limparSelecao = () => {
  if (!acharItem(e.sel) && !acharParte(e.sel) && !acharCorte(e.sel)) e.sel = null;
};

/** Avisa que a decoração ('v') ou a planta ('p') mudou: grava e redesenha. Devolve false se a mudança não valeu. */
export function mudou(onde: 'v' | 'p' = 'v'): boolean {
  let valeu = true;
  if (onde === 'v') valeu = distribuir();
  else {
    marcar('plantas', e.planta);
    recalcular();
    montar();
  }
  if (valeu) {
    e.trava = null;
    anotar();
  } else limparSelecao();
  atualizar();
  return valeu;
}
/** Toda edição passa por aqui. */
export function editar(fn: () => void, nome = '', onde: 'v' | 'p' = 'v'): void {
  if (!e.edita) return;
  const novo = guardar(fotografar(), nome);
  fn();
  if (!mudou(onde) && novo) feitas.pop();
}
/** Troca feita direto nas decorações guardadas: escolher, copiar, renomear ou excluir. */
export function trocar(fn: () => void, nome = ''): void {
  guardar(fotografar(), nome);
  fn();
  e.trava = null;
  montar();
  limparSelecao();
  anotar();
  atualizar();
}
function passo(de: Foto[], para: Foto[]): void {
  const f = de.pop();
  if (f && e.dados.plantas[f.id]) {
    e.planta = f.id;
    para.push(fotografar());
    if (JSON.stringify(f.planta) !== JSON.stringify(planta())) {
      marcar('plantas', f.id);
      e.dados.plantas[f.id] = f.planta;
    }
    if (f.montagem !== e.dados.montagens[f.id]) marcar('montagens', f.id);
    if (f.montagem) e.dados.montagens[f.id] = f.montagem;
    else delete e.dados.montagens[f.id];
    const agora = minhas();
    for (const id of new Set([...Object.keys(agora), ...Object.keys(f.minhas)])) {
      if (agora[id] === f.minhas[id]) continue;
      if (f.minhas[id]) e.dados.decoracoes[id] = f.minhas[id];
      else delete e.dados.decoracoes[id];
      marcar('decoracoes', id);
    }
    etiqueta = '';
    e.pintado = '';
    e.trava = null;
    recalcular();
    montar();
    limparSelecao();
    anotar();
  }
  atualizar();
}
export const desfazer = (): void => passo(feitas, desfeitas);
export const refazer = (): void => passo(desfeitas, feitas);
export const podeDesfazer = (): boolean => feitas.length > 0;
export const podeRefazer = (): boolean => desfeitas.length > 0;
export const passosGuardados = (): number => feitas.length;
export const esquecer = (): void => {
  feitas = [];
  desfeitas = [];
};
