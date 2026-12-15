"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Target, Gamepad2, Plus, Send, X } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ProfissionalAcoesMobileProps {
  alunoId: string;
  alunoNome: string;
  userId: string;
  userName: string;
  ehPlanoGratuitoOuApoio: boolean;
  bibliotecaJogos: any[];
  onNotify?: (msg: string) => void;
}

export function ProfissionalAcoesMobile({
  alunoId,
  alunoNome,
  userId,
  userName,
  ehPlanoGratuitoOuApoio,
  bibliotecaJogos,
  onNotify,
}: ProfissionalAcoesMobileProps) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Coordenador: Nova Meta rápida do PEI
  const [habilidade, setHabilidade] = useState("");
  const [atividadeNome, setAtividadeNome] = useState("");
  const [ambiente, setAmbiente] = useState("Clínica e Casa");

  // Convidado / Plano Gratuito: Indicar Jogo da Base
  const [jogoSelecionadoId, setJogoSelecionadoId] = useState(bibliotecaJogos[0]?.id || "");
  const [justificativaJogo, setJustificativaJogo] = useState("");

  async function handleCriarMeta(e: React.FormEvent) {
    e.preventDefault();
    if (!habilidade.trim() || !atividadeNome.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("metas_plano").insert({
        aluno_id: alunoId,
        habilidade: habilidade.trim(),
        atividade_nome: atividadeNome.trim(),
        ambiente,
        progresso_percentual: 0,
        ativa: true,
      });

      if (error) {
        onNotify?.("Erro ao estipular meta: " + error.message);
      } else {
        setHabilidade("");
        setAtividadeNome("");
        setAberto(false);
        onNotify?.(`Nova meta adicionada ao PEI de ${alunoNome}!`);
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function handleIndicarJogo(e: React.FormEvent) {
    e.preventDefault();
    const jogo = bibliotecaJogos.find((j) => j.id === jogoSelecionadoId);
    if (!jogo) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("indicacoes_apoio").insert({
        aluno_id: alunoId,
        profissional_apoio_id: userId,
        autor_nome: userName,
        tipo: "jogo",
        titulo: `Indicação de Jogo: ${jogo.titulo}`,
        descricao:
          justificativaJogo.trim() ||
          `Sugestão de jogo da base (${jogo.categoria || "Cognitivo"}) para apoiar a rotina de ${alunoNome}.`,
        item_catalogo_id: jogo.id,
        status: "pendente",
      });

      if (error) {
        // Fallback compatível caso colunas opcionais variem
        const { error: err2 } = await supabase.from("indicacoes_apoio").insert({
          aluno_id: alunoId,
          autor_id: userId,
          autor_nome: userName,
          tipo: "jogo",
          titulo: `Indicação de Jogo: ${jogo.titulo}`,
          justificativa:
            justificativaJogo.trim() ||
            `Sugestão de jogo da base (${jogo.categoria || "Cognitivo"}) para ${alunoNome}.`,
          status: "pendente",
        });
        if (err2) {
          onNotify?.("Não foi possível enviar a indicação: " + err2.message);
          return;
        }
      }

      setJustificativaJogo("");
      setAberto(false);
      onNotify?.(`Jogo "${jogo.titulo}" indicado ao Coordenador do PEI!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  if (ehPlanoGratuitoOuApoio) {
    return (
      <section className="rounded-2xl border border-[#A99BE8]/50 bg-white p-3.5 text-xs shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#1F3F7A]">
            <Gamepad2 className="h-4 w-4 text-[#5A94D4]" />
            <span className="font-extrabold">Indicar Jogo da Base</span>
          </div>
          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A]"
          >
            {aberto ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
            {aberto ? "Fechar" : "Indicar"}
          </button>
        </div>

        {!aberto && (
          <p className="mt-1.5 text-[11px] text-slate-500">
            Sugira jogos adaptados da Biblioteca Vértice para o Coordenador aprovar no plano de {alunoNome}.
          </p>
        )}

        {aberto && (
          <form onSubmit={handleIndicarJogo} className="mt-3 space-y-2.5">
            <select
              required
              value={jogoSelecionadoId}
              onChange={(e) => setJogoSelecionadoId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#1F3F7A]"
            >
              {bibliotecaJogos.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.titulo} ({j.categoria})
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={justificativaJogo}
              onChange={(e) => setJustificativaJogo(e.target.value)}
              placeholder="Motivo clínico/pedagógico da indicação (opcional)..."
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px]"
            />
            <button
              type="submit"
              disabled={salvando || !jogoSelecionadoId}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {salvando ? "Enviando..." : "Enviar Indicação ao Coordenador"}
            </button>
          </form>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-3.5 text-xs shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[#1F3F7A]">
          <Target className="h-4 w-4 text-emerald-700" />
          <span className="font-extrabold">Estipular Meta Rápida (PEI)</span>
        </div>
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[10.5px] font-extrabold text-white"
        >
          {aberto ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          {aberto ? "Fechar" : "Nova Meta"}
        </button>
      </div>

      {aberto && (
        <form onSubmit={handleCriarMeta} className="mt-3 space-y-2.5">
          <input
            required
            value={habilidade}
            onChange={(e) => setHabilidade(e.target.value)}
            placeholder="Habilidade alvo (ex.: Leitura de frases curtas) *"
            className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-[11px]"
          />
          <input
            required
            value={atividadeNome}
            onChange={(e) => setAtividadeNome(e.target.value)}
            placeholder="Estratégia / Atividade prática *"
            className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-[11px]"
          />
          <select
            value={ambiente}
            onChange={(e) => setAmbiente(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold"
          >
            <option value="Clínica e Casa">Clínica e Casa</option>
            <option value="Escola (Sala / AEE)">Escola (Sala / AEE)</option>
            <option value="Casa (Família)">Casa (Família)</option>
            <option value="Clínica / Terapia">Clínica / Terapia</option>
          </select>
          <button
            type="submit"
            disabled={salvando}
            className="w-full cursor-pointer rounded-xl bg-emerald-700 py-2 text-[11px] font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {salvando ? "Salvando meta..." : "Adicionar Meta ao PEI"}
          </button>
        </form>
      )}
    </section>
  );
}
