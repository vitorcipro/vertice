"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ticket,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  ClipboardList,
  Sparkles,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeLogo } from "@/components/vertice-logo";

type PapelCodigoFamilia = "profissional_responsavel" | "profissional_apoio" | "professor";

function formatarPapelLabel(papel?: string): string {
  const p = (papel || "").toLowerCase();
  if (p === "profissional_apoio") return "Equipe Multidisciplinar";
  if (p === "profissional_responsavel" || p === "profissional") return "Profissional Responsável";
  if (p === "diretor_escola") return "Diretor(a) Escolar • Escola";
  if (p === "coordenador_escola") return "Coordenador(a) Pedagógico(a) • Escola";
  if (p === "professor_aee") return "Professor(a) do AEE • Escola";
  if (p === "apoio_escolar") return "Profissional de Apoio Escolar (AT) • Escola";
  if (p === "professor") return "Professor(a) • Escola";
  if (p === "pai") return "Família / Responsável";
  return papel || "Participante";
}

export default function PaginaConvite() {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [papelFamilia, setPapelFamilia] = useState<PapelCodigoFamilia>("profissional_responsavel");
  const [logado, setLogado] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    aluno_id?: string;
    aluno_nome?: string;
    papel_vinculo?: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codUrl = params.get("codigo");
    if (codUrl) setCodigo(codUrl.toUpperCase());

    const supabase = createVerticeBrowserClient();
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user;
      setLogado(Boolean(user));
      if (user) {
        const { data: perf } = await supabase
          .from("perfis_usuarios")
          .select("tipo")
          .eq("id", user.id)
          .maybeSingle();
        const t = (perf?.tipo || "").toLowerCase();
        if (t === "professor") setPapelFamilia("professor");
        else if (t === "profissional_apoio") setPapelFamilia("profissional_apoio");
        else setPapelFamilia("profissional_responsavel");
      }
    });
  }, []);

  const isCodigoFamilia = codigo.trim().toUpperCase().startsWith("FAM-");

  async function handleResgatar(e: React.FormEvent) {
    e.preventDefault();
    if (!codigo.trim() || loading) return;
    setErro(null);
    setLoading(true);

    try {
      const res = await fetch("/api/convite/resgatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: codigo.trim().toUpperCase(),
          papelDesejado: isCodigoFamilia ? papelFamilia : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 429 || data?.bloqueado) {
        setBloqueado(true);
        setErro(
          data?.erro ||
            "Muitas tentativas incorretas. Por segurança, o resgate foi bloqueado por 15 minutos."
        );
        return;
      }

      if (!res.ok || !data?.ok) {
        setErro(data?.erro || "Código inválido ou já utilizado.");
        return;
      }

      setBloqueado(false);
      let alunoIdResolvido: string | undefined = data.aluno_id || undefined;
      if (!alunoIdResolvido) {
        try {
          const supabase = createVerticeBrowserClient();
          const { data: userData } = await supabase.auth.getUser();
          if (userData?.user?.id) {
            const { data: vinc } = await supabase
              .from("vinculos_acesso")
              .select("aluno_id")
              .eq("usuario_id", userData.user.id)
              .eq("ativo", true)
              .order("criado_em", { ascending: false })
              .limit(1)
              .maybeSingle();
            if (vinc?.aluno_id) alunoIdResolvido = vinc.aluno_id;
          }
        } catch {}
      }

      setResultado({
        aluno_id: alunoIdResolvido,
        aluno_nome: data.aluno_nome,
        papel_vinculo: data.papel_vinculo,
      });
    } catch {
      setErro("Não foi possível validar o código agora.");
    } finally {
      setLoading(false);
    }
  }

  const papelLow = (resultado?.papel_vinculo || "").toLowerCase();
  const isEscolaOuApoio =
    papelLow.includes("professor") ||
    papelLow.includes("escola") ||
    papelLow.includes("apoio");
  const isProfResponsavel =
    papelLow === "profissional_responsavel" || papelLow === "profissional";
  const isFamilia = papelLow === "pai" || papelLow.includes("famil");

  const qsAnamnese = new URLSearchParams({
    modo: isEscolaOuApoio ? "professor" : "pais",
    ...(resultado?.aluno_id ? { aluno: resultado.aluno_id } : {}),
    ...(resultado?.aluno_nome ? { nome: resultado.aluno_nome } : {}),
    ...(isFamilia ? { fluxo: "familia" } : {}),
    ...(papelLow ? { origem: papelLow } : {}),
  }).toString();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#EAF2FB] px-4 py-10 text-[#1F3F7A]">
      <div className="w-full max-w-md rounded-3xl border border-[#5A94D4]/30 bg-white p-6 shadow-md">
        <div className="mb-4 flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="sm" withSlogan className="mb-2" />
          <h1 className="text-lg font-extrabold text-[#1F3F7A]">Código de Convite Vértice</h1>
          <p className="mt-1 text-xs text-[#1F3F7A]/75">
            Códigos são aleatórios e de <strong>acesso único</strong> (LGPD Art. 14).
          </p>
        </div>

        {resultado ? (
          <div className="space-y-4 rounded-2xl border border-[#5A94D4]/30 bg-[#EAF2FB] p-5 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#5A94D4]" />
            <div>
              <h2 className="text-base font-extrabold text-[#1F3F7A]">Vínculo confirmado!</h2>
              <p className="mt-1 text-xs text-[#1F3F7A]/85">
                Você agora está vinculado(a) a <strong>{resultado.aluno_nome}</strong> como{" "}
                <strong>{formatarPapelLabel(resultado.papel_vinculo)}</strong>.
              </p>
            </div>

            {isProfResponsavel ? (
              <div className="space-y-2.5 pt-1">
                <Link
                  href={
                    resultado.aluno_id
                      ? `/profissional/criancas/${resultado.aluno_id}`
                      : "/profissional/criancas"
                  }
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white shadow-xs"
                >
                  <UserCheck className="h-4 w-4 text-[#E9A80B]" />
                  Abrir prontuário da criança
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    router.push("/profissional/dashboard");
                    router.refresh();
                  }}
                  className="h-10 w-full cursor-pointer rounded-xl border border-[#5A94D4]/40 bg-white text-xs font-bold text-[#1F3F7A]"
                >
                  Ir para o Painel Profissional
                </button>
              </div>
            ) : isEscolaOuApoio ? (
              <div className="space-y-2.5 pt-1">
                <p className="rounded-xl bg-white/80 p-3 text-[11px] font-semibold text-[#1F3F7A]">
                  Antes de começar, responda a <strong>Triagem Funcional (5 perguntas)</strong> para
                  ajudar a Profissional Responsável a alinhar o PEI e as adaptações DUA!
                </p>
                <Link
                  href={`/anamnese?${qsAnamnese}`}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white shadow-xs"
                >
                  <ClipboardList className="h-4 w-4 text-[#E9A80B]" />
                  Responder Triagem Funcional (5 perguntas)
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    router.push(
                      papelLow.includes("apoio") && resultado.aluno_id
                        ? `/profissional/criancas/${resultado.aluno_id}/apoio`
                        : "/ola"
                    );
                    router.refresh();
                  }}
                  className="h-10 w-full cursor-pointer rounded-xl border border-[#5A94D4]/40 bg-white text-xs font-bold text-[#1F3F7A]"
                >
                  Fazer depois e ir para meu espaço
                </button>
              </div>
            ) : isFamilia ? (
              <div className="space-y-2.5 pt-1">
                <p className="rounded-xl bg-white/80 p-3 text-[11px] font-semibold text-[#1F3F7A]">
                  Complete a <strong>Anamnese Inicial da Família</strong> para contar a rotina de
                  casa — depois chamamos {resultado.aluno_nome?.split(" ")[0] || "a criança"} para 4
                  perguntinhas rápidas!
                </p>
                <Link
                  href={`/anamnese?${qsAnamnese}`}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white shadow-xs"
                >
                  <Sparkles className="h-4 w-4 text-[#E9A80B]" />
                  Responder Anamnese da Família (10 perguntas)
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    router.push("/mobile");
                    router.refresh();
                  }}
                  className="h-10 w-full cursor-pointer rounded-xl border border-[#5A94D4]/40 bg-white text-xs font-bold text-[#1F3F7A]"
                >
                  Ir direto para o App Vértice
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  router.push("/ola");
                  router.refresh();
                }}
                className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white"
              >
                Continuar para meu espaço
              </button>
            )}
          </div>
        ) : logado === false ? (
          <div className="space-y-3 rounded-2xl border border-[#A99BE8]/50 bg-[#EAF2FB]/60 p-4 text-center text-xs">
            <ShieldCheck className="mx-auto h-8 w-8 text-[#5A94D4]" />
            <p className="font-bold text-[#1F3F7A]">
              Para sua segurança, faça login ou crie sua conta antes de ativar o código.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/login"
                className="flex h-10 items-center justify-center rounded-xl bg-[#1F3F7A] font-extrabold text-white"
              >
                Já tenho conta
              </Link>
              <Link
                href={codigo ? `/cadastro?codigo=${encodeURIComponent(codigo)}` : "/cadastro"}
                className="flex h-10 items-center justify-center rounded-xl border border-[#1F3F7A] bg-white font-extrabold text-[#1F3F7A]"
              >
                Criar conta
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleResgatar} className="space-y-4">
            {erro && (
              <div
                role="alert"
                className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                  bloqueado
                    ? "border-rose-300 bg-rose-50 text-rose-900"
                    : "border-amber-300 bg-amber-50 text-amber-900"
                }`}
              >
                {bloqueado && <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
                <span>{erro}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="codigo-convite-input"
                className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F3F7A]"
              >
                <Ticket className="h-4 w-4 text-[#5A94D4]" />
                Digite o código recebido
              </label>
              <input
                id="codigo-convite-input"
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                placeholder="VRT-XXXX-XXXX ou FAM-XXXX-XXXX"
                className="h-12 w-full rounded-xl border-2 border-[#5A94D4]/40 bg-[#EAF2FB]/40 px-4 text-center font-mono text-base font-extrabold tracking-widest uppercase text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
              />
            </div>

            {isCodigoFamilia && (
              <div className="space-y-1.5 rounded-2xl border border-[#5A94D4]/30 bg-[#EAF2FB]/50 p-3.5">
                <label
                  htmlFor="papel-codigo-familia"
                  className="block text-xs font-extrabold text-[#1F3F7A]"
                >
                  Como você vai acompanhar esta criança?
                </label>
                <select
                  id="papel-codigo-familia"
                  value={papelFamilia}
                  onChange={(e) => setPapelFamilia(e.target.value as PapelCodigoFamilia)}
                  className="h-10 w-full rounded-xl border border-[#5A94D4]/40 bg-white px-3 text-xs font-bold text-[#1F3F7A]"
                >
                  <option value="profissional_responsavel">
                    Profissional Responsável (coordena o PEI)
                  </option>
                  <option value="profissional_apoio">
                    Equipe Multidisciplinar (Fono, TO, Psicólogo, etc.)
                  </option>
                  <option value="professor">Professor / Escola (AEE)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || logado === null}
              className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white disabled:opacity-60"
            >
              {loading ? "Validando..." : "Ativar Código Único"}
            </button>

            <div className="text-center">
              <Link
                href="/ola"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#5A94D4] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </Link>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
