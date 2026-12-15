"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, CheckCircle2, ArrowLeft } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { mensagemErroAuth } from "@/lib/auth-errors";

export function RecuperarSenhaForm() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const emailLimpo = email.trim().toLowerCase();
    if (!emailLimpo) return;

    setEnviando(true);
    setErro(null);
    try {
      const supabase = createVerticeBrowserClient();
      const redirectTo = `${window.location.origin}/redefinir-senha`;
      const { error } = await supabase.auth.resetPasswordForEmail(emailLimpo, {
        redirectTo,
      });

      if (error) {
        setErro(mensagemErroAuth(error.message));
      } else {
        setEnviado(true);
      }
    } catch {
      setErro("Não foi possível enviar o link agora. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div className="space-y-4 text-center text-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-base font-extrabold text-[#1F3F7A]">Link enviado para o seu e-mail!</h2>
        <p className="text-xs leading-relaxed text-slate-600">
          Verifique a caixa de entrada (e o spam) de <strong>{email.trim().toLowerCase()}</strong>.
          Ao clicar no link recebido, você será direcionado(a) para criar sua nova senha no Vértice.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-5 py-2.5 text-xs font-extrabold text-white hover:opacity-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para o Login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {erro && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
          {erro}
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-bold text-[#1F3F7A]">E-mail cadastrado</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A94D4]" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seuemail@exemplo.com.br"
            className="h-11 w-full rounded-xl border border-[#5A94D4]/35 bg-white pl-10 pr-3 text-sm text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white transition hover:opacity-95 disabled:opacity-50"
      >
        {enviando ? "Enviando link..." : "Enviar link de recuperação"}
      </button>

      <div className="text-center">
        <Link href="/login" className="text-xs font-bold text-[#5A94D4] hover:text-[#1F3F7A]">
          ← Voltar para o Login
        </Link>
      </div>
    </form>
  );
}
