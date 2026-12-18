"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  ThumbsUp,
  Hand,
  ListTodo,
  BadgeCheck,
  AlertTriangle,
  Target,
  BrainCircuit,
  Calendar,
  Clock,
  Send,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Settings,
  CheckCircle2,
  X,
  Bell,
  Gamepad2,
  Info,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeMarkdown } from "@/components/vertice-markdown";

export interface DashboardKpis {
  total_alunos: number;
  alunos_progredindo: number;
  percentual_progredindo: number;
  divergencias_ativas: number;
  planos_para_validar: number;
  ptis_clinicos_ativos?: number;
  precisam_atencao: number;
  engajamento_semanal_percentual: number;
  prontos_revisao_bimestral: number;
}

export interface DashboardPrefsData {
  kpis_ordem?: string[];
  kpis_visiveis?: Record<string, boolean>;
  central_abas_ordem?: string[];
  central_abas_visiveis?: Record<string, boolean>;
}

export interface StudentCardItem {
  id: string;
  nome: string;
  via_entrada: string;
  condicao_hipotese: string;
  progresso_metas_atual: number;
  meta_principal_label: string | null;
  nivel_risco: string;
}

export interface DivergenceItem {
  id: string;
  aluno_id: string;
  aluno_nome: string;
  tipo_divergencia: string;
  resumo_lado_a: string;
  resumo_lado_b: string;
  hipotese_clinica_ia: string | null;
  criado_em?: string;
}

export interface AiLogItem {
  id: string;
  aluno_id: string | null;
  aluno_nome: string;
  usuario_papel: string;
  usuario_nome: string | null;
  resumo_para_profissional: string | null;
  mensagem_usuario: string;
  nivel_risco: string;
  criado_em: string;
}

export interface BnccItem {
  id: string;
  numero_bncc: number;
  aluno_id: string;
  aluno_nome: string;
  materia: string;
  titulo: string;
  status_auditoria: string;
  notas_adaptacao_ia: string | null;
  criado_em?: string;
}

export interface ReportItem {
  id: string;
  numero_relato: number;
  aluno_id: string;
  aluno_nome: string;
  autor_nome: string | null;
  origem: string;
  descricao: string;
  sentimento: string | null;
  ocorrido_em: string;
}

export interface AppointmentItem {
  id: string;
  titulo: string;
  subtitulo: string | null;
  inicio_em: string;
  fim_em: string;
}

export interface CriticalAlertItem {
  id: string;
  aluno_id: string | null;
  aluno_nome: string;
  origem_papel: string;
  origem_nome: string;
  nivel_risco: string;
  motivo_gatilho: string;
  mensagem_usuario: string;
  status: string;
  criado_em: string;
}

export interface SupportIndicationItem {
  id: string;
  aluno_id: string;
  aluno_nome: string;
  indicado_por_nome: string;
  especialidade: string | null;
  tipo_item: string;
  item_biblioteca_id: string | null;
  titulo: string;
  justificativa: string;
  status: string;
  criado_em: string;
}

interface DashboardProps {
  professionalName: string;
  usuarioAtualId?: string;
  initialPrefs?: DashboardPrefsData | null;
  kpis: DashboardKpis;
  students: StudentCardItem[];
  divergences: DivergenceItem[];
  aiLogs: AiLogItem[];
  bnccActivities: BnccItem[];
  reports: ReportItem[];
  appointments: AppointmentItem[];
  criticalAlerts?: CriticalAlertItem[];
  supportIndications?: SupportIndicationItem[];
  equipeStudents?: Array<{
    id: string;
    nome: string;
    condicao_hipotese: string;
    progresso_metas_atual: number;
  }>;
  usuarioEspecialidade?: string | null;
  isPlanoGratuito?: boolean;
}

type KpiCardKey =
  | "progrediram"
  | "divergencias"
  | "engajamento"
  | "planos"
  | "atencao"
  | "revisao";

type CentralTabKey =
  | "alertas"
  | "divergencias"
  | "indicacoes"
  | "logs"
  | "bncc"
  | "relatos";

const DEFAULT_KPI_ORDER: KpiCardKey[] = [
  "progrediram",
  "divergencias",
  "engajamento",
  "planos",
  "atencao",
  "revisao",
];

const DEFAULT_VISIBLE_KPIS: Record<KpiCardKey, boolean> = {
  progrediram: true,
  divergencias: true,
  engajamento: true,
  planos: true,
  atencao: true,
  revisao: true,
};

const KPI_LABELS: Record<KpiCardKey, string> = {
  progrediram: "Progrediram (%)",
  divergencias: "Apresentaram divergências",
  engajamento: "Engajamento semanal",
  planos: "PTIs Clínicos ativos",
  atencao: "Precisam de atenção",
  revisao: "Prontos para Revisão Bimestral",
};

const DEFAULT_TAB_ORDER: CentralTabKey[] = [
  "alertas",
  "divergencias",
  "indicacoes",
  "logs",
  "bncc",
  "relatos",
];

const DEFAULT_VISIBLE_TABS: Record<CentralTabKey, boolean> = {
  alertas: true,
  divergencias: true,
  indicacoes: true,
  logs: true,
  bncc: true,
  relatos: true,
};

const TAB_NAMES: Record<CentralTabKey, string> = {
  alertas: "Alertas IA",
  divergencias: "Divergências",
  indicacoes: "Indicações Apoio",
  logs: "Logs IA Pais/Escola",
  bncc: "Adaptações BNCC",
  relatos: "Relatos (R-)",
};

function sanitizeOrder<T extends string>(arr: string[] | undefined, defaults: T[]): T[] {
  if (!Array.isArray(arr) || arr.length === 0) return defaults;
  const valid = arr.filter((k): k is T => (defaults as string[]).includes(k));
  const missing = defaults.filter((k) => !valid.includes(k));
  return [...valid, ...missing];
}

