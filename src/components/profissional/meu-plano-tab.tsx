"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  ShieldCheck,
  Users,
  FileText,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  Building2,
  Archive,
  RotateCcw,
  Receipt,
  X,
  Plus,
  Minus,
  Printer,
  Calendar,
  Lock,
  Tag,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface MeuPlanoTabProps {
  usuarioId: string;
  isMaster?: boolean;
  isPlanoGratuito?: boolean;
  alunos?: any[];
  licencaStatus: any;
  planos: any[];
  faturas: any[];
  historicoLicencas?: any[];
}

function fmtBRL(v: number): string {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function fmtDataBr(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso.includes("T") ? iso : iso + "T12:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR");
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  equipe_gratuita: { label: "Plano Gratuito (Convidado)", cls: "bg-[#A99BE8]/30 text-[#1F3F7A]" },
  trial: { label: "Período de Teste (Trial 7 dias)", cls: "bg-indigo-100 text-indigo-800" },
  ativa: { label: "Assinatura Ativa", cls: "bg-emerald-100 text-emerald-800" },
  cortesia: { label: "Acesso Cortesia", cls: "bg-amber-100 text-amber-900" },
  pendente: { label: "Pagamento Pendente", cls: "bg-amber-100 text-amber-900" },
  atrasada: { label: "Mensalidade em Atraso", cls: "bg-rose-100 text-rose-800" },
  suspensa: { label: "Modo Consulta (Suspensa)", cls: "bg-rose-100 text-rose-800" },
  cancelada: { label: "Cancelada", cls: "bg-slate-200 text-slate-700" },
};

