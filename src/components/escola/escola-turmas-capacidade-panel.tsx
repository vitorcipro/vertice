"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  SlidersHorizontal,
  Sparkles,
  Users,
  CheckCircle2,
  Save,
  Layers,
  AlertCircle,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import {
  SERIES_ESCOLARES_PADRAO,
  TURNOS_ESCOLARES,
  inferirEtapaPorSerie,
} from "@/lib/escola-series";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaTurmasCapacidadePanelProps {
  escolaId: string;
  alunos: any[];
  turmasIniciais: any[];
  podeGerir: boolean;
}

export function EscolaTurmasCapacidadePanel({
  escolaId,
  alunos,
  turmasIniciais,
  podeGerir,
}: EscolaTurmasCapacidadePanelProps) {
  const router = useRouter();
  const [turmas, setTurmas] = useState<any[]>(turmasIniciais || []);
  const [alunosLocais, setAlunosLocais] = useState<any[]>(alunos || []);

  // Limite global configurável (padrão 32 estudantes por turma)
  const [limitePadrao, setLimitePadrao] = useState<number>(32);
  const [aplicarExistentes, setAplicarExistentes] = useState<boolean>(true);
  const [salvandoLimite, setSalvandoLimite] = useState(false);

  // Alocação automática de um estudante existente
  const alunosSemTurma = useMemo(
    () => alunosLocais.filter((a) => !a.turma_id),
    [alunosLocais]
  );
  const [alunoSelId, setAlunoSelId] = useState<string>(
    alunosSemTurma[0]?.id || alunos[0]?.id || ""
  );
  const [serieSel, setSerieSel] = useState<string>("4º Ano");
  const [turnoSel, setTurnoSel] = useState<string>("Manhã");
  const [alocando, setAlocando] = useState(false);

  // Capacidade individual em edição
  const [editCapTurma, setEditCapTurma] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setTurmas(turmasIniciais || []);
  }, [turmasIniciais]);

  useEffect(() => {
    setAlunosLocais(alunos || []);
  }, [alunos]);

  // Busca o limite salvo na tabela escola_config_turmas
  useEffect(() => {
    if (!escolaId) return;
    let ativo = true;
    const supabase = createVerticeBrowserClient();
    supabase
      .from("escola_config_turmas")
      .select("limite_alunos_por_turma")
      .eq("escola_id", escolaId)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo && data?.limite_alunos_por_turma) {
          setLimitePadrao(Number(data.limite_alunos_por_turma));
        }
      });
    return () => {
      ativo = false;
    };
  }, [escolaId]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  }

  // Contagem de estudantes ativos por turma
  const contagemPorTurma = useMemo(() => {
    const map = new Map<string, number>();
    for (const al of alunosLocais) {
      if (al.turma_id) {
        map.set(String(al.turma_id), (map.get(String(al.turma_id)) || 0) + 1);
      }
    }
    return map;
  }, [alunosLocais]);

  async function handleSalvarLimite(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerir) return;
    const lim = Math.max(1, Math.min(120, Number(limitePadrao || 32)));
    setSalvandoLimite(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.rpc("vertice_salvar_limite_turma_escola", {
        p_escola_id: escolaId,
        p_limite: lim,
        p_aplicar_existentes: aplicarExistentes,
      });

      if (error) {
        alert("Erro ao salvar limite de turmas: " + error.message);
        return;
      }

      setLimitePadrao(lim);
      if (aplicarExistentes) {
        setTurmas((prev) => prev.map((t) => ({ ...t, capacidade_maxima: lim })));
      }
      notify(
        `Limite atualizado para ${lim} estudantes por turma! Quando uma sala bater ${lim}/${lim}, a próxima letra (B, C, D, E...) será criada automaticamente.`
      );
      router.refresh();
    } finally {
      setSalvandoLimite(false);
    }
  }

  async function handleAlocarAutomatico(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerir || !alunoSelId || !serieSel) return;
    setAlocando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const etapa = inferirEtapaPorSerie(serieSel);
      const { data, error } = await supabase.rpc("vertice_alocar_aluno_automatico", {
        p_aluno_id: alunoSelId,
        p_escola_id: escolaId,
        p_serie: serieSel,
        p_etapa: etapa,
        p_turno: turnoSel,
      });

      if (error) {
        alert("Erro na alocação automática: " + error.message);
        return;
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (!row?.turma_id) {
        alert("Não foi possível determinar a turma automática.");
        return;
      }

      // Atualiza estado local
      const alunoObj = alunosLocais.find((a) => a.id === alunoSelId);
      const nomeAl = formatarNomeProprioPtBr(alunoObj?.nome || "Estudante");

      setAlunosLocais((prev) =>
        prev.map((a) =>
          a.id === alunoSelId
            ? {
                ...a,
                turma_id: row.turma_id,
                ano_escolar: `${row.turma_nome} (${row.turno})`,
              }
            : a
        )
      );

      // Se uma nova turma (A, B, C, D, E...) foi criada agora, adiciona na lista local
      if (row.criada_agora) {
        setTurmas((prev) => {
          if (prev.some((t) => t.id === row.turma_id)) return prev;
          return [
            ...prev,
            {
              id: row.turma_id,
              escola_id: escolaId,
              nome: row.turma_nome,
              serie_base: serieSel,
              letra_turma: row.letra_turma,
              turno: row.turno,
              capacidade_maxima: row.capacidade_maxima,
              ativa: true,
            },
          ];
        });
      }

      notify(
        row.criada_agora
          ? `Nova turma "${row.turma_nome} (${row.turno})" criada automaticamente! ${nomeAl} alocado(a) (${row.ocupacao_nova}/${row.capacidade_maxima}).`
          : `${nomeAl} alocado(a) automaticamente em "${row.turma_nome} (${row.turno})" (${row.ocupacao_nova}/${row.capacidade_maxima}).`
      );
      router.refresh();
    } finally {
      setAlocando(false);
    }
  }

  async function salvarCapacidadeIndividual(turmaId: string) {
    const novoValor = Math.max(1, Math.min(120, Number(editCapTurma[turmaId] || limitePadrao)));
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("escola_turmas")
      .update({ capacidade_maxima: novoValor })
      .eq("id", turmaId);
    if (error) {
      alert("Erro ao atualizar capacidade da turma: " + error.message);
      return;
    }
    setTurmas((prev) =>
      prev.map((t) => (t.id === turmaId ? { ...t, capacidade_maxima: novoValor } : t))
    );
    notify(`Capacidade da turma ajustada para ${novoValor} estudantes.`);
    router.refresh();
  }

  return (
    <div className="space-y-4 text-xs">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-800 shadow-2xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* BLOCO 1: CONFIGURAÇÃO DE CAPACIDADE + ALOCAÇÃO AUTOMÁTICA */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card A: Regra de Capacidade por Turma */}
        <form
          onSubmit={handleSalvarLimite}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <SlidersHorizontal className="h-4 w-4 text-[#2D6A4F]" />
                Capacidade Máxima por Turma (Abertura Automática A → B → C → D → E)
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Quando uma turma atingir o limite abaixo, a próxima matrícula da mesma série/turno cria automaticamente a Turma B, C, D, E...
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/45 p-3.5">
            <div>
              <label className="mb-1 block text-[10.5px] font-bold text-slate-700">
                Limite de estudantes por turma
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
                <Users className="h-4 w-4 text-[#2D6A4F]" />
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={limitePadrao}
                  onChange={(e) => setLimitePadrao(Math.max(1, Number(e.target.value || 32)))}
                  className="w-16 text-sm font-extrabold text-[#1B3A36] outline-none"
                />
                <span className="text-[11px] font-bold text-slate-500">alunos</span>
              </div>
            </div>

            <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <input
                type="checkbox"
                checked={aplicarExistentes}
                onChange={(e) => setAplicarExistentes(e.target.checked)}
                className="h-4 w-4 accent-[#1B3A36]"
              />
              <span className="text-[11px] font-bold text-slate-700">
                Aplicar às turmas ativas
              </span>
            </label>

            <button
              type="submit"
              disabled={salvandoLimite || !podeGerir}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5 text-emerald-300" />
              {salvandoLimite ? "Salvando..." : "Salvar Limite"}
            </button>
          </div>
        </form>

        {/* Card B: Alocação Automática de Estudante Existente */}
        <form
          onSubmit={handleAlocarAutomatico}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <Sparkles className="h-4 w-4 text-[#E9A80B]" />
                Alocação Automática de Estudante em Turma
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Escolha o estudante, a série e o turno. O sistema encaixa na primeira turma com vaga ou abre a próxima letra automaticamente.
              </p>
            </div>
            {alunosSemTurma.length > 0 && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                {alunosSemTurma.length} sem turma
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              required
              value={alunoSelId}
              onChange={(e) => setAlunoSelId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold text-[#1B3A36]"
            >
              <option value="">Selecionar estudante...</option>
              {alunosLocais.map((al) => (
                <option key={al.id} value={al.id}>
                  {formatarNomeProprioPtBr(al.nome)}
                  {!al.turma_id ? " (Sem turma)" : ` — ${al.ano_escolar || "Alocado"}`}
                </option>
              ))}
            </select>

            <select
              value={serieSel}
              onChange={(e) => setSerieSel(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold text-[#1B3A36]"
            >
              {SERIES_ESCOLARES_PADRAO.map((s) => (
                <option key={s.serie} value={s.serie}>
                  {s.serie} ({s.etapa})
                </option>
              ))}
            </select>

            <select
              value={turnoSel}
              onChange={(e) => setTurnoSel(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold text-[#1B3A36]"
            >
              {TURNOS_ESCOLARES.map((tr) => (
                <option key={tr} value={tr}>
                  Turno: {tr}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={alocando || !alunoSelId || !podeGerir}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
            {alocando
              ? "Alocando na turma disponível..."
              : `Alocar Automaticamente (limite ${limitePadrao}/turma)`}
          </button>
        </form>
      </div>

      {/* BLOCO 2: MAPA DE OCUPAÇÃO DAS TURMAS EM TEMPO REAL */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
            <Layers className="h-4 w-4 text-[#2D6A4F]" />
            Ocupação das Turmas Ativas ({turmas.length})
          </h3>
          <span className="text-[11px] text-slate-500">
            Padrão atual da escola: <strong>{limitePadrao} estudantes / turma</strong>
          </span>
        </div>

        {turmas.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-slate-500">
            Nenhuma turma aberta ainda. Ao matricular ou alocar o primeiro estudante, a Turma A será criada automaticamente.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {turmas.map((t) => {
              const ocup = contagemPorTurma.get(String(t.id)) || 0;
              const cap = Number(t.capacidade_maxima || limitePadrao || 32);
              const pct = Math.min(100, Math.round((ocup / Math.max(1, cap)) * 100));
              const lotada = ocup >= cap;
              const capEdit = editCapTurma[t.id] ?? cap;

              return (
                <div
                  key={t.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    lotada
                      ? "border-amber-300 bg-amber-50/45"
                      : "border-slate-200 bg-slate-50/55"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#1B3A36]">{t.nome}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {t.etapa_ensino || "Ensino Regular"} • Turno: {t.turno || "Manhã"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        lotada
                          ? "bg-amber-200 text-amber-950"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {lotada ? "Lotada" : `${cap - ocup} vaga(s)`}
                    </span>
                  </div>

                  {/* Barra de lotação */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] font-bold">
                      <span className="text-slate-600">
                        {ocup} / {cap} estudantes
                      </span>
                      <span className={lotada ? "text-amber-800" : "text-emerald-700"}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          lotada ? "bg-amber-500" : "bg-[#2D6A4F]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {lotada && (
                      <p className="flex items-center gap-1 text-[10px] font-bold text-amber-900">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        Próxima matrícula abrirá automaticamente a próxima letra!
                      </p>
                    )}
                  </div>

                  {/* Ajuste individual de capacidade da sala */}
                  {podeGerir && (
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2">
                      <span className="text-[10px] font-bold text-slate-500">Limite sala:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={capEdit}
                          onChange={(e) =>
                            setEditCapTurma((prev) => ({
                              ...prev,
                              [t.id]: Math.max(1, Number(e.target.value || cap)),
                            }))
                          }
                          className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-[11px] font-extrabold text-[#1B3A36]"
                        />
                        {capEdit !== cap && (
                          <button
                            type="button"
                            onClick={() => salvarCapacidadeIndividual(t.id)}
                            className="cursor-pointer rounded-lg bg-[#1B3A36] px-2 py-1 text-[10px] font-extrabold text-white"
                          >
                            OK
                          </button>
                        )}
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
  );
}
