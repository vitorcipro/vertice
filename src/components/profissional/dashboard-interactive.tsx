"use client";

import { useState } from "react";
import Link from "next/link";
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
  Send,
  ArrowUpRight,
  ChevronDown,
} from "lucide-react";

export interface DashboardKpis {
  total_alunos: number;
  alunos_progredindo: number;
  percentual_progredindo: number;
  divergencias_ativas: number;
  planos_para_validar: number;
  precisam_atencao: number;
  engajamento_semanal_percentual: number;
  prontos_revisao_bimestral: number;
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

interface DashboardProps {
  professionalName: string;
  kpis: DashboardKpis;
  students: StudentCardItem[];
  divergences: DivergenceItem[];
  aiLogs: AiLogItem[];
  bnccActivities: BnccItem[];
  reports: ReportItem[];
  appointments: AppointmentItem[];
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

export function DashboardInteractive({
  professionalName,
  kpis,
  students,
  divergences,
  aiLogs,
  bnccActivities,
  reports,
  appointments,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<"divergencias" | "logs" | "bncc" | "relatos">(
    "divergencias"
  );

  // Assistente IA (com menu suspenso de crianças mantido e adaptado ao visual do PNG)
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [promptInput, setPromptInput] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRisk, setAiRisk] = useState<string>("verde");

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
          role: "adm",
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
    "relative flex items-center justify-between rounded-2xl border border-white/75 px-5 py-4 shadow-[0_6px_16px_rgba(0,0,0,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(0,0,0,0.14)]";

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
      {/* ====================================================================
          BLOCO 1 — VISÃO GERAL DAS CRIANÇAS (6 CARDS GRADIENTE DO FIGMA)
          Todos têm hover; SOMENTE os que levam à Fila de Validação são clicáveis!
         ==================================================================== */}
      <section className="rounded-2xl border border-[#D1D3CB] bg-[#D9DBD3]/75 p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5 text-[#575755]">
          <BarChart3 className="h-5 w-5" />
          <h2 className="text-xl font-semibold tracking-tight text-[#454543]">
            Visão Geral das Crianças
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* Card 1: Progrediram (Hover, NÃO clicável) */}
          <div
            className={`${cardBaseHover} cursor-default`}
            style={{
              background: "linear-gradient(135deg, #E7F7F0 0%, #BCE2D6 100%)",
            }}
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold tracking-tight text-[#284C3D]">
                {kpis.percentual_progredindo}%
              </span>
              <div>
                <p className="text-sm font-bold text-[#152A21]">Progrediram</p>
                <p className="text-xs font-medium text-[#284C3D]">
                  {kpis.alunos_progredindo} de {kpis.total_alunos} crianças
                </p>
              </div>
            </div>
            <ThumbsUp className="h-7 w-7 text-[#284C3D]/80" />
          </div>

          {/* Card 2: Apresentaram divergências (Hover, NÃO clicável) */}
          <div
            className={`${cardBaseHover} cursor-default`}
            style={{
              background: "linear-gradient(135deg, #FDEBEB 0%, #F2BABA 100%)",
            }}
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold tracking-tight text-[#A80003]">
                {kpis.divergencias_ativas}
              </span>
              <div>
                <p className="text-sm font-bold text-[#7A1C1C]">Apresentaram</p>
                <p className="text-xs font-semibold text-[#A80003]">divergências</p>
              </div>
            </div>
            <Hand className="h-7 w-7 text-[#A80003]/80" />
          </div>

          {/* Card 3: Engajamento / Atividades (Hover, NÃO clicável) */}
          <div
            className={`${cardBaseHover} cursor-default`}
            style={{
              background: "linear-gradient(135deg, #E5EDFA 0%, #B8C7E8 100%)",
            }}
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold tracking-tight text-[#4B68A7]">
                {kpis.engajamento_semanal_percentual}%
              </span>
              <div>
                <p className="text-sm font-bold text-[#2F4678]">Engajamento</p>
                <p className="text-xs font-medium text-[#4B68A7]">
                  atividades e jogos na semana
                </p>
              </div>
            </div>
            <ListTodo className="h-7 w-7 text-[#4B68A7]/80" />
          </div>

          {/* Card 4: Planos para validar — CLICÁVEL -> FILA DE VALIDAÇÃO */}
          <Link
            href="/profissional/fila-validacao"
            className={`${cardBaseHover} group cursor-pointer ring-1 ring-[#50717B]/20 hover:ring-2 hover:ring-[#50717B]`}
            style={{
              background: "linear-gradient(135deg, #EAF2F4 0%, #BFD4DA 100%)",
            }}
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold tracking-tight text-[#3C5F6E]">
                {kpis.planos_para_validar}
              </span>
              <div>
                <p className="flex items-center gap-1 text-sm font-bold text-[#1F3A44]">
                  Planos
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#3C5F6E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </p>
                <p className="text-xs font-semibold text-[#50717B]">
                  para validar (abrir fila)
                </p>
              </div>
            </div>
            <BadgeCheck className="h-7 w-7 text-[#3C5F6E]" />
          </Link>

          {/* Card 5: Precisam de atenção (Hover, NÃO clicável) */}
          <div
            className={`${cardBaseHover} cursor-default`}
            style={{
              background: "linear-gradient(135deg, #F8F3E4 0%, #DFCEAA 100%)",
            }}
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold tracking-tight text-[#916B00]">
                {kpis.precisam_atencao}
              </span>
              <div>
                <p className="text-sm font-bold text-[#6E5100]">Precisam</p>
                <p className="text-xs font-semibold text-[#916B00]">de atenção</p>
              </div>
            </div>
            <AlertTriangle className="h-7 w-7 text-[#916B00]/80" />
          </div>

          {/* Card 6: Estão prontos — Revisão Bimestral — CLICÁVEL -> FILA DE VALIDAÇÃO */}
          <Link
            href="/profissional/fila-validacao?filtro=bimestral"
            className={`${cardBaseHover} group cursor-pointer ring-1 ring-[#284C3D]/20 hover:ring-2 hover:ring-[#284C3D]`}
            style={{
              background: "linear-gradient(135deg, #E2F4EA 0%, #9FD2B7 100%)",
            }}
          >
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold tracking-tight text-[#152A21]">
                {kpis.prontos_revisao_bimestral}
              </span>
              <div>
                <p className="flex items-center gap-1 text-sm font-bold text-[#152A21]">
                  Estão prontos
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#284C3D] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </p>
                <p className="text-xs font-semibold text-[#284C3D]">
                  Revisão Bimestral (validar)
                </p>
              </div>
            </div>
            <Target className="h-7 w-7 text-[#152A21]/85" />
          </Link>
        </div>
      </section>

      {/* ====================================================================
          BLOCO 2 — FLEXBOX EM 2 COLUNAS (IGUAL AO PNG DO FIGMA)
         ==================================================================== */}
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* COLUNA PRINCIPAL ESQUERDA */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* CENTRAL DE AÇÃO RÁPIDA */}
          <section className="flex flex-col rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">
            <h2 className="mb-3 text-lg font-semibold text-[#4A4A48]">
              Central de Ação Rápida
            </h2>

            <div className="mb-4 flex flex-wrap gap-2">
              {[
                { key: "divergencias", label: `Divergências (${divergences.length})` },
                { key: "logs", label: `Logs IA Pais/Escola (${aiLogs.length})` },
                { key: "bncc", label: `Adaptações BNCC (${bnccActivities.length})` },
                { key: "relatos", label: `Relatos (${reports.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key as typeof activeTab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    activeTab === t.key
                      ? "bg-[#50717B] text-white shadow-xs"
                      : "bg-[#F6F6F6] text-[#575755] hover:bg-white hover:text-[#152A21]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="vertice-scroll h-[470px] overflow-y-auto pr-2 pt-1 pb-2">
            {/* ABA 1: DIVERGÊNCIAS -> CLICÁVEL PARA O PERFIL NA ABA DE RELATOS */}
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
                        <div className="flex items-center gap-2">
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

            {/* ABA 2: LOGS IA PAIS/ESCOLA */}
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
                            {l.usuario_nome || l.usuario_papel} • {l.aluno_nome}
                          </span>
                          <span className="rounded-full bg-[#E7E7E7] px-2 py-0.5 text-[10px] font-bold uppercase text-[#575755]">
                            {l.nivel_risco}
                          </span>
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

            {/* ABA 3: ADAPTAÇÕES BNCC */}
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
                          BNCC #{b.numero_bncc} • {b.materia} ({b.aluno_nome})
                        </span>
                        <span className="rounded-md bg-[#4845D2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#4845D2]">
                          {b.status_auditoria}
                        </span>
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

            {/* ABA 4: RELATOS */}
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
                          Relato #{r.numero_relato} • {r.aluno_nome}
                        </span>
                        <span className="rounded-full bg-[#E7E7E7] px-2 py-0.5 text-[11px] font-semibold text-[#575755]">
                          {r.autor_nome || r.origem}
                        </span>
                      </div>
                      <p className="text-xs text-[#363636]">{r.descricao}</p>
                    </Link>
                  ))
                )}
              </div>
            )}
            </div>
          </section>

          {/* PROGRESSO DAS CRIANÇAS — CADA CARD DIRECIONA PARA O PERFIL RESPECTIVO */}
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
                        Metas: <strong>{s.meta_principal_label || "Em definição"}</strong>
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* COLUNA DIREITA: ASSISTENTE - IA + AGENDA */}
        <aside className="flex w-full shrink-0 flex-col gap-5 lg:w-[340px] xl:w-[370px]">
          {/* ASSISTENTE - IA (DESIGN DO PNG + MENU SUSPENSO DE CRIANÇAS) */}
          <section className="flex flex-col rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-center gap-2 text-[#454543]">
              <BrainCircuit className="h-6 w-6 text-[#575755]" />
              <h2 className="text-lg font-semibold">Assistente - IA</h2>
            </div>

            {/* Menu suspenso com as crianças (adaptado à estética suave do PNG) */}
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

            {/* Caixa branca de conversa (igual ao PNG) */}
            <div className="flex min-h-[210px] max-h-[300px] flex-col justify-between overflow-y-auto rounded-xl border border-[#D1D1D1] bg-[#FFFFFF] p-3.5 text-xs leading-relaxed text-[#575755]">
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
                      className="rounded-lg bg-[#F3F3F3] px-2.5 py-1 text-[11px] font-medium text-[#363636] transition hover:bg-[#D9DBD3]"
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
                      className="rounded-lg bg-[#F3F3F3] px-2.5 py-1 text-[11px] font-medium text-[#363636] transition hover:bg-[#D9DBD3]"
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
                <div className="whitespace-pre-wrap text-xs text-[#1E1E1E]">
                  <div className="mb-1.5 flex items-center justify-between border-b border-[#E7E7E7] pb-1 text-[10px] font-bold uppercase text-[#50717B]">
                    <span>Copiloto Vértice</span>
                    <span>Risco: {aiRisk}</span>
                  </div>
                  {aiAnswer}
                </div>
              )}
            </div>

            {/* Campo pílula na base */}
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
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3C5F6E] text-white transition hover:bg-[#284C3D] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>

          {/* AGENDA */}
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
                    Nenhum compromisso agendado.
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
    </div>
  );
}
