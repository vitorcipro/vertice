"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BrainCircuit,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeMarkdown } from "@/components/vertice-markdown";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface CuradoriaProps {
  usuarioAtualId: string;
  alunos: Array<{ id: string; nome: string; condicao_hipotese?: string }>;
  feedbacksIniciais: any[];
  memoriasIniciais: any[];
  ragInicial: any[];
  microlicoesIniciais: any[];
}

export function CuradoriaIaClient({
  usuarioAtualId,
  alunos,
  feedbacksIniciais,
  memoriasIniciais,
  ragInicial,
  microlicoesIniciais,
}: CuradoriaProps) {
  const router = useRouter();
  const [aba, setAba] = useState<"feedbacks" | "memorias" | "rag" | "microlicoes">("feedbacks");
  const [feedbacks, setFeedbacks] = useState<any[]>(feedbacksIniciais);
  const [memorias, setMemorias] = useState<any[]>(memoriasIniciais);
  const [ragList, setRagList] = useState<any[]>(ragInicial);
  const [microList, setMicroList] = useState<any[]>(microlicoesIniciais);
  const [toast, setToast] = useState<string | null>(null);

  // Correção de feedback
  const [correcaoId, setCorrecaoId] = useState<string | null>(null);
  const [correcaoTexto, setCorrecaoTexto] = useState("");

  // Nova Memória Viva da criança
  const [novaMem, setNovaMem] = useState({
    aluno_id: alunos[0]?.id || "",
    tipo: "funcionou",
    resumo: "",
    visivel_escola: true,
  });

  // Novo padrão RAG Anonimizado
  const [novoRag, setNovoRag] = useState({
    titulo: "",
    categoria: "rotina_casa",
    publico_alvo: "todos",
    palavras_chave: "",
    padrao_observado: "",
    orientacao_validada: "",
  });

  // Nova Micro-lição / Livro / Vídeo
  const [novaMicro, setNovaMicro] = useState({
    titulo: "",
    subtitulo: "",
    tipo: "micro_licao",
    publico_alvo: "pai",
    tempo_leitura_min: 2,
    tags: "",
    conteudo_md: "",
    url_externa: "",
  });

  const alunosMap = useMemo(() => new Map(alunos.map((a) => [a.id, a.nome])), [alunos]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSalvarCorrecao(fb: any) {
    if (!correcaoTexto.trim()) return;
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("ia_feedbacks")
      .update({
        correcao_profissional: correcaoTexto.trim(),
        status_curadoria: "revisado",
        curado_por: usuarioAtualId,
        curado_em: new Date().toISOString(),
      })
      .eq("id", fb.id);

    // Salvar como Memória Viva prioritária daquela criança!
    if (fb.aluno_id) {
      const { data: memIns } = await supabase
        .from("ia_memoria_crianca")
        .insert({
          aluno_id: fb.aluno_id,
          tipo: "correcao_clinica",
          resumo: correcaoTexto.trim(),
          origem: "curadoria_profissional",
          visivel_escola: fb.papel === "professor",
          criado_por: usuarioAtualId,
        })
        .select("*")
        .single();
      if (memIns) setMemorias((prev) => [memIns, ...prev]);
    }

    setFeedbacks((prev) =>
      prev.map((x) =>
        x.id === fb.id
          ? { ...x, correcao_profissional: correcaoTexto.trim(), status_curadoria: "revisado" }
          : x
      )
    );
    setCorrecaoId(null);
    setCorrecaoTexto("");
    notify("Correção clínica salva na Memória Viva da criança!");
    router.refresh();
  }

  function prepararPromocaoRag(fb: any) {
    setNovoRag({
      titulo: `Padrão validado — ${(fb.pergunta_usuario || "Orientação").slice(0, 50)}`,
      categoria: fb.papel === "professor" ? "leitura_dua" : "rotina_casa",
      publico_alvo: ["pai", "professor", "aluno"].includes(fb.papel) ? fb.papel : "todos",
      palavras_chave: "rotina, pausa, apoio",
      padrao_observado: "Padrão anonimizado (remova qualquer nome ou dado pessoal antes de salvar).",
      orientacao_validada: (fb.correcao_profissional || fb.resposta_ia || "").replace(/\*\*/g, "").slice(0, 500),
    });
    setAba("rag");
    notify("Preenchido na aba Base Curada (RAG) — revise para garantir 100% anonimato!");
  }

  async function handleAdicionarMemoria(e: React.FormEvent) {
    e.preventDefault();
    if (!novaMem.aluno_id || !novaMem.resumo.trim()) return;
    const supabase = createVerticeBrowserClient();
    const { data, error } = await supabase
      .from("ia_memoria_crianca")
      .insert({
        aluno_id: novaMem.aluno_id,
        tipo: novaMem.tipo,
        resumo: novaMem.resumo.trim(),
        origem: "curadoria_profissional",
        visivel_escola: novaMem.visivel_escola,
        criado_por: usuarioAtualId,
      })
      .select("*")
      .single();
    if (!error && data) {
      setMemorias((prev) => [data, ...prev]);
      setNovaMem({ ...novaMem, resumo: "" });
      notify("Memória Viva adicionada para a criança!");
    }
  }

  async function handleRemoverMemoria(id: string) {
    setMemorias((prev) => prev.filter((m) => m.id !== id));
    const supabase = createVerticeBrowserClient();
    await supabase.from("ia_memoria_crianca").update({ ativo: false }).eq("id", id);
    notify("Memória desativada.");
  }

  async function handleAdicionarRag(e: React.FormEvent) {
    e.preventDefault();
    if (!novoRag.titulo.trim() || !novoRag.orientacao_validada.trim()) return;
    const supabase = createVerticeBrowserClient();
    const kws = novoRag.palavras_chave
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const { data, error } = await supabase
      .from("base_conhecimento_curada")
      .insert({
        titulo: novoRag.titulo.trim(),
        categoria: novoRag.categoria,
        publico_alvo: novoRag.publico_alvo,
        palavras_chave: kws,
        padrao_observado: novoRag.padrao_observado.trim() || novoRag.titulo.trim(),
        orientacao_validada: novoRag.orientacao_validada.trim(),
        validado_por: usuarioAtualId,
        ativo: true,
      })
      .select("*")
      .single();
    if (!error && data) {
      setRagList((prev) => [data, ...prev]);
      setNovoRag({
        titulo: "",
        categoria: "rotina_casa",
        publico_alvo: "todos",
        palavras_chave: "",
        padrao_observado: "",
        orientacao_validada: "",
      });
      notify("Padrão anonimizado adicionado à Base Curada (RAG)!");
    }
  }

  async function handleAdicionarMicrolicao(e: React.FormEvent) {
    e.preventDefault();
    if (!novaMicro.titulo.trim() || !novaMicro.conteudo_md.trim()) return;
    const supabase = createVerticeBrowserClient();
    const tags = novaMicro.tags
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const { data, error } = await supabase
      .from("microlicoes")
      .insert({
        titulo: novaMicro.titulo.trim(),
        subtitulo: novaMicro.subtitulo.trim() || null,
        tipo: novaMicro.tipo,
        publico_alvo: novaMicro.publico_alvo,
        tempo_leitura_min: Number(novaMicro.tempo_leitura_min || 2),
        tags,
        conteudo_md: novaMicro.conteudo_md.trim(),
        url_externa: novaMicro.url_externa.trim() || null,
        criado_por: usuarioAtualId,
        ativo: true,
      })
      .select("*")
      .single();
    if (!error && data) {
      setMicroList((prev) => [data, ...prev]);
      setNovaMicro({
        titulo: "",
        subtitulo: "",
        tipo: "micro_licao",
        publico_alvo: "pai",
        tempo_leitura_min: 2,
        tags: "",
        conteudo_md: "",
        url_externa: "",
      });
      notify("Micro-lição publicada no App Mobile!");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* Cabeçalho */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-6 w-6 text-[#1F3F7A]" />
            <h1 className="text-2xl font-bold text-[#1F3F7A]">
              Evolução da IA — Memória Viva, Curadoria &amp; Trilhas
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Ciclo contínuo em 3 camadas dentro da LGPD: Memória Viva individual, Feedback 👍/👎 com correção clínica e Base Curada (RAG 100% anonimizado).
          </p>
        </div>
        <Link
          href="/profissional/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Painel
        </Link>
      </header>

      {/* Abas */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "feedbacks", label: `Feedbacks 👍/👎 (${feedbacks.length})` },
          { id: "memorias", label: `Memória Viva das Crianças (${memorias.length})` },
          { id: "rag", label: `Base Curada RAG Anonimizada (${ragList.length})` },
          { id: "microlicoes", label: `Trilhas & Micro-lições (${microList.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setAba(t.id as typeof aba)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
              aba === t.id
                ? "bg-[#1F3F7A] text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-[#EAF2FB]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ABA 1: FEEDBACKS 👍/👎 */}
      {aba === "feedbacks" && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          {feedbacks.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Nenhum feedback enviado ainda. Assim que pais ou professores clicarem em 👍/👎 nas respostas da IA no Mobile, eles aparecerão aqui para curadoria.
            </p>
          ) : (
            feedbacks.map((fb) => (
              <div
                key={fb.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        fb.avaliacao === "funcionou"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {fb.avaliacao === "funcionou" ? (
                        <ThumbsUp className="h-3 w-3" />
                      ) : (
                        <ThumbsDown className="h-3 w-3" />
                      )}
                      {fb.avaliacao === "funcionou" ? "Funcionou" : "Não ajudou"}
                    </span>
                    <span className="font-bold text-[#1F3F7A]">
                      {fb.aluno_id ? alunosMap.get(fb.aluno_id) || "Criança" : "Geral"} • {fb.papel}
                    </span>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                    {fb.status_curadoria}
                  </span>
                </div>

                {fb.pergunta_usuario && (
                  <p className="text-slate-600">
                    <strong>Pergunta:</strong> {fb.pergunta_usuario}
                  </p>
                )}
                <div className="rounded-lg bg-white p-2.5 text-slate-700 border border-slate-200">
                  <p className="mb-1 text-[11px] font-bold text-[#1F3F7A]">Resposta da IA:</p>
                  <VerticeMarkdown content={fb.resposta_ia.slice(0, 420) + (fb.resposta_ia.length > 420 ? "..." : "")} />
                </div>

                {fb.correcao_profissional && (
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-900 border border-emerald-200">
                    <p className="mb-1 text-[11px] font-bold text-emerald-800">Correção Clínica (na Memória Viva):</p>
                    <VerticeMarkdown content={fb.correcao_profissional} />
                  </div>
                )}

                {correcaoId === fb.id ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      rows={2}
                      value={correcaoTexto}
                      onChange={(e) => setCorrecaoTexto(e.target.value)}
                      placeholder="Escreva a orientação correta para a IA lembrar nos próximos atendimentos desta criança..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSalvarCorrecao(fb)}
                        className="cursor-pointer rounded-lg bg-[#1F3F7A] px-3 py-1.5 font-bold text-white"
                      >
                        Salvar na Memória Viva
                      </button>
                      <button
                        type="button"
                        onClick={() => setCorrecaoId(null)}
                        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-600"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCorrecaoId(fb.id);
                        setCorrecaoTexto(fb.correcao_profissional || "");
                      }}
                      className="cursor-pointer rounded-lg border border-[#1F3F7A]/30 bg-white px-3 py-1.5 font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                    >
                      Corrigir / Ensinar Memória da Criança
                    </button>
                    <button
                      type="button"
                      onClick={() => prepararPromocaoRag(fb)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1F3F7A] px-3 py-1.5 font-bold text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
                      Promover para Base Curada (RAG Anonimizado)
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {/* ABA 2: MEMÓRIA VIVA DAS CRIANÇAS */}
      {aba === "memorias" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form
            onSubmit={handleAdicionarMemoria}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs"
          >
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#1F3F7A]">
              <Plus className="h-4 w-4" />
              Registrar Aprendizado Individual
            </h2>
            <p className="text-[11px] text-slate-500">
              Injetado automaticamente na IA apenas quando o assunto for esta criança (isolamento LGPD).
            </p>
            <select
              value={novaMem.aluno_id}
              onChange={(e) => setNovaMem({ ...novaMem, aluno_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
            >
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <select
              value={novaMem.tipo}
              onChange={(e) => setNovaMem({ ...novaMem, tipo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
            >
              <option value="funcionou">Funcionou na prática</option>
              <option value="nao_funcionou">Não funcionou (evitar)</option>
              <option value="gatilho">Gatilho sensorial / comportamental</option>
              <option value="estrategia_preferida">Estratégia preferida</option>
              <option value="correcao_clinica">Diretriz clínica da responsável</option>
            </select>
            <textarea
              required
              rows={3}
              value={novaMem.resumo}
              onChange={(e) => setNovaMem({ ...novaMem, resumo: e.target.value })}
              placeholder="Ex.: Pausa de 5 min com fone abafador reduziu crise de transição 3 vezes."
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
            <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={novaMem.visivel_escola}
                onChange={(e) => setNovaMem({ ...novaMem, visivel_escola: e.target.checked })}
                className="h-4 w-4 accent-[#1F3F7A]"
              />
              Pode ser usada também no contexto IA da Escola
            </label>
            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-bold text-white"
            >
              Salvar na Memória Viva
            </button>
          </form>

          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs lg:col-span-2">
            <h2 className="text-sm font-bold text-[#1F3F7A]">Memórias Ativas ({memorias.length})</h2>
            {memorias.map((m) => (
              <div
                key={m.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#1F3F7A]">
                      {alunosMap.get(m.aluno_id) || "Criança"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        m.tipo === "nao_funcionou"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {m.tipo}
                    </span>
                    <span className="text-[10px] text-slate-400">Origem: {m.origem}</span>
                  </div>
                  <div className="mt-1 text-slate-700"><VerticeMarkdown content={m.resumo || ""} /></div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoverMemoria(m.id)}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Desativar memória"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* ABA 3: BASE CURADA (RAG ANONIMIZADO) */}
      {aba === "rag" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form
            onSubmit={handleAdicionarRag}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs"
          >
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1F3F7A]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Novo Padrão RAG (100% Anonimizado)
            </div>
            <p className="text-[11px] text-slate-500">
              Nunca coloque nomes de crianças ou famílias aqui. Este conhecimento melhora a IA para toda a rede com segurança LGPD.
            </p>
            <input
              required
              value={novoRag.titulo}
              onChange={(e) => setNovoRag({ ...novoRag, titulo: e.target.value })}
              placeholder="Título do padrão"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={novoRag.categoria}
                onChange={(e) => setNovoRag({ ...novoRag, categoria: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 font-semibold"
              >
                <option value="rotina_casa">Rotina Casa</option>
                <option value="sensorial">Sensorial</option>
                <option value="transicao">Transição</option>
                <option value="leitura_dua">Leitura / DUA</option>
                <option value="comunicacao_caa">Comunicação CAA</option>
                <option value="autorregulacao">Autorregulação</option>
              </select>
              <select
                value={novoRag.publico_alvo}
                onChange={(e) => setNovoRag({ ...novoRag, publico_alvo: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 font-semibold"
              >
                <option value="todos">Todos</option>
                <option value="pai">Família</option>
                <option value="professor">Escola</option>
                <option value="profissional">Profissional</option>
              </select>
            </div>
            <input
              value={novoRag.palavras_chave}
              onChange={(e) => setNovoRag({ ...novoRag, palavras_chave: e.target.value })}
              placeholder="Palavras-chave (ex.: barulho, pausa, fone, recreio)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <textarea
              rows={2}
              value={novoRag.padrao_observado}
              onChange={(e) => setNovoRag({ ...novoRag, padrao_observado: e.target.value })}
              placeholder="Padrão observado (anonimizado)..."
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
            <textarea
              required
              rows={3}
              value={novoRag.orientacao_validada}
              onChange={(e) => setNovoRag({ ...novoRag, orientacao_validada: e.target.value })}
              placeholder="Orientação prática validada pela equipe clínica..."
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-bold text-white"
            >
              Salvar na Base RAG Anonimizada
            </button>
          </form>

          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs lg:col-span-2">
            <h2 className="text-sm font-bold text-[#1F3F7A]">
              Padrões Validados Ativos ({ragList.length})
            </h2>
            {ragList.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#1F3F7A]">{r.titulo}</span>
                  <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-bold text-[#1F3F7A]">
                    {r.categoria} • {r.publico_alvo}
                  </span>
                </div>
                <div className="text-slate-700"><VerticeMarkdown content={r.orientacao_validada || ""} /></div>
                {Array.isArray(r.palavras_chave) && r.palavras_chave.length > 0 && (
                  <p className="text-[10px] text-slate-500">
                    Gatilhos RAG: {r.palavras_chave.join(", ")}
                  </p>
                )}
              </div>
            ))}
          </section>
        </div>
      )}

      {/* ABA 4: MICRO-LIÇÕES, LIVROS & VÍDEOS */}
      {aba === "microlicoes" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form
            onSubmit={handleAdicionarMicrolicao}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs"
          >
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#1F3F7A]">
              <BookOpen className="h-4 w-4" />
              Publicar Micro-lição / Livro / Vídeo
            </h2>
            <input
              required
              value={novaMicro.titulo}
              onChange={(e) => setNovaMicro({ ...novaMicro, titulo: e.target.value })}
              placeholder="Título *"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <input
              value={novaMicro.subtitulo}
              onChange={(e) => setNovaMicro({ ...novaMicro, subtitulo: e.target.value })}
              placeholder="Subtítulo curto"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={novaMicro.tipo}
                onChange={(e) => setNovaMicro({ ...novaMicro, tipo: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 font-semibold"
              >
                <option value="micro_licao">Micro-lição (2 min)</option>
                <option value="sinal_comportamento">Sinais de Comportamento</option>
                <option value="livro">Livro Validado</option>
                <option value="video">Vídeo / Guia</option>
                <option value="historia_aluno">História Curta (Aluno)</option>
              </select>
              <select
                value={novaMicro.publico_alvo}
                onChange={(e) => setNovaMicro({ ...novaMicro, publico_alvo: e.target.value })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 font-semibold"
              >
                <option value="pai">Família / Pais</option>
                <option value="professor">Escola / Professor</option>
                <option value="aluno">Aluno</option>
                <option value="todos">Pais e Escola</option>
              </select>
            </div>
            <input
              value={novaMicro.tags}
              onChange={(e) => setNovaMicro({ ...novaMicro, tags: e.target.value })}
              placeholder="Tags (ex.: sensorial, transicao, caa, leitura)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <input
              value={novaMicro.url_externa}
              onChange={(e) => setNovaMicro({ ...novaMicro, url_externa: e.target.value })}
              placeholder="Link externo (opcional — livro/vídeo)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <textarea
              required
              rows={4}
              value={novaMicro.conteudo_md}
              onChange={(e) => setNovaMicro({ ...novaMicro, conteudo_md: e.target.value })}
              placeholder="Conteúdo prático em Markdown (negrito e passos curtos)..."
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-bold text-white"
            >
              Publicar no App Mobile
            </button>
          </form>

          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs lg:col-span-2">
            <h2 className="text-sm font-bold text-[#1F3F7A]">
              Conteúdos Publicados ({microList.length})
            </h2>
            {microList.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#1F3F7A]">{m.titulo}</span>
                  <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-bold text-[#1F3F7A]">
                    {m.tipo} • {m.publico_alvo}
                  </span>
                </div>
                {m.subtitulo && <p className="mt-0.5 text-slate-600">{m.subtitulo}</p>}
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
