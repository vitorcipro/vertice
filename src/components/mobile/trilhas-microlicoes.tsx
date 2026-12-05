"use client";

import { useState, useMemo } from "react";
import {
  BookOpen,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  ExternalLink,
  Volume2,
  Square,
  Loader2,
  Sparkles,
  Clock,
  ChevronDown,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeMarkdown } from "@/components/vertice-markdown";
import { falarTextoPtBr, pararFala } from "@/lib/vertice-speech";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface TrilhasProps {
  role: "pai" | "professor" | "aluno";
  userId: string;
  aluno: any;
  microlicoes: any[];
  interacoesIniciais: any[];
  onNotify?: (msg: string) => void;
}

function norm(s: string): string {
  return (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizarQuebras(md: string): string {
  return (md || "").replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
}

function labelTipo(tipo: string): string {
  switch (tipo) {
    case "sinal_comportamento":
      return "Sinais & Manejo";
    case "livro":
      return "Livro Validado";
    case "video":
      return "Vídeo / Guia";
    case "historia_aluno":
      return "História Curta";
    default:
      return "Micro-lição 2 min";
  }
}

export function TrilhasMicrolicoes({
  role,
  userId,
  aluno,
  microlicoes,
  interacoesIniciais,
  onNotify,
}: TrilhasProps) {
  const [filtro, setFiltro] = useState<"recomendados" | "sinais" | "livros_videos" | "salvos">(
    "recomendados"
  );
  const [expandidoId, setExpandidoId] = useState<string | null>(null);
  const [interacoes, setInteracoes] = useState<any[]>(interacoesIniciais);
  const [audioStatus, setAudioStatus] = useState<{
    id: string;
    estado: "carregando" | "tocando";
  } | null>(null);

  const perfilKeywords = useMemo(() => {
    const parts: string[] = [];
    if (aluno?.usa_caa) parts.push("caa", "fala", "comunicacao");
    for (const h of aluno?.forcas_hiperfocos || []) parts.push(norm(String(h)));
    for (const b of aluno?.barreiras_conhecidas || []) parts.push(norm(String(b)));
    for (const s of aluno?.perfil_sensorial || []) parts.push(norm(String(s)));
    if (role !== "professor" && aluno?.condicao_hipotese) {
      parts.push(norm(String(aluno.condicao_hipotese)));
    }
    return parts.join(" ");
  }, [aluno, role]);

  const listaFiltrada = useMemo(() => {
    const doPapel = microlicoes.filter((m) => {
      if (role === "aluno") return m.publico_alvo === "aluno";
      return m.publico_alvo === role || m.publico_alvo === "todos";
    });

    const salvosSet = new Set(
      interacoes.filter((i) => i.acao === "salvo").map((i) => i.microlicao_id)
    );

    return doPapel
      .filter((m) => {
        if (filtro === "salvos") return salvosSet.has(m.id);
        if (filtro === "sinais") return m.tipo === "sinal_comportamento";
        if (filtro === "livros_videos") return m.tipo === "livro" || m.tipo === "video";
        return true;
      })
      .map((m) => {
        const tags: string[] = Array.isArray(m.tags) ? m.tags : [];
        let score = 0;
        for (const t of tags) {
          if (t && perfilKeywords.includes(norm(t))) score += 1;
        }
        return { ...m, matchPerfil: score > 0, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [microlicoes, role, filtro, interacoes, perfilKeywords]);

  function temAcao(microId: string, acao: "ajudou" | "nao_funcionou" | "salvo"): boolean {
    return interacoes.some(
      (i) =>
        i.microlicao_id === microId &&
        i.acao === acao &&
        (!aluno?.id || !i.aluno_id || i.aluno_id === aluno.id)
    );
  }

  function handleOuvirOuParar(m: any) {
    if (audioStatus?.id === m.id) {
      pararFala();
      setAudioStatus(null);
      return;
    }

    const textoLimpo = normalizarQuebras(`${m.titulo}. ${m.conteudo_md}`);
    setAudioStatus({ id: m.id, estado: "carregando" });
    falarTextoPtBr(textoLimpo, {
      style: "historia",
      onStart: () => setAudioStatus({ id: m.id, estado: "tocando" }),
      onEnd: () => setAudioStatus((prev) => (prev?.id === m.id ? null : prev)),
      onError: () => setAudioStatus((prev) => (prev?.id === m.id ? null : prev)),
    });
  }

  async function handleInteragir(
    micro: any,
    acao: "ajudou" | "nao_funcionou" | "salvo"
  ) {
    if (!userId) return;
    const supabase = createVerticeBrowserClient();
    const jaTem = temAcao(micro.id, acao);

    if (acao === "salvo" && jaTem) {
      setInteracoes((prev) =>
        prev.filter((i) => !(i.microlicao_id === micro.id && i.acao === "salvo"))
      );
      await supabase
        .from("microlicoes_interacoes")
        .delete()
        .eq("microlicao_id", micro.id)
        .eq("usuario_id", userId)
        .eq("acao", "salvo");
      onNotify?.("Removido dos salvos.");
      return;
    }

    if (!jaTem) {
      const nova = {
        microlicao_id: micro.id,
        usuario_id: userId,
        aluno_id: aluno?.id || null,
        acao,
      };
      setInteracoes((prev) => [...prev, nova]);

      try {
        await supabase.from("microlicoes_interacoes").insert(nova);
      } catch {}

      if (aluno?.id && (acao === "ajudou" || acao === "nao_funcionou")) {
        try {
          await supabase.from("ia_memoria_crianca").insert({
            aluno_id: aluno.id,
            tipo: acao === "ajudou" ? "funcionou" : "nao_funcionou",
            resumo: `Micro-lição "${micro.titulo}": ${
              acao === "ajudou"
                ? "estratégia ajudou na prática"
                : "família/escola tentou e não funcionou bem"
            }.`,
            origem: "microlicao",
            visivel_escola: role === "professor",
            criado_por: userId,
          });
        } catch {}
      }
    }

    onNotify?.(
      acao === "ajudou"
        ? "Que bom! Registramos na memória da IA que isso funcionou."
        : acao === "nao_funcionou"
        ? "Obrigado pelo retorno! A IA vai evitar repetir essa estratégia."
        : "Salvo na sua biblioteca rápida!"
    );
  }

  return (
    <div className="space-y-3">
      {/* Cabeçalho informativo */}
      <section className="rounded-2xl border border-[#A99BE8]/55 bg-white p-3.5 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-[#5A94D4]">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-[#1F3F7A]">
              {role === "aluno"
                ? "Histórias Curtas & Dicas Calmas"
                : "Trilhas & Micro-lições (2 min)"}
            </h3>
            <p className="text-[10px] text-[#1F3F7A]/75">
              {role === "aluno"
                ? "Toque em Ouvir para escutar com voz natural histórias feitas para você!"
                : "Leituras práticas, livros e sinais de comportamento direcionados ao perfil."}
            </p>
          </div>
        </div>
      </section>

      {/* Filtros rápidos (para Pais e Escola) */}
      {role !== "aluno" && (
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "recomendados", label: "Para vocês" },
            { id: "sinais", label: "Sinais" },
            { id: "livros_videos", label: "Livros & Vídeos" },
            { id: "salvos", label: "Salvos" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id as typeof filtro)}
              className={`cursor-pointer rounded-full px-3 py-1 text-[10px] font-extrabold transition ${
                filtro === f.id
                  ? "bg-[#1F3F7A] text-white"
                  : "border border-[#5A94D4]/30 bg-white text-[#1F3F7A] hover:bg-[#EAF2FB]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Lista de Cartões */}
      {listaFiltrada.length === 0 ? (
        <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-5 text-center text-xs text-[#1F3F7A]/70">
          Nenhum conteúdo neste filtro ainda.
        </div>
      ) : (
        <div className="space-y-2.5">
          {listaFiltrada.map((m) => {
            const aberto = expandidoId === m.id || role === "aluno";
            const ajudou = temAcao(m.id, "ajudou");
            const naoFunc = temAcao(m.id, "nao_funcionou");
            const salvo = temAcao(m.id, "salvo");
            const esteAudio = audioStatus && audioStatus.id === m.id ? audioStatus.estado : null;
            const conteudoFormatado = normalizarQuebras(m.conteudo_md);

            return (
              <article
                key={m.id}
                className="overflow-hidden rounded-2xl border border-[#5A94D4]/25 bg-white shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setExpandidoId(aberto && role !== "aluno" ? null : m.id)}
                  className="flex w-full cursor-pointer items-start justify-between gap-2 p-3.5 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#5A94D4]">
                        {labelTipo(m.tipo)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1F3F7A]/60">
                        <Clock className="h-3 w-3" />
                        {m.tempo_leitura_min || 2} min
                      </span>
                      {m.matchPerfil && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-extrabold text-[#916B00]">
                          <Sparkles className="h-2.5 w-2.5 text-[#E9A80B]" />
                          Combina com o perfil
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1.5 text-xs font-extrabold text-[#1F3F7A]">{m.titulo}</h4>
                    {m.subtitulo && (
                      <p className="mt-0.5 text-[11px] text-[#1F3F7A]/75">{m.subtitulo}</p>
                    )}
                  </div>
                  {role !== "aluno" && (
                    <ChevronDown
                      className={`mt-1 h-4 w-4 shrink-0 text-[#5A94D4] transition-transform ${
                        aberto ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </button>

                {aberto && (
                  <div className="space-y-3 border-t border-[#EAF2FB] bg-[#EAF2FB]/35 px-3.5 py-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleOuvirOuParar(m)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-extrabold text-white shadow-2xs transition ${
                        esteAudio === "tocando"
                          ? "bg-rose-600 hover:bg-rose-700"
                          : "bg-[#1F3F7A] hover:opacity-95"
                      }`}
                    >
                      {esteAudio === "carregando" ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E9A80B]" />
                          Preparando voz natural...
                        </>
                      ) : esteAudio === "tocando" ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          Parar áudio
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-[#E9A80B]" />
                          {role === "aluno" ? "Ouvir história em voz alta" : "Ouvir micro-lição"}
                        </>
                      )}
                    </button>

                    <div className="rounded-xl bg-white p-3.5 text-[11px] leading-relaxed text-[#1F3F7A]">
                      <VerticeMarkdown content={conteudoFormatado} />
                    </div>

                    {m.url_externa && (
                      <a
                        href={m.url_externa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[#5A94D4]" />
                        Abrir referência / material completo
                      </a>
                    )}

                    {m.fonte_evidencia && (
                      <p className="text-[9px] font-semibold text-[#1F3F7A]/60">
                        Fonte: {m.fonte_evidencia}
                      </p>
                    )}

                    {role !== "aluno" && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleInteragir(m, "ajudou")}
                          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-extrabold transition ${
                            ajudou
                              ? "bg-emerald-600 text-white"
                              : "border border-[#5A94D4]/30 bg-white text-[#1F3F7A] hover:bg-emerald-50"
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          {ajudou ? "Ajudou ✓" : "Ajudou na prática"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInteragir(m, "nao_funcionou")}
                          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-extrabold transition ${
                            naoFunc
                              ? "bg-amber-500 text-white"
                              : "border border-[#5A94D4]/30 bg-white text-[#1F3F7A] hover:bg-amber-50"
                          }`}
                        >
                          <ThumbsDown className="h-3 w-3" />
                          {naoFunc ? "Não funcionou" : "Tentei e não foi"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInteragir(m, "salvo")}
                          title="Salvar"
                          className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl px-3 py-2 text-[10px] font-extrabold transition ${
                            salvo
                              ? "bg-[#1F3F7A] text-white"
                              : "border border-[#5A94D4]/30 bg-white text-[#1F3F7A]"
                          }`}
                        >
                          <Bookmark className="h-3 w-3" />
                          {salvo ? "Salvo" : "Salvar"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
