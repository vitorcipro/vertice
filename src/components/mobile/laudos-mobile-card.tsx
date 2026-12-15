"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  FileUp,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Loader2,
  Plus,
  X,
  Lock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface LaudosMobileCardProps {
  mode: "pai" | "professor" | "profissional";
  alunoId: string;
  alunoNome: string;
  userId: string;
  laudos: any[];
  podeUsarIa?: boolean;
  onNotify?: (msg: string) => void;
}

export function LaudosMobileCard({
  mode,
  alunoId,
  alunoNome,
  userId,
  laudos,
  podeUsarIa = false,
  onNotify,
}: LaudosMobileCardProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [laudosLocais, setLaudosLocais] = useState<any[]>(laudos || []);
  const [formAberto, setFormAberto] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [titulo, setTitulo] = useState("");
  const [medico, setMedico] = useState("");
  const [cid, setCid] = useState("");
  const [compartilharEscolaNovo, setCompartilharEscolaNovo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [extraindoId, setExtraindoId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const laudosDoAluno = laudosLocais.filter((l) => {
    if (l.aluno_id !== alunoId || l.ativo === false) return false;
    if (mode === "professor") return Boolean(l.compartilhar_escola);
    return true;
  });

  const podeEnviar = mode === "pai" || mode === "profissional";

  async function handleAlternarEscola(laudo: any) {
    if (mode !== "pai") return;
    const novoValor = !laudo.compartilhar_escola;
    setTogglingId(laudo.id);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("laudos_aluno")
        .update({ compartilhar_escola: novoValor })
        .eq("id", laudo.id);

      if (error) {
        onNotify?.("Não foi possível atualizar a permissão: " + error.message);
      } else {
        setLaudosLocais((prev) =>
          prev.map((x) => (x.id === laudo.id ? { ...x, compartilhar_escola: novoValor } : x))
        );
        onNotify?.(
          novoValor
            ? "Visualização deste laudo liberada para a Escola."
            : "Laudo voltou a ficar sigiloso (oculto para a Escola)."
        );
        router.refresh();
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function handleUploadLaudo(e: React.FormEvent) {
    e.preventDefault();
    if (!arquivo || !alunoId) return;
    setEnviando(true);
    try {
      const up = await uploadVerticeDocumento("laudos", alunoId, arquivo);
      if (up.error || !up.secureUrl) {
        onNotify?.(up.error || "Erro ao subir arquivo do laudo.");
        setEnviando(false);
        return;
      }

      const supabase = createVerticeBrowserClient();
      const payload: Record<string, any> = {
        aluno_id: alunoId,
        titulo: titulo.trim() || `Laudo — ${arquivo.name.replace(/\.[^.]+$/, "")}`,
        medico_emissor: medico.trim() || null,
        cid_codigo: cid.trim() || null,
        url_arquivo: up.secureUrl,
        nome_arquivo: arquivo.name,
        compartilhar_escola: mode === "pai" ? compartilharEscolaNovo : false,
        ativo: true,
        enviado_por: userId || null,
        enviado_por_papel: mode,
      };

      const { data, error } = await supabase
        .from("laudos_aluno")
        .insert(payload)
        .select("*")
        .single();

      if (error) {
        onNotify?.("Erro ao salvar laudo: " + error.message);
      } else {
        if (data) setLaudosLocais((prev) => [data, ...prev]);
        setFormAberto(false);
        setArquivo(null);
        setTitulo("");
        setMedico("");
        setCid("");
        setCompartilharEscolaNovo(false);
        onNotify?.("Laudo anexado com segurança (LGPD Art. 14)!");
        router.refresh();
      }
    } finally {
      setEnviando(false);
    }
  }

  async function handleExtrairIa(laudo: any) {
    if (!podeUsarIa || !laudo?.id) return;
    setExtraindoId(laudo.id);
    try {
      const res = await fetch("/api/laudos/extrair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ laudoId: laudo.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.(data?.error || "Não foi possível analisar o laudo com IA agora.");
      } else {
        if (data?.laudo) {
          setLaudosLocais((prev) => prev.map((x) => (x.id === laudo.id ? data.laudo : x)));
        }
        onNotify?.("Resumo clínico e recomendações extraídos com IA!");
        router.refresh();
      }
    } finally {
      setExtraindoId(null);
    }
  }

  return (
    <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-3.5 text-xs shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FileText className="h-4 w-4 text-[#1F3F7A]" />
          <p className="font-extrabold text-[#1F3F7A]">
            {mode === "professor"
              ? `Laudos Liberados pela Família (${laudosDoAluno.length})`
              : `Laudos Médicos (${laudosDoAluno.length})`}
          </p>
        </div>

        {podeEnviar && (
          <button
            type="button"
            onClick={() => setFormAberto((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
          >
            {formAberto ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
            {formAberto ? "Fechar" : "Anexar"}
          </button>
        )}
      </div>

      {/* Formulário compacto de upload (Família e Profissional/Apoio) */}
      {podeEnviar && formAberto && (
        <form
          onSubmit={handleUploadLaudo}
          className="mt-3 space-y-2.5 rounded-xl border border-dashed border-[#5A94D4]/55 bg-[#EAF2FB]/45 p-3"
        >
          <p className="text-[11px] font-extrabold text-[#1F3F7A]">
            Anexar Laudo de {alunoNome} (Foto ou PDF)
          </p>

          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,image/*"
            className="hidden"
            onChange={(e) => setArquivo(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-white py-2 text-[11px] font-extrabold text-[#1F3F7A]"
          >
            <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
            {arquivo ? arquivo.name : "Escolher Foto ou PDF do Laudo"}
          </button>

          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título (ex.: Laudo Neuropediátrico)"
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              value={medico}
              onChange={(e) => setMedico(e.target.value)}
              placeholder="Médico / CRM (opc.)"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
            <input
              value={cid}
              onChange={(e) => setCid(e.target.value)}
              placeholder="CID (opc., ex. F90.0)"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
          </div>

          {mode === "pai" && (
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <span className="text-[10.5px] font-bold text-[#1F3F7A]">
                Autorizar visualização pela Escola?
              </span>
              <input
                type="checkbox"
                checked={compartilharEscolaNovo}
                onChange={(e) => setCompartilharEscolaNovo(e.target.checked)}
                className="h-4 w-4 accent-[#1F3F7A]"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={!arquivo || enviando}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white disabled:opacity-50"
          >
            {enviando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {enviando ? "Enviando com criptografia..." : "Salvar Laudo"}
          </button>
        </form>
      )}

      {/* Lista de Laudos */}
      <div className="mt-2.5 space-y-2">
        {laudosDoAluno.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-500">
            {mode === "professor"
              ? "Nenhum laudo liberado pela família para a escola. Pela Nota Técnica MEC nº 04/2014, o AEE e as adaptações pedagógicas independem de laudo clínico."
              : "Nenhum laudo anexado ainda."}
          </p>
        ) : (
          laudosDoAluno.map((l) => (
            <div
              key={l.id}
              className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/75 p-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold text-[#1F3F7A]">
                    {l.titulo || l.nome_arquivo || "Laudo Médico"}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {l.medico_emissor ? `${l.medico_emissor} • ` : ""}
                    {l.cid_codigo ? `CID: ${l.cid_codigo} • ` : ""}
                    {l.criado_em ? new Date(l.criado_em).toLocaleDateString("pt-BR") : ""}
                  </p>
                </div>

                {l.url_arquivo && (
                  <a
                    href={l.url_arquivo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[10px] font-extrabold text-white"
                  >
                    Abrir <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {l.resumo_ia && (
                <p className="rounded-lg bg-white p-2 text-[10.5px] leading-relaxed text-slate-700 border border-slate-200/70">
                  {l.resumo_ia}
                </p>
              )}

              {/* Chavinha LGPD Art. 14 EXCLUSIVA para os Pais autorizarem ou revogarem a Escola */}
              {mode === "pai" && (
                <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                  <span className="flex items-center gap-1 text-[10px] font-bold text-[#1F3F7A]">
                    {l.compartilhar_escola ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    {l.compartilhar_escola
                      ? "Visível para a Escola (autorizado)"
                      : "Sigiloso (oculto para a Escola)"}
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(l.compartilhar_escola)}
                    disabled={togglingId === l.id}
                    onClick={() => handleAlternarEscola(l)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${
                      l.compartilhar_escola ? "bg-emerald-600" : "bg-slate-300"
                    }`}
                    title="Autorizar ou ocultar visualização deste laudo pela Escola"
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                        l.compartilhar_escola ? "translate-x-4.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              )}

              {/* Botão Ler com IA EXCLUSIVO para Profissional Coordenador (NUNCA no Plano Gratuito!) */}
              {mode === "profissional" && podeUsarIa && !l.resumo_ia && (
                <div className="flex justify-end border-t border-slate-200/70 pt-1.5">
                  <button
                    type="button"
                    disabled={extraindoId === l.id}
                    onClick={() => handleExtrairIa(l)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-extrabold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
                  >
                    {extraindoId === l.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    {extraindoId === l.id ? "Analisando..." : "Extrair Resumo com IA"}
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
