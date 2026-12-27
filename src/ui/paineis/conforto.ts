import { colocarAr, colocarCortinas } from '../../acoes/pecas';
import { focar } from '../../acoes/decoracoes';
import { T } from '../../catalogo';
import {
  ABAIXO,
  ACIMA,
  BTU_POR_M2,
  CALOR_FORTE,
  CORES_FORA,
  ESTACOES,
  HORARIOS,
  PAREDES,
  PASSOS,
  VIDROS,
  VENTILADOR,
  areaAberta,
  arPertoDe,
  construcaoDe,
  costumaTerAr,
  dimensionar,
  distancia,
  faixaDe,
  picoCom,
  TAMANHOS,
  preparar,
  simular,
  valendo,
  type Ajustes,
  type Aparelho,
  type Casa,
  type Estacao,
  type Opcoes,
  type Resultado,
} from '../../conforto';
import { atualizar, e, itens, livre } from '../../estado/loja';
import { comodoDaPeca, type Geometria } from '../../geometria';
import { dec, esc } from '../../modelo/texto';
import { lugarDa } from '../../sol/cidades';
import type { Construcao } from '../../modelo/tipos';
import { soVer, titulo, travaDoFoco } from './partes';

// ---------- contas guardadas ----------
let G: Geometria | null = null;
let chave = '';
let casa: Casa;
let contas = new Map<string, unknown>();
/** Só refaz as contas quando muda algo que esquenta ou esfria a casa. */
export function casaTermica(): Casa {
  const agora = itens()
    .map((i) =>
      i.t === 'ar' || T[i.t]?.sol != null
        ? [i.t, i.x, i.y, i.r, i.w, i.btu].join()
        : i.t + '@' + (comodoDaPeca(e.G, i)?.id ?? ''),
    )
    .sort()
    .join('|');
  if (G !== e.G || agora !== chave) {
    G = e.G;
    chave = agora;
    casa = preparar(e.G, itens());
    contas = new Map();
  }
  return casa;
}
/** Conta que só é refeita quando a casa muda. */
export function lembrada<X>(k: unknown[], f: () => X): X {
  const t = JSON.stringify(k);
  if (!contas.has(t)) contas.set(t, f());
  return contas.get(t) as X;
}
const ajustes = (): Ajustes => {
  const { janelas, ajuste, uso, forte } = e.conforto;
  return { janelas, ajuste, uso, forte };
};
const sim = (c: Casa, est: Estacao, o: Partial<Opcoes> = {}): Resultado => {
  const k = { ...ajustes(), ...o };
  return lembrada(['s', est, k], () => simular(c, est, k));
};
const aparelho = (c: Casa, id: string): Aparelho => lembrada(['d', id, ajustes()], () => dimensionar(c, id, ajustes()));
/** O aparelho que está no cômodo; sem nenhum, um do tamanho sugerido. */
const doQuarto = (c: Casa, id: string) => ({
  comodo: id,
  btu: c.Z.find((z) => z.id === id)!.btu || (aparelho(c, id).tamanho ?? aparelho(c, id).pede),
});
const comAr = (c: Casa, est: Estacao, id: string): Resultado => sim(c, est, { ar: [doQuarto(c, id)] });

// ---------- textos ----------
const g = (n: number) => dec(n, 0) + '°';
const faixa = ([a, b]: [number, number]) => `${dec(a, 0)} a ${g(b)}`;
const btu = (n: number) => n.toLocaleString('pt-BR');
const tamanho = (a: Aparelho) => (a.tamanho ? btu(a.tamanho) : 'mais de 30.000');
const opcao = (v: string | number, n: string, atual: string | number) =>
  `<option value="${v}" ${v === atual ? 'selected' : ''}>${n}</option>`;

