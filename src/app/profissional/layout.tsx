import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { ProfissionalShellLayout } from "@/components/profissional/shell-layout";

export default async function ProfissionalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [perfilRes, pendingPlansRes, openDivRes, alunosRes] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, tipo, especialidade")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("planos_aprendizado")
      .select("id", { count: "exact", head: true })
      .in("status", ["em_revisao", "aguardando_validacao"]),
    supabase
      .from("divergencias")
      .select("id", { count: "exact", head: true })
      .in("status", ["aberta", "em_analise"]),
    supabase
      .from("alunos")
      .select("id, nome, condicao_hipotese")
      .order("nome"),
  ]);

  const perfil = perfilRes.data;
  const isMaster = perfil?.tipo === "master";
  const isAllowed = perfil?.tipo === "adm" || isMaster;
  if (!isAllowed) {
    redirect("/home");
  }

  const displayName = isMaster
    ? "Dra. Helena Vasconcelos"
    : perfil?.nome_completo || "Profissional Responsável";
  const displayRole = isMaster
    ? "Psicopedagoga Clínica • Master"
    : perfil?.especialidade || "Profissional Responsável";

  return (
    <div className="flex min-h-screen flex-col bg-[#363636]">
      <MasterSwitcher visible={isMaster} />
      <ProfissionalShellLayout
        professionalName={displayName}
        professionalRoleLabel={displayRole}
        validationCount={pendingPlansRes.count ?? 0}
        alertCount={(pendingPlansRes.count ?? 0) + (openDivRes.count ?? 0)}
        quickStudents={alunosRes.data || []}
      >
        {children}
      </ProfissionalShellLayout>
    </div>
  );
}
