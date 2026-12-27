import {
  CORES,
  NOMES,
  OBRAS,
  T,
  cor,
  ehArmario,
  ehInterruptor,
  ehRobo,
  lmBase,
  moduloDe,
  temPreco,
  wattsBase,
} from '../catalogo';
import { PAREDES, TAMANHOS } from '../conforto';
import { base } from '../geometria';
import {
  acharCorte,
  acharItem,
  acharParte,
  e,
  itens,
  casa,
  donoDe,
  mexivel,
  planta,
  type ListaPlanta,
} from '../estado/loja';
import { editar } from '../estado/historico';
import { esc, num } from '../modelo/texto';
import type {
  Abertura,
  Area,
  Bloco,
  Comodo,
  Corte,
  EstadoPonto,
  Item,
  Parede,
  Peca,
  TipoComodo,
} from '../modelo/tipos';
import { escolherCorte, inverterCorte } from '../acoes/cortes';
import { duplicar, remover, temAltura } from '../acoes/pecas';
import { $, alvo, esquecerHtml, html } from './dom';
import { cliqueArmario, digitarArmario, fichaArmario, frenteDoArmario } from './marcenaria';
import { campoPreco, ligarPrecos, notaPreco } from './precos';
import { fichaRobo } from './robo';
import { oferta } from './trava';
import { ABERTURAS, COMODOS, ESTADOS } from './rotulos';
import { atualizar } from '../estado/loja';

const campo = (id: string, nome: string, v: number | string, extra = '') =>
  `<label>${nome}<input id="${id}" type="number" step="any" inputmode="decimal" value="${v}" ${extra}></label>`;
const opcoes = (L: [string | number, string][], atual: string | number | undefined) =>
  L.map(([v, n]) => `<option value="${esc(v)}" ${v === atual ? 'selected' : ''}>${esc(n)}</option>`).join('');
const cabecalho = (t: string) => `<header><h2>${esc(t)}</h2><button data-a="x" aria-label="Fechar">✕</button></header>`;
const decimal = (n: number) => num(n).replace(',', '.');
const comprimento = (w: Parede) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);

const TONS: [number, string][] = [
  [2200, 'Âmbar, 2200 K'],
  [2700, 'Quente, 2700 K'],
  [3000, 'Quente, 3000 K'],
  [4000, 'Neutra, 4000 K'],
  [6500, 'Fria, 6500 K'],
];

// ---------- móveis, luminárias e pontos elétricos ----------
const paleta = (c: number | string) =>
  `<div class="sw">${CORES.map(
    (h, k) =>
      `<button data-c="${k}" aria-label="Cor ${NOMES[k]}" aria-pressed="${c === k}" style="background:${h}"></button>`,
  ).join('')}<input type="color" id="chex" aria-label="Outra cor" value="${cor(c)}"></div>`;

const camposLuz = (i: Item) =>
  `<div class="f">${campo('p_lm', 'Lúmens', i.lm || lmBase(i.t))}${campo('p_pw', 'Watts', i.pw || wattsBase(i.t))}${i.t === 'track' ? campo('p_s', 'Spots', i.s || 1) : ''}</div>` +
  `<label>Cor da luz<select id="p_k">${opcoes(TONS, i.k || 2700)}</select></label>` +
  (i.t === 'track'
    ? `<label>Direção<select id="p_m"><option value="0">Para o lado</option><option value="1" ${i.m ? 'selected' : ''}>Para baixo</option></select></label>`
    : '') +
  `<label class="lin"><input type="checkbox" id="p_on" ${i.off ? '' : 'checked'}>Acesa</label>`;

