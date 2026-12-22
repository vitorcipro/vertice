import Link from "next/link";
import { connection } from "next/server";
import { ShieldCheck, XCircle, Building2, UserCheck, Calendar, FileCheck2 } from "lucide-react";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { VerticeLogo } from "@/components/vertice-logo";
import { rotuloTipoDocumento } from "@/lib/escola-documentos-pdf";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function ValidarDocumentoPublicoPage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  await connection();
  const { codigo } = await params;
  const codigoLimpo = decodeURIComponent(codigo || "").trim().toUpperCase();

  const supabase = await createVerticeServerClient();
  const { data } = await supabase.rpc("vertice_validar_documento_publico", {
    p_codigo: codigoLimpo,
  });

  const info: any = data || { encontrado: false };
  const autentico = Boolean(info.encontrado && info.valido);

  return (
    <main className="min-h-screen bg-[#F3F6F8] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl bg-white px-4 py-2 shadow-2xs border border-slate-200">
            <VerticeLogo variant="plain" size="sm" />
          </div>
          <p className="mt-2 text-xs font-extrabold uppercase tracking-wider text-[#2D6A4F]">
            Validador Público de Documentos Escolares
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 text-xs">
          {autentico ? (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/75 p-4 text-emerald-950">
              <ShieldCheck className="h-7 w-7 shrink-0 text-emerald-700" />
              <div>
                <p className="text-base font-extrabold text-emerald-900">
                  DOCUMENTO AUTÊNTICO E VÁLIDO
                </p>
                <p className="mt-0.5 text-[11.5px] text-emerald-800">
                  Este documento foi emitido oficialmente através da Plataforma Vértice Escolar e encontra-se ativo no registro da unidade de ensino.
                </p>
              </div>
            </div>
          ) : info.encontrado && !info.valido ? (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950">
              <XCircle className="h-7 w-7 shrink-0 text-amber-700" />
              <div>
                <p className="text-base font-extrabold text-amber-900">
                  DOCUMENTO REVOGADO / SUBSTITUÍDO
                </p>
                <p className="mt-0.5 text-[11.5px] text-amber-800">
                  O código informado consta no histórico, porém este documento foi revogado pela Secretaria Escolar. Solicite uma via atualizada.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 text-rose-950">
              <XCircle className="h-7 w-7 shrink-0 text-rose-700" />
              <div>
                <p className="text-base font-extrabold text-rose-900">
                  DOCUMENTO NÃO LOCALIZADO
                </p>
                <p className="mt-0.5 text-[11.5px] text-rose-800">
                  Não encontramos nenhum documento oficial emitido com o código{" "}
                  <strong className="font-mono">{codigoLimpo || "(vazio)"}</strong>. Confira se houve erro de digitação.
                </p>
              </div>
            </div>
          )}

          {info.encontrado && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-400">
                    <FileCheck2 className="h-3.5 w-3.5 text-[#2D6A4F]" /> Documento &amp; Código
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#1B3A36]">
                    {info.titulo || rotuloTipoDocumento(info.tipo_documento)}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] font-bold text-[#1F3F7A]">
                    {info.codigo_autenticidade}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-[#2D6A4F]" /> Emissão Oficial
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#1B3A36]">
                    {info.emitido_em
                      ? new Date(info.emitido_em).toLocaleString("pt-BR")
                      : "—"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Ano Letivo: <strong>{info.ano_letivo}</strong> • Emitido por{" "}
                    {info.emitido_por_nome || "Secretaria Escolar"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-400">
                  <Building2 className="h-3.5 w-3.5 text-[#2D6A4F]" /> Instituição Emissora
                </p>
                <p className="text-sm font-extrabold text-[#1B3A36]">{info.escola_nome}</p>
                <p className="text-[11px] text-slate-600">
                  {info.escola_razao_social ? `${info.escola_razao_social} • ` : ""}
                  CNPJ: <strong>{info.escola_cnpj || "Não informado"}</strong>
                  {info.escola_inep ? ` • INEP: ${info.escola_inep}` : ""} •{" "}
                  {info.escola_cidade_uf}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-400">
                  <UserCheck className="h-3.5 w-3.5 text-[#2D6A4F]" /> Estudante Titular
                </p>
                <p className="text-sm font-extrabold text-[#1B3A36]">{info.aluno_nome}</p>
                <p className="text-[11px] text-slate-600">
                  RA: <strong className="font-mono">{info.aluno_ra || "—"}</strong> • Turma:{" "}
                  <strong>{info.aluno_turma || "—"}</strong>
                </p>
                {info.resumo_publico && (
                  <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F3F7A] border border-slate-200">
                    {info.resumo_publico}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[10.5px] text-slate-400">
            <span>Proteção LGPD Art. 14 — Apenas dados essenciais de autenticidade são exibidos.</span>
            <Link href="/login" className="font-extrabold text-[#1F3F7A] hover:underline">
              Acessar Vértice →
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
