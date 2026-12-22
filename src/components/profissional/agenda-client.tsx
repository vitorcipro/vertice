"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Trash2,
  UserRound,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AgendaProps {
  compromissos: any[];
  alunos: any[];
  usuarioAtualId: string;
}

function jaPassou(c: any): boolean {
  const ref = c.fim_em || c.inicio_em;
  if (!ref) return false;
  return new Date(ref).getTime() < Date.now();
}

function toYmdLocal(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const DIAS_SEM = ["D", "S", "T", "Q", "Q", "S", "S"];

export function AgendaClient({
  compromissos,
  alunos,
  usuarioAtualId,
}: AgendaProps) {
  const router = useRouter();
  const hoje = new Date();
  const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(
    hoje.getDate()
  ).padStart(2, "0")}`;

  const [filtroStatus, setFiltroStatus] = useState<"proximos" | "realizados" | "todos">("proximos");
  const [mesVis, setMesVis] = useState<{ ano: number; mes: number }>({
    ano: hoje.getFullYear(),
    mes: hoje.getMonth(),
  });
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    titulo: "",
    subtitulo: "",
    aluno_id: "",
    data: hojeIso,
    hora_inicio: "14:00",
    hora_fim: "15:00",
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setModalAberto(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const alunosMap = useMemo(() => new Map(alunos.map((a) => [a.id, a])), [alunos]);

  // Mapa de dias -> quantidade de compromissos (para bolinhas no mini-calendário)
  const eventosPorDia = useMemo(() => {
    const map = new Map<string, { ativos: number; realizados: number }>();
    for (const c of compromissos) {
      if (c.status === "cancelado") continue;
      const ymd = toYmdLocal(c.inicio_em);
      if (!ymd) continue;
      const prev = map.get(ymd) || { ativos: 0, realizados: 0 };
      if (c.status === "realizado" || jaPassou(c)) prev.realizados += 1;
      else prev.ativos += 1;
      map.set(ymd, prev);
    }
    return map;
  }, [compromissos]);

  const { proximos, realizados } = useMemo(() => {
    const prox: any[] = [];
    const real: any[] = [];
    for (const c of compromissos) {
      if (c.status === "cancelado") continue;
      if (c.status === "realizado" || jaPassou(c)) {
        real.push(c);
      } else {
        prox.push(c);
      }
    }
    real.sort((a, b) => new Date(b.inicio_em).getTime() - new Date(a.inicio_em).getTime());
    return { proximos: prox, realizados: real };
  }, [compromissos]);

  const listaExibida = useMemo(() => {
    if (diaSelecionado) {
      return compromissos
        .filter((c) => c.status !== "cancelado" && toYmdLocal(c.inicio_em) === diaSelecionado)
        .sort((a, b) => new Date(a.inicio_em).getTime() - new Date(b.inicio_em).getTime());
    }
    if (filtroStatus === "proximos") return proximos;
    if (filtroStatus === "realizados") return realizados;
    return compromissos.filter((c) => c.status !== "cancelado");
  }, [diaSelecionado, filtroStatus, proximos, realizados, compromissos]);

  // Grade do mini-calendário do mês visível
  const celulasCalendario = useMemo(() => {
    const primeiroDia = new Date(mesVis.ano, mesVis.mes, 1);
    const diaSemanaInicio = primeiroDia.getDay();
    const totalDias = new Date(mesVis.ano, mesVis.mes + 1, 0).getDate();

    const cells: Array<{ ymd: string | null; dia: number | null }> = [];
    for (let i = 0; i < diaSemanaInicio; i++) {
      cells.push({ ymd: null, dia: null });
    }
    for (let d = 1; d <= totalDias; d++) {
      const ymd = `${mesVis.ano}-${String(mesVis.mes + 1).padStart(2, "0")}-${String(d).padStart(
        2,
        "0"
      )}`;
      cells.push({ ymd, dia: d });
    }
    return cells;
  }, [mesVis]);

  function mudarMes(delta: number) {
    setMesVis((prev) => {
      const dt = new Date(prev.ano, prev.mes + delta, 1);
      return { ano: dt.getFullYear(), mes: dt.getMonth() };
    });
  }

  function abrirModalNovo(dataPre?: string) {
    setForm((prev) => ({
      ...prev,
      titulo: "",
      subtitulo: "",
      aluno_id: "",
      data: (dataPre && dataPre >= hojeIso ? dataPre : diaSelecionado && diaSelecionado >= hojeIso ? diaSelecionado : hojeIso),
    }));
    setModalAberto(true);
  }

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault();
    if (!form.titulo.trim() || !form.data) return;
    if (form.data < hojeIso) {
      alert("Escolha a data de hoje ou uma data futura para agendar o compromisso.");
      return;
    }
    if (form.hora_inicio && form.hora_fim && form.hora_fim <= form.hora_inicio) {
      alert("O horario de termino deve ser posterior ao horario de inicio.");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const inicio = new Date(`${form.data}T${form.hora_inicio || "14:00"}:00`).toISOString();
      const fim = new Date(`${form.data}T${form.hora_fim || "15:00"}:00`).toISOString();

      const { error } = await supabase.from("agenda_compromissos").insert({
        profissional_id: usuarioAtualId || null,
        aluno_id: form.aluno_id || null,
        titulo: form.titulo.trim(),
        subtitulo: form.subtitulo.trim() || null,
        inicio_em: inicio,
        fim_em: fim,
        status: "agendado",
      });

      if (error) {
        alert("Erro ao agendar compromisso: " + error.message);
      } else {
        setModalAberto(false);
        notify("Compromisso adicionado à agenda!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarStatus(id: string, status: "realizado" | "cancelado") {
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("agenda_compromissos")
      .update({ status })
      .eq("id", id);
    if (!error) {
      notify(status === "realizado" ? "Compromisso marcado como realizado!" : "Compromisso cancelado.");
      router.refresh();
    }
  }

  async function excluirCompromisso(id: string) {
    if (!confirm("Remover este compromisso da agenda?")) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase.from("agenda_compromissos").delete().eq("id", id);
    if (!error) {
      notify("Compromisso removido.");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 p-4 sm:p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1F3F7A]">Agenda de Compromissos</h1>
          <p className="text-xs text-slate-500">
            Atendimentos, devolutivas com famílias, reuniões escolares e encontros da equipe multidisciplinar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => abrirModalNovo()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1F3F7A] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
        >
          <Plus className="h-4 w-4 text-[#E9A80B]" />
          Novo Compromisso
        </button>
      </div>

      {/* Layout em 2 colunas: Mini-Calendário compacto à esquerda + Lista limpa de Compromissos à direita */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* MINI-CALENDÁRIO COMPACTO */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => mudarMes(-1)}
                className="cursor-pointer rounded-lg p-1.5 text-[#1F3F7A] hover:bg-[#EAF2FB]"
                title="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-extrabold text-[#1F3F7A]">
                {MESES_PT[mesVis.mes]} {mesVis.ano}
              </span>
              <button
                type="button"
                onClick={() => mudarMes(1)}
                className="cursor-pointer rounded-lg p-1.5 text-[#1F3F7A] hover:bg-[#EAF2FB]"
                title="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-extrabold uppercase text-slate-400">
              {DIAS_SEM.map((d, i) => (
                <div key={i} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {celulasCalendario.map((cell, idx) => {
                if (!cell.ymd || !cell.dia) {
                  return <div key={idx} className="h-9" />;
                }
                const info = eventosPorDia.get(cell.ymd);
                const isHoje = cell.ymd === hojeIso;
                const isSel = cell.ymd === diaSelecionado;
                const temAtivo = Boolean(info && info.ativos > 0);
                const temReal = Boolean(info && info.realizados > 0);

                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    onClick={() => setDiaSelecionado((prev) => (prev === cell.ymd ? null : cell.ymd))}
                    className={`relative flex h-9 cursor-pointer flex-col items-center justify-center rounded-xl font-bold transition ${
                      isSel
                        ? "bg-[#1F3F7A] text-white shadow-xs"
                        : isHoje
                        ? "border border-[#5A94D4] bg-[#EAF2FB] text-[#1F3F7A]"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>{cell.dia}</span>
                    {(temAtivo || temReal) && (
                      <span className="mt-0.5 flex items-center gap-0.5">
                        {temAtivo && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSel ? "bg-[#E9A80B]" : "bg-[#1F3F7A]"
                            }`}
                          />
                        )}
                        {temReal && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSel ? "bg-emerald-300" : "bg-emerald-500"
                            }`}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legenda + Atalhos do Mini-Calendário */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-3 text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#1F3F7A]" /> Agendado
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Realizado
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMesVis({ ano: hoje.getFullYear(), mes: hoje.getMonth() });
                    setDiaSelecionado(hojeIso);
                  }}
                  className="cursor-pointer font-bold text-[#5A94D4] hover:text-[#1F3F7A]"
                >
                  Hoje
                </button>
                {diaSelecionado && (
                  <button
                    type="button"
                    onClick={() => setDiaSelecionado(null)}
                    className="cursor-pointer font-bold text-rose-600 hover:underline"
                  >
                    Ver todos
                  </button>
                )}
              </div>
            </div>

            {diaSelecionado && (
              <button
                type="button"
                onClick={() => abrirModalNovo(diaSelecionado)}
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#EAF2FB] py-2 text-xs font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Agendar em {new Date(diaSelecionado + "T12:00:00").toLocaleDateString("pt-BR")}
              </button>
            )}
          </div>
        </aside>

        {/* LISTA LIMPA DE COMPROMISSOS */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {diaSelecionado ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-[#1F3F7A] px-3 py-1 font-extrabold text-white">
                  Compromissos de {new Date(diaSelecionado + "T12:00:00").toLocaleDateString("pt-BR")} ({listaExibida.length})
                </span>
                <button
                  type="button"
                  onClick={() => setDiaSelecionado(null)}
                  className="cursor-pointer font-bold text-slate-500 hover:text-[#1F3F7A]"
                >
                  Limpar filtro de data ×
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "proximos", label: `Próximos (${proximos.length})` },
                  { id: "realizados", label: `Realizados / Anteriores (${realizados.length})` },
                  { id: "todos", label: `Todos (${proximos.length + realizados.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltroStatus(tab.id as any)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      filtroStatus === tab.id
                        ? "bg-[#1F3F7A] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {listaExibida.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              <Calendar className="mx-auto mb-2 h-7 w-7 text-slate-300" />
              <p className="font-bold text-slate-600">Nenhum compromisso neste filtro.</p>
              <p className="mt-1">Clique em &quot;Novo Compromisso&quot; ou selecione outra data no calendário.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {listaExibida.map((c) => {
                const dt = new Date(c.inicio_em);
                const fim = c.fim_em ? new Date(c.fim_em) : null;
                const aluno = c.aluno_id ? alunosMap.get(c.aluno_id) : null;
                const concluido = c.status === "realizado" || jaPassou(c);

                return (
                  <div
                    key={c.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-2xs ${
                      concluido ? "border-slate-200 opacity-85" : "border-[#5A94D4]/35"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-center ${
                          concluido ? "bg-slate-100 text-slate-500" : "bg-[#EAF2FB] text-[#1F3F7A]"
                        }`}
                      >
                        <span className="text-sm font-extrabold leading-none">
                          {dt.toLocaleDateString("pt-BR", { day: "2-digit", timeZone: "America/Sao_Paulo" })}
                        </span>
                        <span className="mt-0.5 text-[9px] font-bold uppercase">
                          {dt.toLocaleDateString("pt-BR", { month: "short", timeZone: "America/Sao_Paulo" }).replace(".", "")}
                        </span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-[#1F3F7A]">{c.titulo}</h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              concluido
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {c.status === "realizado" ? "Realizado" : concluido ? "Encerrado" : "Agendado"}
                          </span>
                        </div>
                        {c.subtitulo && <p className="mt-0.5 text-xs text-slate-600">{c.subtitulo}</p>}
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Clock className="h-3.5 w-3.5 text-[#5A94D4]" />
                            {dt.toLocaleTimeString("pt-BR", {
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "America/Sao_Paulo",
                            })}
                            {fim
                              ? ` – ${fim.toLocaleTimeString("pt-BR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  timeZone: "America/Sao_Paulo",
                                })}`
                              : ""}
                          </span>
                          {aluno && (
                            <Link
                              href={`/profissional/criancas/${aluno.id}`}
                              className="inline-flex items-center gap-1 font-bold text-[#1F3F7A] hover:underline"
                            >
                              <UserRound className="h-3.5 w-3.5 text-[#5A94D4]" />
                              {aluno.nome}
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!concluido && (
                        <button
                          type="button"
                          onClick={() => atualizarStatus(c.id, "realizado")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Concluir
                        </button>
                      )}
                      {!concluido && (
                        <button
                          type="button"
                          onClick={() => atualizarStatus(c.id, "cancelado")}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700"
                          title="Cancelar compromisso"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => excluirCompromisso(c.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Excluir"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modal Novo Compromisso */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">Novo Compromisso na Agenda</h3>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCriar} className="space-y-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Título *</label>
                <input
                  required
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ex.: Sessão de Fonoaudiologia / Devolutiva PEI"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Observação / Local (opcional)</label>
                <input
                  value={form.subtitulo}
                  onChange={(e) => setForm({ ...form, subtitulo: e.target.value })}
                  placeholder="Ex.: Sala 2 ou Google Meet com mãe e professora"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Criança / Adolescente (opcional)</label>
                <select
                  value={form.aluno_id}
                  onChange={(e) => setForm({ ...form, aluno_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="">Sem vínculo específico</option>
                  {alunos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Data *</label>
                  <input
                    required
                    type="date"
                    min={hojeIso}
                    value={form.data}
                    onChange={(e) => setForm({ ...form, data: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Início</label>
                  <input
                    type="time"
                    value={form.hora_inicio}
                    onChange={(e) => setForm({ ...form, hora_inicio: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Fim</label>
                  <input
                    type="time"
                    value={form.hora_fim}
                    onChange={(e) => setForm({ ...form, hora_fim: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold"
                >
                  Cancelar (ESC)
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar Compromisso"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
