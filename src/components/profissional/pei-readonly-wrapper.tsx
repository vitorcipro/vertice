"use client";

import Link from "next/link";
import { Lock, ArrowLeft, Eye } from "lucide-react";

export function PeiReadOnlyWrapper({
  alunoId,
  alunoNome,
  especialidadeUsuario,
  coordenadorNome,
  children,
}: {
  alunoId: string;
  alunoNome: string;
  especialidadeUsuario?: string | null;
  coordenadorNome?: string | null;
  children: React.ReactNode;
}) {
  const papelTexto = especialidadeUsuario?.trim()
    ? `${especialidadeUsuario.trim()} (Equipe Multidisciplinar)`
    : "Equipe Multidisciplinar";

  return (
    <div className="space-y-4">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#A99BE8]/70 bg-[#EAF2FB] px-5 py-3.5 text-xs text-[#1F3F7A] shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#5A94D4] shadow-2xs">
            <Eye className="h-4 w-4" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
              <Lock className="h-3.5 w-3.5 text-[#5A94D4]" />
              Modo Consulta — {papelTexto} ({alunoNome})
            </p>
            <p className="mt-0.5 text-[11px] text-[#1F3F7A]/80">
              Você atua neste caso como <strong>{papelTexto}</strong>.{" "}
              {coordenadorNome
                ? `A coordenação do PEI está com ${coordenadorNome}. `
                : ""}
              Esta tela exibe o plano em modo leitura limpa. Para contribuir com barreiras, hiperfocos, receitas ou pareceres, utilize a ficha da criança.
            </p>
          </div>
        </div>

        <Link
          href={`/profissional/criancas/${alunoId}/apoio`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Ficha da Criança
        </Link>
      </div>

      <div>{children}</div>
    </div>
  );
}
