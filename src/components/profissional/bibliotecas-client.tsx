"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Gamepad2,
  BookOpen,
  Compass,
  Search,
  Plus,
  ExternalLink,
  Send,
  Clock,
  Sparkles,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  X,
  Globe,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface BibliotecasProps {
  jogos: any[];
  atividades: any[];
  vivencias: any[];
  alunos: any[];
  usuarioAtualId: string;
}

const MATERIAS = [
  "Todas",
  "Português",
  "Matemática",
  "História",
  "Ciências",
  "Geografia",
  "Artes",
  "Educação Física",
  "Inglês",
];

const CATEGORIAS_VIVENCIA = [
  "Todas",
  "Passeio Externo",
  "Dinâmica em Grupo",
  "Autonomia Urbana",
  "Natureza & Sensorial",
];

export function BibliotecasClient({
  jogos,
  atividades,
  vivencias,
  alunos,
  usuarioAtualId,
}: BibliotecasProps) {
  const router = useRouter();
  const [aba, setAba] = useState<"jogos" | "atividades" | "vivencias">("jogos");
  const [busca, setBusca] = useState("");
  const [filtroOrigemJogo, setFiltroOrigemJogo] = useState<"todos" | "nativo" | "terceiro">("todos");
  const [filtroMateria, setFiltroMateria] = useState("Todas");
  const [filtroCatVivencia, setFiltroCatVivencia] = useState("Todas");

  // Modais de criação
  const [modalNovoJogo, setModalNovoJogo] = useState(false);
  const [modalNovaAtiv, setModalNovaAtiv] = useState(false);
  const [modalNovaVivencia, setModalNovaVivencia] = useState(false);

  // Modal universal de Atribuir / Recomendar para Aluno
  const [itemParaAtribuir, setItemParaAtribuir] = useState<{
    tipo: "jogo" | "atividade" | "vivencia";
    item: any;
  } | null>(null);

  const [alunoDestId, setAlunoDestId] = useState<string>(alunos[0]?.id || "");
  const [sessoesSem, setSessoesSem] = useState(3);
  const [modoJogoAtribuir, setModoJogoAtribuir] = useState<"meta" | "tempo_livre">("meta");
  const [destinoVivencia, setDestinoVivencia] = useState<"casa" | "escola">("casa");
  const [notaEnvio, setNotaEnvio] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form Novo Jogo de Terceiro
  const [jogoForm, setJogoForm] = useState({
    titulo: "",
    provedor: "Wordwall",
    url_externa: "",
    categoria: "Atenção & Funções Executivas",
    duracao_minutos: 5,
    faixa_etaria: "6 a 12 anos",
    funcoes_cognitivas: "",
    descricao: "",
  });

  // Form Nova Atividade Escolar
  const [ativForm, setAtivForm] = useState({
    titulo: "",
    materia: "Português",
    faixa_etaria: "1º ao 5º ano",
    objetivo_pedagogico: "",
    adaptacoes_dua: "",
    url_material: "",
  });

  // Form Nova Vivência / Passeio
  const [vivForm, setVivForm] = useState({
    titulo: "",
    categoria: "Passeio Externo",
    publico_alvo: "Família ou Escola",
    duracao_estimada: "1h a 2h",
    local_sugerido: "",
    descricao: "",
    objetivos_habilidades: "",
    cuidados_sensoriais: "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  // Listas filtradas
  const jogosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return jogos.filter((j) => {
      const origem = j.origem_tipo || "nativo";
      if (filtroOrigemJogo !== "todos" && origem !== filtroOrigemJogo) return false;
      if (!q) return true;
      return (
        (j.titulo || "").toLowerCase().includes(q) ||
        (j.categoria || "").toLowerCase().includes(q) ||
        (j.provedor || "").toLowerCase().includes(q) ||
        (j.descricao || "").toLowerCase().includes(q)
      );
    });
  }, [jogos, busca, filtroOrigemJogo]);

  const atividadesFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return atividades.filter((a) => {
      if (filtroMateria !== "Todas" && a.materia !== filtroMateria) return false;
      if (!q) return true;
      return (
        (a.titulo || "").toLowerCase().includes(q) ||
        (a.materia || "").toLowerCase().includes(q) ||
        (a.objetivo_pedagogico || "").toLowerCase().includes(q) ||
        (a.adaptacoes_dua || "").toLowerCase().includes(q)
      );
    });
  }, [atividades, busca, filtroMateria]);

  const vivenciasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return vivencias.filter((v) => {
      if (filtroCatVivencia !== "Todas" && v.categoria !== filtroCatVivencia) return false;
      if (!q) return true;
      return (
        (v.titulo || "").toLowerCase().includes(q) ||
        (v.categoria || "").toLowerCase().includes(q) ||
        (v.descricao || "").toLowerCase().includes(q) ||
        (v.local_sugerido || "").toLowerCase().includes(q)
      );
    });
  }, [vivencias, busca, filtroCatVivencia]);

  // Handlers de criação no Supabase
  async function handleSalvarJogoTerceiro(e: React.FormEvent) {
    e.preventDefault();
    if (!jogoForm.titulo.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const maxCod = jogos.reduce((acc, j) => Math.max(acc, Number(j.codigo_catalogo || 0)), 100);
    const { error } = await supabase.from("biblioteca_jogos").insert({
      codigo_catalogo: maxCod + 1,
      titulo: jogoForm.titulo.trim(),
      categoria: jogoForm.categoria,
      duracao_minutos: Number(jogoForm.duracao_minutos),
      descricao: jogoForm.descricao.trim() || `Jogo externo integrado (${jogoForm.provedor}).`,
      funcoes_cognitivas: jogoForm.funcoes_cognitivas.trim() || "Estímulo cognitivo e engajamento lúdico",
      origem_tipo: "terceiro",
      provedor: jogoForm.provedor.trim() || "Externo",
      url_externa: jogoForm.url_externa.trim() || null,
      faixa_etaria: jogoForm.faixa_etaria.trim() || "6 a 14 anos",
      ativo: true,
    });

    setSalvando(false);
    if (error) {
      alert("Erro ao salvar jogo de terceiro: " + error.message);
    } else {
      setJogoForm({
        titulo: "",
        provedor: "Wordwall",
        url_externa: "",
        categoria: "Atenção & Funções Executivas",
        duracao_minutos: 5,
        faixa_etaria: "6 a 12 anos",
        funcoes_cognitivas: "",
        descricao: "",
      });
      setModalNovoJogo(false);
      notify("Jogo de terceiro adicionado à biblioteca!");
      router.refresh();
    }
  }

  async function handleSalvarAtividade(e: React.FormEvent) {
    e.preventDefault();
    if (!ativForm.titulo.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const { error } = await supabase.from("biblioteca_atividades").insert({
      titulo: ativForm.titulo.trim(),
      materia: ativForm.materia,
      faixa_etaria: ativForm.faixa_etaria.trim(),
      objetivo_pedagogico: ativForm.objetivo_pedagogico.trim() || null,
      adaptacoes_dua: ativForm.adaptacoes_dua.trim() || null,
      url_material: ativForm.url_material.trim() || null,
      origem_tipo: ativForm.url_material.trim() ? "terceiro" : "nativo",
      criado_por: usuarioAtualId || null,
    });

    setSalvando(false);
    if (error) {
      alert("Erro ao cadastrar atividade: " + error.message);
    } else {
      setAtivForm({
        titulo: "",
        materia: "Português",
        faixa_etaria: "1º ao 5º ano",
        objetivo_pedagogico: "",
        adaptacoes_dua: "",
        url_material: "",
      });
      setModalNovaAtiv(false);
      notify("Atividade escolar adicionada à biblioteca!");
      router.refresh();
    }
  }

  async function handleSalvarVivencia(e: React.FormEvent) {
    e.preventDefault();
    if (!vivForm.titulo.trim() || !vivForm.descricao.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const { error } = await supabase.from("biblioteca_vivencias").insert({
      titulo: vivForm.titulo.trim(),
      categoria: vivForm.categoria,
      publico_alvo: vivForm.publico_alvo.trim(),
      duracao_estimada: vivForm.duracao_estimada.trim(),
      local_sugerido: vivForm.local_sugerido.trim() || null,
      descricao: vivForm.descricao.trim(),
      objetivos_habilidades: vivForm.objetivos_habilidades.trim() || null,
      cuidados_sensoriais: vivForm.cuidados_sensoriais.trim() || null,
      criado_por: usuarioAtualId || null,
    });

    setSalvando(false);
    if (error) {
      alert("Erro ao salvar vivência/passeio: " + error.message);
    } else {
      setVivForm({
        titulo: "",
        categoria: "Passeio Externo",
        publico_alvo: "Família ou Escola",
        duracao_estimada: "1h a 2h",
        local_sugerido: "",
        descricao: "",
        objetivos_habilidades: "",
        cuidados_sensoriais: "",
      });
      setModalNovaVivencia(false);
      notify("Passeio / dinâmica salvo na biblioteca de Vivências!");
      router.refresh();
    }
  }

  // Atribuir ou recomendar item para um aluno real
  async function handleConfirmarAtribuicao(e: React.FormEvent) {
    e.preventDefault();
    if (!itemParaAtribuir || !alunoDestId) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const alunoObj = alunos.find((a) => a.id === alunoDestId);

    try {
      if (itemParaAtribuir.tipo === "jogo") {
        const j = itemParaAtribuir.item;
        const tema = (alunoObj?.forcas_hiperfocos && alunoObj.forcas_hiperfocos[0]) || "Personalizado";
        const { error } = await supabase.from("jogos_atribuidos").insert({
          aluno_id: alunoDestId,
          jogo_biblioteca_id: j.id,
          titulo_personalizado: `${j.titulo}${j.origem_tipo === "terceiro" ? ` (${j.provedor})` : ` — ${tema}`}`,
          mecanica_label: j.origem_tipo === "terceiro" ? `Externo • ${j.provedor}` : j.titulo,
          descricao_cognitiva: j.funcoes_cognitivas || j.descricao || "",
          sessoes_semanais_meta: Number(sessoesSem),
          sessoes_semanais_feitas: 0,
          duracao_minutos: Number(j.duracao_minutos || 5),
          participacao_percentual: 0,
          convite_proativo_ia: modoJogoAtribuir === "meta",
          modo_uso: modoJogoAtribuir,
          config_calibragem: {
            som: false,
            timer: false,
            tema,
            audio_tts: true,
            caa: Boolean(alunoObj?.usa_caa),
            url_externa: j.url_externa || null,
          },
        });
        if (error) throw error;

        await supabase.from("timeline_registros").insert({
          aluno_id: alunoDestId,
          ator_id: usuarioAtualId || null,
          ator_nome: "Dra. Helena Vasconcelos",
          ambiente: "profissional",
          tipo_evento: "jogo_atribuido",
          descricao: `Atribuiu o jogo "${j.titulo}" (${sessoesSem}x/semana) via Biblioteca.`,
        });
        notify(`Jogo atribuído para ${alunoObj?.nome}!`);
      } else if (itemParaAtribuir.tipo === "atividade") {
        const a = itemParaAtribuir.item;
        const { error } = await supabase.from("atividades_bncc").insert({
          aluno_id: alunoDestId,
          enviado_por: usuarioAtualId || null,
          materia: a.materia,
          escopo: "Biblioteca Vértice",
          titulo: a.titulo,
          objetivo_pedagogico: a.objetivo_pedagogico || "",
          notas_adaptacao_ia: [a.adaptacoes_dua, notaEnvio.trim()].filter(Boolean).join(" | "),
          url_original: a.url_material || null,
          status_auditoria: "adequada",
        });
        if (error) throw error;

        await supabase.from("timeline_registros").insert({
          aluno_id: alunoDestId,
          ator_id: usuarioAtualId || null,
          ator_nome: "Dra. Helena Vasconcelos",
          ambiente: "profissional",
          tipo_evento: "atividade_enviada",
          descricao: `Enviou atividade escolar de ${a.materia}: "${a.titulo}".`,
        });
        notify(`Atividade de ${a.materia} enviada para ${alunoObj?.nome}!`);
      } else if (itemParaAtribuir.tipo === "vivencia") {
        const v = itemParaAtribuir.item;
        const msg = `[Recomendação de ${v.categoria} para ${destinoVivencia === "casa" ? "Família" : "Escola"}] ${v.titulo}: ${v.descricao}${v.cuidados_sensoriais ? ` | Cuidados sensoriais: ${v.cuidados_sensoriais}` : ""}${notaEnvio.trim() ? ` | Nota clínica: ${notaEnvio.trim()}` : ""}`;

        const { error } = await supabase.from("registros_evolucao").insert({
          aluno_id: alunoDestId,
          autor_id: usuarioAtualId || null,
          autor_nome: "Dra. Helena Vasconcelos (Recomendação)",
          origem: "psicopedagoga",
          descricao: msg,
          sentimento: "positivo",
          nivel_risco: "verde",
        });
        if (error) throw error;

        await supabase.from("timeline_registros").insert({
          aluno_id: alunoDestId,
          ator_id: usuarioAtualId || null,
          ator_nome: "Dra. Helena Vasconcelos",
          ambiente: destinoVivencia === "casa" ? "familia" : "escola",
          tipo_evento: "vivencia_recomendada",
          descricao: `Indicou vivência/passeio "${v.titulo}" para ${destinoVivencia === "casa" ? "Família" : "Escola"}.`,
        });
        notify(`Vivência "${v.titulo}" recomendada para ${alunoObj?.nome}!`);
      }

      setItemParaAtribuir(null);
      setNotaEnvio("");
      router.refresh();
    } catch (err: any) {
      alert("Erro ao atribuir item: " + (err?.message || "tente novamente."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* CABEÇALHO + 3 ABAS PRINCIPAIS */}
      <section className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#1F3F7A]">
              Bibliotecas Terapêuticas &amp; Pedagógicas
            </h2>
            <p className="text-xs text-[#575755]">
              Organize jogos nativos e de terceiros, atividades escolares adaptadas (BNCC/DUA) e vivências fora de tela.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {aba === "jogos" && (
              <button
                type="button"
                onClick={() => setModalNovoJogo(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Adicionar Jogo de Terceiro
              </button>
            )}
            {aba === "atividades" && (
              <button
                type="button"
                onClick={() => setModalNovaAtiv(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3C5F6E] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Nova Atividade Escolar
              </button>
            )}
            {aba === "vivencias" && (
              <button
                type="button"
                onClick={() => setModalNovaVivencia(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#284C3D] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Novo Passeio / Dinâmica
              </button>
            )}
          </div>
        </div>

        {/* Barra de Abas + Busca */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#BFBFBF]/60 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAba("jogos")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                aba === "jogos"
                  ? "bg-[#1F3F7A] text-white shadow-xs"
                  : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
              Jogos ({jogos.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("atividades")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                aba === "atividades"
                  ? "bg-[#3C5F6E] text-white shadow-xs"
                  : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Atividades Escolares ({atividades.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("vivencias")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                aba === "vivencias"
                  ? "bg-[#284C3D] text-white shadow-xs"
                  : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
              }`}
            >
              <Compass className="h-4 w-4" />
              Vivências e Passeios ({vivencias.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#929292]" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, matéria, tema..."
              className="w-full rounded-full border border-[#BFBFBF] bg-[#F6F6F6] py-2 pl-9 pr-4 text-xs text-[#363636] outline-none focus:border-[#1F3F7A] focus:bg-white"
            />
          </div>
        </div>
      </section>

      {/* ====================================================================
          ABA 1 — JOGOS (NATIVOS + TERCEIROS)
         ==================================================================== */}
      {aba === "jogos" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "todos", label: `Todos (${jogos.length})` },
              {
                id: "nativo",
                label: `Nativos Vértice (${jogos.filter((j) => (j.origem_tipo || "nativo") === "nativo").length})`,
              },
              {
                id: "terceiro",
                label: `Jogos de Terceiros (${jogos.filter((j) => j.origem_tipo === "terceiro").length})`,
              },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroOrigemJogo(f.id as typeof filtroOrigemJogo)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filtroOrigemJogo === f.id
                    ? "bg-[#5A94D4] text-white"
                    : "border border-[#D1D3CB] bg-white text-[#575755] hover:bg-[#EAF2FB]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {jogosFiltrados.map((j) => {
              const isTerceiro = j.origem_tipo === "terceiro";
              return (
                <article
                  key={j.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5A94D4] hover:shadow-md"
                >
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          isTerceiro
                            ? "bg-[#A99BE8]/25 text-[#1F3F7A]"
                            : "bg-[#EAF2FB] text-[#1F3F7A]"
                        }`}
                      >
                        {isTerceiro ? <Globe className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                        {isTerceiro ? `Terceiro • ${j.provedor || "Externo"}` : "Nativo Vértice"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#575755]">
                        <Clock className="h-3.5 w-3.5" />
                        {j.duracao_minutos || 5} min
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#1F3F7A]">{j.titulo}</h3>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#50717B]">{j.categoria}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#575755]">
                      {j.descricao || j.funcoes_cognitivas}
                    </p>
                    {j.funcoes_cognitivas && (
                      <p className="mt-2 rounded-lg bg-[#F6F6F6] px-2.5 py-1.5 text-[11px] text-[#363636]">
                        <strong>Foco:</strong> {j.funcoes_cognitivas}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F3F3F3] pt-3">
                    {j.url_externa ? (
                      <a
                        href={j.url_externa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3F7A] hover:underline"
                      >
                        Abrir link
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#929292]">
                        {j.faixa_etaria || "Calibrável ZDP"}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setItemParaAtribuir({ tipo: "jogo", item: j })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                    >
                      <Send className="h-3 w-3" />
                      Atribuir p/ Aluno
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ====================================================================
          ABA 2 — ATIVIDADES ESCOLARES (PORTUGUÊS, MATEMÁTICA, HISTÓRIA, CIÊNCIAS, GEOGRAFIA, ARTES)
         ==================================================================== */}
      {aba === "atividades" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {MATERIAS.map((mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setFiltroMateria(mat)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  filtroMateria === mat
                    ? "bg-[#3C5F6E] text-white"
                    : "border border-[#D1D3CB] bg-white text-[#575755] hover:bg-[#EAF2FB]"
                }`}
              >
                {mat}
              </button>
            ))}
          </div>

          {atividadesFiltradas.length === 0 ? (
            <div className="rounded-2xl border border-[#D1D3CB] bg-white p-8 text-center text-sm text-[#575755]">
              Nenhuma atividade encontrada para este filtro. Clique em <strong>+ Nova Atividade Escolar</strong> para criar!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {atividadesFiltradas.map((a) => (
                <article
                  key={a.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3C5F6E] hover:shadow-md"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[11px] font-bold text-[#1F3F7A]">
                        {a.materia}
                      </span>
                      <span className="text-[11px] font-medium text-[#575755]">{a.faixa_etaria}</span>
                    </div>

                    <h3 className="text-sm font-bold text-[#1F3F7A]">{a.titulo}</h3>
                    {a.objetivo_pedagogico && (
                      <p className="mt-1.5 text-xs text-[#363636]">
                        <strong>Objetivo:</strong> {a.objetivo_pedagogico}
                      </p>
                    )}
                    {a.adaptacoes_dua && (
                      <p className="mt-2 rounded-xl bg-[#EAF2FB]/80 p-2.5 text-[11px] leading-relaxed text-[#1F3F7A]">
                        <strong>Adaptação DUA sugerida:</strong> {a.adaptacoes_dua}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#F3F3F3] pt-3">
                    {a.url_material ? (
                      <a
                        href={a.url_material}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#3C5F6E] hover:underline"
                      >
                        Ver material
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#929292]">Modelo BNCC / DUA</span>
                    )}

                    <button
                      type="button"
                      onClick={() => setItemParaAtribuir({ tipo: "atividade", item: a })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3C5F6E] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                    >
                      <Send className="h-3 w-3" />
                      Enviar p/ Aluno
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ====================================================================
          ABA 3 — VIVÊNCIAS, PASSEIOS E DINÂMICAS EM GRUPO
         ==================================================================== */}
      {aba === "vivencias" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIAS_VIVENCIA.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFiltroCatVivencia(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  filtroCatVivencia === cat
                    ? "bg-[#284C3D] text-white"
                    : "border border-[#D1D3CB] bg-white text-[#575755] hover:bg-[#E7F7F0]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {vivenciasFiltradas.map((v) => (
              <article
                key={v.id}
                className="flex flex-col justify-between rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#284C3D] hover:shadow-md"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#E7F7F0] px-2.5 py-0.5 text-[11px] font-bold text-[#284C3D]">
                      {v.categoria}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#575755]">
                      <Clock className="h-3 w-3" />
                      {v.duracao_estimada}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#152A21]">{v.titulo}</h3>
                  {v.local_sugerido && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#50717B]">
                      <MapPin className="h-3 w-3" />
                      {v.local_sugerido}
                    </p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-[#363636]">{v.descricao}</p>

                  {v.objetivos_habilidades && (
                    <p className="mt-2 text-[11px] text-[#284C3D]">
                      <strong>Habilidades trabalhadas:</strong> {v.objetivos_habilidades}
                    </p>
                  )}

                  {v.cuidados_sensoriais && (
                    <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-[#F8F3E4] p-2.5 text-[11px] text-[#6E5100]">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#916B00]" />
                      <span>
                        <strong>Cuidados &amp; Antecipação:</strong> {v.cuidados_sensoriais}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#F3F3F3] pt-3">
                  <span className="text-[11px] font-medium text-[#575755]">{v.publico_alvo}</span>
                  <button
                    type="button"
                    onClick={() => setItemParaAtribuir({ tipo: "vivencia", item: v })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#284C3D] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                  >
                    <Send className="h-3 w-3" />
                    Indicar p/ Aluno
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================= MODAL 1: ADICIONAR JOGO DE TERCEIRO ================= */}
      {modalNovoJogo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1F3F7A]">Adicionar Jogo de Terceiro</h3>
                <p className="text-xs text-[#575755]">
                  Cadastre jogos do Wordwall, Genially, Matific, Educaplay ou qualquer plataforma externa.
                </p>
              </div>
              <button type="button" onClick={() => setModalNovoJogo(false)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>
            <form onSubmit={handleSalvarJogoTerceiro} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Nome do Jogo *</label>
                <input
                  required
                  value={jogoForm.titulo}
                  onChange={(e) => setJogoForm({ ...jogoForm, titulo: e.target.value })}
                  placeholder="Ex.: Roleta das Sílabas ou Labirinto da Tabuada"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Plataforma / Provedor</label>
                  <select
                    value={jogoForm.provedor}
                    onChange={(e) => setJogoForm({ ...jogoForm, provedor: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  >
                    <option>Wordwall</option>
                    <option>Genially</option>
                    <option>Matific</option>
                    <option>Educaplay</option>
                    <option>Kahoot</option>
                    <option>Escola Games</option>
                    <option>Outro Site / App</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Duração média (min)</label>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={jogoForm.duracao_minutos}
                    onChange={(e) => setJogoForm({ ...jogoForm, duracao_minutos: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Link do Jogo (URL) *</label>
                <input
                  type="url"
                  required
                  value={jogoForm.url_externa}
                  onChange={(e) => setJogoForm({ ...jogoForm, url_externa: e.target.value })}
                  placeholder="https://wordwall.net/resource/..."
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Categoria</label>
                  <input
                    value={jogoForm.categoria}
                    onChange={(e) => setJogoForm({ ...jogoForm, categoria: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Faixa etária</label>
                  <input
                    value={jogoForm.faixa_etaria}
                    onChange={(e) => setJogoForm({ ...jogoForm, faixa_etaria: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Funções cognitivas / Habilidades</label>
                <input
                  value={jogoForm.funcoes_cognitivas}
                  onChange={(e) => setJogoForm({ ...jogoForm, funcoes_cognitivas: e.target.value })}
                  placeholder="Ex.: Memória de trabalho, controle inibitório, fonologia"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Descrição / Dica de uso</label>
                <textarea
                  rows={2}
                  value={jogoForm.descricao}
                  onChange={(e) => setJogoForm({ ...jogoForm, descricao: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalNovoJogo(false)} className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando} className="rounded-xl bg-[#1F3F7A] px-5 py-2 text-sm font-bold text-white">
                  {salvando ? "Salvando..." : "Salvar Jogo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: NOVA ATIVIDADE ESCOLAR ================= */}
      {modalNovaAtiv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <h3 className="text-base font-bold text-[#1F3F7A]">Nova Atividade Escolar (BNCC / DUA)</h3>
              <button type="button" onClick={() => setModalNovaAtiv(false)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>
            <form onSubmit={handleSalvarAtividade} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Título da Atividade *</label>
                <input
                  required
                  value={ativForm.titulo}
                  onChange={(e) => setAtivForm({ ...ativForm, titulo: e.target.value })}
                  placeholder="Ex.: Interpretação Visual de Fábulas"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Matéria</label>
                  <select
                    value={ativForm.materia}
                    onChange={(e) => setAtivForm({ ...ativForm, materia: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  >
                    {MATERIAS.filter((m) => m !== "Todas").map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Série / Faixa</label>
                  <input
                    value={ativForm.faixa_etaria}
                    onChange={(e) => setAtivForm({ ...ativForm, faixa_etaria: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Objetivo pedagógico</label>
                <textarea
                  rows={2}
                  value={ativForm.objetivo_pedagogico}
                  onChange={(e) => setAtivForm({ ...ativForm, objetivo_pedagogico: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Adaptações DUA sugeridas</label>
                <textarea
                  rows={2}
                  value={ativForm.adaptacoes_dua}
                  onChange={(e) => setAtivForm({ ...ativForm, adaptacoes_dua: e.target.value })}
                  placeholder="Ex.: Quebrar em micro-blocos, áudio TTS, apoio de figuras..."
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Link de PDF / Material (opcional)</label>
                <input
                  type="url"
                  value={ativForm.url_material}
                  onChange={(e) => setAtivForm({ ...ativForm, url_material: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalNovaAtiv(false)} className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando} className="rounded-xl bg-[#3C5F6E] px-5 py-2 text-sm font-bold text-white">
                  {salvando ? "Salvando..." : "Salvar Atividade"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: NOVO PASSEIO / DINÂMICA ================= */}
      {modalNovaVivencia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <h3 className="text-base font-bold text-[#152A21]">Novo Passeio ou Dinâmica em Grupo</h3>
              <button type="button" onClick={() => setModalNovaVivencia(false)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>
            <form onSubmit={handleSalvarVivencia} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Título *</label>
                <input
                  required
                  value={vivForm.titulo}
                  onChange={(e) => setVivForm({ ...vivForm, titulo: e.target.value })}
                  placeholder="Ex.: Piquenique Cooperativo no Parque"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Categoria</label>
                  <select
                    value={vivForm.categoria}
                    onChange={(e) => setVivForm({ ...vivForm, categoria: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  >
                    {CATEGORIAS_VIVENCIA.filter((c) => c !== "Todas").map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Duração estimada</label>
                  <input
                    value={vivForm.duracao_estimada}
                    onChange={(e) => setVivForm({ ...vivForm, duracao_estimada: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Local sugerido</label>
                <input
                  value={vivForm.local_sugerido}
                  onChange={(e) => setVivForm({ ...vivForm, local_sugerido: e.target.value })}
                  placeholder="Ex.: Parque da Cidade, Zoológico, Praça do Bairro"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Como funciona *</label>
                <textarea
                  required
                  rows={2}
                  value={vivForm.descricao}
                  onChange={(e) => setVivForm({ ...vivForm, descricao: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Habilidades trabalhadas</label>
                <input
                  value={vivForm.objetivos_habilidades}
                  onChange={(e) => setVivForm({ ...vivForm, objetivos_habilidades: e.target.value })}
                  placeholder="Ex.: Turnos, autonomia, interação social"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Cuidados sensoriais &amp; antecipação</label>
                <textarea
                  rows={2}
                  value={vivForm.cuidados_sensoriais}
                  onChange={(e) => setVivForm({ ...vivForm, cuidados_sensoriais: e.target.value })}
                  placeholder="Ex.: Mostrar fotos antes, evitar horário de pico, levar abafador..."
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalNovaVivencia(false)} className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando} className="rounded-xl bg-[#284C3D] px-5 py-2 text-sm font-bold text-white">
                  {salvando ? "Salvando..." : "Salvar Vivência"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: ATRIBUIR / INDICAR PARA ALUNO ================= */}
      {itemParaAtribuir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#50717B]">
                  {itemParaAtribuir.tipo === "jogo"
                    ? "Atribuir Jogo"
                    : itemParaAtribuir.tipo === "atividade"
                    ? "Enviar Atividade Escolar"
                    : "Indicar Vivência / Passeio"}
                </p>
                <h3 className="text-sm font-bold text-[#1F3F7A]">{itemParaAtribuir.item.titulo}</h3>
              </div>
              <button type="button" onClick={() => setItemParaAtribuir(null)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>

            <form onSubmit={handleConfirmarAtribuicao} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Escolha a criança / adolescente</label>
                <select
                  value={alunoDestId}
                  onChange={(e) => setAlunoDestId(e.target.value)}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                >
                  {alunos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome} ({a.condicao_hipotese})
                    </option>
                  ))}
                </select>
              </div>

              {itemParaAtribuir.tipo === "jogo" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-bold text-[#363636]">Como liberar no App do Aluno?</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setModoJogoAtribuir("meta")}
                        className={`rounded-xl py-2 font-bold ${
                          modoJogoAtribuir === "meta"
                            ? "bg-[#1F3F7A] text-white"
                            : "bg-[#F3F3F3] text-[#575755]"
                        }`}
                      >
                        Missão Semanal (Meta)
                      </button>
                      <button
                        type="button"
                        onClick={() => setModoJogoAtribuir("tempo_livre")}
                        className={`rounded-xl py-2 font-bold ${
                          modoJogoAtribuir === "tempo_livre"
                            ? "bg-[#5A94D4] text-white"
                            : "bg-[#F3F3F3] text-[#575755]"
                        }`}
                      >
                        Tempo Livre (Passar Tempo)
                      </button>
                    </div>
                  </div>
                  {modoJogoAtribuir === "meta" && (
                    <div>
                      <label className="mb-1 block font-bold text-[#363636]">Meta semanal (sessões)</label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={sessoesSem}
                        onChange={(e) => setSessoesSem(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                </div>
              )}

              {itemParaAtribuir.tipo === "vivencia" && (
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Indicar principalmente para:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDestinoVivencia("casa")}
                      className={`rounded-xl py-2 font-bold ${
                        destinoVivencia === "casa" ? "bg-[#284C3D] text-white" : "bg-[#F3F3F3] text-[#575755]"
                      }`}
                    >
                      Família (Fim de semana)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDestinoVivencia("escola")}
                      className={`rounded-xl py-2 font-bold ${
                        destinoVivencia === "escola" ? "bg-[#284C3D] text-white" : "bg-[#F3F3F3] text-[#575755]"
                      }`}
                    >
                      Escola (Turma / AEE)
                    </button>
                  </div>
                </div>
              )}

              {itemParaAtribuir.tipo !== "jogo" && (
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Nota personalizada (opcional)</label>
                  <textarea
                    rows={2}
                    value={notaEnvio}
                    onChange={(e) => setNotaEnvio(e.target.value)}
                    placeholder="Algum combinado específico para este aluno?"
                    className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setItemParaAtribuir(null)} className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando} className="rounded-xl bg-[#1F3F7A] px-5 py-2 text-sm font-bold text-white">
                  {salvando ? "Enviando..." : "Confirmar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
