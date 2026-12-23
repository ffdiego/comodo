export const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;

const anterior = new WeakMap<Element, string>();
/** Troca o conteúdo só quando ele mudou, e devolve o foco e o cursor ao campo em uso. */
export function html(el: Element, s: string): void {
  if (anterior.get(el) === s) return;
  const f = document.activeElement as HTMLInputElement | null;
  const id = f && el.contains(f) ? f.id : '';
  const cursor = id ? f!.selectionStart : null;
  anterior.set(el, s);
  el.innerHTML = s;
  const novo = id ? $<HTMLInputElement>(id) : null;
  if (!novo) return;
  novo.focus();
  try {
    if (cursor != null) novo.setSelectionRange(cursor, cursor);
  } catch {
    /* campo sem cursor */
  }
}
export const esquecerHtml = (el: Element): void => void anterior.delete(el);
export const alvo = <E extends Element = HTMLButtonElement>(ev: Event, seletor: string): E | null =>
  ev.target instanceof Element ? ev.target.closest<E>(seletor) : null;

/** Mostra um recado no botão por um instante. */
export function recado(b: HTMLElement, t: string): void {
  const antes = (b.dataset.antes ??= b.textContent ?? '');
  b.textContent = t;
  setTimeout(() => (b.textContent = antes), 1800);
}
export async function copiar(b: HTMLElement, texto: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
    recado(b, 'Copiado');
  } catch {
    recado(b, 'Não foi possível copiar');
  }
}
/** Primeiro clique pede confirmação, o segundo confirma. */
export function confirmar(b: HTMLElement, t: string): boolean {
  if (b.dataset.certeza) return true;
  b.dataset.certeza = '1';
  recado(b, t);
  setTimeout(() => delete b.dataset.certeza, 1800);
  return false;
}
