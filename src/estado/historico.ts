import { copia } from '../modelo/texto';
import type { Planta, Versao } from '../modelo/tipos';
import { marcar, salvar } from './gravacao';
import { acharCorte, acharItem, acharParte, atualizar, e, planta, recalcular, versao } from './loja';

/** Retrato da versão aberta e da planta dela. */
export interface Foto {
  id: string;
  versao: Versao;
  idPlanta: string;
  planta: Planta;
}
const LIMITE = 80;
let desfeitas: Foto[] = [];
let feitas: Foto[] = [];
let etiqueta = '';
let quando = 0;

export const fotografar = (): Foto => ({
  id: e.atual,
  versao: copia(versao()),
  idPlanta: versao().planta,
  planta: copia(planta()),
});
/** Guarda um passo para desfazer. Passos seguidos com a mesma etiqueta (digitação, setas) viram um só. */
export function guardar(f: Foto, nome = ''): void {
  const agora = Date.now();
  const junto = nome && nome === etiqueta && agora - quando < 900;
  etiqueta = nome;
  quando = agora;
  if (junto) return;
  feitas.push(f);
  if (feitas.length > LIMITE) feitas.shift();
  desfeitas = [];
}
/** Avisa que a versão ('v') ou a planta ('p') mudou: grava e redesenha. */
export function mudou(onde: 'v' | 'p' = 'v'): void {
  if (onde === 'v') marcar('versoes', e.atual);
  else {
    marcar('plantas', versao().planta);
    recalcular();
  }
  salvar();
  atualizar();
}
/** Toda edição passa por aqui. */
export function editar(fn: () => void, nome = '', onde: 'v' | 'p' = 'v'): void {
  if (!e.edita) return;
  guardar(fotografar(), nome);
  fn();
  mudou(onde);
}
function passo(de: Foto[], para: Foto[]): void {
  const f = de.pop();
  if (f && e.dados.versoes[f.id] && e.dados.plantas[f.idPlanta]) {
    e.atual = f.id;
    para.push(fotografar());
    e.dados.versoes[f.id] = f.versao;
    e.dados.plantas[f.idPlanta] = f.planta;
    marcar('versoes', f.id);
    marcar('plantas', f.idPlanta);
    etiqueta = '';
    e.pintado = '';
    if (!acharItem(e.sel) && !acharParte(e.sel) && !acharCorte(e.sel)) e.sel = null;
    recalcular();
    salvar();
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
