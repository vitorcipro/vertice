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

  const [
    perfilRes,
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
    supabase.from("estudos_caso_aluno").select("aluno_id, status"),
    supabase.from("paee_planos").select("aluno_id, status, necessita_apoio_escolar"),
    supabase
      .from("planos_aprendizado")
      .select("aluno_id, status, periodicidade, validado_coordenacao_em"),
    supabase
      .from("escola_turmas")
      .select("*")
      .eq("ativa", true)
      .order("nome", { ascending: true }),
    obterTurmasPermitidasDocente(supabase, user?.id || ""),
    supabase
      .from("escola_boletim_notas")
      .select("aluno_id, ano_letivo, nota_b1, nota_b2, nota_b3, nota_b4, media_final"),
    supabase
      .from("escola_provas_trabalhos")
      .select("aluno_id, bimestre, nota"),
    supabase
      .from("escola_frequencia_faltas")
      .select("aluno_id, tipo, aulas_perdidas"),
  ]);

  const userTipo = perfilRes.data?.tipo || "professor";
  const isGestor = ehGestorEscola(userTipo);

  const alunosVisiveis = filtrarAlunosVisiveisEscola(
    alunosRes.data || [],
    userTipo,
    turmasPermitidas
  );
  const alunoIds = new Set(alunosVisiveis.map((a) => a.id));

  const minhasTurmasNomes = (turmasRes.data || [])
    .filter((t) => turmasPermitidas.includes(t.id))
    .map((t) => `${t.nome} (${t.turno})`);

  let convitesNorm: any[] = [];
  let disciplinas: any[] = [];
  let alocacoes: any[] = [];
  let membros: any[] = [];
  let perfisCustom: any[] = [];

  if (isGestor) {
    const [
      vinculosRes,
      convitesUnicosRes,
      disciplinasRes,
      alocacoesRes,
      membrosRes,
      perfisCustomRes,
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
        .eq("ativa", true)
        .order("nome", { ascending: true }),
      supabase
        .from("escola_professor_turmas")
        .select("*")
        .order("criado_em", { ascending: false }),
      supabase.from("escola_membros_equipe").select("*").order("nome", { ascending: true }),
      supabase
        .from("escola_perfis_custom")
        .select("*")
        .eq("ativo", true)
        .order("criado_em", { ascending: true }),
    ]);

    disciplinas = disciplinasRes.data || [];
    alocacoes = alocacoesRes.data || [];
    membros = membrosRes.data || [];
    perfisCustom = perfisCustomRes.data || [];

    const alunoNomeMap = new Map(alunosVisiveis.map((a) => [a.id, a.nome]));
    const codigosVistos = new Set<string>();

    for (const c of convitesUnicosRes.data || []) {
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
    isGestor && (sp?.aba === "turmas" || sp?.aba === "equipe") ? sp.aba : "estudantes";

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
    />
  );
}
