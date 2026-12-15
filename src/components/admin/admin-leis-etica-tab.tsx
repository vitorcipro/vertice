"use client";

import { useState, useRef } from "react";
import {
  BookOpen,
  Lock,
  Plus,
  FileUp,
  ExternalLink,
  Pencil,
  CheckCircle2,
  X,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminLeisEticaTabProps {
  isSuper: boolean;
  adminId: string;
  docsIniciais: any[];
  onAudit: (
    acao: string,
    entidade: string,
    entidadeId: string | null,
    resumo: string,
    antes?: any,
    depois?: any
  ) => Promise<void>;
  onNotify: (msg: string) => void;
}

const TIPO_DOC_LABEL: Record<string, { label: string; cls: string }> = {
  salvaguarda: { label: "Salvaguarda Ética (Camada 0)", cls: "bg-emerald-100 text-emerald-800" },
  lei_norma: { label: "Lei / Norma Oficial", cls: "bg-[#EAF2FB] text-[#1F3F7A]" },
  termo_uso: { label: "Termo de Uso / Privacidade", cls: "bg-amber-100 text-amber-900" },
};

export function AdminLeisEticaTab({
  isSuper,
  adminId,
  docsIniciais,
  onAudit,
  onNotify,
}: AdminLeisEticaTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [docs, setDocs] = useState<any[]>(docsIniciais);
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<any | null>(null);
  const [arquivoPdf, setArquivoPdf] = useState<File | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    codigo: "",
    tipo: "lei_norma" as "salvaguarda" | "lei_norma" | "termo_uso",
    titulo: "",
    descricao: "",
    versao: "1.0",
    url_arquivo: "",
    nome_arquivo: "",
    exigir_novo_aceite: false,
    visivel_profissional: true,
    visivel_familia: true,
    visivel_escola: true,
    ordem: 15,
    ativo: true,
  });

  function abrirNovo(tipoPadrao: "salvaguarda" | "lei_norma" | "termo_uso") {
    setEditando(null);
    setArquivoPdf(null);
    setErro(null);
    setForm({
      codigo: `${tipoPadrao}_${Date.now()}`,
      tipo: tipoPadrao,
      titulo: "",
      descricao: "",
      versao: "1.0",
      url_arquivo: "",
      nome_arquivo: "",
      exigir_novo_aceite: tipoPadrao === "termo_uso",
      visivel_profissional: true,
      visivel_familia: true,
      visivel_escola: true,
      ordem: tipoPadrao === "salvaguarda" ? 5 : 15,
      ativo: true,
    });
    setModalAberto(true);
  }

  function abrirEditar(d: any) {
    setEditando(d);
    setArquivoPdf(null);
    setErro(null);
    setForm({
      codigo: d.codigo || "",
      tipo: d.tipo || "lei_norma",
      titulo: d.titulo || "",
      descricao: d.descricao || "",
      versao: d.versao || "1.0",
      url_arquivo: d.url_arquivo || "",
      nome_arquivo: d.nome_arquivo || "",
      exigir_novo_aceite: Boolean(d.exigir_novo_aceite),
      visivel_profissional: d.visivel_profissional !== false,
      visivel_familia: d.visivel_familia !== false,
      visivel_escola: d.visivel_escola !== false,
      ordem: Number(d.ordem || 10),
      ativo: d.ativo !== false,
    });
    setModalAberto(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuper) return;
    if (!form.titulo.trim() || !form.descricao.trim()) {
      setErro("Preencha título e descrição.");
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      let urlFinal = form.url_arquivo.trim() || null;
      let nomeFinal = form.nome_arquivo.trim() || null;

      if (arquivoPdf) {
        const up = await uploadVerticeDocumento("institucional", "leis_termos", arquivoPdf);
        if (up.error) {
          setErro("Erro ao enviar PDF: " + up.error);
          setSalvando(false);
          return;
        }
        urlFinal = up.secureUrl || null;
        nomeFinal = arquivoPdf.name;
      }

      const supabase = createVerticeBrowserClient();
      const payload = {
        codigo: form.codigo.trim() || `doc_${Date.now()}`,
        tipo: form.tipo,
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim(),
        versao: form.versao.trim() || "1.0",
        url_arquivo: urlFinal,
        nome_arquivo: nomeFinal,
        exigir_novo_aceite: form.exigir_novo_aceite,
        visivel_profissional: form.visivel_profissional,
        visivel_familia: form.visivel_familia,
        visivel_escola: form.visivel_escola,
        ordem: Number(form.ordem || 10),
        ativo: form.ativo,
        atualizado_por: adminId,
        atualizado_em: new Date().toISOString(),
      };

      if (editando) {
        const { data, error } = await supabase
          .from("documentos_legais_saas")
          .update(payload)
          .eq("id", editando.id)
          .select("*")
          .single();

        if (error) {
          setErro(error.message);
          setSalvando(false);
          return;
        }
        if (data) setDocs((prev) => prev.map((x) => (x.id === editando.id ? data : x)));
        await onAudit(
          "editar_documento_legal",
          "documentos_legais_saas",
          editando.id,
          `Atualizou '${payload.titulo}' (v${payload.versao})`,
          editando,
          payload
        );
        onNotify("Documento/regra atualizado e auditado!");
      } else {
        const { data, error } = await supabase
          .from("documentos_legais_saas")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          setErro(error.message);
          setSalvando(false);
          return;
        }
        if (data) setDocs((prev) => [...prev, data]);
        await onAudit(
          "criar_documento_legal",
          "documentos_legais_saas",
          data?.id || null,
          `Adicionou '${payload.titulo}' (${payload.tipo} v${payload.versao})`,
          null,
          payload
        );
        onNotify("Novo documento/regra publicado para os usuários!");
      }

      setModalAberto(false);
    } finally {
      setSalvando(false);
    }
  }

  const salvaguardas = docs.filter((d) => d.tipo === "salvaguarda");
  const leisETermos = docs.filter((d) => d.tipo !== "salvaguarda");

  return (
    <div className="space-y-6">
      {!isSuper && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
          Modo consulta: apenas <strong>Super Admins</strong> podem editar Salvaguardas Éticas ou publicar novos PDFs de Leis e Termos de Uso.
        </div>
      )}

      {/* BLOCO 1: SALVAGUARDAS ÉTICAS & LGPD (CAMADA 0) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1F3F7A]">
              <Lock className="h-4 w-4 text-emerald-700" />
              Salvaguardas Éticas &amp; LGPD Ativas (Camada 0 — Exibidas aos Profissionais)
            </h2>
            <p className="text-[11px] text-slate-500">
              Regras institucionais do Vértice exibidas em modo leitura na aba &quot;Dados da Clínica &amp; Regras Éticas&quot; de cada profissional.
            </p>
          </div>
          {isSuper && (
            <button
              type="button"
              onClick={() => abrirNovo("salvaguarda")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Salvaguarda
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          {salvaguardas.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-[#EAF2FB]/40 p-3.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
                    <Sparkles className="h-3.5 w-3.5 text-[#5A94D4]" />
                    {s.titulo}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                      s.ativo ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {s.ativo ? "Ativa" : "Inativa"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{s.descricao}</p>
              </div>
              {isSuper && (
                <div className="mt-2.5 flex justify-end border-t border-slate-200/60 pt-2">
                  <button
                    type="button"
                    onClick={() => abrirEditar(s)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A] hover:bg-slate-100"
                  >
                    <Pencil className="h-3 w-3" /> Editar texto
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* BLOCO 2: LEIS, NORMAS E TERMOS DE USO (PDFs PARA CONSULTA PERMANENTE) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1F3F7A]">
              <BookOpen className="h-4 w-4 text-[#5A94D4]" />
              Biblioteca de Leis (LGPD / MEC / LBI) &amp; Termos de Uso (PDFs)
            </h2>
            <p className="text-[11px] text-slate-500">
              Suba PDFs oficiais ou links para consulta permanente pelos profissionais, famílias e escolas — e publique novas versões dos Termos de Uso.
            </p>
          </div>
          {isSuper && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => abrirNovo("lei_norma")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white"
              >
                <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
                Adicionar Lei / PDF
              </button>
              <button
                type="button"
                onClick={() => abrirNovo("termo_uso")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1F3F7A]/30 bg-[#EAF2FB] px-3.5 py-2 text-xs font-extrabold text-[#1F3F7A]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Novo Termo de Uso
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2.5 text-xs">
          {leisETermos.map((d) => {
            const meta = TIPO_DOC_LABEL[d.tipo] || TIPO_DOC_LABEL.lei_norma;
            return (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${meta.cls}`}>
                      {meta.label}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                      v{d.versao || "1.0"}
                    </span>
                    {d.exigir_novo_aceite && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                        Exige novo aceite
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-extrabold text-[#1F3F7A]">{d.titulo}</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">{d.descricao}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Visível para:{" "}
                    {[
                      d.visivel_profissional && "Profissionais",
                      d.visivel_familia && "Famílias",
                      d.visivel_escola && "Escolas",
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {d.url_arquivo ? (
                    <a
                      href={d.url_arquivo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                    >
                      Abrir PDF / Lei <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10.5px] font-bold text-amber-800">
                      Sem PDF anexado
                    </span>
                  )}

                  {isSuper && (
                    <button
                      type="button"
                      onClick={() => abrirEditar(d)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1F3F7A] hover:bg-slate-100"
                    >
                      <Pencil className="h-3 w-3" /> Editar / Subir PDF
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* MODAL CRIAR / EDITAR DOCUMENTO LEGAL OU SALVAGUARDA */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                {editando ? "Editar Regra / Documento Legal" : "Novo Documento Legal / Salvaguarda"}
              </h3>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {erro && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                {erro}
              </div>
            )}

            <form onSubmit={handleSalvar} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Tipo</label>
                  <select
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="lei_norma">Lei / Norma Oficial (PDF/Link)</option>
                    <option value="termo_uso">Termo de Uso / Privacidade</option>
                    <option value="salvaguarda">Salvaguarda Ética (Camada 0)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Versão / Ano</label>
                  <input
                    value={form.versao}
                    onChange={(e) => setForm({ ...form, versao: e.target.value })}
                    placeholder="Ex.: 1.1-2027-01"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Título *</label>
                <input
                  required
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ex.: LGPD — Lei nº 13.709/2018 (Art. 14)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Descrição / Texto *</label>
                <textarea
                  required
                  rows={3}
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              {form.tipo !== "salvaguarda" && (
                <div className="space-y-2 rounded-xl border border-dashed border-[#5A94D4]/60 bg-[#EAF2FB]/45 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-[#1F3F7A]">Anexar PDF Oficial (ou informar link)</span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        setArquivoPdf(e.target.files?.[0] || null);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-[#1F3F7A] shadow-2xs"
                    >
                      <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
                      {arquivoPdf ? "Trocar PDF" : "Subir PDF"}
                    </button>
                  </div>
                  {arquivoPdf && (
                    <p className="font-bold text-emerald-700">
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                      PDF selecionado: {arquivoPdf.name}
                    </p>
                  )}
                  <input
                    value={form.url_arquivo}
                    onChange={(e) => setForm({ ...form, url_arquivo: e.target.value })}
                    placeholder="Ou cole o link oficial (https://www.planalto.gov.br/...)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-4 rounded-xl bg-slate-50 p-3">
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.visivel_profissional}
                    onChange={(e) => setForm({ ...form, visivel_profissional: e.target.checked })}
                    className="accent-[#1F3F7A]"
                  />
                  Profissionais
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.visivel_familia}
                    onChange={(e) => setForm({ ...form, visivel_familia: e.target.checked })}
                    className="accent-[#1F3F7A]"
                  />
                  Famílias
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.visivel_escola}
                    onChange={(e) => setForm({ ...form, visivel_escola: e.target.checked })}
                    className="accent-[#1F3F7A]"
                  />
                  Escolas
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.ativo}
                    onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                    className="accent-[#1F3F7A]"
                  />
                  Ativo
                </label>
              </div>

              {form.tipo === "termo_uso" && (
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <input
                    type="checkbox"
                    checked={form.exigir_novo_aceite}
                    onChange={(e) => setForm({ ...form, exigir_novo_aceite: e.target.checked })}
                    className="accent-[#1F3F7A]"
                  />
                  <span className="font-bold text-amber-950">
                    Sinalizar como atualização que exige novo aceite dos usuários
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white disabled:opacity-50"
                >
                  {salvando ? "Salvando..." : "Salvar e Publicar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
