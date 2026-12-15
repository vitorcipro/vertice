import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { PeiBimestralClient } from "@/components/profissional/pei-bimestral-client";
import { PeiReadOnlyWrapper } from "@/components/profissional/pei-readonly-wrapper";

export default async function PeiBimestralPage({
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

  const [{ data: papelNoAluno }, { data: aluno }, { data: perfilAtual }] = await Promise.all([
    supabase.rpc("vertice_papel_no_aluno", { p_aluno_id: id }),
    supabase.from("alunos").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("perfis_usuarios")
      .select("nome_completo, especialidade, registro_conselho, clinica_nome, telefone")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!aluno) {
    notFound();
  }

  const isSomenteLeitura = papelNoAluno === "profissional_apoio";

  let coordenadorInfo: {
    nome_completo?: string | null;
    especialidade?: string | null;
    registro_conselho?: string | null;
    clinica_nome?: string | null;
    telefone?: string | null;
  } | null = perfilAtual || null;

  if (aluno.profissional_responsavel_id) {
    const { data: coord } = await supabase
      .from("perfis_usuarios")
      .select("nome_completo, especialidade, registro_conselho, clinica_nome, telefone")
      .eq("id", aluno.profissional_responsavel_id)
      .maybeSingle();
    if (coord) coordenadorInfo = coord;
  }

  const { data: plano } = await supabase
    .from("planos_aprendizado")
    .select("*")
    .eq("aluno_id", id)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  const planoId = plano?.id;

  const [radarRes, secoesRes, metasRes, metricasRes, espRes, rotinasRes, evidenciasRes, medRes] =
    await Promise.all([
      planoId
        ? supabase.from("radar_pei_notas").select("*").eq("plano_id", planoId)
        : Promise.resolve({ data: [] }),
      planoId
        ? supabase
            .from("secoes_pei")
            .select("*")
            .eq("plano_id", planoId)
            .order("ordem", { ascending: true })
        : Promise.resolve({ data: [] }),
      supabase
        .from("metas_plano")
        .select("*")
        .eq("aluno_id", id)
        .eq("ativa", true)
        .order("codigo_numero", { ascending: false }),
      planoId
        ? supabase.from("painel_metricas_ambiente").select("*").eq("plano_id", planoId)
        : Promise.resolve({ data: [] }),
      supabase
        .from("relatorios_especialistas")
        .select("*")
        .eq("aluno_id", id)
        .order("data_relatorio", { ascending: false }),
      supabase
        .from("rotinas_familiares")
        .select("*")
        .eq("aluno_id", id)
        .order("criado_em", { ascending: false }),
      supabase
        .from("registros_evolucao")
        .select("id, numero_relato, origem, autor_nome, descricao, ocorrido_em")
        .eq("aluno_id", id)
        .order("ocorrido_em", { ascending: false })
        .limit(12),
      supabase
        .from("medicamentos_aluno")
        .select("*")
        .eq("aluno_id", id)
        .eq("ativo", true)
        .order("criado_em", { ascending: false }),
    ]);

  const conteudo = (
    <PeiBimestralClient
      aluno={aluno}
      plano={plano}
      radarNotas={radarRes.data || []}
      secoes={secoesRes.data || []}
      metas={metasRes.data || []}
      metricasAmbiente={metricasRes.data || []}
      especialistas={espRes.data || []}
      rotinasFamiliares={rotinasRes.data || []}
      evidenciasSemana={evidenciasRes.data || []}
      medicamentos={medRes.data || []}
      coordenadorInfo={coordenadorInfo}
      somenteLeitura={isSomenteLeitura}
      usuarioAtualId={user?.id || ""}
    />
  );

  if (isSomenteLeitura) {
    return (
      <PeiReadOnlyWrapper
        alunoId={aluno.id}
        alunoNome={aluno.nome}
        especialidadeUsuario={perfilAtual?.especialidade || null}
        coordenadorNome={coordenadorInfo?.nome_completo || null}
      >
        {conteudo}
      </PeiReadOnlyWrapper>
    );
  }

  return conteudo;
}
