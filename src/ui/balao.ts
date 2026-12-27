/** Nome dos botões que são só um ícone: aparece ao passar o mouse, ao chegar pelo teclado e, no celular, ao tocar. */
const balao = () => document.getElementById('balao')!;
let some = 0;
let dono: Element | null = null;

function esconder(): void {
  clearTimeout(some);
  dono = null;
  balao().hidden = true;
}
/** Mostra o texto embaixo do botão, por `ms` ou até o mouse sair. */
export function mostrarBalao(b: HTMLElement, texto: string, ms = 0): void {
  esconder();
  if (!b.offsetParent) return; // o clique escondeu o botão
  const el = balao();
  dono = b;
  el.textContent = texto;
  el.hidden = false;
  const r = b.getBoundingClientRect();
  const x = r.left + (r.width - el.offsetWidth) / 2;
  el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, x)) + 'px';
  el.style.top = r.bottom + 6 + 'px';
  if (ms) some = window.setTimeout(esconder, ms);
}

export function ligarBalao(): void {
  const botao = (ev: Event) => (ev.target instanceof Element ? ev.target.closest<HTMLElement>('.ic') : null);
  const nome = (b: HTMLElement) => b.ariaLabel ?? '';
  const dica = (b: HTMLElement) => b.dataset.dica ?? nome(b);
  document.addEventListener('pointerover', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const b = botao(ev);
    if (b === dono) return;
    if (b) mostrarBalao(b, dica(b));
    else esconder();
  });
  document.addEventListener('focusin', (ev) => {
    const b = botao(ev);
    if (b?.matches(':focus-visible')) mostrarBalao(b, dica(b));
  });
  document.addEventListener('focusout', esconder);
  // depois da ação do botão, que pode ter mudado o nome dele
  document.addEventListener('click', (ev) => {
    const b = botao(ev);
    if (b && !b.dataset.certeza) mostrarBalao(b, nome(b), 1200);
  });
  document.addEventListener('scroll', esconder, true);
}