function controles(): string {
  const k = e.conforto;
  const lista = (campo: keyof Ajustes, nome: string, L: [string | number, string][], v: string | number) =>
    `<label>${nome}<select data-conf="${campo}">${L.map(([o, n]) => opcao(o, n, v)).join('')}</select></label>`;
  return (
    `<div class="chips" role="group" aria-label="Estação">${ESTACOES.map(([v, n]) => `<button data-est="${v}" aria-pressed="${v === k.estacao}">${n}</button>`).join('')}</div>` +
    `<div class="f d2">${lista(
      'forte',
      'Dia',
      [
        [0, 'Típico'],
        [1, 'Calor forte'],
      ],
      +k.forte,
    )}${lista(
      'janelas',
      'Janelas, sem ar',
      [
        ['abertas', 'Abertas'],
        ['frescor', 'Quando refresca'],
        ['fechadas', 'Fechadas'],
      ],
      k.janelas,
    )}${lista(
      'ajuste',
      'Ar em',
      [20, 21, 22, 23, 24, 25, 26].map((v): [number, string] => [v, v + '°']),
      k.ajuste,
    )}${lista(
      'uso',
      'Ar ligado',
      [
        ['sempre', 'O dia todo'],
        ['noite', 'Das 20h às 7h'],
        ['dia', 'Das 8h às 18h'],
      ],
      k.uso,
    )}</div>`
  );
}

/** De onde saíram os números, dizendo o que é suposto. */
function base(c: Casa): string {
  const dito = e.G.P.construcao ?? {};
  const k = construcaoDe(e.G.P);
  const li = (campo: keyof Construcao, nome: string, valor: string) =>
    `<div class="li"><span>${nome}</span><span class="nota">${esc(valor)}${dito[campo] ? '' : ', suposto'}</span></div>`;
  const { norte } = e.G.P;
  const lugar = lugarDa(e.G.P);
  const longe = distancia(lugar, c.clima) > 150;
  return (
    (longe
      ? `<p class="nota erro">Ainda não tenho o clima de ${esc(lugar.nome)}. Usei o de ${esc(c.clima.nome)}.</p>`
      : '') +
    `<details id="dconf"><summary>Em que a conta se baseia</summary>` +
    `<div class="li"><span>Clima</span><span class="nota">${esc(c.clima.nome)}, médias de 1991 a 2020</span></div>` +
    `<div class="li"><span>Norte</span><span class="nota">${norte == null ? 'para cima no desenho, suposto' : `${dec(norte, 0)}° no desenho`}</span></div>` +
    li('externas', 'Paredes de fora', PAREDES[k.externas].n) +
    li('internas', 'Paredes de dentro', PAREDES[k.internas].n) +
    li('cor', 'Pintura de fora', CORES_FORA[k.cor].n) +
    li('vidro', 'Vidros', VIDROS[k.vidro].n) +
    li('acima', 'Em cima', ACIMA[k.acima]) +
    li('abaixo', 'Embaixo', ABAIXO[k.abaixo]) +
    `<div class="bt"><button data-ir="planta">Mudar em Planta</button></div>` +
    `<p class="nota">Calor forte é ${CALOR_FORTE}° acima da média, com céu limpo. O tamanho do ar é sempre calculado para um dia assim. Frentes frias não entram: em algumas noites de inverno faz bem menos do que aparece aqui.</p>` +
    `<p class="nota">É uma estimativa para comparar opções. O erro pode passar de 2°, e ela não substitui o cálculo de quem instala.</p></details>`
  );
}

// ---------- casa toda ----------
function daCasa(c: Casa): string {
  const est = e.conforto.estacao;
  const livreDeAr = sim(c, est);
  const onde = valendo(e.conforto.uso);
  return (
    titulo('Conforto', 'Temperatura estimada em cada cômodo. Toque em um para ver o ano todo e o que ajuda.') +
    controles() +
    `<table class="temp"><thead><tr><th>Cômodo</th><th>Sem ar</th><th>Com ar</th></tr></thead><tbody>` +
    `<tr><td>Na rua</td><td>${faixa(faixaDe(livreDeAr.rua))}</td><td></td></tr>` +
    c.Z.map((z) => {
      const { ar } = z;
      const falta = z.btu > 0 && z.btu < aparelho(c, z.id).pede;
      return `<tr><td><button class="n" data-conforto="${esc(z.id)}">${esc(z.nome)}${ar ? `<small>${z.btu ? `${btu(z.btu)} BTU/h${falta ? ', pequeno' : ''}` : `pede ${tamanho(aparelho(c, z.id))} BTU/h`}</small>` : costumaTerAr(z.tipo) ? '<small>sem ar próprio</small>' : ''}</button></td><td>${faixa(faixaDe(livreDeAr.ar[z.id]!))}</td><td>${ar ? g(faixaDe(comAr(c, est, z.id).ar[z.id]!, onde)[1]) : ''}</td></tr>`;
    }).join('') +
    `</tbody></table><p class="nota">Sem ar, da hora mais fresca à mais quente do dia. Com ar, o máximo enquanto ele está ligado só naquele cômodo.</p>` +
    base(c)
  );
}

