import { nomeDaTinta, pintarFace, tintaDaFace } from '../catalogo';
import { editar } from '../estado/historico';
import { atualizar, e, planta, versao } from '../estado/loja';
import { faces, type Face } from '../geometria';

const nomeDoLado = (f: Pick<Face, 'dono' | 'comodo'>): string => {
  const p = planta();
  const dono = [...p.paredes, ...p.blocos].find((w) => w.id === f.dono);
  const c = p.comodos.find((q) => q.id === f.comodo);
  return `${dono?.nome || 'Parede'}, ${c ? `lado: ${c.nome}` : 'lado de fora'}`;
};
/** Pinta as faces dadas e diz no painel o que mudou. */
function pintar(L: Pick<Face, 'dono' | 'comodo'>[], quem: string): void {
  if (!e.edita) return;
  const { acab } = versao();
  e.pintado = `${quem}: ${nomeDaTinta(e.tinta).toLowerCase()}.`;
  if (L.every((f) => tintaDaFace(acab, f.dono, f.comodo) === e.tinta)) return atualizar();
  editar(() => L.forEach((f) => pintarFace(versao().acab, f.dono, f.comodo, e.tinta)));
}
/** Pinta todas as paredes de um cômodo, só do lado dele. '' = o lado de fora da casa. */
export function pintarComodo(id: string): void {
  const nome = planta().comodos.find((c) => c.id === id)?.nome ?? 'Lado de fora';
  pintar(
    faces(e.G).filter((f) => f.comodo === id),
    nome,
  );
}
/** Clique em uma parede, ou no chão de um cômodo (só vale para pintar o cômodo todo). */
export function pintarClique(f: Pick<Face, 'dono' | 'comodo'> | null, comodo?: string): void {
  if (e.ambito === 'parede') return f ? pintar([f], nomeDoLado(f)) : undefined;
  const id = f?.comodo ?? comodo;
  if (id != null) pintarComodo(id);
}
