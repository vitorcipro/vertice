import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, FileCheck2, ClipboardCheck, ArrowRight } from "lucide-react";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export default async function FilaValidacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const filtro = sp?.filtro || "todos";
  const supabase = await createVerticeServerClient();

  const [planosRes, alunosRes] = await Promise.all([
    supabase
      .from("planos_aprendizado")
      .select("id, aluno_id, periodo, versao, status, progresso_geral, pronto_revisao_bimestral, parecer_psicopedagoga, atualizado_em")
      .order("atualizado_em", { ascending: false }),
    supabase
      .from("alunos")
      .select("id, nome, via_entrada, condicao_hipotese, possui_divergencia_ativa"),
  ]);

  const alunosMap = new Map((alunosRes.data || []).map((a) => [a.id, a]));
  const todosPlanos = planosRes.data || [];

  const planosFiltrados = todosPlanos.filter((p) => {
    if (filtro === "bimestral") return p.pronto_revisao_bimestral === true;
    return (
      p.status === "em_revisao" ||
      p.status === "aguardando_validacao" ||
      p.pronto_revisao_bimestral === true
    );
  });

  return (
    <div className="mx-auto max-w-[1200px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/profissional/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D1D1D1] bg-white px-3 py-2 text-xs font-semibold text-[#363636] hover:bg-[#F3F3F3]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Painel
          </Link>
          <div>
            <h2 className="text-xl font-bold text-[#152A21]">Fila de Validação Clínica</h2>
            <p className="text-xs text-[#575755]">
              Planos PEI aguardando revisão e alunos prontos para fechamento bimestral.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Link
            href="/profissional/fila-validacao"
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filtro !== "bimestral"
                ? "bg-[#50717B] text-white"
                : "bg-white text-[#575755] hover:bg-[#E7E7E7]"
            }`}
          >
            Todos Pendentes
          </Link>
          <Link
            href="/profissional/fila-validacao?filtro=bimestral"
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filtro === "bimestral"
                ? "bg-[#284C3D] text-white"
                : "bg-white text-[#575755] hover:bg-[#E7E7E7]"
            }`}
          >
            Prontos Revisão Bimestral
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5">
        {planosFiltrados.length === 0 ? (
          <div className="rounded-xl bg-[#F6F6F6] p-8 text-center text-sm text-[#575755]">
            Nenhum plano pendente neste filtro! Tudo validado.
          </div>
        ) : (
          <div className="space-y-3">
            {planosFiltrados.map((p) => {
              const aluno = alunosMap.get(p.aluno_id);
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-4 transition hover:bg-white hover:shadow-sm"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.pronto_revisao_bimestral ? (
                        <FileCheck2 className="h-4 w-4 text-[#284C3D]" />
                      ) : (
                        <ClipboardCheck className="h-4 w-4 text-[#50717B]" />
                      )}
                      <span className="text-sm font-bold text-[#1E1E1E]">
                        {aluno?.nome || "Aluno"}
                      </span>
                      <span className="rounded-full bg-[#E7E7E7] px-2.5 py-0.5 text-[11px] font-bold text-[#363636]">
                        {p.versao} • {p.periodo}
                      </span>
                      {p.pronto_revisao_bimestral && (
                        <span className="rounded-full bg-[#6BC65F]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#152A21]">
                          Pronto Revisão Bimestral
                        </span>
                      )}
                      {aluno?.possui_divergencia_ativa && (
                        <span className="rounded-full bg-[#D04545] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Divergência Ativa
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#575755]">
                      {p.parecer_psicopedagoga || "Aguardando revisão das 5 seções do PEI."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/profissional/criancas/${p.aluno_id}?aba=relatos`}
                      className="rounded-lg border border-[#BFBFBF] bg-white px-3 py-2 text-xs font-semibold text-[#363636] hover:bg-[#F3F3F3]"
                    >
                      Ver Relatos
                    </Link>
                    <Link
                      href={`/profissional/criancas/${p.aluno_id}/pei`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#3C5F6E] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#284C3D]"
                    >
                      Revisar &amp; Aprovar PEI
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
