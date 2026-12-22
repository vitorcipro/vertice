"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Home,
  GraduationCap,
  BookOpen,
  FileCheck2,
  Wallet,
  Bus,
  UserRound,
  IdCard,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Upload,
  ExternalLink,
  Check,
  Printer,
  QrCode,
  Barcode,
  LogOut,
  Baby,
  Send,
  ChevronDown,
  ChevronUp,
  X,
  Save,
  Utensils,
  Calculator,
  Link2,
  Users,
  ShieldCheck,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { resolverModulosEscola } from "@/lib/escola-modulos";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import { VerticeLogo } from "@/components/vertice-logo";
import {
  abrirPdfDocumentoEscolar,
  gerarCodigoAutenticidadeDocumento,
  rotuloTipoDocumento,
  type TipoDocumentoEscolar,
} from "@/lib/escola-documentos-pdf";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PortalAlunoProps {
  userId: string;
  userName: string;
  userEmail: string;
  tipoAcesso: "aluno" | "responsavel";
  isMaster: boolean;
  alunos: any[];
  escolas: any[];
  turmas: any[];
  gradeHoraria: any[];
  boletins: any[];
  presencas: any[];
  faltas: any[];
  diariosInfantis: any[];
  provasTarefas: any[];
  materiais: any[];
  eventosCalendario: any[];
  cobrancas: any[];
  docsEmitidosIniciais: any[];
  protocolosIniciais: any[];
  beneficiosPublicos: any[];
}

type AbaPortal = "hoje" | "academico" | "sala" | "secretaria" | "fin_benef" | "perfil";

const DIAS_SEM_PT = [
  { id: 1, curto: "Seg", nome: "Segunda-feira" },
  { id: 2, curto: "Ter", nome: "Terça-feira" },
  { id: 3, curto: "Qua", nome: "Quarta-feira" },
  { id: 4, curto: "Qui", nome: "Quinta-feira" },
  { id: 5, curto: "Sex", nome: "Sexta-feira" },
  { id: 6, curto: "Sáb", nome: "Sábado" },
];

const ROTULOS_INFANTIL: Record<string, string> = {
  comeu_tudo: "Comeu tudo",
  comeu_metade: "Comeu metade",
  comeu_pouco: "Comeu pouco",
  recusou: "Recusou",
  dormiu_bem: "Dormiu bem",
  cochilo_breve: "Cochilo breve",
  nao_dormiu: "Não dormiu",
  agitado: "Agitado(a)",
  normal: "Normal",
  troca_extra: "Troca extra",
  atencao: "Atenção",
  alegre: "Alegre",
  tranquilo: "Tranquilo(a)",
  cansado: "Cansado(a)",
  choroso: "Sensível / Choroso",
  nao_se_aplica: "Não se aplica",
};

function ehInfantil(turma: any, anoEscolar?: string | null): boolean {
  const s = `${turma?.etapa_ensino || ""} ${turma?.nome || ""} ${anoEscolar || ""}`.toLowerCase();
  return s.includes("infantil") || s.includes("berç") || s.includes("maternal") || s.includes("pré");
}

function ehMedioOuTecnico(turma: any, anoEscolar?: string | null): boolean {
  const s = `${turma?.etapa_ensino || ""} ${turma?.nome || ""} ${anoEscolar || ""}`.toLowerCase();
  return s.includes("médio") || s.includes("medio") || s.includes("técnic") || s.includes("tecnic") || s.includes("em");
}

function hhmm(t?: string | null): string {
  return t ? String(t).slice(0, 5) : "";
}

function iniciaisNome(nome?: string): string {
  const parts = String(nome || "AL").trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase() || "AL";
}

