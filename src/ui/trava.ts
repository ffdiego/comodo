import { decoracaoDo, planta } from '../estado/loja';
import { esc } from '../modelo/texto';

const nome = (comodo: string) => planta().comodos.find((c) => c.id === comodo)?.nome ?? '';
/** Botão que cria uma cópia da decoração do cômodo, para mudar. */
export const botaoCopiar = (comodo: string, texto = 'Editar uma cópia'): string =>
  `<button class="forte" data-copiar="${esc(comodo)}">${texto}</button>`;
/** Aviso, nos painéis, de que a decoração do cômodo é pronta. */
export const oferta = (comodo: string): string =>
  `<div class="oferta"><p>“${esc(decoracaoDo(comodo).d.nome)}”, em ${esc(nome(comodo))}, é uma decoração pronta e não muda.</p>${botaoCopiar(comodo)}</div>`;
/** Recado por cima da vista, quando a pessoa tenta mudar uma decoração pronta. */
export const recadoTrava = (comodo: string): string =>
  `<span>${esc(nome(comodo))} está com uma decoração pronta, que não muda.</span>${botaoCopiar(comodo)}<button data-destrava="1" aria-label="Fechar">✕</button>`;
