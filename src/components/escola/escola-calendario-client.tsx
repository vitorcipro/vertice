"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  Users,
  Lock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { AgendaClient } from "@/components/profissional/agenda-client";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaCalendarioProps {
  userId: string;
  perfil: any;
  podeGerirCalendario: boolean;
  turmas: any[];
  alunos: any[];
  eventosIniciais: any[];
  compromissos: any[];
}

const TIPO_BADGES: Record<string, { label: string; cls: string }> = {
  passeio: { label: "Passeio Escolar", cls: "bg-emerald-100 text-emerald-800" },
  prova: { label: "Atividade Avaliativa / Prova", cls: "bg-indigo-100 text-indigo-800" },
  reuniao: { label: "Reunião Escolar", cls: "bg-amber-100 text-amber-900" },
  evento: { label: "Evento / Comemoração", cls: "bg-sky-100 text-sky-900" },
  feriado: { label: "Feriado / Recesso", cls: "bg-slate-200 text-slate-700" },
};

export function EscolaCalendarioClient({
  userId,
  perfil,
  podeGerirCalendario,
  turmas,
  alunos,
  eventosIniciais,
  compromissos,
}: EscolaCalendarioProps) {
  const router = useRouter();
  const escolaId = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";
  const [aba, setAba] = useState<"calendario" | "reunioes">("calendario");
  const [eventos, setEventos] = useState<any[]>(eventosIniciais);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    tipo: "passeio",
    titulo: "",
    data_evento: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    horario: "08h30",
    turma_id: turmas[0]?.id || "",
    aluno_id: "",
    descricao: "",
    notificar_familia: true,
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function criarEvento(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerirCalendario || !form.titulo.trim() || !form.data_evento) return;
    const hojeCalIso = new Date().toISOString().slice(0, 10);
    if (form.data_evento < hojeCalIso) {
      alert("Selecione a data de hoje ou uma data futura para publicar no calendario escolar.");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_criar_evento_calendario_escola", {
        p_escola_id: escolaId,
        p_turma_id: form.turma_id || null,
        p_aluno_id: form.aluno_id || null,
        p_tipo: form.tipo,
        p_titulo: form.titulo.trim(),
        p_descricao: form.descricao.trim(),
        p_data_evento: form.data_evento,
        p_horario: form.horario.trim(),
        p_notificar_familia: form.notificar_familia,
      });

      if (error || !data?.ok) {
        alert("Não foi possível publicar o evento agora. Verifique os dados e tente novamente.");
        return;
      }

      setForm({
        tipo: "passeio",
        titulo: "",
        data_evento: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        horario: "08h30",
        turma_id: turmas[0]?.id || "",
        aluno_id: "",
        descricao: "",
        notificar_familia: true,
      });
      const qtd = Number(data.familias_notificadas || 0);
      notify(
        form.notificar_familia
          ? `Evento publicado no Calendário Escolar! ${qtd} aviso(s) disparado(s) para o App da Família.`
          : "Evento publicado no Calendário Escolar!"
      );
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function removerEvento(id: string) {
    if (!podeGerirCalendario) return;
    if (!confirm("Remover este evento do calendário escolar?")) return;
    setEventos((prev) => prev.filter((x) => x.id !== id));
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_calendario_eventos").delete().eq("id", id);
    notify("Evento removido.");
  }

  const turmaMap = new Map(turmas.map((t) => [t.id, t.nome]));
  const alunoMap = new Map(alunos.map((a) => [a.id, a.nome]));

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-slate-300">
        <button
          type="button"
          onClick={() => setAba("calendario")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
            aba === "calendario"
              ? "border-slate-300 bg-white text-[#1B3A36]"
              : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
          }`}
        >
          <Calendar className="h-3.5 w-3.5 text-[#2D6A4F]" />
          1. Calendário Escolar — Provas &amp; Passeios ({eventos.length})
        </button>
        <button
          type="button"
          onClick={() => setAba("reunioes")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
            aba === "reunioes"
              ? "border-slate-300 bg-white text-[#1B3A36]"
              : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
          }`}
        >
          <Users className="h-3.5 w-3.5 text-[#2D6A4F]" />
          2. Agenda de Reuniões Pedagógicas ({compromissos.length})
        </button>
      </div>

      {aba === "calendario" && (
        <div className="space-y-4">
          {!podeGerirCalendario && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-[11px] text-[#1B3A36]">
              <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>
                <strong>Modo Consulta:</strong> o calendário escolar oficial (provas, passeios e eventos com aviso às famílias) é gerenciado pela <strong>Coordenação Pedagógica / Direção</strong>.
              </span>
            </div>
          )}

          <div className={`grid grid-cols-1 gap-5 ${podeGerirCalendario ? "lg:grid-cols-3" : ""}`}>
            {podeGerirCalendario && (
              <form
                onSubmit={criarEvento}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                  <Plus className="h-4 w-4 text-[#2D6A4F]" />
                  Publicar Evento no Calendário Escolar
                </h2>
                <p className="text-[11px] text-slate-500">
                  Antecipar passeios, provas e mudanças de rotina reduz a ansiedade de crianças autistas e prepara a família com antecedência.
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Tipo *</label>
                    <select
                      value={form.tipo}
                      onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                    >
                      <option value="passeio">Passeio Escolar</option>
                      <option value="prova">Prova / Avaliação</option>
                      <option value="evento">Evento / Festa</option>
                      <option value="reuniao">Reunião de Pais</option>
                      <option value="feriado">Feriado / Recesso</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Data *</label>
                    <input
                      required
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={form.data_evento}
                      onChange={(e) => setForm({ ...form, data_evento: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">Título *</label>
                  <input
                    required
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                    placeholder="Ex.: Passeio ao Museu / Atividade de Ciências"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Turma</label>
                    <select
                      value={form.turma_id}
                      onChange={(e) => setForm({ ...form, turma_id: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                    >
                      <option value="">Toda a Escola</option>
                      {turmas.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Horário</label>
                    <input
                      value={form.horario}
                      onChange={(e) => setForm({ ...form, horario: e.target.value })}
                      placeholder="Ex.: 08h30 às 12h"
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Estudante específico (opcional)
                  </label>
                  <select
                    value={form.aluno_id}
                    onChange={(e) => setForm({ ...form, aluno_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    <option value="">Todos os estudantes da turma selecionada</option>
                    {alunos.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Orientações de Antecipação para a Família
                  </label>
                  <textarea
                    rows={3}
                    value={form.descricao}
                    onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                    placeholder="Ex.: Avisar a criança sobre o ônibus, levar abafador sensorial, roupas confortáveis..."
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5">
                  <span className="flex items-center gap-1.5 font-extrabold text-[#1B3A36]">
                    <Bell className="h-3.5 w-3.5 text-emerald-700" />
                    Avisar Família no App automaticamente
                  </span>
                  <input
                    type="checkbox"
                    checked={form.notificar_familia}
                    onChange={(e) => setForm({ ...form, notificar_familia: e.target.checked })}
                    className="h-4 w-4 accent-[#1B3A36]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={salvando}
                  className="w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white hover:opacity-95"
                >
                  {salvando ? "Publicando..." : "Publicar no Calendário Escolar"}
                </button>
              </form>
            )}

            <section
              className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 ${
                podeGerirCalendario ? "lg:col-span-2" : ""
              }`}
            >
              <h3 className="text-sm font-extrabold text-[#1B3A36]">
                Próximos Eventos, Passeios &amp; Avaliações ({eventos.length})
              </h3>
              {eventos.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-6 text-center text-slate-400">
                  Nenhum evento cadastrado no calendário escolar para suas turmas.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {eventos.map((ev) => {
                    const badge = TIPO_BADGES[ev.tipo] || TIPO_BADGES.evento;
                    const dtFmt = ev.data_evento
                      ? new Date(ev.data_evento + "T12:00:00").toLocaleDateString("pt-BR")
                      : "";
                    return (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/65 p-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>
                              {badge.label}
                            </span>
                            <span className="font-extrabold text-[#1B3A36]">
                              {dtFmt} {ev.horario ? `• ${ev.horario}` : ""}
                            </span>
                            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              {ev.aluno_id
                                ? alunoMap.get(ev.aluno_id) || "Estudante"
                                : ev.turma_id
                                ? turmaMap.get(ev.turma_id) || "Turma"
                                : "Toda a Escola"}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-[#1B3A36]">{ev.titulo}</p>
                          {ev.descricao && (
                            <p className="text-[11px] leading-relaxed text-slate-600">
                              {ev.descricao}
                            </p>
                          )}
                        </div>
                        {podeGerirCalendario && (
                          <button
                            type="button"
                            onClick={() => removerEvento(ev.id)}
                            className="cursor-pointer rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                            title="Remover evento"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {aba === "reunioes" && (
        <AgendaClient
          compromissos={compromissos}
          alunos={alunos}
          usuarioAtualId={userId}
        />
      )}
    </div>
  );
}
