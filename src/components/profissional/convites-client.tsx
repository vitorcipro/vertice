"use client";

import { useState } from "react";
import { Ticket, Copy, CheckCircle2, ShieldCheck, Clock, UserPlus } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Props {
  alunosResponsavel: any[];
  convitesIniciais: any[];
}

export function ConvitesClient({ alunosResponsavel, convitesIniciais }: Props) {
  const [alunoId, setAlunoId] = useState(alunosResponsavel[0]?.id || "");
  const [papel, setPapel] = useState<"pai" | "professor" | "profissional_apoio">("profissional_apoio");
  const [observacao, setObservacao] = useState("");
  const [convites, setConvites] = useState<any[]>(convitesIniciais);
  const [gerando, setGerando] = useState(false);
  const [ultimoCodigo, setUltimoCodigo] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);

  async function handleGerar(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoId) return;
    setGerando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("gerar_codigo_convite_unico", {
        p_aluno_id: alunoId,
        p_papel_destino: papel,
        p_observacao: observacao.trim() || null,
        p_dias_validade: 7,
      });

      if (error || !data || !data[0]) {
        alert(error?.message || "Erro ao gerar código único.");
        setGerando(false);
        return;
      }

      const gerado = data[0];
      setUltimoCodigo(gerado.codigo);
      const alunoObj = alunosResponsavel.find((a) => a.id === alunoId);
      setConvites((prev) => [
        {
          id: crypto.randomUUID(),
          codigo: gerado.codigo,
          aluno_id: alunoId,
          aluno_nome: alunoObj?.nome || "Criança",
          papel_destino: papel,
          observacao: observacao.trim() || null,
          expira_em: gerado.expira_em,
          usado_em: null,
        },
        ...prev,
      ]);
      setObservacao("");
    } catch {
      alert("Não foi possível gerar o código agora.");
    } finally {
      setGerando(false);
    }
  }

  function copiarTexto(cod: string, comLink = false) {
    const texto = comLink
      ? `${window.location.origin}/convite?codigo=${encodeURIComponent(cod)}`
      : cod;
    navigator.clipboard.writeText(texto);
    setCopiado(comLink ? `link-${cod}` : cod);
    setTimeout(() => setCopiado(null), 2200);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl border border-[#5A94D4]/30 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF2FB] text-[#1F3F7A]">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1F3F7A]">
              Códigos de Convite Únicos (LGPD Art. 14)
            </h1>
            <p className="text-xs text-[#1F3F7A]/75">
              Gere códigos criptográficos aleatórios de <strong>uso único</strong>. Só é possível convidar para crianças sob sua responsabilidade.
            </p>
          </div>
        </div>

        {alunosResponsavel.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[#EAF2FB] p-4 text-xs font-semibold text-[#1F3F7A]">
            Você ainda não possui crianças sob sua responsabilidade direta para gerar convites.
          </p>
        ) : (
          <form onSubmit={handleGerar} className="mt-5 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F3F7A]">Criança</label>
              <select
                value={alunoId}
                onChange={(e) => setAlunoId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 px-3 text-xs font-bold text-[#1F3F7A]"
              >
                {alunosResponsavel.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F3F7A]">Papel autorizado</label>
              <select
                value={papel}
                onChange={(e) => setPapel(e.target.value as typeof papel)}
                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 px-3 text-xs font-bold text-[#1F3F7A]"
              >
                <option value="profissional_apoio">Especialista — Equipe Multidisciplinar (consulta PEI + pareceres)</option>
                <option value="professor">Professor / Escola (AEE)</option>
                <option value="pai">Família / Responsável</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1F3F7A]">
                Observação (opcional)
              </label>
              <input
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex.: Fonoaudióloga da escola"
                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
              />
            </div>

            <div className="sm:col-span-3 flex items-center justify-between gap-3 pt-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5A94D4]">
                <ShieldCheck className="h-4 w-4" />
                Cada código expira em 7 dias e é invalidado automaticamente após o 1º uso.
              </p>
              <button
                type="submit"
                disabled={gerando}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-5 text-xs font-extrabold text-white"
              >
                <UserPlus className="h-4 w-4" />
                {gerando ? "Gerando..." : "Gerar Código Único"}
              </button>
            </div>
          </form>
        )}

        {ultimoCodigo && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#E9A80B]/70 bg-[#EAF2FB] p-4">
            <div>
              <p className="text-[11px] font-bold text-[#5A94D4]">Novo código gerado com sucesso:</p>
              <p className="font-mono text-xl font-extrabold tracking-widest text-[#1F3F7A]">
                {ultimoCodigo}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copiarTexto(ultimoCodigo, false)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-[#1F3F7A] shadow-2xs"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiado === ultimoCodigo ? "Copiado!" : "Copiar código"}
              </button>
              <button
                type="button"
                onClick={() => copiarTexto(ultimoCodigo, true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1F3F7A] px-3 py-2 text-xs font-extrabold text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiado === `link-${ultimoCodigo}` ? "Link copiado!" : "Copiar link"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Lista de códigos gerados */}
      <div className="rounded-3xl border border-[#5A94D4]/25 bg-white p-6 shadow-xs">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#5A94D4]">
          Histórico de Códigos ({convites.length})
        </h2>
        <div className="mt-3 space-y-2.5">
          {convites.length === 0 ? (
            <p className="text-xs text-[#1F3F7A]/70">Nenhum código gerado ainda.</p>
          ) : (
            convites.map((c) => {
              const usado = Boolean(c.usado_em);
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5A94D4]/20 bg-[#EAF2FB]/45 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-[#1F3F7A]">{c.codigo}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#5A94D4]">
                        {c.papel_destino}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          usado
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {usado ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Utilizado
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            Disponível
                          </>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#1F3F7A]/75">
                      Criança: <strong>{c.aluno_nome || c.alunos?.nome || "Criança"}</strong>
                      {c.observacao ? ` • ${c.observacao}` : ""}
                    </p>
                  </div>
                  {!usado && (
                    <button
                      type="button"
                      onClick={() => copiarTexto(c.codigo, true)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#5A94D4]/30 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1F3F7A]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiado === `link-${c.codigo}` ? "Copiado!" : "Copiar link"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
