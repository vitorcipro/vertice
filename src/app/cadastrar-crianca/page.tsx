import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { CadastrarCriancaClient } from "@/components/familia/cadastrar-crianca-client";

export default async function CadastrarCriancaFamiliaPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/cadastrar-crianca");
  }

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("nome_completo, tipo")
    .eq("id", user.id)
    .maybeSingle();

  const nomeResp =
    (perfil?.nome_completo && !perfil.nome_completo.includes("@") ? perfil.nome_completo : "") ||
    (typeof user.user_metadata?.nome_completo === "string" ? user.user_metadata.nome_completo : "") ||
    "";

  return <CadastrarCriancaClient responsavelNomeInicial={nomeResp} />;
}
