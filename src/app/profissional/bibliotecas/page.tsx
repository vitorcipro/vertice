import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { BibliotecasClient } from "@/components/profissional/bibliotecas-client";

export default async function BibliotecasPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [jogosRes, atividadesRes, vivenciasRes, alunosRes] = await Promise.all([
    supabase
      .from("biblioteca_jogos")
      .select(
        "id, codigo_catalogo, titulo, categoria, duracao_minutos, descricao, funcoes_cognitivas, origem_tipo, provedor, url_externa, faixa_etaria"
      )
      .eq("ativo", true)
      .order("origem_tipo", { ascending: false })
      .order("codigo_catalogo", { ascending: true }),
    supabase
      .from("biblioteca_atividades")
      .select("*")
      .eq("ativo", true)
      .order("materia", { ascending: true }),
    supabase
      .from("biblioteca_vivencias")
      .select("*")
      .eq("ativo", true)
      .order("categoria", { ascending: true }),
    supabase
      .from("alunos")
      .select("id, nome, nome_preferido, ano_escolar, condicao_hipotese, forcas_hiperfocos, usa_caa")
      .order("nome", { ascending: true }),
  ]);

  return (
    <BibliotecasClient
      jogos={jogosRes.data || []}
      atividades={atividadesRes.data || []}
      vivencias={vivenciasRes.data || []}
      alunos={alunosRes.data || []}
      usuarioAtualId={user?.id || ""}
    />
  );
}
