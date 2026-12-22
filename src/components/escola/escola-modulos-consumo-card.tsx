"use client";

import { useState, useEffect } from "react";
import { ShieldCheck, Users, Sparkles, Building2, CheckCircle2, Lock } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { resolverModulosEscola, formatarReais } from "@/lib/escola-modulos";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function EscolaModulosConsumoCard({
  escola,
  alunos,
}: {
  escola: any;
  alunos: any[];
}) {
  const cfg = resolverModulosEscola(escola);
  const agora = new Date();
  const compIso = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  const compBr = `${String(agora.getMonth() + 1).padStart(2, "0")}/${agora.getFullYear()}`;

  const [licencasMes, setLicencasMes] = useState<any[]>([]);

  useEffect(() => {
    if (!escola?.id) return;
    let ativo = true;
    const supabase = createVerticeBrowserClient();
    supabase
      .from("escola_licencas_uso_mensal")
      .select("aluno_id, tipo_licenca")
      .eq("escola_id", escola.id)
      .eq("competencia", compIso)
      .then(({ data }) => {
        if (ativo && data) setLicencasMes(data);
      });
    return () => {
      ativo = false;
    };
  }, [escola?.id, compIso]);

  const regIds = new Set<string>([
    ...(alunos || []).map((a) => String(a.id)),
    ...licencasMes.filter((l) => l.tipo_licenca === "regular").map((l) => String(l.aluno_id)),
  ]);
  const peiIds = new Set<string>([
    ...(alunos || []).filter((a) => Boolean(a.precisa_pei)).map((a) => String(a.id)),
    ...licencasMes.filter((l) => l.tipo_licenca === "pei").map((l) => String(l.aluno_id)),
  ]);

  const qtdRegular = regIds.size;
  const qtdPei = cfg.moduloPeiAtivo ? peiIds.size : 0;
  const subReg =
    cfg.modeloCobranca === "pacote_fechado"
      ? cfg.valorPacoteMensal
      : qtdRegular * cfg.valorPorAlunoRegular;
  const subPei = qtdPei * cfg.valorAdicionalAlunoPei;
  const totalMes = subReg + subPei;

  const pctPacote =
    cfg.limiteLicencasRegulares > 0
      ? Math.min(100, Math.round((qtdRegular / cfg.limiteLicencasRegulares) * 100))
      : 0;

  const niveis = [
    { ativo: cfg.moduloInfantilAtivo, label: "Educação Infantil" },
    { ativo: cfg.moduloFund1Ativo, label: "Fundamental I" },
    { ativo: cfg.moduloFund2Ativo, label: "Fundamental II" },
    { ativo: cfg.moduloMedioAtivo, label: "Ensino Médio" },
    { ativo: cfg.moduloTecnicoAtivo, label: "Ensino Técnico" },
  ].filter((n) => n.ativo);

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
            <Building2 className="h-4 w-4 text-[#2D6A4F]" />
            Módulos Ativos &amp; Consumo de Licenças ({compBr})
          </h3>
          <p className="text-[11px] text-slate-500">
            Resumo do pacote contratado com a Vértice (licenças base disponíveis + add-on Módulo PEI).
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10.5px] font-extrabold text-emerald-800">
          {cfg.tipoGestao === "publica" ? "Módulo Escola Pública" : "Módulo Escola Particular"} •{" "}
          Regime {cfg.regimeLetivo}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {niveis.map((n) => (
          <span
            key={n.label}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-[#1B3A36]"
          >
            <CheckCircle2 className="h-3 w-3 text-emerald-700" />
            {n.label}
          </span>
        ))}
        {cfg.moduloPeiAtivo ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A]">
            <Sparkles className="h-3 w-3 text-indigo-700" />
            Módulo Inclusão &amp; PEI Ativo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-500">
            <Lock className="h-3 w-3" />
            Módulo PEI não contratado
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500">
            <Users className="h-3.5 w-3.5 text-emerald-700" /> Estudantes Base
          </p>
          <p className="text-lg font-extrabold text-[#1B3A36]">
            {qtdRegular}{" "}
            <span className="text-xs font-bold text-slate-400">
              / {cfg.limiteLicencasRegulares || "∞"}
            </span>
          </p>
          <p className="text-[11px] text-slate-600">
            {cfg.modeloCobranca === "pacote_fechado"
              ? "Pacote fechado: "
              : `× ${formatarReais(cfg.valorPorAlunoRegular)} = `}
            <strong>{formatarReais(subReg)}</strong>
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/45 p-3.5 space-y-1">
          <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Add-on Módulo PEI
          </p>
          <p className="text-lg font-extrabold text-[#1F3F7A]">
            {qtdPei}{" "}
            <span className="text-xs font-bold text-indigo-400">
              / {cfg.limiteLicencasPei || "∞"}
            </span>
          </p>
          <p className="text-[11px] text-slate-600">
            × {formatarReais(cfg.valorAdicionalAlunoPei)} = <strong>{formatarReais(subPei)}</strong>
          </p>
        </div>

        <div className="rounded-xl border border-emerald-300 bg-emerald-50/75 p-3.5 space-y-1">
          <p className="text-[10px] font-extrabold uppercase text-emerald-800">
            Valor Estimado ({compBr})
          </p>
          <p className="text-xl font-extrabold text-emerald-900">{formatarReais(totalMes)}</p>
          <p className="text-[10.5px] text-emerald-800">
            {cfg.limiteLicencasRegulares > 0
              ? `${pctPacote}% do pacote utilizado`
              : "Atualizado conforme matrículas"}
          </p>
        </div>
      </div>
    </section>
  );
}
