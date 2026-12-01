import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import {
  DashboardInteractive,
  type DashboardKpis,
} from "@/components/profissional/dashboard-interactive";

export default async function DashboardProfissionalPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    perfilRes,
    kpiRes,
    alunosRes,
    divRes,
    logsRes,
    bnccRes,
    relatosRes,
    agendaRes,
  ] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, tipo")
      .eq("id", user?.id || "")
      .maybeSingle(),
    supabase.from("v_dashboard_kpis").select("*").limit(1).maybeSingle(),
    supabase
      .from("alunos")
      .select("id, nome, via_entrada, condicao_hipotese, progresso_metas_atual, meta_principal_label, nivel_risco")
      .order("nome"),
    supabase
      .from("divergencias")
      .select("id, aluno_id, tipo_divergencia, resumo_lado_a, resumo_lado_b, hipotese_clinica_ia")
      .in("status", ["aberta", "em_analise"])
      .order("criado_em", { ascending: false }),
    supabase
      .from("logs_interacao_ia")
      .select("id, aluno_id, usuario_papel, usuario_nome, resumo_para_profissional, mensagem_usuario, nivel_risco, criado_em")
      .order("criado_em", { ascending: false })
      .limit(15),
    supabase
      .from("atividades_bncc")
      .select("id, numero_bncc, aluno_id, materia, titulo, status_auditoria, notas_adaptacao_ia")
      .order("criado_em", { ascending: false })
      .limit(10),
    supabase
      .from("registros_evolucao")
      .select("id, numero_relato, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em")
      .order("ocorrido_em", { ascending: false })
      .limit(15),
    supabase
      .from("agenda_compromissos")
      .select("id, titulo, subtitulo, inicio_em, fim_em")
      .eq("status", "agendado")
      .order("inicio_em", { ascending: true })
      .limit(8),
  ]);

  const students = alunosRes.data || [];
  const nameById = new Map(students.map((s) => [s.id, s.nome]));

  const fallbackKpis: DashboardKpis = {
    total_alunos: students.length,
    alunos_progredindo: students.filter((s) => Number(s.progresso_metas_atual) >= 40).length,
    percentual_progredindo:
      students.length > 0
        ? Math.round(
            (students.filter((s) => Number(s.progresso_metas_atual) >= 40).length /
              students.length) *
              100
          )
        : 0,
    divergencias_ativas: (divRes.data || []).length,
    planos_para_validar: 0,
    precisam_atencao: students.filter((s) => Number(s.progresso_metas_atual) < 40).length,
    engajamento_semanal_percentual: 0,
    prontos_revisao_bimestral: 0,
  };

  const kpis: DashboardKpis = kpiRes.data
    ? {
        total_alunos: Number(kpiRes.data.total_alunos ?? fallbackKpis.total_alunos),
        alunos_progredindo: Number(kpiRes.data.alunos_progredindo ?? fallbackKpis.alunos_progredindo),
        percentual_progredindo: Number(
          kpiRes.data.percentual_progredindo ?? fallbackKpis.percentual_progredindo
        ),
        divergencias_ativas: Number(kpiRes.data.divergencias_ativas ?? fallbackKpis.divergencias_ativas),
        planos_para_validar: Number(kpiRes.data.planos_para_validar ?? 0),
        precisam_atencao: Number(kpiRes.data.precisam_atencao ?? fallbackKpis.precisam_atencao),
        engajamento_semanal_percentual: Number(kpiRes.data.engajamento_semanal_percentual ?? 0),
        prontos_revisao_bimestral: Number(kpiRes.data.prontos_revisao_bimestral ?? 0),
      }
    : fallbackKpis;

  const isMaster = perfilRes.data?.tipo === "master";
  const professionalName = isMaster
    ? "Dra. Helena Vasconcelos"
    : perfilRes.data?.nome_completo || "Profissional";

  return (
    <DashboardInteractive
      professionalName={professionalName}
      kpis={kpis}
      students={students}
      divergences={(divRes.data || []).map((d) => ({
        ...d,
        aluno_nome: nameById.get(d.aluno_id) || "Aluno",
      }))}
      aiLogs={(logsRes.data || []).map((l) => ({
        ...l,
        aluno_nome: l.aluno_id ? nameById.get(l.aluno_id) || "Aluno" : "Visão Geral",
      }))}
      bnccActivities={(bnccRes.data || []).map((b) => ({
        ...b,
        aluno_nome: nameById.get(b.aluno_id) || "Aluno",
      }))}
      reports={(relatosRes.data || []).map((r) => ({
        ...r,
        aluno_nome: nameById.get(r.aluno_id) || "Aluno",
      }))}
      appointments={agendaRes.data || []}
    />
  );
}
