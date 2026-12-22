"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  ShieldCheck,
  Users,
  Layers,
  Lock,
  Plus,
  TrendingUp,
  TrendingDown,
  Minus,
  ClipboardList,
  BookOpen,
} from "lucide-react";
import { EscolaEquipeClient } from "@/components/escola/escola-equipe-client";
import { EscolaTurmasCapacidadePanel } from "@/components/escola/escola-turmas-capacidade-panel";
import { EscolaDisciplinasGradeClient } from "@/components/escola/escola-disciplinas-grade-client";
import { ModalCadastrarEstudanteEscola } from "@/components/escola/modal-cadastrar-estudante-escola";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaEstudantesProps {
  userId: string;
  perfil: any;
  isGestor: boolean;
  abaInicial?: "estudantes" | "turmas" | "equipe" | "disciplinas";
  minhasTurmasNomes?: string[];
  alunos: any[];
  estudosCaso: any[];
  paees: any[];
  peis: any[];
  boletinsResumo?: any[];
  provasResumo?: any[];
  frequenciasResumo?: any[];
  turmasIniciais?: any[];
  disciplinasIniciais?: any[];
  alocacoesIniciais?: any[];
  membrosIniciais?: any[];
  perfisCustomIniciais?: any[];
  convitesIniciais?: any[];
  escolaConfig?: any;
  turmaDisciplinasIniciais?: any[];
  gradeHorariaInicial?: any[];
  salasIniciais?: any[];
}

interface MetricaEvolucao {
  mediaAtual: number | null;
  bimestreAtual: number | null;
  delta: number | null;
  qtdProvas: number;
  freqPct: number;
}

function calcularEvolucaoAluno(
  boletins: any[],
  provas: any[],
  freqs: any[]
): MetricaEvolucao {
  const anoAtual = new Date().getFullYear();
  const notasAno = boletins.filter((b) => Number(b.ano_letivo) === anoAtual);
  const baseNotas = notasAno.length > 0 ? notasAno : boletins;

  const mediasPorBim: Array<{ bim: number; media: number }> = [];
  const campos: Array<[number, string]> = [
    [1, "nota_b1"],
    [2, "nota_b2"],
    [3, "nota_b3"],
    [4, "nota_b4"],
  ];

  for (const [bim, key] of campos) {
    const vals = baseNotas
      .map((r) => (r[key] === null || r[key] === undefined || r[key] === "" ? null : Number(r[key])))
      .filter((v): v is number => v !== null && !Number.isNaN(v));
    if (vals.length > 0) {
      const m = vals.reduce((a, b) => a + b, 0) / vals.length;
      mediasPorBim.push({ bim, media: Math.round(m * 10) / 10 });
    }
  }

  let mediaAtual: number | null = null;
  let bimestreAtual: number | null = null;
  let delta: number | null = null;

  if (mediasPorBim.length >= 2) {
    const ult = mediasPorBim[mediasPorBim.length - 1];
    const ant = mediasPorBim[mediasPorBim.length - 2];
    mediaAtual = ult.media;
    bimestreAtual = ult.bim;
    delta = Math.round((ult.media - ant.media) * 10) / 10;
  } else if (mediasPorBim.length === 1) {
    mediaAtual = mediasPorBim[0].media;
    bimestreAtual = mediasPorBim[0].bim;
  } else if (provas.length > 0) {
    // Fallback: usa notas das provas aplicadas se boletim ainda nao foi consolidado
    const notasPrv = provas
      .map((p) => (p.nota === null || p.nota === undefined || p.nota === "" ? null : Number(p.nota)))
      .filter((v): v is number => v !== null && !Number.isNaN(v));
    if (notasPrv.length > 0) {
      mediaAtual = Math.round((notasPrv.reduce((a, b) => a + b, 0) / notasPrv.length) * 10) / 10;
    }
  }

  const totalFaltas = freqs
    .filter((f) => f.tipo === "falta")
    .reduce((acc, cur) => acc + Number(cur.aulas_perdidas || 1), 0);
  const freqPct = Math.max(0, Math.min(100, Math.round(((200 - totalFaltas) / 200) * 1000) / 10));

  return {
    mediaAtual,
    bimestreAtual,
    delta,
    qtdProvas: provas.length,
    freqPct,
  };
}

