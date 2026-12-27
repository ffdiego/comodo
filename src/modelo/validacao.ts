import { T } from '../catalogo';
import { limparArmario } from './marcenaria';
import {
  FORMATO_PLANTA,
  type CenaLuz,
  type Circuito,
  type Decoracao,
  type DecoracaoPadrao,
  type Item,
  type Minha,
  type Montagem,
  type Piso,
  type Planta,
  type Versao,
} from './tipos';

type Solto = Record<string, unknown>;
const objeto = (v: unknown): v is Solto => !!v && typeof v === 'object' && !Array.isArray(v);
const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const LISTAS = ['paredes', 'aberturas', 'comodos', 'blocos', 'fixos'] as const;
const TIPOS_COMODO = ['sala', 'quarto', 'escritorio', 'cozinha', 'servico', 'banheiro', 'varanda', 'circulacao'];
const NUMEROS = ['x', 'y', 'r', 'w', 'd', 'h', 'z', 's', 'lm', 'k', 'pw', 'va', 'm', 'btu'];

const MATERIAIS = ['concreto', 'ceramico', 'bloco', 'tijolo', 'drywall'];
const CONSTRUCAO = {
  externas: MATERIAIS,
  internas: MATERIAIS,
  cor: ['clara', 'media', 'escura'],
  vidro: ['comum', 'laminado', 'fume', 'pelicula', 'duplo'],
  acima: ['vizinho', 'cobertura'],
  abaixo: ['vizinho', 'solo'],
};

const lugarValido = (v: unknown): boolean =>
  objeto(v) &&
  typeof v.nome === 'string' &&
  numero(v.lat) &&
  Math.abs(v.lat) <= 90 &&
  numero(v.lon) &&
  Math.abs(v.lon) <= 180 &&
  numero(v.fuso) &&
  Math.abs(v.fuso) <= 14;

