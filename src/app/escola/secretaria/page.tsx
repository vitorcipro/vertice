import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ehGestorEscola } from "@/lib/escola-access";
import { sanitizarAlunoParaEscola } from "@/lib/vertice-aluno-sanitize";
import { EscolaSecretariaClient } from "@/components/escola/escola-secretaria-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function EscolaSecretariaPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/escola/secretaria");
  }

  const { data: perfil } = await supabase
    .from("perfis_usuarios")
    .select("id, nome_completo, tipo, escola_id, escola_nome")
    .eq("id", user.id)
    .maybeSingle();

  const userTipo = String(perfil?.tipo || "professor").toLowerCase();
  if (!ehGestorEscola(userTipo)) {
    redirect("/escola/dashboard");
  }

  const escolaId = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";
  const anoAtual = new Date().getFullYear();

  const [
    escolaRes,
    alunosRes,
    docsRes,
    protocolosRes,
    beneficiosRes,
    presencasRes,
    faltasRes,
    boletinsRes,
  ] = await Promise.all([
    supabase.from("escolas_instituicoes").select("*").eq("id", escolaId).maybeSingle(),
    supabase
      .from("alunos")
      .select("*")
      .eq("escola_id", escolaId)
      .neq("arquivado", true)
      .order("nome", { ascending: true }),
    supabase
      .from("escola_documentos_emitidos")
      .select("*")
      .eq("escola_id", escolaId)
      .order("emitido_em", { ascending: false })
      .limit(80),
    supabase
      .from("escola_protocolos")
      .select("*")
      .eq("escola_id", escolaId)
      .order("criado_em", { ascending: false })
      .limit(80),
    supabase
      .from("escola_beneficios_publicos")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ano_letivo", anoAtual),
    supabase
      .from("escola_presencas")
      .select("aluno_id, status, data_aula")
      .eq("escola_id", escolaId),
    supabase
      .from("escola_frequencia_faltas")
      .select("aluno_id, tipo, aulas_perdidas, data_registro")
      .eq("escola_id", escolaId),
    supabase
      .from("escola_boletim_notas")
      .select("*")
      .eq("escola_id", escolaId)
      .eq("ano_letivo", anoAtual)
      .order("disciplina", { ascending: true }),
  ]);

  const alunosSeguros = (alunosRes.data || []).map((a: any) =>
    sanitizarAlunoParaEscola(a, { modo: "pasta_web", ehGestor: true, temLaudoLiberado: false })
  );

  return (
    <EscolaSecretariaClient
      userId={user.id}
      userName={perfil?.nome_completo || "Secretaria Escolar"}
      escolaId={escolaId}
      escola={escolaRes.data || null}
      alunos={alunosSeguros}
      docsIniciais={docsRes.data || []}
      protocolosIniciais={protocolosRes.data || []}
      beneficiosIniciais={beneficiosRes.data || []}
      presencasResumo={presencasRes.data || []}
      faltasResumo={faltasRes.data || []}
      boletinsAno={boletinsRes.data || []}
    />
  );
}
