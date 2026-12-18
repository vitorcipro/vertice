"use client";
import { TerapeutaTrilhaCard } from "@/components/mobile/terapeuta-trilha-card";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  Stethoscope,
  Lock,
  CheckCircle2,
  Plus,
  FileUp,
  FileText,
  MessageSquarePlus,
  Sparkles,
  ShieldAlert,
  GraduationCap,
  HeartPulse,
  Gamepad2,
  ClipboardCheck,
  Clock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { AnexoMidiaRelato } from "@/components/mobile/anexo-midia-relato";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { MedicamentosReceitaCard } from "@/components/profissional/medicamentos-receita-card";
import { LaudosMedicosCard } from "@/components/profissional/laudos-medicos-card";
import { RelatorioSubsidiosEscolaModal } from "@/components/profissional/relatorio-subsidios-escola-modal";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ApoioProps {
  trilhaDesbloqueio?: any[];
  userId: string;
  userName: string;
  userEspecialidade: string;
  voltarHref?: string;
  aluno: any;
  planoResumo: any;
  metricasEscola: any[];
  responsavelNome: string;
  responsavelEspecialidade?: string;
  relatoriosIniciais: any[];
  registrosIniciais: any[];
  bibliotecaJogos: any[];
  bibliotecaAtividades: any[];
  indicacoesIniciais: any[];
  medicamentosIniciais?: any[];
  laudosIniciais?: any[];
  perfilAtual?: any;
}

function calcularIdade(dataNasc?: string | null): string {
  if (!dataNasc) return "";
  const d = new Date(dataNasc);
  if (Number.isNaN(d.getTime())) return "";
  const hoje = new Date();
  let idade = hoje.getFullYear() - d.getFullYear();
  const m = hoje.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < d.getDate())) idade--;
  return idade > 0 && idade < 25 ? `${idade} anos` : "";
}

