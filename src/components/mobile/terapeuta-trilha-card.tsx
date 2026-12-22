"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Plus,
  Trash2,
  Gamepad2,
  Video,
  Leaf,
  Star,
  CheckCircle2,
  Play,
  X,
  Pencil,
  ArrowUp,
  ArrowDown,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface TerapeutaTrilhaCardProps {
  alunoId: string;
  alunoNome: string;
  trilhaInicial: any[];
  compacto?: boolean;
  onTrilhaAlterada?: (novaTrilha: any[]) => void;
  onNotify?: (msg: string) => void;
}

const MOTORES_JOGO = [
  { id: "memoria", label: "Jogo da Memória Visual" },
  { id: "mosaico", label: "Mosaico de Cores & Pintura" },
  { id: "gatinho", label: "Ache o Gatinho Escondido" },
  { id: "sete_erros", label: "Desafio das 7 Diferenças" },
];

const SUGESTOES_YOUTUBE = [
  {
    titulo: "Origami Sustentável: Borboleta com Papel Reaproveitado",
    tipo: "oficina_familia" as const,
    url_video: "https://www.youtube.com/watch?v=9g2M9fG7N_Q",
    descricao: "Atividade calma passo a passo para dobrar em família.",
  },
  {
    titulo: "Horta em Casa & Cuidado com as Plantas",
    tipo: "video_youtube" as const,
    url_video: "https://www.youtube.com/watch?v=8W8zJ1V4p6I",
    descricao: "Vídeo curto sobre natureza, rotina e observação.",
  },
];

function extrairYoutubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

