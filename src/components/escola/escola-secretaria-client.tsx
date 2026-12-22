"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  ClipboardList,
  Bus,
  Printer,
  QrCode,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Upload,
  ExternalLink,
  Save,
  Ban,
  Send,
  Utensils,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { resolverModulosEscola } from "@/lib/escola-modulos";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import {
  abrirPdfDocumentoEscolar,
  gerarCodigoAutenticidadeDocumento,
  rotuloTipoDocumento,
  type TipoDocumentoEscolar,
} from "@/lib/escola-documentos-pdf";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaSecretariaProps {
  userId: string;
  userName: string;
  escolaId: string;
  escola: any;
  alunos: any[];
  docsIniciais: any[];
  protocolosIniciais: any[];
  beneficiosIniciais: any[];
  presencasResumo: any[];
  faltasResumo: any[];
  boletinsAno: any[];
}

const TIPOS_PROTOCOLO = [
  { id: "justificativa_falta", label: "Justificativa de Falta (Atestado Médico)" },
  { id: "revisao_nota", label: "Pedido de Revisão de Nota" },
  { id: "segunda_chamada", label: "Solicitação de 2ª Chamada de Prova" },
  { id: "declaracao_especial", label: "Declaração / Documento Especial" },
  { id: "transferencia", label: "Solicitação de Transferência" },
  { id: "trancamento", label: "Cancelamento / Trancamento" },
  { id: "outros", label: "Outro Requerimento" },
];

