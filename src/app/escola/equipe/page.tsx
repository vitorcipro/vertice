import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ehGestorEscola } from "@/lib/escola-access";

export default async function EscolaEquipeRedirectPage() {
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

  if (!ehGestorEscola(perfil?.tipo)) {
    redirect("/escola/dashboard");
  }

  redirect("/escola/estudantes?aba=equipe");
}
