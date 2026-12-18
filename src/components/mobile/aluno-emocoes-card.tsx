"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { falarTextoPtBr } from "@/lib/vertice-speech";

interface AlunoEmocoesCardProps {
  alunoId: string;
  alunoNome: string;
  onNotify?: (msg: string) => void;
}

const EMOCOES = [
  {
    id: "feliz",
    emoji: "😊",
    label: "Feliz",
    cor: "border-amber-300 bg-amber-50/70",
    ativo: "border-[#E9A80B] bg-amber-100 ring-2 ring-[#E9A80B]/30",
    fala: "Que bom saber que você está feliz hoje! Vamos aproveitar no seu ritmo!",
    sentimento: "positivo",
  },
  {
    id: "calmo",
    emoji: "😌",
    label: "Calmo",
    cor: "border-emerald-200 bg-emerald-50/60",
    ativo: "border-emerald-500 bg-emerald-100 ring-2 ring-emerald-300/40",
    fala: "Que legal estar calmo e tranquilo! Esse é um ótimo momento para explorar.",
    sentimento: "positivo",
  },
  {
    id: "triste",
    emoji: "😢",
    label: "Triste",
    cor: "border-sky-200 bg-sky-50/60",
    ativo: "border-sky-500 bg-sky-100 ring-2 ring-sky-300/40",
    fala: "Tudo bem se sentir triste às vezes. Você pode pedir um abraço e ir bem devagar hoje.",
    sentimento: "atencao",
  },
  {
    id: "zangado",
    emoji: "😠",
    label: "Zangado",
    cor: "border-rose-200 bg-rose-50/60",
    ativo: "border-rose-500 bg-rose-100 ring-2 ring-rose-300/40",
    fala: "Entendi que você está zangado. Que tal respirar bem devagar três vezes antes de continuar?",
    sentimento: "atencao",
  },
  {
    id: "assustado",
    emoji: "😨",
    label: "Assustado",
    cor: "border-purple-200 bg-purple-50/60",
    ativo: "border-purple-500 bg-purple-100 ring-2 ring-purple-300/40",
    fala: "Você está seguro aqui. Se quiser, chame um adulto de confiança para ficar pertinho.",
    sentimento: "atencao",
  },
  {
    id: "cansado",
    emoji: "😴",
    label: "Cansado",
    cor: "border-slate-200 bg-slate-50/80",
    ativo: "border-slate-500 bg-slate-200/70 ring-2 ring-slate-300/50",
    fala: "Se o corpo está cansado, tudo bem fazer uma pausa tranquila e descansar um pouco.",
    sentimento: "neutro",
  },
];

export function AlunoEmocoesCard({ alunoId, alunoNome, onNotify }: AlunoEmocoesCardProps) {
  const [selecionada, setSelecionada] = useState<(typeof EMOCOES)[number] | null>(null);

  async function escolherEmocao(em: (typeof EMOCOES)[number]) {
    setSelecionada(em);
    falarTextoPtBr(em.fala);

    if (!alunoId) return;
    try {
      const supabase = createVerticeBrowserClient();
      await Promise.all([
        supabase.from("registros_evolucao").insert({
          aluno_id: alunoId,
          autor_nome: alunoNome,
          origem: "aluno",
          descricao: `Check-in de emoção: ${em.emoji} ${em.label}.`,
          sentimento: em.sentimento,
        }),
        supabase.from("timeline_registros").insert({
          aluno_id: alunoId,
          ator_nome: alunoNome,
          ambiente: "casa",
          tipo_evento: "checkin_emocao",
          descricao: `Marcou em Suas Emoções: ${em.emoji} ${em.label}.`,
        }),
      ]);
      onNotify?.(`Emoção registrada: ${em.emoji} ${em.label}`);
    } catch {
      // ignora erro secundário
    }
  }

  return (
    <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold text-[#1F3F7A]">Suas emoções</p>
          <p className="text-[11px] text-slate-500">Toque no emoji que mostra como você está agora</p>
        </div>
        <button
          type="button"
          onClick={() =>
            falarTextoPtBr(
              `Oi ${alunoNome}! Como estão suas emoções agora? Toque no emoji que mais combina com você.`
            )
          }
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#EAF2FB] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
        >
          <Volume2 className="h-3.5 w-3.5" /> Ouvir
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {EMOCOES.map((em) => {
          const isSel = selecionada?.id === em.id;
          return (
            <button
              key={em.id}
              type="button"
              onClick={() => escolherEmocao(em)}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 py-2.5 px-1.5 transition active:scale-95 ${
                isSel ? em.ativo : em.cor
              }`}
            >
              <span className="text-3xl leading-none" role="img" aria-label={em.label}>
                {em.emoji}
              </span>
              <span className="mt-1.5 text-[11px] font-extrabold text-[#1F3F7A]">
                {em.label}
              </span>
            </button>
          );
        })}
      </div>

      {selecionada && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/65 px-3 py-2.5 text-[11.5px] font-bold text-[#1F3F7A]">
          <span className="text-lg leading-none">{selecionada.emoji}</span>
          <p className="leading-snug">{selecionada.fala}</p>
        </div>
      )}
    </section>
  );
}
