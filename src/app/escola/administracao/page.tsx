import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { EscolaAdministracaoClient } from "@/components/escola/escola-administracao-client";
import { ehGestorEscola } from "@/lib/escola-access";

export default async function EscolaAdministracaoPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("id, nome_completo, tipo, escola_id, escola_nome")
    .eq("id", user.id)
    .maybeSingle();

  if (!ehGestorEscola(perfil?.tipo)) {
    redirect("/escola/dashboard");
  }

  const escolaId = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";

  const [escolaRes, alunosRes, planoEscolaRes, faturasVerticeRes, cobrancasFamiliaRes] =
    await Promise.all([
      supabase.from("escolas_instituicoes").select("*").eq("id", escolaId).maybeSingle(),
      supabase
        .from("alunos")
        .select("id, nome, ano_escolar, responsavel_1, responsavel_1_parentesco, precisa_pei")
        .eq("arquivado", false)
        .order("nome", { ascending: true }),
      supabase
        .from("planos_saas")
        .select("*")
        .eq("codigo", "escola_institucional")
        .maybeSingle(),
      supabase
        .from("faturas_saas")
        .select("*")
        .eq("usuario_id", user.id)
        .order("vencimento", { ascending: false })
        .limit(12),
      supabase
        .from("escola_cobrancas_familia")
        .select("*")
        .eq("escola_id", escolaId)
        .order("vencimento", { ascending: false })
        .limit(60),
    ]);

  return (
    <EscolaAdministracaoClient
      perfil={perfil}
      escolaInicial={escolaRes.data}
      alunos={alunosRes.data || []}
      planoEscola={planoEscolaRes.data}
      faturasVertice={faturasVerticeRes.data || []}
      cobrancasFamiliaIniciais={cobrancasFamiliaRes.data || []}
    />
  );
}
