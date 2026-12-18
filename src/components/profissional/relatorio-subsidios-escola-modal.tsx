"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Printer,
  Send,
  ShieldCheck,
  FileText,
  CheckCircle2,
  Building2,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface RelatorioSubsidiosModalProps {
  aberto: boolean;
  onClose: () => void;
  aluno: any;
  perfilAtual?: any;
  subsidioInicial?: string;
  protocoloCriseInicial?: string;
  podeEditarProtocoloCrise?: boolean;
  onNotify?: (msg: string) => void;
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatarListaOuTexto(val: any, fallback: string): string {
  if (Array.isArray(val) && val.length > 0) return val.join(", ");
  if (typeof val === "string" && val.trim()) return val.trim();
  return fallback;
}

export function RelatorioSubsidiosEscolaModal({
  aberto,
  onClose,
  aluno,
  perfilAtual,
  subsidioInicial = "",
  protocoloCriseInicial = "",
  podeEditarProtocoloCrise,
  onNotify,
}: RelatorioSubsidiosModalProps) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [incluirHipoteseCid, setIncluirHipoteseCid] = useState(false);

  const espStr = String(perfilAtual?.especialidade || "");
  const regStr = String(perfilAtual?.registro_conselho || perfilAtual?.registro_profissional || "");
  const isMaster = perfilAtual?.tipo === "master" || perfilAtual?.tipo === "adm";
  const podeEditarCrise =
    podeEditarProtocoloCrise !== undefined
      ? podeEditarProtocoloCrise
      : isMaster ||
        /psic[oó]log|psicoterap|neuropsic/i.test(espStr) ||
        /(^|[^A-Z])CRP([^A-Z]|$)/i.test(regStr);

  const [hiperfocosPotencialidades, setHiperfocosPotencialidades] = useState(
    formatarListaOuTexto(
      aluno?.forcas_hiperfocos,
      "Boa resposta a apoios visuais estruturados, engajamento com temas de interesse específico e vinculação positiva quando antecipada a rotina."
    )
  );
  const [perfilSensorial, setPerfilSensorial] = useState(
    formatarListaOuTexto(
      aluno?.perfil_sensorial,
      "Sensibilidade a ruídos intensos e transições abruptas; beneficia-se de pausas sensoriais breves e previsibilidade."
    )
  );
  const [barreirasMapeadas, setBarreirasMapeadas] = useState(
    formatarListaOuTexto(
      aluno?.barreiras_conhecidas,
      "Enunciados longos com múltiplos comandos simultâneos podem gerar sobrecarga. Recomenda-se segmentação em etapas curtas (A, B, C)."
    )
  );
  const [protocoloCrise, setProtocoloCrise] = useState(
    protocoloCriseInicial ||
      aluno?.protocolo_crise ||
      "Aguardando preenchimento pela Psicologia / Psicoterapia."
  );
  const [recomendacoesEscola, setRecomendacoesEscola] = useState(
    subsidioInicial ||
      "• Apresentar suporte visual junto a textos narrativos e atividades novas.\n• Antecipar mudanças de rotina, passeios ou avaliações com antecedência.\n• Conceder tempo estendido e verificar compreensão antes do início da tarefa.\n• Manter alinhamento periódico entre Escola, Família e Equipe Clínica."
  );

  useEffect(() => {
    if (subsidioInicial) setRecomendacoesEscola(subsidioInicial);
  }, [subsidioInicial]);

  useEffect(() => {
    if (protocoloCriseInicial) setProtocoloCrise(protocoloCriseInicial);
  }, [protocoloCriseInicial]);

  useEffect(() => {
    if (!aberto) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aberto, onClose]);

  if (!aberto || !aluno) return null;

  const especialistaNome = perfilAtual?.nome_completo || "Especialista Clínico";
  const especialidade = perfilAtual?.especialidade || "Equipe Clínica / Multidisciplinar";
  const registro = perfilAtual?.registro_conselho || perfilAtual?.registro_profissional || "";
  const clinicaNome = perfilAtual?.clinica_nome || "Atendimento Clínico Especializado";

  function imprimirPdfTimbrado() {
    const win = window.open("", "_blank", "width=840,height=960");
    if (!win) {
      alert("Permita pop-ups no navegador para gerar o PDF timbrado.");
      return;
    }

    const hoje = new Date().toLocaleDateString("pt-BR");
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Relatório de Subsídios Clínicos para a Escola — ${escapeHtml(aluno.nome)}</title>
  <style>
    @page { size: A4; margin: 16mm 18mm 16mm 18mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; line-height: 1.48; margin: 0; padding: 0; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #1F3F7A; padding-bottom: 10px; margin-bottom: 14px; }
    .clinic { font-size: 16px; font-weight: 800; color: #1F3F7A; }
    .spec { font-size: 12px; color: #475569; margin-top: 2px; }
    .badge { background: #EAF2FB; color: #1F3F7A; border: 1px solid #5A94D4; font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 99px; text-transform: uppercase; }
    h1 { font-size: 16px; color: #1F3F7A; margin: 0 0 6px 0; }
    .legal { font-size: 10.5px; color: #475569; background: #f8fafc; border-left: 3px solid #5A94D4; padding: 8px 12px; margin-bottom: 14px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f1f5f9; border-radius: 10px; padding: 10px 12px; margin-bottom: 14px; font-size: 11.5px; }
    .sec { margin-bottom: 11px; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 13px; page-break-inside: avoid; }
    .sec-crise { border: 1.5px solid #f59e0b; background: #fffbeb; }
    .sec-title { font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #1F3F7A; letter-spacing: 0.4px; margin-bottom: 5px; }
    .sec-crise .sec-title { color: #92400e; }
    .sec-body { font-size: 12px; white-space: pre-line; color: #1e293b; }
    .sign { margin-top: 26px; text-align: center; font-size: 11.5px; }
    .line { width: 280px; border-top: 1px solid #475569; margin: 0 auto 5px auto; }
    .foot { margin-top: 18px; border-top: 1px solid #e2e8f0; padding-top: 8px; font-size: 9.5px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="clinic">${escapeHtml(clinicaNome)}</div>
      <div class="spec">${escapeHtml(especialistaNome)} • ${escapeHtml(especialidade)}${
      registro ? " • " + escapeHtml(registro) : ""
    }</div>
    </div>
    <span class="badge">Subsídio Técnico Intersetorial</span>
  </div>

  <h1>Relatório de Subsídios Clínicos para Estudo de Caso &amp; PEI Escolar</h1>
  <div class="legal">
    Documento elaborado para apoiar a equipe pedagógica escolar (Coordenação, Professor e AEE) na elaboração do Estudo de Caso, PAEE e PEI, em conformidade com o <strong>Parecer CNE/CP nº 50/2023</strong>, <strong>Decreto nº 12.773/2025</strong>, <strong>Nota Técnica MEC nº 04/2014</strong> e <strong>LGPD (Lei nº 13.709/2018, Art. 14)</strong>.
  </div>

  <div class="grid">
    <div><strong>Estudante:</strong> ${escapeHtml(aluno.nome)}</div>
    <div><strong>Data de Emissão:</strong> ${hoje}</div>
    <div><strong>Ano / Etapa Escolar:</strong> ${escapeHtml(aluno.ano_escolar || "Ensino Regular")}</div>
    <div><strong>Unidade Escolar:</strong> ${escapeHtml(aluno.escola || "A informar pela família")}</div>
    ${
      incluirHipoteseCid && aluno.condicao_hipotese
        ? `<div style="grid-column: span 2;"><strong>Hipótese / Condição Clínica (autorizada):</strong> ${escapeHtml(
            aluno.condicao_hipotese
          )}</div>`
        : ""
    }
  </div>

  <div class="sec">
    <div class="sec-title">1. Hiperfocos, Potencialidades &amp; Ganchos de Engajamento</div>
    <div class="sec-body">${escapeHtml(hiperfocosPotencialidades)}</div>
  </div>

  <div class="sec">
    <div class="sec-title">2. Perfil Sensorial &amp; Autorregulação</div>
    <div class="sec-body">${escapeHtml(perfilSensorial)}</div>
  </div>

  <div class="sec">
    <div class="sec-title">3. Barreiras Funcionais / Comunicacionais Mapeadas</div>
    <div class="sec-body">${escapeHtml(barreirasMapeadas)}</div>
  </div>

  <div class="sec sec-crise">
    <div class="sec-title">4. Protocolo de Manejo em Crise / Sobrecarga (Psicoterapia)</div>
    <div class="sec-body">${escapeHtml(protocoloCrise)}</div>
  </div>

  <div class="sec">
    <div class="sec-title">5. Orientações Práticas &amp; Acomodações Razoáveis (DUA) para a Escola</div>
    <div class="sec-body">${escapeHtml(recomendacoesEscola)}</div>
  </div>

  <div class="sign">
    <div class="line"></div>
    <strong>${escapeHtml(especialistaNome)}</strong><br />
    ${escapeHtml(especialidade)}${registro ? " — " + escapeHtml(registro) : ""}
  </div>

  <div class="foot">
    Documento gerado via Plataforma Vértice • Compartilhamento autorizado pelos responsáveis legais (LGPD Art. 14).
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  async function enviarDiretoParaEscola() {
    setEnviando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const resumoConsolidado = [
        `[Hiperfocos e Potencialidades] ${hiperfocosPotencialidades.trim()}`,
        `[Perfil Sensorial] ${perfilSensorial.trim()}`,
        `[Barreiras Mapeadas] ${barreirasMapeadas.trim()}`,
        `[Como Agir em Crise / Sobrecarga] ${protocoloCrise.trim()}`,
        `[Orientações DUA para Escola] ${recomendacoesEscola.trim()}`,
      ].join("\n\n");

      const { error } = await supabase.from("relatorios_especialistas").insert({
        aluno_id: aluno.id,
        especialista_nome: especialistaNome,
        especialidade,
        titulo: `Subsídio Clínico para Estudo de Caso & PEI (${especialidade})`,
        resumo_clinico: resumoConsolidado,
        orientacoes_sessao: recomendacoesEscola.trim(),
        data_relatorio: new Date().toISOString().slice(0, 10),
      });

      if (error) {
        alert("Erro ao enviar subsídio para a escola: " + error.message);
        return;
      }

      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_nome: `${especialistaNome} (${especialidade})`,
        ambiente: "clinica",
        tipo_evento: "subsidio_escola",
        descricao: `Enviou Relatório de Subsídios Clínicos (${especialidade}) para apoiar a Escola.`,
      });

      onNotify?.("Subsídio clínico enviado diretamente para a Pasta da Escola no Vértice!");
      onClose();
      router.refresh();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl text-xs">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#1F3F7A]" />
            <div>
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                Relatório de Subsídios Clínicos para a Escola — {aluno.nome}
              </h3>
              <p className="text-[11px] text-slate-500">
                Pré-preenchido com os dados da plataforma. Apoia o Estudo de Caso, PAEE e PEI sem expor sigilo terapêutico.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block font-extrabold text-[#1F3F7A]">
              1. Hiperfocos, Potencialidades &amp; Ganchos de Engajamento
            </label>
            <textarea
              rows={2}
              value={hiperfocosPotencialidades}
              onChange={(e) => setHiperfocosPotencialidades(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
          </div>

          <div>
            <label className="mb-1 block font-extrabold text-[#1F3F7A]">
              2. Perfil Sensorial &amp; Autorregulação
            </label>
            <textarea
              rows={2}
              value={perfilSensorial}
              onChange={(e) => setPerfilSensorial(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
          </div>

          <div>
            <label className="mb-1 block font-extrabold text-[#1F3F7A]">
              3. Barreiras Funcionais / Comunicacionais Mapeadas
            </label>
            <textarea
              rows={2}
              value={barreirasMapeadas}
              onChange={(e) => setBarreirasMapeadas(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-2.5"
            />
          </div>

          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1 font-extrabold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                4. Protocolo de Manejo em Crise / Sobrecarga (Como Agir na Escola)
              </label>
              {!podeEditarCrise && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  <Lock className="h-3 w-3" /> Somente leitura (Psicoterapia)
                </span>
              )}
            </div>
            <textarea
              rows={3}
              readOnly={!podeEditarCrise}
              value={protocoloCrise}
              onChange={(e) => {
                if (podeEditarCrise) setProtocoloCrise(e.target.value);
              }}
              className={`w-full rounded-xl border border-amber-300 p-2.5 ${
                podeEditarCrise
                  ? "bg-amber-50/40"
                  : "cursor-not-allowed bg-slate-100/80 text-slate-600"
              }`}
            />
          </div>

          <div>
            <label className="mb-1 block font-extrabold text-emerald-800">
              5. Orientações Práticas &amp; Acomodações Razoáveis (DUA) para a Escola
            </label>
            <textarea
              rows={3}
              value={recomendacoesEscola}
              onChange={(e) => setRecomendacoesEscola(e.target.value)}
              className="w-full rounded-xl border border-emerald-200 bg-emerald-50/25 p-2.5"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 font-bold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-[#5A94D4]" />
              Incluir Hipótese Diagnóstica / CID na via impressa? (Opcional — NT MEC 04/2014)
            </span>
            <input
              type="checkbox"
              checked={incluirHipoteseCid}
              onChange={(e) => setIncluirHipoteseCid(e.target.checked)}
              className="h-4 w-4 accent-[#1F3F7A]"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={imprimirPdfTimbrado}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1F3F7A] bg-[#EAF2FB] px-4 py-2.5 font-extrabold text-[#1F3F7A] hover:bg-[#1F3F7A] hover:text-white transition"
          >
            <Printer className="h-4 w-4" />
            Gerar / Imprimir PDF Timbrado (A4)
          </button>

          <button
            type="button"
            disabled={enviando}
            onClick={enviarDiretoParaEscola}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <Building2 className="h-4 w-4" />
            {enviando ? "Enviando..." : "Enviar Subsídio Direto p/ Escola no Vértice"}
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2 flex items-center gap-1 text-[10.5px] text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          Se a escola ainda não estiver cadastrada no Vértice, use o PDF timbrado acima para entregar via família.
        </div>
      </div>
    </div>
  );
}
