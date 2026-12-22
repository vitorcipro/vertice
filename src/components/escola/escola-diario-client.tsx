"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ClipboardCheck,
  Baby,
  GraduationCap,
  FileText,
  Save,
  CheckCircle2,
  Lock,
  Sparkles,
  Upload,
  Trash2,
  ExternalLink,
  BookOpen,
  Calendar,
  AlertCircle,
  Users,
  Plus,
  Link2,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { resolverModulosEscola } from "@/lib/escola-modulos";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import { ModalEntregasProvaTurma } from "@/components/escola/modal-entregas-prova-turma";
import { recalcularBoletimPelasAtividades } from "@/lib/escola-boletim-calc";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaDiarioProps {
  userId: string;
  userName: string;
  userTipo: string;
  isMaster: boolean;
  isGestor: boolean;
  isProfessorReal: boolean;
  escolaId: string;
  escolaConfig: any;
  turmas: any[];
  alunos: any[];
  turmaDisciplinas: any[];
  gradeHoraria: any[];
}

type AbaDiario = "chamada" | "infantil" | "notas" | "atividades";

function ehTurmaInfantil(turma: any): boolean {
  const s = `${turma?.etapa_ensino || ""} ${turma?.nome || ""} ${turma?.serie_base || ""}`.toLowerCase();
  return s.includes("infantil") || s.includes("berç") || s.includes("maternal") || s.includes("pré");
}

function calcularMedia(n1: any, n2: any, n3: any, n4: any, rec: any, qtdPeriodos: number): number | null {
  const arr = [n1, n2, n3, n4]
    .slice(0, qtdPeriodos)
    .map((v) => (v === "" || v === null || v === undefined ? null : Number(v)))
    .filter((v): v is number => v !== null && !Number.isNaN(v));
  if (arr.length === 0) return null;
  let media = arr.reduce((a, b) => a + b, 0) / arr.length;
  const r = rec === "" || rec === null || rec === undefined ? null : Number(rec);
  if (r !== null && !Number.isNaN(r) && r > media) {
    media = (media + r) / 2;
  }
  return Math.round(media * 10) / 10;
}

