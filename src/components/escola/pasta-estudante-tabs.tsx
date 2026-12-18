"use client";

import { useState, useRef } from "react";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  FileSearch,
  Layers,
  ClipboardCheck,
  BookOpen,
  Stethoscope,
  CheckCircle2,
  Printer,
  Sparkles,
  Send,
  ShieldCheck,
  ExternalLink,
  Loader2,
  Lock,
  Camera,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeMarkdown } from "@/components/vertice-markdown";
import { VerticeLogo } from "@/components/vertice-logo";
import { nomePapelLegivel } from "@/lib/vertice-auth-helpers";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PastaEstudanteProps {
  userId: string;
  perfil: any;
  aluno: any;
  estudoInicial: any;
  paeeInicial: any;
  peiInicial: any;
  programasIniciais: any[];
  matrizInicial: any;
  metasIniciais: any[];
  bnccIniciais: any[];
  pareceresClinicos: any[];
  laudosAutorizados: any[];
  registrosIniciais: any[];
}

type AbaPasta = "resumo" | "estudo" | "paee" | "pei" | "bncc" | "rede";

const LINHAS_MATRIZ_JANNEY = [
  { id: "adaptar_aulas", label: "Planejar e adaptar aulas / avaliações (DUA)" },
  { id: "estudo_paee", label: "Conduzir Estudo de Caso e PAEE (Sala de Recursos)" },
  { id: "programas_pre", label: "Aplicar programas pré-acadêmicos e rotinas de apoio" },
  { id: "monitorar_metas", label: "Monitorar metas contínuas do PEI" },
  { id: "comunicacao_familia", label: "Devolutiva periódica com a Família" },
];

const COLUNAS_MATRIZ = [
  { key: "regente", label: "Professor(a)" },
  { key: "aee", label: "Prof. AEE" },
  { key: "apoio", label: "Apoio Escolar" },
  { key: "coord", label: "Coordenação" },
  { key: "familia", label: "Família" },
];

const MATRIZ_DEFAULT: Record<string, Record<string, string>> = {
  adaptar_aulas: { regente: "P", aee: "I", apoio: "I", coord: "I", familia: "" },
  estudo_paee: { regente: "I", aee: "P", apoio: "I", coord: "I", familia: "I" },
  programas_pre: { regente: "I", aee: "P", apoio: "P", coord: "", familia: "I" },
  monitorar_metas: { regente: "P", aee: "P", apoio: "I", coord: "P", familia: "I" },
  comunicacao_familia: { regente: "I", aee: "P", apoio: "", coord: "P", familia: "P" },
};

