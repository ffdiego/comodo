import {
  AJUSTES,
  ESTACOES,
  PASSOS,
  SENSIVEL,
  arPertoDe,
  costumaTerAr,
  simular,
  type Casa,
  type Estacao,
  type Opcoes,
  type Resultado,
} from '../../conforto';
import {
  DIAS,
  consumo,
  eletricos,
  gerais,
  horarioDe,
  mediaDoAno,
  mesDe,
  precoDoKwh,
  type Campo,
  type Entrada,
} from '../../energia';
import { trocar, trocarMontagem } from '../../estado/historico';
import { e, itens, montagem, planta } from '../../estado/loja';
import { dec, esc } from '../../modelo/texto';
import { alvo } from '../dom';
import { casaTermica, lembrada } from './conforto';
import { titulo } from './partes';

/** Aparelho suposto onde ainda não há um. No consumo o tamanho quase não pesa. */
const BTU = 12000;
const reais = (v: number) => 'R$ ' + dec(v, 0);
const btuDe = (c: Casa, id: string) => c.Z.find((z) => z.id === id)!.btu || BTU;
const sim = (c: Casa, est: Estacao, o: Partial<Opcoes>): Resultado => {
  const k = { ...AJUSTES, ...o };
  return lembrada(['conta', est, k], () => simular(c, est, k));
};
/** kWh de calor tirados em um dia, contando a umidade. */
const calorDe = (r: Resultado) => (r.carga.reduce((s, w) => s + w, 0) * 24) / PASSOS / SENSIVEL / 1000;

const entrada = (c: Casa): Entrada => ({
  planta: planta(),
  zonas: c.Z,
  itens: itens(),
  usos: montagem().conta ?? {},
  frio: (comodo, horario, ajuste, est) =>
    calorDe(sim(c, est, { ar: [{ comodo, btu: btuDe(c, comodo) }], horario, ajuste })),
});

