import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { PastaEstudanteTabs } from "@/components/escola/pasta-estudante-tabs";
import { ehGestorEscola, obterTurmasPermitidasDocente } from "@/lib/escola-access";
import {
  sanitizarAlunoParaEscola,
  ehRegistroPrivadoFamilia,
} from "@/lib/vertice-aluno-sanitize";

export default async function PastaEstudantePage({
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
    redirect(`/login?next=/escola/estudantes/${id}`);
  }

  const [
    perfilRes,
    alunoRes,
    turmasPermitidas,
    estudoRes,
    paeeRes,
    peiRes,
    programasRes,
    matrizRes,
    metasRes,
    bnccRes,
    pareceresRes,
    laudosRes,
    atasRes,
  ] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, tipo, especialidade, escola_id, escola_nome")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("alunos").select("*").eq("id", id).maybeSingle(),
    obterTurmasPermitidasDocente(supabase, user.id),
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
      .order("criado_em", { ascending: true }),
    supabase.from("matriz_papeis_equipe").select("*").eq("aluno_id", id).maybeSingle(),
    supabase
      .from("metas_plano")
      .select("*")
      .eq("aluno_id", id)
      .eq("ativa", true)
      .order("codigo_numero", { ascending: true }),
    supabase
      .from("atividades_bncc")
      .select("*")
      .eq("aluno_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("relatorios_especialistas")
      .select("*")
      .eq("aluno_id", id)
      .order("data_relatorio", { ascending: false }),
    supabase
      .from("laudos_aluno")
      .select("*")
      .eq("aluno_id", id)
      .eq("ativo", true)
      .eq("compartilhar_escola", true)
      .order("criado_em", { ascending: false }),
    supabase
      .from("registros_evolucao")
      .select("*")
      .eq("aluno_id", id)
      .order("ocorrido_em", { ascending: false })
      .limit(25),
  ]);

  if (!alunoRes.data) {
    notFound();
  }

  const userTipo = perfilRes.data?.tipo || "professor";
  const isGestor = ehGestorEscola(userTipo);

  // Guard server-side: professor/AEE/apoio só abre pasta de estudante alocado às suas turmas
  if (!isGestor) {
    const alunoTurma = alunoRes.data.turma_id ? String(alunoRes.data.turma_id) : "";
    if (!alunoTurma || !turmasPermitidas.includes(alunoTurma)) {
      redirect("/escola/estudantes");
    }
  }

  const laudosAutorizados = laudosRes.data || [];
  const escolaIdAl = alunoRes.data.escola_id || perfilRes.data?.escola_id || "22222222-2222-2222-2222-222222222201";
  const { data: escolaMod } = await supabase.from("escolas_instituicoes").select("modulo_pei_ativo").eq("id", escolaIdAl).maybeSingle();
  const moduloPeiHabilitado = escolaMod?.modulo_pei_ativo !== false;

  // Projeção LGPD server-side: ZERO PIN, ZERO código do aluno, ZERO medicação/diagnóstico sem liberação
  const alunoSanitizado = sanitizarAlunoParaEscola(alunoRes.data, {
    modo: "pasta_web",
    ehGestor: isGestor,
    temLaudoLiberado: laudosAutorizados.length > 0,
  });

  // Escola NUNCA recebe relatos privados enviados pela família para a profissional
  const registrosEscolares = (atasRes.data || []).filter((r) => !ehRegistroPrivadoFamilia(r));

  return (
    <PastaEstudanteTabs
      userId={user.id}
      perfil={perfilRes.data}
      aluno={alunoSanitizado}
      estudoInicial={estudoRes.data || null}
      paeeInicial={paeeRes.data || null}
      peiInicial={peiRes.data || null}
      programasIniciais={programasRes.data || []}
      matrizInicial={matrizRes.data?.dados_json || null}
      metasIniciais={metasRes.data || []}
      bnccIniciais={bnccRes.data || []}
      pareceresClinicos={pareceresRes.data || []}
      laudosAutorizados={laudosAutorizados}
      registrosIniciais={registrosEscolares}
      moduloPeiHabilitado={moduloPeiHabilitado}
    />
  );
}
