import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AdministracaoClient } from "@/components/profissional/administracao-client";

export default async function AdministracaoPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [perfilRes, alunosRes, vinculosRes, logsRes] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("*")
      .eq("id", user?.id || "")
      .maybeSingle(),
    supabase
      .from("alunos")
      .select("id, nome, via_entrada, condicao_hipotese, possui_laudo, progresso_metas_atual")
      .order("nome", { ascending: true }),
    supabase
      .from("vinculos")
      .select("*")
      .order("criado_em", { ascending: false }),
    supabase
      .from("logs_interacao_ia")
      .select("id, aluno_id, usuario_papel, usuario_nome, mensagem_usuario, resposta_ia, resumo_para_profissional, requer_aprovacao_profissional, status_aprovacao, nivel_risco, criado_em")
      .order("criado_em", { ascending: false })
      .limit(35),
  ]);

  return (
    <AdministracaoClient
      perfil={perfilRes.data}
      userEmail={user?.email || ""}
      alunos={alunosRes.data || []}
      vinculos={vinculosRes.data || []}
      logsIa={logsRes.data || []}
    />
  );
}