export function PortalAlunoClient({
  userId,
  userName,
  userEmail,
  tipoAcesso,
  isMaster,
  alunos,
  escolas,
  turmas,
  gradeHoraria,
  boletins,
  presencas,
  faltas,
  diariosInfantis,
  provasTarefas,
  materiais,
  eventosCalendario,
  cobrancas,
  docsEmitidosIniciais,
  protocolosIniciais,
  beneficiosPublicos,
}: PortalAlunoProps) {
  const anoAtual = new Date().getFullYear();
  const diaHojeJs = new Date().getDay();
  const diaSemanaHoje = diaHojeJs === 0 ? 1 : diaHojeJs;

  // Para o Master, permite alternar entre Preview Responsável e Preview Estudante
  const [modoMasterPreview, setModoMasterPreview] = useState<"responsavel" | "aluno">(tipoAcesso);
  const papelAtivo: "responsavel" | "aluno" = isMaster ? modoMasterPreview : tipoAcesso;
  const isResponsavel = papelAtivo === "responsavel";
  const isEstudante = papelAtivo === "aluno";

  const [alunoSelId, setAlunoSelId] = useState<string>(alunos[0]?.id || "");
  const [aba, setAba] = useState<AbaPortal>("hoje");
  const [subAcad, setSubAcad] = useState<"boletim" | "grade" | "frequencia" | "historico">("boletim");
  const [modalCarteirinha, setModalCarteirinha] = useState(false);
  const [materiaExpandida, setMateriaExpandida] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [subindoTarefaId, setSubindoTarefaId] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [provasLocais, setProvasLocais] = useState<any[]>(provasTarefas || []);
  const [docsLocais, setDocsLocais] = useState<any[]>(docsEmitidosIniciais || []);
  const [protocolosLocais, setProtocolosLocais] = useState<any[]>(protocolosIniciais || []);

  const [protForm, setProtForm] = useState({
    tipo_solicitacao: "justificativa_falta",
    titulo: "",
    descricao: "",
    data_referencia: new Date().toISOString().slice(0, 10),
  });
  const [anexoProt, setAnexoProt] = useState<File | null>(null);

  const alunoAtual = useMemo(
    () => alunos.find((a) => String(a.id) === String(alunoSelId)) || alunos[0] || null,
    [alunos, alunoSelId]
  );

  const [contatoEdit, setContatoEdit] = useState({
    telefone: alunoAtual?.responsavel_1_telefone || "",
    email: alunoAtual?.responsavel_1_email || userEmail || "",
  });

  function selecionarFilho(novoId: string) {
    setAlunoSelId(novoId);
    const prox = alunos.find((a) => String(a.id) === String(novoId));
    if (prox) {
      setContatoEdit({
        telefone: prox.responsavel_1_telefone || "",
        email: prox.responsavel_1_email || userEmail || "",
      });
    }
    setMateriaExpandida(null);
  }

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  function copiar(chave: string, valor: string, label: string) {
    navigator.clipboard?.writeText(valor);
    setCopiadoId(chave);
    notify(`${label} copiado!`);
    setTimeout(() => setCopiadoId(null), 2500);
  }

  async function handleSair() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  const escolaAtual = useMemo(
    () => escolas.find((e) => String(e.id) === String(alunoAtual?.escola_id)) || escolas[0] || null,
    [escolas, alunoAtual?.escola_id]
  );
  const modulos = resolverModulosEscola(escolaAtual);
  const turmaAtual = useMemo(
    () => turmas.find((t) => String(t.id) === String(alunoAtual?.turma_id)) || null,
    [turmas, alunoAtual?.turma_id]
  );

  const isInfantil = Boolean(ehInfantil(turmaAtual, alunoAtual?.ano_escolar));
  const isMedioTecnico = Boolean(ehMedioOuTecnico(turmaAtual, alunoAtual?.ano_escolar));

  // REGRAS DE GOVERNANÇA PARA MENORES DE IDADE:
  // - Financeiro (Boletos/Pix/IR): SOMENTE Responsável (NUNCA o estudante!)
  // - Secretaria Digital (Atestados, Transferência, Protocolos): SOMENTE Responsável
  //   (para Estudante do Ensino Médio/Técnico, libera apenas emissão básica de Declaração/Frequência)
  const podeVerFinanceiro = isResponsavel && modulos.moduloParticularAtivo;
  const podeVerBeneficios = modulos.moduloPublicaAtivo;
  const podeVerSecretaria = isResponsavel || (isEstudante && isMedioTecnico);
  const podeAbrirProtocolos = isResponsavel;

  // Se alternar para Estudante estando em aba restrita, volta para "hoje"
  useEffect(() => {
    if (aba === "secretaria" && !podeVerSecretaria) setAba("hoje");
    if (aba === "fin_benef" && !podeVerFinanceiro && !podeVerBeneficios) setAba("hoje");
  }, [aba, podeVerSecretaria, podeVerFinanceiro, podeVerBeneficios]);

  const qtdPeriodos =
    modulos.regimeLetivo === "semestral" ? 2 : modulos.regimeLetivo === "trimestral" ? 3 : 4;
  const sigPer =
    modulos.regimeLetivo === "semestral" ? "S" : modulos.regimeLetivo === "trimestral" ? "T" : "B";

  // Dados filtrados para o estudante ativo
  const gradeAluno = useMemo(
    () => gradeHoraria.filter((g) => String(g.turma_id) === String(alunoAtual?.turma_id)),
    [gradeHoraria, alunoAtual?.turma_id]
  );
  const aulasHoje = useMemo(
    () => gradeAluno.filter((g) => Number(g.dia_semana) === diaSemanaHoje),
    [gradeAluno, diaSemanaHoje]
  );
  const boletimAlunoAno = useMemo(
    () =>
      boletins.filter(
        (b) => String(b.aluno_id) === String(alunoAtual?.id) && Number(b.ano_letivo) === anoAtual
      ),
    [boletins, alunoAtual?.id, anoAtual]
  );
  const historicoPorAno = useMemo(() => {
    const map = new Map<number, any[]>();
    for (const b of boletins) {
      if (String(b.aluno_id) !== String(alunoAtual?.id)) continue;
      const y = Number(b.ano_letivo || anoAtual);
      const list = map.get(y) || [];
      list.push(b);
      map.set(y, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [boletins, alunoAtual?.id, anoAtual]);

  const diariosInfAluno = useMemo(
    () => diariosInfantis.filter((d) => String(d.aluno_id) === String(alunoAtual?.id)),
    [diariosInfantis, alunoAtual?.id]
  );
  const provasAluno = useMemo(
    () => provasLocais.filter((p) => String(p.aluno_id) === String(alunoAtual?.id)),
    [provasLocais, alunoAtual?.id]
  );
  const materiaisAluno = useMemo(
    () => materiais.filter((m) => String(m.turma_id) === String(alunoAtual?.turma_id)),
    [materiais, alunoAtual?.turma_id]
  );
  const eventosAluno = useMemo(
    () =>
      eventosCalendario.filter(
        (ev) =>
          String(ev.escola_id) === String(alunoAtual?.escola_id) &&
          (!ev.turma_id || String(ev.turma_id) === String(alunoAtual?.turma_id)) &&
          (!ev.aluno_id || String(ev.aluno_id) === String(alunoAtual?.id))
      ),
    [eventosCalendario, alunoAtual?.escola_id, alunoAtual?.turma_id, alunoAtual?.id]
  );
  const cobrancasAluno = useMemo(
    () => cobrancas.filter((c) => String(c.aluno_id) === String(alunoAtual?.id)),
    [cobrancas, alunoAtual?.id]
  );
  const docsAluno = useMemo(
    () => docsLocais.filter((d) => String(d.aluno_id) === String(alunoAtual?.id)),
    [docsLocais, alunoAtual?.id]
  );
  const protocolosAluno = useMemo(
    () => protocolosLocais.filter((p) => String(p.aluno_id) === String(alunoAtual?.id)),
    [protocolosLocais, alunoAtual?.id]
  );
  const beneficioAluno = useMemo(
    () => beneficiosPublicos.find((b) => String(b.aluno_id) === String(alunoAtual?.id)) || null,
    [beneficiosPublicos, alunoAtual?.id]
  );

  // Frequência & Regra Legal LDB (75% mínimo)
  const freqResumo = useMemo(() => {
    const presAl = presencas.filter((p) => String(p.aluno_id) === String(alunoAtual?.id));
    const faltAl = faltas.filter((f) => String(f.aluno_id) === String(alunoAtual?.id));

    const presencasQtd = presAl.filter((p) => p.status === "presente" || p.status === "atraso").length;
    const faltasPres = presAl.filter((p) => p.status === "falta").length;
    const faltasJustPres = presAl.filter((p) => p.status === "justificada").length;

    const faltasReg = faltAl
      .filter((f) => f.tipo === "falta")
      .reduce((acc, f) => acc + Number(f.aulas_perdidas || 1), 0);
    const faltasJustReg = faltAl
      .filter((f) => f.tipo === "falta_justificada" || f.tipo === "abono")
      .reduce((acc, f) => acc + Number(f.aulas_perdidas || 1), 0);

    const faltasNaoJust = Math.max(faltasPres, faltasReg);
    const faltasJust = Math.max(faltasJustPres, faltasJustReg);
    const totalAulasPrevistas = Math.max(200, presencasQtd + faltasNaoJust + faltasJust);
    const maxFaltasLegal = Math.floor(totalAulasPrevistas * 0.25);
    const saldoFaltas = Math.max(0, maxFaltasLegal - faltasNaoJust);

    const baseReal = presencasQtd + faltasNaoJust + faltasJust;
    const percentual =
      baseReal === 0
        ? 100
        : Math.max(0, Math.min(100, Math.round(((baseReal - faltasNaoJust) / baseReal) * 100)));
    const pctFaltas = 100 - percentual;

    return {
      totalRegistros: baseReal,
      presencas: presencasQtd,
      faltasNaoJustificadas: faltasNaoJust,
      faltasJustificadas: faltasJust,
      percentualPresenca: percentual,
      pctFaltas,
      maxFaltasLegal,
      saldoFaltas,
      listaFaltas: faltAl,
    };
  }, [presencas, faltas, alunoAtual?.id]);

  const mediaGeral = useMemo(() => {
    const vals = boletimAlunoAno
      .map((b) => (b.media_final === null || b.media_final === undefined ? null : Number(b.media_final)))
      .filter((v): v is number => v !== null && !Number.isNaN(v));
    if (vals.length === 0) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  }, [boletimAlunoAno]);

  // --- ENVIO DE TRABALHO PELO ESTUDANTE ---
  async function enviarEntregaTarefa(prova: any, file: File | null) {
    if (!file || !alunoAtual?.id || !isEstudante) return;
    setSubindoTarefaId(prova.id);
    try {
      const up = await uploadVerticeDocumento("institucional", alunoAtual.id, file);
      if (!up.secureUrl) {
        alert("Erro ao enviar arquivo da tarefa. Tente novamente.");
        return;
      }
      const agora = new Date().toISOString();
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escola_provas_trabalhos")
        .update({
          arquivo_entrega_aluno_url: up.secureUrl,
          entregue_em: agora,
          status_entrega: prova.nota !== null && prova.nota !== undefined ? "avaliado" : "entregue",
        })
        .eq("id", prova.id);

      if (error) {
        alert("Não foi possível registrar a entrega: " + error.message);
        return;
      }

      setProvasLocais((prev) =>
        prev.map((x) =>
          x.id === prova.id
            ? {
                ...x,
                arquivo_entrega_aluno_url: up.secureUrl,
                entregue_em: agora,
                status_entrega: x.nota !== null && x.nota !== undefined ? "avaliado" : "entregue",
              }
            : x
        )
      );
      notify(`Tarefa "${prova.titulo}" entregue ao professor!`);
    } finally {
      setSubindoTarefaId(null);
    }
  }

  // --- AUTOATENDIMENTO PDF + QR CODE ---
  async function emitirAutoatendimentoPdf(tipoDoc: TipoDocumentoEscolar) {
    if (!alunoAtual || !escolaAtual || !podeVerSecretaria) return;
    if (isEstudante && !["declaracao_matricula", "atestado_frequencia"].includes(tipoDoc)) {
      notify("Este documento só pode ser emitido pelo responsável legal.");
      return;
    }

    setSalvando(true);
    try {
      const codigo = gerarCodigoAutenticidadeDocumento();
      const titulo = rotuloTipoDocumento(tipoDoc);

      let pagamentosIr: any = undefined;
      if (tipoDoc === "informe_rendimentos_ir") {
        const pagasAno = cobrancasAluno.filter(
          (c) =>
            c.status === "pago" &&
            (String(c.competencia || "").includes(String(anoAtual)) ||
              String(c.pago_em || "").startsWith(String(anoAtual)))
        );
        const totalPago = pagasAno.reduce((acc, c) => acc + Number(c.valor || 0), 0);
        pagamentosIr = {
          anoCalendario: anoAtual,
          responsavelNome: alunoAtual.responsavel_1 || userName,
          responsavelCpf: alunoAtual.responsavel_1_cpf || "",
          parcelas: pagasAno.map((c) => ({
            competencia: c.competencia || `${anoAtual}`,
            descricao: c.descricao || "Mensalidade Escolar",
            pago_em: c.pago_em,
            valor: Number(c.valor || 0),
          })),
          totalPago,
        };
      }

      const resumoPublico =
        tipoDoc === "atestado_frequencia" || tipoDoc === "atestado_beneficio_social"
          ? `Frequência apurada: ${freqResumo.percentualPresenca}% (${freqResumo.faltasNaoJustificadas} falta(s))`
          : tipoDoc === "historico_escolar"
          ? `Histórico simplificado (${boletimAlunoAno.length} disciplina(s) em ${anoAtual})`
          : tipoDoc === "informe_rendimentos_ir"
          ? `Informe Anual IR ${anoAtual} — autoatendimento`
          : `Matrícula ativa em ${anoAtual} (Autoatendimento Digital)`;

      const snapshot = {
        escola_nome: escolaAtual.nome,
        escola_razao_social: escolaAtual.razao_social || null,
        escola_cnpj: escolaAtual.cnpj || null,
        escola_inep: escolaAtual.codigo_inep || null,
        aluno_nome: alunoAtual.nome,
        aluno_ra: alunoAtual.ra_matricula || null,
        aluno_turma: alunoAtual.ano_escolar || null,
        ano_letivo: String(anoAtual),
        resumo_publico: resumoPublico,
        frequencia: freqResumo,
        boletim: boletimAlunoAno,
        pagamentos_ir: pagamentosIr,
        nis_beneficio: beneficioAluno?.nis_beneficio_social || "",
      };

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_documentos_emitidos")
        .insert({
          escola_id: escolaAtual.id,
          aluno_id: alunoAtual.id,
          tipo_documento: tipoDoc,
          codigo_autenticidade: codigo,
          titulo,
          dados_snapshot: snapshot,
          emitido_por: userId,
          emitido_por_nome: "Secretaria Digital (Autoatendimento)",
          valido: true,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao emitir documento: " + error.message);
        return;
      }
      if (data) setDocsLocais((prev) => [data, ...prev]);

      abrirPdfDocumentoEscolar({
        codigoAutenticidade: codigo,
        tipoDocumento: tipoDoc,
        titulo,
        escola: escolaAtual,
        aluno: alunoAtual,
        anoLetivo: anoAtual,
        emitidoPorNome: "Secretaria Digital (Autoatendimento)",
        emitidoEmIso: data?.emitido_em,
        frequenciaInfo: freqResumo,
        boletimLinhas: boletimAlunoAno,
        pagamentosIr,
        nisBeneficio: beneficioAluno?.nis_beneficio_social || "",
      });

      notify(`${titulo} emitido com código ${codigo}!`);
    } finally {
      setSalvando(false);
    }
  }

  // --- PROTOCOLOS & ATESTADOS MÉDICOS (EXCLUSIVO RESPONSÁVEL) ---
  async function enviarProtocolo(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual || !escolaAtual || !protForm.titulo.trim() || !podeAbrirProtocolos) return;
    setSalvando(true);
    try {
      let anexoUrl: string | null = null;
      if (anexoProt) {
        const up = await uploadVerticeDocumento("institucional", alunoAtual.id, anexoProt);
        if (up.secureUrl) anexoUrl = up.secureUrl;
      }

      const numProt = `PROT-${anoAtual}-${Math.floor(1000 + Math.random() * 9000)}`;
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_protocolos")
        .insert({
          numero_protocolo: numProt,
          escola_id: escolaAtual.id,
          aluno_id: alunoAtual.id,
          tipo_solicitacao: protForm.tipo_solicitacao,
          titulo: protForm.titulo.trim(),
          descricao: protForm.descricao.trim(),
          data_referencia: protForm.data_referencia || null,
          anexo_url: anexoUrl,
          status: "aberto",
          solicitante_id: userId,
          solicitante_nome: userName,
        })
        .select("*")
        .single();

      if (error) {
        alert("Não foi possível enviar a solicitação: " + error.message);
        return;
      }

      if (data) setProtocolosLocais((prev) => [data, ...prev]);
      setProtForm({
        tipo_solicitacao: "justificativa_falta",
        titulo: "",
        descricao: "",
        data_referencia: new Date().toISOString().slice(0, 10),
      });
      setAnexoProt(null);
      notify(`Protocolo ${numProt} enviado à Secretaria Escolar!`);
    } finally {
      setSalvando(false);
    }
  }

  // --- ATUALIZAR CONTATOS (EXCLUSIVO RESPONSÁVEL) ---
  async function salvarContatos(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual || !isResponsavel) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_portal_atualizar_contato_aluno", {
        p_aluno_id: alunoAtual.id,
        p_telefone: contatoEdit.telefone,
        p_email: contatoEdit.email,
      });
      if (error || !data?.ok) {
        alert(data?.erro || error?.message || "Erro ao atualizar contatos.");
        return;
      }
      notify("Telefone e e-mail de contato atualizados!");
    } finally {
      setSalvando(false);
    }
  }

  if (!alunoAtual) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F6F8] p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs shadow-sm space-y-3">
          <GraduationCap className="mx-auto h-10 w-10 text-[#2D6A4F]" />
          <h1 className="text-base font-extrabold text-[#1B3A36]">
            Nenhum estudante vinculado a esta conta
          </h1>
          <p className="text-slate-600">
            Solicite à Secretaria da escola a vinculação do seu CPF ou RA à matrícula escolar.
          </p>
          <button
            type="button"
            onClick={handleSair}
            className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white"
          >
            Voltar ao Login
          </button>
        </div>
      </main>
    );
  }

  const pendentesFin = cobrancasAluno.filter(
    (c) => c.status === "pendente" || c.status === "atrasado"
  ).length;
  const tarefasPendentes = provasAluno.filter(
    (p) => p.status_entrega === "pendente" && (p.nota === null || p.nota === undefined)
  ).length;

  // MENU ADAPTADO AO PERFIL (RESPONSÁVEL vs ESTUDANTE) E À ESCOLA (PARTICULAR vs PÚBLICA)
  const navAbas = [
    { id: "hoje" as const, label: "Início", icon: Home, show: true },
    {
      id: "academico" as const,
      label: isInfantil ? "Diário Infantil" : "Boletim & Grade",
      icon: isInfantil ? Baby : GraduationCap,
      show: true,
    },
    {
      id: "sala" as const,
      label: isResponsavel ? "Tarefas & Materiais" : "Sala Virtual",
      icon: BookOpen,
      badge: tarefasPendentes,
      show: !isInfantil || provasAluno.length > 0 || materiaisAluno.length > 0,
    },
    {
      id: "secretaria" as const,
      label: "Secretaria",
      icon: FileCheck2,
      show: podeVerSecretaria,
    },
    {
      id: "fin_benef" as const,
      label: podeVerFinanceiro ? "Financeiro" : isResponsavel ? "Benefícios" : "Merenda & Ônibus",
      icon: podeVerFinanceiro ? Wallet : Bus,
      badge: podeVerFinanceiro ? pendentesFin : 0,
      show: podeVerFinanceiro || podeVerBeneficios,
    },
    {
      id: "perfil" as const,
      label: isResponsavel ? "Minha Família" : "Meu Perfil",
      icon: isResponsavel ? Users : UserRound,
      show: true,
    },
  ].filter((x) => x.show);

  const qrCarteirinhaUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(
    `VERTICE-CARTEIRINHA|RA:${alunoAtual.ra_matricula || alunoAtual.id}|ESCOLA:${escolaAtual?.nome || ""}|ANO:${anoAtual}`
  )}`;

  const primeiroNomeAluno = formatarNomeProprioPtBr(alunoAtual.nome).split(" ")[0];

  return (
    <div className="min-h-screen bg-[#F3F6F8] pb-20 md:pb-10 text-xs text-slate-800">
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl md:bottom-5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* HEADER COM IDENTIDADE DISTINTA: PORTAL DO RESPONSÁVEL vs PORTAL DO ESTUDANTE */}
      <header
        className="sticky top-0 z-30 text-white shadow-sm"
        style={{
          background: isResponsavel
            ? "linear-gradient(90deg, #1F3F7A 0%, #26548C 55%, #1B3A36 100%)"
            : "linear-gradient(90deg, #1B3A36 0%, #244F49 55%, #1F3F7A 100%)",
        }}
      >
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white px-2.5 py-1 shadow-2xs">
              <VerticeLogo variant="plain" size="sm" />
            </div>

            {isResponsavel ? (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  Portal da Família / Responsável • {escolaAtual?.nome || alunoAtual.escola || "Escola"}
                </p>
                <h1 className="text-base font-extrabold leading-tight sm:text-lg">
                  Olá, {userName}!
                </h1>
                <p className="text-[10.5px] text-sky-100/90">
                  Acompanhando:{" "}
                  <strong className="text-white">{formatarNomeProprioPtBr(alunoAtual.nome)}</strong> •{" "}
                  {alunoAtual.ano_escolar || "Turma"} • RA{" "}
                  <span className="font-mono">{alunoAtual.ra_matricula || "—"}</span>
                </p>
              </div>
            ) : (
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Portal do Estudante • {escolaAtual?.nome || alunoAtual.escola || "Escola"}
                </p>
                <h1 className="text-base font-extrabold leading-tight sm:text-lg">
                  Olá, {primeiroNomeAluno}!
                </h1>
                <p className="text-[10.5px] text-emerald-100/90">
                  {alunoAtual.ano_escolar || "Turma"} • RA:{" "}
                  <strong className="font-mono">{alunoAtual.ra_matricula || "—"}</strong>
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isMaster && (
              <div className="inline-flex rounded-xl border border-white/20 bg-black/20 p-0.5 text-[10.5px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setModoMasterPreview("responsavel")}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 ${
                    modoMasterPreview === "responsavel" ? "bg-white text-[#1F3F7A]" : "text-white/80"
                  }`}
                >
                  Visão Pais
                </button>
                <button
                  type="button"
                  onClick={() => setModoMasterPreview("aluno")}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 ${
                    modoMasterPreview === "aluno" ? "bg-white text-[#1B3A36]" : "text-white/80"
                  }`}
                >
                  Visão Aluno
                </button>
              </div>
            )}

            {/* SELETOR DE FILHO (RESPONSÁVEL COM 2+ FILHOS OU MASTER) */}
            {alunos.length > 1 && (isResponsavel || isMaster) && (
              <div className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-2.5 py-1.5">
                <span className="hidden text-[10px] font-bold text-amber-200 sm:inline">
                  Filho(a):
                </span>
                <select
                  value={alunoAtual.id}
                  onChange={(e) => selecionarFilho(e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-white outline-none cursor-pointer"
                  title="Alternar filho(a)"
                >
                  {alunos.map((a) => (
                    <option key={a.id} value={a.id} className="text-slate-900">
                      {formatarNomeProprioPtBr(a.nome)} ({a.ano_escolar || "Turma"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => setModalCarteirinha(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 font-extrabold text-white hover:bg-white/25"
            >
              <IdCard className="h-4 w-4 text-emerald-300" />
              <span className="hidden sm:inline">Carteirinha</span>
            </button>

            <button
              type="button"
              onClick={handleSair}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/10 px-3 py-2 font-bold text-white/90 hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Navegação Desktop */}
        <nav className="hidden border-t border-white/10 bg-black/15 md:block">
          <div className="mx-auto flex max-w-[1280px] gap-1 px-6 py-1.5">
            {navAbas.map((it) => {
              const Icon = it.icon;
              const ativo = aba === it.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setAba(it.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-extrabold transition ${
                    ativo
                      ? "bg-white text-[#1B3A36] shadow-xs"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {it.label}
                  {typeof it.badge === "number" && it.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                        ativo ? "bg-amber-100 text-amber-900" : "bg-amber-400 text-[#1F3F7A]"
                      }`}
                    >
                      {it.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="mx-auto max-w-[1280px] space-y-5 px-4 py-5 sm:px-6">
        {/* Banner de seleção rápida entre filhos no topo para Responsáveis com 2+ filhos */}
        {isResponsavel && alunos.length > 1 && !isMaster && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5A94D4]/30 bg-white px-4 py-3 shadow-2xs">
            <span className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
              <Users className="h-4 w-4 text-[#5A94D4]" />
              Seus filhos matriculados:
            </span>
            <div className="flex flex-wrap gap-2">
              {alunos.map((filho) => {
                const sel = String(filho.id) === String(alunoAtual.id);
                return (
                  <button
                    key={filho.id}
                    type="button"
                    onClick={() => selecionarFilho(filho.id)}
                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                      sel
                        ? "bg-[#1F3F7A] text-white shadow-xs"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-[#EAF2FB]"
                    }`}
                  >
                    {formatarNomeProprioPtBr(filho.nome)} • {filho.ano_escolar || "Turma"}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 1: INÍCIO ("HOJE")                                            */}
        {/* ================================================================= */}
        {aba === "hoje" && (
          <div className="space-y-5">
            {/* Indicadores Rápidos */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {isInfantil ? (
                <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">
                    Diário de Bordo de {primeiroNomeAluno}
                  </p>
                  {diariosInfAluno[0] ? (
                    <>
                      <p className="mt-1 text-base font-extrabold text-[#1B3A36]">
                        {ROTULOS_INFANTIL[diariosInfAluno[0].humor] || diariosInfAluno[0].humor} •{" "}
                        {ROTULOS_INFANTIL[diariosInfAluno[0].alimentacao] || diariosInfAluno[0].alimentacao}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {new Date(diariosInfAluno[0].data_registro + "T12:00:00").toLocaleDateString("pt-BR")}{" "}
                        • Sono: {ROTULOS_INFANTIL[diariosInfAluno[0].sono] || diariosInfAluno[0].sono}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-sm font-bold text-slate-500">
                      Aguardando preenchimento de hoje
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">
                    Média Geral ({anoAtual})
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">
                    {mediaGeral === null ? "—" : mediaGeral.toFixed(1)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {boletimAlunoAno.length} disciplina(s) • Regime {modulos.regimeLetivo}
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <p className="text-[10px] font-extrabold uppercase text-slate-400">
                  Frequência Global (Mín. LDB 75%)
                </p>
                <p
                  className={`mt-1 text-2xl font-extrabold ${
                    freqResumo.percentualPresenca >= 85
                      ? "text-emerald-700"
                      : freqResumo.percentualPresenca >= 75
                      ? "text-amber-700"
                      : "text-rose-700"
                  }`}
                >
                  {freqResumo.percentualPresenca}%
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {freqResumo.faltasNaoJustificadas} falta(s) não justificada(s) • Margem restante:{" "}
                  <strong>{freqResumo.saldoFaltas}</strong>
                </p>
              </div>

              {/* 3º Card muda completamente entre Responsável Particular, Responsável Pública e Estudante! */}
              {podeVerFinanceiro ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">
                    Financeiro (Responsável)
                  </p>
                  <p
                    className={`mt-1 text-xl font-extrabold ${
                      pendentesFin > 0 ? "text-amber-700" : "text-emerald-700"
                    }`}
                  >
                    {pendentesFin > 0 ? `${pendentesFin} parcela(s) em aberto` : "Mensalidades em dia"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAba("fin_benef")}
                    className="mt-1 cursor-pointer text-[11px] font-extrabold text-[#1F3F7A] hover:underline"
                  >
                    Ver boletos, Pix e Informe IR →
                  </button>
                </div>
              ) : podeVerBeneficios ? (
                <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">
                    {isResponsavel ? "Benefícios (Rede Pública)" : "Merenda & Transporte"}
                  </p>
                  <p className="mt-1 text-base font-extrabold text-[#1B3A36]">
                    Merenda: {beneficioAluno?.usa_merenda !== false ? "Ativa" : "Não"} • Transp.:{" "}
                    {beneficioAluno?.usa_transporte_escolar ? "Sim" : "Não"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAba("fin_benef")}
                    className="mt-1 cursor-pointer text-[11px] font-extrabold text-[#2D6A4F] hover:underline"
                  >
                    Ver detalhes →
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">
                    Tarefas &amp; Provas
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#1F3F7A]">
                    {tarefasPendentes > 0
                      ? `${tarefasPendentes} tarefa(s) pendente(s)`
                      : "Tudo entregue em dia!"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAba("sala")}
                    className="mt-1 cursor-pointer text-[11px] font-extrabold text-[#1F3F7A] hover:underline"
                  >
                    Abrir Sala Virtual →
                  </button>
                </div>
              )}
            </div>

            {/* Atalhos Rápidos filtrados por papel */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  setAba("academico");
                  setSubAcad("boletim");
                }}
                className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
              >
                {isInfantil ? (
                  <Baby className="h-5 w-5 text-[#2D6A4F]" />
                ) : (
                  <GraduationCap className="h-5 w-5 text-[#2D6A4F]" />
                )}
                <span>{isInfantil ? "Diário Infantil" : "Boletim & Notas"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAba("academico");
                  setSubAcad("frequencia");
                }}
                className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
              >
                <Clock className="h-5 w-5 text-[#1F3F7A]" />
                <span>Faltas &amp; Frequência</span>
              </button>

              {isEstudante ? (
                <button
                  type="button"
                  onClick={() => setAba("sala")}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
                >
                  <BookOpen className="h-5 w-5 text-emerald-700" />
                  <span>Enviar Tarefas</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => emitirAutoatendimentoPdf("declaracao_matricula")}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
                >
                  <FileCheck2 className="h-5 w-5 text-emerald-700" />
                  <span>Declaração Matrícula</span>
                </button>
              )}

              {podeVerFinanceiro ? (
                <button
                  type="button"
                  onClick={() => setAba("fin_benef")}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
                >
                  <Wallet className="h-5 w-5 text-amber-600" />
                  <span>Boletos / Pix</span>
                </button>
              ) : isResponsavel ? (
                <button
                  type="button"
                  onClick={() => setAba("secretaria")}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
                >
                  <Send className="h-5 w-5 text-[#1F3F7A]" />
                  <span>Enviar Atestado</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAba("academico");
                    setSubAcad("grade");
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 font-extrabold text-[#1B3A36] shadow-2xs hover:bg-emerald-50/50"
                >
                  <Calendar className="h-5 w-5 text-[#2D6A4F]" />
                  <span>Grade Horária</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                    <Clock className="h-4 w-4 text-[#2D6A4F]" />
                    Aulas de Hoje ({DIAS_SEM_PT.find((d) => d.id === diaSemanaHoje)?.nome})
                  </h2>
                  {!isInfantil && (
                    <button
                      type="button"
                      onClick={() => {
                        setAba("academico");
                        setSubAcad("grade");
                      }}
                      className="cursor-pointer font-extrabold text-[#1F3F7A] hover:underline"
                    >
                      Ver semana completa →
                    </button>
                  )}
                </div>

                {aulasHoje.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-400">
                    Nenhuma aula cadastrada na grade de hoje para {turmaAtual?.nome || "esta turma"}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {aulasHoje.map((au) => (
                      <div
                        key={au.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/65 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="rounded-lg bg-[#1B3A36] px-2.5 py-1 font-mono text-[11px] font-extrabold text-white">
                            {hhmm(au.horario_inicio)}–{hhmm(au.horario_fim)}
                          </span>
                          <div>
                            <p className="font-extrabold text-[#1F3F7A]">{au.disciplina_nome}</p>
                            <p className="text-[10.5px] text-slate-500">
                              {au.professor_nome}
                              {au.sala ? ` • ${au.sala}` : ""}
                            </p>
                          </div>
                        </div>
                        {au.link_aula_online && (
                          <a
                            href={au.link_aula_online}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 font-extrabold text-[#1F3F7A]"
                          >
                            <Link2 className="h-3 w-3" /> Aula Online
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5 space-y-3">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                  <Calendar className="h-4 w-4 text-[#2D6A4F]" />
                  Mural de Avisos &amp; Calendário ({eventosAluno.length})
                </h2>

                {eventosAluno.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-400">
                    Nenhum aviso ou evento escolar publicado no momento.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {eventosAluno.slice(0, 6).map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-emerald-200/70 bg-emerald-50/35 p-3 space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-[#2D6A4F] border border-emerald-200">
                            {ev.tipo || "aviso"}
                          </span>
                          <span className="text-[10.5px] font-extrabold text-[#1B3A36]">
                            {ev.data_evento
                              ? new Date(ev.data_evento + "T12:00:00").toLocaleDateString("pt-BR")
                              : ""}
                            {ev.horario ? ` • ${ev.horario}` : ""}
                          </span>
                        </div>
                        <p className="font-extrabold text-[#1B3A36]">{ev.titulo}</p>
                        {ev.descricao && (
                          <p className="text-[11px] text-slate-600">{ev.descricao}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 2: ACADÊMICO (INFANTIL vs FUNDAMENTAL/MÉDIO)                  */}
        {/* ================================================================= */}
        {aba === "academico" && (
          <div className="space-y-4">
            {isInfantil ? (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 space-y-3">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                    <Baby className="h-4 w-4 text-[#2D6A4F]" />
                    Diário de Bordo Infantil — {primeiroNomeAluno} ({diariosInfAluno.length})
                  </h2>
                  {diariosInfAluno.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                      Nenhum registro diário publicado pela professora ainda.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {diariosInfAluno.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-2xl border border-emerald-200/80 bg-emerald-50/25 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#1B3A36]">
                              {new Date(d.data_registro + "T12:00:00").toLocaleDateString("pt-BR", {
                                weekday: "long",
                                day: "2-digit",
                                month: "long",
                              })}
                            </span>
                            <span className="text-[10.5px] font-bold text-slate-500">
                              Por {d.registrado_por_nome || "Professora"}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            <div className="rounded-xl bg-white p-2.5 border border-slate-200">
                              <span className="text-[9.5px] font-bold uppercase text-slate-400">
                                Alimentação
                              </span>
                              <p className="font-extrabold text-[#1B3A36]">
                                {ROTULOS_INFANTIL[d.alimentacao] || d.alimentacao}
                              </p>
                            </div>
                            <div className="rounded-xl bg-white p-2.5 border border-slate-200">
                              <span className="text-[9.5px] font-bold uppercase text-slate-400">
                                Sono
                              </span>
                              <p className="font-extrabold text-[#1B3A36]">
                                {ROTULOS_INFANTIL[d.sono] || d.sono}
                              </p>
                            </div>
                            <div className="rounded-xl bg-white p-2.5 border border-slate-200">
                              <span className="text-[9.5px] font-bold uppercase text-slate-400">
                                Higiene
                              </span>
                              <p className="font-extrabold text-[#1B3A36]">
                                {ROTULOS_INFANTIL[d.higiene_evacuacao] || d.higiene_evacuacao}
                              </p>
                            </div>
                            <div className="rounded-xl bg-white p-2.5 border border-slate-200">
                              <span className="text-[9.5px] font-bold uppercase text-slate-400">
                                Humor
                              </span>
                              <p className="font-extrabold text-[#1B3A36]">
                                {ROTULOS_INFANTIL[d.humor] || d.humor}
                              </p>
                            </div>
                          </div>
                          {d.recado_pais && (
                            <div className="rounded-xl bg-white p-3 border border-emerald-200 text-[11.5px] text-slate-700">
                              <strong>Recado da professora:</strong> {d.recado_pais}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5 space-y-3">
                  <h2 className="text-sm font-extrabold text-[#1B3A36]">
                    Parecer Descritivo de Desenvolvimento ({anoAtual})
                  </h2>
                  {boletimAlunoAno.filter((b) => b.parecer_descritivo).length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                      O parecer descritivo do período aparecerá aqui assim que for consolidado pela professora.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {boletimAlunoAno
                        .filter((b) => b.parecer_descritivo)
                        .map((b) => (
                          <div
                            key={b.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5"
                          >
                            <p className="font-extrabold text-[#1F3F7A]">{b.disciplina}</p>
                            <p className="whitespace-pre-line text-[11.5px] leading-relaxed text-slate-700">
                              {b.parecer_descritivo}
                            </p>
                          </div>
                        ))}
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "boletim" as const, label: `Boletim & Notas (${anoAtual})` },
                    { id: "grade" as const, label: "Grade Horária (Seg–Sáb)" },
                    { id: "frequencia" as const, label: `Frequência & Faltas (${freqResumo.percentualPresenca}%)` },
                    { id: "historico" as const, label: "Histórico Escolar" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSubAcad(s.id)}
                      className={`cursor-pointer rounded-xl px-4 py-2 font-extrabold transition ${
                        subAcad === s.id
                          ? "bg-[#1B3A36] text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {subAcad === "boletim" && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-[#1B3A36]">
                        Boletim Escolar de {primeiroNomeAluno} ({anoAtual} • Regime {modulos.regimeLetivo})
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Clique em qualquer disciplina para ver avaliações parciais, pesos e simulação de média.
                      </p>
                    </div>

                    {boletimAlunoAno.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                        Nenhuma nota lançada no boletim de {anoAtual} ainda.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {boletimAlunoAno.map((b) => {
                          const expandida = materiaExpandida === b.id;
                          const notasParciais = provasAluno.filter(
                            (p) =>
                              String(p.disciplina || "").toLowerCase() ===
                              String(b.disciplina || "").toLowerCase()
                          );
                          const notasLancadas = [b.nota_b1, b.nota_b2, b.nota_b3, b.nota_b4]
                            .slice(0, qtdPeriodos)
                            .map((v) => (v === null || v === undefined ? null : Number(v)))
                            .filter((v): v is number => v !== null && !Number.isNaN(v));
                          const somaAtual = notasLancadas.reduce((a, c) => a + c, 0);
                          const faltaPeriodos = Math.max(0, qtdPeriodos - notasLancadas.length);
                          const precisaProximo =
                            faltaPeriodos > 0
                              ? Math.max(0, Math.round(((6 * qtdPeriodos - somaAtual) / faltaPeriodos) * 10) / 10)
                              : null;

                          const corStatus =
                            b.situacao === "aprovado"
                              ? "bg-emerald-100 text-emerald-800"
                              : b.situacao === "recuperacao"
                              ? "bg-amber-100 text-amber-900"
                              : b.situacao === "reprovado"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-[#EAF2FB] text-[#1F3F7A]";

                          return (
                            <div
                              key={b.id}
                              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/45"
                            >
                              <button
                                type="button"
                                onClick={() => setMateriaExpandida(expandida ? null : b.id)}
                                className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 text-left hover:bg-slate-50/80"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-extrabold text-[#1B3A36]">
                                    {b.disciplina}
                                  </span>
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${corStatus}`}>
                                    {b.situacao || "Em curso"}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {[b.nota_b1, b.nota_b2, b.nota_b3, b.nota_b4]
                                    .slice(0, qtdPeriodos)
                                    .map((v, i) => (
                                      <span
                                        key={i}
                                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700"
                                      >
                                        {sigPer}{i + 1}: <strong>{v ?? "—"}</strong>
                                      </span>
                                    ))}
                                  <span className="rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[11px] font-extrabold text-white">
                                    Média: {b.media_final ?? "—"}
                                    {b.mencao_final ? ` (${b.mencao_final})` : ""}
                                  </span>
                                  {expandida ? (
                                    <ChevronUp className="h-4 w-4 text-slate-400" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4 text-slate-400" />
                                  )}
                                </div>
                              </button>

                              {expandida && (
                                <div className="border-t border-slate-200 bg-slate-50/75 p-4 space-y-3">
                                  {precisaProximo !== null && (
                                    <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] font-bold text-[#1F3F7A]">
                                      <Calculator className="h-4 w-4 shrink-0" />
                                      <span>
                                        Simulador (meta 6,0):{" "}
                                        {precisaProximo <= 0
                                          ? "Pontuação mínima do ano já atingida nesta disciplina!"
                                          : precisaProximo > 10
                                          ? `Atenção: média necessária de ${precisaProximo.toFixed(1)} nos próximos ${faltaPeriodos} período(s).`
                                          : `Precisa de média ${precisaProximo.toFixed(1)} nos próximos ${faltaPeriodos} período(s) para fechar com 6,0.`}
                                      </span>
                                    </div>
                                  )}

                                  <p className="text-[10.5px] font-extrabold uppercase text-slate-500">
                                    Avaliações Parciais &amp; Pesos ({notasParciais.length})
                                  </p>
                                  {notasParciais.length === 0 ? (
                                    <p className="text-[11px] text-slate-500">
                                      Nenhuma avaliação parcial detalhada registrada ainda.
                                    </p>
                                  ) : (
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                      {notasParciais.map((np) => (
                                        <div
                                          key={np.id}
                                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
                                        >
                                          <div>
                                            <p className="font-extrabold text-[#1B3A36]">{np.titulo}</p>
                                            <p className="text-[10px] text-slate-500">
                                              {np.bimestre} • {np.tipo} • Peso {np.peso || 1} • Máx {np.valor_maximo || 10}
                                            </p>
                                          </div>
                                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-extrabold text-emerald-800 border border-emerald-200">
                                            {np.nota ?? "Pendente"}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {subAcad === "grade" && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                    <h2 className="text-sm font-extrabold text-[#1B3A36]">
                      Grade Horária Semanal — {turmaAtual?.nome || alunoAtual.ano_escolar}
                    </h2>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
                      {DIAS_SEM_PT.map((dia) => {
                        const aulasD = gradeAluno.filter((g) => Number(g.dia_semana) === dia.id);
                        return (
                          <div
                            key={dia.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/55 p-2.5 space-y-2"
                          >
                            <p className="border-b border-slate-200 pb-1 text-center font-extrabold uppercase text-[#1B3A36]">
                              {dia.curto}
                            </p>
                            {aulasD.length === 0 ? (
                              <p className="py-4 text-center text-[10.5px] text-slate-400">Sem aulas</p>
                            ) : (
                              aulasD.map((a) => (
                                <div
                                  key={a.id}
                                  className="rounded-lg border border-emerald-200/80 bg-white p-2 space-y-0.5"
                                >
                                  <p className="font-mono text-[10px] font-extrabold text-[#2D6A4F]">
                                    {hhmm(a.horario_inicio)}–{hhmm(a.horario_fim)}
                                  </p>
                                  <p className="font-extrabold text-[#1F3F7A]">{a.disciplina_nome}</p>
                                  <p className="text-[10px] text-slate-600">{a.professor_nome}</p>
                                  {a.sala && (
                                    <p className="text-[9.5px] font-bold text-emerald-800">{a.sala}</p>
                                  )}
                                  {a.link_aula_online && (
                                    <a
                                      href={a.link_aula_online}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 text-[9.5px] font-extrabold text-[#1F3F7A] hover:underline"
                                    >
                                      <Link2 className="h-2.5 w-2.5" /> Entrar online
                                    </a>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {subAcad === "frequencia" && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-[#1B3A36]">
                          Controle de Frequência &amp; Limite Legal (LDB — 75% mínimo)
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          {isResponsavel
                            ? "Caso haja atestado médico para justificar alguma falta, envie pela aba Secretaria."
                            : "Se precisar justificar uma falta com atestado médico, peça ao seu responsável enviar pelo Portal da Família ou entregue na escola."}
                        </p>
                      </div>
                      {isResponsavel && (
                        <button
                          type="button"
                          onClick={() => setAba("secretaria")}
                          className="cursor-pointer rounded-xl bg-[#1F3F7A] px-3.5 py-2 font-extrabold text-white"
                        >
                          Enviar Atestado Médico →
                        </button>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold">
                        <span className="text-[#1B3A36]">
                          Presença atual: {freqResumo.percentualPresenca}%
                        </span>
                        <span
                          className={
                            freqResumo.pctFaltas >= 20
                              ? "text-rose-700"
                              : freqResumo.pctFaltas >= 15
                              ? "text-amber-700"
                              : "text-emerald-700"
                          }
                        >
                          Faltas não justificadas: {freqResumo.faltasNaoJustificadas} (Limite aprox.{" "}
                          {freqResumo.maxFaltasLegal})
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            freqResumo.percentualPresenca >= 85
                              ? "bg-emerald-600"
                              : freqResumo.percentualPresenca >= 75
                              ? "bg-amber-500"
                              : "bg-rose-600"
                          }`}
                          style={{ width: `${freqResumo.percentualPresenca}%` }}
                        />
                      </div>
                      {freqResumo.pctFaltas >= 15 && (
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                          Atenção ao limite legal de 25% de faltas!
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-extrabold text-[#1B3A36]">
                        Ocorrências de Frequência ({freqResumo.listaFaltas.length})
                      </h3>
                      {freqResumo.listaFaltas.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-emerald-700 font-bold">
                          Nenhuma falta registrada até o momento!
                        </p>
                      ) : (
                        freqResumo.listaFaltas.map((f: any) => {
                          const just = f.tipo === "falta_justificada" || f.tipo === "abono";
                          return (
                            <div
                              key={f.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/55 px-3.5 py-2.5"
                            >
                              <div>
                                <p className="font-extrabold text-[#1B3A36]">
                                  {new Date(f.data_registro + "T12:00:00").toLocaleDateString("pt-BR")} •{" "}
                                  {f.disciplina || "Frequência Diária"}
                                </p>
                                {f.motivo && (
                                  <p className="text-[11px] text-slate-600">{f.motivo}</p>
                                )}
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                  just
                                    ? "bg-emerald-100 text-emerald-800"
                                    : f.tipo === "atraso"
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {just ? "Justificada / Abonada" : f.tipo}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>
                )}

                {subAcad === "historico" && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-extrabold text-[#1B3A36]">
                        Histórico Escolar por Ano Letivo
                      </h2>
                      {isResponsavel && (
                        <button
                          type="button"
                          disabled={salvando}
                          onClick={() => emitirAutoatendimentoPdf("historico_escolar")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-3.5 py-2 font-extrabold text-white"
                        >
                          <Printer className="h-3.5 w-3.5 text-emerald-300" />
                          Baixar Histórico PDF (QR Code)
                        </button>
                      )}
                    </div>

                    {historicoPorAno.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                        Nenhum ano letivo consolidado ainda.
                      </p>
                    ) : (
                      historicoPorAno.map(([ano, rows]) => (
                        <div
                          key={ano}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2"
                        >
                          <p className="text-sm font-extrabold text-[#1F3F7A]">Ano Letivo {ano}</p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {rows.map((r) => (
                              <div
                                key={r.id}
                                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
                              >
                                <span className="font-bold text-[#1B3A36]">{r.disciplina}</span>
                                <span className="font-extrabold text-[#1F3F7A]">
                                  {r.media_final ?? "—"} ({r.situacao || "cursando"})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 3: SALA VIRTUAL (ALUNO ENVIA TAREFAS; PAIS ACOMPANHAM)        */}
        {/* ================================================================= */}
        {aba === "sala" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 space-y-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#1B3A36]">
                  {isResponsavel
                    ? `Acompanhamento de Tarefas & Provas de ${primeiroNomeAluno} (${provasAluno.length})`
                    : `Minhas Tarefas, Trabalhos & Provas (${provasAluno.length})`}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {isResponsavel
                    ? "Acompanhe prazos, entregas realizadas pelo(a) estudante e notas lançadas pelos professores."
                    : "Envie seus trabalhos em PDF ou foto diretamente para o professor e acompanhe suas notas."}
                </p>
              </div>

              {provasAluno.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                  Nenhuma tarefa ou prova publicada para esta turma até o momento.
                </p>
              ) : (
                <div className="space-y-3">
                  {provasAluno.map((p) => {
                    const avaliada = p.nota !== null && p.nota !== undefined;
                    const entregue = p.status_entrega === "entregue" || Boolean(p.arquivo_entrega_aluno_url);
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/55 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                {p.disciplina}
                              </span>
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                                {p.tipo}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500">
                                Peso {p.peso || 1} • Máx {p.valor_maximo || 10}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-extrabold text-[#1B3A36]">{p.titulo}</p>
                            <p className="text-[10.5px] text-slate-500">
                              {p.bimestre}
                              {p.data_entrega
                                ? ` • Entrega até ${new Date(p.data_entrega + "T12:00:00").toLocaleDateString("pt-BR")}`
                                : ""}
                            </p>
                            {p.observacoes && (
                              <p className="mt-1 text-[11px] text-slate-600">{p.observacoes}</p>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            {avaliada ? (
                              <span className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                                Nota: {p.nota} / {p.valor_maximo || 10}
                              </span>
                            ) : entregue ? (
                              <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                ✓ Entregue
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                                Pendente
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-2">
                          {p.arquivo_url && (
                            <a
                              href={p.arquivo_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
                            >
                              <ExternalLink className="h-3 w-3" /> Baixar Enunciado
                            </a>
                          )}

                          {p.arquivo_entrega_aluno_url && (
                            <a
                              href={p.arquivo_entrega_aluno_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[10.5px] font-extrabold text-emerald-800 border border-emerald-200"
                            >
                              <ExternalLink className="h-3 w-3" />{" "}
                              {isResponsavel ? "Ver Envio do Estudante" : "Meu Envio"}
                            </a>
                          )}

                          {p.arquivo_corrigido_url && (
                            <a
                              href={p.arquivo_corrigido_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
                            >
                              <ExternalLink className="h-3 w-3" /> Prova Corrigida
                            </a>
                          )}

                          {isEstudante && p.tipo !== "prova" && (
                            <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1B3A36] px-3 py-1.5 text-[10.5px] font-extrabold text-white hover:opacity-95">
                              <Upload className="h-3 w-3 text-emerald-300" />
                              {subindoTarefaId === p.id
                                ? "Enviando..."
                                : p.arquivo_entrega_aluno_url
                                ? "Reenviar Trabalho"
                                : "Enviar Trabalho (PDF/Foto)"}
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                disabled={subindoTarefaId === p.id}
                                onChange={(e) =>
                                  enviarEntregaTarefa(p, e.target.files?.[0] || null)
                                }
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5 space-y-3">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <BookOpen className="h-4 w-4 text-[#2D6A4F]" />
                Materiais de Apoio &amp; Plano de Ensino ({materiaisAluno.length})
              </h2>

              {materiaisAluno.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                  Nenhum material de apoio publicado ainda pelos professores.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {materiaisAluno.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/55 p-3.5 space-y-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                          {m.disciplina}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-slate-500">
                          {String(m.tipo || "material").replace("_", " ")}
                        </span>
                      </div>
                      <p className="font-extrabold text-[#1B3A36]">{m.titulo}</p>
                      {m.descricao && <p className="text-[11px] text-slate-600">{m.descricao}</p>}
                      <div className="flex flex-wrap gap-3 pt-1">
                        {m.arquivo_url && (
                          <a
                            href={m.arquivo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-extrabold text-[#1F3F7A] hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" /> Baixar PDF
                          </a>
                        )}
                        {m.link_url && (
                          <a
                            href={m.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-extrabold text-emerald-700 hover:underline"
                          >
                            <Link2 className="h-3 w-3" /> Acessar Link
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 4: SECRETARIA DIGITAL (COMPLETA P/ PAIS; BÁSICA P/ MÉDIO)     */}
        {/* ================================================================= */}
        {aba === "secretaria" && podeVerSecretaria && (
          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                  <QrCode className="h-4 w-4 text-[#2D6A4F]" />
                  Emissão Instantânea de Documentos — {primeiroNomeAluno} (PDF com QR Code)
                </h2>
                <p className="text-[11px] text-slate-500">
                  {isResponsavel
                    ? "Solicitação e emissão oficial de responsabilidade da família, com código de autenticidade validável no site da escola."
                    : "Documentos básicos liberados para consulta no Ensino Médio/Técnico. Requerimentos oficiais (atestados e transferência) são feitos pelo responsável."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    tipo: "declaracao_matricula" as const,
                    titulo: "Declaração de Matrícula",
                    desc: "Comprova vínculo ativo no ano letivo",
                    show: true,
                  },
                  {
                    tipo: "atestado_frequencia" as const,
                    titulo: "Atestado de Frequência",
                    desc: `Frequência atual: ${freqResumo.percentualPresenca}%`,
                    show: true,
                  },
                  {
                    tipo: "historico_escolar" as const,
                    titulo: "Histórico Simplificado",
                    desc: `Notas e situação em ${anoAtual}`,
                    show: isResponsavel && !isInfantil,
                  },
                  {
                    tipo: "atestado_beneficio_social" as const,
                    titulo: "Atestado Benefícios Sociais",
                    desc: "Bolsa Família / CadÚnico / Pé-de-Meia",
                    show: isResponsavel && modulos.moduloPublicaAtivo,
                  },
                  {
                    tipo: "informe_rendimentos_ir" as const,
                    titulo: "Informe Anual (IR)",
                    desc: "Comprovante de pagamentos p/ Receita",
                    show: podeVerFinanceiro,
                  },
                ]
                  .filter((x) => x.show)
                  .map((btn) => (
                    <button
                      key={btn.tipo}
                      type="button"
                      disabled={salvando}
                      onClick={() => emitirAutoatendimentoPdf(btn.tipo)}
                      className="flex cursor-pointer flex-col justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/35 p-3.5 text-left hover:bg-emerald-50 transition disabled:opacity-50"
                    >
                      <div>
                        <p className="font-extrabold text-[#1B3A36]">{btn.titulo}</p>
                        <p className="mt-0.5 text-[10.5px] text-slate-600">{btn.desc}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#1F3F7A]">
                        <Printer className="h-3.5 w-3.5" /> Emitir PDF agora →
                      </span>
                    </button>
                  ))}
              </div>

              {docsAluno.length > 0 && (
                <div className="pt-2">
                  <p className="mb-1.5 text-[10.5px] font-extrabold uppercase text-slate-500">
                    Últimos documentos emitidos ({docsAluno.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {docsAluno.slice(0, 6).map((d) => (
                      <a
                        key={d.id}
                        href={`/validar-documento/${encodeURIComponent(d.codigo_autenticidade)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10.5px] font-bold text-[#1F3F7A] hover:bg-white"
                      >
                        <QrCode className="h-3.5 w-3.5 text-[#2D6A4F]" />
                        {d.titulo} ({d.codigo_autenticidade})
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Abertura & Acompanhamento de Protocolos — EXCLUSIVO DO RESPONSÁVEL */}
            {podeAbrirProtocolos && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <form
                  onSubmit={enviarProtocolo}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5"
                >
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1B3A36]">
                      Enviar Atestado Médico / Abrir Protocolo
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Envie justificativa de falta (com foto/PDF do atestado), revisão de nota, 2ª chamada ou transferência direto para a fila da Secretaria.
                    </p>
                  </div>

                  <select
                    value={protForm.tipo_solicitacao}
                    onChange={(e) => setProtForm({ ...protForm, tipo_solicitacao: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1F3F7A]"
                  >
                    <option value="justificativa_falta">Justificativa de Falta (Atestado Médico)</option>
                    <option value="revisao_nota">Revisão de Nota</option>
                    <option value="segunda_chamada">2ª Chamada de Prova</option>
                    <option value="declaracao_especial">Declaração Especial</option>
                    <option value="transferencia">Solicitação de Transferência</option>
                    <option value="outros">Outro Assunto</option>
                  </select>

                  <input
                    required
                    value={protForm.titulo}
                    onChange={(e) => setProtForm({ ...protForm, titulo: e.target.value })}
                    placeholder="Assunto * (ex.: Atestado consulta médica)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold"
                  />

                  <div>
                    <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                      Data da falta / prova
                    </label>
                    <input
                      type="date"
                      value={protForm.data_referencia}
                      onChange={(e) => setProtForm({ ...protForm, data_referencia: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={protForm.descricao}
                    onChange={(e) => setProtForm({ ...protForm, descricao: e.target.value })}
                    placeholder="Descreva sua solicitação..."
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />

                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/35 px-3 py-2 font-bold text-[#1B3A36]">
                    <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
                    <span className="truncate">
                      {anexoProt ? anexoProt.name : "Anexar Foto / PDF do Atestado (opcional)"}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={(e) => setAnexoProt(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={salvando}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white"
                  >
                    <Send className="h-3.5 w-3.5 text-emerald-300" />
                    {salvando ? "Enviando..." : "Enviar Protocolo à Secretaria"}
                  </button>
                </form>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 space-y-3">
                  <h3 className="text-sm font-extrabold text-[#1B3A36]">
                    Protocolos de {primeiroNomeAluno} ({protocolosAluno.length})
                  </h3>
                  {protocolosAluno.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                      Nenhum protocolo aberto ainda.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {protocolosAluno.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/55 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded bg-[#EAF2FB] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#1F3F7A]">
                              {p.numero_protocolo}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                p.status === "deferido"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : p.status === "indeferido"
                                  ? "bg-rose-100 text-rose-800"
                                  : p.status === "em_analise"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {p.status.replace("_", " ")}
                            </span>
                          </div>
                          <p className="font-extrabold text-[#1B3A36]">{p.titulo}</p>
                          {p.resposta_secretaria && (
                            <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] text-slate-700">
                              <strong>Resposta da Secretaria:</strong> {p.resposta_secretaria}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 5: FINANCEIRO (SOMENTE RESPONSÁVEL) OU BENEFÍCIOS (PÚBLICA)   */}
        {/* ================================================================= */}
        {aba === "fin_benef" && (podeVerFinanceiro || podeVerBeneficios) && (
          <>
            {podeVerFinanceiro ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                      <Wallet className="h-4 w-4 text-[#2D6A4F]" />
                      Mensalidades &amp; Pagamentos — {primeiroNomeAluno} ({cobrancasAluno.length})
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Área exclusiva do Responsável Financeiro: copie o Pix ou código de barras, baixe o boleto PDF ou emita o Informe Anual para o IR.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={() => emitirAutoatendimentoPdf("informe_rendimentos_ir")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#E9A80B]" />
                    Informe Anual de IR ({anoAtual})
                  </button>
                </div>

                {cobrancasAluno.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                    Nenhuma mensalidade ou taxa lançada para {primeiroNomeAluno}.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {cobrancasAluno.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/55 p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-[#1B3A36]">
                              {c.descricao} ({c.competencia})
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                c.status === "pago"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : c.status === "isento"
                                  ? "bg-slate-200 text-slate-700"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {c.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Vencimento:{" "}
                            {c.vencimento
                              ? new Date(c.vencimento + "T12:00:00").toLocaleDateString("pt-BR")
                              : "—"}{" "}
                            • Valor:{" "}
                            <strong className="text-[#1B3A36]">
                              R$ {Number(c.valor || 0).toFixed(2).replace(".", ",")}
                            </strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {c.pix_copia_cola && c.status !== "pago" && (
                            <button
                              type="button"
                              onClick={() => copiar(`pix-${c.id}`, c.pix_copia_cola, "Pix Copia e Cola")}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-700 px-3 py-2 font-extrabold text-white"
                            >
                              {copiadoId === `pix-${c.id}` ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <QrCode className="h-3.5 w-3.5" />
                              )}
                              Copiar Pix
                            </button>
                          )}
                          {c.linha_digitavel && c.status !== "pago" && (
                            <button
                              type="button"
                              onClick={() => copiar(`lin-${c.id}`, c.linha_digitavel, "Código de barras")}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-extrabold text-[#1B3A36]"
                            >
                              {copiadoId === `lin-${c.id}` ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Barcode className="h-3.5 w-3.5" />
                              )}
                              Copiar Boleto
                            </button>
                          )}
                          {c.boleto_pdf_url && (
                            <a
                              href={c.boleto_pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-[#EAF2FB] px-3 py-2 font-extrabold text-[#1F3F7A]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Baixar PDF
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                      <Utensils className="h-4 w-4 text-[#2D6A4F]" />
                      {isResponsavel
                        ? `Benefícios Escolares — Rede Pública (${anoAtual})`
                        : `Merenda & Transporte Escolar (${anoAtual})`}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {isResponsavel
                        ? "Merenda escolar, transporte, entrega de uniformes/kits e comprovante oficial para programas sociais."
                        : "Confira sua alimentação escolar e linha de transporte."}
                    </p>
                  </div>
                  {isResponsavel && (
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => emitirAutoatendimentoPdf("atestado_beneficio_social")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
                    >
                      <Printer className="h-3.5 w-3.5 text-emerald-300" />
                      Atestado p/ Bolsa Família / Pé-de-Meia
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Cartão Merenda
                    </p>
                    <p className="mt-1 text-base font-extrabold text-[#1B3A36]">
                      {beneficioAluno?.usa_merenda !== false ? "Ativo na Escola" : "Não utiliza"}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">
                      Restrição: {beneficioAluno?.restricao_alimentar_merenda || "Nenhuma informada"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Transporte Escolar
                    </p>
                    <p className="mt-1 text-base font-extrabold text-[#1B3A36]">
                      {beneficioAluno?.usa_transporte_escolar ? "Beneficiário Ativo" : "Não vinculado"}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">
                      Linha / Rota: {beneficioAluno?.linha_transporte || "—"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Uniforme &amp; Kit Material
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#1B3A36]">
                      Uniforme: {beneficioAluno?.kit_uniforme_entregue ? "Entregue ✓" : "Aguardando"}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#1B3A36]">
                      Kit Material: {beneficioAluno?.kit_material_entregue ? "Entregue ✓" : "Aguardando"}
                    </p>
                  </div>

                  {isResponsavel && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <p className="text-[10px] font-extrabold uppercase text-slate-400">
                        NIS / CadÚnico
                      </p>
                      <p className="mt-1 font-mono text-base font-extrabold text-[#1F3F7A]">
                        {beneficioAluno?.nis_beneficio_social || "Não cadastrado"}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">
                        Frequência apurada: {freqResumo.percentualPresenca}%
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* ABA 6: PERFIL (RESPONSÁVEL VÊ SEUS DADOS + FILHOS; ALUNO SÓ LEITURA) */}
        {/* ================================================================= */}
        {aba === "perfil" && (
          <>
            {isResponsavel ? (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Dados da Conta do Responsável + Lista de Filhos */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6 space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                      <ShieldCheck className="h-4 w-4 text-[#5A94D4]" />
                      Minha Conta de Responsável Legal
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Seus dados de acesso e os filhos vinculados na instituição.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[11.5px]">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Responsável
                      </span>
                      <p className="font-extrabold text-[#1F3F7A]">{userName}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        E-mail de Login
                      </span>
                      <p className="font-bold text-slate-700">{userEmail}</p>
                    </div>
                    {alunoAtual.responsavel_1_cpf && (
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          CPF Vinculado
                        </span>
                        <p className="font-mono font-extrabold text-slate-700">
                          {alunoAtual.responsavel_1_cpf}
                        </p>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Unidade Escolar
                      </span>
                      <p className="font-bold text-slate-700">
                        {escolaAtual?.nome || alunoAtual.escola || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <p className="text-[10.5px] font-extrabold uppercase text-slate-500">
                      Filhos Matriculados ({alunos.length})
                    </p>
                    {alunos.map((f) => (
                      <div
                        key={f.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="font-extrabold text-[#1B3A36]">
                            {formatarNomeProprioPtBr(f.nome)}
                          </p>
                          <p className="text-[10.5px] text-slate-500">
                            {f.ano_escolar || "Turma"} • RA:{" "}
                            <span className="font-mono font-bold">{f.ra_matricula || "—"}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            selecionarFilho(f.id);
                            setModalCarteirinha(true);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
                        >
                          <IdCard className="h-3.5 w-3.5" /> Carteirinha
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Edição de Telefone / E-mail de Contato na Escola */}
                <form
                  onSubmit={salvarContatos}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6 space-y-3"
                >
                  <h2 className="border-b border-slate-100 pb-3 text-sm font-extrabold text-[#1B3A36]">
                    Atualizar Contatos de Emergência &amp; Secretaria ({primeiroNomeAluno})
                  </h2>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Telefone / WhatsApp do Responsável
                    </label>
                    <input
                      value={contatoEdit.telefone}
                      onChange={(e) => setContatoEdit({ ...contatoEdit, telefone: e.target.value })}
                      placeholder="(11) 99999-9999"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      E-mail para Comunicados &amp; Boletos
                    </label>
                    <input
                      type="email"
                      value={contatoEdit.email}
                      onChange={(e) => setContatoEdit({ ...contatoEdit, email: e.target.value })}
                      placeholder="contato@email.com"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white"
                  >
                    <Save className="h-3.5 w-3.5 text-emerald-300" />
                    {salvando ? "Salvando..." : "Salvar Contatos"}
                  </button>
                </form>
              </div>
            ) : (
              <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-extrabold text-[#1B3A36]">
                    Meus Dados Escolares (Somente Leitura)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModalCarteirinha(true)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#EAF2FB] px-3 py-1.5 font-extrabold text-[#1F3F7A]"
                  >
                    <IdCard className="h-3.5 w-3.5" /> Abrir Carteirinha
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 text-[11.5px]">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      Nome Completo
                    </span>
                    <p className="font-extrabold text-[#1B3A36]">
                      {formatarNomeProprioPtBr(alunoAtual.nome)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      RA Permanente
                    </span>
                    <p className="font-mono font-extrabold text-[#1F3F7A]">
                      {alunoAtual.ra_matricula || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      Turma / Turno
                    </span>
                    <p className="font-bold text-slate-700">
                      {alunoAtual.ano_escolar || turmaAtual?.nome || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Escola</span>
                    <p className="font-bold text-slate-700">
                      {escolaAtual?.nome || alunoAtual.escola || "—"}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400">
                      Responsável Legal
                    </span>
                    <p className="font-bold text-slate-700">{alunoAtual.responsavel_1 || "—"}</p>
                  </div>
                </div>
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-[10.5px] text-slate-500">
                  Alterações de dados cadastrais, telefone ou solicitações de secretaria são realizadas exclusivamente pelo responsável legal.
                </p>
              </section>
            )}
          </>
        )}
      </main>

      {/* BOTTOM NAVIGATION MOBILE */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        <div
          className="grid gap-0.5 px-1 py-1.5"
          style={{ gridTemplateColumns: `repeat(${navAbas.length}, minmax(0, 1fr))` }}
        >
          {navAbas.map((it) => {
            const Icon = it.icon;
            const ativo = aba === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => setAba(it.id)}
                className={`flex flex-col items-center justify-center rounded-lg py-1 text-[9.5px] font-extrabold ${
                  ativo ? "bg-emerald-50 text-[#1B3A36]" : "text-slate-500"
                }`}
              >
                <Icon className="h-4 w-4 mb-0.5" />
                <span className="truncate max-w-[60px]">{it.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL CARTEIRINHA DIGITAL DO ESTUDANTE (COM QR CODE) */}
      {modalCarteirinha && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div
              className="relative px-5 py-4 text-white"
              style={{
                background: "linear-gradient(135deg, #1B3A36 0%, #2D6A4F 60%, #1F3F7A 100%)",
              }}
            >
              <button
                type="button"
                onClick={() => setModalCarteirinha(false)}
                className="absolute right-3 top-3 cursor-pointer rounded-full bg-white/15 p-1 text-white hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
                Carteirinha Estudantil Digital • {anoAtual}
              </p>
              <p className="mt-0.5 text-sm font-extrabold">
                {escolaAtual?.nome || alunoAtual.escola}
              </p>
            </div>

            <div className="p-5 text-center space-y-3">
              <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-emerald-300 bg-emerald-50 text-lg font-extrabold text-[#1B3A36]">
                {alunoAtual.foto_url ? (
                  <img
                    src={alunoAtual.foto_url}
                    alt={alunoAtual.nome}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  iniciaisNome(alunoAtual.nome)
                )}
              </div>

              <div>
                <h3 className="text-base font-extrabold text-[#1B3A36]">
                  {formatarNomeProprioPtBr(alunoAtual.nome)}
                </h3>
                <p className="text-xs font-bold text-slate-600">
                  {alunoAtual.ano_escolar || turmaAtual?.nome || "Ensino Regular"}
                </p>
                <p className="mt-1 inline-block rounded-lg bg-[#EAF2FB] px-3 py-1 font-mono text-xs font-extrabold text-[#1F3F7A]">
                  RA: {alunoAtual.ra_matricula || "—"}
                </p>
              </div>

              <div className="mx-auto inline-block rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={qrCarteirinhaUrl}
                  alt="QR Code Carteirinha Digital"
                  className="h-36 w-36 rounded-lg bg-white p-1"
                />
                <p className="mt-1.5 text-[10px] font-bold text-slate-500">
                  Apresente na portaria ou biblioteca
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
