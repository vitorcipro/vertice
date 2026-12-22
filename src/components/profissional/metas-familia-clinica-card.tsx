"use client";

import { useState, useEffect } from "react";
import { Home, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function MetasFamiliaClinicaCard({
  alunoId,
  alunoNome,
}: {
  alunoId: string;
  alunoNome?: string;
}) {
  const [metasCasa, setMetasCasa] = useState<any[]>([]);
  const [retornos, setRetornos] = useState<any[]>([]);
  const [ultimoRegistroFam, setUltimoRegistroFam] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!alunoId) return;
    let ativo = true;
    const supabase = createVerticeBrowserClient();

    Promise.all([
      supabase
        .from("metas_familia")
        .select("*")
        .eq("aluno_id", alunoId)
        .order("criado_em", { ascending: false })
        .limit(15),
      supabase
        .from("metas_plano_retornos_familia")
        .select("*, metas_plano(habilidade, atividade_nome)")
        .eq("aluno_id", alunoId)
        .order("criado_em", { ascending: false })
        .limit(15),
      supabase
        .from("registros_evolucao")
        .select("ocorrido_em")
        .eq("aluno_id", alunoId)
        .in("origem", ["casa", "familia", "família", "pai", "pais", "responsavel"])
        .order("ocorrido_em", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]).then(([mfRes, retRes, regRes]) => {
      if (!ativo) return;
      setMetasCasa(mfRes.data || []);
      setRetornos(retRes.data || []);

      const datas: number[] = [];
      if (regRes.data?.ocorrido_em) datas.push(new Date(regRes.data.ocorrido_em).getTime());
      for (const mf of mfRes.data || []) {
        if (mf.concluida_em) datas.push(new Date(mf.concluida_em).getTime());
      }
      for (const rt of retRes.data || []) {
        if (rt.criado_em) datas.push(new Date(rt.criado_em).getTime());
      }
      if (datas.length > 0) {
        setUltimoRegistroFam(new Date(Math.max(...datas)).toISOString());
      }
      setCarregando(false);
    });

    return () => {
      ativo = false;
    };
  }, [alunoId]);

  if (carregando) return null;

  const diasSemParticipacao = ultimoRegistroFam
    ? Math.floor((Date.now() - new Date(ultimoRegistroFam).getTime()) / 86400000)
    : null;
  const familiaAusente = diasSemParticipacao === null || diasSemParticipacao >= 14;

  return (
    <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-5 shadow-2xs space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
            <Home className="h-4 w-4 text-[#5A94D4]" />
            Participação da Família &amp; Metas em Casa ({metasCasa.length + retornos.length})
          </h3>
          <p className="text-[11px] text-slate-500">
            Marcações feitas pelos pais no App da Família (metas caseiras e retornos das metas do plano).
          </p>
        </div>

        {familiaAusente ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10.5px] font-extrabold text-amber-900">
            <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
            {diasSemParticipacao === null
              ? "Família ainda sem marcações no app"
              : `Sem registros da família há ${diasSemParticipacao} dias`}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Última interação: {new Date(ultimoRegistroFam!).toLocaleDateString("pt-BR")}
          </span>
        )}
      </div>

      {familiaAusente && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-[11px] text-amber-950">
          <strong>Ponto de atenção clínica:</strong> a família de {alunoNome || "deste paciente"} ainda não registrou participação recente no app. Vale um contato acolhedor para alinhar obstáculos da rotina em casa (sem cobrança).
        </div>
      )}

      {retornos.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10.5px] font-extrabold uppercase text-[#5A94D4]">
            Retornos nas Metas do Plano ({retornos.length})
          </p>
          {retornos.slice(0, 6).map((rt) => (
            <div
              key={rt.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2"
            >
              <div>
                <p className="font-bold text-[#1F3F7A]">
                  {rt.metas_plano?.habilidade || "Meta do Plano"}
                  {rt.metas_plano?.atividade_nome ? ` — ${rt.metas_plano.atividade_nome}` : ""}
                </p>
                <p className="text-[10.5px] text-slate-500">
                  {rt.usuario_nome || "Família"} •{" "}
                  {new Date(rt.criado_em).toLocaleString("pt-BR")}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  rt.status === "fizemos"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {rt.status === "fizemos" ? "✓ Fizemos hoje" : "Não conseguimos"}
              </span>
            </div>
          ))}
        </div>
      )}

      {metasCasa.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10.5px] font-extrabold uppercase text-[#5A94D4]">
            Metas Criadas pela Família ({metasCasa.length})
          </p>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {metasCasa.map((mf) => {
              const concluida = mf.status === "concluida" || Boolean(mf.concluida_em);
              return (
                <div
                  key={mf.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/55 p-3"
                >
                  <div>
                    <p className="font-extrabold text-[#1F3F7A]">{mf.titulo}</p>
                    <p className="text-[10.5px] text-slate-500">
                      {mf.categoria || "Em família"} • {mf.local_sugerido || "Em casa"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      concluida
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {concluida ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        Feita{" "}
                        {mf.concluida_em
                          ? new Date(mf.concluida_em).toLocaleDateString("pt-BR")
                          : ""}
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3" /> Em aberto
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