function camposEletrica(i: Item, z: number): string {
  const chave = ehInterruptor(i);
  let s = `<label>Estado<select id="p_st">${opcoes(Object.entries(ESTADOS), i.st)}</select></label>`;
  if (i.t !== 'qdc') {
    const semCarga = i.t === 'prede' || (chave && i.t !== 'intt');
    const circuitos = casa().circuitos.map((c): [string, string] => [c.id, c.n]);
    s += `<div class="f d2">${semCarga ? '' : campo('p_va', 'Potência (VA)', i.va || 0)}<label>Circuito<select id="p_ci"><option value="">Nenhum</option>${opcoes(circuitos, i.ci)}</select></label></div>`;
  }
  if (T[i.t]!.q)
    s += `<div class="bt">${(
      [
        [30, 'Baixa'],
        [110, 'Média'],
        [220, 'Alta'],
      ] as const
    )
      .map(([v, n]) => `<button data-z="${v}" aria-pressed="${z === v}">${n}, ${v} cm</button>`)
      .join('')}</div>`;
  if (chave) {
    const luzes = itens().filter((l) => moduloDe(l.t) === 'luz');
    s +=
      '<h3>Comanda</h3>' +
      (luzes
        .map(
          (l) =>
            `<label class="lin"><input type="checkbox" id="k_${esc(l.id)}" data-cmd="${esc(l.id)}" ${i.cmd?.includes(l.id) ? 'checked' : ''}>${esc(l.n)}</label>`,
        )
        .join('') || '<p class="nota">Coloque luminárias no módulo de iluminação.</p>');
  }
  return s;
}
function fichaItem(i: Item): string {
  const q = T[i.t]!;
  const z = base(i, itens(), planta().fixos);
  const eletrica = q.mod === 'eletrica';
  const s =
    `<label>Nome<input id="p_n" maxlength="40" value="${esc(i.n)}"></label>` +
    (!eletrica || i.t === 'qdc'
      ? `<div class="f">${campo('p_w', 'Largura', i.w)}${campo('p_d', 'Profund.', i.d)}${campo('p_h', 'Altura', i.h || q.h)}</div>`
      : '') +
    `<div class="f">${campo('p_r', 'Ângulo', i.r, 'step="15"')}${temAltura(i) ? campo('p_z', 'Do piso', decimal(z)) : ''}</div>` +
    (ehArmario(i) ? fichaArmario(i, mexivel(i)) : '') +
    (i.t === 'ar'
      ? `<label>Capacidade<select id="p_btu">${opcoes(
          TAMANHOS.map((v): [number, string] => [v, `${v.toLocaleString('pt-BR')} BTU/h`]),
          i.btu ?? q.o!.btu,
        )}</select></label>`
      : '') +
    (q.mod === 'luz' ? camposLuz(i) : '') +
    (i.arte
      ? `<label>Imagem<select id="p_arte">${opcoes(
          OBRAS.map((o): [string, string] => [o.id, o.nome]),
          i.arte,
        )}</select></label><p class="nota">A cor abaixo é a da moldura.</p>`
      : '') +
    (eletrica ? camposEletrica(i, z) : paleta(i.c ?? q.c)) +
    `<div class="bt ed"><button data-a="rot">Girar 90°</button><button data-a="cp">Duplicar</button><button data-a="rm" class="risco">Remover</button></div>`;
  const nota = q.tom
    ? `<p class="nota">Pede tomada de ${q.tom.a} A${q.tom.ex ? ', em circuito só dela' : ''}.</p>`
    : '';
  const preco = temPreco(i) ? `<div class="li"><span>Preço${notaPreco(i)}</span>${campoPreco(i, 'v_preco')}</div>` : '';
  const presa = e.edita && !mexivel(i) ? oferta(donoDe(i)) : '';
  return `${cabecalho(q.n)}${presa}${ehRobo(i) ? fichaRobo(i) : ''}<fieldset ${mexivel(i) ? '' : 'disabled'}>${s}</fieldset>${preco}${nota}`;
}

