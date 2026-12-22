const PREPOSICOES_LOWER = new Set(["da", "de", "do", "das", "dos", "e"]);

/**
 * Padroniza nomes proprios em Portugues (Title Case):
 * Ex.: "Gabriel ALuno Teste" -> "Gabriel Aluno Teste"
 * Ex.: "maria da silva santos" -> "Maria da Silva Santos"
 */
export function formatarNomeProprioPtBr(texto?: string | null): string {
  if (!texto) return "";
  const limpo = String(texto).trim().replace(/\s+/g, " ");
  if (!limpo) return "";

  return limpo
    .split(" ")
    .map((palavra, idx) => {
      const lower = palavra.toLocaleLowerCase("pt-BR");
      if (idx > 0 && PREPOSICOES_LOWER.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toLocaleUpperCase("pt-BR") + lower.slice(1);
    })
    .join(" ");
}
