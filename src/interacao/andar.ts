import { pintarClique } from '../acoes/pintura';
import { atualizar, e, itens, limparFerramentas } from '../estado/loja';
import { andar, comodoEm, entrada, obstaculos } from '../geometria';
import type { Ponto } from '../modelo/tipos';
import { $ } from '../ui/dom';
import { pequeno } from '../ui/tela';
import { cena, cv, desenharVistas, pessoa } from '../ui/vistas';

/** cm por segundo */
const PASSO = 150;
const CORRIDA = 320;
/** graus por pixel */
const MOUSE = 0.12;
const DEDO = 0.28;

const TECLAS: Record<string, Ponto> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
const apertadas = new Set<string>();
let correndo = false;
/** direção do controle de toque, de -1 a 1 */
let alavanca: Ponto = [0, 0];
let quadro = 0;
let antes = 0;
let lento = 0;
let parada = 0;
/** o navegador recusou prender o mouse: olha-se arrastando */
let semTrava = false;
let recusas = 0;

const preso = () => document.pointerLockElement === cv;
function dica(): void {
  const mira = e.modo === 'pintura' && e.edita ? ' Clique pinta.' : '';
  $('dica3').textContent = !e.andando
    ? ''
    : matchMedia('(pointer: coarse)').matches
      ? 'Arraste para olhar e use o círculo para andar.'
      : preso()
        ? `WASD anda, Shift corre, Esc solta o mouse.${mira}`
        : semTrava
          ? `WASD anda, arraste para olhar, Esc sai.${mira}`
          : 'Clique para olhar com o mouse. WASD anda, Esc sai.';
  document.body.classList.toggle('preso', preso());
}
function prender(): void {
  if (semTrava || matchMedia('(pointer: coarse)').matches) return;
  const falhou = () => {
    semTrava = true;
    dica();
  };
  if (!cv.requestPointerLock) return falhou();
  try {
    // logo depois do Esc o navegador recusa por um instante; duas recusas seguidas querem dizer que ele não deixa
    void Promise.resolve(cv.requestPointerLock() as unknown).catch(() => {
      if (++recusas > 1) falhou();
    });
  } catch {
    falhou();
  }
}
/** Põe a pessoa em um cômodo: o que está isolado, ou o maior. */
function entrar(): void {
  const { comodos } = e.G;
  const c = comodos.find((r) => r.id === e.foco) ?? [...comodos].sort((a, b) => b.area - a.area)[0];
  if (!c) return;
  const { p, olha } = entrada(e.G, itens(), c);
  pessoa.p = [...p, Math.min(160, e.G.H - 20)];
  pessoa.olhar(olha);
}
export function comecarAndar(): void {
  if (!cena || !e.G.comodos.length) return;
  limparFerramentas();
  Object.assign(e, { andando: true, corte: '', sel: null });
  if (e.vista === '2d') e.vista = pequeno.matches ? '3d' : 'duplo';
  entrar();
  recusas = 0;
  cena.nitidez = 1;
  atualizar();
  cv.focus({ preventScroll: true });
  prender();
  dica();
}
export function pararAndar(): void {
  e.andando = false;
  soltarTudo();
  if (preso()) document.exitPointerLock();
  if (cena) cena.rapido = false;
  atualizar();
  dica();
}
function soltarTudo(): void {
  apertadas.clear();
  correndo = false;
  alavanca = [0, 0];
}

/** Redesenha enquanto há movimento e, ao parar, uma última vez na resolução cheia. */
function mexeu(): void {
  if (!cena) return;
  cena.rapido = true;
  cena.pedir(false);
  clearTimeout(parada);
  parada = window.setTimeout(() => {
    if (!cena) return;
    cena.rapido = false;
    cena.pedir(false);
  }, 180);
}
function rumo(): Ponto {
  let [x, y] = alavanca;
  for (const k of apertadas) {
    x += TECLAS[k]![0];
    y += TECLAS[k]![1];
  }
  const m = Math.max(1, Math.hypot(x, y));
  return [x / m, y / m];
}
function passo(agora: number): void {
  quadro = 0;
  const [x, y] = rumo();
  if (!e.andando || (!x && !y)) return void (antes = 0);
  const ms = antes ? agora - antes : 16;
  antes = agora;
  if (cena) {
    // vários quadros lentos seguidos: troca nitidez por fluidez
    lento = ms > 40 ? lento + 1 : Math.max(0, lento - 0.25);
    if (lento > 6 && cena.nitidez > 0.45) {
      cena.nitidez *= 0.8;
      lento = 0;
    }
  }
  const cm = ((correndo ? CORRIDA : PASSO) * Math.min(ms, 100)) / 1000;
  const f = pessoa.frente();
  const d: Ponto = [-f[1], f[0]];
  const [px, py, pz] = pessoa.p;
  const dx = (f[0] * y + d[0] * x) * cm;
  const dy = (f[1] * y + d[1] * x) * cm;
  pessoa.p = [...andar([px, py], dx, dy, obstaculos(e.G, itens())), pz];
  mexeu();
  quadro = requestAnimationFrame(passo);
}
const seguir = () => (quadro ||= requestAnimationFrame(passo));