export function PastaEstudanteTabs({
  userId,
  perfil,
  aluno,
  estudoInicial,
  paeeInicial,
  peiInicial,
  programasIniciais,
  matrizInicial,
  metasIniciais,
  bnccIniciais,
  pareceresClinicos,
  laudosAutorizados,
  registrosIniciais,
}: PastaEstudanteProps) {
  const router = useRouter();
  const userTipo = perfil?.tipo || "professor";
  const isMaster = userTipo === "master" || userTipo === "adm";
  const isCoord = isMaster || userTipo === "diretor_escola" || userTipo === "coordenador_escola";
  const isAee = isMaster || userTipo === "professor_aee";
  const isRegente = isMaster || userTipo === "professor";
  const isApoioEscolar = !isMaster && userTipo === "apoio_escolar";

  const podeEditarEstudo = !isApoioEscolar;
  const podeEditarPaee = isCoord || isAee;
  const podeEditarPei = isCoord || isAee || isRegente;

  const [aba, setAba] = useState<AbaPasta>("resumo");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const [fotoAlunoUrl, setFotoAlunoUrl] = useState<string | null>(aluno?.foto_url || null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  function textoLista(val: any): string {
    if (Array.isArray(val)) return val.filter(Boolean).join(" • ");
    return String(val || "");
  }

  async function handleUploadFotoAluno(file: File | null) {
    if (!file) return;
    setEnviandoFoto(true);
    try {
      const { secureUrl, error: upErr } = await uploadVerticeDocumento("institucional", aluno.id, file);
      if (upErr || !secureUrl) {
        alert("Erro ao enviar foto: " + (upErr || "tente novamente."));
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("alunos")
        .update({ foto_url: secureUrl })
        .eq("id", aluno.id);
      if (error) {
        alert("Erro ao salvar foto no cadastro: " + error.message);
        return;
      }
      setFotoAlunoUrl(secureUrl);
      notify("Foto do estudante atualizada!");
      router.refresh();
    } finally {
      setEnviandoFoto(false);
    }
  }

  const [matriz, setMatriz] = useState<Record<string, Record<string, string>>>(
    matrizInicial || MATRIZ_DEFAULT
  );

  const [estudoForm, setEstudoForm] = useState({
    historico_escolar: estudoInicial?.historico_escolar || "",
    voz_aluno_perfil: estudoInicial?.voz_aluno_perfil || "",
    avaliacao_escola_barreiras: estudoInicial?.avaliacao_escola_barreiras || (Array.isArray(aluno?.barreiras_conhecidas) ? aluno.barreiras_conhecidas.join(" • ") : aluno?.barreiras_conhecidas || ""),
    avaliacao_academica_regente: estudoInicial?.avaliacao_academica_regente || "",
    avaliacao_pre_academica_aee: estudoInicial?.avaliacao_pre_academica_aee || "",
    voz_familia_contexto: estudoInicial?.voz_familia_contexto || "",
    potencialidades_ganchos: estudoInicial?.potencialidades_ganchos || (Array.isArray(aluno?.forcas_hiperfocos) ? aluno.forcas_hiperfocos.join(" • ") : aluno?.forcas_hiperfocos || ""),
    status: estudoInicial?.status || "em_elaboracao",
  });

  const [paeeForm, setPaeeForm] = useState({
    frequencia_srm: paeeInicial?.frequencia_srm || "2x por semana no contraturno (50 min)",
    objetivos_aee: paeeInicial?.objetivos_aee || "",
    recursos_acessibilidade_ta: paeeInicial?.recursos_acessibilidade_ta || "",
    necessita_apoio_escolar: Boolean(paeeInicial?.necessita_apoio_escolar),
    justificativa_apoio_escolar: paeeInicial?.justificativa_apoio_escolar || "",
    articulacao_sala_e_rede: paeeInicial?.articulacao_sala_e_rede || "",
    status: paeeInicial?.status || "ativo",
  });

  const [historicoCiclos, setHistoricoCiclos] = useState<any[]>(
    Array.isArray(peiInicial?.historico_ciclos) ? peiInicial.historico_ciclos : []
  );
  const [cicloRevisao, setCicloRevisao] = useState<string>(peiInicial?.ciclo_atual || "1º Bimestre");
  const [obsRevisaoCiclo, setObsRevisaoCiclo] = useState("");
  const [peiForm, setPeiForm] = useState({
    ano_letivo: peiInicial?.ano_letivo || new Date().getFullYear(),
    ciclo_atual: peiInicial?.ciclo_atual || "1º Bimestre",
    periodicidade: peiInicial?.periodicidade || "bimestral",
    data_inicio: peiInicial?.data_inicio || new Date().toISOString().slice(0, 10),
    data_proxima_revisao:
      peiInicial?.data_proxima_revisao ||
      new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
    objetivos_curto_prazo: peiInicial?.objetivos_curto_prazo || "",
    objetivos_medio_prazo: peiInicial?.objetivos_medio_prazo || "",
    objetivos_longo_prazo: peiInicial?.objetivos_longo_prazo || "",
    diretrizes_adaptacao_curricular: peiInicial?.diretrizes_adaptacao_curricular || "",
    recursos_necessarios: peiInicial?.recursos_necessarios || "",
  });

  const [novaMetaHab, setNovaMetaHab] = useState("");
  const [novaMetaAtiv, setNovaMetaAtiv] = useState("");
  const [novaMetaAmb, setNovaMetaAmb] = useState("Escola (Sala / AEE)");

  const [novoProgTitulo, setNovoProgTitulo] = useState("");
  const [novoProgHab, setNovoProgHab] = useState("");
  const [novoProgPassos, setNovoProgPassos] = useState("");

  const [bnccForm, setBnccForm] = useState({
    materia: "Língua Portuguesa",
    titulo: "",
    objetivo_pedagogico: "",
    conteudo_original: "",
  });
  const [iaSugestaoBncc, setIaSugestaoBncc] = useState("");
  const [gerandoIaBncc, setGerandoIaBncc] = useState(false);

  const [novoRegistroTexto, setNovoRegistroTexto] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  }

  function alternarCelulaMatriz(linhaId: string, colKey: string) {
    if (!podeEditarEstudo) return;
    const atual = matriz[linhaId]?.[colKey] || "";
    const prox = atual === "" ? "P" : atual === "P" ? "I" : "";
    setMatriz((prev) => ({
      ...prev,
      [linhaId]: {
        ...(prev[linhaId] || {}),
        [colKey]: prox,
      },
    }));
  }

  async function salvarMatriz() {
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("matriz_papeis_equipe").upsert(
        {
          aluno_id: aluno.id,
          dados_json: matriz,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: "aluno_id" }
      );
      if (error) alert(error.message);
      else notify("Matriz de papéis (P/I) salva no Resumo Rápido!");
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEstudoCaso(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditarEstudo) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("estudos_caso_aluno").upsert(
        {
          aluno_id: aluno.id,
          escola_id: aluno.escola_id || perfil?.escola_id || null,
          ...estudoForm,
          atualizado_por: userId,
          atualizado_por_nome: perfil?.nome_completo || "Equipe Escolar",
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: "aluno_id" }
      );
      if (error) {
        alert("Erro ao salvar Estudo de Caso: " + error.message);
      } else {
        notify("Estudo de Caso (4 Olhares) atualizado!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function salvarPaee(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditarPaee) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("paee_planos").upsert(
        {
          aluno_id: aluno.id,
          estudo_caso_id: estudoInicial?.id || null,
          professor_aee_id: userId,
          professor_aee_nome: perfil?.nome_completo || "Professor(a) AEE",
          ...paeeForm,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: "aluno_id" }
      );
      if (error) {
        alert("Erro ao salvar PAEE: " + error.message);
      } else {
        notify("PAEE (Plano de Atendimento Educacional Especializado) salvo!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function salvarPeiColetivo(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditarPei) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const payload: Record<string, any> = {
        aluno_id: aluno.id,
        titulo: `PEI ${peiForm.periodicidade.toUpperCase()} — ${aluno.nome}`,
        status: "ativo",
        ...peiForm,
      };
      if (peiInicial?.id) {
        const { error } = await supabase
          .from("planos_aprendizado")
          .update(payload)
          .eq("id", peiInicial.id);
        if (error) {
          alert("Erro ao atualizar PEI: " + error.message);
          return;
        }
      } else {
        const { error } = await supabase.from("planos_aprendizado").insert(payload);
        if (error) {
          alert("Erro ao criar PEI: " + error.message);
          return;
        }
      }
      notify("PEI salvo e atualizado continuamente!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function registrarRevisaoCiclo(acao: "mantido" | "alterado") {
    if (!peiInicial?.id) {
      alert("Salve o PEI primeiro antes de registrar a revisão de ciclo.");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_registrar_revisao_ciclo_pei", {
        p_plano_id: peiInicial.id,
        p_ciclo: cicloRevisao,
        p_acao: acao,
        p_observacao: obsRevisaoCiclo.trim(),
      });
      if (error || !data?.ok) {
        alert(error?.message || data?.error || "Não foi possível registrar a revisão do ciclo.");
        return;
      }
      if (Array.isArray(data.historico_ciclos)) {
        setHistoricoCiclos(data.historico_ciclos);
      }
      setObsRevisaoCiclo("");
      notify(
        acao === "mantido"
          ? `PEI mantido oficialmente no ${cicloRevisao} (log imutável gravado)!`
          : `Revisão com alterações registrada no ${cicloRevisao}!`
      );
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function validarAssinaturaPei(campo: "regente" | "aee" | "coordenacao") {
    if (!peiInicial?.id) {
      alert("Salve o conteúdo do PEI primeiro antes de registrar a assinatura/validação.");
      return;
    }
    const agora = new Date().toISOString();
    const nome = perfil?.nome_completo || nomePapelLegivel(userTipo);
    const patch: Record<string, any> = {};
    if (campo === "regente") {
      patch.validado_regente_em = agora;
      patch.validado_regente_nome = nome;
    } else if (campo === "aee") {
      patch.validado_aee_em = agora;
      patch.validado_aee_nome = nome;
    } else {
      patch.validado_coordenacao_em = agora;
      patch.validado_coordenacao_nome = nome;
    }
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase.from("planos_aprendizado").update(patch).eq("id", peiInicial.id);
    if (!error) {
      notify("Validação pedagógica registrada no PEI!");
      router.refresh();
    }
  }

  async function adicionarMetaMensuravel(e: React.FormEvent) {
    e.preventDefault();
    if (!novaMetaHab.trim() || !novaMetaAtiv.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("metas_plano").insert({
        aluno_id: aluno.id,
        plano_id: peiInicial?.id || null,
        habilidade: novaMetaHab.trim(),
        atividade_nome: novaMetaAtiv.trim(),
        ambiente: novaMetaAmb,
        progresso_percentual: 0,
        ativa: true,
      });
      if (error) alert(error.message);
      else {
        setNovaMetaHab("");
        setNovaMetaAtiv("");
        notify("Meta mensurável adicionada ao PEI!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarProgramaPreAcademico(e: React.FormEvent) {
    e.preventDefault();
    if (!novoProgTitulo.trim() || !novoProgPassos.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("programas_ensino_pei").insert({
        aluno_id: aluno.id,
        titulo: novoProgTitulo.trim(),
        habilidade_alvo: novoProgHab.trim() || novoProgTitulo.trim(),
        passo_a_passo: novoProgPassos.trim(),
        responsavel_aplicacao: "apoio_escolar",
        status: "ativo",
        criado_por: userId,
        criado_por_nome: perfil?.nome_completo || "Professor(a) AEE",
      });
      if (error) alert(error.message);
      else {
        setNovoProgTitulo("");
        setNovoProgHab("");
        setNovoProgPassos("");
        notify("Programa pré-acadêmico criado para o Profissional de Apoio Escolar!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function gerarAdaptacaoIaBncc() {
    if (!bnccForm.titulo.trim() && !bnccForm.conteudo_original.trim()) {
      alert("Informe o título ou enunciado da atividade/prova para a IA adaptar.");
      return;
    }
    setGerandoIaBncc(true);
    try {
      const prompt = [
        `Como especialista em Educação Inclusiva, DUA e PEI (Parecer CNE/CP nº 50 e Cathy Vatterott — tarefas curtas, formativas, sem sobrecarga), adapte a atividade abaixo para o estudante ${aluno.nome} (${aluno.ano_escolar || "Ensino Regular"}).`,
        `Diretrizes do PEI deste estudante: ${peiForm.diretrizes_adaptacao_curricular || "Apoio visual, comandos curtos em etapas A, B, C e tempo estendido"}.`,
        `Disciplina: ${bnccForm.materia}`,
        `Título: ${bnccForm.titulo}`,
        `Objetivo pedagógico: ${bnccForm.objetivo_pedagogico}`,
        `Atividade / Enunciado original: ${bnccForm.conteudo_original}`,
        `Entregue: 1. Enunciado adaptado (Camadas 1 e 2 DUA); 2. Apoio visual/organizador sugerido; 3. Critério formativo de avaliação.`,
      ].join("\n");

      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alunoId: aluno.id,
          papel: "professor",
          message: prompt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.reply) {
        setIaSugestaoBncc(data.reply);
      } else {
        alert(data?.error || "Não foi possível gerar adaptação agora.");
      }
    } finally {
      setGerandoIaBncc(false);
    }
  }

  async function salvarAtividadeParaCoordenacao(e: React.FormEvent) {
    e.preventDefault();
    if (!bnccForm.titulo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("atividades_bncc").insert({
        aluno_id: aluno.id,
        materia: bnccForm.materia,
        escopo: "individual",
        titulo: bnccForm.titulo.trim(),
        objetivo_pedagogico: bnccForm.objetivo_pedagogico.trim() || "Participação e acesso curricular (DUA)",
        notas_adaptacao_ia: iaSugestaoBncc || bnccForm.conteudo_original.trim() || null,
        status_auditoria: isCoord ? "aprovado" : "pendente",
        validado_coordenacao_em: isCoord ? new Date().toISOString() : null,
        validado_coordenacao_por: isCoord ? userId : null,
      });
      if (error) alert(error.message);
      else {
        setBnccForm({ materia: "Língua Portuguesa", titulo: "", objetivo_pedagogico: "", conteudo_original: "" });
        setIaSugestaoBncc("");
        notify(
          isCoord
            ? "Atividade adaptada salva e aprovada para aplicação!"
            : "Atividade adaptada enviada para validação prévia da Coordenação Pedagógica!"
        );
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function aprovarAtividadeCoordenacao(ativId: string) {
    if (!isCoord) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("atividades_bncc")
      .update({
        status_auditoria: "aprovado",
        validado_coordenacao_em: new Date().toISOString(),
        validado_coordenacao_por: userId,
      })
      .eq("id", ativId);
    if (!error) {
      notify("Atividade aprovada pela Coordenação Pedagógica!");
      router.refresh();
    }
  }

  async function registrarAtaOuObservacao(e: React.FormEvent) {
    e.preventDefault();
    if (!novoRegistroTexto.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("registros_evolucao").insert({
        aluno_id: aluno.id,
        autor_nome: `${perfil?.nome_completo || "Equipe"} (${nomePapelLegivel(userTipo)})`,
        origem: "escola",
        descricao: novoRegistroTexto.trim(),
        sentimento: "positivo",
      });
      if (error) alert(error.message);
      else {
        setNovoRegistroTexto("");
        notify("Registro pedagógico / ata salvo na linha do tempo!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  const tabs: Array<{ id: AbaPasta; label: string; icon: typeof Bookmark }> = [
    { id: "resumo", label: "1. Resumo Rápido (1 pág.)", icon: Bookmark },
    { id: "estudo", label: "2. Estudo de Caso", icon: FileSearch },
    { id: "paee", label: "3. PAEE (AEE)", icon: Layers },
    { id: "pei", label: "4. PEI (Coletivo)", icon: ClipboardCheck },
    { id: "bncc", label: "5. Atividades & Provas", icon: BookOpen },
    { id: "rede", label: "6. Rede Clínica & Atas", icon: Stethoscope },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      {toast && (
        <div className="print:hidden fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho da Pasta do Estudante */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href="/escola/estudantes"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#1B3A36] hover:bg-emerald-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Estudantes
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#1B3A36]">{aluno.nome}</h2>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                {aluno.ano_escolar || "Ensino Regular"}
              </span>
              {aluno.possui_laudo === false && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                  Sem laudo prévio • NT MEC 04/2014
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {aluno.condicao_hipotese || "Em acompanhamento pedagógico"} • Família:{" "}
              <strong>
                {aluno.responsavel_1 || "Responsável"}
                {aluno.responsavel_1_parentesco ? ` (${aluno.responsavel_1_parentesco})` : ""}
              </strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
        >
          <Printer className="h-3.5 w-3.5 text-emerald-300" />
          Imprimir Documento
        </button>
      </div>

      {/* NAVEGAÇÃO EM ABAS ESTILO NAVEGADOR (PASTA DO ESTUDANTE) */}
      <div className="print:hidden flex flex-wrap gap-1.5 border-b border-slate-300 pb-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = aba === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setAba(t.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 text-xs font-extrabold transition ${
                active
                  ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                  : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? "text-[#2D6A4F]" : "text-slate-500"}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          ABA 1: RESUMO RÁPIDO (PROGRAM-AT-A-GLANCE — JANNEY & SNELL)
         ==================================================================== */}
      {aba === "resumo" && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1B3A36] pb-4">
            <div className="flex items-center gap-3">
              <VerticeLogo variant="plain" size="sm" />
              <div>
                <h3 className="text-base font-extrabold text-[#1B3A36]">
                  Cartão Rápido do Estudante (Program-at-a-Glance)
                </h3>
                <p className="text-xs text-slate-500">
                  Guia prático de consulta imediata para sala comum, AEE e Apoio Escolar • {aluno.nome} ({aluno.ano_escolar})
                </p>
              </div>
            </div>
            <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-[#1B3A36]">
              Periodicidade PEI: {String(peiForm.periodicidade || "bimestral").toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-4">
              <p className="font-extrabold uppercase text-[10.5px] text-emerald-800">
                Potencialidades, Interesses &amp; Ganchos de Engajamento
              </p>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-800">
                {textoLista(estudoForm.potencialidades_ganchos) ||
                  textoLista(aluno.forcas_hiperfocos) ||
                  "Preencha na aba Estudo de Caso os interesses e habilidades que engajam o estudante."}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/55 p-4">
              <p className="font-extrabold uppercase text-[10.5px] text-amber-900">
                Barreiras Identificadas &amp; Gatilhos Sensoriais
              </p>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-800">
                {textoLista(estudoForm.avaliacao_escola_barreiras) ||
                  textoLista(aluno.barreiras_conhecidas) ||
                  "Nenhuma barreira crítica registrada ainda."}
              </p>
            </div>

            <div className="rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/45 p-4">
              <p className="font-extrabold uppercase text-[10.5px] text-[#1F3F7A]">
                Diretrizes de Adaptação em Sala (O que funciona)
              </p>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-800">
                {peiForm.diretrizes_adaptacao_curricular ||
                  "Apoio visual, comandos curtos em etapas e previsibilidade de rotina."}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-extrabold uppercase text-[10.5px] text-slate-600">
                Recursos de Acessibilidade &amp; Apoio Escolar (PAEE)
              </p>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-800">
                {paeeForm.recursos_acessibilidade_ta ||
                  peiForm.recursos_necessarios ||
                  "Nenhum recurso específico cadastrado no PAEE ainda."}
              </p>
              {paeeForm.necessita_apoio_escolar && (
                <p className="mt-2 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-900">
                  ✓ Conta com Profissional de Apoio Escolar (definido pedagogicamente no PAEE)
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-[#1B3A36]">
                  Matriz de Papéis e Responsabilidades da Equipe
                </h4>
                <p className="text-[11px] text-slate-500">
                  Clique nas células para alternar: <strong>P</strong> = Responsabilidade Primária •{" "}
                  <strong>I</strong> = Contribui / Implementa em conjunto.
                </p>
              </div>
              {podeEditarEstudo && (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={salvarMatriz}
                  className="print:hidden cursor-pointer rounded-xl bg-[#1B3A36] px-4 py-1.5 text-xs font-extrabold text-white"
                >
                  Salvar Matriz
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Responsabilidade Pedagógica</th>
                    {COLUNAS_MATRIZ.map((col) => (
                      <th key={col.key} className="px-3 py-2.5 text-center">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {LINHAS_MATRIZ_JANNEY.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3.5 py-2.5 font-semibold text-slate-800">{row.label}</td>
                      {COLUNAS_MATRIZ.map((col) => {
                        const val = matriz[row.id]?.[col.key] || "";
                        return (
                          <td key={col.key} className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => alternarCelulaMatriz(row.id, col.key)}
                              className={`h-7 w-9 cursor-pointer rounded-lg text-xs font-extrabold transition ${
                                val === "P"
                                  ? "bg-[#1B3A36] text-white"
                                  : val === "I"
                                  ? "bg-emerald-100 text-emerald-900"
                                  : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                              }`}
                            >
                              {val || "—"}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          ABA 2: ESTUDO DE CASO (4 OLHARES — PARECER CNE/CP Nº 50)
         ==================================================================== */}
      {aba === "estudo" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form
            onSubmit={salvarEstudoCaso}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xs lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1B3A36]">
                  Estudo de Caso Pedagógico (4 Olhares)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Base obrigatória para elaborar o PAEE e o PEI (Decreto nº 12.773/2025). Não condicionado a laudo médico.
                </p>
              </div>
              <select
                disabled={!podeEditarEstudo}
                value={estudoForm.status}
                onChange={(e) => setEstudoForm({ ...estudoForm, status: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-[#1B3A36]"
              >
                <option value="em_elaboracao">Em elaboração</option>
                <option value="em_revisao">Em revisão coletiva</option>
                <option value="concluido">Concluído / Base Ativa</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                A. Identificação &amp; Histórico Escolar
              </label>
              <textarea
                rows={2}
                disabled={!podeEditarEstudo}
                value={estudoForm.historico_escolar}
                onChange={(e) => setEstudoForm({ ...estudoForm, historico_escolar: e.target.value })}
                placeholder="Trajetória escolar, vínculos com colegas, estratégias que já funcionaram..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                B. Voz &amp; Perfil de Aprendizagem do Estudante (Como aprende, tempo e interesses)
              </label>
              <textarea
                rows={3}
                disabled={!podeEditarEstudo}
                value={estudoForm.voz_aluno_perfil}
                onChange={(e) => setEstudoForm({ ...estudoForm, voz_aluno_perfil: e.target.value })}
                placeholder="Canal preferencial (visual, concreto, auditivo), tempo de resposta, comunicação e interesses..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                C.1 Barreiras Identificadas no Ambiente Escolar (Modelo Social — LBI)
              </label>
              <textarea
                rows={2}
                disabled={!podeEditarEstudo}
                value={estudoForm.avaliacao_escola_barreiras}
                onChange={(e) =>
                  setEstudoForm({ ...estudoForm, avaliacao_escola_barreiras: e.target.value })
                }
                placeholder="Barreiras arquitetônicas, comunicacionais, metodológicas, sensoriais ou atitudinais..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                  C.2 Avaliação Acadêmica (Professor(a))
                </label>
                <textarea
                  rows={3}
                  disabled={!podeEditarEstudo}
                  value={estudoForm.avaliacao_academica_regente}
                  onChange={(e) =>
                    setEstudoForm({ ...estudoForm, avaliacao_academica_regente: e.target.value })
                  }
                  placeholder="Desempenho nas áreas curriculares (leitura, escrita, matemática, ciências)..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-extrabold text-emerald-800">
                  C.3 Avaliação Pré-Acadêmica &amp; Funcional (Professor AEE)
                </label>
                <textarea
                  rows={3}
                  disabled={!podeEditarEstudo}
                  value={estudoForm.avaliacao_pre_academica_aee}
                  onChange={(e) =>
                    setEstudoForm({ ...estudoForm, avaliacao_pre_academica_aee: e.target.value })
                  }
                  placeholder="Autonomia em rotina, atenção compartilhada, comunicação funcional e regulação..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                D. Voz &amp; Contexto da Família (Expectativas e prioridades)
              </label>
              <textarea
                rows={2}
                disabled={!podeEditarEstudo}
                value={estudoForm.voz_familia_contexto}
                onChange={(e) => setEstudoForm({ ...estudoForm, voz_familia_contexto: e.target.value })}
                placeholder="Prioridades apontadas pela família, rotina em casa e apoios externos..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-emerald-800">
                Potencialidades &amp; Ganchos Pedagógicos (O que o estudante faz bem!)
              </label>
              <textarea
                rows={2}
                disabled={!podeEditarEstudo}
                value={estudoForm.potencialidades_ganchos}
                onChange={(e) =>
                  setEstudoForm({ ...estudoForm, potencialidades_ganchos: e.target.value })
                }
                placeholder="Habilidades, talentos e temas de interesse que servem de ponte para o aprendizado..."
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 p-3"
              />
            </div>

            {podeEditarEstudo && (
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white hover:opacity-95"
                >
                  {salvando ? "Salvando..." : "Salvar Estudo de Caso"}
                </button>
              </div>
            )}
          </form>

          <aside className="space-y-4 text-xs">
            <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-2.5">
              <h4 className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
                <Stethoscope className="h-4 w-4 text-[#5A94D4]" />
                Subsídios da Equipe Clínica Externa ({pareceresClinicos.length})
              </h4>
              <p className="text-[11px] text-slate-500">
                Pareceres enviados por psicólogos, fonos, TOs e psicopedagogos para apoiar este Estudo de Caso:
              </p>
              {pareceresClinicos.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-400">
                  Nenhum parecer clínico externo recebido ainda.
                </p>
              ) : (
                <div className="space-y-2">
                  {pareceresClinicos.slice(0, 5).map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <p className="font-extrabold text-[#1F3F7A]">
                        {p.especialista_nome} ({p.especialidade || "Especialista"})
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                        {p.resumo_clinico || p.titulo}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs space-y-2">
              <h4 className="flex items-center gap-1.5 font-extrabold text-[#1B3A36]">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Laudos Liberados pela Família ({laudosAutorizados.length})
              </h4>
              {laudosAutorizados.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
                  Nenhum laudo compartilhado pela família (lembrete: o AEE e o PEI não dependem de laudo — NT MEC 04/2014).
                </p>
              ) : (
                laudosAutorizados.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-emerald-50/40 p-2.5">
                    <span className="truncate font-bold text-[#1B3A36]">{l.titulo}</span>
                    {l.url_arquivo && (
                      <a
                        href={l.url_arquivo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1B3A36] px-2.5 py-1 text-[10px] font-extrabold text-white"
                      >
                        Abrir <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))
              )}
            </section>
          </aside>
        </div>
      )}

      {/* ====================================================================
          ABA 3: PAEE — PLANO DE ATENDIMENTO EDUCACIONAL ESPECIALIZADO (AEE)
         ==================================================================== */}
      {aba === "paee" && (
        <form
          onSubmit={salvarPaee}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-extrabold text-[#1B3A36]">
                PAEE — Plano de Atendimento Educacional Especializado (Sala de Recursos / Contraturno)
              </h3>
              <p className="text-[11px] text-slate-500">
                Elaborado pelo(a) Professor(a) do AEE em articulação com a sala comum (Resolução CNE/CEB nº 4/2009 e Decreto nº 12.773/2025).
              </p>
            </div>
            {!podeEditarPaee && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
                <Lock className="h-3 w-3" /> Edição exclusiva do Professor AEE / Coordenação
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                Frequência e Organização na Sala de Recursos (SRM)
              </label>
              <input
                disabled={!podeEditarPaee}
                value={paeeForm.frequencia_srm}
                onChange={(e) => setPaeeForm({ ...paeeForm, frequencia_srm: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">Status do PAEE</label>
              <select
                disabled={!podeEditarPaee}
                value={paeeForm.status}
                onChange={(e) => setPaeeForm({ ...paeeForm, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
              >
                <option value="rascunho">Rascunho</option>
                <option value="ativo">Ativo em Execução</option>
                <option value="revisao">Em Revisão</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-extrabold text-[#1B3A36]">
              Objetivos do Atendimento Educacional Especializado (Eliminar Barreiras)
            </label>
            <textarea
              rows={3}
              disabled={!podeEditarPaee}
              value={paeeForm.objetivos_aee}
              onChange={(e) => setPaeeForm({ ...paeeForm, objetivos_aee: e.target.value })}
              placeholder="Habilidades de autonomia, comunicação, funções executivas e acessibilidade trabalhadas no AEE..."
              className="w-full rounded-xl border border-slate-200 p-3"
            />
          </div>

          <div>
            <label className="mb-1 block font-extrabold text-[#1B3A36]">
              Recursos de Acessibilidade &amp; Tecnologia Assistiva / CAA
            </label>
            <textarea
              rows={2}
              disabled={!podeEditarPaee}
              value={paeeForm.recursos_acessibilidade_ta}
              onChange={(e) =>
                setPaeeForm({ ...paeeForm, recursos_acessibilidade_ta: e.target.value })
              }
              placeholder="Prancha CAA, rotinas visuais, engrossador de lápis, leitor de tela, abafador sensorial..."
              className="w-full rounded-xl border border-slate-200 p-3"
            />
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="font-extrabold text-[#1B3A36]">
                Necessita de Profissional de Apoio Escolar / Mediador? (Avaliação Pedagógica — Parecer 50)
              </span>
              <input
                type="checkbox"
                disabled={!podeEditarPaee}
                checked={paeeForm.necessita_apoio_escolar}
                onChange={(e) =>
                  setPaeeForm({ ...paeeForm, necessita_apoio_escolar: e.target.checked })
                }
                className="h-4 w-4 accent-[#1B3A36]"
              />
            </label>
            <textarea
              rows={2}
              disabled={!podeEditarPaee}
              value={paeeForm.justificativa_apoio_escolar}
              onChange={(e) =>
                setPaeeForm({ ...paeeForm, justificativa_apoio_escolar: e.target.value })
              }
              placeholder="Descreva em quais momentos (alimentação, higiene, locomoção, comunicação ou transições) e o plano gradual de autonomia..."
              className="w-full rounded-xl border border-emerald-200 bg-white p-3"
            />
          </div>

          <div>
            <label className="mb-1 block font-extrabold text-[#1B3A36]">
              Articulação com Sala Comum, Família &amp; Rede Intersetorial
            </label>
            <textarea
              rows={2}
              disabled={!podeEditarPaee}
              value={paeeForm.articulacao_sala_e_rede}
              onChange={(e) =>
                setPaeeForm({ ...paeeForm, articulacao_sala_e_rede: e.target.value })
              }
              placeholder="Frequência de alinhamento com o professor(a) e equipe clínica externa..."
              className="w-full rounded-xl border border-slate-200 p-3"
            />
          </div>

          {podeEditarPaee && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={salvando}
                className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white hover:opacity-95"
              >
                {salvando ? "Salvando PAEE..." : "Salvar PAEE"}
              </button>
            </div>
          )}
        </form>
      )}

      {/* ====================================================================
          ABA 4: PEI — PLANO EDUCACIONAL INDIVIDUALIZADO (CONSTRUÇÃO COLETIVA)
         ==================================================================== */}
      {aba === "pei" && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={salvarPeiColetivo}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1B3A36]">
                  PEI — Plano Educacional Individualizado (Contexto Escolar Completo)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Ano Letivo <strong>{peiForm.ano_letivo}</strong> • Prontuário anual imutável (não pode ser excluído) • Acompanhamento por evolução, sem nota.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="font-bold text-slate-600">Ciclo:</label>
                <select
                  disabled={!podeEditarPei}
                  value={peiForm.periodicidade}
                  onChange={(e) => setPeiForm({ ...peiForm, periodicidade: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-extrabold text-[#1B3A36]"
                >
                  <option value="bimestral">Bimestral</option>
                  <option value="trimestral">Trimestral</option>
                  <option value="semestral">Semestral</option>
                  <option value="anual">Anual</option>
                  <option value="continuo">Revisão Contínua</option>
                </select>
                <input
                  type="date"
                  disabled={!podeEditarPei}
                  value={peiForm.data_proxima_revisao}
                  onChange={(e) => setPeiForm({ ...peiForm, data_proxima_revisao: e.target.value })}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 font-semibold"
                  title="Próxima revisão prevista"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block font-extrabold text-[#1B3A36]">
                  Objetivos de Curto Prazo (Ciclo Atual)
                </label>
                <textarea
                  rows={3}
                  disabled={!podeEditarPei}
                  value={peiForm.objetivos_curto_prazo}
                  onChange={(e) =>
                    setPeiForm({ ...peiForm, objetivos_curto_prazo: e.target.value })
                  }
                  placeholder="Objetivos descritivos e mensuráveis para este ciclo..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                  Objetivos de Médio Prazo (Semestre)
                </label>
                <textarea
                  rows={3}
                  disabled={!podeEditarPei}
                  value={peiForm.objetivos_medio_prazo}
                  onChange={(e) =>
                    setPeiForm({ ...peiForm, objetivos_medio_prazo: e.target.value })
                  }
                  placeholder="Consolidação de habilidades acadêmicas e funcionais..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-extrabold text-emerald-800">
                  Objetivos de Longo Prazo (Ano Letivo)
                </label>
                <textarea
                  rows={3}
                  disabled={!podeEditarPei}
                  value={peiForm.objetivos_longo_prazo}
                  onChange={(e) =>
                    setPeiForm({ ...peiForm, objetivos_longo_prazo: e.target.value })
                  }
                  placeholder="Autonomia, participação plena na turma e avanços esperados..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                Diretrizes de Adaptação Curricular &amp; Avaliativa (Camada 1 DUA • Camada 2 Acomodações • Camada 3 Modificações)
              </label>
              <textarea
                rows={4}
                disabled={!podeEditarPei}
                value={peiForm.diretrizes_adaptacao_curricular}
                onChange={(e) =>
                  setPeiForm({ ...peiForm, diretrizes_adaptacao_curricular: e.target.value })
                }
                placeholder="Guia prático para os professores adaptarem textos, atividades e provas..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <div>
              <label className="mb-1 block font-extrabold text-[#1B3A36]">
                Recursos Necessários (Providência da Gestão Escolar)
              </label>
              <textarea
                rows={2}
                disabled={!podeEditarPei}
                value={peiForm.recursos_necessarios}
                onChange={(e) =>
                  setPeiForm({ ...peiForm, recursos_necessarios: e.target.value })
                }
                placeholder="Materiais visuais, tecnologia assistiva, mobiliário ou apoio humano..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            {podeEditarPei && (
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white hover:opacity-95"
                >
                  {salvando ? "Salvando PEI..." : "Salvar PEI Coletivo"}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-extrabold text-[#1F3F7A]">1. Professor(a)</p>
                {peiInicial?.validado_regente_em ? (
                  <p className="mt-1 text-[10.5px] font-bold text-emerald-700">
                    ✓ Validado por {peiInicial.validado_regente_nome}
                  </p>
                ) : isRegente ? (
                  <button
                    type="button"
                    onClick={() => validarAssinaturaPei("regente")}
                    className="mt-1.5 cursor-pointer rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[10.5px] font-bold text-white"
                  >
                    Assinar / Validar
                  </button>
                ) : (
                  <p className="mt-1 text-[10.5px] text-slate-400">Aguardando Professor(a)</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-extrabold text-emerald-800">2. Professor AEE</p>
                {peiInicial?.validado_aee_em ? (
                  <p className="mt-1 text-[10.5px] font-bold text-emerald-700">
                    ✓ Validado por {peiInicial.validado_aee_nome}
                  </p>
                ) : isAee ? (
                  <button
                    type="button"
                    onClick={() => validarAssinaturaPei("aee")}
                    className="mt-1.5 cursor-pointer rounded-lg bg-emerald-700 px-2.5 py-1 text-[10.5px] font-bold text-white"
                  >
                    Assinar / Validar
                  </button>
                ) : (
                  <p className="mt-1 text-[10.5px] text-slate-400">Aguardando AEE</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-extrabold text-[#1B3A36]">3. Coordenação Pedagógica</p>
                {peiInicial?.validado_coordenacao_em ? (
                  <p className="mt-1 text-[10.5px] font-bold text-emerald-700">
                    ✓ Homologado por {peiInicial.validado_coordenacao_nome}
                  </p>
                ) : isCoord ? (
                  <button
                    type="button"
                    onClick={() => validarAssinaturaPei("coordenacao")}
                    className="mt-1.5 cursor-pointer rounded-lg bg-[#1B3A36] px-2.5 py-1 text-[10.5px] font-bold text-white"
                  >
                    Homologar PEI
                  </button>
                ) : (
                  <p className="mt-1 text-[10.5px] text-slate-400">Aguardando Coordenação</p>
                )}
              </div>

              {Array.isArray(peiInicial?.ciencias_clinicas) && peiInicial.ciencias_clinicas.length > 0 && (
                <div className="rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/45 p-3 sm:col-span-4">
                  <p className="font-extrabold text-[#1F3F7A]">
                    Rede Clínica Alinhada (Ciclo 360º — {peiInicial.ciencias_clinicas.length})
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {peiInicial.ciencias_clinicas.map((cc: any, idx: number) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1B3A36]"
                      >
                        ✓ {cc.nome} ({cc.especialidade})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-extrabold text-amber-900">4. Devolutiva Família</p>
                <p className="mt-1 text-[10.5px] font-bold text-slate-600">
                  {peiInicial?.ciencia_familia_em
                    ? `✓ Ciência registrada (${peiInicial.ciencia_familia_nome || "Família"})`
                    : "Disponível no App da Família"}
                </p>
              </div>
            </div>
          </form>
          {/* Revisão por Ciclo do PEI — Log Imutável (Reunião 15/12) */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/45 p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-[#1B3A36]">
                  🔒 Revisão por Ciclo do PEI (Prontuário Anual Imutável — Sem Exclusão)
                </h4>
                <p className="text-[11px] text-slate-600">
                  Ao encerrar cada ciclo, registre se o PEI será <strong>mantido</strong> ou <strong>alterado</strong>. Todo histórico fica guardado por ano letivo e acompanha o estudante.
                </p>
              </div>
              <select
                value={cicloRevisao}
                onChange={(e) => setCicloRevisao(e.target.value)}
                className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-extrabold text-[#1B3A36]"
              >
                <option value="1º Bimestre">1º Bimestre</option>
                <option value="2º Bimestre">2º Bimestre</option>
                <option value="3º Bimestre">3º Bimestre</option>
                <option value="4º Bimestre">4º Bimestre</option>
                <option value="1º Semestre">1º Semestre</option>
                <option value="2º Semestre">2º Semestre</option>
              </select>
            </div>
            {podeEditarPei && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={obsRevisaoCiclo}
                  onChange={(e) => setObsRevisaoCiclo(e.target.value)}
                  placeholder="Observação opcional do ciclo (ex.: Estudante consolidou rotina visual, segue para próximo objetivo)..."
                  className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => registrarRevisaoCiclo("mantido")}
                  className="cursor-pointer rounded-xl bg-emerald-700 px-4 py-2 font-extrabold text-white hover:bg-emerald-800"
                >
                  ✓ Manter PEI neste ciclo
                </button>
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => registrarRevisaoCiclo("alterado")}
                  className="cursor-pointer rounded-xl border border-[#1B3A36] bg-white px-4 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-50"
                >
                  Registrar Alteração no Ciclo
                </button>
              </div>
            )}
            {historicoCiclos.length > 0 && (
              <div className="space-y-1.5 border-t border-emerald-200/70 pt-3">
                <p className="text-[10.5px] font-extrabold uppercase text-[#1B3A36]">
                  Log de Revisões do PEI ({historicoCiclos.length})
                </p>
                {historicoCiclos.map((hc: any, idx: number) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-[11px] border border-emerald-200/60">
                    <span>
                      <strong>{hc.ciclo}:</strong> PEI {hc.acao === "alterado" ? "atualizado" : "mantido"} por <strong>{hc.autor_nome}</strong>
                      {hc.observacao ? " — " + hc.observacao : ""}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {hc.registrado_em ? new Date(hc.registrado_em).toLocaleDateString("pt-BR") : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <h4 className="text-sm font-extrabold text-[#1B3A36]">
                Programas de Ensino Pré-Acadêmicos ({programasIniciais.length})
              </h4>
              <p className="text-[11px] text-slate-500">
                Procedimentos elaborados pelo AEE para o <strong>Profissional de Apoio Escolar</strong> aplicar no dia a dia.
              </p>

              <div className="space-y-2.5">
                {programasIniciais.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-3 text-slate-400">
                    Nenhum programa pré-acadêmico cadastrado ainda.
                  </p>
                ) : (
                  programasIniciais.map((pr) => (
                    <div key={pr.id} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                      <p className="font-extrabold text-[#1B3A36]">{pr.titulo}</p>
                      <p className="mt-1 whitespace-pre-line text-[11px] text-slate-700">
                        {pr.passo_a_passo}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {podeEditarPaee && (
                <form onSubmit={adicionarProgramaPreAcademico} className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="font-bold text-[#1B3A36]">+ Novo Programa Pré-Acadêmico</p>
                  <input
                    required
                    value={novoProgTitulo}
                    onChange={(e) => setNovoProgTitulo(e.target.value)}
                    placeholder="Título (ex.: Rotina de organização da mochila)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                  <textarea
                    required
                    rows={2}
                    value={novoProgPassos}
                    onChange={(e) => setNovoProgPassos(e.target.value)}
                    placeholder="Passo a passo para o Apoio Escolar aplicar (regra Prepara e Recua)..."
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                  <button
                    type="submit"
                    disabled={salvando}
                    className="cursor-pointer rounded-xl bg-emerald-700 px-4 py-1.5 font-extrabold text-white"
                  >
                    Adicionar Programa
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <h4 className="text-sm font-extrabold text-[#1F3F7A]">
                Metas Mensuráveis &amp; Evolução Contínua ({metasIniciais.length})
              </h4>

              <div className="space-y-2">
                {metasIniciais.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-3 text-slate-400">
                    Nenhuma meta mensurável ativa ainda.
                  </p>
                ) : (
                  metasIniciais.map((m) => (
                    <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#1F3F7A]">{m.habilidade}</span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          {m.progresso_percentual || 0}%
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {m.atividade_nome} • {m.ambiente}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {podeEditarPei && (
                <form onSubmit={adicionarMetaMensuravel} className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="font-bold text-[#1F3F7A]">+ Nova Meta Mensurável no PEI</p>
                  <input
                    required
                    value={novaMetaHab}
                    onChange={(e) => setNovaMetaHab(e.target.value)}
                    placeholder="Habilidade mensurável..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={novaMetaAtiv}
                      onChange={(e) => setNovaMetaAtiv(e.target.value)}
                      placeholder="Estratégia / Atividade..."
                      className="rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                    <select
                      value={novaMetaAmb}
                      onChange={(e) => setNovaMetaAmb(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                    >
                      <option value="Escola (Sala / AEE)">Escola (Sala / AEE)</option>
                      <option value="Escola e Casa">Escola e Casa</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-1.5 font-extrabold text-white"
                  >
                    Salvar Meta
                  </button>
                </form>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ====================================================================
          ABA 5: ATIVIDADES & PROVAS ADAPTADAS (BNCC / DUA + APROVAÇÃO COORDENAÇÃO)
         ==================================================================== */}
      {aba === "bncc" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-xs">
          {podeEditarPei && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-extrabold text-[#1B3A36]">
                Adaptar Atividade ou Avaliação (IA DUA + Validação da Coordenação)
              </h3>
              <p className="text-[11px] text-slate-500">
                A IA utiliza as diretrizes do PEI deste estudante e práticas formativas sem sobrecarga (Cathy Vatterott) e envia para aprovação prévia da Coordenação Pedagógica.
              </p>

              <form onSubmit={salvarAtividadeParaCoordenacao} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={bnccForm.materia}
                    onChange={(e) => setBnccForm({ ...bnccForm, materia: e.target.value })}
                    placeholder="Disciplina (ex.: Matemática)"
                    className="rounded-xl border border-slate-200 px-3 py-2"
                  />
                  <input
                    required
                    value={bnccForm.titulo}
                    onChange={(e) => setBnccForm({ ...bnccForm, titulo: e.target.value })}
                    placeholder="Título da atividade / prova *"
                    className="rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>

                <textarea
                  rows={3}
                  value={bnccForm.conteudo_original}
                  onChange={(e) => setBnccForm({ ...bnccForm, conteudo_original: e.target.value })}
                  placeholder="Cole aqui o enunciado ou atividade da turma para adaptar..."
                  className="w-full rounded-xl border border-slate-200 p-3"
                />

                <button
                  type="button"
                  disabled={gerandoIaBncc}
                  onClick={gerarAdaptacaoIaBncc}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 font-extrabold text-indigo-800 hover:bg-indigo-100"
                >
                  {gerandoIaBncc ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {gerandoIaBncc ? "Adaptando com IA DUA..." : "Gerar Adaptação DUA com IA"}
                </button>

                {iaSugestaoBncc && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                    <p className="mb-1 font-extrabold text-[#1B3A36]">Proposta Adaptada:</p>
                    <VerticeMarkdown content={iaSugestaoBncc} />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={salvando}
                  className="w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white"
                >
                  {isCoord ? "Salvar & Aprovar Atividade" : "Enviar para Aprovação da Coordenação"}
                </button>
              </form>
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#1B3A36]">
              Atividades &amp; Provas Adaptadas ({bnccIniciais.length})
            </h3>
            {bnccIniciais.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-slate-400">
                Nenhuma atividade adaptada registrada ainda.
              </p>
            ) : (
              <div className="space-y-2.5">
                {bnccIniciais.map((b) => {
                  const aprovada = Boolean(b.validado_coordenacao_em || b.status_auditoria === "aprovado");
                  return (
                    <div key={b.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase text-[#2D6A4F]">
                            {b.materia}
                          </span>
                          <p className="font-extrabold text-[#1B3A36]">{b.titulo}</p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            aprovada
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {aprovada ? "Aprovada Coordenação" : "Aguardando Coordenação"}
                        </span>
                      </div>
                      {b.notas_adaptacao_ia && (
                        <div className="rounded-lg border border-slate-200/70 bg-white p-2.5 text-[11px] text-slate-700">
                          <VerticeMarkdown content={b.notas_adaptacao_ia} />
                        </div>
                      )}
                      {!aprovada && isCoord && (
                        <button
                          type="button"
                          onClick={() => aprovarAtividadeCoordenacao(b.id)}
                          className="cursor-pointer rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-extrabold text-white"
                        >
                          ✓ Aprovar para Aplicação em Sala
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ====================================================================
          ABA 6: REDE CLÍNICA EXTERNA, LAUDOS & ATAS DE REUNIÃO
         ==================================================================== */}
      {aba === "rede" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-xs">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#1B3A36]">
              Registrar Ata de Reunião ou Observação Funcional
            </h3>
            <form onSubmit={registrarAtaOuObservacao} className="space-y-2.5">
              <textarea
                rows={3}
                required
                value={novoRegistroTexto}
                onChange={(e) => setNovoRegistroTexto(e.target.value)}
                placeholder="Registre ata de alinhamento (Escola + Família + Clínica) ou observação funcional do Apoio Escolar..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Salvar Registro na Linha do Tempo
              </button>
            </form>

            <div className="space-y-2 pt-2">
              {registrosIniciais.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                    <strong className="text-[#1B3A36]">{r.autor_nome}</strong>
                    <span>{new Date(r.ocorrido_em).toLocaleDateString("pt-BR")}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{r.descricao}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#1F3F7A]">
              Pareceres da Equipe Clínica Externa ({pareceresClinicos.length})
            </h3>
            {pareceresClinicos.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-slate-400">
                Nenhum parecer clínico externo vinculado a este estudante ainda.
              </p>
            ) : (
              pareceresClinicos.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/40 p-3.5">
                  <p className="font-extrabold text-[#1F3F7A]">
                    {p.especialista_nome} • {p.especialidade || "Especialista"}
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {p.resumo_clinico || p.titulo}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
