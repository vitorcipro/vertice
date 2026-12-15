"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  KeyRound,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  LogOut,
  Lock,
  Loader2,
  Copy,
  Check,
  FileText,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeLogo } from "@/components/vertice-logo";

interface AdminSecurityGateProps {
  adminId: string;
  adminEmail: string;
  adminNome: string;
  adminCargo: string;
  termoAdminAceitoInicial: boolean;
  precisaTrocarSenhaInicial: boolean;
  mfaObrigatorio: boolean;
  children: React.ReactNode;
}

export function AdminSecurityGate({
  adminId,
  adminEmail,
  adminNome,
  adminCargo,
  termoAdminAceitoInicial,
  precisaTrocarSenhaInicial,
  mfaObrigatorio,
  children,
}: AdminSecurityGateProps) {
  const router = useRouter();

  const initialStep = !termoAdminAceitoInicial
    ? "termo_admin"
    : precisaTrocarSenhaInicial
    ? "password"
    : mfaObrigatorio
    ? "checking"
    : "ready";

  const [step, setStep] = useState<
    "termo_admin" | "checking" | "password" | "mfa_enroll" | "mfa_verify" | "ready"
  >(initialStep);

  // Passo 0: Termo Administrativo (Provisório em Desenvolvimento)
  const [leuTermoAdmin, setLeuTermoAdmin] = useState(false);
  const [salvandoTermo, setSalvandoTermo] = useState(false);

  // Passo 1: Troca obrigatória de senha forte (12+ chars, número e caractere especial)
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmaSenha, setConfirmaSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | null>(null);

  // Passo 2: 2FA / TOTP nativo do Supabase Auth
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCodeSvg, setQrCodeSvg] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [codigo2fa, setCodigo2fa] = useState("");
  const [verificando2fa, setVerificando2fa] = useState(false);
  const [erro2fa, setErro2fa] = useState<string | null>(null);
  const [copiouSecret, setCopiouSecret] = useState(false);
  const [mfaIndisponivelMsg, setMfaIndisponivelMsg] = useState<string | null>(null);

  const temMin12 = novaSenha.length >= 12;
  const temNumero = /\d/.test(novaSenha);
  const temEspecial = /[^A-Za-z0-9]/.test(novaSenha);
  const temMaiuscula = /[A-Z]/.test(novaSenha);
  const senhaValida =
    temMin12 && temNumero && temEspecial && novaSenha === confirmaSenha && novaSenha !== "Vertice@2026";

  async function checarMfa() {
    if (!mfaObrigatorio) {
      setStep("ready");
      return;
    }

    setStep("checking");
    setErro2fa(null);
    setMfaIndisponivelMsg(null);

    try {
      const supabase = createVerticeBrowserClient();
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (aalData?.currentLevel === "aal2") {
        setStep("ready");
        return;
      }

      const { data: factorsData, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) {
        setMfaIndisponivelMsg(
          "O 2FA (TOTP) ainda não respondeu neste projeto Supabase (" + listErr.message + ")."
        );
        setStep("mfa_enroll");
        return;
      }

      const verifiedTotp = (factorsData?.totp || []).find((f) => f.status === "verified");
      if (verifiedTotp) {
        setFactorId(verifiedTotp.id);
        setStep("mfa_verify");
        return;
      }

      const unverified = (factorsData?.all || []).filter(
        (f) => f.factor_type === "totp" && f.status !== "verified"
      );
      for (const uf of unverified) {
        try {
          await supabase.auth.mfa.unenroll({ factorId: uf.id });
        } catch {
          // ignora
        }
      }

      const { data: enrollData, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Vértice Admin 2FA",
      });

      if (enrollErr || !enrollData) {
        setMfaIndisponivelMsg(
          enrollErr?.message ||
            "Ative TOTP (App Authenticator) em Authentication → MFA no painel do Supabase para concluir o 2FA."
        );
        setStep("mfa_enroll");
        return;
      }

      setFactorId(enrollData.id);
      setQrCodeSvg(enrollData.totp?.qr_code || null);
      setTotpSecret(enrollData.totp?.secret || null);
      setStep("mfa_enroll");
    } catch (err: unknown) {
      setMfaIndisponivelMsg(
        err instanceof Error ? err.message : "Erro ao verificar autenticação em duas etapas."
      );
      setStep("mfa_enroll");
    }
  }

  useEffect(() => {
    if (step === "checking") {
      checarMfa();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  async function handleAceitarTermoAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!leuTermoAdmin) return;
    setSalvandoTermo(true);
    try {
      const supabase = createVerticeBrowserClient();
      const agora = new Date().toISOString();
      await supabase
        .from("admin_usuarios")
        .update({ termo_admin_aceito_em: agora, atualizado_em: agora })
        .eq("id", adminId);

      try {
        await supabase.from("admin_audit_logs").insert({
          admin_id: adminId,
          admin_email: adminEmail,
          admin_nome: adminNome,
          acao: "aceite_termo_admin",
          entidade: "admin_usuarios",
          entidade_id: adminId,
          resumo: "Aceitou o Termo de Acesso Administrativo (Versão em Desenvolvimento).",
        });
      } catch {
        // log opcional
      }

      if (precisaTrocarSenhaInicial) {
        setStep("password");
      } else if (mfaObrigatorio) {
        setStep("checking");
      } else {
        setStep("ready");
      }
    } finally {
      setSalvandoTermo(false);
    }
  }

  async function handleSalvarNovaSenha(e: React.FormEvent) {
    e.preventDefault();
    if (!temMin12 || !temNumero || !temEspecial) {
      setErroSenha("A senha administrativa precisa ter no mínimo 12 caracteres, 1 número e 1 caractere especial.");
      return;
    }
    if (novaSenha === "Vertice@2026") {
      setErroSenha("Escolha uma senha pessoal diferente da senha inicial padrão.");
      return;
    }
    if (novaSenha !== confirmaSenha) {
      setErroSenha("A confirmação de senha não confere.");
      return;
    }

    setSalvandoSenha(true);
    setErroSenha(null);
    try {
      const supabase = createVerticeBrowserClient();
      const { error: updAuthErr } = await supabase.auth.updateUser({ password: novaSenha });
      if (updAuthErr) {
        setErroSenha(updAuthErr.message);
        setSalvandoSenha(false);
        return;
      }

      await supabase
        .from("admin_usuarios")
        .update({
          precisa_trocar_senha: false,
          atualizado_em: new Date().toISOString(),
        })
        .eq("id", adminId);

      try {
        await supabase.from("admin_audit_logs").insert({
          admin_id: adminId,
          admin_email: adminEmail,
          admin_nome: adminNome,
          acao: "troca_senha_primeiro_acesso",
          entidade: "admin_usuarios",
          entidade_id: adminId,
          resumo: "Concluiu a troca obrigatória de senha forte (12+ caracteres).",
        });
      } catch {
        // log opcional
      }

      if (mfaObrigatorio) {
        setStep("checking");
      } else {
        setStep("ready");
      }
    } finally {
      setSalvandoSenha(false);
    }
  }

  async function handleVerificar2fa(e: React.FormEvent) {
    e.preventDefault();
    const code = codigo2fa.replace(/\D/g, "").trim();
    if (code.length !== 6 || !factorId) {
      setErro2fa("Digite o código de 6 dígitos exibido no seu aplicativo autenticador.");
      return;
    }

    setVerificando2fa(true);
    setErro2fa(null);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });

      if (error) {
        setErro2fa("Código inválido ou expirado. Confira o relógio do celular e tente o próximo código.");
        setVerificando2fa(false);
        return;
      }

      setStep("ready");
      router.refresh();
    } finally {
      setVerificando2fa(false);
    }
  }

  async function handleSair() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (step === "ready") {
    return <>{children}</>;
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#1D2228] px-4 py-10 text-[#1F3F7A]">
      <div className="w-full max-w-md rounded-3xl border border-[#5A94D4]/35 bg-white p-7 shadow-2xl">
        <div className="mb-5 flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="sm" />
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FB] px-3 py-1 text-[11px] font-extrabold text-[#1F3F7A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#5A94D4]" />
            Painel Administrativo • Vértice
          </span>
          <p className="mt-2 text-xs font-bold text-slate-700">{adminNome}</p>
          <p className="text-[11px] text-slate-500">
            {adminCargo} • {adminEmail}
          </p>
        </div>

        {step === "termo_admin" && (
          <form onSubmit={handleAceitarTermoAdmin} className="space-y-4 text-xs">
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-center text-amber-950">
              <p className="flex items-center justify-center gap-1.5 text-sm font-extrabold">
                <FileText className="h-4 w-4 text-amber-700" />
                Termo de Confidencialidade Administrativa
              </p>
              <p className="mt-2 rounded-xl bg-white/90 px-3 py-3 text-xs font-extrabold tracking-wide text-[#1F3F7A] border border-amber-200">
                EM DESENVOLVIMENTO, NENHUM DADO AINDA É REAL
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-amber-900">
                O texto jurídico definitivo de confidencialidade e compliance LGPD para Sócios e Colaboradores da Vértice Ltda será publicado antes da abertura comercial (janela 15/01 a 29/01/2027).
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <input
                type="checkbox"
                checked={leuTermoAdmin}
                onChange={(e) => setLeuTermoAdmin(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1F3F7A]"
              />
              <span className="text-[11px] font-semibold text-slate-700">
                Estou ciente de que este ambiente administrativo está em desenvolvimento e concordo com a política interna de acesso restrito e auditoria.
              </span>
            </label>

            <button
              type="submit"
              disabled={!leuTermoAdmin || salvandoTermo}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4 text-[#E9A80B]" />
              {salvandoTermo ? "Registrando..." : "Aceitar e Continuar para o Painel Admin"}
            </button>
          </form>
        )}

        {step === "checking" && (
          <div className="flex flex-col items-center py-8 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#1F3F7A]" />
            <p className="mt-3 text-xs font-semibold text-slate-600">
              Validando segurança da sessão e 2FA...
            </p>
          </div>
        )}

        {step === "password" && (
          <form onSubmit={handleSalvarNovaSenha} className="space-y-4 text-xs">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950">
              <p className="flex items-center gap-1.5 font-extrabold">
                <KeyRound className="h-4 w-4 text-amber-700" />
                Primeiro Acesso — Defina sua Senha Pessoal
              </p>
              <p className="mt-1 text-[11px] leading-relaxed">
                Por segurança corporativa, substitua a senha temporária por uma senha forte antes de acessar o financeiro.
              </p>
            </div>

            {erroSenha && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 font-semibold text-rose-800">
                {erroSenha}
              </div>
            )}

            <div>
              <label className="mb-1 block font-bold text-slate-700">Nova Senha Administrativa *</label>
              <div className="relative">
                <input
                  type={mostrarSenha ? "text" : "password"}
                  required
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Mínimo 12 caracteres"
                  className="h-10 w-full rounded-xl border border-slate-300 pr-10 pl-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-500"
                >
                  {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Confirmar Nova Senha *</label>
              <input
                type={mostrarSenha ? "text" : "password"}
                required
                value={confirmaSenha}
                onChange={(e) => setConfirmaSenha(e.target.value)}
                placeholder="Repita a nova senha"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>

            <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-[11px]">
              <p className={temMin12 ? "font-bold text-emerald-700" : "text-slate-500"}>
                {temMin12 ? "✓" : "○"} Mínimo de 12 caracteres
              </p>
              <p className={temNumero ? "font-bold text-emerald-700" : "text-slate-500"}>
                {temNumero ? "✓" : "○"} Pelo menos 1 número (0–9)
              </p>
              <p className={temEspecial ? "font-bold text-emerald-700" : "text-slate-500"}>
                {temEspecial ? "✓" : "○"} Pelo menos 1 caractere especial (! @ # $ % & *)
              </p>
              <p className={temMaiuscula ? "font-bold text-emerald-700" : "text-slate-500"}>
                {temMaiuscula ? "✓" : "○"} Letra maiúscula (recomendado)
              </p>
            </div>

            <button
              type="submit"
              disabled={salvandoSenha || !senhaValida}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {salvandoSenha
                ? "Atualizando senha..."
                : mfaObrigatorio
                ? "Salvar Senha e Ir para 2FA"
                : "Salvar Senha e Entrar no Painel Admin"}
            </button>
          </form>
        )}

        {(step === "mfa_enroll" || step === "mfa_verify") && (
          <form onSubmit={handleVerificar2fa} className="space-y-4 text-xs">
            <div className="rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB]/65 p-3.5 text-[#1F3F7A]">
              <p className="flex items-center gap-1.5 font-extrabold">
                <Smartphone className="h-4 w-4 text-[#5A94D4]" />
                {step === "mfa_enroll"
                  ? "Ativar Verificação em Duas Etapas (2FA)"
                  : "Verificação em Duas Etapas (2FA)"}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed">
                {step === "mfa_enroll"
                  ? "Escaneie o QR Code abaixo usando o Google Authenticator, Microsoft Authenticator ou Authy e digite o código de 6 dígitos."
                  : "Abra seu aplicativo autenticador e informe o código atual de 6 dígitos."}
              </p>
            </div>

            {mfaIndisponivelMsg && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-amber-950 space-y-2">
                <p className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  Configuração de 2FA pendente no Supabase
                </p>
                <p>{mfaIndisponivelMsg}</p>
                <button
                  type="button"
                  onClick={() => setStep("ready")}
                  className="mt-1 cursor-pointer rounded-lg bg-amber-700 px-3 py-1.5 font-bold text-white"
                >
                  Continuar temporariamente
                </button>
              </div>
            )}

            {step === "mfa_enroll" && qrCodeSvg && (
              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4">
                <img
                  src={qrCodeSvg}
                  alt="QR Code 2FA Vértice Admin"
                  className="h-44 w-44 rounded-lg border border-slate-100"
                />
                {totpSecret && (
                  <div className="mt-3 w-full rounded-xl bg-slate-50 p-2.5 text-center">
                    <p className="text-[10px] font-bold uppercase text-slate-500">
                      Ou digite a chave manualmente:
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-2">
                      <code className="text-[11px] font-extrabold tracking-wider text-[#1F3F7A]">
                        {totpSecret}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(totpSecret);
                          setCopiouSecret(true);
                          setTimeout(() => setCopiouSecret(false), 2000);
                        }}
                        className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-200"
                        title="Copiar chave"
                      >
                        {copiouSecret ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {erro2fa && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 font-semibold text-rose-800">
                {erro2fa}
              </div>
            )}

            {factorId && (
              <>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Código de 6 dígitos do Authenticator *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={codigo2fa}
                    onChange={(e) => setCodigo2fa(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="h-12 w-full rounded-xl border border-slate-300 text-center font-mono text-xl font-extrabold tracking-[0.4em] text-[#1F3F7A]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verificando2fa || codigo2fa.length !== 6}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 text-sm font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {verificando2fa ? "Validando código..." : "Validar 2FA e Entrar no Painel"}
                </button>
              </>
            )}
          </form>
        )}

        <div className="mt-5 border-t border-slate-100 pt-4 text-center">
          <button
            type="button"
            onClick={handleSair}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#1F3F7A]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair / Trocar conta
          </button>
        </div>
      </div>
    </main>
  );
}
