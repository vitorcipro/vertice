import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MasterSwitcher } from "@/components/master-switcher";
import { MobileAppShell } from "@/components/mobile/mobile-app-shell";

export default async function MobilePreviewPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [perfilRes, alunosRes, metasRes, jogosRes, secoesRes, bnccRes, vinculosRes, planosRes] =
    await Promise.all([
      supabase.from("perfis_usuarios").select("tipo").eq("id", user.id).maybeSingle(),
      supabase.from("alunos").select("*").order("nome"),
      supabase.from("metas_plano").select("*").eq("ativa", true).order("codigo_numero", { ascending: false }),
      supabase.from("jogos_atribuidos").select("*").eq("status", "ativo").order("numero_jogo", { ascending: true }),
      supabase.from("secoes_pei").select("*"),
      supabase.from("atividades_bncc").select("*").order("numero_bncc", { ascending: false }),
      supabase.from("vinculos").select("*").eq("ativo", true),
      supabase.from("planos_aprendizado").select("*").order("criado_em", { ascending: false }),
    ]);

  const isMaster = perfilRes.data?.tipo === "master";

  return (
    <div className="flex min-h-screen flex-col bg-[#23282D]">
      <MasterSwitcher visible={isMaster} />
      <MobileAppShell
        isMaster={isMaster}
        userId={user.id}
        alunos={alunosRes.data || []}
        metas={metasRes.data || []}
        jogos={jogosRes.data || []}
        secoesPei={secoesRes.data || []}
        bnccList={bnccRes.data || []}
        vinculos={vinculosRes.data || []}
        planos={planosRes.data || []}
      />
    </div>
  );
}
