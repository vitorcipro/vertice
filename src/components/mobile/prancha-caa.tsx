"use client";

import { useState } from "react";
import { Volume2, Send, RotateCcw, CheckCircle2 } from "lucide-react";
import { falarTextoPtBr } from "@/lib/vertice-speech";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface Pictograma {
  id: string;
  emoji: string;
  label: string;
  fala: string;
  corBg: string;
}

const CATEGORIAS_CAA: Array<{ id: string; label: string; itens: Pictograma[] }> = [
  {
    id: "necessidades",
    label: "Necessidades",
    itens: [
      { id: "agua", emoji: "💧", label: "Água", fala: "Quero água, por favor", corBg: "bg-sky-50 border-sky-300" },
      { id: "banheiro", emoji: "🚻", label: "Banheiro", fala: "Preciso ir ao banheiro", corBg: "bg-sky-50 border-sky-300" },
      { id: "comida", emoji: "🍎", label: "Lanche", fala: "Estou com fome, quero lanchar", corBg: "bg-sky-50 border-sky-300" },
      { id: "ajuda", emoji: "🙋", label: "Ajuda", fala: "Preciso de ajuda, por favor", corBg: "bg-indigo-50 border-indigo-300" },
      { id: "sim", emoji: "✅", label: "Sim", fala: "Sim", corBg: "bg-emerald-50 border-emerald-300" },
      { id: "nao", emoji: "❌", label: "Não", fala: "Não quero agora", corBg: "bg-rose-50 border-rose-300" },
    ],
  },
  {
    id: "sentimentos",
    label: "Sentimentos",
    itens: [
      { id: "feliz", emoji: "😊", label: "Feliz", fala: "Estou me sentindo feliz", corBg: "bg-amber-50 border-amber-300" },
      { id: "calmo", emoji: "😌", label: "Calmo", fala: "Estou tranquilo e calmo", corBg: "bg-emerald-50 border-emerald-300" },
      { id: "cansado", emoji: "😴", label: "Cansado", fala: "Estou cansado", corBg: "bg-purple-50 border-purple-300" },
      { id: "triste", emoji: "😢", label: "Triste", fala: "Estou triste e quero um abraço", corBg: "bg-sky-50 border-sky-300" },
      { id: "bravo", emoji: "😠", label: "Zangado", fala: "Estou zangado e preciso me acalmar", corBg: "bg-orange-50 border-orange-300" },
      { id: "dor", emoji: "🤕", label: "Dor", fala: "Estou sentindo dor ou incômodo", corBg: "bg-rose-50 border-rose-300" },
    ],
  },
  {
    id: "pausa",
    label: "Pausa / Sensorial",
    itens: [
      { id: "pausa", emoji: "⏸️", label: "Pausa 5 min", fala: "Preciso de uma pausa de 5 minutos", corBg: "bg-purple-50 border-purple-300" },
      { id: "barulho", emoji: "🎧", label: "Muito barulho", fala: "Está muito barulho aqui, quero meu fone ou lugar calmo", corBg: "bg-amber-50 border-amber-300" },
      { id: "luz", emoji: "🕶️", label: "Luz forte", fala: "A luz está muito forte para mim", corBg: "bg-amber-50 border-amber-300" },
      { id: "cantinho", emoji: "🛋️", label: "Canto calmo", fala: "Quero ir para o cantinho calmo", corBg: "bg-emerald-50 border-emerald-300" },
      { id: "respirar", emoji: "🌬️", label: "Respirar", fala: "Quero respirar fundo devagar", corBg: "bg-sky-50 border-sky-300" },
      { id: "devagar", emoji: "🐢", label: "Mais devagar", fala: "Pode falar um pouco mais devagar, por favor", corBg: "bg-indigo-50 border-indigo-300" },
    ],
  },
  {
    id: "atividades",
    label: "Atividades",
    itens: [
      { id: "jogar", emoji: "🎮", label: "Jogar", fala: "Quero jogar agora", corBg: "bg-indigo-50 border-indigo-300" },
      { id: "desenhar", emoji: "🎨", label: "Desenhar", fala: "Quero desenhar ou pintar", corBg: "bg-purple-50 border-purple-300" },
      { id: "musica", emoji: "🎵", label: "Música", fala: "Quero ouvir música", corBg: "bg-sky-50 border-sky-300" },
      { id: "terminei", emoji: "🏁", label: "Terminei", fala: "Eu já terminei a atividade", corBg: "bg-emerald-50 border-emerald-300" },
      { id: "brincar", emoji: "🧩", label: "Brincar", fala: "Quero brincar", corBg: "bg-amber-50 border-amber-300" },
      { id: "casa", emoji: "🏠", label: "Ir pra casa", fala: "Quero ir para casa", corBg: "bg-sky-50 border-sky-300" },
    ],
  },
];

function estaNoHorarioEscolar(inicio?: string | null, fim?: string | null): boolean {
  const agora = new Date();
  const dow = agora.getDay();
  if (dow === 0 || dow === 6) return false;
  const toMin = (hhmm: string, def: number) => {
    const p = String(hhmm || "").split(":");
    if (p.length < 2) return def;
    const h = Number(p[0]);
    const m = Number(p[1]);
    return Number.isNaN(h) || Number.isNaN(m) ? def : h * 60 + m;
  };
  const ini = toMin(inicio || "07:30", 7 * 60 + 30);
  const end = toMin(fim || "12:00", 12 * 60);
  const now = agora.getHours() * 60 + agora.getMinutes();
  return now >= ini && now <= end;
}

