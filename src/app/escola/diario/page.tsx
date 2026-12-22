import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ehGestorEscola, obterTurmasPermitidasDocente } from "@/lib/escola-access";
import { sanitizarAlunoParaEscola } from "@/lib/vertice-aluno-sanitize";
import { EscolaDiarioClient } from "@/components/escola/escola-diario-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function EscolaDiarioPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/escola/diario");
  }

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("id, nome_completo, tipo, especialidade, escola_id, escola_nome")
    .eq("id", user.id)
    .maybeSingle();

  const userTipo = String(perfil?.tipo || "professor").toLowerCase();
  const isMaster = userTipo === "master" || userTipo === "adm";
  const isGestor = ehGestorEscola(userTipo);
  const isProfessorReal = userTipo === "professor" || userTipo === "professor_aee";

  const escolaId = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";

  const [
    escolaRes,
    turmasRes,
    alunosRes,
    turmaDiscsRes,
    profTurmasRes,
    turmasPermitidasDocente,
    gradeRes,
  ] = await Promise.all([
    supabase.from("escolas_instituicoes").select("*").eq("id", escolaId).maybeSingle(),
    supabase
      .from("escola_turmas")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ativa", true)
      .order("nome", { ascending: true }),
    supabase
      .from("alunos")
      .select("*")
      .eq("escola_id", escolaId)
      .neq("arquivado", true)
      .order("nome", { ascending: true }),
    supabase
      .from("escola_turma_disciplinas")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ativa", true)
      .order("disciplina_nome", { ascending: true }),
    supabase
      .from("escola_professor_turmas")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ativo", true),
    obterTurmasPermitidasDocente(supabase, user.id),
    supabase
      .from("escola_grade_horaria")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ativo", true)
      .order("dia_semana", { ascending: true }),
  ]);

  const todasTurmas = turmasRes.data || [];
  const todasAlocDisc = turmaDiscsRes.data || [];
  const todasAlocProf = profTurmasRes.data || [];

  // Somente professores veem apenas as SUAS turmas; Gestão/Master veem todas (em modo supervisão)
  let turmasVisiveis = todasTurmas;
  let alocacoesVisiveis = todasAlocDisc;

  if (!isGestor) {
    const allowedSet = new Set<string>(turmasPermitidasDocente.map(String));
    for (const td of todasAlocDisc) {
      if (String(td.professor_usuario_id || "") === user.id) {
        allowedSet.add(String(td.turma_id));
      }
    }
    for (const pt of todasAlocProf) {
      if (String(pt.professor_id || "") === user.id) {
        allowedSet.add(String(pt.turma_id));
      }
    }

    turmasVisiveis = todasTurmas.filter((t: any) => allowedSet.has(String(t.id)));
    alocacoesVisiveis = todasAlocDisc.filter(
      (td: any) =>
        String(td.professor_usuario_id || "") === user.id ||
        allowedSet.has(String(td.turma_id))
    );
  }

  const turmasIdsSet = new Set(turmasVisiveis.map((t: any) => String(t.id)));

  // Projeção LGPD server-side: ZERO PIN, código de aluno, medicação ou diagnóstico clínico!
  const alunosSeguros = (alunosRes.data || [])
    .filter((a: any) => a.turma_id && turmasIdsSet.has(String(a.turma_id)))
    .map((a: any) =>
      sanitizarAlunoParaEscola(a, {
        modo: "mobile",
        ehGestor: isGestor,
        temLaudoLiberado: false,
      })
    );

  // Fallback de disciplinas por turma usando escola_professor_turmas caso ainda não haja em escola_turma_disciplinas
  const disciplinasFallback: any[] = [];
  for (const pt of todasAlocProf) {
    if (!turmasIdsSet.has(String(pt.turma_id))) continue;
    if (!isGestor && String(pt.professor_id || "") !== user.id) continue;
    const jaExiste = alocacoesVisiveis.some(
      (td: any) =>
        String(td.turma_id) === String(pt.turma_id) &&
        String(td.disciplina_nome || "").toLowerCase() ===
          String(pt.disciplina || "").toLowerCase()
    );
    if (!jaExiste) {
      disciplinasFallback.push({
        id: `pt-${pt.id}`,
        turma_id: pt.turma_id,
        disciplina_nome: pt.disciplina || "Polivalente (Sala)",
        professor_usuario_id: pt.professor_id,
        professor_nome: pt.professor_nome,
        tipo_vinculo: String(pt.disciplina || "").toLowerCase().includes("polivalente")
          ? "polivalente"
          : "por_disciplina",
      });
    }
  }

  return (
    <EscolaDiarioClient
      userId={user.id}
      userName={perfil?.nome_completo || "Docente Vértice"}
      userTipo={userTipo}
      isMaster={isMaster}
      isGestor={isGestor}
      isProfessorReal={isProfessorReal}
      escolaId={escolaId}
      escolaConfig={escolaRes.data || null}
      turmas={turmasVisiveis}
      alunos={alunosSeguros}
      turmaDisciplinas={[...alocacoesVisiveis, ...disciplinasFallback]}
      gradeHoraria={(gradeRes.data || []).filter((g: any) => turmasIdsSet.has(String(g.turma_id)))}
    />
  );
}
