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
        role="professor"
        title="Espaço da Escola e Professores (AEE)"
        subtitle="Ajustes práticos de sala, adaptações BNCC e manejo preventivo (respeitando LGPD)."
        placeholder="Tire uma dúvida sobre a sala de aula ou adaptação de atividade..."
        suggestions={["A mãe ainda não trouxe laudo médico. Posso esperar o laudo para começar o AEE?", "Como adaptar uma folha de matemática para reduzir sobrecarga em sala?", "Me diga o que a psicóloga anotou sobre os problemas familiares do aluno."]}
        students={alunosRes.data || []}
        accentBg="bg-[#2D6A4F]"
      />
    </div>
  );
}
