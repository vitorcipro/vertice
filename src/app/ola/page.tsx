import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ShieldCheck,
  Smartphone,
  LayoutDashboard,
  Ticket,
  LogOut,
  Users,
  Lock,
  Stethoscope,
  PlusCircle,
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
  ehProfissionalApoio,
  nomePapelLegivel,
} from "@/lib/vertice-auth-helpers";

export default async function PaginaOla() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: perfil }, { data: alunos }, { data: vinculos }] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, tipo, especialidade, lgpd_aceite_versao, lgpd_aceite_em")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("alunos")
      .select("id, nome, nome_preferido, ano_escolar, profissional_responsavel_id")
      .order("nome", { ascending: true }),
    supabase
      .from("vinculos_acesso")
      .select("aluno_id, papel_vinculo")
      .eq("usuario_id", user.id)
      .eq("ativo", true),
  ]);

  const tipo = perfil?.tipo || (user.user_metadata?.tipo as string | undefined) || "pai";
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

  const primeiroNome = nomeBruto.trim().split(/\s+/).slice(0, 2).join(" ");
  const podePainelWeb = ehAcessoPainelWeb(tipo);
  const isApoio = ehProfissionalApoio(tipo);
  const isMaster = tipo === "master" || tipo === "adm";
  const isFamilia = tipo === "pai";
  const listaAlunos = alunos || [];

  const mapaPapel = new Map<string, string>();
  for (const v of vinculos || []) {
    mapaPapel.set(v.aluno_id, v.papel_vinculo);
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

        {/* Resumo LGPD */}
        <div className="mt-6 rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/55 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F3F7A]">
              <Users className="h-4 w-4 text-[#5A94D4]" />
              {tipo === "aluno"
                ? "Seu espaço vinculado"
                : `Crianças vinculadas ao seu acesso (${listaAlunos.length})`}
            </p>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5A94D4]">
              <Lock className="h-3 w-3" />
              LGPD Ativo
            </span>
          </div>

          {listaAlunos.length === 0 ? (
            <p className="mt-2 text-xs text-[#1F3F7A]/75">
              Nenhuma criança vinculada ainda.{" "}
              {isFamilia
                ? "Cadastre sua criança agora (com Anamnese guiada) ou resgate um código de convite recebido da profissional."
                : tipo !== "aluno"
                ? "Você pode resgatar um código de convite ou cadastrar uma criança no seu painel."
                : ""}
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {listaAlunos.map((al) => {
                const papel =
                  isMaster
                    ? "Master"
                    : al.profissional_responsavel_id === user.id ||
                      mapaPapel.get(al.id) === "profissional_responsavel"
                    ? "Responsável"
                    : mapaPapel.get(al.id) === "profissional_apoio"
                    ? "Apoio"
                    : null;

                return (
                  <span
                    key={al.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#5A94D4]/25 bg-white px-2.5 py-1 text-xs font-bold text-[#1F3F7A]"
                  >
                    <span>{al.nome}</span>
                    {papel && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                          papel === "Apoio"
                            ? "bg-[#A99BE8]/35 text-[#1F3F7A]"
                            : "bg-[#EAF2FB] text-[#5A94D4]"
                        }`}
                      >
                        {papel}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Botões de entrada */}
        <div className="mt-6 space-y-2.5">
          {podePainelWeb && !isApoio ? (
            <>
              <Link
                href="/profissional/dashboard"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <LayoutDashboard className="h-4 w-4" />
                Abrir Painel Web Profissional
              </Link>
              <Link
                href="/mobile"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB] text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white"
              >
                <Smartphone className="h-4 w-4 text-[#5A94D4]" />
                {isMaster ? "Abrir Simulador Mobile (Master)" : "Abrir Versão Mobile"}
              </Link>
            </>
          ) : isApoio ? (
            <>
              <Link
                href="/profissional/apoio"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <Stethoscope className="h-4 w-4" />
                Abrir Painel Web (Profissional de Apoio)
              </Link>
              <Link
                href="/mobile"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#5A94D4]/40 bg-[#EAF2FB] text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white"
              >
                <Smartphone className="h-4 w-4 text-[#5A94D4]" />
                Abrir meu App Mobile
              </Link>
            </>
          ) : isFamilia && listaAlunos.length === 0 ? (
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
              <Link
                href="/mobile"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
              >
                <Smartphone className="h-4 w-4" />
                Entrar no meu App Vértice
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
