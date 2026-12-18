"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, Clock, MapPin, CheckCircle2, ShieldCheck } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaDadosResponsavelProps {
  userId: string;
  userEmail: string;
  perfilCompleto?: any;
  alunoAtual?: any;
  onNotify?: (msg: string) => void;
}

export function FamiliaDadosResponsavelCard({
  userId,
  userEmail,
  perfilCompleto,
  alunoAtual,
  onNotify,
}: FamiliaDadosResponsavelProps) {
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({
    nome_completo: perfilCompleto?.nome_completo || "",
    data_nascimento: perfilCompleto?.data_nascimento || "",
    parentesco: perfilCompleto?.parentesco || "Mãe",
    telefone: perfilCompleto?.telefone || "",
    nome_mae: perfilCompleto?.nome_mae || "",
    cidade: perfilCompleto?.cidade || "",
    bairro: perfilCompleto?.bairro || "",
  });

  const [horarioEscola, setHorarioEscola] = useState({
    inicio: alunoAtual?.horario_escolar_inicio || "07:30",
    fim: alunoAtual?.horario_escolar_fim || "12:00",
  });

  async function salvarTudo(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("perfis_usuarios")
        .update({
          nome_completo: form.nome_completo.trim(),
          data_nascimento: form.data_nascimento || null,
          parentesco: form.parentesco,
          telefone: form.telefone.trim(),
          nome_mae: form.nome_mae.trim(),
          cidade: form.cidade.trim(),
          bairro: form.bairro.trim(),
        })
        .eq("id", userId);

      if (error) {
        onNotify?.("Erro ao salvar dados: " + error.message);
        return;
      }

      if (alunoAtual?.id) {
        await supabase
          .from("alunos")
          .update({
            horario_escolar_inicio: horarioEscola.inicio || "07:30",
            horario_escolar_fim: horarioEscola.fim || "12:00",
            bairro: form.bairro.trim() || undefined,
          })
          .eq("id", alunoAtual.id);
      }

      onNotify?.("Cadastro do responsável e horário escolar salvos!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form
      onSubmit={salvarTudo}
      className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs text-xs space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[#1F3F7A]">
          <UserRound className="h-4 w-4 text-[#5A94D4]" />
          <h3 className="text-sm font-extrabold">Dados do Responsável (sem CPF)</h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-800">
          <ShieldCheck className="h-3 w-3" /> LGPD
        </span>
      </div>

      <p className="text-[11px] text-slate-500">
        Informações de Pai, Mãe ou Responsável Legal — sem coleta de CPF.
      </p>

      <div className="space-y-2.5">
        <div>
          <label className="mb-1 block text-[10.5px] font-bold text-slate-700">Nome Completo *</label>
          <input
            required
            value={form.nome_completo}
            onChange={(e) => setForm({ ...form, nome_completo: e.target.value })}
            placeholder="Nome completo do responsável"
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[10.5px] font-bold text-slate-700">
              Data de Nascimento
            </label>
            <input
              type="date"
              value={form.data_nascimento}
              onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10.5px] font-bold text-slate-700">Parentesco</label>
            <select
              value={form.parentesco}
              onChange={(e) => setForm({ ...form, parentesco: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
            >
              <option value="Mãe">Mãe</option>
              <option value="Pai">Pai</option>
              <option value="Responsável Legal">Responsável Legal</option>
              <option value="Avó / Avô">Avó / Avô</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[10.5px] font-bold text-slate-700">
              Telefone / WhatsApp
            </label>
            <input
              value={form.telefone}
              onChange={(e) => setForm({ ...form, telefone: e.target.value })}
              placeholder="(11) 99999-0000"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10.5px] font-bold text-slate-700">E-mail</label>
            <input
              readOnly
              value={userEmail}
              className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[10.5px] font-bold text-slate-700">
            Nome da Mãe (do responsável)
          </label>
          <input
            value={form.nome_mae}
            onChange={(e) => setForm({ ...form, nome_mae: e.target.value })}
            placeholder="Nome completo da sua mãe (validação sem CPF)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
          <p className="flex items-center gap-1 text-[10.5px] font-extrabold uppercase text-[#1F3F7A]">
            <MapPin className="h-3.5 w-3.5 text-[#5A94D4]" />
            Localização (Cidade e Bairro)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={form.cidade}
              onChange={(e) => setForm({ ...form, cidade: e.target.value })}
              placeholder="Cidade (ex.: Jundiaí)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5"
            />
            <input
              value={form.bairro}
              onChange={(e) => setForm({ ...form, bairro: e.target.value })}
              placeholder="Bairro"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5"
            />
          </div>
        </div>

        {alunoAtual && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-3 space-y-2">
            <p className="flex items-center gap-1 text-[10.5px] font-extrabold uppercase text-[#1B3A36]">
              <Clock className="h-3.5 w-3.5 text-emerald-700" />
              Horário Escolar de {alunoAtual.nome?.split(" ")[0]}
            </p>
            <p className="text-[10.5px] text-slate-600">
              Usado para respeitar a rotina escolar nos avisos e na governança de IA (CNE/CP nº 1/2026).
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-slate-600">Início</label>
                <input
                  type="time"
                  value={horarioEscola.inicio}
                  onChange={(e) => setHorarioEscola({ ...horarioEscola, inicio: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-slate-600">Término</label>
                <input
                  type="time"
                  value={horarioEscola.fim}
                  onChange={(e) => setHorarioEscola({ ...horarioEscola, fim: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={salvando}
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-[11px] font-extrabold text-white hover:opacity-95 disabled:opacity-50"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-[#E9A80B]" />
        {salvando ? "Salvando..." : "Salvar Dados do Responsável"}
      </button>
    </form>
  );
}
