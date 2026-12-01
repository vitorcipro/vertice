"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Printer,
  Send,
  Sparkles,
  Plus,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PeiProps {
  aluno: any;
  plano: any;
  radarNotas: any[];
  secoes: any[];
  metas: any[];
  metricasAmbiente: any[];
  especialistas: any[];
  usuarioAtualId: string;
}

export function PeiBimestralClient({
  aluno,
  plano,
  radarNotas,
  secoes,
  metas,
  metricasAmbiente,
  especialistas,
  usuarioAtualId,
}: PeiProps) {
  const router = useRouter();
  const [secaoAberta, setSecaoAberta] = useState<string>(secoes[1]?.id || secoes[0]?.id || "");
  const [toast, setToast] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Assistente IA embutido no PEI
  const [iaMsg, setIaMsg] = useState("");
  const [iaLoading, setIaLoading] = useState(false);
  const [iaResp, setIaResp] = useState<string | null>(null);

  // Edição da Análise de Causa Própria
  const [editCausaMetaId, setEditCausaMetaId] = useState<string | null>(null);
  const [causaTexto, setCausaTexto] = useState("");

  // Simulador rápido de registro semanal (testa o trigger SQL!)
  const [simSemanaMetaId, setSimSemanaMetaId] = useState<string | null>(null);
  const [semForm, setSemForm] = useState({
    numero_semana: 1,
    status_semana: "normal",
    sessoes_casa: 3,
    sessoes_escola: 3,
    sessoes_aluno: 2,
    autonomia_casa: 2.5,
    autonomia_escola: 3.0,
  });

  // Estado local editável das seções do PEI
  const [secState, setSecState] = useState<Record<string, any>>(() => {
    const map: Record<string, any> = {};
    for (const s of secoes) {
      map[s.id] = {
        ...s,
        novaBarreira: "",
        novaEstrategia: "",
        novoRecurso: "",
      };
    }
    return map;
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const radarFuncional = radarNotas
    .filter((r) => r.grupo_radar === "perfil_funcional")
    .map((r) => ({
      eixo: r.eixo_label,
      Atual: Number(r.nota_atual),
      Passado: Number(r.nota_anterior),
    }));

  const radarAprendizagem = radarNotas
    .filter((r) => r.grupo_radar === "aprendizagem_cognicao")
    .map((r) => ({
      eixo: r.eixo_label,
      Atual: Number(r.nota_atual),
      Passado: Number(r.nota_anterior),
    }));

  const escolaMaterias = metricasAmbiente.filter((m) => m.tipo_painel === "escola_materias");
  const escolaAmbiente = metricasAmbiente.filter((m) => m.tipo_painel === "escola_ambiente");
  const casaRotina = metricasAmbiente.filter((m) => m.tipo_painel === "casa_rotina");

  const aprovadasCount = Object.values(secState).filter((s) => s.status_revisao === "aprovado").length;
  const totalSecoes = secoes.length || 5;
  const podeAprovarPlano = totalSecoes > 0 && aprovadasCount >= totalSecoes;

  async function perguntarIaPei(e: React.FormEvent) {
    e.preventDefault();
    if (!iaMsg.trim() || iaLoading) return;
    setIaLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: aluno.id,
          role: "adm",
          message: iaMsg.trim(),
          userName: "Dra. Helena Vasconcelos",
        }),
      });
      const data = await res.json();
      setIaResp(data.reply || data.error);
      setIaMsg("");
    } finally {
      setIaLoading(false);
    }
  }

  async function salvarSecao(secId: string, aprovar = false) {
    const s = secState[secId];
    if (!s) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const novoStatus = aprovar ? "aprovado" : s.status_revisao;

    const { error } = await supabase
      .from("secoes_pei")
      .update({
        visivel_escola: s.visivel_escola,
        visivel_familia: s.visivel_familia,
        visivel_terapeutas: s.visivel_terapeutas,
        visivel_aluno: s.visivel_aluno,
        rascunho_ia: s.rascunho_ia,
        barreiras_mapeadas: s.barreiras_mapeadas,
        estrategias_dua: s.estrategias_dua,
        recursos_ta: s.recursos_ta,
        status_revisao: novoStatus,
        aprovado_em: aprovar ? new Date().toISOString() : s.aprovado_em,
        aprovado_por: aprovar ? usuarioAtualId : s.aprovado_por,
        ultima_edicao_em: new Date().toISOString(),
      })
      .eq("id", secId);

    setSalvando(false);
    if (error) {
      alert("Erro ao salvar seção: " + error.message);
    } else {
      setSecState((prev) => ({
        ...prev,
        [secId]: { ...prev[secId], status_revisao: novoStatus },
      }));
      notify(aprovar ? `Seção "${s.titulo}" aprovada!` : `Alterações salvas em "${s.titulo}".`);
      router.refresh();
    }
  }

  async function reescreverSecaoComIa(secId: string) {
    const s = secState[secId];
    if (!s) return;
    setSalvando(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: aluno.id,
          role: "adm",
          message: `Reescreva de forma objetiva, clara e prática (em no máximo 4 linhas) a seção "${s.titulo}" do PEI de ${aluno.nome}, considerando suas barreiras atuais e estratégias DUA.`,
          userName: "Dra. Helena Vasconcelos",
        }),
      });
      const data = await res.json();
      if (data.reply) {
        setSecState((prev) => ({
          ...prev,
          [secId]: { ...prev[secId], rascunho_ia: data.reply },
        }));
        notify("Rascunho reescrito pelo Agente IA! Revise e clique em Salvar/Aprovar.");
      }
    } finally {
      setSalvando(false);
    }
  }

  async function aprovarPlanoInteiro() {
    if (!plano?.id || !podeAprovarPlano) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("planos_aprendizado")
      .update({
        status: "ativo",
        validado_por: usuarioAtualId,
        validado_em: new Date().toISOString(),
      })
      .eq("id", plano.id);
    setSalvando(false);
    if (!error) {
      notify(`Plano ${plano.versao} aprovado e ativado com sucesso!`);
      router.refresh();
    }
  }

  async function salvarAnalisePropria(metaId: string) {
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("metas_plano")
      .update({ analise_causa_propria: causaTexto.trim() })
      .eq("id", metaId);
    if (!error) {
      setEditCausaMetaId(null);
      notify("Análise de causa própria salva!");
      router.refresh();
    }
  }

  async function registrarSemanaMeta(e: React.FormEvent, meta: any) {
    e.preventDefault();
    const supabase = createVerticeBrowserClient();
    const pesos = [1, 1, 2, 2, 3, 3, 4, 4];
    const w = pesos[(semForm.numero_semana - 1) % 8] || 1;

    const { error } = await supabase.from("registros_semanais_meta").upsert(
      {
        meta_id: meta.id,
        aluno_id: aluno.id,
        numero_semana: semForm.numero_semana,
        status_semana: semForm.status_semana,
        peso_recencia: w,
        sessoes_casa: semForm.sessoes_casa,
        sessoes_escola: semForm.sessoes_escola,
        sessoes_aluno: semForm.sessoes_aluno,
        tentativas_casa: Math.max(meta.meta_semanal_familia || 5, semForm.sessoes_casa),
        tentativas_escola: Math.max(meta.meta_semanal_escola || 5, semForm.sessoes_escola),
        autonomia_casa: semForm.autonomia_casa,
        autonomia_escola: semForm.autonomia_escola,
      },
      { onConflict: "meta_id,numero_semana" }
    );

    if (error) {
      alert("Erro ao registrar semana: " + error.message);
    } else {
      setSimSemanaMetaId(null);
      notify("Semana salva! O motor SQL recalculou automaticamente o progresso da meta e do PEI.");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen w-full bg-[var(--vertice-fundo,#F5F7FA)] p-6 text-[var(--vertice-texto,#1E293B)]">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* TOPO DO PEI BIMESTRAL */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/profissional/criancas/${aluno.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Perfil
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[#1B4965]">
                PEI / AEE — {aluno.nome}
              </h1>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                {plano ? `${plano.versao} • ${plano.status}` : "Sem plano ainda"}
              </span>
            </div>
            {plano && (
              <p className="text-xs text-slate-500">
                Vigência:{" "}
                {plano.data_inicio
                  ? new Date(plano.data_inicio + "T12:00:00").toLocaleDateString("pt-BR")
                  : "—"}{" "}
                até{" "}
                {plano.data_fim
                  ? new Date(plano.data_fim + "T12:00:00").toLocaleDateString("pt-BR")
                  : "—"}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            PDF / Imprimir
          </button>
          <button
            type="button"
            disabled={!podeAprovarPlano || salvando}
            onClick={aprovarPlanoInteiro}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition ${
              podeAprovarPlano
                ? "bg-emerald-700 hover:bg-emerald-800"
                : "cursor-not-allowed bg-slate-400"
            }`}
          >
            {!podeAprovarPlano && <Lock className="h-3.5 w-3.5" />}
            Aprovar Plano ({aprovadasCount}/{totalSecoes})
          </button>
        </div>
      </header>

      {/* FLEXBOX PRINCIPAL EM 2 COLUNAS (Esquerda: Painéis Contexto | Direita: Radares + IA + Metas + Acordeons) */}
      <div className="flex flex-col gap-6 xl:flex-row">
        {/* COLUNA ESQUERDA (320px no desktop) */}
        <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-80">
          {/* Painel da Escola */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1B4965]">Painel da Escola</h2>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                90% em dia
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              {escolaMaterias.length === 0 ? (
                <p className="text-slate-400">Sem snapshots escolares registrados.</p>
              ) : (
                escolaMaterias.map((m) => (
                  <div key={m.id} className="flex justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <span>{m.rotulo}</span>
                    <strong className={m.variacao_percentual >= 0 ? "text-emerald-700" : "text-rose-600"}>
                      {m.variacao_percentual >= 0 ? `+${m.variacao_percentual}%` : `${m.variacao_percentual}%`}
                    </strong>
                  </div>
                ))
              )}
            </div>
            {escolaAmbiente.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="mb-2 text-[11px] font-bold uppercase text-slate-400">Ambiente Escolar</p>
                <div className="space-y-1.5 text-xs">
                  {escolaAmbiente.map((m) => (
                    <div key={m.id} className="flex justify-between px-1">
                      <span>{m.rotulo}</span>
                      <strong className={m.variacao_percentual >= 0 ? "text-emerald-700" : "text-rose-600"}>
                        {m.variacao_percentual >= 0 ? `+${m.variacao_percentual}%` : `${m.variacao_percentual}%`}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Painel de Casa */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-[#1B4965]">Painel de Casa</h2>
            <div className="space-y-1.5 text-xs">
              {casaRotina.length === 0 ? (
                <p className="text-slate-400">Sem snapshots de rotina familiar ainda.</p>
              ) : (
                casaRotina.map((m) => (
                  <div key={m.id} className="flex justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <span>{m.rotulo}</span>
                    <strong className={m.variacao_percentual >= 0 ? "text-emerald-700" : "text-rose-600"}>
                      {m.variacao_percentual >= 0 ? `+${m.variacao_percentual}%` : `${m.variacao_percentual}%`}
                    </strong>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Painel de Especialistas */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-[#1B4965]">Painel de Especialistas</h2>
            <div className="space-y-2 text-xs">
              {especialistas.length === 0 ? (
                <p className="text-slate-400">Nenhum especialista conectado.</p>
              ) : (
                especialistas.map((e) => (
                  <div key={e.id} className="rounded-xl bg-slate-50 p-3">
                    <p className="font-bold text-slate-900">{e.especialidade}</p>
                    <p className="text-slate-600">{e.especialista_nome}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{e.resumo_clinico}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>

        {/* COLUNA PRINCIPAL DIREITA (Flex-1) */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* 2 GRÁFICOS DE RADAR LADO A LADO */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="mb-2 text-center text-sm font-bold text-[#1B4965]">
                Perfil Funcional (0 a 5)
              </h3>
              <div className="h-[270px] w-full">
                {radarFuncional.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarFuncional}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="eixo" tick={{ fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fontSize: 10 }} />
                      <Radar name="Período Passado" dataKey="Passado" stroke="#14B8A6" fill="#14B8A6" fillOpacity={0.25} />
                      <Radar name="Período Atual" dataKey="Atual" stroke="#6366F1" fill="#6366F1" fillOpacity={0.35} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Notas do radar ainda não preenchidas para este plano.
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="mb-2 text-center text-sm font-bold text-[#1B4965]">
                Aprendizagem e Cognição (0 a 5)
              </h3>
              <div className="h-[270px] w-full">
                {radarAprendizagem.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarAprendizagem}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="eixo" tick={{ fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fontSize: 10 }} />
                      <Radar name="Período Passado" dataKey="Passado" stroke="#14B8A6" fill="#14B8A6" fillOpacity={0.25} />
                      <Radar name="Período Atual" dataKey="Atual" stroke="#6366F1" fill="#6366F1" fillOpacity={0.35} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Notas do radar ainda não preenchidas para este plano.
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ASSISTENTE IA DO PEI */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <form onSubmit={perguntarIaPei} className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1B4965]">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Assistente IA ({aluno.nome_preferido || aluno.nome}):
              </div>
              <input
                value={iaMsg}
                onChange={(e) => setIaMsg(e.target.value)}
                placeholder="Pergunte sobre metas, análise de causa ou adaptações deste aluno..."
                className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#1B4965]"
              />
              <button
                type="submit"
                disabled={iaLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4965] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {iaLoading ? "Analisando..." : "Enviar"}
              </button>
            </form>
            {iaResp && (
              <div className="mt-3 max-h-60 overflow-y-auto rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                {iaResp}
              </div>
            )}
          </section>

          {/* BLOCO DE METAS E ANÁLISE DE CAUSA */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1B4965]">
                Bloco de Metas e Análise de Causa ({metas.length} metas ativas)
              </h2>
              <span className="text-sm font-bold text-[#1B4965]">
                Geral: {Math.round(Number(plano?.progresso_geral ?? aluno.progresso_metas_atual ?? 0))}%
              </span>
            </div>

            <div className="space-y-4">
              {metas.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-4 ${
                    m.status_badge === "Ponto de atenção"
                      ? "border-amber-200 bg-amber-50/30"
                      : "border-emerald-200 bg-emerald-50/20"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">
                        #{m.codigo_numero}. {m.habilidade}
                      </span>
                      <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                        {m.status_badge}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-[#1B4965]">
                        {Math.round(Number(m.progresso_percentual || 0))}%
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSimSemanaMetaId(simSemanaMetaId === m.id ? null : m.id)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Registrar Semana
                      </button>
                    </div>
                  </div>

                  {/* Origem Explicada */}
                  {Array.isArray(m.origens_json) && m.origens_json.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-slate-500">Origem:</span>
                      {m.origens_json.map((o: any, idx: number) => (
                        <span key={idx} className="rounded-md bg-white px-2 py-0.5 text-slate-600 border border-slate-200">
                          {o.label} {o.de ? `(${o.de})` : o.data ? `(${o.data})` : ""}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Mini formulário de Registro Semanal (testa o trigger SQL no Supabase!) */}
                  {simSemanaMetaId === m.id && (
                    <form
                      onSubmit={(e) => registrarSemanaMeta(e, m)}
                      className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs sm:grid-cols-6"
                    >
                      <div>
                        <label className="block text-[10px] font-bold">Semana (1–8)</label>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={semForm.numero_semana}
                          onChange={(e) => setSemForm({ ...semForm, numero_semana: Number(e.target.value) })}
                          className="w-full rounded border bg-white px-2 py-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold">Status</label>
                        <select
                          value={semForm.status_semana}
                          onChange={(e) => setSemForm({ ...semForm, status_semana: e.target.value })}
                          className="w-full rounded border bg-white px-2 py-1"
                        >
                          <option value="normal">Normal</option>
                          <option value="justificada">Justificada (Gripe)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold">Sessões Casa</label>
                        <input
                          type="number"
                          min={0}
                          value={semForm.sessoes_casa}
                          onChange={(e) => setSemForm({ ...semForm, sessoes_casa: Number(e.target.value) })}
                          className="w-full rounded border bg-white px-2 py-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold">Sessões Escola</label>
                        <input
                          type="number"
                          min={0}
                          value={semForm.sessoes_escola}
                          onChange={(e) => setSemForm({ ...semForm, sessoes_escola: Number(e.target.value) })}
                          className="w-full rounded border bg-white px-2 py-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold">Autonomia (0–4)</label>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={4}
                          value={semForm.autonomia_casa}
                          onChange={(e) =>
                            setSemForm({
                              ...semForm,
                              autonomia_casa: Number(e.target.value),
                              autonomia_escola: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border bg-white px-2 py-1"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full rounded-lg bg-[#1B4965] py-1.5 font-semibold text-white"
                        >
                          Calcular
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Análise de Causa (IA + Própria) */}
                  {(m.causa_onde_travou || m.analise_causa_propria) && (
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-amber-200 bg-white p-3 text-xs">
                        <p className="mb-1 font-bold text-amber-800">Análise de Causa (IA)</p>
                        <p><strong>Onde travou:</strong> {m.causa_onde_travou || "—"}</p>
                        <p><strong>Provável causa:</strong> {m.causa_provavel_ia || "—"}</p>
                        <p><strong>Como agir:</strong> {m.causa_como_agir || "—"}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                        <div className="mb-1 flex items-center justify-between">
                          <p className="font-bold text-[#1B4965]">Análise de Causa (Própria)</p>
                          <button
                            type="button"
                            onClick={() => {
                              setEditCausaMetaId(m.id);
                              setCausaTexto(m.analise_causa_propria || "");
                            }}
                            className="font-semibold text-[#2A6F97] hover:underline"
                          >
                            {m.analise_causa_propria ? "Editar" : "Inserir Análise"}
                          </button>
                        </div>
                        {editCausaMetaId === m.id ? (
                          <div className="space-y-2">
                            <textarea
                              rows={3}
                              value={causaTexto}
                              onChange={(e) => setCausaTexto(e.target.value)}
                              className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => salvarAnalisePropria(m.id)}
                              className="rounded-lg bg-[#1B4965] px-3 py-1 text-xs font-semibold text-white"
                            >
                              Salvar Análise
                            </button>
                          </div>
                        ) : (
                          <p className="text-slate-600">
                            {m.analise_causa_propria || "Nenhuma análise clínica própria registrada ainda."}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* ACORDEÃO DAS 5 SEÇÕES DO PEI (COM 4 CHECKBOXES + REESCREVER IA + APROVAR) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-[#1B4965]">
              Revisão de Plano Educacional Individual (PEI) — Curadoria & Despacho
            </h2>

            <div className="space-y-2.5">
              {secoes.map((secOrig) => {
                const s = secState[secOrig.id] || secOrig;
                const aberta = secaoAberta === s.id;
                const aprovada = s.status_revisao === "aprovado";

                return (
                  <div key={s.id} className="overflow-hidden rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSecaoAberta(aberta ? "" : s.id)}
                      className="flex w-full items-center justify-between bg-slate-50 px-4 py-3 text-left hover:bg-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        {aberta ? (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-500" />
                        )}
                        <span className="text-sm font-bold text-slate-900">
                          {s.ordem}. {s.titulo}
                        </span>
                        <span className="text-xs text-slate-500">[{s.subtitulo}]</span>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          aprovada
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {aprovada ? "✓ Aprovado" : "Pendente"}
                      </span>
                    </button>

                    {aberta && (
                      <div className="space-y-4 bg-white p-4 text-xs">
                        {/* 4 Checkboxes de Visibilidade (Escola | Família | Terapeutas | Aluno) */}
                        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-3">
                          <span className="font-bold text-[#1B4965]">Visível para:</span>
                          {[
                            { field: "visivel_escola", label: "Escola" },
                            { field: "visivel_familia", label: "Família" },
                            { field: "visivel_terapeutas", label: "Terapeutas" },
                            { field: "visivel_aluno", label: "Aluno" },
                          ].map((chk) => (
                            <label key={chk.field} className="flex cursor-pointer items-center gap-1.5 font-medium">
                              <input
                                type="checkbox"
                                checked={Boolean(s[chk.field])}
                                onChange={(e) =>
                                  setSecState((prev) => ({
                                    ...prev,
                                    [s.id]: { ...prev[s.id], [chk.field]: e.target.checked },
                                  }))
                                }
                                className="h-4 w-4 rounded accent-[#1B4965]"
                              />
                              {chk.label}
                            </label>
                          ))}
                        </div>

                        {/* Rascunho IA + Botão Reescrever */}
                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-bold text-slate-700">Rascunho / Síntese da Seção</span>
                            <button
                              type="button"
                              disabled={salvando}
                              onClick={() => reescreverSecaoComIa(s.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Reescrever com IA
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            value={s.rascunho_ia || ""}
                            onChange={(e) =>
                              setSecState((prev) => ({
                                ...prev,
                                [s.id]: { ...prev[s.id], rascunho_ia: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed"
                          />
                        </div>

                        {/* Barreiras Mapeadas (chips clicáveis) */}
                        <div>
                          <p className="mb-1.5 font-bold text-slate-700">Barreiras Mapeadas</p>
                          <div className="flex flex-wrap gap-1.5">
                            {(s.barreiras_mapeadas || []).map((b: string) => (
                              <button
                                key={b}
                                type="button"
                                onClick={() =>
                                  setSecState((prev) => ({
                                    ...prev,
                                    [s.id]: {
                                      ...prev[s.id],
                                      barreiras_mapeadas: prev[s.id].barreiras_mapeadas.filter((x: string) => x !== b),
                                    },
                                  }))
                                }
                                className="rounded-full bg-rose-50 px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-100"
                              >
                                {b} ×
                              </button>
                            ))}
                            <div className="flex items-center gap-1">
                              <input
                                value={s.novaBarreira || ""}
                                onChange={(e) =>
                                  setSecState((prev) => ({
                                    ...prev,
                                    [s.id]: { ...prev[s.id], novaBarreira: e.target.value },
                                  }))
                                }
                                placeholder="+ Nova barreira"
                                className="w-36 rounded-full border border-slate-200 px-2.5 py-1 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!s.novaBarreira?.trim()) return;
                                  setSecState((prev) => ({
                                    ...prev,
                                    [s.id]: {
                                      ...prev[s.id],
                                      barreiras_mapeadas: [...(prev[s.id].barreiras_mapeadas || []), s.novaBarreira.trim()],
                                      novaBarreira: "",
                                    },
                                  }));
                                }}
                                className="rounded-full bg-slate-200 p-1 hover:bg-slate-300"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Estratégias DUA */}
                        <div>
                          <p className="mb-1.5 font-bold text-slate-700">Adaptações Estratégicas (DUA)</p>
                          <ul className="space-y-1.5">
                            {(s.estrategias_dua || []).map((est: string, idx: number) => (
                              <li
                                key={idx}
                                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5"
                              >
                                <span>• {est}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSecState((prev) => ({
                                      ...prev,
                                      [s.id]: {
                                        ...prev[s.id],
                                        estrategias_dua: prev[s.id].estrategias_dua.filter((_: string, i: number) => i !== idx),
                                      },
                                    }))
                                  }
                                  className="text-rose-500 hover:underline"
                                >
                                  remover
                                </button>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-2 flex gap-2">
                            <input
                              value={s.novaEstrategia || ""}
                              onChange={(e) =>
                                setSecState((prev) => ({
                                  ...prev,
                                  [s.id]: { ...prev[s.id], novaEstrategia: e.target.value },
                                }))
                              }
                              placeholder="Adicionar nova estratégia DUA..."
                              className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!s.novaEstrategia?.trim()) return;
                                setSecState((prev) => ({
                                  ...prev,
                                  [s.id]: {
                                    ...prev[s.id],
                                    estrategias_dua: [...(prev[s.id].estrategias_dua || []), s.novaEstrategia.trim()],
                                    novaEstrategia: "",
                                  },
                                }));
                              }}
                              className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-white"
                            >
                              + Adicionar
                            </button>
                          </div>
                        </div>

                        {/* Recursos / Tecnologia Assistiva */}
                        <div>
                          <p className="mb-1.5 font-bold text-slate-700">Recursos e Tecnologia Assistiva</p>
                          <div className="flex flex-wrap gap-1.5">
                            {(s.recursos_ta || []).map((r: string) => (
                              <span key={r} className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-[#1B4965]">
                                {r}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Rodapé da seção */}
                        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => salvarSecao(s.id, false)}
                            className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Salvar Rascunho
                          </button>
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => salvarSecao(s.id, true)}
                            className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
                          >
                            ✓ Marcar Seção como Aprovada
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