/** Pinta a parede no meio da mira, ou embaixo do ponteiro quando o mouse está solto. */
function pintarNaMira(ev: { clientX: number; clientY: number }): void {
  if (!cena || e.modo !== 'pintura') return;
  const r = cv.getBoundingClientRect();
  const alvo = preso() ? { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 } : ev;
  pintarClique(cena.escolherFace(alvo), comodoEm(e.G, [pessoa.p[0], pessoa.p[1]]) || undefined);
}

function ligarAlavanca(): void {
  const base = $('alavanca');
  const pino = base.firstElementChild as HTMLElement;
  const mover = (ev: PointerEvent) => {
    const r = base.getBoundingClientRect();
    const raio = r.width / 2;
    let x = (ev.clientX - r.left - raio) / raio;
    let y = (ev.clientY - r.top - raio) / raio;
    const m = Math.max(1, Math.hypot(x, y));
    x /= m;
    y /= m;
    alavanca = [x, -y];
    pino.style.transform = `translate(${x * raio * 0.6}px, ${y * raio * 0.6}px)`;
    seguir();
  };
  base.addEventListener('pointerdown', (ev) => {
    base.setPointerCapture(ev.pointerId);
    mover(ev);
  });
  base.addEventListener('pointermove', (ev) => {
    if (base.hasPointerCapture(ev.pointerId)) mover(ev);
  });
  for (const t of ['pointerup', 'pointercancel'] as const)
    base.addEventListener(t, () => {
      alavanca = [0, 0];
      pino.style.transform = '';
    });
}

export function ligarAndar(): void {
  $('andar').addEventListener('click', () => (e.andando ? pararAndar() : comecarAndar()));
  // escolher um cômodo durante o passeio leva para dentro dele
  $('foco').addEventListener('change', () => {
    if (!e.andando || !e.foco) return;
    entrar();
    desenharVistas(false);
  });
  addEventListener('keydown', (ev) => {
    if (!e.andando || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (/INPUT|SELECT|TEXTAREA/.test((ev.target as HTMLElement).tagName)) return;
    correndo = ev.shiftKey;
    if (!TECLAS[ev.code]) return;
    ev.preventDefault();
    apertadas.add(ev.code);
    seguir();
  });
  addEventListener('keyup', (ev) => {
    correndo = ev.shiftKey;
    apertadas.delete(ev.code);
  });
  addEventListener('blur', soltarTudo);
  document.addEventListener('pointerlockchange', () => {
    if (preso()) recusas = 0;
    else soltarTudo();
    dica();
  });

  // mouse preso: olha; solto: arrasta para olhar
  let gesto: { id: number; x: number; y: number; andou: number } | null = null;
  cv.addEventListener('pointerdown', (ev) => {
    if (!e.andando || preso() || gesto) return;
    gesto = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, andou: 0 };
    try {
      cv.setPointerCapture(ev.pointerId);
    } catch {
      /* ponteiro já solto */
    }
  });
  cv.addEventListener('pointermove', (ev) => {
    if (!e.andando || preso() || gesto?.id !== ev.pointerId) return;
    const dx = ev.clientX - gesto.x;
    const dy = ev.clientY - gesto.y;
    Object.assign(gesto, { x: ev.clientX, y: ev.clientY, andou: gesto.andou + Math.hypot(dx, dy) });
    // o cenário acompanha o dedo
    pessoa.girar(-dx * DEDO, -dy * DEDO);
    mexeu();
  });
  document.addEventListener('mousemove', (ev) => {
    // alguns navegadores mandam um salto enorme logo depois de prender o mouse
    if (!preso() || Math.abs(ev.movementX) > 400 || Math.abs(ev.movementY) > 400) return;
    pessoa.girar(ev.movementX * MOUSE, ev.movementY * MOUSE);
    mexeu();
  });
  const soltar = (ev: PointerEvent) => {
    if (gesto?.id !== ev.pointerId) return;
    const clique = gesto.andou < 5 && ev.type === 'pointerup';
    gesto = null;
    if (!clique || !e.andando) return;
    if (semTrava || ev.pointerType === 'touch') pintarNaMira(ev);
    else prender();
  };
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', soltar);
  cv.addEventListener('mousedown', (ev) => {
    if (e.andando && preso() && ev.button === 0) pintarNaMira(ev);
  });
  ligarAlavanca();
}
/** Mantém o passeio coerente depois de cada mudança na tela. */
export function conferirAndar(): void {
  if (e.andando && (e.vista === '2d' || e.corte || !e.G.comodos.length)) return pararAndar();
  dica();
}