export function EscolaSecretariaClient({
  userId,
  userName,
  escolaId,
  escola,
  alunos,
  docsIniciais,
  protocolosIniciais,
  beneficiosIniciais,
  presencasResumo,
  faltasResumo,
  boletinsAno,
}: EscolaSecretariaProps) {
  const router = useRouter();
  const modulos = resolverModulosEscola(escola);
  const anoAtual = new Date().getFullYear();

  const [aba, setAba] = useState<"documentos" | "protocolos" | "beneficios">("documentos");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const alunoMap = useMemo(() => new Map(alunos.map((a) => [String(a.id), a])), [alunos]);

  const [docs, setDocs] = useState<any[]>(docsIniciais);
  const [docAlunoId, setDocAlunoId] = useState<string>(alunos[0]?.id || "");
  const [docTipo, setDocTipo] = useState<TipoDocumentoEscolar>("declaracao_matricula");
  const [docObs, setDocObs] = useState<string>("");

  const [protocolos, setProtocolos] = useState<any[]>(protocolosIniciais);
  const [filtroProtStatus, setFiltroProtStatus] = useState<string>("todos");
  const [novoProt, setNovoProt] = useState({
    aluno_id: alunos[0]?.id || "",
    tipo_solicitacao: "justificativa_falta",
    titulo: "",
    descricao: "",
    data_referencia: new Date().toISOString().slice(0, 10),
    solicitante_nome: "",
  });
  const [anexoProt, setAnexoProt] = useState<File | null>(null);
  const [respProtMap, setRespProtMap] = useState<Record<string, string>>({});
  const [abonarAutoMap, setAbonarAutoMap] = useState<Record<string, boolean>>({});

  const [beneficiosMap, setBeneficiosMap] = useState<Record<string, any>>(() => {
    const m: Record<string, any> = {};
    const byAl = new Map((beneficiosIniciais || []).map((b: any) => [String(b.aluno_id), b]));
    for (const al of alunos) {
      const b = byAl.get(String(al.id));
      m[al.id] = {
        usa_merenda: b ? Boolean(b.usa_merenda) : true,
        restricao_alimentar_merenda: b?.restricao_alimentar_merenda || al.alergias_restricoes || "",
        usa_transporte_escolar: Boolean(b?.usa_transporte_escolar),
        linha_transporte: b?.linha_transporte || "",
        kit_uniforme_entregue: Boolean(b?.kit_uniforme_entregue),
        kit_material_entregue: Boolean(b?.kit_material_entregue),
        nis_beneficio_social: b?.nis_beneficio_social || "",
        observacoes: b?.observacoes || "",
      };
    }
    return m;
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  function calcularFrequenciaAluno(alunoId: string) {
    const presAl = presencasResumo.filter((p) => String(p.aluno_id) === String(alunoId));
    const faltAl = faltasResumo.filter((f) => String(f.aluno_id) === String(alunoId));

    const presencas = presAl.filter((p) => p.status === "presente" || p.status === "atraso").length;
    const faltasPres = presAl.filter((p) => p.status === "falta").length;
    const faltasJustPres = presAl.filter((p) => p.status === "justificada").length;

    const faltasReg = faltAl
      .filter((f) => f.tipo === "falta")
      .reduce((acc, f) => acc + Number(f.aulas_perdidas || 1), 0);
    const faltasJustReg = faltAl
      .filter((f) => f.tipo === "falta_justificada" || f.tipo === "abono")
      .reduce((acc, f) => acc + Number(f.aulas_perdidas || 1), 0);

    const faltasNaoJustificadas = Math.max(faltasPres, faltasReg);
    const faltasJustificadas = Math.max(faltasJustPres, faltasJustReg);
    const totalBase = Math.max(presencas + faltasNaoJustificadas + faltasJustificadas, 1);

    const percentualPresenca =
      presAl.length === 0 && faltAl.length === 0
        ? 100
        : Math.max(0, Math.min(100, Math.round(((totalBase - faltasNaoJustificadas) / totalBase) * 100)));

    return {
      totalRegistros: presAl.length + faltAl.length,
      presencas,
      faltasNaoJustificadas,
      faltasJustificadas,
      percentualPresenca,
    };
  }

  async function emitirDocumentoOficial(e: React.FormEvent) {
    e.preventDefault();
    const aluno = alunoMap.get(String(docAlunoId));
    if (!aluno) {
      alert("Selecione um estudante.");
      return;
    }

    setSalvando(true);
    try {
      const codigo = gerarCodigoAutenticidadeDocumento();
      const titulo = rotuloTipoDocumento(docTipo);
      const freqInfo = calcularFrequenciaAluno(aluno.id);
      const boletimAl = boletinsAno.filter((b) => String(b.aluno_id) === String(aluno.id));
      const benefAl = beneficiosMap[aluno.id];

      const resumoPublico =
        docTipo === "atestado_frequencia" || docTipo === "atestado_beneficio_social"
          ? `Frequência apurada: ${freqInfo.percentualPresenca}% (${freqInfo.faltasNaoJustificadas} falta(s) não justificada(s))`
          : docTipo === "historico_escolar"
          ? `Histórico simplificado com ${boletimAl.length} disciplina(s) registrada(s) em ${anoAtual}.`
          : `Matrícula ativa confirmada no ano letivo de ${anoAtual}.`;

      const snapshot = {
        escola_nome: escola?.nome || "Unidade Escolar",
        escola_razao_social: escola?.razao_social || null,
        escola_cnpj: escola?.cnpj || null,
        escola_inep: escola?.codigo_inep || null,
        aluno_nome: aluno.nome,
        aluno_ra: aluno.ra_matricula || null,
        aluno_turma: aluno.ano_escolar || null,
        ano_letivo: String(anoAtual),
        resumo_publico: resumoPublico,
        frequencia: freqInfo,
        boletim: boletimAl,
        nis_beneficio: benefAl?.nis_beneficio_social || "",
        observacao: docObs.trim(),
      };

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_documentos_emitidos")
        .insert({
          escola_id: escolaId,
          aluno_id: aluno.id,
          tipo_documento: docTipo,
          codigo_autenticidade: codigo,
          titulo,
          dados_snapshot: snapshot,
          emitido_por: userId,
          emitido_por_nome: userName,
          valido: true,
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao registrar emissão do documento: " + error.message);
        return;
      }

      if (data) setDocs((prev) => [data, ...prev]);

      abrirPdfDocumentoEscolar({
        codigoAutenticidade: codigo,
        tipoDocumento: docTipo,
        titulo,
        escola,
        aluno,
        anoLetivo: anoAtual,
        emitidoPorNome: userName,
        emitidoEmIso: data?.emitido_em,
        frequenciaInfo: freqInfo,
        boletimLinhas: boletimAl,
        nisBeneficio: benefAl?.nis_beneficio_social || "",
        observacaoExtra: docObs.trim(),
      });

      setDocObs("");
      notify(`Documento emitido com código ${codigo}!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  function reimprimirDocumento(doc: any) {
    const aluno = alunoMap.get(String(doc.aluno_id)) || {
      nome: doc.dados_snapshot?.aluno_nome || "Estudante",
      ra_matricula: doc.dados_snapshot?.aluno_ra || "",
      ano_escolar: doc.dados_snapshot?.aluno_turma || "",
    };
    abrirPdfDocumentoEscolar({
      codigoAutenticidade: doc.codigo_autenticidade,
      tipoDocumento: doc.tipo_documento,
      titulo: doc.titulo,
      escola,
      aluno,
      anoLetivo: Number(doc.dados_snapshot?.ano_letivo || anoAtual),
      emitidoPorNome: doc.emitido_por_nome || userName,
      emitidoEmIso: doc.emitido_em,
      frequenciaInfo: doc.dados_snapshot?.frequencia,
      boletimLinhas: doc.dados_snapshot?.boletim || [],
      pagamentosIr: doc.dados_snapshot?.pagamentos_ir,
      nisBeneficio: doc.dados_snapshot?.nis_beneficio || "",
      observacaoExtra: doc.dados_snapshot?.observacao || "",
    });
  }

  async function revogarDocumento(doc: any) {
    if (!confirm(`Revogar a validade pública do documento ${doc.codigo_autenticidade}?`)) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("escola_documentos_emitidos")
      .update({ valido: false, revogado_em: new Date().toISOString() })
      .eq("id", doc.id);
    if (!error) {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, valido: false } : d)));
      notify(`Documento ${doc.codigo_autenticidade} revogado no validador público.`);
    }
  }

  async function abrirProtocoloSecretaria(e: React.FormEvent) {
    e.preventDefault();
    if (!novoProt.aluno_id || !novoProt.titulo.trim()) return;
    setSalvando(true);
    try {
      let anexoUrl: string | null = null;
      if (anexoProt) {
        const up = await uploadVerticeDocumento("institucional", novoProt.aluno_id, anexoProt);
        if (up.secureUrl) anexoUrl = up.secureUrl;
      }

      const seq = String(Math.floor(1000 + Math.random() * 9000));
      const numProt = `PROT-${anoAtual}-${seq}`;
      const alunoObj = alunoMap.get(String(novoProt.aluno_id));

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_protocolos")
        .insert({
          numero_protocolo: numProt,
          escola_id: escolaId,
          aluno_id: novoProt.aluno_id,
          tipo_solicitacao: novoProt.tipo_solicitacao,
          titulo: novoProt.titulo.trim(),
          descricao: novoProt.descricao.trim(),
          data_referencia: novoProt.data_referencia || null,
          anexo_url: anexoUrl,
          status: "aberto",
          solicitante_id: userId,
          solicitante_nome:
            novoProt.solicitante_nome.trim() || alunoObj?.responsavel_1 || "Secretaria / Família",
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao abrir protocolo: " + error.message);
        return;
      }

      if (data) setProtocolos((prev) => [data, ...prev]);
      setNovoProt({
        ...novoProt,
        titulo: "",
        descricao: "",
        solicitante_nome: "",
      });
      setAnexoProt(null);
      notify(`Protocolo ${numProt} registrado na fila da secretaria!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarStatusProtocolo(
    prot: any,
    novoStatus: "em_analise" | "deferido" | "indeferido"
  ) {
    setSalvando(true);
    try {
      const resposta = (respProtMap[prot.id] ?? prot.resposta_secretaria ?? "").trim();
      const supabase = createVerticeBrowserClient();
      const agora = new Date().toISOString();

      const { error } = await supabase
        .from("escola_protocolos")
        .update({
          status: novoStatus,
          resposta_secretaria: resposta,
          respondido_por: userId,
          respondido_por_nome: userName,
          respondido_em: agora,
        })
        .eq("id", prot.id);

      if (error) {
        alert("Erro ao atualizar protocolo: " + error.message);
        return;
      }

      const deveAbonar =
        novoStatus === "deferido" &&
        prot.tipo_solicitacao === "justificativa_falta" &&
        abonarAutoMap[prot.id] !== false;

      if (deveAbonar && prot.data_referencia) {
        const { data: existFalta } = await supabase
          .from("escola_frequencia_faltas")
          .select("id")
          .eq("aluno_id", prot.aluno_id)
          .eq("data_registro", prot.data_referencia)
          .limit(1)
          .maybeSingle();

        if (existFalta?.id) {
          await supabase
            .from("escola_frequencia_faltas")
            .update({
              tipo: "falta_justificada",
              motivo: `Abonada via ${prot.numero_protocolo}: ${resposta || prot.titulo}`,
              atestado_url: prot.anexo_url || null,
            })
            .eq("id", existFalta.id);
        } else {
          await supabase.from("escola_frequencia_faltas").insert({
            aluno_id: prot.aluno_id,
            escola_id: escolaId,
            data_registro: prot.data_referencia,
            tipo: "falta_justificada",
            aulas_perdidas: 1,
            motivo: `Abonada via ${prot.numero_protocolo}: ${resposta || prot.titulo}`,
            atestado_url: prot.anexo_url || null,
            registrado_por: userId,
            registrado_por_nome: userName,
          });
        }

        await supabase
          .from("escola_presencas")
          .update({
            status: "justificada",
            observacao: `Abonada (${prot.numero_protocolo})`,
          })
          .eq("aluno_id", prot.aluno_id)
          .eq("data_aula", prot.data_referencia);
      }

      setProtocolos((prev) =>
        prev.map((p) =>
          p.id === prot.id
            ? {
                ...p,
                status: novoStatus,
                resposta_secretaria: resposta,
                respondido_por_nome: userName,
                respondido_em: agora,
              }
            : p
        )
      );

      notify(
        deveAbonar && prot.data_referencia
          ? `Protocolo ${prot.numero_protocolo} DEFERIDO e falta do dia ${prot.data_referencia} abonada automaticamente!`
          : `Protocolo ${prot.numero_protocolo} atualizado para ${novoStatus.toUpperCase()}.`
      );
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function salvarBeneficiosPublicos() {
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const rows = alunos.map((al) => {
        const b = beneficiosMap[al.id] || {};
        return {
          escola_id: escolaId,
          aluno_id: al.id,
          ano_letivo: anoAtual,
          usa_merenda: Boolean(b.usa_merenda),
          restricao_alimentar_merenda: String(b.restricao_alimentar_merenda || "").trim(),
          usa_transporte_escolar: Boolean(b.usa_transporte_escolar),
          linha_transporte: String(b.linha_transporte || "").trim(),
          kit_uniforme_entregue: Boolean(b.kit_uniforme_entregue),
          kit_material_entregue: Boolean(b.kit_material_entregue),
          nis_beneficio_social: String(b.nis_beneficio_social || "").trim(),
          observacoes: String(b.observacoes || "").trim(),
          atualizado_por: userId,
          atualizado_em: new Date().toISOString(),
        };
      });

      const { error } = await supabase
        .from("escola_beneficios_publicos")
        .upsert(rows, { onConflict: "aluno_id,ano_letivo" });

      if (error) {
        alert("Erro ao salvar controle de benefícios: " + error.message);
        return;
      }

      notify(`Controle de Merenda, Transporte & Kits salvo para ${rows.length} estudante(s)!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  const protocolosFiltrados = useMemo(
    () =>
      protocolos.filter(
        (p) => filtroProtStatus === "todos" || p.status === filtroProtStatus
      ),
    [protocolos, filtroProtStatus]
  );

  const abertosCount = protocolos.filter(
    (p) => p.status === "aberto" || p.status === "em_analise"
  ).length;

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-slate-300">
        {[
          {
            id: "documentos" as const,
            label: `1. Emissão de Documentos PDF & QR Code (${docs.length})`,
            icon: FileCheck2,
            show: true,
          },
          {
            id: "protocolos" as const,
            label: `2. Fila de Protocolos & Atestados (${abertosCount} em aberto)`,
            icon: ClipboardList,
            show: true,
          },
          {
            id: "beneficios" as const,
            label: "3. Merenda, Transporte & Kits (Rede Pública)",
            icon: Bus,
            show: modulos.moduloPublicaAtivo,
          },
        ]
          .filter((x) => x.show)
          .map((t) => {
            const Icon = t.icon;
            const ativa = aba === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAba(t.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
                  ativa
                    ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                    : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#2D6A4F]" />
                {t.label}
              </button>
            );
          })}
      </div>

      {aba === "documentos" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={emitirDocumentoOficial}
            className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5"
          >
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <QrCode className="h-4 w-4 text-[#2D6A4F]" />
                Emitir Documento Oficial em PDF (A4)
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Gera código de autenticidade exclusivo e QR Code no rodapé para conferência pública instantânea.
              </p>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Estudante *</label>
              <select
                required
                value={docAlunoId}
                onChange={(e) => setDocAlunoId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1B3A36]"
              >
                <option value="">Selecionar estudante...</option>
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {formatarNomeProprioPtBr(a.nome)} ({a.ano_escolar || "Sem turma"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Tipo de Documento *</label>
              <select
                value={docTipo}
                onChange={(e) => setDocTipo(e.target.value as TipoDocumentoEscolar)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1F3F7A]"
              >
                <option value="declaracao_matricula">Declaração / Atestado de Matrícula</option>
                <option value="atestado_frequencia">Atestado de Frequência Escolar</option>
                <option value="historico_escolar">Histórico Escolar Simplificado ({anoAtual})</option>
                {modulos.moduloPublicaAtivo && (
                  <option value="atestado_beneficio_social">
                    Atestado de Frequência p/ Benefícios Sociais (Bolsa Família / Pé-de-Meia)
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Observação adicional no corpo do PDF (opcional)
              </label>
              <textarea
                rows={3}
                value={docObs}
                onChange={(e) => setDocObs(e.target.value)}
                placeholder="Ex.: Válido para fins de passe escolar / comprovação de residência / órgão solicitante..."
                className="w-full rounded-xl border border-slate-200 p-2.5"
              />
            </div>

            <button
              type="submit"
              disabled={salvando || !docAlunoId}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
            >
              <Printer className="h-4 w-4 text-emerald-300" />
              {salvando ? "Gerando & Registrando..." : "Emitir PDF com QR Code de Autenticidade"}
            </button>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 space-y-3">
            <h3 className="text-sm font-extrabold text-[#1B3A36]">
              Documentos Oficiais Emitidos ({docs.length})
            </h3>
            {docs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                Nenhum documento emitido ainda. Use o formulário ao lado para gerar a primeira Declaração ou Atestado.
              </p>
            ) : (
              <div className="space-y-2.5">
                {docs.map((d) => {
                  const alNome =
                    alunoMap.get(String(d.aluno_id))?.nome ||
                    d.dados_snapshot?.aluno_nome ||
                    "Estudante";
                  return (
                    <div
                      key={d.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                        d.valido
                          ? "border-slate-200 bg-slate-50/55"
                          : "border-rose-200 bg-rose-50/40 opacity-80"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10.5px] font-extrabold text-[#1F3F7A] bg-[#EAF2FB] px-2 py-0.5 rounded">
                            {d.codigo_autenticidade}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              d.valido
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {d.valido ? "Válido" : "Revogado"}
                          </span>
                        </div>
                        <p className="font-extrabold text-[#1B3A36]">
                          {d.titulo} — {formatarNomeProprioPtBr(alNome)}
                        </p>
                        <p className="text-[10.5px] text-slate-500">
                          Emitido em {new Date(d.emitido_em).toLocaleString("pt-BR")} por{" "}
                          {d.emitido_por_nome || "Secretaria"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => reimprimirDocumento(d)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1B3A36] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
                        >
                          <Printer className="h-3 w-3 text-emerald-300" /> PDF
                        </button>
                        <a
                          href={`/validar-documento/${encodeURIComponent(d.codigo_autenticidade)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A] hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3 w-3" /> Validar
                        </a>
                        {d.valido && (
                          <button
                            type="button"
                            onClick={() => revogarDocumento(d)}
                            title="Revogar autenticidade deste documento"
                            className="cursor-pointer rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {aba === "protocolos" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={abrirProtocoloSecretaria}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4"
          >
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <Plus className="h-4 w-4 text-[#2D6A4F]" />
                Abrir Protocolo / Requerimento
              </h2>
              <p className="text-[11px] text-slate-500">
                Registre pedidos entregues presencialmente ou gerencie os protocolos enviados pelo Portal do Aluno.
              </p>
            </div>

            <select
              required
              value={novoProt.aluno_id}
              onChange={(e) => setNovoProt({ ...novoProt, aluno_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
            >
              <option value="">Selecionar estudante...</option>
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {formatarNomeProprioPtBr(a.nome)} ({a.ano_escolar || "Sem turma"})
                </option>
              ))}
            </select>

            <select
              value={novoProt.tipo_solicitacao}
              onChange={(e) => setNovoProt({ ...novoProt, tipo_solicitacao: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1F3F7A]"
            >
              {TIPOS_PROTOCOLO.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.label}
                </option>
              ))}
            </select>

            <input
              required
              value={novoProt.titulo}
              onChange={(e) => setNovoProt({ ...novoProt, titulo: e.target.value })}
              placeholder="Assunto * (ex.: Atestado médico — falta do dia 22/12)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold"
            />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                  Data de referência (falta/prova)
                </label>
                <input
                  type="date"
                  value={novoProt.data_referencia}
                  onChange={(e) => setNovoProt({ ...novoProt, data_referencia: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                  Solicitante
                </label>
                <input
                  value={novoProt.solicitante_nome}
                  onChange={(e) => setNovoProt({ ...novoProt, solicitante_nome: e.target.value })}
                  placeholder="Nome do responsável"
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>

            <textarea
              rows={2}
              value={novoProt.descricao}
              onChange={(e) => setNovoProt({ ...novoProt, descricao: e.target.value })}
              placeholder="Detalhes do requerimento..."
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />

            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/35 px-3 py-2 font-bold text-[#1B3A36]">
              <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
              <span className="truncate">
                {anexoProt ? anexoProt.name : "Anexar Atestado / Comprovante (PDF ou Foto)"}
              </span>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => setAnexoProt(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={salvando}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white"
            >
              <Send className="h-3.5 w-3.5 text-emerald-300" />
              Registrar Protocolo
            </button>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#1B3A36]">
                Fila de Protocolos da Secretaria ({protocolosFiltrados.length})
              </h3>
              <div className="flex flex-wrap gap-1">
                {[
                  { id: "todos", label: "Todos" },
                  { id: "aberto", label: "Abertos" },
                  { id: "em_analise", label: "Em Análise" },
                  { id: "deferido", label: "Deferidos" },
                  { id: "indeferido", label: "Indeferidos" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltroProtStatus(f.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[10.5px] font-extrabold ${
                      filtroProtStatus === f.id
                        ? "bg-[#1B3A36] text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {protocolosFiltrados.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                Nenhum protocolo neste filtro.
              </p>
            ) : (
              <div className="space-y-3">
                {protocolosFiltrados.map((p) => {
                  const al = alunoMap.get(String(p.aluno_id));
                  const fechado = p.status === "deferido" || p.status === "indeferido";
                  const ehJustFalta = p.tipo_solicitacao === "justificativa_falta";

                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/55 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#EAF2FB] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#1F3F7A]">
                              {p.numero_protocolo}
                            </span>
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                              {TIPOS_PROTOCOLO.find((x) => x.id === p.tipo_solicitacao)?.label ||
                                p.tipo_solicitacao}
                            </span>
                            {p.data_referencia && (
                              <span className="text-[10px] font-bold text-slate-500">
                                Ref.: {new Date(p.data_referencia + "T12:00:00").toLocaleDateString("pt-BR")}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-extrabold text-[#1B3A36]">
                            {p.titulo} — {formatarNomeProprioPtBr(al?.nome || "Estudante")}
                          </p>
                          {p.descricao && (
                            <p className="mt-0.5 text-[11px] text-slate-600">{p.descricao}</p>
                          )}
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            Solicitante: {p.solicitante_nome} • Aberto em{" "}
                            {new Date(p.criado_em).toLocaleString("pt-BR")}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                              p.status === "deferido"
                                ? "bg-emerald-100 text-emerald-800"
                                : p.status === "indeferido"
                                ? "bg-rose-100 text-rose-800"
                                : p.status === "em_analise"
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {p.status.replace("_", " ")}
                          </span>

                          {p.anexo_url && (
                            <a
                              href={p.anexo_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[10.5px] font-extrabold text-[#1F3F7A] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> Ver Atestado / Anexo
                            </a>
                          )}
                        </div>
                      </div>

                      {fechado ? (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-700">
                          <strong>Despacho da Secretaria ({p.respondido_por_nome || "Gestão"}):</strong>{" "}
                          {p.resposta_secretaria || "Concluído."}
                        </div>
                      ) : (
                        <div className="space-y-2 border-t border-slate-200/80 pt-2.5">
                          <input
                            value={respProtMap[p.id] ?? p.resposta_secretaria ?? ""}
                            onChange={(e) =>
                              setRespProtMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder="Escreva a resposta / despacho oficial da secretaria..."
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {ehJustFalta && p.data_referencia ? (
                              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10.5px] font-bold text-emerald-800">
                                <input
                                  type="checkbox"
                                  checked={abonarAutoMap[p.id] !== false}
                                  onChange={(e) =>
                                    setAbonarAutoMap((prev) => ({
                                      ...prev,
                                      [p.id]: e.target.checked,
                                    }))
                                  }
                                  className="h-4 w-4 accent-[#1B3A36]"
                                />
                                Ao deferir, abonar automaticamente a falta na frequência do aluno
                              </label>
                            ) : (
                              <span />
                            )}

                            <div className="flex flex-wrap gap-1.5">
                              {p.status !== "em_analise" && (
                                <button
                                  type="button"
                                  disabled={salvando}
                                  onClick={() => atualizarStatusProtocolo(p, "em_analise")}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[10.5px] font-extrabold text-indigo-800"
                                >
                                  <Clock className="h-3 w-3" /> Em Análise
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={salvando}
                                onClick={() => atualizarStatusProtocolo(p, "deferido")}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[10.5px] font-extrabold text-white"
                              >
                                <CheckCircle2 className="h-3 w-3" /> Deferir
                              </button>
                              <button
                                type="button"
                                disabled={salvando}
                                onClick={() => atualizarStatusProtocolo(p, "indeferido")}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[10.5px] font-extrabold text-white"
                              >
                                <XCircle className="h-3 w-3" /> Indeferir
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {aba === "beneficios" && modulos.moduloPublicaAtivo && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <Utensils className="h-4 w-4 text-[#2D6A4F]" />
                Controle de Merenda, Transporte Escolar, Uniformes &amp; Benefícios ({anoAtual})
              </h2>
              <p className="text-[11px] text-slate-500">
                Módulo exclusivo da Rede Pública — organiza cartão merenda, rotas de transporte, entrega de kits e NIS para atestados sociais.
              </p>
            </div>
            <button
              type="button"
              disabled={salvando}
              onClick={salvarBeneficiosPublicos}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5 text-emerald-300" />
              {salvando ? "Salvando..." : "Salvar Controle da Escola"}
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Estudante</th>
                  <th className="px-2 py-2.5 text-center">Merenda</th>
                  <th className="px-2 py-2.5">Restrição Alimentar</th>
                  <th className="px-2 py-2.5 text-center">Transp.</th>
                  <th className="px-2 py-2.5">Linha / Rota</th>
                  <th className="px-2 py-2.5 text-center">Uniforme</th>
                  <th className="px-2 py-2.5 text-center">Kit Mat.</th>
                  <th className="px-2 py-2.5">NIS (Social)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alunos.map((al) => {
                  const b = beneficiosMap[al.id] || {};
                  const patch = (p: Record<string, any>) =>
                    setBeneficiosMap((prev) => ({ ...prev, [al.id]: { ...b, ...p } }));
                  return (
                    <tr key={al.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2">
                        <p className="font-extrabold text-[#1B3A36]">
                          {formatarNomeProprioPtBr(al.nome)}
                        </p>
                        <p className="text-[10px] text-slate-400">{al.ano_escolar || "—"}</p>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(b.usa_merenda)}
                          onChange={(e) => patch({ usa_merenda: e.target.checked })}
                          className="h-4 w-4 accent-[#1B3A36]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={b.restricao_alimentar_merenda || ""}
                          onChange={(e) => patch({ restricao_alimentar_merenda: e.target.value })}
                          placeholder="Ex.: Sem lactose"
                          className="w-32 rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(b.usa_transporte_escolar)}
                          onChange={(e) => patch({ usa_transporte_escolar: e.target.checked })}
                          className="h-4 w-4 accent-[#1F3F7A]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          disabled={!b.usa_transporte_escolar}
                          value={b.linha_transporte || ""}
                          onChange={(e) => patch({ linha_transporte: e.target.value })}
                          placeholder="Ex.: Rota 02"
                          className="w-28 rounded-lg border border-slate-200 px-2 py-1 text-[11px] disabled:bg-slate-100"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(b.kit_uniforme_entregue)}
                          onChange={(e) => patch({ kit_uniforme_entregue: e.target.checked })}
                          className="h-4 w-4 accent-emerald-700"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(b.kit_material_entregue)}
                          onChange={(e) => patch({ kit_material_entregue: e.target.checked })}
                          className="h-4 w-4 accent-emerald-700"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={b.nis_beneficio_social || ""}
                          onChange={(e) => patch({ nis_beneficio_social: e.target.value })}
                          placeholder="Nº NIS"
                          className="w-28 rounded-lg border border-slate-200 px-2 py-1 font-mono text-[11px]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
