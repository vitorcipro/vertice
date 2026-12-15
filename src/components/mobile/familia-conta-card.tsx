"use client";

import { useState } from "react";
import { ShieldCheck, Sparkles, FileText, X } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaContaCardProps {
  userName: string;
  assinaturaFamilia: any;
  lgpdAceiteEm?: string | null;
  lgpdVersao?: string | null;
  criadoEm?: string | null;
}

export function FamiliaContaCard({
  userName,
  assinaturaFamilia,
  lgpdAceiteEm,
  lgpdVersao,
  criadoEm,
}: FamiliaContaCardProps) {
  const [modalTermo, setModalTermo] = useState(false);

  const st = assinaturaFamilia?.status || "trial";
  const diasTrial = Number(assinaturaFamilia?.dias_restantes_trial ?? 30);
  const origemConvite = assinaturaFamilia?.origem !== "direta";

  return (
    <>
      <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-3.5 text-xs shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#1F3F7A]">
            <Sparkles className="h-4 w-4 text-[#5A94D4]" />
            <span className="font-extrabold">Meu Plano Família &amp; LGPD</span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
              st === "ativa" || st === "cortesia"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-indigo-100 text-indigo-800"
            }`}
          >
            {st === "trial"
              ? `${diasTrial}d grátis`
              : st === "cortesia"
              ? "Cortesia"
              : st === "ativa"
              ? "Ativo"
              : st}
          </span>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-600">
          {st === "trial"
            ? origemConvite
              ? `Você ganhou 30 dias grátis pelo convite do profissional (${diasTrial} dia(s) restante(s)).`
              : `Período de experiência gratuito ativo (${diasTrial} dia(s) restante(s)).`
            : "Seu acesso ao App da Família e da Criança está ativo e protegido pela LGPD Art. 14."}
        </p>

        <button
          type="button"
          onClick={() => setModalTermo(true)}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/65 py-2 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
        >
          <FileText className="h-3.5 w-3.5 text-[#5A94D4]" />
          Consultar Termo LGPD &amp; Privacidade Aceito
        </button>
      </section>

      {modalTermo && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-[#1F3F7A]">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold">Termo de Consentimento LGPD</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalTermo(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-[#1F3F7A]">
              <p>
                <strong>Responsável:</strong> {userName}
              </p>
              <p>
                <strong>Entrada no Vértice:</strong>{" "}
                {criadoEm ? new Date(criadoEm).toLocaleDateString("pt-BR") : "Registrada"}
              </p>
              <p>
                <strong>Consentimento aceito em:</strong>{" "}
                {lgpdAceiteEm ? new Date(lgpdAceiteEm).toLocaleString("pt-BR") : "Aceito no ingresso"}
              </p>
              <p>
                <strong>Versão:</strong> {lgpdVersao || "1.0-2026-12"}
              </p>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700">
              <p>
                <strong>1. Proteção Integral (LGPD Art. 14):</strong> Os dados da criança ou adolescente são tratados exclusivamente para apoiar o desenvolvimento, a inclusão escolar e o acompanhamento clínico-pedagógico, sempre no melhor interesse do menor.
              </p>
              <p>
                <strong>2. Controle Parental de Compartilhamento:</strong> Você decide quais laudos médicos podem ser visualizados pela escola (via chave individual em cada documento) e pode revogar acessos a qualquer momento.
              </p>
              <p>
                <strong>3. Validação Humana Obrigatória:</strong> Nenhuma conduta clínica, meta do PEI ou orientação sensível substitui o acompanhamento profissional habilitado.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setModalTermo(false)}
              className="mt-4 w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-extrabold text-white"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
