import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MobileAppShell } from "@/components/mobile/mobile-app-shell";
import { ModalAceiteLgpd } from "@/components/lgpd/modal-aceite-lgpd";
import { precisaAceitarTermoLgpd, resolverTipoTermoLgpd } from "@/lib/vertice-termos-lgpd";

const VERSAO_LGPD_ATUAL = "1.0-2026-12";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function MobileAppPage() {
  await connection();
  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    perfilRes,
    alunosRes,
    jogosRes,
    metasRes,
    relatosRes,
    bnccRes,
    bibJogosRes,
    bibAtivRes,
    metasFamRes,
    vinculosRes,
    relatoriosRes,
    alertasRes,
    indicacoesRes,
    rotinasFamRes,
    microlicoesRes,
    microIntRes,
    medAlunosRes,
    laudosRes,
    licencaProfRes,
    assFamRes,
    faturasProfRes,
    notifFamRes,
    metasAutonomiaRes,
    medRelatosRes,
    lembretesPushRes,
    recadosCuidadorRes,
    estrelasDiariasRes,
    trilhaDesbloqueioRes,
  ] = await Promise.all([
    supabase
      .from("perfis_usuarios")
      .select("*")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("alunos")
      .select("*")
      .neq("arquivado", true)
      .order("nome", { ascending: true }),
    supabase
      .from("jogos_atribuidos")
      .select("*")
      .neq("status", "cancelado")
      .order("numero_jogo", { ascending: true }),
    supabase
      .from("metas_plano")
      .select("id, aluno_id, habilidade, atividade_nome, ambiente, progresso_percentual")
      .eq("ativa", true)
      .order("codigo_numero", { ascending: true }),
    supabase
      .from("registros_evolucao")
      .select(
        "id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em, anexo_foto_url, anexo_audio_url"
      )
      .order("ocorrido_em", { ascending: false })
      .limit(40),
    supabase
      .from("atividades_bncc")
      .select(
        "id, aluno_id, materia, escopo, titulo, objetivo_pedagogico, notas_adaptacao_ia, url_original, status_auditoria"
      )
      .order("criado_em", { ascending: false })
      .limit(30),
    supabase
      .from("biblioteca_jogos")
      .select(
        "id, codigo_catalogo, titulo, categoria, duracao_minutos, descricao, funcoes_cognitivas, origem_tipo, provedor, url_externa"
      )
      .eq("ativo", true)
      .order("codigo_catalogo", { ascending: true }),
    supabase
      .from("biblioteca_atividades")
      .select(
        "id, titulo, materia, faixa_etaria, objetivo_pedagogico, adaptacoes_dua, url_material, origem_tipo"
      )
      .eq("ativo", true)
      .order("criado_em", { ascending: false }),
    supabase
      .from("metas_familia")
      .select("*")
      .order("criado_em", { ascending: false }),
    supabase
      .from("vinculos_acesso")
      .select("aluno_id, papel_vinculo")
      .eq("usuario_id", user.id)
      .eq("ativo", true),
    supabase
      .from("relatorios_especialistas")
      .select(
        "id, aluno_id, especialista_nome, especialidade, titulo, resumo_clinico, url_anexo, data_relatorio, criado_em"
      )
      .order("data_relatorio", { ascending: false })
      .limit(30),
    supabase
      .from("alertas_criticos_ia")
      .select("*")
      .in("status", ["pendente", "ciente"])
      .order("criado_em", { ascending: false })
      .limit(30),
    supabase
      .from("indicacoes_apoio")
      .select("*")
      .eq("status", "pendente")
      .order("criado_em", { ascending: false })
      .limit(30),
    supabase
      .from("rotinas_familiares")
      .select("*")
      .order("criado_em", { ascending: false }),
    supabase
      .from("microlicoes")
      .select("*")
      .eq("ativo", true)
      .order("criado_em", { ascending: false }),
    supabase
      .from("microlicoes_interacoes")
      .select("*")
      .eq("usuario_id", user.id),
    supabase
      .from("medicamentos_aluno")
      .select("*")
      .eq("ativo", true)
      .order("criado_em", { ascending: false }),
    supabase
      .from("laudos_aluno")
      .select("*")
      .eq("ativo", true)
      .order("criado_em", { ascending: false }),
    supabase.rpc("vertice_meu_status_licenca"),
    supabase.rpc("vertice_minha_assinatura_familia"),
    supabase
      .from("faturas_saas")
      .select("*")
      .eq("usuario_id", user.id)
      .order("vencimento", { ascending: false })
      .limit(12),
    supabase
      .from("notificacoes_familia")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(30),
    supabase
      .from("metas_autonomia_aluno")
      .select("*")
      .eq("ativa", true)
      .order("criado_em", { ascending: false }),
    supabase
      .from("medicamentos_relatos")
      .select("*")
      .order("data_observacao", { ascending: false })
      .limit(80),
    supabase
      .from("familia_lembretes_push")
      .select("*")
      .eq("ativo", true)
      .order("data_evento", { ascending: true }),
    supabase
      .from("recados_cuidador_pais")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(40),
    supabase
      .from("aluno_estrelas_diarias")
      .select("*")
      .order("data_estrela", { ascending: false })
      .limit(200),
    supabase
      .from("aluno_trilha_desbloqueio")
      .select("*")
      .eq("ativo", true)
      .order("ordem", { ascending: true }),
  ]);

  if (alunosRes.error) console.error("[/mobile] Erro ao listar alunos:", alunosRes.error.message);
  if (perfilRes.error) console.error("[/mobile] Erro ao carregar perfil:", perfilRes.error.message);
  const perfil = perfilRes.data;
  const metaTipoMob = String(user.user_metadata?.tipo || "").toLowerCase();
  const metaTipoMobSeguro = [
    "pai",
    "cuidador_ate",
    "diretor_escola",
    "coordenador_escola",
    "professor_aee",
    "professor",
    "apoio_escolar",
    "profissional",
    "profissional_apoio",
    "terapeuta",
    "aluno",
  ].includes(metaTipoMob)
    ? metaTipoMob
    : "pai";
  const userTipo = perfil?.tipo || metaTipoMobSeguro;
  const isMaster = userTipo === "master" || userTipo === "adm";

  const tipoTermoMobile = resolverTipoTermoLgpd(userTipo);
  if (
    tipoTermoMobile &&
    precisaAceitarTermoLgpd(userTipo, perfil?.lgpd_aceite_em, perfil?.lgpd_aceite_versao)
  ) {
    return (
      <ModalAceiteLgpd
        tipoTermo={tipoTermoMobile}
        versaoAtual={VERSAO_LGPD_ATUAL}
        nomeUsuario={perfil?.nome_completo || user.email?.split("@")[0] || ""}
      />
    );
  }

  const initialRole: "pai" | "professor" | "aluno" | "profissional" | "cuidador" =
    userTipo === "aluno"
      ? "aluno"
      : userTipo === "cuidador_ate"
      ? "cuidador"
      : ["diretor_escola", "coordenador_escola", "professor_aee", "professor", "apoio_escolar"].includes(userTipo)
      ? "professor"
      : userTipo === "profissional" || userTipo === "profissional_apoio" || userTipo === "terapeuta"
      ? "profissional"
      : "pai";

  const licProf: any = licencaProfRes.data || null;
  const isPlanoGratuitoProf = Boolean(
    !isMaster &&
      ["profissional", "profissional_apoio", "terapeuta"].includes(userTipo) &&
      (!licProf || licProf.status === "equipe_gratuita")
  );

  const alunosMascarados = (alunosRes.data || []).map((a) => {
    const rawPin = (a.pin_saida_pais || "").trim();
    const isPadrao = !rawPin || rawPin === "2026";
    return {
      ...a,
      pin_saida_pais: isPadrao ? "__PADRAO__" : "__PERSONALIZADO__",
    };
  });

  return (
    <MobileAppShell
      isMaster={isMaster}
      userId={user.id}
      userEmail={user.email || ""}
      userName={perfil?.nome_completo || "Usuário Vértice"}
      userTipo={userTipo}
      userEspecialidade={perfil?.especialidade || ""}
      perfilCompleto={perfil || null}
      initialRole={initialRole}
      isPlanoGratuitoProf={isPlanoGratuitoProf}
      assinaturaFamilia={assFamRes.data || null}
      licencaProfStatus={licProf}
      faturasProf={faturasProfRes.data || []}
      notificacoesFamilia={notifFamRes.data || []}
      lgpdAceiteEm={perfil?.lgpd_aceite_em || null}
      lgpdVersao={perfil?.lgpd_aceite_versao || VERSAO_LGPD_ATUAL}
      criadoEmUsuario={user.created_at || perfil?.criado_em || null}
      alunos={alunosMascarados}
      jogosAtribuidos={jogosRes.data || []}
      metas={metasRes.data || []}
      relatos={relatosRes.data || []}
      atividadesBncc={bnccRes.data || []}
      bibliotecaJogos={bibJogosRes.data || []}
      bibliotecaAtividades={bibAtivRes.data || []}
      metasFamilia={metasFamRes.data || []}
      vinculosUsuario={vinculosRes.data || []}
      relatoriosEspecialistas={relatoriosRes.data || []}
      alertasCriticos={alertasRes.data || []}
      indicacoesApoio={indicacoesRes.data || []}
      rotinasFamiliares={rotinasFamRes.data || []}
      microlicoes={microlicoesRes.data || []}
      microlicoesInteracoes={microIntRes.data || []}
      medicamentosAlunos={medAlunosRes.data || []}
      laudosAlunos={laudosRes.data || []}
      metasAutonomia={metasAutonomiaRes.data || []}
      medicamentosRelatos={medRelatosRes.data || []}
      lembretesPush={lembretesPushRes.data || []}
      recadosCuidador={recadosCuidadorRes.data || []}
      estrelasDiarias={estrelasDiariasRes.data || []}
      trilhaDesbloqueio={trilhaDesbloqueioRes.data || []}
    />
  );
}
