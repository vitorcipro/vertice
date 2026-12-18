import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ConvitesClient } from "@/components/profissional/convites-client";

export default async function PaginaConvitesProfissional() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("tipo")
    .eq("id", user.id)
    .maybeSingle();

  const isMaster = perfil?.tipo === "master" || perfil?.tipo === "adm";

  const [{ data: alunos }, { data: convites }] = await Promise.all([
    supabase
      .from("alunos")
      .select("id, nome, profissional_responsavel_id")
      .eq("arquivado", false)
        .order("nome", { ascending: true }),
    supabase
      .from("codigos_convite")
      .select("id, codigo, aluno_id, papel_destino, observacao, usado_em, expira_em, alunos(nome)")
      .order("criado_em", { ascending: false })
      .limit(40),
  ]);

  const alunosResponsavel = (alunos || []).filter(
    (a) => isMaster || a.profissional_responsavel_id === user.id
  );

  return (
    <ConvitesClient
      alunosResponsavel={alunosResponsavel}
      convitesIniciais={convites || []}
    />
  );
}
