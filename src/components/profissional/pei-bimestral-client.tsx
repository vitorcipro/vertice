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
  Info,
  FileSearch,
  Home,
  GraduationCap,
  Stethoscope,
  Trash2,
  Ticket,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeMarkdown } from "@/components/vertice-markdown";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PeiProps {
  aluno: any;
  plano: any;
  radarNotas: any[];
  secoes: any[];
  metas: any[];
  metricasAmbiente: any[];
  especialistas: any[];
  rotinasFamiliares?: any[];
  evidenciasSemana?: any[];
  usuarioAtualId: string;
}

const SUGESTOES_ROTINA = [
  { titulo: "Escovar os dentes com timer visual (2 min)", periodo: "noite", horario: "20h30" },
  { titulo: "Arrumar a cama ao acordar", periodo: "manha", horario: "07h10" },
  { titulo: "Guardar a louça do lanche na pia", periodo: "tarde", horario: "16h30" },
  { titulo: "Organizar a mochila para o dia seguinte", periodo: "noite", horario: "19h30" },
  { titulo: "Pausa sensorial silenciosa ao chegar da escola", periodo: "tarde", horario: "13h30" },
];

const ESPECIALIDADES_APOIO = [
  "Fonoaudiologia",
  "Terapia Ocupacional (Integração Sensorial)",
  "Neuropediatria",
  "Psicopedagogia",
  "Psicologia Infantil / TCC",
  "Atendimento Educacional Especializado (AEE)",
];