export function MeuPlanoTab({
  usuarioId,
  isMaster = false,
  isPlanoGratuito = false,
  alunos = [],
  licencaStatus,
  planos,
  faturas,
  historicoLicencas = [],
}: MeuPlanoTabProps) {
  const router = useRouter();
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [salvandoFiscal, setSalvandoFiscal] = useState(false);
  const [atualizandoPlano, setAtualizandoPlano] = useState(false);
  const [alterandoAlunoId, setAlterandoAlunoId] = useState<string | null>(null);
  const [filtroLicenca, setFiltroLicenca] = useState<"ativos" | "arquivados">("ativos");
  const [toast, setToast] = useState<string | null>(null);
  const [histLocal, setHistLocal] = useState<any[]>(historicoLicencas);
  const [modalExtratoAluno, setModalExtratoAluno] = useState<any | null>(null);
  const [modalPagarFatura, setModalPagarFatura] = useState<any | null>(null);

  const planoCoord =
    planos.find((p) => p.codigo === "coordenador_base") || {
      valor_mensal_base: 97,
      licencas_inclusas: 5,
      valor_licenca_extra: 15,
      dias_trial: 7,
    };

  const base = Number(planoCoord.valor_mensal_base || 97);
  const inclusas = Number(planoCoord.licencas_inclusas || 5);
  const extraVal = Number(planoCoord.valor_licenca_extra || 15);

  const stKey = licencaStatus?.status || (isPlanoGratuito ? "equipe_gratuita" : "ativa");
  const ehGratuito = Boolean(isPlanoGratuito || (!isMaster && stKey === "equipe_gratuita"));
  const cupomDestaque = licencaStatus?.cupom_destaque || null;

  const contratadasAtuais = Math.max(inclusas, Number(licencaStatus?.licencas_contratadas || inclusas));
  const contratadasProx = Math.max(
    inclusas,
    Number(licencaStatus?.licencas_proximo_ciclo || contratadasAtuais)
  );
  const ativos = Number(licencaStatus?.alunos_ativos || 0);
  const minimoPermitido = Math.max(inclusas, ativos);

  const [licencasDesejadas, setLicencasDesejadas] = useState<number>(contratadasProx);

  const [fiscalForm, setFiscalForm] = useState({
    documento_fiscal: licencaStatus?.documento_fiscal || "",
    razao_social_fiscal: licencaStatus?.razao_social_fiscal || "",
    endereco_fiscal: licencaStatus?.endereco_fiscal || "",
    forma_pagamento: licencaStatus?.forma_pagamento || "pix",
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalExtratoAluno(null);
        setModalPagarFatura(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  function stepLicencas(delta: number) {
    setLicencasDesejadas((prev) => Math.max(minimoPermitido, Math.min(500, prev + delta)));
  }

  function startHold(delta: number) {
    stepLicencas(delta);
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => {
      stepLicencas(delta);
    }, 110);
  }

  function stopHold() {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  const extrasQtd = Math.max(0, licencasDesejadas - inclusas);
  const subtotalExtras = extrasQtd * extraVal;
  const brutoSimulado = base + subtotalExtras;
  const descPct = Number(licencaStatus?.desconto_percentual || 0);
  const descFixo = Number(licencaStatus?.desconto_fixo || 0);
  const valorDesconto =
    descPct > 0 ? Number(((brutoSimulado * descPct) / 100).toFixed(2)) : Math.min(brutoSimulado, descFixo);
  const totalSimulado = Math.max(0, brutoSimulado - valorDesconto);
  const houveAlteracao = licencasDesejadas !== contratadasProx;

  const badge = STATUS_BADGE[stKey] || STATUS_BADGE.equipe_gratuita;
  const contratadas = Number(licencaStatus?.licencas_contratadas || 0);
  const pctUso = contratadas > 0 ? Math.min(100, Math.round((ativos / contratadas) * 100)) : 0;

  const histPorAluno = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const h of histLocal) {
      const arr = map.get(h.aluno_id) || [];
      arr.push(h);
      map.set(h.aluno_id, arr);
    }
    return map;
  }, [histLocal]);

  // No Plano Gratuito: exibe as crianças vinculadas como Convidado!
  // No Plano Coordenador: exibe as crianças onde ele é o profissional responsável (que consomem licença).
  const alunosDaLista = useMemo(() => {
    if (ehGratuito) {
      return (alunos || []).filter((a) => !a.arquivado);
    }
    const baseList = (alunos || []).filter(
      (a) => isMaster || a.profissional_responsavel_id === usuarioId
    );
    return [...baseList].sort((a, b) => {
      const pendA = (histPorAluno.get(a.id) || []).some(
        (h) => h.status === "pendente" || h.status === "atrasado"
      )
        ? 0
        : 1;
      const pendB = (histPorAluno.get(b.id) || []).some(
        (h) => h.status === "pendente" || h.status === "atrasado"
      )
        ? 0
        : 1;
      if (pendA !== pendB) return pendA - pendB;
      return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
    });
  }, [alunos, ehGratuito, isMaster, usuarioId, histPorAluno]);

  const alunosAtivosLista = useMemo(
    () => alunosDaLista.filter((a) => !a.arquivado),
    [alunosDaLista]
  );
  const alunosArquivadosLista = useMemo(
    () => alunosDaLista.filter((a) => Boolean(a.arquivado)),
    [alunosDaLista]
  );
  const listaExibida =
    ehGratuito || filtroLicenca === "ativos" ? alunosAtivosLista : alunosArquivadosLista;

  const hojeIso = new Date().toISOString().slice(0, 10);
  const faturasEmAberto = (faturas || []).filter(
    (f) => f.status === "pendente" || f.status === "atrasada"
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  async function handleAtualizarPlanoLicencas() {
    if (licencasDesejadas < ativos) {
      alert(
        `Você tem ${ativos} criança(s) ativa(s). Arquive alunos antes de reduzir para ${licencasDesejadas} licenças.`
      );
      return;
    }
    setAtualizandoPlano(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_profissional_atualizar_licencas", {
        p_novas_licencas: licencasDesejadas,
      });
      if (error || !data?.ok) {
        alert(error?.message || data?.error || "Não foi possível atualizar o plano agora.");
        return;
      }
      notify(
        `Plano atualizado para ${licencasDesejadas} licenças! Próxima fatura (${fmtBRL(
          data.valor_proximo_ciclo
        )}) agendada como "A ser emitida" para ${fmtDataBr(data.proximo_vencimento)}.`
      );
      router.refresh();
    } finally {
      setAtualizandoPlano(false);
    }
  }

  function abrirComprovanteVertice(fatura: any) {
    const win = window.open("", "_blank", "width=760,height=860");
    if (!win) {
      alert("Permita pop-ups para abrir o comprovante.");
      return;
    }
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Comprovante de Pagamento — Vértice</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; padding: 32px; }
    .box { max-width: 640px; margin: 0 auto; border: 1.5px solid #1F3F7A; border-radius: 14px; padding: 26px; }
    .top { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1F3F7A; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 20px; font-weight: 800; color: #1F3F7A; }
    .tag { background: #dcfce7; color: #166534; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 99px; text-transform: uppercase; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
    .total { display: flex; justify-content: space-between; padding: 14px 0 4px; font-size: 18px; font-weight: 800; color: #1F3F7A; }
    .foot { margin-top: 24px; font-size: 11px; color: #64748b; }
  </style>
</head>
<body>
  <div class="box">
    <div class="top">
      <div>
        <div class="brand">Vértice Ltda</div>
        <div style="font-size:11px;color:#475569;">Comprovante de Quitação de Assinatura SaaS</div>
      </div>
      <span class="tag">Pago</span>
    </div>
    <div class="row"><span>Descrição</span><strong>${String(fatura.descricao || "")}</strong></div>
    <div class="row"><span>Competência</span><strong>${String(fatura.competencia || "")}</strong></div>
    <div class="row"><span>Vencimento</span><strong>${fmtDataBr(fatura.vencimento)}</strong></div>
    <div class="row"><span>Data do Pagamento</span><strong>${fmtDataBr(fatura.pago_em || fatura.vencimento)}</strong></div>
    <div class="row"><span>Forma de Pagamento</span><strong>${String(fatura.forma_pagamento || "PIX").toUpperCase()}</strong></div>
    <div class="row"><span>NFS-e</span><strong>${fatura.nf_numero ? "#" + fatura.nf_numero : "Emitida pela Vértice"}</strong></div>
    <div class="total"><span>Valor Quitado</span><span>${fmtBRL(fatura.valor_liquido)}</span></div>
    <div class="foot">Documento emitido eletronicamente pela Plataforma Vértice (Vértice Ltda). ID Fatura: ${fatura.id}</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  async function alternarArquivamento(aluno: any) {
    const novoArq = !aluno.arquivado;
    const msg = novoArq
      ? `Arquivar ${aluno.nome}? O prontuário continua salvo em modo consulta pela LGPD e esta licença volta a ficar disponível imediatamente.`
      : `Reativar ${aluno.nome} nas suas licenças ativas?`;
    if (!confirm(msg)) return;

    setAlterandoAlunoId(aluno.id);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("alunos")
        .update({
          arquivado: novoArq,
          arquivado_em: novoArq ? new Date().toISOString() : null,
        })
        .eq("id", aluno.id);

      if (error) {
        alert("Erro ao atualizar licença do aluno: " + error.message);
      } else {
        notify(
          novoArq
            ? `Licença de ${aluno.nome} liberada (aluno arquivado com histórico protegido).`
            : `${aluno.nome} reativado na sua carteira!`
        );
        router.refresh();
      }
    } finally {
      setAlterandoAlunoId(null);
    }
  }

  async function alternarStatusParcelaAluno(parcela: any) {
    const novoStatus = parcela.status === "pago" ? "pendente" : "pago";
    const agora = new Date().toISOString();
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("historico_licencas_aluno")
      .update({
        status: novoStatus,
        pago_em: novoStatus === "pago" ? agora : null,
      })
      .eq("id", parcela.id);

    if (!error) {
      setHistLocal((prev) =>
        prev.map((h) =>
          h.id === parcela.id
            ? { ...h, status: novoStatus, pago_em: novoStatus === "pago" ? agora : null }
            : h
        )
      );
      notify(
        novoStatus === "pago"
          ? `Parcela ${parcela.competencia} marcada como paga!`
          : `Parcela ${parcela.competencia} marcada como pendente.`
      );
      router.refresh();
    }
  }

  async function salvarDadosFiscais(e: React.FormEvent) {
    e.preventDefault();
    if (ehGratuito) return;
    setSalvandoFiscal(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("assinaturas_profissional")
        .upsert(
          {
            usuario_id: usuarioId,
            documento_fiscal: fiscalForm.documento_fiscal.trim() || null,
            razao_social_fiscal: fiscalForm.razao_social_fiscal.trim() || null,
            endereco_fiscal: fiscalForm.endereco_fiscal.trim() || null,
            forma_pagamento: fiscalForm.forma_pagamento || "pix",
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: "usuario_id" }
        );

      if (error) {
        alert("Erro ao salvar dados fiscais: " + error.message);
      } else {
        notify("Dados fiscais para emissão de NFS-e salvos!");
        router.refresh();
      }
    } finally {
      setSalvandoFiscal(false);
    }
  }

  const extratoModalItens = modalExtratoAluno
    ? histPorAluno.get(modalExtratoAluno.id) || []
    : [];

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Alerta limpo apenas sobre mensalidade Vértice em aberto (nunca no plano gratuito) */}
      {!ehGratuito && faturasEmAberto.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-3.5 text-xs text-amber-950 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-extrabold">
                Mensalidade Vértice em aberto: {faturasEmAberto[0].descricao} •{" "}
                {fmtBRL(faturasEmAberto[0].valor_liquido)}
              </p>
              <p className="mt-0.5 text-[11px] text-amber-900">
                Vencimento: <strong>{fmtDataBr(faturasEmAberto[0].vencimento)}</strong>
                {faturasEmAberto[0].vencimento < hojeIso ? " (Vencida)" : ""} — Regularize via PIX ou Cartão de Crédito.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalPagarFatura(faturasEmAberto[0])}
            className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
          >
            Pagar Mensalidade →
          </button>
        </div>
      )}

      {/* Resumo da Assinatura + Lista Fixa com Scroll das Licenças + Minha Mensalidade */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="flex flex-col rounded-2xl border border-[#D1D3CB] bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase text-[#5A94D4]">Seu Plano Vértice</p>
              <h3 className="mt-0.5 text-lg font-extrabold text-[#1F3F7A]">
                {ehGratuito
                  ? "Equipe Multidisciplinar (Plano Gratuito)"
                  : licencaStatus?.plano_nome || "Profissional Coordenador"}
              </h3>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${badge.cls}`}>
              {badge.label}
            </span>
          </div>

          {stKey === "trial" && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-900">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                Período gratuito de 7 dias:{" "}
                <strong>{licencaStatus?.dias_restantes_trial ?? 0} dia(s) restante(s)</strong>.
              </span>
            </div>
          )}

          {ehGratuito && (
            <div className="mt-3 rounded-xl border border-[#A99BE8]/55 bg-[#EAF2FB]/65 px-3.5 py-3 text-xs text-[#1F3F7A]">
              Você está no <strong>Plano Gratuito (R$ 0,00/mês)</strong>: pode consultar fichas, enviar relatos, pareceres, receitas, usar a Agenda e as Bibliotecas em todas as crianças onde foi convidado(a). Nenhuma cobrança é gerada enquanto você não cadastrar uma criança própria no seu Consultório / Clínica (PTI).
            </div>
          )}

          {/* Barra de Licenças (somente para quem coordena crianças) */}
          {!ehGratuito && (
            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-[#1F3F7A]">
                  <Users className="h-4 w-4 text-[#5A94D4]" />
                  Licenças de Alunos Ativos (Coordenação de PEI)
                </span>
                <span className="font-extrabold text-[#1F3F7A]">
                  {ativos} / {contratadas} em uso
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${
                    pctUso >= 95 ? "bg-rose-600" : pctUso >= 80 ? "bg-amber-500" : "bg-[#1F3F7A]"
                  }`}
                  style={{ width: `${pctUso}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Crianças arquivadas ({alunosArquivadosLista.length}) permanecem salvas em modo consulta pela LGPD e{" "}
                <strong>não consomem licença</strong>.
              </p>
            </div>
          )}

          {/* LISTA FIXA COM FLEXBOX E BARRA DE ROLAGEM — ALUNOS VINCULADOS / LICENÇAS */}
          <div className="mt-4 flex flex-col rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5">
              <span className="text-xs font-extrabold text-[#1F3F7A]">
                {ehGratuito
                  ? `Crianças Vinculadas ao seu Acesso (${alunosAtivosLista.length})`
                  : "Alunos / Licenças Alocadas"}
              </span>
              {!ehGratuito && (
                <div className="flex gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setFiltroLicenca("ativos")}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 font-bold ${
                      filtroLicenca === "ativos"
                        ? "bg-[#1F3F7A] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Ativas ({alunosAtivosLista.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltroLicenca("arquivados")}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 font-bold ${
                      filtroLicenca === "arquivados"
                        ? "bg-amber-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Arquivadas ({alunosArquivadosLista.length})
                  </button>
                </div>
              )}
            </div>

            <div className="vertice-scroll flex h-[245px] flex-col gap-2 overflow-y-auto p-3">
              {listaExibida.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-center text-xs text-slate-400">
                  {ehGratuito
                    ? "Nenhuma criança vinculada ao seu acesso como convidado ainda."
                    : filtroLicenca === "ativos"
                    ? "Nenhuma licença de aluno ativa alocada ainda."
                    : "Nenhuma criança arquivada."}
                </div>
              ) : (
                listaExibida.map((al) => {
                  const ehConvidadoNesteAluno = ehGratuito || al.profissional_responsavel_id !== usuarioId;
                  return (
                    <div
                      key={al.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={
                              ehConvidadoNesteAluno
                                ? `/profissional/criancas/${al.id}/apoio`
                                : `/profissional/criancas/${al.id}`
                            }
                            className="truncate font-extrabold text-[#1F3F7A] hover:underline"
                          >
                            {al.nome}
                          </Link>
                          {ehConvidadoNesteAluno ? (
                            <span className="rounded-full bg-[#A99BE8]/30 px-2 py-0.5 text-[9.5px] font-extrabold text-[#1F3F7A]">
                              Convidado (Plano Gratuito)
                            </span>
                          ) : al.arquivado ? (
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9.5px] font-extrabold text-slate-700">
                              Arquivado (Livre)
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-800">
                              1 Licença Ativa
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {al.condicao_hipotese || "Em acompanhamento"}
                          {al.responsavel_1 ? ` • Resp.: ${al.responsavel_1}` : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!ehConvidadoNesteAluno && (
                          <button
                            type="button"
                            onClick={() => setModalExtratoAluno(al)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[11px] font-extrabold text-white hover:opacity-95"
                          >
                            <Receipt className="h-3 w-3" />
                            Extrato
                          </button>
                        )}
                        <Link
                          href={
                            ehConvidadoNesteAluno
                              ? `/profissional/criancas/${al.id}/apoio`
                              : `/profissional/criancas/${al.id}`
                          }
                          className="rounded-lg bg-[#EAF2FB] px-2.5 py-1 text-[11px] font-bold text-[#1F3F7A] hover:bg-[#5A94D4]/20"
                        >
                          {ehConvidadoNesteAluno ? "Abrir Ficha" : "Perfil"}
                        </Link>
                        {!ehConvidadoNesteAluno && (
                          <button
                            type="button"
                            disabled={alterandoAlunoId === al.id}
                            onClick={() => alternarArquivamento(al)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                            title={al.arquivado ? "Reativar aluno" : "Arquivar para liberar licença"}
                          >
                            {al.arquivado ? (
                              <RotateCcw className="h-3 w-3" />
                            ) : (
                              <Archive className="h-3 w-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* CARD DIREITO: ZERO COBRANÇA NO PLANO GRATUITO OU EXTRATO MINHA MENSALIDADE NO COORDENADOR */}
        {ehGratuito ? (
          <section className="flex flex-col justify-between rounded-2xl border border-[#A99BE8]/50 bg-gradient-to-br from-[#EAF2FB]/80 via-white to-[#A99BE8]/15 p-5 shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#5A94D4]/20 pb-3">
                <div className="flex items-center gap-2 text-[#1F3F7A]">
                  <CreditCard className="h-4 w-4 text-[#5A94D4]" />
                  <h3 className="text-base font-extrabold">Minha Mensalidade</h3>
                </div>
                <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                  Gratuito
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
                  Valor Atual do seu Plano
                </p>
                <p className="mt-1 text-3xl font-extrabold text-emerald-700">R$ 0,00</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Sem mensalidade enquanto atuar como especialista convidado(a).
                </p>
              </div>

              <div className="rounded-xl border border-[#5A94D4]/30 bg-white p-3.5 text-xs space-y-2">
                <p className="font-extrabold text-[#1F3F7A]">
                  Quer coordenar suas próprias crianças no Vértice?
                </p>
                <p className="text-[11px] leading-relaxed text-slate-600">
                  Ao adicionar sua primeira criança própria na aba <strong>Crianças</strong>, você ativa{" "}
                  <strong>{planoCoord.dias_trial || 7} dias de teste grátis</strong> com PEI completo, IA clínica, convites e até{" "}
                  <strong>{inclusas} licenças</strong> inclusas.
                </p>
                {cupomDestaque && (
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] text-indigo-900">
                    <p className="flex items-center gap-1 font-extrabold">
                      <Tag className="h-3.5 w-3.5 text-indigo-600" />
                      Benefício de entrada: {cupomDestaque.codigo}
                    </p>
                    <p className="mt-0.5 text-[10.5px]">
                      {cupomDestaque.tipo_desconto === "percentual"
                        ? `${cupomDestaque.valor_desconto}% OFF`
                        : `${fmtBRL(cupomDestaque.valor_desconto)} OFF`}{" "}
                      nos {cupomDestaque.duracao_meses} primeiros meses (1 uso por conta).
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Link
              href="/profissional/criancas"
              className="mt-4 flex w-full items-center justify-center rounded-xl bg-[#1F3F7A] py-2.5 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
            >
              Adicionar minha 1ª Criança (Testar 7 dias grátis) →
            </Link>
          </section>
        ) : (
          <section className="flex flex-col justify-between rounded-2xl border border-[#5A94D4]/35 bg-gradient-to-br from-[#EAF2FB]/70 via-white to-white p-5 shadow-xs">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-[#5A94D4]/20 pb-3">
                <div className="flex items-center gap-2 text-[#1F3F7A]">
                  <CreditCard className="h-4 w-4 text-[#5A94D4]" />
                  <h3 className="text-base font-extrabold">Minha Mensalidade</h3>
                </div>
                <span className="rounded-lg bg-[#1F3F7A] px-2.5 py-0.5 text-xs font-extrabold text-white">
                  {licencasDesejadas} licenças
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#5A94D4]/25 bg-white/90 px-3 py-2 text-[11px] text-[#1F3F7A]">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#5A94D4]" />
                <span>
                  <strong>Vigência atual:</strong> {fmtDataBr(licencaStatus?.ciclo_inicio)} até{" "}
                  <strong>{fmtDataBr(licencaStatus?.ciclo_fim)}</strong>
                </span>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
                  Composição da Próxima Mensalidade
                </p>

                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-bold text-[#1F3F7A]">Plano Coordenador Base</p>
                    <p className="text-[11px] text-slate-500">
                      Inclui {inclusas} licenças + PEI + IA
                    </p>
                  </div>
                  <span className="font-extrabold text-slate-800">{fmtBRL(base)}</span>
                </div>

                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-bold text-[#1F3F7A]">Licenças Adicionais</p>
                    <p className="text-[11px] text-slate-500">
                      {extrasQtd} aluno(s) extra × {fmtBRL(extraVal)}/mês
                    </p>
                  </div>
                  <span className="font-extrabold text-slate-800">{fmtBRL(subtotalExtras)}</span>
                </div>

                {valorDesconto > 0 && (
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-emerald-700">
                    <div>
                      <p className="font-bold">
                        Desconto {licencaStatus?.cupom_codigo ? `(${licencaStatus.cupom_codigo})` : "Promocional"}
                      </p>
                    </div>
                    <span className="font-extrabold">-{fmtBRL(valorDesconto)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div>
                    <p className="text-xs font-extrabold uppercase text-[#1F3F7A]">
                      Total Mensal Previsto
                    </p>
                    <p className="text-[10.5px] text-slate-500">
                      PIX mensal ou Cartão recorrente
                    </p>
                  </div>
                  <span className="text-2xl font-extrabold text-[#1F3F7A]">
                    {fmtBRL(totalSimulado)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white p-3">
                <p className="mb-2 text-[11px] font-bold text-[#1F3F7A]">
                  Quantidade de licenças (ajuste de 1 em 1 — segure para acelerar)
                </p>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={licencasDesejadas <= minimoPermitido}
                    onPointerDown={() => startHold(-1)}
                    onPointerUp={stopHold}
                    onPointerLeave={stopHold}
                    onPointerCancel={stopHold}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-[#1F3F7A] hover:bg-[#EAF2FB] disabled:cursor-not-allowed disabled:opacity-40 select-none"
                    title="Diminuir 1 licença"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <input
                    type="number"
                    min={minimoPermitido}
                    max={500}
                    value={licencasDesejadas}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      if (!Number.isNaN(n)) {
                        setLicencasDesejadas(Math.max(minimoPermitido, Math.min(500, n)));
                      }
                    }}
                    className="h-10 w-24 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB]/40 text-center text-base font-extrabold text-[#1F3F7A]"
                  />

                  <button
                    type="button"
                    disabled={licencasDesejadas >= 500}
                    onPointerDown={() => startHold(1)}
                    onPointerUp={stopHold}
                    onPointerLeave={stopHold}
                    onPointerCancel={stopHold}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-[#1F3F7A] text-white hover:opacity-95 disabled:opacity-40 select-none"
                    title="Adicionar 1 licença (segure para subir rápido)"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {ativos > inclusas && (
                  <p className="mt-1.5 text-[10px] text-slate-500">
                    Mínimo atual travado em <strong>{minimoPermitido}</strong> ({ativos} crianças ativas). Para reduzir mais, arquive alunos primeiro.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {houveAlteracao ? (
                <button
                  type="button"
                  disabled={atualizandoPlano}
                  onClick={handleAtualizarPlanoLicencas}
                  className="w-full cursor-pointer rounded-xl bg-emerald-700 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
                >
                  {atualizandoPlano
                    ? "Atualizando plano..."
                    : `Atualizar Plano para ${licencasDesejadas} Licenças (${fmtBRL(totalSimulado)}/mês)`}
                </button>
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10.5px] leading-relaxed text-amber-950">
                  <strong>Alterações de licenças:</strong> upgrades liberam vagas na hora e o valor ajustado entra na próxima mensalidade (tag <em>&quot;A ser emitida&quot;</em> abaixo). Checkout Mercado Pago na janela 15/01 a 29/01/2027.
                </p>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Dados Fiscais (bloqueado no Plano Gratuito) + Histórico de Mensalidades */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={`rounded-2xl border border-[#D1D3CB] bg-white p-5 shadow-xs ${ehGratuito ? "opacity-80" : ""}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#1F3F7A]" />
              <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                Dados Fiscais para Emissão de Nota Fiscal (NFS-e)
              </h3>
            </div>
            {ehGratuito && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                <Lock className="h-3 w-3" /> Bloqueado no Plano Gratuito
              </span>
            )}
          </div>

          {ehGratuito && (
            <p className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              Você só precisará preencher CPF/CNPJ para cobrança e emissão de NFS-e caso decida adicionar sua primeira criança própria e ativar o Plano Coordenador.
            </p>
          )}

          <form onSubmit={salvarDadosFiscais} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-slate-700">CPF ou CNPJ</label>
                <input
                  disabled={ehGratuito}
                  value={fiscalForm.documento_fiscal}
                  onChange={(e) => setFiscalForm({ ...fiscalForm, documento_fiscal: e.target.value })}
                  placeholder="000.000.000-00 ou 00.000.000/0001-00"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Forma de Pagamento Preferida</label>
                <select
                  disabled={ehGratuito}
                  value={fiscalForm.forma_pagamento}
                  onChange={(e) => setFiscalForm({ ...fiscalForm, forma_pagamento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:bg-slate-100"
                >
                  <option value="pix">PIX Mensal</option>
                  <option value="cartao">Cartão de Crédito (Recorrente)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Nome Completo ou Razão Social</label>
              <input
                disabled={ehGratuito}
                value={fiscalForm.razao_social_fiscal}
                onChange={(e) => setFiscalForm({ ...fiscalForm, razao_social_fiscal: e.target.value })}
                placeholder="Nome / Razão Social para constar na NFS-e"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Endereço Fiscal Completo</label>
              <input
                disabled={ehGratuito}
                value={fiscalForm.endereco_fiscal}
                onChange={(e) => setFiscalForm({ ...fiscalForm, endereco_fiscal: e.target.value })}
                placeholder="Rua, nº, Bairro, Cidade - UF, CEP"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </div>

            {!ehGratuito && (
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={salvandoFiscal}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {salvandoFiscal ? "Salvando..." : "Salvar Dados Fiscais"}
                </button>
              </div>
            )}
          </form>
        </section>

        <section className="rounded-2xl border border-[#D1D3CB] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#1F3F7A]" />
              <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                Histórico de Mensalidades &amp; Notas Fiscais (Vértice)
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Vértice Ltda
            </span>
          </div>

          {faturas.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              {ehGratuito
                ? "Seu plano atual é 100% gratuito (R$ 0,00) — nenhuma cobrança gerada."
                : "Nenhuma fatura gerada para sua conta até o momento."}
            </p>
          ) : (
            <div className="vertice-scroll max-h-[270px] space-y-2 overflow-y-auto pr-1 text-xs">
              {faturas.map((f) => {
                const vencida = f.status === "pendente" && f.vencimento < hojeIso;
                const isProgramada = f.status === "programada";
                return (
                  <div
                    key={f.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                      vencida || f.status === "atrasada"
                        ? "border-rose-200 bg-rose-50/55"
                        : f.status === "pendente"
                        ? "border-amber-200 bg-amber-50/55"
                        : isProgramada
                        ? "border-indigo-200 bg-indigo-50/45"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#1F3F7A]">
                        {f.descricao} • {fmtBRL(f.valor_liquido)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Comp.: {f.competencia} • Venc.: {fmtDataBr(f.vencimento)} •{" "}
                        {String(f.forma_pagamento || "pix").toUpperCase()}
                        {f.nf_numero ? ` • NFS-e #${f.nf_numero}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          f.status === "paga"
                            ? "bg-emerald-100 text-emerald-800"
                            : isProgramada
                            ? "bg-indigo-100 text-indigo-800"
                            : f.status === "isenta"
                            ? "bg-slate-200 text-slate-700"
                            : vencida || f.status === "atrasada"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isProgramada
                          ? "A ser emitida"
                          : vencida
                          ? "Pendente (Vencida)"
                          : f.status}
                      </span>

                      {(f.status === "pendente" || f.status === "atrasada") && (
                        <button
                          type="button"
                          onClick={() => setModalPagarFatura(f)}
                          className="cursor-pointer rounded-lg bg-[#1F3F7A] px-2.5 py-1 text-[10.5px] font-extrabold text-white hover:opacity-95"
                        >
                          Pagar
                        </button>
                      )}

                      {f.status === "paga" && (
                        <>
                          <button
                            type="button"
                            onClick={() => abrirComprovanteVertice(f)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                          >
                            <Printer className="h-3 w-3" /> Comprovante
                          </button>
                          {f.nf_url ? (
                            <a
                              href={f.nf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-1 text-[10px] font-bold text-[#1F3F7A]"
                            >
                              NFS-e <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : f.nf_numero ? (
                            <button
                              type="button"
                              onClick={() => abrirComprovanteVertice(f)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-1 text-[10px] font-bold text-[#1F3F7A]"
                            >
                              NFS-e #{f.nf_numero}
                            </button>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* MODAL PAGAR MENSALIDADE VÉRTICE */}
      {modalPagarFatura && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">Pagar Mensalidade Vértice</h3>
              <button
                type="button"
                onClick={() => setModalPagarFatura(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 rounded-xl bg-slate-50 p-3.5">
              <p className="font-bold text-[#1F3F7A]">{modalPagarFatura.descricao}</p>
              <p className="text-slate-600">
                Competência: <strong>{modalPagarFatura.competencia}</strong> • Vencimento:{" "}
                <strong>{fmtDataBr(modalPagarFatura.vencimento)}</strong>
              </p>
              <p className="text-xl font-extrabold text-[#1F3F7A]">
                {fmtBRL(modalPagarFatura.valor_liquido)}
              </p>
            </div>
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-950">
              O checkout automático via <strong>Mercado Pago (PIX e Cartão de Crédito recorrente)</strong> será ativado na janela de lançamento comercial (15/01 a 29/01/2027).
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setModalPagarFatura(null)}
                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EXTRATO / HISTÓRICO DA LICENÇA DO ALUNO */}
      {modalExtratoAluno && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1F3F7A]">
                  Extrato da Licença — {modalExtratoAluno.nome}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Responsável: <strong>{modalExtratoAluno.responsavel_1 || "Responsável Legal"}</strong> •{" "}
                  {modalExtratoAluno.condicao_hipotese || "Em acompanhamento"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalExtratoAluno(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {extratoModalItens.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                Nenhum registro mensal encontrado ainda para esta licença.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {extratoModalItens.map((item) => {
                  const isPend = item.status === "pendente" || item.status === "atrasado";
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                        isPend
                          ? "border-amber-200 bg-amber-50/55"
                          : "border-slate-200 bg-slate-50/70"
                      }`}
                    >
                      <div>
                        <p className="font-extrabold text-[#1F3F7A]">
                          Competência {item.competencia} • {fmtBRL(item.valor)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Venc.: {fmtDataBr(item.vencimento)} •{" "}
                          {String(item.forma_pagamento || "pix").toUpperCase()}
                        </p>
                        {item.pago_em ? (
                          <p className="text-[10.5px] font-semibold text-emerald-700">
                            Quitado em {fmtDataBr(item.pago_em)}
                          </p>
                        ) : (
                          <p className="text-[10.5px] font-semibold text-amber-800">
                            Aguardando confirmação
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            isPend
                              ? "bg-amber-100 text-amber-900"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {item.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => alternarStatusParcelaAluno(item)}
                          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                        >
                          {isPend ? "Marcar Pago" : "Reabrir"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <Link
                href={`/profissional/criancas/${modalExtratoAluno.id}`}
                className="font-bold text-[#1F3F7A] hover:underline"
              >
                Abrir Perfil Clínico da Criança →
              </Link>
              <button
                type="button"
                onClick={() => setModalExtratoAluno(null)}
                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
              >
                Fechar (ESC)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