export function PranchaCaa({
  alunoId,
  alunoNome,
  horarioEscolarInicio = "07:30",
  horarioEscolarFim = "12:00",
  onAvisoRegistrado,
}: {
  alunoId: string;
  alunoNome: string;
  horarioEscolarInicio?: string;
  horarioEscolarFim?: string;
  onAvisoRegistrado?: (msg: string) => void;
}) {
  const [catAtiva, setCatAtiva] = useState("necessidades");
  const [frase, setFrase] = useState<Pictograma[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [enviadoOk, setEnviadoOk] = useState(false);

  const categoria = CATEGORIAS_CAA.find((c) => c.id === catAtiva) || CATEGORIAS_CAA[0];

  function tocarPictograma(p: Pictograma) {
    falarTextoPtBr(p.fala);
    setEnviadoOk(false);
    setFrase((prev) => [...prev.slice(-3), p]);
  }

  function falarFraseCompleta() {
    if (frase.length === 0) return;
    const texto = frase.map((f) => f.fala).join(". ");
    falarTextoPtBr(texto);
  }

  /**
   * Regra de roteamento automático (Item 23):
   * - Sem botões extras para a criança escolher destinatário.
   * - Sempre avisa a Família.
   * - Somente durante o horário escolar, também avisa o Professor.
   * - NUNCA envia alerta para o Terapeuta.
   */
  async function enviarAvisoAutomatico() {
    if (frase.length === 0 || !alunoId) return;
    setEnviando(true);
    try {
      const resumo = frase.map((f) => `${f.emoji} ${f.label}`).join(" • ");
      const textoFala = frase.map((f) => f.fala).join(". ");
      const noHorarioEscola = estaNoHorarioEscolar(horarioEscolarInicio, horarioEscolarFim);

      const supabase = createVerticeBrowserClient();

      // 1. Sempre notifica a Família
      await supabase.from("notificacoes_familia").insert({
        aluno_id: alunoId,
        tipo: "caa",
        titulo: `Prancha CAA — ${alunoNome} enviou um pedido`,
        mensagem: `${resumo} — "${textoFala}"`,
        lida: false,
      });

      // 2. Somente no horário escolar: avisa também o Professor (nunca o Terapeuta!)
      if (noHorarioEscola) {
        await supabase.from("registros_evolucao").insert({
          aluno_id: alunoId,
          autor_nome: alunoNome,
          origem: "escola",
          descricao: `[CAA • Horário Escolar] ${resumo} — "${textoFala}"`,
          sentimento: "atencao",
        });
      }

      falarTextoPtBr("Prontinho! Seu aviso já foi enviado.");
      setEnviadoOk(true);
      onAvisoRegistrado?.(
        noHorarioEscola
          ? "Aviso CAA enviado para a Família e para o Professor (horário escolar)."
          : "Aviso CAA enviado para a Família."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#1F3F7A]">Prancha de Comunicação (CAA)</h3>
          <p className="text-[10.5px] text-slate-500">Toque nas figuras para falar e avisar</p>
        </div>
        {frase.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setFrase([]);
              setEnviadoOk(false);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10.5px] font-bold text-slate-600"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Limpar
          </button>
        )}
      </div>

      {/* Barra da frase montada */}
      <div className="rounded-2xl border-2 border-[#EAF2FB] bg-[#EAF2FB]/45 p-3 space-y-2.5">
        {frase.length === 0 ? (
          <p className="text-center text-[11px] font-semibold text-slate-500 py-1">
            Toque nas figuras abaixo para montar seu pedido
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {frase.map((item, idx) => (
                <span
                  key={`${item.id}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#5A94D4]/30 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#1F3F7A]"
                >
                  <span className="text-base">{item.emoji}</span>
                  {item.label}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={falarFraseCompleta}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4] bg-white py-2.5 text-xs font-extrabold text-[#1F3F7A]"
              >
                <Volume2 className="h-4 w-4" /> Falar alto
              </button>
              <button
                type="button"
                disabled={enviando}
                onClick={enviarAvisoAutomatico}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
              >
                <Send className="h-4 w-4 text-[#E9A80B]" />
                {enviando ? "Enviando..." : "Avisar"}
              </button>
            </div>
          </>
        )}

        {enviadoOk && (
          <p className="flex items-center justify-center gap-1 text-[11px] font-extrabold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Aviso enviado!
          </p>
        )}
      </div>

      {/* Categorias */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {CATEGORIAS_CAA.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCatAtiva(cat.id)}
            className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
              catAtiva === cat.id
                ? "bg-[#1F3F7A] text-white"
                : "border border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grade de Pictogramas */}
      <div className="grid grid-cols-3 gap-2">
        {categoria.itens.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => tocarPictograma(p)}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-2 py-3 text-center transition active:scale-95 ${p.corBg}`}
          >
            <span className="text-3xl leading-none">{p.emoji}</span>
            <span className="mt-1.5 text-[11px] font-extrabold text-[#1F3F7A]">{p.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