function formatarOrigemRelato(label?: string): string {
  if (!label) return "";
  return label.replace(/Relato\s*#\s*(\d+)/gi, "R-$1").replace(/Meta\s*#\s*(\d+)/gi, "M-$1");
}

function InfoTooltip({ formula, periodo, tendencia }: { formula: string; periodo: string; tendencia: string }) {
  return (
    <span className="group/tip relative inline-flex cursor-help items-center">
      <Info className="h-3.5 w-3.5 text-slate-400 hover:text-[#1B4965]" />
      <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-40 mb-2 w-64 -translate-x-1/2 rounded-xl bg-[#152033] p-2.5 text-[10px] font-normal leading-relaxed text-white opacity-0 shadow-xl transition group-hover/tip:visible group-hover/tip:opacity-100">
        <span className="block font-extrabold text-[#EAF2FB]">Fórmula de cálculo:</span>
        <span className="block text-white/90">{formula}</span>
        <span className="mt-1 block text-[#A99BE8]">Período analisado: {periodo}</span>
        <span className="block font-bold text-[#6BC65F]">Tendência: {tendencia}</span>
      </span>
    </span>
  );
}

export function PeiBimestralClient({
  aluno,
  plano,
  radarNotas,
  secoes,
  metas,
  metricasAmbiente,
  especialistas,
  rotinasFamiliares = [],
  evidenciasSemana = [],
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

  // Estudo de Caso gerado pela IA (síntese, hipóteses de causa e sugestões)
  const [estudoCaso, setEstudoCaso] = useState<{
    sintese: string;
    hipoteses: string;
    sugestoes: string;
    atualizado_em?: string;
  } | null>(() => plano?.estudo_caso_ia || null);
  const [gerandoEstudo, setGerandoEstudo] = useState(false);
  const totalRelatosEstudo = (evidenciasSemana || []).length;
  const poucosRelatosEstudo = totalRelatosEstudo < 5;

  // Rotinas Familiares Opcionais (≠ Metas M- do PEI!)
  const [rotinas, setRotinas] = useState<any[]>(rotinasFamiliares);
  const [novaRotina, setNovaRotina] = useState({
    titulo: "",
    periodo_dia: "manha",
    horario_sugerido: "",
    dica_apoio: "",
  });
  const [salvandoRotina, setSalvandoRotina] = useState(false);

  // Edição da Análise de Causa Própria
  const [editCausaMetaId, setEditCausaMetaId] = useState<string | null>(null);
  const [causaTexto, setCausaTexto] = useState("");

  // Consolidação de Ciclo / Revisão de Evolução pela Profissional Responsável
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
        dua_execucao_json: s.dua_execucao_json || {
          apresentacao: "Enunciados curtos, destaque visual em palavras-chave e apoio de imagens/checklists.",
          resposta: "Permitir resposta oral, apontamento visual ou etapas fracionadas sem penalizar cópia longa.",
          tempo: "Blocos de 10–15 minutos com pausas curtas combinadas e tempo estendido em avaliações.",
          ambiente: "Assento próximo à referência pedagógica, longe de corredores movimentados e sinal discreto de pausa.",
        },
        suporte_profissionais_json: Array.isArray(s.suporte_profissionais_json)
          ? s.suporte_profissionais_json
          : [],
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

  // Contagem real de evidências recebidas recentemente (Pais, Escola e Aluno)
  const evidPais = evidenciasSemana.filter((e) =>
    ["casa", "familia", "família", "pai"].includes((e.origem || "").toLowerCase())
  );
  const evidEscola = evidenciasSemana.filter((e) =>
    ["escola", "professor"].includes((e.origem || "").toLowerCase())
  );
  const evidAluno = evidenciasSemana.filter((e) => (e.origem || "").toLowerCase() === "aluno");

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
          role: "profissional",
          message: iaMsg.trim(),
          userName: "Profissional Responsável",
        }),
      });
      const data = await res.json();
      setIaResp(data.reply || data.error);
      setIaMsg("");
    } finally {
      setIaLoading(false);
    }
  }

  async function gerarEstudoDeCasoIa() {
    if (gerandoEstudo) return;
    setGerandoEstudo(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: aluno.id,
          role: "profissional",
          message:
            `Gere um Estudo de Caso preliminar para o PEI bimestral de ${aluno.nome} separado EXATAMENTE em 3 blocos iniciados por:\n` +
            `REGRAS CLÍNICAS OBRIGATÓRIAS: Escreva TUDO como hipótese exploratória (use "pode sugerir", "vale investigar se", "hipótese inicial"). NUNCA afirme conclusões fechadas nem atribua termos clínicos definitivos (como afirmar "masking" ou "after-school restraint collapse" como fatos comprovados). Há atualmente ${totalRelatosEstudo} relato(s) registrado(s) na base.${poucosRelatosEstudo ? " Como há menos de 5 relatos, inicie a SINTESE avisando explicitamente que os dados ainda são insuficientes para conclusões clínicas e todas as hipóteses abaixo são iniciais." : ""}\n` +
            `SINTESE: (2 a 3 linhas objetivas sobre o que foi observado até agora, sem conclusões fechadas)\n` +
            `HIPOTESES: (2 a 3 hipóteses iniciais a investigar junto à família e à escola — nunca afirmações definitivas)\n` +
            `SUGESTOES: (3 ações práticas coordenadas e seguras para escola, família e equipe de apoio)`,
        }),
      });
      const data = await res.json();
      const raw = String(data.reply || "");
      const mSint = raw.match(/S[ÍI]NTESE\s*:([\s\S]*?)(?=HIP[ÓO]TESES\s*:|$)/i);
      const mHip = raw.match(/HIP[ÓO]TESES\s*:([\s\S]*?)(?=SUGEST[ÕO]ES\s*:|$)/i);
      const mSug = raw.match(/SUGEST[ÕO]ES\s*:([\s\S]*)$/i);

      const novoEstudo = {
        sintese: (mSint?.[1] || raw).trim(),
        hipoteses: (mHip?.[1] || "Revisar fatores sensoriais, fadiga em tarefas longas e transições casa-escola.").trim(),
        sugestoes: (mSug?.[1] || "Manter blocos curtos DUA, alinhar pausas programadas e consolidar evidências a cada 2 semanas.").trim(),
        atualizado_em: new Date().toISOString(),
      };

      setEstudoCaso(novoEstudo);
      if (plano?.id) {
        const supabase = createVerticeBrowserClient();
        await supabase
          .from("planos_aprendizado")
          .update({ estudo_caso_ia: novoEstudo })
          .eq("id", plano.id);
      }
      notify("Estudo de Caso IA atualizado e salvo no PEI!");
    } catch {
      notify("Não foi possível gerar o Estudo de Caso agora.");
    } finally {
      setGerandoEstudo(false);
    }
  }

  async function handleAdicionarRotinaFamiliar(preset?: { titulo: string; periodo: string; horario: string }) {
    const titulo = (preset?.titulo || novaRotina.titulo).trim();
    if (!titulo) return;
    setSalvandoRotina(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data: inserted, error } = await supabase
        .from("rotinas_familiares")
        .insert({
          aluno_id: aluno.id,
          plano_id: plano?.id || null,
          titulo,
          periodo_dia: preset?.periodo || novaRotina.periodo_dia,
          horario_sugerido: (preset?.horario || novaRotina.horario_sugerido).trim() || null,
          dica_apoio: novaRotina.dica_apoio.trim() || "Rotina opcional: adapte horários ou desative conforme o ritmo da casa.",
          sugerida_por: usuarioAtualId || null,
          ativa: true,
        })
        .select("*")
        .single();

      if (!error && inserted) {
        setRotinas((prev) => [inserted, ...prev]);
        if (!preset) {
          setNovaRotina({ titulo: "", periodo_dia: "manha", horario_sugerido: "", dica_apoio: "" });
        }
        notify("Rotina opcional sugerida para a família!");
      }
    } finally {
      setSalvandoRotina(false);
    }
  }

  async function handleRemoverRotina(rotinaId: string) {
    setRotinas((prev) => prev.filter((r) => r.id !== rotinaId));
    const supabase = createVerticeBrowserClient();
    await supabase.from("rotinas_familiares").delete().eq("id", rotinaId);
    notify("Rotina removida.");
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
        dua_execucao_json: s.dua_execucao_json || null,
        suporte_profissionais_json: s.suporte_profissionais_json || null,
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
          role: "profissional",
          message: `Reescreva de forma objetiva, clara e prática (em no máximo 4 linhas) a seção "${s.titulo}" do PEI de ${aluno.nome}, considerando suas barreiras atuais e estratégias DUA.`,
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

  async function consolidarEvolucaoMeta(e: React.FormEvent, meta: any) {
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
      alert("Erro ao consolidar ciclo: " + error.message);
    } else {
      setSimSemanaMetaId(null);
      notify(`Evolução da meta M-${meta.codigo_numero} consolidada! Progresso recalculado automaticamente.`);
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
                Ciclo Bimestral (8–12 semanas):{" "}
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
                ? "cursor-pointer bg-emerald-700 hover:bg-emerald-800"
                : "cursor-not-allowed bg-slate-400"
            }`}
          >
            {!podeAprovarPlano && <Lock className="h-3.5 w-3.5" />}
            Aprovar Plano ({aprovadasCount}/{totalSecoes})
          </button>
        </div>
      </header>

      {/* FLEXBOX PRINCIPAL EM 2 COLUNAS */}
      <div className="flex flex-col gap-6 xl:flex-row">
        {/* COLUNA ESQUERDA (320px no desktop) */}
        <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-80">
          {/* Painel da Escola */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-[#1B4965]">Painel da Escola</h2>
                <InfoTooltip
                  formula="Variação percentual comparando evidências escolares (R- e BNCC) do ciclo atual vs. linha de base."
                  periodo="Últimos 14 dias (bimestre vigente)"
                  tendencia="+8% nos últimos 14 dias"
                />
              </div>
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
            <div className="mb-3 flex items-center gap-1.5">
              <h2 className="text-sm font-bold text-[#1B4965]">Painel de Casa</h2>
              <InfoTooltip
                formula="Consistência percebida nos relatos familiares (R-) e autonomia no ambiente doméstico."
                periodo="Últimos 14 dias"
                tendencia="Evolução gradual contínua"
              />
            </div>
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

          {/* Evidências Recentes da Semana (Resumo dos insumos de Pais, Escola e Aluno) */}
          <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-xs">
            <h2 className="text-sm font-bold text-[#1B4965]">Evidências Recebidas (Insumos)</h2>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Pais, escola e aluno enviam os relatos R-; você consolida o avanço das metas M-.
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[11px]">
              <div className="rounded-xl bg-white p-2 shadow-2xs">
                <p className="text-base font-extrabold text-[#1B4965]">{evidPais.length}</p>
                <p className="text-[10px] font-semibold text-slate-500">Família</p>
              </div>
              <div className="rounded-xl bg-white p-2 shadow-2xs">
                <p className="text-base font-extrabold text-[#1B4965]">{evidEscola.length}</p>
                <p className="text-[10px] font-semibold text-slate-500">Escola</p>
              </div>
              <div className="rounded-xl bg-white p-2 shadow-2xs">
                <p className="text-base font-extrabold text-[#1B4965]">{evidAluno.length}</p>
                <p className="text-[10px] font-semibold text-slate-500">Aluno</p>
              </div>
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

        {/* COLUNA PRINCIPAL DIREITA */}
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

          {/* CAIXA DE ESTUDO DE CASO GERADO PELA IA (SÍNTESE + HIPÓTESES + SUGESTÕES) */}
          <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-indigo-600" />
                <div>
                  <h2 className="text-sm font-bold text-[#1B4965]">
                    Estudo de Caso (IA) — Síntese, Hipóteses de Causa e Sugestões
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Consolida relatos R-, divergências e evolução das metas M- para apoiar sua curadoria do PEI.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={gerandoEstudo}
                onClick={gerarEstudoDeCasoIa}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {gerandoEstudo
                  ? "Gerando Estudo..."
                  : estudoCaso
                  ? "Atualizar Estudo de Caso"
                  : "Gerar Estudo de Caso com IA"}
              </button>
            </div>

            {poucosRelatosEstudo && (
              <div
                role="note"
                className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p>
                  <strong>Aviso de poucos dados ({totalRelatosEstudo} relato{totalRelatosEstudo === 1 ? "" : "s"} registrado{totalRelatosEstudo === 1 ? "" : "s"}):</strong>{" "}
                  com menos de 5 relatos na base, o Estudo de Caso traz apenas{" "}
                  <strong>hipóteses preliminares</strong> para investigação clínica e não substitui
                  a coleta de novos registros de casa e da escola.
                </p>
              </div>
            )}

            {estudoCaso ? (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="mb-1.5 font-extrabold uppercase tracking-wide text-[#1B4965]">
                    1. Síntese Funcional
                  </p>
                  <VerticeMarkdown content={estudoCaso.sintese} />
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5">
                  <p className="mb-1.5 font-extrabold uppercase tracking-wide text-amber-900">
                    2. Hipóteses de Causa
                  </p>
                  <VerticeMarkdown content={estudoCaso.hipoteses} />
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                  <p className="mb-1.5 font-extrabold uppercase tracking-wide text-emerald-900">
                    3. Sugestões Práticas
                  </p>
                  <VerticeMarkdown content={estudoCaso.sugestoes} />
                </div>
              </div>
            ) : (
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                Clique em <strong>Gerar Estudo de Caso com IA</strong> para cruzar automaticamente os relatos R-, metas M- e pareceres de {aluno.nome}.
              </p>
            )}
          </section>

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
                placeholder="Pergunte sobre metas M-, análise de causa ou adaptações DUA..."
                className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#1B4965]"
              />
              <button
                type="submit"
                disabled={iaLoading}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B4965] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {iaLoading ? "Analisando..." : "Enviar"}
              </button>
            </form>
            {iaResp && (
              <div className="mt-3 max-h-60 overflow-y-auto rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                <VerticeMarkdown content={iaResp} />
              </div>
            )}
          </section>

          {/* BLOCO DE METAS BIMESTRAIS (M-) E CONSOLIDAÇÃO DE CICLO */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1B4965]">
                  Metas Bimestrais do PEI (M-) &amp; Análise de Causa ({metas.length} ativas)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Metas de 8–12 semanas medidas exclusivamente pela Profissional Responsável a partir das evidências R-.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#1B4965]">
                  Geral: {Math.round(Number(plano?.progresso_geral ?? aluno.progresso_metas_atual ?? 0))}%
                </span>
                <InfoTooltip
                  formula="Média ponderada do avanço (%) das metas M- ativas, combinando frequência semanal (50%) e ganho de autonomia (50%)."
                  periodo="Ciclo bimestral (últimas 8 semanas, maior peso nas mais recentes)"
                  tendencia="+8% nos últimos 14 dias"
                />
              </div>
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
                      <span className="mr-2 inline-block rounded-md bg-[#1B4965] px-2 py-0.5 text-[11px] font-extrabold text-white">
                        M-{m.codigo_numero}
                      </span>
                      <span className="font-bold text-slate-900">{m.habilidade}</span>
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
                        className="cursor-pointer rounded-lg border border-[#1B4965]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1B4965] hover:bg-[#EAF2FB]"
                      >
                        Consolidar Evolução / Revisar Ciclo
                      </button>
                    </div>
                  </div>

                  {/* Linha de base -> Meta esperada (critério observável) */}
                  {(m.linha_de_base || m.meta_esperada) && (
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-600">
                      {m.linha_de_base && (
                        <span>
                          <strong>Linha de base:</strong> {m.linha_de_base}
                        </span>
                      )}
                      {m.meta_esperada && (
                        <span>
                          <strong>Alvo (8–12 sem):</strong> {m.meta_esperada}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Origem Explicada com prefixo R- */}
                  {Array.isArray(m.origens_json) && m.origens_json.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-slate-500">Evidências de origem:</span>
                      {m.origens_json.map((o: any, idx: number) => (
                        <span
                          key={idx}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-slate-600"
                        >
                          {typeof o === "string"
                            ? formatarOrigemRelato(o)
                            : `${formatarOrigemRelato(o.label)} ${o.de ? `(${o.de})` : o.data ? `(${o.data})` : ""}`}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Painel de Consolidação de Ciclo (mostra insumos que chegaram + ajuste de progresso) */}
                  {simSemanaMetaId === m.id && (
                    <div className="mt-3 space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 text-xs">
                      <div className="rounded-lg bg-white/90 p-2.5 text-[11px] text-slate-700">
                        <p className="font-bold text-[#1B4965]">
                          Resumo das evidências recebidas nesta quinzena (Família: {evidPais.length} • Escola: {evidEscola.length} • Aluno: {evidAluno.length})
                        </p>
                        {evidenciasSemana.slice(0, 2).map((ev) => (
                          <p key={ev.id} className="mt-1 truncate text-slate-600">
                            <strong>R-{ev.numero_relato} ({ev.autor_nome}):</strong> {ev.descricao}
                          </p>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => consolidarEvolucaoMeta(e, m)}
                        className="grid grid-cols-2 gap-2 sm:grid-cols-6"
                      >
                        <div>
                          <label className="block text-[10px] font-bold">Semana do Ciclo (1–8)</label>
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
                          <label className="block text-[10px] font-bold">Situação</label>
                          <select
                            value={semForm.status_semana}
                            onChange={(e) => setSemForm({ ...semForm, status_semana: e.target.value })}
                            className="w-full rounded border bg-white px-2 py-1"
                          >
                            <option value="normal">Normal</option>
                            <option value="justificada">Justificada (Falta/Saúde)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold">Evid. Casa</label>
                          <input
                            type="number"
                            min={0}
                            value={semForm.sessoes_casa}
                            onChange={(e) => setSemForm({ ...semForm, sessoes_casa: Number(e.target.value) })}
                            className="w-full rounded border bg-white px-2 py-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold">Evid. Escola</label>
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
                            className="w-full cursor-pointer rounded-lg bg-[#1B4965] py-1.5 font-semibold text-white"
                          >
                            Consolidar
                          </button>
                        </div>
                      </form>
                    </div>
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
                            className="cursor-pointer font-semibold text-[#2A6F97] hover:underline"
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
                              className="cursor-pointer rounded-lg bg-[#1B4965] px-3 py-1 text-xs font-semibold text-white"
                            >
                              Salvar Análise
                            </button>
                          </div>
                        ) : (
                          <p className="text-slate-600">
                            {m.analise_causa_propria || "Nenhuma análise própria registrada ainda."}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* ACORDEÃO DAS 5 SEÇÕES DO PEI (DUA ESCOLA + ROTINAS FAMÍLIA + SUPORTE MULTIDISCIPLINAR) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-[#1B4965]">
              Revisão do Plano Educacional Individual (PEI) — Curadoria &amp; Despacho
            </h2>

            <div className="space-y-2.5">
              {secoes.map((secOrig) => {
                const s = secState[secOrig.id] || secOrig;
                const aberta = secaoAberta === s.id;
                const aprovada = s.status_revisao === "aprovado";
                const tituloLow = `${s.secao_chave || ""} ${s.titulo || ""}`.toLowerCase();
                const isSecaoEscola = s.ordem === 2 || tituloLow.includes("escol");
                const isSecaoFamilia = s.ordem === 3 || tituloLow.includes("famil") || tituloLow.includes("casa");
                const isSecaoSuporte = s.ordem === 5 || tituloLow.includes("suport") || tituloLow.includes("rede");

                return (
                  <div key={s.id} className="overflow-hidden rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSecaoAberta(aberta ? "" : s.id)}
                      className="flex w-full cursor-pointer items-center justify-between bg-slate-50 px-4 py-3 text-left hover:bg-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        {aberta ? (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-500" />
                        )}
                        <span className="text-sm font-bold text-slate-900">
                          {s.ordem}. {isSecaoSuporte ? "Necessidade de Suporte & Equipe de Apoio" : s.titulo}
                        </span>
                        <span className="text-xs text-slate-500">
                          [{isSecaoSuporte ? "Indicação e convite de especialistas" : s.subtitulo}]
                        </span>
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
                        {/* 4 Checkboxes de Visibilidade */}
                        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-3">
                          <span className="font-bold text-[#1B4965]">Visível para:</span>
                          {[
                            { field: "visivel_escola", label: "Escola" },
                            { field: "visivel_familia", label: "Família" },
                            { field: "visivel_terapeutas", label: "Equipe de Apoio" },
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
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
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

                        {/* ============================================================
                            BLOCO EXCLUSIVO SEÇÃO ESCOLAR: EXECUÇÃO CURRICULAR DUA (4 PILARES)
                           ============================================================ */}
                        {isSecaoEscola && (
                          <div className="rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB]/45 p-4 space-y-3">
                            <div className="flex items-center gap-2">
                              <GraduationCap className="h-4 w-4 text-[#1F3F7A]" />
                              <p className="font-extrabold text-[#1F3F7A]">
                                Execução Curricular — Adaptação DUA (4 Pilares)
                              </p>
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                              {[
                                { k: "apresentacao", label: "1. Apresentação (como o conteúdo chega)" },
                                { k: "resposta", label: "2. Resposta (como o aluno demonstra o que sabe)" },
                                { k: "tempo", label: "3. Tempo (blocos, pausas e prazos)" },
                                { k: "ambiente", label: "4. Ambiente (assento, som, luz e sinal de pausa)" },
                              ].map((pilar) => (
                                <div key={pilar.k} className="rounded-xl bg-white p-2.5 border border-[#5A94D4]/20">
                                  <label className="mb-1 block text-[11px] font-bold text-[#1F3F7A]">
                                    {pilar.label}
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={s.dua_execucao_json?.[pilar.k] || ""}
                                    onChange={(e) =>
                                      setSecState((prev) => ({
                                        ...prev,
                                        [s.id]: {
                                          ...prev[s.id],
                                          dua_execucao_json: {
                                            ...(prev[s.id].dua_execucao_json || {}),
                                            [pilar.k]: e.target.value,
                                          },
                                        },
                                      }))
                                    }
                                    className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* ============================================================
                            BLOCO EXCLUSIVO SEÇÃO FAMILIAR: QUADRO OPCIONAL DE ROTINAS FAMILIARES
                           ============================================================ */}
                        {isSecaoFamilia && (
                          <div className="rounded-2xl border border-[#A99BE8]/60 bg-[#EAF2FB]/40 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Home className="h-4 w-4 text-[#1F3F7A]" />
                                <p className="font-extrabold text-[#1F3F7A]">
                                  Quadro Opcional de Rotinas Familiares (≠ Metas M- do PEI)
                                </p>
                              </div>
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#5A94D4]">
                                Opcional • Sem culpa para os pais
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Sugira hábitos cotidianos (de higiene básica a autonomia doméstica). A família vê esse quadro no app e pode adaptar horários ou desligar itens livremente, sem afetar o progresso do PEI.
                            </p>

                            {/* Botões de sugestão rápida */}
                            <div className="flex flex-wrap gap-1.5">
                              {SUGESTOES_ROTINA.map((sr) => (
                                <button
                                  key={sr.titulo}
                                  type="button"
                                  disabled={salvandoRotina}
                                  onClick={() => handleAdicionarRotinaFamiliar(sr)}
                                  className="cursor-pointer rounded-full border border-[#5A94D4]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F3F7A] hover:bg-[#1F3F7A] hover:text-white"
                                >
                                  + {sr.titulo}
                                </button>
                              ))}
                            </div>

                            {/* Form para rotina personalizada */}
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                              <input
                                value={novaRotina.titulo}
                                onChange={(e) => setNovaRotina({ ...novaRotina, titulo: e.target.value })}
                                placeholder="Outra rotina opcional (ex.: guardar brinquedos)..."
                                className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                              />
                              <select
                                value={novaRotina.periodo_dia}
                                onChange={(e) => setNovaRotina({ ...novaRotina, periodo_dia: e.target.value })}
                                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                              >
                                <option value="manha">Manhã</option>
                                <option value="tarde">Tarde</option>
                                <option value="noite">Noite</option>
                                <option value="livre">Horário livre</option>
                              </select>
                              <button
                                type="button"
                                disabled={salvandoRotina || !novaRotina.titulo.trim()}
                                onClick={() => handleAdicionarRotinaFamiliar()}
                                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                              >
                                + Sugerir Rotina
                              </button>
                            </div>

                            {/* Lista de rotinas cadastradas */}
                            <div className="space-y-1.5">
                              {rotinas.length === 0 ? (
                                <p className="text-[11px] text-slate-500">
                                  Nenhuma rotina sugerida ainda para esta criança (totalmente opcional).
                                </p>
                              ) : (
                                rotinas.map((r) => (
                                  <div
                                    key={r.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                                  >
                                    <div>
                                      <p className="font-bold text-[#1F3F7A]">
                                        {r.titulo}
                                        {!r.ativa && (
                                          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                            Pausada pela família
                                          </span>
                                        )}
                                      </p>
                                      <p className="text-[10px] text-slate-500">
                                        Período: {r.periodo_dia}
                                        {r.horario_sugerido ? ` • Horário: ${r.horario_sugerido}` : ""}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoverRotina(r.id)}
                                      className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                      title="Remover rotina"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}

                        {/* ============================================================
                            BLOCO EXCLUSIVO SEÇÃO 5: NECESSIDADE DE SUPORTE (EQUIPE DE APOIO)
                           ============================================================ */}
                        {isSecaoSuporte ? (
                          <div className="rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB]/45 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Stethoscope className="h-4 w-4 text-[#1F3F7A]" />
                                <p className="font-extrabold text-[#1F3F7A]">
                                  Indicação de Profissionais de Apoio Multidisciplinar
                                </p>
                              </div>
                              <Link
                                href={`/profissional/convites?aluno=${aluno.id}`}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                              >
                                <Ticket className="h-3.5 w-3.5" />
                                Convidar Profissional de Apoio →
                              </Link>
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Marque as especialidades indicadas para compor a rede de apoio desta criança (os acessórios/adaptações de sala ficam concentrados na Seção 2 — Ambiente Escolar).
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {ESPECIALIDADES_APOIO.map((esp) => {
                                const lista: string[] = Array.isArray(s.suporte_profissionais_json)
                                  ? s.suporte_profissionais_json
                                  : [];
                                const ativo = lista.includes(esp);
                                return (
                                  <button
                                    key={esp}
                                    type="button"
                                    onClick={() =>
                                      setSecState((prev) => {
                                        const atual: string[] = Array.isArray(
                                          prev[s.id].suporte_profissionais_json
                                        )
                                          ? prev[s.id].suporte_profissionais_json
                                          : [];
                                        const prox = atual.includes(esp)
                                          ? atual.filter((x) => x !== esp)
                                          : [...atual, esp];
                                        return {
                                          ...prev,
                                          [s.id]: { ...prev[s.id], suporte_profissionais_json: prox },
                                        };
                                      })
                                    }
                                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition ${
                                      ativo
                                        ? "bg-[#1F3F7A] text-white"
                                        : "border border-[#5A94D4]/35 bg-white text-[#1F3F7A] hover:bg-[#EAF2FB]"
                                    }`}
                                  >
                                    {ativo ? "✓ " : "+ "}
                                    {esp}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <>
                            {/* Barreiras Mapeadas (não repete na aba 5) */}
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
                                    className="cursor-pointer rounded-full bg-rose-50 px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-100"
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
                                    className="cursor-pointer rounded-full bg-slate-200 p-1 hover:bg-slate-300"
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
                                      className="cursor-pointer text-rose-500 hover:underline"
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
                                  className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-white"
                                >
                                  + Adicionar
                                </button>
                              </div>
                            </div>

                            {/* Recursos / Tecnologia Assistiva (concentrado na Seção 2 / demais, não na 5) */}
                            {Array.isArray(s.recursos_ta) && s.recursos_ta.length > 0 && (
                              <div>
                                <p className="mb-1.5 font-bold text-slate-700">Recursos e Tecnologia Assistiva</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {s.recursos_ta.map((r: string) => (
                                    <span key={r} className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-[#1B4965]">
                                      {r}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        {/* Rodapé da seção */}
                        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => salvarSecao(s.id, false)}
                            className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Salvar Rascunho
                          </button>
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => salvarSecao(s.id, true)}
                            className="cursor-pointer rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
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