export function EscolaDiarioClient({
  userId,
  userName,
  isMaster,
  isGestor,
  isProfessorReal,
  escolaId,
  escolaConfig,
  turmas,
  alunos,
  turmaDisciplinas,
}: EscolaDiarioProps) {
  const router = useRouter();
  const modulos = resolverModulosEscola(escolaConfig);
  const anoAtual = new Date().getFullYear();
  const hojeIso = new Date().toISOString().slice(0, 10);

  // REGRA DE NEGÓCIO: Somente professores lançam chamada/notas/diário!
  // Diretor e Coordenador acessam somente em modo supervisão. Master pode simular professor para QA.
  const [masterSimulandoProf, setMasterSimulandoProf] = useState(false);
  const podeLancar = isProfessorReal || (isMaster && masterSimulandoProf);

  const [turmaSelId, setTurmaSelId] = useState<string>(turmas[0]?.id || "");
  const [dataAula, setDataAula] = useState<string>(hojeIso);
  const [aba, setAba] = useState<AbaDiario>("chamada");
  const [salvando, setSalvando] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const turmaAtual = useMemo(
    () => turmas.find((t) => String(t.id) === String(turmaSelId)) || null,
    [turmas, turmaSelId]
  );

  const isInfantilTurma = Boolean(turmaAtual && ehTurmaInfantil(turmaAtual));
  const mostrarAbaInfantil = Boolean(modulos.moduloInfantilAtivo && isInfantilTurma);

  const qtdPeriodos =
    modulos.regimeLetivo === "semestral" ? 2 : modulos.regimeLetivo === "trimestral" ? 3 : 4;
  const rotuloPeriodo =
    modulos.regimeLetivo === "semestral" ? "S" : modulos.regimeLetivo === "trimestral" ? "T" : "B";

  // Disciplinas disponíveis para esta turma (para professor, somente as dele; se vazio, "Geral / Polivalente")
  const disciplinasDaTurma = useMemo(() => {
    const lista = turmaDisciplinas.filter((td) => {
      if (String(td.turma_id) !== String(turmaSelId)) return false;
      if (isProfessorReal && !isGestor && td.professor_usuario_id) {
        return String(td.professor_usuario_id) === userId;
      }
      return true;
    });
    if (lista.length > 0) return lista;
    return [
      {
        id: "geral",
        turma_id: turmaSelId,
        disciplina_nome: isInfantilTurma ? "Núcleo Polivalente (Infantil)" : "Geral / Diária",
        professor_nome: userName,
        tipo_vinculo: "polivalente",
      },
    ];
  }, [turmaDisciplinas, turmaSelId, isProfessorReal, isGestor, userId, isInfantilTurma, userName]);

  const [disciplinaSel, setDisciplinaSel] = useState<string>(
    disciplinasDaTurma[0]?.disciplina_nome || "Geral / Diária"
  );

  useEffect(() => {
    const names = disciplinasDaTurma.map((d) => d.disciplina_nome);
    if (!names.includes(disciplinaSel)) {
      setDisciplinaSel(names[0] || "Geral / Diária");
    }
  }, [disciplinasDaTurma, disciplinaSel]);

  useEffect(() => {
    if (!mostrarAbaInfantil && aba === "infantil") {
      setAba("chamada");
    }
  }, [mostrarAbaInfantil, aba]);

  // Alunos da turma selecionada (ordem alfabética = lista de chamada oficial)
  const alunosDaTurma = useMemo(
    () =>
      alunos
        .filter((a) => String(a.turma_id || "") === String(turmaSelId))
        .sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR")),
    [alunos, turmaSelId]
  );

  // =========================================================================
  // ESTADOS DAS 4 ABAS DO DIÁRIO
  // =========================================================================

  // 1. Chamada em Lote
  const [chamadaMap, setChamadaMap] = useState<
    Record<string, { status: "presente" | "falta" | "atraso" | "justificada"; observacao: string }>
  >({});

  // 2. Diário de Bordo Infantil
  const [infantilMap, setInfantilMap] = useState<
    Record<
      string,
      {
        alimentacao: string;
        sono: string;
        higiene_evacuacao: string;
        humor: string;
        recado_pais: string;
      }
    >
  >({});

  // 3. Notas / Menções / Parecer Descritivo em Lote
  const [boletimMap, setBoletimMap] = useState<
    Record<
      string,
      {
        nota_b1: string;
        nota_b2: string;
        nota_b3: string;
        nota_b4: string;
        recuperacao: string;
        mencao_final: string;
        situacao: string;
        parecer_descritivo: string;
        faltas: number;
      }
    >
  >({});

  // 4. Provas, Tarefas em Lote & Materiais de Apoio
  const [lotesPublicados, setLotesPublicados] = useState<any[]>([]);
  const [loteEntregasAberto, setLoteEntregasAberto] = useState<any | null>(null);
  const [refreshTick, setRefreshTick] = useState<number>(0);
  const [materiaisTurma, setMateriaisTurma] = useState<any[]>([]);
  const [formTarefa, setFormTarefa] = useState({
    tipo: "trabalho",
    bimestre: `1º ${modulos.regimeLetivo === "trimestral" ? "Trimestre" : modulos.regimeLetivo === "semestral" ? "Semestre" : "Bimestre"}`,
    titulo: "",
    data_aplicacao: hojeIso,
    data_entrega: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    valor_maximo: "10",
    peso: "1",
    link_externo: "",
    observacoes: "",
  });
  const [arquivoTarefa, setArquivoTarefa] = useState<File | null>(null);

  const [formMaterial, setFormMaterial] = useState({
    tipo: "material" as "material" | "plano_ensino" | "slide" | "lista_exercicios" | "video_link",
    titulo: "",
    descricao: "",
    link_url: "",
  });
  const [arquivoMaterial, setArquivoMaterial] = useState<File | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  // Carrega registros reais do banco sempre que mudar Turma, Disciplina ou Data
  useEffect(() => {
    if (!turmaSelId) return;
    let ativo = true;
    setCarregandoDados(true);

    const supabase = createVerticeBrowserClient();
    const alunoIds = alunosDaTurma.map((a) => a.id);

    Promise.all([
      supabase
        .from("escola_presencas")
        .select("*")
        .eq("turma_id", turmaSelId)
        .eq("data_aula", dataAula)
        .eq("disciplina", disciplinaSel),
      supabase
        .from("escola_diario_infantil")
        .select("*")
        .eq("turma_id", turmaSelId)
        .eq("data_registro", dataAula),
      alunoIds.length > 0
        ? supabase
            .from("escola_boletim_notas")
            .select("*")
            .in("aluno_id", alunoIds)
            .eq("ano_letivo", anoAtual)
            .eq("disciplina", disciplinaSel)
        : Promise.resolve({ data: [] }),
      supabase
        .from("escola_provas_trabalhos")
        .select("*")
        .eq("turma_id", turmaSelId)
        .eq("disciplina", disciplinaSel)
        .order("criado_em", { ascending: false })
        .limit(120),
      supabase
        .from("escola_turma_materiais")
        .select("*")
        .eq("turma_id", turmaSelId)
        .eq("disciplina", disciplinaSel)
        .eq("ativo", true)
        .order("criado_em", { ascending: false }),
    ]).then(([presRes, infRes, bolRes, provRes, matRes]) => {
      if (!ativo) return;

      // 1. Monta mapa de chamada (pré-marca todos como PRESENTE se ainda não lançada)
      const presExist = new Map((presRes.data || []).map((r: any) => [String(r.aluno_id), r]));
      const nextChamada: Record<string, any> = {};
      for (const al of alunosDaTurma) {
        const reg = presExist.get(String(al.id));
        const stRaw = String(reg?.status || "presente").toLowerCase();
        const st =
          stRaw === "falta" || stRaw === "ausente"
            ? "falta"
            : stRaw === "atraso"
            ? "atraso"
            : stRaw === "justificada" || stRaw === "abono"
            ? "justificada"
            : "presente";
        nextChamada[al.id] = {
          status: st,
          observacao: reg?.observacao || "",
        };
      }
      setChamadaMap(nextChamada);

      // 2. Monta mapa Diário Infantil
      const infExist = new Map((infRes.data || []).map((r: any) => [String(r.aluno_id), r]));
      const nextInf: Record<string, any> = {};
      for (const al of alunosDaTurma) {
        const reg = infExist.get(String(al.id));
        nextInf[al.id] = {
          alimentacao: reg?.alimentacao || "comeu_tudo",
          sono: reg?.sono || "dormiu_bem",
          higiene_evacuacao: reg?.higiene_evacuacao || "normal",
          humor: reg?.humor || "alegre",
          recado_pais: reg?.recado_pais || "",
        };
      }
      setInfantilMap(nextInf);

      // 3. Monta mapa Boletim em Lote
      const bolExist = new Map((bolRes.data || []).map((r: any) => [String(r.aluno_id), r]));
      const nextBol: Record<string, any> = {};
      for (const al of alunosDaTurma) {
        const reg = bolExist.get(String(al.id));
        nextBol[al.id] = {
          nota_b1: reg?.nota_b1 ?? "",
          nota_b2: reg?.nota_b2 ?? "",
          nota_b3: reg?.nota_b3 ?? "",
          nota_b4: reg?.nota_b4 ?? "",
          recuperacao: reg?.recuperacao ?? "",
          mencao_final: reg?.mencao_final || "",
          situacao: reg?.situacao || "cursando",
          parecer_descritivo: reg?.parecer_descritivo || "",
          faltas: Number(reg?.faltas || 0),
        };
      }
      setBoletimMap(nextBol);

      // 4. Agrupa provas/tarefas publicadas por origem_lote_id (ou título+data)
      const provList = provRes.data || [];
      const grupos = new Map<string, any>();
      for (const p of provList) {
        const k = p.origem_lote_id || `${p.titulo}|${p.data_aplicacao}|${p.tipo}`;
        if (!grupos.has(k)) {
          grupos.set(k, { ...p, total_alunos: 1, ids: [p.id] });
        } else {
          const g = grupos.get(k);
          g.total_alunos += 1;
          g.ids.push(p.id);
        }
      }
      setLotesPublicados(Array.from(grupos.values()));
      setMateriaisTurma(matRes.data || []);

      setCarregandoDados(false);
    });

    return () => {
      ativo = false;
    };
  }, [turmaSelId, dataAula, disciplinaSel, anoAtual, alunosDaTurma, refreshTick]);

  // =========================================================================
  // AÇÃO 1: SALVAR CHAMADA EM LOTE (+ ESPELHAR FALTAS EM escola_frequencia_faltas)
  // =========================================================================
  async function salvarChamadaEmLote() {
    if (!podeLancar || !turmaSelId || alunosDaTurma.length === 0) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const alocAtual = disciplinasDaTurma.find((d) => d.disciplina_nome === disciplinaSel);
      const tdId =
        alocAtual?.id && !String(alocAtual.id).startsWith("pt-") && alocAtual.id !== "geral"
          ? alocAtual.id
          : null;

      const rowsPresenca = alunosDaTurma.map((al) => {
        const item = chamadaMap[al.id] || { status: "presente", observacao: "" };
        return {
          escola_id: escolaId,
          turma_id: turmaSelId,
          aluno_id: al.id,
          data_aula: dataAula,
          disciplina: disciplinaSel,
          turma_disciplina_id: tdId,
          status: item.status,
          observacao: item.observacao.trim() || null,
          registrado_por: userId,
          registrado_por_nome: userName,
        };
      });

      const { error } = await supabase
        .from("escola_presencas")
        .upsert(rowsPresenca, { onConflict: "turma_id,aluno_id,data_aula,disciplina" });

      if (error) {
        alert("Não foi possível salvar a chamada: " + error.message);
        return;
      }

      // Espelha faltas e atrasos em escola_frequencia_faltas (sem sobrescrever faltas já abonadas com atestado)
      const alunoIds = alunosDaTurma.map((a) => a.id);
      await supabase
        .from("escola_frequencia_faltas")
        .delete()
        .in("aluno_id", alunoIds)
        .eq("data_registro", dataAula)
        .eq("disciplina", disciplinaSel)
        .is("atestado_url", null);

      const faltasDoDia = rowsPresenca
        .filter((r) => r.status === "falta" || r.status === "atraso")
        .map((r) => ({
          aluno_id: r.aluno_id,
          escola_id: escolaId,
          turma_id: turmaSelId,
          disciplina: disciplinaSel,
          data_registro: dataAula,
          tipo: r.status === "falta" ? "falta" : "atraso",
          aulas_perdidas: 1,
          motivo: r.observacao || `Lançado via Diário de Classe (${disciplinaSel})`,
          registrado_por: userId,
          registrado_por_nome: userName,
        }));

      if (faltasDoDia.length > 0) {
        await supabase.from("escola_frequencia_faltas").insert(faltasDoDia);
      }

      const qtdFaltas = rowsPresenca.filter((r) => r.status === "falta").length;
      const qtdPres = rowsPresenca.filter((r) => r.status === "presente").length;
      notify(
        `Chamada salva! ${qtdPres} presente(s) e ${qtdFaltas} falta(s) registradas em ${disciplinaSel}.`
      );
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  // =========================================================================
  // AÇÃO 2: SALVAR DIÁRIO DE BORDO INFANTIL EM LOTE
  // =========================================================================
  function aplicarPadraoInfantilTurma() {
    const next: Record<string, any> = {};
    for (const al of alunosDaTurma) {
      next[al.id] = {
        alimentacao: "comeu_tudo",
        sono: "dormiu_bem",
        higiene_evacuacao: "normal",
        humor: "alegre",
        recado_pais: infantilMap[al.id]?.recado_pais || "",
      };
    }
    setInfantilMap(next);
    notify("Padrão tranquilo aplicado à turma — ajuste apenas as exceções e clique em Salvar.");
  }

  async function salvarDiarioInfantilLote() {
    if (!podeLancar || !turmaSelId || alunosDaTurma.length === 0) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const rows = alunosDaTurma.map((al) => {
        const d = infantilMap[al.id] || {
          alimentacao: "comeu_tudo",
          sono: "dormiu_bem",
          higiene_evacuacao: "normal",
          humor: "alegre",
          recado_pais: "",
        };
        return {
          escola_id: escolaId,
          turma_id: turmaSelId,
          aluno_id: al.id,
          data_registro: dataAula,
          alimentacao: d.alimentacao,
          sono: d.sono,
          higiene_evacuacao: d.higiene_evacuacao,
          humor: d.humor,
          recado_pais: d.recado_pais.trim(),
          registrado_por: userId,
          registrado_por_nome: userName,
          atualizado_em: new Date().toISOString(),
        };
      });

      const { error } = await supabase
        .from("escola_diario_infantil")
        .upsert(rows, { onConflict: "aluno_id,data_registro" });

      if (error) {
        alert("Erro ao salvar Diário Infantil: " + error.message);
        return;
      }

      notify(`Diário de Bordo Infantil salvo para ${rows.length} criança(s)!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  // =========================================================================
  // AÇÃO 3: SALVAR BOLETIM / NOTAS / PARECER DESCRITIVO EM LOTE
  // =========================================================================
  async function salvarBoletimEmLote() {
    if (!podeLancar || !turmaSelId || alunosDaTurma.length === 0) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const rows = alunosDaTurma.map((al) => {
        const b = boletimMap[al.id] || {
          nota_b1: "",
          nota_b2: "",
          nota_b3: "",
          nota_b4: "",
          recuperacao: "",
          mencao_final: "",
          situacao: "cursando",
          parecer_descritivo: "",
          faltas: 0,
        };
        const num = (v: any) => (v === "" || v === null || v === undefined ? null : Number(v));
        const media = isInfantilTurma
          ? null
          : calcularMedia(b.nota_b1, b.nota_b2, b.nota_b3, b.nota_b4, b.recuperacao, qtdPeriodos);

        return {
          aluno_id: al.id,
          escola_id: escolaId,
          ano_letivo: anoAtual,
          disciplina: disciplinaSel,
          nota_b1: isInfantilTurma ? null : num(b.nota_b1),
          nota_b2: isInfantilTurma ? null : num(b.nota_b2),
          nota_b3: isInfantilTurma || qtdPeriodos < 3 ? null : num(b.nota_b3),
          nota_b4: isInfantilTurma || qtdPeriodos < 4 ? null : num(b.nota_b4),
          recuperacao: isInfantilTurma ? null : num(b.recuperacao),
          media_final: media,
          mencao_final: b.mencao_final || null,
          faltas: Number(b.faltas || 0),
          situacao: b.situacao || "cursando",
          parecer_descritivo: b.parecer_descritivo.trim() || null,
          atualizado_por: userId,
          atualizado_em: new Date().toISOString(),
        };
      });

      const { error } = await supabase
        .from("escola_boletim_notas")
        .upsert(rows, { onConflict: "aluno_id,ano_letivo,disciplina" });

      if (error) {
        alert("Erro ao salvar notas/pareceres da turma: " + error.message);
        return;
      }

      notify(
        isInfantilTurma
          ? `Pareceres descritivos salvos para ${rows.length} criança(s)!`
          : `Boletim de ${disciplinaSel} salvo para ${rows.length} estudante(s)!`
      );
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  // =========================================================================
  // AÇÃO 4A: PUBLICAR PROVA / TAREFA PARA TODA A TURMA EM 1 CLIQUE
  // =========================================================================
  async function publicarAtividadeTurma(e: React.FormEvent) {
    e.preventDefault();
    if (!podeLancar || !turmaSelId || !formTarefa.titulo.trim() || alunosDaTurma.length === 0) return;
    setSalvando(true);
    try {
      let arquivoUrl: string | null = null;
      if (arquivoTarefa) {
        const up = await uploadVerticeDocumento("institucional", turmaSelId, arquivoTarefa);
        if (up.secureUrl) arquivoUrl = up.secureUrl;
      }

      const loteId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-0000-4000-8000-000000000000`;

      const supabase = createVerticeBrowserClient();
      const rows = alunosDaTurma.map((al) => ({
        aluno_id: al.id,
        escola_id: escolaId,
        turma_id: turmaSelId,
        ano_letivo: anoAtual,
        bimestre: formTarefa.bimestre,
        disciplina: disciplinaSel,
        tipo: formTarefa.tipo,
        titulo: formTarefa.titulo.trim(),
        data_aplicacao: formTarefa.data_aplicacao || hojeIso,
        data_entrega: formTarefa.data_entrega || null,
        valor_maximo: Number(formTarefa.valor_maximo || 10),
        peso: Math.max(0.1, Number(formTarefa.peso || 1)),
        arquivo_url: arquivoUrl,
        link_externo: formTarefa.link_externo.trim() || null,
        observacoes: formTarefa.observacoes.trim() || null,
        origem_lote_id: loteId,
        status_entrega: "pendente",
        criado_por: userId,
        criado_por_nome: userName,
      }));

      const { data, error } = await supabase
        .from("escola_provas_trabalhos")
        .insert(rows)
        .select("*");

      if (error) {
        alert("Erro ao publicar atividade para a turma: " + error.message);
        return;
      }

      if (data && data.length > 0) {
        setLotesPublicados((prev) => [
          { ...data[0], total_alunos: data.length, ids: data.map((d) => d.id) },
          ...prev,
        ]);
      }

      setFormTarefa({
        ...formTarefa,
        titulo: "",
        link_externo: "",
        observacoes: "",
      });
      setArquivoTarefa(null);
      notify(
        `"${formTarefa.titulo.trim()}" distribuída para todos os ${rows.length} estudante(s) da turma!`
      );
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerLoteAtividade(lote: any) {
    if (!podeLancar) return;
    if (!confirm(`Remover "${lote.titulo}" de todos os ${lote.total_alunos} estudantes da turma?`)) {
      return;
    }
    const supabase = createVerticeBrowserClient();
    if (lote.origem_lote_id) {
      await supabase
        .from("escola_provas_trabalhos")
        .delete()
        .eq("origem_lote_id", lote.origem_lote_id);
    } else if (Array.isArray(lote.ids) && lote.ids.length > 0) {
      await supabase.from("escola_provas_trabalhos").delete().in("id", lote.ids);
    }
    setLotesPublicados((prev) => prev.filter((x) => x.id !== lote.id));
    notify("Atividade removida da turma.");
  }

  // =========================================================================
  // AÇÃO 4B: PUBLICAR MATERIAL DE APOIO / PLANO DE ENSINO DA TURMA
  // =========================================================================
  async function publicarMaterialTurma(e: React.FormEvent) {
    e.preventDefault();
    if (!podeLancar || !turmaSelId || !formMaterial.titulo.trim()) return;
    setSalvando(true);
    try {
      let arquivoUrl: string | null = null;
      if (arquivoMaterial) {
        const up = await uploadVerticeDocumento("institucional", turmaSelId, arquivoMaterial);
        if (up.secureUrl) arquivoUrl = up.secureUrl;
      }

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_turma_materiais")
        .insert({
          escola_id: escolaId,
          turma_id: turmaSelId,
          disciplina: disciplinaSel,
          tipo: formMaterial.tipo,
          titulo: formMaterial.titulo.trim(),
          descricao: formMaterial.descricao.trim(),
          arquivo_url: arquivoUrl,
          link_url: formMaterial.link_url.trim() || null,
          publicado_por: userId,
          publicado_por_nome: userName,
          ativo: true,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao publicar material de apoio: " + error.message);
        return;
      }

      if (data) setMateriaisTurma((prev) => [data, ...prev]);
      setFormMaterial({ tipo: "material", titulo: "", descricao: "", link_url: "" });
      setArquivoMaterial(null);
      notify("Material de apoio publicado para a turma!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerMaterial(id: string) {
    if (!podeLancar) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_turma_materiais").update({ ativo: false }).eq("id", id);
    setMateriaisTurma((prev) => prev.filter((m) => m.id !== id));
    notify("Material removido.");
  }

  // Contadores rápidos da chamada
  const resumoChamada = useMemo(() => {
    let presentes = 0;
    let faltas = 0;
    let atrasos = 0;
    let justificadas = 0;
    for (const al of alunosDaTurma) {
      const st = chamadaMap[al.id]?.status || "presente";
      if (st === "presente") presentes++;
      else if (st === "falta") faltas++;
      else if (st === "atraso") atrasos++;
      else justificadas++;
    }
    return { presentes, faltas, atrasos, justificadas };
  }, [alunosDaTurma, chamadaMap]);

  if (turmas.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs shadow-2xs space-y-3">
        <Users className="mx-auto h-10 w-10 text-emerald-700/60" />
        <h2 className="text-base font-extrabold text-[#1B3A36]">
          Nenhuma turma vinculada ao seu perfil docente
        </h2>
        <p className="text-slate-600">
          Somente professores alocados em turmas e disciplinas realizam chamada, diário infantil e lançamento de notas. Peça à Coordenação Pedagógica para vincular suas disciplinas em{" "}
          <strong>Estudantes, Turmas &amp; PEI → 4. Disciplinas &amp; Grade</strong>.
        </p>
        {isGestor && (
          <Link
            href="/escola/estudantes?aba=disciplinas"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
          >
            Ir para 4. Disciplinas &amp; Grade →
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Aviso de Regra de Negócio: Diretor e Coordenador NÃO fazem chamada (somente supervisão) */}
      {!isProfessorReal && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/85 px-4 py-3 text-amber-950">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>
                {podeLancar
                  ? "Modo Simulação QA (Master como Professor):"
                  : "Modo Supervisão / Consulta (Gestão Escolar):"}
              </strong>{" "}
              {podeLancar
                ? "você está testando os lançamentos em lote como professor."
                : "apenas os professores vinculados às turmas fazem chamada, diário infantil e lançamento de notas. Direção e Coordenação acompanham aqui em tempo real."}
            </span>
          </div>
          {isMaster && (
            <button
              type="button"
              onClick={() => setMasterSimulandoProf((v) => !v)}
              className="cursor-pointer rounded-xl bg-[#1B3A36] px-3.5 py-1.5 font-extrabold text-white"
            >
              {masterSimulandoProf ? "Voltar p/ Supervisão" : "Simular Professor (QA)"}
            </button>
          )}
        </div>
      )}

      {/* Barra de Seleção: Turma + Disciplina + Data */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1 block font-bold text-slate-600">Turma</label>
            <select
              value={turmaSelId}
              onChange={(e) => setTurmaSelId(e.target.value)}
              className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2 font-extrabold text-[#1B3A36]"
            >
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.turno || "Manhã"}) — {t.etapa_ensino || "Regular"}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="mb-1 block font-bold text-slate-600">Disciplina / Bloco</label>
            <select
              value={disciplinaSel}
              onChange={(e) => setDisciplinaSel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-extrabold text-[#1F3F7A]"
            >
              {disciplinasDaTurma.map((d) => (
                <option key={d.id} value={d.disciplina_nome}>
                  {d.disciplina_nome}
                  {d.professor_nome ? ` (${d.professor_nome})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block font-bold text-slate-600">Data da Aula</label>
            <input
              type="date"
              value={dataAula}
              onChange={(e) => setDataAula(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold text-[#1B3A36]"
            />
          </div>

          <div className="flex flex-col justify-end md:col-span-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
              <span className="font-extrabold text-[#1B3A36]">{alunosDaTurma.length}</span>{" "}
              <span className="text-slate-500">estudante(s)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Abas do Diário */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-300">
        {[
          { id: "chamada" as const, label: "1. Chamada em Lote", icon: ClipboardCheck, show: true },
          {
            id: "infantil" as const,
            label: "2. Diário de Bordo Infantil",
            icon: Baby,
            show: mostrarAbaInfantil,
          },
          {
            id: "notas" as const,
            label: isInfantilTurma
              ? "3. Parecer Descritivo em Lote"
              : `3. Notas & Boletim (${modulos.regimeLetivo})`,
            icon: GraduationCap,
            show: true,
          },
          {
            id: "atividades" as const,
            label: `4. Tarefas, Provas & Materiais (${lotesPublicados.length + materiaisTurma.length})`,
            icon: FileText,
            show: true,
          },
        ]
          .filter((x) => x.show)
          .map((t) => {
            const Icon = t.icon;
            const ativa = aba === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAba(t.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
                  ativa
                    ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                    : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#2D6A4F]" />
                {t.label}
              </button>
            );
          })}
      </div>

      {alunosDaTurma.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          Esta turma ainda não possui estudantes matriculados.
        </div>
      ) : carregandoDados ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center font-bold text-slate-400">
          Carregando registros do diário...
        </div>
      ) : (
        <>
          {/* ================================================================= */}
          {/* ABA 1: CHAMADA EM LOTE                                            */}
          {/* ================================================================= */}
          {aba === "chamada" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1B3A36]">
                    Chamada — {turmaAtual?.nome} • {disciplinaSel} ({new Date(dataAula + "T12:00:00").toLocaleDateString("pt-BR")})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Todos os estudantes vêm marcados como <strong>Presentes</strong>. Altere apenas ausências ou atrasos — as faltas sincronizam automaticamente com a ficha de frequência do aluno.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-extrabold text-emerald-800">
                    Presentes: {resumoChamada.presentes}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 font-extrabold text-rose-800">
                    Faltas: {resumoChamada.faltas}
                  </span>
                  {resumoChamada.atrasos > 0 && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 font-extrabold text-amber-900">
                      Atrasos: {resumoChamada.atrasos}
                    </span>
                  )}

                  {podeLancar && (
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={salvarChamadaEmLote}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5 text-emerald-300" />
                      {salvando ? "Salvando..." : "Salvar Chamada da Turma"}
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10.5px] uppercase text-slate-500">
                    <tr>
                      <th className="w-12 px-3 py-2.5 text-center">Nº</th>
                      <th className="px-3 py-2.5">Estudante</th>
                      <th className="px-3 py-2.5">Situação na Aula</th>
                      <th className="px-3 py-2.5">Observação Rápida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {alunosDaTurma.map((al, idx) => {
                      const reg = chamadaMap[al.id] || { status: "presente", observacao: "" };
                      return (
                        <tr key={al.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-400">
                            {String(idx + 1).padStart(2, "0")}
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-extrabold text-[#1B3A36]">
                              {formatarNomeProprioPtBr(al.nome)}
                            </p>
                            {al.ra_matricula && (
                              <p className="font-mono text-[10px] text-slate-400">
                                RA: {al.ra_matricula}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { id: "presente", label: "Presente", cls: "bg-emerald-600 text-white" },
                                { id: "falta", label: "Falta", cls: "bg-rose-600 text-white" },
                                { id: "atraso", label: "Atraso", cls: "bg-amber-500 text-white" },
                                { id: "justificada", label: "Justificada", cls: "bg-[#1F3F7A] text-white" },
                              ].map((op) => {
                                const ativo = reg.status === op.id;
                                return (
                                  <button
                                    key={op.id}
                                    type="button"
                                    disabled={!podeLancar}
                                    onClick={() =>
                                      setChamadaMap((prev) => ({
                                        ...prev,
                                        [al.id]: { ...reg, status: op.id as any },
                                      }))
                                    }
                                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition disabled:cursor-default ${
                                      ativo
                                        ? op.cls
                                        : "border border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
                                    }`}
                                  >
                                    {op.label}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              disabled={!podeLancar}
                              value={reg.observacao}
                              onChange={(e) =>
                                setChamadaMap((prev) => ({
                                  ...prev,
                                  [al.id]: { ...reg, observacao: e.target.value },
                                }))
                              }
                              placeholder="Opcional (ex.: saiu 10h com a mãe)"
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] disabled:bg-slate-50"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ================================================================= */}
          {/* ABA 2: DIÁRIO DE BORDO INFANTIL (EXCLUSIVO EDUCAÇÃO INFANTIL)    */}
          {/* ================================================================= */}
          {aba === "infantil" && mostrarAbaInfantil && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                    <Baby className="h-4 w-4 text-[#2D6A4F]" />
                    Diário de Bordo Infantil — {turmaAtual?.nome} ({new Date(dataAula + "T12:00:00").toLocaleDateString("pt-BR")})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Alimentação, sono, higiene e recado do dia preenchidos em lote para exibição imediata aos pais no Portal da Família.
                  </p>
                </div>

                {podeLancar && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={aplicarPadraoInfantilTurma}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#2D6A4F]" />
                      Aplicar &ldquo;Dia Tranquilo&rdquo; p/ Todos
                    </button>
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={salvarDiarioInfantilLote}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5 text-emerald-300" />
                      {salvando ? "Salvando..." : "Salvar Diário Infantil"}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {alunosDaTurma.map((al) => {
                  const d = infantilMap[al.id] || {
                    alimentacao: "comeu_tudo",
                    sono: "dormiu_bem",
                    higiene_evacuacao: "normal",
                    humor: "alegre",
                    recado_pais: "",
                  };
                  return (
                    <div
                      key={al.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/55 p-4 space-y-2.5"
                    >
                      <p className="text-sm font-extrabold text-[#1B3A36]">
                        {formatarNomeProprioPtBr(al.nome)}
                      </p>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                            Alimentação
                          </label>
                          <select
                            disabled={!podeLancar}
                            value={d.alimentacao}
                            onChange={(e) =>
                              setInfantilMap((prev) => ({
                                ...prev,
                                [al.id]: { ...d, alimentacao: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                          >
                            <option value="comeu_tudo">Comeu tudo</option>
                            <option value="comeu_metade">Comeu metade</option>
                            <option value="comeu_pouco">Comeu pouco</option>
                            <option value="recusou">Recusou</option>
                            <option value="nao_se_aplica">Não se aplica</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                            Sono / Descanso
                          </label>
                          <select
                            disabled={!podeLancar}
                            value={d.sono}
                            onChange={(e) =>
                              setInfantilMap((prev) => ({
                                ...prev,
                                [al.id]: { ...d, sono: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                          >
                            <option value="dormiu_bem">Dormiu bem</option>
                            <option value="cochilo_breve">Cochilo breve</option>
                            <option value="nao_dormiu">Não dormiu</option>
                            <option value="agitado">Sono agitado</option>
                            <option value="nao_se_aplica">Não se aplica</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                            Higiene / Evacuação
                          </label>
                          <select
                            disabled={!podeLancar}
                            value={d.higiene_evacuacao}
                            onChange={(e) =>
                              setInfantilMap((prev) => ({
                                ...prev,
                                [al.id]: { ...d, higiene_evacuacao: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                          >
                            <option value="normal">Normal</option>
                            <option value="troca_extra">Troca extra</option>
                            <option value="atencao">Atenção (avisar pais)</option>
                            <option value="nao_se_aplica">Não se aplica</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                            Humor do Dia
                          </label>
                          <select
                            disabled={!podeLancar}
                            value={d.humor}
                            onChange={(e) =>
                              setInfantilMap((prev) => ({
                                ...prev,
                                [al.id]: { ...d, humor: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                          >
                            <option value="alegre">Alegre</option>
                            <option value="tranquilo">Tranquilo(a)</option>
                            <option value="cansado">Cansado(a)</option>
                            <option value="agitado">Agitado(a)</option>
                            <option value="choroso">Choroso(a) / Sensível</option>
                          </select>
                        </div>
                      </div>

                      <input
                        disabled={!podeLancar}
                        value={d.recado_pais}
                        onChange={(e) =>
                          setInfantilMap((prev) => ({
                            ...prev,
                            [al.id]: { ...d, recado_pais: e.target.value },
                          }))
                        }
                        placeholder="Recado do dia para a família (ex.: enviamos roupa extra na mochila)..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ================================================================= */}
          {/* ABA 3: PLANILHA DE NOTAS / MENÇÕES / PARECER DESCRITIVO EM LOTE  */}
          {/* ================================================================= */}
          {aba === "notas" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1B3A36]">
                    {isInfantilTurma
                      ? `Parecer Descritivo em Lote — ${turmaAtual?.nome} (${anoAtual})`
                      : `Planilha de Notas (${modulos.regimeLetivo}) — ${turmaAtual?.nome} • ${disciplinaSel} (${anoAtual})`}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isInfantilTurma
                      ? "Educação Infantil não utiliza notas numéricas (LDB): registre o parecer descritivo de desenvolvimento de cada criança."
                      : "Salva diretamente no Boletim oficial de todos os estudantes da turma (visível na Pasta Individual e no Portal do Aluno)."}
                  </p>
                </div>

                {podeLancar && (
                  <div className="flex flex-wrap gap-2">
                    {!isInfantilTurma && (
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={async () => {
                          setSalvando(true);
                          try {
                            const sb = createVerticeBrowserClient();
                            let total = 0;
                            for (let pIdx = 1; pIdx <= qtdPeriodos; pIdx++) {
                              const r = await recalcularBoletimPelasAtividades(sb, {
                                escolaId,
                                turmaId: turmaSelId,
                                alunoIds: alunosDaTurma.map((a) => a.id),
                                disciplina: disciplinaSel,
                                anoLetivo: anoAtual,
                                bimestre: String(pIdx),
                                qtdPeriodos,
                                userId,
                              });
                              total += r.atualizados;
                            }
                            setRefreshTick((t) => t + 1);
                            notify(total > 0 ? "Boletim recalculado automaticamente pelas notas e pesos das atividades!" : "Lance notas nas atividades/provas (Aba 4) para preencher o boletim automaticamente.");
                          } finally {
                            setSalvando(false);
                          }
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#2D6A4F]" />
                        Puxar Médias das Atividades
                      </button>
                    )}
                    <button
                    type="button"
                    disabled={salvando}
                    onClick={salvarBoletimEmLote}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5 text-emerald-300" />
                    {salvando ? "Salvando..." : isInfantilTurma ? "Salvar Pareceres" : "Salvar Boletim da Turma"}
                  </button>
                  </div>
                )}
              </div>

              {isInfantilTurma ? (
                <div className="space-y-3">
                  {alunosDaTurma.map((al) => {
                    const b = boletimMap[al.id] || {
                      nota_b1: "",
                      nota_b2: "",
                      nota_b3: "",
                      nota_b4: "",
                      recuperacao: "",
                      mencao_final: "",
                      situacao: "cursando",
                      parecer_descritivo: "",
                      faltas: 0,
                    };
                    return (
                      <div
                        key={al.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/55 p-4 space-y-2"
                      >
                        <p className="font-extrabold text-[#1B3A36]">
                          {formatarNomeProprioPtBr(al.nome)}
                        </p>
                        <textarea
                          rows={3}
                          disabled={!podeLancar}
                          value={b.parecer_descritivo}
                          onChange={(e) =>
                            setBoletimMap((prev) => ({
                              ...prev,
                              [al.id]: { ...b, parecer_descritivo: e.target.value },
                            }))
                          }
                          placeholder="Descreva os marcos de desenvolvimento, convivência, brincadeiras e avanços do período..."
                          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10.5px] uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Estudante</th>
                        <th className="w-20 px-2 py-2.5 text-center">{rotuloPeriodo}1</th>
                        <th className="w-20 px-2 py-2.5 text-center">{rotuloPeriodo}2</th>
                        {qtdPeriodos >= 3 && (
                          <th className="w-20 px-2 py-2.5 text-center">{rotuloPeriodo}3</th>
                        )}
                        {qtdPeriodos >= 4 && (
                          <th className="w-20 px-2 py-2.5 text-center">{rotuloPeriodo}4</th>
                        )}
                        <th className="w-20 px-2 py-2.5 text-center">Rec.</th>
                        <th className="w-20 px-2 py-2.5 text-center">Média</th>
                        <th className="w-24 px-2 py-2.5 text-center">Menção</th>
                        <th className="w-36 px-2 py-2.5">Situação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {alunosDaTurma.map((al) => {
                        const b = boletimMap[al.id] || {
                          nota_b1: "",
                          nota_b2: "",
                          nota_b3: "",
                          nota_b4: "",
                          recuperacao: "",
                          mencao_final: "",
                          situacao: "cursando",
                          parecer_descritivo: "",
                          faltas: 0,
                        };
                        const media = calcularMedia(
                          b.nota_b1,
                          b.nota_b2,
                          b.nota_b3,
                          b.nota_b4,
                          b.recuperacao,
                          qtdPeriodos
                        );

                        return (
                          <tr key={al.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2 font-extrabold text-[#1B3A36]">
                              {formatarNomeProprioPtBr(al.nome)}
                            </td>
                            {(["nota_b1", "nota_b2", "nota_b3", "nota_b4"] as const)
                              .slice(0, qtdPeriodos)
                              .map((col) => (
                                <td key={col} className="px-1.5 py-2 text-center">
                                  <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    max="10"
                                    disabled={!podeLancar}
                                    value={(b as any)[col]}
                                    onChange={(e) =>
                                      setBoletimMap((prev) => ({
                                        ...prev,
                                        [al.id]: { ...b, [col]: e.target.value },
                                      }))
                                    }
                                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold"
                                  />
                                </td>
                              ))}
                            <td className="px-1.5 py-2 text-center">
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="10"
                                disabled={!podeLancar}
                                value={b.recuperacao}
                                onChange={(e) =>
                                  setBoletimMap((prev) => ({
                                    ...prev,
                                    [al.id]: { ...b, recuperacao: e.target.value },
                                  }))
                                }
                                className="w-16 rounded-lg border border-amber-200 bg-amber-50/40 px-2 py-1 text-center font-bold"
                              />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <span
                                className={`inline-block min-w-[42px] rounded-lg px-2 py-1 font-extrabold ${
                                  media === null
                                    ? "bg-slate-100 text-slate-400"
                                    : media >= 6
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {media === null ? "—" : media.toFixed(1)}
                              </span>
                            </td>
                            <td className="px-1.5 py-2 text-center">
                              <select
                                disabled={!podeLancar}
                                value={b.mencao_final}
                                onChange={(e) =>
                                  setBoletimMap((prev) => ({
                                    ...prev,
                                    [al.id]: { ...b, mencao_final: e.target.value },
                                  }))
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold"
                              >
                                <option value="">—</option>
                                <option value="MB">MB</option>
                                <option value="B">B</option>
                                <option value="R">R</option>
                                <option value="I">I</option>
                              </select>
                            </td>
                            <td className="px-1.5 py-2">
                              <select
                                disabled={!podeLancar}
                                value={b.situacao}
                                onChange={(e) =>
                                  setBoletimMap((prev) => ({
                                    ...prev,
                                    [al.id]: { ...b, situacao: e.target.value },
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold"
                              >
                                <option value="cursando">Em curso</option>
                                <option value="aprovado">Aprovado</option>
                                <option value="recuperacao">Em recuperação</option>
                                <option value="reprovado">Reprovado</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================================================================= */}
          {/* ABA 4: TAREFAS, PROVAS EM LOTE & MATERIAIS DE APOIO               */}
          {/* ================================================================= */}
          {aba === "atividades" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* COLUNA A: PUBLICAR PROVA / TAREFA PARA TODA A TURMA */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                    <Calendar className="h-4 w-4 text-[#2D6A4F]" />
                    Provas &amp; Tarefas da Turma ({lotesPublicados.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Publique uma única vez e a atividade já cai na pasta de todos os {alunosDaTurma.length} estudantes de <strong>{turmaAtual?.nome}</strong>.
                  </p>
                </div>

                {podeLancar && (
                  <form
                    onSubmit={publicarAtividadeTurma}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/75 p-3.5"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={formTarefa.tipo}
                        onChange={(e) => setFormTarefa({ ...formTarefa, tipo: e.target.value })}
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                      >
                        <option value="trabalho">Trabalho / Tarefa</option>
                        <option value="prova">Prova Aplicada</option>
                        <option value="atividade_avaliativa">Atividade Avaliativa</option>
                        <option value="redacao">Redação</option>
                        <option value="simulado">Simulado</option>
                      </select>
                      <input
                        value={formTarefa.bimestre}
                        onChange={(e) => setFormTarefa({ ...formTarefa, bimestre: e.target.value })}
                        placeholder="Ex.: 1º Bimestre"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                      />
                    </div>

                    <input
                      required
                      value={formTarefa.titulo}
                      onChange={(e) => setFormTarefa({ ...formTarefa, titulo: e.target.value })}
                      placeholder="Título da prova ou tarefa * (ex.: Lista de Frações — Cap. 3)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div>
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-600">
                          Aplicação
                        </label>
                        <input
                          type="date"
                          value={formTarefa.data_aplicacao}
                          onChange={(e) =>
                            setFormTarefa({ ...formTarefa, data_aplicacao: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-600">
                          Entrega
                        </label>
                        <input
                          type="date"
                          value={formTarefa.data_entrega}
                          onChange={(e) =>
                            setFormTarefa({ ...formTarefa, data_entrega: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-600">
                          Valor Máx.
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={formTarefa.valor_maximo}
                          onChange={(e) =>
                            setFormTarefa({ ...formTarefa, valor_maximo: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 font-bold"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-bold text-slate-600">
                          Peso (média)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={formTarefa.peso}
                          onChange={(e) => setFormTarefa({ ...formTarefa, peso: e.target.value })}
                          className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-2 py-1.5 font-extrabold text-[#1B3A36]"
                        />
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={formTarefa.observacoes}
                      onChange={(e) =>
                        setFormTarefa({ ...formTarefa, observacoes: e.target.value })
                      }
                      placeholder="Instruções e critérios de avaliação para os estudantes..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2 font-bold text-[#1B3A36]">
                        <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
                        <span className="truncate">
                          {arquivoTarefa ? arquivoTarefa.name : "Anexar PDF / Enunciado (opcional)"}
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,image/*"
                          onChange={(e) => setArquivoTarefa(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={salvando}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
                      >
                        <Plus className="h-3.5 w-3.5 text-emerald-300" />
                        Distribuir p/ Turma
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {lotesPublicados.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-slate-400">
                      Nenhuma prova ou tarefa publicada para esta turma/disciplina ainda.
                    </p>
                  ) : (
                    lotesPublicados.map((lt) => (
                      <div
                        key={lt.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/55 p-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
                              {lt.tipo}
                            </span>
                            <span className="text-[10.5px] font-bold text-slate-500">
                              {lt.bimestre} • {lt.total_alunos} aluno(s)
                            </span>
                          </div>
                          <p className="font-extrabold text-[#1B3A36]">{lt.titulo}</p>
                          <p className="text-[10px] font-bold text-[#1F3F7A]">Peso {lt.peso || 1} • Valor Máx. {lt.valor_maximo || 10}</p>
                          <p className="text-[10.5px] text-slate-500">
                            Aplicação: {lt.data_aplicacao || "—"}
                            {lt.data_entrega ? ` • Entrega: ${lt.data_entrega}` : ""}
                          </p>
                          {lt.arquivo_url && (
                            <a
                              href={lt.arquivo_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#1F3F7A] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> Ver PDF anexado
                            </a>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setLoteEntregasAberto(lt)}
                            className="cursor-pointer rounded-lg bg-[#1F3F7A] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white hover:opacity-95"
                          >
                            Entregas / Notas / Scanner →
                          </button>
                          {podeLancar && (
                            <button
                              type="button"
                              onClick={() => removerLoteAtividade(lt)}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* COLUNA B: MATERIAIS DE APOIO & PLANO DE ENSINO */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                    <BookOpen className="h-4 w-4 text-[#2D6A4F]" />
                    Materiais de Apoio &amp; Plano de Ensino ({materiaisTurma.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Slides, apostilas, bibliografia e links organizados para os estudantes consultarem no Portal do Aluno.
                  </p>
                </div>

                {podeLancar && (
                  <form
                    onSubmit={publicarMaterialTurma}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/75 p-3.5"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={formMaterial.tipo}
                        onChange={(e) =>
                          setFormMaterial({ ...formMaterial, tipo: e.target.value as any })
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                      >
                        <option value="material">Material / Apostila PDF</option>
                        <option value="plano_ensino">Plano de Ensino / Ementa</option>
                        <option value="slide">Slides da Aula</option>
                        <option value="lista_exercicios">Lista de Exercícios</option>
                        <option value="video_link">Vídeo / Link de Estudo</option>
                      </select>
                      <input
                        value={formMaterial.link_url}
                        onChange={(e) =>
                          setFormMaterial({ ...formMaterial, link_url: e.target.value })
                        }
                        placeholder="Link externo (opcional)"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                      />
                    </div>

                    <input
                      required
                      value={formMaterial.titulo}
                      onChange={(e) => setFormMaterial({ ...formMaterial, titulo: e.target.value })}
                      placeholder="Título do material * (ex.: Slides — Sistema Solar)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />

                    <textarea
                      rows={2}
                      value={formMaterial.descricao}
                      onChange={(e) =>
                        setFormMaterial({ ...formMaterial, descricao: e.target.value })
                      }
                      placeholder="Resumo do conteúdo ou bibliografia recomendada..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2 font-bold text-[#1B3A36]">
                        <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
                        <span className="truncate">
                          {arquivoMaterial ? arquivoMaterial.name : "Subir PDF / Slide (opcional)"}
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,image/*"
                          onChange={(e) => setArquivoMaterial(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={salvando}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
                        Publicar Material
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {materiaisTurma.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-slate-400">
                      Nenhum material de apoio publicado ainda.
                    </p>
                  ) : (
                    materiaisTurma.map((mat) => (
                      <div
                        key={mat.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/55 p-3"
                      >
                        <div className="space-y-0.5">
                          <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#1F3F7A]">
                            {mat.tipo.replace("_", " ")}
                          </span>
                          <p className="font-extrabold text-[#1B3A36]">{mat.titulo}</p>
                          {mat.descricao && (
                            <p className="text-[11px] text-slate-600">{mat.descricao}</p>
                          )}
                          <div className="flex flex-wrap gap-3 pt-0.5">
                            {mat.arquivo_url && (
                              <a
                                href={mat.arquivo_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#1F3F7A] hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" /> Baixar PDF
                              </a>
                            )}
                            {mat.link_url && (
                              <a
                                href={mat.link_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-700 hover:underline"
                              >
                                <Link2 className="h-3 w-3" /> Abrir link
                              </a>
                            )}
                          </div>
                        </div>
                        {podeLancar && (
                          <button
                            type="button"
                            onClick={() => removerMaterial(mat.id)}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {!podeLancar && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] text-slate-500">
          <AlertCircle className="h-4 w-4 text-[#2D6A4F]" />
          <span>
            Governança escolar: chamadas, diários infantis e notas são assinados digitalmente apenas pelo docente regente da turma.
          </span>
        </div>
      )}
    
      <ModalEntregasProvaTurma
        lote={loteEntregasAberto}
        alunosTurma={alunosDaTurma}
        escolaId={escolaId}
        turmaId={turmaSelId}
        disciplina={disciplinaSel}
        anoLetivo={anoAtual}
        qtdPeriodos={qtdPeriodos}
        userId={userId}
        podeLancar={podeLancar}
        onClose={() => setLoteEntregasAberto(null)}
        onUpdated={(msg) => {
          notify(msg);
          setRefreshTick((t) => t + 1);
          router.refresh();
        }}
      />
    </div>
  );
}
