"use client";

import { useState, useEffect } from "react";
import { Stethoscope, Send, CheckCircle2, KeyRound, Copy, Check } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface ProfOpcao {
  id: string;
  nome_completo: string;
  especialidade: string;
}

interface Props {
  alunoId?: string | null;
  alunoNome?: string;
  resumoAnamnese?: string;
}

export function SolicitarProfissionalAnamnese({
  alunoId: alunoIdProp,
  alunoNome: alunoNomeProp,
  resumoAnamnese,
}: Props) {
  const [alunoId, setAlunoId] = useState<string | null>(alunoIdProp || null);
  const [alunoNome, setAlunoNome] = useState<string>(alunoNomeProp || "sua criança");
  const [profissionais, setProfissionais] = useState<ProfOpcao[]>([]);
  const [enviadoParaId, setEnviadoParaId] = useState<string | null>(null);
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [codigoFam, setCodigoFam] = useState<string | null>(null);
  const [gerandoCod, setGerandoCod] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    async function init() {
      const supabase = createVerticeBrowserClient();
      const [profsRes, alunosRes] = await Promise.all([
        supabase.rpc("listar_profissionais_responsaveis"),
        alunoIdProp
          ? Promise.resolve({ data: null })
          : supabase
              .from("alunos")
              .select("id, nome, nome_preferido")
              .order("criado_em", { ascending: false })
              .limit(1),
      ]);

      if (cancelado) return;
      if (Array.isArray(profsRes.data)) {
        setProfissionais(profsRes.data as ProfOpcao[]);
      }
      if (!alunoIdProp && Array.isArray(alunosRes.data) && alunosRes.data.length > 0) {
        const a = alunosRes.data[0] as { id: string; nome: string; nome_preferido?: string };
        setAlunoId(a.id);
        setAlunoNome(a.nome_preferido || a.nome);
      }
    }
    init();
    return () => {
      cancelado = true;
    };
  }, [alunoIdProp]);

  async function handleEscolherProfissional(prof: ProfOpcao) {
    if (!alunoId) {
      setErro("Cadastre a criança primeiro para vincular à profissional.");
      return;
    }
    setErro(null);
    setEnviandoId(prof.id);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("solicitar_vinculo_profissional", {
        p_aluno_id: alunoId,
        p_profissional_id: prof.id,
        p_mensagem: `Escolhida pela família ao concluir a anamnese de ${alunoNome}.`,
        p_resumo_anamnese: resumoAnamnese || null,
      });

      if (error || !data?.ok) {
        setErro(data?.erro || error?.message || "Erro ao enviar solicitação.");
        return;
      }

      setEnviadoParaId(prof.id);
    } finally {
      setEnviandoId(null);
    }
  }

  async function handleGerarCodigo() {
    if (!alunoId || gerandoCod) return;
    setErro(null);
    setGerandoCod(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("gerar_codigo_vinculo_familia", {
        p_aluno_id: alunoId,
      });
      if (error || !data?.ok) {
        setErro(data?.erro || error?.message || "Erro ao gerar código.");
        return;
      }
      setCodigoFam(data.codigo);
    } finally {
      setGerandoCod(false);
    }
  }

  if (profissionais.length === 0) return null;

  return (
    <section className="space-y-3 rounded-2xl border-2 border-[#5A94D4]/40 bg-white p-4 text-xs shadow-xs">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]">
          <Stethoscope className="h-4 w-4" />
        </div>
        <div>
          <h4 className="text-xs font-extrabold text-[#1F3F7A]">
            Escolher Profissional Responsável ({alunoNome})
          </h4>
          <p className="text-[11px] text-[#1F3F7A]/75">
            Ao selecionar, a solicitação aparece nas notificações e como{" "}
            <strong>Pendente</strong> na lista de crianças dela para assumir o acompanhamento.
          </p>
        </div>
      </div>

      {erro && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
          {erro}
        </p>
      )}

      <div className="space-y-2">
        {profissionais.slice(0, 4).map((prof) => {
          const enviado = enviadoParaId === prof.id;
          return (
            <div
              key={prof.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                enviado
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-[#5A94D4]/25 bg-[#EAF2FB]/40"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#1F3F7A]">
                  {prof.nome_completo}
                </p>
                <p className="truncate text-[10px] text-[#1F3F7A]/75">{prof.especialidade}</p>
              </div>
              <button
                type="button"
                disabled={enviandoId === prof.id || enviado}
                onClick={() => handleEscolherProfissional(prof)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-extrabold transition ${
                  enviado
                    ? "bg-emerald-600 text-white"
                    : "bg-[#1F3F7A] text-white hover:opacity-95"
                }`}
              >
                {enviado ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Solicitado ✓
                  </>
                ) : (
                  <>
                    <Send className="h-3 w-3 text-[#E9A80B]" />
                    {enviandoId === prof.id ? "Enviando..." : "Escolher"}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {alunoId && (
        <div className="border-t border-[#EAF2FB] pt-2.5">
          {codigoFam ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#5A94D4] bg-[#EAF2FB]/60 px-3 py-2">
              <div>
                <p className="text-[9px] font-bold uppercase text-[#5A94D4]">
                  Código para a profissional resgatar:
                </p>
                <p className="font-mono text-sm font-extrabold tracking-wider text-[#1F3F7A]">
                  {codigoFam}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(codigoFam);
                  } catch {
                    try {
                      const ta = document.createElement("textarea");
                      ta.value = codigoFam;
                      ta.style.position = "fixed";
                      ta.style.opacity = "0";
                      document.body.appendChild(ta);
                      ta.select();
                      document.execCommand("copy");
                      document.body.removeChild(ta);
                    } catch {}
                  }
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2500);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold text-white transition ${copiado ? "bg-emerald-600" : "bg-[#1F3F7A]"}`}
              >
                {copiado ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiado ? "Copiado" : "Copiar"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={gerandoCod}
              onClick={handleGerarCodigo}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB]/50 py-2 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#5A94D4]" />
              {gerandoCod
                ? "Gerando código..."
                : "Ou gerar código de vínculo para enviar à profissional"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
