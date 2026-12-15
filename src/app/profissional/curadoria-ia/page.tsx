import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { CuradoriaIaClient } from "@/components/profissional/curadoria-ia-client";

export default async function CuradoriaIaPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [licCurRes, perfCurRes] = await Promise.all([
    supabase.rpc("vertice_meu_status_licenca"),
    supabase.from("perfis_usuarios").select("tipo").eq("id", user?.id || "").maybeSingle(),
  ]);
  const isMasterCur = perfCurRes.data?.tipo === "master" || perfCurRes.data?.tipo === "adm";
  const licCur: any = licCurRes.data || null;
  if (!isMasterCur && (!licCur || licCur.status === "equipe_gratuita")) {
    const { redirect } = await import("next/navigation");
    redirect("/profissional/dashboard");
  }

  if (!user) {
    redirect("/login");
  }

  const [alunosRes, feedbacksRes, memoriasRes, ragRes, microRes] = await Promise.all([
    supabase
      .from("alunos")
      .select("id, nome, condicao_hipotese")
      .order("nome", { ascending: true }),
    supabase
      .from("ia_feedbacks")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(40),
    supabase
      .from("ia_memoria_crianca")
      .select("*")
      .eq("ativo", true)
      .order("atualizado_em", { ascending: false })
      .limit(60),
    supabase
      .from("base_conhecimento_curada")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(40),
    supabase
      .from("microlicoes")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(40),
  ]);

  return (
    <CuradoriaIaClient
      usuarioAtualId={user.id}
      alunos={alunosRes.data || []}
      feedbacksIniciais={feedbacksRes.data || []}
      memoriasIniciais={memoriasRes.data || []}
      ragInicial={ragRes.data || []}
      microlicoesIniciais={microRes.data || []}
    />
  );
}
