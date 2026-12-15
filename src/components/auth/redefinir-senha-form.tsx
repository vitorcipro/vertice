"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeLogo } from "@/components/vertice-logo";

export function RedefinirSenhaForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const obrigatorio = searchParams.get("obrigatorio") === "1";

  const [status, setStatus] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [ehAdmin, setEhAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const supabase = createVerticeBrowserClient();

    async function verificarSessao() {
      // Troca code PKCE na URL se vier do e-mail do Supabase
      const code = searchParams.get("code");
      if (code) {
        try {
          await supabase.auth.exchangeCodeForSession(code);
        } catch {
          // fallback para getSession
        }
      }

      // Aguarda um breve instante caso o token tenha vindo no #hash (implicit recovery)
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user) {
        if (!mounted) return;
        const u = data.session.user;
        setUserId(u.id);
        setEhAdmin(u.user_metadata?.admin_saas === true);
        setStatus("ready");
        return;
      }

      // Ouve evento PASSWORD_RECOVERY / SIGNED_IN
      const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        if (session?.user && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) {
          setUserId(session.user.id);
          setEhAdmin(session.user.user_metadata?.admin_saas === true);
          setStatus("ready");
        }
      });

      setTimeout(async () => {
        if (!mounted) return;
        const { data: retry } = await supabase.auth.getSession();
        if (retry?.session?.user) {
          setUserId(retry.session.user.id);
          setEhAdmin(retry.session.user.user_metadata?.admin_saas === true);
          setStatus("ready");
        } else {
          setStatus((prev) => (prev === "checking" ? "invalid" : prev));
        }
      }, 1800);

      return () => sub.subscription.unsubscribe();
    }

    verificarSessao();
    return () => {
      mounted = false;
    };
  }, [searchParams]);

  const minChars = ehAdmin ? 12 : 8;
  const okMin = novaSenha.length >= minChars;
  const okNum = /\d/.test(novaSenha);
  const okEsp = ehAdmin ? /[^A-Za-z0-9]/.test(novaSenha) : true;
  const formValido = okMin && okNum && okEsp && novaSenha === confirma;

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (!okMin || !okNum || !okEsp) {
      setErro(
        ehAdmin
          ? "A senha administrativa exige no mínimo 12 caracteres, 1 número e 1 caractere especial."
          : "A senha precisa ter no mínimo 8 caracteres misturando letras e números."
      );
      return;
    }
    if (novaSenha !== confirma) {
      setErro("As senhas digitadas não conferem.");
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const supabase = createVerticeBrowserClient();
      const { error: updErr } = await supabase.auth.updateUser({ password: novaSenha });
      if (updErr) {
        setErro(updErr.message);
        setSalvando(false);
        return;
      }

      if (userId) {
        if (ehAdmin) {
          await supabase
            .from("admin_usuarios")
            .update({ precisa_trocar_senha: false, atualizado_em: new Date().toISOString() })
            .eq("id", userId);
        } else {
          await supabase
            .from("perfis_usuarios")
            .update({ precisa_trocar_senha: false, atualizado_em: new Date().toISOString() })
            .eq("id", userId);
        }
      }

      setStatus("done");
      setTimeout(() => {
        router.replace(ehAdmin ? "/admin" : "/ola");
      }, 1400);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#EAF2FB] px-4 py-10 text-[#1F3F7A]">
      <div className="w-full max-w-md rounded-3xl border border-[#5A94D4]/30 bg-white p-7 shadow-lg">
        <div className="mb-5 flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="sm" />
          <h1 className="mt-3 text-xl font-extrabold text-[#1F3F7A]">
            {obrigatorio ? "Defina sua Nova Senha" : "Redefinir Senha"}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {obrigatorio
              ? "Sua senha foi resetada pelo suporte. Cadastre uma nova senha pessoal para continuar."
              : "Escolha uma nova senha segura para acessar o Vértice."}
          </p>
        </div>

        {status === "checking" && (
          <div className="flex flex-col items-center py-8 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#1F3F7A]" />
            <p className="mt-3 text-xs font-semibold text-slate-600">
              Validando link de recuperação...
            </p>
          </div>
        )}

        {status === "invalid" && (
          <div className="space-y-4 text-center text-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <p className="font-bold text-slate-700">
              Este link de recuperação expirou ou já foi utilizado.
            </p>
            <p className="text-slate-500">
              Solicite um novo link na tela de recuperação de senha (ou peça ao suporte Vértice um reset rápido).
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <Link
                href="/recuperar-senha"
                className="rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
              >
                Solicitar novo link
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
              >
                Voltar ao Login
              </Link>
            </div>
          </div>
        )}

        {status === "done" && (
          <div className="space-y-3 py-6 text-center text-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-extrabold text-emerald-800">Senha atualizada com sucesso!</p>
            <p className="text-slate-500">Redirecionando você para o Vértice...</p>
          </div>
        )}

        {status === "ready" && (
          <form onSubmit={handleSalvar} className="space-y-4 text-xs">
            {erro && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 font-semibold text-rose-800">
                {erro}
              </div>
            )}

            <div>
              <label className="mb-1 block font-bold text-slate-700">Nova Senha *</label>
              <div className="relative">
                <input
                  type={mostrar ? "text" : "password"}
                  required
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder={`Mínimo ${minChars} caracteres`}
                  className="h-10 w-full rounded-xl border border-slate-300 pr-10 pl-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setMostrar((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-500"
                >
                  {mostrar ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Confirmar Nova Senha *</label>
              <input
                type={mostrar ? "text" : "password"}
                required
                value={confirma}
                onChange={(e) => setConfirma(e.target.value)}
                placeholder="Repita a nova senha"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>

            <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-[11px]">
              <p className={okMin ? "font-bold text-emerald-700" : "text-slate-500"}>
                {okMin ? "✓" : "○"} Mínimo de {minChars} caracteres
              </p>
              <p className={okNum ? "font-bold text-emerald-700" : "text-slate-500"}>
                {okNum ? "✓" : "○"} Pelo menos 1 número (0–9)
              </p>
              {ehAdmin && (
                <p className={okEsp ? "font-bold text-emerald-700" : "text-slate-500"}>
                  {okEsp ? "✓" : "○"} Pelo menos 1 caractere especial (! @ # $ % & *)
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={salvando || !formValido}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {salvando ? "Salvando..." : "Salvar Nova Senha e Entrar"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
