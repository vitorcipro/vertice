import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { RoleAgentSandbox } from "@/components/role-agent-sandbox";

export default async function RoleHomePage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [perfilRes, alunosRes] = await Promise.all([
    supabase.from("perfis_usuarios").select("tipo").eq("id", user.id).maybeSingle(),
    supabase.from("alunos").select("id, nome, condicao_hipotese").order("nome"),
  ]);

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <MasterSwitcher visible={perfilRes.data?.tipo === "master"} />
      <RoleAgentSandbox
        role="pai"
        title="Espaço da Família (Pais e Cuidadores)"
        subtitle="Acolhimento sem culpa, rotina prática de casa e canal direto com a profissional responsável."
        placeholder="Conte como foi o dia em casa ou tire uma dúvida..."
        suggestions={["Ele chegou da escola e teve crise quando pedi a lição. Devo dar castigo?", "Vi na internet uma terapia de ozonioterapia para autismo, devo fazer?", "Quais 3 passos simples posso fazer hoje em casa para ajudar na transição?"]}
        students={alunosRes.data || []}
        accentBg="bg-[#9C6644]"
      />
    </div>
  );
}
