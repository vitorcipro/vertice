import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Stethoscope, Smartphone, ArrowLeft } from "lucide-react";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { ProfissionalShellLayout } from "@/components/profissional/shell-layout";
import { VerticeLogo } from "@/components/vertice-logo";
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
  if (p === "profissional_apoio") return "Apoio";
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

  const [perfilRes, pendingPlansRes, openDivRes, alunosRes, alertasIaRes, agendaRes, solicRes] =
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
    ]);

  const perfil = perfilRes.data;
  const metaTipo = String(user.user_metadata?.tipo || "").toLowerCase();
  const metaTipoSeguro = ["profissional", "profissional_apoio", "terapeuta"].includes(metaTipo)
    ? metaTipo
    : "";
  const tipo = perfil?.tipo || metaTipoSeguro;
  const isMaster = tipo === "master" || tipo === "adm";
  const isApoio = tipo === "profissional_apoio";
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

  // Layout Web RESTRITO para Profissional de Apoio
  if (isApoio) {
    return (
      <div className="min-h-screen bg-[#EAF2FB] text-[#1F3F7A]">
        <header className="sticky top-0 z-40 border-b border-[#5A94D4]/25 bg-white shadow-2xs">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-3">
              <Link href="/profissional/apoio" className="inline-flex items-center">
                <VerticeLogo variant="plain" size="sm" />
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#A99BE8]/30 px-2.5 py-1 text-[11px] font-extrabold text-[#1F3F7A]">
                <Stethoscope className="h-3.5 w-3.5 text-[#5A94D4]" />
                Profissional de Apoio
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Link
                href="/profissional/apoio"
                className="rounded-xl bg-[#EAF2FB] px-3 py-2 font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
              >
                Minhas Crianças
              </Link>
              <Link
                href="/mobile"
                className="inline-flex items-center gap-1 rounded-xl border border-[#5A94D4]/35 bg-white px-3 py-2 font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
              >
                <Smartphone className="h-3.5 w-3.5 text-[#5A94D4]" />
                Mobile
              </Link>
              <Link
                href="/ola"
                className="inline-flex items-center gap-1 rounded-xl bg-[#1F3F7A] px-3 py-2 font-extrabold text-white hover:opacity-95"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Início / Sair
              </Link>
            </div>
          </div>
        </header>
        <main className="px-4 py-6">{children}</main>
      </div>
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
    (isMaster ? "Psicopedagoga Clínica • Master" : "Profissional Responsável");

  return (
    <div className="flex min-h-screen flex-col bg-[#363636]">
      <MasterSwitcher visible={tipo === "master"} />
      <ProfissionalShellLayout
        hasMasterBar={tipo === "master"}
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
