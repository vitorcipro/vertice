import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { EscolaDashboardClient } from "@/components/escola/escola-dashboard-client";
import {
  ehGestorEscola,
  obterTurmasPermitidasDocente,
  filtrarAlunosVisiveisEscola,
} from "@/lib/escola-access";

export default async function EscolaDashboardPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [perfilRes, alunosRes, estudosRes, paeesRes, peisRes, bnccRes, turmasRes, turmasPermitidas] =
    await Promise.all([
      supabase
        .from("perfis_usuarios")
        .select("id, nome_completo, tipo, escola_id, escola_nome")
        .eq("id", user?.id || "")
        .maybeSingle(),
      supabase
        .from("alunos")
        .select(
          "id, nome, ano_escolar, turma_id, escola_id, escola, condicao_hipotese, possui_laudo, progresso_metas_atual, responsavel_1, responsavel_1_parentesco, foto_url, ra_matricula, precisa_pei"
        )
        .eq("arquivado", false)
        .order("nome", { ascending: true }),
      supabase.from("estudos_caso_aluno").select("id, aluno_id, status, atualizado_em"),
      supabase.from("paee_planos").select("id, aluno_id, status, necessita_apoio_escolar"),
      supabase
        .from("planos_aprendizado")
        .select(
          "id, aluno_id, status, periodicidade, data_proxima_revisao, validado_coordenacao_em, ciencia_familia_em"
        ),
      supabase
        .from("atividades_bncc")
        .select("id, aluno_id, titulo, status_auditoria, validado_coordenacao_em"),
      supabase.from("escola_turmas").select("id, nome, turno").eq("ativa", true),
      obterTurmasPermitidasDocente(supabase, user?.id || ""),
    ]);

  const userTipo = perfilRes.data?.tipo || "professor";
  const isGestor = ehGestorEscola(userTipo);
  const escolaIdDash = perfilRes.data?.escola_id || null;
  const alunosDaEscolaDash = escolaIdDash ? (alunosRes.data || []).filter((a: any) => String(a.escola_id || "") === String(escolaIdDash)) : (alunosRes.data || []);
  const alunosVisiveis = filtrarAlunosVisiveisEscola(
    alunosDaEscolaDash,
    userTipo,
    turmasPermitidas
  );
  const alunoIds = new Set(alunosVisiveis.map((a) => a.id));

  const minhasTurmasNomes = (turmasRes.data || [])
    .filter((t) => turmasPermitidas.includes(t.id))
    .map((t) => `${t.nome} (${t.turno})`);

  return (
    <EscolaDashboardClient
      userId={user?.id || ""}
      perfil={perfilRes.data}
      isGestor={isGestor}
      minhasTurmasNomes={minhasTurmasNomes}
      alunos={alunosVisiveis}
      estudosCaso={(estudosRes.data || []).filter((e) => alunoIds.has(e.aluno_id))}
      paees={(paeesRes.data || []).filter((p) => alunoIds.has(p.aluno_id))}
      peis={(peisRes.data || []).filter((p) => alunoIds.has(p.aluno_id))}
      atividadesBncc={(bnccRes.data || []).filter((b) => alunoIds.has(b.aluno_id))}
    />
  );
}
