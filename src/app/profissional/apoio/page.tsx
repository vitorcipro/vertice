import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  Stethoscope,
  Lock,
  FileText,
  ArrowRight,
  Ticket,
  Smartphone,
  Users,
  Eye,
} from "lucide-react";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export default async function PainelProfissionalApoioPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: perfil }, { data: alunos }, { data: relatorios }] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, especialidade, tipo")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("alunos")
      .select("id, nome, nome_preferido, ano_escolar, forcas_hiperfocos, foto_url")
      .order("nome", { ascending: true }),
    supabase
      .from("relatorios_especialistas")
      .select("id, aluno_id, especialista_nome, especialidade, titulo, data_relatorio")
      .order("data_relatorio", { ascending: false })
      .limit(20),
  ]);

  const listaAlunos = alunos || [];
  const listaRelatorios = relatorios || [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-3xl border border-[#5A94D4]/30 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A99BE8]/30 px-3 py-1 text-xs font-extrabold text-[#1F3F7A]">
              <Stethoscope className="h-3.5 w-3.5 text-[#5A94D4]" />
              Painel Web • Profissional de Apoio
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1F3F7A]">
              Olá, {perfil?.nome_completo || "Profissional"}
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-[#1F3F7A]/75">
              {perfil?.especialidade || "Equipe Multidisciplinar de Apoio"} •{" "}
              {listaAlunos.length}{" "}
              {listaAlunos.length === 1 ? "criança vinculada" : "crianças vinculadas"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/convite"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB] px-3.5 py-2 text-xs font-extrabold text-[#1F3F7A] hover:bg-white"
            >
              <Ticket className="h-3.5 w-3.5 text-[#5A94D4]" />
              Resgatar Convite
            </Link>
            <Link
              href="/mobile"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Abrir App Mobile
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#A99BE8]/50 bg-[#EAF2FB] p-3.5 text-xs text-[#1F3F7A]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#5A94D4]" />
          <div>
            <p className="font-extrabold">Visão Restrita LGPD Art. 14</p>
            <p className="mt-0.5 text-[11px] text-[#1F3F7A]/80">
              Você visualiza exclusivamente as crianças vinculadas a você. Em cada ficha você pode consultar o PEI em modo somente leitura e adicionar barreiras, hiperfocos, pareceres, PDFs e relatos.
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#5A94D4]">
          <Users className="h-4 w-4" />
          Minhas Crianças em Acompanhamento de Apoio ({listaAlunos.length})
        </h2>

        {listaAlunos.length === 0 ? (
          <div className="rounded-3xl border border-[#5A94D4]/25 bg-white p-8 text-center text-xs text-[#1F3F7A]/75">
            Nenhuma criança vinculada ainda. Use o botão <strong>Resgatar Convite</strong> acima com o código enviado pela Profissional Responsável.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {listaAlunos.map((al) => {
              const qtdPareceres = listaRelatorios.filter((r) => r.aluno_id === al.id).length;
              return (
                <div
                  key={al.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs transition hover:border-[#1F3F7A]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[#1F3F7A]">{al.nome}</h3>
                        <p className="text-xs font-semibold text-[#1F3F7A]/70">
                          {al.ano_escolar || "Série não informada"}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#A99BE8]/30 px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                        Apoio
                      </span>
                    </div>

                    {Array.isArray(al.forcas_hiperfocos) && al.forcas_hiperfocos.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {al.forcas_hiperfocos.slice(0, 4).map((f: string) => (
                          <span
                            key={f}
                            className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-bold text-[#1F3F7A]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAF2FB] pt-3.5 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#5A94D4]">
                      <FileText className="h-3.5 w-3.5" />
                      {qtdPareceres} {qtdPareceres === 1 ? "parecer" : "pareceres"}
                    </span>
                    <div className="flex gap-1.5">
                      <Link
                        href={`/profissional/criancas/${al.id}/pei`}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB] px-3 py-2 text-xs font-extrabold text-[#1F3F7A] hover:bg-white"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#5A94D4]" />
                        Ver PEI
                      </Link>
                      <Link
                        href={`/profissional/criancas/${al.id}/apoio`}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
                      >
                        Ficha Apoio
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