// ---------- partes da planta ----------
type Parte = NonNullable<ReturnType<typeof acharParte>>['parte'];
const FICHAS: Record<ListaPlanta, (o: never) => { titulo: string; campos: string }> = {
  paredes: (w: Parede) => ({
    titulo: 'Parede',
    campos: `<div class="f d2">${campo('e_x1', 'Começo x', w.x1)}${campo('e_y1', 'Começo y', w.y1)}${campo('e_x2', 'Fim x', w.x2)}${campo('e_y2', 'Fim y', w.y2)}${campo('e_L', 'Comprimento', decimal(comprimento(w)))}${campo('e_e', 'Espessura', w.e)}</div><div class="f d2"><label>Material<select id="e_mat">${opcoes([['', 'O da construção'], ...Object.entries(PAREDES).map(([k, m]): [string, string] => [k, m.n])], w.mat ?? '')}</select></label><label>Se não for cômodo<select id="e_divisa">${opcoes(
      [
        ['', 'Rua'],
        ['vizinho', 'Vizinho ou corredor'],
      ],
      w.divisa === 'vizinho' ? 'vizinho' : '',
    )}</select></label></div>`,
  }),
  aberturas: (a: Abertura) => ({
    titulo: ABERTURAS[a.tipo],
    campos:
      `<div class="f d2">${campo('e_pos', 'Distância do começo', a.pos)}${campo('e_l', 'Largura', a.l)}${campo('e_h', 'Altura', a.h || 212)}${a.tipo === 'janela' ? campo('e_peitoril', 'Peitoril', a.peitoril ?? 110) : ''}</div>` +
      (a.tipo === 'porta'
        ? `<div class="bt"><button data-a="dob">Trocar dobradiça</button><button data-a="lad">Trocar lado</button><button data-a="fec" aria-pressed="${!!a.fechada}">Mostrar fechada</button></div>`
        : ''),
  }),
  comodos: (c: Comodo) => ({
    titulo: 'Cômodo',
    campos:
      `<label>Tipo<select id="e_tipo">${opcoes(COMODOS, c.tipo)}</select></label>` +
      c.areas
        .map(
          (a, j) =>
            `<div class="f d2">${campo('a_x_' + j, 'x', a.x)}${campo('a_y_' + j, 'y', a.y)}${campo('a_l_' + j, 'Largura', a.l)}${campo('a_p_' + j, 'Profund.', a.p)}</div>`,
        )
        .join('') +
      campo(
        'e_tomadas',
        'Tomadas que a obra entrega',
        c.tomadas ?? '',
        'min="0" step="1" placeholder="Não informado"',
      ) +
      '<div class="bt"><button data-a="mais">Somar outro retângulo</button></div>',
  }),
  blocos: (b: Bloco) => ({
    titulo: b.tipo === 'sanca' ? 'Sanca' : 'Shaft',
    campos: `<div class="f d2">${campo('e_x', 'x', b.x)}${campo('e_y', 'y', b.y)}${campo('e_l', 'Largura', b.l)}${campo('e_p', 'Profund.', b.p)}</div>`,
  }),
  fixos: (f: Peca) => ({
    titulo: T[f.t]!.n,
    campos: `<div class="f">${campo('e_w', 'Largura', f.w)}${campo('e_d', 'Profund.', f.d)}${campo('e_r', 'Ângulo', f.r)}${campo('e_x', 'Centro x', f.x)}${campo('e_y', 'Centro y', f.y)}${T[f.t]!.z ? campo('e_z', 'Do piso', f.z ?? T[f.t]!.z) : ''}</div>`,
  }),
};
function fichaParte(lista: ListaPlanta, o: Parte): string {
  const presa = !(e.edita && e.destravada);
  const { titulo, campos } = FICHAS[lista](o as never);
  const nome = 't' in o ? o.n : o.nome;
  const botoes = presa
    ? ''
    : `<div class="bt">${lista === 'fixos' ? '<button data-a="frot">Girar 90°</button>' : ''}<button data-a="rm" class="risco">Remover</button></div>`;
  return (
    `${cabecalho(titulo)}<fieldset ${presa ? 'disabled' : ''}><label>Nome<input id="e_nome" maxlength="50" value="${esc(nome ?? '')}"></label>${campos}${botoes}</fieldset>` +
    (presa && e.edita
      ? '<p class="nota">A planta está travada. Destrave no painel ao lado para mudar medidas.</p>'
      : '') +
    (lista === 'paredes' ? '<div class="bt"><button data-a="pintar">Pintar paredes</button></div>' : '')
  );
}

const fichaCorte = (c: Corte) =>
  `${cabecalho('Corte')}<fieldset ${e.edita ? '' : 'disabled'}><label>Nome<input id="k_nome" maxlength="40" value="${esc(c.nome)}"></label>` +
  `<div class="bt"><button data-a="kinv">Olhar para o outro lado</button><button data-a="rm" class="risco">Remover</button></div>` +
  `<div class="f d2">${campo('k_x1', 'Começo x', c.x1)}${campo('k_y1', 'Começo y', c.y1)}${campo('k_x2', 'Fim x', c.x2)}${campo('k_y2', 'Fim y', c.y2)}</div></fieldset>` +
  (e.corte === c.id ? '' : '<div class="bt"><button data-a="kver" class="forte">Ver este corte</button></div>') +
  `<p class="nota">A seta mostra para onde você olha. Aparece o que está entre a linha e a parede do fundo, nos cômodos que ela atravessa. Arraste a linha ou as pontas na planta.</p>`;