/** Erros de uma planta que veio de fora, em português. Lista vazia quer dizer que ela pode ser usada. */
export function validar(v: unknown): string[] {
  if (!objeto(v)) return ['Isso não é uma planta em JSON.'];
  const e: string[] = [];
  if (v.formato !== FORMATO_PLANTA) e.push(`O campo "formato" precisa ser "${FORMATO_PLANTA}".`);
  for (const k of LISTAS) if (!Array.isArray(v[k])) e.push(`Falta a lista "${k}".`);
  if (v.peDireito != null && !(numero(v.peDireito) && v.peDireito >= 180 && v.peDireito <= 1000))
    e.push('O "peDireito" precisa ser um número entre 180 e 1000.');
  if (v.norte != null && !numero(v.norte)) e.push('O "norte" precisa ser um número, em graus.');
  if (v.lugar != null && !lugarValido(v.lugar)) e.push('O "lugar" precisa ter nome, "lat", "lon" e "fuso".');
  if (
    v.vizinhos != null &&
    !(
      Array.isArray(v.vizinhos) &&
      v.vizinhos.every(
        (q) =>
          objeto(q) &&
          ['x', 'y', 'l', 'p'].every((k) => numero(q[k])) &&
          ['z', 'h'].every((k) => q[k] == null || numero(q[k])),
      )
    )
  )
    e.push('Cada um dos "vizinhos" precisa ter x, y, l e p.');
  if (e.length) return e;

  const L = v as Record<(typeof LISTAS)[number], Solto[]>;
  const ids = new Set<string>();
  for (const k of LISTAS)
    L[k].forEach((o, i) => {
      if (!objeto(o)) return void e.push(`${k}[${i}] inválido`);
      if (typeof o.id !== 'string' || !o.id || ids.has(o.id)) e.push(`${k}[${i}]: "id" ausente ou repetido`);
      else ids.add(o.id);
    });
  if (e.length) return e;

  const nums = (o: Solto, campos: string[], quem: string) => {
    for (const k of campos) if (!numero(o[k])) e.push(`${quem}: falta o número "${k}"`);
  };
  /** campos que podem faltar, mas não podem ser texto */
  const talvez = (o: Solto, campos: string[], quem: string) => {
    for (const k of campos) if (o[k] != null && !numero(o[k])) e.push(`${quem}: "${k}" precisa ser número`);
  };
  /** campos que podem faltar, mas só aceitam alguns valores */
  const escolhas = (o: Solto, campos: Record<string, readonly string[]>, quem: string) => {
    for (const [k, L] of Object.entries(campos))
      if (o[k] != null && !L.includes(o[k] as string)) e.push(`${quem}: "${k}" precisa ser ${L.join(', ')}`);
  };
  L.paredes.forEach((w) => {
    nums(w, ['x1', 'y1', 'x2', 'y2', 'e'], `Parede ${w.id}`);
    escolhas(w, { mat: MATERIAIS, divisa: ['rua', 'vizinho'] }, `Parede ${w.id}`);
  });
  if (v.construcao != null) {
    if (!objeto(v.construcao)) e.push('A "construcao" precisa ser um objeto.');
    else escolhas(v.construcao, CONSTRUCAO, 'Construção');
  }
  L.aberturas.forEach((a) => {
    nums(a, ['pos', 'l'], `Abertura ${a.id}`);
    talvez(a, ['h', 'peitoril', 'lado'], `Abertura ${a.id}`);
    if (!L.paredes.some((w) => w.id === a.parede)) e.push(`Abertura ${a.id}: a parede "${a.parede}" não existe`);
    if (!['porta', 'janela', 'vidro', 'guarda', 'vao'].includes(a.tipo as string))
      e.push(`Abertura ${a.id}: tipo desconhecido`);
    if (a.tipo === 'janela') nums(a, ['peitoril', 'h'], `Janela ${a.id}`);
  });
  L.comodos.forEach((c) => {
    if (typeof c.nome !== 'string') e.push(`Cômodo ${c.id}: falta "nome"`);
    if (!TIPOS_COMODO.includes(c.tipo as string))
      e.push(`Cômodo ${c.id}: "tipo" precisa ser ${TIPOS_COMODO.join(', ')}`);
    if (c.ar != null && typeof c.ar !== 'boolean') e.push(`Cômodo ${c.id}: "ar" precisa ser true ou false`);
    if (c.tomadas != null && !(Number.isInteger(c.tomadas) && (c.tomadas as number) >= 0))
      e.push(`Cômodo ${c.id}: "tomadas" precisa ser um número inteiro`);
    if (!Array.isArray(c.areas) || !c.areas.length) e.push(`Cômodo ${c.id}: falta "areas"`);
    else for (const a of c.areas) nums(objeto(a) ? a : {}, ['x', 'y', 'l', 'p'], `Cômodo ${c.id}`);
  });
  L.blocos.forEach((b) => nums(b, ['x', 'y', 'l', 'p'], `Bloco ${b.id}`));
  L.fixos.forEach((f) => {
    nums(f, ['x', 'y', 'w', 'd', 'r'], `Peça fixa ${f.id}`);
    talvez(f, ['h', 'z', 'm'], `Peça fixa ${f.id}`);
    if (T[f.t as string]?.mod !== 'fixo') e.push(`Peça fixa ${f.id}: tipo "${f.t}" não existe`);
  });
  if (v.cortes != null) {
    if (!Array.isArray(v.cortes)) e.push('"cortes" precisa ser uma lista.');
    else
      (v.cortes as unknown[]).forEach((c, i) => {
        if (!objeto(c) || typeof c.id !== 'string' || !c.id || ids.has(c.id))
          return void e.push(`cortes[${i}]: "id" ausente ou repetido`);
        ids.add(c.id);
        if (typeof c.nome !== 'string') e.push(`Corte ${c.id}: falta "nome"`);
        nums(c, ['x1', 'y1', 'x2', 'y2'], `Corte ${c.id}`);
        talvez(c, ['lado'], `Corte ${c.id}`);
      });
  }
  if (v.decoracaoPadrao != null && !(objeto(v.decoracaoPadrao) && Array.isArray(v.decoracaoPadrao.itens)))
    e.push('A "decoracaoPadrao" precisa ter a lista "itens".');
  return e;
}

const brilho = (v: unknown): boolean => numero(v) || (Array.isArray(v) && v.every(numero));
function limparItem(v: unknown): Item | null {
  if (!objeto(v) || typeof v.id !== 'string' || typeof v.t !== 'string') return null;
  const t = T[v.t];
  if (!t || t.mod === 'fixo' || !['x', 'y', 'r', 'w', 'd'].every((k) => numero(v[k]))) return null;
  const i: Solto = { ...v, n: typeof v.n === 'string' ? v.n : t.n };
  for (const k of NUMEROS) if (i[k] != null && !numero(i[k])) delete i[k];
  if (i.c != null && !numero(i.c) && typeof i.c !== 'string') delete i.c;
  if (i.arte != null && typeof i.arte !== 'string') delete i.arte;
  if (i.rob != null && typeof i.rob !== 'string') delete i.rob;
  if (i.arm != null) {
    i.arm = limparArmario(i.arm);
    if (!i.arm) delete i.arm;
  }
  if (i.br != null && !brilho(i.br)) delete i.br;
  if (i.cmd != null) i.cmd = Array.isArray(i.cmd) ? i.cmd.filter((q) => typeof q === 'string') : [];
  return i as unknown as Item;
}

