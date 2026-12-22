import { sanitizarAlunoParaProfissional } from "@/lib/vertice-aluno-sanitize";
import { notFound, redirect } from "next/navigation";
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

  if (!user) {
    redirect("/login");
  }

  // LGPD Guard: se o usuário for Profissional de Apoio nesta criança (ex.: Dra. Helena no Miguel),
  // abre a tela dedicada de Profissional de Apoio (barreiras, hiperfocos, pareceres, PDFs e consulta PEI)
  const { data: papelNoAluno } = await supabase.rpc("vertice_papel_no_aluno", {
    p_aluno_id: id,
  });

  if (papelNoAluno === "profissional_apoio") {
    redirect(`/profissional/criancas/${id}/apoio`);
  }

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
    divRes,
    vincProfRes,
    todosProfRes,
    medRes,
    perfilAtualRes,
    laudosRes,
  ] = await Promise.all([
    supabase
      .from("planos_aprendizado")
      .select("id, periodo, versao, status, progresso_geral")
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
      .select("id, numero_relato, autor_nome, origem, descricao, sentimento, ocorrido_em, anexo_foto_url, anexo_audio_url")
      .eq("aluno_id", id)
      .order("ocorrido_em", { ascending: false })
      .limit(40),
    supabase
      .from("logs_interacao_ia")
      .select("id, usuario_papel, usuario_nome, mensagem_usuario, resposta_ia, nivel_risco, criado_em")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(20),
    supabase
      .from("atividades_bncc")
      .select("id, numero_bncc, materia, escopo, titulo, notas_adaptacao_ia, url_original, url_pdf_adaptado, status_auditoria")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(20),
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
      .select("id, numero_registro, ator_nome, ambiente, tipo_evento, descricao, ocorrido_em")
      .eq("aluno_id", id)
      .order("ocorrido_em", { ascending: false })
      .limit(30),
    supabase
      .from("relatorios_especialistas")
      .select("id, especialista_nome, especialidade, titulo, resumo_clinico, orientacoes_sessao, data_relatorio, url_anexo")
      .eq("aluno_id", id)
      .order("data_relatorio", { ascending: false }),
    supabase
      .from("divergencias")
      .select("id, tipo_divergencia, resumo_lado_a, resumo_lado_b, hipotese_clinica_ia, status, nota_resolucao, criado_em")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("aluno_profissionais")
      .select("id, frequencia, foco_atuacao, profissional_id")
      .eq("aluno_id", id)
      .eq("ativo", true),
    supabase
      .from("profissionais_parceiros")
      .select("id, nome, especialidade, registro_conselho, telefone, clinica_local")
      .eq("ativo", true)
      .order("nome", { ascending: true }),
    supabase
      .from("medicamentos_aluno")
      .select("*")
      .eq("aluno_id", id)
      .order("ativo", { ascending: false })
      .order("criado_em", { ascending: false }),
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, especialidade, registro_conselho, clinica_nome, telefone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("laudos_aluno")
      .select("*")
      .eq("aluno_id", id)
      .order("ativo", { ascending: false })
      .order("data_emissao", { ascending: false }),
  ]);

  const profById = new Map((todosProfRes.data || []).map((p) => [p.id, p]));
  const profissionaisVinculados = (vincProfRes.data || [])
    .map((v) => ({
      ...v,
      profissional: profById.get(v.profissional_id) || null,
    }))
    .filter((v) => v.profissional !== null);

  const { data: trilhaWebRows } = await supabase
    .from("aluno_trilha_desbloqueio")
    .select("*")
    .eq("aluno_id", id)
    .eq("ativo", true)
    .order("ordem", { ascending: true });

  return (
    <PerfilCriancaClient
        trilhaDesbloqueio={trilhaWebRows || []}
      aluno={sanitizarAlunoParaProfissional(aluno)}
      planoAtual={planoRes.data}
      metas={metasRes.data || []}
      relatos={relatosRes.data || []}
      logsIa={logsRes.data || []}
      bncc={bnccRes.data || []}
      jogosAtribuidos={jogosRes.data || []}
      catalogoJogos={catalogoRes.data || []}
      timeline={timelineRes.data || []}
      especialistas={espRes.data || []}
      divergencias={divRes.data || []}
      profissionaisVinculados={profissionaisVinculados}
      todosProfissionais={todosProfRes.data || []}
      medicamentosIniciais={medRes.data || []}
      laudosIniciais={laudosRes.data || []}
      perfilAtual={perfilAtualRes.data || null}
      usuarioAtualId={user?.id || ""}
    />
  );
}
