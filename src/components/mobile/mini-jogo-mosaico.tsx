"use client";

import { useState, useMemo } from "react";
import { ArrowLeft, RotateCcw, Sparkles, CheckCircle2, Palette } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { falarTextoPtBr } from "@/lib/vertice-speech";

interface MiniJogoMosaicoProps {
  titulo?: string;
  alunoId: string;
  alunoNome: string;
  onClose: () => void;
  onCompleted?: () => void;
}

const PALETA = [
  { id: "ceu", hex: "#5A94D4", label: "Azul Céu" },
  { id: "sol", hex: "#E9A80B", label: "Amarelo Sol" },
  { id: "folha", hex: "#34A853", label: "Verde Folha" },
  { id: "flor", hex: "#E57373", label: "Coral Suave" },
  { id: "lilas", hex: "#A99BE8", label: "Lilás Calmo" },
];

const ALVO_GRADE = [
  "ceu", "ceu", "sol", "ceu", "ceu",
  "ceu", "folha", "folha", "folha", "ceu",
  "ceu", "ceu", "flor", "ceu", "ceu",
  "lilas", "lilas", "lilas", "lilas", "lilas",
  "folha", "folha", "folha", "folha", "folha",
];

export function MiniJogoMosaico({
  titulo = "Mosaico de Cores & Pintura",
  alunoId,
  alunoNome,
  onClose,
  onCompleted,
}: MiniJogoMosaicoProps) {
  const [corAtiva, setCorAtiva] = useState(PALETA[0]);
  const [celulas, setCelulas] = useState<Array<string | null>>(() => Array(25).fill(null));
  const [concluido, setConcluido] = useState(false);

  const pintadasCount = useMemo(() => celulas.filter(Boolean).length, [celulas]);
  const progressoPct = Math.min(100, Math.round((pintadasCount / 25) * 100));

  function pintarCelula(idx: number) {
    if (concluido) return;
    setCelulas((prev) => {
      const prox = [...prev];
      prox[idx] = prox[idx] === corAtiva.hex ? null : corAtiva.hex;
      const preenchidas = prox.filter(Boolean).length;
      if (preenchidas >= 16) {
        setConcluido(true);
        falarTextoPtBr(`Que lindo mosaico você criou, ${alunoNome}! Sem pressa e cheio de cor!`);
        if (alunoId) {
          const supabase = createVerticeBrowserClient();
          supabase.from("timeline_registros").insert({
            aluno_id: alunoId,
            ator_nome: alunoNome,
            ambiente: "casa",
            tipo_evento: "jogo_concluido",
            descricao: `Jogou "${titulo}" (Mosaico/Pintura) com tranquilidade.`,
          });
        }
        onCompleted?.();
      }
      return prox;
    });
  }

  function aplicarModeloGuiado() {
    setCelulas(
      ALVO_GRADE.map((idCor) => PALETA.find((p) => p.id === idCor)?.hex || "#5A94D4")
    );
    setConcluido(true);
    falarTextoPtBr(`Olha que mosaico bonito ficou, ${alunoNome}!`);
    onCompleted?.();
  }

  function reiniciar() {
    setCelulas(Array(25).fill(null));
    setConcluido(false);
  }

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-[#EAF6FF] via-white to-[#F7F4FF] p-4 text-xs space-y-3.5 overflow-y-auto">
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
          <RotateCcw className="h-3.5 w-3.5" /> Limpar
        </button>
      </div>

      <div className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">
              Jogo • Mosaico &amp; Pintura
            </p>
            <h2 className="text-base font-extrabold text-[#1F3F7A]">{titulo}</h2>
          </div>
          <span className="rounded-full bg-[#EAF2FB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A]">
            {progressoPct}%
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {PALETA.map((c) => {
            const sel = corAtiva.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCorAtiva(c)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-[10.5px] font-extrabold transition ${
                  sel ? "border-[#1F3F7A] bg-[#EAF2FB] scale-105" : "border-slate-200 bg-white"
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full border border-black/15"
                  style={{ backgroundColor: c.hex }}
                />
                {c.label.split(" ")[0]}
              </button>
            );
          })}
        </div>

        <div className="mx-auto grid w-64 grid-cols-5 gap-1.5 rounded-2xl bg-slate-100 p-2.5">
          {celulas.map((hex, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => pintarCelula(idx)}
              style={{ backgroundColor: hex || "#FFFFFF" }}
              className="aspect-square cursor-pointer rounded-xl border border-slate-200 shadow-2xs transition active:scale-90"
              aria-label={`Quadradinho ${idx + 1}`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={aplicarModeloGuiado}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/60 py-2 text-[11px] font-extrabold text-[#1F3F7A]"
        >
          <Palette className="h-3.5 w-3.5 text-[#5A94D4]" />
          Completar mosaico colorido
        </button>

        {concluido && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-center space-y-2">
            <p className="flex items-center justify-center gap-1 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Muito bem, {alunoNome}! Seu mosaico ficou incrível!
            </p>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" /> Concluir brincadeira
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
