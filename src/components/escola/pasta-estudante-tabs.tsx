"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Printer,
  ClipboardList,
  IdCard,
  FolderOpen,
  Sparkles,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { PastaAlunoRegularTabs } from "@/components/escola/pasta-aluno-regular-tabs";
import { PastaPeiInclusaoTabs } from "@/components/escola/pasta-pei-inclusao-tabs";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PastaEstudanteProps {
  userId: string;
  perfil: any;
  aluno: any;
  estudoInicial: any;
  paeeInicial: any;
  peiInicial: any;
  programasIniciais: any[];
  matrizInicial: any;
  metasIniciais: any[];
  bnccIniciais: any[];
  pareceresClinicos: any[];
  laudosAutorizados: any[];
  registrosIniciais: any[];
  moduloPeiHabilitado?: boolean;
}

export function PastaEstudanteTabs(props: PastaEstudanteProps) {
  const { userId, perfil, aluno, estudoInicial, paeeInicial, peiInicial, moduloPeiHabilitado = true } = props;
  const router = useRouter();

  const userTipo = perfil?.tipo || "professor";
  const isMaster = userTipo === "master" || userTipo === "adm";
  const isCoord = isMaster || userTipo === "diretor_escola" || userTipo === "coordenador_escola";

  const precisaPeiInicial =
    typeof aluno?.precisa_pei === "boolean"
      ? aluno.precisa_pei
      : Boolean(estudoInicial || paeeInicial || peiInicial);

  const [precisaPei, setPrecisaPei] = useState<boolean>(precisaPeiInicial);
  const [modoPasta, setModoPasta] = useState<"regular" | "inclusao">(
    precisaPeiInicial ? "inclusao" : "regular"
  );
  const [salvandoPei, setSalvandoPei] = useState(false);
  const [avisoTopo, setAvisoTopo] = useState<string | null>(null);

  const fotoInputRef = useRef<HTMLInputElement>(null);
  const [fotoAlunoUrl, setFotoAlunoUrl] = useState<string | null>(aluno?.foto_url || null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const nomeFormatado = formatarNomeProprioPtBr(aluno?.nome);
  const respFormatado = formatarNomeProprioPtBr(aluno?.responsavel_1);
  const semTurmaVinculada = !aluno?.turma_id;

  async function handleUploadFotoAluno(file: File | null) {
    if (!file) return;
    setEnviandoFoto(true);
    try {
      const { secureUrl, error: upErr } = await uploadVerticeDocumento("institucional", aluno.id, file);
      if (upErr || !secureUrl) {
        alert("Erro ao enviar foto: " + (upErr || "tente novamente."));
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("alunos")
        .update({ foto_url: secureUrl })
        .eq("id", aluno.id);
      if (error) {
        alert("Erro ao salvar foto: " + error.message);
        return;
      }
      setFotoAlunoUrl(secureUrl);
      setAvisoTopo("Foto do estudante atualizada!");
      setTimeout(() => setAvisoTopo(null), 3500);
      router.refresh();
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function alternarPrecisaPei(novoValor: boolean) {
    if (!isCoord || !aluno?.id) return;
    if (novoValor && !moduloPeiHabilitado) {
      alert("O Modulo Inclusao & PEI nao esta habilitado no plano desta escola. Fale com a equipe Vertice para ativar.");
      return;
    }
    setSalvandoPei(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("alunos")
        .update({ precisa_pei: novoValor })
        .eq("id", aluno.id);

      if (error) {
        alert("Erro ao atualizar status de PEI: " + error.message);
        return;
      }

      if (novoValor) {
        const { data: estExist } = await supabase
          .from("estudos_caso_aluno")
          .select("id")
          .eq("aluno_id", aluno.id)
          .maybeSingle();
        if (!estExist) {
          await supabase.from("estudos_caso_aluno").insert({
            aluno_id: aluno.id,
            escola_id: aluno.escola_id || perfil?.escola_id || null,
            historico_escolar: "",
            status: "em_elaboracao",
            atualizado_por: userId,
            atualizado_por_nome: perfil?.nome_completo || "Equipe Escolar",
          });
        }
      }

      setPrecisaPei(novoValor);
      setModoPasta(novoValor ? "inclusao" : "regular");
      setAvisoTopo(
        novoValor
          ? "Módulo de Inclusão (Estudo de Caso, PAEE, PEI e DUA) ativado para este estudante!"
          : "Módulo de Inclusão ocultado! Exibindo apenas a Pasta Escolar Regular."
      );
      setTimeout(() => setAvisoTopo(null), 4000);
      router.refresh();
    } finally {
      setSalvandoPei(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      {avisoTopo && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-800 shadow-2xs print:hidden">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {avisoTopo}
        </div>
      )}

      <header className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/escola/estudantes"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-extrabold text-[#1B3A36] hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Estudantes
            </Link>

            <div className="relative">
              {fotoAlunoUrl ? (
                <img
                  src={fotoAlunoUrl}
                  alt={nomeFormatado}
                  className="h-12 w-12 rounded-full border-2 border-emerald-200 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-sm font-extrabold text-[#1B3A36]">
                  {nomeFormatado.slice(0, 2).toUpperCase()}
                </div>
              )}
              {isCoord && (
                <>
                  <button
                    type="button"
                    disabled={enviandoFoto}
                    onClick={() => fotoInputRef.current?.click()}
                    title="Alterar foto do estudante"
                    className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white bg-[#1B3A36] text-white shadow-xs hover:opacity-90"
                  >
                    <Camera className="h-3 w-3" />
                  </button>
                  <input
                    ref={fotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadFotoAluno(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold text-[#1B3A36]">{nomeFormatado}</h1>
                {semTurmaVinculada ? (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                    Sem turma vinculada
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1B3A36] border border-emerald-200">
                    {aluno?.ano_escolar || "Turma vinculada"}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1B3A36] px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-white">
                  <IdCard className="h-3 w-3 text-emerald-300" />
                  RA: {aluno?.ra_matricula || "Em geração"}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>
                  Família:{" "}
                  <strong className="text-slate-700">
                    {respFormatado || "Responsável"}
                    {aluno?.responsavel_1_parentesco ? ` (${aluno.responsavel_1_parentesco})` : ""}
                  </strong>
                </span>
                {aluno?.rg_estudante && <span>• RG: {aluno.rg_estudante}</span>}
                {aluno?.data_nascimento && (
                  <span>
                    • Nasc.:{" "}
                    {new Date(aluno.data_nascimento + "T12:00:00").toLocaleDateString("pt-BR")}
                  </span>
                )}
                {aluno?.url_laudo && (
                  <a
                    href={aluno.url_laudo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold text-emerald-700 hover:underline"
                  >
                    • <FileText className="h-3 w-3" /> Laudo anexado
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isCoord && (
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                  precisaPei
                    ? "border-indigo-300 bg-indigo-50 text-[#1F3F7A]"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <ClipboardList className="h-4 w-4 text-indigo-700" />
                <span>{moduloPeiHabilitado ? "Precisa de PEI / Estudo de Caso / AEE" : "Módulo PEI (Não habilitado no plano)"}</span>
                <input
                  type="checkbox"
                  disabled={salvandoPei || (!precisaPei && !moduloPeiHabilitado)}
                  checked={precisaPei}
                  onChange={(e) => alternarPrecisaPei(e.target.checked)}
                  className="h-4 w-4 accent-[#1F3F7A]"
                />
              </label>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95"
            >
              <Printer className="h-3.5 w-3.5 text-emerald-300" />
              Imprimir
            </button>
          </div>
        </div>

        {precisaPei && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModoPasta("regular")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                modoPasta === "regular"
                  ? "bg-[#1B3A36] text-white shadow-xs"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Pasta Escolar (Ficha, Boletim, Provas, Faltas &amp; Ocorrências)
            </button>

            <button
              type="button"
              onClick={() => setModoPasta("inclusao")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                modoPasta === "inclusao"
                  ? "bg-[#1F3F7A] text-white shadow-xs"
                  : "border border-indigo-200 bg-indigo-50/70 text-[#1F3F7A] hover:bg-indigo-100/70"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
              Módulo Inclusão &amp; PEI (Estudo de Caso, PAEE, PEI, DUA &amp; Rede Clínica)
            </button>
          </div>
        )}
      </header>

      {precisaPei && modoPasta === "inclusao" ? (
        <PastaPeiInclusaoTabs {...props} />
      ) : (
        <PastaAlunoRegularTabs
          aluno={aluno}
          userId={userId}
          perfil={perfil}
          isGestor={isCoord}
          precisaPei={precisaPei}
          onTogglePrecisaPei={alternarPrecisaPei}
        />
      )}
    </div>
  );
}
