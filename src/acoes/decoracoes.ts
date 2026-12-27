import { trocar, trocarMontagem } from '../estado/historico';
import { marcar } from '../estado/gravacao';
import { atualizar, colecao, decoracaoDo, e, montagem, planta, prontasDo } from '../estado/loja';
import { nomeDe } from '../modelo/comodos';
import { copia, novoId } from '../modelo/texto';
import { enquadrar } from '../ui/vistas';

/** Mostra só um cômodo, ou a casa toda com ''. */
export function focar(comodo: string): void {
  e.foco = comodo;
  e.trava = null;
  enquadrar(false);
  atualizar();
}
const por = (comodo: string, id: string) => trocarMontagem({ comodos: { ...montagem().comodos, [comodo]: id } });

/** Troca a decoração de um cômodo. */
export function aplicar(comodo: string, id: string): void {
  if (decoracaoDo(comodo).id !== id) trocar(() => por(comodo, id));
}

/** Estilos que têm decoração para todos os cômodos: [id, nome]. */
export const estilosDaCasa = (): [string, string][] =>
  Object.entries(colecao().estilos).filter(([s]) =>
    planta().comodos.every((c) => prontasDo(c.id).some((p) => p.estilo === s)),
  );
/** Estilo que está em todos os cômodos, ou '' quando a casa está misturada. */
export function estiloAtual(): string {
  const { comodos } = planta();
  return estilosDaCasa().find(([s]) => comodos.every((c) => decoracaoDo(c.id).d.estilo === s))?.[0] ?? '';
}
export function aplicarEstilo(estilo: string): void {
  if (!estilosDaCasa().some(([s]) => s === estilo)) return;
  // o cômodo que já está no estilo fica com o layout que tem
  const id = (c: string) => (decoracaoDo(c).d.estilo === estilo ? decoracaoDo(c).id : `${c}/${estilo}`);
  trocar(() => trocarMontagem({ comodos: Object.fromEntries(planta().comodos.map((c) => [c.id, id(c.id)])) }));
}

/** Cria uma cópia da decoração do cômodo, que é da pessoa e pode mudar, e abre o cômodo para editar. */
export function editarCopia(comodo: string): void {
  const { id, d, minha } = decoracaoDo(comodo);
  const novo = novoId('d');
  const { piso, acab, itens, cenas } = copia(d);
  trocar(() => {
    e.dados.decoracoes[novo] = {
      nome: `${minha ? 'Cópia de ' : 'Meu '}${nomeDe(d)}`.slice(0, 60),
      planta: e.planta,
      comodo,
      ord: Date.now(),
      de: (minha && e.dados.decoracoes[id]?.de) || id,
      piso,
      acab,
      itens,
      ...(cenas && { cenas }),
    };
    marcar('decoracoes', novo);
    por(comodo, novo);
  });
  e.edita = true;
  if (e.modo === 'estilo') e.modo = 'moveis';
  focar(comodo);
}
export function renomear(id: string, nome: string): void {
  const m = e.dados.decoracoes[id];
  if (!m || !nome.trim()) return;
  trocar(() => {
    e.dados.decoracoes[id] = { ...m, nome };
    marcar('decoracoes', id);
  }, `nome${id}`);
}
/** Exclui uma decoração da pessoa. Se ela estava montada, volta a pronta de que partiu. */
export function excluir(id: string): void {
  const m = e.dados.decoracoes[id];
  if (!m) return;
  trocar(() => {
    if (montagem().comodos[m.comodo] === id) por(m.comodo, m.de ?? '');
    delete e.dados.decoracoes[id];
    marcar('decoracoes', id);
  });
}
