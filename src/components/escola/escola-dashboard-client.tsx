"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileSearch,
  Layers,
  ClipboardCheck,
  Users,
  Plus,
  ShieldCheck,
  Sparkles,
  BookOpen,
  ArrowRight,
  X,
  CheckCircle2,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { nomePapelLegivel } from "@/lib/vertice-auth-helpers";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaDashboardProps {
  userId: string;
  perfil: any;
  isGestor: boolean;
  minhasTurmasNomes: string[];
  alunos: any[];
  estudosCaso: any[];
  paees: any[];
  peis: any[];
  atividadesBncc: any[];
}

export function EscolaDashboardClient({
  userId,
  perfil,
  isGestor,
  minhasTurmasNomes,
  alunos,
  estudosCaso,
  paees,
  peis,
  atividadesBncc,
}: EscolaDashboardProps) {
  const router = useRouter();
  const userTipo = perfil?.tipo || "professor";

  const [modalNovoEstudante, setModalNovoEstudante] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    nome: "",
    ano_escolar: "4º Ano - Ensino Fundamental",
    responsavel_1: "",
    responsavel_1_parentesco: "Mãe",
    condicao_hipotese: "",
    possui_laudo: false,
    observacao_inicial: "",
  });

  const estudoMap = new Map(estudosCaso.map((e) => [e.aluno_id, e]));
  const paeeMap = new Map(paees.map((p) => [p.aluno_id, p]));
  const peiMap = new Map(peis.map((p) => [p.aluno_id, p]));

  const bnccAguardandoCoord = atividadesBncc.filter(
    (b) => !b.validado_coordenacao_em && b.status_auditoria !== "aprovado"
  ).length;

  async function handleCadastrarEstudante(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nome.trim() || !isGestor) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data: novoAluno, error } = await supabase
        .from("alunos")
        .insert({
          nome: form.nome.trim(),
          ano_escolar: form.ano_escolar.trim() || "Ensino Fundamental",
          escola: perfil?.escola_nome || "Unidade Escolar Vértice",
          escola_id: perfil?.escola_id || "22222222-2222-2222-2222-222222222201",
          responsavel_1: form.responsavel_1.trim() || "Família / Responsável",
          responsavel_1_parentesco: form.responsavel_1_parentesco || "Responsável Legal",
          condicao_hipotese:
            form.condicao_hipotese.trim() ||
            (form.possui_laudo
              ? "Em acompanhamento pedagógico"
              : "Em investigação pedagógica (NT MEC 04/2014)"),
          possui_laudo: form.possui_laudo,
          via_entrada: "escola",
          criado_por: userId || null,
          progresso_metas_atual: 0,
        })
        .select("id")
        .single();

      if (error || !novoAluno) {
        alert("Erro ao cadastrar estudante: " + (error?.message || "verifique as permissões."));
        return;
      }

      await Promise.all([
        supabase.from("vinculos_acesso").insert({
          aluno_id: novoAluno.id,
          usuario_id: userId,
          papel_vinculo: ["diretor_escola", "coordenador_escola"].includes(userTipo)
            ? userTipo
            : "coordenador_escola",
          ativo: true,
        }),
        supabase.from("estudos_caso_aluno").insert({
          aluno_id: novoAluno.id,
          escola_id: perfil?.escola_id || "22222222-2222-2222-2222-222222222201",
          historico_escolar: form.observacao_inicial.trim() || "",
          status: "em_elaboracao",
          atualizado_por: userId,
          atualizado_por_nome: perfil?.nome_completo || "Equipe Escolar",
        }),
      ]);

      setModalNovoEstudante(false);
      setForm({
        nome: "",
        ano_escolar: "4º Ano - Ensino Fundamental",
        responsavel_1: "",
        responsavel_1_parentesco: "Mãe",
        condicao_hipotese: "",
        possui_laudo: false,
        observacao_inicial: "",
      });
      setToast("Estudante cadastrado e Estudo de Caso iniciado!");
      setTimeout(() => setToast(null), 3500);
      router.push(`/escola/estudantes/${novoAluno.id}`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Faixa Normativa */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-[#EAF2FB]/70 p-5 shadow-2xs">
        <div className="max-w-3xl space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B3A36] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-200">
              <ShieldCheck className="h-3 w-3" /> Nota Técnica MEC nº 04/2014 &amp; Decreto 12.773/2025
            </span>
            <span className="text-[11px] font-bold text-[#1B3A36]">
              Seu perfil: {nomePapelLegivel(userTipo)}
            </span>
            {!isGestor && minhasTurmasNomes.length > 0 && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-900">
                Turmas vinculadas: {minhasTurmasNomes.join(" • ")}
              </span>
            )}
          </div>
          <h2 className="text-base font-extrabold text-[#1B3A36]">
            {isGestor
              ? "Fluxo Pedagógico Coletivo: Estudo de Caso → PAEE (AEE) → PEI"
              : "Acompanhamento Pedagógico dos Seus Estudantes"}
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            {isGestor
              ? "O estudo de caso pedagógico, o atendimento no AEE e a elaboração do PEI não exigem laudo médico prévio. A coordenação e direção gerenciam turmas, equipe e convites na aba Estudantes, Turmas & PEI."
              : "Você visualiza exclusivamente os estudantes alocados às suas turmas pela coordenação escolar (privacidade LGPD Art. 14). Abra a pasta de cada estudante para consultar o Resumo Rápido, colaborar no Estudo de Caso/PEI e adaptar atividades."}
          </p>
        </div>

        {isGestor && (
          <button
            type="button"
            onClick={() => setModalNovoEstudante(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1B3A36] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
          >
            <Plus className="h-4 w-4 text-emerald-300" />
            Cadastrar Estudante (c/ ou s/ laudo)
          </button>
        )}
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <Users className="h-3.5 w-3.5 text-[#2D6A4F]" />{" "}
            {isGestor ? "Estudantes Inclusivos" : "Meus Estudantes"}
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1B3A36]">{alunos.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {alunos.filter((a) => !a.possui_laudo).length} sem laudo prévio (NT 04/2014)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <FileSearch className="h-3.5 w-3.5 text-indigo-600" /> Estudos de Caso
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">{estudosCaso.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">Base pedagógica (4 olhares)</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <Layers className="h-3.5 w-3.5 text-emerald-600" /> PAEE (Sala de Recursos)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-800">{paees.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {paees.filter((p) => p.necessita_apoio_escolar).length} com Apoio Escolar
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <ClipboardCheck className="h-3.5 w-3.5 text-amber-600" /> PEIs &amp; Adaptações
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1B3A36]">{peis.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {bnccAguardandoCoord} atividade(s) aguardando coordenação
          </p>
        </div>
      </div>

      {/* Cards dos Estudantes */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#1B3A36]">
              {isGestor
                ? `Pastas Pedagógicas dos Estudantes (${alunos.length})`
                : `Meus Estudantes Alocados (${alunos.length})`}
            </h3>
            <p className="text-xs text-slate-500">
              Abra qualquer estudante para acessar Resumo Rápido, Estudo de Caso, PAEE, PEI, Atividades DUA e Rede Clínica.
            </p>
          </div>
          {isGestor && (
            <Link
              href="/escola/estudantes?aba=equipe"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-[#1B3A36] hover:bg-emerald-100"
            >
              Gerenciar Turmas, Equipe &amp; Convites →
            </Link>
          )}
        </div>

        {alunos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
            <BookOpen className="mx-auto mb-2 h-7 w-7 text-slate-300" />
            <p className="font-bold text-slate-700">
              {isGestor
                ? "Nenhum estudante vinculado à sua escola ainda."
                : "Nenhum estudante alocado às suas turmas no momento."}
            </p>
            <p className="mt-1">
              {isGestor
                ? "Cadastre um estudante acima (com ou sem laudo médico) ou aceite um convite de família."
                : "Assim que a coordenação pedagógica vincular você a uma turma, seus estudantes aparecerão aqui automaticamente."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {alunos.map((al) => {
              const est = estudoMap.get(al.id);
              const paee = paeeMap.get(al.id);
              const pei = peiMap.get(al.id);

              return (
                <div
                  key={al.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/55 p-4 transition hover:border-emerald-300 hover:bg-white"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {al.foto_url ? (
                          <img
                            src={al.foto_url}
                            alt={al.nome}
                            className="h-10 w-10 shrink-0 rounded-full border border-emerald-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-extrabold text-[#1B3A36]">
                            {String(al.nome || "A").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <h4 className="text-sm font-extrabold text-[#1B3A36]">{al.nome}</h4>
                          <p className="text-[11px] text-slate-500">
                            {al.ano_escolar || "Ensino Regular"} •{" "}
                            {al.condicao_hipotese || "Em acompanhamento pedagógico"}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          al.possui_laudo === false
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {al.possui_laudo === false ? "Sem laudo (NT 04/2014)" : "Com laudo"}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          est ? "bg-indigo-100 text-indigo-800" : "bg-slate-200/70 text-slate-500"
                        }`}
                      >
                        1. Estudo de Caso:{" "}
                        {est ? (est.status === "concluido" ? "Concluído" : "Em elaboração") : "Iniciar"}
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          paee ? "bg-emerald-100 text-emerald-800" : "bg-slate-200/70 text-slate-500"
                        }`}
                      >
                        2. PAEE: {paee ? "Ativo" : "Pendente"}
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          pei ? "bg-[#EAF2FB] text-[#1F3F7A]" : "bg-slate-200/70 text-slate-500"
                        }`}
                      >
                        3. PEI: {pei ? `Ativo (${pei.periodicidade || "bimestral"})` : "Pendente"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs">
                    <span className="text-[11px] text-slate-500">
                      Família:{" "}
                      <strong>
                        {al.responsavel_1 || "Responsável"}
                        {al.responsavel_1_parentesco ? ` (${al.responsavel_1_parentesco})` : ""}
                      </strong>
                    </span>
                    <Link
                      href={`/escola/estudantes/${al.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B3A36] px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:opacity-95"
                    >
                      Abrir Pasta
                      <ArrowRight className="h-3.5 w-3.5 text-emerald-300" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Cadastrar Estudante (apenas Diretor / Coordenador) */}
      {isGestor && modalNovoEstudante && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1B3A36]">
                  Cadastrar Estudante na Escola
                </h3>
                <p className="text-[11px] text-slate-500">
                  Garantia de matrícula e Estudo de Caso imediato, com ou sem laudo médico (NT MEC nº 04/2014).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoEstudante(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCadastrarEstudante} className="space-y-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Nome Completo do Estudante *</label>
                <input
                  required
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex.: Gabriel Henrique Souza"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Turma / Ano *</label>
                  <input
                    required
                    value={form.ano_escolar}
                    onChange={(e) => setForm({ ...form, ano_escolar: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Responsável</label>
                  <input
                    value={form.responsavel_1}
                    onChange={(e) => setForm({ ...form, responsavel_1: e.target.value })}
                    placeholder="Ex.: Fernanda Souza"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Parentesco</label>
                  <select
                    value={form.responsavel_1_parentesco}
                    onChange={(e) =>
                      setForm({ ...form, responsavel_1_parentesco: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    <option value="Mãe">Mãe</option>
                    <option value="Pai">Pai</option>
                    <option value="Avó / Avô">Avó / Avô</option>
                    <option value="Responsável Legal">Responsável Legal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Hipótese Pedagógica / Perfil Observado (opcional)
                </label>
                <input
                  value={form.condicao_hipotese}
                  onChange={(e) => setForm({ ...form, condicao_hipotese: e.target.value })}
                  placeholder="Ex.: TEA suporte nível 1, Dislexia, Altas Habilidades ou Em investigação"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5">
                <span className="font-bold text-[#1B3A36]">
                  Família já apresentou laudo médico/clínico?
                </span>
                <input
                  type="checkbox"
                  checked={form.possui_laudo}
                  onChange={(e) => setForm({ ...form, possui_laudo: e.target.checked })}
                  className="h-4 w-4 accent-[#1B3A36]"
                />
              </label>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Observação inicial para o Estudo de Caso
                </label>
                <textarea
                  rows={2}
                  value={form.observacao_inicial}
                  onChange={(e) => setForm({ ...form, observacao_inicial: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoEstudante(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                  {salvando ? "Criando Pasta..." : "Salvar & Abrir Pasta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
