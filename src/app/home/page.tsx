import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export default async function PaginaHomeRouter() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("tipo")
    .eq("id", user.id)
    .maybeSingle();

  const tipo = perfil?.tipo;

  if (tipo === "master" || tipo === "adm") {
    redirect("/profissional/dashboard");
  }
  if (tipo === "professor") {
    redirect("/escola/home");
  }
  if (tipo === "aluno") {
    redirect("/aluno/home");
  }

  redirect("/familia/home");
}
