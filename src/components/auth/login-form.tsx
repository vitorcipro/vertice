"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock, IdCard, Smile, Delete, ArrowLeft, Sparkles } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import {
  FIGURAS_SENHA_ALUNO,
  formatarSegredoAluno,
  type ModoSenhaAluno,
} from "@/lib/vertice-auth-helpers";

interface AlunoLookup {
  existe: boolean;
  email_login?: string;
  modo_senha?: ModoSenhaAluno;
  primeiro_nome?: string;
}

export function LoginForm() {
  const [aba, setAba] = useState<"principal" | "aluno_pei">("principal");

  // Login Unificado (E-mail, RA ou CPF + Senha)
  const [identificador, setIdentificador] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);

  // Login lúdico do Aluno PEI (Apelido + Figuras / PIN / Senha) — 100% preservado
  const [apelidoAluno, setApelidoAluno] = useState("");
  const [alunoInfo, setAlunoInfo] = useState<AlunoLookup | null>(null);
  const [figurasSelecionadas, setFigurasSelecionadas] = useState<string[]>([]);
  const [pinAluno, setPinAluno] = useState("");
  const [senhaTextoAluno, setSenhaTextoAluno] = useState("");
  const [mostrarSenhaAluno, setMostrarSenhaAluno] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleLoginUnificado(e: React.FormEvent) {
    e.preventDefault();
    const idLimpo = identificador.trim();
    if (!idLimpo || !password) {
      setErro("Informe seu e-mail, RA ou CPF e a sua senha.");
      return;
    }

    setErro(null);
    setLoading(true);

    try {
      let emailFinal = idLimpo.toLowerCase();
      const usouRaOuCpf = !idLimpo.includes("@");

      // Se digitou RA (ex.: CHI-2026-0005/SP) ou CPF (ex.: 555.666.777-88), resolve o e-mail
      if (usouRaOuCpf) {
        const res = await fetch("/api/portal-aluno/resolver-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identificador: idLimpo }),
        });
        const resolved = await res.json().catch(() => ({}));
        if (!res.ok || !resolved?.ok || !resolved?.email) {
          setErro(
            resolved?.erro ||
              "RA ou CPF não encontrado. Confira os dados ou entre com seu e-mail."
          );
          setLoading(false);
          return;
        }
        emailFinal = String(resolved.email).toLowerCase();
      }

      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: emailFinal,
        password,
      });

      if (error) {
        if (usouRaOuCpf) {
          const failRes = await fetch("/api/portal-aluno/resolver-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identificador: idLimpo, registrarFalha: true }),
          });
          const failData = await failRes.json().catch(() => ({}));
          setErro(failData?.erro || "Senha incorreta. Confira seus dados e tente novamente.");
        } else {
          setErro("E-mail ou senha incorretos. Confira seus dados e tente novamente.");
        }
        setLoading(false);
        return;
      }

      if (usouRaOuCpf) {
        fetch("/api/portal-aluno/resolver-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identificador: idLimpo, limparFalhas: true }),
        }).catch(() => {});
      }

      // Navegação completa garante envio imediato dos cookies novos de sessão ao middleware/SSR
      window.location.assign("/ola");
    } catch {
      setErro("Não foi possível conectar agora. Tente novamente.");
      setLoading(false);
    }
  }

  async function handleLoginGoogle() {
    setErro(null);
    setLoadingGoogle(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/ola`,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setErro(
          "Login com Google ainda não está habilitado no servidor de autenticação. Verifique o provedor Google no Supabase Auth."
        );
        setLoadingGoogle(false);
      }
    } catch {
      setErro("Não foi possível iniciar o login com Google agora.");
      setLoadingGoogle(false);
    }
  }

  async function handleBuscarAluno(e: React.FormEvent) {
    e.preventDefault();
    const clean = apelidoAluno.trim().toLowerCase();
    if (!clean) return;

    setErro(null);
    setLoading(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("consultar_modo_login_aluno", {
        p_codigo_acesso: clean,
      });

      if (error || !data?.existe) {
        setErro(
          "Não encontramos esse apelido de acesso visual. Se você usa RA escolar, entre pela aba 'Entrar (E-mail / RA / CPF)'."
        );
        setLoading(false);
        return;
      }

      setAlunoInfo(data as AlunoLookup);
      setFigurasSelecionadas([]);
      setPinAluno("");
      setSenhaTextoAluno("");
    } catch {
      setErro("Erro ao buscar acesso do aluno.");
    } finally {
      setLoading(false);
    }
  }

  async function handleEntrarAluno(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!alunoInfo?.email_login) return;

    const modo = alunoInfo.modo_senha || "texto";
    let segredoBruto = "";

    if (modo === "figuras") {
      if (figurasSelecionadas.length < 4) {
        setErro("Escolha 4 figuras na ordem da sua senha.");
        return;
      }
      segredoBruto = figurasSelecionadas.join("-");
    } else if (modo === "pin") {
      if (pinAluno.length < 4) {
        setErro("Digite os 4 números do seu PIN.");
        return;
      }
      segredoBruto = pinAluno;
    } else {
      if (!senhaTextoAluno.trim()) {
        setErro("Digite sua senha.");
        return;
      }
      segredoBruto = senhaTextoAluno;
    }

    setErro(null);
    setLoading(true);
    try {
      const supabase = createVerticeBrowserClient();
      const senhaFormatada = formatarSegredoAluno(modo, segredoBruto);

      const { error } = await supabase.auth.signInWithPassword({
        email: alunoInfo.email_login,
        password: senhaFormatada,
      });

      if (error) {
        setErro("Senha incorreta! Tente de novo com calma.");
        setFigurasSelecionadas([]);
        setPinAluno("");
        setLoading(false);
        return;
      }

      window.location.assign("/ola");
    } catch {
      setErro("Não foi possível entrar agora. Tente novamente.");
      setLoading(false);
    }
  }

  function adicionarFigura(id: string) {
    if (figurasSelecionadas.length >= 4) return;
    setFigurasSelecionadas((prev) => [...prev, id]);
    setErro(null);
  }

  return (
    <div className="space-y-4">
      {/* Alternador de modo de entrada */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#5A94D4]/30 bg-[#EAF2FB]/70 p-1">
        <button
          type="button"
          onClick={() => {
            setAba("principal");
            setErro(null);
          }}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
            aba === "principal"
              ? "bg-[#1F3F7A] text-white shadow-xs"
              : "text-[#1F3F7A]/75 hover:bg-white/70"
          }`}
        >
          <IdCard className="h-3.5 w-3.5" />
          E-mail, RA ou CPF
        </button>
        <button
          type="button"
          onClick={() => {
            setAba("aluno_pei");
            setErro(null);
          }}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
            aba === "aluno_pei"
              ? "bg-[#5A94D4] text-white shadow-xs"
              : "text-[#1F3F7A]/75 hover:bg-white/70"
          }`}
        >
          <Smile className="h-3.5 w-3.5" />
          Acesso Figuras / PIN
        </button>
      </div>

      {erro && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900"
        >
          {erro}
        </div>
      )}

      {/* ====================================================================
          ABA 1: LOGIN UNIFICADO (ESCOLA, CLÍNICA, RESPONSÁVEL OU ESTUDANTE)
         ==================================================================== */}
      {aba === "principal" && (
        <div className="space-y-4">
          <form onSubmit={handleLoginUnificado} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="vertice-identificador" className="block text-xs font-bold text-[#1F3F7A]">
                E-mail, RA (Estudante) ou CPF (Responsável)
              </label>
              <div className="relative">
                <IdCard className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A94D4]" />
                <input
                  id="vertice-identificador"
                  type="text"
                  required
                  autoComplete="username"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  placeholder="seu.email@exemplo.com, RA ou CPF"
                  className="h-11 w-full rounded-xl border border-[#5A94D4]/35 bg-white pr-3.5 pl-10 text-sm text-[#1F3F7A] outline-none transition focus:border-[#1F3F7A] focus:ring-2 focus:ring-[#5A94D4]/25"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="vertice-password" className="block text-xs font-bold text-[#1F3F7A]">
                  Senha
                </label>
                <Link
                  href="/recuperar-senha"
                  className="text-xs font-semibold text-[#5A94D4] hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A94D4]" />
                <input
                  id="vertice-password"
                  type={mostrarSenha ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-[#5A94D4]/35 bg-white pr-11 pl-10 text-sm text-[#1F3F7A] outline-none transition focus:border-[#1F3F7A] focus:ring-2 focus:ring-[#5A94D4]/25"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setMostrarSenha((prev) => !prev)}
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#1F3F7A]/70 transition hover:bg-[#EAF2FB] hover:text-[#1F3F7A]"
                >
                  {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || loadingGoogle}
              className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
            >
              {loading ? "Entrando..." : "Entrar no Vértice"}
            </button>
          </form>

          {/* Divisor + Botão Oficial Google (Login / Cadastro) */}
          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-slate-200" />
            <span className="mx-3 shrink-0 text-[11px] font-bold text-slate-400">ou</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            disabled={loading || loadingGoogle}
            onClick={handleLoginGoogle}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white text-xs font-extrabold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            {loadingGoogle ? "Conectando com Google..." : "Continuar com conta Google"}
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <Link href="/cadastro" className="font-bold text-[#1F3F7A] hover:underline">
              Criar conta nova
            </Link>
            <Link href="/convite" className="font-bold text-[#5A94D4] hover:underline">
              Tenho um código de convite
            </Link>
          </div>
        </div>
      )}

      {/* ====================================================================
          ABA 2: LOGIN LÚDICO DO ALUNO PEI (APELIDO + FIGURAS / PIN / SENHA)
         ==================================================================== */}
      {aba === "aluno_pei" && !alunoInfo && (
        <form onSubmit={handleBuscarAluno} className="space-y-4">
          <div className="rounded-2xl border border-[#A99BE8]/50 bg-[#EAF2FB]/60 p-3.5 text-xs text-[#1F3F7A]">
            <p className="flex items-center gap-1.5 font-extrabold">
              <Sparkles className="h-4 w-4 text-[#E9A80B]" />
              Espaço Inclusivo do Aluno (Figuras / PIN)
            </p>
            <p className="mt-1 text-[11px] text-[#1F3F7A]/80">
              Digite seu apelido Vértice para entrar com suas figuras secretas, PIN ou senha escolhida!
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vertice-apelido" className="block text-xs font-bold text-[#1F3F7A]">
              Seu apelido de acesso
            </label>
            <input
              id="vertice-apelido"
              type="text"
              required
              autoCapitalize="none"
              autoCorrect="off"
              value={apelidoAluno}
              onChange={(e) => setApelidoAluno(e.target.value)}
              placeholder="Ex.: lucas, alberto, leticia..."
              className="h-11 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3.5 text-sm font-bold text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full cursor-pointer rounded-xl bg-[#5A94D4] text-sm font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Procurando..." : "Continuar →"}
          </button>
        </form>
      )}

      {aba === "aluno_pei" && alunoInfo && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-[#EAF2FB] px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-bold text-[#5A94D4]">Olá, explorador!</p>
              <p className="text-sm font-extrabold text-[#1F3F7A]">{alunoInfo.primeiro_nome}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAlunoInfo(null);
                setErro(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1F3F7A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trocar
            </button>
          </div>

          {alunoInfo.modo_senha === "figuras" && (
            <div className="space-y-3">
              <p className="text-center text-xs font-extrabold text-[#1F3F7A]">
                Toque nas suas 4 figuras secretas na ordem:
              </p>

              <div className="flex items-center justify-center gap-2">
                {[0, 1, 2, 3].map((slot) => {
                  const figId = figurasSelecionadas[slot];
                  const fig = FIGURAS_SENHA_ALUNO.find((f) => f.id === figId);
                  return (
                    <div
                      key={slot}
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-2xl ${
                        fig
                          ? "border-[#1F3F7A] bg-[#EAF2FB]"
                          : "border-dashed border-[#5A94D4]/45 bg-white"
                      }`}
                    >
                      {fig ? fig.emoji : ""}
                    </div>
                  );
                })}
                {figurasSelecionadas.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFigurasSelecionadas((prev) => prev.slice(0, -1))}
                    title="Apagar última figura"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {FIGURAS_SENHA_ALUNO.map((fig) => (
                  <button
                    key={fig.id}
                    type="button"
                    onClick={() => adicionarFigura(fig.id)}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-[#5A94D4]/30 bg-white py-2.5 transition hover:border-[#1F3F7A] hover:bg-[#EAF2FB] active:scale-95"
                  >
                    <span className="text-2xl">{fig.emoji}</span>
                    <span className="mt-0.5 text-[10px] font-bold text-[#1F3F7A]">
                      {fig.label}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loading || figurasSelecionadas.length < 4}
                onClick={() => handleEntrarAluno()}
                className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white disabled:opacity-50"
              >
                {loading ? "Entrando..." : "Entrar no Meu Espaço"}
              </button>
            </div>
          )}

          {alunoInfo.modo_senha === "pin" && (
            <form onSubmit={handleEntrarAluno} className="space-y-3">
              <p className="text-center text-xs font-extrabold text-[#1F3F7A]">
                Digite seu PIN de 4 números:
              </p>
              <div className="flex justify-center gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#5A94D4]/40 bg-white text-xl font-extrabold text-[#1F3F7A]"
                  >
                    {pinAluno[i] ? "●" : ""}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, idx) =>
                  k === "" ? (
                    <div key={idx} />
                  ) : k === "del" ? (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPinAluno((p) => p.slice(0, -1))}
                      className="flex h-11 cursor-pointer items-center justify-center rounded-xl bg-[#EAF2FB] font-bold text-[#1F3F7A]"
                    >
                      <Delete className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (pinAluno.length < 4) setPinAluno((p) => p + k);
                      }}
                      className="h-11 cursor-pointer rounded-xl border border-[#5A94D4]/30 bg-white text-base font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                    >
                      {k}
                    </button>
                  )
                )}
              </div>
              <button
                type="submit"
                disabled={loading || pinAluno.length < 4}
                className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white disabled:opacity-50"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          )}

          {(!alunoInfo.modo_senha || alunoInfo.modo_senha === "texto") && (
            <form onSubmit={handleEntrarAluno} className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#1F3F7A]">
                  Digite sua senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A94D4]" />
                  <input
                    type={mostrarSenhaAluno ? "text" : "password"}
                    required
                    value={senhaTextoAluno}
                    onChange={(e) => setSenhaTextoAluno(e.target.value)}
                    placeholder="Sua senha"
                    className="h-11 w-full rounded-xl border border-[#5A94D4]/35 bg-white pr-11 pl-10 text-sm text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setMostrarSenhaAluno((prev) => !prev)}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                  >
                    {mostrarSenhaAluno ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white"
              >
                {loading ? "Entrando..." : "Entrar no Meu Espaço"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
