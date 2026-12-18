"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Pill,
  Plus,
  Printer,
  FileText,
  FileUp,
  CheckCircle2,
  X,
  AlertTriangle,
  School,
  Lock,
  Pencil,
  Archive,
  ExternalLink,
  Stethoscope,
  ClipboardList,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { podePrescreverMedicacao } from "@/lib/vertice-conselhos";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface MedicamentoAlunoItem {
  id: string;
  aluno_id: string;
  nome_medicamento: string;
  principio_ativo?: string | null;
  dosagem: string;
  posologia_horarios: string;
  via_administracao?: string | null;
  medico_prescritor?: string | null;
  crm_prescritor?: string | null;
  data_prescricao?: string | null;
  cuidados_alertas?: string | null;
  compartilhar_escola: boolean;
  receita_url?: string | null;
  receita_nome_arquivo?: string | null;
  ativo: boolean;
  criado_em?: string;
}

interface MedicamentosReceitaCardProps {
  alunoId: string;
  alunoNome: string;
  alunoDataNascimento?: string | null;
  medicacaoLegada?: string | null;
  medicamentosIniciais: MedicamentoAlunoItem[];
  usuarioAtualId: string;
  profissionalAtual?: {
    nome_completo?: string | null;
    especialidade?: string | null;
    registro_conselho?: string | null;
    clinica_nome?: string | null;
    telefone?: string | null;
  } | null;
  podePrescrever?: boolean;
}

function escapeHtml(str?: string | null): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function calcularIdadeFmt(dataNasc?: string | null): string {
  if (!dataNasc) return "";
  const d = new Date(dataNasc + (dataNasc.includes("T") ? "" : "T12:00:00"));
  if (Number.isNaN(d.getTime())) return "";
  const hoje = new Date();
  let idade = hoje.getFullYear() - d.getFullYear();
  const m = hoje.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < d.getDate())) idade--;
  return idade >= 0 && idade < 30 ? `${idade} anos` : "";
}

function usuarioPareceMedico(prof?: { especialidade?: string | null; registro_conselho?: string | null } | null): boolean {
  const reg = (prof?.registro_conselho || "").toUpperCase();
  const esp = (prof?.especialidade || "").toLowerCase();
  return (
    reg.includes("CRM") ||
    esp.includes("médic") ||
    esp.includes("medic") ||
    esp.includes("pediatr") ||
    esp.includes("psiquiatr") ||
    esp.includes("neuropediatr") ||
    esp.includes("neurolog")
  );
}

