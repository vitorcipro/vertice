"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  FileUp,
  Plus,
  Sparkles,
  CheckCircle2,
  X,
  Lock,
  School,
  ExternalLink,
  Archive,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { podeEmitirLaudoDiagnostico } from "@/lib/vertice-conselhos";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface LaudoAlunoItem {
  id: string;
  aluno_id: string;
  titulo: string;
  tipo_documento?: string | null;
  cid_codigo?: string | null;
  diagnostico_resumo?: string | null;
  medico_emissor?: string | null;
  crm_emissor?: string | null;
  data_emissao?: string | null;
  arquivo_url: string;
  arquivo_nome?: string | null;
  resumo_ia?: string | null;
  recomendacoes_pedagogicas?: string | null;
  compartilhar_escola: boolean;
  ativo: boolean;
  criado_em?: string;
}

interface LaudosMedicosCardProps {
  alunoId: string;
  alunoNome: string;
  possuiLaudoAtual?: boolean;
  urlLaudoLegado?: string | null;
  laudosIniciais: LaudoAlunoItem[];
  usuarioAtualId: string;
  profissionalAtual?: {
    nome_completo?: string | null;
    especialidade?: string | null;
    registro_conselho?: string | null;
  } | null;
  podeAnexar?: boolean;
}

const TIPOS_DOC_LABELS: Record<string, string> = {
  laudo_medico: "Laudo Médico",
  avaliacao_neuropsicologica: "Avaliação Neuropsicológica",
  relatorio_clinico: "Relatório Clínico / Especialista",
  outro: "Outro Documento Clínico",
};

function usuarioEhMedico(prof?: { especialidade?: string | null; registro_conselho?: string | null } | null): boolean {
  const reg = (prof?.registro_conselho || "").toUpperCase();
  const esp = (prof?.especialidade || "").toLowerCase();
  return (
    reg.includes("CRM") ||
    esp.includes("médic") ||
    esp.includes("medic") ||
    esp.includes("neuropediatr") ||
    esp.includes("psiquiatr") ||
    esp.includes("pediatr")
  );
}

