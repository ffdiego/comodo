import { T } from '../catalogo';
import type { EstadoPonto, Item } from '../modelo/tipos';

const ESTADO: Record<EstadoPonto, string> = { existe: '#0f8a4c', ok: '#2447c6', sugestao: '#c2410c' };
// símbolos de instalação: triângulo vazio = baixa, meio cheio = média, cheio = alta
export function simbolo(i: Item): string {
  const t = T[i.t]!,
    k = ESTADO[i.st ?? 'ok'] || ESTADO.ok,
    z = i.z ?? t.z,
    y = i.d / 2,
    s2 = `stroke="${k}" stroke-width="1.6" stroke-linejoin="round"`;
  let s = i.t === 'qdc' ? '' : `<rect x="-11" y="${-y - 3}" width="22" height="27" fill="transparent"/>`;
  if (i.t === 'qdc')
    return (
      s +
      `<rect x="${-i.w / 2}" y="${-y}" width="${i.w}" height="12" fill="#fff" ${s2}/><path d="M${-i.w / 2} ${-y + 12}V${-y}H${i.w / 2}Z" fill="${k}"/>`
    );
  if (t.q) {
    const tri = (y0: number) =>
      `<path d="M0 ${y0}L8 ${y0 + 13}H-8Z" fill="${z >= 180 ? k : '#fff'}" ${s2}/>` +
      (z >= 80 && z < 180 ? `<path d="M0 ${y0}V${y0 + 13}H-8Z" fill="${k}"/>` : '');
    s +=
      `<path d="M0 ${-y}V${y + 3}" ${s2}/>` +
      tri(y + 2) +
      (t.q > 1 ? `<path d="M-8 ${y + 18}H8" ${s2}/>` : '') +
      ((t.a ?? 0) >= 20 ? `<path d="M-5 ${y + 18}H5M-5 ${y + 21}H5" ${s2}/>` : '');
    if (!t.sm) return s;
    return (
      s +
      `<circle cx="12" cy="${y + 8}" r="6" fill="#fff" ${s2}/><text x="12" y="${y + 10.8}" font-size="8" text-anchor="middle" fill="${k}" font-weight="700">S</text>`
    );
  }
  return (
    s +
    `<path d="M0 ${-y}V${y + 2}" ${s2}/><g transform="translate(0 ${y + 10}) rotate(${-i.r})"><circle r="8" fill="#fff" ${s2}/><text y="3" font-size="${(t.sm || '').length > 1 ? 7.5 : 10}" text-anchor="middle" fill="${k}" font-weight="700">${t.sm}</text></g>`
  );
}
