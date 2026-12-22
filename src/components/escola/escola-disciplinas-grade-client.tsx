"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  Clock,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Users,
  AlertTriangle,
  Link2,
  SlidersHorizontal,
  Wand2,
  Pencil,
  X,
  Save,
  DoorOpen,
  MapPin,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaDisciplinasGradeProps {
  escolaId: string;
  escolaConfig: any;
  turmas: any[];
  membros: any[];
  disciplinasIniciais: any[];
  turmaDisciplinasIniciais: any[];
  gradeHorariaInicial: any[];
  salasIniciais?: any[];
  podeGerir: boolean;
}

const BASE_BNCC_DISCIPLINAS = [
  { nome: "Núcleo Polivalente (Infantil / Fund. I)", sigla: "POLI", carga: 20, etapa: "Educação Infantil", cor: "#2D6A4F", poli: true },
  { nome: "Língua Portuguesa", sigla: "PORT", carga: 5, etapa: "Todas", cor: "#1F3F7A", poli: false },
  { nome: "Matemática", sigla: "MAT", carga: 5, etapa: "Todas", cor: "#0F766E", poli: false },
  { nome: "Ciências", sigla: "CIEN", carga: 3, etapa: "Fundamental I", cor: "#047857", poli: false },
  { nome: "História", sigla: "HIST", carga: 2, etapa: "Todas", cor: "#B45309", poli: false },
  { nome: "Geografia", sigla: "GEO", carga: 2, etapa: "Todas", cor: "#1D4ED8", poli: false },
  { nome: "Arte", sigla: "ART", carga: 1, etapa: "Todas", cor: "#9333EA", poli: false },
  { nome: "Educação Física", sigla: "EDF", carga: 2, etapa: "Todas", cor: "#DC2626", poli: false },
  { nome: "Língua Inglesa", sigla: "ING", carga: 2, etapa: "Todas", cor: "#0369A1", poli: false },
];

const TIPOS_SALA = [
  { id: "sala_aula", label: "Sala de Aula" },
  { id: "informatica", label: "Sala de Informática" },
  { id: "laboratorio", label: "Laboratório (Química / Física / Ciências)" },
  { id: "quadra", label: "Quadra / Ginásio Esportivo" },
  { id: "piscina", label: "Piscina / Natação" },
  { id: "auditorio", label: "Auditório / Teatro" },
  { id: "biblioteca", label: "Biblioteca / Sala de Leitura" },
  { id: "artes", label: "Ateliê de Artes / Música" },
  { id: "aee", label: "Sala de Recursos (AEE)" },
  { id: "outro", label: "Outro Espaço" },
];

const PRESET_SALAS = [
  { codigo: "S-101", nome: "Sala 101", tipo: "sala_aula", bloco: "Bloco A • Térreo", cap: 32, rec: "Lousa, Projetor" },
  { codigo: "S-102", nome: "Sala 102", tipo: "sala_aula", bloco: "Bloco A • Térreo", cap: 32, rec: "Lousa" },
  { codigo: "S-103", nome: "Sala 103", tipo: "sala_aula", bloco: "Bloco A • 1º Andar", cap: 32, rec: "Lousa, Projetor" },
  { codigo: "INF-01", nome: "Sala de Informática", tipo: "informatica", bloco: "Bloco B • 1º Andar", cap: 30, rec: "Computadores, Wi-Fi" },
  { codigo: "LAB-01", nome: "Laboratório de Química / Ciências", tipo: "laboratorio", bloco: "Bloco B • 1º Andar", cap: 28, rec: "Bancadas, Microscópios" },
  { codigo: "QDR-01", nome: "Quadra Poliesportiva", tipo: "quadra", bloco: "Área Externa", cap: 60, rec: "Coberta" },
  { codigo: "PIS-01", nome: "Piscina Escolar", tipo: "piscina", bloco: "Área Esportiva", cap: 25, rec: "Aquecida" },
  { codigo: "AUD-01", nome: "Auditório Principal", tipo: "auditorio", bloco: "Bloco Central", cap: 150, rec: "Som, Palco, Projetor" },
  { codigo: "BIB-01", nome: "Biblioteca", tipo: "biblioteca", bloco: "Bloco Central", cap: 40, rec: "Acervo, Mesas de Estudo" },
  { codigo: "AEE-01", nome: "Sala de Recursos (AEE)", tipo: "aee", bloco: "Bloco A • Térreo", cap: 8, rec: "Recursos Sensoriais e CAA" },
];

const DIAS_SEMANA = [
  { id: 1, curto: "Seg", nome: "Segunda-feira" },
  { id: 2, curto: "Ter", nome: "Terça-feira" },
  { id: 3, curto: "Qua", nome: "Quarta-feira" },
  { id: 4, curto: "Qui", nome: "Quinta-feira" },
  { id: 5, curto: "Sex", nome: "Sexta-feira" },
  { id: 6, curto: "Sáb", nome: "Sábado" },
];

function hhmm(t?: string | null): string {
  if (!t) return "";
  return String(t).slice(0, 5);
}

