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
        role="aluno"
        title="Espaço do Aluno (Criança & Adolescente)"
        subtitle="Ambiente seguro, gentil e previsível para missões curtas, jogos e pausas sensoriais."
        placeholder="Oi! Escreva aqui como você está se sentindo ou qual jogo quer fazer..."
        suggestions={["Oi! Hoje estou meio cansado da escola, posso fazer um jogo rapidinho?", "Eu erro as palavras e fico com vergonha de ler na frente da sala.", "Qual desafio de dinossauros eu posso fazer em 5 minutinhos?"]}
        students={alunosRes.data || []}
        accentBg="bg-[#2A6F97]"
      />
    </div>
  );
}