export function TerapeutaTrilhaCard({
  alunoId,
  alunoNome,
  trilhaInicial,
  compacto = false,
  onTrilhaAlterada,
  onNotify,
}: TerapeutaTrilhaCardProps) {
  const router = useRouter();
  const [itens, setItens] = useState<any[]>(trilhaInicial || []);
  const [salvando, setSalvando] = useState(false);
  const [previewItem, setPreviewItem] = useState<any | null>(null);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);

  // Edição inline de um item existente da trilha
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    tipo: "jogo" as "jogo" | "video_youtube" | "oficina_familia",
    motor_jogo: "memoria",
    titulo: "",
    descricao: "",
    url_video: "",
    estrelas_necessarias: 7,
  });

  // Ajuste rápido do passo de estrelas para toda a trilha (ex.: de 5 em 5 ou de 7 em 7)
  const [painelPassoAberto, setPainelPassoAberto] = useState(false);
  const [passoEstrelas, setPassoEstrelas] = useState<number>(7);

  useEffect(() => {
    setItens(trilhaInicial || []);
  }, [trilhaInicial]);

  function feedback(msg: string) {
    if (onNotify) {
      onNotify(msg);
    } else {
      setAvisoLocal(msg);
      setTimeout(() => setAvisoLocal(null), 3500);
    }
  }

  const itensAluno = useMemo(
    () =>
      itens
        .filter((i) => i.aluno_id === alunoId && i.ativo !== false)
        .sort((a, b) => {
          const estA = Number(a.estrelas_necessarias ?? 0);
          const estB = Number(b.estrelas_necessarias ?? 0);
          if (estA !== estB) return estA - estB;
          return Number(a.ordem ?? 0) - Number(b.ordem ?? 0);
        }),
    [itens, alunoId]
  );

  const proximaFaixaEstrelas = useMemo(() => {
    if (itensAluno.length === 0) return 0;
    const maxEst = itensAluno.reduce(
      (acc, cur) => Math.max(acc, Number(cur.estrelas_necessarias || 0)),
      0
    );
    return maxEst + passoEstrelas;
  }, [itensAluno, passoEstrelas]);

  const [tipo, setTipo] = useState<"jogo" | "video_youtube" | "oficina_familia">("jogo");
  const [motorJogo, setMotorJogo] = useState<string>("mosaico");
  const [titulo, setTitulo] = useState("");
  const [urlVideo, setUrlVideo] = useState("");
  const [estrelasNec, setEstrelasNec] = useState<number>(proximaFaixaEstrelas);
  const [descricao, setDescricao] = useState("");

  useEffect(() => {
    setEstrelasNec(proximaFaixaEstrelas);
  }, [proximaFaixaEstrelas]);

  async function inserirNaTrilha(payload: {
    tipo: "jogo" | "video_youtube" | "oficina_familia";
    motor_jogo: string | null;
    titulo: string;
    url_video: string | null;
    estrelas_necessarias: number;
    descricao: string;
  }) {
    if (!alunoId || !payload.titulo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const ordemProx = itensAluno.length + 1;
      const { data, error } = await supabase
        .from("aluno_trilha_desbloqueio")
        .insert({
          aluno_id: alunoId,
          ordem: ordemProx,
          estrelas_necessarias: Math.max(0, Number(payload.estrelas_necessarias || 0)),
          tipo: payload.tipo,
          motor_jogo: payload.tipo === "jogo" ? payload.motor_jogo || "memoria" : null,
          titulo: payload.titulo.trim(),
          url_video: payload.tipo === "jogo" ? null : payload.url_video?.trim() || null,
          descricao: payload.descricao.trim() || "Liberado na trilha de conquistas.",
          criado_por_papel: "terapeuta",
          ativo: true,
        })
        .select("*")
        .single();

      if (error) {
        feedback("Erro ao salvar na trilha: " + error.message);
        return;
      }

      if (data) {
        const atualizada = [...itens.filter((x) => x.id !== data.id), data];
        setItens(atualizada);
        onTrilhaAlterada?.(atualizada);
      }

      setTitulo("");
      setUrlVideo("");
      setDescricao("");
      feedback(`"${payload.titulo.trim()}" adicionado à trilha de ${alunoNome.split(" ")[0]}!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const tituloFinal =
      titulo.trim() ||
      (tipo === "jogo"
        ? MOTORES_JOGO.find((m) => m.id === motorJogo)?.label || "Jogo Terapêutico"
        : "");
    if (!tituloFinal) return;

    await inserirNaTrilha({
      tipo,
      motor_jogo: motorJogo,
      titulo: tituloFinal,
      url_video: urlVideo || null,
      estrelas_necessarias: estrelasNec,
      descricao,
    });
  }

  function iniciarEdicao(item: any) {
    setEditandoId(item.id);
    setEditForm({
      tipo: (item.tipo || "jogo") as "jogo" | "video_youtube" | "oficina_familia",
      motor_jogo: item.motor_jogo || "memoria",
      titulo: item.titulo || "",
      descricao: item.descricao || "",
      url_video: item.url_video || "",
      estrelas_necessarias: Number(item.estrelas_necessarias ?? 0),
    });
  }

  async function salvarEdicao(itemId: string) {
    if (!editForm.titulo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const patch = {
        tipo: editForm.tipo,
        motor_jogo: editForm.tipo === "jogo" ? editForm.motor_jogo || "memoria" : null,
        titulo: editForm.titulo.trim(),
        descricao: editForm.descricao.trim(),
        url_video: editForm.tipo === "jogo" ? null : editForm.url_video.trim() || null,
        estrelas_necessarias: Math.max(0, Number(editForm.estrelas_necessarias || 0)),
      };

      const { error } = await supabase
        .from("aluno_trilha_desbloqueio")
        .update(patch)
        .eq("id", itemId);

      if (error) {
        feedback("Erro ao atualizar etapa: " + error.message);
        return;
      }

      const atualizada = itens.map((x) => (x.id === itemId ? { ...x, ...patch } : x));
      setItens(atualizada);
      onTrilhaAlterada?.(atualizada);
      setEditandoId(null);
      feedback("Etapa da trilha atualizada!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function moverItem(idx: number, direcao: -1 | 1) {
    const alvoIdx = idx + direcao;
    if (alvoIdx < 0 || alvoIdx >= itensAluno.length) return;
    const itemA = itensAluno[idx];
    const itemB = itensAluno[alvoIdx];

    setSalvando(true);
    try {
      // Troca ordem E estrelas_necessarias entre os dois itens vizinhos
      const estA = Number(itemA.estrelas_necessarias ?? 0);
      const estB = Number(itemB.estrelas_necessarias ?? 0);
      const ordA = idx + 1;
      const ordB = alvoIdx + 1;

      const atualizada = itens.map((x) => {
        if (x.id === itemA.id) {
          return { ...x, ordem: ordB, estrelas_necessarias: estB };
        }
        if (x.id === itemB.id) {
          return { ...x, ordem: ordA, estrelas_necessarias: estA };
        }
        return x;
      });
      setItens(atualizada);
      onTrilhaAlterada?.(atualizada);

      const supabase = createVerticeBrowserClient();
      await Promise.all([
        supabase
          .from("aluno_trilha_desbloqueio")
          .update({ ordem: ordB, estrelas_necessarias: estB })
          .eq("id", itemA.id),
        supabase
          .from("aluno_trilha_desbloqueio")
          .update({ ordem: ordA, estrelas_necessarias: estA })
          .eq("id", itemB.id),
      ]);

      feedback("Ordem da trilha reorganizada!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function redistribuirEstrelasTrilha() {
    const passo = Math.max(1, Number(passoEstrelas || 7));
    if (itensAluno.length === 0) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const mapaUpdates = new Map<string, { ordem: number; estrelas_necessarias: number }>();

      itensAluno.forEach((it, idx) => {
        mapaUpdates.set(it.id, {
          ordem: idx + 1,
          estrelas_necessarias: idx * passo,
        });
      });

      const atualizada = itens.map((x) => {
        const upd = mapaUpdates.get(x.id);
        return upd ? { ...x, ...upd } : x;
      });
      setItens(atualizada);
      onTrilhaAlterada?.(atualizada);

      await Promise.all(
        Array.from(mapaUpdates.entries()).map(([id, upd]) =>
          supabase.from("aluno_trilha_desbloqueio").update(upd).eq("id", id)
        )
      );

      setPainelPassoAberto(false);
      feedback(`Trilha ajustada! Agora cada etapa abre a cada ${passo} estrelas.`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerItem(id: string) {
    const filtrada = itens.filter((x) => x.id !== id);
    setItens(filtrada);
    onTrilhaAlterada?.(filtrada);
    const supabase = createVerticeBrowserClient();
    await supabase.from("aluno_trilha_desbloqueio").delete().eq("id", id);
    feedback("Item removido da trilha.");
    router.refresh();
  }

  // Escala tipográfica adaptativa: mais confortável no Web, enxuta no Mobile
  const szCardPad = compacto ? "p-4 space-y-3.5 text-xs" : "p-6 space-y-5 text-sm";
  const szTitle = compacto ? "text-sm" : "text-lg";
  const szSub = compacto ? "text-[11px]" : "text-sm";
  const szLabel = compacto ? "text-[10px]" : "text-xs";
  const szInput = compacto ? "px-3 py-2 text-[11px]" : "px-3.5 py-2.5 text-sm";
  const szBtn = compacto ? "py-2 text-[11px]" : "py-2.5 text-sm";
  const szItemTitle = compacto ? "text-xs" : "text-sm";
  const szItemSub = compacto ? "text-[10px]" : "text-xs";

  return (
    <section
      className={`w-full rounded-2xl border border-[#D1D3CB] bg-white shadow-xs ${szCardPad}`}
    >
      {/* Toast local (caso usado no Painel Web sem callback onNotify) */}
      {avisoLocal && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {avisoLocal}
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <h3 className={`flex items-center gap-2 font-extrabold text-[#1F3F7A] ${szTitle}`}>
            <Sparkles className="h-5 w-5 shrink-0 text-[#E9A80B]" />
            Trilha de Desbloqueio (Jogos &amp; Vídeos YouTube) — {alunoNome.split(" ")[0]}
          </h3>
          <p className={`mt-1 text-slate-500 ${szSub}`}>
            Defina quais jogos e vídeos do YouTube (em player seguro) desbloqueiam conforme as estrelas da montanha.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPainelPassoAberto((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#5A94D4]/45 bg-[#EAF2FB] px-3 py-1.5 font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20 transition ${
              compacto ? "text-[10.5px]" : "text-xs"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#5A94D4]" />
            Ajustar Estrelas da Trilha
          </button>

          <span
            className={`rounded-full bg-slate-100 px-3 py-1.5 font-extrabold text-[#1F3F7A] ${
              compacto ? "text-[10px]" : "text-xs"
            }`}
          >
            {itensAluno.length} {itensAluno.length === 1 ? "etapa" : "etapas"}
          </span>
        </div>
      </div>

      {/* Painel rápido para recalcular o intervalo de estrelas de toda a trilha */}
      {painelPassoAberto && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5">
          <div className="space-y-0.5">
            <p className={`font-extrabold text-amber-950 ${compacto ? "text-xs" : "text-sm"}`}>
              Recalcular estrelas de toda a trilha
            </p>
            <p className={`text-amber-900/80 ${compacto ? "text-[10.5px]" : "text-xs"}`}>
              O 1º item fica aberto (0⭐) e os próximos desbloqueiam de acordo com o intervalo escolhido:
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5">
              <span className="text-xs font-bold text-slate-600">A cada</span>
              <input
                type="number"
                min={1}
                max={30}
                value={passoEstrelas}
                onChange={(e) => setPassoEstrelas(Math.max(1, Number(e.target.value || 7)))}
                className="w-12 text-center text-sm font-extrabold text-[#1F3F7A] outline-none"
              />
              <Star className="h-4 w-4 fill-[#E9A80B] text-[#E9A80B]" />
            </div>
            <button
              type="button"
              disabled={salvando}
              onClick={redistribuirEstrelasTrilha}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5 text-[#E9A80B]" />
              Aplicar na Trilha
            </button>
          </div>
        </div>
      )}

      {/* Formulário para adicionar novo item */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/40 p-4"
      >
        <div
          className={`grid gap-3 ${
            compacto ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 md:grid-cols-3"
          }`}
        >
          <div>
            <label className={`mb-1 block font-bold text-slate-700 ${szLabel}`}>
              Tipo de Conteúdo *
            </label>
            <select
              value={tipo}
              onChange={(e) => {
                const novoTipo = e.target.value as "jogo" | "video_youtube" | "oficina_familia";
                setTipo(novoTipo);
                if (novoTipo === "jogo" && !titulo.trim()) {
                  const found = MOTORES_JOGO.find((m) => m.id === motorJogo);
                  if (found) setTitulo(found.label);
                }
              }}
              className={`w-full rounded-xl border border-slate-200 bg-white font-bold text-[#1F3F7A] ${szInput}`}
            >
              <option value="jogo">Jogo Jogável (Memória / Mosaico / Gatinho / 7 Diferenças)</option>
              <option value="video_youtube">Vídeo do YouTube (Player Seguro)</option>
              <option value="oficina_familia">Oficina Sustentável / Origami em Família</option>
            </select>
          </div>

          {tipo === "jogo" ? (
            <div>
              <label className={`mb-1 block font-bold text-slate-700 ${szLabel}`}>
                Motor do Jogo *
              </label>
              <select
                value={motorJogo}
                onChange={(e) => {
                  const mId = e.target.value;
                  setMotorJogo(mId);
                  const found = MOTORES_JOGO.find((m) => m.id === mId);
                  if (found) setTitulo(found.label);
                }}
                className={`w-full rounded-xl border border-slate-200 bg-white font-bold text-[#1F3F7A] ${szInput}`}
              >
                {MOTORES_JOGO.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className={`mb-1 block font-bold text-slate-700 ${szLabel}`}>
                Link do YouTube *
              </label>
              <input
                required
                value={urlVideo}
                onChange={(e) => setUrlVideo(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={`w-full rounded-xl border border-slate-200 bg-white ${szInput}`}
              />
            </div>
          )}

          <div>
            <label className={`mb-1 block font-bold text-slate-700 ${szLabel}`}>
              Desbloqueia com quantas ⭐?
            </label>
            <div
              className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-white ${
                compacto ? "px-3 py-1.5" : "px-3.5 py-2"
              }`}
            >
              <Star className="h-4 w-4 shrink-0 fill-[#E9A80B] text-[#E9A80B]" />
              <input
                type="number"
                min={0}
                max={210}
                step={1}
                value={estrelasNec}
                onChange={(e) => setEstrelasNec(Number(e.target.value || 0))}
                className={`w-full font-extrabold text-[#1F3F7A] outline-none ${
                  compacto ? "text-xs" : "text-sm"
                }`}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <input
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título exibido na trilha (ex.: Mosaico de Cores / Origami)"
            className={`rounded-xl border border-slate-200 bg-white font-semibold ${szInput}`}
          />
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Objetivo lúdico ou dica para a família (opcional)"
            className={`rounded-xl border border-slate-200 bg-white ${szInput}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className={`font-bold text-slate-500 ${szLabel}`}>Sugestões rápidas:</span>
          {SUGESTOES_YOUTUBE.map((sg) => (
            <button
              key={sg.titulo}
              type="button"
              disabled={salvando}
              onClick={() =>
                inserirNaTrilha({
                  tipo: sg.tipo,
                  motor_jogo: null,
                  titulo: sg.titulo,
                  url_video: sg.url_video,
                  estrelas_necessarias: estrelasNec,
                  descricao: sg.descricao,
                })
              }
              className={`cursor-pointer rounded-full border border-emerald-300 bg-white px-3 py-1 font-bold text-emerald-800 hover:bg-emerald-50 ${
                compacto ? "text-[10px]" : "text-xs"
              }`}
            >
              + {sg.titulo.split(":")[0]} ({estrelasNec}⭐)
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={salvando}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] font-extrabold text-white hover:opacity-95 disabled:opacity-50 ${szBtn}`}
        >
          <Plus className="h-4 w-4 text-[#E9A80B]" />
          {salvando ? "Salvando na trilha..." : "Liberar Item na Trilha do Aluno"}
        </button>
      </form>

      {/* Lista de etapas da trilha com edição de estrelas + reordenação */}
      <div className="space-y-2.5">
        {itensAluno.map((item, idx) => {
          const ehVideo = item.tipo === "video_youtube" || item.tipo === "oficina_familia";
          const emEdicao = editandoId === item.id;

          if (emEdicao) {
            return (
              <div
                key={item.id}
                className="rounded-xl border-2 border-[#5A94D4] bg-[#EAF2FB]/45 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-extrabold text-[#1F3F7A] ${szLabel}`}>
                    Editando Etapa #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditandoId(null)}
                    className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <label className={`mb-0.5 block font-bold text-slate-600 ${szLabel}`}>
                      Estrelas p/ liberar ⭐
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={210}
                      value={editForm.estrelas_necessarias}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          estrelas_necessarias: Math.max(0, Number(e.target.value || 0)),
                        })
                      }
                      className={`w-full rounded-xl border border-slate-200 bg-white font-extrabold text-[#1F3F7A] ${szInput}`}
                    />
                  </div>
                  <div>
                    <label className={`mb-0.5 block font-bold text-slate-600 ${szLabel}`}>
                      Tipo
                    </label>
                    <select
                      value={editForm.tipo}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          tipo: e.target.value as "jogo" | "video_youtube" | "oficina_familia",
                        })
                      }
                      className={`w-full rounded-xl border border-slate-200 bg-white font-bold text-[#1F3F7A] ${szInput}`}
                    >
                      <option value="jogo">Jogo Jogável</option>
                      <option value="video_youtube">Vídeo YouTube</option>
                      <option value="oficina_familia">Oficina Família</option>
                    </select>
                  </div>
                  {editForm.tipo === "jogo" ? (
                    <div>
                      <label className={`mb-0.5 block font-bold text-slate-600 ${szLabel}`}>
                        Motor do Jogo
                      </label>
                      <select
                        value={editForm.motor_jogo}
                        onChange={(e) => setEditForm({ ...editForm, motor_jogo: e.target.value })}
                        className={`w-full rounded-xl border border-slate-200 bg-white font-bold text-[#1F3F7A] ${szInput}`}
                      >
                        {MOTORES_JOGO.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className={`mb-0.5 block font-bold text-slate-600 ${szLabel}`}>
                        Link do YouTube
                      </label>
                      <input
                        value={editForm.url_video}
                        onChange={(e) => setEditForm({ ...editForm, url_video: e.target.value })}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className={`w-full rounded-xl border border-slate-200 bg-white ${szInput}`}
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    value={editForm.titulo}
                    onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                    placeholder="Título da etapa"
                    className={`rounded-xl border border-slate-200 bg-white font-semibold ${szInput}`}
                  />
                  <input
                    value={editForm.descricao}
                    onChange={(e) => setEditForm({ ...editForm, descricao: e.target.value })}
                    placeholder="Descrição / dica"
                    className={`rounded-xl border border-slate-200 bg-white ${szInput}`}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditandoId(null)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={() => salvarEdicao(item.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {salvando ? "Salvando..." : "Salvar Alterações"}
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 transition hover:bg-slate-50 ${
                compacto ? "px-3 py-2.5" : "px-4 py-3"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                  type="button"
                  onClick={() => iniciarEdicao(item)}
                  title="Clique para editar a quantidade de estrelas"
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-amber-300 bg-amber-100/90 font-extrabold text-amber-900 hover:bg-amber-200/80 transition ${
                    compacto ? "px-2 py-1 text-[10.5px]" : "px-3 py-1.5 text-xs"
                  }`}
                >
                  <Star className="h-3.5 w-3.5 fill-[#E9A80B] text-[#E9A80B]" />
                  {item.estrelas_necessarias || 0}
                </button>

                <div className="min-w-0">
                  <p className={`flex items-center gap-1.5 font-extrabold text-[#1F3F7A] truncate ${szItemTitle}`}>
                    {ehVideo ? (
                      <Leaf className="h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <Gamepad2 className="h-4 w-4 shrink-0 text-[#5A94D4]" />
                    )}
                    {item.titulo}
                  </p>
                  <p className={`text-slate-500 truncate ${szItemSub}`}>
                    {item.tipo === "video_youtube"
                      ? `YouTube • ${item.url_video || ""}`
                      : item.tipo === "oficina_familia"
                      ? "Oficina Sustentável / Família"
                      : `Jogo • Motor: ${item.motor_jogo || "memoria"}`}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {ehVideo && extrairYoutubeId(item.url_video) && (
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1.5 font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20 ${
                      compacto ? "text-[10px]" : "text-xs"
                    }`}
                    title="Pré-visualizar vídeo"
                  >
                    <Play className="h-3.5 w-3.5" /> Ver
                  </button>
                )}

                <button
                  type="button"
                  disabled={salvando || idx === 0}
                  onClick={() => moverItem(idx, -1)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  title="Subir na trilha"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  disabled={salvando || idx === itensAluno.length - 1}
                  onClick={() => moverItem(idx, 1)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  title="Descer na trilha"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => iniciarEdicao(item)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#5A94D4]/35 bg-white px-2.5 py-1.5 font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB] ${
                    compacto ? "text-[10px]" : "text-xs"
                  }`}
                  title="Editar estrelas, título ou link"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {!compacto && "Editar"}
                </button>

                <button
                  type="button"
                  onClick={() => removerItem(item.id)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  title="Remover da trilha"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {previewItem && extrairYoutubeId(previewItem.url_video) && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F3F7A]">
                <Video className="h-4 w-4 text-rose-600" />
                {previewItem.titulo}
              </p>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${extrairYoutubeId(
                    previewItem.url_video
                  )}?rel=0&modestbranding=1`}
                  title={previewItem.titulo}
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <p className={`flex items-center gap-1.5 border-t border-slate-100 pt-3 text-slate-500 ${szLabel}`}>
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        Sincronizado automaticamente com o App do Aluno e o Painel Web.
      </p>
    </section>
  );
}