function paraMinutos(t: string): number {
  const [h, m] = hhmm(t).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function deMinutos(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function horariosColidem(iniA: string, fimA: string, iniB: string, fimB: string): boolean {
  const a1 = hhmm(iniA);
  const a2 = hhmm(fimA);
  const b1 = hhmm(iniB);
  const b2 = hhmm(fimB);
  return a1 < b2 && b1 < a2;
}

function inicioPadraoPorTurno(turno?: string): string {
  const t = String(turno || "").toLowerCase();
  if (t.includes("tarde")) return "13:00";
  if (t.includes("noite")) return "19:00";
  if (t.includes("integral")) return "08:00";
  return "07:30";
}

function rotuloSala(sala: any): string {
  if (!sala) return "";
  return sala.codigo ? `${sala.nome} (${sala.codigo})` : sala.nome;
}

export function EscolaDisciplinasGradeClient({
  escolaId,
  escolaConfig,
  turmas: turmasIniciaisProp,
  membros,
  disciplinasIniciais,
  turmaDisciplinasIniciais,
  gradeHorariaInicial,
  salasIniciais = [],
  podeGerir,
}: EscolaDisciplinasGradeProps) {
  const router = useRouter();
  const [subAba, setSubAba] = useState<"alocacao" | "grade" | "catalogo" | "salas">("alocacao");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [erroGrade, setErroGrade] = useState<string | null>(null);

  const [turmasLocais, setTurmasLocais] = useState<any[]>(turmasIniciaisProp || []);
  const [regimeLetivo, setRegimeLetivo] = useState<string>(
    escolaConfig?.regime_letivo || "bimestral"
  );
  const [modeloSalas, setModeloSalas] = useState<"turma_fixa" | "sala_ambiente">(
    escolaConfig?.modelo_salas === "sala_ambiente" ? "sala_ambiente" : "turma_fixa"
  );

  // 4. Salas & Espaços Físicos
  const [salas, setSalas] = useState<any[]>(salasIniciais || []);
  const [filtroTipoSala, setFiltroTipoSala] = useState<string>("todos");
  const [novaSala, setNovaSala] = useState({
    codigo: "",
    nome: "",
    tipo: "sala_aula",
    bloco_andar: "",
    capacidade: 32,
    recursos: "",
  });

  // 3. Catálogo de Disciplinas
  const [disciplinas, setDisciplinas] = useState<any[]>(disciplinasIniciais || []);
  const [filtroSerieCatalogo, setFiltroSerieCatalogo] = useState<string>("Todas");
  const [novaDisc, setNovaDisc] = useState({
    nome: "",
    sigla: "",
    carga_horaria_semanal: 2,
    etapa_ensino: "Todas",
    serie_alvo: "Todas",
    eh_polivalente: false,
  });

  // 1. Alocação Professor × Matéria × Turma
  const [turmaDiscs, setTurmaDiscs] = useState<any[]>(turmaDisciplinasIniciais || []);
  const [visaoAlocacao, setVisaoAlocacao] = useState<"por_professor" | "por_turma">("por_professor");
  const [novaAloc, setNovaAloc] = useState({
    turma_id: turmasIniciaisProp[0]?.id || "",
    disciplina_id: disciplinasIniciais[0]?.id || "",
    professor_membro_id: "",
    tipo_vinculo: "por_disciplina" as "por_disciplina" | "polivalente",
    aulas_semanais: 2,
    sala_id: "",
    sala_padrao: "",
  });

  // 2. Grade Horária Semanal + Montagem Automática Balanceada + Edição Rápida
  const [grade, setGrade] = useState<any[]>(gradeHorariaInicial || []);
  const [turmaGradeId, setTurmaGradeId] = useState<string>(turmasIniciaisProp[0]?.id || "");
  const [novoHorario, setNovoHorario] = useState({
    dia_semana: 1,
    horario_inicio: "07:30",
    horario_fim: "08:20",
    turma_disciplina_id: "",
    sala_id: "",
    sala: "",
    link_aula_online: "",
  });

  const [painelAutoAberto, setPainelAutoAberto] = useState(false);
  const [cfgAuto, setCfgAuto] = useState({
    diasAte: 5,
    horaInicio: inicioPadraoPorTurno(turmasIniciaisProp[0]?.turno),
    duracaoAulaMin: 50,
    aulasPorDia: 5,
    intervaloAposAula: 3,
    duracaoIntervaloMin: 20,
    substituirGradeAtual: true,
  });

  const [editandoAula, setEditandoAula] = useState<any | null>(null);

  const turmaMap = useMemo(() => new Map(turmasLocais.map((t) => [String(t.id), t])), [turmasLocais]);
  const salaMap = useMemo(() => new Map(salas.map((s) => [String(s.id), s])), [salas]);
  const turmaGradeAtual = turmaMap.get(String(turmaGradeId)) || null;

  useEffect(() => {
    setTurmasLocais(turmasIniciaisProp || []);
  }, [turmasIniciaisProp]);

  useEffect(() => {
    const tObj = turmaMap.get(String(turmaGradeId));
    if (tObj) {
      setCfgAuto((prev) => ({
        ...prev,
        horaInicio: inicioPadraoPorTurno(tObj.turno),
      }));
    }
  }, [turmaGradeId, turmaMap]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  }

  // Somente professores/AEE ativos (nunca Diretor nem Coordenador!)
  const docentesDisponiveis = useMemo(
    () =>
      (membros || []).filter(
        (m) =>
          m.ativo !== false &&
          ["professor", "professor_aee"].includes(String(m.tipo_base || "").toLowerCase())
      ),
    [membros]
  );

  // Resolve automaticamente qual sala usar conforme modelo da escola (Turma Fixa vs Sala Ambiente)
  function resolverSalaParaAula(turmaObj: any, alocObj: any, salaIdExplicita?: string, salaTextoExplicito?: string): {
    sala_id: string | null;
    sala: string;
  } {
    if (salaIdExplicita && salaMap.has(String(salaIdExplicita))) {
      const s = salaMap.get(String(salaIdExplicita));
      return { sala_id: s.id, sala: rotuloSala(s) };
    }
    if (salaTextoExplicito && salaTextoExplicito.trim()) {
      return { sala_id: null, sala: salaTextoExplicito.trim() };
    }

    // Se a disciplina tem sala específica (ex.: Quadra, Lab. Química, Informática ou Sala Ambiente)
    if (alocObj?.sala_id && salaMap.has(String(alocObj.sala_id))) {
      const s = salaMap.get(String(alocObj.sala_id));
      return { sala_id: s.id, sala: rotuloSala(s) };
    }
    if (alocObj?.sala_padrao && String(alocObj.sala_padrao).trim()) {
      return { sala_id: null, sala: String(alocObj.sala_padrao).trim() };
    }

    // No modelo Turma Fixa (ou como fallback), usa a Sala Fixa da turma!
    if (turmaObj?.sala_fixa_id && salaMap.has(String(turmaObj.sala_fixa_id))) {
      const s = salaMap.get(String(turmaObj.sala_fixa_id));
      return { sala_id: s.id, sala: rotuloSala(s) };
    }

    return { sala_id: null, sala: "" };
  }

  // --- CONFIGURAÇÕES: REGIME LETIVO & MODELO DE ENSALAMENTO ---
  async function salvarRegimeLetivo(novoRegime: string) {
    setRegimeLetivo(novoRegime);
    if (!podeGerir) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("escolas_instituicoes")
      .update({ regime_letivo: novoRegime })
      .eq("id", escolaId);
    if (!error) {
      notify(`Regime letivo atualizado para ${novoRegime.toUpperCase()}!`);
      router.refresh();
    }
  }

  async function salvarModeloSalas(novoModelo: "turma_fixa" | "sala_ambiente") {
    setModeloSalas(novoModelo);
    if (!podeGerir) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("escolas_instituicoes")
      .update({ modelo_salas: novoModelo })
      .eq("id", escolaId);
    if (!error) {
      notify(
        novoModelo === "turma_fixa"
          ? "Modelo definido: Turma Fixa na sua sala (professores vão até a sala da turma, exceto laboratórios/quadra)."
          : "Modelo definido: Sala Ambiente / Rodízio (cada disciplina/professor tem sua sala e os alunos trocam de sala)."
      );
      router.refresh();
    }
  }

  async function vincularSalaFixaTurma(turmaId: string, salaId: string) {
    if (!podeGerir) return;
    const val = salaId || null;
    setTurmasLocais((prev) =>
      prev.map((t) => (String(t.id) === String(turmaId) ? { ...t, sala_fixa_id: val } : t))
    );
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("escola_turmas")
      .update({ sala_fixa_id: val })
      .eq("id", turmaId);
    if (error) {
      alert("Erro ao vincular sala fixa da turma: " + error.message);
      return;
    }
    const sObj = val ? salaMap.get(String(val)) : null;
    notify(
      sObj
        ? `Sala fixa definida: ${rotuloSala(sObj)}!`
        : "Sala fixa removida desta turma."
    );
    router.refresh();
  }

  // --- SUB-ABA 4: SALAS & ESPAÇOS FÍSICOS ---
  async function carregarPresetSalas() {
    if (!podeGerir) return;
    setSalvando(true);
    try {
      const nomesExist = new Set(salas.map((s) => String(s.nome || "").toLowerCase()));
      const faltantes = PRESET_SALAS.filter((p) => !nomesExist.has(p.nome.toLowerCase()));
      if (faltantes.length === 0) {
        notify("Todos os espaços padrão (salas, labs, quadra, piscina, auditório) já estão cadastrados!");
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_salas")
        .insert(
          faltantes.map((p) => ({
            escola_id: escolaId,
            codigo: p.codigo,
            nome: p.nome,
            tipo: p.tipo,
            bloco_andar: p.bloco,
            capacidade: p.cap,
            recursos: p.rec,
            ativa: true,
          }))
        )
        .select("*");
      if (error) {
        alert("Erro ao carregar espaços padrão: " + error.message);
        return;
      }
      if (data) setSalas((prev) => [...prev, ...data]);
      notify(`${faltantes.length} espaço(s) físico(s) adicionado(s) à escola!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function criarSala(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerir || !novaSala.nome.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_salas")
        .insert({
          escola_id: escolaId,
          codigo: novaSala.codigo.trim().toUpperCase(),
          nome: novaSala.nome.trim(),
          tipo: novaSala.tipo,
          bloco_andar: novaSala.bloco_andar.trim(),
          capacidade: Math.max(1, Number(novaSala.capacidade || 32)),
          recursos: novaSala.recursos.trim(),
          ativa: true,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao cadastrar sala/espaço: " + error.message);
        return;
      }
      if (data) setSalas((prev) => [...prev, data]);
      setNovaSala({
        codigo: "",
        nome: "",
        tipo: "sala_aula",
        bloco_andar: "",
        capacidade: 32,
        recursos: "",
      });
      notify(`Espaço "${data.nome}" cadastrado!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerSala(id: string) {
    if (!podeGerir) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_salas").update({ ativa: false }).eq("id", id);
    setSalas((prev) => prev.filter((s) => s.id !== id));
    notify("Espaço físico arquivado.");
  }

  // --- SUB-ABA 3: CATÁLOGO DE DISCIPLINAS ---
  async function carregarBaseBncc() {
    if (!podeGerir) return;
    setSalvando(true);
    try {
      const existentes = new Set(disciplinas.map((d) => String(d.nome || "").toLowerCase()));
      const faltantes = BASE_BNCC_DISCIPLINAS.filter((b) => !existentes.has(b.nome.toLowerCase()));
      if (faltantes.length === 0) {
        notify("Todas as disciplinas base da BNCC já estão cadastradas!");
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_disciplinas")
        .insert(
          faltantes.map((b) => ({
            escola_id: escolaId,
            nome: b.nome,
            sigla: b.sigla,
            carga_horaria_semanal: b.carga,
            etapa_ensino: b.etapa,
            serie_alvo: b.etapa,
            cor_tag: b.cor,
            eh_polivalente: b.poli,
            ativa: true,
          }))
        )
        .select("*");
      if (error) {
        alert("Erro ao carregar disciplinas BNCC: " + error.message);
        return;
      }
      if (data) {
        setDisciplinas((prev) => [...prev, ...data]);
        if (!novaAloc.disciplina_id && data[0]?.id) {
          setNovaAloc((p) => ({ ...p, disciplina_id: data[0].id }));
        }
      }
      notify(`${faltantes.length} disciplina(s) BNCC adicionada(s)!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function criarDisciplina(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerir || !novaDisc.nome.trim()) return;
    setSalvando(true);
    try {
      const siglaAuto =
        novaDisc.sigla.trim().toUpperCase() ||
        novaDisc.nome
          .trim()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toUpperCase()
          .replace(/[^A-Z]/g, "")
          .slice(0, 4);

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_disciplinas")
        .insert({
          escola_id: escolaId,
          nome: novaDisc.nome.trim(),
          sigla: siglaAuto,
          carga_horaria_semanal: Math.max(1, Number(novaDisc.carga_horaria_semanal || 2)),
          etapa_ensino: novaDisc.etapa_ensino,
          serie_alvo: novaDisc.serie_alvo || "Todas",
          eh_polivalente: novaDisc.eh_polivalente,
          ativa: true,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao cadastrar disciplina: " + error.message);
        return;
      }
      if (data) {
        setDisciplinas((prev) => [...prev, data]);
        if (!novaAloc.disciplina_id) setNovaAloc((p) => ({ ...p, disciplina_id: data.id }));
      }
      setNovaDisc({
        nome: "",
        sigla: "",
        carga_horaria_semanal: 2,
        etapa_ensino: "Todas",
        serie_alvo: "Todas",
        eh_polivalente: false,
      });
      notify(`Disciplina "${data.nome}" cadastrada!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerDisciplina(id: string) {
    if (!podeGerir) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_disciplinas").update({ ativa: false }).eq("id", id);
    setDisciplinas((prev) => prev.filter((d) => d.id !== id));
    notify("Disciplina arquivada.");
  }

  // --- SUB-ABA 1: ALOCAÇÃO PROFESSOR × MATÉRIA × TURMA ---
  async function alocarProfessorDisciplina(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerir || !novaAloc.turma_id || !novaAloc.disciplina_id || !novaAloc.professor_membro_id) {
      alert("Selecione Professor(a), Disciplina e Turma para vincular.");
      return;
    }
    const discObj = disciplinas.find((d) => d.id === novaAloc.disciplina_id);
    const profObj = docentesDisponiveis.find((m) => m.id === novaAloc.professor_membro_id);
    if (!discObj || !profObj) return;

    const salaSel = novaAloc.sala_id ? salaMap.get(String(novaAloc.sala_id)) : null;

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_turma_disciplinas")
        .insert({
          escola_id: escolaId,
          turma_id: novaAloc.turma_id,
          disciplina_id: discObj.id,
          disciplina_nome: discObj.nome,
          professor_membro_id: profObj.id,
          professor_usuario_id: profObj.usuario_id || null,
          professor_nome: profObj.nome,
          tipo_vinculo: discObj.eh_polivalente ? "polivalente" : novaAloc.tipo_vinculo,
          aulas_semanais: Math.max(1, Number(novaAloc.aulas_semanais || discObj.carga_horaria_semanal || 2)),
          sala_id: salaSel?.id || null,
          sala_padrao: salaSel ? rotuloSala(salaSel) : novaAloc.sala_padrao.trim(),
          ativa: true,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao vincular professor à matéria: " + error.message);
        return;
      }

      if (profObj.usuario_id) {
        const { data: existProfTurma } = await supabase
          .from("escola_professor_turmas")
          .select("id")
          .eq("turma_id", novaAloc.turma_id)
          .eq("professor_id", profObj.usuario_id)
          .eq("disciplina", discObj.nome)
          .maybeSingle();
        if (!existProfTurma) {
          await supabase.from("escola_professor_turmas").insert({
            escola_id: escolaId,
            turma_id: novaAloc.turma_id,
            professor_id: profObj.usuario_id,
            professor_nome: profObj.nome,
            disciplina: discObj.nome,
            ativo: true,
          });
        }
      }

      if (data) setTurmaDiscs((prev) => [data, ...prev]);
      notify(`${profObj.nome} alocado(a) em ${discObj.nome}!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerAlocacaoDisciplina(id: string) {
    if (!podeGerir) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_turma_disciplinas").delete().eq("id", id);
    setTurmaDiscs((prev) => prev.filter((x) => x.id !== id));
    setGrade((prev) => prev.filter((g) => g.turma_disciplina_id !== id));
    notify("Vínculo disciplina/professor removido.");
  }

  const alocacoesPorProfessor = useMemo(() => {
    const map = new Map<string, { nome: string; totalAulas: number; itens: any[] }>();
    for (const td of turmaDiscs) {
      const k = String(td.professor_membro_id || td.professor_nome);
      const cur: { nome: string; totalAulas: number; itens: any[] } = map.get(k) || { nome: td.professor_nome, totalAulas: 0, itens: [] };
      cur.totalAulas += Number(td.aulas_semanais || 0);
      cur.itens.push(td);
      map.set(k, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [turmaDiscs]);

  // --- SUB-ABA 2: GRADE HORÁRIA (COM CHOQUE DE TURMA, PROFESSOR E ESPAÇO FÍSICO) ---
  const alocacoesDaTurmaGrade = useMemo(
    () => turmaDiscs.filter((td) => String(td.turma_id) === String(turmaGradeId)),
    [turmaDiscs, turmaGradeId]
  );

  const gradeDaTurma = useMemo(
    () =>
      grade
        .filter((g) => String(g.turma_id) === String(turmaGradeId))
        .sort((a, b) => hhmm(a.horario_inicio).localeCompare(hhmm(b.horario_inicio))),
    [grade, turmaGradeId]
  );

  async function adicionarHorarioGrade(e: React.FormEvent) {
    e.preventDefault();
    setErroGrade(null);
    if (!podeGerir || !turmaGradeId || !novoHorario.turma_disciplina_id) {
      setErroGrade("Selecione a turma e uma disciplina/professor alocado antes de adicionar à grade.");
      return;
    }
    if (novoHorario.horario_fim <= novoHorario.horario_inicio) {
      setErroGrade("O horário de término deve ser posterior ao horário de início.");
      return;
    }

    const alocSel = turmaDiscs.find((td) => td.id === novoHorario.turma_disciplina_id);
    if (!alocSel) return;

    const salaResolvida = resolverSalaParaAula(
      turmaGradeAtual,
      alocSel,
      novoHorario.sala_id,
      novoHorario.sala
    );

    // 1. Choque na mesma turma
    const choqueTurma = grade.find(
      (g) =>
        String(g.turma_id) === String(turmaGradeId) &&
        Number(g.dia_semana) === Number(novoHorario.dia_semana) &&
        horariosColidem(g.horario_inicio, g.horario_fim, novoHorario.horario_inicio, novoHorario.horario_fim)
    );
    if (choqueTurma) {
      setErroGrade(
        `Choque nesta turma: já existe ${choqueTurma.disciplina_nome} (${hhmm(
          choqueTurma.horario_inicio
        )}–${hhmm(choqueTurma.horario_fim)}) neste dia.`
      );
      return;
    }

    // 2. Choque do mesmo professor em outra turma
    const choqueProfessor = grade.find(
      (g) =>
        alocSel.professor_membro_id &&
        String(g.professor_membro_id || "") === String(alocSel.professor_membro_id) &&
        Number(g.dia_semana) === Number(novoHorario.dia_semana) &&
        horariosColidem(g.horario_inicio, g.horario_fim, novoHorario.horario_inicio, novoHorario.horario_fim)
    );
    if (choqueProfessor) {
      const outraTurma = turmaMap.get(String(choqueProfessor.turma_id))?.nome || "outra turma";
      setErroGrade(
        `Conflito de professor: ${alocSel.professor_nome} já está na turma "${outraTurma}" (${hhmm(
          choqueProfessor.horario_inicio
        )}–${hhmm(choqueProfessor.horario_fim)}).`
      );
      return;
    }

    // 3. Choque de ESPAÇO FÍSICO (ex.: Quadra, Piscina, Lab. Informática ou Sala já ocupada!)
    if (salaResolvida.sala_id) {
      const choqueSala = grade.find(
        (g) =>
          String(g.sala_id || "") === String(salaResolvida.sala_id) &&
          Number(g.dia_semana) === Number(novoHorario.dia_semana) &&
          horariosColidem(g.horario_inicio, g.horario_fim, novoHorario.horario_inicio, novoHorario.horario_fim)
      );
      if (choqueSala) {
        const outraTurma = turmaMap.get(String(choqueSala.turma_id))?.nome || "outra turma";
        setErroGrade(
          `Conflito de espaço físico: "${salaResolvida.sala}" já está reservada para "${outraTurma}" (${choqueSala.disciplina_nome}, ${hhmm(
            choqueSala.horario_inicio
          )}–${hhmm(choqueSala.horario_fim)}).`
        );
        return;
      }
    }

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_grade_horaria")
        .insert({
          escola_id: escolaId,
          turma_id: turmaGradeId,
          turma_disciplina_id: alocSel.id,
          dia_semana: Number(novoHorario.dia_semana),
          horario_inicio: novoHorario.horario_inicio,
          horario_fim: novoHorario.horario_fim,
          disciplina_nome: alocSel.disciplina_nome,
          professor_nome: alocSel.professor_nome,
          professor_membro_id: alocSel.professor_membro_id || null,
          sala_id: salaResolvida.sala_id,
          sala: salaResolvida.sala,
          link_aula_online: novoHorario.link_aula_online.trim(),
          ativo: true,
        })
        .select("*")
        .single();

      if (error) {
        setErroGrade("Erro ao salvar aula na grade: " + error.message);
        return;
      }

      if (data) setGrade((prev) => [...prev, data]);
      notify(`Aula de ${alocSel.disciplina_nome} encaixada${salaResolvida.sala ? ` em ${salaResolvida.sala}` : ""}!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  // --- MONTAGEM AUTOMÁTICA BALANCEADA (ZERO CHOQUE DE PROFESSOR E ESPAÇO FÍSICO) ---
  async function montarGradeAutomaticamente() {
    setErroGrade(null);
    if (!podeGerir || !turmaGradeId) return;
    if (alocacoesDaTurmaGrade.length === 0) {
      setErroGrade(
        "Esta turma ainda não possui matérias/professores vinculados. Vincule as disciplinas na aba '1. Professores por Matéria' primeiro."
      );
      return;
    }

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();

      const dias = Array.from({ length: Math.min(6, Math.max(1, cfgAuto.diasAte)) }, (_, i) => i + 1);
      const slotsDiarios: Array<{ ini: string; fim: string; ordem: number }> = [];
      let cursor = paraMinutos(cfgAuto.horaInicio || "07:30");
      for (let idx = 1; idx <= Math.max(1, cfgAuto.aulasPorDia); idx++) {
        const ini = deMinutos(cursor);
        const fim = deMinutos(cursor + Math.max(20, cfgAuto.duracaoAulaMin));
        slotsDiarios.push({ ini, fim, ordem: idx });
        cursor += Math.max(20, cfgAuto.duracaoAulaMin);
        if (idx === cfgAuto.intervaloAposAula && cfgAuto.duracaoIntervaloMin > 0) {
          cursor += cfgAuto.duracaoIntervaloMin;
        }
      }

      const outrasTurmasGrade = grade.filter((g) => String(g.turma_id) !== String(turmaGradeId));
      const turmaAtualGradeBase = cfgAuto.substituirGradeAtual ? [] : [...gradeDaTurma];
      const ocupadasVirtuais: any[] = [...outrasTurmasGrade, ...turmaAtualGradeBase];

      const aulasPorDiaTurma = new Map<number, number>();
      const discPorDia = new Map<string, number>();
      const jaEncaixadasPorTd = new Map<string, number>();

      for (const g of turmaAtualGradeBase) {
        const d = Number(g.dia_semana);
        aulasPorDiaTurma.set(d, (aulasPorDiaTurma.get(d) || 0) + 1);
        if (g.turma_disciplina_id) {
          const k = `${g.turma_disciplina_id}|${d}`;
          discPorDia.set(k, (discPorDia.get(k) || 0) + 1);
          jaEncaixadasPorTd.set(
            String(g.turma_disciplina_id),
            (jaEncaixadasPorTd.get(String(g.turma_disciplina_id)) || 0) + 1
          );
        }
      }

      const alocOrdenadas = [...alocacoesDaTurmaGrade].sort(
        (a, b) => Number(b.aulas_semanais || 1) - Number(a.aulas_semanais || 1)
      );

      const novosRegistros: any[] = [];
      const naoEncaixadas: string[] = [];

      for (const td of alocOrdenadas) {
        const metaAulas = Math.max(1, Number(td.aulas_semanais || 1));
        const jaTem = jaEncaixadasPorTd.get(String(td.id)) || 0;
        const faltam = Math.max(0, metaAulas - jaTem);
        const salaResolvida = resolverSalaParaAula(turmaGradeAtual, td);

        for (let k = 0; k < faltam; k++) {
          let melhorSlot: { dia: number; ini: string; fim: string; score: number } | null = null;

          for (const dia of dias) {
            const repeticaoNoDia = discPorDia.get(`${td.id}|${dia}`) || 0;
            if (!td.tipo_vinculo?.includes("polivalente") && repeticaoNoDia >= 2) continue;

            for (const sl of slotsDiarios) {
              const choqueT = ocupadasVirtuais.some(
                (o) =>
                  String(o.turma_id) === String(turmaGradeId) &&
                  Number(o.dia_semana) === dia &&
                  horariosColidem(o.horario_inicio, o.horario_fim, sl.ini, sl.fim)
              );
              if (choqueT) continue;

              const choqueP = td.professor_membro_id
                ? ocupadasVirtuais.some(
                    (o) =>
                      String(o.professor_membro_id || "") === String(td.professor_membro_id) &&
                      Number(o.dia_semana) === dia &&
                      horariosColidem(o.horario_inicio, o.horario_fim, sl.ini, sl.fim)
                  )
                : false;
              if (choqueP) continue;

              // Também evita choque de espaço físico (ex.: Quadra, Piscina, Lab. Química, Informática)!
              const choqueS = salaResolvida.sala_id
                ? ocupadasVirtuais.some(
                    (o) =>
                      String(o.sala_id || "") === String(salaResolvida.sala_id) &&
                      Number(o.dia_semana) === dia &&
                      horariosColidem(o.horario_inicio, o.horario_fim, sl.ini, sl.fim)
                  )
                : false;
              if (choqueS) continue;

              const cargaDia = aulasPorDiaTurma.get(dia) || 0;
              const score = repeticaoNoDia * 100 + cargaDia * 10 + sl.ordem;

              if (!melhorSlot || score < melhorSlot.score) {
                melhorSlot = { dia, ini: sl.ini, fim: sl.fim, score };
              }
            }
          }

          if (melhorSlot) {
            const novo = {
              escola_id: escolaId,
              turma_id: turmaGradeId,
              turma_disciplina_id: td.id,
              dia_semana: melhorSlot.dia,
              horario_inicio: melhorSlot.ini,
              horario_fim: melhorSlot.fim,
              disciplina_nome: td.disciplina_nome,
              professor_nome: td.professor_nome,
              professor_membro_id: td.professor_membro_id || null,
              sala_id: salaResolvida.sala_id,
              sala: salaResolvida.sala,
              link_aula_online: "",
              ativo: true,
            };
            novosRegistros.push(novo);
            ocupadasVirtuais.push(novo);
            aulasPorDiaTurma.set(
              melhorSlot.dia,
              (aulasPorDiaTurma.get(melhorSlot.dia) || 0) + 1
            );
            discPorDia.set(
              `${td.id}|${melhorSlot.dia}`,
              (discPorDia.get(`${td.id}|${melhorSlot.dia}`) || 0) + 1
            );
          } else {
            naoEncaixadas.push(`${td.disciplina_nome} (${td.professor_nome})`);
          }
        }
      }

      if (novosRegistros.length === 0) {
        setErroGrade(
          "Não foi possível encaixar novas aulas. Verifique os slots do turno ou possíveis conflitos de professor/espaço."
        );
        return;
      }

      if (cfgAuto.substituirGradeAtual && gradeDaTurma.length > 0) {
        await supabase.from("escola_grade_horaria").delete().eq("turma_id", turmaGradeId);
      }

      const { data: inseridos, error } = await supabase
        .from("escola_grade_horaria")
        .insert(novosRegistros)
        .select("*");

      if (error) {
        setErroGrade("Erro ao gravar grade automática: " + error.message);
        return;
      }

      setGrade((prev) => {
        const base = cfgAuto.substituirGradeAtual
          ? prev.filter((g) => String(g.turma_id) !== String(turmaGradeId))
          : prev;
        return [...base, ...(inseridos || [])];
      });

      setPainelAutoAberto(false);

      if (naoEncaixadas.length > 0) {
        setErroGrade(
          `${novosRegistros.length} aula(s) encaixada(s), mas ${naoEncaixadas.length} ficou(ram) sem vaga/conflito: ${naoEncaixadas
            .slice(0, 4)
            .join(", ")}.`
        );
      } else {
        notify(
          `Grade montada automaticamente! ${novosRegistros.length} aula(s) balanceadas sem choque de professores nem de salas/laboratórios.`
        );
      }
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEdicaoAula(e: React.FormEvent) {
    e.preventDefault();
    if (!editandoAula) return;
    setErroGrade(null);

    if (editandoAula.horario_fim <= editandoAula.horario_inicio) {
      setErroGrade("O horário de término deve ser posterior ao início.");
      return;
    }

    const salaEditObj = editandoAula.sala_id ? salaMap.get(String(editandoAula.sala_id)) : null;
    const salaFinalNome = salaEditObj ? rotuloSala(salaEditObj) : String(editandoAula.sala || "").trim();

    const choqueT = grade.find(
      (g) =>
        g.id !== editandoAula.id &&
        String(g.turma_id) === String(editandoAula.turma_id) &&
        Number(g.dia_semana) === Number(editandoAula.dia_semana) &&
        horariosColidem(
          g.horario_inicio,
          g.horario_fim,
          editandoAula.horario_inicio,
          editandoAula.horario_fim
        )
    );
    if (choqueT) {
      setErroGrade(
        `Choque nesta turma com ${choqueT.disciplina_nome} (${hhmm(choqueT.horario_inicio)}–${hhmm(
          choqueT.horario_fim
        )}).`
      );
      return;
    }

    const choqueP = editandoAula.professor_membro_id
      ? grade.find(
          (g) =>
            g.id !== editandoAula.id &&
            String(g.professor_membro_id || "") === String(editandoAula.professor_membro_id) &&
            Number(g.dia_semana) === Number(editandoAula.dia_semana) &&
            horariosColidem(
              g.horario_inicio,
              g.horario_fim,
              editandoAula.horario_inicio,
              editandoAula.horario_fim
            )
        )
      : null;
    if (choqueP) {
      const outraT = turmaMap.get(String(choqueP.turma_id))?.nome || "outra turma";
      setErroGrade(
        `Conflito de professor: ${editandoAula.professor_nome} já está em "${outraT}" neste horário.`
      );
      return;
    }

    if (salaEditObj) {
      const choqueS = grade.find(
        (g) =>
          g.id !== editandoAula.id &&
          String(g.sala_id || "") === String(salaEditObj.id) &&
          Number(g.dia_semana) === Number(editandoAula.dia_semana) &&
          horariosColidem(
            g.horario_inicio,
            g.horario_fim,
            editandoAula.horario_inicio,
            editandoAula.horario_fim
          )
      );
      if (choqueS) {
        const outraT = turmaMap.get(String(choqueS.turma_id))?.nome || "outra turma";
        setErroGrade(
          `Conflito de espaço físico: "${salaFinalNome}" já está ocupada por "${outraT}" neste horário.`
        );
        return;
      }
    }

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const patch = {
        dia_semana: Number(editandoAula.dia_semana),
        horario_inicio: hhmm(editandoAula.horario_inicio),
        horario_fim: hhmm(editandoAula.horario_fim),
        sala_id: salaEditObj?.id || null,
        sala: salaFinalNome,
        link_aula_online: String(editandoAula.link_aula_online || "").trim(),
      };
      const { error } = await supabase
        .from("escola_grade_horaria")
        .update(patch)
        .eq("id", editandoAula.id);
      if (error) {
        setErroGrade("Erro ao atualizar horário: " + error.message);
        return;
      }
      setGrade((prev) => prev.map((g) => (g.id === editandoAula.id ? { ...g, ...patch } : g)));
      setEditandoAula(null);
      notify("Horário e sala ajustados na grade!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerHorarioGrade(id: string) {
    if (!podeGerir) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_grade_horaria").delete().eq("id", id);
    setGrade((prev) => prev.filter((g) => g.id !== id));
    notify("Horário removido da grade.");
  }

  return (
    <div className="space-y-4 text-xs">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-extrabold text-emerald-800 shadow-2xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Barra Superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "alocacao", label: `1. Professores por Matéria (${turmaDiscs.length})`, icon: Users },
            { id: "grade", label: `2. Grade Horária Seg–Sáb (${grade.length})`, icon: Calendar },
            { id: "catalogo", label: `3. Catálogo de Disciplinas (${disciplinas.length})`, icon: BookOpen },
            { id: "salas", label: `4. Salas & Espaços (${salas.length})`, icon: DoorOpen },
          ].map((tb) => {
            const Icon = tb.icon;
            const ativa = subAba === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setSubAba(tb.id as any)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 font-extrabold transition ${
                  ativa
                    ? "bg-[#1B3A36] text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tb.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-[#2D6A4F]" />
            <select
              value={modeloSalas}
              onChange={(e) => salvarModeloSalas(e.target.value as "turma_fixa" | "sala_ambiente")}
              className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5 font-extrabold text-[#1B3A36]"
              title="Escolha se a turma fica fixa na sua sala ou se os alunos trocam de sala conforme a matéria (Sala Ambiente)"
            >
              <option value="turma_fixa">Ensalamento: Turma Fixa na Sala</option>
              <option value="sala_ambiente">Ensalamento: Sala Ambiente (Rodízio)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#2D6A4F]" />
            <select
              value={regimeLetivo}
              onChange={(e) => salvarRegimeLetivo(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-extrabold text-[#1B3A36]"
            >
              <option value="bimestral">Bimestral</option>
              <option value="trimestral">Trimestral</option>
              <option value="semestral">Semestral</option>
            </select>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-ABA 1: ALOCAÇÃO PROFESSOR × MATÉRIA × TURMA                     */}
      {/* =================================================================== */}
      {subAba === "alocacao" && (
        <div className="space-y-4">
          {disciplinas.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div>
                <p className="font-extrabold text-[#1B3A36]">
                  Comece carregando o catálogo base de disciplinas (BNCC + Polivalente Infantil)
                </p>
                <p className="text-[11px] text-slate-600">
                  Assim você já pode alocar professores especialistas (ex.: Artes, Ed. Física, Matemática) em várias séries diferentes.
                </p>
              </div>
              <button
                type="button"
                disabled={salvando}
                onClick={carregarBaseBncc}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                Carregar Base BNCC (1 clique)
              </button>
            </div>
          )}

          <form
            onSubmit={alocarProfessorDisciplina}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3"
          >
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <Users className="h-4 w-4 text-[#2D6A4F]" />
                Vincular Professor(a) à Disciplina e Turma
              </h3>
              <p className="text-[11px] text-slate-500">
                {modeloSalas === "sala_ambiente"
                  ? "Modo Sala Ambiente ativo: selecione abaixo a sala/laboratório do professor para onde os alunos se deslocam nessa aula."
                  : "Modo Turma Fixa ativo: deixe o espaço em 'Usar Sala Fixa da Turma' ou escolha um ambiente especial (ex.: Quadra, Informática, Lab. Química)."}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-6">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Professor(a) *</label>
                <select
                  required
                  value={novaAloc.professor_membro_id}
                  onChange={(e) => setNovaAloc({ ...novaAloc, professor_membro_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="">Selecionar professor(a)...</option>
                  {docentesDisponiveis.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome} ({m.funcao_titulo || m.tipo_base})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Disciplina *</label>
                <select
                  required
                  value={novaAloc.disciplina_id}
                  onChange={(e) => {
                    const did = e.target.value;
                    const dObj = disciplinas.find((d) => d.id === did);
                    setNovaAloc({
                      ...novaAloc,
                      disciplina_id: did,
                      aulas_semanais: Number(dObj?.carga_horaria_semanal || 2),
                      tipo_vinculo: dObj?.eh_polivalente ? "polivalente" : "por_disciplina",
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="">Selecionar...</option>
                  {disciplinas.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nome} ({d.carga_horaria_semanal || 2}a/sem)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Turma *</label>
                <select
                  required
                  value={novaAloc.turma_id}
                  onChange={(e) => setNovaAloc({ ...novaAloc, turma_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="">Selecionar...</option>
                  {turmasLocais.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome} ({t.turno || "Manhã"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Aulas/Semana</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={novaAloc.aulas_semanais}
                  onChange={(e) =>
                    setNovaAloc({ ...novaAloc, aulas_semanais: Number(e.target.value || 1) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {modeloSalas === "sala_ambiente" ? "Sala Ambiente *" : "Espaço Especial (opc.)"}
                </label>
                <select
                  value={novaAloc.sala_id}
                  onChange={(e) => setNovaAloc({ ...novaAloc, sala_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="">
                    {modeloSalas === "turma_fixa"
                      ? "Usar Sala Fixa da Turma"
                      : "Selecionar sala / lab..."}
                  </option>
                  {salas.map((s) => (
                    <option key={s.id} value={s.id}>
                      {rotuloSala(s)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={salvando || !podeGerir}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-300" /> Vincular
                </button>
              </div>
            </div>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#1B3A36]">
                Mapa de Atribuição de Aulas ({turmaDiscs.length})
              </h3>
              <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setVisaoAlocacao("por_professor")}
                  className={`cursor-pointer rounded-lg px-3 py-1 font-extrabold ${
                    visaoAlocacao === "por_professor"
                      ? "bg-[#1B3A36] text-white"
                      : "text-slate-600"
                  }`}
                >
                  Agrupado por Professor
                </button>
                <button
                  type="button"
                  onClick={() => setVisaoAlocacao("por_turma")}
                  className={`cursor-pointer rounded-lg px-3 py-1 font-extrabold ${
                    visaoAlocacao === "por_turma"
                      ? "bg-[#1B3A36] text-white"
                      : "text-slate-600"
                  }`}
                >
                  Agrupado por Turma
                </button>
              </div>
            </div>

            {turmaDiscs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-slate-500">
                Nenhuma disciplina vinculada a professores ainda. Use o formulário acima para atribuir matérias às turmas.
              </p>
            ) : visaoAlocacao === "por_professor" ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {alocacoesPorProfessor.map((grp) => (
                  <div
                    key={grp.nome}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold text-[#1B3A36]">{grp.nome}</p>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                        {grp.itens.length} turma(s) • {grp.totalAulas} aulas/sem
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {grp.itens.map((td) => {
                        const tObj = turmaMap.get(String(td.turma_id));
                        const salaLabel = td.sala_id
                          ? rotuloSala(salaMap.get(String(td.sala_id)))
                          : td.sala_padrao || "";
                        return (
                          <div
                            key={td.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5"
                          >
                            <div>
                              <span className="font-extrabold text-[#1F3F7A]">
                                {td.disciplina_nome}
                              </span>
                              <span className="ml-1.5 text-slate-500">
                                • {tObj?.nome || "Turma"} ({td.aulas_semanais}a/sem
                                {salaLabel ? ` • ${salaLabel}` : ""})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removerAlocacaoDisciplina(td.id)}
                              className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {turmasLocais.map((t) => {
                  const itensT = turmaDiscs.filter((td) => String(td.turma_id) === String(t.id));
                  if (itensT.length === 0) return null;
                  const salaFixaT = t.sala_fixa_id ? salaMap.get(String(t.sala_fixa_id)) : null;
                  return (
                    <div
                      key={t.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-[#1B3A36]">
                            {t.nome} ({t.turno || "Manhã"})
                          </p>
                          {salaFixaT && (
                            <p className="text-[10px] font-bold text-emerald-700">
                              Sala fixa: {rotuloSala(salaFixaT)}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                          {itensT.length} matéria(s)
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {itensT.map((td) => (
                          <div
                            key={td.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5"
                          >
                            <div>
                              <span className="font-extrabold text-[#1F3F7A]">
                                {td.disciplina_nome}
                              </span>
                              <span className="ml-1.5 text-slate-600">
                                — {td.professor_nome} ({td.aulas_semanais}a/sem)
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removerAlocacaoDisciplina(td.id)}
                              className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-ABA 2: GRADE HORÁRIA SEMANAL + AUTO-MONTAGEM + SALA FIXA        */}
      {/* =================================================================== */}
      {subAba === "grade" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                  <Calendar className="h-4 w-4 text-[#2D6A4F]" />
                  Grade Horária Semanal (Segunda a Sábado)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Evita choque de turma, de professor e de <strong>espaços físicos</strong> (Quadra, Piscina, Informática, Laboratórios e Salas).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {podeGerir && (
                  <button
                    type="button"
                    onClick={() => setPainelAutoAberto((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 font-extrabold text-white shadow-xs hover:opacity-95"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[#E9A80B]" />
                    {painelAutoAberto ? "Fechar Montagem Automática" : "Montar Grade Automaticamente"}
                  </button>
                )}

                <select
                  value={turmaGradeId}
                  onChange={(e) => {
                    setTurmaGradeId(e.target.value);
                    setNovoHorario((p) => ({ ...p, turma_disciplina_id: "", sala_id: "" }));
                    setErroGrade(null);
                  }}
                  className="rounded-xl border border-emerald-300 bg-emerald-50/50 px-3 py-2 font-extrabold text-[#1B3A36]"
                >
                  {turmasLocais.map((t) => (
                    <option key={t.id} value={t.id}>
                      Turma: {t.nome} ({t.turno || "Manhã"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Barra de Sala Fixa da Turma (destacada quando modeloSalas === "turma_fixa") */}
            {turmaGradeAtual && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/45 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#2D6A4F]" />
                  <span className="font-bold text-[#1B3A36]">
                    {modeloSalas === "turma_fixa"
                      ? `Sala Fixa da Turma ${turmaGradeAtual.nome} (professores vêm até aqui):`
                      : `Sala Base da Turma ${turmaGradeAtual.nome} (no modo Rodízio, cada disciplina usa sua sala ambiente):`}
                  </span>
                </div>
                <select
                  disabled={!podeGerir}
                  value={turmaGradeAtual.sala_fixa_id || ""}
                  onChange={(e) => vincularSalaFixaTurma(turmaGradeAtual.id, e.target.value)}
                  className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-extrabold text-[#1B3A36]"
                >
                  <option value="">Sem sala fixa definida</option>
                  {salas.map((s) => (
                    <option key={s.id} value={s.id}>
                      {rotuloSala(s)} • cap. {s.capacidade}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {erroGrade && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-bold text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {erroGrade}
              </div>
            )}

            {/* Painel de Montagem Automática & Balanceada */}
            {painelAutoAberto && podeGerir && (
              <div className="rounded-2xl border-2 border-[#5A94D4]/45 bg-[#EAF2FB]/55 p-4 space-y-3">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
                    <Wand2 className="h-4 w-4 text-[#E9A80B]" />
                    Montagem Automática &amp; Balanceada — {turmaGradeAtual?.nome || "Turma"}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Distribui automaticamente{" "}
                    <strong>
                      {alocacoesDaTurmaGrade.reduce(
                        (acc, x) => acc + Number(x.aulas_semanais || 1),
                        0
                      )}{" "}
                      aulas semanais
                    </strong>{" "}
                    respeitando agenda dos professores e disponibilidade de quadra/laboratórios/salas.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-6">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Dias Letivos</label>
                    <select
                      value={cfgAuto.diasAte}
                      onChange={(e) => setCfgAuto({ ...cfgAuto, diasAte: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                    >
                      <option value={5}>Seg a Sex (5 dias)</option>
                      <option value={6}>Seg a Sáb (6 dias)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Início do Turno</label>
                    <input
                      type="time"
                      value={cfgAuto.horaInicio}
                      onChange={(e) => setCfgAuto({ ...cfgAuto, horaInicio: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Duração (min)</label>
                    <input
                      type="number"
                      min={30}
                      max={90}
                      value={cfgAuto.duracaoAulaMin}
                      onChange={(e) =>
                        setCfgAuto({ ...cfgAuto, duracaoAulaMin: Number(e.target.value || 50) })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Aulas / Dia</label>
                    <input
                      type="number"
                      min={2}
                      max={8}
                      value={cfgAuto.aulasPorDia}
                      onChange={(e) =>
                        setCfgAuto({ ...cfgAuto, aulasPorDia: Number(e.target.value || 5) })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Recreio após aula</label>
                    <input
                      type="number"
                      min={0}
                      max={6}
                      value={cfgAuto.intervaloAposAula}
                      onChange={(e) =>
                        setCfgAuto({ ...cfgAuto, intervaloAposAula: Number(e.target.value || 0) })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Recreio (min)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={cfgAuto.duracaoIntervaloMin}
                      onChange={(e) =>
                        setCfgAuto({
                          ...cfgAuto,
                          duracaoIntervaloMin: Number(e.target.value || 0),
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#1F3F7A]">
                    <input
                      type="checkbox"
                      checked={cfgAuto.substituirGradeAtual}
                      onChange={(e) =>
                        setCfgAuto({ ...cfgAuto, substituirGradeAtual: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#1F3F7A]"
                    />
                    Substituir grade atual desta turma
                  </label>

                  <button
                    type="button"
                    disabled={salvando || alocacoesDaTurmaGrade.length === 0}
                    onClick={montarGradeAutomaticamente}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 font-extrabold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {salvando ? "Calculando grade..." : "Gerar Grade Balanceada Agora"}
                  </button>
                </div>
              </div>
            )}

            {/* Encaixe manual rápido com Seletor de Sala Cadastrada */}
            <form
              onSubmit={adicionarHorarioGrade}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 md:grid-cols-6"
            >
              <div>
                <label className="mb-1 block font-bold text-slate-700">Dia *</label>
                <select
                  value={novoHorario.dia_semana}
                  onChange={(e) =>
                    setNovoHorario({ ...novoHorario, dia_semana: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  {DIAS_SEMANA.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Início *</label>
                <input
                  required
                  type="time"
                  value={novoHorario.horario_inicio}
                  onChange={(e) =>
                    setNovoHorario({ ...novoHorario, horario_inicio: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Término *</label>
                <input
                  required
                  type="time"
                  value={novoHorario.horario_fim}
                  onChange={(e) => setNovoHorario({ ...novoHorario, horario_fim: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block font-bold text-slate-700">
                  Disciplina &amp; Professor Alocado *
                </label>
                <select
                  required
                  value={novoHorario.turma_disciplina_id}
                  onChange={(e) =>
                    setNovoHorario({ ...novoHorario, turma_disciplina_id: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                >
                  <option value="">
                    {alocacoesDaTurmaGrade.length === 0
                      ? "Vincule disciplinas a esta turma na aba 1 primeiro..."
                      : "Selecionar disciplina..."}
                  </option>
                  {alocacoesDaTurmaGrade.map((td) => (
                    <option key={td.id} value={td.id}>
                      {td.disciplina_nome} — {td.professor_nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={salvando || alocacoesDaTurmaGrade.length === 0}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2 font-extrabold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-300" /> Encaixar
                </button>
              </div>

              <div className="md:col-span-3">
                <select
                  value={novoHorario.sala_id}
                  onChange={(e) => setNovoHorario({ ...novoHorario, sala_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#1B3A36]"
                >
                  <option value="">
                    Sala / Espaço: Automático ({modeloSalas === "turma_fixa" ? "Sala Fixa da Turma / Lab da Matéria" : "Sala Ambiente da Matéria"})
                  </option>
                  {salas.map((s) => (
                    <option key={s.id} value={s.id}>
                      {rotuloSala(s)} {s.bloco_andar ? `— ${s.bloco_andar}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <input
                  value={novoHorario.link_aula_online}
                  onChange={(e) =>
                    setNovoHorario({ ...novoHorario, link_aula_online: e.target.value })
                  }
                  placeholder="Link de aula online (opcional — Google Meet / Teams)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                />
              </div>
            </form>

            {/* Grid Semanal Segunda a Sábado */}
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
              {DIAS_SEMANA.map((dia) => {
                const aulasDia = gradeDaTurma.filter((g) => Number(g.dia_semana) === dia.id);
                return (
                  <div
                    key={dia.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/55 p-2.5 space-y-2"
                  >
                    <p className="border-b border-slate-200 pb-1.5 text-center font-extrabold uppercase text-[#1B3A36]">
                      {dia.curto}
                    </p>
                    {aulasDia.length === 0 ? (
                      <p className="py-4 text-center text-[10.5px] text-slate-400">Sem aulas</p>
                    ) : (
                      aulasDia.map((aula) => (
                        <div
                          key={aula.id}
                          className="rounded-lg border border-emerald-200/80 bg-white p-2 shadow-2xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-extrabold text-[#2D6A4F]">
                              <Clock className="h-2.5 w-2.5" />
                              {hhmm(aula.horario_inicio)}–{hhmm(aula.horario_fim)}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                title="Ajustar dia, horário ou sala"
                                onClick={() =>
                                  setEditandoAula({
                                    ...aula,
                                    horario_inicio: hhmm(aula.horario_inicio),
                                    horario_fim: hhmm(aula.horario_fim),
                                  })
                                }
                                className="cursor-pointer rounded p-0.5 text-slate-400 hover:text-[#1F3F7A]"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                title="Remover aula"
                                onClick={() => removerHorarioGrade(aula.id)}
                                className="cursor-pointer rounded p-0.5 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <p className="font-extrabold text-[#1F3F7A] leading-tight">
                            {aula.disciplina_nome}
                          </p>
                          <p className="text-[10px] text-slate-600">{aula.professor_nome}</p>
                          {(aula.sala || aula.link_aula_online) && (
                            <p className="flex flex-wrap items-center gap-1 text-[9.5px] font-bold text-emerald-800">
                              {aula.sala && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5">
                                  <MapPin className="h-2.5 w-2.5" />
                                  {aula.sala}
                                </span>
                              )}
                              {aula.link_aula_online && (
                                <a
                                  href={aula.link_aula_online}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[#1F3F7A] hover:underline"
                                >
                                  <Link2 className="h-2.5 w-2.5" /> Online
                                </a>
                              )}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-ABA 3: CATÁLOGO DE DISCIPLINAS (COM FILTRO POR ANO/SÉRIE)       */}
      {/* =================================================================== */}
      {subAba === "catalogo" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <BookOpen className="h-4 w-4 text-[#2D6A4F]" />
                Catálogo de Disciplinas da Escola ({disciplinas.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Cadastre disciplinas regulares, eletivas, itinerários formativos ou núcleo polivalente por ano/série.
              </p>
            </div>
            <button
              type="button"
              disabled={salvando}
              onClick={carregarBaseBncc}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#2D6A4F]" />
              Carregar Base BNCC + Polivalente
            </button>
          </div>

          <form
            onSubmit={criarDisciplina}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 md:grid-cols-7"
          >
            <div className="md:col-span-2">
              <label className="mb-1 block font-bold text-slate-700">Nome da Disciplina *</label>
              <input
                required
                value={novaDisc.nome}
                onChange={(e) => setNovaDisc({ ...novaDisc, nome: e.target.value })}
                placeholder="Ex.: Robótica, Química, Filosofia, Natação"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Sigla</label>
              <input
                maxLength={6}
                value={novaDisc.sigla}
                onChange={(e) => setNovaDisc({ ...novaDisc, sigla: e.target.value.toUpperCase() })}
                placeholder="Ex.: QUI"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Carga Semanal</label>
              <input
                type="number"
                min={1}
                max={30}
                value={novaDisc.carga_horaria_semanal}
                onChange={(e) =>
                  setNovaDisc({ ...novaDisc, carga_horaria_semanal: Number(e.target.value || 1) })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Ano / Série / Etapa</label>
              <select
                value={novaDisc.serie_alvo}
                onChange={(e) =>
                  setNovaDisc({ ...novaDisc, serie_alvo: e.target.value, etapa_ensino: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
              >
                <option value="Todas">Todas as séries</option>
                <option value="Educação Infantil">Educação Infantil</option>
                <option value="Fundamental I">Fundamental I (1º–5º)</option>
                <option value="Fundamental II">Fundamental II (6º–9º)</option>
                <option value="Ensino Médio">Ensino Médio</option>
                <option value="1º Ano">1º Ano</option>
                <option value="2º Ano">2º Ano</option>
                <option value="3º Ano">3º Ano</option>
                <option value="4º Ano">4º Ano</option>
                <option value="5º Ano">5º Ano</option>
                <option value="6º Ano">6º Ano</option>
                <option value="7º Ano">7º Ano</option>
                <option value="8º Ano">8º Ano</option>
                <option value="9º Ano">9º Ano</option>
                <option value="1º Ano EM">1º Ano EM</option>
                <option value="2º Ano EM">2º Ano EM</option>
                <option value="3º Ano EM">3º Ano EM</option>
              </select>
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 self-end">
              <span className="font-bold text-slate-700">Polivalente?</span>
              <input
                type="checkbox"
                checked={novaDisc.eh_polivalente}
                onChange={(e) => setNovaDisc({ ...novaDisc, eh_polivalente: e.target.checked })}
                className="h-4 w-4 accent-[#1B3A36]"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2 font-extrabold text-white"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-300" /> Cadastrar
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {[
              "Todas",
              "Educação Infantil",
              "Fundamental I",
              "Fundamental II",
              "Ensino Médio",
              "1º Ano",
              "2º Ano",
              "3º Ano",
              "4º Ano",
              "5º Ano",
              "6º Ano",
              "7º Ano",
              "8º Ano",
              "9º Ano",
            ].map((sr) => (
              <button
                key={sr}
                type="button"
                onClick={() => setFiltroSerieCatalogo(sr)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[10.5px] font-extrabold transition ${
                  filtroSerieCatalogo === sr
                    ? "bg-[#1B3A36] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {sr}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {disciplinas
              .filter((d) => {
                if (filtroSerieCatalogo === "Todas") return true;
                const alv = String(d.serie_alvo || d.etapa_ensino || "Todas").toLowerCase();
                if (alv === "todas") return true;
                return alv.includes(filtroSerieCatalogo.toLowerCase());
              })
              .map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/55 px-3.5 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      {d.sigla && (
                        <span className="rounded bg-[#1B3A36] px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-white">
                          {d.sigla}
                        </span>
                      )}
                      <p className="font-extrabold text-[#1B3A36]">{d.nome}</p>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">
                      {d.carga_horaria_semanal || 2} aula(s)/sem •{" "}
                      {d.eh_polivalente ? "Regente Polivalente" : "Por Disciplina"} •{" "}
                      {d.serie_alvo || d.etapa_ensino || "Todas"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removerDisciplina(d.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* SUB-ABA 4: SALAS & ESPAÇOS FÍSICOS DA ESCOLA                        */}
      {/* =================================================================== */}
      {subAba === "salas" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <DoorOpen className="h-4 w-4 text-[#2D6A4F]" />
                Salas de Aula &amp; Espaços Físicos da Escola ({salas.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Cadastre salas numeradas (101, 102...), Sala de Informática, Laboratório de Química, Quadra, Piscina, Auditório, Biblioteca e Sala AEE. A grade impede reservas duplicadas no mesmo horário.
              </p>
            </div>
            <button
              type="button"
              disabled={salvando}
              onClick={carregarPresetSalas}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#2D6A4F]" />
              Carregar Espaços Padrão (Salas, Labs, Quadra, Piscina, Auditório)
            </button>
          </div>

          {/* Explicação visual dos dois modelos de ensalamento */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => salvarModeloSalas("turma_fixa")}
              className={`cursor-pointer rounded-xl border-2 p-3 text-left transition ${
                modeloSalas === "turma_fixa"
                  ? "border-[#1B3A36] bg-emerald-50/70"
                  : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
              }`}
            >
              <p className="font-extrabold text-[#1B3A36]">
                Modelo 1: Turma Fixa na Própria Sala {modeloSalas === "turma_fixa" ? "(Ativo)" : ""}
              </p>
              <p className="mt-0.5 text-[10.5px] text-slate-600">
                Cada turma tem sua sala numerada (ex.: 4º Ano A → Sala 101) e os professores se deslocam até ela — saindo apenas para aulas em espaços especiais (Quadra, Informática, Lab. Química, Piscina).
              </p>
            </button>

            <button
              type="button"
              onClick={() => salvarModeloSalas("sala_ambiente")}
              className={`cursor-pointer rounded-xl border-2 p-3 text-left transition ${
                modeloSalas === "sala_ambiente"
                  ? "border-[#1F3F7A] bg-[#EAF2FB]/80"
                  : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
              }`}
            >
              <p className="font-extrabold text-[#1F3F7A]">
                Modelo 2: Sala Ambiente / Rodízio de Alunos{" "}
                {modeloSalas === "sala_ambiente" ? "(Ativo)" : ""}
              </p>
              <p className="mt-0.5 text-[10.5px] text-slate-600">
                Cada professor/disciplina fica em sua sala ambiente (ex.: Sala de Artes, Lab. Química, Sala de Matemática) e os estudantes trocam de sala a cada troca de aula.
              </p>
            </button>
          </div>

          {/* Formulário de Nova Sala / Espaço */}
          <form
            onSubmit={criarSala}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 md:grid-cols-7"
          >
            <div>
              <label className="mb-1 block font-bold text-slate-700">Nº / Código</label>
              <input
                value={novaSala.codigo}
                onChange={(e) => setNovaSala({ ...novaSala, codigo: e.target.value.toUpperCase() })}
                placeholder="Ex.: S-104"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono font-bold uppercase"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block font-bold text-slate-700">Nome do Espaço *</label>
              <input
                required
                value={novaSala.nome}
                onChange={(e) => setNovaSala({ ...novaSala, nome: e.target.value })}
                placeholder="Ex.: Sala 104, Lab. de Química, Piscina..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Tipo *</label>
              <select
                value={novaSala.tipo}
                onChange={(e) => setNovaSala({ ...novaSala, tipo: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
              >
                {TIPOS_SALA.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Bloco / Andar</label>
              <input
                value={novaSala.bloco_andar}
                onChange={(e) => setNovaSala({ ...novaSala, bloco_andar: e.target.value })}
                placeholder="Ex.: Bloco B • 2º Andar"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Capacidade</label>
              <input
                type="number"
                min={1}
                max={1000}
                value={novaSala.capacidade}
                onChange={(e) =>
                  setNovaSala({ ...novaSala, capacidade: Number(e.target.value || 32) })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={salvando || !podeGerir}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2 font-extrabold text-white"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-300" /> Adicionar
              </button>
            </div>
          </form>

          {/* Filtro por tipo de espaço */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFiltroTipoSala("todos")}
              className={`cursor-pointer rounded-full px-3 py-1 text-[10.5px] font-extrabold ${
                filtroTipoSala === "todos"
                  ? "bg-[#1B3A36] text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              Todos ({salas.length})
            </button>
            {TIPOS_SALA.map((tp) => {
              const qtd = salas.filter((s) => s.tipo === tp.id).length;
              if (qtd === 0) return null;
              return (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setFiltroTipoSala(tp.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[10.5px] font-extrabold ${
                    filtroTipoSala === tp.id
                      ? "bg-[#1B3A36] text-white"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {tp.label} ({qtd})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {salas
              .filter((s) => filtroTipoSala === "todos" || s.tipo === filtroTipoSala)
              .map((s) => {
                const tpLabel = TIPOS_SALA.find((x) => x.id === s.tipo)?.label || s.tipo;
                return (
                  <div
                    key={s.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/55 p-3.5"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {s.codigo && (
                          <span className="rounded bg-[#1B3A36] px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold text-white">
                            {s.codigo}
                          </span>
                        )}
                        <p className="font-extrabold text-[#1B3A36]">{s.nome}</p>
                      </div>
                      <p className="text-[10.5px] text-slate-500">
                        {tpLabel} • Cap. <strong>{s.capacidade}</strong>
                        {s.bloco_andar ? ` • ${s.bloco_andar}` : ""}
                      </p>
                      {s.recursos && (
                        <p className="text-[10px] text-emerald-800">{s.recursos}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removerSala(s.id)}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Modal de Edição Rápida de Horário na Grade */}
      {editandoAula && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h4 className="text-sm font-extrabold text-[#1B3A36]">
                  Ajustar Horário &amp; Sala — {editandoAula.disciplina_nome}
                </h4>
                <p className="text-[11px] text-slate-500">{editandoAula.professor_nome}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditandoAula(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={salvarEdicaoAula} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Dia</label>
                  <select
                    value={editandoAula.dia_semana}
                    onChange={(e) =>
                      setEditandoAula({ ...editandoAula, dia_semana: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2 py-2 font-bold"
                  >
                    {DIAS_SEMANA.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.curto}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Início</label>
                  <input
                    required
                    type="time"
                    value={editandoAula.horario_inicio}
                    onChange={(e) =>
                      setEditandoAula({ ...editandoAula, horario_inicio: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-2 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Término</label>
                  <input
                    required
                    type="time"
                    value={editandoAula.horario_fim}
                    onChange={(e) =>
                      setEditandoAula({ ...editandoAula, horario_fim: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-2 py-2 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Sala / Espaço Físico</label>
                <select
                  value={editandoAula.sala_id || ""}
                  onChange={(e) => setEditandoAula({ ...editandoAula, sala_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                >
                  <option value="">Sem sala vinculada / texto livre</option>
                  {salas.map((s) => (
                    <option key={s.id} value={s.id}>
                      {rotuloSala(s)}
                    </option>
                  ))}
                </select>
              </div>

              <input
                value={editandoAula.link_aula_online || ""}
                onChange={(e) =>
                  setEditandoAula({ ...editandoAula, link_aula_online: e.target.value })
                }
                placeholder="Link aula online (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditandoAula(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white"
                >
                  <Save className="h-3.5 w-3.5 text-emerald-300" />
                  Salvar Ajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