export function EscolaEstudantesClient({
  userId,
  perfil,
  isGestor,
  abaInicial = "estudantes",
  minhasTurmasNomes = [],
  alunos,
  estudosCaso,
  paees,
  peis,
  boletinsResumo = [],
  provasResumo = [],
  frequenciasResumo = [],
  turmasIniciais = [],
  disciplinasIniciais = [],
  alocacoesIniciais = [],
  membrosIniciais = [],
  perfisCustomIniciais = [],
  convitesIniciais = [],
  escolaConfig = null,
  turmaDisciplinasIniciais = [],
  gradeHorariaInicial = [],
  salasIniciais = [],
}: EscolaEstudantesProps) {
  const [abaPrincipal, setAbaPrincipal] = useState<"estudantes" | "turmas" | "equipe" | "disciplinas">(
    isGestor ? abaInicial : "estudantes"
  );
  const [modalNovoEstudante, setModalNovoEstudante] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "precisa_pei" | "regular" | "sem_turma">("todos");

  const turmaMap = useMemo(
    () => new Map((turmasIniciais || []).map((t) => [String(t.id), t])),
    [turmasIniciais]
  );

  const peiSet = useMemo(() => {
    const s = new Set<string>();
    for (const al of alunos) {
      if (al.precisa_pei === true) s.add(al.id);
    }
    for (const p of peis || []) {
      if (p?.aluno_id) {
        const alObj = alunos.find((a) => a.id === p.aluno_id);
        if (alObj && typeof alObj.precisa_pei !== "boolean") s.add(p.aluno_id);
      }
    }
    return s;
  }, [alunos, peis]);

  const metricasPorAluno = useMemo(() => {
    const map = new Map<string, MetricaEvolucao>();
    for (const al of alunos) {
      map.set(
        al.id,
        calcularEvolucaoAluno(
          boletinsResumo.filter((b) => b.aluno_id === al.id),
          provasResumo.filter((p) => p.aluno_id === al.id),
          frequenciasResumo.filter((f) => f.aluno_id === al.id)
        )
      );
    }
    return map;
  }, [alunos, boletinsResumo, provasResumo, frequenciasResumo]);

  function resolverTurmaLabel(al: any): { texto: string; semTurma: boolean } {
    if (al.turma_id) {
      const t = turmaMap.get(String(al.turma_id));
      if (t) {
        return {
          texto: `${t.nome}${t.turno ? ` (${t.turno})` : ""}`,
          semTurma: false,
        };
      }
      if (al.ano_escolar) return { texto: al.ano_escolar, semTurma: false };
    }
    return { texto: "Sem turma vinculada", semTurma: true };
  }

  const totalPei = alunos.filter((al) => peiSet.has(al.id)).length;
  const totalRegular = alunos.length - totalPei;
  const totalSemTurma = alunos.filter((al) => !al.turma_id).length;

  const filtrados = alunos.filter((al) => {
    const q = busca.trim().toLowerCase();
    const turmaInfo = resolverTurmaLabel(al);
    const nomeFmt = formatarNomeProprioPtBr(al.nome);
    const okQ =
      !q ||
      nomeFmt.toLowerCase().includes(q) ||
      String(al.ra_matricula || "").toLowerCase().includes(q) ||
      turmaInfo.texto.toLowerCase().includes(q);
    if (!okQ) return false;
    if (filtro === "precisa_pei") return peiSet.has(al.id);
    if (filtro === "regular") return !peiSet.has(al.id);
    if (filtro === "sem_turma") return !al.turma_id;
    return true;
  });

  // Mantem referencia aos mapas legados caso usados em extensoes futuras sem gerar warning
  void estudosCaso;
  void paees;

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 text-xs">
      {/* Abas unificadas APENAS para Diretor / Coordenador */}
      {isGestor ? (
        <div className="flex flex-wrap items-end gap-1.5 border-b border-slate-300">
          <button
            type="button"
            onClick={() => setAbaPrincipal("estudantes")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
              abaPrincipal === "estudantes"
                ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[#2D6A4F]" />
            1. Estudantes ({alunos.length})
          </button>

          <button
            type="button"
            onClick={() => setAbaPrincipal("turmas")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
              abaPrincipal === "turmas"
                ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-[#2D6A4F]" />
            2. Turmas &amp; Alocação ({turmasIniciais.length})
          </button>

          <button
            type="button"
            onClick={() => setAbaPrincipal("equipe")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
              abaPrincipal === "equipe"
                ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[#2D6A4F]" />
            3. Equipe, Perfis &amp; Convites ({membrosIniciais.length})
          </button>

          <button
            type="button"
            onClick={() => setAbaPrincipal("disciplinas")}
            className={"inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition " + (abaPrincipal === "disciplinas" ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs" : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70")}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#2D6A4F]" />
            4. Disciplinas &amp; Grade ({disciplinasIniciais.length})
          </button>

          <button
            type="button"
            onClick={() => setModalNovoEstudante(true)}
            className="ml-auto mb-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:opacity-95 transition"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-300" />
            Cadastrar Estudante
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[#1B3A36]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <span className="font-bold">
              Exibindo exclusivamente os estudantes alocados às suas turmas.
            </span>
          </div>
          {minhasTurmasNomes.length > 0 && (
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#1B3A36] border border-emerald-200">
              {minhasTurmasNomes.join(" • ")}
            </span>
          )}
        </div>
      )}

      {/* ABA 1: ESTUDANTES (VISÃO ESCOLAR UNIFICADA) */}
      {abaPrincipal === "estudantes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome, RA ou turma..."
                className="w-72 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: "todos", label: `Todos (${alunos.length})` },
                { id: "precisa_pei", label: `Precisa de PEI (${totalPei})` },
                { id: "regular", label: `Ensino Regular (${totalRegular})` },
                ...(totalSemTurma > 0
                  ? [{ id: "sem_turma", label: `Sem Turma (${totalSemTurma})` }]
                  : []),
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltro(f.id as any)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 font-bold ${
                    filtro === f.id
                      ? "bg-[#1B3A36] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Estudante / Turma</th>
                  <th className="px-4 py-3">Acompanhamento</th>
                  <th className="px-4 py-3">Evolução Escolar (Notas / Bimestre)</th>
                  <th className="px-4 py-3">Atividades &amp; Frequência</th>
                  <th className="px-4 py-3 text-right">Pasta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      {isGestor
                        ? "Nenhum estudante encontrado neste filtro."
                        : "Nenhum estudante alocado às suas turmas neste filtro."}
                    </td>
                  </tr>
                ) : (
                  filtrados.map((al) => {
                    const nomeFmt = formatarNomeProprioPtBr(al.nome);
                    const precisaPei = peiSet.has(al.id);
                    const turmaInfo = resolverTurmaLabel(al);
                    const metrica = metricasPorAluno.get(al.id) || {
                      mediaAtual: null,
                      bimestreAtual: null,
                      delta: null,
                      qtdProvas: 0,
                      freqPct: 100,
                    };

                    return (
                      <tr key={al.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {al.foto_url ? (
                              <img
                                src={al.foto_url}
                                alt={nomeFmt}
                                className="h-9 w-9 shrink-0 rounded-full border border-emerald-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-extrabold text-[#1B3A36]">
                                {nomeFmt.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-extrabold text-[#1B3A36]">{nomeFmt}</p>
                                {al.ra_matricula && (
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                                    {al.ra_matricula}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {turmaInfo.semTurma ? (
                                  <span className="font-semibold text-amber-700">
                                    Sem turma vinculada
                                  </span>
                                ) : (
                                  <span className="font-semibold text-slate-600">
                                    {turmaInfo.texto}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Acompanhamento: Precisa de PEI ou Ensino Regular */}
                        <td className="px-4 py-3">
                          {precisaPei ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A]">
                              <ClipboardList className="h-3 w-3 text-indigo-700" />
                              Precisa de PEI
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-800">
                              <BookOpen className="h-3 w-3 text-emerald-700" />
                              Ensino Regular
                            </span>
                          )}
                        </td>

                        {/* Evolução Escolar (Notas comparadas ao bimestre anterior) */}
                        <td className="px-4 py-3">
                          {metrica.mediaAtual === null ? (
                            <span className="text-[11px] text-slate-400">
                              Aguardando notas do bimestre
                            </span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                                  metrica.mediaAtual >= 6
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                Média {metrica.mediaAtual.toFixed(1)}
                              </span>

                              {metrica.delta !== null ? (
                                metrica.delta > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-700">
                                    <TrendingUp className="h-3 w-3" />+{metrica.delta.toFixed(1)} vs.{" "}
                                    {(metrica.bimestreAtual || 2) - 1}º bim.
                                  </span>
                                ) : metrica.delta < 0 ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-extrabold text-rose-700">
                                    <TrendingDown className="h-3 w-3" />
                                    {metrica.delta.toFixed(1)} vs. {(metrica.bimestreAtual || 2) - 1}º bim.
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-600">
                                    <Minus className="h-3 w-3" /> Estável vs.{" "}
                                    {(metrica.bimestreAtual || 2) - 1}º bim.
                                  </span>
                                )
                              ) : (
                                <span className="text-[10.5px] text-slate-500">
                                  {metrica.bimestreAtual
                                    ? `${metrica.bimestreAtual}º bimestre`
                                    : "Base de avaliações"}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Atividades & Frequência */}
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-bold text-slate-700">
                              {metrica.qtdProvas}{" "}
                              {metrica.qtdProvas === 1 ? "atividade" : "atividades"}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span
                              className={`font-extrabold ${
                                metrica.freqPct >= 75 ? "text-emerald-700" : "text-rose-700"
                              }`}
                            >
                              {metrica.freqPct}% freq.
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/escola/estudantes/${al.id}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#1B3A36] px-3 py-1.5 text-[11px] font-extrabold text-white hover:opacity-95"
                          >
                            Abrir Pasta <ArrowRight className="h-3 w-3 text-emerald-300" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 2: TURMAS & ALOCAÇÃO (EXCLUSIVA DIRETOR / COORDENADOR) */}
      {isGestor && abaPrincipal === "turmas" && (
        <div className="space-y-5">
          <EscolaTurmasCapacidadePanel
            escolaId={perfil?.escola_id || "22222222-2222-2222-2222-222222222201"}
            alunos={alunos}
            turmasIniciais={turmasIniciais}
            podeGerir={isGestor}
          />
          <EscolaEquipeClient
          userId={userId}
          perfil={perfil}
          alunos={alunos}
          convitesIniciais={convitesIniciais}
          turmasIniciais={turmasIniciais}
          disciplinasIniciais={disciplinasIniciais}
          alocacoesIniciais={alocacoesIniciais}
          membrosIniciais={membrosIniciais}
          perfisCustomIniciais={perfisCustomIniciais}
          abaForcada="turmas"
          />
        </div>
      )}

      {/* ABA 3: EQUIPE, PERFIS & CONVITES (EXCLUSIVA DIRETOR / COORDENADOR) */}
      {isGestor && abaPrincipal === "equipe" && (
        <EscolaEquipeClient
          userId={userId}
          perfil={perfil}
          alunos={alunos}
          convitesIniciais={convitesIniciais}
          turmasIniciais={turmasIniciais}
          disciplinasIniciais={disciplinasIniciais}
          alocacoesIniciais={alocacoesIniciais}
          membrosIniciais={membrosIniciais}
          perfisCustomIniciais={perfisCustomIniciais}
          abaForcada="convites"
        />
      )}

      {/* ABA 4: DISCIPLINAS, PROFESSORES POR MATERIA & GRADE HORARIA */}
      {isGestor && abaPrincipal === "disciplinas" && (
        <EscolaDisciplinasGradeClient
          escolaId={perfil?.escola_id || "22222222-2222-2222-2222-222222222201"}
          escolaConfig={escolaConfig}
          turmas={turmasIniciais}
          membros={membrosIniciais}
          disciplinasIniciais={disciplinasIniciais}
          turmaDisciplinasIniciais={turmaDisciplinasIniciais}
          gradeHorariaInicial={gradeHorariaInicial}
          salasIniciais={salasIniciais}
          podeGerir={isGestor}
        />
      )}

      <ModalCadastrarEstudanteEscola
        open={modalNovoEstudante}
        onClose={() => setModalNovoEstudante(false)}
        userId={userId}
        perfil={perfil}
        isGestor={isGestor}
        turmas={turmasIniciais}
      />
    </div>
  );
}