// ---------- um cômodo ----------
const L = 280;
const A = 130;
let curvas: { nome: string; v: Float64Array }[] = [];
function grafico(rua: Float64Array, sem: Float64Array, com: Float64Array | null): string {
  curvas = [{ nome: 'rua', v: rua }, { nome: 'sem ar', v: sem }, ...(com ? [{ nome: 'com ar', v: com }] : [])];
  const tudo = curvas.flatMap((c) => [...c.v]);
  const de = Math.floor(Math.min(...tudo) / 5) * 5;
  const ate = Math.ceil(Math.max(...tudo) / 5) * 5;
  const y = (t: number) => 8 + (A - 28) * (1 - (t - de) / (ate - de || 1));
  const x = (s: number) => 26 + ((L - 30) * s) / PASSOS;
  const linha = (v: Float64Array, k: string) =>
    `<polyline class="${k}" points="${[...v].map((t, s) => `${x(s + 0.5).toFixed(1)},${y(t).toFixed(1)}`).join(' ')}"/>`;
  const graus = Array.from({ length: (ate - de) / 5 + 1 }, (_, i) => de + i * 5);
  return (
    `<div class="legenda"><span class="rua">Rua</span><span class="sem">Sem ar</span>${com ? '<span class="com">Com ar</span>' : ''}</div>` +
    `<svg id="curva" class="curva" viewBox="0 0 ${L} ${A}" role="img" aria-label="Temperatura ao longo do dia">` +
    graus
      .map((t) => `<path d="M26 ${y(t)}H${L - 4}"/><text x="20" y="${y(t) + 4}" text-anchor="end">${t}°</text>`)
      .join('') +
    [0, 6, 12, 18]
      .map((h) => `<text x="${x((h * PASSOS) / 24)}" y="${A - 4}" ${h ? 'text-anchor="middle"' : ''}>${h}h</text>`)
      .join('') +
    linha(rua, 'rua') +
    linha(sem, 'sem') +
    (com ? linha(com, 'com') : '') +
    `<path id="mirac" class="mirac" d=""/></svg><p class="nota" id="leitura">Passe o dedo ou o mouse para ler cada hora.</p>`
  );
}

/** O que o ar dos quartos faz por um cômodo sem ar próprio, com as portas abertas. */
function arDosOutros(c: Casa, id: string): string {
  const quem = arPertoDe(c, id);
  if (!quem.length) return '';
  const { estacao, uso, ajuste } = e.conforto;
  const onde = valendo(uso);
  const ar = quem.map((z) => doQuarto(c, z.id));
  const max = (r: Resultado, q: string) => faixaDe(r.ar[q]!, onde)[1];
  const soma = (r: Resultado) => r.carga.reduce((t, v) => t + v, 0);
  const fechadas = sim(c, estacao, { ar });
  const abertas = sim(c, estacao, { ar, ate: id });
  const linha = (n: string, r: Resultado) =>
    `<div class="li"><span>${n}</span><span>até ${dec(max(r, id), 1)}°</span></div>`;
  const quais = quem.map((z, k) => `${esc(z.nome)} com ${btu(ar[k]!.btu)} BTU/h`).join(' e ');
  const quentes = quem
    .filter((z) => max(abertas, z.id) > ajuste + 0.3)
    .map((z) => `${esc(z.nome)} chegaria a ${dec(max(abertas, z.id), 1)}°`);
  const mais = Math.round((soma(abertas) / soma(fechadas) - 1) * 100);
  return (
    `<h3>Com o ar ligado nos quartos</h3>` +
    linha('Sem ar em lugar nenhum', sim(c, estacao)) +
    linha('Portas dos quartos fechadas', fechadas) +
    linha('Portas abertas, janelas daqui fechadas', abertas) +
    `<p class="nota">${quais}, ao mesmo tempo. ${mais > 0 ? `De portas abertas, os aparelhos trabalham uns ${mais}% a mais. ` : ''}${quentes.length ? quentes.join(', ') + '. ' : ''}É a parte menos certa da conta: depende de quanto ar passa pelas portas.</p>`
  );
}

