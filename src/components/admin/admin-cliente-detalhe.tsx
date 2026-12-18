"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Users,
  Target,
  Gamepad2,
  FileText,
  Sparkles,
  Clock,
  KeyRound,
  Copy,
  Check,
  MessageCircle,
  Tag,
  Receipt,
  Loader2,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminClienteDetalheProps {
  cliente: any;
  planos: any[];
  cupons: any[];
  faturasCliente: any[];
  onVoltar: () => void;
  onAtualizado: () => Promise<void>;
  onAudit: (
    acao: string,
    entidade: string,
    entidadeId: string | null,
    resumo: string,
    antes?: any,
    depois?: any
  ) => Promise<void>;
  onNotify: (msg: string) => void;
}

function fmtBRL(v: number): string {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function gerarSenhaUsuario(tamanho = 10): string {
  const m = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const l = "abcdefghijkmnopqrstuvwxyz";
  const n = "23456789";
  const e = "@#$%!";
  const all = m + l + n + e;
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  const arr = [pick(m), pick(l), pick(l), pick(n), pick(n), pick(e)];
  while (arr.length < tamanho) arr.push(pick(all));
  return arr.sort(() => Math.random() - 0.5).join("");
}

export function AdminClienteDetalhe({
  cliente,
  planos,
  cupons,
  faturasCliente,
  onVoltar,
  onAtualizado,
  onAudit,
  onNotify,
}: AdminClienteDetalheProps) {
  const [perfilAnalitico, setPerfilAnalitico] = useState<any | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Form de assinatura + cupom + cortesia
  const [assForm, setAssForm] = useState({
    plano_codigo: cliente.plano_codigo || "coordenador_base",
    status: cliente.status || "ativa",
    licencas_contratadas: Number(cliente.licencas_contratadas || 5),
    valor_mensal_negociado:
      cliente.valor_mensal_negociado != null ? String(cliente.valor_mensal_negociado) : "",
    forma_pagamento: cliente.forma_pagamento || "pix",
    cupom_codigo: cliente.cupom_codigo || "",
    desconto_percentual: Number(cliente.desconto_percentual || 0),
    desconto_fixo: Number(cliente.desconto_fixo || 0),
    cortesia_tipo: cliente.cortesia_tipo || "vitalicia",
    cortesia_ate: cliente.cortesia_ate || "",
    cortesia_motivo: cliente.cortesia_motivo || "",
    proximo_vencimento: cliente.proximo_vencimento || "",
    observacoes_admin: cliente.observacoes_admin || "",
  });

  // Reset de senha do profissional
  const [modalReset, setModalReset] = useState(false);
  const [senhaTemp, setSenhaTemp] = useState(gerarSenhaUsuario(10));
  const [resetFeito, setResetFeito] = useState(false);
  const [copiou, setCopiou] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setCarregando(true);
      try {
        const supabase = createVerticeBrowserClient();
        const { data } = await supabase.rpc("vertice_admin_perfil_cliente", {
          p_usuario_id: cliente.usuario_id,
        });
        if (active) setPerfilAnalitico(data || {});
      } finally {
        if (active) setCarregando(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [cliente.usuario_id]);

  // Tecla ESC fecha modal de reset ou volta para a lista
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (modalReset) setModalReset(false);
        else onVoltar();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalReset, onVoltar]);

  function aplicarCupomSelecionado(codigo: string) {
    if (!codigo) {
      setAssForm((prev) => ({
        ...prev,
        cupom_codigo: "",
        desconto_percentual: 0,
        desconto_fixo: 0,
      }));
      return;
    }
    const c = cupons.find((x) => x.codigo === codigo);
    if (!c) return;
    setAssForm((prev) => ({
      ...prev,
      cupom_codigo: c.codigo,
      desconto_percentual: c.tipo_desconto === "percentual" ? Number(c.valor_desconto || 0) : 0,
      desconto_fixo: c.tipo_desconto === "fixo" ? Number(c.valor_desconto || 0) : 0,
    }));
  }

  async function salvarAssinatura(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const cortesiaAteFinal =
        assForm.status === "cortesia"
          ? assForm.cortesia_tipo === "vitalicia"
            ? null
            : assForm.cortesia_tipo === "anual"
            ? new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
            : assForm.cortesia_ate || null
          : null;

      const payload = {
        usuario_id: cliente.usuario_id,
        plano_codigo: assForm.plano_codigo,
        status: assForm.status,
        licencas_contratadas: Number(assForm.licencas_contratadas || 0),
        licencas_proximo_ciclo: Number(assForm.licencas_contratadas || 0),
        valor_mensal_negociado:
          assForm.valor_mensal_negociado !== "" ? Number(assForm.valor_mensal_negociado) : null,
        forma_pagamento: assForm.status === "cortesia" ? "cortesia" : assForm.forma_pagamento,
        cupom_codigo: assForm.cupom_codigo || null,
        desconto_percentual: Number(assForm.desconto_percentual || 0),
        desconto_fixo: Number(assForm.desconto_fixo || 0),
        cortesia_tipo: assForm.status === "cortesia" ? assForm.cortesia_tipo : null,
        cortesia_ate: cortesiaAteFinal,
        cortesia_motivo:
          assForm.status === "cortesia" ? assForm.cortesia_motivo.trim() || null : null,
        proximo_vencimento: assForm.proximo_vencimento || null,
        observacoes_admin: assForm.observacoes_admin.trim() || null,
        atualizado_em: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("assinaturas_profissional")
        .upsert(payload, { onConflict: "usuario_id" });

      if (error) {
        alert("Erro ao salvar assinatura: " + error.message);
        return;
      }

      await onAudit(
        "editar_assinatura",
        "assinaturas_profissional",
        cliente.usuario_id,
        `Atualizou ${cliente.nome_completo}: status ${cliente.status} → ${payload.status}, licenças ${cliente.licencas_contratadas} → ${payload.licencas_contratadas}${payload.cupom_codigo ? ` (Cupom ${payload.cupom_codigo})` : ""}`,
        { status: cliente.status, licencas: cliente.licencas_contratadas, cupom: cliente.cupom_codigo },
        { status: payload.status, licencas: payload.licencas_contratadas, cupom: payload.cupom_codigo }
      );

      await onAtualizado();
      onNotify("Assinatura e condições do profissional atualizadas!");
    } finally {
      setSalvando(false);
    }
  }

  async function executarResetSenha() {
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.rpc("vertice_admin_resetar_senha", {
        p_target_user_id: cliente.usuario_id,
        p_nova_senha_temp: senhaTemp,
        p_eh_admin: false,
      });
      if (error) {
        alert("Erro ao resetar senha: " + error.message);
        return;
      }
      setResetFeito(true);
      onNotify("Senha temporária aplicada! Envie ao profissional pelo WhatsApp.");
    } finally {
      setSalvando(false);
    }
  }

  const telLimpo = String(cliente.telefone || "").replace(/\D/g, "");
  const c = perfilAnalitico?.carteira || {};
  const m = perfilAnalitico?.metas_impacto || {};
  const e = perfilAnalitico?.engajamento_rede || {};
  const ia = perfilAnalitico?.uso_ia || {};
  const modulos: any[] = Array.isArray(perfilAnalitico?.modulos_mais_usados)
    ? perfilAnalitico.modulos_mais_usados
    : [];
  const taxaMetas =
    Number(m.total_estipuladas || 0) > 0
      ? Math.round((Number(m.cumpridas_80_mais || 0) / Number(m.total_estipuladas || 1)) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Cabeçalho do Perfil Analítico */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onVoltar}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar (ESC)
          </button>
          <div>
            <h2 className="text-lg font-extrabold text-[#1F3F7A]">{cliente.nome_completo}</h2>
            <p className="text-xs text-slate-500">
              {cliente.email} {cliente.especialidade ? `• ${cliente.especialidade}` : ""}{" "}
              {cliente.clinica_nome ? `• ${cliente.clinica_nome}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {telLimpo.length >= 10 && (
            <a
              href={`https://wa.me/55${telLimpo}?text=${encodeURIComponent(
                `Olá ${cliente.nome_completo}, aqui é da equipe Vértice!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setSenhaTemp(gerarSenhaUsuario(10));
              setResetFeito(false);
              setModalReset(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-100"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Resetar Senha
          </button>
        </div>
      </div>

      {/* BLOCO DE ANALYTICS PROFUNDO DE USO & IMPACTO INFANTIL (100% LGPD-SAFE) */}
      {carregando ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-xs font-bold text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1F3F7A]" />
          Carregando perfil de uso e impacto educacional...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-400">
                <Users className="h-3.5 w-3.5 text-[#5A94D4]" /> Rede Conectada
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">
                {c.alunos_ativos ?? 0} <span className="text-sm font-semibold text-slate-400">ativos</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {c.familias_conectadas ?? 0} famílias • {c.escolas_conectadas ?? 0} escolas •{" "}
                {c.especialistas_equipe ?? 0} especialistas
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-700">
                <Target className="h-3.5 w-3.5" /> Metas &amp; Evolução
              </p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-800">
                {m.progresso_medio_alunos ?? 0}%{" "}
                <span className="text-xs font-bold text-emerald-700">progresso médio</span>
              </p>
              <p className="mt-1 text-[11px] text-emerald-800">
                <strong>{m.cumpridas_80_mais ?? 0}</strong> de <strong>{m.total_estipuladas ?? 0}</strong> metas concluídas (≥80%) • {taxaMetas}% concl.
              </p>
            </div>

            <div className="rounded-2xl border border-[#5A94D4]/30 bg-[#EAF2FB]/45 p-4 shadow-xs">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#1F3F7A]">
                <Gamepad2 className="h-3.5 w-3.5 text-[#5A94D4]" /> Resposta das Crianças &amp; Rede
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">
                {e.participacao_media_jogos ?? 0}% <span className="text-xs font-semibold text-slate-500">nos jogos</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                {e.jogos_atribuidos ?? 0} jogos • {e.relatos_familia ?? 0} relatos família •{" "}
                {e.relatos_escola ?? 0} relatos escola
              </p>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/45 p-4 shadow-xs">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-indigo-800">
                <Sparkles className="h-3.5 w-3.5" /> Adoção Clínica &amp; IA (30d)
              </p>
              <p className="mt-1 text-2xl font-extrabold text-indigo-900">
                {e.peis_aprovados ?? 0} / {e.peis_criados ?? 0}{" "}
                <span className="text-xs font-semibold">PEIs aprov.</span>
              </p>
              <p className="mt-1 text-[11px] text-indigo-800">
                {ia.chamadas_30d ?? 0} chamadas IA • {e.laudos_anexados ?? 0} laudos •{" "}
                {e.receitas_ativas ?? 0} receitas
              </p>
            </div>
          </div>

          {/* Módulos mais utilizados & Tempo na plataforma (base para futuro Agente IA de Produto) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#1F3F7A]" />
                <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                  Mapa de Uso do Produto (Últimos 30 dias — Base de Melhoria Contínua)
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FB] px-3 py-1 text-[11px] font-bold text-[#1F3F7A]">
                <Clock className="h-3.5 w-3.5 text-[#5A94D4]" />
                Tempo estimado: {perfilAnalitico?.tempo_total_minutos_30d ?? 0} min
              </span>
            </div>

            {modulos.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-500">
                Telemetria de navegação recém-ativada: assim que este profissional navegar pelo Painel Web, os módulos mais clicados e o tempo de permanência aparecerão aqui automaticamente.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                {modulos.map((mod) => (
                  <div key={mod.modulo} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="font-extrabold text-[#1F3F7A]">{mod.modulo}</p>
                    <p className="mt-1 text-[11px] text-slate-600">
                      <strong>{mod.acessos}</strong> acesso(s) • <strong>{mod.minutos_estimados} min</strong>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* GESTÃO DE ASSINATURA + CUPOM + HISTÓRICO DE FATURAS DO CLIENTE */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#1F3F7A]">
            <Tag className="h-4 w-4 text-[#5A94D4]" />
            Configuração de Plano, Licenças, Cupom &amp; Cortesia
          </h3>

          <form onSubmit={salvarAssinatura} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Plano</label>
                <select
                  value={assForm.plano_codigo}
                  onChange={(e) => setAssForm({ ...assForm, plano_codigo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  {planos.map((p) => (
                    <option key={p.codigo} value={p.codigo}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Status</label>
                <select
                  value={assForm.status}
                  onChange={(e) => setAssForm({ ...assForm, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="equipe_gratuita">Equipe Gratuita</option>
                  <option value="trial">Trial 7 dias</option>
                  <option value="ativa">Ativa (Pagante)</option>
                  <option value="cortesia">Cortesia</option>
                  <option value="pendente">Pendente</option>
                  <option value="atrasada">Atrasada</option>
                  <option value="suspensa">Suspensa (Modo Consulta)</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Licenças (Alunos)</label>
                <input
                  type="number"
                  min={0}
                  value={assForm.licencas_contratadas}
                  onChange={(e) =>
                    setAssForm({ ...assForm, licencas_contratadas: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Valor Negociado</label>
                <input
                  type="number"
                  step="0.01"
                  value={assForm.valor_mensal_negociado}
                  onChange={(e) => setAssForm({ ...assForm, valor_mensal_negociado: e.target.value })}
                  placeholder="Padrão plano"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Pagamento</label>
                <select
                  value={assForm.forma_pagamento}
                  onChange={(e) => setAssForm({ ...assForm, forma_pagamento: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="pix">PIX</option>
                  <option value="cartao">Cartão</option>
                  <option value="cortesia">Cortesia</option>
                </select>
              </div>
            </div>

            {/* Cupom / Desconto Promocional */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
              <label className="block font-extrabold text-indigo-900">
                Cupom / Campanha Promocional (reflete na DRE)
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={assForm.cupom_codigo}
                  onChange={(e) => aplicarCupomSelecionado(e.target.value)}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 font-semibold sm:col-span-2"
                >
                  <option value="">Sem cupom promocional</option>
                  {cupons.map((cp) => (
                    <option key={cp.codigo} value={cp.codigo}>
                      {cp.codigo} — {cp.tipo_desconto === "percentual" ? `${cp.valor_desconto}% OFF` : `${fmtBRL(cp.valor_desconto)} OFF`}
                    </option>
                  ))}
                </select>
                <div className="rounded-lg bg-white px-2.5 py-1.5 text-center font-bold text-indigo-800 border border-indigo-100">
                  {assForm.desconto_percentual > 0
                    ? `-${assForm.desconto_percentual}%`
                    : assForm.desconto_fixo > 0
                    ? `-${fmtBRL(assForm.desconto_fixo)}`
                    : "Sem desc."}
                </div>
              </div>
            </div>

            {assForm.status === "cortesia" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
                <p className="font-extrabold text-amber-900">Configuração de Acesso Cortesia</p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={assForm.cortesia_tipo}
                    onChange={(e) => setAssForm({ ...assForm, cortesia_tipo: e.target.value })}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold"
                  >
                    <option value="vitalicia">Vitalícia (Sem vencimento)</option>
                    <option value="anual">1 Ano Grátis</option>
                    <option value="personalizada">Até data específica</option>
                  </select>
                  {assForm.cortesia_tipo === "personalizada" && (
                    <input
                      type="date"
                      value={assForm.cortesia_ate}
                      onChange={(e) => setAssForm({ ...assForm, cortesia_ate: e.target.value })}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5"
                    />
                  )}
                </div>
                <input
                  value={assForm.cortesia_motivo}
                  onChange={(e) => setAssForm({ ...assForm, cortesia_motivo: e.target.value })}
                  placeholder="Motivo da cortesia (ex.: Parceria institucional / Piloto)"
                  className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block font-bold text-slate-700">Observações Internas</label>
              <textarea
                rows={2}
                value={assForm.observacoes_admin}
                onChange={(e) => setAssForm({ ...assForm, observacoes_admin: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={salvando}
                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white hover:opacity-95"
              >
                {salvando ? "Salvando..." : "Salvar Alterações & Auditar"}
              </button>
            </div>
          </form>
        </section>

        {/* Histórico completo de faturas deste profissional */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#1F3F7A]">
            <Receipt className="h-4 w-4 text-[#5A94D4]" />
            Histórico Completo de Faturas do Cliente ({faturasCliente.length})
          </h3>

          {faturasCliente.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-400">
              Nenhuma fatura registrada para este profissional ainda.
            </p>
          ) : (
            <div className="vertice-scroll max-h-[380px] space-y-2 overflow-y-auto pr-1 text-xs">
              {faturasCliente.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="font-bold text-[#1F3F7A]">{f.descricao}</p>
                    <p className="text-[11px] text-slate-500">
                      Comp.: {f.competencia} • Venc.:{" "}
                      {new Date(f.vencimento + "T12:00:00").toLocaleDateString("pt-BR")} •{" "}
                      {String(f.forma_pagamento || "pix").toUpperCase()}
                      {f.nf_numero ? ` • NFS-e #${f.nf_numero}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-slate-800">{fmtBRL(f.valor_liquido)}</p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase ${
                        f.status === "paga"
                          ? "bg-emerald-100 text-emerald-800"
                          : f.status === "programada"
                          ? "bg-indigo-100 text-indigo-800"
                          : f.status === "isenta"
                          ? "bg-slate-200 text-slate-700"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modal Resetar Senha do Profissional */}
      {modalReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <h3 className="text-base font-extrabold text-[#1F3F7A]">
              Resetar Senha — {cliente.nome_completo}
            </h3>
            <p className="mt-1 text-slate-600">
              Ao confirmar, a senha temporária abaixo passa a valer imediatamente e o profissional será obrigado a cadastrar uma nova senha pessoal no próximo login.
            </p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Nova Senha Temporária:</span>
                {!resetFeito && (
                  <button
                    type="button"
                    onClick={() => setSenhaTemp(gerarSenhaUsuario(10))}
                    className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#1F3F7A]"
                  >
                    <RefreshCw className="h-3 w-3" /> Gerar outra
                  </button>
                )}
              </div>
              <code className="mt-1.5 block rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-extrabold text-[#1F3F7A]">
                {senhaTemp}
              </code>
            </div>

            <div className="mt-5 flex justify-between gap-2">
              {resetFeito ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Olá ${cliente.nome_completo}! Sua senha de acesso ao Vértice foi redefinida.\nE-mail: ${cliente.email}\nSenha temporária: ${senhaTemp}\n(Ao entrar, o sistema pedirá para você criar sua nova senha pessoal.)`
                      );
                      setCopiou(true);
                      setTimeout(() => setCopiou(false), 2500);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-extrabold text-white"
                  >
                    {copiou ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiou ? "Copiado p/ WhatsApp!" : "Copiar Mensagem WhatsApp"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalReset(false)}
                    className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
                  >
                    Fechar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setModalReset(false)}
                    className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={executarResetSenha}
                    className="cursor-pointer rounded-xl bg-amber-600 px-5 py-2 font-extrabold text-white hover:bg-amber-700"
                  >
                    {salvando ? "Aplicando..." : "Confirmar Reset de Senha"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