// ---------- desenho ----------
const painel = $('insp');
/** Mostra as propriedades do que está selecionado. */
export function mostrarInspetor(): void {
  const i = acharItem(e.sel);
  const c = acharCorte(e.sel);
  const p = !i && !c && e.modo === 'planta' ? acharParte(e.sel) : null;
  painel.hidden = !i && !p && !c;
  if (painel.hidden) {
    painel.dataset.k = '';
    esquecerHtml(painel);
    return;
  }
  const s = i ? fichaItem(i) : c ? fichaCorte(c) : fichaParte(p!.lista, p!.parte);
  const chave = e.sel + e.modo + mexivel(i);
  // enquanto a pessoa digita em um campo, o painel não é refeito: só os outros campos mudam
  const f = document.activeElement;
  if (painel.dataset.k === chave && painel.contains(f) && f!.matches('input:not([type=checkbox])')) {
    for (const novo of new DOMParser()
      .parseFromString(s, 'text/html')
      .querySelectorAll<HTMLInputElement>('input[id]')) {
      const v = $<HTMLInputElement>(novo.id);
      if (v && v !== f && v.type !== 'checkbox') v.value = novo.getAttribute('value') ?? '';
    }
    if (i && ehArmario(i)) $('armf').outerHTML = frenteDoArmario(i);
    esquecerHtml(painel);
    return;
  }
  painel.dataset.k = chave;
  html(painel, s);
}

// ---------- campos ----------
const volta = (n: number) => ((n % 360) + 360) % 360;
const LIMITES: Record<string, [number, number]> = {
  w: [2, 800],
  d: [1, 800],
  h: [1, 400],
  z: [0, 400],
  r: [-360, 720],
  lm: [10, 20000],
  pw: [1, 500],
  s: [1, 20],
  k: [1800, 7000],
  m: [0, 1],
  va: [0, 15000],
  btu: [5000, 60000],
};
function mudarItem(i: Item, k: string, el: HTMLInputElement): void {
  const v = el.value;
  if (k === 'n') return void (v.trim() && editar(() => (i.n = v), 'n' + i.id));
  if (k === 'on') return editar(() => (i.off = !el.checked));
  if (k === 'st') return editar(() => (i.st = v as EstadoPonto));
  if (k === 'arte') return editar(() => (i.arte = v));
  if (k === 'ci') return editar(() => (i.ci = v));
  const n = parseFloat(v);
  const lim = LIMITES[k];
  if (!lim || !(n >= lim[0] && n <= lim[1])) return;
  editar(() => {
    if (k === 's') {
      // mais spots no trilho: a luz e o consumo crescem juntos
      const novo = Math.round(n);
      const antes = i.s || 1;
      i.lm = Math.round(((i.lm || lmBase(i.t)) / antes) * novo);
      i.pw = Math.round(((i.pw || wattsBase(i.t)) / antes) * novo);
      i.s = novo;
    } else Object.assign(i, { [k]: k === 'r' ? volta(n) : n });
  }, k + i.id);
}
function mudarParte(o: Parte, id: string, v: string): void {
  const k = id.slice(2);
  if (k === 'nome') {
    if (v.trim()) editar(() => Object.assign(o, { ['t' in o ? 'n' : 'nome']: v }), 'en' + o.id, 'p');
    return;
  }
  if (k === 'tipo') return editar(() => ((o as Comodo).tipo = v as TipoComodo), '', 'p');
  if (k === 'mat' || k === 'divisa')
    return editar(() => Object.assign(o, { [k]: v || (k === 'divisa' ? 'rua' : undefined) }), '', 'p');
  const n = parseFloat(v);
  if (k === 'tomadas') {
    if (v && !(Number.isInteger(n) && n >= 0 && n <= 50)) return;
    return editar(() => ((o as Comodo).tomadas = v ? n : undefined), id + o.id, 'p');
  }
  if (!Number.isFinite(n) || Math.abs(n) > 5000) return;
  if (id.startsWith('a_')) {
    const [c, j] = k.split('_') as [keyof Area, string];
    if ((c === 'l' || c === 'p') && n < 10) return;
    return editar(() => ((o as Comodo).areas[+j]![c] = n), id + o.id, 'p');
  }
  if (['l', 'e', 'w', 'd', 'h', 'L', 'p'].includes(k) && n < 1) return;
  editar(
    () => {
      if (k !== 'L') return void Object.assign(o, { [k]: k === 'r' ? volta(n) : n });
      const w = o as Parede;
      const L = comprimento(w) || 1;
      w.x2 = Math.round((w.x1 + ((w.x2 - w.x1) / L) * n) * 10) / 10;
      w.y2 = Math.round((w.y1 + ((w.y2 - w.y1) / L) * n) * 10) / 10;
    },
    id + o.id,
    'p',
  );
}

