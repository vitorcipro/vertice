import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import {
  DashboardInteractive,
  type DashboardKpis,
  type DashboardPrefsData,
} from "@/components/profissional/dashboard-interactive";

export default async function DashboardProfissionalPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const agoraIso = new Date().toISOString();

  const [
    perfilRes,
    kpiRes,
    alunosRes,
    divRes,
    logsRes,
    bnccRes,
    relatosRes,
    agendaRes,
    alertasRes,
    indicacoesRes,
    prefsRes,
    jogosRes,
  ] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, tipo, especialidade")
      .eq("id", user?.id || "")
      .maybeSingle(),
    supabase
      .from("v_dashboard_kpis")
      .select("*")
      .eq("profissional_id", user?.id || "")
      .maybeSingle(),
    supabase
      .from("alunos")
      .select(
        "id, nome, via_entrada, condicao_hipotese, progresso_metas_atual, meta_principal_label, nivel_risco, precisa_atencao, profissional_responsavel_id"
      )
      .eq("arquivado", false)
        .order("nome"),
    supabase
      .from("divergencias")
      .select("id, aluno_id, tipo_divergencia, resumo_lado_a, resumo_lado_b, hipotese_clinica_ia, criado_em")
      .in("status", ["aberta", "em_analise"])
      .order("criado_em", { ascending: false }),
    supabase
      .from("logs_interacao_ia")
      .select(
        "id, aluno_id, usuario_papel, usuario_nome, resumo_para_profissional, mensagem_usuario, nivel_risco, criado_em"
      )
      .order("criado_em", { ascending: false })
      .limit(20),
    supabase
      .from("atividades_bncc")
      .select("id, numero_bncc, aluno_id, materia, titulo, status_auditoria, notas_adaptacao_ia, criado_em")
      .order("criado_em", { ascending: false })
      .limit(10),
    supabase
      .from("registros_evolucao")
      .select("id, numero_relato, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em")
      .order("ocorrido_em", { ascending: false })
      .limit(20),
    supabase
      .from("agenda_compromissos")
      .select("id, titulo, subtitulo, inicio_em, fim_em")
      .eq("status", "agendado")
      .gte("fim_em", agoraIso)
      .order("inicio_em", { ascending: true })
      .limit(8),
    supabase
      .from("alertas_criticos_ia")
      .select("*")
      .in("status", ["pendente", "ciente"])
      .order("criado_em", { ascending: false })
      .limit(50),
    supabase
      .from("indicacoes_apoio")
      .select("*")
      .eq("status", "pendente")
      .order("criado_em", { ascending: false })
      .limit(20),
    supabase
      .from("preferencias_dashboard")
      .select("kpis_ordem, kpis_visiveis, central_abas_ordem, central_abas_visiveis")
      .eq("usuario_id", user?.id || "")
      .maybeSingle(),
    supabase
      .from("jogos_atribuidos")
      .select("aluno_id, participacao_percentual")
      .eq("status", "ativo"),
  ]);

  const isMasterDash =
    perfilRes.data?.tipo === "master" || perfilRes.data?.tipo === "adm";
  const allStudents = alunosRes.data || [];
  const students = isMasterDash
    ? allStudents
    : allStudents.filter((s) => s.profissional_responsavel_id === user?.id);
  const equipeStudents = isMasterDash
    ? []
    : allStudents
        .filter((s) => s.profissional_responsavel_id !== user?.id)
        .map((s) => ({
          id: s.id,
          nome: s.nome,
          condicao_hipotese: s.condicao_hipotese || "Em acompanhamento",
          progresso_metas_atual: Number(s.progresso_metas_atual || 0),
        }));

  const nameById = new Map(allStudents.map((s) => [s.id, s.nome]));
  const respIds = new Set(students.map((s) => s.id));

  const filteredDivs = (divRes.data || []).filter(
    (d) => isMasterDash || respIds.has(d.aluno_id)
  );
  const filteredLogs = (logsRes.data || []).filter(
    (l) => isMasterDash || !l.aluno_id || respIds.has(l.aluno_id)
  );
  const filteredBncc = (bnccRes.data || []).filter(
    (b) => isMasterDash || respIds.has(b.aluno_id)
  );
  const filteredRelatos = (relatosRes.data || []).filter(
    (r) => isMasterDash || respIds.has(r.aluno_id)
  );
  const filteredAlertas = (alertasRes.data || []).filter(
    (a) => isMasterDash || !a.aluno_id || respIds.has(a.aluno_id)
  );
  const filteredIndicacoes = (indicacoesRes.data || []).filter(
    (i) => isMasterDash || respIds.has(i.aluno_id)
  );

  // Mesma fonte de dados da lista de Crianças (/profissional/criancas):
  // média de participacao_percentual em jogos_atribuidos ativos por aluno visível
  const engajMap = new Map<string, { soma: number; qtd: number }>();
  for (const j of jogosRes.data || []) {
    if (!j.aluno_id) continue;
    if (!isMasterDash && !respIds.has(j.aluno_id)) continue;
    const prev = engajMap.get(j.aluno_id) || { soma: 0, qtd: 0 };
    prev.soma += Number(j.participacao_percentual || 0);
    prev.qtd += 1;
    engajMap.set(j.aluno_id, prev);
  }
  const mediasPorAluno = Array.from(engajMap.values())
    .filter((v) => v.qtd > 0)
    .map((v) => Math.round(v.soma / v.qtd));
  const engajamentoRealPercentual =
    mediasPorAluno.length > 0
      ? Math.round(mediasPorAluno.reduce((acc, n) => acc + n, 0) / mediasPorAluno.length)
      : 0;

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
    divergencias_ativas: filteredDivs.length,
    planos_para_validar: 0,
    precisam_atencao: students.filter(
      (s) =>
        s.precisa_atencao ||
        Number(s.progresso_metas_atual) < 40 ||
        s.nivel_risco === "laranja" ||
        s.nivel_risco === "vermelho"
    ).length,
    engajamento_semanal_percentual: engajamentoRealPercentual,
    prontos_revisao_bimestral: 0,
  };

  const kpis: DashboardKpis = kpiRes.data
    ? {
        total_alunos: students.length,
        alunos_progredindo: fallbackKpis.alunos_progredindo,
        percentual_progredindo: fallbackKpis.percentual_progredindo,
        divergencias_ativas: filteredDivs.length,
        planos_para_validar: Number(kpiRes.data.planos_para_validar ?? 0),
        precisam_atencao: fallbackKpis.precisam_atencao,
        engajamento_semanal_percentual: engajamentoRealPercentual,
        prontos_revisao_bimestral: Number(kpiRes.data.prontos_revisao_bimestral ?? 0),
      }
    : fallbackKpis;

  const initialPrefs: DashboardPrefsData | null = prefsRes.data
    ? {
        kpis_ordem: prefsRes.data.kpis_ordem,
        kpis_visiveis: prefsRes.data.kpis_visiveis,
        central_abas_ordem: prefsRes.data.central_abas_ordem,
        central_abas_visiveis: prefsRes.data.central_abas_visiveis,
      }
    : null;

  const licencaDashRes = await supabase.rpc("vertice_meu_status_licenca");

  return (
    <DashboardInteractive
      equipeStudents={equipeStudents}
      usuarioEspecialidade={perfilRes.data?.especialidade || null}
      isPlanoGratuito={Boolean(!isMasterDash && (!(licencaDashRes?.data as any) || (licencaDashRes?.data as any)?.status === "equipe_gratuita"))}
      professionalName={perfilRes.data?.nome_completo || "Profissional Responsável"}
      usuarioAtualId={user?.id || ""}
      initialPrefs={initialPrefs}
      kpis={kpis}
      students={students}
      divergences={filteredDivs.map((d) => ({
        ...d,
        aluno_nome: nameById.get(d.aluno_id) || "Criança",
      }))}
      aiLogs={filteredLogs.map((l) => ({
        ...l,
        aluno_nome: l.aluno_id ? nameById.get(l.aluno_id) || "Criança" : "Geral",
      }))}
      bnccActivities={filteredBncc.map((b) => ({
        ...b,
        aluno_nome: nameById.get(b.aluno_id) || "Criança",
      }))}
      reports={filteredRelatos.map((r) => ({
        ...r,
        aluno_nome: nameById.get(r.aluno_id) || "Criança",
      }))}
      appointments={agendaRes.data || []}
      criticalAlerts={filteredAlertas.map((a) => ({
        ...a,
        aluno_nome: a.aluno_id ? nameById.get(a.aluno_id) || "Criança" : "Geral",
      }))}
      supportIndications={filteredIndicacoes.map((i) => ({
        ...i,
        aluno_nome: nameById.get(i.aluno_id) || "Criança",
      }))}
    />
  );
}
