import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { RoleAgentSandbox } from "@/components/role-agent-sandbox";
import {
  obterTurmasPermitidasDocente,
  filtrarAlunosVisiveisEscola,
} from "@/lib/escola-access";

export default async function RoleHomePage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [perfilRes, alunosRes, turmasPermitidas] = await Promise.all([
    supabase.from("perfis_usuarios").select("tipo").eq("id", user.id).maybeSingle(),
    supabase
      .from("alunos")
      .select("id, nome, turma_id, condicao_hipotese")
      .eq("arquivado", false)
      .order("nome"),
    obterTurmasPermitidasDocente(supabase, user.id),
  ]);

  const alunosVisiveis = filtrarAlunosVisiveisEscola(
    alunosRes.data || [],
    perfilRes.data?.tipo,
    turmasPermitidas
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <MasterSwitcher visible={perfilRes.data?.tipo === "master"} />
      <RoleAgentSandbox
        role="professor"
        title="Assistente Pedagógico IA (DUA & AEE)"
        subtitle="Ajustes práticos de sala, adaptações BNCC/DUA e manejo preventivo (respeitando LGPD e CNE/CP nº 1/2026)."
        placeholder="Tire uma dúvida sobre a sala de aula ou adaptação de atividade..."
        suggestions={[
          "A mãe ainda não trouxe laudo médico. Posso esperar o laudo para começar o AEE?",
          "Como adaptar uma folha de matemática para reduzir sobrecarga em sala?",
          "Quais estratégias de antecipação visual funcionam melhor para transições de aula?",
        ]}
        students={alunosVisiveis}
        accentBg="bg-[#2D6A4F]"
      />
    </div>
  );
}
