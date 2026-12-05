"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ticket,
  UserPlus,
  CheckCircle2,
  XCircle,
  Clock,
  X,
  KeyRound,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

export interface SolicitacaoPendenteProf {
  id: string;
  aluno_id: string;
  profissional_id: string;
  aluno_nome: string;
  data_nascimento?: string | null;
  ano_escolar?: string;
  condicao_hipotese?: string;
  responsavel_nome: string;
  mensagem_familia?: string;
  resumo_anamnese?: string;
  criado_em: string;
}

interface Props {
  solicitacoesIniciais: SolicitacaoPendenteProf[];
}

export function SolicitacoesEResgateBar({ solicitacoesIniciais }: Props) {
  const router = useRouter();
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoPendenteProf[]>(
    solicitacoesIniciais
  );
  const [modalResgate, setModalResgate] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [resgatando, setResgatando] = useState(false);
  const [erroResgate, setErroResgate] = useState<string | null>(null);
  const [respondendoId, setRespondendoId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleResponder(sol: SolicitacaoPendenteProf, acao: "aceitar" | "recusar") {
    setRespondendoId(sol.id);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("responder_solicitacao_vinculo", {
        p_solicitacao_id: sol.id,
        p_acao: acao,
      });

      if (error || !data?.ok) {
        alert(data?.erro || error?.message || "Erro ao responder solicitação.");
        return;
      }

      setSolicitacoes((prev) => prev.filter((s) => s.id !== sol.id));
      notify(
        acao === "aceitar"
          ? `${sol.aluno_nome} assumido(a) com sucesso! Já está na sua lista de crianças.`
          : `Solicitação de ${sol.aluno_nome} recusada.`
      );
      router.refresh();
    } finally {
      setRespondendoId(null);
    }
  }

  async function handleResgatarCodigo(e: React.FormEvent) {
    e.preventDefault();
    const clean = codigo.trim().toUpperCase();
    if (!clean || resgatando) return;
    setResgatando(true);
    setErroResgate(null);

    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("resgatar_codigo_familia_profissional", {
        p_codigo: clean,
      });

      if (error || !data?.ok) {
        setErroResgate(data?.erro || error?.message || "Código inválido ou expirado.");
        return;
      }

      setCodigo("");
      setModalResgate(false);
      setSolicitacoes((prev) => prev.filter((s) => s.aluno_id !== data.aluno_id));
      notify(
        `${data.aluno_nome || "Criança"} adicionada à sua carteira como Profissional Responsável!`
      );
      router.refresh();
    } finally {
      setResgatando(false);
    }
  }

  return (
    <div className="mb-5 space-y-4">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* Faixa de ação rápida: Resgatar Código Gerado pelos Pais */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5A94D4]/30 bg-white px-5 py-3.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#1F3F7A]">
              Recebeu um código gerado pela família?
            </p>
            <p className="text-[11px] text-slate-500">
              Resgate o código <span className="font-mono font-bold">FAM-XXXX-XXXX</span> para
              adicionar a criança imediatamente à sua lista como Profissional Responsável.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setErroResgate(null);
            setModalResgate(true);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
        >
          <Ticket className="h-4 w-4 text-[#E9A80B]" />
          Resgatar Código da Família
        </button>
      </div>

      {/* Solicitações Pendentes vindas da Anamnese / App dos Pais */}
      {solicitacoes.length > 0 && (
        <section className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                <Clock className="h-3 w-3" />
                Pendente ({solicitacoes.length})
              </span>
              <h2 className="text-sm font-bold text-[#1F3F7A]">
                Crianças aguardando seu aceite como Profissional Responsável
              </h2>
            </div>
          </div>

          <div className="space-y-2.5">
            {solicitacoes.map((sol) => (
              <div
                key={sol.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3 text-xs shadow-2xs"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-[#1F3F7A]">
                      {sol.aluno_nome}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                      Pendente para assumir
                    </span>
                    {sol.ano_escolar && (
                      <span className="text-[11px] font-medium text-slate-500">
                        • {sol.ano_escolar}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600">
                    <strong>Responsável:</strong> {sol.responsavel_nome} •{" "}
                    <strong>Perfil:</strong> {sol.condicao_hipotese || "Em investigação"}
                  </p>
                  {(sol.mensagem_familia || sol.resumo_anamnese) && (
                    <p className="mt-1 rounded-lg bg-[#EAF2FB]/60 px-2.5 py-1.5 text-[11px] text-[#1F3F7A]">
                      {sol.resumo_anamnese || sol.mensagem_familia}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={respondendoId === sol.id}
                    onClick={() => handleResponder(sol, "aceitar")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {respondendoId === sol.id ? "Assumindo..." : "Assumir como Responsável"}
                  </button>
                  <button
                    type="button"
                    disabled={respondendoId === sol.id}
                    onClick={() => handleResponder(sol, "recusar")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Recusar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal: Resgatar Código da Família */}
      {modalResgate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="h-5 w-5 text-[#1F3F7A]" />
                <h3 className="text-base font-bold text-[#1F3F7A]">
                  Resgatar Código da Família
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalResgate(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Digite o código gerado pelos pais no aplicativo Vértice (formato{" "}
              <span className="font-mono font-bold">FAM-XXXX-XXXX</span>). A criança será adicionada
              imediatamente à sua lista como Profissional Responsável.
            </p>

            <form onSubmit={handleResgatarCodigo} className="mt-4 space-y-3">
              <input
                required
                autoFocus
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                placeholder="Ex.: FAM-8K4P-9M2X"
                className="h-12 w-full rounded-xl border-2 border-[#5A94D4]/40 px-4 text-center font-mono text-base font-extrabold tracking-widest text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
              />

              {erroResgate && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {erroResgate}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalResgate(false)}
                  className="flex-1 cursor-pointer rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={resgatando || codigo.trim().length < 6}
                  className="flex-1 cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  {resgatando ? "Resgatando..." : "Resgatar e Adicionar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
