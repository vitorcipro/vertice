"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FolderOpen,
  GraduationCap,
  FileText,
  CalendarDays,
  AlertTriangle,
  Plus,
  Trash2,
  Upload,
  ExternalLink,
  Save,
  CheckCircle2,
  HeartPulse,
  Award,
  Clock,
  UserCheck,
  ShieldCheck,
  Sparkles,
  Lock,
  Pencil,
  TrendingUp,
  TrendingDown,
  Minus,
  FileCheck2,
  X,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { ContratoMatriculaCard } from "@/components/escola/contrato-matricula-card";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PastaAlunoRegularProps {
  aluno: any;
  userId: string;
  perfil: any;
  isGestor: boolean;
  precisaPei: boolean;
  onTogglePrecisaPei: (v: boolean) => void;
}

type AbaRegular = "ficha" | "boletim" | "provas" | "frequencia" | "ocorrencias";

const DOCS_PADRAO_SECRETARIA = [
  { id: "certidao_nascimento", label: "Certidão de Nascimento / RG do Estudante" },
  { id: "rg_cpf_responsavel", label: "RG e CPF do Responsável Legal" },
  { id: "comprovante_residencia", label: "Comprovante de Residência Atualizado" },
  { id: "carteira_vacinacao", label: "Carteira de Vacinação / Declaração Vacinal" },
  { id: "historico_escolar", label: "Histórico Escolar / Declaração de Transferência" },
  { id: "autorizacao_imagem", label: "Termo de Autorização de Uso de Imagem (LGPD)" },
  { id: "ficha_saude", label: "Ficha Médica / Atestado para Ed. Física" },
  { id: "outros", label: "Outro Documento / Declaração Escolar" },
];

const DISCIPLINAS_BNCC_PADRAO = [
  "Língua Portuguesa",
  "Matemática",
  "Ciências",
  "História",
  "Geografia",
  "Arte",
  "Educação Física",
  "Língua Inglesa",
];

const TIPOS_AVALIACAO = [
  { id: "prova", label: "Prova Aplicada" },
  { id: "trabalho", label: "Trabalho / Projeto" },
  { id: "atividade_avaliativa", label: "Atividade Avaliativa" },
  { id: "redacao", label: "Redação / Produção Textual" },
  { id: "simulado", label: "Simulado" },
  { id: "recuperacao", label: "Avaliação de Recuperação" },
];

const TIPOS_OCORRENCIA = [
  { id: "advertencia_verbal", label: "Advertência Verbal", gravDefault: "atencao" },
  { id: "advertencia_escrita", label: "Advertência Escrita", gravDefault: "grave" },
  { id: "suspensao", label: "Suspensão", gravDefault: "grave" },
  { id: "ocorrencia", label: "Ocorrência Pedagógica / Disciplinar", gravDefault: "atencao" },
  { id: "elogio", label: "Elogio / Reconhecimento / Mérito", gravDefault: "positivo" },
  { id: "reuniao_pais", label: "Ata de Atendimento / Reunião com Pais", gravDefault: "informativo" },
  { id: "encaminhamento", label: "Encaminhamento à Coordenação / Orientação", gravDefault: "informativo" },
];

function calcularMedia(n1: any, n2: any, n3: any, n4: any, rec: any): number | null {
  const notas = [n1, n2, n3, n4]
    .map((v) => (v === "" || v === null || v === undefined ? null : Number(v)))
    .filter((v): v is number => v !== null && !Number.isNaN(v));
  if (notas.length === 0) return null;
  let media = notas.reduce((acc, cur) => acc + cur, 0) / notas.length;
  const r = rec === "" || rec === null || rec === undefined ? null : Number(rec);
  if (r !== null && !Number.isNaN(r) && r > media) {
    media = (media + r) / 2;
  }
  return Math.round(media * 10) / 10;
}

