import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AdminCuradoriaIaClient } from "@/components/admin/admin-curadoria-ia-client";

export default async function AdminCuradoriaIaPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/curadoria-ia");
  }

  const [{ data: admPerfil }, { data: ragItems }, { data: feedbacks }] = await Promise.all([
    supabase.rpc("vertice_meu_perfil_admin"),
    supabase
      .from("base_conhecimento_rag")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(100),
    supabase
      .from("ia_feedbacks")
      .select("id, avaliacao, comentario, criado_em")
      .order("criado_em", { ascending: false })
      .limit(40),
  ]);

  const isAdmin = Boolean(admPerfil || user.user_metadata?.admin_saas === true);
  if (!isAdmin) {
    redirect("/ola");
  }

  return (
    <AdminCuradoriaIaClient
      itensIniciais={ragItems || []}
      feedbacksIniciais={feedbacks || []}
    />
  );
}
