"use client";

import { useState } from "react";
import { CheckCircle2, FileText, ShieldCheck, ExternalLink, PenLine } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function AssinarContratoClient({
  token,
  contratoInicial,
}: {
  token: string;
  contratoInicial: any;
}) {
  const [contrato, setContrato] = useState<any>(contratoInicial);
  const [nome, setNome] = useState<string>(contratoInicial?.responsavel_nome || "");
  const [email, setEmail] = useState<string>(contratoInicial?.responsavel_email || "");
  const [aceito, setAceito] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!contrato) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-base font-extrabold text-[#1F3F7A]">Contrato não encontrado</p>
        <p className="mt-2 text-xs text-slate-500">
          Verifique se o link enviado pela escola está completo ou solicite um novo link à secretaria escolar.
        </p>
      </div>
    );
  }

  const jaAssinado =
    contrato.status === "assinado_digitalmente" && Boolean(contrato.assinado_em);

  async function handleAssinar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!nome.trim() || !email.trim() || !aceito) {
      setErro("Preencha seu nome completo, e-mail e marque a caixa de ciência.");
      return;
    }

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_assinar_contrato_matricula", {
        p_token: token,
        p_nome: nome.trim(),
        p_email: email.trim(),
        p_user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      });

      if (error) {
        setErro("Não foi possível registrar a assinatura: " + error.message);
        return;
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (!row?.ok) {
        setErro(row?.mensagem || "Erro ao registrar ciência.");
        return;
      }

      setContrato({
        ...contrato,
        status: "assinado_digitalmente",
        assinado_em: row.assinado_em || new Date().toISOString(),
        assinado_por_nome: nome.trim(),
        assinado_por_email: email.trim(),
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-md text-xs">
      <div className="border-b border-slate-100 pb-4">
        <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
          Vértice Escolar • Ciência &amp; Assinatura de Matrícula
        </p>
        <h1 className="mt-1 text-xl font-extrabold text-[#1F3F7A]">{contrato.titulo}</h1>
        <p className="mt-1 text-xs text-slate-600">{contrato.escola_nome}</p>
      </div>

      {/* Dados do Estudante */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/45 p-4 sm:grid-cols-3">
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-500">Estudante</p>
          <p className="font-extrabold text-[#1F3F7A]">{contrato.aluno_nome}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-500">RA / Registro</p>
          <p className="font-extrabold text-[#1F3F7A]">{contrato.ra_matricula || "Em emissão"}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase text-slate-500">Ano / Série</p>
          <p className="font-extrabold text-[#1F3F7A]">{contrato.ano_escolar || "Ensino Regular"}</p>
        </div>
      </div>

      {/* Documento / Termo */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
        <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
          <FileText className="h-4 w-4 text-[#5A94D4]" />
          Documento do Contrato de Matrícula
        </p>
        {contrato.arquivo_pdf_url ? (
          <a
            href={contrato.arquivo_pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white hover:opacity-95"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#E9A80B]" />
            Abrir PDF Completo do Contrato
          </a>
        ) : (
          <p className="leading-relaxed text-slate-600">
            Declaro estar ciente das condições de matrícula escolar de{" "}
            <strong>{contrato.aluno_nome}</strong> junto à instituição{" "}
            <strong>{contrato.escola_nome}</strong>, incluindo a guarda segura dos dados
            pedagógicos em conformidade com a Lei Geral de Proteção de Dados (LGPD — Art. 14).
          </p>
        )}
      </div>

      {jaAssinado ? (
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <h2 className="text-sm font-extrabold">
              Contrato assinado e ciência registrada com sucesso!
            </h2>
          </div>
          <p className="text-xs text-emerald-900">
            <strong>Assinado por:</strong> {contrato.assinado_por_nome} (
            {contrato.assinado_por_email || "e-mail registrado"})
          </p>
          <p className="text-xs text-emerald-900">
            <strong>Data e hora arquivadas:</strong>{" "}
            {new Date(contrato.assinado_em).toLocaleString("pt-BR")}
          </p>
          <p className="text-[11px] text-emerald-800">
            Este comprovante já está salvo automaticamente na pasta do estudante na escola. Você já pode fechar esta aba.
          </p>
        </div>
      ) : (
        <form onSubmit={handleAssinar} className="space-y-3.5">
          {erro && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-bold text-rose-800">
              {erro}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Nome Completo do Responsável Legal *
              </label>
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Digite seu nome completo"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                E-mail do Responsável *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB]/45 p-3.5">
            <input
              type="checkbox"
              required
              checked={aceito}
              onChange={(e) => setAceito(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1F3F7A]"
            />
            <span className="leading-relaxed font-semibold text-[#1F3F7A]">
              Confirmo que sou o(a) responsável legal por <strong>{contrato.aluno_nome}</strong>, li e dou plena ciência e assinatura eletrônica ao Contrato de Matrícula acima, autorizando o arquivamento da data e hora deste aceite.
            </span>
          </label>

          <button
            type="submit"
            disabled={salvando}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] py-3 text-sm font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            <PenLine className="h-4 w-4 text-[#E9A80B]" />
            {salvando ? "Registrando assinatura..." : "Assinar e Dar Ciência ao Contrato"}
          </button>
        </form>
      )}

      <p className="flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[10.5px] text-slate-500">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
        Registro eletrônico protegido com data, hora e trilha de auditoria (LGPD Art. 14).
      </p>
    </div>
  );
}
