"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ArrowRight, ShieldCheck, Users, Layers, Lock, Plus } from "lucide-react";
import { EscolaEquipeClient } from "@/components/escola/escola-equipe-client";
import { ModalCadastrarEstudanteEscola } from "@/components/escola/modal-cadastrar-estudante-escola";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaEstudantesProps {
  userId: string;
  perfil: any;
  isGestor: boolean;
  abaInicial?: "estudantes" | "turmas" | "equipe";
  minhasTurmasNomes?: string[];
  alunos: any[];
  estudosCaso: any[];
  paees: any[];
  peis: any[];
  turmasIniciais?: any[];
  disciplinasIniciais?: any[];
  alocacoesIniciais?: any[];
  membrosIniciais?: any[];
  perfisCustomIniciais?: any[];
  convitesIniciais?: any[];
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
  turmasIniciais = [],
  disciplinasIniciais = [],
  alocacoesIniciais = [],
  membrosIniciais = [],
  perfisCustomIniciais = [],
  convitesIniciais = [],
}: EscolaEstudantesProps) {
  const [abaPrincipal, setAbaPrincipal] = useState<"estudantes" | "turmas" | "equipe">(
    isGestor ? abaInicial : "estudantes"
  );
  const [modalNovoEstudante, setModalNovoEstudante] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "sem_laudo" | "com_laudo" | "pei_pendente">("todos");

  const estudoMap = new Map(estudosCaso.map((e) => [e.aluno_id, e]));
  const paeeMap = new Map(paees.map((p) => [p.aluno_id, p]));
  const peiMap = new Map(peis.map((p) => [p.aluno_id, p]));

  const filtrados = alunos.filter((al) => {
    const q = busca.trim().toLowerCase();
    const okQ =
      !q ||
      String(al.nome || "").toLowerCase().includes(q) ||
      String(al.ano_escolar || "").toLowerCase().includes(q) ||
      String(al.condicao_hipotese || "").toLowerCase().includes(q);
    if (!okQ) return false;
    if (filtro === "sem_laudo") return al.possui_laudo === false;
    if (filtro === "com_laudo") return al.possui_laudo !== false;
    if (filtro === "pei_pendente") return !peiMap.has(al.id);
    return true;
  });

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
            1. Estudantes &amp; PEI ({alunos.length})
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
            disabled
            title="Módulo de grade de disciplinas estará disponível na versão 2.0"
            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-t-xl border border-transparent bg-slate-200/50 px-4 py-2.5 font-bold text-slate-400"
          >
            <Lock className="h-3.5 w-3.5" />
            4. Disciplinas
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

      {/* ABA 1: ESTUDANTES & PEI */}
      {abaPrincipal === "estudantes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar estudante, turma ou perfil..."
                className="w-72 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: "todos", label: `Todos (${alunos.length})` },
                { id: "sem_laudo", label: "Sem Laudo (NT 04/2014)" },
                { id: "com_laudo", label: "Com Laudo" },
                { id: "pei_pendente", label: "PEI Pendente" },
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
                  <th className="px-4 py-3">Laudo (NT 04/2014)</th>
                  <th className="px-4 py-3">1. Estudo de Caso</th>
                  <th className="px-4 py-3">2. PAEE (AEE)</th>
                  <th className="px-4 py-3">3. PEI</th>
                  <th className="px-4 py-3 text-right">Pasta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      {isGestor
                        ? "Nenhum estudante encontrado neste filtro."
                        : "Nenhum estudante alocado às suas turmas neste filtro."}
                    </td>
                  </tr>
                ) : (
                  filtrados.map((al) => {
                    const est = estudoMap.get(al.id);
                    const paee = paeeMap.get(al.id);
                    const pei = peiMap.get(al.id);
                    return (
                      <tr key={al.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {al.foto_url ? (
                              <img
                                src={al.foto_url}
                                alt={al.nome}
                                className="h-8 w-8 shrink-0 rounded-full border border-emerald-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-extrabold text-[#1B3A36]">
                                {String(al.nome || "A").slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-extrabold text-[#1B3A36]">{al.nome}</p>
                              <p className="text-[11px] text-slate-500">
                                {al.ano_escolar || "Ensino Regular"} •{" "}
                                {al.condicao_hipotese || "Acompanhamento"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              al.possui_laudo === false
                                ? "bg-amber-100 text-amber-900"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            {al.possui_laudo === false ? "Sem laudo" : "Com laudo"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-indigo-800">
                          {est ? (est.status === "concluido" ? "Concluído" : "Em elaboração") : "—"}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-800">
                          {paee ? "Ativo" : "—"}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#1F3F7A]">
                          {pei ? `Ativo (${pei.periodicidade || "bimestral"})` : "—"}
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
