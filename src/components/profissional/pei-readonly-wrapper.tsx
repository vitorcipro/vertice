"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Lock, ArrowLeft, Eye } from "lucide-react";

const ACTION_BLOCK_REGEX =
  /(aprovar|salvar|editar|adicionar|atribuir|excluir|remover|registrar|gerar|despachar|atualizar|enviar|nova meta|novo)/i;

export function PeiReadOnlyWrapper({
  alunoId,
  alunoNome,
  children,
}: {
  alunoId: string;
  alunoNome: string;
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function lockInputs() {
      if (!el) return;
      el.querySelectorAll("input, textarea, select").forEach((node) => {
        const inp = node as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
        inp.setAttribute("disabled", "true");
        inp.classList.add("opacity-75", "cursor-not-allowed");
      });

      el.querySelectorAll("button").forEach((btn) => {
        const text = (btn.textContent || "").trim();
        if (ACTION_BLOCK_REGEX.test(text)) {
          btn.setAttribute("disabled", "true");
          btn.classList.add("opacity-45", "cursor-not-allowed", "pointer-events-none");
          btn.title = "Somente a Profissional Responsável pode editar ou aprovar o PEI.";
        }
      });
    }

    lockInputs();
    const obs = new MutationObserver(lockInputs);
    obs.observe(el, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#A99BE8]/70 bg-[#EAF2FB] px-5 py-3.5 text-xs text-[#1F3F7A] shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#5A94D4] shadow-2xs">
            <Eye className="h-4 w-4" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
              <Lock className="h-3.5 w-3.5 text-[#5A94D4]" />
              Modo Somente Leitura — Profissional de Apoio ({alunoNome})
            </p>
            <p className="mt-0.5 text-[11px] text-[#1F3F7A]/80">
              Você pode consultar o PEI Bimestral e navegar entre as seções para alinhar seus atendimentos. Alterações, registros de semana e aprovação do plano são exclusivos da Profissional Responsável (LGPD Art. 14).
            </p>
          </div>
        </div>

        <Link
          href={`/profissional/criancas/${alunoId}/apoio`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Ficha de Apoio
        </Link>
      </div>

      <div ref={containerRef}>{children}</div>
    </div>
  );
}
