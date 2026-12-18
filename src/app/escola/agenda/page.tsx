import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { EscolaCalendarioClient } from "@/components/escola/escola-calendario-client";
import {
  ehGestorEscola,
  obterTurmasPermitidasDocente,
  filtrarAlunosVisiveisEscola,
} from "@/lib/escola-access";

export default async function EscolaAgendaPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [perfilRes, agendaRes, alunosRes, turmasRes, eventosRes, turmasPermitidas] =
    await Promise.all([
      supabase
        .from("perfis_usuarios")
        .select("id, nome_completo, tipo, escola_id, escola_nome")
        .eq("id", user?.id || "")
        .maybeSingle(),
      supabase
        .from("agenda_compromissos")
        .select("id, profissional_id, aluno_id, titulo, subtitulo, inicio_em, fim_em, status")
        .order("inicio_em", { ascending: true }),
      supabase
        .from("alunos")
        .select("id, nome, ano_escolar, turma_id, condicao_hipotese, responsavel_1, responsavel_2")
        .eq("arquivado", false)
        .order("nome", { ascending: true }),
      supabase
        .from("escola_turmas")
        .select("id, nome, turno")
        .eq("ativa", true)
        .order("nome", { ascending: true }),
      supabase
        .from("escola_calendario_eventos")
        .select("*")
        .order("data_evento", { ascending: true }),
      obterTurmasPermitidasDocente(supabase, user?.id || ""),
    ]);

  const userTipo = perfilRes.data?.tipo || "professor";
  const isGestor = ehGestorEscola(userTipo);
  const alunosVisiveis = filtrarAlunosVisiveisEscola(
    alunosRes.data || [],
    userTipo,
    turmasPermitidas
  );
  const alunoIds = new Set(alunosVisiveis.map((a) => a.id));
  const setTurmas = new Set(turmasPermitidas);

  // Docentes enxergam apenas eventos da escola toda ou das suas turmas/alunos alocados
  const eventosVisiveis = isGestor
    ? eventosRes.data || []
    : (eventosRes.data || []).filter((ev) => {
        if (ev.aluno_id) return alunoIds.has(ev.aluno_id);
        if (ev.turma_id) return setTurmas.has(ev.turma_id);
        return true;
      });

  const turmasVisiveis = isGestor
    ? turmasRes.data || []
    : (turmasRes.data || []).filter((t) => setTurmas.has(t.id));

  return (
    <EscolaCalendarioClient
      userId={user?.id || ""}
      perfil={perfilRes.data}
      podeGerirCalendario={isGestor}
      turmas={turmasVisiveis}
      alunos={alunosVisiveis}
      eventosIniciais={eventosVisiveis}
      compromissos={(agendaRes.data || []).filter(
        (c) => isGestor || !c.aluno_id || alunoIds.has(c.aluno_id)
      )}
    />
  );
}