export function PastaAlunoRegularTabs({
  aluno,
  userId,
  perfil,
  isGestor,
  precisaPei,
  onTogglePrecisaPei,
}: PastaAlunoRegularProps) {
  const router = useRouter();
  const userTipo = String(perfil?.tipo || "professor").toLowerCase();
  const isMaster = userTipo === "master" || userTipo === "adm";
  const isProfessorReal = userTipo === "professor" || userTipo === "professor_aee";

  // Para o Master, permite simular visão Coordenação (padrão) ou Professor sem trocar login
  const [modoMaster, setModoMaster] = useState<"coordenacao" | "professor">("coordenacao");
  const podeLancarComoProfessor = isProfessorReal || (isMaster && modoMaster === "professor");

  const [aba, setAba] = useState<AbaRegular>("ficha");
  const [toast, setToast] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const anoAtual = new Date().getFullYear();
  const escolaId = aluno?.escola_id || perfil?.escola_id || null;
  const autorNome = perfil?.nome_completo || "Secretaria / Equipe Escolar";

  const [documentos, setDocumentos] = useState<any[]>([]);
  const [notas, setNotas] = useState<any[]>([]);
  const [provas, setProvas] = useState<any[]>([]);
  const [frequencias, setFrequencias] = useState<any[]>([]);
  const [ocorrencias, setOcorrencias] = useState<any[]>([]);

  // 1. Ficha Cadastral — modo leitura por padrão (RG e Data de Nascimento sempre imutáveis!)
  const [editandoContatos, setEditandoContatos] = useState(false);
  const [ficha, setFicha] = useState({
    responsavel_1: formatarNomeProprioPtBr(aluno?.responsavel_1),
    responsavel_1_parentesco: aluno?.responsavel_1_parentesco || "Mãe",
    responsavel_1_telefone: aluno?.responsavel_1_telefone || "",
    responsavel_1_email: aluno?.responsavel_1_email || "",
    responsavel_2: formatarNomeProprioPtBr(aluno?.responsavel_2),
    responsavel_2_parentesco: aluno?.responsavel_2_parentesco || "Pai",
    responsavel_2_telefone: aluno?.responsavel_2_telefone || "",
    contato_emergencia_nome: formatarNomeProprioPtBr(aluno?.contato_emergencia_nome),
    telefone_emergencia: aluno?.telefone_emergencia || "",
    pessoas_autorizadas_retirada: aluno?.pessoas_autorizadas_retirada || "",
    tipo_sanguineo: aluno?.tipo_sanguineo || "",
    plano_saude: aluno?.plano_saude || "",
    alergias_restricoes: aluno?.alergias_restricoes || "",
    autorizacao_uso_imagem: Boolean(aluno?.autorizacao_uso_imagem),
    autorizacao_passeios: Boolean(aluno?.autorizacao_passeios),
    observacoes_secretaria: aluno?.observacoes_secretaria || "",
  });

  // Novo documento de secretaria
  const [novoDoc, setNovoDoc] = useState({
    categoria: "certidao_nascimento",
    titulo: "Certidão de Nascimento / RG do Estudante",
    status: "entregue" as "pendente" | "entregue" | "validado",
    observacoes: "",
  });
  const [arquivoDoc, setArquivoDoc] = useState<File | null>(null);

  // 2. Boletim
  const [anoBoletim, setAnoBoletim] = useState<number>(anoAtual);
  const [novaDisciplina, setNovaDisciplina] = useState("");

  // 3. Provas & Trabalhos (lançamento exclusivo do Professor)
  const [filtroDiscProva, setFiltroDiscProva] = useState("todas");
  const [novaProva, setNovaProva] = useState({
    disciplina: "Língua Portuguesa",
    bimestre: "1º Bimestre",
    tipo: "prova",
    titulo: "",
    data_aplicacao: new Date().toISOString().slice(0, 10),
    nota: "",
    valor_maximo: "10",
    observacoes: "",
  });
  const [arquivoProva, setArquivoProva] = useState<File | null>(null);

  // 4. Frequência & Faltas (Professor lança falta; Coordenação anexa atestado para abonar)
  const [novaFreq, setNovaFreq] = useState({
    data_registro: new Date().toISOString().slice(0, 10),
    tipo: "falta" as "falta" | "atraso" | "saida_antecipada",
    aulas_perdidas: 1,
    motivo: "",
  });
  const [abonandoId, setAbonandoId] = useState<string | null>(null);
  const [abonoMotivo, setAbonoMotivo] = useState("");
  const [arquivoAtestadoAbono, setArquivoAtestadoAbono] = useState<File | null>(null);

  // 5. Ocorrências & Advertências
  const [novaOcor, setNovaOcor] = useState({
    data_ocorrencia: new Date().toISOString().slice(0, 10),
    tipo: "ocorrencia",
    gravidade: "atencao",
    titulo: "",
    descricao: "",
    medida_adotada: "",
  });
  const [arquivoOcor, setArquivoOcor] = useState<File | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => {
    if (!aluno?.id) return;
    let ativo = true;
    const supabase = createVerticeBrowserClient();
    Promise.all([
      supabase
        .from("escola_aluno_documentos")
        .select("*")
        .eq("aluno_id", aluno.id)
        .order("criado_em", { ascending: false }),
      supabase
        .from("escola_boletim_notas")
        .select("*")
        .eq("aluno_id", aluno.id)
        .order("disciplina", { ascending: true }),
      supabase
        .from("escola_provas_trabalhos")
        .select("*")
        .eq("aluno_id", aluno.id)
        .order("data_aplicacao", { ascending: false }),
      supabase
        .from("escola_frequencia_faltas")
        .select("*")
        .eq("aluno_id", aluno.id)
        .order("data_registro", { ascending: false }),
      supabase
        .from("escola_ocorrencias_disciplinares")
        .select("*")
        .eq("aluno_id", aluno.id)
        .order("data_ocorrencia", { ascending: false }),
    ]).then(([docsR, notasR, provasR, freqR, ocorR]) => {
      if (!ativo) return;
      setDocumentos(docsR.data || []);
      setNotas(notasR.data || []);
      setProvas(provasR.data || []);
      setFrequencias(freqR.data || []);
      setOcorrencias(ocorR.data || []);
      setCarregando(false);
    });
    return () => {
      ativo = false;
    };
  }, [aluno?.id]);

  // --- ABA 1: SALVAR SOMENTE CONTATOS / SAÚDE / AUTORIZAÇÕES (RG E NASCIMENTO IMUTÁVEIS) ---
  async function salvarContatosSaude(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const resp1 = formatarNomeProprioPtBr(ficha.responsavel_1);
      const resp2 = formatarNomeProprioPtBr(ficha.responsavel_2);
      const emerg = formatarNomeProprioPtBr(ficha.contato_emergencia_nome);

      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("alunos")
        .update({
          responsavel_1: resp1 || null,
          responsavel_1_parentesco: ficha.responsavel_1_parentesco || null,
          responsavel_1_telefone: ficha.responsavel_1_telefone.trim() || null,
          responsavel_1_email: ficha.responsavel_1_email.trim() || null,
          responsavel_2: resp2 || null,
          responsavel_2_parentesco: ficha.responsavel_2_parentesco || null,
          responsavel_2_telefone: ficha.responsavel_2_telefone.trim() || null,
          contato_emergencia_nome: emerg || null,
          telefone_emergencia: ficha.telefone_emergencia.trim() || null,
          pessoas_autorizadas_retirada: ficha.pessoas_autorizadas_retirada.trim() || null,
          tipo_sanguineo: ficha.tipo_sanguineo.trim() || null,
          plano_saude: ficha.plano_saude.trim() || null,
          alergias_restricoes: ficha.alergias_restricoes.trim() || null,
          autorizacao_uso_imagem: ficha.autorizacao_uso_imagem,
          autorizacao_passeios: ficha.autorizacao_passeios,
          observacoes_secretaria: ficha.observacoes_secretaria.trim() || null,
        })
        .eq("id", aluno.id);

      if (error) {
        alert("Erro ao atualizar contatos/saúde: " + error.message);
        return;
      }

      setFicha((prev) => ({
        ...prev,
        responsavel_1: resp1,
        responsavel_2: resp2,
        contato_emergencia_nome: emerg,
      }));
      setEditandoContatos(false);
      notify("Contatos, saúde e autorizações atualizados com sucesso!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarDocumento(e: React.FormEvent) {
    e.preventDefault();
    if (!novoDoc.titulo.trim()) return;
    setSalvando(true);
    try {
      let arquivoUrl: string | null = null;
      if (arquivoDoc) {
        const { secureUrl } = await uploadVerticeDocumento("institucional", aluno.id, arquivoDoc);
        if (secureUrl) arquivoUrl = secureUrl;
      }
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_aluno_documentos")
        .insert({
          aluno_id: aluno.id,
          escola_id: escolaId,
          categoria: novoDoc.categoria,
          titulo: novoDoc.titulo.trim(),
          status: novoDoc.status,
          arquivo_url: arquivoUrl,
          observacoes: novoDoc.observacoes.trim(),
          criado_por: userId || null,
          criado_por_nome: autorNome,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao salvar documento: " + error.message);
        return;
      }
      if (data) setDocumentos((prev) => [data, ...prev]);
      setArquivoDoc(null);
      setNovoDoc({ ...novoDoc, observacoes: "" });
      notify("Documento arquivado na pasta do estudante!");
    } finally {
      setSalvando(false);
    }
  }

  async function removerDocumento(id: string) {
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_aluno_documentos").delete().eq("id", id);
    setDocumentos((prev) => prev.filter((d) => d.id !== id));
    notify("Documento removido.");
  }

  // --- ABA 2: BOLETIM & EVOLUÇÃO BIMESTRAL ---
  const notasAno = useMemo(
    () => notas.filter((n) => Number(n.ano_letivo) === Number(anoBoletim)),
    [notas, anoBoletim]
  );

  const evolucaoBoletim = useMemo(() => {
    const medias: Array<{ bim: number; media: number }> = [];
    for (const [bim, key] of [
      [1, "nota_b1"],
      [2, "nota_b2"],
      [3, "nota_b3"],
      [4, "nota_b4"],
    ] as Array<[number, string]>) {
      const vals = notasAno
        .map((r) => (r[key] === "" || r[key] === null || r[key] === undefined ? null : Number(r[key])))
        .filter((v): v is number => v !== null && !Number.isNaN(v));
      if (vals.length > 0) {
        medias.push({
          bim,
          media: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10,
        });
      }
    }
    if (medias.length === 0) return null;
    const ult = medias[medias.length - 1];
    const ant = medias.length >= 2 ? medias[medias.length - 2] : null;
    return {
      ult,
      ant,
      delta: ant ? Math.round((ult.media - ant.media) * 10) / 10 : null,
    };
  }, [notasAno]);

  async function carregarGradePadrao() {
    setSalvando(true);
    try {
      const existentes = new Set(notasAno.map((n) => String(n.disciplina).toLowerCase()));
      const faltantes = DISCIPLINAS_BNCC_PADRAO.filter((d) => !existentes.has(d.toLowerCase()));
      if (faltantes.length === 0) {
        notify("Todas as disciplinas padrão já estão neste ano letivo.");
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_boletim_notas")
        .insert(
          faltantes.map((disc) => ({
            aluno_id: aluno.id,
            escola_id: escolaId,
            ano_letivo: anoBoletim,
            disciplina: disc,
            faltas: 0,
            situacao: "cursando",
            atualizado_por: userId || null,
          }))
        )
        .select("*");
      if (error) {
        alert("Erro ao criar grade: " + error.message);
        return;
      }
      if (data) setNotas((prev) => [...prev, ...data]);
      notify(`Grade curricular (${faltantes.length} disciplinas) carregada para ${anoBoletim}!`);
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarDisciplina(e: React.FormEvent) {
    e.preventDefault();
    if (!novaDisciplina.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_boletim_notas")
        .insert({
          aluno_id: aluno.id,
          escola_id: escolaId,
          ano_letivo: anoBoletim,
          disciplina: novaDisciplina.trim(),
          faltas: 0,
          situacao: "cursando",
          atualizado_por: userId || null,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao incluir disciplina: " + error.message);
        return;
      }
      if (data) setNotas((prev) => [...prev, data]);
      setNovaDisciplina("");
      notify("Disciplina adicionada ao boletim!");
    } finally {
      setSalvando(false);
    }
  }

  function atualizarCampoNotaLocal(id: string, campo: string, valor: any) {
    setNotas((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const atualizado = { ...row, [campo]: valor };
        atualizado.media_final = calcularMedia(
          atualizado.nota_b1,
          atualizado.nota_b2,
          atualizado.nota_b3,
          atualizado.nota_b4,
          atualizado.recuperacao
        );
        return atualizado;
      })
    );
  }

  async function salvarLinhaBoletim(row: any) {
    setSalvando(true);
    try {
      const toNum = (v: any) =>
        v === "" || v === null || v === undefined ? null : Number(v);
      const media = calcularMedia(
        row.nota_b1,
        row.nota_b2,
        row.nota_b3,
        row.nota_b4,
        row.recuperacao
      );
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escola_boletim_notas")
        .update({
          nota_b1: toNum(row.nota_b1),
          nota_b2: toNum(row.nota_b2),
          nota_b3: toNum(row.nota_b3),
          nota_b4: toNum(row.nota_b4),
          recuperacao: toNum(row.recuperacao),
          media_final: media,
          faltas: Math.max(0, Number(row.faltas || 0)),
          situacao: row.situacao || "cursando",
          parecer_descritivo: row.parecer_descritivo || "",
          atualizado_por: userId || null,
          atualizado_em: new Date().toISOString(),
        })
        .eq("id", row.id);
      if (error) {
        alert("Erro ao salvar nota: " + error.message);
        return;
      }
      notify(`Boletim de ${row.disciplina} atualizado!`);
    } finally {
      setSalvando(false);
    }
  }

  async function removerLinhaBoletim(id: string) {
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_boletim_notas").delete().eq("id", id);
    setNotas((prev) => prev.filter((n) => n.id !== id));
    notify("Disciplina removida do boletim.");
  }

  // --- ABA 3: PROVAS & TRABALHOS (PROFESSOR APLICA; COORDENAÇÃO VÊ RESUMO) ---
  const resumoProvas = useMemo(() => {
    const comNota = provas
      .map((p) => (p.nota === null || p.nota === undefined || p.nota === "" ? null : Number(p.nota)))
      .filter((v): v is number => v !== null && !Number.isNaN(v));
    const mediaGeral =
      comNota.length > 0
        ? Math.round((comNota.reduce((a, b) => a + b, 0) / comNota.length) * 10) / 10
        : null;
    const qtdProvas = provas.filter((p) => p.tipo === "prova" || p.tipo === "simulado").length;
    const qtdTrabalhos = provas.length - qtdProvas;
    return { total: provas.length, mediaGeral, qtdProvas, qtdTrabalhos };
  }, [provas]);

  async function adicionarProvaTrabalho(e: React.FormEvent) {
    e.preventDefault();
    if (!podeLancarComoProfessor || !novaProva.titulo.trim()) return;
    setSalvando(true);
    try {
      let arquivoUrl: string | null = null;
      if (arquivoProva) {
        const { secureUrl } = await uploadVerticeDocumento("institucional", aluno.id, arquivoProva);
        if (secureUrl) arquivoUrl = secureUrl;
      }
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_provas_trabalhos")
        .insert({
          aluno_id: aluno.id,
          escola_id: escolaId,
          ano_letivo: anoAtual,
          bimestre: novaProva.bimestre,
          disciplina: novaProva.disciplina.trim() || "Geral",
          tipo: novaProva.tipo,
          titulo: novaProva.titulo.trim(),
          data_aplicacao: novaProva.data_aplicacao,
          nota: novaProva.nota === "" ? null : Number(novaProva.nota),
          valor_maximo: Number(novaProva.valor_maximo || 10),
          arquivo_url: arquivoUrl,
          observacoes: novaProva.observacoes.trim(),
          criado_por: userId || null,
          criado_por_nome: autorNome,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao arquivar prova/trabalho: " + error.message);
        return;
      }
      if (data) setProvas((prev) => [data, ...prev]);
      setNovaProva({ ...novaProva, titulo: "", nota: "", observacoes: "" });
      setArquivoProva(null);
      notify("Prova / Trabalho arquivado na pasta do estudante!");
    } finally {
      setSalvando(false);
    }
  }

  async function removerProva(id: string) {
    if (!podeLancarComoProfessor) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_provas_trabalhos").delete().eq("id", id);
    setProvas((prev) => prev.filter((p) => p.id !== id));
    notify("Registro removido.");
  }

  // --- ABA 4: FREQUÊNCIA & FALTAS (PROFESSOR REGISTRA CHAMADA; COORDENAÇÃO ABONA COM ATESTADO) ---
  const resumoFreq = useMemo(() => {
    const faltasNaoJust = frequencias
      .filter((f) => f.tipo === "falta")
      .reduce((a, b) => a + Number(b.aulas_perdidas || 1), 0);
    const faltasJust = frequencias
      .filter((f) => f.tipo === "falta_justificada")
      .reduce((a, b) => a + Number(b.aulas_perdidas || 1), 0);
    const atrasos = frequencias.filter((f) => f.tipo === "atraso").length;
    const saidas = frequencias.filter((f) => f.tipo === "saida_antecipada").length;
    // Faltas justificadas/abonadas não penalizam a frequência de aprovação
    const freqEstimada = Math.max(
      0,
      Math.min(100, Math.round(((200 - faltasNaoJust) / 200) * 1000) / 10)
    );
    return { faltasNaoJust, faltasJust, atrasos, saidas, freqEstimada };
  }, [frequencias]);

  async function registrarChamadaProfessor(e: React.FormEvent) {
    e.preventDefault();
    if (!podeLancarComoProfessor) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_frequencia_faltas")
        .insert({
          aluno_id: aluno.id,
          escola_id: escolaId,
          data_registro: novaFreq.data_registro,
          tipo: novaFreq.tipo,
          aulas_perdidas: Math.max(1, Number(novaFreq.aulas_perdidas || 1)),
          motivo: novaFreq.motivo.trim(),
          registrado_por: userId || null,
          registrado_por_nome: autorNome,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao registrar chamada: " + error.message);
        return;
      }
      if (data) setFrequencias((prev) => [data, ...prev]);
      setNovaFreq({ ...novaFreq, motivo: "", aulas_perdidas: 1 });
      notify("Registro de chamada salvo!");
    } finally {
      setSalvando(false);
    }
  }

  async function abonarFaltaComAtestado(faltaId: string) {
    if (!isGestor) return;
    setSalvando(true);
    try {
      let atestadoUrl: string | null = null;
      if (arquivoAtestadoAbono) {
        const { secureUrl, error: upErr } = await uploadVerticeDocumento(
          "institucional",
          aluno.id,
          arquivoAtestadoAbono
        );
        if (upErr) {
          alert("Erro ao enviar atestado: " + upErr);
          return;
        }
        if (secureUrl) atestadoUrl = secureUrl;
      }

      const registroAtual = frequencias.find((f) => f.id === faltaId);
      const motivoFinal = [
        registroAtual?.motivo ? `${registroAtual.motivo} • ` : "",
        abonoMotivo.trim()
          ? `Abono/Atestado (${autorNome}): ${abonoMotivo.trim()}`
          : `Falta abonada com atestado pela Coordenação (${autorNome})`,
      ].join("");

      const supabase = createVerticeBrowserClient();
      const patch: Record<string, any> = {
        tipo: "falta_justificada",
        motivo: motivoFinal,
      };
      if (atestadoUrl) patch.atestado_url = atestadoUrl;

      const { data, error } = await supabase
        .from("escola_frequencia_faltas")
        .update(patch)
        .eq("id", faltaId)
        .select("*")
        .single();

      if (error) {
        alert("Erro ao abonar falta: " + error.message);
        return;
      }

      if (data) {
        setFrequencias((prev) => prev.map((f) => (f.id === faltaId ? data : f)));
      }
      setAbonandoId(null);
      setAbonoMotivo("");
      setArquivoAtestadoAbono(null);
      notify("Atestado anexado e falta abonada com sucesso!");
    } finally {
      setSalvando(false);
    }
  }

  async function removerFrequencia(id: string) {
    if (!podeLancarComoProfessor) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_frequencia_faltas").delete().eq("id", id);
    setFrequencias((prev) => prev.filter((f) => f.id !== id));
    notify("Registro de frequência removido.");
  }

  // --- ABA 5: OCORRÊNCIAS & ADVERTÊNCIAS ---
  async function adicionarOcorrencia(e: React.FormEvent) {
    e.preventDefault();
    if (!novaOcor.titulo.trim() || !novaOcor.descricao.trim()) return;
    setSalvando(true);
    try {
      let anexoUrl: string | null = null;
      if (arquivoOcor) {
        const { secureUrl } = await uploadVerticeDocumento("institucional", aluno.id, arquivoOcor);
        if (secureUrl) anexoUrl = secureUrl;
      }
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_ocorrencias_disciplinares")
        .insert({
          aluno_id: aluno.id,
          escola_id: escolaId,
          data_ocorrencia: novaOcor.data_ocorrencia,
          tipo: novaOcor.tipo,
          gravidade: novaOcor.gravidade,
          titulo: novaOcor.titulo.trim(),
          descricao: novaOcor.descricao.trim(),
          medida_adotada: novaOcor.medida_adotada.trim(),
          anexo_url: anexoUrl,
          registrado_por: userId || null,
          registrado_por_nome: autorNome,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao registrar ocorrência: " + error.message);
        return;
      }
      if (data) setOcorrencias((prev) => [data, ...prev]);
      setNovaOcor({ ...novaOcor, titulo: "", descricao: "", medida_adotada: "" });
      setArquivoOcor(null);
      notify("Registro disciplinar / atendimento arquivado!");
    } finally {
      setSalvando(false);
    }
  }

  async function marcarCienciaFamiliaOcorrencia(id: string) {
    const agora = new Date().toISOString();
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("escola_ocorrencias_disciplinares")
      .update({ familia_ciente: true, familia_ciente_em: agora })
      .eq("id", id);
    setOcorrencias((prev) =>
      prev.map((o) => (o.id === id ? { ...o, familia_ciente: true, familia_ciente_em: agora } : o))
    );
    notify("Ciência da família registrada com data e hora!");
  }

  async function removerOcorrencia(id: string) {
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_ocorrencias_disciplinares").delete().eq("id", id);
    setOcorrencias((prev) => prev.filter((o) => o.id !== id));
    notify("Ocorrência removida.");
  }

  const disciplinasUnicasProvas = useMemo(() => {
    const s = new Set<string>(provas.map((p) => p.disciplina).filter(Boolean));
    return Array.from(s);
  }, [provas]);

  const provasFiltradas = useMemo(() => {
    if (filtroDiscProva === "todas") return provas;
    return provas.filter((p) => p.disciplina === filtroDiscProva);
  }, [provas, filtroDiscProva]);

  const ABAS: Array<{ id: AbaRegular; label: string; count?: number; icon: any }> = [
    { id: "ficha", label: "1. Ficha, Contrato & Docs", count: documentos.length, icon: FolderOpen },
    { id: "boletim", label: "2. Boletim & Histórico", count: notasAno.length, icon: GraduationCap },
    {
      id: "provas",
      label: podeLancarComoProfessor ? "3. Provas & Trabalhos" : "3. Resumo de Provas",
      count: provas.length,
      icon: FileText,
    },
    {
      id: "frequencia",
      label: podeLancarComoProfessor ? "4. Frequência & Chamada" : "4. Frequência & Abonos",
      count: frequencias.length,
      icon: CalendarDays,
    },
    { id: "ocorrencias", label: "5. Ocorrências & Advertências", count: ocorrencias.length, icon: AlertTriangle },
  ];

  return (
    <div className="space-y-4 text-xs">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-800 shadow-2xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Barra de 5 Abas */}
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-300">
        <div className="flex flex-wrap gap-1.5">
          {ABAS.map((t) => {
            const Icon = t.icon;
            const ativa = aba === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAba(t.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-3.5 py-2.5 font-extrabold transition ${
                  ativa
                    ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                    : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/75"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${ativa ? "text-[#2D6A4F]" : "text-slate-500"}`} />
                {t.label}
                {typeof t.count === "number" && t.count > 0 && (
                  <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Alternador exclusivo do Master para testar lado Coordenador x Professor */}
        {isMaster && (aba === "provas" || aba === "frequencia") && (
          <div className="mb-1.5 flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-[10.5px]">
            <span className="px-1.5 font-bold text-slate-500">Simular:</span>
            <button
              type="button"
              onClick={() => setModoMaster("coordenacao")}
              className={`cursor-pointer rounded-lg px-2.5 py-1 font-extrabold ${
                modoMaster === "coordenacao"
                  ? "bg-[#1B3A36] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Coordenação
            </button>
            <button
              type="button"
              onClick={() => setModoMaster("professor")}
              className={`cursor-pointer rounded-lg px-2.5 py-1 font-extrabold ${
                modoMaster === "professor"
                  ? "bg-[#1F3F7A] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Professor
            </button>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* ABA 1: FICHA IMUTÁVEL DE MATRÍCULA + CONTRATO + DOCUMENTOS           */}
      {/* ===================================================================== */}
      {aba === "ficha" && (
        <div className="space-y-4">
          <ContratoMatriculaCard
            aluno={aluno}
            userId={userId}
            perfil={perfil}
            isGestor={isGestor}
            precisaPei={precisaPei}
            onTogglePrecisaPei={onTogglePrecisaPei}
            ocultarCabecalhoId={true}
          />

          {/* Ficha Individual — Modo Leitura por padrão (RG e Data de Nascimento IMUTÁVEIS) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                  <HeartPulse className="h-4 w-4 text-[#2D6A4F]" />
                  Ficha Individual de Matrícula, Contatos &amp; Saúde Escolar
                </h3>
                <p className="text-[11px] text-slate-500">
                  Dados civis de matrícula (RA, RG e Data de Nascimento) são fixos e protegidos contra alteração acidental.
                </p>
              </div>
              {isGestor && !editandoContatos && (
                <button
                  type="button"
                  onClick={() => setEditandoContatos(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  Editar Contatos, Saúde & Retirada
                </button>
              )}
            </div>

            {/* Bloco fixo e imutável da matrícula */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5">
              <p className="mb-2 flex items-center gap-1 text-[10.5px] font-extrabold uppercase text-slate-500">
                <Lock className="h-3 w-3 text-slate-400" />
                Dados Fixos de Matrícula (somente leitura)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-500">Nome Completo</p>
                  <p className="font-extrabold text-[#1B3A36]">
                    {formatarNomeProprioPtBr(aluno?.nome)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500">RA Permanente</p>
                  <p className="font-mono font-extrabold text-[#1B3A36]">
                    {aluno?.ra_matricula || "Em geração"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500">RG do Estudante</p>
                  <p className="font-bold text-slate-800">
                    {aluno?.rg_estudante || "Não informado na matrícula"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500">Data de Nascimento</p>
                  <p className="font-bold text-slate-800">
                    {aluno?.data_nascimento
                      ? new Date(aluno.data_nascimento + "T12:00:00").toLocaleDateString("pt-BR")
                      : "Não informada"}
                  </p>
                </div>
              </div>
            </div>

            {/* Modo leitura (padrão) vs. edição pontual de Contatos / Saúde */}
            {!editandoContatos ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Responsável Principal
                    </p>
                    <p className="mt-1 font-extrabold text-[#1B3A36]">
                      {ficha.responsavel_1 || "Não informado"}{" "}
                      {ficha.responsavel_1_parentesco ? `(${ficha.responsavel_1_parentesco})` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Tel.: {ficha.responsavel_1_telefone || "—"} • E-mail:{" "}
                      {ficha.responsavel_1_email || "—"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      2º Responsável &amp; Emergência
                    </p>
                    <p className="mt-1 font-bold text-slate-800">
                      {ficha.responsavel_2 || "Sem 2º responsável"}{" "}
                      {ficha.responsavel_2_telefone ? `• ${ficha.responsavel_2_telefone}` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Emergência: {ficha.contato_emergencia_nome || "—"}{" "}
                      {ficha.telefone_emergencia ? `(${ficha.telefone_emergencia})` : ""}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Saúde Escolar
                    </p>
                    <p className="mt-1 font-bold text-slate-800">
                      Tipo Sanguíneo: {ficha.tipo_sanguineo || "—"} • Plano:{" "}
                      {ficha.plano_saude || "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Alergias/Restrições: {ficha.alergias_restricoes || "Nenhuma informada"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Pessoas Autorizadas à Retirada
                    </p>
                    <p className="mt-1 text-[11px] text-slate-700">
                      {ficha.pessoas_autorizadas_retirada || "Somente responsáveis legais cadastrados."}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">
                      Autorizações &amp; Observações da Secretaria
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          ficha.autorizacao_uso_imagem
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200/70 text-slate-600"
                        }`}
                      >
                        Uso de Imagem: {ficha.autorizacao_uso_imagem ? "Autorizado" : "Não autorizado"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          ficha.autorizacao_passeios
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200/70 text-slate-600"
                        }`}
                      >
                        Passeios: {ficha.autorizacao_passeios ? "Autorizado" : "Sob consulta"}
                      </span>
                    </div>
                    {ficha.observacoes_secretaria && (
                      <p className="mt-1.5 text-[11px] text-slate-600">
                        {ficha.observacoes_secretaria}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={salvarContatosSaude} className="space-y-3.5 rounded-xl border border-emerald-200 bg-emerald-50/25 p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Responsável 1</label>
                    <input
                      value={ficha.responsavel_1}
                      onChange={(e) => setFicha({ ...ficha, responsavel_1: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Parentesco</label>
                    <input
                      value={ficha.responsavel_1_parentesco}
                      onChange={(e) => setFicha({ ...ficha, responsavel_1_parentesco: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Telefone / WhatsApp</label>
                    <input
                      value={ficha.responsavel_1_telefone}
                      onChange={(e) => setFicha({ ...ficha, responsavel_1_telefone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">E-mail</label>
                    <input
                      type="email"
                      value={ficha.responsavel_1_email}
                      onChange={(e) => setFicha({ ...ficha, responsavel_1_email: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Responsável 2</label>
                    <input
                      value={ficha.responsavel_2}
                      onChange={(e) => setFicha({ ...ficha, responsavel_2: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Telefone Resp. 2</label>
                    <input
                      value={ficha.responsavel_2_telefone}
                      onChange={(e) => setFicha({ ...ficha, responsavel_2_telefone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Contato de Emergência</label>
                    <input
                      value={ficha.contato_emergencia_nome}
                      onChange={(e) => setFicha({ ...ficha, contato_emergencia_nome: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Tel. Emergência</label>
                    <input
                      value={ficha.telefone_emergencia}
                      onChange={(e) => setFicha({ ...ficha, telefone_emergencia: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Tipo Sanguíneo</label>
                    <input
                      value={ficha.tipo_sanguineo}
                      onChange={(e) => setFicha({ ...ficha, tipo_sanguineo: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Plano de Saúde / Convênio</label>
                    <input
                      value={ficha.plano_saude}
                      onChange={(e) => setFicha({ ...ficha, plano_saude: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Alergias / Restrições</label>
                    <input
                      value={ficha.alergias_restricoes}
                      onChange={(e) => setFicha({ ...ficha, alergias_restricoes: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Pessoas Autorizadas à Retirada
                    </label>
                    <textarea
                      rows={2}
                      value={ficha.pessoas_autorizadas_retirada}
                      onChange={(e) =>
                        setFicha({ ...ficha, pessoas_autorizadas_retirada: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Observações da Secretaria
                    </label>
                    <textarea
                      rows={2}
                      value={ficha.observacoes_secretaria}
                      onChange={(e) =>
                        setFicha({ ...ficha, observacoes_secretaria: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2">
                    <span className="font-bold text-slate-700">Autorização de Uso de Imagem (LGPD)</span>
                    <input
                      type="checkbox"
                      checked={ficha.autorizacao_uso_imagem}
                      onChange={(e) =>
                        setFicha({ ...ficha, autorizacao_uso_imagem: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#1B3A36]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2">
                    <span className="font-bold text-slate-700">Autorização para Passeios</span>
                    <input
                      type="checkbox"
                      checked={ficha.autorizacao_passeios}
                      onChange={(e) =>
                        setFicha({ ...ficha, autorizacao_passeios: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#1B3A36]"
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditandoContatos(false)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5 text-emerald-300" />
                    {salvando ? "Salvando..." : "Salvar Alterações"}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Documentos da Pasta Individual */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <FolderOpen className="h-4 w-4 text-[#2D6A4F]" />
                Documentos da Pasta Individual do Aluno ({documentos.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Arquive certidão/RG, comprovante de residência, carteira de vacinação, histórico anterior, transferências e declarações.
              </p>
            </div>

            {isGestor && (
              <form
                onSubmit={adicionarDocumento}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 md:grid-cols-4"
              >
                <div>
                  <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                    Tipo de Documento
                  </label>
                  <select
                    value={novoDoc.categoria}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const found = DOCS_PADRAO_SECRETARIA.find((d) => d.id === cat);
                      setNovoDoc({
                        ...novoDoc,
                        categoria: cat,
                        titulo: found ? found.label : novoDoc.titulo,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    {DOCS_PADRAO_SECRETARIA.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                    Título / Identificação *
                  </label>
                  <input
                    required
                    value={novoDoc.titulo}
                    onChange={(e) => setNovoDoc({ ...novoDoc, titulo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                    Arquivo (PDF ou Foto — opcional)
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2">
                    <span className="truncate text-[11px] font-semibold text-slate-600">
                      {arquivoDoc ? arquivoDoc.name : "Anexar arquivo..."}
                    </span>
                    <Upload className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={(e) => setArquivoDoc(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={salvando}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5 text-emerald-300" />
                    Arquivar Documento
                  </button>
                </div>
              </form>
            )}

            {documentos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-500">
                Nenhum documento anexado ainda.
              </p>
            ) : (
              <div className="space-y-2">
                {documentos.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#1B3A36]">{doc.titulo}</p>
                      <p className="text-[10.5px] text-slate-500">
                        Arquivado em {new Date(doc.criado_em).toLocaleDateString("pt-BR")} por{" "}
                        {doc.criado_por_nome || "Secretaria"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.arquivo_url && (
                        <a
                          href={doc.arquivo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-extrabold text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Abrir
                        </a>
                      )}
                      {isGestor && (
                        <button
                          type="button"
                          onClick={() => removerDocumento(doc.id)}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 2: BOLETIM & HISTÓRICO ESCOLAR + EVOLUÇÃO BIMESTRAL              */}
      {/* ===================================================================== */}
      {aba === "boletim" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <GraduationCap className="h-4 w-4 text-[#2D6A4F]" />
                Boletim Escolar &amp; Evolução Bimestral (LDB Art. 12 e 24)
              </h3>
              <p className="text-[11px] text-slate-500">
                Acompanhamento de notas bimestrais, recuperação, evolução em relação ao bimestre anterior e faltas por disciplina.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {evolucaoBoletim && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <span className="font-extrabold text-[#1B3A36]">
                    {evolucaoBoletim.ult.bim}º Bim: {evolucaoBoletim.ult.media.toFixed(1)}
                  </span>
                  {evolucaoBoletim.delta !== null && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                        evolucaoBoletim.delta > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : evolucaoBoletim.delta < 0
                          ? "bg-rose-100 text-rose-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {evolucaoBoletim.delta > 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : evolucaoBoletim.delta < 0 ? (
                        <TrendingDown className="h-3 w-3" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                      {evolucaoBoletim.delta > 0 ? "+" : ""}
                      {evolucaoBoletim.delta.toFixed(1)} vs. {evolucaoBoletim.ant?.bim}º bim.
                    </span>
                  )}
                </div>
              )}

              <select
                value={anoBoletim}
                onChange={(e) => setAnoBoletim(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-extrabold text-[#1B3A36]"
              >
                {[anoAtual + 1, anoAtual, anoAtual - 1, anoAtual - 2].map((a) => (
                  <option key={a} value={a}>
                    Ano Letivo {a}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={salvando}
                onClick={carregarGradePadrao}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#2D6A4F]" />
                Carregar Grade Padrão (BNCC)
              </button>
            </div>
          </div>

          <form onSubmit={adicionarDisciplina} className="flex flex-wrap gap-2">
            <input
              value={novaDisciplina}
              onChange={(e) => setNovaDisciplina(e.target.value)}
              placeholder="Adicionar disciplina personalizada (ex.: Filosofia, Robótica, Espanhol)..."
              className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-3 py-2"
            />
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-300" /> Incluir Disciplina
            </button>
          </form>

          {notasAno.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-2">
              <p className="font-bold text-slate-700">
                Nenhuma disciplina lançada no boletim de {anoBoletim}.
              </p>
              <p className="text-[11px] text-slate-500">
                Clique em <strong>Carregar Grade Padrão (BNCC)</strong> acima para gerar todas as matérias automaticamente em 1 clique.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="bg-[#1B3A36] text-white">
                    <th className="px-3 py-2.5 font-extrabold">Disciplina</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">1º Bim</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">2º Bim</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">3º Bim</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">4º Bim</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">Recup.</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">Média</th>
                    <th className="px-2 py-2.5 text-center font-extrabold">Faltas</th>
                    <th className="px-2 py-2.5 font-extrabold">Situação</th>
                    <th className="px-2 py-2.5 text-right font-extrabold">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {notasAno.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-extrabold text-[#1B3A36]">{row.disciplina}</td>
                      {["nota_b1", "nota_b2", "nota_b3", "nota_b4", "recuperacao"].map((c) => (
                        <td key={c} className="px-1.5 py-2 text-center">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            value={row[c] ?? ""}
                            onChange={(e) => atualizarCampoNotaLocal(row.id, c, e.target.value)}
                            className="w-14 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-center font-bold"
                          />
                        </td>
                      ))}
                      <td className="px-2 py-2 text-center">
                        <span
                          className={`inline-block rounded-lg px-2 py-1 font-extrabold ${
                            row.media_final === null || row.media_final === undefined
                              ? "bg-slate-100 text-slate-400"
                              : Number(row.media_final) >= 6
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {row.media_final !== null && row.media_final !== undefined
                            ? Number(row.media_final).toFixed(1)
                            : "—"}
                        </span>
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min="0"
                          value={row.faltas ?? 0}
                          onChange={(e) => atualizarCampoNotaLocal(row.id, "faltas", e.target.value)}
                          className="w-12 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-center font-bold"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <select
                          value={row.situacao || "cursando"}
                          onChange={(e) => atualizarCampoNotaLocal(row.id, "situacao", e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold text-[#1B3A36]"
                        >
                          <option value="cursando">Cursando</option>
                          <option value="aprovado">Aprovado</option>
                          <option value="recuperacao">Em Recuperação</option>
                          <option value="conselho_classe">Conselho de Classe</option>
                          <option value="retido">Retido</option>
                        </select>
                      </td>
                      <td className="px-2 py-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => salvarLinhaBoletim(row)}
                            className="cursor-pointer rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[10.5px] font-extrabold text-white hover:opacity-95"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => removerLinhaBoletim(row.id)}
                            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* ABA 3: PROVAS & TRABALHOS                                            */}
      {/*   * Coordenador/Diretor: SOMENTE RESUMO + consulta dos arquivos       */}
      {/*   * Professor: atribui, aplica e arquiva provas e trabalhos           */}
      {/* ===================================================================== */}
      {aba === "provas" && (
        <div className="space-y-4">
          {/* Resumo de Atividades e Provas (sempre visível para Coordenação e Professor) */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Total de Atividades</p>
              <p className="mt-1 text-xl font-extrabold text-[#1B3A36]">{resumoProvas.total}</p>
              <p className="text-[10px] text-slate-500">Aplicadas pelos professores</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Provas / Simulados</p>
              <p className="mt-1 text-xl font-extrabold text-[#1F3F7A]">{resumoProvas.qtdProvas}</p>
              <p className="text-[10px] text-slate-500">Avaliações formais</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Trabalhos / Projetos</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-700">{resumoProvas.qtdTrabalhos}</p>
              <p className="text-[10px] text-slate-500">Atividades complementares</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Média das Avaliações</p>
              <p
                className={`mt-1 text-xl font-extrabold ${
                  resumoProvas.mediaGeral === null
                    ? "text-slate-400"
                    : resumoProvas.mediaGeral >= 6
                    ? "text-emerald-700"
                    : "text-rose-700"
                }`}
              >
                {resumoProvas.mediaGeral !== null ? resumoProvas.mediaGeral.toFixed(1) : "—"}
              </p>
              <p className="text-[10px] text-slate-500">Desempenho consolidado</p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                  <FileText className="h-4 w-4 text-[#2D6A4F]" />
                  {podeLancarComoProfessor
                    ? `Aplicar & Arquivar Provas e Trabalhos (${provas.length})`
                    : `Resumo de Provas e Trabalhos Aplicados (${provas.length})`}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {podeLancarComoProfessor
                    ? "Atribua, lance notas e anexe as provas corrigidas, trabalhos e redações do estudante."
                    : "Visão de acompanhamento da Coordenação — a aplicação e o lançamento de provas e trabalhos são feitos pelo Professor da turma."}
                </p>
              </div>
              {disciplinasUnicasProvas.length > 0 && (
                <select
                  value={filtroDiscProva}
                  onChange={(e) => setFiltroDiscProva(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-[#1B3A36]"
                >
                  <option value="todas">Todas as disciplinas</option>
                  {disciplinasUnicasProvas.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Formulário de atribuição/lançamento APENAS para Professor */}
            {podeLancarComoProfessor ? (
              <form
                onSubmit={adicionarProvaTrabalho}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Disciplina *</label>
                    <input
                      required
                      list="lista-disciplinas-bncc"
                      value={novaProva.disciplina}
                      onChange={(e) => setNovaProva({ ...novaProva, disciplina: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                    <datalist id="lista-disciplinas-bncc">
                      {DISCIPLINAS_BNCC_PADRAO.map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Tipo *</label>
                    <select
                      value={novaProva.tipo}
                      onChange={(e) => setNovaProva({ ...novaProva, tipo: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                    >
                      {TIPOS_AVALIACAO.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Bimestre</label>
                    <select
                      value={novaProva.bimestre}
                      onChange={(e) => setNovaProva({ ...novaProva, bimestre: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                    >
                      <option value="1º Bimestre">1º Bimestre</option>
                      <option value="2º Bimestre">2º Bimestre</option>
                      <option value="3º Bimestre">3º Bimestre</option>
                      <option value="4º Bimestre">4º Bimestre</option>
                      <option value="Recuperação Final">Recuperação Final</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Data de Aplicação</label>
                    <input
                      type="date"
                      value={novaProva.data_aplicacao}
                      onChange={(e) => setNovaProva({ ...novaProva, data_aplicacao: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                  <div className="md:col-span-2">
                    <label className="mb-1 block font-bold text-slate-700">
                      Título da Prova ou Trabalho *
                    </label>
                    <input
                      required
                      value={novaProva.titulo}
                      onChange={(e) => setNovaProva({ ...novaProva, titulo: e.target.value })}
                      placeholder="Ex.: Prova Bimestral de Frações / Trabalho Sistema Solar"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Nota Obtida (0 a 10)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      value={novaProva.nota}
                      onChange={(e) => setNovaProva({ ...novaProva, nota: e.target.value })}
                      placeholder="Ex.: 8.5"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Anexar Prova / Trabalho (PDF/Foto)
                    </label>
                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2">
                      <span className="truncate font-semibold text-slate-600">
                        {arquivoProva ? arquivoProva.name : "Escolher arquivo..."}
                      </span>
                      <Upload className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
                      <input
                        type="file"
                        accept="application/pdf,image/*"
                        onChange={(e) => setArquivoProva(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={novaProva.observacoes}
                    onChange={(e) => setNovaProva({ ...novaProva, observacoes: e.target.value })}
                    placeholder="Observações do professor sobre o desempenho nesta avaliação (opcional)"
                    className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={salvando}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white"
                  >
                    <Plus className="h-3.5 w-3.5 text-emerald-300" />
                    Arquivar Prova / Trabalho
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/45 px-3.5 py-2.5 text-[11px] font-semibold text-[#1F3F7A]">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#5A94D4]" />
                Somente o Professor da turma atribui, aplica e lança provas e trabalhos. Aqui a Coordenação acompanha o resumo e consulta os documentos arquivados.
              </div>
            )}

            {provasFiltradas.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-500">
                Nenhuma prova ou trabalho lançado pelos professores para este estudante até o momento.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {provasFiltradas.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50/55 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                            {p.disciplina}
                          </span>
                          <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {p.bimestre}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {p.data_aplicacao
                              ? new Date(p.data_aplicacao + "T12:00:00").toLocaleDateString("pt-BR")
                              : ""}
                          </span>
                        </div>
                        <h4 className="mt-1 text-sm font-extrabold text-[#1B3A36]">{p.titulo}</h4>
                        {p.observacoes && (
                          <p className="mt-0.5 text-[11px] text-slate-600">{p.observacoes}</p>
                        )}
                      </div>

                      {p.nota !== null && p.nota !== undefined && (
                        <span
                          className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-extrabold ${
                            Number(p.nota) >= 6
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {Number(p.nota).toFixed(1)} / {Number(p.valor_maximo || 10).toFixed(0)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200/70 pt-2">
                      <span className="text-[10px] text-slate-500">
                        Aplicado por {p.criado_por_nome || "Professor(a)"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {p.arquivo_url && (
                          <a
                            href={p.arquivo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-200 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-800 hover:bg-emerald-50"
                          >
                            <ExternalLink className="h-3 w-3" /> Ver Arquivo
                          </a>
                        )}
                        {podeLancarComoProfessor && (
                          <button
                            type="button"
                            onClick={() => removerProva(p.id)}
                            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 4: FREQUÊNCIA & FALTAS                                           */}
      {/*   * Professor: registra faltas da chamada em sala                     */}
      {/*   * Coordenador: vê resumo e anexa atestado para ABONAR falta         */}
      {/* ===================================================================== */}
      {aba === "frequencia" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Frequência p/ Aprovação</p>
              <p
                className={`mt-1 text-xl font-extrabold ${
                  resumoFreq.freqEstimada >= 75 ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {resumoFreq.freqEstimada}%
              </p>
              <p className="text-[10px] text-slate-500">Mínimo LDB: 75%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Faltas s/ Justif.</p>
              <p className="mt-1 text-xl font-extrabold text-rose-700">{resumoFreq.faltasNaoJust}</p>
              <p className="text-[10px] text-slate-500">Lançadas na chamada</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Abonadas / Atestado</p>
              <p className="mt-1 text-xl font-extrabold text-[#1F3F7A]">{resumoFreq.faltasJust}</p>
              <p className="text-[10px] text-slate-500">Justificadas na secretaria</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Atrasos</p>
              <p className="mt-1 text-xl font-extrabold text-amber-700">{resumoFreq.atrasos}</p>
              <p className="text-[10px] text-slate-500">Registros</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <p className="text-[10px] font-bold uppercase text-slate-400">Saídas Antecip.</p>
              <p className="mt-1 text-xl font-extrabold text-slate-700">{resumoFreq.saidas}</p>
              <p className="text-[10px] text-slate-500">Autorizadas</p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <CalendarDays className="h-4 w-4 text-[#2D6A4F]" />
                {podeLancarComoProfessor
                  ? "Chamada em Sala — Registrar Falta, Atraso ou Saída"
                  : "Resumo de Frequência & Abono de Faltas com Atestado"}
              </h3>
              <p className="text-[11px] text-slate-500">
                {podeLancarComoProfessor
                  ? "Registre faltas durante a chamada em sala de aula. Atestados entregues na secretaria serão anexados pela Coordenação."
                  : "As faltas são lançadas pelo Professor durante a chamada em sala. Quando os pais entregam atestado na secretaria, clique em 'Anexar Atestado & Abonar' na falta correspondente."}
              </p>
            </div>

            {podeLancarComoProfessor ? (
              <form
                onSubmit={registrarChamadaProfessor}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-4"
              >
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Data da Chamada *</label>
                  <input
                    required
                    type="date"
                    value={novaFreq.data_registro}
                    onChange={(e) => setNovaFreq({ ...novaFreq, data_registro: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Registro *</label>
                  <select
                    value={novaFreq.tipo}
                    onChange={(e) =>
                      setNovaFreq({
                        ...novaFreq,
                        tipo: e.target.value as "falta" | "atraso" | "saida_antecipada",
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    <option value="falta">Falta em Sala (Chamada)</option>
                    <option value="atraso">Atraso na Entrada</option>
                    <option value="saida_antecipada">Saída Antecipada</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Qtd. Aulas</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={novaFreq.aulas_perdidas}
                    onChange={(e) =>
                      setNovaFreq({ ...novaFreq, aulas_perdidas: Number(e.target.value || 1) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={salvando}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2 font-extrabold text-white"
                  >
                    <Plus className="h-3.5 w-3.5 text-emerald-300" /> Lançar na Chamada
                  </button>
                </div>
                <div className="md:col-span-4">
                  <input
                    value={novaFreq.motivo}
                    onChange={(e) => setNovaFreq({ ...novaFreq, motivo: e.target.value })}
                    placeholder="Observação do professor (opcional — ex.: ausente na aula de Matemática)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  />
                </div>
              </form>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/45 px-3.5 py-2.5 text-[11px] font-semibold text-[#1F3F7A]">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#5A94D4]" />
                A Coordenação não lança novas faltas — elas chegam automaticamente da chamada feita pelo Professor em sala. Para abonar uma falta com atestado médico entregue pelos pais, clique no botão de abono ao lado da falta abaixo.
              </div>
            )}

            {frequencias.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-500">
                Nenhuma falta, atraso ou saída antecipada registrada na chamada — 100% de presença até o momento.
              </p>
            ) : (
              <div className="space-y-2.5">
                {frequencias.map((f) => {
                  const emAbono = abonandoId === f.id;
                  return (
                    <div
                      key={f.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/55 px-3.5 py-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-extrabold text-[#1B3A36]">
                            {f.data_registro
                              ? new Date(f.data_registro + "T12:00:00").toLocaleDateString("pt-BR")
                              : ""}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              f.tipo === "falta"
                                ? "bg-rose-100 text-rose-800"
                                : f.tipo === "falta_justificada"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {f.tipo === "falta"
                              ? `Falta s/ justificativa (${f.aulas_perdidas}x)`
                              : f.tipo === "falta_justificada"
                              ? `Abonada / Atestado (${f.aulas_perdidas}x)`
                              : f.tipo === "atraso"
                              ? "Atraso"
                              : "Saída Antecipada"}
                          </span>
                          <span className="text-slate-700">{f.motivo || "Registrada na chamada"}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {f.atestado_url && (
                            <a
                              href={f.atestado_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-800"
                            >
                              <ExternalLink className="h-3 w-3" /> Ver Atestado
                            </a>
                          )}

                          {/* Botão exclusivo da Coordenação/Secretaria para anexar atestado e abonar */}
                          {isGestor && f.tipo === "falta" && !emAbono && (
                            <button
                              type="button"
                              onClick={() => {
                                setAbonandoId(f.id);
                                setAbonoMotivo("");
                                setArquivoAtestadoAbono(null);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1F3F7A] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white hover:opacity-95"
                            >
                              <FileCheck2 className="h-3.5 w-3.5 text-[#E9A80B]" />
                              Anexar Atestado &amp; Abonar
                            </button>
                          )}

                          {podeLancarComoProfessor && (
                            <button
                              type="button"
                              onClick={() => removerFrequencia(f.id)}
                              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Painel inline da Coordenação para subir atestado e justificar a falta */}
                      {emAbono && (
                        <div className="rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB]/50 p-3 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="font-extrabold text-[#1F3F7A]">
                              Justificar e Abonar Falta com Atestado (Secretaria / Coordenação)
                            </p>
                            <button
                              type="button"
                              onClick={() => setAbonandoId(null)}
                              className="cursor-pointer rounded p-1 text-slate-500 hover:bg-white"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[#5A94D4] bg-white px-3 py-2">
                              <span className="truncate font-semibold text-slate-700">
                                {arquivoAtestadoAbono
                                  ? arquivoAtestadoAbono.name
                                  : "Subir PDF / Foto do Atestado Médico..."}
                              </span>
                              <Upload className="h-3.5 w-3.5 shrink-0 text-[#1F3F7A]" />
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                onChange={(e) =>
                                  setArquivoAtestadoAbono(e.target.files?.[0] || null)
                                }
                                className="hidden"
                              />
                            </label>
                            <input
                              value={abonoMotivo}
                              onChange={(e) => setAbonoMotivo(e.target.value)}
                              placeholder="Justificativa (ex.: Atestado médico CID / 2 dias entregue pela mãe)"
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setAbonandoId(null)}
                              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={salvando}
                              onClick={() => abonarFaltaComAtestado(f.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-700 px-4 py-1.5 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {salvando ? "Salvando..." : "Confirmar Abono da Falta"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABA 5: OCORRÊNCIAS, ADVERTÊNCIAS, ELOGIOS & ATAS COM PAIS            */}
      {/* ===================================================================== */}
      {aba === "ocorrencias" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Ocorrências, Advertências, Elogios &amp; Atas de Atendimento ({ocorrencias.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Livro de registro oficial da pasta do estudante: advertências verbais/escritas, elogios, suspensões, reuniões com responsáveis e ciência arquivada.
            </p>
          </div>

          <form
            onSubmit={adicionarOcorrencia}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Tipo de Registro *</label>
                <select
                  value={novaOcor.tipo}
                  onChange={(e) => {
                    const tp = e.target.value;
                    const found = TIPOS_OCORRENCIA.find((t) => t.id === tp);
                    setNovaOcor({
                      ...novaOcor,
                      tipo: tp,
                      gravidade: found?.gravDefault || novaOcor.gravidade,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  {TIPOS_OCORRENCIA.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Classificação</label>
                <select
                  value={novaOcor.gravidade}
                  onChange={(e) => setNovaOcor({ ...novaOcor, gravidade: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="positivo">Positivo / Elogio</option>
                  <option value="informativo">Informativo / Ata</option>
                  <option value="atencao">Atenção</option>
                  <option value="grave">Grave / Formal</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Data *</label>
                <input
                  required
                  type="date"
                  value={novaOcor.data_ocorrencia}
                  onChange={(e) => setNovaOcor({ ...novaOcor, data_ocorrencia: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Termo / Ata (PDF/Foto)</label>
                <label className="flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2">
                  <span className="truncate font-semibold text-slate-600">
                    {arquivoOcor ? arquivoOcor.name : "Anexar termo assinado..."}
                  </span>
                  <Upload className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => setArquivoOcor(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <input
              required
              value={novaOcor.titulo}
              onChange={(e) => setNovaOcor({ ...novaOcor, titulo: e.target.value })}
              placeholder="Título do registro (ex.: Advertência escrita por uso de celular / Elogio na Feira de Ciências)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
            />

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <textarea
                required
                rows={2}
                value={novaOcor.descricao}
                onChange={(e) => setNovaOcor({ ...novaOcor, descricao: e.target.value })}
                placeholder="Descrição objetiva do ocorrido ou resumo da reunião com a família *"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              />
              <textarea
                rows={2}
                value={novaOcor.medida_adotada}
                onChange={(e) => setNovaOcor({ ...novaOcor, medida_adotada: e.target.value })}
                placeholder="Medida adotada / combinados / encaminhamento (opcional)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-300" />
                Salvar Registro na Pasta
              </button>
            </div>
          </form>

          {ocorrencias.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-500">
              Nenhuma ocorrência, advertência ou ata registrada para este estudante.
            </p>
          ) : (
            <div className="space-y-2.5">
              {ocorrencias.map((o) => {
                const labelTipo =
                  TIPOS_OCORRENCIA.find((t) => t.id === o.tipo)?.label || o.tipo;
                const badgeStyle =
                  o.gravidade === "positivo"
                    ? "bg-emerald-100 text-emerald-800"
                    : o.gravidade === "grave"
                    ? "bg-rose-100 text-rose-800"
                    : o.gravidade === "atencao"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-[#EAF2FB] text-[#1F3F7A]";

                return (
                  <div
                    key={o.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/55 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badgeStyle}`}>
                            {o.gravidade === "positivo" && <Award className="mr-1 inline h-3 w-3" />}
                            {labelTipo}
                          </span>
                          <span className="text-[10.5px] font-bold text-slate-500">
                            {o.data_ocorrencia
                              ? new Date(o.data_ocorrencia + "T12:00:00").toLocaleDateString("pt-BR")
                              : ""}
                          </span>
                          <span className="text-[10.5px] text-slate-400">
                            • Registrado por {o.registrado_por_nome || "Equipe Escolar"}
                          </span>
                        </div>
                        <h4 className="mt-1 text-sm font-extrabold text-[#1B3A36]">{o.titulo}</h4>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {o.familia_ciente ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
                            <UserCheck className="h-3 w-3" />
                            Família ciente (
                            {o.familia_ciente_em
                              ? new Date(o.familia_ciente_em).toLocaleDateString("pt-BR")
                              : "OK"}
                            )
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => marcarCienciaFamiliaOcorrencia(o.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold text-amber-900 hover:bg-amber-100"
                          >
                            <Clock className="h-3 w-3" /> Marcar Ciência dos Pais
                          </button>
                        )}

                        {o.anexo_url && (
                          <a
                            href={o.anexo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
                          >
                            <ExternalLink className="h-3 w-3" /> Termo
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => removerOcorrencia(o.id)}
                          className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700">{o.descricao}</p>
                    {o.medida_adotada && (
                      <p className="rounded-lg bg-white border border-slate-200/80 px-3 py-2 text-[11px] text-slate-600">
                        <strong className="text-[#1B3A36]">Encaminhamento / Medida:</strong>{" "}
                        {o.medida_adotada}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="flex items-center gap-1 text-[10px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            Todos os registros disciplinares ficam arquivados com data e autoria (acesso restrito à gestão e equipe autorizada).
          </p>
        </section>
      )}

      {carregando && (
        <p className="text-center text-[11px] text-slate-400">
          Carregando registros da pasta escolar...
        </p>
      )}
    </div>
  );
}
