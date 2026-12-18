"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Stethoscope,
  GraduationCap,
  FileText,
  CheckCircle2,
  Plus,
  Send,
  ShieldCheck,
  Building2,
  Ticket,
  Sparkles,
  Lock,
  AlertTriangle,
  Stamp,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { RelatorioSubsidiosEscolaModal } from "@/components/profissional/relatorio-subsidios-escola-modal";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PtiEPlanoEscolarProps {
  aluno: any;
  userId: string;
  perfilAtual: any;
  meuPtiInicial: any;
  outrosPtis: any[];
  estudoCasoEscola: any;
  paeeEscola: any;
  peiEscola: any;
  programasEscola: any[];
  metas: any[];
  rotinasFamiliares: any[];
  isPlanoGratuito?: boolean;
}

export function PtiClinicoEPlanoEscolar({
  aluno,
  userId,
  perfilAtual,
  meuPtiInicial,
  outrosPtis,
  estudoCasoEscola,
  paeeEscola,
  peiEscola,
  programasEscola,
  metas,
  rotinasFamiliares,
  isPlanoGratuito: isPlanoGratuitoProp,
}: PtiEPlanoEscolarProps) {
  const router = useRouter();
  const [aba, setAba] = useState<"pti" | "escola">("pti");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [modalSubsidioAberto, setModalSubsidioAberto] = useState(false);

  const isMaster = perfilAtual?.tipo === "master" || perfilAtual?.tipo === "adm";
  const especialidadeAtual =
    String(perfilAtual?.especialidade || "").trim() || "Especialista Clínico";
  const registroAtual = String(
    perfilAtual?.registro_conselho || perfilAtual?.registro_profissional || ""
  );

  // Título sempre fixo conforme a especialidade do profissional (sem opção de edição)
  const tituloTravadoPti = `PTI Clínico — ${especialidadeAtual}`;

  // Manejo em Crise / Sobrecarga: edição exclusiva da Psicologia / Psicoterapia (CRP)
  const podeEditarProtocoloCrise =
    isMaster ||
    /psic[oó]log|psicoterap|neuropsic/i.test(especialidadeAtual) ||
    /(^|[^A-Z])CRP([^A-Z]|$)/i.test(registroAtual);

  // Detecta plano gratuito (prop do servidor + verificação client-side de segurança)
  const ehConvidadoNaCrianca = Boolean(
    !isMaster &&
      aluno?.profissional_responsavel_id &&
      userId &&
      aluno.profissional_responsavel_id !== userId
  );
  const [isPlanoGratuito, setIsPlanoGratuito] = useState<boolean>(
    isPlanoGratuitoProp !== undefined ? isPlanoGratuitoProp : ehConvidadoNaCrianca
  );

  useEffect(() => {
    if (isPlanoGratuitoProp !== undefined || isMaster) return;
    let ativo = true;
    async function checarLicenca() {
      try {
        const supabase = createVerticeBrowserClient();
        const { data } = await supabase.rpc("vertice_meu_status_licenca");
        if (!ativo) return;
        if (!data || data.status === "equipe_gratuita") {
          setIsPlanoGratuito(true);
        } else {
          setIsPlanoGratuito(false);
        }
      } catch {
        // mantém fallback seguro
      }
    }
    checarLicenca();
    return () => {
      ativo = false;
    };
  }, [isPlanoGratuitoProp, isMaster]);

  // Se o profissional não é psicoterapeuta, exibe em modo consulta o protocolo preenchido pela Psicoterapia
  const protocoloDaPsicoterapia =
    outrosPtis.find(
      (op) =>
        /psic[oó]log|psicoterap|neuropsic/i.test(String(op.especialidade || "")) &&
        String(op.protocolo_crise || "").trim()
    )?.protocolo_crise ||
    outrosPtis.find((op) => String(op.protocolo_crise || "").trim())?.protocolo_crise ||
    meuPtiInicial?.protocolo_crise ||
    "";

  // Ciência 360º (não bloqueante) sobre o PEI da escola
  const [cienciasLocais, setCienciasLocais] = useState<any[]>(
    Array.isArray(peiEscola?.ciencias_clinicas) ? peiEscola.ciencias_clinicas : []
  );
  const [comentarioCiencia, setComentarioCiencia] = useState("");
  const [registrandoCiencia, setRegistrandoCiencia] = useState(false);

  const [ptiForm, setPtiForm] = useState({
    frequencia_atendimento: meuPtiInicial?.frequencia_atendimento || "Semanal (50 min)",
    foco_terapeutico: meuPtiInicial?.foco_terapeutico || "",
    objetivos_curto_prazo: meuPtiInicial?.objetivos_curto_prazo || "",
    objetivos_medio_prazo: meuPtiInicial?.objetivos_medio_prazo || "",
    estrategias_clinicas: meuPtiInicial?.estrategias_clinicas || "",
    protocolo_crise: podeEditarProtocoloCrise
      ? meuPtiInicial?.protocolo_crise || ""
      : protocoloDaPsicoterapia,
    orientacoes_familia: meuPtiInicial?.orientacoes_familia || "",
    subsidios_para_escola: meuPtiInicial?.subsidios_para_escola || "",
    status: meuPtiInicial?.status || "ativo",
  });

  const [novaMetaHab, setNovaMetaHab] = useState("");
  const [novaMetaAtiv, setNovaMetaAtiv] = useState("");
  const [novaMetaAmb, setNovaMetaAmb] = useState("Clínica e Casa");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleSalvarMeuPti(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("planos_terapeuticos_clinicos").upsert(
        {
          aluno_id: aluno.id,
          profissional_id: userId,
          profissional_nome: perfilAtual?.nome_completo || "Especialista Clínico",
          especialidade: especialidadeAtual,
          titulo: tituloTravadoPti,
          frequencia_atendimento: ptiForm.frequencia_atendimento,
          foco_terapeutico: ptiForm.foco_terapeutico,
          objetivos_curto_prazo: ptiForm.objetivos_curto_prazo,
          objetivos_medio_prazo: ptiForm.objetivos_medio_prazo,
          estrategias_clinicas: ptiForm.estrategias_clinicas,
          protocolo_crise: podeEditarProtocoloCrise
            ? ptiForm.protocolo_crise
            : meuPtiInicial?.protocolo_crise || "",
          orientacoes_familia: ptiForm.orientacoes_familia,
          subsidios_para_escola: ptiForm.subsidios_para_escola,
          status: ptiForm.status,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: "aluno_id,profissional_id" }
      );

      if (error) {
        alert("Erro ao salvar PTI Clínico: " + error.message);
      } else {
        notify(`${tituloTravadoPti} salvo com sucesso!`);
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function handleRegistrarCienciaPei(e: React.FormEvent) {
    e.preventDefault();
    if (!peiEscola?.id) return;
    setRegistrandoCiencia(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_registrar_ciencia_clinica_pei", {
        p_plano_id: peiEscola.id,
        p_comentario: comentarioCiencia.trim(),
      });
      if (error || !data?.ok) {
        alert(error?.message || data?.error || "Não foi possível registrar a ciência clínica.");
        return;
      }
      if (Array.isArray(data.ciencias_clinicas)) {
        setCienciasLocais(data.ciencias_clinicas);
      }
      setComentarioCiencia("");
      notify("Ciência & Alinhamento Clínico registrados no PEI da Escola (Ciclo 360º)!");
      router.refresh();
    } finally {
      setRegistrandoCiencia(false);
    }
  }

  async function handleAdicionarMetaClinica(e: React.FormEvent) {
    e.preventDefault();
    if (!novaMetaHab.trim() || !novaMetaAtiv.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("metas_plano").insert({
        aluno_id: aluno.id,
        habilidade: novaMetaHab.trim(),
        atividade_nome: novaMetaAtiv.trim(),
        ambiente: novaMetaAmb,
        progresso_percentual: 0,
        ativa: true,
      });
      if (error) alert(error.message);
      else {
        setNovaMetaHab("");
        setNovaMetaAtiv("");
        notify("Meta pertinente à sua área adicionada!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  const minhaCienciaAtual = cienciasLocais.find((c) => c.usuario_id === userId);
  const podeConvidarEscola = !isPlanoGratuito && !ehConvidadoNaCrianca;

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 p-4 sm:p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href={`/profissional/criancas/${aluno.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
          >
            <ArrowLeft className="h-4 w-4" />
            Prontuário
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-[#1F3F7A]">
              {tituloTravadoPti} &amp; Plano Escolar — {aluno.nome}
            </h1>
            <p className="text-xs text-slate-500">
              A Clínica conduz o <strong>PTI Terapêutico</strong> da sua especialidade e envia subsídios; a Escola elabora o <strong>Estudo de Caso, PAEE e PEI</strong> (Parecer CNE/CP nº 50 &amp; Decreto 12.773/2025).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalSubsidioAberto(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
          >
            <FileText className="h-3.5 w-3.5 text-[#E9A80B]" />
            Relatório PDF Subsídios p/ Escola
          </button>

          {podeConvidarEscola && (
            <Link
              href="/profissional/administracao?aba=convites"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB] px-3.5 py-2 text-xs font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
            >
              <Ticket className="h-3.5 w-3.5" />
              Convidar Escola
            </Link>
          )}
        </div>
      </div>

      {isPlanoGratuito && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB]/70 px-4 py-3 text-xs text-[#1F3F7A]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5A94D4]" />
          <p className="leading-relaxed">
            <strong>Modo Colaboração (Plano Gratuito):</strong> você pode registrar seu <strong>{tituloTravadoPti}</strong>, metas pertinentes à sua área ({especialidadeAtual}), pareceres, atas e relatos. Convites a terceiros e edição de planos de outros profissionais não estão disponíveis no acesso gratuito.
          </p>
        </div>
      )}

      {/* Abas estilo Navegador */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-300">
        <button
          type="button"
          onClick={() => setAba("pti")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2.5 text-xs font-extrabold transition ${
            aba === "pti"
              ? "border-slate-300 bg-white text-[#1F3F7A] shadow-2xs"
              : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
          }`}
        >
          <Stethoscope className="h-4 w-4" />
          1. Meu PTI Clínico ({especialidadeAtual})
        </button>

        <button
          type="button"
          onClick={() => setAba("escola")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2.5 text-xs font-extrabold transition ${
            aba === "escola"
              ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
              : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          2. Plano Pedagógico da Escola (Consulta &amp; Ciência 360º)
        </button>
      </div>

      {/* ABA 1: MEU PTI CLÍNICO */}
      {aba === "pti" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 text-xs">
          <form
            onSubmit={handleSalvarMeuPti}
            className="space-y-4 rounded-2xl border border-[#D1D3CB] bg-white p-5 shadow-2xs lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#1F3F7A]">
                  {tituloTravadoPti}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Planejamento de {perfilAtual?.nome_completo || "Especialista"} ({especialidadeAtual}).
                </p>
              </div>
              <select
                value={ptiForm.status}
                onChange={(e) => setPtiForm({ ...ptiForm, status: e.target.value })}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-extrabold text-[#1F3F7A]"
              >
                <option value="ativo">Ativo</option>
                <option value="rascunho">Rascunho</option>
                <option value="pausado">Pausado</option>
                <option value="alta">Alta Terapêutica</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center gap-1 font-bold text-slate-700">
                  <Lock className="h-3 w-3 text-slate-400" />
                  Título do PTI Clínico (fixo pela especialidade)
                </label>
                <input
                  readOnly
                  value={tituloTravadoPti}
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 font-extrabold text-slate-600"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Frequência</label>
                <input
                  value={ptiForm.frequencia_atendimento}
                  onChange={(e) =>
                    setPtiForm({ ...ptiForm, frequencia_atendimento: e.target.value })
                  }
                  placeholder="Ex.: 2x/semana (50 min)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                Demanda Clínica &amp; Foco Terapêutico ({especialidadeAtual})
              </label>
              <textarea
                rows={3}
                value={ptiForm.foco_terapeutico}
                onChange={(e) => setPtiForm({ ...ptiForm, foco_terapeutico: e.target.value })}
                placeholder={`Habilidades e objetivos trabalhados na área de ${especialidadeAtual}...`}
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                  Objetivos Terapêuticos (Curto Prazo)
                </label>
                <textarea
                  rows={3}
                  value={ptiForm.objetivos_curto_prazo}
                  onChange={(e) =>
                    setPtiForm({ ...ptiForm, objetivos_curto_prazo: e.target.value })
                  }
                  placeholder="Metas mensuráveis para as próximas 8 a 12 semanas..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                  Objetivos de Generalização (Médio Prazo)
                </label>
                <textarea
                  rows={3}
                  value={ptiForm.objetivos_medio_prazo}
                  onChange={(e) =>
                    setPtiForm({ ...ptiForm, objetivos_medio_prazo: e.target.value })
                  }
                  placeholder="Transferência das habilidades para casa e convívio social..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                Estratégias Clínicas &amp; Recursos Utilizados
              </label>
              <textarea
                rows={2}
                value={ptiForm.estrategias_clinicas}
                onChange={(e) => setPtiForm({ ...ptiForm, estrategias_clinicas: e.target.value })}
                placeholder="Protocolos, reforçadores, suportes visuais e manejo utilizados em consultório..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            {/* PROTOCOLO DE MANEJO EM CRISE — SOMENTE LEITURA PARA NÃO-PSICOTERAPEUTAS */}
            <div className="rounded-xl border border-amber-300 bg-amber-50/45 p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 font-extrabold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Protocolo de Manejo em Crise / Sobrecarga (Como Agir — vai no PDF p/ Escola)
                </label>
                {!podeEditarProtocoloCrise && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                    <Lock className="h-3 w-3" /> Somente leitura — preenchimento exclusivo da Psicoterapia
                  </span>
                )}
              </div>
              <textarea
                rows={2}
                readOnly={!podeEditarProtocoloCrise}
                value={
                  podeEditarProtocoloCrise
                    ? ptiForm.protocolo_crise
                    : protocoloDaPsicoterapia ||
                      "Aguardando preenchimento pela Psicologia / Psicoterapia responsável."
                }
                onChange={(e) => {
                  if (podeEditarProtocoloCrise) {
                    setPtiForm({ ...ptiForm, protocolo_crise: e.target.value });
                  }
                }}
                placeholder="Passo a passo prático para reduzir estímulos e acolher a criança em momentos de sobrecarga..."
                className={`w-full rounded-xl border border-amber-200 p-2.5 ${
                  podeEditarProtocoloCrise
                    ? "bg-white"
                    : "cursor-not-allowed bg-slate-100/85 text-slate-600"
                }`}
              />
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-emerald-800">
                Orientações Práticas para a Família (Rotina &amp; Autonomia em Casa)
              </label>
              <textarea
                rows={2}
                value={ptiForm.orientacoes_familia}
                onChange={(e) => setPtiForm({ ...ptiForm, orientacoes_familia: e.target.value })}
                placeholder="Combinados leves para os pais aplicarem no cotidiano sem sobrecarga..."
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/25 p-3"
              />
            </div>

            <div className="rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/45 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-extrabold text-[#1F3F7A]">
                  Subsídios Clínicos Recomendados para a Escola (Base para o PDF &amp; Estudo de Caso)
                </label>
                <button
                  type="button"
                  onClick={() => setModalSubsidioAberto(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1F3F7A] px-3 py-1 text-[11px] font-extrabold text-white"
                >
                  <Send className="h-3 w-3" /> Gerar PDF / Enviar p/ Escola
                </button>
              </div>
              <textarea
                rows={3}
                value={ptiForm.subsidios_para_escola}
                onChange={(e) =>
                  setPtiForm({ ...ptiForm, subsidios_para_escola: e.target.value })
                }
                placeholder="Sugestões funcionais e acomodações que ajudam o estudante no ambiente escolar..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={salvando}
                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2.5 font-extrabold text-white hover:opacity-95"
              >
                {salvando ? "Salvando PTI..." : `Salvar ${tituloTravadoPti}`}
              </button>
            </div>
          </form>

          {/* Coluna Lateral */}
          <aside className="space-y-4">
            <section className="rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs space-y-3">
              <h3 className="font-extrabold text-[#1F3F7A]">
                Metas Terapêuticas &amp; Casa ({metas.length})
              </h3>
              <div className="space-y-2">
                {metas.slice(0, 6).map((m) => (
                  <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1F3F7A]">{m.habilidade}</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                        {m.progresso_percentual || 0}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">{m.ambiente}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAdicionarMetaClinica} className="space-y-2 border-t border-slate-100 pt-2.5">
                <p className="font-bold text-[#1F3F7A]">
                  + Nova Meta ({especialidadeAtual})
                </p>
                <input
                  required
                  value={novaMetaHab}
                  onChange={(e) => setNovaMetaHab(e.target.value)}
                  placeholder="Habilidade alvo da sua área..."
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                />
                <input
                  required
                  value={novaMetaAtiv}
                  onChange={(e) => setNovaMetaAtiv(e.target.value)}
                  placeholder="Atividade / Treino sugerido..."
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                />
                <select
                  value={novaMetaAmb}
                  onChange={(e) => setNovaMetaAmb(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                >
                  <option value="Clínica e Casa">Clínica e Casa</option>
                  <option value="Casa (Família)">Casa (Família)</option>
                  <option value="Clínica / Terapia">Clínica / Terapia</option>
                </select>
                <button
                  type="submit"
                  disabled={salvando}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#EAF2FB] py-2 font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar Meta
                </button>
              </form>
            </section>

            {outrosPtis.length > 0 && (
              <section className="rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs space-y-2.5">
                <h3 className="font-extrabold text-[#1F3F7A]">
                  Outros Especialistas da Rede Clínica ({outrosPtis.length})
                </h3>
                {outrosPtis.map((op) => (
                  <div key={op.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="font-extrabold text-[#1F3F7A]">
                      {op.profissional_nome} ({op.especialidade})
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600">
                      {op.foco_terapeutico || op.titulo}
                    </p>
                  </div>
                ))}
              </section>
            )}

            {rotinasFamiliares.length > 0 && (
              <section className="rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs space-y-2">
                <h3 className="font-extrabold text-emerald-800">
                  Rotinas Familiares Ativas ({rotinasFamiliares.length})
                </h3>
                {rotinasFamiliares.slice(0, 4).map((rf) => (
                  <p key={rf.id} className="rounded-lg bg-emerald-50/50 px-2.5 py-1.5 text-[11px] text-slate-700">
                    • {rf.titulo}
                  </p>
                ))}
              </section>
            )}
          </aside>
        </div>
      )}

      {/* ABA 2: PLANO PEDAGÓGICO DA ESCOLA + CIÊNCIA 360º */}
      {aba === "escola" && (
        <div className="space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3A36]" />
              <div>
                <p className="font-extrabold text-[#1B3A36]">
                  Visualização Intersetorial (Modo Consulta — Parecer CNE/CP nº 50 &amp; Decreto 12.773/2025)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  O Estudo de Caso, o PAEE e o PEI são documentos pedagógicos de titularidade da Escola. Consulte aqui para alinhar suas sessões, envie subsídios técnicos ou registre sua <strong>Ciência / Alinhamento Clínico</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModalSubsidioAberto(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              Enviar Subsídio p/ Escola
            </button>
          </div>

          {!estudoCasoEscola && !paeeEscola && !peiEscola ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
              <Building2 className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                A escola de {aluno.nome} ainda não iniciou o PEI no Vértice
              </h3>
              <p className="mx-auto max-w-xl text-slate-600">
                Você pode conduzir normalmente o seu <strong>{tituloTravadoPti}</strong> na aba ao lado e gerar o <strong>Relatório PDF de Subsídios</strong> para a família entregar na escola.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalSubsidioAberto(true)}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
                >
                  Gerar Relatório PDF para a Escola
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2.5">
                  <h3 className="text-sm font-extrabold text-indigo-900">
                    1. Estudo de Caso (Escola)
                  </h3>
                  {estudoCasoEscola ? (
                    <>
                      <p className="text-[11px] text-slate-500">
                        Status: <strong className="uppercase">{estudoCasoEscola.status}</strong>
                      </p>
                      <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-[11px]">
                        <p><strong>Perfil do Estudante:</strong> {estudoCasoEscola.voz_aluno_perfil || "—"}</p>
                        <p><strong>Barreiras na Escola:</strong> {estudoCasoEscola.avaliacao_escola_barreiras || "—"}</p>
                        <p><strong>Potencialidades:</strong> {estudoCasoEscola.potencialidades_ganchos || "—"}</p>
                      </div>
                    </>
                  ) : (
                    <p className="text-slate-400">Estudo de Caso ainda não registrado pela escola.</p>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2.5">
                  <h3 className="text-sm font-extrabold text-emerald-900">
                    2. PAEE (Sala de Recursos / AEE)
                  </h3>
                  {paeeEscola ? (
                    <>
                      <p className="text-[11px] text-slate-500">
                        Frequência: <strong>{paeeEscola.frequencia_srm}</strong>
                      </p>
                      <div className="space-y-2 rounded-xl bg-emerald-50/45 p-3 text-[11px]">
                        <p><strong>Objetivos AEE:</strong> {paeeEscola.objetivos_aee || "—"}</p>
                        <p><strong>Recursos / TA:</strong> {paeeEscola.recursos_acessibilidade_ta || "—"}</p>
                        <p>
                          <strong>Apoio Escolar:</strong>{" "}
                          {paeeEscola.necessita_apoio_escolar ? "Sim (definido no PAEE)" : "Não"}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-slate-400">PAEE ainda não registrado pelo professor do AEE.</p>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2.5">
                  <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                    3. PEI Coletivo ({peiEscola?.periodicidade || "bimestral"})
                  </h3>
                  {peiEscola ? (
                    <div className="space-y-2 rounded-xl bg-[#EAF2FB]/45 p-3 text-[11px]">
                      <p><strong>Curto Prazo:</strong> {peiEscola.objetivos_curto_prazo || "—"}</p>
                      <p><strong>Diretrizes DUA:</strong> {peiEscola.diretrizes_adaptacao_curricular || "—"}</p>
                      <p><strong>Recursos:</strong> {peiEscola.recursos_necessarios || "—"}</p>
                    </div>
                  ) : (
                    <p className="text-slate-400">PEI escolar ainda em construção.</p>
                  )}
                </section>
              </div>

              {/* BLOCO CICLO 360º: CIÊNCIA / ALINHAMENTO CLÍNICO (NÃO BLOQUEANTE) */}
              {peiEscola?.id && (
                <section className="rounded-2xl border border-[#5A94D4]/40 bg-white p-5 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Stamp className="h-4 w-4 text-[#1F3F7A]" />
                      <div>
                        <h4 className="text-sm font-extrabold text-[#1F3F7A]">
                          Ciclo 360º — Ciência &amp; Alinhamento da Rede Clínica ({cienciasLocais.length})
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Endosso opcional e não bloqueante: registra para a Escola e a Família que seu acompanhamento clínico está alinhado ao PEI.
                        </p>
                      </div>
                    </div>
                    {minhaCienciaAtual && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[10.5px] font-extrabold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ciência registrada em{" "}
                        {new Date(minhaCienciaAtual.registrado_em).toLocaleDateString("pt-BR")}
                      </span>
                    )}
                  </div>

                  {cienciasLocais.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {cienciasLocais.map((c, idx) => (
                        <div
                          key={`${c.usuario_id || idx}`}
                          className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-3"
                        >
                          <p className="font-extrabold text-[#1B3A36]">✓ {c.nome}</p>
                          <p className="text-[10.5px] text-slate-600">
                            {c.especialidade}
                            {c.registro ? ` • ${c.registro}` : ""}
                          </p>
                          {c.comentario && (
                            <p className="mt-1.5 text-[11px] italic text-slate-700">
                              &ldquo;{c.comentario}&rdquo;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={handleRegistrarCienciaPei}
                    className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
                  >
                    <input
                      value={comentarioCiencia}
                      onChange={(e) => setComentarioCiencia(e.target.value)}
                      placeholder={`Comentário técnico opcional (${especialidadeAtual})...`}
                      className="min-w-[260px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={registrandoCiencia}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      {registrandoCiencia
                        ? "Registrando..."
                        : minhaCienciaAtual
                        ? "Atualizar Minha Ciência 360º"
                        : "Registrar Ciência • Alinhado ao meu PTI"}
                    </button>
                  </form>
                </section>
              )}

              {programasEscola.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
                  <h4 className="font-extrabold text-[#1B3A36]">
                    Programas Pré-Acadêmicos em Execução na Escola ({programasEscola.length})
                  </h4>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {programasEscola.map((pr) => (
                      <div key={pr.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="font-bold text-[#1B3A36]">{pr.titulo}</p>
                        <p className="mt-1 text-[11px] text-slate-600">{pr.passo_a_passo}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Compartimentalização LGPD Art. 14 ativa: informações sigilosas da clínica permanecem restritas ao seu PTI.
          </div>
        </div>
      )}

      <RelatorioSubsidiosEscolaModal
        aberto={modalSubsidioAberto}
        onClose={() => setModalSubsidioAberto(false)}
        aluno={aluno}
        perfilAtual={perfilAtual}
        subsidioInicial={ptiForm.subsidios_para_escola}
        protocoloCriseInicial={
          podeEditarProtocoloCrise ? ptiForm.protocolo_crise : protocoloDaPsicoterapia
        }
        podeEditarProtocoloCrise={podeEditarProtocoloCrise}
        onNotify={notify}
      />
    </div>
  );
}
