/* eslint-disable @typescript-eslint/no-explicit-any */

export const ORIGENS_PRIVADAS_FAMILIA = new Set([
  "casa",
  "familia",
  "família",
  "pai",
  "pais",
  "responsavel",
  "responsável",
  "aluno",
]);

export function ehRegistroPrivadoFamilia(reg: any): boolean {
  const orig = String(reg?.origem || "").trim().toLowerCase();
  return ORIGENS_PRIVADAS_FAMILIA.has(orig);
}

/**
 * Projeção rigorosa de `alunos` para perfis da ESCOLA.
 * NUNCA envia: pin_saida_pais, codigo_acesso_aluno, modo_senha_aluno,
 * medicacao_cuidados, condicoes, perfil_funcional, nivel_suporte_global,
 * terapias_atuais, terapias_anteriores nem diagnóstico/laudo não liberado pela família.
 */
export function sanitizarAlunoParaEscola(
  a: any,
  opcoes: {
    modo: "pasta_web" | "mobile";
    ehGestor?: boolean;
    temLaudoLiberado?: boolean;
  }
): any {
  if (!a) return null;
  const temLaudo = Boolean(opcoes.temLaudoLiberado);

  const basePedagogica: Record<string, any> = {
    id: a.id,
    nome: a.nome,
    nome_preferido: a.nome_preferido ?? null,
    escola: a.escola ?? null,
    escola_id: a.escola_id ?? null,
    ano_escolar: a.ano_escolar ?? null,
    turma_id: a.turma_id ?? null,
    foto_url: a.foto_url ?? null,
    avatar_url: a.avatar_url ?? null,
    ra_matricula: a.ra_matricula ?? null,
    precisa_pei: Boolean(a.precisa_pei),
    possui_laudo: temLaudo,
    url_laudo: temLaudo ? (a.url_laudo ?? null) : null,
    // Diagnóstico/condição clínica NUNCA vaza para escola sem liberação expressa
    condicao_hipotese: a.precisa_pei
      ? "Em acompanhamento pedagógico"
      : "Ensino Regular",
    comunicacao_canal: a.comunicacao_canal ?? "Verbal",
    usa_caa: Boolean(a.usa_caa),
    perfil_sensorial: Array.isArray(a.perfil_sensorial) ? a.perfil_sensorial : [],
    barreiras_conhecidas: Array.isArray(a.barreiras_conhecidas) ? a.barreiras_conhecidas : [],
    forcas_hiperfocos: Array.isArray(a.forcas_hiperfocos) ? a.forcas_hiperfocos : [],
    restricoes_escola: Array.isArray(a.restricoes_escola) ? a.restricoes_escola : [],
    indicacoes_aee: Array.isArray(a.indicacoes_aee) ? a.indicacoes_aee : [],
    plano_acolhimento_escola: a.plano_acolhimento_escola ?? null,
    recebe_aee: Boolean(a.recebe_aee),
    progresso_metas_atual: a.progresso_metas_atual ?? 0,
    meta_principal_label: a.meta_principal_label ?? null,
    horario_escolar_inicio: a.horario_escolar_inicio ?? null,
    horario_escolar_fim: a.horario_escolar_fim ?? null,
    arquivado: Boolean(a.arquivado),
    criado_em: a.criado_em ?? null,
  };

  // Na pasta web (secretaria / gestão escolar) inclui dados administrativos de matrícula,
  // mantendo 100% fora: PIN, código de acesso, medicação, condições, perfil funcional e suporte clínico.
  if (opcoes.modo === "pasta_web") {
    return {
      ...basePedagogica,
      data_nascimento: a.data_nascimento ?? null,
      rg_estudante: opcoes.ehGestor ? (a.rg_estudante ?? null) : null,
      responsavel_1: a.responsavel_1 ?? null,
      responsavel_1_parentesco: a.responsavel_1_parentesco ?? null,
      responsavel_1_email: opcoes.ehGestor ? (a.responsavel_1_email ?? null) : null,
      responsavel_1_telefone: opcoes.ehGestor ? (a.responsavel_1_telefone ?? null) : null,
      responsavel_2: opcoes.ehGestor ? (a.responsavel_2 ?? null) : null,
      responsavel_2_parentesco: opcoes.ehGestor ? (a.responsavel_2_parentesco ?? null) : null,
      responsavel_2_telefone: opcoes.ehGestor ? (a.responsavel_2_telefone ?? null) : null,
      contato_emergencia_nome: opcoes.ehGestor ? (a.contato_emergencia_nome ?? null) : null,
      telefone_emergencia: opcoes.ehGestor ? (a.telefone_emergencia ?? null) : null,
      pessoas_autorizadas_retirada: a.pessoas_autorizadas_retirada ?? null,
      tipo_sanguineo: opcoes.ehGestor ? (a.tipo_sanguineo ?? null) : null,
      plano_saude: opcoes.ehGestor ? (a.plano_saude ?? null) : null,
      alergias_restricoes: a.alergias_restricoes ?? null,
      autorizacao_uso_imagem: Boolean(a.autorizacao_uso_imagem),
      autorizacao_passeios: Boolean(a.autorizacao_passeios),
      observacoes_secretaria: opcoes.ehGestor ? (a.observacoes_secretaria ?? null) : null,
    };
  }

  return basePedagogica;
}

/**
 * Projeção de `alunos` para PROFISSIONAL / EQUIPE CLÍNICA:
 * Mantém dados clínicos, mas NUNCA envia PIN de saída dos pais nem código de acesso do aluno.
 */
export function sanitizarAlunoParaProfissional(a: any): any {
  if (!a) return null;
  const clone = { ...a };
  delete clone.pin_saida_pais;
  delete clone.codigo_acesso_aluno;
  delete clone.modo_senha_aluno;
  return clone;
}

/**
 * Projeção de `alunos` para FAMÍLIA / ALUNO / MASTER:
 * Mascara o PIN (nunca trafega em texto aberto), mantendo código de acesso do aluno apenas para a família.
 */
export function sanitizarAlunoParaFamiliaOuMaster(a: any): any {
  if (!a) return null;
  const rawPin = String(a.pin_saida_pais || "").trim();
  const isPadrao = !rawPin || rawPin === "2026";
  return {
    ...a,
    pin_saida_pais: isPadrao ? "__PADRAO__" : "__PERSONALIZADO__",
  };
}