export function ApoioCriancaClient({
  trilhaDesbloqueio = [],
  userId,
  userName,
  userEspecialidade,
  voltarHref = "/profissional/criancas",
  aluno,
  planoResumo,
  metricasEscola,
  responsavelNome,
  responsavelEspecialidade = "",
  relatoriosIniciais,
  registrosIniciais,
  bibliotecaJogos,
  bibliotecaAtividades,
  indicacoesIniciais,
  medicamentosIniciais = [],
  laudosIniciais = [],
  perfilAtual = null,
}: ApoioProps) {
  void responsavelNome;
  void responsavelEspecialidade;

  const router = useRouter();
  const pdfRef = useRef<HTMLInputElement>(null);

  // Abas unificadas: 1) Ficha & Escola | 2) Relatos, Pareceres & Atas (com Barreiras/Hiperfocos) | 3) Indicar Jogos
  const [aba, setAba] = useState<"ficha" | "relatos_pareceres" | "indicar">("ficha");
  const [relatorios, setRelatorios] = useState<any[]>(relatoriosIniciais);
  const [registros, setRegistros] = useState<any[]>(registrosIniciais);
  const [indicacoes, setIndicacoes] = useState<any[]>(indicacoesIniciais);
  const [modalSubsidioAberto, setModalSubsidioAberto] = useState(false);

  // Barreiras e Hiperfocos (agora na aba unificada Relatos, Pareceres & Atas)
  const [barreiras, setBarreiras] = useState<string[]>(
    Array.isArray(aluno.barreiras_conhecidas) ? aluno.barreiras_conhecidas : []
  );
  const [hiperfocos, setHiperfocos] = useState<string[]>(
    Array.isArray(aluno.forcas_hiperfocos) ? aluno.forcas_hiperfocos : []
  );
  const [novaBarreira, setNovaBarreira] = useState("");
  const [novoHiperfoco, setNovoHiperfoco] = useState("");
  const [salvandoContrib, setSalvandoContrib] = useState(false);

  // Parecer / Instrução / Relatório / Ata de Reunião + PDF/Foto
  const [tipoDoc, setTipoDoc] = useState<
    "Parecer Clínico" | "Instrução Técnica" | "Ata de Reunião" | "Relatório de Avaliação"
  >("Parecer Clínico");
  const [tituloParecer, setTituloParecer] = useState("");
  const [conteudoParecer, setConteudoParecer] = useState("");
  const [orientacoesParecer, setOrientacoesParecer] = useState("");
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null);
  const [salvandoParecer, setSalvandoParecer] = useState(false);

  // Relato de Sessão
  const [textoRelato, setTextoRelato] = useState("");
  const [relatoFotoUrl, setRelatoFotoUrl] = useState<string | null>(null);
  const [relatoAudioUrl, setRelatoAudioUrl] = useState<string | null>(null);
  const [salvandoRelato, setSalvandoRelato] = useState(false);

  // Indicar Jogos / Atividades
  const [tipoIndicacao, setTipoIndicacao] = useState<"jogo" | "atividade" | "estrategia">("jogo");
  const [itemSelecionadoId, setItemSelecionadoId] = useState("");
  const [tituloIndicacao, setTituloIndicacao] = useState("");
  const [justificativaIndicacao, setJustificativaIndicacao] = useState("");
  const [salvandoIndicacao, setSalvandoIndicacao] = useState(false);

  const [erroForm, setErroForm] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function avisar(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const idadeTexto = calcularIdade(aluno.data_nascimento);
  const perfilSensorial: string[] = Array.isArray(aluno.perfil_sensorial)
    ? aluno.perfil_sensorial.filter(Boolean)
    : [];
  const terapiasAtuais: string[] = Array.isArray(aluno.terapias_atuais)
    ? aluno.terapias_atuais.filter(Boolean)
    : [];
  const restricoesEscola: string[] = Array.isArray(aluno.restricoes_escola)
    ? aluno.restricoes_escola.filter(Boolean)
    : [];
  const indicacoesAee: string[] = Array.isArray(aluno.indicacoes_aee)
    ? aluno.indicacoes_aee.filter(Boolean)
    : [];

  async function handleAdicionarContribuicao(tipo: "barreira" | "hiperfoco") {
    const valor = tipo === "barreira" ? novaBarreira.trim() : novoHiperfoco.trim();
    if (!valor) return;
    setSalvandoContrib(true);
    setErroForm(null);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("adicionar_contribuicao_apoio", {
        p_aluno_id: aluno.id,
        p_nova_barreira: tipo === "barreira" ? valor : null,
        p_novo_hiperfoco: tipo === "hiperfoco" ? valor : null,
      });

      if (error || !data?.ok) {
        setErroForm(data?.erro || error?.message || "Não foi possível salvar agora.");
      } else {
        if (Array.isArray(data.barreiras_conhecidas)) setBarreiras(data.barreiras_conhecidas);
        if (Array.isArray(data.forcas_hiperfocos)) setHiperfocos(data.forcas_hiperfocos);
        if (tipo === "barreira") setNovaBarreira("");
        else setNovoHiperfoco("");
        avisar(
          tipo === "barreira"
            ? "Nova barreira registrada no acompanhamento!"
            : "Novo interesse/hiperfoco registrado!"
        );
        router.refresh();
      }
    } finally {
      setSalvandoContrib(false);
    }
  }

  async function handleSalvarParecer(e: React.FormEvent) {
    e.preventDefault();
    if (!tituloParecer.trim() || !conteudoParecer.trim()) return;
    setSalvandoParecer(true);
    setErroForm(null);

    try {
      let urlAnexo: string | null = null;
      if (arquivoSelecionado) {
        const { secureUrl, error: upErr } = await uploadVerticeDocumento(
          "pareceres",
          aluno.id,
          arquivoSelecionado
        );
        if (upErr) {
          setErroForm("Erro ao enviar anexo: " + upErr);
          setSalvandoParecer(false);
          return;
        }
        urlAnexo = secureUrl || null;
      }

      const tituloCompleto = `[${tipoDoc}] ${tituloParecer.trim()}`;
      const supabase = createVerticeBrowserClient();
      const { data: inserted, error } = await supabase
        .from("relatorios_especialistas")
        .insert({
          aluno_id: aluno.id,
          especialista_id: null,
          especialista_nome: userName,
          especialidade: userEspecialidade || "Especialista Clínico",
          titulo: tituloCompleto,
          resumo_clinico: conteudoParecer.trim(),
          orientacoes_sessao: orientacoesParecer.trim() || null,
          data_relatorio: new Date().toISOString().slice(0, 10),
          revisado_pelo_responsavel: false,
          url_anexo: urlAnexo,
        })
        .select(
          "id, especialista_nome, especialidade, titulo, resumo_clinico, orientacoes_sessao, data_relatorio, url_anexo"
        )
        .single();

      if (error) {
        setErroForm("Erro ao salvar documento: " + error.message);
      } else {
        await supabase.from("timeline_registros").insert({
          aluno_id: aluno.id,
          ator_id: userId,
          ator_nome: `${userName} (${userEspecialidade || "Clínica"})`,
          ambiente: "clinica",
          tipo_evento: "parecer_clinico",
          descricao: `${tituloCompleto} registrado na rede clínica.`,
          metadados: {},
        });

        if (inserted) setRelatorios((prev) => [inserted, ...prev]);
        setTituloParecer("");
        setConteudoParecer("");
        setOrientacoesParecer("");
        setArquivoSelecionado(null);
        avisar(`${tipoDoc} registrado com sucesso no prontuário!`);
        router.refresh();
      }
    } finally {
      setSalvandoParecer(false);
    }
  }

  async function handleSalvarRelato(e: React.FormEvent) {
    e.preventDefault();
    if (!textoRelato.trim()) return;
    setSalvandoRelato(true);
    setErroForm(null);

    try {
      const supabase = createVerticeBrowserClient();
      const { data: inserted, error } = await supabase
        .from("registros_evolucao")
        .insert({
          aluno_id: aluno.id,
          autor_id: userId,
          autor_nome: `${userName} (${userEspecialidade || "Clínica"})`,
          origem: "profissional",
          descricao: textoRelato.trim(),
          sentimento: "neutro",
          nivel_risco: "verde",
          anexo_foto_url: relatoFotoUrl,
          anexo_audio_url: relatoAudioUrl,
        })
        .select(
          "id, numero_relato, autor_nome, origem, descricao, ocorrido_em, anexo_foto_url, anexo_audio_url"
        )
        .single();

      if (error) {
        setErroForm("Erro ao registrar relato: " + error.message);
      } else {
        await supabase.from("timeline_registros").insert({
          aluno_id: aluno.id,
          ator_id: userId,
          ator_nome: `${userName} (${userEspecialidade || "Clínica"})`,
          ambiente: "clinica",
          tipo_evento: "relato_clinico",
          descricao: textoRelato.trim(),
          metadados: {},
        });
        if (inserted) setRegistros((prev) => [inserted, ...prev]);
        setTextoRelato("");
        setRelatoFotoUrl(null);
        setRelatoAudioUrl(null);
        avisar("Relato registrado na Linha do Tempo!");
        router.refresh();
      }
    } finally {
      setSalvandoRelato(false);
    }
  }

  async function handleEnviarIndicacao(e: React.FormEvent) {
    e.preventDefault();
    let tituloFinal = tituloIndicacao.trim();
    if (!tituloFinal && itemSelecionadoId) {
      if (tipoIndicacao === "jogo") {
        tituloFinal = bibliotecaJogos.find((j) => j.id === itemSelecionadoId)?.titulo || "";
      } else if (tipoIndicacao === "atividade") {
        tituloFinal = bibliotecaAtividades.find((a) => a.id === itemSelecionadoId)?.titulo || "";
      }
    }
    if (!tituloFinal || !justificativaIndicacao.trim()) {
      setErroForm("Selecione um item (ou informe um título) e escreva a justificativa da indicação.");
      return;
    }

    setSalvandoIndicacao(true);
    setErroForm(null);
    try {
      const supabase = createVerticeBrowserClient();
      const { data: inserted, error } = await supabase
        .from("indicacoes_apoio")
        .insert({
          aluno_id: aluno.id,
          indicado_por: userId,
          indicado_por_nome: userName,
          especialidade: userEspecialidade || "Especialista Clínico",
          tipo_item: tipoIndicacao,
          item_biblioteca_id: itemSelecionadoId || null,
          titulo: tituloFinal,
          justificativa: justificativaIndicacao.trim(),
          status: "pendente",
        })
        .select("*")
        .single();

      if (error) {
        setErroForm("Erro ao enviar indicação: " + error.message);
      } else {
        await supabase.from("timeline_registros").insert({
          aluno_id: aluno.id,
          ator_id: userId,
          ator_nome: `${userName} (${userEspecialidade || "Clínica"})`,
          ambiente: "clinica",
          tipo_evento: "indicacao_clinica",
          descricao: `Indicou ${tipoIndicacao}: ${tituloFinal}`,
          metadados: {},
        });
        if (inserted) setIndicacoes((prev) => [inserted, ...prev]);
        setItemSelecionadoId("");
        setTituloIndicacao("");
        setJustificativaIndicacao("");
        avisar("Indicação enviada para a família e rede de acompanhamento!");
        router.refresh();
      }
    } finally {
      setSalvandoIndicacao(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {toast && (
        <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-2xl bg-[#1F3F7A] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#E9A80B]" />
          {toast}
        </div>
      )}

      <input
        ref={pdfRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => {
          setArquivoSelecionado(e.target.files?.[0] || null);
          e.target.value = "";
        }}
      />

      {/* Topo de Navegação */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={voltarHref}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1F3F7A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para lista de crianças
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/profissional/criancas/${aluno.id}/pei`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#5A94D4]/45 bg-white px-3.5 py-2 text-xs font-extrabold text-[#1F3F7A] shadow-2xs hover:bg-[#EAF2FB]"
          >
            <Eye className="h-3.5 w-3.5 text-[#5A94D4]" />
            PTI Clínico &amp; Plano Escolar
          </Link>

          <button
            type="button"
            onClick={() => setModalSubsidioAberto(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs hover:opacity-95"
          >
            <FileText className="h-3.5 w-3.5 text-[#E9A80B]" />
            PDF Subsídios p/ Escola
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FB] px-3 py-1.5 text-xs font-extrabold text-[#1F3F7A]">
            <Stethoscope className="h-3.5 w-3.5 text-[#5A94D4]" />
            {userEspecialidade || "Equipe Clínica"}
          </span>
        </div>
      </div>

      {/* Cabeçalho da Criança */}
      <div className="rounded-3xl border border-[#5A94D4]/30 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
              Acompanhamento Compartilhado • Responsável Legal: {aluno.responsavel_1 || "Família"}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">{aluno.nome}</h1>
            <p className="mt-0.5 text-xs font-semibold text-[#1F3F7A]/75">
              {idadeTexto ? `${idadeTexto} • ` : ""}
              {aluno.ano_escolar || "Série não informada"}
              {aluno.escola ? ` • ${aluno.escola}` : ""}
              {aluno.recebe_aee ? " • Recebe AEE" : ""}
            </p>
          </div>
          {typeof aluno.progresso_metas_atual === "number" && (
            <div className="rounded-2xl bg-[#EAF2FB] px-4 py-2 text-right">
              <p className="text-[10px] font-bold uppercase text-[#5A94D4]">Evolução Atual</p>
              <p className="text-lg font-extrabold text-[#1F3F7A]">
                {Math.round(aluno.progresso_metas_atual)}%
              </p>
            </div>
          )}
        </div>

        {/* Selo explícito de escopo LGPD — Família responsável legal, Escola conduz PEI, Profissional colabora */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB] p-3.5 text-xs text-[#1F3F7A]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#5A94D4]" />
          <div>
            <p className="font-extrabold">Rede Colaborativa &amp; Privacidade (LGPD Art. 14)</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#1F3F7A]/85">
              A <strong>Família</strong> é a responsável legal pelas permissões de acesso e a <strong>Escola</strong> conduz o PEI e as adaptações curriculares. Como especialista convidado, você consulta o perfil funcional e o PEI escolar (somente leitura) e colabora com <strong>PTI clínico</strong>, <strong>barreiras e hiperfocos</strong>, <strong>relatos</strong>, <strong>pareceres/atas</strong> e <strong>indicação de jogos</strong>.
            </p>
          </div>
        </div>
      </div>

      {erroForm && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-bold text-red-700"
        >
          {erroForm}
        </div>
      )}

      {/* 3 Abas estilo Navegador (Pareceres/Atas + Relatos + Barreiras/Hiperfocos unificados) */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-300 text-xs">
        {[
          { id: "ficha", label: "1. Ficha Clínica & Escola" },
          {
            id: "relatos_pareceres",
            label: `2. Relatos, Pareceres & Atas (${relatorios.length + registros.length})`,
          },
          { id: "indicar", label: `3. Indicar Jogos & Atividades (${indicacoes.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAba(tab.id as typeof aba)}
            className={`cursor-pointer rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
              aba === tab.id
                ? "border-slate-300 bg-white text-[#1F3F7A] shadow-2xs"
                : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ====================================================================
          ABA 1: FICHA FUNCIONAL + LAUDOS + MEDICAÇÃO + CONTEXTO ESCOLAR
         ==================================================================== */}
      {aba === "ficha" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs text-xs space-y-4">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
              <HeartPulse className="h-4 w-4 text-[#5A94D4]" />
              Perfil Funcional &amp; Cuidados Clínicos (CIF-CJ)
            </h2>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-[#EAF2FB]/60 p-3">
                <p className="text-[10px] font-bold uppercase text-[#5A94D4]">Condição / Hipótese</p>
                <p className="mt-1 font-extrabold text-[#1F3F7A]">
                  {aluno.condicao_hipotese || "Em investigação"}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EAF2FB]/60 p-3">
                <p className="text-[10px] font-bold uppercase text-[#5A94D4]">Comunicação</p>
                <p className="mt-1 font-extrabold text-[#1F3F7A]">
                  {aluno.comunicacao_canal || "Verbal"}
                  {aluno.usa_caa ? " • Usa CAA" : ""}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EAF2FB]/60 p-3">
                <p className="text-[10px] font-bold uppercase text-[#5A94D4]">Nível de Suporte</p>
                <p className="mt-1 font-extrabold text-[#1F3F7A]">
                  {aluno.nivel_suporte_global || "Em definição"}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
                <p className="text-[10px] font-bold uppercase text-amber-800">Medicação em Uso</p>
                <p className="mt-1 font-bold text-[#1F3F7A]">
                  {(() => {
                    const qtd = (medicamentosIniciais || []).filter((m: any) => m.ativo).length;
                    if (qtd > 0) return `${qtd} ativa${qtd > 1 ? "s" : ""} (ver quadro abaixo)`;
                    return aluno.medicacao_cuidados || "Nenhuma informada";
                  })()}
                </p>
              </div>
            </div>

            <MedicamentosReceitaCard
              alunoId={aluno.id}
              alunoNome={aluno.nome}
              alunoDataNascimento={aluno.data_nascimento}
              medicacaoLegada={aluno.medicacao_cuidados}
              medicamentosIniciais={medicamentosIniciais}
              usuarioAtualId={userId}
              profissionalAtual={perfilAtual}
              podePrescrever={true}
            />

            <LaudosMedicosCard
              alunoId={aluno.id}
              alunoNome={aluno.nome}
              possuiLaudoAtual={Boolean(aluno.possui_laudo)}
              urlLaudoLegado={aluno.url_laudo || null}
              laudosIniciais={laudosIniciais}
              usuarioAtualId={userId}
              profissionalAtual={perfilAtual}
              podeAnexar={true}
            />

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-[#5A94D4]/20 p-3.5">
                <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">Perfil Sensorial</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {perfilSensorial.length === 0 ? (
                    <span className="text-[11px] text-[#1F3F7A]/60">Não mapeado ainda.</span>
                  ) : (
                    perfilSensorial.map((s, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A]"
                      >
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-[#5A94D4]/20 p-3.5">
                <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">Rede Terapêutica Atual</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {terapiasAtuais.length === 0 ? (
                    <span className="text-[11px] text-[#1F3F7A]/60">Não informada.</span>
                  ) : (
                    terapiasAtuais.map((t, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A]"
                      >
                        {t}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Síntese Clínica & Panorama Escolar */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-[#A99BE8]/55 bg-white p-5 shadow-xs text-xs space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                <ClipboardCheck className="h-4 w-4 text-[#5A94D4]" />
                Síntese Pedagógica &amp; Alinhamento
              </h3>
              {planoResumo?.parecer_psicopedagoga ? (
                <p className="rounded-2xl bg-[#EAF2FB]/65 p-3 leading-relaxed text-[#1F3F7A]">
                  {planoResumo.parecer_psicopedagoga}
                </p>
              ) : (
                <p className="text-[11px] text-[#1F3F7A]/65">
                  Consulte o Estudo de Caso, PAEE e PEI da escola no botão superior &ldquo;PTI Clínico &amp; Plano Escolar&rdquo;.
                </p>
              )}
              {aluno.status_resumo && (
                <p className="text-[11px] font-semibold text-[#1F3F7A]/80">
                  <strong>Síntese atual:</strong> {aluno.status_resumo}
                </p>
              )}
            </div>

            <div className="rounded-3xl border border-[#5A94D4]/30 bg-white p-5 shadow-xs text-xs space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                <GraduationCap className="h-4 w-4 text-[#5A94D4]" />
                Como está na Escola ({aluno.escola || "Escola"})
              </h3>
              {aluno.referencia_escolar && (
                <p className="text-[11px] font-semibold text-[#5A94D4]">
                  Referência: {aluno.referencia_escolar}
                </p>
              )}
              {metricasEscola.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5">
                  {metricasEscola.slice(0, 6).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl bg-[#EAF2FB]/60 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="font-bold text-[#1F3F7A]">{m.rotulo}</span>
                      <span className="font-extrabold text-emerald-700">
                        {Number(m.variacao_percentual) >= 0 ? "+" : ""}
                        {m.variacao_percentual}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {restricoesEscola.length > 0 && (
                <p className="text-[11px] text-[#1F3F7A]/80">
                  <strong>Cuidados em sala:</strong> {restricoesEscola.slice(0, 2).join(" • ")}
                </p>
              )}
              {indicacoesAee.length > 0 && (
                <p className="text-[11px] text-[#1F3F7A]/80">
                  <strong>AEE/DUA:</strong> {indicacoesAee.slice(0, 2).join(" • ")}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          ABA 2 UNIFICADA: BARREIRAS/HIPERFOCOS + PARECERES/ATAS + RELATOS
         ==================================================================== */}
      {aba === "relatos_pareceres" && (
        <div className="space-y-5">
          {/* Cards movidos para cá: Barreiras Conhecidas e Forças & Hiperfocos */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs text-xs">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                <ShieldAlert className="h-4 w-4 text-[#E9A80B]" />
                Barreiras Conhecidas ({barreiras.length})
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {barreiras.length === 0 ? (
                  <span className="text-[11px] text-[#1F3F7A]/60">Nenhuma barreira registrada ainda.</span>
                ) : (
                  barreiras.map((b, i) => (
                    <span
                      key={i}
                      className="rounded-xl border border-[#E9A80B]/40 bg-amber-50/70 px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A]"
                    >
                      {b}
                    </span>
                  ))
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={novaBarreira}
                  onChange={(e) => setNovaBarreira(e.target.value)}
                  placeholder="Adicionar nova barreira observada..."
                  className="h-9 flex-1 rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
                />
                <button
                  type="button"
                  disabled={salvandoContrib || !novaBarreira.trim()}
                  onClick={() => handleAdicionarContribuicao("barreira")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl bg-[#1F3F7A] px-3 font-extrabold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs text-xs">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                <Sparkles className="h-4 w-4 text-[#5A94D4]" />
                Forças &amp; Hiperfocos ({hiperfocos.length})
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {hiperfocos.length === 0 ? (
                  <span className="text-[11px] text-[#1F3F7A]/60">Nenhum hiperfoco registrado ainda.</span>
                ) : (
                  hiperfocos.map((h, i) => (
                    <span
                      key={i}
                      className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB] px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A]"
                    >
                      ★ {h}
                    </span>
                  ))
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={novoHiperfoco}
                  onChange={(e) => setNovoHiperfoco(e.target.value)}
                  placeholder="Adicionar novo interesse ou hiperfoco..."
                  className="h-9 flex-1 rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
                />
                <button
                  type="button"
                  disabled={salvandoContrib || !novoHiperfoco.trim()}
                  onClick={() => handleAdicionarContribuicao("hiperfoco")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl bg-[#5A94D4] px-3 font-extrabold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>
            </div>
          </div>

          {/* Formulários lado a lado: Parecer/Ata/PDF e Relato de Sessão */}
          <div className="grid gap-4 lg:grid-cols-2">
            <form
              onSubmit={handleSalvarParecer}
              className="space-y-3 rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs text-xs"
            >
              <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                Inserir Parecer, Avaliação, Ata de Reunião ou PDF
              </h2>
              <div className="grid gap-2 sm:grid-cols-3">
                <select
                  value={tipoDoc}
                  onChange={(e) => setTipoDoc(e.target.value as typeof tipoDoc)}
                  className="h-10 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 px-2.5 text-xs font-extrabold text-[#1F3F7A]"
                >
                  <option value="Parecer Clínico">Parecer Clínico</option>
                  <option value="Instrução Técnica">Instrução / Orientação</option>
                  <option value="Ata de Reunião">Ata de Encontro / Reunião</option>
                  <option value="Relatório de Avaliação">Relatório de Avaliação</option>
                </select>
                <input
                  required
                  value={tituloParecer}
                  onChange={(e) => setTituloParecer(e.target.value)}
                  placeholder="Título (ex.: Ata reunião escolar / Avaliação)"
                  className="h-10 sm:col-span-2 rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
                />
              </div>
              <textarea
                required
                rows={3}
                value={conteudoParecer}
                onChange={(e) => setConteudoParecer(e.target.value)}
                placeholder="Resumo técnico, observações ou pontos decididos no encontro..."
                className="w-full rounded-xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A]"
              />
              <input
                value={orientacoesParecer}
                onChange={(e) => setOrientacoesParecer(e.target.value)}
                placeholder="Recomendações práticas para a equipe e escola (opcional)"
                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => pdfRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB] px-3 py-2 font-extrabold text-[#1F3F7A]"
                >
                  <FileUp className="h-4 w-4 text-[#5A94D4]" />
                  {arquivoSelecionado ? arquivoSelecionado.name : "Anexar PDF / Foto"}
                </button>

                <button
                  type="submit"
                  disabled={salvandoParecer}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
                >
                  {salvandoParecer ? "Salvando..." : `Salvar ${tipoDoc}`}
                </button>
              </div>
            </form>

            <form
              onSubmit={handleSalvarRelato}
              className="space-y-3 rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs text-xs"
            >
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                <MessageSquarePlus className="h-4 w-4 text-[#5A94D4]" />
                Registrar Relato de Atendimento / Evolução
              </h2>
              <textarea
                required
                rows={4}
                value={textoRelato}
                onChange={(e) => setTextoRelato(e.target.value)}
                placeholder="Escreva um resumo objetivo do atendimento ou observação evolutiva..."
                className="w-full rounded-xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A]"
              />
              <AnexoMidiaRelato
                alunoId={aluno.id}
                fotoUrl={relatoFotoUrl}
                audioUrl={relatoAudioUrl}
                onChangeFoto={setRelatoFotoUrl}
                onChangeAudio={setRelatoAudioUrl}
              />
              <button
                type="submit"
                disabled={salvandoRelato}
                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2.5 font-extrabold text-white"
              >
                {salvandoRelato ? "Salvando..." : "Salvar Relato"}
              </button>
            </form>
          </div>

          {/* Históricos lado a lado: Pareceres/Atas e Relatos */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5A94D4]">
                Pareceres, Avaliações &amp; Atas ({relatorios.length})
              </h3>
              {relatorios.length === 0 ? (
                <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-5 text-center text-xs text-[#1F3F7A]/70">
                  Nenhum parecer ou ata registrado ainda.
                </div>
              ) : (
                relatorios.map((r) => {
                  const anexo = r.url_anexo || r.url_arquivo;
                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 text-xs shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-extrabold text-[#1F3F7A]">{r.titulo || "Parecer Clínico"}</p>
                          <p className="text-[11px] font-semibold text-[#5A94D4]">
                            {r.especialista_nome || "Especialista"} • {r.especialidade || "Equipe Clínica"}
                            {r.data_relatorio
                              ? ` • ${new Date(r.data_relatorio + "T12:00:00").toLocaleDateString("pt-BR")}`
                              : ""}
                          </p>
                        </div>
                        {anexo && (
                          <a
                            href={anexo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 font-extrabold text-[#1F3F7A] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5 text-[#5A94D4]" />
                            Abrir Anexo
                          </a>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-line leading-relaxed text-[#1F3F7A]/85">
                        {r.resumo_clinico}
                      </p>
                      {r.orientacoes_sessao && (
                        <p className="mt-1.5 rounded-xl bg-[#EAF2FB]/60 px-3 py-2 text-[11px] text-[#1F3F7A]">
                          <strong>Orientações:</strong> {r.orientacoes_sessao}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5A94D4]">
                Relatos de Evolução ({registros.length})
              </h3>
              {registros.length === 0 ? (
                <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-5 text-center text-xs text-[#1F3F7A]/70">
                  Nenhum relato registrado ainda.
                </div>
              ) : (
                registros.map((reg) => (
                  <div
                    key={reg.id}
                    className="rounded-2xl border border-[#5A94D4]/20 bg-white p-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#1F3F7A]">
                        {reg.numero_relato ? `R-${reg.numero_relato} • ` : ""}
                        {reg.autor_nome}
                      </span>
                      {reg.ocorrido_em && (
                        <span className="text-[11px] text-[#1F3F7A]/60">
                          {new Date(reg.ocorrido_em).toLocaleDateString("pt-BR")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 leading-relaxed text-[#1F3F7A]/85">{reg.descricao}</p>
                    {(reg.anexo_foto_url || reg.anexo_audio_url) && (
                      <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[#5A94D4]/20 bg-[#EAF2FB]/40 p-2.5">
                        {reg.anexo_foto_url && (
                          <a
                            href={reg.anexo_foto_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block w-fit"
                          >
                            <img
                              src={reg.anexo_foto_url}
                              alt="Foto anexada ao relato"
                              className="max-h-48 rounded-lg border border-[#5A94D4]/25 object-cover"
                            />
                          </a>
                        )}
                        {reg.anexo_audio_url && (
                          <audio controls src={reg.anexo_audio_url} className="h-9 w-full max-w-md" />
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          ABA 3: INDICAR JOGOS & ATIVIDADES
         ==================================================================== */}
      {aba === "indicar" && (
        <div className="space-y-4">
          <form
            onSubmit={handleEnviarIndicacao}
            className="space-y-3 rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-xs text-xs"
          >
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                <Gamepad2 className="h-4 w-4 text-[#5A94D4]" />
                Indicar Jogo, Atividade ou Estratégia
              </h2>
              <p className="mt-0.5 text-[11px] text-[#1F3F7A]/75">
                Sua indicação fica registrada para a família e equipe pedagógica avaliarem a liberação na rotina da criança.
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                value={tipoIndicacao}
                onChange={(e) => {
                  setTipoIndicacao(e.target.value as typeof tipoIndicacao);
                  setItemSelecionadoId("");
                  setTituloIndicacao("");
                }}
                className="h-10 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 px-3 text-xs font-extrabold text-[#1F3F7A]"
              >
                <option value="jogo">Indicar Jogo</option>
                <option value="atividade">Indicar Atividade</option>
                <option value="estrategia">Indicar Estratégia / Recurso</option>
              </select>

              {tipoIndicacao === "jogo" && bibliotecaJogos.length > 0 ? (
                <select
                  value={itemSelecionadoId}
                  onChange={(e) => {
                    setItemSelecionadoId(e.target.value);
                    const j = bibliotecaJogos.find((x) => x.id === e.target.value);
                    if (j) setTituloIndicacao(j.titulo);
                  }}
                  className="h-10 sm:col-span-2 rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs font-bold text-[#1F3F7A]"
                >
                  <option value="">Escolha um jogo do catálogo (ou escreva abaixo)...</option>
                  {bibliotecaJogos.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.titulo} ({j.categoria} • {j.duracao_minutos} min)
                    </option>
                  ))}
                </select>
              ) : tipoIndicacao === "atividade" && bibliotecaAtividades.length > 0 ? (
                <select
                  value={itemSelecionadoId}
                  onChange={(e) => {
                    setItemSelecionadoId(e.target.value);
                    const a = bibliotecaAtividades.find((x) => x.id === e.target.value);
                    if (a) setTituloIndicacao(a.titulo);
                  }}
                  className="h-10 sm:col-span-2 rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs font-bold text-[#1F3F7A]"
                >
                  <option value="">Escolha uma atividade do catálogo (ou escreva abaixo)...</option>
                  {bibliotecaAtividades.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.titulo} ({a.materia})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={tituloIndicacao}
                  onChange={(e) => setTituloIndicacao(e.target.value)}
                  placeholder="Nome da estratégia ou recurso indicado..."
                  className="h-10 sm:col-span-2 rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
                />
              )}
            </div>

            {tipoIndicacao !== "estrategia" && (
              <input
                value={tituloIndicacao}
                onChange={(e) => setTituloIndicacao(e.target.value)}
                placeholder="Título personalizado (ou sugestão fora do catálogo)"
                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
              />
            )}

            <textarea
              required
              rows={3}
              value={justificativaIndicacao}
              onChange={(e) => setJustificativaIndicacao(e.target.value)}
              placeholder="Justificativa técnica: por que esse jogo/atividade ajuda no desenvolvimento desta criança?"
              className="w-full rounded-xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A]"
            />

            <button
              type="submit"
              disabled={salvandoIndicacao}
              className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2.5 font-extrabold text-white"
            >
              {salvandoIndicacao ? "Enviando..." : "Enviar Indicação"}
            </button>
          </form>

          <div className="space-y-2.5">
            {indicacoes.length === 0 ? (
              <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-5 text-center text-xs text-[#1F3F7A]/70">
                Nenhuma indicação de jogo ou atividade enviada ainda.
              </div>
            ) : (
              indicacoes.map((ind) => (
                <div
                  key={ind.id}
                  className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#5A94D4]">
                        {ind.tipo_item}
                      </span>
                      <span className="font-extrabold text-[#1F3F7A]">{ind.titulo}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                      <Clock className="h-3 w-3" />
                      {ind.status === "pendente"
                        ? "Em avaliação"
                        : ind.status === "aceita_tempo_livre"
                        ? "Liberada (Tempo Livre)"
                        : ind.status === "aceita_meta"
                        ? "Incluída no Plano"
                        : "Não aplicada"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#1F3F7A]/85">{ind.justificativa}</p>
                  <p className="mt-1 text-[10px] font-semibold text-[#5A94D4]">
                    Indicado por {ind.indicado_por_nome} ({ind.especialidade || "Equipe Clínica"})
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <RelatorioSubsidiosEscolaModal
        aberto={modalSubsidioAberto}
        onClose={() => setModalSubsidioAberto(false)}
        aluno={aluno}
        perfilAtual={perfilAtual}
        onNotify={avisar}
      />
    
      <div className="mt-6 w-full pb-4">
        <TerapeutaTrilhaCard
          alunoId={aluno?.id || ""}
          alunoNome={aluno?.nome || "Crianca"}
          trilhaInicial={trilhaDesbloqueio}
        />
      </div>
</div>
  );
}