export function ligarInspetor(): void {
  ligarPrecos(painel);
  painel.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    const { id, value } = el;
    const i = acharItem(e.sel);
    const sel = e.sel!;
    const corte = acharCorte(sel);
    if (corte) {
      const k = id.slice(2);
      const n = parseFloat(value);
      if (k === 'nome') return void (value.trim() && editar(() => (corte.nome = value), id + sel, 'p'));
      if (/^[xy][12]$/.test(k) && Math.abs(n) <= 5000) editar(() => Object.assign(corte, { [k]: n }), id + sel, 'p');
      return;
    }
    if (i) {
      if (id === 'chex') return editar(() => (i.c = value), 'cor' + sel);
      if (id.startsWith('m_')) return digitarArmario(i, id, value);
      if (id.startsWith('p_')) return mudarItem(i, id.slice(2), el);
      const luz = el.dataset.cmd;
      if (luz)
        editar(() => {
          const s = new Set(i.cmd);
          if (el.checked) s.add(luz);
          else s.delete(luz);
          i.cmd = [...s];
        });
    } else if (/^[ea]_/.test(id) && e.destravada) {
      const p = acharParte(sel);
      if (p) mudarParte(p.parte, id, value);
    }
  });
  painel.addEventListener('click', (ev) => {
    const armario = acharItem(e.sel);
    const vao = alvo<SVGElement>(ev, '[data-vao]')?.dataset.vao;
    if (armario && vao) return cliqueArmario(armario, 'vao', vao);
    const b = alvo(ev, 'button');
    if (!b) return;
    const { a, c, z } = b.dataset;
    const sel = e.sel!;
    if (a === 'x') {
      e.sel = null;
      return atualizar();
    }
    if (a === 'rm') return remover();
    const corte = acharCorte(sel);
    if (corte && a === 'kinv') return inverterCorte(corte);
    if (corte && a === 'kver') return escolherCorte(sel);
    if (a === 'pintar') {
      Object.assign(e, { modo: 'pintura', sel: null });
      return atualizar();
    }
    const i = acharItem(sel);
    if (i) {
      if (a === 'rplanta') {
        e.vista = '2d';
        return atualizar();
      }
      if (b.dataset.robo) return editar(() => (i.rob = b.dataset.robo));
      if (b.dataset.arm) return cliqueArmario(i, b.dataset.arm, b.dataset.v ?? '');
      if (c) editar(() => (i.c = +c));
      else if (z) editar(() => (i.z = +z));
      else if (a === 'rot') editar(() => (i.r = (i.r + 90) % 360));
      else if (a === 'cp') duplicar(i);
      return;
    }
    const o = e.destravada ? acharParte(sel)?.parte : null;
    if (!o) return;
    const abertura = o as Abertura;
    const mudancas: Record<string, () => void> = {
      dob: () => (abertura.dobradica = abertura.dobradica === 'fim' ? 'inicio' : 'fim'),
      lad: () => (abertura.lado = (abertura.lado ?? 1) < 0 ? 1 : -1),
      fec: () => (abertura.fechada = !abertura.fechada),
      frot: () => ((o as Peca).r = ((o as Peca).r + 90) % 360),
      mais: () => {
        const { areas } = o as Comodo;
        const q = areas.at(-1)!;
        areas.push({ x: q.x + q.l, y: q.y, l: 100, p: 100 });
      },
    };
    if (a && mudancas[a]) editar(mudancas[a], '', 'p');
  });
}
