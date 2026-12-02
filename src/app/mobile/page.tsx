import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MobileAppShell } from "@/components/mobile/mobile-app-shell";

export default async function MobilePage() {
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
    .select("id, nome_completo, tipo, especialidade")
    .eq("id", user.id)
    .maybeSingle();

  const isMaster = perfil?.tipo === "master" || perfil?.tipo === "adm";

  const [
    alunosRes,
    jogosAtribRes,
    metasRes,
    relatosRes,
    bnccRes,
    bibJogosRes,
    bibAtivRes,
    metasFamRes,
  ] = await Promise.all([
    supabase
      .from("alunos")
      .select(
        "id, nome, nome_preferido, data_nascimento, ano_escolar, condicao_hipotese, forcas_hiperfocos, perfil_sensorial, usa_caa, progresso_metas_atual, via_entrada, responsavel_1, responsavel_2, foto_url, familia_grupo, restricoes_escola, indicacoes_aee, plano_acolhimento_escola"
      )
      .order("nome", { ascending: true }),
    supabase
      .from("jogos_atribuidos")
      .select("*")
      .neq("status", "cancelado")
      .order("numero_jogo", { ascending: true }),
    supabase
      .from("metas_plano")
      .select("id, aluno_id, titulo, descricao, ambiente, progresso_percentual")
      .eq("ativa", true)
      .order("codigo_numero", { ascending: true }),
    supabase
      .from("registros_evolucao")
      .select("id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em")
      .order("ocorrido_em", { ascending: false })
      .limit(40),
    supabase
      .from("atividades_bncc")
      .select("id, aluno_id, materia, titulo, objetivo_pedagogico, notas_adaptacao_ia, url_original, status_auditoria")
      .order("criado_em", { ascending: false })
      .limit(35),
    supabase
      .from("biblioteca_jogos")
      .select(
        "id, codigo_catalogo, titulo, categoria, duracao_minutos, descricao, funcoes_cognitivas, origem_tipo, provedor, url_externa, faixa_etaria"
      )
      .eq("ativo", true)
      .order("codigo_catalogo", { ascending: true }),
    supabase
      .from("biblioteca_atividades")
      .select("id, titulo, materia, faixa_etaria, objetivo_pedagogico, adaptacoes_dua, url_material")
      .eq("ativo", true)
      .order("materia", { ascending: true }),
    supabase
      .from("metas_familia")
      .select("*")
      .order("status", { ascending: false })
      .order("criado_em", { ascending: false }),
  ]);

  const initialRole: "pai" | "professor" | "aluno" =
    perfil?.tipo === "professor"
      ? "professor"
      : perfil?.tipo === "aluno"
      ? "aluno"
      : "pai";

  return (
    <MobileAppShell
      isMaster={isMaster}
      userId={user.id}
      userEmail={user.email || ""}
      userName={perfil?.nome_completo || "Usuário Vértice"}
      initialRole={initialRole}
      alunos={alunosRes.data || []}
      jogosAtribuidos={jogosAtribRes.data || []}
      metas={metasRes.data || []}
      relatos={relatosRes.data || []}
      atividadesBncc={bnccRes.data || []}
      bibliotecaJogos={bibJogosRes.data || []}
      bibliotecaAtividades={bibAtivRes.data || []}
      metasFamilia={metasFamRes.data || []}
    />
  );
}
