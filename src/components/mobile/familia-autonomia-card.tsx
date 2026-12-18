"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  Plus,
  X,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaAutonomiaCardProps {
  alunoId: string;
  alunoNome: string;
  userId: string;
  metasIniciais: any[];
  somenteLeitura?: boolean;
  onNotify?: (msg: string) => void;
}

const PRESETS_AUTONOMIA = [
  {
    titulo: "Arrumar a cama ao acordar",
    categoria: "rotina_casa",
    criterio: "Esticar o lençol e posicionar o travesseiro",
    frequencia: "diaria",
  },
  {
    titulo: "Levar o lixo até a lixeira",
    categoria: "organizacao",
    criterio: "Recolher e levar o saco/reciclável ao local combinado",
    frequencia: "semanal",
  },
  {
    titulo: "Tomar banho seguindo a sequência",
    categoria: "higiene",
    criterio: "Lavar corpo e cabelo e enxugar-se na ordem combinada",
    frequencia: "diaria",
  },
  {
    titulo: "Escovar os dentes após as refeições",
    categoria: "higiene",
    criterio: "Escovar por 2 minutos com supervisão ou lembrete visual",
    frequencia: "diaria",
  },
  {
    titulo: "Cuidado com higiene íntima / troca de absorvente",
    categoria: "higiene",
    criterio: "Realizar a troca e descarte adequado com privacidade e segurança",
    frequencia: "diaria",
  },
  {
    titulo: "Organizar a mochila e o uniforme",
    categoria: "organizacao",
    criterio: "Conferir agenda, estojo e garrafa antes de dormir",
    frequencia: "diaria",
  },
];

const CAT_LABELS: Record<string, string> = {
  rotina_casa: "Rotina em Casa",
  higiene: "Higiene",
  organizacao: "Organização",
  alimentacao: "Alimentação",
  social: "Convívio Social",
};

const APOIO_LABELS: Record<string, { label: string; cls: string }> = {
  independente: { label: "Fez sozinho(a)", cls: "bg-emerald-100 text-emerald-800" },
  com_lembrete: { label: "Com lembrete visual", cls: "bg-[#EAF2FB] text-[#1F3F7A]" },
  com_ajuda_parcial: { label: "Com ajuda parcial", cls: "bg-amber-100 text-amber-900" },
  em_treino: { label: "Em treino guiado", cls: "bg-purple-100 text-purple-900" },
};

