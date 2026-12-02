import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { ProfissionalShellLayout } from "@/components/profissional/shell-layout";
import type { HeaderNotification } from "@/components/profissional/user-settings-menu";

export default async function ProfissionalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const hojeInicio = new Date();
  hojeInicio.setHours(0, 0, 0, 0);

  const [perfilRes, pendingPlansRes, openDivRes, alunosRes, logsIaRes, agendaRes] =
    await Promise.all([
      supabase
        .from("perfis_usuarios")
        .select("nome_completo, tipo, especialidade, registro_conselho, telefone")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("planos_aprendizado")
        .select("id, aluno_id, periodo, status, criado_em")
        .in("status", ["em_revisao", "aguardando_validacao"])
        .order("criado_em", { ascending: false })
        .limit(10),
      supabase
        .from("divergencias")
        .select("id, aluno_id, tipo_divergencia, resumo_lado_a, criado_em")
        .in("status", ["aberta", "em_analise"])
        .order("criado_em", { ascending: false })
        .limit(10),
      supabase
        .from("alunos")
        .select(
          "id, nome, condicao_hipotese, precisa_atencao, nivel_risco, status_resumo, progresso_metas_atual"
        )
        .order("nome"),
      supabase
        .from("logs_interacao_ia")
        .select("id, aluno_id, usuario_papel, mensagem_usuario, nivel_risco, status_aprovacao, criado_em")
        .or("requer_aprovacao_profissional.eq.true,status_aprovacao.eq.pendente_aprovacao")
        .neq("status_aprovacao", "aprovado")
        .order("criado_em", { ascending: false })
        .limit(6),
      supabase
        .from("agenda_compromissos")
        .select("id, aluno_id, titulo, subtitulo, inicio_em")
        .eq("status", "agendado")
        .gte("inicio_em", hojeInicio.toISOString())
        .order("inicio_em", { ascending: true })
        .limit(4),
    ]);

  const perfil = perfilRes.data;
  const isMaster = perfil?.tipo === "master";
  const isAllowed = perfil?.tipo === "adm" || isMaster;
  if (!isAllowed) {
    redirect("/home");
  }

  const alunos = alunosRes.data || [];
  const alunosMap = new Map(alunos.map((a) => [a.id, a]));
  const pendingPlans = pendingPlansRes.data || [];
  const openDivs = openDivRes.data || [];
  const iaAlerts = logsIaRes.data || [];
  const nextAgenda = agendaRes.data || [];

  // Montar lista unificada de notificações priorizadas
  const notifications: HeaderNotification[] = [];

  // 1. Logs IA sinalizados pelo Radar de Governança
  for (const log of iaAlerts) {
    const al = log.aluno_id ? alunosMap.get(log.aluno_id) : null;
    notifications.push({
      id: `ia-${log.id}`,
      tipo: "ia_risco",
      badge: `Radar IA • ${log.usuario_papel}`,
      titulo: al ? `Alerta IA — ${al.nome}` : "Interação IA aguardando ciência",
      descricao: log.mensagem_usuario || "Interação sinalizada para revisão clínica.",
      href: "/profissional/administracao",
      criadoEm: log.criado_em,
    });
  }

  // 2. Divergências ativas (Casa x Escola / Clínica)
  for (const d of openDivs) {
    const al = d.aluno_id ? alunosMap.get(d.aluno_id) : null;
    notifications.push({
      id: `div-${d.id}`,
      tipo: "divergencia",
      badge: `Divergência • ${d.tipo_divergencia}`,
      titulo: al ? al.nome : "Divergência ativa",
      descricao: d.resumo_lado_a || "Divergência aguardando alinhamento clínico.",
      href: al ? `/profissional/criancas/${al.id}` : "/profissional/dashboard",
      criadoEm: d.criado_em,
    });
  }

  // 3. Alunos que precisam de atenção / estagnação de metas
  for (const al of alunos) {
    if (al.precisa_atencao || al.nivel_risco === "vermelho" || al.nivel_risco === "laranja") {
      notifications.push({
        id: `atencao-${al.id}`,
        tipo: "atencao",
        badge: "Precisa de Atenção",
        titulo: al.nome,
        descricao:
          al.status_resumo ||
          `Progresso atual em ${al.progresso_metas_atual ?? 0}% — revisar metas e apoios.`,
        href: `/profissional/criancas/${al.id}`,
      });
    }
  }

  // 4. Planos PEI aguardando validação
  for (const pl of pendingPlans) {
    const al = pl.aluno_id ? alunosMap.get(pl.aluno_id) : null;
    notifications.push({
      id: `pei-${pl.id}`,
      tipo: "validacao",
      badge: "Validação PEI",
      titulo: al ? `PEI pendente — ${al.nome}` : "Plano aguardando aprovação",
      descricao: `Período ${pl.periodo || "bimestral"} pronto para sua revisão e aprovação.`,
      href: al ? `/profissional/criancas/${al.id}/pei` : "/profissional/fila-validacao",
      criadoEm: pl.criado_em,
    });
  }

  // 5. Próximos compromissos da Agenda
  for (const ag of nextAgenda) {
    const dt = new Date(ag.inicio_em);
    const dataFmt = dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const horaFmt = dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    notifications.push({
      id: `ag-${ag.id}`,
      tipo: "agenda",
      badge: `Agenda • ${dataFmt} às ${horaFmt}`,
      titulo: ag.titulo,
      descricao: ag.subtitulo || "Compromisso agendado no Painel Web.",
      href: "/profissional/agenda",
    });
  }

  const rawName = (perfil?.nome_completo || "").trim();
  const isGenericMasterName = !rawName || rawName.toLowerCase().includes("master");
  const displayName = isGenericMasterName ? "Dra. Helena Vasconcelos" : rawName;

  const displayRole =
    (perfil?.especialidade || "").trim() ||
    (isMaster ? "Psicopedagoga Clínica • Master" : "Profissional Responsável");

  return (
    <div className="flex min-h-screen flex-col bg-[#363636]">
      <MasterSwitcher visible={isMaster} />
      <ProfissionalShellLayout
        userId={user.id}
        userEmail={user.email || ""}
        professionalName={displayName}
        professionalRoleLabel={displayRole}
        professionalRegistry={perfil?.registro_conselho || ""}
        professionalPhone={perfil?.telefone || ""}
        validationCount={pendingPlans.length}
        alertCount={notifications.length}
        notifications={notifications}
        quickStudents={alunos}
      >
        {children}
      </ProfissionalShellLayout>
    </div>
  );
}
