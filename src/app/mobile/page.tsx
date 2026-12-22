import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { MobileAppShell } from "@/components/mobile/mobile-app-shell";
import { ModalAceiteLgpd } from "@/components/lgpd/modal-aceite-lgpd";
import { precisaAceitarTermoLgpd, resolverTipoTermoLgpd } from "@/lib/vertice-termos-lgpd";
import {
  ehGestorEscola,
  obterTurmasPermitidasDocente,
  filtrarAlunosVisiveisEscola,
} from "@/lib/escola-access";
import {
  sanitizarAlunoParaEscola,
  sanitizarAlunoParaProfissional,
  sanitizarAlunoParaFamiliaOuMaster,
  ehRegistroPrivadoFamilia,
} from "@/lib/vertice-aluno-sanitize";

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
    turmasPermitidasDocente,
    peisEscolaresRes,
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
      .select("id, aluno_id, habilidade, atividade_nome, ambiente, progresso_percentual, meta_semanal_familia, meta_semanal_escola, meta_semanal_aluno, duracao_sessao_min, prazo, status_badge")
      .eq("ativa", true)
      .order("codigo_numero", { ascending: true }),
    supabase
      .from("registros_evolucao")
      .select(
        "id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em, anexo_foto_url, anexo_audio_url"
      )
      .order("ocorrido_em", { ascending: false })
      .limit(60),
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
    obterTurmasPermitidasDocente(supabase, user.id),
    supabase.from("planos_aprendizado").select("id, aluno_id, ano_letivo, periodicidade, status, objetivos_curto_prazo, objetivos_medio_prazo, objetivos_longo_prazo, diretrizes_adaptacao_curricular, validado_coordenacao_em, validado_coordenacao_nome, ciencia_familia_em, ciencia_familia_nome").order("criado_em", { ascending: false }),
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
  const userTipo = String(perfil?.tipo || metaTipoMobSeguro).toLowerCase();
  const isMaster = userTipo === "master" || userTipo === "adm";
  const isEscola = [
    "diretor_escola",
    "coordenador_escola",
    "professor_aee",
    "professor",
    "apoio_escolar",
  ].includes(userTipo);
  const isProfissional = ["profissional", "profissional_apoio", "terapeuta"].includes(userTipo);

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
      : isEscola
      ? "professor"
      : isProfissional
      ? "profissional"
      : "pai";

  const licProf: any = licencaProfRes.data || null;
  const isPlanoGratuitoProf = Boolean(
    !isMaster &&
      isProfissional &&
      (!licProf || licProf.status === "equipe_gratuita")
  );

  // =========================================================================
  // 1. ESCOPO REAL NO SERVIDOR POR VÍNCULO (IGUAL AO WEB!)
  // =========================================================================
  const todosAlunos = alunosRes.data || [];
  const vinculosIds = new Set(
    (vinculosRes.data || []).map((v: any) => String(v.aluno_id || ""))
  );

  let alunosPermitidos: any[] = todosAlunos;

  if (!isMaster) {
    if (isEscola) {
      if (ehGestorEscola(userTipo)) {
        alunosPermitidos = perfil?.escola_id
          ? todosAlunos.filter((a: any) => String(a.escola_id || "") === String(perfil.escola_id))
          : todosAlunos.filter((a: any) => vinculosIds.has(String(a.id)));
      } else {
        // Professor / AEE / Apoio: SOMENTE alunos das suas turmas ativas (mesma regra do Web)
        alunosPermitidos = filtrarAlunosVisiveisEscola(
          todosAlunos,
          userTipo,
          turmasPermitidasDocente
        );
      }
    } else if (isProfissional) {
      alunosPermitidos = todosAlunos.filter(
        (a: any) =>
          vinculosIds.has(String(a.id)) ||
          String(a.profissional_responsavel_id || "") === user.id ||
          String(a.criado_por || "") === user.id
      );
    } else {
      // Família / Cuidador / Aluno: somente vínculos ativos (ou criados pelo usuário)
      alunosPermitidos = todosAlunos.filter(
        (a: any) =>
          vinculosIds.has(String(a.id)) || String(a.criado_por || "") === user.id
      );
    }
  }

  const allowedIds = new Set(alunosPermitidos.map((a: any) => String(a.id)));
  const porAluno = (rows: any[] | null | undefined) =>
    (rows || []).filter((r: any) => allowedIds.has(String(r.aluno_id || "")));

  // Laudos liberados pela família para a escola
  const laudosFiltradosBase = porAluno(laudosRes.data);
  const laudosEscolaSet = new Set(
    laudosFiltradosBase
      .filter((l: any) => Boolean(l.compartilhar_escola))
      .map((l: any) => String(l.aluno_id))
  );

  // =========================================================================
  // 2. SANITIZAÇÃO SERVER-SIDE POR PAPEL (ZERO VAZAMENTO NO PAYLOAD RSC!)
  // =========================================================================
  const alunosSeguros = alunosPermitidos.map((a: any) => {
    if (isMaster || (!isEscola && !isProfissional)) {
      return sanitizarAlunoParaFamiliaOuMaster(a);
    }
    if (isEscola) {
      return sanitizarAlunoParaEscola(a, {
        modo: "mobile",
        ehGestor: ehGestorEscola(userTipo),
        temLaudoLiberado: laudosEscolaSet.has(String(a.id)),
      });
    }
    return sanitizarAlunoParaProfissional(a);
  });

  // Filtra tabelas filhas por escopo e privacidade LGPD
  const relatosFiltrados = porAluno(relatosRes.data).filter((r: any) =>
    isEscola ? !ehRegistroPrivadoFamilia(r) : true
  );
  const laudosSeguros = isEscola
    ? laudosFiltradosBase.filter((l: any) => Boolean(l.compartilhar_escola))
    : laudosFiltradosBase;

  // Escola NUNCA recebe medicação nem relatos de medicação sem liberação explícita
  const medicamentosSeguros = isEscola ? [] : porAluno(medAlunosRes.data);
  const medicamentosRelatosSeguros = isEscola ? [] : porAluno(medRelatosRes.data);

  // Notificações, rotinas domésticas, lembretes e recados de cuidador são privados da família
  const notifFamiliaSeguras = isEscola || isProfissional ? [] : porAluno(notifFamRes.data);
  const rotinasSeguras = isEscola ? [] : porAluno(rotinasFamRes.data);
  const lembretesSeguros = isEscola || isProfissional ? [] : porAluno(lembretesPushRes.data);
  const recadosCuidadorSeguros = isEscola || isProfissional ? [] : porAluno(recadosCuidadorRes.data);
  const alertasSeguros = isEscola ? [] : porAluno(alertasRes.data);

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
      notificacoesFamilia={notifFamiliaSeguras}
      lgpdAceiteEm={perfil?.lgpd_aceite_em || null}
      lgpdVersao={perfil?.lgpd_aceite_versao || VERSAO_LGPD_ATUAL}
      criadoEmUsuario={user.created_at || perfil?.criado_em || null}
      alunos={alunosSeguros}
      jogosAtribuidos={porAluno(jogosRes.data)}
      metas={porAluno(metasRes.data)}
      relatos={relatosFiltrados}
      atividadesBncc={porAluno(bnccRes.data)}
      bibliotecaJogos={bibJogosRes.data || []}
      bibliotecaAtividades={bibAtivRes.data || []}
      metasFamilia={isEscola ? [] : porAluno(metasFamRes.data)}
      vinculosUsuario={vinculosRes.data || []}
      relatoriosEspecialistas={porAluno(relatoriosRes.data)}
      alertasCriticos={alertasSeguros}
      indicacoesApoio={isEscola ? [] : porAluno(indicacoesRes.data)}
      rotinasFamiliares={rotinasSeguras}
      microlicoes={microlicoesRes.data || []}
      microlicoesInteracoes={microIntRes.data || []}
      medicamentosAlunos={medicamentosSeguros}
      laudosAlunos={laudosSeguros}
      metasAutonomia={porAluno(metasAutonomiaRes.data)}
      medicamentosRelatos={medicamentosRelatosSeguros}
      lembretesPush={lembretesSeguros}
      recadosCuidador={recadosCuidadorSeguros}
      estrelasDiarias={porAluno(estrelasDiariasRes.data)}
      trilhaDesbloqueio={porAluno(trilhaDesbloqueioRes.data)}
      peisEscolares={porAluno(peisEscolaresRes.data)}
    />
  );
}
