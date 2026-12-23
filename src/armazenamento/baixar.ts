/** Entrega um arquivo para a pessoa. Dentro do Claude o download comum é bloqueado, então usa o do Claude. */
export async function baixar(nome: string, texto: string, tipo: string): Promise<boolean> {
  const data = new Blob([texto], { type: tipo });
  try {
    if (window.claude) {
      const d = await window.claude.use?.('downloads');
      if (!d) return false;
      await d.save({ filename: nome, data });
      return true;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data);
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return true;
  } catch {
    return false;
  }
}
