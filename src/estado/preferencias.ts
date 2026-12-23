/** Lembranças deste navegador. Podem faltar: nada depende delas. */
export const lembrar = (k: string, v: string): void => {
  try {
    localStorage.setItem('estudio-' + k, v);
  } catch {
    /* sem armazenamento */
  }
};
export const lembrado = (k: string): string => {
  try {
    return localStorage.getItem('estudio-' + k) ?? '';
  } catch {
    return '';
  }
};