function controle(q: Campo): string {
  const meu = q.v !== q.padrao ? ' class="meu"' : '';
  const id = 'c_' + q.chave.replace(/\W/g, '_');
  return `<label${meu}>${esc(q.nome)}${
    q.opcoes
      ? `<select id="${esc(id)}" data-conta="${esc(q.chave)}">${q.opcoes.map(([v, n]) => `<option value="${v}" ${v === q.v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`
      : `<input id="${esc(id)}" data-conta="${esc(q.chave)}" type="number" inputmode="decimal" min="0" max="${q.max}" step="${q.passo}" value="${q.v}">`
  }</label>`;
}
const controles = (L: Campo[]) => `<div class="f d2">${L.map(controle).join('')}</div>`;

/** Quanto sai deixar o ar dos quartos ligado, de portas abertas, para aliviar um cômodo que não pode ter ar. */
function alivio(c: Casa, x: Entrada, est: Estacao): string {
  const z = c.Z.find((q) => costumaTerAr(q.tipo) && !q.ar);
  const quem = z ? arPertoDe(c, z.id) : [];
  if (!z || !quem.length) return '';
  const g = gerais(x.usos);
  const horas: Campo = {
    chave: 'alivio',
    nome: 'Horas por dia, a partir das 18h',
    padrao: 4,
    v: Math.min(12, Math.max(1, Math.round(x.usos.alivio ?? 4))),
    max: 12,
    passo: 1,
  };
  const graus = consumo(x, est)
    .find((l) => l.id === 'ar')!
    .campos.find((q) => q.chave === 'graus')!.v;
  const horario = horarioDe(18, horas.v);
  const com = sim(c, est, {
    ar: quem.map((q) => ({ comodo: q.id, btu: btuDe(c, q.id) })),
    ate: z.id,
    ajuste: graus,
    horario,
  });
  const sem = sim(c, est, {});
  // a temperatura do meio do período: no começo o ar ainda está esfriando a casa
  const k = Math.floor((((18 + horas.v / 2) % 24) * PASSOS) / 24);
  const t = (r: Resultado) => dec(r.ar[z.id]![k]!, 1) + '°';
  const preco = precoDoKwh(g) * DIAS;
  const linha = (n: string, nota: string, v: number) =>
    `<div class="li"><span>${n}<small>${nota}</small></span><span>${reais(v)}</span></div>`;
  return (
    `<h3>${esc(z.nome)}: ar dos quartos ou ventilador?</h3>` +
    controles([horas]) +
    linha(
      `Ar em ${quem.map((q) => esc(q.nome)).join(' e ')}, portas abertas`,
      `${esc(z.nome)} vai de ${t(sem)} para ${t(com)}`,
      eletricos(calorDe(com), g) * preco,
    ) +
    linha('Ventilador', 'não esfria o ar, só quem está no vento', (g.ventilador.v / 1000) * horas.v * preco) +
    `<p class="nota">Por mês, usando todo dia. Não entra no total de cima. Quanto ar frio passa pelas portas é a parte menos certa.</p>`
  );
}

/** Módulo Conta de luz: quanto cada aparelho gasta, com o uso que a pessoa informa. */
export function painelConta(): string {
  const c = casaTermica();
  const x = entrada(c);
  const { estacao } = e.conforto;
  const nome = ESTACOES.find(([v]) => v === estacao)![1].toLowerCase();
  const m = mesDe(x, estacao);
  const g = gerais(x.usos);
  const preco = precoDoKwh(g);
  const maior = Math.max(...m.linhas.map((l) => l.kwh), 1);
  return (
    titulo('Conta de luz', 'Estimativa com o que está na decoração. Mude o uso e veja o que pesa.') +
    `<div class="chips" role="group" aria-label="Estação">${ESTACOES.map(([v, n]) => `<button data-est="${v}" aria-pressed="${v === estacao}">${n}</button>`).join('')}</div>` +
    `<p class="soma"><b>${reais(m.reais)}</b> por mês</p>` +
    `<p class="nota">${dec(m.kwh, 0)} kWh. Na média do ano, ${reais(mediaDoAno(x))} por mês.${g.iluminacao.v ? '' : ' Sem a taxa de iluminação pública.'}</p>` +
    m.linhas
      .map(
        (l) =>
          `<div class="gasto${l.campos.length === 1 ? ' um' : ''}"><div><b>${esc(l.nome)}</b><b>${reais(l.kwh * preco)}</b></div><i style="width:${((l.kwh / maior) * 100).toFixed(1)}%"></i><small>${esc(l.nota)}, ${dec(l.kwh, 0)} kWh</small>${controles(l.campos)}</div>`,
      )
      .join('') +
    `<p class="nota">Ar, ventilador e água do chuveiro valem só para ${nome === 'primavera' ? 'a primavera' : `o ${nome}`}. O resto vale para o ano todo.</p>` +
    `<div class="bt" ${Object.keys(x.usos).length ? '' : 'hidden'}><button data-contazera>Voltar ao sugerido</button></div>` +
    alivio(c, x, estacao) +
    `<details id="dconta"><summary>Tarifa e potência dos aparelhos</summary>${controles(Object.values(g))}` +
    `<p class="nota">A tarifa é a residencial da Energisa em Mato Grosso do Sul desde abril de 2026, R$ 0,99 mais impostos. A taxa de iluminação pública é da prefeitura e vem na conta: copie de uma quando tiver.</p>` +
    `<p class="nota">O gasto do ar sai do calor que o Conforto calcula, em um dia típico da estação. Semanas de calor forte gastam mais. Ele supõe o ar ligado todo dia, e ${(BTU / 1000).toFixed(0)}.000 BTU/h onde ainda não há aparelho.</p>` +
    `<p class="nota">Tempos de uso e potências são supostos até você trocar.</p></details>`
  );
}

const guardar = (conta: Record<string, number>, nome: string) => trocar(() => trocarMontagem({ conta }), nome);
export function mudarConta(t: HTMLInputElement): boolean {
  const chave = t.dataset.conta;
  if (!chave) return false;
  const usos = { ...montagem().conta };
  const v = t.value.trim() ? +t.value.replace(',', '.') : NaN;
  if (Number.isFinite(v) && v >= 0) usos[chave] = t.max ? Math.min(+t.max, v) : v;
  else delete usos[chave]; // campo vazio volta ao sugerido
  t.blur();
  guardar(usos, 'conta' + chave);
  return true;
}
export function ligarConta(painel: HTMLElement): void {
  painel.addEventListener('click', (ev) => alvo(ev, '[data-contazera]') && guardar({}, ''));
}
