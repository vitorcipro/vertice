import { sanitizarAlunoParaProfissional } from "@/lib/vertice-aluno-sanitize";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { PtiClinicoEPlanoEscolar } from "@/components/profissional/pti-clinico-e-plano-escolar";

export default async function PtiClinicoEPlanoEscolarPage({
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

  const [
    alunoRes,
    perfilAtualRes,
    ptisRes,
    estudoRes,
    paeeRes,
    peiEscolaRes,
    programasRes,
    metasRes,
    rotinasRes,
  ] = await Promise.all([
    supabase.from("alunos").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, especialidade, registro_conselho, clinica_nome, telefone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("planos_terapeuticos_clinicos")
      .select("*")
      .eq("aluno_id", id)
      .order("atualizado_em", { ascending: false }),
    supabase.from("estudos_caso_aluno").select("*").eq("aluno_id", id).maybeSingle(),
    supabase.from("paee_planos").select("*").eq("aluno_id", id).maybeSingle(),
    supabase
      .from("planos_aprendizado")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("programas_ensino_pei")
      .select("*")
      .eq("aluno_id", id)
      .eq("status", "ativo")
      .order("criado_em", { ascending: true }),
    supabase
      .from("metas_plano")
      .select("*")
      .eq("aluno_id", id)
      .eq("ativa", true)
      .order("codigo_numero", { ascending: false }),
    supabase
      .from("rotinas_familiares")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false }),
  ]);

  if (!alunoRes.data) {
    notFound();
  }

  const todosPtis = ptisRes.data || [];
  const meuPti = todosPtis.find((p) => p.profissional_id === user.id) || null;
  const outrosPtis = todosPtis.filter((p) => p.profissional_id !== user.id);

  return (
    <PtiClinicoEPlanoEscolar
      aluno={sanitizarAlunoParaProfissional(alunoRes.data)}
      userId={user.id}
      perfilAtual={perfilAtualRes.data || null}
      meuPtiInicial={meuPti}
      outrosPtis={outrosPtis}
      estudoCasoEscola={estudoRes.data || null}
      paeeEscola={paeeRes.data || null}
      peiEscola={peiEscolaRes.data || null}
      programasEscola={programasRes.data || []}
      metas={metasRes.data || []}
      rotinasFamiliares={rotinasRes.data || []}
    />
  );
}
