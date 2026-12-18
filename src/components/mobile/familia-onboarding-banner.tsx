"use client";

import { useState } from "react";
import { HeartHandshake, CheckCircle2, Sparkles, ChevronDown } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface FamiliaOnboardingBannerProps {
  userId: string;
  userName: string;
  jaVistoInicial?: boolean;
}

export function FamiliaOnboardingBanner({
  userId,
  userName,
  jaVistoInicial = false,
}: FamiliaOnboardingBannerProps) {
  const [expandido, setExpandido] = useState(!jaVistoInicial);
  const [visto, setVisto] = useState(jaVistoInicial);

  const primeiroNome = (userName || "Família").split(" ")[0];

  async function marcarComoLido() {
    setVisto(true);
    setExpandido(false);
    try {
      const supabase = createVerticeBrowserClient();
      await supabase
        .from("perfis_usuarios")
        .update({ onboarding_familia_visto: true })
        .eq("id", userId);
    } catch {
      // ignora erro secundário
    }
  }

  if (visto && !expandido) {
    return (
      <button
        type="button"
        onClick={() => setExpandido(true)}
        className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#5A94D4]/30 bg-white/90 px-3.5 py-2.5 text-left text-[11px] font-bold text-[#1F3F7A] shadow-2xs hover:bg-white"
      >
        <span className="flex items-center gap-1.5">
          <HeartHandshake className="h-3.5 w-3.5 text-[#5A94D4]" />
          Guia rápido: qual é o papel da Família no Vértice?
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-[#5A94D4]" />
      </button>
    );
  }

  return (
    <section className="rounded-2xl border border-[#5A94D4]/40 bg-gradient-to-br from-[#EAF2FB] via-white to-[#F7F3FF] p-4 shadow-2xs text-xs space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1F3F7A] text-white">
            <Sparkles className="h-4 w-4 text-[#E9A80B]" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
              Bem-vindo(a), {primeiroNome}!
            </p>
            <h3 className="text-sm font-extrabold text-[#1F3F7A]">
              Aqui a Família é protagonista ativa
            </h3>
          </div>
        </div>
      </div>

      <p className="text-[11.5px] leading-relaxed text-slate-700">
        No Vértice, <strong>pai, mãe e responsáveis</strong> mantêm os dados em dia e são os maiores responsáveis por{" "}
        <strong>acompanhar as metas, verificar os resultados no dia a dia e dar retorno</strong> tanto para a{" "}
        <strong>Escola</strong> quanto para a <strong>Psicoterapeuta / equipe clínica</strong>.
      </p>

      <div className="grid grid-cols-1 gap-1.5 text-[11px] text-[#1F3F7A]">
        <div className="rounded-xl bg-white/90 px-3 py-2 border border-[#5A94D4]/20">
          <strong>1. Crie autonomia e viva metas em família:</strong> marque o que fizeram em casa (rotina, higiene, receitas, jogos e passeios).
        </div>
        <div className="rounded-xl bg-white/90 px-3 py-2 border border-[#5A94D4]/20">
          <strong>2. Mantenha laudos e medicações em dia:</strong> anexe fotos/PDFs, escolha quem pode ver e conte como a criança reagiu.
        </div>
        <div className="rounded-xl bg-white/90 px-3 py-2 border border-[#5A94D4]/20">
          <strong>3. Conecte Escola e Clínica:</strong> seus relatos e retornos alimentam o trabalho conjunto — e o cuidador/ATE envia recados direto para vocês.
        </div>
      </div>

      <button
        type="button"
        onClick={marcarComoLido}
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white hover:opacity-95"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-[#E9A80B]" />
        Entendi, vamos acompanhar juntos!
      </button>
    </section>
  );
}
