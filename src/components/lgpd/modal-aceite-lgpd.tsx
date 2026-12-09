"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, CheckCircle2, Lock, LogOut } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeLogo } from "@/components/vertice-logo";

interface ModalAceiteLgpdProps {
  versaoAtual: string;
  nomeUsuario?: string;
}

export function ModalAceiteLgpd({ versaoAtual, nomeUsuario }: ModalAceiteLgpdProps) {
  const router = useRouter();
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [aceitouArt14, setAceitouArt14] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleAceitar(e: React.FormEvent) {
    e.preventDefault();
    if (!aceitouTermos || !aceitouArt14 || salvando) return;
    setErro(null);
    setSalvando(true);

    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("registrar_aceite_lgpd", {
        p_versao: versaoAtual,
        p_user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
      });

      if (error || !data?.ok) {
        setErro(data?.erro || error?.message || "Não foi possível registrar seu aceite agora.");
        return;
      }

      router.refresh();
    } catch {
      setErro("Erro de conexão ao registrar o consentimento. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleSair() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const podeContinuar = aceitouTermos && aceitouArt14 && !salvando;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#EAF2FB] px-4 py-8 text-[#1F3F7A]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lgpd-consent-title"
        className="w-full max-w-lg rounded-3xl border border-[#5A94D4]/35 bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="sm" className="mb-3" />
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF2FB] text-[#1F3F7A]">
            <ShieldCheck className="h-6 w-6 text-[#5A94D4]" />
          </div>
          <h1 id="lgpd-consent-title" className="text-lg font-extrabold text-[#1F3F7A]">
            Consentimento e Proteção de Dados (LGPD Art. 14)
          </h1>
          <p className="mt-1 text-xs text-[#1F3F7A]/75">
            {nomeUsuario ? `Olá, ${nomeUsuario.split(" ")[0]}! ` : ""}
            Antes de acessar o Vértice, confirme seu consentimento como responsável legal.
          </p>
        </div>

        <div className="max-h-56 space-y-2.5 overflow-y-auto rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/45 p-4 text-xs leading-relaxed text-[#1F3F7A]/90">
          <p className="font-extrabold text-[#1F3F7A]">
            Termo de Consentimento para Dados de Crianças e Adolescentes — Versão {versaoAtual}
          </p>
          <p>
            1. <strong>Finalidade exclusiva:</strong> Os dados cadastrados no Vértice (rotinas,
            relatos, metas, atividades e interações educativas) são tratados exclusivamente para
            apoiar o desenvolvimento, a inclusão escolar e o acompanhamento clínico/pedagógico da
            criança, sempre no seu melhor interesse (Lei nº 13.709/2018 — LGPD, Art. 14).
          </p>
          <p>
            2. <strong>Acesso restrito e controlado:</strong> Nenhuma informação é vendida ou
            compartilhada com terceiros. Apenas a família e os profissionais ou educadores
            expressamente vinculados por código único ou solicitação aceita têm acesso ao prontuário,
            respeitando o sigilo de cada ambiente.
          </p>
          <p>
            3. <strong>Uso responsável de Inteligência Artificial:</strong> O Apoio IA não emite
            diagnósticos médicos, não prescreve medicamentos e conta com filtros de proteção para
            situações de risco. Seus dados pessoais não são usados para treinar modelos públicos.
          </p>
          <p>
            4. <strong>Seus direitos:</strong> Você pode consultar, corrigir, exportar ou revogar
            este consentimento e solicitar a exclusão dos dados a qualquer momento.
          </p>
        </div>

        <form onSubmit={handleAceitar} className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#5A94D4]/25 bg-white p-3 text-xs">
            <input
              type="checkbox"
              checked={aceitouTermos}
              onChange={(e) => setAceitouTermos(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1F3F7A]"
            />
            <span>
              Li e concordo com os Termos de Uso e a Política de Privacidade do Vértice (
              <strong>versão {versaoAtual}</strong>).
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#5A94D4]/25 bg-white p-3 text-xs">
            <input
              type="checkbox"
              checked={aceitouArt14}
              onChange={(e) => setAceitouArt14(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1F3F7A]"
            />
            <span>
              Declaro ser pai, mãe ou responsável legal e <strong>autorizo especificamente</strong> o
              tratamento dos dados da criança/adolescente na plataforma Vértice (LGPD Art. 14, §1º).
            </span>
          </label>

          {erro && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
            >
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={!podeContinuar}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 text-[#E9A80B]" />
            {salvando ? "Registrando consentimento..." : "Aceitar e acessar o Vértice"}
          </button>

          <div className="flex items-center justify-between pt-1 text-[11px] text-[#1F3F7A]/65">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3" />
              Versão {versaoAtual} • Registro auditável
            </span>
            <button
              type="button"
              onClick={handleSair}
              className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#5A94D4] hover:underline"
            >
              <LogOut className="h-3 w-3" />
              Sair da conta
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
