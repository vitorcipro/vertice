import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AdminEscolasModulosClient } from "@/components/admin/admin-escolas-modulos-client";

export default async function AdminEscolasModulosPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/escolas");
  }

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("tipo")
    .eq("id", user.id)
    .maybeSingle();

  const tipo = String(perfil?.tipo || "").toLowerCase();
  if (tipo !== "master" && tipo !== "adm" && tipo !== "admin") {
    redirect("/");
  }

  const agora = new Date();
  const competenciaAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;

  const [escolasRes, alunosRes, licencasRes] = await Promise.all([
    supabase.from("escolas_instituicoes").select("*").order("nome", { ascending: true }),
    supabase
      .from("alunos")
      .select("id, escola_id, precisa_pei, arquivado")
      .neq("arquivado", true),
    supabase
      .from("escola_licencas_uso_mensal")
      .select("escola_id, aluno_id, tipo_licenca")
      .eq("competencia", competenciaAtual),
  ]);

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <AdminEscolasModulosClient
        userId={user.id}
        escolasIniciais={escolasRes.data || []}
        alunosAtivos={alunosRes.data || []}
        licencasMesAtual={licencasRes.data || []}
        competenciaAtual={competenciaAtual}
      />
    </main>
  );
}
