"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Upload,
  ExternalLink,
  Save,
  CheckCircle2,
  Lock,
  Scale,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaDocumentacaoLegalCardProps {
  escolaId: string;
  escolaInicial: any;
  userTipo: string;
}

export function EscolaDocumentacaoLegalCard({
  escolaId,
  escolaInicial,
  userTipo,
}: EscolaDocumentacaoLegalCardProps) {
  const router = useRouter();
  const tipo = String(userTipo || "").toLowerCase();
  const podeEditarDocs = ["master", "adm", "admin", "diretor_escola"].includes(tipo);

  const [salvando, setSalvando] = useState(false);
  const [enviandoDoc, setEnviandoDoc] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    razao_social: escolaInicial?.razao_social || "",
    codigo_inep: escolaInicial?.codigo_inep || "",
    inscricao_municipal: escolaInicial?.inscricao_municipal || "",
    mantenedor_nome: escolaInicial?.mantenedor_nome || "",
    mantenedor_cpf: escolaInicial?.mantenedor_cpf || "",
    mantenedor_email: escolaInicial?.mantenedor_email || "",
    mantenedor_telefone: escolaInicial?.mantenedor_telefone || "",
    coordenador_nome: escolaInicial?.coordenador_nome || "",
    ato_autorizacao_numero: escolaInicial?.ato_autorizacao_numero || "",
    ato_autorizacao_orgao: escolaInicial?.ato_autorizacao_orgao || "",
    ato_autorizacao_data: escolaInicial?.ato_autorizacao_data || "",
    portaria_autorizacao_url: escolaInicial?.portaria_autorizacao_url || "",
    alvara_funcionamento_url: escolaInicial?.alvara_funcionamento_url || "",
    regimento_escolar_url: escolaInicial?.regimento_escolar_url || "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function salvarDadosLegais(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditarDocs) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escolas_instituicoes")
        .update({
          razao_social: form.razao_social.trim() || null,
          codigo_inep: form.codigo_inep.trim() || null,
          inscricao_municipal: form.inscricao_municipal.trim() || null,
          mantenedor_nome: form.mantenedor_nome.trim() || null,
          mantenedor_cpf: form.mantenedor_cpf.trim() || null,
          mantenedor_email: form.mantenedor_email.trim() || null,
          mantenedor_telefone: form.mantenedor_telefone.trim() || null,
          coordenador_nome: form.coordenador_nome.trim() || null,
          ato_autorizacao_numero: form.ato_autorizacao_numero.trim() || null,
          ato_autorizacao_orgao: form.ato_autorizacao_orgao.trim() || null,
          ato_autorizacao_data: form.ato_autorizacao_data || null,
        })
        .eq("id", escolaId);

      if (error) {
        alert("Não foi possível salvar os dados regulatórios: " + error.message);
        return;
      }
      notify("Documentação regulatória e dados jurídicos salvos!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function subirDocumento(
    campo: "portaria_autorizacao_url" | "alvara_funcionamento_url" | "regimento_escolar_url",
    file: File | null
  ) {
    if (!file || !podeEditarDocs) return;
    setEnviandoDoc(campo);
    try {
      const up = await uploadVerticeDocumento("institucional", escolaId, file);
      if (!up.secureUrl) {
        alert("Erro ao enviar documento: " + (up.error || "tente novamente."));
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escolas_instituicoes")
        .update({ [campo]: up.secureUrl })
        .eq("id", escolaId);
      if (error) {
        alert("Erro ao vincular documento à escola: " + error.message);
        return;
      }
      setForm((prev) => ({ ...prev, [campo]: up.secureUrl }));
      notify("Documento oficial arquivado com sucesso!");
      router.refresh();
    } finally {
      setEnviandoDoc(null);
    }
  }

  return (
    <form
      onSubmit={salvarDadosLegais}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs text-xs"
    >
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-extrabold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-base font-extrabold text-[#1B3A36]">
            <Scale className="h-4 w-4 text-[#2D6A4F]" />
            Documentação Legal, Autorização de Funcionamento &amp; Alvarás
          </h3>
          <p className="text-[11px] text-slate-500">
            Registro INEP/MEC, mantenedor, portaria de autorização, alvará de funcionamento/AVCB e regimento escolar (sincronizado com a administração Vértice).
          </p>
        </div>

        {!podeEditarDocs ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10.5px] font-extrabold text-amber-900">
            <Lock className="h-3 w-3" /> Edição exclusiva da Direção Escolar
          </span>
        ) : (
          <button
            type="submit"
            disabled={salvando}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-emerald-300" />
            {salvando ? "Salvando..." : "Salvar Documentação Legal"}
          </button>
        )}
      </div>

      {/* Registro Jurídico & MEC/INEP */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block font-bold text-slate-700">Razão Social / Mantenedora</label>
          <input
            disabled={!podeEditarDocs}
            value={form.razao_social}
            onChange={(e) => setForm({ ...form, razao_social: e.target.value })}
            placeholder="Ex.: Instituto Educacional Ltda / Secretaria Municipal"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
        <div>
          <label className="mb-1 block font-bold text-slate-700">Código INEP / MEC</label>
          <input
            disabled={!podeEditarDocs}
            value={form.codigo_inep}
            onChange={(e) => setForm({ ...form, codigo_inep: e.target.value })}
            placeholder="8 dígitos"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 font-mono focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
        <div>
          <label className="mb-1 block font-bold text-slate-700">Inscrição Municipal</label>
          <input
            disabled={!podeEditarDocs}
            value={form.inscricao_municipal}
            onChange={(e) => setForm({ ...form, inscricao_municipal: e.target.value })}
            placeholder="Número CCM / IM"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
      </div>

      {/* Mantenedor & Coordenação */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block font-bold text-slate-700">
            Responsável Legal / Mantenedor
          </label>
          <input
            disabled={!podeEditarDocs}
            value={form.mantenedor_nome}
            onChange={(e) => setForm({ ...form, mantenedor_nome: e.target.value })}
            placeholder="Nome completo do representante legal"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
        <div>
          <label className="mb-1 block font-bold text-slate-700">CPF do Mantenedor</label>
          <input
            disabled={!podeEditarDocs}
            value={form.mantenedor_cpf}
            onChange={(e) => setForm({ ...form, mantenedor_cpf: e.target.value })}
            placeholder="000.000.000-00"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 font-mono focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
        <div>
          <label className="mb-1 block font-bold text-slate-700">Coordenador(a) Pedagógico(a)</label>
          <input
            disabled={!podeEditarDocs}
            value={form.coordenador_nome}
            onChange={(e) => setForm({ ...form, coordenador_nome: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
      </div>

      {/* Portaria / Ato de Autorização */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block font-bold text-slate-700">
            Nº Portaria / Ato de Autorização de Funcionamento
          </label>
          <input
            disabled={!podeEditarDocs}
            value={form.ato_autorizacao_numero}
            onChange={(e) => setForm({ ...form, ato_autorizacao_numero: e.target.value })}
            placeholder="Ex.: Portaria DE nº 142/2024"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
        <div>
          <label className="mb-1 block font-bold text-slate-700">Órgão Expedidor</label>
          <input
            disabled={!podeEditarDocs}
            value={form.ato_autorizacao_orgao}
            onChange={(e) => setForm({ ...form, ato_autorizacao_orgao: e.target.value })}
            placeholder="Ex.: Diretoria de Ensino / SME"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
        <div>
          <label className="mb-1 block font-bold text-slate-700">Data da Publicação (D.O.)</label>
          <input
            type="date"
            disabled={!podeEditarDocs}
            value={form.ato_autorizacao_data}
            onChange={(e) => setForm({ ...form, ato_autorizacao_data: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 focus:bg-white outline-none disabled:opacity-75"
          />
        </div>
      </div>

      {/* Uploads dos Documentos de Funcionamento e Alvarás */}
      <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-3">
        {[
          {
            campo: "portaria_autorizacao_url" as const,
            titulo: "Portaria de Autorização (PDF)",
            sub: "Ato de autorização / credenciamento",
          },
          {
            campo: "alvara_funcionamento_url" as const,
            titulo: "Alvará de Funcionamento / AVCB",
            sub: "Prefeitura, Vigilância Sanitária ou Bombeiros",
          },
          {
            campo: "regimento_escolar_url" as const,
            titulo: "Regimento Escolar / PPP (PDF)",
            sub: "Projeto Político Pedagógico homologado",
          },
        ].map((doc) => {
          const url = form[doc.campo];
          const carregando = enviandoDoc === doc.campo;
          return (
            <div
              key={doc.campo}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/65 p-3.5"
            >
              <div>
                <p className="flex items-center gap-1.5 font-extrabold text-[#1B3A36]">
                  <FileText className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  {doc.titulo}
                </p>
                <p className="mt-0.5 text-[10.5px] text-slate-500">{doc.sub}</p>
              </div>

              <div className="flex items-center gap-1.5">
                {podeEditarDocs && (
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1B3A36] hover:bg-emerald-50">
                    <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
                    {carregando ? "Enviando..." : url ? "Substituir PDF" : "Subir PDF / Foto"}
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      disabled={Boolean(enviandoDoc)}
                      onChange={(e) => subirDocumento(doc.campo, e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                )}

                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-3 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A] hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" /> Abrir
                  </a>
                ) : (
                  !podeEditarDocs && (
                    <span className="text-[10.5px] italic text-slate-400">
                      Aguardando upload pela Direção
                    </span>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>
    </form>
  );
}
