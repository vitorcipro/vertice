/* eslint-disable @typescript-eslint/no-explicit-any */

export function ehGestorEscola(tipo?: string | null): boolean {
  const t = String(tipo || "").toLowerCase();
  return (
    t === "master" ||
    t === "adm" ||
    t === "diretor_escola" ||
    t === "coordenador_escola"
  );
}

/**
 * Busca os IDs das turmas ativas em que o docente/AEE/apoio está alocado.
 * Gestores (Diretor, Coordenador, Master) não precisam deste filtro pois
 * possuem visão institucional da unidade escolar.
 */
export async function obterTurmasPermitidasDocente(
  supabase: any,
  userId: string
): Promise<string[]> {
  if (!userId) return [];
  const { data } = await supabase
    .from("escola_professor_turmas")
    .select("turma_id")
    .eq("professor_id", userId)
    .eq("ativo", true);

  const ids = new Set<string>();
  for (const row of data || []) {
    if (row?.turma_id) ids.add(String(row.turma_id));
  }
  return Array.from(ids);
}

/**
 * Filtra os estudantes visíveis no Painel Escola:
 * - Diretor / Coordenador / Master: vê todos os estudantes ativos da escola.
 * - Professor / Professor AEE / Apoio Escolar: vê APENAS estudantes alocados
 *   nas suas turmas ativas (nunca vê estudantes de outras turmas).
 */
export function filtrarAlunosVisiveisEscola<T extends { id?: string; turma_id?: string | null }>(
  alunos: T[],
  userTipo?: string | null,
  turmasPermitidas: string[] = []
): T[] {
  if (ehGestorEscola(userTipo)) {
    return alunos;
  }
  if (!turmasPermitidas || turmasPermitidas.length === 0) {
    return [];
  }
  const setTurmas = new Set(turmasPermitidas);
  return alunos.filter((a) => Boolean(a.turma_id && setTurmas.has(String(a.turma_id))));
}
