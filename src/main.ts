import './estilo/index.css';
import { copia } from './modelo/texto';
import type { Colecao, Modulo } from './modelo/tipos';
import { conectar, pendentes } from './estado/gravacao';
import { passosGuardados } from './estado/historico';
import { aoMudar, e, planta, recalcular, versoesEmOrdem, type Vista } from './estado/loja';
import { lembrado, lembrar } from './estado/preferencias';
import { ligarBiblioteca } from './ui/biblioteca';
import { ligarInspetor } from './ui/inspetor';
import { ligarPaineis } from './ui/paineis';
import { ligarTela, pequeno, tela } from './ui/tela';
import { cena, enquadrar, pessoa } from './ui/vistas';
import { conferirAndar, ligarAndar } from './interacao/andar';
import { arrastando2d, ligarPonteiro2d } from './interacao/ponteiro2d';
import { arrastando3d, ligarPonteiro3d } from './interacao/ponteiro3d';
import { ligarSoltar } from './interacao/soltar';
import { ligarTeclado } from './interacao/teclado';

/** O que atravessa uma atualização da página sem a pessoa perceber. */
interface Retomada {
  cur: string;
  modo: Modulo;
  vista: Vista;
  noite: boolean;
  muros: boolean;
  edita: boolean;
  /** [coleção/id, valor], ou null para o que foi excluído */
  pend: [string, unknown][];
}
const partes = (k: string): [Colecao, string] => {
  const i = k.indexOf('/');
  return [k.slice(0, i) as Colecao, k.slice(i + 1)];
};
const guardarRetomada = (): Retomada => ({
  cur: e.atual,
  modo: e.modo,
  vista: e.vista,
  noite: e.noite,
  muros: e.inteiras,
  edita: e.edita,
  pend: [...pendentes].map((k) => {
    const [c, id] = partes(k);
    const v = e.dados[c][id];
    return [k, v ? copia(v) : null];
  }),
});
function retomar(d: Retomada): void {
  const { modo, vista, noite, edita } = d;
  Object.assign(e, { modo, vista, noite, edita, inteiras: d.muros });
  lembrar('cur', d.cur);
  for (const [k, v] of d.pend) {
    const [c, id] = partes(k);
    if (v) Object.assign(e.dados[c], { [id]: v });
    else delete e.dados[c][id];
    pendentes.add(k as never);
  }
  const aberta = e.dados.versoes[d.cur];
  if (aberta && e.dados.plantas[aberta.planta]) e.atual = d.cur;
  else if (!e.dados.versoes[e.atual]) e.atual = versoesEmOrdem()[0]?.[0] ?? e.atual;
  if (!planta()) return location.reload();
  recalcular();
}

function iniciar(d: unknown): void {
  if ((d as Retomada | null)?.modo) retomar(d as Retomada);
  enquadrar();
  tela();
  void conectar(() => arrastando2d() || arrastando3d(), enquadrar);
}

if (pequeno.matches) Object.assign(e, { edita: false, vista: '3d' });
const vista = lembrado('vista');
if (['2d', '3d', 'duplo'].includes(vista) && !(vista === 'duplo' && pequeno.matches)) e.vista = vista as Vista;

aoMudar(tela);
aoMudar(conferirAndar);
ligarTela();
ligarPaineis();
ligarInspetor();
ligarBiblioteca();
ligarPonteiro2d();
ligarPonteiro3d();
ligarSoltar();
ligarAndar();
ligarTeclado();

const hot = window.claude?.hot;
hot?.snapshot?.(guardarRetomada);
if (hot?.ready) hot.ready(iniciar);
else iniciar(hot?.data);

// só para os testes no navegador
if (location.hostname === 'localhost')
  Object.assign(window, {
    __comodo: { e, cena, pessoa, estado: () => ({ ...e, passos: passosGuardados(), luzes: cena?.luzes }) },
  });
