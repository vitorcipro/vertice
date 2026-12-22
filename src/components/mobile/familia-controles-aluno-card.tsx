"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Star,
  Sliders,
  Mic,
  Sparkles,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaControlesAlunoProps {
  aluno: any;
  estrelasDiarias: any[];
  metasAluno?: any[];
  metasFamilia?: any[];
  metasAutonomia?: any[];
  modo?: "completo" | "estrela" | "autorizacoes";
  onEstrelaAlterada?: (novasEstrelas: any[]) => void;
  onAlunoAtualizado?: (alunoPatch: Record<string, any>) => void;
  onNotify?: (msg: string) => void;
}

export function FamiliaControlesAlunoCard({
  aluno,
  estrelasDiarias,
  metasAluno = [],
  metasFamilia = [],
  metasAutonomia = [],
  modo = "completo",
  onEstrelaAlterada,
  onAlunoAtualizado,
  onNotify,
}: FamiliaControlesAlunoProps) {
  const router = useRouter();
  const hojeIso = new Date().toISOString().slice(0, 10);
  const primeiroNome = (aluno?.nome_preferido || aluno?.nome || "Criança").split(" ")[0];

  const [estrelas, setEstrelas] = useState<any[]>(estrelasDiarias || []);
  const [ajudanteIaAutorizado, setAjudanteIaAutorizado] = useState<boolean>(
    Boolean(aluno?.ia_amigo_conversa_ativa)
  );
  const [vozAtiva, setVozAtiva] = useState<boolean>(aluno?.ia_voz_aluno_ativa !== false);
  const [caaAtiva, setCaaAtiva] = useState<boolean>(Boolean(aluno?.caa_ativa_aluno));
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setEstrelas(estrelasDiarias || []);
  }, [estrelasDiarias]);

  useEffect(() => {
    setAjudanteIaAutorizado(Boolean(aluno?.ia_amigo_conversa_ativa));
    setVozAtiva(aluno?.ia_voz_aluno_ativa !== false);
    setCaaAtiva(Boolean(aluno?.caa_ativa_aluno));
  }, [aluno?.id, aluno?.ia_amigo_conversa_ativa, aluno?.ia_voz_aluno_ativa, aluno?.caa_ativa_aluno]);

  const estrelasDoAluno = estrelas.filter((e) => e.aluno_id === aluno?.id);
  const temEstrelaHoje = estrelasDoAluno.some((e) => String(e.data_estrela) === hojeIso);
  const totalEstrelas = estrelasDoAluno.length;
  const metasAtivasPlano = (metasAluno || []).filter((m) => m.aluno_id === aluno?.id);
  const metasAtivasFam = (metasFamilia || []).filter((m) => m.aluno_id === aluno?.id);
  const metasAtivasAuto = (metasAutonomia || []).filter((m) => m.aluno_id === aluno?.id && m.ativa !== false);
  const temAlgumaMeta = metasAtivasPlano.length + metasAtivasFam.length + metasAtivasAuto.length > 0;
  const faltamProx = 7 - (totalEstrelas % 7 || 0);

  async function alternarEstrelaHoje() {
    if (!aluno?.id) return;
    if (!temEstrelaHoje && !temAlgumaMeta) {
      onNotify?.("Cadastre ao menos 1 meta (da equipe ou em familia) antes de dar a Estrela do Dia.");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      if (temEstrelaHoje) {
        const { error } = await supabase
          .from("aluno_estrelas_diarias")
          .delete()
          .eq("aluno_id", aluno.id)
          .eq("data_estrela", hojeIso);
        if (!error) {
          const prox = estrelas.filter(
            (e) => !(e.aluno_id === aluno.id && String(e.data_estrela) === hojeIso)
          );
          setEstrelas(prox);
          onEstrelaAlterada?.(prox);
          onNotify?.(`Estrela de hoje removida do calendário de ${primeiroNome}.`);
          router.refresh();
        }
      } else {
        const { data, error } = await supabase
          .from("aluno_estrelas_diarias")
          .upsert(
            {
              aluno_id: aluno.id,
              data_estrela: hojeIso,
              origem: "metas_dia",
              observacao: "Validado pela família após cumprimento das metas do dia",
            },
            { onConflict: "aluno_id,data_estrela" }
          )
          .select("*")
          .single();
        if (error) {
          onNotify?.("Erro ao registrar estrela de hoje: " + error.message);
          return;
        }
        if (data) {
          const prox = [data, ...estrelas.filter((e) => e.id !== data.id)];
          setEstrelas(prox);
          onEstrelaAlterada?.(prox);
        }
        if (metasAtivasPlano.length > 0) {
          await Promise.all(
            metasAtivasPlano.map((mt) => {
              const atual = Number(mt.progresso_percentual || 0);
              const freq = Math.max(1, Number(mt.meta_semanal_familia || 5));
              const passo = Math.max(10, Math.round(100 / freq));
              const proxPct = Math.min(100, atual + passo);
              return supabase.from("metas_plano").update({ progresso_percentual: proxPct }).eq("id", mt.id);
            })
          );
        }
        onNotify?.(
          `⭐ Estrela de hoje conquistada por ${primeiroNome}! Subiu 1 passo na montanha!`
        );
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarChave(
    campo: "ia_voz_aluno_ativa" | "ia_amigo_conversa_ativa" | "caa_ativa_aluno",
    valor: boolean
  ) {
    if (!aluno?.id) return;
    if (campo === "ia_amigo_conversa_ativa") setAjudanteIaAutorizado(valor);
    if (campo === "ia_voz_aluno_ativa") setVozAtiva(valor);
    if (campo === "caa_ativa_aluno") setCaaAtiva(valor);

    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("alunos")
      .update({ [campo]: valor })
      .eq("id", aluno.id);

    if (error) {
      onNotify?.("Erro ao salvar preferência: " + error.message);
      return;
    }

    onAlunoAtualizado?.({ [campo]: valor });
    const msgs: Record<string, string> = {
      ia_amigo_conversa_ativa: valor
        ? `Botão "Ajudante IA" liberado no rodapé do App de ${primeiroNome}!`
        : `Botão "Ajudante IA" ocultado do rodapé do App de ${primeiroNome}.`,
      ia_voz_aluno_ativa: valor
        ? "Microfone & Leitura em Voz Alta ativados no App do Aluno."
        : "Microfone pausado no App do Aluno.",
      caa_ativa_aluno: valor
        ? "Prancha CAA ativada no App do Aluno."
        : "Prancha CAA colocada em stand-by (oculta no App do Aluno).",
    };
    onNotify?.(msgs[campo]);
    router.refresh();
  }

  if (!aluno) return null;

  return (
    <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs text-xs space-y-3">
      {/* BLOCO 1: VALIDAR A ESTRELA DO DIA (exibido na aba Metas) */}
      {(modo === "completo" || modo === "estrela") && (
        <div className="rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50/80 to-white p-3 space-y-2">
          <div>
            <p className="flex items-center gap-1 text-xs font-extrabold text-amber-900">
              <Star className="h-4 w-4 fill-[#E9A80B] text-[#E9A80B]" />
              Estrela do Dia de {primeiroNome} ({totalEstrelas} ⭐ no total)
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-600">
              Quando {primeiroNome} cumprir as metas de hoje, valide a estrela para subir a montanha (faltam{" "}
              <strong>{faltamProx}</strong> {faltamProx === 1 ? "passo" : "passos"} para o próximo desbloqueio).
            </p>
          </div>

          <button
            type="button"
            disabled={salvando || (!temEstrelaHoje && !temAlgumaMeta)}
            onClick={alternarEstrelaHoje}
            className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-[11px] font-extrabold transition ${
              temEstrelaHoje
                ? "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                : "bg-[#E9A80B] text-[#1F3F7A] hover:opacity-95"
            }`}
          >
            {temEstrelaHoje ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Estrela de hoje já conquistada! (Toque para desfazer)
              </>
            ) : (
              <>
                <Star className="h-4 w-4 fill-[#1F3F7A] text-[#1F3F7A]" />
                {temAlgumaMeta ? "Validar Metas de Hoje e Dar 1 Estrela ⭐" : "Cadastre ao menos 1 meta para liberar a Estrela"}
              </>
            )}
          </button>
        </div>
      )}

      {/* BLOCO 2: AUTORIZAÇÕES DOS PAIS PARA O APP DO ALUNO */}
      {(modo === "completo" || modo === "autorizacoes") && (
        <>
        <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[#1F3F7A]">
          <Sliders className="h-4 w-4 text-[#5A94D4]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wide">
            Autorizações dos Pais • App de {primeiroNome}
          </h3>
        </div>

        {/* Chave 1: Botão "Ajudante IA" no rodapé do App do Aluno */}
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#A99BE8]/55 bg-[#F7F4FF]/60 p-2.5">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 font-extrabold text-[#1F3F7A]">
              <Sparkles className="h-3.5 w-3.5 text-[#A99BE8]" />
              Liberar botão &ldquo;Ajudante IA&rdquo; no rodapé do App do Aluno
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                  ajudanteIaAutorizado
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {ajudanteIaAutorizado ? "Autorizado" : "Bloqueado"}
              </span>
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-600">
              Vem desativado por padrão. A aba &ldquo;Ajudante IA&rdquo; no rodapé do aluno só aparece quando pai, mãe ou responsável autoriza aqui (LGPD Art. 14).
            </p>
          </div>
          <input
            type="checkbox"
            checked={ajudanteIaAutorizado}
            onChange={(e) => atualizarChave("ia_amigo_conversa_ativa", e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[#1F3F7A]"
          />
        </label>

        {/* Chave 2: Botão de Microfone no Amigo do App (Lumi) */}
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1 font-extrabold text-[#1F3F7A]">
              <Mic className="h-3.5 w-3.5 text-[#5A94D4]" />
              Botão grande de Microfone ({aluno?.amigo_ia_nome || "Lumi"})
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-600">
              Permite perguntar por voz &ldquo;qual minha meta hoje?&rdquo; ou &ldquo;jogo do dia&rdquo; (ideal para dislexia ou não-leitores).
            </p>
          </div>
          <input
            type="checkbox"
            checked={vozAtiva}
            onChange={(e) => atualizarChave("ia_voz_aluno_ativa", e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[#1F3F7A]"
          />
        </label>

        {/* Chave 3: Prancha CAA em stand-by */}
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 font-extrabold text-[#1F3F7A]">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
              Ativar Prancha CAA no rodapé do App do Aluno
              <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                {caaAtiva ? "Ativa" : "Stand-by"}
              </span>
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-600">
              Fica oculta por padrão. Quando ligada, avisos vão para a Família e, apenas no horário escolar, para o Professor (nunca para o terapeuta).
            </p>
          </div>
          <input
            type="checkbox"
            checked={caaAtiva}
            onChange={(e) => atualizarChave("caa_ativa_aluno", e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-emerald-700"
          />
        </label>
      </div>

      <p className="flex items-center gap-1 text-[10px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        Você decide o que aparece no espaço de {primeiroNome} (LGPD Art. 14).
      </p>
        </>
      )}
    </section>
  );
}
