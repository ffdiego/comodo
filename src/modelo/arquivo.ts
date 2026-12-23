import { copia, semAcento } from './texto';
import type { Decoracao, Planta } from './tipos';
import { limparPlanta, validar } from './validacao';

/** Arquivo maior que isso não é uma planta deste sistema. */
export const TAMANHO_MAXIMO = 2_000_000;
export type Leitura = { ok: true; planta: Planta } | { ok: false; erros: string[] };

/** Lê o texto de um arquivo .planta.json. */
export function lerPlanta(texto: string): Leitura {
  let v: unknown;
  try {
    v = JSON.parse(texto.replace(/^\ufeff/, ''));
  } catch {
    return { ok: false, erros: ['O arquivo não é um JSON válido.'] };
  }
  const erros = validar(v);
  return erros.length ? { ok: false, erros } : { ok: true, planta: limparPlanta(v) };
}
/** JSON com uma peça por linha: dá para ler, editar à mão e comparar no git. */
export function escreverPlanta(p: Planta): string {
  const texto = (v: unknown, margem: string): string => {
    const dentro = margem + '  ';
    if (Array.isArray(v) && typeof v[0] === 'object')
      return `[\n${v.map((q) => dentro + JSON.stringify(q)).join(',\n')}\n${margem}]`;
    if (v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some((q) => typeof q === 'object'))
      return `{\n${Object.entries(v)
        .filter(([, q]) => q !== undefined)
        .map(([k, q]) => `${dentro}${JSON.stringify(k)}: ${texto(q, dentro)}`)
        .join(',\n')}\n${margem}}`;
    return JSON.stringify(v);
  };
  return texto(p, '') + '\n';
}
export const nomeDoArquivo = (p: Planta): string =>
  (semAcento(p.nome)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'planta') + '.planta.json';

/** Guarda uma decoração dentro da planta base, para toda versão nova começar por ela. */
export function comDecoracaoPadrao(p: Planta, d: Decoracao, nome: string): Planta {
  const { piso, acab, itens, circuitos } = copia(d);
  return { ...p, decoracaoPadrao: { nome, piso, acab, itens, circuitos } };
}
