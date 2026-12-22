import type { SupabaseClient } from "@supabase/supabase-js";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function detectarColunaPeriodoBoletim(
  bimestre?: string | null
): "nota_b1" | "nota_b2" | "nota_b3" | "nota_b4" {
  const s = String(bimestre || "1").toLowerCase();
  if (s.includes("4") || s.includes("quarto")) return "nota_b4";
  if (s.includes("3") || s.includes("terceiro")) return "nota_b3";
  if (s.includes("2") || s.includes("segundo")) return "nota_b2";
  return "nota_b1";
}

export function calcularMediaFinalBoletim(
  n1: any,
  n2: any,
  n3: any,
  n4: any,
  rec: any,
  qtdPeriodos = 4
): number | null {
  const arr = [n1, n2, n3, n4]
    .slice(0, qtdPeriodos)
    .map((v) => (v === "" || v === null || v === undefined ? null : Number(v)))
    .filter((v): v is number => v !== null && !Number.isNaN(v));
  if (arr.length === 0) return null;
  let media = arr.reduce((a, b) => a + b, 0) / arr.length;
  const r = rec === "" || rec === null || rec === undefined ? null : Number(rec);
  if (r !== null && !Number.isNaN(r) && r > media) {
    media = (media + r) / 2;
  }
  return Math.round(media * 10) / 10;
}

/**
 * Recalcula automaticamente a nota de um período (B1/B2/B3/B4) no Boletim de
 * todos os alunos da turma com base em TODAS as avaliações/tarefas com nota
 * lançada naquela turma + disciplina + ano letivo + período, usando média ponderada
 * normalizada para escala 0–10:
 *   nota_normalizada = (nota / valor_maximo) * 10
 *   media_periodo    = sum(nota_normalizada * peso) / sum(peso)
 */
export async function recalcularBoletimPelasAtividades(
  supabase: SupabaseClient,
  params: {
    escolaId: string;
    turmaId: string;
    alunoIds: string[];
    disciplina: string;
    anoLetivo: number;
    bimestre: string;
    qtdPeriodos: number;
    userId: string;
  }
): Promise<{ atualizados: number }> {
  const { escolaId, alunoIds, disciplina, anoLetivo, bimestre, qtdPeriodos, userId } = params;
  if (!alunoIds || alunoIds.length === 0) return { atualizados: 0 };

  const colPeriodo = detectarColunaPeriodoBoletim(bimestre);

  const [{ data: atividades }, { data: boletinsAtuais }] = await Promise.all([
    supabase
      .from("escola_provas_trabalhos")
      .select("aluno_id, bimestre, nota, valor_maximo, peso")
      .in("aluno_id", alunoIds)
      .eq("ano_letivo", anoLetivo)
      .eq("disciplina", disciplina)
      .not("nota", "is", null),
    supabase
      .from("escola_boletim_notas")
      .select("*")
      .in("aluno_id", alunoIds)
      .eq("ano_letivo", anoLetivo)
      .eq("disciplina", disciplina),
  ]);

  // Agrupa por aluno apenas as avaliações que pertencem ao mesmo período (ex.: B1)
  const somaPonderada = new Map<string, { num: number; den: number }>();
  for (const at of atividades || []) {
    if (detectarColunaPeriodoBoletim(at.bimestre) !== colPeriodo) continue;
    const nota = Number(at.nota);
    if (Number.isNaN(nota)) continue;
    const vmax = Math.max(0.1, Number(at.valor_maximo || 10));
    const peso = Math.max(0.1, Number(at.peso || 1));
    const norm10 = Math.min(10, Math.max(0, (nota / vmax) * 10));

    const prev = somaPonderada.get(String(at.aluno_id)) || { num: 0, den: 0 };
    prev.num += norm10 * peso;
    prev.den += peso;
    somaPonderada.set(String(at.aluno_id), prev);
  }

  if (somaPonderada.size === 0) return { atualizados: 0 };

  const bolMap = new Map((boletinsAtuais || []).map((b: any) => [String(b.aluno_id), b]));
  const rowsUpsert: any[] = [];

  for (const [alunoId, acc] of somaPonderada.entries()) {
    const notaPeriodo = Math.round((acc.num / acc.den) * 10) / 10;
    const cur = bolMap.get(alunoId) || {};
    const nextB1 = colPeriodo === "nota_b1" ? notaPeriodo : cur.nota_b1 ?? null;
    const nextB2 = colPeriodo === "nota_b2" ? notaPeriodo : cur.nota_b2 ?? null;
    const nextB3 = colPeriodo === "nota_b3" ? notaPeriodo : cur.nota_b3 ?? null;
    const nextB4 = colPeriodo === "nota_b4" ? notaPeriodo : cur.nota_b4 ?? null;
    const rec = cur.recuperacao ?? null;
    const mediaFinal = calcularMediaFinalBoletim(nextB1, nextB2, nextB3, nextB4, rec, qtdPeriodos);

    rowsUpsert.push({
      aluno_id: alunoId,
      escola_id: escolaId,
      ano_letivo: anoLetivo,
      disciplina,
      nota_b1: nextB1,
      nota_b2: nextB2,
      nota_b3: nextB3,
      nota_b4: nextB4,
      recuperacao: rec,
      media_final: mediaFinal,
      mencao_final: cur.mencao_final || null,
      faltas: Number(cur.faltas || 0),
      situacao: cur.situacao || "cursando",
      parecer_descritivo: cur.parecer_descritivo || null,
      atualizado_por: userId,
      atualizado_em: new Date().toISOString(),
    });
  }

  const { error } = await supabase
    .from("escola_boletim_notas")
    .upsert(rowsUpsert, { onConflict: "aluno_id,ano_letivo,disciplina" });

  if (error) {
    console.error("[recalcularBoletimPelasAtividades] Erro:", error.message);
    return { atualizados: 0 };
  }

  return { atualizados: rowsUpsert.length };
}
