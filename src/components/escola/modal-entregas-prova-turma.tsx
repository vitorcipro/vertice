"use client";

import { useState, useEffect, useMemo } from "react";
import {
  X,
  Save,
  Upload,
  ScanLine,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Eye,
  EyeOff,
  FileCheck2,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import { recalcularBoletimPelasAtividades } from "@/lib/escola-boletim-calc";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ModalEntregasProvaProps {
  lote: any | null;
  alunosTurma: any[];
  escolaId: string;
  turmaId: string;
  disciplina: string;
  anoLetivo: number;
  qtdPeriodos: number;
  userId: string;
  podeLancar: boolean;
  onClose: () => void;
  onUpdated: (msg: string) => void;
}

interface ItemScannerOcr {
  tempId: string;
  file: File;
  previewUrl: string;
  alunoId: string;
  nomeLido: string;
  notaLida: string;
  confianca: "alta" | "media" | "baixa";
  observacaoOcr: string;
}

export function ModalEntregasProvaTurma({
  lote,
  alunosTurma,
  escolaId,
  turmaId,
  disciplina,
  anoLetivo,
  qtdPeriodos,
  userId,
  podeLancar,
  onClose,
  onUpdated,
}: ModalEntregasProvaProps) {
  const [registros, setRegistros] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [visivelAlunoCorrigida, setVisivelAlunoCorrigida] = useState<boolean>(false);

  // Estado editável por aluno
  const [edicaoMap, setEdicaoMap] = useState<
    Record<
      string,
      {
        id?: string;
        nota: string;
        status_entrega: "pendente" | "entregue" | "avaliado";
        observacoes: string;
        arquivo_corrigido_url: string | null;
        arquivo_entrega_aluno_url: string | null;
        entregue_em: string | null;
      }
    >
  >({});

  // Digitalização em lote (Scanner -> OCR -> Conferência Humana)
  const [lendoScanner, setLendoScanner] = useState(false);
  const [progressoOcr, setProgressoOcr] = useState("");
  const [itensOcr, setItensOcr] = useState<ItemScannerOcr[]>([]);
  const [subindoIndividualId, setSubindoIndividualId] = useState<string | null>(null);

  const valorMaximo = Math.max(1, Number(lote?.valor_maximo || 10));
  const pesoAtividade = Math.max(0.1, Number(lote?.peso || 1));

  useEffect(() => {
    if (!lote) return;
    let ativo = true;
    setCarregando(true);
    setItensOcr([]);

    const supabase = createVerticeBrowserClient();
    const query = lote.origem_lote_id
      ? supabase
          .from("escola_provas_trabalhos")
          .select("*")
          .eq("origem_lote_id", lote.origem_lote_id)
      : supabase
          .from("escola_provas_trabalhos")
          .select("*")
          .eq("turma_id", turmaId)
          .eq("disciplina", disciplina)
          .eq("titulo", lote.titulo);

    query.then(({ data }) => {
      if (!ativo) return;
      const list = data || [];
      setRegistros(list);
      setVisivelAlunoCorrigida(Boolean(list.some((r: any) => r.visivel_aluno_corrigida)));

      const byAluno = new Map(list.map((r: any) => [String(r.aluno_id), r]));
      const nextMap: Record<string, any> = {};
      for (const al of alunosTurma) {
        const reg = byAluno.get(String(al.id));
        nextMap[al.id] = {
          id: reg?.id,
          nota: reg?.nota === null || reg?.nota === undefined ? "" : String(reg.nota),
          status_entrega: reg?.status_entrega || (reg?.nota !== null && reg?.nota !== undefined ? "avaliado" : "pendente"),
          observacoes: reg?.observacoes || "",
          arquivo_corrigido_url: reg?.arquivo_corrigido_url || null,
          arquivo_entrega_aluno_url: reg?.arquivo_entrega_aluno_url || null,
          entregue_em: reg?.entregue_em || null,
        };
      }
      setEdicaoMap(nextMap);
      setCarregando(false);
    });

    return () => {
      ativo = false;
    };
  }, [lote, alunosTurma, turmaId, disciplina]);

  const resumo = useMemo(() => {
    let entregues = 0;
    let avaliadas = 0;
    for (const al of alunosTurma) {
      const it = edicaoMap[al.id];
      if (!it) continue;
      if (it.status_entrega === "entregue") entregues++;
      if (it.status_entrega === "avaliado" || it.nota !== "") avaliadas++;
    }
    return {
      total: alunosTurma.length,
      entregues: entregues + avaliadas,
      avaliadas,
    };
  }, [alunosTurma, edicaoMap]);

  if (!lote) return null;

  // --- UPLOAD DE PROVA CORRIGIDA INDIVIDUAL ---
  async function subirProvaCorrigidaIndividual(alunoId: string, file: File | null) {
    if (!file || !podeLancar) return;
    setSubindoIndividualId(alunoId);
    try {
      const up = await uploadVerticeDocumento("institucional", alunoId, file);
      const uploadedUrl = up.secureUrl || null;
      if (!uploadedUrl) {
        alert("Erro ao enviar PDF/foto da prova corrigida.");
        return;
      }
      setEdicaoMap((prev) => {
        const cur = prev[alunoId];
        return {
          ...prev,
          [alunoId]: {
            ...cur,
            arquivo_corrigido_url: uploadedUrl,
            status_entrega: cur.nota !== "" ? "avaliado" : "entregue",
            entregue_em: cur.entregue_em || new Date().toISOString(),
          },
        };
      });
    } finally {
      setSubindoIndividualId(null);
    }
  }

  // --- DIGITALIZAÇÃO EM LOTE (SCANNER -> IA OCR -> CONFERÊNCIA HUMANA) ---
  async function processarLoteScanner(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !podeLancar) return;
    const arquivos = Array.from(fileList);
    setLendoScanner(true);

    const roster = alunosTurma.map((a) => ({
      id: a.id,
      nome: a.nome,
      ra_matricula: a.ra_matricula || null,
    }));

    const resultados: ItemScannerOcr[] = [];

    try {
      for (let i = 0; i < arquivos.length; i++) {
        const file = arquivos[i];
        setProgressoOcr(`Lendo folha ${i + 1} de ${arquivos.length}: ${file.name}...`);

        const fd = new FormData();
        fd.append("file", file);
        fd.append("alunosJson", JSON.stringify(roster));
        fd.append("valorMaximo", String(valorMaximo));
        fd.append("tituloProva", String(lote.titulo || "Prova"));

        try {
          const res = await fetch("/api/escola/digitalizar-prova", {
            method: "POST",
            body: fd,
          });
          const data = res.ok ? await res.json() : {};
          resultados.push({
            tempId: `${Date.now()}-${i}`,
            file,
            previewUrl: URL.createObjectURL(file),
            alunoId: data?.aluno_id_sugerido || "",
            nomeLido: data?.nome_lido || "",
            notaLida:
              data?.nota_lida !== null && data?.nota_lida !== undefined
                ? String(data.nota_lida)
                : "",
            confianca: data?.confianca || "baixa",
            observacaoOcr: data?.observacao_ocr || "Confira aluno e nota.",
          });
        } catch {
          resultados.push({
            tempId: `${Date.now()}-${i}`,
            file,
            previewUrl: URL.createObjectURL(file),
            alunoId: "",
            nomeLido: "",
            notaLida: "",
            confianca: "baixa",
            observacaoOcr: "Falha ao ler folha — selecione aluno e nota manualmente.",
          });
        }
      }
      setItensOcr((prev) => [...prev, ...resultados]);
    } finally {
      setLendoScanner(false);
      setProgressoOcr("");
    }
  }

  // Confirma a conferência humana do Scanner: sobe os PDFs, aplica notas e salva no boletim!
  async function confirmarLoteScanner() {
    const validos = itensOcr.filter((it) => Boolean(it.alunoId));
    if (validos.length === 0) {
      alert("Selecione o estudante correspondente em pelo menos uma folha digitalizada.");
      return;
    }

    setSalvando(true);
    try {
      const novoMapa = { ...edicaoMap };

      for (const it of validos) {
        const up = await uploadVerticeDocumento("institucional", it.alunoId, it.file);
        const cur = novoMapa[it.alunoId] || {
          nota: "",
          status_entrega: "pendente",
          observacoes: "",
          arquivo_corrigido_url: null,
          arquivo_entrega_aluno_url: null,
          entregue_em: null,
        };
        const notaFinal = it.notaLida.trim() !== "" ? it.notaLida.trim() : cur.nota;
        novoMapa[it.alunoId] = {
          ...cur,
          nota: notaFinal,
          status_entrega: notaFinal !== "" ? "avaliado" : "entregue",
          entregue_em: cur.entregue_em || new Date().toISOString(),
          arquivo_corrigido_url: up.secureUrl || cur.arquivo_corrigido_url,
        };
      }

      setEdicaoMap(novoMapa);
      setItensOcr([]);
      await persistirEntregasERecalcular(novoMapa, `${validos.length} prova(s) digitalizada(s), arquivada(s) e boletim atualizado!`);
    } finally {
      setSalvando(false);
    }
  }

  // Persiste todas as notas/entregas da atividade e recalcula automaticamente a média ponderada do bimestre no boletim!
  async function persistirEntregasERecalcular(
    mapaFonte = edicaoMap,
    msgSucesso = "Notas e entregas salvas! Boletim do período recalculado automaticamente."
  ) {
    if (!podeLancar) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const agoraIso = new Date().toISOString();

      for (const al of alunosTurma) {
        const it = mapaFonte[al.id];
        if (!it) continue;
        const notaNum =
          it.nota === "" || it.nota === null || it.nota === undefined
            ? null
            : Math.min(valorMaximo, Math.max(0, Number(String(it.nota).replace(",", "."))));
        const statusFinal =
          notaNum !== null && !Number.isNaN(notaNum)
            ? "avaliado"
            : it.status_entrega || "pendente";

        const payload = {
          nota: notaNum !== null && !Number.isNaN(notaNum) ? notaNum : null,
          status_entrega: statusFinal,
          entregue_em:
            statusFinal !== "pendente" ? it.entregue_em || agoraIso : null,
          arquivo_corrigido_url: it.arquivo_corrigido_url || null,
          visivel_aluno_corrigida: visivelAlunoCorrigida,
          observacoes: it.observacoes?.trim() || null,
        };

        if (it.id) {
          await supabase.from("escola_provas_trabalhos").update(payload).eq("id", it.id);
        } else {
          await supabase.from("escola_provas_trabalhos").insert({
            ...payload,
            aluno_id: al.id,
            escola_id: escolaId,
            turma_id: turmaId,
            ano_letivo: anoLetivo,
            bimestre: lote.bimestre || "1º Bimestre",
            disciplina,
            tipo: lote.tipo || "prova",
            titulo: lote.titulo,
            data_aplicacao: lote.data_aplicacao || agoraIso.slice(0, 10),
            data_entrega: lote.data_entrega || null,
            valor_maximo: valorMaximo,
            peso: pesoAtividade,
            origem_lote_id: lote.origem_lote_id || null,
            criado_por: userId,
          });
        }
      }

      // Recalcula automaticamente a média ponderada do período no Boletim!
      await recalcularBoletimPelasAtividades(supabase, {
        escolaId,
        turmaId,
        alunoIds: alunosTurma.map((a) => a.id),
        disciplina,
        anoLetivo,
        bimestre: lote.bimestre || "1º Bimestre",
        qtdPeriodos,
        userId,
      });

      onUpdated(msgSucesso);
      onClose();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 text-xs shadow-2xl space-y-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
                {lote.tipo}
              </span>
              <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                {lote.bimestre} • Peso {pesoAtividade} • Máx {valorMaximo}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                Entregues: {resumo.entregues}/{resumo.total} • Avaliadas: {resumo.avaliadas}/{resumo.total}
              </span>
            </div>
            <h3 className="mt-1.5 text-base font-extrabold text-[#1B3A36]">{lote.titulo}</h3>
            <p className="text-[11px] text-slate-500">
              Ao lançar ou confirmar notas abaixo, a média ponderada de <strong>{lote.bimestre}</strong> em{" "}
              <strong>{disciplina}</strong> é calculada e preenchida automaticamente no Boletim.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Barra de Digitalização Inteligente (Scanner em Lote) + Controle de Visibilidade */}
        {podeLancar && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/55 p-3.5">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
                <ScanLine className="h-4 w-4 text-indigo-700" />
                Digitalização Inteligente de Provas Físicas (Scanner / Lote PDF ou Fotos)
              </p>
              <p className="text-[10.5px] text-slate-600">
                Suba as folhas corrigidas em papel: a IA reconhece o <strong>nome do estudante</strong> e a{" "}
                <strong>nota no papel</strong> para sua conferência antes de arquivar e atualizar o boletim.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white shadow-xs hover:opacity-95">
                {lendoScanner ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E9A80B]" />
                    Lendo Scanner...
                  </>
                ) : (
                  <>
                    <ScanLine className="h-3.5 w-3.5 text-[#E9A80B]" />
                    Digitalizar Provas (Lote PDF/Foto)
                  </>
                )}
                <input
                  type="file"
                  multiple
                  accept="application/pdf,image/*"
                  disabled={lendoScanner}
                  onChange={(e) => processarLoteScanner(e.target.files)}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setVisivelAlunoCorrigida((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 font-extrabold transition ${
                  visivelAlunoCorrigida
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
                title="Controla se o PDF da prova corrigida aparece para visualização do aluno/responsável no Portal"
              >
                {visivelAlunoCorrigida ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Corrigida visível p/ Aluno
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Corrigida só arquivo escolar
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {progressoOcr && (
          <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 font-bold text-[#1F3F7A]">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            {progressoOcr}
          </div>
        )}

        {/* Tabela de Conferência Humana do Scanner OCR */}
        {itensOcr.length > 0 && (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/45 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-amber-950">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  Conferência da Digitalização ({itensOcr.length} folha(s) lida(s))
                </p>
                <p className="text-[11px] text-amber-900">
                  Revise o vínculo de cada folha com o estudante e a nota lida antes de confirmar (regência humana).
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setItensOcr([])}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-600"
                >
                  Descartar Lote
                </button>
                <button
                  type="button"
                  disabled={salvando}
                  onClick={confirmarLoteScanner}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-1.5 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  {salvando ? "Arquivando..." : "Confirmar, Arquivar PDFs & Lançar Notas"}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {itensOcr.map((it, idx) => (
                <div
                  key={it.tempId}
                  className="grid grid-cols-1 items-center gap-2 rounded-xl border border-amber-200 bg-white p-3 md:grid-cols-12"
                >
                  <div className="md:col-span-3">
                    <a
                      href={it.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-extrabold text-[#1F3F7A] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{it.file.name}</span>
                    </a>
                    <p className="text-[10px] text-slate-500">
                      Lido no papel: <strong>{it.nomeLido || "não identificado"}</strong>
                    </p>
                  </div>

                  <div className="md:col-span-4">
                    <select
                      value={it.alunoId}
                      onChange={(e) =>
                        setItensOcr((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, alunoId: e.target.value } : x))
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-[#1B3A36]"
                    >
                      <option value="">Selecionar estudante...</option>
                      {alunosTurma.map((al) => (
                        <option key={al.id} value={al.id}>
                          {formatarNomeProprioPtBr(al.nome)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max={valorMaximo}
                      value={it.notaLida}
                      onChange={(e) =>
                        setItensOcr((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, notaLida: e.target.value } : x))
                        )
                      }
                      placeholder={`Nota (0–${valorMaximo})`}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-center font-extrabold text-[#1F3F7A]"
                    />
                  </div>

                  <div className="md:col-span-3 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        it.confianca === "alta"
                          ? "bg-emerald-100 text-emerald-800"
                          : it.confianca === "media"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      OCR: {it.confianca}
                    </span>
                    <span className="truncate text-[10px] text-slate-500" title={it.observacaoOcr}>
                      {it.observacaoOcr}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lista de Entregas & Notas por Estudante */}
        {carregando ? (
          <p className="py-6 text-center font-bold text-slate-400">
            Carregando entregas dos estudantes...
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10.5px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Estudante</th>
                  <th className="px-3 py-2.5">Entrega / Status</th>
                  <th className="w-28 px-3 py-2.5 text-center">Nota (0–{valorMaximo})</th>
                  <th className="px-3 py-2.5">Prova / Trabalho Arquivado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alunosTurma.map((al) => {
                  const it = edicaoMap[al.id] || {
                    nota: "",
                    status_entrega: "pendente",
                    observacoes: "",
                    arquivo_corrigido_url: null,
                    arquivo_entrega_aluno_url: null,
                    entregue_em: null,
                  };

                  return (
                    <tr key={al.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5">
                        <p className="font-extrabold text-[#1B3A36]">
                          {formatarNomeProprioPtBr(al.nome)}
                        </p>
                        {al.ra_matricula && (
                          <p className="font-mono text-[10px] text-slate-400">
                            RA: {al.ra_matricula}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            {it.status_entrega === "avaliado" || it.nota !== "" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" /> Avaliada
                              </span>
                            ) : it.status_entrega === "entregue" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                <FileCheck2 className="h-3 w-3" /> Entregue
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                                <Clock className="h-3 w-3" /> Pendente
                              </span>
                            )}

                            {podeLancar && it.status_entrega === "pendente" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEdicaoMap((prev) => ({
                                    ...prev,
                                    [al.id]: {
                                      ...it,
                                      status_entrega: "entregue",
                                      entregue_em: new Date().toISOString(),
                                    },
                                  }))
                                }
                                className="cursor-pointer text-[10px] font-extrabold text-[#1F3F7A] hover:underline"
                              >
                                Marcar entregue
                              </button>
                            )}
                          </div>

                          {it.entregue_em && (
                            <span className="text-[10px] text-slate-400">
                              Em {new Date(it.entregue_em).toLocaleString("pt-BR")}
                            </span>
                          )}

                          {it.arquivo_entrega_aluno_url && (
                            <a
                              href={it.arquivo_entrega_aluno_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-700 hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> Ver envio do aluno
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max={valorMaximo}
                          disabled={!podeLancar}
                          value={it.nota}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEdicaoMap((prev) => ({
                              ...prev,
                              [al.id]: {
                                ...it,
                                nota: val,
                                status_entrega: val !== "" ? "avaliado" : it.status_entrega,
                              },
                            }));
                          }}
                          placeholder="—"
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center font-extrabold text-[#1F3F7A] disabled:bg-slate-50"
                        />
                      </td>

                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {it.arquivo_corrigido_url && (
                            <a
                              href={it.arquivo_corrigido_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> PDF Corrigida
                            </a>
                          )}
                          {podeLancar && (
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-emerald-400 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1B3A36] hover:bg-emerald-50">
                              <Upload className="h-3 w-3 text-[#2D6A4F]" />
                              {subindoIndividualId === al.id
                                ? "Subindo..."
                                : it.arquivo_corrigido_url
                                ? "Trocar PDF"
                                : "Digitalizar / Subir"}
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                disabled={subindoIndividualId === al.id}
                                onChange={(e) =>
                                  subirProvaCorrigidaIndividual(al.id, e.target.files?.[0] || null)
                                }
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Rodapé */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="flex items-center gap-1 text-[10.5px] text-slate-500">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Fórmula: média ponderada de todas as avaliações com nota em {lote.bimestre} (normalizada 0–10).
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
            >
              Fechar
            </button>
            {podeLancar && (
              <button
                type="button"
                disabled={salvando}
                onClick={() => persistirEntregasERecalcular()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 text-emerald-300" />
                {salvando ? "Salvando & Calculando..." : "Salvar Notas & Atualizar Boletim"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
