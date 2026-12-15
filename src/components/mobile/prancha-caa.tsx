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
      { id: "bravo", emoji: "😠", label: "Irritado", fala: "Estou irritado e preciso me acalmar", corBg: "bg-orange-50 border-orange-300" },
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

export function PranchaCaa({
  alunoId,
  alunoNome,
  onAvisoRegistrado,
}: {
  alunoId: string;
  alunoNome: string;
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

  async function registrarPedidoAdulto() {
    if (frase.length === 0 || !alunoId || enviando) return;
    setEnviando(true);
    const texto = frase.map((f) => `${f.emoji} ${f.label}`).join(" + ");
    const falaCompleta = frase.map((f) => f.fala).join(". ");
    falarTextoPtBr(falaCompleta);

    try {
      const supabase = createVerticeBrowserClient();
      const temAlertaSensorial = frase.some((f) =>
        ["pausa", "barulho", "luz", "dor", "bravo", "triste"].includes(f.id)
      );
      await supabase.from("registros_evolucao").insert({
        aluno_id: alunoId,
        autor_nome: `${alunoNome} (Prancha CAA)`,
        origem: "aluno",
        descricao: `[Pedido CAA] ${texto} — "${falaCompleta}"`,
        sentimento: temAlertaSensorial ? "alerta" : "positivo",
        nivel_risco: temAlertaSensorial ? "amarelo" : "verde",
      });
      await supabase.from("timeline_registros").insert({
        aluno_id: alunoId,
        ator_nome: alunoNome,
        ambiente: "aluno",
        tipo_evento: "pedido_caa",
        descricao: `[Prancha CAA] ${falaCompleta}`,
      });
      await supabase.rpc("registrar_alerta_caa", {
        p_aluno_id: alunoId,
        p_aluno_nome: alunoNome,
        p_resumo_pictogramas: texto,
        p_fala_completa: falaCompleta,
      });
      await supabase.rpc("vertice_registrar_notificacao_familia", {
        p_aluno_id: alunoId,
        p_tipo: temAlertaSensorial ? "caa_urgente" : "caa_pedido",
        p_titulo: temAlertaSensorial
          ? `Prancha CAA — ${alunoNome} precisa de atenção`
          : `Prancha CAA — ${alunoNome} enviou um pedido`,
        p_mensagem: `${texto} — "${falaCompleta}"`,
      });
      setEnviadoOk(true);
      onAvisoRegistrado?.(`Pedido enviado: ${texto}`);
    } catch {
      onAvisoRegistrado?.("Falado em voz alta!");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Barra de frase montada */}
      <section className="rounded-2xl border-2 border-[#5A94D4]/45 bg-white p-3 shadow-2xs">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
            Minha Fala (Toque nos cartões)
          </span>
          {frase.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFrase([]);
                setEnviadoOk(false);
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold text-[#1F3F7A]/70 hover:text-[#1F3F7A]"
            >
              <RotateCcw className="h-3 w-3" />
              Limpar
            </button>
          )}
        </div>

        <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-xl bg-[#EAF2FB]/60 p-2">
          {frase.length === 0 ? (
            <span className="text-[11px] font-semibold text-[#1F3F7A]/55">
              Toque em qualquer figura abaixo para falar em voz alta...
            </span>
          ) : (
            frase.map((item, idx) => (
              <span
                key={`${item.id}-${idx}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[#5A94D4]/30 bg-white px-2.5 py-1 text-xs font-extrabold text-[#1F3F7A] shadow-2xs"
              >
                <span className="text-base">{item.emoji}</span>
                {item.label}
              </span>
            ))
          )}
        </div>

        {frase.length > 0 && (
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={falarFraseCompleta}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB] py-2 text-[11px] font-extrabold text-[#1F3F7A]"
            >
              <Volume2 className="h-4 w-4 text-[#5A94D4]" />
              Falar Tudo
            </button>
            <button
              type="button"
              disabled={enviando}
              onClick={registrarPedidoAdulto}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white disabled:opacity-60"
            >
              {enviadoOk ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#E9A80B]" />
                  Avisado!
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  {enviando ? "Avisando..." : "Avisar Adulto"}
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Seletor de Categorias CAA */}
      <div className="grid grid-cols-2 gap-1.5">
        {CATEGORIAS_CAA.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCatAtiva(cat.id)}
            className={`cursor-pointer rounded-xl py-2 text-[11px] font-extrabold transition ${
              catAtiva === cat.id
                ? "bg-[#1F3F7A] text-white shadow-2xs"
                : "border border-[#5A94D4]/25 bg-white text-[#1F3F7A] hover:bg-[#EAF2FB]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grade de Pictogramas Grandes */}
      <div className="grid grid-cols-2 gap-2.5">
        {categoria.itens.map((pic) => (
          <button
            key={pic.id}
            type="button"
            onClick={() => tocarPictograma(pic)}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-4 text-center shadow-2xs transition active:scale-95 ${pic.corBg}`}
          >
            <span className="text-4xl leading-none">{pic.emoji}</span>
            <span className="text-xs font-extrabold text-[#1F3F7A]">{pic.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
