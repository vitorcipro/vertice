"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Camera,
  ExternalLink,
  ShieldCheck,
  Plus,
  X,
  Lock,
  Eye,
  Stethoscope,
  GraduationCap,
  HeartPulse,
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
  void podeUsarIa;
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [laudosLocais, setLaudosLocais] = useState<any[]>(laudos || []);
  const [formAberto, setFormAberto] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [tipoDoc, setTipoDoc] = useState<"laudo" | "receita">("laudo");
  const [titulo, setTitulo] = useState("");
  const [medico, setMedico] = useState("");
  const [dataDocumento, setDataDocumento] = useState(new Date().toISOString().slice(0, 10));
  const [cid, setCid] = useState("");

  // Controle "Quem vê?" na criação (Família escolhe livremente)
  const [verEscola, setVerEscola] = useState(false);
  const [verClinica, setVerClinica] = useState(true);
  const [verMedico, setVerMedico] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const laudosDoAluno = laudosLocais.filter((l) => {
    if (l.aluno_id !== alunoId || l.ativo === false) return false;
    if (mode === "professor") return Boolean(l.compartilhar_escola);
    if (mode === "profissional") return l.compartilhar_clinica !== false;
    return true;
  });

  const podeEnviar = mode === "pai" || mode === "profissional";

  async function alternarPermissao(
    laudo: any,
    campo: "compartilhar_escola" | "compartilhar_clinica" | "compartilhar_medico"
  ) {
    if (mode !== "pai") return;
    const atual = campo === "compartilhar_clinica" ? laudo[campo] !== false : Boolean(laudo[campo]);
    const novoValor = !atual;
    const key = `${laudo.id}-${campo}`;
    setTogglingKey(key);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("laudos_aluno")
        .update({ [campo]: novoValor })
        .eq("id", laudo.id);
      if (error) {
        onNotify?.("Não foi possível atualizar a permissão: " + error.message);
      } else {
        setLaudosLocais((prev) =>
          prev.map((x) => (x.id === laudo.id ? { ...x, [campo]: novoValor } : x))
        );
        const nomes: Record<string, string> = {
          compartilhar_escola: "Escola",
          compartilhar_clinica: "Psicoterapeuta / Clínica",
          compartilhar_medico: "Médico (Neuro / Psiquiatra)",
        };
        onNotify?.(
          novoValor
            ? `Visualização liberada para: ${nomes[campo]}.`
            : `Documento ocultado para: ${nomes[campo]}.`
        );
        router.refresh();
      }
    } finally {
      setTogglingKey(null);
    }
  }

  async function handleUploadDocumento(e: React.FormEvent) {
    e.preventDefault();
    if (!arquivo || !alunoId) return;
    setEnviando(true);
    try {
      const up = await uploadVerticeDocumento("laudos", alunoId, arquivo);
      if (up.error || !up.secureUrl) {
        onNotify?.(up.error || "Erro ao enviar foto/PDF.");
        return;
      }

      const supabase = createVerticeBrowserClient();
      const labelPadrao = tipoDoc === "receita" ? "Receita Médica" : "Laudo";
      const payload: Record<string, any> = {
        aluno_id: alunoId,
        tipo_documento: tipoDoc,
        titulo: titulo.trim() || `${labelPadrao} — ${arquivo.name.replace(/\.[^.]+$/, "")}`,
        medico_emissor: medico.trim() || null,
        data_documento: dataDocumento || null,
        cid_codigo: tipoDoc === "laudo" ? cid.trim() || null : null,
        url_arquivo: up.secureUrl,
        nome_arquivo: arquivo.name,
        compartilhar_escola: mode === "pai" ? verEscola : false,
        compartilhar_clinica: mode === "pai" ? verClinica : true,
        compartilhar_medico: mode === "pai" ? verMedico : false,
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
        onNotify?.("Erro ao salvar documento: " + error.message);
        return;
      }

      if (data) setLaudosLocais((prev) => [data, ...prev]);
      setArquivo(null);
      setTitulo("");
      setMedico("");
      setCid("");
      setFormAberto(false);
      onNotify?.(`${labelPadrao} anexado(a) com suas permissões de visibilidade!`);
      router.refresh();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs text-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
            <FileText className="h-4 w-4 text-[#5A94D4]" />
            Laudos &amp; Receitas ({laudosDoAluno.length})
          </h3>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            {mode === "pai"
              ? "Fotografe ou anexe o PDF e escolha quem pode ver. Médicos podem acessar se desejarem."
              : mode === "professor"
              ? "Documentos autorizados pela família (LGPD Art. 14)."
              : "Laudos e receitas liberados pela família para acompanhamento clínico."}
          </p>
        </div>

        {podeEnviar && (
          <button
            type="button"
            onClick={() => setFormAberto((v) => !v)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#1F3F7A] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
          >
            {formAberto ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />}
            {formAberto ? "Fechar" : "Foto / PDF"}
          </button>
        )}
      </div>

      {podeEnviar && formAberto && (
        <form
          onSubmit={handleUploadDocumento}
          className="space-y-2.5 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/45 p-3"
        >
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setTipoDoc("laudo")}
              className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-extrabold transition ${
                tipoDoc === "laudo" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
              }`}
            >
              Laudo / Avaliação
            </button>
            <button
              type="button"
              onClick={() => setTipoDoc("receita")}
              className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-extrabold transition ${
                tipoDoc === "receita" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
              }`}
            >
              Receita Médica
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            capture="environment"
            className="hidden"
            onChange={(e) => setArquivo(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#5A94D4] bg-white py-3 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]/40"
          >
            <Camera className="h-4 w-4 text-[#5A94D4]" />
            {arquivo ? `Selecionado: ${arquivo.name}` : "Tirar Foto ou Anexar PDF *"}
          </button>

          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder={
              tipoDoc === "receita"
                ? "Ex.: Receita Neuropediatria — Dez/2026"
                : "Ex.: Laudo Neuropediátrico / Avaliação Neuropsicológica"
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              value={medico}
              onChange={(e) => setMedico(e.target.value)}
              placeholder="Médico(a) + CRM"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
            <input
              type="date"
              value={dataDocumento}
              onChange={(e) => setDataDocumento(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
          </div>

          {tipoDoc === "laudo" && (
            <input
              value={cid}
              onChange={(e) => setCid(e.target.value)}
              placeholder="CID (opcional — ex.: F84.0 / 6A02)"
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
          )}

          {mode === "pai" && (
            <div className="rounded-xl border border-[#5A94D4]/30 bg-white p-2.5 space-y-1.5">
              <p className="flex items-center gap-1 text-[10.5px] font-extrabold uppercase text-[#1F3F7A]">
                <Eye className="h-3.5 w-3.5 text-[#5A94D4]" />
                Quem pode ver este documento? (LGPD Art. 14)
              </p>
              <label className="flex cursor-pointer items-center justify-between text-[11px] font-semibold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <Stethoscope className="h-3.5 w-3.5 text-[#1F3F7A]" />
                  Psicoterapeuta / Equipe Clínica
                </span>
                <input
                  type="checkbox"
                  checked={verClinica}
                  onChange={(e) => setVerClinica(e.target.checked)}
                  className="h-4 w-4 accent-[#1F3F7A]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-[11px] font-semibold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-emerald-700" />
                  Escola (Coordenação / AEE)
                </span>
                <input
                  type="checkbox"
                  checked={verEscola}
                  onChange={(e) => setVerEscola(e.target.checked)}
                  className="h-4 w-4 accent-emerald-700"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-[11px] font-semibold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <HeartPulse className="h-3.5 w-3.5 text-rose-600" />
                  Médico (Neuro / Psiquiatra, se acessar)
                </span>
                <input
                  type="checkbox"
                  checked={verMedico}
                  onChange={(e) => setVerMedico(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={!arquivo || enviando}
            className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white disabled:opacity-50"
          >
            {enviando ? "Enviando arquivo..." : "Salvar Documento"}
          </button>
        </form>
      )}

      {laudosDoAluno.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-3 text-center text-[11px] text-slate-500">
          {mode === "professor"
            ? "Nenhum laudo liberado pela família para a escola. Pela Nota Técnica MEC nº 04/2014, o AEE e as adaptações pedagógicas independem de laudo."
            : `Nenhum laudo ou receita anexado ainda para ${alunoNome}.`}
        </p>
      ) : (
        <div className="space-y-2">
          {laudosDoAluno.map((l) => {
            const ehReceita = l.tipo_documento === "receita";
            const cliAtivo = l.compartilhar_clinica !== false;
            const escAtivo = Boolean(l.compartilhar_escola);
            const medAtivo = Boolean(l.compartilhar_medico);
            return (
              <div
                key={l.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${
                          ehReceita
                            ? "bg-amber-100 text-amber-900"
                            : "bg-[#EAF2FB] text-[#1F3F7A]"
                        }`}
                      >
                        {ehReceita ? "Receita" : "Laudo"}
                      </span>
                      {l.data_documento && (
                        <span className="text-[10px] font-bold text-slate-500">
                          {new Date(l.data_documento + "T12:00:00").toLocaleDateString("pt-BR")}
                        </span>
                      )}
                      {l.cid_codigo && (
                        <span className="rounded-md bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-slate-600 border border-slate-200">
                          CID: {l.cid_codigo}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-extrabold text-[#1F3F7A]">{l.titulo}</p>
                    {l.medico_emissor && (
                      <p className="text-[10.5px] text-slate-600">Emissor: {l.medico_emissor}</p>
                    )}
                  </div>

                  {l.url_arquivo && (
                    <a
                      href={l.url_arquivo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A] border border-slate-200 hover:bg-[#EAF2FB]"
                    >
                      Abrir <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {mode === "pai" && (
                  <div className="border-t border-slate-200/80 pt-2">
                    <p className="mb-1.5 flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500">
                      <Lock className="h-3 w-3" /> Quem vê este documento? (toque para liberar/ocultar)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={togglingKey === `${l.id}-compartilhar_clinica`}
                        onClick={() => alternarPermissao(l, "compartilhar_clinica")}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                          cliAtivo
                            ? "bg-[#1F3F7A] text-white"
                            : "border border-slate-300 bg-white text-slate-500"
                        }`}
                      >
                        {cliAtivo ? "✓ Clínica/Terapeuta" : "Oculto Clínica"}
                      </button>
                      <button
                        type="button"
                        disabled={togglingKey === `${l.id}-compartilhar_escola`}
                        onClick={() => alternarPermissao(l, "compartilhar_escola")}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                          escAtivo
                            ? "bg-emerald-700 text-white"
                            : "border border-slate-300 bg-white text-slate-500"
                        }`}
                      >
                        {escAtivo ? "✓ Escola" : "Oculto Escola"}
                      </button>
                      <button
                        type="button"
                        disabled={togglingKey === `${l.id}-compartilhar_medico`}
                        onClick={() => alternarPermissao(l, "compartilhar_medico")}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                          medAtivo
                            ? "bg-rose-700 text-white"
                            : "border border-slate-300 bg-white text-slate-500"
                        }`}
                      >
                        {medAtivo ? "✓ Médico" : "Oculto Médico"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {mode === "pai" && (
        <p className="flex items-center gap-1 text-[10px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          Somente pai, mãe ou responsável legal decide quem visualiza cada laudo ou receita.
        </p>
      )}
    </section>
  );
}
