import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ListaCriancasClient } from "@/components/profissional/lista-criancas-client";

export default async function ListaCriancasPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: alunos } = await supabase
    .from("alunos")
    .select(
      "id, nome, data_nascimento, responsavel_1, responsavel_2, possui_laudo, via_entrada, condicao_hipotese, progresso_metas_atual, meta_principal_label"
    )
    .order("nome");

  return (
    <ListaCriancasClient
      alunos={alunos || []}
      criadorId={user?.id || ""}
    />
  );
}
