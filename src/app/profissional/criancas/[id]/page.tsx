import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { PerfilCriancaClient } from "@/components/profissional/perfil-crianca-client";

export default async function PerfilCriancaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: aluno } = await supabase
    .from("alunos")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!aluno) {
    notFound();
  }

  const [
    planoRes,
    metasRes,
    relatosRes,
    logsRes,
    bnccRes,
    jogosRes,
    catalogoRes,
    timelineRes,
    espRes,
  ] = await Promise.all([
    supabase
      .from("planos_aprendizado")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("metas_plano")
      .select("*")
      .eq("aluno_id", id)
      .eq("ativa", true)
      .order("codigo_numero", { ascending: false }),
    supabase
      .from("registros_evolucao")
      .select("*")
      .eq("aluno_id", id)
      .order("ocorrido_em", { ascending: false }),
    supabase
      .from("logs_interacao_ia")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(20),
    supabase
      .from("atividades_bncc")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("jogos_atribuidos")
      .select("*")
      .eq("aluno_id", id)
      .neq("status", "cancelado")
      .order("numero_jogo", { ascending: true }),
    supabase
      .from("biblioteca_jogos")
      .select("id, codigo_catalogo, titulo, categoria, duracao_minutos, descricao, funcoes_cognitivas")
      .eq("ativo", true)
      .order("codigo_catalogo", { ascending: true }),
    supabase
      .from("timeline_registros")
      .select("*")
      .eq("aluno_id", id)
      .order("ocorrido_em", { ascending: false })
      .limit(30),
    supabase
      .from("relatorios_especialistas")
      .select("*")
      .eq("aluno_id", id)
      .order("data_relatorio", { ascending: false }),
  ]);

  return (
    <PerfilCriancaClient
      aluno={aluno}
      planoAtual={planoRes.data}
      metas={metasRes.data || []}
      relatos={relatosRes.data || []}
      logsIa={logsRes.data || []}
      bncc={bnccRes.data || []}
      jogosAtribuidos={jogosRes.data || []}
      catalogoJogos={catalogoRes.data || []}
      timeline={timelineRes.data || []}
      especialistas={espRes.data || []}
      usuarioAtualId={user?.id || ""}
    />
  );
}