function ajudas(c: Casa, id: string): string {
  const { estacao } = e.conforto;
  const antes = faixaDe(sim(c, estacao).ar[id]!)[1];
  const testes: [string, Partial<Opcoes>][] = [];
  const z = c.Z.find((q) => q.id === id)!;
  if (z.vidros.some((v) => v.cortina > 0.5))
    testes.push(['Cortina blackout fechada', { teste: { comodo: id, cortina: T.cortb!.sol! } }]);
  if (z.vidros.length && construcaoDe(e.G.P).vidro === 'comum')
    testes.push([
      'Película de controle solar no vidro',
      { teste: { comodo: id, vidro: VIDROS.pelicula.g / VIDROS.comum.g } },
    ]);
  if (e.conforto.janelas !== 'frescor') testes.push(['Janelas abertas só quando refresca', { janelas: 'frescor' }]);
  const semAr = costumaTerAr(z.tipo) && !z.ar;
  if (!testes.length && !semAr) return '';
  const linhas = testes
    .map(([n, o]): [string, number] => [n, antes - faixaDe(sim(c, estacao, o).ar[id]!)[1]])
    .sort((a, b) => b[1] - a[1]);
  const pouco = linhas.length > 0 && linhas.every(([, d]) => d < 0.5);
  return (
    `<h3>O que baixa o pico, sem ar</h3>` +
    linhas
      .map(
        ([n, d]) =>
          `<div class="li"><span>${n}</span><span>${d >= 0.05 ? '−' + dec(d, 1) + '°' : d <= -0.05 ? '+' + dec(-d, 1) + '°' : 'nada'}</span></div>`,
      )
      .join('') +
    (pouco ? '<p class="nota">Aqui nenhuma delas muda muito: o calor vem do ar de fora e das paredes.</p>' : '') +
    (semAr
      ? `<div class="li"><span>Ventilador, na pele</span><span>até −${VENTILADOR}°</span></div><p class="nota">O ventilador não esfria o cômodo, só quem está no vento. Perto de 35° ele quase não ajuda mais.</p>`
      : '')
  );
}

