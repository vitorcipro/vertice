"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Upload,
  Mail,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  ClipboardList,
  ShieldCheck,
  IdCard,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ContratoMatriculaCardProps {
  aluno: any;
  userId: string;
  perfil: any;
  isGestor: boolean;
  precisaPei: boolean;
  onTogglePrecisaPei: (novoValor: boolean) => void;
  ocultarCabecalhoId?: boolean;
}

export function ContratoMatriculaCard({
  aluno,
  userId,
  perfil,
  isGestor,
  precisaPei,
  onTogglePrecisaPei,
  ocultarCabecalhoId = false,
}: ContratoMatriculaCardProps) {
  const router = useRouter();
  const [contrato, setContrato] = useState<any | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvandoPei, setSalvandoPei] = useState(false);
  const [salvandoContrato, setSalvandoContrato] = useState(false);
  const [emailResp, setEmailResp] = useState<string>(aluno?.responsavel_1_email || "");
  const [copiado, setCopiado] = useState(false);
  const [msgOk, setMsgOk] = useState<string | null>(null);

  useEffect(() => {
    if (!aluno?.id) return;
    let ativo = true;
    const supabase = createVerticeBrowserClient();
    supabase
      .from("contratos_matricula_escola")
      .select("*")
      .eq("aluno_id", aluno.id)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo) {
          setContrato(data || null);
          if (data?.responsavel_email && !emailResp) {
            setEmailResp(data.responsavel_email);
          }
          setCarregando(false);
        }
      });
    return () => {
      ativo = false;
    };
  }, [aluno?.id]);

  function aviso(texto: string) {
    setMsgOk(texto);
    setTimeout(() => setMsgOk(null), 4000);
  }

  async function alternarPrecisaPei(novoValor: boolean) {
    if (!isGestor || !aluno?.id) return;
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

      onTogglePrecisaPei(novoValor);
      aviso(
        novoValor
          ? "Módulo de Inclusão (Estudo de Caso, PAEE, PEI e DUA) ativado!"
          : "Módulo de Inclusão ocultado para este estudante."
      );
      router.refresh();
    } finally {
      setSalvandoPei(false);
    }
  }

  async function subirPdfContratoAssinado(file: File | null) {
    if (!file || !aluno?.id) return;
    setSalvandoContrato(true);
    try {
      const { secureUrl, error: upErr } = await uploadVerticeDocumento(
        "institucional",
        aluno.id,
        file
      );
      if (upErr || !secureUrl) {
        alert("Erro ao enviar PDF do contrato: " + (upErr || "tente novamente."));
        return;
      }

      const supabase = createVerticeBrowserClient();
      const agora = new Date().toISOString();
      if (contrato?.id) {
        const { data, error } = await supabase
          .from("contratos_matricula_escola")
          .update({
            arquivo_pdf_url: secureUrl,
            status: "pdf_anexado",
            assinado_em: contrato.assinado_em || agora,
            assinado_por_nome:
              contrato.assinado_por_nome || aluno.responsavel_1 || "Contrato físico assinado",
          })
          .eq("id", contrato.id)
          .select("*")
          .single();
        if (!error && data) setContrato(data);
      } else {
        const { data, error } = await supabase
          .from("contratos_matricula_escola")
          .insert({
            aluno_id: aluno.id,
            escola_id: aluno.escola_id || perfil?.escola_id || null,
            escola_nome: aluno.escola || perfil?.escola_nome || "Unidade Escolar Vértice",
            arquivo_pdf_url: secureUrl,
            responsavel_nome: aluno.responsavel_1 || "Responsável Legal",
            responsavel_email: emailResp.trim() || aluno.responsavel_1_email || null,
            status: "pdf_anexado",
            assinado_em: agora,
            assinado_por_nome: aluno.responsavel_1 || "Contrato físico assinado",
            criado_por: userId || null,
          })
          .select("*")
          .single();
        if (!error && data) setContrato(data);
      }

      aviso("PDF do contrato arquivado com sucesso!");
      router.refresh();
    } finally {
      setSalvandoContrato(false);
    }
  }

  async function gerarLinkAssinaturaDigital() {
    if (!aluno?.id) return;
    setSalvandoContrato(true);
    try {
      const supabase = createVerticeBrowserClient();
      const emailLimpo = emailResp.trim() || aluno.responsavel_1_email || null;

      if (emailLimpo && emailLimpo !== aluno.responsavel_1_email) {
        await supabase
          .from("alunos")
          .update({ responsavel_1_email: emailLimpo })
          .eq("id", aluno.id);
      }

      const { data, error } = await supabase
        .from("contratos_matricula_escola")
        .insert({
          aluno_id: aluno.id,
          escola_id: aluno.escola_id || perfil?.escola_id || null,
          escola_nome: aluno.escola || perfil?.escola_nome || "Unidade Escolar Vértice",
          arquivo_pdf_url: contrato?.arquivo_pdf_url || null,
          responsavel_nome: aluno.responsavel_1 || "Responsável Legal",
          responsavel_email: emailLimpo,
          status: "pendente_assinatura",
          enviado_em: new Date().toISOString(),
          criado_por: userId || null,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao gerar link de assinatura: " + error.message);
        return;
      }

      setContrato(data);
      aviso("Link de assinatura digital gerado! Envie por e-mail ou copie para o responsável.");
    } finally {
      setSalvandoContrato(false);
    }
  }

  const linkPublico =
    contrato?.token_assinatura && typeof window !== "undefined"
      ? `${window.location.origin}/contrato-matricula/${contrato.token_assinatura}`
      : "";

  const assuntoMail = encodeURIComponent(
    `Contrato de Matrícula — ${aluno?.nome || "Estudante"} (${
      aluno?.escola || perfil?.escola_nome || "Escola"
    })`
  );
  const corpoMail = encodeURIComponent(
    `Olá, ${aluno?.responsavel_1 || "Responsável"}!\n\n` +
      `Segue o link para leitura e assinatura de ciência do Contrato de Matrícula de ${
        aluno?.nome || ""
      } (RA: ${aluno?.ra_matricula || "em registro"}):\n\n${linkPublico}\n\n` +
      `A data e hora da sua assinatura ficarão arquivadas automaticamente.\n\nAtenciosamente,\n${
        aluno?.escola || perfil?.escola_nome || "Secretaria Escolar"
      }`
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3.5 text-xs">
      {msgOk && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {msgOk}
        </div>
      )}

      {!ocultarCabecalhoId && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B3A36] px-2.5 py-1 text-[11px] font-extrabold text-white">
              <IdCard className="h-3.5 w-3.5 text-emerald-300" />
              RA: {aluno?.ra_matricula || "Em geração"}
            </span>
            {aluno?.rg_estudante && (
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                RG: {aluno.rg_estudante}
              </span>
            )}
            {aluno?.data_nascimento && (
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                Nasc.: {new Date(aluno.data_nascimento + "T12:00:00").toLocaleDateString("pt-BR")}
              </span>
            )}
          </div>

          {isGestor && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5">
              <ClipboardList className="h-3.5 w-3.5 text-indigo-700" />
              <span className="font-extrabold text-[#1F3F7A]">
                Precisa de PEI / Estudo de Caso / AEE
              </span>
              <input
                type="checkbox"
                disabled={salvandoPei}
                checked={precisaPei}
                onChange={(e) => alternarPrecisaPei(e.target.checked)}
                className="h-4 w-4 accent-[#1F3F7A]"
              />
            </label>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
            <FileText className="h-4 w-4 text-[#2D6A4F]" />
            Contrato de Matrícula &amp; Ciência dos Pais
          </p>

          {!carregando && contrato && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                contrato.status === "assinado_digitalmente" || contrato.status === "pdf_anexado"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {contrato.status === "assinado_digitalmente" ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> Assinado digitalmente
                </>
              ) : contrato.status === "pdf_anexado" ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> PDF assinado arquivado
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3" /> Aguardando ciência dos pais
                </>
              )}
            </span>
          )}
        </div>

        {contrato && (contrato.status === "assinado_digitalmente" || contrato.status === "pdf_anexado") && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-[11px] text-emerald-950">
            <div>
              <p className="font-extrabold">
                {contrato.status === "assinado_digitalmente"
                  ? `Assinado digitalmente por ${contrato.assinado_por_nome || "Responsável"}`
                  : `Contrato físico/PDF arquivado (${contrato.assinado_por_nome || "Responsável"})`}
              </p>
              <p className="text-[10.5px] text-emerald-800">
                Data e hora arquivadas:{" "}
                <strong>
                  {contrato.assinado_em
                    ? new Date(contrato.assinado_em).toLocaleString("pt-BR")
                    : "Registrado"}
                </strong>
                {contrato.assinado_por_email ? ` • ${contrato.assinado_por_email}` : ""}
              </p>
            </div>
            {contrato.arquivo_pdf_url && (
              <a
                href={contrato.arquivo_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-extrabold text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Abrir PDF
              </a>
            )}
          </div>
        )}

        {contrato && contrato.status === "pendente_assinatura" && linkPublico && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/55 p-3 space-y-2">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
              <span className="flex-1 truncate font-mono text-[10.5px] text-[#1F3F7A]">
                {linkPublico}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(linkPublico);
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2500);
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#EAF2FB] px-2 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
              >
                {copiado ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                {copiado ? "Copiado" : "Copiar link"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`mailto:${emailResp || contrato.responsavel_email || ""}?subject=${assuntoMail}&body=${corpoMail}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[10.5px] font-extrabold text-white hover:opacity-95"
              >
                <Mail className="h-3.5 w-3.5 text-[#E9A80B]" />
                Enviar por E-mail aos Pais
              </a>
              <a
                href={linkPublico}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10.5px] font-bold text-[#1B3A36]"
              >
                <ExternalLink className="h-3 w-3" /> Abrir página de assinatura
              </a>
            </div>
          </div>
        )}

        {isGestor && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <input
              type="email"
              value={emailResp}
              onChange={(e) => setEmailResp(e.target.value)}
              placeholder="E-mail do responsável (para envio do contrato)"
              className="min-w-[210px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-[11px]"
            />

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-[#1B3A36] hover:bg-emerald-100">
              <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
              {salvandoContrato ? "Enviando..." : "Subir PDF Assinado"}
              <input
                type="file"
                accept="application/pdf,image/*"
                disabled={salvandoContrato}
                onChange={(e) => subirPdfContratoAssinado(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <button
              type="button"
              disabled={salvandoContrato}
              onClick={gerarLinkAssinaturaDigital}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-[11px] font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5 text-[#E9A80B]" />
              Gerar Envio p/ Assinatura
            </button>
          </div>
        )}

        <p className="flex items-center gap-1 text-[10px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          Data, hora e identificação do responsável ficam arquivadas na matrícula (LGPD Art. 14).
        </p>
      </div>
    </section>
  );
}
