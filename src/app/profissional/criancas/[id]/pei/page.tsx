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

  const [{ data: papelNoAluno }, { data: aluno }] = await Promise.all([
    supabase.rpc("vertice_papel_no_aluno", { p_aluno_id: id }),
    supabase.from("alunos").select("*").eq("id", id).maybeSingle(),
  ]);

  if (!aluno) {
    notFound();
  }

  const isSomenteLeitura = papelNoAluno === "profissional_apoio";

  const { data: plano } = await supabase
    .from("planos_aprendizado")
    .select("*")
    .eq("aluno_id", id)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  const planoId = plano?.id;

  const [radarRes, secoesRes, metasRes, metricasRes, espRes, rotinasRes, evidenciasRes] =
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
      usuarioAtualId={user?.id || ""}
    />
  );

  if (isSomenteLeitura) {
    return (
      <PeiReadOnlyWrapper alunoId={aluno.id} alunoNome={aluno.nome}>
        {conteudo}
      </PeiReadOnlyWrapper>
    );
  }

  return conteudo;
}
