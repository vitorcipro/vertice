"use client";

import { useState, useEffect, useCallback } from "react";
import {
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  Stethoscope,
  Send,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface ProfissionalOpcao {
  id: string;
  nome_completo: string;
  especialidade: string;
  registro_conselho?: string;
}

interface CodigoAtivo {
  id: string;
  codigo: string;
  expira_em: string;
  usado_em: string | null;
}

interface SolicitacaoItem {
  id: string;
  profissional_id: string;
  status: string;
  criado_em: string;
}

interface CodigoVinculoFamiliaProps {
  alunoId: string;
  alunoNome: string;
  profissionalAtualId?: string | null;
  modoCompacto?: boolean;
  onNotify?: (msg: string) => void;
}

export function CodigoVinculoFamilia({
  alunoId,
  alunoNome,
  profissionalAtualId,
  modoCompacto = false,
  onNotify,
}: CodigoVinculoFamiliaProps) {
  const [aba, setAba] = useState<"codigo" | "solicitar">("codigo");
  const [codigoGerado, setCodigoGerado] = useState<string | null>(null);
  const [codigosAtivos, setCodigosAtivos] = useState<CodigoAtivo[]>([]);
  const [gerando, setGerando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const [profissionais, setProfissionais] = useState<ProfissionalOpcao[]>([]);
  const [profSelecionadaId, setProfSelecionadaId] = useState<string>("");
  const [mensagem, setMensagem] = useState("");
  const [enviandoSolic, setEnviandoSolic] = useState(false);
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoItem[]>([]);
  const [feedbackLocal, setFeedbackLocal] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    if (!alunoId) return;
    const supabase = createVerticeBrowserClient();
    const [profsRes, codsRes, solicRes] = await Promise.all([
      supabase.rpc("listar_profissionais_responsaveis"),
      supabase
        .from("codigos_vinculo_familia")
        .select("id, codigo, expira_em, usado_em")
        .eq("aluno_id", alunoId)
        .is("usado_em", null)
        .gt("expira_em", new Date().toISOString())
        .order("criado_em", { ascending: false })
        .limit(3),
      supabase
        .from("solicitacoes_vinculo_profissional")
        .select("id, profissional_id, status, criado_em")
        .eq("aluno_id", alunoId)
        .in("status", ["pendente", "aceito"])
        .order("criado_em", { ascending: false })
        .limit(5),
    ]);

    const listaProfs = Array.isArray(profsRes.data)
      ? (profsRes.data as ProfissionalOpcao[])
      : [];
    setProfissionais(listaProfs);
    if (listaProfs.length > 0 && !profSelecionadaId) {
      const helena = listaProfs.find((p) =>
        (p.nome_completo || "").toLowerCase().includes("helena")
      );
      setProfSelecionadaId(helena?.id || listaProfs[0].id);
    }

    const cods = (codsRes.data || []) as CodigoAtivo[];
    setCodigosAtivos(cods);
    if (cods.length > 0 && !codigoGerado) {
      setCodigoGerado(cods[0].codigo);
    }

    setSolicitacoes((solicRes.data || []) as SolicitacaoItem[]);
  }, [alunoId, profSelecionadaId, codigoGerado]);

  useEffect(() => {
    setCodigoGerado(null);
    setFeedbackLocal(null);
    carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alunoId]);

  function avisar(msg: string) {
    setFeedbackLocal(msg);
    onNotify?.(msg);
    setTimeout(() => setFeedbackLocal(null), 4000);
  }

  async function handleGerarCodigo() {
    if (!alunoId || gerando) return;
    setGerando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("gerar_codigo_vinculo_familia", {
        p_aluno_id: alunoId,
      });

      if (error || !data?.ok) {
        avisar(data?.erro || error?.message || "Não foi possível gerar o código agora.");
        return;
      }

      setCodigoGerado(data.codigo);
      setCopiado(false);
      await carregarDados();
      avisar(`Código ${data.codigo} gerado! Compartilhe com a profissional.`);
    } finally {
      setGerando(false);
    }
  }

  async function handleCopiar(cod: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cod);
      } else {
        throw new Error("no-clipboard");
      }
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = cod;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {}
    }
    setCopiado(true);
    avisar(`Código ${cod} copiado!`);
    setTimeout(() => setCopiado(false), 2500);
  }

  async function handleSolicitarProfissional(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoId || !profSelecionadaId || enviandoSolic) return;
    setEnviandoSolic(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("solicitar_vinculo_profissional", {
        p_aluno_id: alunoId,
        p_profissional_id: profSelecionadaId,
        p_mensagem:
          mensagem.trim() ||
          `Solicitação enviada pela família para acompanhamento de ${alunoNome}.`,
        p_resumo_anamnese: null,
      });

      if (error || !data?.ok) {
        avisar(data?.erro || error?.message || "Não foi possível enviar a solicitação.");
        return;
      }

      setMensagem("");
      await carregarDados();
      const profNome =
        profissionais.find((p) => p.id === profSelecionadaId)?.nome_completo ||
        "a profissional";
      avisar(`Solicitação enviada para ${profNome}! Aparece como Pendente no painel dela.`);
    } finally {
      setEnviandoSolic(false);
    }
  }

  const solicitacaoPendente = solicitacoes.find((s) => s.status === "pendente");
  const profPendenteNome = solicitacaoPendente
    ? profissionais.find((p) => p.id === solicitacaoPendente.profissional_id)?.nome_completo ||
      "Profissional Responsável"
    : null;
  const profAtualNome = profissionalAtualId
    ? profissionais.find((p) => p.id === profissionalAtualId)?.nome_completo
    : null;

  return (
    <section
      className={`rounded-2xl border border-[#5A94D4]/35 bg-white shadow-2xs text-xs ${
        modoCompacto ? "p-3.5" : "p-4"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Stethoscope className="h-4 w-4 text-[#5A94D4]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
            Conectar à Profissional
          </h3>
        </div>
        {profAtualNome ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold text-emerald-800">
            <CheckCircle2 className="h-3 w-3" />
            {profAtualNome.split(" ").slice(0, 2).join(" ")}
          </span>
        ) : solicitacaoPendente ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-extrabold text-amber-800">
            <Clock className="h-3 w-3" />
            Aguardando aceite
          </span>
        ) : (
          <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[9px] font-extrabold text-[#5A94D4]">
            Vínculo LGPD
          </span>
        )}
      </div>

      {/* Seletor: Gerar Código | Solicitar Profissional */}
      <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-xl bg-[#EAF2FB] p-1">
        <button
          type="button"
          onClick={() => setAba("codigo")}
          className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition ${
            aba === "codigo" ? "bg-[#1F3F7A] text-white" : "text-[#1F3F7A]/75"
          }`}
        >
          <KeyRound className="h-3 w-3" />
          Gerar Código
        </button>
        <button
          type="button"
          onClick={() => setAba("solicitar")}
          className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition ${
            aba === "solicitar" ? "bg-[#1F3F7A] text-white" : "text-[#1F3F7A]/75"
          }`}
        >
          <Send className="h-3 w-3" />
          Solicitar Prof.
        </button>
      </div>

      {feedbackLocal && (
        <p className="mt-2 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800">
          {feedbackLocal}
        </p>
      )}

      {/* ABA 1: GERAR CÓDIGO DA FAMÍLIA */}
      {aba === "codigo" && (
        <div className="mt-2.5 space-y-2.5">
          <p className="text-[11px] leading-snug text-[#1F3F7A]/75">
            Gere um código único para enviar à profissional responsável. Ela resgata o código na{" "}
            <strong>Lista de Crianças</strong> dela para vincular {alunoNome}.
          </p>

          {codigoGerado ? (
            <div className="rounded-xl border-2 border-dashed border-[#5A94D4]/60 bg-[#EAF2FB]/60 p-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A94D4]">
                Código ativo (uso único • 7 dias)
              </p>
              <p className="mt-1 font-mono text-lg font-extrabold tracking-widest text-[#1F3F7A]">
                {codigoGerado}
              </p>
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopiar(codigoGerado)}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-extrabold text-white transition ${copiado ? "bg-emerald-600" : "bg-[#1F3F7A]"}`}
                >
                  {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiado ? "Copiado!" : "Copiar código"}
                </button>
                <button
                  type="button"
                  disabled={gerando}
                  onClick={handleGerarCodigo}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#5A94D4]/40 bg-white px-2.5 py-2 text-[10px] font-extrabold text-[#1F3F7A]"
                  title="Gerar um novo código"
                >
                  <RefreshCw className={`h-3 w-3 ${gerando ? "animate-spin" : ""}`} />
                  Novo
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={gerando}
              onClick={handleGerarCodigo}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-[11px] font-extrabold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#E9A80B]" />
              {gerando ? "Gerando código..." : `Gerar código de vínculo para ${alunoNome}`}
            </button>
          )}

          {codigosAtivos.length > 1 && (
            <p className="text-[10px] text-[#1F3F7A]/60">
              Outros códigos ativos: {codigosAtivos.slice(1).map((c) => c.codigo).join(", ")}
            </p>
          )}
        </div>
      )}

      {/* ABA 2: SOLICITAR PROFISSIONAL RESPONSÁVEL (EX.: DRA. HELENA) */}
      {aba === "solicitar" && (
        <form onSubmit={handleSolicitarProfissional} className="mt-2.5 space-y-2.5">
          {solicitacaoPendente && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <strong>Solicitação pendente:</strong> {profPendenteNome} já recebeu o pedido para
              assumir {alunoNome} no painel dela.
            </div>
          )}

          <div>
            <label className="mb-1 block text-[10px] font-extrabold uppercase text-[#5A94D4]">
              Escolher Profissional Responsável
            </label>
            <select
              value={profSelecionadaId}
              onChange={(e) => setProfSelecionadaId(e.target.value)}
              className="w-full rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 px-2.5 py-2 text-[11px] font-bold text-[#1F3F7A]"
            >
              {profissionais.length === 0 ? (
                <option value="">Carregando profissionais...</option>
              ) : (
                profissionais.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome_completo} — {p.especialidade}
                  </option>
                ))
              )}
            </select>
          </div>

          <input
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            placeholder="Observação opcional (ex.: fizemos a anamnese hoje)"
            className="w-full rounded-xl border border-[#5A94D4]/30 px-3 py-2 text-[11px] text-[#1F3F7A]"
          />

          <button
            type="submit"
            disabled={enviandoSolic || !profSelecionadaId}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-[11px] font-extrabold text-white transition hover:opacity-95 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5 text-[#E9A80B]" />
            {enviandoSolic ? "Enviando..." : "Enviar solicitação para a profissional"}
          </button>
        </form>
      )}
    </section>
  );
}
