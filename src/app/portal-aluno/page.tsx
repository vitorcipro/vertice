import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { PortalAlunoClient } from "@/components/portal-aluno/portal-aluno-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
function sanitizarAlunoPortal(a: any) {
  return {
    id: a.id,
    nome: a.nome,
    nome_preferido: a.nome_preferido ?? null,
    data_nascimento: a.data_nascimento ?? null,
    ra_matricula: a.ra_matricula ?? null,
    ano_escolar: a.ano_escolar ?? null,
    turma_id: a.turma_id ?? null,
    escola_id: a.escola_id ?? null,
    escola: a.escola ?? null,
    foto_url: a.foto_url ?? null,
    responsavel_1: a.responsavel_1 ?? null,
    responsavel_1_parentesco: a.responsavel_1_parentesco ?? null,
    responsavel_1_telefone: a.responsavel_1_telefone ?? null,
    responsavel_1_email: a.responsavel_1_email ?? null,
    responsavel_1_cpf: a.responsavel_1_cpf ?? null,
    pessoas_autorizadas_retirada: a.pessoas_autorizadas_retirada ?? null,
    alergias_restricoes: a.alergias_restricoes ?? null,
    precisa_pei: Boolean(a.precisa_pei),
  };
}

export default async function PortalAlunoPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/portal-aluno");
  }

  const [perfilRes, vinculosRes, portalAcessoRes] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, tipo, email, escola_id, escola_nome")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("vinculos_acesso")
      .select("aluno_id, papel_vinculo")
      .eq("usuario_id", user.id)
      .eq("ativo", true),
    supabase
      .from("escola_portal_acessos")
      .select("tipo_acesso, ra_vinculado, cpf_digits")
      .eq("usuario_id", user.id)
      .maybeSingle(),
  ]);

  const userTipo = String(perfilRes.data?.tipo || user.user_metadata?.tipo || "pai").toLowerCase();
  const isMaster = userTipo === "master" || userTipo === "adm";
  const tipoAcessoPortal: "aluno" | "responsavel" =
    portalAcessoRes.data?.tipo_acesso === "aluno" || userTipo === "aluno"
      ? "aluno"
      : "responsavel";

  const linkedIds = Array.from(
    new Set((vinculosRes.data || []).map((v: any) => String(v.aluno_id || "")).filter(Boolean))
  );

  // Carrega estudantes vinculados (Master vê todos os estudantes escolares ativos para preview/QA)
  let alunosBrutos: any[] = [];
  if (isMaster) {
    const { data } = await supabase
      .from("alunos")
      .select("*")
      .neq("arquivado", true)
      .order("nome", { ascending: true });
    alunosBrutos = data || [];
  } else if (linkedIds.length > 0) {
    const { data } = await supabase
      .from("alunos")
      .select("*")
      .in("id", linkedIds)
      .neq("arquivado", true)
      .order("nome", { ascending: true });
    alunosBrutos = data || [];
  }

  const alunosSeguros = alunosBrutos.map(sanitizarAlunoPortal);
  const alunoIds = alunosSeguros.map((a) => a.id);
  const escolaIds = Array.from(
    new Set(alunosSeguros.map((a) => a.escola_id).filter(Boolean))
  );
  const turmaIds = Array.from(
    new Set(alunosSeguros.map((a) => a.turma_id).filter(Boolean))
  );

  const anoAtual = new Date().getFullYear();

  const [
    escolasRes,
    turmasRes,
    gradeRes,
    boletimRes,
    presencasRes,
    faltasRes,
    diarioInfRes,
    provasRes,
    materiaisRes,
    eventosRes,
    cobrancasRes,
    docsEmitidosRes,
    protocolosRes,
    beneficiosRes,
  ] = await Promise.all([
    escolaIds.length > 0
      ? supabase.from("escolas_instituicoes").select("*").in("id", escolaIds)
      : Promise.resolve({ data: [] }),
    turmaIds.length > 0
      ? supabase.from("escola_turmas").select("*").in("id", turmaIds)
      : Promise.resolve({ data: [] }),
    turmaIds.length > 0
      ? supabase
          .from("escola_grade_horaria")
          .select("*")
          .in("turma_id", turmaIds)
          .eq("ativo", true)
          .order("dia_semana", { ascending: true })
          .order("horario_inicio", { ascending: true })
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_boletim_notas")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("ano_letivo", { ascending: false })
          .order("disciplina", { ascending: true })
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_presencas")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("data_aula", { ascending: false })
          .limit(300)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_frequencia_faltas")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("data_registro", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_diario_infantil")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("data_registro", { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_provas_trabalhos")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("data_aplicacao", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] }),
    turmaIds.length > 0
      ? supabase
          .from("escola_turma_materiais")
          .select("*")
          .in("turma_id", turmaIds)
          .eq("ativo", true)
          .order("criado_em", { ascending: false })
          .limit(120)
      : Promise.resolve({ data: [] }),
    escolaIds.length > 0
      ? supabase
          .from("escola_calendario_eventos")
          .select("*")
          .in("escola_id", escolaIds)
          .order("data_evento", { ascending: true })
          .limit(60)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_cobrancas_familia")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("vencimento", { ascending: false })
          .limit(80)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_documentos_emitidos")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("emitido_em", { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_protocolos")
          .select("*")
          .in("aluno_id", alunoIds)
          .order("criado_em", { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [] }),
    alunoIds.length > 0
      ? supabase
          .from("escola_beneficios_publicos")
          .select("*")
          .in("aluno_id", alunoIds)
          .eq("ano_letivo", anoAtual)
      : Promise.resolve({ data: [] }),
  ]);

  // Sanitiza provas: só envia `arquivo_corrigido_url` se o professor liberou `visivel_aluno_corrigida`
  const provasSeguras = (provasRes.data || []).map((p: any) => ({
    ...p,
    arquivo_corrigido_url: p.visivel_aluno_corrigida ? p.arquivo_corrigido_url : null,
  }));

  return (
    <PortalAlunoClient
      userId={user.id}
      userName={perfilRes.data?.nome_completo || user.email?.split("@")[0] || "Portal Escolar"}
      userEmail={user.email || ""}
      tipoAcesso={tipoAcessoPortal}
      isMaster={isMaster}
      alunos={alunosSeguros}
      escolas={escolasRes.data || []}
      turmas={turmasRes.data || []}
      gradeHoraria={gradeRes.data || []}
      boletins={boletimRes.data || []}
      presencas={presencasRes.data || []}
      faltas={faltasRes.data || []}
      diariosInfantis={diarioInfRes.data || []}
      provasTarefas={provasSeguras}
      materiais={materiaisRes.data || []}
      eventosCalendario={eventosRes.data || []}
      cobrancas={cobrancasRes.data || []}
      docsEmitidosIniciais={docsEmitidosRes.data || []}
      protocolosIniciais={protocolosRes.data || []}
      beneficiosPublicos={beneficiosRes.data || []}
    />
  );
}
