"use client";

import { useState, useMemo } from "react";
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

export function AgendaClient({
  compromissos,
  alunos,
  usuarioAtualId,
}: AgendaProps) {
  const router = useRouter();
  const [filtroStatus, setFiltroStatus] = useState<"proximos" | "realizados" | "todos">("proximos");
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const hojeIso = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    titulo: "",
    subtitulo: "",
    aluno_id: alunos[0]?.id || "",
    data: hojeIso,
    hora_inicio: "14:00",
    hora_fim: "15:00",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const alunosMap = useMemo(
    () => new Map(alunos.map((a) => [a.id, a])),
    [alunos]
  );

  const { proximos, realizados } = useMemo(() => {
    const prox: any[] = [];
    const real: any[] = [];
    for (const c of compromissos) {
      const st = c.status || "agendado";
      if (st === "agendado" && !jaPassou(c)) {
        prox.push(c);
      } else if (st === "realizado" || (st === "agendado" && jaPassou(c))) {
        real.push(c);
      }
    }
    prox.sort((a, b) => new Date(a.inicio_em).getTime() - new Date(b.inicio_em).getTime());
    real.sort((a, b) => new Date(b.inicio_em).getTime() - new Date(a.inicio_em).getTime());
    return { proximos: prox, realizados: real };
  }, [compromissos]);

  const listaFiltrada = useMemo(() => {
    if (filtroStatus === "proximos") return proximos;
    if (filtroStatus === "realizados") return realizados;
    return [...compromissos].sort(
      (a, b) => new Date(b.inicio_em).getTime() - new Date(a.inicio_em).getTime()
    );
  }, [compromissos, filtroStatus, proximos, realizados]);

  async function handleCriarCompromisso(e: React.FormEvent) {
    e.preventDefault();
    if (!form.titulo.trim() || !form.data) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const inicioIso = `${form.data}T${form.hora_inicio}:00-03:00`;
    const fimIso = `${form.data}T${form.hora_fim}:00-03:00`;

    const { error } = await supabase.from("agenda_compromissos").insert({
      profissional_id: usuarioAtualId || null,
      aluno_id: form.aluno_id || null,
      titulo: form.titulo.trim(),
      subtitulo: form.subtitulo.trim() || null,
      inicio_em: inicioIso,
      fim_em: fimIso,
      status: "agendado",
    });

    setSalvando(false);
    if (error) {
      alert("Erro ao agendar compromisso: " + error.message);
    } else {
      setForm({
        ...form,
        titulo: "",
        subtitulo: "",
      });
      setModalAberto(false);
      notify("Compromisso adicionado à agenda!");
      router.refresh();
    }
  }

  async function atualizarStatus(id: string, novoStatus: "realizado" | "cancelado" | "agendado") {
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("agenda_compromissos")
      .update({ status: novoStatus })
      .eq("id", id);

    if (!error) {
      notify(
        novoStatus === "realizado"
          ? "Atendimento marcado como realizado!"
          : novoStatus === "cancelado"
          ? "Compromisso cancelado."
          : "Compromisso reaberto."
      );
      router.refresh();
    }
  }

  async function excluirCompromisso(id: string) {
    if (!confirm("Excluir permanentemente este compromisso?")) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase.from("agenda_compromissos").delete().eq("id", id);
    if (!error) {
      notify("Compromisso excluído.");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1F3F7A]">
            Agenda Profissional &amp; Reuniões Interdisciplinares
          </h2>
          <p className="text-xs text-[#575755]">
            Sessões individuais, devolutivas com pais, alinhamentos escolares (AEE) e fechamentos bimestrais.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalAberto(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Novo Compromisso
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "proximos", label: `Próximos (${proximos.length})` },
          { key: "realizados", label: `Realizados / Passados (${realizados.length})` },
          { key: "todos", label: `Todos (${compromissos.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFiltroStatus(tab.key as typeof filtroStatus)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filtroStatus === tab.key
                ? "bg-[#3C5F6E] text-white"
                : "border border-[#D1D3CB] bg-white text-[#575755] hover:bg-[#EAF2FB]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista de Compromissos */}
      <section className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">
        {listaFiltrada.length === 0 ? (
          <div className="rounded-xl bg-[#F6F6F6] p-8 text-center text-sm text-[#575755]">
            Nenhum compromisso neste filtro. Clique em <strong>+ Novo Compromisso</strong> para agendar.
          </div>
        ) : (
          <div className="space-y-3">
            {listaFiltrada.map((c) => {
              const start = new Date(c.inicio_em);
              const end = new Date(c.fim_em);
              const aluno = c.aluno_id ? alunosMap.get(c.aluno_id) : null;
              const status = c.status || "agendado";
              const passadoPendente = status === "agendado" && jaPassou(c);

              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-4 transition hover:bg-white hover:shadow-sm"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-white ${
                        status === "realizado"
                          ? "bg-[#284C3D]"
                          : passadoPendente
                          ? "bg-[#916B00]"
                          : "bg-[#1F3F7A]"
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase">
                        {start.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}
                      </span>
                      <span className="text-base font-extrabold leading-none">
                        {start.toLocaleDateString("pt-BR", { day: "2-digit" })}
                      </span>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#1E1E1E]">{c.titulo}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            status === "realizado"
                              ? "bg-[#E7F7F0] text-[#284C3D]"
                              : status === "cancelado"
                              ? "bg-[#FDEBEB] text-[#A80003]"
                              : passadoPendente
                              ? "bg-amber-100 text-amber-900"
                              : "bg-[#EAF2FB] text-[#1F3F7A]"
                          }`}
                        >
                          {passadoPendente ? "Passado • Confirmar" : status}
                        </span>
                      </div>

                      {c.subtitulo && (
                        <p className="mt-0.5 text-xs text-[#575755]">{c.subtitulo}</p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[#3C5F6E]">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Clock className="h-3.5 w-3.5" />
                          {start.toLocaleDateString("pt-BR", { weekday: "long" })},{" "}
                          {start.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} –{" "}
                          {end.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                        </span>

                        {aluno && (
                          <Link
                            href={`/profissional/criancas/${aluno.id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#D1D3CB] bg-white px-2.5 py-0.5 font-semibold text-[#152A21] hover:border-[#1F3F7A]"
                          >
                            <UserRound className="h-3 w-3" />
                            {aluno.nome}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {status === "agendado" && (
                      <>
                        <button
                          type="button"
                          onClick={() => atualizarStatus(c.id, "realizado")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#284C3D] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Realizado
                        </button>
                        <button
                          type="button"
                          onClick={() => atualizarStatus(c.id, "cancelado")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D1D1D1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#575755] hover:bg-rose-50 hover:text-[#D04545]"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelar
                        </button>
                      </>
                    )}
                    {status !== "agendado" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(c.id, "agendado")}
                        className="cursor-pointer rounded-lg border border-[#D1D1D1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#363636] hover:bg-[#F3F3F3]"
                      >
                        Reagendar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => excluirCompromisso(c.id)}
                      title="Excluir"
                      className="cursor-pointer rounded-lg border border-[#D1D1D1] bg-white p-1.5 text-[#929292] hover:bg-rose-50 hover:text-[#D04545]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Novo Compromisso */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#1F3F7A]" />
                <h3 className="text-base font-bold text-[#1F3F7A]">Novo Compromisso</h3>
              </div>
              <button type="button" onClick={() => setModalAberto(false)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>

            <form onSubmit={handleCriarCompromisso} className="space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Título *</label>
                <input
                  required
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ex.: Devolutiva Bimestral / Reunião AEE Escola"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Criança / Adolescente (opcional)</label>
                <select
                  value={form.aluno_id}
                  onChange={(e) => setForm({ ...form, aluno_id: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                >
                  <option value="">Sem vínculo específico (Geral)</option>
                  {alunos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Participantes / Observação</label>
                <input
                  value={form.subtitulo}
                  onChange={(e) => setForm({ ...form, subtitulo: e.target.value })}
                  placeholder="Ex.: Reunião com Pais e Profa. Alice (Online)"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Data *</label>
                  <input
                    required
                    type="date"
                    value={form.data}
                    onChange={(e) => setForm({ ...form, data: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Início *</label>
                  <input
                    required
                    type="time"
                    value={form.hora_inicio}
                    onChange={(e) => setForm({ ...form, hora_inicio: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Fim *</label>
                  <input
                    required
                    type="time"
                    value={form.hora_fim}
                    onChange={(e) => setForm({ ...form, hora_fim: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-2.5 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1F3F7A] px-5 py-2 text-sm font-bold text-white"
                >
                  {salvando ? "Agendando..." : "Salvar na Agenda"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
