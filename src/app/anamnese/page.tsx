import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AnamneseClient } from "@/components/anamnese/anamnese-client";

export default async function AnamnesePage({
  searchParams,
}: {
  searchParams: Promise<{
    modo?: string;
    aluno?: string;
    nome?: string;
    idade?: string;
    ano?: string;
    fluxo?: string;
    origem?: string;
  }>;
}) {
  await connection();
  const sp = await searchParams;
  const supabase = await createVerticeServerClient();

  let userId: string | null = null;
  let userName = "Usuário Vértice";
  let userTipo = "";
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id || null;
    if (user?.id) {
      const { data: perf } = await supabase
        .from("perfis_usuarios")
        .select("nome_completo, tipo")
        .eq("id", user.id)
        .maybeSingle();
      userName = perf?.nome_completo || user.email || userName;
      userTipo = perf?.tipo || (user.user_metadata?.tipo as string | undefined) || "pai";
    }
  } catch {}

  const { data: profs } = await supabase.rpc("listar_profissionais_indicacao", {
    p_cidade: null,
  });

  const modoInicial =
    sp?.modo === "professor" || sp?.modo === "escola"
      ? "professor"
      : sp?.modo === "aluno"
      ? "aluno"
      : sp?.modo === "pais"
      ? "pais"
      : userTipo === "professor" || userTipo === "profissional_apoio"
      ? "professor"
      : userTipo === "aluno"
      ? "aluno"
      : "pais";

  return (
    <AnamneseClient
      modoInicial={modoInicial}
      usuarioId={userId}
      usuarioNome={userName}
      usuarioTipo={userTipo}
      alunoId={sp?.aluno || null}
      nomeInicial={sp?.nome || ""}
      idadeInicial={sp?.idade || ""}
      anoInicial={sp?.ano || ""}
      fluxoFamilia={sp?.fluxo === "familia"}
      origemVinculo={sp?.origem || ""}
      profissionaisIniciais={Array.isArray(profs) ? profs : []}
    />
  );
}
