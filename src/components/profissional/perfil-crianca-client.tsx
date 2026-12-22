"use client";
import { MetasFamiliaClinicaCard } from "@/components/profissional/metas-familia-clinica-card";
import { TerapeutaTrilhaCard } from "@/components/mobile/terapeuta-trilha-card";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Plus,
  FileText,
  MessageSquarePlus,
  Gamepad2,
  Target,
  School,
  Stethoscope,
  Home,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  X,
  BookOpen,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { AnexoMidiaRelato } from "@/components/mobile/anexo-midia-relato";
import { MedicamentosReceitaCard } from "@/components/profissional/medicamentos-receita-card";
import { LaudosMedicosCard } from "@/components/profissional/laudos-medicos-card";
import { RelatorioSubsidiosEscolaModal } from "@/components/profissional/relatorio-subsidios-escola-modal";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PerfilProps {
  trilhaDesbloqueio?: any[];
  aluno: any;
  planoAtual: any;
  metas: any[];
  relatos: any[];
  logsIa: any[];
  bncc: any[];
  jogosAtribuidos: any[];
  catalogoJogos: any[];
  timeline: any[];
  especialistas: any[];
  divergencias?: any[];
  profissionaisVinculados?: any[];
  todosProfissionais?: any[];
  medicamentosIniciais?: any[];
  laudosIniciais?: any[];
  perfilAtual?: any;
  usuarioAtualId: string;
}

function calcularIdade(dataNasc: string): number {
  const hoje = new Date();
  const nasc = new Date(dataNasc + "T12:00:00");
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return Math.max(0, idade);
}

