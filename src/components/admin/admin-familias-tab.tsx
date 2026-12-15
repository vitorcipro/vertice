"use client";

import { useState, useEffect } from "react";
import { Search, MessageCircle, X, Users, Gift } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminFamiliasTabProps {
  familiasIniciais: any[];
  planosFamilia: any[];
  cupons: any[];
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

const STATUS_FAM: Record<string, { label: string; cls: string }> = {
  trial: { label: "Trial Grátis", cls: "bg-indigo-100 text-indigo-800" },
  ativa: { label: "Ativa", cls: "bg-emerald-100 text-emerald-800" },
  cortesia: { label: "Cortesia", cls: "bg-amber-100 text-amber-900" },
  pendente: { label: "Pendente", cls: "bg-amber-100 text-amber-900" },
  atrasada: { label: "Atrasada", cls: "bg-rose-100 text-rose-800" },
  suspensa: { label: "Suspensa", cls: "bg-rose-100 text-rose-800" },
  cancelada: { label: "Cancelada", cls: "bg-slate-200 text-slate-700" },
};

export function AdminFamiliasTab({
  familiasIniciais,
  planosFamilia,
  cupons,
  onAudit,
  onNotify,
}: AdminFamiliasTabProps) {
  const [familias, setFamilias] = useState<any[]>(familiasIniciais);
  const [busca, setBusca] = useState("");
  const [filtroSt, setFiltroSt] = useState("todos");
  const [editFam, setEditFam] = useState<any | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({
    plano_codigo: "familia_convidada",
    origem: "convite_profissional",
    status: "trial",
    valor_mensal_negociado: "",
    forma_pagamento: "pix",
    cupom_codigo: "",
    cortesia_tipo: "vitalicia",
    cortesia_ate: "",
    observacoes_admin: "",
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setEditFam(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function abrirGerenciar(f: any) {
    setEditFam(f);
    setForm({
      plano_codigo: f.plano_codigo || "familia_convidada",
      origem: f.origem || "convite_profissional",
      status: f.status || "trial",
      valor_mensal_negociado:
        f.valor_mensal_negociado != null ? String(f.valor_mensal_negociado) : "",
      forma_pagamento: f.forma_pagamento || "pix",
      cupom_codigo: f.cupom_codigo || "",
      cortesia_tipo: "vitalicia",
      cortesia_ate: "",
      observacoes_admin: f.observacoes_admin || "",
    });
  }

  async function salvarFamilia(e: React.FormEvent) {
    e.preventDefault();
    if (!editFam) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const payload = {
        usuario_id: editFam.usuario_id,
        plano_codigo: form.plano_codigo,
        origem: form.origem,
        status: form.status,
        valor_mensal_negociado:
          form.valor_mensal_negociado !== "" ? Number(form.valor_mensal_negociado) : null,
        forma_pagamento: form.status === "cortesia" ? "cortesia" : form.forma_pagamento,
        cupom_codigo: form.cupom_codigo || null,
        cortesia_tipo: form.status === "cortesia" ? form.cortesia_tipo : null,
        cortesia_ate:
          form.status === "cortesia" && form.cortesia_tipo === "personalizada"
            ? form.cortesia_ate || null
            : null,
        observacoes_admin: form.observacoes_admin.trim() || null,
        atualizado_em: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("assinaturas_familia")
        .upsert(payload, { onConflict: "usuario_id" });

      if (error) {
        alert("Erro ao atualizar assinatura da família: " + error.message);
        return;
      }

      await onAudit(
        "editar_assinatura_familia",
        "assinaturas_familia",
        editFam.usuario_id,
        `Atualizou assinatura da família ${editFam.nome_completo}: ${editFam.status} → ${payload.status} (${payload.plano_codigo})`
      );

      const { data: refreshed } = await supabase.rpc("vertice_admin_listar_familias");
      if (Array.isArray(refreshed)) setFamilias(refreshed);

      setEditFam(null);
      onNotify("Assinatura da família atualizada e auditada!");
    } finally {
      setSalvando(false);
    }
  }

  const filtradas = familias.filter((f) => {
    const q = busca.trim().toLowerCase();
    const okQ =
      !q ||
      String(f.nome_completo || "").toLowerCase().includes(q) ||
      String(f.email || "").toLowerCase().includes(q) ||
      String(f.profissional_indicador_nome || "").toLowerCase().includes(q);
    const okSt = filtroSt === "todos" || f.status === filtroSt;
    return okQ && okSt;
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#5A94D4]/30 bg-[#EAF2FB]/60 px-4 py-3 text-xs text-[#1F3F7A] flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <Gift className="h-4 w-4 text-[#5A94D4]" />
          <span>
            <strong>Regra B2B2C de Famílias:</strong> famílias convidadas por um profissional ganham{" "}
            <strong>30 dias grátis</strong> + desconto na mensalidade; cadastros diretos recebem <strong>7 dias grátis</strong> (valores 100% editáveis em <em>Planos, Cupons &amp; Fiscal</em>).
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar família, e-mail ou profissional indicador..."
            className="w-72 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "todos", label: `Todas (${familias.length})` },
            { id: "trial", label: "Trial Grátis" },
            { id: "ativa", label: "Ativas" },
            { id: "cortesia", label: "Cortesia" },
            { id: "pendente", label: "Pendentes" },
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setFiltroSt(b.id)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold ${
                filtroSt === b.id ? "bg-[#1F3F7A] text-white" : "bg-white text-slate-600"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Responsável / Família</th>
              <th className="px-4 py-3">Origem / Convite</th>
              <th className="px-4 py-3">Status / Trial</th>
              <th className="px-4 py-3">Mensalidade</th>
              <th className="px-4 py-3">Último Acesso</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtradas.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Nenhuma família encontrada neste filtro.
                </td>
              </tr>
            ) : (
              filtradas.map((f) => {
                const st = STATUS_FAM[f.status] || STATUS_FAM.trial;
                const tel = String(f.telefone || "").replace(/\D/g, "");
                return (
                  <tr key={f.usuario_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#1F3F7A]">{f.nome_completo}</p>
                      <p className="text-[11px] text-slate-500">
                        {f.email} • <Users className="inline h-3 w-3" /> {f.filhos_vinculados || 0} filho(s)
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          f.origem === "convite_profissional"
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {f.origem === "convite_profissional" ? "Convite Profissional (30d)" : "Cadastro Direto (7d)"}
                      </span>
                      {f.profissional_indicador_nome && (
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          Indicado por: {f.profissional_indicador_nome}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${st.cls}`}>
                        {st.label}
                      </span>
                      {f.status === "trial" && (
                        <p className="mt-0.5 text-[10px] text-indigo-700 font-semibold">
                          {f.dias_restantes_trial ?? 0} dia(s) restante(s)
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800">{fmtBRL(f.valor_mensal_efetivo)}</p>
                      <p className="text-[10px] text-slate-400">{f.plano_nome}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {f.ultimo_acesso
                        ? new Date(f.ultimo_acesso).toLocaleDateString("pt-BR")
                        : "Nunca acessou"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {tel.length >= 10 && (
                          <a
                            href={`https://wa.me/55${tel}?text=${encodeURIComponent(
                              `Olá ${f.nome_completo}, aqui é da equipe Vértice!`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => abrirGerenciar(f)}
                          className="cursor-pointer rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                        >
                          Gerenciar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Gerenciar Família */}
      {editFam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                Assinatura Família — {editFam.nome_completo}
              </h3>
              <button type="button" onClick={() => setEditFam(null)} className="cursor-pointer p-1">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={salvarFamilia} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Plano Família</label>
                  <select
                    value={form.plano_codigo}
                    onChange={(e) => setForm({ ...form, plano_codigo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                  >
                    {planosFamilia.map((pf) => (
                      <option key={pf.codigo} value={pf.codigo}>
                        {pf.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="trial">Trial Grátis</option>
                    <option value="ativa">Ativa</option>
                    <option value="cortesia">Cortesia (Isenta)</option>
                    <option value="pendente">Pendente</option>
                    <option value="atrasada">Atrasada</option>
                    <option value="suspensa">Suspensa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Valor Negociado (opc.)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.valor_mensal_negociado}
                    onChange={(e) => setForm({ ...form, valor_mensal_negociado: e.target.value })}
                    placeholder="Padrão do plano"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Cupom</label>
                  <select
                    value={form.cupom_codigo}
                    onChange={(e) => setForm({ ...form, cupom_codigo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  >
                    <option value="">Sem cupom</option>
                    {cupons.map((c) => (
                      <option key={c.codigo} value={c.codigo}>
                        {c.codigo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                rows={2}
                value={form.observacoes_admin}
                onChange={(e) => setForm({ ...form, observacoes_admin: e.target.value })}
                placeholder="Observações internas..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditFam(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold"
                >
                  Cancelar (ESC)
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar & Auditar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
