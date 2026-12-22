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
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import { ModalCadastrarEstudanteEscola } from "@/components/escola/modal-cadastrar-estudante-escola";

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
          <p className="mt-1 text-2xl font-extrabold text-[#1B3A36]">{alunos.filter((a) => a.precisa_pei).length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            de {alunos.length} matriculados ({alunos.filter((a) => !a.precisa_pei).length} ensino regular)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <FileSearch className="h-3.5 w-3.5 text-indigo-600" /> Estudos de Caso
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">{estudosCaso.filter((e) => alunos.some((a) => a.id === e.aluno_id && a.precisa_pei)).length}</p>
          <p className="mt-1 text-[11px] text-slate-500">Base pedagógica (4 olhares)</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <Layers className="h-3.5 w-3.5 text-emerald-600" /> PAEE (Sala de Recursos)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-800">{paees.filter((p) => alunos.some((a) => a.id === p.aluno_id && a.precisa_pei)).length}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {paees.filter((p) => p.necessita_apoio_escolar).length} com Apoio Escolar
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
            <ClipboardCheck className="h-3.5 w-3.5 text-amber-600" /> PEIs &amp; Adaptações
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1B3A36]">{peis.filter((p) => alunos.some((a) => a.id === p.aluno_id && a.precisa_pei)).length}</p>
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
              Abra qualquer estudante para acessar Ficha, Boletim, Frequência, Ocorrências e, quando aplicável, o Módulo PEI / AEE.</p>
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
                          <h4 className="text-sm font-extrabold text-[#1B3A36]">{formatarNomeProprioPtBr(al.nome)}</h4>
                          <p className="text-[11px] text-slate-500">
                            {al.turma_id ? (al.ano_escolar || "Turma vinculada") : "Sem turma vinculada"} •{" "}
                            {al.condicao_hipotese || "Em acompanhamento pedagógico"}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          al.precisa_pei ? "bg-indigo-100 text-indigo-800" : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {al.precisa_pei ? "Precisa de PEI" : "Ensino Regular"}
                      </span>
                    </div>

                    {al.precisa_pei ? (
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
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                        {al.ra_matricula && (
                          <span className="rounded-lg bg-slate-200/70 px-2.5 py-1 font-mono text-slate-700">
                            RA: {al.ra_matricula}
                          </span>
                        )}
                        <span className="rounded-lg border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-emerald-800">
                          Pasta Escolar Regular (Ficha, Boletim &amp; Frequência)
                        </span>
                      </div>
                    )}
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
      <ModalCadastrarEstudanteEscola
        open={modalNovoEstudante}
        onClose={() => setModalNovoEstudante(false)}
        userId={userId}
        perfil={perfil}
        isGestor={isGestor}
        onCreated={(_id, nome) => setToast("Estudante " + nome + " cadastrado com sucesso!")}
      />
    </div>
  );
}
