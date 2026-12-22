import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ShieldCheck,
  Smartphone,
  LayoutDashboard,
  Ticket,
  LogOut,
  PlusCircle,
  GraduationCap,
  BookOpenCheck,
} from "lucide-react";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { VerticeLogo } from "@/components/vertice-logo";
import { ModalAceiteLgpd } from "@/components/lgpd/modal-aceite-lgpd";
import {
  VERSAO_LGPD_ATUAL,
  precisaAceitarTermoLgpd,
  resolverTipoTermoLgpd,
} from "@/lib/vertice-termos-lgpd";
import {
  ehAcessoPainelWeb,
  ehPerfilEscola,
  nomePapelLegivel,
} from "@/lib/vertice-auth-helpers";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function PaginaOla() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (user.user_metadata?.admin_saas === true) {
    redirect("/admin");
  }
  const { data: adminSaasRpc } = await supabase.rpc("vertice_meu_perfil_admin");
  if (adminSaasRpc) {
    redirect("/admin");
  }

  const [{ data: perfil }, { data: vinculos }, { data: alunosVisiveis }] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, tipo, especialidade, lgpd_aceite_versao, lgpd_aceite_em, precisa_trocar_senha")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("vinculos_acesso")
      .select("aluno_id")
      .eq("usuario_id", user.id)
      .eq("ativo", true),
    supabase
      .from("alunos")
      .select("id, escola_id, precisa_pei")
      .eq("arquivado", false),
  ]);

  const tipo = String(perfil?.tipo || (user.user_metadata?.tipo as string | undefined) || "pai").toLowerCase();
  const nomeBruto =
    (perfil?.nome_completo && !perfil.nome_completo.includes("@") ? perfil.nome_completo : "") ||
    (typeof user.user_metadata?.nome_completo === "string" &&
    !user.user_metadata.nome_completo.includes("@")
      ? user.user_metadata.nome_completo
      : "") ||
    (user.email ? user.email.split("@")[0] : "Usuário Vértice");

  const tipoTermo = resolverTipoTermoLgpd(tipo);
  if (
    tipoTermo &&
    precisaAceitarTermoLgpd(tipo, perfil?.lgpd_aceite_em, perfil?.lgpd_aceite_versao)
  ) {
    return (
      <ModalAceiteLgpd
        tipoTermo={tipoTermo}
        versaoAtual={VERSAO_LGPD_ATUAL}
        nomeUsuario={nomeBruto}
      />
    );
  }

  if ((perfil as Record<string, unknown> | null)?.precisa_trocar_senha) {
    redirect("/redefinir-senha?obrigatorio=1");
  }

  const primeiroNome = nomeBruto.trim().split(/\s+/).slice(0, 2).join(" ");
  const isEscola = ehPerfilEscola(tipo);
  const podePainelWeb = ehAcessoPainelWeb(tipo);
  const isMaster = tipo === "master" || tipo === "adm";
  const isFamilia = tipo === "pai";
  const isAluno = tipo === "aluno";

  const linkedIds = new Set((vinculos || []).map((v: any) => String(v.aluno_id || "")));
  const listaAlunos = alunosVisiveis || [];
  const meusAlunos =
    linkedIds.size > 0
      ? listaAlunos.filter((a: any) => linkedIds.has(String(a.id)))
      : listaAlunos;

  const totalAlunos = meusAlunos.length;
  const temAlunoComPei = meusAlunos.some((a: any) => Boolean(a.precisa_pei));
  const temAlunoEscolar = meusAlunos.some((a: any) => Boolean(a.escola_id));

  // ROTEAMENTO INTELIGENTE:
  // Aluno regular (precisa_pei = false) vai DIRETO para o Portal Escolar Web (/portal-aluno),
  // sem ver Lumi, emoções nem App Inclusivo!
  if (isAluno && !temAlunoComPei) {
    redirect("/portal-aluno");
  }

  // Responsável exclusivamente de aluno(s) regular(es) (sem nenhum filho com PEI)
  // também vai direto para o Portal Escolar Web (/portal-aluno).
  if (isFamilia && totalAlunos > 0 && temAlunoEscolar && !temAlunoComPei) {
    redirect("/portal-aluno");
  }

  async function sairAction() {
    "use server";
    const supa = await createVerticeServerClient();
    await supa.auth.signOut();
    redirect("/login");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#EAF2FB] px-4 py-10 text-[#1F3F7A]">
      <div className="w-full max-w-lg rounded-3xl border border-[#5A94D4]/30 bg-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="md" withSlogan className="mb-3" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FB] px-3 py-1 text-[11px] font-extrabold text-[#1F3F7A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#5A94D4]" />
            {nomePapelLegivel(tipo)}
          </span>

          <h1 className="mt-3 text-2xl font-extrabold text-[#1F3F7A]">
            Olá, {primeiroNome}!
          </h1>
          <p className="mt-1 text-xs font-medium text-[#1F3F7A]/75">
            {perfil?.especialidade ? `${perfil.especialidade} • ` : ""}
            {user.email}
          </p>
        </div>

        {/* Botões de entrada (sem expor nomes de crianças na tela de boas-vindas — LGPD) */}
        <div className="mt-6 space-y-2.5">
          {isEscola ? (
            <>
              <Link
                href="/escola/dashboard"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1B3A36] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <GraduationCap className="h-4 w-4 text-emerald-300" />
                Abrir Painel da Escola
              </Link>
              <Link
                href="/mobile"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 text-xs font-extrabold text-[#1B3A36] transition hover:bg-white"
              >
                <Smartphone className="h-4 w-4 text-emerald-700" />
                Abrir Versão Mobile (Sala de Aula)
              </Link>
            </>
          ) : podePainelWeb ? (
            <>
              <Link
                href="/profissional/dashboard"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <LayoutDashboard className="h-4 w-4" />
                Abrir Painel do Profissional
              </Link>
              {isMaster && (
                <>
                  <Link
                    href="/escola/dashboard"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#1B3A36] text-xs font-extrabold text-white transition hover:opacity-95"
                  >
                    <GraduationCap className="h-4 w-4 text-emerald-300" />
                    Abrir Painel da Escola (Master)
                  </Link>
                  <Link
                    href="/portal-aluno"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 text-xs font-extrabold text-[#1B3A36] transition hover:bg-white"
                  >
                    <BookOpenCheck className="h-4 w-4 text-emerald-700" />
                    Preview Portal do Aluno &amp; Responsável
                  </Link>
                </>
              )}
              <Link
                href="/mobile"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB] text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white"
              >
                <Smartphone className="h-4 w-4 text-[#5A94D4]" />
                {isMaster ? "Abrir Simulador Mobile (Master)" : "Abrir Versão Mobile"}
              </Link>
            </>
          ) : isFamilia && totalAlunos === 0 ? (
            <>
              <Link
                href="/cadastrar-crianca"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <PlusCircle className="h-4 w-4 text-[#E9A80B]" />
                Cadastrar minha criança (Ficha + Anamnese)
              </Link>
              <Link
                href="/mobile"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB] text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white"
              >
                <Smartphone className="h-4 w-4 text-[#5A94D4]" />
                Entrar no meu App Vértice
              </Link>
            </>
          ) : (
            <>
              {temAlunoEscolar && (
                <Link
                  href="/portal-aluno"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1B3A36] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
                >
                  <GraduationCap className="h-4 w-4 text-emerald-300" />
                  Abrir Portal Escolar (Boletim, Grade &amp; Secretaria)
                </Link>
              )}
              <Link
                href="/mobile"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <Smartphone className="h-4 w-4" />
                Entrar no meu App Vértice (PEI / Inclusivo)
              </Link>
              {isFamilia && (
                <Link
                  href="/cadastrar-crianca"
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB] text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white"
                >
                  <PlusCircle className="h-4 w-4 text-[#5A94D4]" />
                  Adicionar outro(a) filho(a)
                </Link>
              )}
            </>
          )}

          {tipo !== "aluno" && (
            <Link
              href="/convite"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#5A94D4]/50 bg-white text-xs font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]/60"
            >
              <Ticket className="h-3.5 w-3.5 text-[#5A94D4]" />
              Resgatar código de convite
            </Link>
          )}
        </div>

        <form action={sairAction} className="mt-6 border-t border-[#EAF2FB] pt-4 text-center">
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#1F3F7A]/70 hover:text-[#1F3F7A]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Trocar de conta / Sair
          </button>
        </form>
      </div>
    </main>
  );
}
