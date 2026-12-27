/** Texto seguro para entrar em HTML ou SVG. Tudo o que vem de arquivo ou do banco passa por aqui. */
export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const num = (v: number): string => String(Math.round(v * 10) / 10).replace('.', ',');
export const dec = (v: number, casas = 2): string =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
/** Hora do relógio a partir de horas com fração: 14.5 vira 14:30. */
export const hora = (h: number): string => {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
/** Valor em dinheiro: centavos só quando existem. */
export const valor = (v: number): string => dec(v, Number.isInteger(v) ? 0 : 2);
export const reais = (v: number): string => 'R$ ' + valor(v);
export const semAcento = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
/** Texto que serve de id e de pedaço de endereço. */
export const emId = (s: string): string => semAcento(s).replace(/[^a-z0-9]+/g, '-');
export const copia = <X>(o: X): X => JSON.parse(JSON.stringify(o));

let seq = 0;
export const novoId = (p = 'i'): string => p + Date.now().toString(36) + (seq++).toString(36);

/** JSON com as chaves em ordem: dois objetos iguais dão o mesmo texto, venham de onde vierem. */
export const emTexto = (v: unknown): string =>
  JSON.stringify(v, (_, q) =>
    q && typeof q === 'object' && !Array.isArray(q)
      ? Object.fromEntries(Object.entries(q).sort(([a], [b]) => (a < b ? -1 : 1)))
      : q,
  );