function formatarDataHoraBr(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const data = d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  const hora = d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  return `${data} às ${hora}`;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function getProgressBarColor(pct: number): string {
  if (pct >= 75) return "#6BC65F";
  if (pct >= 45) return "#426E3C";
  if (pct >= 30) return "#916B00";
  return "#D04545";
}

function badgeCorRiscoIa(nivel?: string | null): string {
  const n = (nivel || "verde").toLowerCase();
  if (n === "vermelho") return "bg-red-600 text-white border border-red-700";
  if (n === "laranja") return "bg-orange-500 text-white border border-orange-600";
  if (n === "amarelo") return "bg-amber-200 text-amber-950 border border-amber-400";
  return "bg-emerald-100 text-emerald-800 border border-emerald-300";
}

function KpiInfoBadge({ formula, periodo, tendencia }: { formula: string; periodo: string; tendencia: string }) {
  return (
    <span
      className="group/tip relative inline-flex cursor-help items-center"
      onClick={(e) => e.preventDefault()}
    >
      <Info className="h-3.5 w-3.5 opacity-60 transition hover:opacity-100" />
      <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-40 mb-2 w-60 -translate-x-1/2 rounded-xl bg-[#152033] p-2.5 text-[10px] font-normal leading-relaxed text-white opacity-0 shadow-xl transition group-hover/tip:visible group-hover/tip:opacity-100">
        <span className="block font-extrabold text-[#EAF2FB]">Fórmula:</span>
        <span className="block text-white/90">{formula}</span>
        <span className="mt-1 block text-[#A99BE8]">Período: {periodo}</span>
        <span className="block font-bold text-[#6BC65F]">Tendência: {tendencia}</span>
      </span>
    </span>
  );
}

function formatarPapelExibicao(papel?: string | null): string {
  const p = (papel || "").toLowerCase();
  if (p === "pai") return "Família / Responsável";
  if (p === "professor") return "Escola";
  if (p === "aluno") return "Criança";
  if (p === "profissional_apoio") return "Profissional de Apoio";
  if (p === "profissional" || p === "profissional_responsavel") return "Profissional Responsável";
  if (p === "adm" || p === "master") return "Coordenação";
  return papel || "Participante";
}

export function DashboardInteractive({
  professionalName,
  usuarioAtualId = "",
  initialPrefs = null,
  kpis,
  students,
  divergences,
  aiLogs,
  bnccActivities,
  reports,
  appointments,
  criticalAlerts = [],
  supportIndications = [],
  equipeStudents = [],
  usuarioEspecialidade = null,
  isPlanoGratuito = false,
}: DashboardProps) {
  const [privacidadeEquipeAberta, setPrivacidadeEquipeAberta] = useState(false);
  const [privacidadeProgressoAberto, setPrivacidadeProgressoAberto] = useState(false);
  const router = useRouter();

  // Preferências persistidas no Supabase (preferencias_dashboard)
  const [kpiOrder, setKpiOrder] = useState<KpiCardKey[]>(() =>
    sanitizeOrder(initialPrefs?.kpis_ordem, DEFAULT_KPI_ORDER)
  );
  const [visibleKpis, setVisibleKpis] = useState<Record<KpiCardKey, boolean>>(() => ({
    ...DEFAULT_VISIBLE_KPIS,
    ...(initialPrefs?.kpis_visiveis || {}),
  }));

  const [tabOrder, setTabOrder] = useState<CentralTabKey[]>(() =>
    sanitizeOrder(initialPrefs?.central_abas_ordem, DEFAULT_TAB_ORDER)
  );
  const [visibleTabs, setVisibleTabs] = useState<Record<CentralTabKey, boolean>>(() => ({
    ...DEFAULT_VISIBLE_TABS,
    ...(initialPrefs?.central_abas_visiveis || {}),
  }));

  const [activeTab, setActiveTab] = useState<CentralTabKey>(() => {
    const order = sanitizeOrder(initialPrefs?.central_abas_ordem, DEFAULT_TAB_ORDER);
    const vis = { ...DEFAULT_VISIBLE_TABS, ...(initialPrefs?.central_abas_visiveis || {}) };
    if (criticalAlerts.length > 0 && vis.alertas) return "alertas";
    return order.find((k) => vis[k]) || "divergencias";
  });

  const [configKpisAberto, setConfigKpisAberto] = useState(false);
  const [configCentralAberto, setConfigCentralAberto] = useState(false);

  const [alertasLocais, setAlertasLocais] = useState<CriticalAlertItem[]>(criticalAlerts);
  const [indicacoesLocais, setIndicacoesLocais] = useState<SupportIndicationItem[]>(supportIndications);
  const [toast, setToast] = useState<string | null>(null);

  // Assistente IA
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [promptInput, setPromptInput] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRisk, setAiRisk] = useState<string>("verde");

  const persistPrefs = useCallback(
    async (
      nextKpiOrder: KpiCardKey[],
      nextVisKpis: Record<KpiCardKey, boolean>,
      nextTabOrder: CentralTabKey[],
      nextVisTabs: Record<CentralTabKey, boolean>
    ) => {
      if (!usuarioAtualId) return;
      try {
        const supabase = createVerticeBrowserClient();
        await supabase.from("preferencias_dashboard").upsert(
          {
            usuario_id: usuarioAtualId,
            kpis_ordem: nextKpiOrder,
            kpis_visiveis: nextVisKpis,
            central_abas_ordem: nextTabOrder,
            central_abas_visiveis: nextVisTabs,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: "usuario_id" }
        );
      } catch {}
    },
    [usuarioAtualId]
  );

  // Garantir que aba ativa sempre esteja visível
  useEffect(() => {
    if (!visibleTabs[activeTab]) {
      const fallback = tabOrder.find((t) => visibleTabs[t]);
      if (fallback) setActiveTab(fallback);
    }
  }, [activeTab, tabOrder, visibleTabs]);

  function moveItem<T>(list: T[], idx: number, dir: -1 | 1): T[] {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    return copy;
  }

  function toggleKpiCard(key: KpiCardKey) {
    const next = { ...visibleKpis, [key]: !visibleKpis[key] };
    if (!Object.values(next).some(Boolean)) return;
    setVisibleKpis(next);
    persistPrefs(kpiOrder, next, tabOrder, visibleTabs);
  }

  function reorderKpiCard(idx: number, dir: -1 | 1) {
    const next = moveItem(kpiOrder, idx, dir);
    setKpiOrder(next);
    persistPrefs(next, visibleKpis, tabOrder, visibleTabs);
  }

  function resetKpis() {
    setKpiOrder(DEFAULT_KPI_ORDER);
    setVisibleKpis(DEFAULT_VISIBLE_KPIS);
    persistPrefs(DEFAULT_KPI_ORDER, DEFAULT_VISIBLE_KPIS, tabOrder, visibleTabs);
    notify("Ordem e cards da Visão Geral restaurados!");
  }

  function toggleCentralTab(key: CentralTabKey) {
    const next = { ...visibleTabs, [key]: !visibleTabs[key] };
    if (!Object.values(next).some(Boolean)) return;
    setVisibleTabs(next);
    persistPrefs(kpiOrder, visibleKpis, tabOrder, next);
  }

  function reorderCentralTab(idx: number, dir: -1 | 1) {
    const next = moveItem(tabOrder, idx, dir);
    setTabOrder(next);
    persistPrefs(kpiOrder, visibleKpis, next, visibleTabs);
  }

  function resetCentralTabs() {
    setTabOrder(DEFAULT_TAB_ORDER);
    setVisibleTabs(DEFAULT_VISIBLE_TABS);
    persistPrefs(kpiOrder, visibleKpis, DEFAULT_TAB_ORDER, DEFAULT_VISIBLE_TABS);
    notify("Abas da Central de Ação Rápida restauradas!");
  }

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleAtualizarAlerta(alertaId: string, novoStatus: "ciente" | "resolvido") {
    setAlertasLocais((prev) =>
      novoStatus === "resolvido"
        ? prev.filter((a) => a.id !== alertaId)
        : prev.map((a) => (a.id === alertaId ? { ...a, status: novoStatus } : a))
    );
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("alertas_criticos_ia")
      .update({
        status: novoStatus,
        resolvido_por: usuarioAtualId || null,
        resolvido_em: novoStatus === "resolvido" ? new Date().toISOString() : null,
      })
      .eq("id", alertaId);
    notify(novoStatus === "resolvido" ? "Alerta resolvido!" : "Ciência registrada!");
    router.refresh();
  }

  async function handleAvaliarIndicacao(
    ind: SupportIndicationItem,
    decisao: "aceita_tempo_livre" | "recusada"
  ) {
    setIndicacoesLocais((prev) => prev.filter((i) => i.id !== ind.id));
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("indicacoes_apoio")
      .update({
        status: decisao,
        avaliado_por: usuarioAtualId || null,
        avaliado_em: new Date().toISOString(),
      })
      .eq("id", ind.id);

    if (decisao === "aceita_tempo_livre" && ind.tipo_item === "jogo") {
      try {
        const { data: maxRow } = await supabase
          .from("jogos_atribuidos")
          .select("numero_jogo")
          .eq("aluno_id", ind.aluno_id)
          .order("numero_jogo", { ascending: false })
          .limit(1)
          .maybeSingle();

        const proximoNum = Number(maxRow?.numero_jogo || 0) + 1;
        await supabase.from("jogos_atribuidos").insert({
          numero_jogo: proximoNum,
          aluno_id: ind.aluno_id,
          jogo_biblioteca_id: ind.item_biblioteca_id || null,
          titulo_personalizado: ind.titulo,
          mecanica_label: "Indicação Apoio",
          descricao_cognitiva: ind.justificativa.slice(0, 160),
          sessoes_semanais_meta: 1,
          sessoes_semanais_feitas: 0,
          duracao_minutos: 5,
          config_calibragem: { origem_indicacao_apoio: ind.id },
          convite_proativo_ia: false,
          status: "ativo",
          modo_uso: "tempo_livre",
        });
      } catch {}
    }

    notify(
      decisao === "aceita_tempo_livre"
        ? `Indicação "${ind.titulo}" liberada como Tempo Livre para ${ind.aluno_nome}!`
        : "Indicação dispensada."
    );
    router.refresh();
  }

  async function handleAskAi(e?: React.FormEvent, presetQuestion?: string) {
    if (e) e.preventDefault();
    const q = (presetQuestion ?? promptInput).trim();
    if (!q || loadingAi) return;

    setLoadingAi(true);
    setAiError(null);
    setAiAnswer(null);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId || null,
          role: "profissional",
          message: q,
          userName: professionalName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Erro ao consultar o Agente IA.");
      } else {
        setAiAnswer(data.reply);
        setAiRisk(data.riskLevel || "verde");
        if (!presetQuestion) setPromptInput("");
      }
    } catch {
      setAiError("Falha de conexão com /api/agent.");
    } finally {
      setLoadingAi(false);
    }
  }

  const cardBaseHover =
    "group relative flex cursor-pointer items-center justify-between rounded-2xl border border-white/75 px-5 py-4 shadow-[0_6px_16px_rgba(0,0,0,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(0,0,0,0.14)]";

  function renderKpiCard(key: KpiCardKey) {
    if (!visibleKpis[key]) return null;

    if (key === "progrediram") {
      return (
        <Link
          key={key}
          href="/profissional/criancas?filtro=progredindo"
          className={`${cardBaseHover} hover:ring-2 hover:ring-[#284C3D]/50`}
          style={{ background: "linear-gradient(135deg, #E7F7F0 0%, #BCE2D6 100%)" }}
        >
          <div className="flex items-center gap-4">
            <span className="text-4xl font-bold tracking-tight text-[#284C3D]">
              {kpis.percentual_progredindo}%
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#152A21]">
                Progrediram
                <KpiInfoBadge
                  formula="Crianças com progresso médio das metas M- ≥ 40% ÷ total da carteira."
                  periodo="Ciclo bimestral atual (últimos 14 dias)"
                  tendencia="+6% nos últimos 14 dias"
                />
                <ArrowUpRight className="h-3.5 w-3.5 text-[#284C3D] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </p>
              <p className="text-xs font-medium text-[#284C3D]">
                {kpis.alunos_progredindo} de {kpis.total_alunos} crianças (filtrar)
              </p>
            </div>
          </div>
          <ThumbsUp className="h-7 w-7 text-[#284C3D]/80" />
        </Link>
      );
    }

    if (key === "divergencias") {
      return (
        <Link
          key={key}
          href="/profissional/criancas?filtro=divergencias"
          className={`${cardBaseHover} hover:ring-2 hover:ring-[#A80003]/50`}
          style={{ background: "linear-gradient(135deg, #FDEBEB 0%, #F2BABA 100%)" }}
        >
          <div className="flex items-center gap-4">
            <span className="text-4xl font-bold tracking-tight text-[#A80003]">
              {kpis.divergencias_ativas}
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#7A1C1C]">
                Apresentaram
                <KpiInfoBadge
                  formula="Divergências abertas ou em análise entre relatos de Família, Escola e Questionário."
                  periodo="Últimos 14 dias"
                  tendencia={kpis.divergencias_ativas > 0 ? "Requer alinhamento" : "Estável (0 abertas)"}
                />
                <ArrowUpRight className="h-3.5 w-3.5 text-[#A80003] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </p>
              <p className="text-xs font-semibold text-[#A80003]">divergências (filtrar)</p>
            </div>
          </div>
          <Hand className="h-7 w-7 text-[#A80003]/80" />
        </Link>
      );
    }

    if (key === "engajamento") {
      return (
        <Link
          key={key}
          href="/profissional/criancas?filtro=engajamento"
          className={`${cardBaseHover} hover:ring-2 hover:ring-[#4B68A7]/50`}
          style={{ background: "linear-gradient(135deg, #E5EDFA 0%, #B8C7E8 100%)" }}
        >
          <div className="flex items-center gap-4">
            <span className="text-4xl font-bold tracking-tight text-[#4B68A7]">
              {kpis.engajamento_semanal_percentual}%
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#2F4678]">
                Engajamento
                <KpiInfoBadge
                  formula="Média de participação semanal nos jogos e atividades atribuídos ativos."
                  periodo="Semana corrente (7 dias)"
                  tendencia="+8% vs. semana anterior"
                />
                <ArrowUpRight className="h-3.5 w-3.5 text-[#4B68A7] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </p>
              <p className="text-xs font-medium text-[#4B68A7]">
                atividades e jogos na semana (ver)
              </p>
            </div>
          </div>
          <ListTodo className="h-7 w-7 text-[#4B68A7]/80" />
        </Link>
      );
    }

    if (key === "planos") {
      const totalPtisAtivos = kpis.ptis_clinicos_ativos ?? kpis.planos_para_validar ?? 0;
      return (
        <Link
          key={key}
          href="/profissional/criancas"
          className={`${cardBaseHover} ring-1 ring-[#50717B]/20 hover:ring-2 hover:ring-[#50717B]`}
          style={{ background: "linear-gradient(135deg, #EAF2F4 0%, #BFD4DA 100%)" }}
        >
          <div className="flex items-center gap-4">
            <span className="text-4xl font-bold tracking-tight text-[#3C5F6E]">
              {totalPtisAtivos}
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#1F3A44]">
                PTIs Clínicos
                <KpiInfoBadge
                  formula="Crianças da sua carteira que possuem Plano Terapêutico Individual (PTI Clínico) ativo."
                  periodo="Carteira clínica atual"
                  tendencia={`${totalPtisAtivos} de ${kpis.total_alunos} crianças com PTI ativo`}
                />
                <ArrowUpRight className="h-3.5 w-3.5 text-[#3C5F6E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </p>
              <p className="text-xs font-semibold text-[#50717B]">
                ativos na carteira ({totalPtisAtivos} de {kpis.total_alunos})
              </p>
            </div>
          </div>
          <BadgeCheck className="h-7 w-7 text-[#3C5F6E]" />
        </Link>
      );
    }

    if (key === "atencao") {
      return (
        <Link
          key={key}
          href="/profissional/criancas?filtro=atencao"
          className={`${cardBaseHover} hover:ring-2 hover:ring-[#916B00]/50`}
          style={{ background: "linear-gradient(135deg, #F8F3E4 0%, #DFCEAA 100%)" }}
        >
          <div className="flex items-center gap-4">
            <span className="text-4xl font-bold tracking-tight text-[#916B00]">
              {kpis.precisam_atencao}
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#6E5100]">
                Precisam
                <KpiInfoBadge
                  formula="Crianças com progresso < 40%, flag de atenção ou risco laranja/vermelho."
                  periodo="Últimos 14 dias"
                  tendencia={kpis.precisam_atencao > 0 ? "Revisar barreiras e metas" : "Sem alertas críticos"}
                />
                <ArrowUpRight className="h-3.5 w-3.5 text-[#916B00] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </p>
              <p className="text-xs font-semibold text-[#916B00]">de atenção (filtrar)</p>
            </div>
          </div>
          <AlertTriangle className="h-7 w-7 text-[#916B00]/80" />
        </Link>
      );
    }

    return (
      <Link
        key={key}
        href="/profissional/criancas"
        className={`${cardBaseHover} ring-1 ring-[#284C3D]/20 hover:ring-2 hover:ring-[#284C3D]`}
        style={{ background: "linear-gradient(135deg, #E2F4EA 0%, #9FD2B7 100%)" }}
      >
        <div className="flex items-center gap-4">
          <span className="text-4xl font-bold tracking-tight text-[#152A21]">
            {kpis.prontos_revisao_bimestral}
          </span>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#152A21]">
              Estão prontos
              <KpiInfoBadge
                formula="PTIs e acompanhamentos prontos para consolidação/revisão do ciclo bimestral."
                periodo="Ciclo bimestral vigente"
                tendencia="Prontos para consolidação"
              />
              <ArrowUpRight className="h-3.5 w-3.5 text-[#284C3D] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </p>
            <p className="text-xs font-semibold text-[#284C3D]">
              Revisão Bimestral (ver)
            </p>
          </div>
        </div>
        <Target className="h-7 w-7 text-[#152A21]/85" />
      </Link>
    );
  }

  function getTabMeta(key: CentralTabKey) {
    switch (key) {
      case "alertas":
        return { label: `Alertas IA (${alertasLocais.length})`, destaque: alertasLocais.length > 0 };
      case "divergencias":
        return { label: `Divergências (${divergences.length})`, destaque: false };
      case "indicacoes":
        return { label: `Indicações Apoio (${indicacoesLocais.length})`, destaque: indicacoesLocais.length > 0 };
      case "logs":
        return { label: `Logs IA Pais/Escola (${aiLogs.length})`, destaque: false };
      case "bncc":
        return { label: `Adaptações BNCC (${bnccActivities.length})`, destaque: false };
      case "relatos":
        return { label: `Relatos R- (${reports.length})`, destaque: false };
    }
  }

  const qtdKpisOcultos = Object.values(visibleKpis).filter((v) => !v).length;
  const qtdTabsOcultas = Object.values(visibleTabs).filter((v) => !v).length;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* BLOCO DEDICADO: EQUIPE MULTIDISCIPLINAR (ex.: Fono, TO, Neuropediatra, Psicólogo) */}
      {equipeStudents.length > 0 && (
        <section className="rounded-2xl border-2 border-[#A99BE8]/55 bg-gradient-to-r from-[#EAF2FB]/85 via-white to-[#A99BE8]/15 p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1F3F7A]">
                  Crianças na sua Equipe Multidisciplinar ({equipeStudents.length})
                </h2>
                <span className="rounded-full bg-[#A99BE8]/30 px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                  {usuarioEspecialidade?.trim()
                    ? `${usuarioEspecialidade.trim()} • Equipe`
                    : "Equipe Multidisciplinar"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#575755]">
                Você atua como especialista convidado(a) nestes casos: consulte o PEI, registre pareceres, receitas e acompanhe a evolução.
              </p>
            </div>
            <Link
              href="/profissional/criancas"
              className="rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
            >
              Ver lista completa →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {equipeStudents.map((al) => (
              <div
                key={al.id}
                className="flex flex-col justify-between rounded-xl border border-[#5A94D4]/30 bg-white p-3.5 shadow-2xs"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#1F3F7A]">{al.nome}</p>
                  <p className="mt-0.5 text-[11px] text-[#575755]">{al.condicao_hipotese}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-[#5A94D4]"
                        style={{ width: `${Math.min(100, Math.round(al.progresso_metas_atual || 0))}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-extrabold text-[#1F3F7A]">
                      {Math.round(al.progresso_metas_atual || 0)}%
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={`/profissional/criancas/${al.id}/apoio`}
                    className="flex-1 rounded-lg bg-[#EAF2FB] py-1.5 text-center text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
                  >
                    Abrir Ficha &amp; Pareceres
                  </Link>
                  <Link
                    href={`/profissional/criancas/${al.id}/pei`}
                    className="rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-extrabold text-white hover:opacity-95"
                  >
                    Consultar PEI
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* DASHBOARD ENXUTO PARA PLANO GRATUITO (EQUIPE CONVIDADA):
          Mantém Crianças da Equipe, Agenda/Calendário e Bibliotecas & Jogos;
          oculta Visão Geral, Central de Ação Rápida, Assistente IA e Progresso */}
      {isPlanoGratuito && (
        <div className="space-y-5">
          {equipeStudents.length === 0 && (
            <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-6 text-center shadow-xs">
              <p className="text-sm font-extrabold text-[#1F3F7A]">
                Bem-vindo(a) ao Vértice — Plano Gratuito (Equipe Multidisciplinar)
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Assim que um coordenador compartilhar uma criança com você, ela aparecerá aqui para você acompanhar a ficha, registrar relatos, pareceres, receitas e consultar o PEI.
              </p>
            </section>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Agenda / Calendário */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                  Próximos Compromissos (Agenda)
                </h2>
                <Link
                  href="/profissional/agenda"
                  className="text-xs font-bold text-[#5A94D4] hover:text-[#1F3F7A]"
                >
                  Abrir Calendário →
                </Link>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600 space-y-2.5"><p>Organize seus atendimentos, devolutivas com famílias e reuniões da equipe multidisciplinar no calendário interativo.</p><Link href="/profissional/agenda" className="inline-flex rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95">Ver minha Agenda &amp; Calendário →</Link></div>
            </section>

            {/* Bibliotecas, Jogos & Upgrade */}
            <section className="flex flex-col justify-between rounded-2xl border border-[#5A94D4]/30 bg-gradient-to-br from-[#EAF2FB]/65 via-white to-white p-5 shadow-xs">
              <div>
                <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                  Jogos Educativos &amp; Rede Multidisciplinar
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Explore a biblioteca de jogos adaptados (TDAH, Dislexia, TEA), conecte-se com outros especialistas e gerencie sua agenda — tudo incluso no seu plano gratuito.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href="/profissional/bibliotecas"
                    className="rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
                  >
                    Abrir Bibliotecas &amp; Jogos →
                  </Link>
                  <Link
                    href="/profissional/profissionais"
                    className="rounded-xl border border-[#5A94D4]/40 bg-white px-3.5 py-2 text-xs font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                  >
                    Rede de Profissionais
                  </Link>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[11px] text-amber-950">
                <strong>Quer coordenar suas próprias crianças com PEI e IA?</strong> Cadastre sua 1ª criança na aba{" "}
                <Link href="/profissional/criancas" className="font-extrabold underline">
                  Crianças
                </Link>{" "}
                para iniciar <strong>7 dias de teste grátis</strong> (sem cobrança automática).
              </div>
            </section>
          </div>
        </div>
      )}

      {!isPlanoGratuito && (
      <>
      {/* ====================================================================
          BLOCO 1 — VISÃO GERAL DAS CRIANÇAS (ENGRENAGEM REORDENAR + OCULTAR + BANCO)
         ==================================================================== */}
      <section className="relative rounded-2xl border border-[#D1D3CB] bg-[#D9DBD3]/75 p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-3 text-[#575755]">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5" />
            <h2 className="text-xl font-semibold tracking-tight text-[#454543]">
              Visão Geral das Crianças
            </h2>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setConfigKpisAberto((o) => !o);
                setConfigCentralAberto(false);
              }}
              title="Reordenar e exibir/ocultar cards (salvo no seu perfil)"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#BFBFBF] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#454543] shadow-2xs transition hover:border-[#1F3F7A] hover:text-[#1F3F7A]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Personalizar</span>
              {qtdKpisOcultos > 0 && (
                <span className="rounded-full bg-[#1F3F7A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {6 - qtdKpisOcultos}/6
                </span>
              )}
            </button>

            {configKpisAberto && (
              <div className="absolute right-0 top-10 z-30 w-80 rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-xl">
                <div className="mb-2.5 flex items-center justify-between border-b border-[#E7E7E7] pb-2">
                  <span className="text-xs font-extrabold text-[#1F3F7A]">
                    Visão Geral — Ordem &amp; Visibilidade
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfigKpisAberto(false)}
                    className="cursor-pointer rounded-full p-1 text-[#929292] hover:bg-[#EAF2FB]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5 text-xs">
                  {kpiOrder.map((key, idx) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 hover:bg-[#EAF2FB]/60"
                    >
                      <label className="flex flex-1 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={visibleKpis[key]}
                          onChange={() => toggleKpiCard(key)}
                          className="h-4 w-4 accent-[#1F3F7A]"
                        />
                        <span className="font-semibold text-[#363636]">{KPI_LABELS[key]}</span>
                      </label>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderKpiCard(idx, -1)}
                          className="cursor-pointer rounded p-1 text-[#575755] hover:bg-white disabled:opacity-30"
                          title="Mover para cima"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === kpiOrder.length - 1}
                          onClick={() => reorderKpiCard(idx, 1)}
                          className="cursor-pointer rounded p-1 text-[#575755] hover:bg-white disabled:opacity-30"
                          title="Mover para baixo"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={resetKpis}
                  className="mt-3 w-full cursor-pointer rounded-xl bg-[#EAF2FB] py-1.5 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
                >
                  Restaurar padrão (todos os 6)
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {kpiOrder.map((key) => renderKpiCard(key))}
        </div>
      </section>

      {/* ====================================================================
          BLOCO 2 — FLEXBOX EM 2 COLUNAS
         ==================================================================== */}
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* COLUNA PRINCIPAL ESQUERDA */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* CENTRAL DE AÇÃO RÁPIDA (COM ENGRENAGEM DE ABAS SALVA NO BANCO!) */}
          <section className="relative flex flex-col rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#4A4A48]">
                Central de Ação Rápida
              </h2>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setConfigCentralAberto((o) => !o);
                    setConfigKpisAberto(false);
                  }}
                  title="Reordenar e ocultar abas da Central de Ação Rápida"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#BFBFBF] bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#454543] hover:border-[#1F3F7A] hover:text-[#1F3F7A]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Abas</span>
                  {qtdTabsOcultas > 0 && (
                    <span className="rounded-full bg-[#50717B] px-1.5 text-[10px] font-bold text-white">
                      {6 - qtdTabsOcultas}/6
                    </span>
                  )}
                </button>

                {configCentralAberto && (
                  <div className="absolute right-0 top-9 z-30 w-72 rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-xl">
                    <div className="mb-2 flex items-center justify-between border-b border-[#E7E7E7] pb-2">
                      <span className="text-xs font-extrabold text-[#1F3F7A]">
                        Abas da Central — Ordem &amp; Filtro
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfigCentralAberto(false)}
                        className="cursor-pointer rounded-full p-1 text-[#929292] hover:bg-[#EAF2FB]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {tabOrder.map((tKey, idx) => (
                        <div
                          key={tKey}
                          className="flex items-center justify-between gap-2 rounded-xl px-2 py-1 hover:bg-[#EAF2FB]/60"
                        >
                          <label className="flex flex-1 cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={visibleTabs[tKey]}
                              onChange={() => toggleCentralTab(tKey)}
                              className="h-4 w-4 accent-[#1F3F7A]"
                            />
                            <span className="font-semibold text-[#363636]">{TAB_NAMES[tKey]}</span>
                          </label>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => reorderCentralTab(idx, -1)}
                              className="cursor-pointer rounded p-1 text-[#575755] hover:bg-white disabled:opacity-30"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === tabOrder.length - 1}
                              onClick={() => reorderCentralTab(idx, 1)}
                              className="cursor-pointer rounded p-1 text-[#575755] hover:bg-white disabled:opacity-30"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={resetCentralTabs}
                      className="mt-3 w-full cursor-pointer rounded-xl bg-[#EAF2FB] py-1.5 text-[11px] font-extrabold text-[#1F3F7A]"
                    >
                      Restaurar padrão
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {tabOrder
                .filter((k) => visibleTabs[k])
                .map((tKey) => {
                  const meta = getTabMeta(tKey);
                  return (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => setActiveTab(tKey)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                        activeTab === tKey
                          ? "bg-[#50717B] text-white shadow-xs"
                          : meta.destaque
                          ? "border border-orange-400 bg-orange-50 text-orange-900 hover:bg-orange-100"
                          : "bg-[#F6F6F6] text-[#575755] hover:bg-white hover:text-[#152A21]"
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
            </div>

            <div className="vertice-scroll h-[470px] overflow-y-auto pr-2 pt-1 pb-2">
              {/* ABA: ALERTAS CRÍTICOS IA */}
              {activeTab === "alertas" && (
                <div className="space-y-3">
                  {alertasLocais.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F6F6] p-5 text-center text-xs text-[#575755]">
                      Nenhum alerta crítico pendente no Radar IA. Tudo sob controle!
                    </div>
                  ) : (
                    alertasLocais.map((al) => (
                      <div
                        key={al.id}
                        className={`rounded-xl border-2 bg-white p-4 shadow-2xs ${
                          al.nivel_risco === "vermelho"
                            ? "border-red-400"
                            : al.nivel_risco === "laranja"
                            ? "border-orange-300"
                            : "border-amber-300"
                        }`}
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <Bell className="h-3.5 w-3.5 text-[#1F3F7A]" />
                            <span className="font-bold text-[#1E1E1E]">
                              {al.aluno_nome} • {al.origem_nome} ({formatarPapelExibicao(al.origem_papel)})
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {formatarDataHoraBr(al.criado_em) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                                <Clock className="h-3 w-3 text-[#7A7A78]" />
                                {formatarDataHoraBr(al.criado_em)}
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${badgeCorRiscoIa(
                                al.nivel_risco
                              )}`}
                            >
                              {al.nivel_risco}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs font-semibold text-[#1E1E1E]">
                          &ldquo;{al.mensagem_usuario}&rdquo;
                        </p>
                        <p className="mt-1 text-[11px] text-[#575755]">
                          <strong>Motivo:</strong> {al.motivo_gatilho}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          {al.aluno_id ? (
                            <Link
                              href={`/profissional/criancas/${al.aluno_id}?aba=logs`}
                              className="text-[11px] font-bold text-[#1F3F7A] hover:underline"
                            >
                              Abrir prontuário →
                            </Link>
                          ) : (
                            <span />
                          )}
                          <div className="flex gap-2">
                            {al.status === "pendente" && (
                              <button
                                type="button"
                                onClick={() => handleAtualizarAlerta(al.id, "ciente")}
                                className="cursor-pointer rounded-lg border border-[#5A94D4]/40 bg-[#EAF2FB] px-3 py-1 text-[11px] font-bold text-[#1F3F7A]"
                              >
                                Dar Ciência
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleAtualizarAlerta(al.id, "resolvido")}
                              className="cursor-pointer rounded-lg bg-[#1F3F7A] px-3 py-1 text-[11px] font-bold text-white"
                            >
                              Resolver
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ABA: DIVERGÊNCIAS */}
              {activeTab === "divergencias" && (
                <div className="space-y-3">
                  {divergences.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F6F6] p-4 text-xs text-[#575755]">
                      Nenhuma divergência ativa no momento.
                    </div>
                  ) : (
                    divergences.map((d) => (
                      <Link
                        key={d.id}
                        href={`/profissional/criancas/${d.aluno_id}?aba=relatos`}
                        className="group block rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#50717B] hover:bg-white hover:shadow-md"
                      >
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#1E1E1E] group-hover:text-[#152A21]">
                            {d.aluno_nome}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {formatarDataHoraBr(d.criado_em) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                                <Clock className="h-3 w-3 text-[#7A7A78]" />
                                {formatarDataHoraBr(d.criado_em)}
                              </span>
                            )}
                            <span className="rounded-md bg-[#D04545] px-2.5 py-0.5 text-[11px] font-bold text-white">
                              {d.tipo_divergencia}
                            </span>
                            <span className="rounded-full border border-[#B7B7B7] bg-white px-3 py-0.5 text-[11px] font-semibold text-[#363636] transition group-hover:border-[#50717B] group-hover:bg-[#50717B] group-hover:text-white">
                              Analisar
                            </span>
                          </div>
                        </div>
                        <div className="space-y-1 rounded-lg bg-[#E7E7E7]/65 px-3 py-2 text-xs text-[#363636]">
                          <p>{d.resumo_lado_a}</p>
                          <p>{d.resumo_lado_b}</p>
                          {d.hipotese_clinica_ia && (
                            <p className="pt-1 text-[11px] text-[#3C5F6E]">
                              <strong>Análise IA:</strong> {d.hipotese_clinica_ia}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              )}

              {/* ABA: INDICAÇÕES DO PROFISSIONAL DE APOIO */}
              {activeTab === "indicacoes" && (
                <div className="space-y-3">
                  {indicacoesLocais.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F6F6] p-5 text-center text-xs text-[#575755]">
                      Nenhuma indicação de jogo ou atividade pendente da equipe de apoio.
                    </div>
                  ) : (
                    indicacoesLocais.map((ind) => (
                      <div
                        key={ind.id}
                        className="rounded-xl border border-[#A99BE8]/60 bg-white p-4 shadow-2xs"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#1F3F7A]">
                            <Gamepad2 className="h-3.5 w-3.5 text-[#5A94D4]" />
                            {ind.aluno_nome} • {ind.titulo}
                          </span>
                          <div className="flex items-center gap-2">
                            {formatarDataHoraBr(ind.criado_em) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                                <Clock className="h-3 w-3 text-[#7A7A78]" />
                                {formatarDataHoraBr(ind.criado_em)}
                              </span>
                            )}
                            <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#1F3F7A]">
                              {ind.tipo_item}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-[#363636]">{ind.justificativa}</p>
                        <p className="mt-1 text-[11px] font-semibold text-[#5A94D4]">
                          Indicado por {ind.indicado_por_nome}{" "}
                          {ind.especialidade ? `(${ind.especialidade})` : ""}
                        </p>
                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleAvaliarIndicacao(ind, "recusada")}
                            className="cursor-pointer rounded-lg border border-[#D1D1D1] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#575755] hover:bg-rose-50 hover:text-[#D04545]"
                          >
                            Dispensar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAvaliarIndicacao(ind, "aceita_tempo_livre")}
                            className="cursor-pointer rounded-lg bg-[#1F3F7A] px-3.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                          >
                            Liberar como Tempo Livre
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ABA: LOGS IA PAIS/ESCOLA */}
              {activeTab === "logs" && (
                <div className="space-y-2.5">
                  {aiLogs.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F6F6] p-4 text-xs text-[#575755]">
                      Nenhum log de interação com o Agente IA ainda.
                    </div>
                  ) : (
                    aiLogs.map((l) => {
                      const href = l.aluno_id
                        ? `/profissional/criancas/${l.aluno_id}?aba=logs`
                        : "/profissional/criancas";
                      return (
                        <Link
                          key={l.id}
                          href={href}
                          className="block rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#50717B] hover:bg-white hover:shadow-sm"
                        >
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-bold text-[#152A21]">
                              {l.usuario_nome || formatarPapelExibicao(l.usuario_papel)} ({formatarPapelExibicao(l.usuario_papel)}) • {l.aluno_nome}
                            </span>
                            <div className="flex shrink-0 items-center gap-2">
                              {formatarDataHoraBr(l.criado_em) && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                                  <Clock className="h-3 w-3 text-[#7A7A78]" />
                                  {formatarDataHoraBr(l.criado_em)}
                                </span>
                              )}
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${badgeCorRiscoIa(
                                  l.nivel_risco
                                )}`}
                              >
                                {l.nivel_risco}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-[#363636]">
                            {l.resumo_para_profissional || l.mensagem_usuario}
                          </p>
                        </Link>
                      );
                    })
                  )}
                </div>
              )}

              {/* ABA: ADAPTAÇÕES BNCC */}
              {activeTab === "bncc" && (
                <div className="space-y-2.5">
                  {bnccActivities.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F6F6] p-4 text-xs text-[#575755]">
                      Nenhuma adaptação BNCC enviada ainda.
                    </div>
                  ) : (
                    bnccActivities.map((b) => (
                      <Link
                        key={b.id}
                        href={`/profissional/criancas/${b.aluno_id}?aba=atividades&sub=bncc`}
                        className="block rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#4845D2] hover:bg-white hover:shadow-sm"
                      >
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1E1E1E]">
                            BNCC-{b.numero_bncc} • {b.materia} ({b.aluno_nome})
                          </span>
                          <div className="flex shrink-0 items-center gap-2">
                            {formatarDataHoraBr(b.criado_em) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                                <Clock className="h-3 w-3 text-[#7A7A78]" />
                                {formatarDataHoraBr(b.criado_em)}
                              </span>
                            )}
                            <span className="rounded-md bg-[#4845D2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#4845D2]">
                              {b.status_auditoria}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-medium text-[#363636]">{b.titulo}</p>
                        {b.notas_adaptacao_ia && (
                          <p className="mt-1 text-[11px] text-[#575755]">{b.notas_adaptacao_ia}</p>
                        )}
                      </Link>
                    ))
                  )}
                </div>
              )}

              {/* ABA: RELATOS (PREFIXO R-) */}
              {activeTab === "relatos" && (
                <div className="space-y-2.5">
                  {reports.length === 0 ? (
                    <div className="rounded-xl bg-[#F6F6F6] p-4 text-xs text-[#575755]">
                      Nenhum relato registrado ainda.
                    </div>
                  ) : (
                    reports.map((r) => (
                      <Link
                        key={r.id}
                        href={`/profissional/criancas/${r.aluno_id}?aba=relatos`}
                        className="block rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#50717B] hover:bg-white hover:shadow-sm"
                      >
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#1E1E1E]">
                            R-{r.numero_relato} • {r.aluno_nome}
                          </span>
                          <div className="flex shrink-0 items-center gap-2">
                            {formatarDataHoraBr(r.ocorrido_em) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                                <Clock className="h-3 w-3 text-[#7A7A78]" />
                                {formatarDataHoraBr(r.ocorrido_em)}
                              </span>
                            )}
                            <span className="rounded-full bg-[#E7E7E7] px-2 py-0.5 text-[11px] font-semibold text-[#575755]">
                              {r.autor_nome || r.origem}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-[#363636]">{r.descricao}</p>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>

          {/* PROGRESSO DAS CRIANÇAS */}
          <section className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#4A4A48]">
                Progresso das Crianças
              </h2>
              <Link
                href="/profissional/criancas"
                className="text-xs font-semibold text-[#3C5F6E] hover:underline"
              >
                Ver todas ({students.length}) →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setPrivacidadeProgressoAberto((v) => !v)}
              className="mb-3 flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-left text-xs font-extrabold text-[#1F3F7A] hover:bg-white"
            >
              <span>🔒 Modo Privacidade de Consultório — {privacidadeProgressoAberto ? "Ocultar nomes das crianças" : "Clique para exibir a lista de crianças"}</span>
              <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px]">{privacidadeProgressoAberto ? "Minimizar ▲" : "Abrir ▼"}</span>
            </button>
            {privacidadeProgressoAberto && (
              <div>


            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {students.map((s) => {
                const pct = Math.min(
                  100,
                  Math.max(0, Math.round(Number(s.progresso_metas_atual || 0)))
                );
                return (
                  <Link
                    key={s.id}
                    href={`/profissional/criancas/${s.id}`}
                    className="group flex items-center gap-3.5 rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3C5F6E] hover:bg-white hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#363636] text-xs font-bold text-white transition group-hover:bg-[#3C5F6E]">
                      {getInitials(s.nome)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#1E1E1E] group-hover:text-[#152A21]">
                          {s.nome}
                        </p>
                        <span className="text-xs font-bold text-[#363636]">{pct}%</span>
                      </div>

                      <div className="my-1.5 h-2 w-full overflow-hidden rounded-full bg-[#D9D9D9]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: getProgressBarColor(pct),
                          }}
                        />
                      </div>

                      <p className="truncate text-[11px] text-[#575755]">
                        Meta M-: <strong>{s.meta_principal_label || "Em definição"}</strong>
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          
              </div>
            )}
          </section>
        </div>

        {/* COLUNA DIREITA: ASSISTENTE - IA + AGENDA */}
        <aside className="flex w-full shrink-0 flex-col gap-5 lg:w-[340px] xl:w-[370px]">
          <section className="flex flex-col rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-center gap-2 text-[#454543]">
              <BrainCircuit className="h-6 w-6 text-[#575755]" />
              <h2 className="text-lg font-semibold">Assistente - IA</h2>
              <span className="ml-auto rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-bold text-[#1F3F7A]">CNE/CP nº 1/2026</span>
            </div>

            <div className="relative mb-2.5">
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                aria-label="Foco da análise"
                className="w-full appearance-none rounded-xl border border-[#BFBFBF] bg-[#F6F6F6] py-2 pl-3 pr-8 text-xs font-medium text-[#363636] outline-none transition hover:bg-white focus:border-[#50717B]"
              >
                <option value="">Foco: Todas as crianças (Visão Geral)</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome} ({s.condicao_hipotese})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#575755]" />
            </div>

            <div className="flex min-h-[210px] max-h-[320px] flex-col justify-between overflow-y-auto rounded-xl border border-[#D1D1D1] bg-[#FFFFFF] p-3.5 text-xs leading-relaxed text-[#575755]">
              {!aiAnswer && !loadingAi && !aiError && (
                <div>
                  <p className="text-[#929292]">
                    Olá, sou sua assistente pessoal. Pode me perguntar qualquer coisa sobre qualquer aluno.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleAskAi(
                          undefined,
                          "Resuma as divergências abertas e quem precisa de atenção prioritária hoje."
                        )
                      }
                      className="cursor-pointer rounded-lg bg-[#F3F3F3] px-2.5 py-1 text-[11px] font-medium text-[#363636] transition hover:bg-[#D9DBD3]"
                    >
                      Resumir divergências
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAskAi(
                          undefined,
                          "Sugira 2 jogos calibrados e 3 passos práticos para a família."
                        )
                      }
                      className="cursor-pointer rounded-lg bg-[#F3F3F3] px-2.5 py-1 text-[11px] font-medium text-[#363636] transition hover:bg-[#D9DBD3]"
                    >
                      Sugerir jogos e rotina
                    </button>
                  </div>
                </div>
              )}

              {loadingAi && (
                <p className="text-xs font-medium text-[#50717B]">
                  Analisando prontuário no Supabase com o Agente Vértice...
                </p>
              )}

              {aiError && (
                <div className="rounded-lg bg-[#FDEBEB] p-2.5 text-xs text-[#A80003]">
                  {aiError}
                </div>
              )}

              {aiAnswer && (
                <div className="text-xs text-[#1E1E1E]">
                  <div className="mb-1.5 flex items-center justify-between border-b border-[#E7E7E7] pb-1 text-[10px] font-bold uppercase text-[#50717B]">
                    <span>Copiloto Vértice</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${badgeCorRiscoIa(
                        aiRisk
                      )}`}
                    >
                      {aiRisk}
                    </span>
                  </div>
                  <VerticeMarkdown content={aiAnswer} />
                </div>
              )}
            </div>

            <form
              onSubmit={handleAskAi}
              className="mt-2.5 flex items-center gap-1.5 rounded-full border border-[#BFBFBF] bg-[#F6F6F6] px-3 py-1.5 transition focus-within:border-[#50717B] focus-within:bg-white"
            >
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Pergunte-me algo..."
                className="w-full bg-transparent text-xs text-[#363636] placeholder-[#929292] outline-none"
              />
              <button
                type="submit"
                disabled={loadingAi}
                aria-label="Enviar pergunta"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#3C5F6E] text-white transition hover:bg-[#284C3D] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>

          {/* AGENDA (SOMENTE PRÓXIMOS COMPROMISSOS FUTUROS) */}
          <section id="agenda" className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between text-[#454543]">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#575755]" />
                <h2 className="text-lg font-semibold">Agenda</h2>
              </div>
              <Link href="/profissional/agenda" className="text-xs font-semibold text-[#3C5F6E] hover:underline">
                Gerenciar →
              </Link>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#D1D1D1] bg-[#F6F6F6]">
              <div className="border-b border-[#E7E7E7] px-3.5 py-2 text-xs font-semibold text-[#575755]">
                Próximos compromissos ({appointments.length})
              </div>

              <div className="divide-y divide-[#E7E7E7]">
                {appointments.length === 0 ? (
                  <p className="p-3.5 text-xs text-[#929292]">
                    Nenhum compromisso futuro agendado.
                  </p>
                ) : (
                  appointments.map((a) => {
                    const start = new Date(a.inicio_em);
                    const end = new Date(a.fim_em);
                    const dayStr = start.toLocaleDateString("pt-BR", {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                    });
                    const timeStr = `${start.toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })} - ${end.toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`;

                    return (
                      <div key={a.id} className="transition hover:bg-white">
                        <div className="flex items-center justify-between bg-[#BEBEBD]/70 px-3.5 py-1 text-[10px] font-bold text-[#363636]">
                          <span className="capitalize">{dayStr}</span>
                          <span>{timeStr}</span>
                        </div>
                        <div className="px-3.5 py-2.5">
                          <p className="text-xs font-bold text-[#1E1E1E]">{a.titulo}</p>
                          {a.subtitulo && (
                            <p className="mt-0.5 text-[11px] text-[#575755]">{a.subtitulo}</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        </aside>
      </div>
      </>
      )}
    </div>
  );
}
