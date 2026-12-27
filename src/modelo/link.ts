/**
 * O que o endereço da página diz: `#/planta/estilo/comodo/layout`. Sem cômodo, é a casa toda, e os cômodos que fogem do
 * estilo vêm depois do `?`. Casa misturada não tem estilo: `#/planta?sala=japandi&suite=industrial/cama-encostada`.
 */
export interface Link {
  planta: string;
  /** cômodo aberto, ou '' para a casa toda */
  comodo: string;
  /** estilo da casa toda, ou estilo/layout do cômodo aberto. '' quando não há */
  deco: string;
  /** só na casa toda: estilo/layout dos cômodos que fogem de `deco` */
  outros: Record<string, string>;
}

export function escreverLink({ planta, comodo, deco, outros }: Link): string {
  const [estilo = '', layout = ''] = deco.split('/');
  // com o cômodo aberto e sem estilo, o traço guarda o lugar dele
  const caminho = [planta, comodo ? estilo || '-' : estilo, comodo, comodo && layout].filter(Boolean).join('/');
  const resto = comodo ? [] : Object.entries(outros).map(([c, d]) => `${c}=${d}`);
  return `#/${caminho}${resto.length ? `?${resto.join('&')}` : ''}`;
}
/** null quando o endereço não é um link daqui. */
export function lerLink(hash: string): Link | null {
  if (!hash.startsWith('#/')) return null;
  const [caminho = '', resto = ''] = hash.slice(2).split('?');
  const [planta = '', estilo = '', comodo = '', layout = ''] = caminho.split('/');
  if (!planta) return null;
  const e = estilo === '-' ? '' : estilo;
  return {
    planta,
    comodo,
    deco: comodo && e && layout ? `${e}/${layout}` : e,
    outros: comodo ? {} : Object.fromEntries(new URLSearchParams(resto)),
  };
}
