"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Pill,
  Plus,
  X,
  Camera,
  ShieldAlert,
  Calendar,
  MessageSquarePlus,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaMedicacaoCardProps {
  alunoId: string;
  alunoNome: string;
  userId: string;
  userName: string;
  medicamentosIniciais: any[];
  relatosIniciais: any[];
  somenteLeitura?: boolean;
  onNotify?: (msg: string) => void;
}

const COMO_FOI_OPCOES = [
  { id: "otimo", label: "Ótimo / Bem adaptado", cls: "bg-emerald-100 text-emerald-800" },
  { id: "bom", label: "Bom / Estável", cls: "bg-[#EAF2FB] text-[#1F3F7A]" },
  { id: "neutro", label: "Sem mudança aparente", cls: "bg-slate-200 text-slate-700" },
  { id: "sonolencia", label: "Sonolência / Cansaço", cls: "bg-amber-100 text-amber-900" },
  { id: "agitacao", label: "Agitação / Irritabilidade", cls: "bg-orange-100 text-orange-900" },
  { id: "efeito_colateral", label: "Efeito colateral (avisar médico)", cls: "bg-rose-100 text-rose-800" },
];

export function FamiliaMedicacaoCard({
  alunoId,
  alunoNome,
  userId,
  userName,
  medicamentosIniciais,
  relatosIniciais,
  somenteLeitura = false,
  onNotify,
}: FamiliaMedicacaoCardProps) {
  const router = useRouter();
  const receitaRef = useRef<HTMLInputElement>(null);

  const [meds, setMeds] = useState<any[]>(medicamentosIniciais || []);
  const [relatos, setRelatos] = useState<any[]>(relatosIniciais || []);
  const [formAberto, setFormAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [arquivoReceita, setArquivoReceita] = useState<File | null>(null);

  const hojeIso = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    nome_medicamento: "",
    dosagem: "",
    horarios: "",
    data_inicio: hojeIso,
    duracao_tratamento: "Uso contínuo / reavaliação em 60 dias",
    data_receita: hojeIso,
    prescritor_nome: "",
    prescritor_crm: "",
    orientacoes: "",
    compartilhar_clinica: true,
    compartilhar_escola: false,
  });

  const [relatoMedId, setRelatoMedId] = useState<string | null>(null);
  const [relatoForm, setRelatoForm] = useState({
    data_observacao: hojeIso,
    como_foi: "bom",
    observacao: "",
  });

  const medsAluno = meds.filter((m) => m.aluno_id === alunoId && m.ativo !== false);

  async function salvarMedicacao(e: React.FormEvent) {
    e.preventDefault();
    if (somenteLeitura || !form.nome_medicamento.trim() || !form.prescritor_nome.trim()) return;
    setSalvando(true);
    try {
      let urlReceita: string | null = null;
      if (arquivoReceita) {
        const up = await uploadVerticeDocumento("receitas", alunoId, arquivoReceita);
        if (!up.error && up.secureUrl) {
          urlReceita = up.secureUrl;
        }
      }

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("medicamentos_aluno")
        .insert({
          aluno_id: alunoId,
          nome_medicamento: form.nome_medicamento.trim(),
          dosagem: form.dosagem.trim(),
          horarios: form.horarios.trim(),
          data_inicio: form.data_inicio || null,
          duracao_tratamento: form.duracao_tratamento.trim(),
          data_receita: form.data_receita || null,
          prescritor_nome: form.prescritor_nome.trim(),
          prescritor_crm: form.prescritor_crm.trim(),
          orientacoes: form.orientacoes.trim() || null,
          url_receita: urlReceita,
          compartilhar_clinica: form.compartilhar_clinica,
          compartilhar_escola: form.compartilhar_escola,
          compartilhar_medico: true,
          ativo: true,
        })
        .select("*")
        .single();

      if (error) {
        onNotify?.("Erro ao salvar medicação: " + error.message);
        return;
      }

      if (data) setMeds((prev) => [data, ...prev]);
      setForm({
        nome_medicamento: "",
        dosagem: "",
        horarios: "",
        data_inicio: hojeIso,
        duracao_tratamento: "Uso contínuo / reavaliação em 60 dias",
        data_receita: hojeIso,
        prescritor_nome: "",
        prescritor_crm: "",
        orientacoes: "",
        compartilhar_clinica: true,
        compartilhar_escola: false,
      });
      setArquivoReceita(null);
      setFormAberto(false);
      onNotify?.("Medicação registrada na ficha com todas as datas e prescritor!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function salvarRelatoPosMed(e: React.FormEvent, medId: string) {
    e.preventDefault();
    if (somenteLeitura || !relatoForm.observacao.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("medicamentos_relatos")
        .insert({
          medicamento_id: medId,
          aluno_id: alunoId,
          autor_id: userId || null,
          autor_nome: userName || "Família",
          data_observacao: relatoForm.data_observacao || hojeIso,
          como_foi: relatoForm.como_foi,
          observacao: relatoForm.observacao.trim(),
        })
        .select("*")
        .single();

      if (error) {
        onNotify?.("Erro ao salvar relato: " + error.message);
        return;
      }
      if (data) setRelatos((prev) => [data, ...prev]);
      setRelatoMedId(null);
      setRelatoForm({ data_observacao: hojeIso, como_foi: "bom", observacao: "" });
      onNotify?.("Relato de como foi após a medicação registrado!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="rounded-2xl border border-amber-300/80 bg-white p-4 shadow-2xs text-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-900">
            <Pill className="h-4 w-4 text-amber-600" />
            Medicação &amp; Histórico ({medsAluno.length})
          </h3>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Registro completo com datas, prescritor (CRM) e relato de como {alunoNome} ficou depois.
          </p>
        </div>

        {!somenteLeitura && (
          <button
            type="button"
            onClick={() => setFormAberto((v) => !v)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-amber-700 px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
          >
            {formAberto ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {formAberto ? "Fechar" : "Registrar"}
          </button>
        )}
      </div>

      <div className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[10.5px] text-amber-950">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
        <span>
          <strong>Atenção legal:</strong> somente profissionais autorizados por lei (CRM/CRO) prescrevem medicações. O Vértice <strong>não envia alertas de dose de remédio</strong>.
        </span>
      </div>

      {!somenteLeitura && formAberto && (
        <form
          onSubmit={salvarMedicacao}
          className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/35 p-3"
        >
          <input
            required
            value={form.nome_medicamento}
            onChange={(e) => setForm({ ...form, nome_medicamento: e.target.value })}
            placeholder="Nome do medicamento *"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={form.dosagem}
              onChange={(e) => setForm({ ...form, dosagem: e.target.value })}
              placeholder="Dose (ex.: 10mg / 5 gotas) *"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
            <input
              required
              value={form.horarios}
              onChange={(e) => setForm({ ...form, horarios: e.target.value })}
              placeholder="Horário (ex.: 07h30 após café) *"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-0.5 block text-[10px] font-bold text-slate-600">
                Data de Início *
              </label>
              <input
                required
                type="date"
                value={form.data_inicio}
                onChange={(e) => setForm({ ...form, data_inicio: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
              />
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-bold text-slate-600">
                Data da Receita *
              </label>
              <input
                required
                type="date"
                value={form.data_receita}
                onChange={(e) => setForm({ ...form, data_receita: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
              />
            </div>
          </div>

          <input
            value={form.duracao_tratamento}
            onChange={(e) => setForm({ ...form, duracao_tratamento: e.target.value })}
            placeholder="Duração (ex.: 30 dias / uso contínuo até retorno)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px]"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={form.prescritor_nome}
              onChange={(e) => setForm({ ...form, prescritor_nome: e.target.value })}
              placeholder="Quem receitou (Médico) *"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
            <input
              required
              value={form.prescritor_crm}
              onChange={(e) => setForm({ ...form, prescritor_crm: e.target.value })}
              placeholder="CRM / Registro *"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
            />
          </div>

          <input
            ref={receitaRef}
            type="file"
            accept="image/*,application/pdf"
            capture="environment"
            className="hidden"
            onChange={(e) => setArquivoReceita(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => receitaRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-400 bg-white py-2 text-[11px] font-bold text-amber-900"
          >
            <Camera className="h-3.5 w-3.5" />
            {arquivoReceita ? `Receita: ${arquivoReceita.name}` : "Fotografar ou Anexar Receita (opcional)"}
          </button>

          <div className="flex flex-wrap gap-3 rounded-xl bg-white px-3 py-2 text-[10.5px] font-bold text-slate-700">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.compartilhar_clinica}
                onChange={(e) => setForm({ ...form, compartilhar_clinica: e.target.checked })}
                className="accent-[#1F3F7A]"
              />
              Clínica/Terapeuta vê
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.compartilhar_escola}
                onChange={(e) => setForm({ ...form, compartilhar_escola: e.target.checked })}
                className="accent-emerald-700"
              />
              Escola vê
            </label>
          </div>

          <button
            type="submit"
            disabled={salvando}
            className="w-full cursor-pointer rounded-xl bg-amber-700 py-2 text-[11px] font-extrabold text-white disabled:opacity-50"
          >
            {salvando ? "Salvando..." : "Salvar Medicação na Ficha"}
          </button>
        </form>
      )}

      {medsAluno.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-3 text-center text-[11px] text-slate-500">
          Nenhuma medicação registrada na ficha de {alunoNome}.
        </p>
      ) : (
        <div className="space-y-2.5">
          {medsAluno.map((m) => {
            const relatosMed = relatos.filter((r) => r.medicamento_id === m.id);
            const abrindoRelato = relatoMedId === m.id;
            return (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#1F3F7A]">
                      {m.nome_medicamento} {m.dosagem ? `• ${m.dosagem}` : ""}
                    </p>
                    <p className="text-[10.5px] text-slate-600">
                      Horário: <strong>{m.horarios || "Conforme receita"}</strong>
                      {m.duracao_tratamento ? ` • Duração: ${m.duracao_tratamento}` : ""}
                    </p>
                  </div>
                  {m.url_receita && (
                    <a
                      href={m.url_receita}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-amber-900"
                    >
                      Receita <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-600">
                  {m.data_inicio && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      Início: <strong>{new Date(m.data_inicio + "T12:00:00").toLocaleDateString("pt-BR")}</strong>
                    </span>
                  )}
                  {m.data_receita && (
                    <span>
                      Receita em: <strong>{new Date(m.data_receita + "T12:00:00").toLocaleDateString("pt-BR")}</strong>
                    </span>
                  )}
                  {(m.prescritor_nome || m.prescritor_crm) && (
                    <span>
                      Prescritor: <strong>{m.prescritor_nome}</strong>{" "}
                      {m.prescritor_crm ? `(${m.prescritor_crm})` : ""}
                    </span>
                  )}
                </div>

                {/* Relatos de como foi depois */}
                {relatosMed.length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-200/80 pt-2">
                    <p className="text-[10px] font-extrabold uppercase text-slate-500">
                      Como foi após a medicação ({relatosMed.length})
                    </p>
                    {relatosMed.slice(0, 3).map((r) => {
                      const tag = COMO_FOI_OPCOES.find((o) => o.id === r.como_foi) || COMO_FOI_OPCOES[1];
                      return (
                        <div key={r.id} className="rounded-lg bg-white p-2 text-[10.5px] border border-slate-200/80">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${tag.cls}`}>
                              {tag.label}
                            </span>
                            <span className="text-[9.5px] text-slate-400">
                              {r.data_observacao
                                ? new Date(r.data_observacao + "T12:00:00").toLocaleDateString("pt-BR")
                                : ""}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-700">{r.observacao}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {!somenteLeitura && (
                  <div className="pt-1">
                    {!abrindoRelato ? (
                      <button
                        type="button"
                        onClick={() => setRelatoMedId(m.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#5A94D4]/40 bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5 text-[#5A94D4]" />
                        Registrar como foi depois
                      </button>
                    ) : (
                      <form
                        onSubmit={(e) => salvarRelatoPosMed(e, m.id)}
                        className="mt-1.5 space-y-2 rounded-xl border border-[#5A94D4]/35 bg-white p-2.5"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={relatoForm.data_observacao}
                            onChange={(e) =>
                              setRelatoForm({ ...relatoForm, data_observacao: e.target.value })
                            }
                            className="rounded-lg border border-slate-200 px-2 py-1 text-[10.5px]"
                          />
                          <select
                            value={relatoForm.como_foi}
                            onChange={(e) =>
                              setRelatoForm({ ...relatoForm, como_foi: e.target.value })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold"
                          >
                            {COMO_FOI_OPCOES.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          required
                          rows={2}
                          value={relatoForm.observacao}
                          onChange={(e) =>
                            setRelatoForm({ ...relatoForm, observacao: e.target.value })
                          }
                          placeholder="Conte como ficou o sono, apetite, atenção ou humor após o uso..."
                          className="w-full rounded-lg border border-slate-200 p-2 text-[10.5px]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRelatoMedId(null)}
                            className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={salvando}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1F3F7A] px-3 py-1 text-[10px] font-extrabold text-white"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Salvar Relato
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