function formatarTextoIa(texto: string) {
  if (!texto) return null;
  const limpo = texto.replace(/\s*---\s*/g, "\n").replace(/#{1,4}\s*/g, "");
  const partes = limpo.split(/(\*\*[^*]+\*\*)/g);
  return partes.map((parte, i) => {
    if (parte.startsWith("**") && parte.endsWith("**")) {
      return <strong key={i} className="font-bold text-[#1F3F7A]">{parte.slice(2, -2)}</strong>;
    }
    return <span key={i}>{parte}</span>;
  });
}

const SUPORTE_LABELS: Record<string, string> = {
  leve_n1: "Leve (Nível 1)",
  substancial_n2: "Substancial (Nível 2)",
  muito_substancial_n3: "Muito Substancial (Nível 3)",
  em_definicao: "Em definição",
};

function formatarPapelExibicao(papel?: string | null): string {
  const p = (papel || "").toLowerCase();
  if (p === "pai") return "Família / Responsável";
  if (p === "professor") return "Escola";
  if (p === "aluno") return "Criança";
  if (p === "profissional_apoio") return "Equipe Multidisciplinar";
  if (p === "profissional" || p === "profissional_responsavel") return "Especialista Coordenador (Clínica)";
  if (p === "adm" || p === "master") return "Coordenação";
  return papel || "Participante";
}

export function PerfilCriancaClient({
  trilhaDesbloqueio = [],
  aluno,
  planoAtual,
  metas,
  relatos,
  logsIa,
  bncc,
  jogosAtribuidos,
  catalogoJogos,
  timeline,
  especialistas,
  divergencias = [],
  profissionaisVinculados = [],
  todosProfissionais = [],
  medicamentosIniciais = [],
  laudosIniciais = [],
  perfilAtual = null,
  usuarioAtualId,
}: PerfilProps) {
  const [modalSubsidioAberto, setModalSubsidioAberto] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const abaParam = searchParams.get("aba");
  const subParam = searchParams.get("sub");
  const initialAba = (["logs", "relatos", "atividades", "jogos", "registros", "laudos", "receitas"].includes(abaParam || "")
    ? abaParam
    : "relatos") as "logs" | "relatos" | "atividades" | "jogos" | "registros" | "laudos" | "receitas";
  const partidasJogosTimeline = (timeline || []).filter(
    (t) => t.tipo_evento === "jogo_concluido" || t.tipo_evento === "jogo_tempo_livre"
  );
  const totalJogosAba =
    jogosAtribuidos.length > 0 ? jogosAtribuidos.length : partidasJogosTimeline.length;
  const [abaAtiva, setAbaAtiva] = useState<"logs" | "relatos" | "atividades" | "jogos" | "registros" | "laudos" | "receitas">(initialAba);
  const [subAbaAtiv, setSubAbaAtiv] = useState<"rotina" | "bncc">(subParam === "bncc" ? "bncc" : "rotina");
  const [modalRelatorioEsp, setModalRelatorioEsp] = useState<any | null>(null);
  const [divParaResolver, setDivParaResolver] = useState<any | null>(null);
  const [notaResolucao, setNotaResolucao] = useState("");
  const [categoriaResolucao, setCategoriaResolucao] = useState("Alinhamento com Família e Escola");
  const divergenciasAbertas = (divergencias || []).filter(
    (d) => d.status === "aberta" || d.status === "em_analise"
  );

  // Modais funcionais
  const [modalEditar, setModalEditar] = useState(false);
  const [modalRelato, setModalRelato] = useState(false);
  const [relatoFotoUrl, setRelatoFotoUrl] = useState<string | null>(null);
  const [relatoAudioUrl, setRelatoAudioUrl] = useState<string | null>(null);
  const [modalMeta, setModalMeta] = useState(false);
  const [modalJogo, setModalJogo] = useState(false);
  const [modalVincularProf, setModalVincularProf] = useState(false);
  const [profSelId, setProfSelId] = useState<string>(todosProfissionais[0]?.id || "");
  const [profFreq, setProfFreq] = useState("1x/semana");
  const [profFoco, setProfFoco] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form Editar Perfil
  const [editForm, setEditForm] = useState({
    nome: aluno.nome || "",
    data_nascimento: aluno.data_nascimento || "",
    naturalidade: aluno.naturalidade || "",
    responsavel_1: aluno.responsavel_1 || "",
    responsavel_2: aluno.responsavel_2 || "",
    telefone_emergencia: aluno.telefone_emergencia || "",
    possui_laudo: Boolean(aluno.possui_laudo),
    condicao_hipotese: aluno.condicao_hipotese || "Em investigação",
    comunicacao_canal: aluno.comunicacao_canal || "Verbal/Fluente",
    usa_caa: Boolean(aluno.usa_caa),
    perfil_sensorial: (aluno.perfil_sensorial || []).join(", "),
    barreiras_conhecidas: (aluno.barreiras_conhecidas || []).join(", "),
    forcas_hiperfocos: (aluno.forcas_hiperfocos || []).join(", "),
    medicacao_cuidados: aluno.medicacao_cuidados || "Nenhum",
    nivel_suporte_global: aluno.nivel_suporte_global || "em_definicao",
    escola: aluno.escola || "",
    escola_anterior: aluno.escola_anterior || "",
    ano_escolar: aluno.ano_escolar || "",
    recebe_aee: Boolean(aluno.recebe_aee),
    referencia_escolar: aluno.referencia_escolar || "",
    cep: aluno.cep || "",
    logradouro: aluno.logradouro || "",
    numero: aluno.numero || "",
    bairro: aluno.bairro || "",
    municipio: aluno.municipio || "",
    estado: aluno.estado || "",
    complemento: aluno.complemento || "",
  });

  // Form Inserir Relato
  const [relatoForm, setRelatoForm] = useState({
    origem: "psicopedagoga",
    autor_nome: "Dra. Helena Vasconcelos",
    sentimento: "positivo",
    descricao: "",
  });

  // Form Atribuir Nova Meta (Semanais -> Bimestral)
  const [metaForm, setMetaForm] = useState({
    habilidade: "",
    atividade_nome: "",
    tipo_meta: "habito_autonomia",
    eixo_radar: "atencao_sustentada",
    meta_semanal_familia: 3,
    meta_semanal_escola: 3,
    meta_semanal_aluno: 2,
    duracao_sessao_min: 5,
    autonomia_base: 1.0,
    autonomia_alvo: 3.0,
    origem_ia: "Definida pela profissional responsável após observação clínica.",
  });

  // Form Atribuir Jogo (dos 24 do catálogo)
  const [jogoForm, setJogoForm] = useState({
    jogo_biblioteca_id: catalogoJogos[0]?.id || "",
    titulo_personalizado: catalogoJogos[0]?.titulo || "Jogo da Memória",
    meta_id: metas[0]?.id || "",
    sessoes_semanais_meta: 5,
    duracao_minutos: 5,
    tema: (aluno.forcas_hiperfocos && aluno.forcas_hiperfocos[0]) || "Dinossauros",
    som: false,
    timer: false,
    audio_tts: true,
    caa: Boolean(aluno.usa_caa),
    convite_proativo_ia: true,
  });

  
  async function handleResolverDivergencia(e: React.FormEvent) {
    e.preventDefault();
    if (!divParaResolver) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const conduta = `[${categoriaResolucao}] ${notaResolucao.trim() || "Alinhamento clínico concluído."}`;

    const { error } = await supabase
      .from("divergencias")
      .update({
        status: "resolvida",
        nota_resolucao: conduta,
        resolvido_em: new Date().toISOString(),
        resolvido_por: usuarioAtualId || null,
      })
      .eq("id", divParaResolver.id);

    if (!error) {
      const restantes = divergenciasAbertas.filter((d) => d.id !== divParaResolver.id);
      if (restantes.length === 0) {
        await supabase
          .from("alunos")
          .update({
            possui_divergencia_ativa: false,
            status_resumo: "Divergência alinhada pela profissional",
            nivel_risco: "verde",
          })
          .eq("id", aluno.id);
      }

      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: usuarioAtualId || null,
        ator_nome: "Dra. Helena Vasconcelos",
        ambiente: "profissional",
        tipo_evento: "divergencia_resolvida",
        descricao: `Divergência (${divParaResolver.tipo_divergencia}) marcada como resolvida: ${conduta}`,
      });

      setDivParaResolver(null);
      setNotaResolucao("");
      showToast("Divergência resolvida! Removida da lista de pendências do Dashboard.");
      router.refresh();
    } else {
      alert("Erro ao resolver divergência: " + error.message);
    }
    setSalvando(false);
  }

  async function handleAcompanharAtencao() {
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("alunos")
      .update({ precisa_atencao: false, nivel_risco: "verde" })
      .eq("id", aluno.id);
    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: usuarioAtualId || null,
        ator_nome: "Dra. Helena Vasconcelos",
        ambiente: "profissional",
        tipo_evento: "alerta_revisado",
        descricao: "Alerta de atenção revisado e plano recalibrado pela profissional responsável.",
      });
      showToast("Alerta de atenção marcado como acompanhado!");
      router.refresh();
    }
    setSalvando(false);
  }

  
  async function handleVincularProfNoPerfil(e: React.FormEvent) {
    e.preventDefault();
    if (!profSelId) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const profObj = todosProfissionais.find((p) => p.id === profSelId);

    const { error } = await supabase.from("aluno_profissionais").upsert(
      {
        aluno_id: aluno.id,
        profissional_id: profSelId,
        frequencia: profFreq.trim() || "1x/semana",
        foco_atuacao: profFoco.trim() || null,
        ativo: true,
      },
      { onConflict: "aluno_id,profissional_id" }
    );

    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: usuarioAtualId || null,
        ator_nome: "Dra. Helena Vasconcelos",
        ambiente: "especialista",
        tipo_evento: "especialista_vinculado",
        descricao: `Vinculou ${profObj?.nome || "Profissional"} (${profObj?.especialidade || "Especialista"}) à rede terapêutica (${profFreq}).`,
      });
      setModalVincularProf(false);
      setProfFoco("");
      showToast(`${profObj?.nome || "Profissional"} vinculado(a) ao aluno!`);
      router.refresh();
    } else {
      alert("Erro ao vincular: " + error.message);
    }
    setSalvando(false);
  }

  async function handleDesvincularProfNoPerfil(vinculoId: string) {
    const supabase = createVerticeBrowserClient();
    await supabase.from("aluno_profissionais").delete().eq("id", vinculoId);
    showToast("Profissional desvinculado do aluno.");
    router.refresh();
  }

  function showToast(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleSalvarPerfil(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const toArray = (s: string) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

    const { error } = await supabase
      .from("alunos")
      .update({
        nome: editForm.nome.trim(),
        data_nascimento: editForm.data_nascimento,
        naturalidade: editForm.naturalidade.trim() || null,
        responsavel_1: editForm.responsavel_1.trim() || null,
        responsavel_2: editForm.responsavel_2.trim() || null,
        telefone_emergencia: editForm.telefone_emergencia.trim() || null,
        possui_laudo: editForm.possui_laudo,
        via_entrada: editForm.possui_laudo ? "via_b_com_laudo" : "via_a_sem_laudo",
        condicao_hipotese: editForm.condicao_hipotese.trim() || "Em investigação",
        comunicacao_canal: editForm.comunicacao_canal.trim(),
        usa_caa: editForm.usa_caa,
        perfil_sensorial: toArray(editForm.perfil_sensorial),
        barreiras_conhecidas: toArray(editForm.barreiras_conhecidas),
        forcas_hiperfocos: toArray(editForm.forcas_hiperfocos),
        medicacao_cuidados: editForm.medicacao_cuidados.trim() || "Nenhum",
        nivel_suporte_global: editForm.nivel_suporte_global,
        escola: editForm.escola.trim() || null,
        escola_anterior: editForm.escola_anterior.trim() || null,
        ano_escolar: editForm.ano_escolar.trim() || null,
        recebe_aee: editForm.recebe_aee,
        referencia_escolar: editForm.referencia_escolar.trim() || null,
        cep: editForm.cep.trim() || null,
        logradouro: editForm.logradouro.trim() || null,
        numero: editForm.numero.trim() || null,
        bairro: editForm.bairro.trim() || null,
        municipio: editForm.municipio.trim() || null,
        estado: editForm.estado.trim() || null,
        complemento: editForm.complemento.trim() || null,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", aluno.id);

    setSalvando(false);
    if (error) {
      alert("Erro ao salvar perfil: " + error.message);
    } else {
      setModalEditar(false);
      showToast("Perfil funcional atualizado no Supabase!");
      router.refresh();
    }
  }

  async function handleSalvarRelato(e: React.FormEvent) {
    e.preventDefault();
    if (!relatoForm.descricao.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const { error } = await supabase.from("registros_evolucao").insert({
      aluno_id: aluno.id,
      autor_id: usuarioAtualId || null,
      autor_nome: relatoForm.autor_nome.trim() || "Profissional",
      origem: relatoForm.origem,
      descricao: relatoForm.descricao.trim(),
      sentimento: relatoForm.sentimento,
      nivel_risco: relatoForm.sentimento === "crise" ? "amarelo" : "verde",
      anexo_foto_url: relatoFotoUrl,
      anexo_audio_url: relatoAudioUrl,
    });

    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: usuarioAtualId || null,
        ator_nome: relatoForm.autor_nome.trim() || "Profissional",
        ambiente:
          relatoForm.origem === "casa"
            ? "familia"
            : relatoForm.origem === "escola"
            ? "escola"
            : relatoForm.origem === "terapeuta"
            ? "especialista"
            : "profissional",
        tipo_evento: relatoForm.sentimento === "crise" ? "crise" : "relato_inserido",
        descricao: relatoForm.descricao.trim(),
      });
    }

    setSalvando(false);
    if (error) {
      alert("Erro ao gravar relato: " + error.message);
    } else {
      setRelatoForm({ ...relatoForm, descricao: "" });
      setRelatoFotoUrl(null);
      setRelatoAudioUrl(null);
      setModalRelato(false);
      setAbaAtiva("relatos");
      showToast("Relato salvo e adicionado à linha do tempo!");
      router.refresh();
    }
  }

  async function handleCriarMeta(e: React.FormEvent) {
    e.preventDefault();
    if (!metaForm.habilidade.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    try {
      let planoId = planoAtual?.id;
      if (!planoId) {
        const { data: novoPlano, error: pErr } = await supabase
          .from("planos_aprendizado")
          .insert({
            aluno_id: aluno.id,
            periodo: "Ciclo Atual 2026",
            versao: "v1.0",
            status: "em_revisao",
          })
          .select("id")
          .single();
        if (pErr) throw pErr;
        planoId = novoPlano.id;
      }

      const { error } = await supabase.from("metas_plano").insert({
        plano_id: planoId,
        aluno_id: aluno.id,
        habilidade: metaForm.habilidade.trim(),
        atividade_nome: metaForm.atividade_nome.trim() || metaForm.habilidade.trim(),
        tipo_meta: metaForm.tipo_meta,
        eixo_radar: metaForm.eixo_radar,
        linha_de_base: `Nível ${metaForm.autonomia_base}`,
        valor_atual: `Nível ${metaForm.autonomia_base}`,
        meta_esperada: `Nível ${metaForm.autonomia_alvo}`,
        prazo: "60 dias",
        origem_ia: metaForm.origem_ia,
        meta_semanal_familia: Number(metaForm.meta_semanal_familia),
        meta_semanal_escola: Number(metaForm.meta_semanal_escola),
        meta_semanal_aluno: Number(metaForm.meta_semanal_aluno),
        duracao_sessao_min: Number(metaForm.duracao_sessao_min),
        autonomia_base: Number(metaForm.autonomia_base),
        autonomia_alvo: Number(metaForm.autonomia_alvo),
        progresso_percentual: 0,
      });

      if (error) throw error;

      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: usuarioAtualId || null,
        ator_nome: "Dra. Helena Vasconcelos",
        ambiente: "profissional",
        tipo_evento: "meta_criada",
        descricao: `Nova meta atribuída: ${metaForm.habilidade.trim()} (${metaForm.duracao_sessao_min} min/sessão)`,
      });

      setMetaForm({ ...metaForm, habilidade: "", atividade_nome: "" });
      setModalMeta(false);
      setAbaAtiva("atividades");
      setSubAbaAtiv("rotina");
      showToast("Nova meta semanal vinculada ao plano bimestral!");
      router.refresh();
    } catch (err: any) {
      alert("Erro ao atribuir meta: " + (err?.message || "verifique o banco."));
    } finally {
      setSalvando(false);
    }
  }

  async function handleAtribuirJogo(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const jogoCat = catalogoJogos.find((j) => j.id === jogoForm.jogo_biblioteca_id);

    const { error } = await supabase.from("jogos_atribuidos").insert({
      aluno_id: aluno.id,
      meta_id: jogoForm.meta_id || null,
      jogo_biblioteca_id: jogoForm.jogo_biblioteca_id || null,
      titulo_personalizado: jogoForm.titulo_personalizado.trim() || jogoCat?.titulo || "Jogo Calibrado",
      mecanica_label: jogoCat?.titulo || "Lúdico",
      descricao_cognitiva: jogoCat?.funcoes_cognitivas || jogoCat?.descricao || "",
      sessoes_semanais_meta: Number(jogoForm.sessoes_semanais_meta),
      sessoes_semanais_feitas: 0,
      duracao_minutos: Number(jogoForm.duracao_minutos),
      participacao_percentual: 0,
      convite_proativo_ia: jogoForm.convite_proativo_ia,
      config_calibragem: {
        som: jogoForm.som,
        timer: jogoForm.timer,
        tema: jogoForm.tema,
        audio_tts: jogoForm.audio_tts,
        caa: jogoForm.caa,
        nivel_zdp: 1,
      },
    });

    setSalvando(false);
    if (error) {
      alert("Erro ao atribuir jogo: " + error.message);
    } else {
      setModalJogo(false);
      setAbaAtiva("jogos");
      showToast("Jogo calibrado atribuído ao aluno!");
      router.refresh();
    }
  }

  async function handleIncrementarSessaoJogo(jogo: any) {
    const supabase = createVerticeBrowserClient();
    const novasFeitas = (jogo.sessoes_semanais_feitas || 0) + 1;
    const pct = Math.min(100, Math.round((novasFeitas / Math.max(1, jogo.sessoes_semanais_meta)) * 100));
    await supabase
      .from("jogos_atribuidos")
      .update({
        sessoes_semanais_feitas: novasFeitas,
        participacao_percentual: pct,
      })
      .eq("id", jogo.id);

    await supabase.from("timeline_registros").insert({
      aluno_id: aluno.id,
      ator_nome: `${aluno.nome_preferido || aluno.nome} (Aluno)`,
      ambiente: "aluno",
      tipo_evento: "jogo_concluido",
      descricao: `Concluiu sessão de ${jogo.titulo_personalizado} (${novasFeitas}/${jogo.sessoes_semanais_meta})`,
    });

    showToast(`Sessão registrada em ${jogo.titulo_personalizado}!`);
    router.refresh();
  }

  async function handleCancelarJogo(jogoId: string) {
    const supabase = createVerticeBrowserClient();
    await supabase.from("jogos_atribuidos").update({ status: "cancelado" }).eq("id", jogoId);
    showToast("Jogo removido da rotina ativa.");
    router.refresh();
  }

  return (
    <div className="min-h-screen w-full bg-[var(--vertice-fundo,#F5F7FA)] p-6 text-[var(--vertice-texto,#1E293B)]">
      {/* Toast de feedback */}
      {feedback && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4" />
          {feedback}
        </div>
      )}

      {/* BARRA SUPERIOR DE AÇÕES */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/profissional/criancas"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[var(--vertice-primaria,#1B4965)]">
              Perfil do Aluno
            </h1>
            <p className="text-xs text-slate-500">
              Visualização em tela cheia (Flexbox responsiva) conectada ao Supabase
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          
          <button
            type="button"
            onClick={() => setModalMeta(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2A6F97] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A6F97] hover:bg-sky-50"
          >
            <Target className="h-3.5 w-3.5" />
            Atribuir Meta
          </button>
          <button
            type="button"
            onClick={() => setModalJogo(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            Atribuir Jogo
          </button>
          <button
            type="button"
            onClick={() => setModalRelato(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-900"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            Inserir Relato
          </button>
          <Link
            href={`/profissional/criancas/${aluno.id}/pei`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--vertice-primaria,#1B4965)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <FileText className="h-3.5 w-3.5" />
            PTI Clínico & Plano Escolar
          </Link>
          <button
            type="button"
            onClick={() => setModalSubsidioAberto(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1F3F7A]/30 bg-[#EAF2FB] px-3.5 py-2 text-xs font-extrabold text-[#1F3F7A] hover:bg-[#1F3F7A] hover:text-white transition"
          >
            <FileText className="h-3.5 w-3.5" />
            PDF Subsídios p/ Escola
          </button>
        </div>
      </div>

      {/* LAYOUT PRINCIPAL FLEXBOX EM 2 COLUNAS (TELA INTEIRA) */}
      <div className="flex flex-col gap-6 xl:flex-row">
        {/* COLUNA PRINCIPAL ESQUERDA (Flex-1 = ~68% da tela) */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* Card 1: Identificação + Progresso de Metas */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#1B4965]/10 text-xl font-bold text-[#1B4965]">
                  {(aluno.nome || "A")
                    .split(" ")
                    .slice(0, 2)
                    .map((n: string) => n[0])
                    .join("")}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">{aluno.nome}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        aluno.possui_laudo
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {aluno.possui_laudo ? "Via B • Com Laudo" : "Via A • Funcional (Sem Laudo)"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {calcularIdade(aluno.data_nascimento)} anos • Nasc:{" "}
                    {new Date(aluno.data_nascimento + "T12:00:00").toLocaleDateString("pt-BR")}
                    {aluno.naturalidade ? ` • ${aluno.naturalidade}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    <strong>Responsáveis:</strong> {aluno.responsavel_1 || "—"}
                    {aluno.responsavel_2 ? ` e ${aluno.responsavel_2}` : ""} •{" "}
                    <strong>Emergência:</strong> {aluno.telefone_emergencia || "—"}
                  </p>
                </div>
              </div>

              {/* Barra de Progresso de Metas */}
              <div className="w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-600">Progresso Geral das Metas</span>
                  <span className="text-[#1B4965]">
                    {Math.round(Number(aluno.progresso_metas_atual || 0))}%
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[var(--vertice-primaria,#1B4965)]"
                    style={{ width: `${Math.min(100, Number(aluno.progresso_metas_atual || 0))}%` }}
                  />
                </div>
                {aluno.possui_divergencia_ativa && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {aluno.status_resumo || "Apresentou divergências em registros"}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Card 2: Os 8 Campos do Perfil Funcional */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--vertice-primaria,#1B4965)]">
                Perfil Funcional (Base CIF-CJ)
              </h3>
              
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-[11px] font-semibold text-slate-400">Condição / Hipótese</span>
                <span className="mt-0.5 block font-semibold text-slate-800">{aluno.condicao_hipotese}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-[11px] font-semibold text-slate-400">Comunicação & Canal</span>
                <span className="mt-0.5 block font-semibold text-slate-800">
                  {aluno.comunicacao_canal} {aluno.usa_caa ? "• Usa CAA" : ""}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-[11px] font-semibold text-slate-400">Nível de Suporte</span>
                <span className="mt-0.5 block font-semibold text-slate-800">
                  {SUPORTE_LABELS[aluno.nivel_suporte_global] || aluno.nivel_suporte_global}
                </span>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-3 border border-amber-200/70">
                <span className="block text-[11px] font-semibold text-amber-800">Medicação em Uso</span>
                <span className="mt-0.5 block font-semibold text-[#1F3F7A]">
                  {(() => {
                    const qtd = (medicamentosIniciais || []).filter((m: any) => m.ativo).length;
                    if (qtd > 0) return `${qtd} ativa${qtd > 1 ? "s" : ""} (ver quadro abaixo)`;
                    return aluno.medicacao_cuidados || "Nenhuma ativa";
                  })()}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <span className="block text-[11px] font-semibold text-slate-400">Perfil Sensorial</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(aluno.perfil_sensorial || []).length === 0 ? (
                    <span className="text-slate-400">Não mapeado</span>
                  ) : (
                    (aluno.perfil_sensorial || []).map((t: string) => (
                      <span key={t} className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800">
                        {t}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <span className="block text-[11px] font-semibold text-slate-400">Barreiras Conhecidas</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(aluno.barreiras_conhecidas || []).length === 0 ? (
                    <span className="text-slate-400">Nenhuma registrada</span>
                  ) : (
                    (aluno.barreiras_conhecidas || []).map((t: string) => (
                      <span key={t} className="rounded-full bg-rose-100 px-2.5 py-0.5 font-medium text-rose-800">
                        {t}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-emerald-50/60 p-3 sm:col-span-2 lg:col-span-4">
                <span className="block text-[11px] font-semibold text-emerald-700">
                  Forças, Talentos e Hiperfocos (usados pela IA para engajar nos jogos e aulas)
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(aluno.forcas_hiperfocos || []).length === 0 ? (
                    <span className="text-slate-400">Nenhum interesse registrado</span>
                  ) : (
                    (aluno.forcas_hiperfocos || []).map((t: string) => (
                      <span key={t} className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                        ★ {t}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

      {/* DESTAQUE CLÍNICO: MEDICAÇÃO EM USO & RECEITUÁRIO MÉDICO */}
      {/* Card Extra: Divergências Ativas & Alerta de Atenção (Resolução Clínica) */}
          {(divergenciasAbertas.length > 0 || aluno.precisa_atencao) && (
            <section className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 shadow-xs">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#916B00]">
                  <AlertTriangle className="h-4 w-4 text-[#D04545]" />
                  <span>Divergências Ativas para Resolução ({divergenciasAbertas.length})</span>
                </div>
                {aluno.precisa_atencao && (
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={handleAcompanharAtencao}
                    className="rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-bold text-[#916B00] transition hover:bg-amber-100"
                  >
                    ✓ Marcar Alerta de Atenção como Acompanhado
                  </button>
                )}
              </div>

              {divergenciasAbertas.length > 0 && (
                <div className="space-y-2.5">
                  {divergenciasAbertas.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-200 bg-white p-3.5 text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <span className="inline-block rounded-md bg-[#D04545] px-2 py-0.5 text-[10px] font-bold text-white">
                          {d.tipo_divergencia}
                        </span>
                        <p className="text-[#363636]">{d.resumo_lado_a}</p>
                        <p className="text-[#363636]">{d.resumo_lado_b}</p>
                        {d.hipotese_clinica_ia && (
                          <p className="text-[11px] text-[#3C5F6E]">
                            <strong>Leitura IA:</strong> {d.hipotese_clinica_ia}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDivParaResolver(d);
                          setNotaResolucao("");
                        }}
                        className="shrink-0 cursor-pointer rounded-xl bg-[#284C3D] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90 active:scale-[0.98]"
                      >
                        ✓ Resolver Divergência
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Card 3: BLOCO DE RESUMOS — 5 ABAS IGUAIS AO FIGMA */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap gap-1.5 border-b border-slate-300">
              {[
                { key: "relatos", label: `Relatos (${relatos.length})` },
                { key: "atividades", label: `Atividades & Metas (${metas.length + bncc.length})` },
                { key: "jogos", label: `Jogos (${totalJogosAba})` },
                { key: "laudos", label: `Laudos (${laudosIniciais.length})` },
                { key: "receitas", label: `Medicações & Receitas (${medicamentosIniciais.length})` },
                { key: "logs", label: `Logs IA (${logsIa.length})` },
                { key: "registros", label: `Linha do Tempo (${timeline.length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setAbaAtiva(tab.key as typeof abaAtiva)}
                  className={`cursor-pointer rounded-t-xl border border-b-0 px-3.5 py-2 text-xs font-extrabold transition ${abaAtiva === tab.key ? "border-slate-300 bg-white text-[#1F3F7A] shadow-2xs" : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200/70"}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {abaAtiva === "laudos" && (
              <div className="pt-1">
                <LaudosMedicosCard
        alunoId={aluno.id}
        alunoNome={aluno.nome}
        possuiLaudoAtual={Boolean(aluno.possui_laudo)}
        urlLaudoLegado={aluno.url_laudo || null}
        laudosIniciais={laudosIniciais}
        usuarioAtualId={usuarioAtualId}
        profissionalAtual={perfilAtual}
        podeAnexar={true}
      />
              </div>
            )}
            {abaAtiva === "receitas" && (
              <div className="pt-1">
                <MedicamentosReceitaCard
        alunoId={aluno.id}
        alunoNome={aluno.nome}
        alunoDataNascimento={aluno.data_nascimento}
        medicacaoLegada={aluno.medicacao_cuidados}
        medicamentosIniciais={medicamentosIniciais}
        usuarioAtualId={usuarioAtualId}
        profissionalAtual={perfilAtual}
        podePrescrever={true}
      />
              </div>
            )}

            <div className="vertice-scroll h-[470px] overflow-y-auto pr-2 pt-1 pb-2">
            {/* ABA 1: LOGS IA */}
            {abaAtiva === "logs" && (
              <div className="space-y-3">
                {logsIa.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Nenhuma interação de Pais ou Escola com o Agente IA para este aluno ainda.
                  </p>
                ) : (
                  logsIa.map((l) => (
                    <div key={l.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#1B4965]">
                          {l.usuario_nome || formatarPapelExibicao(l.usuario_papel)} ({formatarPapelExibicao(l.usuario_papel)})
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                            Risco: {l.nivel_risco}
                          </span>
                          <span className="text-slate-400">
                            {new Date(l.criado_em).toLocaleString("pt-BR")}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs font-semibold text-slate-800">
                        Pergunta: &ldquo;{l.mensagem_usuario}&rdquo;
                      </p>
                      <p className="mt-1.5 rounded-lg bg-white p-2.5 text-xs text-slate-600">
                        <strong>Resposta IA:</strong> <span className="whitespace-pre-wrap">{formatarTextoIa(l.resposta_ia)}</span>
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ABA 2: RELATOS */}
            {abaAtiva === "relatos" && (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setModalRelato(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Novo Relato
                  </button>
                </div>
                {relatos.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Nenhum relato registrado ainda.
                  </p>
                ) : (
                  relatos.map((r) => (
                    <div
                      key={r.id}
                      className={`rounded-xl border p-4 ${
                        r.sentimento === "crise"
                          ? "border-rose-200 bg-rose-50/40"
                          : r.sentimento === "positivo"
                          ? "border-emerald-200 bg-emerald-50/30"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {r.autor_nome || r.origem}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                            {r.origem}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          R-{r.numero_relato} •{" "}
                          {new Date(r.ocorrido_em).toLocaleString("pt-BR", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{r.descricao}</p>
                      {(r.anexo_foto_url || r.anexo_audio_url) && (
                        <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                          {r.anexo_foto_url && (
                            <a
                              href={r.anexo_foto_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block w-fit"
                              title="Clique para abrir a foto em tamanho original"
                            >
                              <img
                                src={r.anexo_foto_url}
                                alt="Foto anexada ao relato"
                                className="max-h-52 rounded-lg border border-slate-200 object-cover transition hover:opacity-95"
                              />
                            </a>
                          )}
                          {r.anexo_audio_url && (
                            <audio controls src={r.anexo_audio_url} className="h-9 w-full max-w-md" />
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ABA 3: ATIVIDADES E METAS (SUB-ABAS: ROTINA/METAS + BNCC) */}
            {abaAtiva === "atividades" && (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSubAbaAtiv("rotina")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        subAbaAtiv === "rotina"
                          ? "bg-sky-100 text-[#1B4965]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Rotina e Metas Semanais ({metas.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubAbaAtiv("bncc")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        subAbaAtiv === "bncc"
                          ? "bg-sky-100 text-[#1B4965]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Atividades Escolares BNCC ({bncc.length})
                    </button>
                  </div>

                  {subAbaAtiv === "rotina" && (
                    <button
                      type="button"
                      onClick={() => setModalMeta(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1B4965] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Nova Meta
                    </button>
                  )}
                </div>

                {subAbaAtiv === "rotina" && (
                  <div className="space-y-3">
                    {metas.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-400">
                        Nenhuma meta semanal cadastrada. Clique em &ldquo;Nova Meta&rdquo; para criar.
                      </p>
                    ) : (
                      metas.map((m) => (
                        <div key={m.id} className="rounded-xl border border-slate-200 p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#2A6F97]">
                                {m.tipo_meta} • M-{m.codigo_numero}
                              </span>
                              <h4 className="mt-1 font-bold text-slate-900">{m.habilidade}</h4>
                              <p className="text-xs text-slate-500">
                                Atividade: {m.atividade_nome || "—"} • {m.duracao_sessao_min} min/sessão
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                m.status_badge === "Ponto de atenção"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {Math.round(Number(m.progresso_percentual || 0))}% • {m.status_badge}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                            <div>
                              <span className="block text-[10px] text-slate-500">Escola/sem</span>
                              <strong>{m.meta_semanal_escola}x</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-slate-500">Família/sem</span>
                              <strong>{m.meta_semanal_familia}x</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-slate-500">Aluno/sem</span>
                              <strong>{m.meta_semanal_aluno}x</strong>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {subAbaAtiv === "bncc" && (
                  <div className="space-y-3">
                    {bncc.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-400">
                        Nenhuma folha escolar BNCC enviada pelo professor ainda.
                      </p>
                    ) : (
                      bncc.map((b) => (
                        <div key={b.id} className="rounded-xl border border-slate-200 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                                {b.materia} • BNCC #{b.numero_bncc}
                              </span>
                              <h4 className="mt-1 font-bold text-slate-900">{b.titulo}</h4>
                            </div>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                              {b.escopo}
                            </span>
                          </div>
                          {b.notas_adaptacao_ia && (
                            <p className="mt-2 rounded-lg bg-sky-50/60 p-2.5 text-xs text-[#1B4965]">
                              <strong>O que o Agente IA adaptou:</strong> {b.notas_adaptacao_ia}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                alert(
                                  b.url_original
                                    ? `Abrindo arquivo original: ${b.url_original}`
                                    : "Arquivo de simulação: quando o professor subir um PDF real, ele abrirá aqui do Supabase Storage."
                                )
                              }
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Acessar Original
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                alert(
                                  b.url_pdf_adaptado
                                    ? `Abrindo PDF adaptado: ${b.url_pdf_adaptado}`
                                    : `Prévia da Adaptação BNCC #${b.numero_bncc}:\n\n${b.notas_adaptacao_ia}`
                                )
                              }
                              className="rounded-lg bg-[#1B4965] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                            >
                              Acessar Adaptada
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ABA 4: JOGOS */}
            {abaAtiva === "jogos" && (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setModalJogo(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Atribuir Novo Jogo
                  </button>
                </div>

                {jogosAtribuidos.length === 0 && partidasJogosTimeline.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Nenhum jogo atribuído ou jogado ainda.
                  </p>
                ) : jogosAtribuidos.length === 0 ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-600">
                      Partidas registradas no Espaço do Aluno ({partidasJogosTimeline.length}):
                    </p>
                    {partidasJogosTimeline.map((pt) => (
                      <div key={pt.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                        <p className="font-bold text-[#1B4965]">{pt.descricao}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {pt.ator_nome || aluno.nome} •{" "}
                          {pt.ocorrido_em
                            ? new Date(pt.ocorrido_em).toLocaleString("pt-BR")
                            : "Recente"}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  jogosAtribuidos.map((j) => {
                    const cfg = j.config_calibragem || {};
                    return (
                      <div key={j.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                {j.mecanica_label}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400">
                                Jogo nº #{j.numero_jogo}
                              </span>
                            </div>
                            <h4 className="mt-1 font-bold text-slate-900">{j.titulo_personalizado}</h4>
                            <p className="text-xs text-slate-500">{j.descricao_cognitiva}</p>
                            <p className="mt-1 text-xs font-medium text-slate-700">
                              Duração: {j.sessoes_semanais_meta} sessões de {j.duracao_minutos} min/semana •{" "}
                              <strong>
                                Feitas: {j.sessoes_semanais_feitas} de {j.sessoes_semanais_meta}
                              </strong>
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <span className="text-sm font-bold text-[#1B4965]">
                              {Math.round(Number(j.participacao_percentual || 0))}%
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleIncrementarSessaoJogo(j)}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                +1 Sessão (Testar)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelarJogo(j.id)}
                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Pausar
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2 text-[11px]">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                            Tema: {cfg.tema || "Padrão"}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                            Som: {cfg.som ? "Ativo" : "Desligado (conforto)"}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                            Timer punitivo: {cfg.timer ? "Ligado" : "Desligado"}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                            Áudio TTS: {cfg.audio_tts ? "Sim" : "Não"}
                          </span>
                          {j.convite_proativo_ia && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-[#2A6F97]">
                              <Sparkles className="h-3 w-3" /> Convite Proativo IA
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ABA 5: REGISTROS (TIMELINE) */}
            {abaAtiva === "registros" && (
              <div className="space-y-2.5">
                {timeline.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Nenhum evento na linha do tempo.
                  </p>
                ) : (
                  timeline.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{t.ator_nome}</span>
                        <span className="mx-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {t.ambiente}
                        </span>
                        <p className="mt-0.5 text-slate-700">{t.descricao}</p>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        Registro nº #{t.numero_registro} •{" "}
                        {new Date(t.ocorrido_em).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
            </div>
          </section>
        </div>

        {/* COLUNA LATERAL DIREITA (Fixa em 340px no desktop — Flexbox limpa) */}
        <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-88">
          {/* Contexto Escolar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B4965]">
              <School className="h-4 w-4" />
              <h3>Contexto Escolar</h3>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Escola atual:</dt>
                <dd className="font-semibold text-slate-800">{aluno.escola || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Escola anterior:</dt>
                <dd className="text-slate-700">{aluno.escola_anterior || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Ano / Série:</dt>
                <dd className="font-semibold text-slate-800">{aluno.ano_escolar || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Recebe AEE / Sala Rec.:</dt>
                <dd className="font-semibold text-emerald-700">
                  {aluno.recebe_aee ? "Sim" : "Não"}
                </dd>
              </div>
              <div className="border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Referência escolar:</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {aluno.referencia_escolar || "Aguardando vínculo via código dos pais"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Rede Terapêutica / Especialistas */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1B4965]">
                <Stethoscope className="h-4 w-4" />
                <h3>Rede Terapêutica</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfSelId(todosProfissionais[0]?.id || "");
                  setModalVincularProf(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A] transition hover:bg-[#5A94D4] hover:text-white"
              >
                <Plus className="h-3 w-3" />
                Vincular
              </button>
            </div>

            {profissionaisVinculados.length > 0 && (
              <div className="mb-3 space-y-1.5 border-b border-slate-100 pb-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">
                  Parceiros Vinculados ({profissionaisVinculados.length})
                </p>
                {profissionaisVinculados.map((vp: any) => (
                  <div
                    key={vp.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#EAF2FB] bg-[#EAF2FB]/45 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#1F3F7A]">{vp.profissional?.nome}</p>
                      <p className="text-[11px] text-slate-600">
                        {vp.profissional?.especialidade} • {vp.frequencia}
                      </p>
                      {vp.foco_atuacao && (
                        <p className="text-[10px] text-slate-500">{vp.foco_atuacao}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDesvincularProfNoPerfil(vp.id)}
                      title="Remover vínculo"
                      className="text-[10px] font-semibold text-rose-500 hover:underline"
                    >
                      remover
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mb-3 text-xs">
              <p className="text-slate-500">Terapias atuais:</p>
              <p className="font-semibold text-slate-800">
                {(aluno.terapias_atuais || []).join(", ") || "Nenhuma cadastrada"}
              </p>
            </div>

            <div className="space-y-2">
              {especialistas.length === 0 ? (
                <p className="text-xs text-slate-400">Nenhum relatório anexado ainda.</p>
              ) : (
                especialistas.map((esp) => (
                  <div
                    key={esp.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <p className="font-bold text-slate-900">{esp.especialidade}</p>
                    <p className="text-slate-600">{esp.especialista_nome}</p>
                    <button
                      type="button"
                      onClick={() => setModalRelatorioEsp(esp)}
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-[#2A6F97] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Verificar Relatório
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Residência */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B4965]">
              <Home className="h-4 w-4" />
              <h3>Residência (Cadastro)</h3>
            </div>
            <div className="space-y-1 text-xs text-slate-600">
              <p>
                {aluno.logradouro || "—"}
                {aluno.numero ? `, nº ${aluno.numero}` : ""}
                {aluno.complemento ? ` (${aluno.complemento})` : ""}
              </p>
              <p>
                {aluno.bairro ? `${aluno.bairro} • ` : ""}
                {aluno.municipio || "—"}
                {aluno.estado ? ` / ${aluno.estado}` : ""}
              </p>
              <p className="text-slate-400">CEP: {aluno.cep || "—"}</p>
            </div>
          </section>
        </aside>
      </div>

      {/* ================= MODAIS FUNCIONAIS ================= */}

      {/* MODAL 1: EDITAR PERFIL COMPLETO */}
      {modalEditar && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-[#1B4965]">Editar Perfil — {aluno.nome}</h2>
              <button type="button" onClick={() => setModalEditar(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSalvarPerfil} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Nome completo</label>
                  <input
                    required
                    value={editForm.nome}
                    onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Data nascimento</label>
                  <input
                    required
                    type="date"
                    value={editForm.data_nascimento}
                    onChange={(e) => setEditForm({ ...editForm, data_nascimento: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Responsável 1</label>
                  <input
                    value={editForm.responsavel_1}
                    onChange={(e) => setEditForm({ ...editForm, responsavel_1: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Responsável 2</label>
                  <input
                    value={editForm.responsavel_2}
                    onChange={(e) => setEditForm({ ...editForm, responsavel_2: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Emergência</label>
                  <input
                    value={editForm.telefone_emergencia}
                    onChange={(e) => setEditForm({ ...editForm, telefone_emergencia: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <p className="font-bold uppercase text-[#1B4965]">Perfil Funcional (8 Campos)</p>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={editForm.possui_laudo}
                      onChange={(e) => setEditForm({ ...editForm, possui_laudo: e.target.checked })}
                    />
                    Possui laudo médico (Via B)
                  </label>
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={editForm.usa_caa}
                      onChange={(e) => setEditForm({ ...editForm, usa_caa: e.target.checked })}
                    />
                    Usa Comunicação Alternativa (CAA)
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Condição / Hipótese</label>
                    <input
                      value={editForm.condicao_hipotese}
                      onChange={(e) => setEditForm({ ...editForm, condicao_hipotese: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Comunicação</label>
                    <input
                      value={editForm.comunicacao_canal}
                      onChange={(e) => setEditForm({ ...editForm, comunicacao_canal: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Nível de Suporte</label>
                    <select
                      value={editForm.nivel_suporte_global}
                      onChange={(e) => setEditForm({ ...editForm, nivel_suporte_global: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="leve_n1">Leve (N1)</option>
                      <option value="substancial_n2">Substancial (N2)</option>
                      <option value="muito_substancial_n3">Muito Substancial (N3)</option>
                      <option value="em_definicao">Em definição</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block font-semibold text-slate-600">
                      Perfil Sensorial (separado por vírgula)
                    </label>
                    <input
                      value={editForm.perfil_sensorial}
                      onChange={(e) => setEditForm({ ...editForm, perfil_sensorial: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block font-semibold text-slate-600">
                      Barreiras Conhecidas (separado por vírgula)
                    </label>
                    <input
                      value={editForm.barreiras_conhecidas}
                      onChange={(e) => setEditForm({ ...editForm, barreiras_conhecidas: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-600">
                      Forças e Hiperfocos (separado por vírgula)
                    </label>
                    <input
                      value={editForm.forcas_hiperfocos}
                      onChange={(e) => setEditForm({ ...editForm, forcas_hiperfocos: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Medicação / Cuidados</label>
                    <input
                      value={editForm.medicacao_cuidados}
                      onChange={(e) => setEditForm({ ...editForm, medicacao_cuidados: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Escola atual</label>
                  <input
                    value={editForm.escola}
                    onChange={(e) => setEditForm({ ...editForm, escola: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Ano / Série</label>
                  <input
                    value={editForm.ano_escolar}
                    onChange={(e) => setEditForm({ ...editForm, ano_escolar: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Professor / Ref. Escolar</label>
                  <input
                    value={editForm.referencia_escolar}
                    onChange={(e) => setEditForm({ ...editForm, referencia_escolar: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalEditar(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1B4965] px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {salvando ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: INSERIR RELATO */}
      {modalRelato && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-[#1B4965]">Inserir Novo Relato</h2>
              <button type="button" onClick={() => setModalRelato(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSalvarRelato} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Origem</label>
                  <select
                    value={relatoForm.origem}
                    onChange={(e) => setRelatoForm({ ...relatoForm, origem: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="psicopedagoga">Profissional Responsável</option>
                    <option value="casa">Família (Casa)</option>
                    <option value="escola">Escola (Professor/AEE)</option>
                    <option value="terapeuta">Especialista (Fono/TO/Psico)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Classificação</label>
                  <select
                    value={relatoForm.sentimento}
                    onChange={(e) => setRelatoForm({ ...relatoForm, sentimento: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="positivo">Positivo / Evolução</option>
                    <option value="neutro">Neutro / Informativo</option>
                    <option value="atencao">Ponto de Atenção</option>
                    <option value="crise">Crise / Sobrecarga</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Nome do autor</label>
                <input
                  value={relatoForm.autor_nome}
                  onChange={(e) => setRelatoForm({ ...relatoForm, autor_nome: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Relato *</label>
                <textarea
                  required
                  rows={4}
                  value={relatoForm.descricao}
                  onChange={(e) => setRelatoForm({ ...relatoForm, descricao: e.target.value })}
                  placeholder="Descreva o que foi observado, o contexto e o que ajudou..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              <AnexoMidiaRelato
                alunoId={aluno.id}
                fotoUrl={relatoFotoUrl}
                audioUrl={relatoAudioUrl}
                onChangeFoto={setRelatoFotoUrl}
                onChangeAudio={setRelatoAudioUrl}
              />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalRelato(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1B4965] px-5 py-2 text-sm font-semibold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar Relato"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ATRIBUIR NOVA META (SEMANAL -> PLANO BIMESTRAL) */}
      {modalMeta && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#1B4965]">Atribuir Nova Meta Semanal → Bimestral</h2>
                <p className="text-xs text-slate-500">
                  Já preparada com os 4 tipos de meta e a régua de autonomia (0 a 4) do Motor Vértice.
                </p>
              </div>
              <button type="button" onClick={() => setModalMeta(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleCriarMeta} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Título da Meta (Habilidade) *</label>
                  <input
                    required
                    value={metaForm.habilidade}
                    onChange={(e) => setMetaForm({ ...metaForm, habilidade: e.target.value })}
                    placeholder="Ex.: Sustentar foco em tarefa dirigida por 5 min com apoio visual"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Tipo de Cálculo</label>
                  <select
                    value={metaForm.tipo_meta}
                    onChange={(e) => setMetaForm({ ...metaForm, tipo_meta: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="habito_autonomia">1. Hábito + Autonomia (30% freq + 70% aut.)</option>
                    <option value="taxa_sucesso">2. Taxa de Sucesso (Casa × Escola)</option>
                    <option value="escala_ajuda">3. Escala de Independência (0 a 4)</option>
                    <option value="marco_gas">4. Marco Qualitativo (Escala GAS -2 a +2)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Eixo do Radar Ligado</label>
                  <select
                    value={metaForm.eixo_radar}
                    onChange={(e) => setMetaForm({ ...metaForm, eixo_radar: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="atencao_sustentada">Atenção Sustentada e Foco</option>
                    <option value="flexibilidade_transicao">Flexibilidade e Transição de Rotina</option>
                    <option value="comunicacao">Comunicação</option>
                    <option value="regulacao_emocional_sensorial">Regulação Emocional e Sensorial</option>
                    <option value="autonomia_autocuidado">Autonomia e Autocuidado</option>
                    <option value="linguagem_leitura_escrita">Linguagem, Leitura e Escrita</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Atividade principal associada</label>
                  <input
                    value={metaForm.atividade_nome}
                    onChange={(e) => setMetaForm({ ...metaForm, atividade_nome: e.target.value })}
                    placeholder="Ex.: Jogo da Memória / Trocar da brincadeira para a tarefa com cronômetro"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Casa (x/sem)</label>
                  <input
                    type="number"
                    min={0}
                    max={14}
                    value={metaForm.meta_semanal_familia}
                    onChange={(e) => setMetaForm({ ...metaForm, meta_semanal_familia: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Escola (x/sem)</label>
                  <input
                    type="number"
                    min={0}
                    max={14}
                    value={metaForm.meta_semanal_escola}
                    onChange={(e) => setMetaForm({ ...metaForm, meta_semanal_escola: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Aluno (x/sem)</label>
                  <input
                    type="number"
                    min={0}
                    max={14}
                    value={metaForm.meta_semanal_aluno}
                    onChange={(e) => setMetaForm({ ...metaForm, meta_semanal_aluno: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Min / sessão</label>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={metaForm.duracao_sessao_min}
                    onChange={(e) => setMetaForm({ ...metaForm, duracao_sessao_min: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Linha de Base Autonomia (0–4)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={4}
                    value={metaForm.autonomia_base}
                    onChange={(e) => setMetaForm({ ...metaForm, autonomia_base: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Alvo Bimestral Autonomia (0–4)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={4}
                    value={metaForm.autonomia_alvo}
                    onChange={(e) => setMetaForm({ ...metaForm, autonomia_alvo: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMeta(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1B4965] px-5 py-2 text-sm font-semibold text-white"
                >
                  {salvando ? "Criando..." : "Salvar Meta no Plano"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: ATRIBUIR JOGO CALIBRADO (DOS 24 DO CATÁLOGO) */}
      {modalJogo && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-[#1B4965]">Atribuir Jogo Calibrado</h2>
              <button type="button" onClick={() => setModalJogo(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleAtribuirJogo} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-600">
                  Mecânica do Catálogo (24 jogos)
                </label>
                <select
                  value={jogoForm.jogo_biblioteca_id}
                  onChange={(e) => {
                    const sel = catalogoJogos.find((j) => j.id === e.target.value);
                    setJogoForm({
                      ...jogoForm,
                      jogo_biblioteca_id: e.target.value,
                      titulo_personalizado: sel ? `${sel.titulo} (${jogoForm.tema})` : jogoForm.titulo_personalizado,
                      duracao_minutos: sel?.duracao_minutos || 5,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {catalogoJogos.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.codigo_catalogo ? `#${j.codigo_catalogo} ` : ""}
                      {j.titulo} — {j.categoria}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Nome exibido ao aluno</label>
                  <input
                    required
                    value={jogoForm.titulo_personalizado}
                    onChange={(e) => setJogoForm({ ...jogoForm, titulo_personalizado: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Sessões / semana</label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={jogoForm.sessoes_semanais_meta}
                    onChange={(e) => setJogoForm({ ...jogoForm, sessoes_semanais_meta: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Minutos / sessão</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={jogoForm.duracao_minutos}
                    onChange={(e) => setJogoForm({ ...jogoForm, duracao_minutos: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Tema de interesse (Hiperfoco)</label>
                  <input
                    value={jogoForm.tema}
                    onChange={(e) => setJogoForm({ ...jogoForm, tema: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={jogoForm.som} onChange={(e) => setJogoForm({ ...jogoForm, som: e.target.checked })} />
                  Efeitos sonoros
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={jogoForm.timer} onChange={(e) => setJogoForm({ ...jogoForm, timer: e.target.checked })} />
                  Cronômetro regressivo
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={jogoForm.audio_tts} onChange={(e) => setJogoForm({ ...jogoForm, audio_tts: e.target.checked })} />
                  Leitura em voz alta (TTS)
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={jogoForm.convite_proativo_ia} onChange={(e) => setJogoForm({ ...jogoForm, convite_proativo_ia: e.target.checked })} />
                  Convite proativo do Agente IA
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalJogo(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white"
                >
                  {salvando ? "Atribuindo..." : "Atribuir Jogo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: VER RELATÓRIO DE ESPECIALISTA */}
      {modalRelatorioEsp && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <p className="text-xs font-bold uppercase text-[#2A6F97]">
                  {modalRelatorioEsp.especialidade}
                </p>
                <h3 className="text-base font-bold text-slate-900">{modalRelatorioEsp.titulo}</h3>
              </div>
              <button type="button" onClick={() => setModalRelatorioEsp(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Profissional: <strong>{modalRelatorioEsp.especialista_nome}</strong> • Data:{" "}
              {new Date(modalRelatorioEsp.data_relatorio + "T12:00:00").toLocaleDateString("pt-BR")}
            </p>
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              <p className="mb-1 text-xs font-bold text-slate-500">Resumo Clínico:</p>
              {modalRelatorioEsp.resumo_clinico}
            </div>
            {modalRelatorioEsp.orientacoes_sessao && (
              <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
                <p className="mb-1 text-xs font-bold text-emerald-700">Orientações da Sessão:</p>
                {modalRelatorioEsp.orientacoes_sessao}
              </div>
            )}
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setModalRelatorioEsp(null)}
                className="rounded-xl bg-[#1B4965] px-4 py-2 text-xs font-semibold text-white"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: RESOLVER DIVERGÊNCIA */}
      {divParaResolver && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#D04545]">
                  Encerramento Clínico • {divParaResolver.tipo_divergencia}
                </p>
                <h3 className="text-base font-bold text-[#1F3F7A]">
                  Resolver Divergência
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDivParaResolver(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleResolverDivergencia} className="space-y-4 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 text-[#363636] space-y-1">
                <p>{divParaResolver.resumo_lado_a}</p>
                <p>{divParaResolver.resumo_lado_b}</p>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">
                  Ação principal realizada (opcional para relatórios e IA)
                </label>
                <select
                  value={categoriaResolucao}
                  onChange={(e) => setCategoriaResolucao(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#363636] outline-none focus:border-[#1F3F7A]"
                >
                  <option>Alinhamento com Família e Escola</option>
                  <option>Ajuste de Rotina ou Adaptação Sensorial</option>
                  <option>Recalibração de Metas / Plano PEI</option>
                  <option>Encaminhamento para Especialista</option>
                  <option>Outro encaminhamento</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">
                  Como foi resolvida / acordo registrado *
                </label>
                <textarea
                  required
                  rows={3}
                  value={notaResolucao}
                  onChange={(e) => setNotaResolucao(e.target.value)}
                  placeholder="Ex.: Realizada reunião com pais e professora; combinado descanso de 30 min pós-escola e cronômetro visual."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#1F3F7A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDivParaResolver(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#284C3D] px-5 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {salvando ? "Salvando..." : "Confirmar Resolução"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 7: VINCULAR PROFISSIONAL PARCEIRO */}
      {modalVincularProf && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1F3F7A]">
                  Vincular Profissional — {aluno.nome_preferido || aluno.nome}
                </h3>
                <p className="text-xs text-slate-500">
                  Escolha um especialista cadastrado ou gerencie todos na aba Profissionais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalVincularProf(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {todosProfissionais.length === 0 ? (
              <div className="space-y-3 text-center text-xs text-slate-600">
                <p>Nenhum profissional parceiro cadastrado ainda.</p>
                <Link
                  href="/profissional/profissionais"
                  className="inline-block rounded-xl bg-[#1F3F7A] px-4 py-2 font-bold text-white"
                >
                  Ir para Tela de Profissionais
                </Link>
              </div>
            ) : (
              <form onSubmit={handleVincularProfNoPerfil} className="space-y-3.5 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-slate-600">Profissional *</label>
                  <select
                    value={profSelId}
                    onChange={(e) => setProfSelId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {todosProfissionais.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} — {p.especialidade}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-600">Frequência</label>
                  <select
                    value={profFreq}
                    onChange={(e) => setProfFreq(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option>1x/semana</option>
                    <option>2x/semana</option>
                    <option>Quinzenal</option>
                    <option>Mensal</option>
                    <option>Semestral</option>
                    <option>Avaliação / Sob demanda</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-600">Foco da atuação</label>
                  <input
                    value={profFoco}
                    onChange={(e) => setProfFoco(e.target.value)}
                    placeholder="Ex.: CAA, TCC, acompanhamento neuropediátrico..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Link
                    href="/profissional/profissionais"
                    className="text-xs font-semibold text-[#3C5F6E] hover:underline"
                  >
                    + Cadastrar novo parceiro
                  </Link>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setModalVincularProf(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={salvando}
                      className="rounded-xl bg-[#284C3D] px-4 py-2 text-sm font-bold text-white"
                    >
                      {salvando ? "Salvando..." : "Vincular"}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <RelatorioSubsidiosEscolaModal
        aberto={modalSubsidioAberto}
        onClose={() => setModalSubsidioAberto(false)}
        aluno={aluno}
        perfilAtual={perfilAtual}
      />
    
      <div className="mt-6 w-full pb-4">
        <TerapeutaTrilhaCard
          alunoId={aluno?.id || ""}
          alunoNome={aluno?.nome || "Crianca"}
          trilhaInicial={trilhaDesbloqueio}
        />
      </div>

      {aluno?.id && (
        <MetasFamiliaClinicaCard alunoId={aluno.id} alunoNome={aluno.nome} />
      )}
    </div>
  );
}
