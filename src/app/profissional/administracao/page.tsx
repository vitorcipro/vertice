import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AdministracaoClient } from "@/components/profissional/administracao-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdministracaoPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    perfilRes,
    alunosRes,
    vinculosRes,
    logsRes,
    licencaRes,
    planosRes,
    faturasRes,
    histLicencasRes,
    docsLegaisRes,
  ] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("*")
      .eq("id", user?.id || "")
      .maybeSingle(),
    supabase
      .from("alunos")
      .select(
        "id, nome, via_entrada, condicao_hipotese, possui_laudo, progresso_metas_atual, profissional_responsavel_id, arquivado, responsavel_1"
      )
      .eq("arquivado", false)
      .order("nome", { ascending: true }),
    supabase
      .from("vinculos")
      .select("*")
      .order("criado_em", { ascending: false }),
    supabase
      .from("logs_interacao_ia")
      .select(
        "id, aluno_id, usuario_papel, usuario_nome, mensagem_usuario, resposta_ia, resumo_para_profissional, requer_aprovacao_profissional, status_aprovacao, nivel_risco, criado_em"
      )
      .order("criado_em", { ascending: false })
      .limit(35),
    supabase.rpc("vertice_meu_status_licenca"),
    supabase.from("planos_saas").select("*").eq("ativo", true),
    supabase
      .from("faturas_saas")
      .select("*")
      .eq("usuario_id", user?.id || "")
      .order("vencimento", { ascending: false })
      .limit(24),
    supabase
      .from("historico_licencas_aluno")
      .select("*")
      .order("competencia", { ascending: false })
      .limit(200),
    supabase
      .from("documentos_legais_saas")
      .select("*")
      .eq("ativo", true)
      .eq("visivel_profissional", true)
      .order("ordem", { ascending: true }),
  ]);

  const licData: any = licencaRes.data || null;
  const isMaster = perfilRes.data?.tipo === "master" || perfilRes.data?.tipo === "adm";
  const isPlanoGratuito = Boolean(
    !isMaster && (!licData || licData.status === "equipe_gratuita")
  );

  const abaDefault = isPlanoGratuito ? "plano" : "convites";
  const abaInicial =
    isPlanoGratuito && sp?.aba !== "clinica" ? "plano" : sp?.aba || abaDefault;

  return (
    <AdministracaoClient
      perfil={perfilRes.data}
      userId={user?.id || ""}
      userEmail={user?.email || ""}
      criadoEmUsuario={user?.created_at || perfilRes.data?.criado_em || null}
      isPlanoGratuito={isPlanoGratuito}
      alunos={alunosRes.data || []}
      vinculos={(vinculosRes.data || []).filter((v: any) => (alunosRes.data || []).some((a: any) => a.id === v.aluno_id))}
      logsIa={logsRes.data || []}
      licencaStatus={licData}
      planosSaas={planosRes.data || []}
      faturasSaas={faturasRes.data || []}
      historicoLicencas={histLicencasRes.data || []}
      docsLegais={docsLegaisRes.data || []}
      abaInicial={abaInicial}
    />
  );
}
