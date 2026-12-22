"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, ShieldCheck, ClipboardCheck } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaPeiCardProps {
  aluno: any;
  pei: any | null;
  nomeResponsavel: string;
  onNotify?: (msg: string) => void;
}

export function FamiliaPeiCard({
  aluno,
  pei,
  nomeResponsavel,
  onNotify,
}: FamiliaPeiCardProps) {
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);
  const [cienciaLocal, setCienciaLocal] = useState<{ em: string; nome: string } | null>(
    pei?.ciencia_familia_em
      ? { em: pei.ciencia_familia_em, nome: pei.ciencia_familia_nome || "Família" }
      : null
  );

  if (!pei) {
    return (
      <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs text-xs">
        <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
          <BookOpen className="h-4 w-4 text-[#5A94D4]" />
          PEI Escolar de {aluno?.nome_preferido || aluno?.nome}
        </p>
        <p className="mt-1.5 text-[11px] text-slate-500">
          Assim que a escola publicar o Plano Educacional Individualizado (PEI), ele aparecerá aqui para vocês acompanharem e registrarem ciência.
        </p>
      </section>
    );
  }

  async function registrarCienciaFamilia() {
    if (!pei?.id) return;
    setSalvando(true);
    try {
      const agora = new Date().toISOString();
      const nome = nomeResponsavel || aluno?.responsavel_1 || "Família";
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("planos_aprendizado")
        .update({
          ciencia_familia_em: agora,
          ciencia_familia_nome: nome,
        })
        .eq("id", pei.id);
      if (error) {
        onNotify?.("Não foi possível registrar a ciência agora. Tente novamente.");
        return;
      }
      setCienciaLocal({ em: agora, nome });
      onNotify?.("Ciência da família registrada no PEI escolar!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="rounded-2xl border-2 border-emerald-200 bg-white p-4 shadow-2xs space-y-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 font-extrabold text-[#1B3A36]">
            <ClipboardCheck className="h-4 w-4 text-emerald-700" />
            PEI Escolar (Plano Educacional Individualizado)
          </p>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Ano Letivo {pei.ano_letivo || new Date().getFullYear()} • Revisão{" "}
            {pei.periodicidade || "bimestral"}
            {pei.validado_coordenacao_em
              ? ` • Homologado por ${pei.validado_coordenacao_nome || "Coordenação"}`
              : " • Em validação pela escola"}
          </p>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
            pei.validado_coordenacao_em
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-900"
          }`}
        >
          {pei.validado_coordenacao_em ? "Homologado" : "Em elaboração"}
        </span>
      </div>

      <div className="space-y-2 text-[11px]">
        {pei.objetivos_curto_prazo && (
          <div className="rounded-xl bg-slate-50 p-2.5">
            <p className="text-[10px] font-extrabold uppercase text-[#1F3F7A]">
              Objetivos de Curto Prazo
            </p>
            <p className="mt-0.5 whitespace-pre-line text-slate-700">{pei.objetivos_curto_prazo}</p>
          </div>
        )}
        {pei.objetivos_medio_prazo && (
          <div className="rounded-xl bg-slate-50 p-2.5">
            <p className="text-[10px] font-extrabold uppercase text-[#1F3F7A]">
              Objetivos de Médio Prazo
            </p>
            <p className="mt-0.5 whitespace-pre-line text-slate-700">{pei.objetivos_medio_prazo}</p>
          </div>
        )}
        {pei.diretrizes_adaptacao_curricular && (
          <div className="rounded-xl bg-emerald-50/60 p-2.5">
            <p className="text-[10px] font-extrabold uppercase text-[#1B3A36]">
              Adaptações &amp; Acomodações na Escola (DUA)
            </p>
            <p className="mt-0.5 whitespace-pre-line text-slate-700">
              {pei.diretrizes_adaptacao_curricular}
            </p>
          </div>
        )}
      </div>

      {cienciaLocal ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Ciência registrada por {cienciaLocal.nome} em{" "}
            {new Date(cienciaLocal.em).toLocaleDateString("pt-BR")}
          </span>
        </div>
      ) : (
        <button
          type="button"
          disabled={salvando}
          onClick={registrarCienciaFamilia}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2.5 text-[11px] font-extrabold text-white hover:opacity-95 disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-300" />
          {salvando ? "Registrando ciência..." : "Li e Registro Ciência do PEI Escolar"}
        </button>
      )}
    </section>
  );
}
