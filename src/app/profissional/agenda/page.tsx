import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AgendaClient } from "@/components/profissional/agenda-client";

export default async function AgendaPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [agendaRes, alunosRes] = await Promise.all([
    supabase
      .from("agenda_compromissos")
      .select("id, profissional_id, aluno_id, titulo, subtitulo, inicio_em, fim_em, status")
      .order("inicio_em", { ascending: true }),
    supabase
      .from("alunos")
      .select("id, nome, condicao_hipotese, responsavel_1, responsavel_2")
      .eq("arquivado", false)
        .order("nome", { ascending: true }),
  ]);

  return (
    <AgendaClient
      compromissos={agendaRes.data || []}
      alunos={alunosRes.data || []}
      usuarioAtualId={user?.id || ""}
    />
  );
}
