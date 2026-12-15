"use client";

import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, RotateCcw, Sparkles, Star, CheckCircle2 } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface MiniJogoMemoriaProps {
  jogo: {
    id: string;
    titulo_personalizado: string;
    descricao_cognitiva?: string;
    sessoes_semanais_meta?: number;
    sessoes_semanais_feitas?: number;
    modo_uso?: "meta" | "tempo_livre";
    config_calibragem?: {
      tema?: string;
      url_externa?: string | null;
    };
  };
  alunoId: string;
  alunoNome: string;
  onClose: () => void;
  onCompleted: (jogoId: string, novasFeitas: number) => void;
}

interface CardItem {
  uid: number;
  pairId: string;
  emoji: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const TEMAS_CARDS: Record<string, Array<{ id: string; emoji: string; label: string }>> = {
  dinossauros: [
    { id: "trex", emoji: "🦖", label: "T-Rex" },
    { id: "brachio", emoji: "🦕", label: "Braquiossauro" },
    { id: "ovo", emoji: "🥚", label: "Ovo fóssil" },
    { id: "vulcao", emoji: "🌋", label: "Vulcão" },
    { id: "pegada", emoji: "🐾", label: "Pegada" },
    { id: "folha", emoji: "🌿", label: "Samambaia" },
  ],
  futebol: [
    { id: "bola", emoji: "⚽", label: "Bola" },
    { id: "trofeu", emoji: "🏆", label: "Troféu" },
    { id: "gol", emoji: "🥅", label: "Gol" },
    { id: "chuteira", emoji: "👟", label: "Chuteira" },
    { id: "medalha", emoji: "🥇", label: "Medalha" },
    { id: "estadio", emoji: "🏟️", label: "Estádio" },
  ],
  trens: [
    { id: "locomotiva", emoji: "🚂", label: "Locomotiva" },
    { id: "trem", emoji: "🚆", label: "Expresso" },
    { id: "estacao", emoji: "🚉", label: "Estação" },
    { id: "bilhete", emoji: "🎫", label: "Bilhete" },
    { id: "bussola", emoji: "🧭", label: "Rota" },
    { id: "ponte", emoji: "🌉", label: "Ponte" },
  ],
  robotica: [
    { id: "robo", emoji: "🤖", label: "Robô" },
    { id: "foguete", emoji: "🚀", label: "Foguete" },
    { id: "engrenagem", emoji: "⚙️", label: "Engrenagem" },
    { id: "estrela", emoji: "🌟", label: "Estrela" },
    { id: "satelite", emoji: "🛰️", label: "Satélite" },
    { id: "bateria", emoji: "🔋", label: "Energia" },
  ],
  padrao: [
    { id: "estrela", emoji: "⭐", label: "Estrela" },
    { id: "coracao", emoji: "💛", label: "Coração" },
    { id: "arco", emoji: "🌈", label: "Arco-íris" },
    { id: "sol", emoji: "☀️", label: "Sol" },
    { id: "foguete", emoji: "🚀", label: "Foguete" },
    { id: "livro", emoji: "📘", label: "Livro" },
  ],
};

function escolherDeck(titulo: string, temaConfig?: string) {
  const base = `${titulo} ${temaConfig || ""}`.toLowerCase();
  if (base.includes("dino")) return TEMAS_CARDS.dinossauros;
  if (base.includes("futebol") || base.includes("craque")) return TEMAS_CARDS.futebol;
  if (base.includes("trem") || base.includes("trens") || base.includes("estaç")) return TEMAS_CARDS.trens;
  if (base.includes("rob") || base.includes("espaç") || base.includes("astro")) return TEMAS_CARDS.robotica;
  return TEMAS_CARDS.padrao;
}

function embaralharDeck(baseCards: Array<{ id: string; emoji: string; label: string }>): CardItem[] {
  const pairs = [...baseCards, ...baseCards].map((item, idx) => ({
    uid: idx + 1,
    pairId: item.id,
    emoji: item.emoji,
    label: item.label,
    flipped: false,
    matched: false,
  }));
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs;
}

export function MiniJogoMemoria({
  jogo,
  alunoId,
  alunoNome,
  onClose,
  onCompleted,
}: MiniJogoMemoriaProps) {
  const baseDeck = useMemo(
    () => escolherDeck(jogo.titulo_personalizado, jogo.config_calibragem?.tema),
    [jogo.titulo_personalizado, jogo.config_calibragem?.tema]
  );

  const [cards, setCards] = useState<CardItem[]>(() => embaralharDeck(baseDeck));
  const [selectedUids, setSelectedUids] = useState<number[]>([]);
  const [tentativas, setTentativas] = useState(0);
  const [concluido, setConcluido] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const isTempoLivre = jogo.modo_uso === "tempo_livre";

  useEffect(() => {
    if (selectedUids.length !== 2) return;
    const [u1, u2] = selectedUids;
    const c1 = cards.find((c) => c.uid === u1);
    const c2 = cards.find((c) => c.uid === u2);
    if (!c1 || !c2) return;

    setTentativas((t) => t + 1);

    if (c1.pairId === c2.pairId) {
      const next = cards.map((c) =>
        c.uid === u1 || c.uid === u2 ? { ...c, matched: true, flipped: true } : c
      );
      setCards(next);
      setSelectedUids([]);
      if (next.every((c) => c.matched)) {
        finalizarPartida();
      }
    } else {
      const timer = setTimeout(() => {
        setCards((prev) =>
          prev.map((c) => (c.uid === u1 || c.uid === u2 ? { ...c, flipped: false } : c))
        );
        setSelectedUids([]);
      }, 850);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUids]);

  async function finalizarPartida() {
    if (concluido) return;
    setConcluido(true);
    setSalvando(true);

    try {
      const supabase = createVerticeBrowserClient();
      const feitasAtuais = Number(jogo.sessoes_semanais_feitas || 0);
      const meta = Math.max(1, Number(jogo.sessoes_semanais_meta || 1));
      const novasFeitas = feitasAtuais + 1;
      const pct = Math.min(100, Math.round((novasFeitas / meta) * 100));

      const { data: rpcJogo, error: rpcJogoErr } = await supabase.rpc(
        "registrar_partida_jogo_aluno",
        {
          p_aluno_id: alunoId,
          p_jogo_id: jogo.id,
          p_titulo: jogo.titulo_personalizado,
          p_descricao: jogo.descricao_cognitiva || "",
          p_modo_uso: isTempoLivre ? "tempo_livre" : "meta",
          p_jogadas: tentativas + 1,
        }
      );

      if (rpcJogoErr || !rpcJogo?.ok) {
        if (!jogo.id.startsWith("cat-")) {
          await supabase
            .from("jogos_atribuidos")
            .update({
              sessoes_semanais_feitas: novasFeitas,
              participacao_percentual: pct,
            })
            .eq("id", jogo.id);
        }
        await supabase.from("timeline_registros").insert({
          aluno_id: alunoId,
          ator_nome: alunoNome,
          ambiente: "aluno",
          tipo_evento: isTempoLivre ? "jogo_tempo_livre" : "jogo_concluido",
          descricao: isTempoLivre
            ? `Brincou no modo Tempo Livre: "${jogo.titulo_personalizado}" (${tentativas + 1} jogadas, sem pressa).`
            : `Concluiu sessão da missão "${jogo.titulo_personalizado}" (${novasFeitas}/${meta}).`,
        });
      }

      try {
          const supaNotif = createVerticeBrowserClient();
          await supaNotif.rpc("vertice_registrar_notificacao_familia", {
            p_aluno_id: alunoId,
            p_tipo: "jogo_concluido",
            p_titulo: `Conquista de ${alunoNome}! 🎉`,
            p_mensagem: `Concluiu o jogo "${jogo.titulo_personalizado}" (${novasFeitas} sessão(ões) esta semana). Celebre essa vitória!`,
          });
        } catch {}
        onCompleted(jogo.id, novasFeitas);
    } catch {
      // Não bloqueia celebração da criança se estiver offline
    } finally {
      setSalvando(false);
    }
  }

  function reiniciar() {
    setCards(embaralharDeck(baseDeck));
    setSelectedUids([]);
    setTentativas(0);
    setConcluido(false);
  }

  function handleTapCard(card: CardItem) {
    if (card.flipped || card.matched || selectedUids.length >= 2) return;
    setCards((prev) =>
      prev.map((c) => (c.uid === card.uid ? { ...c, flipped: true } : c))
    );
    setSelectedUids((prev) => [...prev, card.uid]);
  }

  return (
    <div className="flex flex-1 flex-col justify-between bg-[#EAF2FB] p-4 text-[#1F3F7A]">
      {/* Topo amigável sem cronômetro */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5A94D4]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#1F3F7A] shadow-2xs transition hover:bg-[#EAF2FB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>

          <span className="inline-flex items-center gap-1 rounded-full border border-[#A99BE8]/50 bg-white px-3 py-1 text-[11px] font-bold text-[#1F3F7A]">
            <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
            Sem pressa • Seu ritmo
          </span>
        </div>

        <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#5A94D4]">
            {isTempoLivre ? "Tempo Livre • Passar Tempo" : "Missão Divertida"}
          </p>
          <h3 className="text-base font-extrabold text-[#1F3F7A]">
            {/quiz/i.test(jogo.titulo_personalizado)
              ? jogo.titulo_personalizado.replace(/quiz/gi, "Jogo da Memória")
              : jogo.titulo_personalizado}
          </h3>
          {jogo.descricao_cognitiva && (
            <p className="mt-0.5 text-xs text-[#1F3F7A]/75">{jogo.descricao_cognitiva}</p>
          )}
        </div>
      </div>

      {/* Grade 3x4 de cartas grandes */}
      {!concluido ? (
        <div className="my-4 grid grid-cols-3 gap-2.5">
          {cards.map((card) => {
            const aberta = card.flipped || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleTapCard(card)}
                className={`flex h-22 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 transition-all duration-200 active:scale-95 ${
                  card.matched
                    ? "border-[#E9A80B] bg-white shadow-xs"
                    : aberta
                    ? "border-[#5A94D4] bg-white shadow-sm"
                    : "border-[#5A94D4]/30 bg-[#5A94D4] text-white shadow-xs hover:opacity-95"
                }`}
              >
                {aberta ? (
                  <>
                    <span className="text-3xl leading-none">{card.emoji}</span>
                    <span className="mt-1 text-[10px] font-bold text-[#1F3F7A]">
                      {card.label}
                    </span>
                  </>
                ) : (
                  <span className="text-xl font-extrabold text-white/90">?</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="my-4 rounded-3xl border-2 border-[#E9A80B] bg-white p-6 text-center shadow-md">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF2FB]">
            <Star className="h-8 w-8 fill-[#E9A80B] text-[#E9A80B]" />
          </div>
          <h4 className="text-xl font-extrabold text-[#1F3F7A]">
            Parabéns, {alunoNome.split(" ")[0]}!
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#1F3F7A]/80">
            Você encontrou todos os pares com calma em <strong>{tentativas} jogadas</strong>!
          </p>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#EAF2FB] px-3 py-1 text-[11px] font-bold text-[#1F3F7A]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#5A94D4]" />
            {salvando ? "Salvando conquista..." : "Conquista registrada!"}
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={reiniciar}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#1F3F7A]/25 bg-[#EAF2FB] py-3 text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white"
            >
              <RotateCcw className="h-4 w-4" />
              Jogar de novo
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full cursor-pointer rounded-2xl bg-[#1F3F7A] py-3 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
            >
              Voltar para minhas telas
            </button>
          </div>
        </div>
      )}

      {/* Rodapé suave */}
      <div className="flex items-center justify-between rounded-2xl bg-white/80 px-4 py-2.5 text-xs font-bold text-[#1F3F7A]">
        <span>Jogadas: {tentativas}</span>
        <button
          type="button"
          onClick={reiniciar}
          className="inline-flex cursor-pointer items-center gap-1 text-[#5A94D4] hover:underline"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Recomeçar
        </button>
      </div>
    </div>
  );
}
