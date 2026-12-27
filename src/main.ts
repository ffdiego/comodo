import './estilo/index.css';
import { copia } from './modelo/texto';
import type { Colecao, Modulo } from './modelo/tipos';
import { atualizarEndereco, ligarLink } from './acoes/link';
import { conectar, pendentes } from './estado/gravacao';
import { passosGuardados } from './estado/historico';
import { aoMudar, e, montar, planta, recalcular, type Vista } from './estado/loja';
import { lembrar } from './estado/preferencias';
import { ligarBalao } from './ui/balao';
import { ligarBiblioteca } from './ui/biblioteca';
import { ligarComparar } from './ui/comparar';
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
  planta: string;
  modo: Modulo;
  vista: Vista;
  noite: boolean;
  sol?: [boolean, number, string];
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
  planta: e.planta,
  modo: e.modo,
  vista: e.vista,
  noite: e.noite,
  sol: [e.sol, e.hora, e.data],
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
  if (d.sol) [e.sol, e.hora, e.data] = d.sol;
  lembrar('planta', d.planta);
  for (const [k, v] of d.pend) {
    const [c, id] = partes(k);
    if (v) Object.assign(e.dados[c], { [id]: v });
    else delete e.dados[c][id];
    pendentes.add(k as never);
  }
  if (e.dados.plantas[d.planta]) e.planta = d.planta;
  if (!planta()) return location.reload();
  recalcular();
  montar();
}

function iniciar(d: unknown): void {
  if ((d as Retomada | null)?.modo) retomar(d as Retomada);
  enquadrar();
  tela();
  void conectar(
    () => arrastando2d() || arrastando3d(),
    () => {
      enquadrar();
      ligarLink();
    },
  );
}

if (pequeno.matches) e.edita = false;
if (!cena) e.vista = '2d'; // sem WebGL, sobra a planta

aoMudar(tela);
aoMudar(conferirAndar);
aoMudar(atualizarEndereco);
ligarTela();
ligarPaineis();
ligarInspetor();
ligarBiblioteca();
ligarComparar();
ligarPonteiro2d();
ligarPonteiro3d();
ligarSoltar();
ligarAndar();
ligarTeclado();
ligarBalao();

const hot = window.claude?.hot;
hot?.snapshot?.(guardarRetomada);
if (hot?.ready) hot.ready(iniciar);
else iniciar(hot?.data);

// só para os testes no navegador
if (location.hostname === 'localhost')
  Object.assign(window, {
    __comodo: { e, cena, pessoa, estado: () => ({ ...e, passos: passosGuardados(), luzes: cena?.luzes }) },
  });