export function LaudosMedicosCard({
  alunoId,
  alunoNome,
  possuiLaudoAtual = false,
  urlLaudoLegado = null,
  laudosIniciais,
  usuarioAtualId,
  profissionalAtual,
  podeAnexar: podeAnexarProp = true,
}: LaudosMedicosCardProps) {
  const podeEmitirConselho = podeEmitirLaudoDiagnostico(profissionalAtual?.registro_conselho);
  const podeAnexar = Boolean(podeAnexarProp) && podeEmitirConselho;
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const ehMedico = usuarioEhMedico(profissionalAtual);

  const [laudos, setLaudos] = useState<LaudoAlunoItem[]>(
    Array.isArray(laudosIniciais) ? laudosIniciais : []
  );
  const [mostrarHistorico, setMostrarHistorico] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [lendoIa, setLendoIa] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const hojeIso = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    titulo: "Laudo Médico",
    tipo_documento: "laudo_medico",
    cid_codigo: "",
    diagnostico_resumo: "",
    medico_emissor: ehMedico ? profissionalAtual?.nome_completo || "" : "",
    crm_emissor: ehMedico ? profissionalAtual?.registro_conselho || "" : "",
    data_emissao: hojeIso,
    resumo_ia: "",
    recomendacoes_pedagogicas: "",
    compartilhar_escola: false, // LGPD Art. 14 + Nota Técnica MEC 04/2014: bloqueado por padrão
    arquivo_url: "",
    arquivo_nome: "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  function abrirNovoModal() {
    setEditandoId(null);
    setArquivo(null);
    setErroForm(null);
    setForm({
      titulo: "Laudo Médico",
      tipo_documento: "laudo_medico",
      cid_codigo: "",
      diagnostico_resumo: "",
      medico_emissor: ehMedico ? profissionalAtual?.nome_completo || "" : "",
      crm_emissor: ehMedico ? profissionalAtual?.registro_conselho || "" : "",
      data_emissao: hojeIso,
      resumo_ia: "",
      recomendacoes_pedagogicas: "",
      compartilhar_escola: false,
      arquivo_url: "",
      arquivo_nome: "",
    });
    setModalAberto(true);
  }

  function abrirEditarModal(l: LaudoAlunoItem) {
    setEditandoId(l.id);
    setArquivo(null);
    setErroForm(null);
    setForm({
      titulo: l.titulo || "Laudo Médico",
      tipo_documento: l.tipo_documento || "laudo_medico",
      cid_codigo: l.cid_codigo || "",
      diagnostico_resumo: l.diagnostico_resumo || "",
      medico_emissor: l.medico_emissor || "",
      crm_emissor: l.crm_emissor || "",
      data_emissao: l.data_emissao || hojeIso,
      resumo_ia: l.resumo_ia || "",
      recomendacoes_pedagogicas: l.recomendacoes_pedagogicas || "",
      compartilhar_escola: Boolean(l.compartilhar_escola),
      arquivo_url: l.arquivo_url || "",
      arquivo_nome: l.arquivo_nome || "",
    });
    setModalAberto(true);
  }

  async function handleLerComIa() {
    if (!arquivo) {
      setErroForm("Selecione primeiro o PDF ou foto do laudo para a IA fazer a leitura.");
      return;
    }
    setLendoIa(true);
    setErroForm(null);
    try {
      const fd = new FormData();
      fd.append("file", arquivo);
      fd.append("alunoNome", alunoNome);

      const res = await fetch("/api/laudos/extrair", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErroForm(data.error || "Não foi possível ler o arquivo com IA.");
        return;
      }

      setForm((prev) => ({
        ...prev,
        titulo: data.titulo || prev.titulo,
        cid_codigo: data.cid_codigo || prev.cid_codigo,
        diagnostico_resumo: data.diagnostico_resumo || prev.diagnostico_resumo,
        medico_emissor: data.medico_emissor || prev.medico_emissor,
        crm_emissor: data.crm_emissor || prev.crm_emissor,
        data_emissao: data.data_emissao || prev.data_emissao,
        resumo_ia: data.resumo_ia || prev.resumo_ia,
        recomendacoes_pedagogicas:
          data.recomendacoes_pedagogicas || prev.recomendacoes_pedagogicas,
      }));
      notify("Laudo lido pela IA! Revise os campos preenchidos antes de salvar.");
    } catch {
      setErroForm("Erro de conexão ao ler o laudo com IA.");
    } finally {
      setLendoIa(false);
    }
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (!arquivo && !form.arquivo_url) {
      setErroForm("Anexe o arquivo do laudo (PDF ou Foto) antes de salvar.");
      return;
    }

    setSalvando(true);
    setErroForm(null);

    try {
      let arquivoUrl = form.arquivo_url;
      let arquivoNome = form.arquivo_nome;

      if (arquivo) {
        const up = await uploadVerticeDocumento("laudos", alunoId, arquivo);
        if (up.error) {
          setErroForm("Erro ao enviar arquivo: " + up.error);
          setSalvando(false);
          return;
        }
        arquivoUrl = up.secureUrl || "";
        arquivoNome = arquivo.name;
      }

      const supabase = createVerticeBrowserClient();
      const payload = {
        aluno_id: alunoId,
        titulo: form.titulo.trim() || "Laudo Médico",
        tipo_documento: form.tipo_documento || "laudo_medico",
        cid_codigo: form.cid_codigo.trim() || null,
        diagnostico_resumo: form.diagnostico_resumo.trim() || null,
        medico_emissor: form.medico_emissor.trim() || null,
        crm_emissor: form.crm_emissor.trim() || null,
        data_emissao: form.data_emissao || hojeIso,
        arquivo_url: arquivoUrl,
        arquivo_nome: arquivoNome || null,
        resumo_ia: form.resumo_ia.trim() || null,
        recomendacoes_pedagogicas: form.recomendacoes_pedagogicas.trim() || null,
        compartilhar_escola: form.compartilhar_escola,
        ativo: true,
        atualizado_em: new Date().toISOString(),
      };

      if (editandoId) {
        const { data, error } = await supabase
          .from("laudos_aluno")
          .update(payload)
          .eq("id", editandoId)
          .select("*")
          .single();

        if (error) {
          setErroForm(
            error.message.includes("does not exist")
              ? "Tabela laudos_aluno ainda não existe no Supabase. Rode o SQL 28 primeiro."
              : error.message
          );
          setSalvando(false);
          return;
        }

        if (data) {
          setLaudos((prev) => prev.map((item) => (item.id === editandoId ? data : item)));
        }
        notify("Laudo atualizado com sucesso!");
      } else {
        const { data, error } = await supabase
          .from("laudos_aluno")
          .insert({
            ...payload,
            criado_por: usuarioAtualId || null,
          })
          .select("*")
          .single();

        if (error) {
          setErroForm(
            error.message.includes("does not exist")
              ? "Tabela laudos_aluno ainda não existe no Supabase. Rode o SQL 28 primeiro."
              : error.message
          );
          setSalvando(false);
          return;
        }

        if (data) {
          setLaudos((prev) => [data, ...prev]);
        }

        // Atualiza automaticamente a ficha do aluno para Via B (Com Laudo) se ainda estava Via A
        try {
          const updateAluno: Record<string, any> = { url_laudo: arquivoUrl };
          if (!possuiLaudoAtual && form.tipo_documento === "laudo_medico") {
            updateAluno.possui_laudo = true;
            updateAluno.via_entrada = "via_b_com_laudo";
          }
          await supabase.from("alunos").update(updateAluno).eq("id", alunoId);
        } catch {
          // Profissional de equipe pode não ter permissão de UPDATE em alunos (RLS) — ok!
        }

        notify("Laudo anexado com segurança (LGPD Art. 14)!");
      }

      setModalAberto(false);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function handleArquivar(laudo: LaudoAlunoItem) {
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("laudos_aluno")
      .update({ ativo: false, atualizado_em: new Date().toISOString() })
      .eq("id", laudo.id);

    if (!error) {
      setLaudos((prev) =>
        prev.map((item) => (item.id === laudo.id ? { ...item, ativo: false } : item))
      );
      notify(`Documento "${laudo.titulo}" movido para o histórico.`);
      router.refresh();
    }
  }

  const ativos = laudos.filter((l) => l.ativo);
  const inativos = laudos.filter((l) => !l.ativo);

  return (
    <section className="rounded-2xl border-2 border-[#5A94D4]/45 bg-gradient-to-br from-[#EAF2FB]/60 via-white to-indigo-50/35 p-5 shadow-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1F3F7A] text-white shadow-2xs">
            <ShieldCheck className="h-4 w-4 text-[#A99BE8]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                Laudos Médicos &amp; Avaliações Clínicas
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                  ativos.length > 0 || urlLaudoLegado
                    ? "bg-indigo-100 text-indigo-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {ativos.length > 0
                  ? `${ativos.length} documento${ativos.length > 1 ? "s" : ""} anexado${ativos.length > 1 ? "s" : ""}`
                  : urlLaudoLegado
                  ? "1 laudo anexado"
                  : "Nenhum laudo anexado"}
              </span>
            </div>
            <p className="text-[11px] text-[#575755]">
              Armazenamento privado (LGPD Art. 14). A IA usa a síntese do laudo para qualificar sugestões; a Escola só vê se você autorizar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inativos.length > 0 && (
            <button
              type="button"
              onClick={() => setMostrarHistorico((v) => !v)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
            >
              {mostrarHistorico ? "Ocultar histórico" : `Histórico (${inativos.length})`}
            </button>
          )}
          {podeAnexar && (
            <button
              type="button"
              onClick={abrirNovoModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
              Anexar Laudo / Avaliação
            </button>
          )}
        </div>
      </div>

      {/* Lista de Laudos Ativos */}
      {ativos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#5A94D4]/45 bg-white/85 p-4 text-xs text-slate-600">
          {urlLaudoLegado ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold text-[#1F3F7A]">
                Existe um arquivo de laudo vinculado anteriormente a esta ficha.
              </p>
              <a
                href={urlLaudoLegado}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3 py-1.5 text-xs font-extrabold text-white hover:opacity-95"
              >
                <FileText className="h-3.5 w-3.5" />
                Abrir Laudo (PDF/Foto)
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <p>
              Nenhum laudo ou avaliação anexado ainda para <strong>{alunoNome}</strong>. Médicos (CRM), coordenadores do PEI ou a família podem subir o PDF/foto aqui — inclusive com leitura automática pela IA.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {ativos.map((l) => (
            <div
              key={l.id}
              className="flex flex-col justify-between rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-[#1F3F7A]">{l.titulo}</span>
                      {l.cid_codigo && (
                        <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                          CID: {l.cid_codigo}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">
                      {TIPOS_DOC_LABELS[l.tipo_documento || "laudo_medico"] || "Documento Clínico"}
                      {l.data_emissao
                        ? ` • ${new Date(l.data_emissao + "T12:00:00").toLocaleDateString("pt-BR")}`
                        : ""}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      l.compartilhar_escola
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {l.compartilhar_escola ? (
                      <>
                        <School className="h-3 w-3" />
                        Autorizado p/ Escola
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        Clínica &amp; Família
                      </>
                    )}
                  </span>
                </div>

                {l.diagnostico_resumo && (
                  <p className="mt-2 rounded-xl bg-[#EAF2FB]/65 px-3 py-2 text-xs font-semibold text-[#1F3F7A]">
                    {l.diagnostico_resumo}
                  </p>
                )}

                {l.resumo_ia && (
                  <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/40 px-3 py-2 text-[11px] leading-relaxed text-slate-700">
                    <span className="mb-0.5 flex items-center gap-1 font-extrabold text-indigo-800">
                      <Sparkles className="h-3 w-3" />
                      Síntese Clínica (base para o Agente IA):
                    </span>
                    {l.resumo_ia}
                  </div>
                )}

                {l.recomendacoes_pedagogicas && (
                  <p className="mt-2 text-[11px] text-slate-600">
                    <strong className="text-[#1F3F7A]">Recomendações pedagógicas:</strong>{" "}
                    {l.recomendacoes_pedagogicas}
                  </p>
                )}

                {(l.medico_emissor || l.crm_emissor) && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    <strong>Emissor:</strong> {l.medico_emissor || "Especialista"}
                    {l.crm_emissor ? ` (${l.crm_emissor})` : ""}
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                <a
                  href={l.arquivo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3F7A] px-3 py-1.5 font-extrabold text-white hover:opacity-95"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Abrir Laudo Original (PDF/Foto)
                  <ExternalLink className="h-3 w-3" />
                </a>

                {podeAnexar && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => abrirEditarModal(l)}
                      title="Editar dados do laudo"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1F3F7A]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArquivar(l)}
                      title="Arquivar laudo"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Histórico */}
      {mostrarHistorico && inativos.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs">
          <p className="mb-2 font-bold text-slate-600">Documentos Arquivados</p>
          <div className="space-y-1.5">
            {inativos.map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600"
              >
                <span>
                  <strong>{l.titulo}</strong> {l.cid_codigo ? `(${l.cid_codigo})` : ""}
                </span>
                <a
                  href={l.arquivo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#1F3F7A] hover:underline"
                >
                  Abrir arquivo
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL ANEXAR / EDITAR LAUDO */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#1F3F7A]" />
                <h3 className="text-base font-extrabold text-[#1F3F7A]">
                  {editandoId ? "Editar Laudo / Avaliação" : `Anexar Laudo / Avaliação — ${alunoNome}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {erroForm && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {erroForm}
              </div>
            )}

            <form onSubmit={handleSalvar} className="space-y-3 text-xs">
              {/* Upload + Leitura Automática pela IA */}
              <div className="rounded-xl border border-dashed border-[#5A94D4]/60 bg-[#EAF2FB]/45 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#1F3F7A]">
                      Arquivo do Laudo (PDF ou Foto) *
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Selecione o documento e, se desejar, clique em <strong>Ler Laudo com IA</strong> para preencher os campos abaixo.
                    </p>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => {
                      setArquivo(e.target.files?.[0] || null);
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1F3F7A] shadow-2xs hover:bg-[#EAF2FB]"
                    >
                      <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
                      {arquivo ? "Trocar arquivo" : "Selecionar PDF / Foto"}
                    </button>
                    {arquivo && (
                      <button
                        type="button"
                        disabled={lendoIa}
                        onClick={handleLerComIa}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {lendoIa ? "Lendo com IA..." : "Ler Laudo com IA"}
                      </button>
                    )}
                  </div>
                </div>

                {arquivo ? (
                  <p className="mt-2 font-bold text-emerald-700">
                    Arquivo selecionado: {arquivo.name}
                  </p>
                ) : form.arquivo_url ? (
                  <p className="mt-2 text-[11px] font-semibold text-[#1F3F7A]">
                    Arquivo atual: {form.arquivo_nome || "laudo.pdf"}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Título do Documento *</label>
                  <input
                    required
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                    placeholder="Ex.: Laudo Neuropediátrico"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Tipo de Documento</label>
                  <select
                    value={form.tipo_documento}
                    onChange={(e) => setForm({ ...form, tipo_documento: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="laudo_medico">Laudo Médico (CRM)</option>
                    <option value="avaliacao_neuropsicologica">Avaliação Neuropsicológica</option>
                    <option value="relatorio_clinico">Relatório Clínico / Especialista</option>
                    <option value="outro">Outro Documento</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">CID (se houver)</label>
                  <input
                    value={form.cid_codigo}
                    onChange={(e) => setForm({ ...form, cid_codigo: e.target.value })}
                    placeholder="Ex.: F90.0 / 6A02"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-slate-700">Conclusão / Diagnóstico</label>
                  <input
                    value={form.diagnostico_resumo}
                    onChange={(e) => setForm({ ...form, diagnostico_resumo: e.target.value })}
                    placeholder="Ex.: TDAH Combinado e Transtorno Específico da Leitura"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Médico / Especialista</label>
                  <input
                    value={form.medico_emissor}
                    onChange={(e) => setForm({ ...form, medico_emissor: e.target.value })}
                    placeholder="Ex.: Dra. Antônia Silva"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">CRM / Registro</label>
                  <input
                    value={form.crm_emissor}
                    onChange={(e) => setForm({ ...form, crm_emissor: e.target.value })}
                    placeholder="Ex.: CRM-SP 123456"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Data de Emissão</label>
                  <input
                    type="date"
                    value={form.data_emissao}
                    onChange={(e) => setForm({ ...form, data_emissao: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Síntese Clínica (usada pelo Agente IA para qualificar sugestões)
                </label>
                <textarea
                  rows={3}
                  value={form.resumo_ia}
                  onChange={(e) => setForm({ ...form, resumo_ia: e.target.value })}
                  placeholder="Resumo objetivo dos achados clínicos do documento..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Recomendações Pedagógicas / Adaptações (sem CID)
                </label>
                <textarea
                  rows={2}
                  value={form.recomendacoes_pedagogicas}
                  onChange={(e) =>
                    setForm({ ...form, recomendacoes_pedagogicas: e.target.value })
                  }
                  placeholder="Ex.: Tempo adicional em avaliações, apoio visual e leitura mediada..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              {/* Controle LGPD de visibilidade para a Escola (desmarcado por padrão) */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input
                  type="checkbox"
                  checked={form.compartilhar_escola}
                  onChange={(e) =>
                    setForm({ ...form, compartilhar_escola: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded accent-[#1F3F7A]"
                />
                <span>
                  <strong className="block text-[#1F3F7A]">
                    Autorizar visualização deste laudo pela Escola (LGPD Art. 14 / Nota Técnica MEC 04/2014)
                  </strong>
                  <span className="text-[11px] text-slate-600">
                    Por padrão, o laudo completo fica restrito à Família, Coordenação do PEI e Equipe Multidisciplinar. Marque apenas se houver autorização expressa dos responsáveis.
                  </span>
                </span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {salvando ? "Salvando..." : "Salvar Laudo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
