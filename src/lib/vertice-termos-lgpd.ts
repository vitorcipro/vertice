export type TipoTermoLgpd = "pais" | "profissional" | "escola";

export const VERSAO_LGPD_ATUAL = "1.0-2026-12";
export const VERSAO_LGPD_ROTULO = "Vértice — Versão 1.0 | Dezembro/2026";

export function resolverTipoTermoLgpd(tipoUsuario?: string | null): TipoTermoLgpd | null {
  const t = String(tipoUsuario || "").toLowerCase().trim();
  if (t === "pai") return "pais";
  if (t === "professor") return "escola";
  if (t === "profissional" || t === "profissional_apoio" || t === "terapeuta") {
    return "profissional";
  }
  return null;
}

export function precisaAceitarTermoLgpd(
  tipoUsuario?: string | null,
  lgpdAceiteEm?: string | null,
  lgpdAceiteVersao?: string | null
): boolean {
  const tipoTermo = resolverTipoTermoLgpd(tipoUsuario);
  if (!tipoTermo) return false;
  if (!lgpdAceiteEm) return true;
  return lgpdAceiteVersao !== VERSAO_LGPD_ATUAL;
}