export function MedicamentosReceitaCard({
  alunoId,
  alunoNome,
  alunoDataNascimento,
  medicacaoLegada,
  medicamentosIniciais,
  usuarioAtualId,
  profissionalAtual,
  podePrescrever: podePrescreverProp = true,
}: MedicamentosReceitaCardProps) {
  const ehMedicoCrm = podePrescreverMedicacao(profissionalAtual?.registro_conselho);
  const podePrescrever = Boolean(podePrescreverProp) && ehMedicoCrm;
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const ehMedicoAtual = usuarioPareceMedico(profissionalAtual);

  const [medicamentos, setMedicamentos] = useState<MedicamentoAlunoItem[]>(
    Array.isArray(medicamentosIniciais) ? medicamentosIniciais : []
  );
  const [mostrarHistorico, setMostrarHistorico] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [modoRegistro, setModoRegistro] = useState<"prescricao_medica" | "receita_externa">(
    ehMedicoAtual ? "prescricao_medica" : "receita_externa"
  );
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [arquivoReceita, setArquivoReceita] = useState<File | null>(null);

  const hojeIso = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    nome_medicamento: "",
    principio_ativo: "",
    dosagem: "",
    posologia_horarios: "",
    via_administracao: "Oral",
    medico_prescritor: ehMedicoAtual ? profissionalAtual?.nome_completo || "" : "",
    crm_prescritor: ehMedicoAtual ? profissionalAtual?.registro_conselho || "" : "",
    data_prescricao: hojeIso,
    cuidados_alertas: "",
    compartilhar_escola: true,
    receita_url: "",
    receita_nome_arquivo: "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function alternarModoRegistro(novoModo: "prescricao_medica" | "receita_externa") {
    setModoRegistro(novoModo);
    if (novoModo === "prescricao_medica") {
      setForm((prev) => ({
        ...prev,
        medico_prescritor: prev.medico_prescritor || profissionalAtual?.nome_completo || "",
        crm_prescritor: prev.crm_prescritor || profissionalAtual?.registro_conselho || "",
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        medico_prescritor:
          prev.medico_prescritor === (profissionalAtual?.nome_completo || "")
            ? ""
            : prev.medico_prescritor,
        crm_prescritor:
          prev.crm_prescritor === (profissionalAtual?.registro_conselho || "")
            ? ""
            : prev.crm_prescritor,
      }));
    }
  }

  function abrirNovoModal(preencherTexto?: string) {
    const modoInicial = ehMedicoAtual ? "prescricao_medica" : "receita_externa";
    setModoRegistro(modoInicial);
    setEditandoId(null);
    setErroForm(null);
    setArquivoReceita(null);
    setForm({
      nome_medicamento: preencherTexto || "",
      principio_ativo: "",
      dosagem: "",
      posologia_horarios: "",
      via_administracao: "Oral",
      medico_prescritor: modoInicial === "prescricao_medica" ? profissionalAtual?.nome_completo || "" : "",
      crm_prescritor: modoInicial === "prescricao_medica" ? profissionalAtual?.registro_conselho || "" : "",
      data_prescricao: hojeIso,
      cuidados_alertas: "",
      compartilhar_escola: true,
      receita_url: "",
      receita_nome_arquivo: "",
    });
    setModalAberto(true);
  }

  function abrirEditarModal(m: MedicamentoAlunoItem) {
    setEditandoId(m.id);
    setErroForm(null);
    setArquivoReceita(null);
    setModoRegistro(
      ehMedicoAtual && m.medico_prescritor === profissionalAtual?.nome_completo
        ? "prescricao_medica"
        : "receita_externa"
    );
    setForm({
      nome_medicamento: m.nome_medicamento || "",
      principio_ativo: m.principio_ativo || "",
      dosagem: m.dosagem || "",
      posologia_horarios: m.posologia_horarios || "",
      via_administracao: m.via_administracao || "Oral",
      medico_prescritor: m.medico_prescritor || "",
      crm_prescritor: m.crm_prescritor || "",
      data_prescricao: m.data_prescricao || hojeIso,
      cuidados_alertas: m.cuidados_alertas || "",
      compartilhar_escola: Boolean(m.compartilhar_escola),
      receita_url: m.receita_url || "",
      receita_nome_arquivo: m.receita_nome_arquivo || "",
    });
    setModalAberto(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nome_medicamento.trim() || !form.dosagem.trim() || !form.posologia_horarios.trim()) {
      setErroForm("Preencha o nome do medicamento, a dosagem e a posologia/horários.");
      return;
    }

    if (modoRegistro === "prescricao_medica" && !form.crm_prescritor.trim()) {
      setErroForm("Para emitir como Prescrição Médica, informe o CRM do médico prescritor (ou alterne para 'Registrar Receita Externa').");
      return;
    }

    setSalvando(true);
    setErroForm(null);

    try {
      let receitaUrl = form.receita_url || null;
      let receitaNome = form.receita_nome_arquivo || null;

      if (arquivoReceita) {
        const up = await uploadVerticeDocumento("receitas", alunoId, arquivoReceita);
        if (up.error) {
          setErroForm("Erro ao anexar receita: " + up.error);
          setSalvando(false);
          return;
        }
        receitaUrl = up.secureUrl || null;
        receitaNome = arquivoReceita.name;
      }

      const supabase = createVerticeBrowserClient();
      const payload = {
        aluno_id: alunoId,
        nome_medicamento: form.nome_medicamento.trim(),
        principio_ativo: form.principio_ativo.trim() || null,
        dosagem: form.dosagem.trim(),
        posologia_horarios: form.posologia_horarios.trim(),
        via_administracao: form.via_administracao || "Oral",
        medico_prescritor: form.medico_prescritor.trim() || null,
        crm_prescritor: form.crm_prescritor.trim() || null,
        data_prescricao: form.data_prescricao || hojeIso,
        cuidados_alertas: form.cuidados_alertas.trim() || null,
        compartilhar_escola: form.compartilhar_escola,
        receita_url: receitaUrl,
        receita_nome_arquivo: receitaNome,
        ativo: true,
        atualizado_em: new Date().toISOString(),
      };

      if (editandoId) {
        const { data, error } = await supabase
          .from("medicamentos_aluno")
          .update(payload)
          .eq("id", editandoId)
          .select("*")
          .single();

        if (error) {
          setErroForm(
            error.message.includes("does not exist")
              ? "Tabela medicamentos_aluno ainda não existe no Supabase. Rode o SQL 27 primeiro."
              : error.message
          );
          setSalvando(false);
          return;
        }

        if (data) {
          setMedicamentos((prev) => prev.map((item) => (item.id === editandoId ? data : item)));
        }
        notify("Registro de medicação atualizado com sucesso!");
      } else {
        const { data, error } = await supabase
          .from("medicamentos_aluno")
          .insert({
            ...payload,
            criado_por: usuarioAtualId || null,
          })
          .select("*")
          .single();

        if (error) {
          setErroForm(
            error.message.includes("does not exist")
              ? "Tabela medicamentos_aluno ainda não existe no Supabase. Rode o SQL 27 primeiro."
              : error.message
          );
          setSalvando(false);
          return;
        }

        if (data) {
          setMedicamentos((prev) => [data, ...prev]);
        }
        notify("Medicamento e receita registrados na ficha da criança!");
      }

      setModalAberto(false);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function handleEncerrarUso(med: MedicamentoAlunoItem) {
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("medicamentos_aluno")
      .update({ ativo: false, atualizado_em: new Date().toISOString() })
      .eq("id", med.id);

    if (!error) {
      setMedicamentos((prev) =>
        prev.map((item) => (item.id === med.id ? { ...item, ativo: false } : item))
      );
      notify(`Uso de "${med.nome_medicamento}" movido para o histórico.`);
      router.refresh();
    }
  }

  function imprimirReceituarioTimbrado(med: MedicamentoAlunoItem) {
    const win = window.open("", "_blank", "width=840,height=960");
    if (!win) {
      alert("Permita pop-ups no navegador para abrir a folha de impressão.");
      return;
    }

    const temCrm = Boolean((med.crm_prescritor || "").trim());
    const medicoNome = med.medico_prescritor || "Médico Prescritor (não informado)";
    const crm = med.crm_prescritor || "";
    const clinica = profissionalAtual?.clinica_nome || "Plataforma Vértice — Acompanhamento Integrado";
    const tel = profissionalAtual?.telefone || "";
    const idade = calcularIdadeFmt(alunoDataNascimento);
    const dataPresc = med.data_prescricao
      ? new Date(med.data_prescricao + "T12:00:00").toLocaleDateString("pt-BR")
      : new Date().toLocaleDateString("pt-BR");

    const tituloDoc = temCrm ? "Receituário / Posologia" : "Folha de Posologia & Cuidados";

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(tituloDoc)} — ${escapeHtml(alunoNome)}</title>
  <style>
    @page { size: A4; margin: 16mm 18mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; padding: 0; }
    .sheet { max-width: 720px; margin: 0 auto; padding: 12px 0; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1F3F7A; padding-bottom: 14px; margin-bottom: 20px; }
    .clinic { font-size: 15px; font-weight: 800; color: #1F3F7A; }
    .sub { font-size: 11px; color: #475569; margin-top: 3px; }
    .doc-tag { background: #EAF2FB; color: #1F3F7A; font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 8px; text-transform: uppercase; letter-spacing: 0.04em; }
    .patient-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; margin-bottom: 22px; font-size: 12px; }
    .patient-box strong { color: #1F3F7A; }
    .rx-box { border: 1.5px solid #1F3F7A; border-radius: 12px; padding: 18px 20px; margin-bottom: 24px; }
    .rx-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #5A94D4; letter-spacing: 0.06em; margin-bottom: 8px; }
    .med-name { font-size: 17px; font-weight: 800; color: #0f172a; margin-bottom: 4px; }
    .med-sub { font-size: 12px; color: #475569; margin-bottom: 14px; }
    .posologia { font-size: 13.5px; line-height: 1.6; color: #1e293b; background: #f8fafc; padding: 12px 14px; border-radius: 8px; border-left: 4px solid #1F3F7A; }
    .alerts { margin-top: 14px; background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 10px 14px; font-size: 12px; color: #78350f; }
    .sig-area { margin-top: 64px; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; }
    .sig-line { width: 290px; border-top: 1px solid #334155; padding-top: 6px; text-align: center; font-size: 11.5px; }
    .footer { margin-top: 36px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 10px; color: #64748b; line-height: 1.45; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="clinic">${escapeHtml(clinica)}</div>
        <div class="sub"><strong>Prescritor:</strong> ${escapeHtml(medicoNome)}${crm ? ` • ${escapeHtml(crm)}` : ""}</div>
        ${tel ? `<div class="sub">Contato: ${escapeHtml(tel)}</div>` : ""}
      </div>
      <div class="doc-tag">${escapeHtml(tituloDoc)}</div>
    </div>

    <div class="patient-box">
      <div><strong>Paciente:</strong> ${escapeHtml(alunoNome)}${idade ? ` (${escapeHtml(idade)})` : ""}</div>
      <div style="margin-top:4px;"><strong>Data da prescrição:</strong> ${escapeHtml(dataPresc)} &nbsp;•&nbsp; <strong>Via:</strong> ${escapeHtml(med.via_administracao || "Oral")}</div>
    </div>

    <div class="rx-box">
      <div class="rx-title">Uso ${escapeHtml(med.via_administracao || "Oral")}</div>
      <div class="med-name">${escapeHtml(med.nome_medicamento)} — ${escapeHtml(med.dosagem)}</div>
      ${med.principio_ativo ? `<div class="med-sub">Princípio ativo: ${escapeHtml(med.principio_ativo)}</div>` : `<div class="med-sub"></div>`}
      <div class="posologia">
        <strong>Posologia e Horários:</strong><br/>
        ${escapeHtml(med.posologia_horarios).replace(/\n/g, "<br/>")}
      </div>
      ${
        med.cuidados_alertas
          ? `<div class="alerts"><strong>Cuidados Práticos &amp; Sinais de Observação (Família / Escola / Equipe):</strong><br/>${escapeHtml(
              med.cuidados_alertas
            ).replace(/\n/g, "<br/>")}</div>`
          : ""
      }
    </div>

    <div class="sig-area">
      <div style="font-size:11px; color:#475569;">Local e data: _______________________, ${escapeHtml(dataPresc)}</div>
      <div class="sig-line">
        <strong>${escapeHtml(medicoNome)}</strong><br/>
        ${crm ? escapeHtml(crm) : "Carimbo e Assinatura Médica"}
      </div>
    </div>

    <div class="footer">
      Documento de apoio informativo gerado via Vértice Clínico &amp; Educacional (LGPD Art. 14). A prescrição farmacológica é ato privativo de profissional médico devidamente inscrito no CRM. Medicamentos sujeitos a controle especial (Portaria SVS/MS nº 344/1998) exigem notificação de receita física oficial ou assinatura digital qualificada ICP-Brasil conforme normas da ANVISA/CFM.
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  const ativos = medicamentos.filter((m) => m.ativo);
  const inativos = medicamentos.filter((m) => !m.ativo);
  const temLegado =
    Boolean(medicacaoLegada) &&
    !["nenhum", "nenhuma", "nenhuma informada", "não", "nao"].includes(
      String(medicacaoLegada || "").trim().toLowerCase()
    );

  return (
    <section className="rounded-2xl border-2 border-[#E9A80B]/55 bg-gradient-to-br from-amber-50/65 via-white to-[#EAF2FB]/45 p-5 shadow-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho em destaque */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1F3F7A] text-white shadow-2xs">
            <Pill className="h-4 w-4 text-[#E9A80B]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                Medicação em Uso &amp; Receituário Médico
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                  ativos.length > 0
                    ? "bg-amber-100 text-amber-900"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {ativos.length > 0
                  ? `${ativos.length} em uso ativo`
                  : "Nenhuma medicação ativa"}
              </span>
            </div>
            <p className="text-[11px] text-[#575755]">
              Destaque clínico para toda a equipe multidisciplinar, família e escola (com controle de privacidade LGPD).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inativos.length > 0 && (
            <button
              type="button"
              onClick={() => setMostrarHistorico((v) => !v)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
            >
              {mostrarHistorico ? "Ocultar histórico" : `Histórico (${inativos.length})`}
            </button>
          )}
          {podePrescrever && (
            <button
              type="button"
              onClick={() => abrirNovoModal()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
              {ehMedicoAtual ? "Prescrever / Registrar Receita" : "Registrar Receita Médica"}
            </button>
          )}
        </div>
      </div>

      {/* Lista de Medicamentos Ativos */}
      {ativos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#5A94D4]/40 bg-white/85 p-4 text-xs text-slate-600">
          {temLegado ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-[#1F3F7A]">
                  Registro clínico anterior: {medicacaoLegada}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Estruture este medicamento para anexar receita PDF/foto, definir horários e controlar o compartilhamento com a escola.
                </p>
              </div>
              {podePrescrever && (
                <button
                  type="button"
                  onClick={() => abrirNovoModal(String(medicacaoLegada || ""))}
                  className="cursor-pointer rounded-xl bg-[#EAF2FB] px-3 py-1.5 text-xs font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
                >
                  Estruturar Receita →
                </button>
              )}
            </div>
          ) : (
            <p>
              Nenhum medicamento ativo registrado para <strong>{alunoNome}</strong>. Quando o médico prescrever ou a equipe registrar a receita trazida pela família, ela ficará destacada aqui para todos os autorizados.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {ativos.map((med) => (
            <div
              key={med.id}
              className="flex flex-col justify-between rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#1F3F7A]">
                        {med.nome_medicamento}
                      </span>
                      <span className="rounded-lg bg-[#1F3F7A] px-2 py-0.5 text-[11px] font-extrabold text-white">
                        {med.dosagem}
                      </span>
                      {med.via_administracao && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {med.via_administracao}
                        </span>
                      )}
                    </div>
                    {med.principio_ativo && (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Princípio ativo: {med.principio_ativo}
                      </p>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      med.compartilhar_escola
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {med.compartilhar_escola ? (
                      <>
                        <School className="h-3 w-3" />
                        Visível p/ Escola
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        Clínica &amp; Família
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-2.5 rounded-xl bg-[#EAF2FB]/65 px-3 py-2 text-xs text-[#1F3F7A]">
                  <strong>Posologia &amp; Horários:</strong> {med.posologia_horarios}
                </div>

                {med.cuidados_alertas && (
                  <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50/75 px-3 py-2 text-[11px] text-amber-950">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <div>
                      <strong>Cuidados &amp; Observação:</strong> {med.cuidados_alertas}
                    </div>
                  </div>
                )}

                {(med.medico_prescritor || med.crm_prescritor) && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    <strong>Médico Prescritor:</strong> {med.medico_prescritor || "Informado na receita"}
                    {med.crm_prescritor ? ` (${med.crm_prescritor})` : ""}
                    {med.data_prescricao
                      ? ` • ${new Date(med.data_prescricao + "T12:00:00").toLocaleDateString("pt-BR")}`
                      : ""}
                  </p>
                )}
              </div>

              {/* Ações */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {med.receita_url && (
                    <a
                      href={med.receita_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-extrabold text-emerald-800 hover:bg-emerald-100"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Receita Original (PDF/Foto)
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => imprimirReceituarioTimbrado(med)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#5A94D4]" />
                    {med.crm_prescritor ? "Imprimir Receituário" : "Imprimir Folha de Posologia"}
                  </button>
                </div>

                {podePrescrever && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => abrirEditarModal(med)}
                      title="Editar registro"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1F3F7A]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEncerrarUso(med)}
                      title="Encerrar uso / mover para histórico"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Histórico */}
      {mostrarHistorico && inativos.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs">
          <p className="mb-2 font-bold text-slate-600">Histórico de Medicações Anteriores</p>
          <div className="space-y-1.5">
            {inativos.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600"
              >
                <span>
                  <strong>{m.nome_medicamento}</strong> ({m.dosagem}) — {m.posologia_horarios}
                </span>
                {m.receita_url && (
                  <a
                    href={m.receita_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#1F3F7A] hover:underline"
                  >
                    Ver receita antiga
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL PRESCREVER / REGISTRAR RECEITA EXTERNA */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Pill className="h-5 w-5 text-[#1F3F7A]" />
                <h3 className="text-base font-extrabold text-[#1F3F7A]">
                  {editandoId ? "Editar Medicação / Receita" : `Medicação & Receita — ${alunoNome}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Seletor Ético-Jurídico (CFM / Conselhos) */}
            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              <button
                type="button"
                onClick={() => alternarModoRegistro("receita_externa")}
                className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                  modoRegistro === "receita_externa"
                    ? "border-[#1F3F7A] bg-[#EAF2FB]/70 text-[#1F3F7A]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-[#5A94D4]" />
                <span>
                  <strong className="block">Registrar Receita Externa</strong>
                  <span className="text-[10.5px] opacity-80">
                    Para equipe (psicopedagogo, fono, TO, psicólogo) transcrever/anexar receita trazida pela família.
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => alternarModoRegistro("prescricao_medica")}
                className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                  modoRegistro === "prescricao_medica"
                    ? "border-[#1F3F7A] bg-[#EAF2FB]/70 text-[#1F3F7A]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-[#1F3F7A]" />
                <span>
                  <strong className="block">Prescrição Médica (CRM)</strong>
                  <span className="text-[10.5px] opacity-80">
                    Exclusivo para médicos (Neuropediatra, Psiquiatra, Pediatra) que são os prescritores.
                  </span>
                </span>
              </button>
            </div>

            {erroForm && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {erroForm}
              </div>
            )}

            <form onSubmit={handleSalvar} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-slate-700">
                    Nome do Medicamento *
                  </label>
                  <input
                    required
                    value={form.nome_medicamento}
                    onChange={(e) => setForm({ ...form, nome_medicamento: e.target.value })}
                    placeholder="Ex.: Cloridrato de Metilfenidato (Ritalina)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Dosagem *
                  </label>
                  <input
                    required
                    value={form.dosagem}
                    onChange={(e) => setForm({ ...form, dosagem: e.target.value })}
                    placeholder="Ex.: 10 mg"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Princípio Ativo (opcional)
                  </label>
                  <input
                    value={form.principio_ativo}
                    onChange={(e) => setForm({ ...form, principio_ativo: e.target.value })}
                    placeholder="Ex.: Metilfenidato"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Via de Administração
                  </label>
                  <select
                    value={form.via_administracao}
                    onChange={(e) => setForm({ ...form, via_administracao: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Oral">Oral (comprimido/cápsula)</option>
                    <option value="Gotas / Solução Oral">Gotas / Solução Oral</option>
                    <option value="Sublingual">Sublingual</option>
                    <option value="Tópica">Tópica</option>
                    <option value="Inalatória">Inalatória</option>
                    <option value="Outra">Outra</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Posologia e Horários *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.posologia_horarios}
                  onChange={(e) => setForm({ ...form, posologia_horarios: e.target.value })}
                  placeholder="Ex.: Administrar 1 comprimido (10 mg) às 07h30 pela manhã, após o café da manhã."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {modoRegistro === "prescricao_medica" ? "Médico Prescritor *" : "Médico da Receita"}
                  </label>
                  <input
                    required={modoRegistro === "prescricao_medica"}
                    value={form.medico_prescritor}
                    onChange={(e) => setForm({ ...form, medico_prescritor: e.target.value })}
                    placeholder="Ex.: Dra. Antônia Silva"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {modoRegistro === "prescricao_medica" ? "CRM *" : "CRM do Médico"}
                  </label>
                  <input
                    required={modoRegistro === "prescricao_medica"}
                    value={form.crm_prescritor}
                    onChange={(e) => setForm({ ...form, crm_prescritor: e.target.value })}
                    placeholder="Ex.: CRM-SP 123456"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Data da Receita
                  </label>
                  <input
                    type="date"
                    value={form.data_prescricao}
                    onChange={(e) => setForm({ ...form, data_prescricao: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Cuidados Práticos &amp; Sinais de Alerta (para Escola e Equipe)
                </label>
                <textarea
                  rows={2}
                  value={form.cuidados_alertas}
                  onChange={(e) => setForm({ ...form, cuidados_alertas: e.target.value })}
                  placeholder="Ex.: Observar apetite no horário do lanche/almoço e eventual irritabilidade no fim da tarde."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              {/* Upload de Receita Médica (PDF ou Foto Timbrada) */}
              <div className="rounded-xl border border-dashed border-[#5A94D4]/50 bg-[#EAF2FB]/40 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#1F3F7A]">
                      Anexar Receita Médica Original (PDF ou Foto Timbrada)
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {modoRegistro === "receita_externa"
                        ? "Recomendado: anexe a foto ou PDF da receita emitida pelo médico."
                        : "Opcional: anexe também o PDF assinado digitalmente / papel timbrado."}
                    </p>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => {
                      setArquivoReceita(e.target.files?.[0] || null);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1F3F7A] shadow-2xs hover:bg-[#EAF2FB]"
                  >
                    <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
                    {arquivoReceita ? "Trocar arquivo" : "Selecionar PDF / Foto"}
                  </button>
                </div>

                {arquivoReceita ? (
                  <p className="mt-2 font-bold text-emerald-700">
                    Arquivo selecionado: {arquivoReceita.name}
                  </p>
                ) : form.receita_url ? (
                  <p className="mt-2 text-[11px] font-semibold text-[#1F3F7A]">
                    Receita atual anexada: {form.receita_nome_arquivo || "receita.pdf"}
                  </p>
                ) : null}
              </div>

              {/* Controle LGPD de visibilidade para Escola */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input
                  type="checkbox"
                  checked={form.compartilhar_escola}
                  onChange={(e) => setForm({ ...form, compartilhar_escola: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded accent-[#1F3F7A]"
                />
                <span>
                  <strong className="block text-[#1F3F7A]">
                    Compartilhar posologia e cuidados com a Escola (LGPD Art. 14)
                  </strong>
                  <span className="text-[11px] text-slate-600">
                    Quando marcado, os professores vinculados visualizam o medicamento, horários e sinais de alerta no app e na ficha escolar.
                  </span>
                </span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {salvando
                    ? "Salvando..."
                    : modoRegistro === "prescricao_medica"
                    ? "Salvar Prescrição Médica"
                    : "Salvar Registro de Receita"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
