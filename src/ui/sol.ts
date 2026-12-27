import type { EstadoCena } from '../cena/malha';
import { atualizar, e, itens, planta } from '../estado/loja';
import { RAD } from '../geometria';
import { hora } from '../modelo/texto';
import type { Item, Ponto3 } from '../modelo/tipos';
import { lugarDa } from '../sol/cidades';
import { diaDoAno, ladoDo, nascerEPor, norteDa, paraOSol, posicaoDoSol } from '../sol/posicao';
import { $, html } from './dom';
import { abrirModulo } from './modulos';

/** Primeira e última hora do controle: do nascer ao pôr do sol, em passos de cinco minutos. */
function limites(): [number, number] {
  const [a, b] = nascerEPor(diaDoAno(e.data), lugarDa(planta())) ?? [0, 23.9];
  return [Math.ceil(a * 12) / 12, Math.floor(b * 12) / 12];
}
export function solAgora() {
  const p = posicaoDoSol(diaDoAno(e.data), e.hora, lugarDa(planta()));
  return { ...p, dir: paraOSol(p, norteDa(planta())) };
}
/** Sol para a vista 3D: perto do horizonte ele é mais fraco e mais alaranjado. */
export function solDaCena(aMais: Item[]): EstadoCena['sol'] {
  if (!e.sol) return null;
  const { altura, dir } = solAgora();
  const alto = Math.min(1, Math.max(0, altura) / 25);
  const cor: Ponto3 = [1.75, 1.2 + 0.42 * alto, 0.62 + 0.76 * alto];
  return { dir, forca: Math.min(1, 0.25 + Math.max(0, altura) / 14), cor, casa: e.G, itens: [...itens(), ...aMais] };
}

/** Rosa dos ventos com o sol. `giro` = quanto o alto do desenho está girado na tela, em graus. */
function bussola(giro: number): string {
  const { azimute } = solAgora();
  const norte = norteDa(planta()) + giro;
  const em = (a: number, r: number) =>
    `${(Math.sin(a * RAD) * r).toFixed(1)} ${(-Math.cos(a * RAD) * r).toFixed(1)}`.split(' ') as [string, string];
  const letra = (t: string, a: number) => {
    const [x, y] = em(norte + a, 25);
    return `<text x="${x}" y="${y}" ${t === 'N' ? 'class="n"' : ''}>${t}</text>`;
  };
  const [x, y] = em(norte + azimute, 40);
  return (
    `<circle r="40"/><path d="M0 -15L5 0H-5Z" class="n" transform="rotate(${norte.toFixed(1)})"/><path d="M0 15L5 0H-5Z" transform="rotate(${norte.toFixed(1)})"/>` +
    ['N', 'L', 'S', 'O'].map((t, k) => letra(t, k * 90)).join('') +
    `<circle class="sol" cx="${x}" cy="${y}" r="8"/>`
  );
}
export const bussola2d = (): void => html($('rosa2'), e.sol ? bussola(0) : '');
/** az = giro da câmera. Ela olha para o lado contrário do giro. */
export const bussola3d = (az: number | null): void => html($('rosa3'), e.sol && az != null ? bussola(az) : '');

export function mostrarSol(): void {
  $('sol').setAttribute('aria-pressed', String(e.sol));
  $('faixasol').hidden = !e.sol;
  for (const id of ['rosa2', 'rosa3']) $(id).toggleAttribute('hidden', !e.sol);
  if (!e.sol) return;
  const [a, b] = limites();
  e.hora = Math.min(b, Math.max(a, e.hora));
  const t = $<HTMLInputElement>('hora');
  t.min = String(Math.round(a * 60));
  t.max = String(Math.round(b * 60));
  t.value = String(Math.round(e.hora * 60));
  const { altura, azimute } = solAgora();
  const lado = ladoDo(azimute);
  $('horatexto').textContent = hora(e.hora);
  t.setAttribute('aria-valuetext', `${hora(e.hora)}, sol a ${lado}`);
  t.title = `Sol a ${lado}, ${Math.round(altura)}° acima do horizonte`;
  const data = $<HTMLInputElement>('data');
  if (data.value !== e.data) data.value = e.data;
  for (const q of document.querySelectorAll<HTMLElement>('[data-dia]'))
    q.setAttribute('aria-pressed', String(e.data.slice(5) === q.dataset.dia));
  const suposto = planta().norte == null;
  $('ajustesol').ariaLabel = suposto ? 'Norte suposto. Ajustar' : 'Norte e janelas';
  $('ajustesol').classList.toggle('tem', suposto);
  $('passa').ariaLabel = passando ? 'Parar' : 'Passar o dia';
  $('passa').classList.toggle('tem', !!passando);
}

let passando = 0;
/** Faz o dia passar em uns doze segundos, do nascer ao pôr do sol. */
function passar(): void {
  if (passando) return parar();
  const [a, b] = limites();
  if (e.hora > b - 0.2) e.hora = a;
  let antes = performance.now();
  const quadro = (agora: number) => {
    if (!passando) return;
    e.hora = Math.min(b, e.hora + ((Math.min(200, agora - antes) / 1000) * (b - a)) / 12);
    antes = agora;
    if (e.hora >= b || !e.sol) passando = 0;
    else passando = requestAnimationFrame(quadro);
    atualizar();
  };
  passando = requestAnimationFrame(quadro);
  atualizar();
}
function parar(): void {
  cancelAnimationFrame(passando);
  passando = 0;
  atualizar();
}

export function ligarSol(): void {
  $('sol').addEventListener('click', () => {
    e.sol = !e.sol;
    if (e.sol) e.noite = false;
    atualizar();
  });
  $('hora').addEventListener('input', (ev) => {
    e.hora = +(ev.target as HTMLInputElement).value / 60;
    if (passando) parar();
    else atualizar();
  });
  $('data').addEventListener('change', (ev) => {
    const v = (ev.target as HTMLInputElement).value;
    if (/^\d{4}-\d\d-\d\d$/.test(v)) e.data = v;
    atualizar();
  });
  $('faixasol').addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest('button');
    if (!b) return;
    if (b.id === 'passa') return passar();
    if (b.dataset.dia) e.data = `${e.data.slice(0, 4)}-${b.dataset.dia}`;
    if (b.id === 'ajustesol') {
      abrirModulo('sol');
      $('lado').scrollTop = 0;
      return;
    }
    atualizar();
  });
}