export function FamiliaAutonomiaCard({
  alunoId,
  alunoNome,
  userId,
  metasIniciais,
  somenteLeitura = false,
  onNotify,
}: FamiliaAutonomiaCardProps) {
  const router = useRouter();
  const [metas, setMetas] = useState<any[]>(metasIniciais || []);
  const [formAberto, setFormAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({
    titulo: "",
    categoria: "rotina_casa",
    criterio_mensuracao: "Realizou seguindo o passo a passo combinado",
    frequencia: "diaria",
  });

  const hojeIso = new Date().toISOString().slice(0, 10);
  const metasAluno = metas.filter((m) => m.aluno_id === alunoId && m.ativa !== false);

  async function adicionarPreset(preset: (typeof PRESETS_AUTONOMIA)[number]) {
    if (somenteLeitura) return;
    if (metasAluno.some((m) => m.titulo.toLowerCase() === preset.titulo.toLowerCase())) {
      onNotify?.("Essa meta de autonomia já está ativa!");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("metas_autonomia_aluno")
        .insert({
          aluno_id: alunoId,
          titulo: preset.titulo,
          categoria: preset.categoria,
          criterio_mensuracao: preset.criterio,
          frequencia: preset.frequencia,
          nivel_apoio_atual: "com_lembrete",
          criado_por: userId || null,
          ativa: true,
        })
        .select("*")
        .single();
      if (error) onNotify?.("Erro ao adicionar meta: " + error.message);
      else if (data) {
        setMetas((prev) => [data, ...prev]);
        onNotify?.(`Meta "${preset.titulo}" adicionada!`);
      }
    } finally {
      setSalvando(false);
    }
  }

  async function criarMetaLivre(e: React.FormEvent) {
    e.preventDefault();
    if (somenteLeitura || !form.titulo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("metas_autonomia_aluno")
        .insert({
          aluno_id: alunoId,
          titulo: form.titulo.trim(),
          categoria: form.categoria,
          criterio_mensuracao:
            form.criterio_mensuracao.trim() || "Realizou seguindo o passo a passo combinado",
          frequencia: form.frequencia,
          nivel_apoio_atual: "com_lembrete",
          criado_por: userId || null,
          ativa: true,
        })
        .select("*")
        .single();

      if (error) {
        onNotify?.("Erro ao criar meta: " + error.message);
        return;
      }
      if (data) setMetas((prev) => [data, ...prev]);
      setForm({
        titulo: "",
        categoria: "rotina_casa",
        criterio_mensuracao: "Realizou seguindo o passo a passo combinado",
        frequencia: "diaria",
      });
      setFormAberto(false);
      onNotify?.("Meta de autonomia criada!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function toggleFeitaHoje(meta: any) {
    if (somenteLeitura) return;
    const jaFeitaHoje = meta.concluida_hoje_em === hojeIso;
    const novaData = jaFeitaHoje ? null : hojeIso;
    const novoTotal = Math.max(0, Number(meta.total_conclusoes || 0) + (jaFeitaHoje ? -1 : 1));

    setMetas((prev) =>
      prev.map((m) =>
        m.id === meta.id
          ? { ...m, concluida_hoje_em: novaData, total_conclusoes: novoTotal }
          : m
      )
    );

    const supabase = createVerticeBrowserClient();
    await supabase
      .from("metas_autonomia_aluno")
      .update({ concluida_hoje_em: novaData, total_conclusoes: novoTotal })
      .eq("id", meta.id);

    if (!jaFeitaHoje) {
      onNotify?.(`Ótimo! Meta "${meta.titulo}" marcada para hoje!`);
    }
  }

  async function alterarNivelApoio(meta: any, novoNivel: string) {
    if (somenteLeitura) return;
    setMetas((prev) =>
      prev.map((m) => (m.id === meta.id ? { ...m, nivel_apoio_atual: novoNivel } : m))
    );
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("metas_autonomia_aluno")
      .update({ nivel_apoio_atual: novoNivel })
      .eq("id", meta.id);
    onNotify?.("Nível de autonomia atualizado para acompanhamento clínico/escolar.");
  }

  async function removerMeta(id: string) {
    if (somenteLeitura) return;
    setMetas((prev) => prev.filter((m) => m.id !== id));
    const supabase = createVerticeBrowserClient();
    await supabase.from("metas_autonomia_aluno").update({ ativa: false }).eq("id", id);
    onNotify?.("Meta removida da rotina ativa.");
  }

  const concluidasHoje = metasAluno.filter((m) => m.concluida_hoje_em === hojeIso).length;

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs text-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1B3A36]">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            Criar Autonomia ({concluidasHoje}/{metasAluno.length} hoje)
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Metas mensuráveis de rotina e higiene para {alunoNome} conquistar autonomia no seu ritmo.
          </p>
        </div>

        {!somenteLeitura && (
          <button
            type="button"
            onClick={() => setFormAberto((v) => !v)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#1B3A36] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
          >
            {formAberto ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 text-emerald-300" />}
            {formAberto ? "Fechar" : "Adicionar"}
          </button>
        )}
      </div>

      {!somenteLeitura && formAberto && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/45 p-3">
          <div>
            <p className="mb-1.5 text-[10.5px] font-extrabold uppercase text-[#1B3A36]">
              Sugestões mensuráveis (toque para adicionar):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS_AUTONOMIA.map((pr) => (
                <button
                  key={pr.titulo}
                  type="button"
                  disabled={salvando}
                  onClick={() => adicionarPreset(pr)}
                  className="cursor-pointer rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1B3A36] hover:bg-emerald-100"
                >
                  + {pr.titulo}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={criarMetaLivre} className="space-y-2 border-t border-emerald-200/80 pt-2.5">
            <p className="text-[10.5px] font-extrabold uppercase text-[#1B3A36]">
              Ou crie uma meta personalizada:
            </p>
            <input
              required
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              placeholder="Ex.: Guardar os sapatos ao chegar da escola"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
              >
                <option value="rotina_casa">Rotina em Casa</option>
                <option value="higiene">Higiene Pessoal</option>
                <option value="organizacao">Organização</option>
                <option value="alimentacao">Alimentação</option>
                <option value="social">Convívio Social</option>
              </select>
              <select
                value={form.frequencia}
                onChange={(e) => setForm({ ...form, frequencia: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
              >
                <option value="diaria">Meta Diária</option>
                <option value="semanal">Meta Semanal</option>
              </select>
            </div>
            <input
              value={form.criterio_mensuracao}
              onChange={(e) => setForm({ ...form, criterio_mensuracao: e.target.value })}
              placeholder="Como vamos observar/medir? (ex.: fez com 1 lembrete)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
            />
            <button
              type="submit"
              disabled={salvando}
              className="w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2 text-[11px] font-extrabold text-white"
            >
              {salvando ? "Salvando..." : "Salvar Meta de Autonomia"}
            </button>
          </form>
        </div>
      )}

      {metasAluno.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-3 text-center text-[11px] text-slate-500">
          Nenhuma meta de autonomia cadastrada ainda. Toque em <strong>Adicionar</strong> para escolher sugestões prontas.
        </p>
      ) : (
        <div className="space-y-2">
          {metasAluno.map((m) => {
            const feitaHoje = m.concluida_hoje_em === hojeIso;
            const apoioInfo = APOIO_LABELS[m.nivel_apoio_atual] || APOIO_LABELS.com_lembrete;
            return (
              <div
                key={m.id}
                className={`rounded-xl border p-3 transition ${
                  feitaHoje
                    ? "border-emerald-400 bg-emerald-50/55"
                    : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-white px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-[#1B3A36] border border-emerald-200">
                        {CAT_LABELS[m.categoria] || "Autonomia"}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {m.frequencia === "semanal" ? "Semanal" : "Diária"} • {m.total_conclusoes || 0}x
                      </span>
                    </div>
                    <p className="font-extrabold text-[#1F3F7A] leading-snug">{m.titulo}</p>
                    {m.criterio_mensuracao && (
                      <p className="text-[10.5px] text-slate-600">{m.criterio_mensuracao}</p>
                    )}
                  </div>

                  {!somenteLeitura && (
                    <button
                      type="button"
                      onClick={() => toggleFeitaHoje(m)}
                      className={`shrink-0 cursor-pointer rounded-xl px-2.5 py-1.5 text-[10.5px] font-extrabold transition ${
                        feitaHoje
                          ? "bg-emerald-700 text-white"
                          : "border border-emerald-300 bg-white text-[#1B3A36] hover:bg-emerald-50"
                      }`}
                    >
                      {feitaHoje ? "✓ Feito hoje" : "Marcar hoje"}
                    </button>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3 w-3 text-slate-400" />
                    {somenteLeitura ? (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${apoioInfo.cls}`}>
                        {apoioInfo.label}
                      </span>
                    ) : (
                      <select
                        value={m.nivel_apoio_atual || "com_lembrete"}
                        onChange={(e) => alterarNivelApoio(m, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-[#1F3F7A]"
                      >
                        <option value="independente">Fez sozinho(a)</option>
                        <option value="com_lembrete">Com lembrete visual</option>
                        <option value="com_ajuda_parcial">Com ajuda parcial</option>
                        <option value="em_treino">Em treino guiado</option>
                      </select>
                    )}
                  </div>

                  {!somenteLeitura && (
                    <button
                      type="button"
                      onClick={() => removerMeta(m.id)}
                      className="cursor-pointer text-slate-400 hover:text-rose-600"
                      title="Remover meta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {concluidasHoje > 0 && (
        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[10.5px] font-bold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          Cada passo de autonomia registrado hoje conta para a evolução e o acompanhamento da equipe!
        </div>
      )}
    </section>
  );
}
