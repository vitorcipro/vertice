import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { EscolaShellLayout } from "@/components/escola/escola-shell-layout";
import { ModalAceiteLgpd } from "@/components/lgpd/modal-aceite-lgpd";
import { precisaAceitarTermoLgpd, resolverTipoTermoLgpd } from "@/lib/vertice-termos-lgpd";
import {
  ehGestorEscola,
  obterTurmasPermitidasDocente,
  filtrarAlunosVisiveisEscola,
} from "@/lib/escola-access";

const VERSAO_LGPD_ATUAL = "1.0-2026-12";

export default async function EscolaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/escola/dashboard");
  }

  const [perfilRes, alunosRes, turmasPermitidas] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, tipo, escola_id, escola_nome, lgpd_aceite_versao, lgpd_aceite_em")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("alunos")
      .select("id, turma_id, escola_id")
      .eq("arquivado", false),
    obterTurmasPermitidasDocente(supabase, user.id),
  ]);

  const perfil = perfilRes.data;
  const userTipo = perfil?.tipo || String(user.user_metadata?.tipo || "professor");
  const isMaster = userTipo === "master" || userTipo === "adm";
  const isGestor = ehGestorEscola(userTipo);

  const tipoTermo = resolverTipoTermoLgpd(userTipo);
  if (
    tipoTermo &&
    precisaAceitarTermoLgpd(userTipo, perfil?.lgpd_aceite_em, perfil?.lgpd_aceite_versao)
  ) {
    return (
      <ModalAceiteLgpd
        tipoTermo={tipoTermo}
        versaoAtual={VERSAO_LGPD_ATUAL}
        nomeUsuario={perfil?.nome_completo || user.email?.split("@")[0] || ""}
      />
    );
  }

  const escolaIdAtual = perfil?.escola_id || null;
  const alunosDaEscola = escolaIdAtual ? (alunosRes.data || []).filter((a: any) => String(a.escola_id || "") === String(escolaIdAtual)) : (alunosRes.data || []);
  const alunosVisiveis = filtrarAlunosVisiveisEscola(
    alunosDaEscola,
    userTipo,
    turmasPermitidas
  );

  return (
    <EscolaShellLayout
      userName={perfil?.nome_completo || user.email?.split("@")[0] || "Equipe Escolar"}
      userTipo={userTipo}
      escolaNome={perfil?.escola_nome || "Colégio Horizonte Inclusivo"}
      isMaster={isMaster}
      isGestor={isGestor}
      totalEstudantes={alunosVisiveis.length}
    >
      {children}
    </EscolaShellLayout>
  );
}
