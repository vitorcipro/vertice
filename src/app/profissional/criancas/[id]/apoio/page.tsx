import { redirect, notFound } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ApoioCriancaClient } from "@/components/profissional/apoio-crianca-client";

export default async function PaginaApoioCrianca({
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

  if (!user) redirect("/login");

  const [
    perfilRes,
    alunoRes,
    planoRes,
    metricasEscolaRes,
    relatoriosRes,
    registrosRes,
    bibJogosRes,
    bibAtivRes,
    indicacoesRes,
    medRes,
    laudosRes,
  ] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, tipo, especialidade, registro_conselho, clinica_nome, telefone")
      .eq("id", user.id)
      .maybeSingle(),
    // LGPD: seleciona apenas a ficha funcional/clínica permitida ao Profissional de Apoio (OMITE endereço, CEP, telefones privados da família)
    supabase
      .from("alunos")
      .select(
        "id, nome, nome_preferido, data_nascimento, ano_escolar, escola, recebe_aee, referencia_escolar, condicao_hipotese, comunicacao_canal, usa_caa, nivel_suporte_global, medicacao_cuidados, perfil_sensorial, barreiras_conhecidas, forcas_hiperfocos, terapias_atuais, status_resumo, restricoes_escola, indicacoes_aee, plano_acolhimento_escola, profissional_responsavel_id, progresso_metas_atual"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("planos_aprendizado")
      .select("id, periodo, status, parecer_psicopedagoga, progresso_geral")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("painel_metricas_ambiente")
      .select("id, tipo_painel, rotulo, variacao_percentual, tag_status")
      .eq("aluno_id", id)
      .eq("tipo_painel", "escola"),
    supabase
      .from("relatorios_especialistas")
      .select(
        "id, especialista_nome, especialidade, titulo, resumo_clinico, orientacoes_sessao, data_relatorio, url_anexo, url_arquivo"
      )
      .eq("aluno_id", id)
      .order("data_relatorio", { ascending: false })
      .limit(30),
    // LGPD: Profissional de Apoio vê relatos clínicos e escolares (oculta relatos íntimos exclusivos família x aluno)
    supabase
      .from("registros_evolucao")
      .select("id, numero_relato, autor_nome, origem, descricao, ocorrido_em, anexo_foto_url, anexo_audio_url")
      .eq("aluno_id", id)
      .not("origem", "in", '("familia","família","casa","pai","pais","aluno")')
      .order("ocorrido_em", { ascending: false })
      .limit(30),
    supabase
      .from("biblioteca_jogos")
      .select("id, codigo_catalogo, titulo, categoria, duracao_minutos, funcoes_cognitivas")
      .eq("ativo", true)
      .order("titulo", { ascending: true })
      .limit(40),
    supabase
      .from("biblioteca_atividades")
      .select("id, titulo, materia, faixa_etaria, objetivo_pedagogico")
      .eq("ativo", true)
      .order("titulo", { ascending: true })
      .limit(40),
    supabase
      .from("indicacoes_apoio")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(30),
    supabase
      .from("medicamentos_aluno")
      .select("*")
      .eq("aluno_id", id)
      .order("ativo", { ascending: false })
      .order("criado_em", { ascending: false }),
    supabase
      .from("laudos_aluno")
      .select("*")
      .eq("aluno_id", id)
      .order("ativo", { ascending: false })
      .order("data_emissao", { ascending: false }),
  ]);

  const aluno = alunoRes.data;
  if (!aluno) notFound();

  let responsavelNome = "Profissional Responsável";
  let responsavelEsp = "";
  if (aluno.profissional_responsavel_id) {
    const { data: resp } = await supabase
      .from("perfis_usuarios")
      .select("nome_completo, especialidade")
      .eq("id", aluno.profissional_responsavel_id)
      .maybeSingle();
    if (resp?.nome_completo) responsavelNome = resp.nome_completo;
    if (resp?.especialidade) responsavelEsp = resp.especialidade;
  }

  const perfil = perfilRes.data;
  const { data: trilhaWebRows } = await supabase
    .from("aluno_trilha_desbloqueio")
    .select("*")
    .eq("aluno_id", id)
    .eq("ativo", true)
    .order("ordem", { ascending: true });

  return (
    <ApoioCriancaClient
        trilhaDesbloqueio={trilhaWebRows || []}
      userId={user.id}
      userName={perfil?.nome_completo || "Profissional"}
      userEspecialidade={perfil?.especialidade || "Equipe Multidisciplinar"}
      voltarHref={
        "/profissional/criancas"
      }
      aluno={aluno}
      planoResumo={planoRes.data || null}
      metricasEscola={metricasEscolaRes.data || []}
      responsavelNome={responsavelNome}
      responsavelEspecialidade={responsavelEsp}
      relatoriosIniciais={relatoriosRes.data || []}
      registrosIniciais={registrosRes.data || []}
      bibliotecaJogos={bibJogosRes.data || []}
      bibliotecaAtividades={bibAtivRes.data || []}
      indicacoesIniciais={indicacoesRes.data || []}
      medicamentosIniciais={medRes.data || []}
      laudosIniciais={laudosRes.data || []}
      perfilAtual={perfil || null}
    />
  );
}
