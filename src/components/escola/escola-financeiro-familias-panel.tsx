"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  ExternalLink,
  Check,
  Printer,
  FileSpreadsheet,
  CheckCircle2,
  QrCode,
  Barcode,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import {
  abrirPdfDocumentoEscolar,
  gerarCodigoAutenticidadeDocumento,
} from "@/lib/escola-documentos-pdf";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaFinanceiroFamiliasPanelProps {
  escolaId: string;
  escola: any;
  userId: string;
  userName: string;
  podeEditar: boolean;
  alunos: any[];
  cobrancasIniciais: any[];
}

export function EscolaFinanceiroFamiliasPanel({
  escolaId,
  escola,
  userId,
  userName,
  podeEditar,
  alunos,
  cobrancasIniciais,
}: EscolaFinanceiroFamiliasPanelProps) {
  const router = useRouter();
  const anoAtual = new Date().getFullYear();

  const [cobrancas, setCobrancas] = useState<any[]>(cobrancasIniciais || []);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [arquivoBoleto, setArquivoBoleto] = useState<File | null>(null);

  const [novaCob, setNovaCob] = useState({
    aluno_id: alunos[0]?.id || "",
    categoria: "mensalidade",
    competencia: `${String(new Date().getMonth() + 1).padStart(2, "0")}/${anoAtual}`,
    descricao: "Mensalidade Escolar",
    valor: "850.00",
    vencimento: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
    linha_digitavel: "",
    pix_copia_cola: "",
    responsavel_cpf: "",
  });

  const [irAlunoId, setIrAlunoId] = useState<string>(alunos[0]?.id || "");
  const [irAno, setIrAno] = useState<number>(anoAtual);
  const [irCpfResp, setIrCpfResp] = useState<string>("");

  const alunoMap = useMemo(() => new Map(alunos.map((a) => [String(a.id), a])), [alunos]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function copiarTexto(chave: string, valor: string, label: string) {
    navigator.clipboard?.writeText(valor);
    setCopiadoId(chave);
    notify(`${label} copiado!`);
    setTimeout(() => setCopiadoId(null), 2500);
  }

  async function lancarCobranca(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar || !novaCob.aluno_id) return;
    const al = alunoMap.get(String(novaCob.aluno_id));
    setSalvando(true);
    try {
      let boletoUrl: string | null = null;
      if (arquivoBoleto) {
        const up = await uploadVerticeDocumento("institucional", novaCob.aluno_id, arquivoBoleto);
        if (up.secureUrl) boletoUrl = up.secureUrl;
      }

      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_cobrancas_familia")
        .insert({
          escola_id: escolaId,
          aluno_id: novaCob.aluno_id,
          responsavel_nome: al?.responsavel_1 || "Responsável Financeiro",
          responsavel_cpf: novaCob.responsavel_cpf.trim() || null,
          categoria: novaCob.categoria,
          competencia:
            novaCob.competencia.trim() ||
            `${String(new Date().getMonth() + 1).padStart(2, "0")}/${anoAtual}`,
          descricao: novaCob.descricao.trim() || "Mensalidade Escolar",
          valor: Number(String(novaCob.valor).replace(",", ".")) || 0,
          vencimento: novaCob.vencimento,
          linha_digitavel: novaCob.linha_digitavel.trim() || null,
          pix_copia_cola: novaCob.pix_copia_cola.trim() || null,
          boleto_pdf_url: boletoUrl,
          status: "pendente",
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao lançar cobrança: " + error.message);
        return;
      }

      if (data) setCobrancas((prev) => [data, ...prev]);
      setNovaCob({
        ...novaCob,
        linha_digitavel: "",
        pix_copia_cola: "",
      });
      setArquivoBoleto(null);
      notify("Mensalidade / cobrança lançada e disponível para o Portal da Família!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarStatus(id: string, novoStatus: "pago" | "pendente" | "isento") {
    if (!podeEditar) return;
    const pagoEm = novoStatus === "pago" ? new Date().toISOString() : null;
    setCobrancas((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: novoStatus, pago_em: pagoEm } : c))
    );
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("escola_cobrancas_familia")
      .update({ status: novoStatus, pago_em: pagoEm })
      .eq("id", id);
    notify(`Status atualizado para ${novoStatus.toUpperCase()}!`);
  }

  async function emitirInformeAnualIr(e: React.FormEvent) {
    e.preventDefault();
    const aluno = alunoMap.get(String(irAlunoId));
    if (!aluno) return;

    const pagasAno = cobrancas.filter((c) => {
      if (String(c.aluno_id) !== String(aluno.id)) return false;
      if (c.status !== "pago") return false;
      const compAno = String(c.competencia || "").includes(String(irAno));
      const pagoAno = String(c.pago_em || "").startsWith(String(irAno));
      return compAno || pagoAno;
    });

    const totalPago = pagasAno.reduce((acc, c) => acc + Number(c.valor || 0), 0);
    const cpfEncontrado =
      irCpfResp.trim() ||
      pagasAno.find((c) => c.responsavel_cpf)?.responsavel_cpf ||
      "";

    setSalvando(true);
    try {
      const codigo = gerarCodigoAutenticidadeDocumento();
      const titulo = `Informe Anual de Pagamentos (IR ${irAno})`;
      const pagamentosIr = {
        anoCalendario: irAno,
        responsavelNome: aluno.responsavel_1 || "Responsável Financeiro",
        responsavelCpf: cpfEncontrado,
        parcelas: pagasAno.map((c) => ({
          competencia: c.competencia || `${irAno}`,
          descricao: c.descricao || "Mensalidade Escolar",
          pago_em: c.pago_em,
          valor: Number(c.valor || 0),
        })),
        totalPago,
      };

      const supabase = createVerticeBrowserClient();
      await supabase.from("escola_documentos_emitidos").insert({
        escola_id: escolaId,
        aluno_id: aluno.id,
        tipo_documento: "informe_rendimentos_ir",
        codigo_autenticidade: codigo,
        titulo,
        dados_snapshot: {
          escola_nome: escola?.nome || "Unidade Escolar",
          escola_razao_social: escola?.razao_social || null,
          escola_cnpj: escola?.cnpj || null,
          escola_inep: escola?.codigo_inep || null,
          aluno_nome: aluno.nome,
          aluno_ra: aluno.ra_matricula || null,
          aluno_turma: aluno.ano_escolar || null,
          ano_letivo: String(irAno),
          resumo_publico: `Informe Anual IR ${irAno} — ${pagasAno.length} parcela(s) quitada(s).`,
          pagamentos_ir: pagamentosIr,
        },
        emitido_por: userId,
        emitido_por_nome: userName,
        valido: true,
      });

      abrirPdfDocumentoEscolar({
        codigoAutenticidade: codigo,
        tipoDocumento: "informe_rendimentos_ir",
        titulo,
        escola,
        aluno,
        anoLetivo: irAno,
        emitidoPorNome: userName,
        pagamentosIr,
      });

      notify(`Informe Anual de IR (${irAno}) gerado com código ${codigo}!`);
    } finally {
      setSalvando(false);
    }
  }

  const totalPagoFam = cobrancas
    .filter((c) => c.status === "pago")
    .reduce((acc, c) => acc + Number(c.valor || 0), 0);
  const totalPendFam = cobrancas
    .filter((c) => c.status === "pendente" || c.status === "atrasado")
    .reduce((acc, c) => acc + Number(c.valor || 0), 0);

  return (
    <div className="space-y-4 text-xs">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-extrabold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs lg:col-span-3">
          <p className="text-[10.5px] font-bold uppercase text-slate-400">
            Recebido das Famílias
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            R$ {totalPagoFam.toFixed(2).replace(".", ",")}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs lg:col-span-3">
          <p className="text-[10.5px] font-bold uppercase text-slate-400">
            Em Aberto / Pendente
          </p>
          <p className="mt-1 text-2xl font-extrabold text-amber-800">
            R$ {totalPendFam.toFixed(2).replace(".", ",")}
          </p>
        </div>

        <form
          onSubmit={emitirInformeAnualIr}
          className="rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB]/45 p-4 shadow-2xs lg:col-span-6 space-y-2"
        >
          <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
            <FileSpreadsheet className="h-4 w-4 text-[#1F3F7A]" />
            Informe Anual de Pagamentos (Imposto de Renda — PDF com QR Code)
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <select
              value={irAlunoId}
              onChange={(e) => setIrAlunoId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold sm:col-span-5"
            >
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {formatarNomeProprioPtBr(a.nome)}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={irAno}
              onChange={(e) => setIrAno(Number(e.target.value || anoAtual))}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-center font-bold sm:col-span-2"
            />
            <input
              value={irCpfResp}
              onChange={(e) => setIrCpfResp(e.target.value)}
              placeholder="CPF Resp. (opcional)"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono sm:col-span-3"
            />
            <button
              type="submit"
              disabled={salvando || !irAlunoId}
              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#1F3F7A] px-3 py-1.5 font-extrabold text-white sm:col-span-2"
            >
              <Printer className="h-3.5 w-3.5 text-[#E9A80B]" /> PDF
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {podeEditar && (
          <form
            onSubmit={lancarCobranca}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
              <Plus className="h-4 w-4 text-[#2D6A4F]" />
              Lançar Mensalidade / Taxa (Boleto + Pix)
            </h3>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Estudante / Família *</label>
              <select
                required
                value={novaCob.aluno_id}
                onChange={(e) => setNovaCob({ ...novaCob, aluno_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
              >
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {formatarNomeProprioPtBr(a.nome)} — {a.responsavel_1 || "Família"}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Categoria</label>
                <select
                  value={novaCob.categoria}
                  onChange={(e) => setNovaCob({ ...novaCob, categoria: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                >
                  <option value="mensalidade">Mensalidade</option>
                  <option value="matricula">Matrícula / Rematrícula</option>
                  <option value="material">Material Didático</option>
                  <option value="passeio">Passeio / Evento</option>
                  <option value="uniforme">Uniforme</option>
                  <option value="outros">Outros</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Competência</label>
                <input
                  value={novaCob.competencia}
                  onChange={(e) => setNovaCob({ ...novaCob, competencia: e.target.value })}
                  placeholder="12/2026"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Valor (R$) *</label>
                <input
                  required
                  value={novaCob.valor}
                  onChange={(e) => setNovaCob({ ...novaCob, valor: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-extrabold"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Vencimento *</label>
                <input
                  required
                  type="date"
                  value={novaCob.vencimento}
                  onChange={(e) => setNovaCob({ ...novaCob, vencimento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>

            <input
              value={novaCob.descricao}
              onChange={(e) => setNovaCob({ ...novaCob, descricao: e.target.value })}
              placeholder="Descrição (ex.: Mensalidade Dezembro/2026)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />

            <input
              value={novaCob.linha_digitavel}
              onChange={(e) => setNovaCob({ ...novaCob, linha_digitavel: e.target.value })}
              placeholder="Linha digitável do boleto (opcional)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px]"
            />

            <input
              value={novaCob.pix_copia_cola}
              onChange={(e) => setNovaCob({ ...novaCob, pix_copia_cola: e.target.value })}
              placeholder="Pix Copia e Cola (opcional)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px]"
            />

            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/35 px-3 py-2 font-bold text-[#1B3A36]">
              <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
              <span className="truncate">
                {arquivoBoleto ? arquivoBoleto.name : "Subir PDF do Boleto (opcional)"}
              </span>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => setArquivoBoleto(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={salvando}
              className="w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white"
            >
              {salvando ? "Lançando..." : "Registrar Mensalidade / Cobrança"}
            </button>
          </form>
        )}

        <section
          className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 ${
            podeEditar ? "lg:col-span-8" : "lg:col-span-12"
          }`}
        >
          <h3 className="text-sm font-extrabold text-[#1B3A36]">
            Mensalidades &amp; Títulos das Famílias ({cobrancas.length})
          </h3>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Estudante / Descrição</th>
                  <th className="px-2.5 py-2.5">Venc.</th>
                  <th className="px-2.5 py-2.5">Valor</th>
                  <th className="px-2.5 py-2.5">Boleto / Pix</th>
                  <th className="px-2.5 py-2.5">Status</th>
                  {podeEditar && <th className="px-3 py-2.5 text-right">Baixa</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cobrancas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3.5 py-6 text-center text-slate-400">
                      Nenhuma mensalidade ou taxa lançada ainda.
                    </td>
                  </tr>
                ) : (
                  cobrancas.map((c) => {
                    const al = alunoMap.get(String(c.aluno_id));
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5">
                          <p className="font-extrabold text-[#1B3A36]">
                            {formatarNomeProprioPtBr(al?.nome || "Estudante")}
                          </p>
                          <p className="text-[10.5px] text-slate-500">
                            {c.competencia} • {c.descricao}
                          </p>
                        </td>
                        <td className="px-2.5 py-2.5 font-semibold text-slate-600">
                          {c.vencimento
                            ? new Date(c.vencimento + "T12:00:00").toLocaleDateString("pt-BR")
                            : "—"}
                        </td>
                        <td className="px-2.5 py-2.5 font-extrabold text-[#1B3A36]">
                          R$ {Number(c.valor || 0).toFixed(2).replace(".", ",")}
                        </td>
                        <td className="px-2.5 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {c.boleto_pdf_url && (
                              <a
                                href={c.boleto_pdf_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-[#EAF2FB] px-2 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
                              >
                                <ExternalLink className="h-3 w-3" /> PDF
                              </a>
                            )}
                            {c.pix_copia_cola && (
                              <button
                                type="button"
                                onClick={() =>
                                  copiarTexto(`pix-${c.id}`, c.pix_copia_cola, "Pix Copia e Cola")
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-800 border border-emerald-200"
                              >
                                {copiadoId === `pix-${c.id}` ? (
                                  <Check className="h-3 w-3" />
                                ) : (
                                  <QrCode className="h-3 w-3" />
                                )}
                                Pix
                              </button>
                            )}
                            {c.linha_digitavel && (
                              <button
                                type="button"
                                onClick={() =>
                                  copiarTexto(`lin-${c.id}`, c.linha_digitavel, "Linha digitável")
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-extrabold text-slate-700"
                              >
                                {copiadoId === `lin-${c.id}` ? (
                                  <Check className="h-3 w-3" />
                                ) : (
                                  <Barcode className="h-3 w-3" />
                                )}
                                Cód.
                              </button>
                            )}
                            {!c.boleto_pdf_url && !c.pix_copia_cola && !c.linha_digitavel && (
                              <span className="text-[10px] text-slate-400">Manual</span>
                            )}
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                              c.status === "pago"
                                ? "bg-emerald-100 text-emerald-800"
                                : c.status === "isento"
                                ? "bg-slate-200 text-slate-700"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        {podeEditar && (
                          <td className="px-3 py-2.5 text-right space-x-1">
                            {c.status !== "pago" && (
                              <button
                                type="button"
                                onClick={() => atualizarStatus(c.id, "pago")}
                                className="cursor-pointer rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white"
                              >
                                Pago
                              </button>
                            )}
                            {c.status !== "isento" && (
                              <button
                                type="button"
                                onClick={() => atualizarStatus(c.id, "isento")}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600"
                              >
                                Isentar
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
