import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { ProfissionaisClient } from "@/components/profissional/profissionais-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function ProfissionaisPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profRes, vinculosRes, alunosRes, relatoriosRes, licencaRes, perfilRes] = await Promise.all([
    supabase
      .from("profissionais_parceiros")
      .select("*")
      .eq("ativo", true)
      .order("nome", { ascending: true }),
    supabase
      .from("aluno_profissionais")
      .select("id, aluno_id, profissional_id, frequencia, foco_atuacao")
      .eq("ativo", true),
    supabase
      .from("alunos")
      .select("id, nome, condicao_hipotese, ano_escolar")
      .order("nome", { ascending: true }),
    supabase
      .from("relatorios_especialistas")
      .select("id, aluno_id, especialista_nome, especialidade, titulo, data_relatorio")
      .order("data_relatorio", { ascending: false })
      .limit(50),
    supabase.rpc("vertice_meu_status_licenca"),
    supabase
      .from("perfis_usuarios")
      .select("tipo")
      .eq("id", user?.id || "")
      .maybeSingle(),
  ]);

  const dbError = profRes.error?.message || vinculosRes.error?.message || null;
  const licData: any = licencaRes.data || null;
  const isMaster = perfilRes.data?.tipo === "master" || perfilRes.data?.tipo === "adm";
  const isPlanoGratuito = Boolean(!isMaster && (!licData || licData.status === "equipe_gratuita"));

  return (
    <div className="space-y-4">
      {dbError && (
        <div className="mx-auto max-w-[1440px] rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <strong>Aviso do Supabase:</strong> {dbError} — rode o script{" "}
          <code>05b_confirmar_profissionais.sql</code> no SQL Editor para liberar a tabela na API.
        </div>
      )}
      <ProfissionaisClient
        profissionais={profRes.data || []}
        vinculos={vinculosRes.data || []}
        alunos={alunosRes.data || []}
        relatorios={relatoriosRes.data || []}
        usuarioAtualId={user?.id || ""}
        isPlanoGratuito={isPlanoGratuito}
      />
    </div>
  );
}
