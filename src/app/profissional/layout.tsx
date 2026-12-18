import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { ProfissionalShellLayout } from "@/components/profissional/shell-layout";
import { ModalAceiteLgpd } from "@/components/lgpd/modal-aceite-lgpd";
import { VERSAO_LGPD_ATUAL, precisaAceitarTermoLgpd, resolverTipoTermoLgpd } from "@/lib/vertice-termos-lgpd";
import type { HeaderNotification } from "@/components/profissional/user-settings-menu";

interface SolicResumo {
  id: string;
  aluno_id: string;
  aluno_nome: string;
  responsavel_nome: string;
  mensagem_familia?: string;
  criado_em: string;
}

function formatarOrigemPapel(papel?: string | null): string {
  const p = (papel || "").toLowerCase();
  if (p === "pai") return "Família";
  if (p === "professor") return "Escola";
  if (p === "aluno") return "Criança";
  if (p === "profissional_apoio") return "Equipe";
  return papel || "Sistema";
}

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

  const [perfilRes, pendingPlansRes, openDivRes, alunosRes, alertasIaRes, agendaRes, solicRes, faturasPendRes, licencaRes, histPendRes] =
    await Promise.all([
      supabase
        .from("perfis_usuarios")
        .select("nome_completo, tipo, especialidade, registro_conselho, telefone, lgpd_aceite_versao, lgpd_aceite_em")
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
        .limit(20),
      supabase
        .from("alunos")
        .select(
          "id, nome, condicao_hipotese, precisa_atencao, nivel_risco, status_resumo, progresso_metas_atual, profissional_responsavel_id"
        )
        .eq("arquivado", false)
        .order("nome"),
      // Mesma fonte do Painel (/profissional/dashboard): alertas_criticos_ia ativos
      supabase
        .from("alertas_criticos_ia")
        .select("id, aluno_id, origem_papel, origem_nome, nivel_risco, motivo_gatilho, mensagem_usuario, criado_em")
        .in("status", ["pendente", "ciente"])
        .order("criado_em", { ascending: false })
        .limit(50),
      supabase
        .from("agenda_compromissos")
        .select("id, aluno_id, titulo, subtitulo, inicio_em")
        .eq("status", "agendado")
        .gte("inicio_em", hojeInicio.toISOString())
        .order("inicio_em", { ascending: true })
        .limit(4),
      supabase.rpc("listar_solicitacoes_pendentes_profissional"),
      supabase
        .from("faturas_saas")
        .select("id, descricao, valor_liquido, vencimento, status, competencia")
        .eq("usuario_id", user.id)
        .in("status", ["pendente", "atrasada"])
        .order("vencimento", { ascending: true })
        .limit(5),
      supabase.rpc("vertice_meu_status_licenca"),
      supabase
        .from("historico_licencas_aluno")
        .select("id, aluno_id, competencia, responsavel_pagador, valor, vencimento, status")
        .eq("profissional_id", user.id)
        .in("status", ["pendente", "atrasado"])
        .order("vencimento", { ascending: true })
        .limit(10),
    ]);

  const perfil = perfilRes.data;
  const metaTipo = String(user.user_metadata?.tipo || "").toLowerCase();
  const metaTipoSeguro = ["profissional", "profissional_apoio", "terapeuta"].includes(metaTipo)
    ? metaTipo
    : "";
  const tipo = perfil?.tipo || metaTipoSeguro;
  const isMaster = tipo === "master" || tipo === "adm";
  const isAllowed = [
    "master",
    "adm",
    "profissional",
    "profissional_apoio",
    "terapeuta",
  ].includes(tipo);

  if (!isAllowed) {
    redirect("/ola");
  }

  const tipoTermoProf = resolverTipoTermoLgpd(tipo);
  if (
    !isMaster &&
    tipoTermoProf &&
    precisaAceitarTermoLgpd(tipo, perfil?.lgpd_aceite_em, perfil?.lgpd_aceite_versao)
  ) {
    return (
      <ModalAceiteLgpd
        tipoTermo={tipoTermoProf}
        versaoAtual={VERSAO_LGPD_ATUAL}
        nomeUsuario={perfil?.nome_completo || user.email?.split("@")[0] || ""}
      />
    );
  }


  const alunos = alunosRes.data || [];
  const alunosResponsavel = isMaster
    ? alunos
    : alunos.filter((a) => a.profissional_responsavel_id === user.id);
  const alunosRespMap = new Map(alunosResponsavel.map((a) => [a.id, a]));

  const pendingPlans = (pendingPlansRes.data || []).filter(
    (p) => isMaster || (p.aluno_id && alunosRespMap.has(p.aluno_id))
  );
  const openDivs = (openDivRes.data || []).filter(
    (d) => isMaster || (d.aluno_id && alunosRespMap.has(d.aluno_id))
  );
  const iaAlerts = (alertasIaRes.data || []).filter(
    (a) => isMaster || !a.aluno_id || alunosRespMap.has(a.aluno_id)
  );
  const nextAgenda = (agendaRes.data || []).filter(
    (ag) => isMaster || !ag.aluno_id || alunosRespMap.has(ag.aluno_id)
  );
  const solicitacoesPendentes: SolicResumo[] = Array.isArray(solicRes.data)
    ? (solicRes.data as SolicResumo[])
    : [];

  const notifications: HeaderNotification[] = [];

  // Alertas de Administração (Fixados no topo do sininho com tipo "administracao")
  const hojeStrLayout = new Date().toISOString().slice(0, 10);
  const agoraIsoNotif = new Date().toISOString();

  // Pendências por licença de aluno (ex.: Família Amorim)
  const histPendList = Array.isArray(histPendRes?.data) ? histPendRes.data : [];
  if (histPendList.length > 0) {
    const nomesPend = Array.from(
      new Set(
        histPendList.map((hp: any) => {
          const al = alunosRespMap.get(hp.aluno_id);
          return al ? al.nome : hp.responsavel_pagador || "Aluno";
        })
      )
    );
    const totalPendLic = histPendList.reduce((acc: number, hp: any) => acc + Number(hp.valor || 0), 0);
    notifications.push({
      id: `admin-lic-pend-${histPendList[0].competencia}`,
      tipo: "administracao",
      badge: "Administração • Licença Pendente",
      titulo: `${histPendList.length} licença(s) pendente(s) — ${nomesPend.slice(0, 2).join(" e ")}`,
      descricao: `Competência ${histPendList[0].competencia} (${totalPendLic.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}). Clique para abrir o extrato em Meu Plano & Licenças.`,
      href: "/profissional/administracao?aba=plano",
      criadoEm: agoraIsoNotif,
    });
  }

  for (const fat of faturasPendRes.data || []) {
    const vencida = fat.vencimento < hojeStrLayout || fat.status === "atrasada";
    const valorFmt = Number(fat.valor_liquido || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    const vencFmt = new Date(fat.vencimento + "T12:00:00").toLocaleDateString("pt-BR");
    notifications.push({
      id: `admin-fat-${fat.id}`,
      tipo: "administracao",
      badge: vencida ? "Administração • Mensalidade Vencida" : "Administração • Mensalidade Pendente",
      titulo: `${fat.descricao} (${valorFmt})`,
      descricao: vencida
        ? `Venceu em ${vencFmt}. Clique para verificar em Meu Plano & Licenças.`
        : `Vencimento em ${vencFmt}. Clique para acompanhar em Meu Plano & Licenças.`,
      href: "/profissional/administracao?aba=plano",
      criadoEm: agoraIsoNotif,
    });
  }

  const licData: any = licencaRes.data || null;
  if (licData && !licData.is_master && licData.status === "trial") {
    notifications.push({
      id: "admin-trial-status",
      tipo: "administracao",
      badge: "Administração • Período Trial",
      titulo: `Teste gratuito: ${licData.dias_restantes_trial ?? 0} dia(s) restante(s)`,
      descricao: `Você está usando ${licData.alunos_ativos ?? 0} de ${licData.licencas_contratadas ?? 5} licenças do período de teste.`,
      href: "/profissional/administracao?aba=plano",
      criadoEm: agoraIsoNotif,
    });
  }

  for (const sol of solicitacoesPendentes) {
    notifications.push({
      id: `solic-${sol.id}`,
      tipo: "validacao",
      badge: "Nova Solicitação • Família",
      titulo: `Assumir criança — ${sol.aluno_nome}`,
      descricao:
        sol.mensagem_familia ||
        `${sol.responsavel_nome} escolheu você na anamnese. Clique para assumir como responsável.`,
      href: "/profissional/criancas",
      criadoEm: sol.criado_em,
    });
  }

  for (const alIa of iaAlerts) {
    const al = alIa.aluno_id ? alunosRespMap.get(alIa.aluno_id) : null;
    const nivelUp = String(alIa.nivel_risco || "amarelo").toUpperCase();
    notifications.push({
      id: `ia-${alIa.id}`,
      tipo: "ia_risco",
      badge: `Alerta IA (${nivelUp}) • ${formatarOrigemPapel(alIa.origem_papel)}`,
      titulo: al ? `${al.nome} — ${alIa.motivo_gatilho || "Alerta IA"}` : alIa.motivo_gatilho || "Alerta IA",
      descricao: alIa.mensagem_usuario || "Interação sinalizada para revisão clínica.",
      href: "/profissional/dashboard",
      criadoEm: alIa.criado_em,
    });
  }

  for (const d of openDivs) {
    const al = d.aluno_id ? alunosRespMap.get(d.aluno_id) : null;
    notifications.push({
      id: `div-${d.id}`,
      tipo: "divergencia",
      badge: `Divergência • ${d.tipo_divergencia}`,
      titulo: al ? al.nome : "Divergência ativa",
      descricao: d.resumo_lado_a || "Divergência aguardando alinhamento clínico.",
      href: al ? `/profissional/criancas/${al.id}?aba=relatos` : "/profissional/dashboard",
      criadoEm: d.criado_em,
    });
  }

  for (const al of alunosResponsavel) {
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

  for (const pl of pendingPlans) {
    const al = pl.aluno_id ? alunosRespMap.get(pl.aluno_id) : null;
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

  for (const ag of nextAgenda) {
    const dt = new Date(ag.inicio_em);
    const dataFmt = dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
    const horaFmt = dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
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
    (isMaster ? "Coordenação Geral • Master" : "Profissional Vértice");

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#363636] print:h-auto print:overflow-visible">
      <MasterSwitcher visible={tipo === "master"} />
      <ProfissionalShellLayout
        hasMasterBar={tipo === "master"}
        isPlanoGratuito={Boolean(!isMaster && (!licData || licData.status === "equipe_gratuita"))}
        userId={user.id}
        userEmail={user.email || ""}
        professionalName={displayName}
        professionalRoleLabel={displayRole}
        professionalRegistry={perfil?.registro_conselho || ""}
        professionalPhone={perfil?.telefone || ""}
        validationCount={pendingPlans.length + solicitacoesPendentes.length}
        alertCount={notifications.length}
        notifications={notifications}
        quickStudents={alunos}
      >
        {children}
      </ProfissionalShellLayout>
    </div>
  );
}