function doComodo(c: Casa, id: string): string {
  const volta = `<button class="volta" data-conforto="">‹ Casa toda</button>`;
  const z = c.Z.find((q) => q.id === id);
  if (!z) return volta + titulo('Conforto', 'Este lugar é aberto: a temperatura é a da rua.');
  const { estacao, uso } = e.conforto;
  const onde = valendo(uso);
  const { ar } = z;
  const a = ar ? aparelho(c, id) : null;
  const sem = sim(c, estacao);
  const com = ar ? comAr(c, estacao, id) : null;
  const m2 = areaAberta(c, id);
  // um tamanho abaixo sai mais barato, e às vezes quase dá conta
  const menor = a && TAMANHOS.filter((t) => t < a.pede).at(-1);
  const quase = menor ? lembrada(['p', id, menor, ajustes()], () => picoCom(c, id, menor, ajustes())) : 0;
  const falta = a && z.btu > 0 && z.btu < a.pede;
  const semCortina = z.vidros.filter((v) => v.cortina > 0.95).map((v) => v.id);
  const pode = e.edita && livre(id);
  const mais = [
    a?.tamanho && !z.btu ? `<button data-ar="${a.tamanho}">Colocar ar de ${btu(a.tamanho)}</button>` : '',
    semCortina.length ? `<button data-cortinas="${semCortina.map(esc).join()}">Colocar cortina blackout</button>` : '',
  ].join('');
  return (
    volta +
    titulo(esc(z.nome)) +
    controles() +
    `<table class="temp"><thead><tr><th>Estação</th><th>Rua</th><th>Sem ar</th>${ar ? '<th>Com ar</th>' : ''}</tr></thead><tbody>${ESTACOES.map(
      ([v, n]) =>
        `<tr ${v === estacao ? 'class="aqui"' : ''}><td>${n}</td><td>${faixa(faixaDe(sim(c, v).rua))}</td><td>${faixa(faixaDe(sim(c, v).ar[id]!))}</td>${ar ? `<td>${g(faixaDe(comAr(c, v, id).ar[id]!, onde)[1])}</td>` : ''}</tr>`,
    ).join('')}</tbody></table>` +
    grafico(sem.rua, sem.ar[id]!, com && com.ar[id]!) +
    (a
      ? `<h3>Ar-condicionado</h3><p><b>${tamanho(a)} BTU/h</b></p><p class="nota">A conta pede ${btu(Math.round(a.pede / 100) * 100)} para manter ${e.conforto.ajuste}° em um dia de calor forte.${m2 > z.piso + 0.5 ? ` O ar escapa para os cômodos abertos ao lado, então são ${dec(m2, 1)} m² para esfriar.` : ''} A regra de loja, 600 por m², daria ${btu(Math.round((m2 * BTU_POR_M2) / 100) * 100)}.</p>${menor ? `<p class="nota">Com ${btu(menor)}, esse dia chegaria a ${dec(quase, 1)}°.</p>` : ''}` +
        (z.btu
          ? `<p class="${falta ? 'erro' : 'bom'}">O que está no cômodo tem ${btu(z.btu)}${falta ? ': fica pequeno nos dias mais quentes.' : ' e dá conta.'}</p>`
          : '')
      : costumaTerAr(z.tipo)
        ? `<h3>Sem ar próprio</h3><p class="nota">A planta diz que aqui não vai ar-condicionado. Isso se muda em Planta, em Construção.</p>${z.btu ? '<p class="erro">Mas há um colocado neste cômodo.</p>' : ''}${arDosOutros(c, id)}`
        : '') +
    ajudas(c, id) +
    (mais ? (e.edita ? (pode ? `<div class="bt">${mais}</div>` : travaDoFoco()) : soVer) : '') +
    base(c)
  );
}

/** Módulo Conforto: temperatura com e sem ar-condicionado, por estação. */
export function painelConforto(): string {
  const c = casaTermica();
  return e.foco ? doComodo(c, e.foco) : daCasa(c);
}
export function cliqueConforto(b: HTMLElement): boolean {
  const { est, conforto, ar, cortinas, ir } = b.dataset;
  if (est) e.conforto.estacao = est as Estacao;
  else if (conforto != null) {
    focar(conforto);
    return true;
  } else if (ar) {
    colocarAr(+ar);
    return true;
  } else if (cortinas) {
    colocarCortinas('cortb', cortinas.split(','));
    return true;
  } else if (ir) e.modo = 'planta';
  else return false;
  atualizar();
  return true;
}
export function mudarConforto(t: HTMLElement & { value: string }): boolean {
  const k = t.dataset.conf as keyof Ajustes | undefined;
  if (!k) return false;
  const v = t.value;
  if (k === 'forte') e.conforto.forte = v === '1';
  else if (k === 'ajuste') e.conforto.ajuste = +v;
  else if (k === 'uso' && v in HORARIOS) e.conforto.uso = v as Ajustes['uso'];
  else if (k === 'janelas') e.conforto.janelas = v as Ajustes['janelas'];
  atualizar();
  return true;
}
/** Lê o gráfico na hora que está embaixo do mouse ou do dedo. */
export function ligarConforto(painel: HTMLElement): void {
  const ler = (ev: PointerEvent) => {
    const s = (ev.target as Element).closest?.('#curva');
    if (!s) return;
    const r = s.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * L;
    const k = Math.max(0, Math.min(PASSOS - 1, Math.floor(((x - 26) / (L - 30)) * PASSOS)));
    document.getElementById('mirac')!.setAttribute('d', `M${26 + ((L - 30) * (k + 0.5)) / PASSOS} 8V${A - 20}`);
    document.getElementById('leitura')!.textContent =
      `${Math.floor((k * 24) / PASSOS)}h: ` + curvas.map((c) => `${c.nome} ${dec(c.v[k]!, 1)}°`).join(', ');
  };
  painel.addEventListener('pointermove', ler);
  painel.addEventListener('pointerdown', ler);
}
