import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { PeiBimestralClient } from "@/components/profissional/pei-bimestral-client";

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

  const { data: aluno } = await supabase
    .from("alunos")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!aluno) {
    notFound();
  }

  const { data: plano } = await supabase
    .from("planos_aprendizado")
    .select("*")
    .eq("aluno_id", id)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  const planoId = plano?.id;

  const [radarRes, secoesRes, metasRes, metricasRes, espRes] = await Promise.all([
    planoId
      ? supabase.from("radar_pei_notas").select("*").eq("plano_id", planoId)
      : Promise.resolve({ data: [] }),
    planoId
      ? supabase.from("secoes_pei").select("*").eq("plano_id", planoId).order("ordem", { ascending: true })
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
  ]);

  return (
    <PeiBimestralClient
      aluno={aluno}
      plano={plano}
      radarNotas={radarRes.data || []}
      secoes={secoesRes.data || []}
      metas={metasRes.data || []}
      metricasAmbiente={metricasRes.data || []}
      especialistas={espRes.data || []}
      usuarioAtualId={user?.id || ""}
    />
  );
}
