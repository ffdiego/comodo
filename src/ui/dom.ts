import { mostrarBalao } from './balao';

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
/** Como html, mas aproveita o que já está na tela: imagem que não mudou não é carregada de novo, e não pisca. */
export function htmlVivo(el: Element, s: string): void {
  if (anterior.get(el) === s) return;
  anterior.set(el, s);
  const t = document.createElement('template');
  t.innerHTML = s;
  igualar(el, t.content);
}
function igualar(de: Element, para: ParentNode): void {
  const novos = [...para.childNodes];
  novos.forEach((n, k) => {
    const v = de.childNodes[k];
    if (!v) return de.append(n);
    if (!(v instanceof Element && n instanceof Element) || v.tagName !== n.tagName || v.id !== n.id) {
      if (!v.isEqualNode(n)) v.replaceWith(n);
      return;
    }
    // o details que a pessoa abriu continua aberto
    for (const a of [...v.attributes]) if (a.name !== 'open' && !n.hasAttribute(a.name)) v.removeAttribute(a.name);
    for (const a of n.attributes) if (v.getAttribute(a.name) !== a.value) v.setAttribute(a.name, a.value);
    if (v instanceof HTMLInputElement && v.value !== v.defaultValue) v.value = v.defaultValue;
    igualar(v, n);
  });
  while (de.childNodes.length > novos.length) de.lastChild!.remove();
}
export const esquecerHtml = (el: Element): void => void anterior.delete(el);
export const alvo = <E extends Element = HTMLButtonElement>(ev: Event, seletor: string): E | null =>
  ev.target instanceof Element ? ev.target.closest<E>(seletor) : null;

/** Mostra um recado no botão por um instante. O botão que é só um ícone mostra no balão. */
export function recado(b: HTMLElement, t: string): void {
  if (b.matches('.ic')) return mostrarBalao(b, t, 1800);
  const antes = (b.dataset.antes ??= b.textContent ?? '');
  b.textContent = t;
  setTimeout(() => {
    if (b.textContent === t) b.textContent = antes;
    delete b.dataset.antes;
  }, 1800);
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
