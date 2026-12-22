import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { EscolaEstudantesClient } from "@/components/escola/escola-estudantes-client";
import {
  ehGestorEscola,
  obterTurmasPermitidasDocente,
  filtrarAlunosVisiveisEscola,
} from "@/lib/escola-access";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function EscolaEstudantesPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const perfilRes = await supabase
    .from("perfis_usuarios")
    .select("id, nome_completo, tipo, escola_id, escola_nome")
    .eq("id", user?.id || "")
    .maybeSingle();

  const escolaId = perfilRes.data?.escola_id || "22222222-2222-2222-2222-222222222201";
  const userTipo = perfilRes.data?.tipo || "professor";
  const isGestor = ehGestorEscola(userTipo);

  const [
    alunosRes,
    estudosRes,
    paeesRes,
    peisRes,
    turmasRes,
    turmasPermitidas,
    boletinsRes,
    provasRes,
    freqRes,
  ] = await Promise.all([
    supabase
      .from("alunos")
      .select(
        "id, nome, ano_escolar, turma_id, escola_id, escola, condicao_hipotese, possui_laudo, progresso_metas_atual, responsavel_1, responsavel_1_parentesco, foto_url, ra_matricula, precisa_pei"
      )
      .eq("escola_id", escolaId)
      .eq("arquivado", false)
      .order("nome", { ascending: true }),
    supabase.from("estudos_caso_aluno").select("aluno_id, status"),
    supabase.from("paee_planos").select("aluno_id, status, necessita_apoio_escolar"),
    supabase
      .from("planos_aprendizado")
      .select("aluno_id, status, periodicidade, validado_coordenacao_em"),
    supabase
      .from("escola_turmas")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ativa", true)
      .order("nome", { ascending: true }),
    obterTurmasPermitidasDocente(supabase, user?.id || ""),
    supabase
      .from("escola_boletim_notas")
      .select("aluno_id, ano_letivo, nota_b1, nota_b2, nota_b3, nota_b4, media_final")
      .eq("escola_id", escolaId),
    supabase
      .from("escola_provas_trabalhos")
      .select("aluno_id, bimestre, nota")
      .eq("escola_id", escolaId),
    supabase
      .from("escola_frequencia_faltas")
      .select("aluno_id, tipo, aulas_perdidas")
      .eq("escola_id", escolaId),
  ]);

  const alunosVisiveis = filtrarAlunosVisiveisEscola(
    alunosRes.data || [],
    userTipo,
    turmasPermitidas
  );
  const alunoIds = new Set(alunosVisiveis.map((a) => a.id));

  const minhasTurmasNomes = (turmasRes.data || [])
    .filter((t) => turmasPermitidas.includes(t.id))
    .map((t) => t.nome + " (" + t.turno + ")");

  let convitesNorm: any[] = [];
  let disciplinas: any[] = [];
  let alocacoes: any[] = [];
  let membros: any[] = [];
  let perfisCustom: any[] = [];
  let escolaConfig: any = null;
  let turmaDisciplinas: any[] = [];
  let gradeHoraria: any[] = [];
  let salasEscola: any[] = [];

  if (isGestor) {
    const [
      vinculosRes,
      convitesUnicosRes,
      disciplinasRes,
      alocacoesRes,
      membrosRes,
      perfisCustomRes,
      escolaCfgRes,
      turmaDiscsRes,
      gradeRes,
      salasRes,
    ] = await Promise.all([
      supabase.from("vinculos").select("*").order("criado_em", { ascending: false }).limit(40),
      supabase
        .from("codigos_convite_unico")
        .select("*")
        .order("criado_em", { ascending: false })
        .limit(40),
      supabase
        .from("escola_disciplinas")
        .select("*")
        .eq("escola_id", escolaId)
        .eq("ativa", true)
        .order("nome", { ascending: true }),
      supabase
        .from("escola_professor_turmas")
        .select("*")
        .eq("escola_id", escolaId)
        .order("criado_em", { ascending: false }),
      supabase
        .from("escola_membros_equipe")
        .select("*")
        .eq("escola_id", escolaId)
        .order("nome", { ascending: true }),
      supabase
        .from("escola_perfis_custom")
        .select("*")
        .eq("escola_id", escolaId)
        .eq("ativo", true)
        .order("criado_em", { ascending: true }),
      supabase
        .from("escolas_instituicoes")
        .select("*")
        .eq("id", escolaId)
        .maybeSingle(),
      supabase
        .from("escola_turma_disciplinas")
        .select("*")
        .eq("escola_id", escolaId)
        .eq("ativa", true)
        .order("disciplina_nome", { ascending: true }),
      supabase
        .from("escola_grade_horaria")
        .select("*")
        .eq("escola_id", escolaId)
        .eq("ativo", true)
        .order("dia_semana", { ascending: true }),
      supabase
        .from("escola_salas")
        .select("*")
        .eq("escola_id", escolaId)
        .eq("ativa", true)
        .order("nome", { ascending: true }),
    ]);

    disciplinas = disciplinasRes.data || [];
    alocacoes = alocacoesRes.data || [];
    membros = membrosRes.data || [];
    perfisCustom = perfisCustomRes.data || [];
    escolaConfig = escolaCfgRes.data || null;
    turmaDisciplinas = turmaDiscsRes.data || [];
    gradeHoraria = gradeRes.data || [];
    salasEscola = salasRes.data || [];

    const alunoNomeMap = new Map(alunosVisiveis.map((a) => [a.id, a.nome]));
    const codigosVistos = new Set<string>();

    for (const c of convitesUnicosRes.data || []) {
      if (c.aluno_id && !alunoIds.has(c.aluno_id)) continue;
      const cod = String(c.codigo || "").trim();
      if (!cod || codigosVistos.has(cod)) continue;
      codigosVistos.add(cod);
      convitesNorm.push({
        id: c.id,
        codigo: cod,
        aluno_id: c.aluno_id,
        aluno_nome: alunoNomeMap.get(c.aluno_id) || "Estudante",
        papel: c.papel_destino || "pai",
        usado: Boolean(c.usado_em),
        status: c.usado_em ? "Utilizado" : "Aguardando",
        criado_em: c.criado_em,
      });
    }

    for (const v of vinculosRes.data || []) {
      if (v.aluno_id && !alunoIds.has(v.aluno_id)) continue;
      const cod = String(v.codigo_convite || v.codigo || "").trim();
      if (!cod || codigosVistos.has(cod)) continue;
      codigosVistos.add(cod);
      const revogado = v.status_convite === "revogado" || v.ativo === false;
      const usado = Boolean(v.usado_em || v.status_convite === "usado");
      convitesNorm.push({
        id: v.id,
        codigo: cod,
        aluno_id: v.aluno_id,
        aluno_nome: alunoNomeMap.get(v.aluno_id) || v.relacao_label || "Estudante",
        papel: v.papel || v.papel_destino || "pai",
        usado,
        status: revogado ? "Revogado" : usado ? "Utilizado" : "Ativo",
        criado_em: v.criado_em,
      });
    }
  }

  const abaInicial =
    isGestor && (sp?.aba === "turmas" || sp?.aba === "equipe" || sp?.aba === "disciplinas")
      ? sp.aba
      : "estudantes";

  return (
    <EscolaEstudantesClient
      userId={user?.id || ""}
      perfil={perfilRes.data}
      isGestor={isGestor}
      abaInicial={abaInicial}
      minhasTurmasNomes={minhasTurmasNomes}
      alunos={alunosVisiveis}
      estudosCaso={(estudosRes.data || []).filter((e) => alunoIds.has(e.aluno_id))}
      paees={(paeesRes.data || []).filter((p) => alunoIds.has(p.aluno_id))}
      peis={(peisRes.data || []).filter((p) => alunoIds.has(p.aluno_id))}
      boletinsResumo={(boletinsRes.data || []).filter((b) => alunoIds.has(b.aluno_id))}
      provasResumo={(provasRes.data || []).filter((p) => alunoIds.has(p.aluno_id))}
      frequenciasResumo={(freqRes.data || []).filter((f) => alunoIds.has(f.aluno_id))}
      turmasIniciais={turmasRes.data || []}
      disciplinasIniciais={disciplinas}
      alocacoesIniciais={alocacoes}
      membrosIniciais={membros}
      perfisCustomIniciais={perfisCustom}
      convitesIniciais={convitesNorm}
      escolaConfig={escolaConfig}
      turmaDisciplinasIniciais={turmaDisciplinas}
      gradeHorariaInicial={gradeHoraria}
      salasIniciais={salasEscola}
    />
  );
}
