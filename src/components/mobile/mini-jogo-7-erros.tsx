"use client";

import { useState } from "react";
import { ArrowLeft, RotateCcw, Sparkles, CheckCircle2 } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { falarTextoPtBr } from "@/lib/vertice-speech";

interface MiniJogo7ErrosProps {
  titulo?: string;
  alunoId: string;
  alunoNome: string;
  onClose: () => void;
  onCompleted?: () => void;
}

const DIFERENCAS = [
  { id: 1, original: "☀️", mudado: "🌙", dica: "Céu" },
  { id: 2, original: "🍎", mudado: "🍌", dica: "Fruta" },
  { id: 3, original: "🐶", mudado: "🐸", dica: "Bichinho" },
  { id: 4, original: "🚗", mudado: "🚲", dica: "Transporte" },
  { id: 5, original: "🌸", mudado: "🌵", dica: "Planta" },
  { id: 6, original: "🎵", mudado: "🎨", dica: "Arte" },
  { id: 7, original: "⭐", mudado: "🎈", dica: "Enfeite" },
];

export function MiniJogo7Erros({
  titulo = "Desafio das 7 Diferenças",
  alunoId,
  alunoNome,
  onClose,
  onCompleted,
}: MiniJogo7ErrosProps) {
  const [encontrados, setEncontrados] = useState<number[]>([]);
  const concluido = encontrados.length >= DIFERENCAS.length;

  function marcarDiferenca(id: number) {
    if (encontrados.includes(id)) return;
    const prox = [...encontrados, id];
    setEncontrados(prox);
    falarTextoPtBr(`Muito bem! Você achou ${prox.length} de 7 diferenças!`);

    if (prox.length >= DIFERENCAS.length) {
      falarTextoPtBr(`Incrível, ${alunoNome}! Você encontrou todas as 7 diferenças!`);
      if (alunoId) {
        const supabase = createVerticeBrowserClient();
        supabase.from("timeline_registros").insert({
          aluno_id: alunoId,
          ator_nome: alunoNome,
          ambiente: "casa",
          tipo_evento: "jogo_concluido",
          descricao: `Completou "${titulo}" (7 Diferenças) com atenção.`,
        });
      }
      onCompleted?.();
    }
  }

  function reiniciar() {
    setEncontrados([]);
  }

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-[#EAF2FB] via-white to-emerald-50/50 p-4 text-xs space-y-3.5 overflow-y-auto">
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

      <div className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">
              Jogo • Comparação &amp; Atenção
            </p>
            <h2 className="text-base font-extrabold text-[#1F3F7A]">{titulo}</h2>
          </div>
          <span className="rounded-full bg-[#EAF2FB] px-3 py-1 text-xs font-extrabold text-[#1F3F7A]">
            {encontrados.length} / 7 achados
          </span>
        </div>

        <p className="text-[11px] text-slate-600">
          Compare a <strong>Cena 1</strong> com a <strong>Cena 2</strong> e toque no item que mudou!
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5">
            <p className="text-center text-[10px] font-extrabold uppercase text-slate-500">
              Cena 1
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {DIFERENCAS.map((d) => (
                <div
                  key={d.id}
                  className="flex h-11 items-center justify-center rounded-xl bg-white text-2xl border border-slate-100"
                >
                  {d.original}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/40 p-2.5 space-y-1.5">
            <p className="text-center text-[10px] font-extrabold uppercase text-[#1F3F7A]">
              Cena 2 (Toque aqui)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {DIFERENCAS.map((d) => {
                const achado = encontrados.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => marcarDiferenca(d.id)}
                    className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border-2 text-2xl transition active:scale-95 ${
                      achado
                        ? "border-emerald-500 bg-emerald-100"
                        : "border-white bg-white hover:border-[#5A94D4]"
                    }`}
                  >
                    <span>{d.mudado}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {concluido && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-center space-y-2">
            <p className="flex items-center justify-center gap-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Excelente, {alunoNome}! Você encontrou todas as 7 diferenças!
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
