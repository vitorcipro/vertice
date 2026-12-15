import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ListaCriancasClient } from "@/components/profissional/lista-criancas-client";
import {
  SolicitacoesEResgateBar,
  type SolicitacaoPendenteProf,
} from "@/components/profissional/solicitacoes-e-resgate-bar";

export default async function ListaCriancasPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [perfilRes, alunosRes, divRes, jogosRes, profsRes, solicRes, vinculosRes, licencaRes] =
    await Promise.all([
      supabase
        .from("perfis_usuarios")
        .select("tipo, especialidade")
        .eq("id", user?.id || "")
        .maybeSingle(),
      supabase
        .from("alunos")
        .select(
          "id, nome, data_nascimento, responsavel_1, responsavel_2, possui_laudo, via_entrada, condicao_hipotese, progresso_metas_atual, meta_principal_label, precisa_atencao, nivel_risco, profissional_responsavel_id, arquivado"
        )
        .order("nome"),
      supabase
        .from("divergencias")
        .select("aluno_id")
        .in("status", ["aberta", "em_analise"]),
      supabase
        .from("jogos_atribuidos")
        .select("aluno_id, participacao_percentual")
        .eq("status", "ativo"),
      supabase.rpc("listar_professores_plataforma"),
      supabase.rpc("listar_solicitacoes_pendentes_profissional"),
      supabase
        .from("vinculos_acesso")
        .select("aluno_id, papel_vinculo")
        .eq("usuario_id", user?.id || "")
        .eq("ativo", true),
      supabase.rpc("vertice_meu_status_licenca"),
    ]);

  const alunosComDivergenciaIds = Array.from(
    new Set((divRes.data || []).map((d) => d.aluno_id).filter(Boolean))
  );

  const engajMap = new Map<string, { soma: number; qtd: number }>();
  for (const j of jogosRes.data || []) {
    if (!j.aluno_id) continue;
    const prev = engajMap.get(j.aluno_id) || { soma: 0, qtd: 0 };
    prev.soma += Number(j.participacao_percentual || 0);
    prev.qtd += 1;
    engajMap.set(j.aluno_id, prev);
  }
  const engajamentoPorAluno: Record<string, number> = {};
  for (const [alId, v] of engajMap.entries()) {
    engajamentoPorAluno[alId] = v.qtd > 0 ? Math.round(v.soma / v.qtd) : 0;
  }

  const papelPorAluno: Record<string, string> = {};
  for (const v of vinculosRes.data || []) {
    if (v.aluno_id) papelPorAluno[v.aluno_id] = v.papel_vinculo;
  }

  const solicitacoesPendentes: SolicitacaoPendenteProf[] = Array.isArray(solicRes.data)
    ? (solicRes.data as SolicitacaoPendenteProf[])
    : [];

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 pt-5 sm:px-6">
      <SolicitacoesEResgateBar solicitacoesIniciais={solicitacoesPendentes} />
      <ListaCriancasClient
        alunos={alunosRes.data || []}
        criadorId={user?.id || ""}
        usuarioTipo={perfilRes.data?.tipo || "profissional"}
        usuarioEspecialidade={perfilRes.data?.especialidade || null}
        papelPorAluno={papelPorAluno}
        licencaStatus={licencaRes.data || null}
        filtroInicial={sp?.filtro || "todos"}
        alunosComDivergenciaIds={alunosComDivergenciaIds}
        engajamentoPorAluno={engajamentoPorAluno}
        professoresDisponiveis={Array.isArray(profsRes.data) ? profsRes.data : []}
      />
    </div>
  );
}