const PISOS = ['p', 'c', 'n', 'q'];
const limparPiso = (v: unknown): Piso => (PISOS.includes(v as string) ? v : 'c') as Piso;
export function limparItens(v: unknown): Item[] {
  const vistos = new Set<string>();
  return (Array.isArray(v) ? v : [])
    .map(limparItem)
    .filter((i) => i !== null)
    .filter((i) => !vistos.has(i.id) && vistos.add(i.id));
}
const limparAcab = (v: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(objeto(v) ? v : {}).filter((q): q is [string, string] => /^(k|#[0-9a-f]{6})$/i.test(String(q[1]))),
  );
const limparCircuitos = (v: unknown): Circuito[] =>
  (Array.isArray(v) ? v : []).filter(
    (c): c is Circuito => objeto(c) && typeof c.id === 'string' && typeof c.n === 'string' && numero(c.v) && c.v > 0,
  );
/** Aproveita o que dá para usar de uma decoração e descarta peças que o catálogo não conhece. */
export function limparDecoracao(v: unknown): Decoracao {
  const o: Solto = objeto(v) ? v : {};
  return {
    piso: objeto(o.piso)
      ? Object.fromEntries(Object.entries(o.piso).map(([k, p]) => [k, limparPiso(p)]))
      : limparPiso(o.piso),
    acab: limparAcab(o.acab),
    itens: limparItens(o.itens),
    circuitos: limparCircuitos(o.circuitos),
  };
}
const limparCenas = (v: unknown): CenaLuz[] =>
  (Array.isArray(v) ? v : [])
    .filter((c) => objeto(c) && typeof c.n === 'string' && objeto(c.luz))
    .map(
      (c) =>
        ({ n: c.n, luz: Object.fromEntries(Object.entries(c.luz as Solto).filter(([, q]) => brilho(q))) }) as CenaLuz,
    );
/** Decoração de um cômodo, feita pela pessoa. null quando não dá para saber de onde ela é. */
export function limparMinha(v: unknown): Minha | null {
  if (!objeto(v) || typeof v.planta !== 'string' || typeof v.comodo !== 'string') return null;
  const m: Minha = {
    nome: String(v.nome || 'Minha decoração'),
    planta: v.planta,
    comodo: v.comodo,
    ord: numero(v.ord) ? v.ord : 0,
    piso: limparPiso(v.piso),
    acab: limparAcab(v.acab),
    itens: limparItens(v.itens),
  };
  if (typeof v.de === 'string') m.de = v.de;
  const cenas = limparCenas(v.cenas);
  if (cenas.length) m.cenas = cenas;
  return m;
}
export function limparMontagem(v: unknown): Montagem {
  const o: Solto = objeto(v) ? v : {};
  const conta = Object.entries(objeto(o.conta) ? o.conta : {}).filter(
    (q): q is [string, number] => numero(q[1]) && q[1] >= 0,
  );
  return {
    ...(conta.length ? { conta: Object.fromEntries(conta) } : {}),
    comodos: Object.fromEntries(
      Object.entries(objeto(o.comodos) ? o.comodos : {}).filter((q): q is [string, string] => typeof q[1] === 'string'),
    ),
    circuitos: limparCircuitos(o.circuitos),
  };
}
export function limparVersao(v: Versao): Versao {
  return { nome: String(v.nome ?? 'Versão'), ord: numero(v.ord) ? v.ord : 0, planta: v.planta, ...limparDecoracao(v) };
}
/** Completa uma planta já validada. */
export function limparPlanta(v: unknown): Planta {
  const p = v as Planta;
  const limpa: Planta = { ...p, nome: String(p.nome || 'Planta importada'), peDireito: p.peDireito ?? 250 };
  if (p.colecao === 'apartamento-sem-sacada') {
    // o primeiro "sem sacada" do aplicativo era o do térreo, e pode estar salvo com o nome antigo
    limpa.colecao = 'apartamento-terreo';
    if (p.nome === 'Apartamento sem sacada') limpa.nome = 'Apartamento térreo';
  }
  if (p.decoracaoPadrao) {
    const nome = p.decoracaoPadrao.nome;
    const d: DecoracaoPadrao = { ...limparDecoracao(p.decoracaoPadrao) };
    if (typeof nome === 'string') d.nome = nome;
    limpa.decoracaoPadrao = d;
  }
  return limpa;
}
