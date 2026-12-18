export type CategoriaConselho = "crm" | "crp" | "outro";

export function extrairCategoriaConselho(registro?: string | null): CategoriaConselho {
  const reg = String(registro || "").trim().toUpperCase();
  if (!reg) return "outro";
  if (/(^|[^A-Z])(CRM|CFM)([^A-Z]|$)/.test(reg)) return "crm";
  if (/(^|[^A-Z])CRP([^A-Z]|$)/.test(reg)) return "crp";
  return "outro";
}

/**
 * Apenas médicos com registro CRM/CFM podem registrar receitas médicas na plataforma.
 * Demais especialistas visualizam as medicações em modo consulta clínica.
 * (A Família segue podendo anexar receitas externas recebidas em papel/PDF.)
 */
export function podePrescreverMedicacao(registro?: string | null): boolean {
  return extrairCategoriaConselho(registro) === "crm";
}

/**
 * Apenas médicos (CRM/CFM) e psicólogos (CRP) podem emitir/registrar laudos diagnósticos.
 * Fonoaudiólogos, TOs, psicopedagogos e terapeutas contribuem com Pareceres e Avaliações Técnicas.
 */
export function podeEmitirLaudoDiagnostico(registro?: string | null): boolean {
  const cat = extrairCategoriaConselho(registro);
  return cat === "crm" || cat === "crp";
}

export function descricaoPermissaoConselho(registro?: string | null): string {
  const cat = extrairCategoriaConselho(registro);
  if (cat === "crm") return "CRM ativo — habilitado para Receitas Médicas, Laudos e Pareceres.";
  if (cat === "crp") return "CRP ativo — habilitado para Laudos Psicológicos, Pareceres e PTI.";
  return "Especialista clínico — habilitado para PTI, Pareceres, Avaliações, Metas e Jogos (receitas e laudos restritos a CRM/CRP).";
}
