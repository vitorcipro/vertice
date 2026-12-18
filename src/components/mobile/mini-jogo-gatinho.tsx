"use client";

import { useState } from "react";
import { ArrowLeft, RotateCcw, Sparkles, CheckCircle2 } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { falarTextoPtBr } from "@/lib/vertice-speech";

interface MiniJogoGatinhoProps {
  titulo?: string;
  alunoId: string;
  alunoNome: string;
  onClose: () => void;
  onCompleted?: () => void;
}

const RODADAS = [
  {
    dica: "O gatinho se escondeu perto das plantas!",
    esconderijoIdx: 4,
    itens: ["🌳", "🌻", "🪨", "🍄", "🐱", "🧺", "🌷", "🪵", "🦋"],
  },
  {
    dica: "Procure no cantinho calmo da casa!",
    esconderijoIdx: 7,
    itens: ["🛋️", "📚", "🧸", "🖼️", "🪴", "lamp", "🧦", "🐱", "🎈"],
  },
  {
    dica: "Olhe bem devagar perto do céu e das flores!",
    esconderijoIdx: 2,
    itens: ["☁️", "🌈", "🐱", "🍓", "🐝", "🌼", "⛵", "🍃", "☀️"],
  },
];

export function MiniJogoGatinho({
  titulo = "Ache o Gatinho Escondido",
  alunoId,
  alunoNome,
  onClose,
  onCompleted,
}: MiniJogoGatinhoProps) {
  const [rodadaIdx, setRodadaIdx] = useState(0);
  const [tentativasErradas, setTentativasErradas] = useState<number[]>([]);
  const [achou, setAchou] = useState(false);
  const [concluido, setConcluido] = useState(false);

  const rodada = RODADAS[rodadaIdx] || RODADAS[0];

  function tocarSlot(idx: number) {
    if (achou || concluido) return;
    if (idx === rodada.esconderijoIdx) {
      setAchou(true);
      falarTextoPtBr(`Você achou o gatinho, ${alunoNome}! Que boa observação!`);
      if (rodadaIdx >= RODADAS.length - 1) {
        setConcluido(true);
        if (alunoId) {
          const supabase = createVerticeBrowserClient();
          supabase.from("timeline_registros").insert({
            aluno_id: alunoId,
            ator_nome: alunoNome,
            ambiente: "casa",
            tipo_evento: "jogo_concluido",
            descricao: `Concluiu "${titulo}" (Ache o Gatinho) no seu ritmo.`,
          });
        }
        onCompleted?.();
      }
    } else {
      setTentativasErradas((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      falarTextoPtBr("Não estava aqui. Tente olhar outro lugar com calma!");
    }
  }

  function proximaRodada() {
    setRodadaIdx((i) => Math.min(RODADAS.length - 1, i + 1));
    setTentativasErradas([]);
    setAchou(false);
  }

  function reiniciar() {
    setRodadaIdx(0);
    setTentativasErradas([]);
    setAchou(false);
    setConcluido(false);
  }

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-amber-50 via-white to-[#EAF6FF] p-4 text-xs space-y-3.5 overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-extrabold text-[#1F3F7A]"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar
        </button>
        <button
          type="button"
          onClick={reiniciar}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-600"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Recomeçar
        </button>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase text-amber-700">
              Jogo • Atenção Visual
            </p>
            <h2 className="text-base font-extrabold text-[#1F3F7A]">{titulo}</h2>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10.5px] font-extrabold text-amber-900">
            Cena {rodadaIdx + 1}/{RODADAS.length}
          </span>
        </div>

        <p className="rounded-xl bg-[#EAF2FB]/70 px-3 py-2 font-bold text-[#1F3F7A]">
          💡 {rodada.dica}
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          {rodada.itens.map((emoji, idx) => {
            const ehGato = idx === rodada.esconderijoIdx;
            const tentado = tentativasErradas.includes(idx);
            const mostrar = achou && ehGato;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => tocarSlot(idx)}
                className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-2xl border-2 text-3xl transition active:scale-95 ${
                  mostrar
                    ? "border-emerald-500 bg-emerald-100 scale-105"
                    : tentado
                    ? "border-slate-200 bg-slate-100 opacity-50"
                    : "border-[#5A94D4]/25 bg-[#EAF2FB]/40 hover:bg-[#EAF2FB]"
                }`}
              >
                <span>{mostrar ? "🐱" : emoji === "lamp" ? "💡" : emoji}</span>
              </button>
            );
          })}
        </div>

        {achou && !concluido && (
          <button
            type="button"
            onClick={proximaRodada}
            className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 text-xs font-extrabold text-white"
          >
            Próxima cena →
          </button>
        )}

        {concluido && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-center space-y-2">
            <p className="flex items-center justify-center gap-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Parabéns, {alunoNome}! Você encontrou o gatinho em todas as cenas!
            </p>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" /> Voltar ao meu espaço
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
