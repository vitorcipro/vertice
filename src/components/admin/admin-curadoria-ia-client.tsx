"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminCuradoriaIaProps {
  itensIniciais: any[];
  feedbacksIniciais: any[];
}

export function AdminCuradoriaIaClient({
  itensIniciais,
  feedbacksIniciais,
}: AdminCuradoriaIaProps) {
  const router = useRouter();
  const [itens, setItens] = useState<any[]>(itensIniciais);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    titulo: "",
    categoria: "Educação Inclusiva / DUA",
    publico_alvo: "todos",
    palavras_chave: "",
    fonte_referencia: "Resolução CNE/CP nº 1/2026 & Parecer CNE/CP nº 50/2023",
    conteudo: "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleAdicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!form.titulo.trim() || !form.conteudo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const kws = form.palavras_chave
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const { data, error } = await supabase
        .from("base_conhecimento_rag")
        .insert({
          titulo: form.titulo.trim(),
          categoria: form.categoria,
          publico_alvo: form.publico_alvo,
          palavras_chave: kws,
          fonte_referencia: form.fonte_referencia.trim() || "Comitê Técnico Vértice",
          conteudo: form.conteudo.trim(),
          ativo: true,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao salvar na Base RAG: " + error.message);
        return;
      }

      if (data) setItens((prev) => [data, ...prev]);
      setForm({
        titulo: "",
        categoria: "Educação Inclusiva / DUA",
        publico_alvo: "todos",
        palavras_chave: "",
        fonte_referencia: "Resolução CNE/CP nº 1/2026 & Parecer CNE/CP nº 50/2023",
        conteudo: "",
      });
      notify("Diretriz científica adicionada à Base RAG da Vértice!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivo(item: any) {
    const novo = !item.ativo;
    setItens((prev) => prev.map((x) => (x.id === item.id ? { ...x, ativo: novo } : x)));
    const supabase = createVerticeBrowserClient();
    await supabase.from("base_conhecimento_rag").update({ ativo: novo }).eq("id", item.id);
    notify(novo ? "Item ativado na RAG." : "Item pausado na RAG.");
  }

  async function removerItem(id: string) {
    if (!confirm("Remover esta diretriz da Base RAG?")) return;
    setItens((prev) => prev.filter((x) => x.id !== id));
    const supabase = createVerticeBrowserClient();
    await supabase.from("base_conhecimento_rag").delete().eq("id", id);
    notify("Diretriz removida.");
  }

  const positivos = feedbacksIniciais.filter((f) => f.avaliacao === "funcionou").length;
  const negativos = feedbacksIniciais.filter((f) => f.avaliacao === "nao_funcionou").length;

  return (
    <div className="min-h-screen bg-[#F3F5F8] p-4 sm:p-6 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      <div className="mx-auto max-w-[1360px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1F3F7A] p-5 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 font-extrabold text-white hover:bg-white/25"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar ao /admin
            </Link>
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold">
                <Sparkles className="h-5 w-5 text-[#E9A80B]" />
                Curadoria IA &amp; Base RAG (Governança Vértice)
              </h1>
              <p className="text-[11px] text-blue-100">
                Centralizada no Admin em conformidade com a Resolução CNE/CP nº 1/2026 (MEC — Diretrizes de IA na Educação).
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <span className="rounded-xl bg-emerald-500/20 px-3 py-1.5 font-extrabold text-emerald-100">
              {itens.filter((i) => i.ativo !== false).length} diretrizes ativas
            </span>
            <span className="rounded-xl bg-white/15 px-3 py-1.5 font-extrabold text-white">
              Feedbacks: 👍 {positivos} • 👎 {negativos}
            </span>
          </div>
        </div>

        {/* Painel de Conformidade — Resolução CNE/CP nº 1/2026 */}
        <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-[#1F3F7A]">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-extrabold">
              Salvaguardas Obrigatórias — Resolução CNE/CP nº 1/2026 (D.O.U. 12/11/2026)
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4 text-[11px]">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-extrabold text-[#1F3F7A]">1. Proteção por Etapa</p>
              <p className="mt-1 text-slate-600">
                Ed. Infantil: uso de IA por crianças proibido. 1º ao 5º ano: vedada IA generativa/conversacional autônoma. 6º ao 9º ano: apenas com mediação docente.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-extrabold text-[#1F3F7A]">2. Regência Humana</p>
              <p className="mt-1 text-slate-600">
                IA nunca fecha diagnóstico, nunca substitui o professor/especialista e nunca atribui notas ou valida em bloco sem decisão humana.
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
              <p className="flex items-center gap-1 font-extrabold text-rose-800">
                <AlertTriangle className="h-3.5 w-3.5" /> 3. Práticas Vedadas
              </p>
              <p className="mt-1 text-slate-700">
                Proibidas: inferência automatizada de emoções, pontuação social, vigilância biométrica e publicidade com dados escolares.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
              <p className="font-extrabold text-emerald-900">4. Governança RAG</p>
              <p className="mt-1 text-slate-700">
                Apenas o Comitê Técnico Vértice (Admin) publica evidências científicas na RAG; dados de crianças nunca treinam modelos de terceiros.
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form
            onSubmit={handleAdicionar}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
              <Plus className="h-4 w-4 text-[#5A94D4]" />
              Nova Diretriz Científica na RAG
            </h3>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Título *</label>
              <input
                required
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ex.: Protocolo de adaptação DUA sem sobrecarga"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Categoria</label>
                <input
                  value={form.categoria}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Público-Alvo</label>
                <select
                  value={form.publico_alvo}
                  onChange={(e) => setForm({ ...form, publico_alvo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="todos">Todos</option>
                  <option value="profissional">Clínica / Profissional</option>
                  <option value="professor">Escola / Professores</option>
                  <option value="pai">Família / Pais</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Palavras-chave (separadas por vírgula)
              </label>
              <input
                value={form.palavras_chave}
                onChange={(e) => setForm({ ...form, palavras_chave: e.target.value })}
                placeholder="ex.: dua, pei, sobrecarga, rotina, pausa"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Fonte / Referência Legal ou Científica</label>
              <input
                value={form.fonte_referencia}
                onChange={(e) => setForm({ ...form, fonte_referencia: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Diretriz / Conteúdo *</label>
              <textarea
                required
                rows={4}
                value={form.conteudo}
                onChange={(e) => setForm({ ...form, conteudo: e.target.value })}
                placeholder="Escreva a orientação baseada em evidências que a IA deve considerar..."
                className="w-full rounded-xl border border-slate-200 p-3"
              />
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-extrabold text-white hover:opacity-95"
            >
              {salvando ? "Salvando..." : "Publicar na Base RAG"}
            </button>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2 space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A]">
              <BookOpen className="h-4 w-4 text-[#5A94D4]" />
              Diretrizes Cadastradas ({itens.length})
            </h3>

            {itens.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-slate-400">
                Nenhuma diretriz cadastrada na Base RAG ainda.
              </p>
            ) : (
              <div className="space-y-2.5">
                {itens.map((it) => (
                  <div
                    key={it.id}
                    className={`rounded-xl border p-3.5 ${
                      it.ativo === false
                        ? "border-slate-200 bg-slate-50 opacity-65"
                        : "border-[#5A94D4]/30 bg-[#EAF2FB]/25"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#1F3F7A] px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-white">
                            {it.publico_alvo || "todos"}
                          </span>
                          <span className="text-[10.5px] font-bold text-[#5A94D4]">
                            {it.categoria}
                          </span>
                        </div>
                        <p className="mt-1 font-extrabold text-[#1F3F7A]">{it.titulo}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => alternarAtivo(it)}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                            it.ativo === false
                              ? "bg-slate-200 text-slate-600"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {it.ativo === false ? "Pausado" : "Ativo"}
                        </button>
                        <button
                          type="button"
                          onClick={() => removerItem(it.id)}
                          className="cursor-pointer rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                          title="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-[11px] leading-relaxed text-slate-700">
                      {it.conteudo}
                    </p>
                    {it.fonte_referencia && (
                      <p className="mt-1.5 text-[10px] text-slate-500">
                        Fonte: <strong>{it.fonte_referencia}</strong>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
