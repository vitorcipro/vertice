"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  HandHelping,
  Send,
  Clock,
  ShieldCheck,
  CheckCircle2,
  MessageSquareHeart,
  Sparkles,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { FamiliaAutonomiaCard } from "@/components/mobile/familia-autonomia-card";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface CuidadorAteViewProps {
  userId: string;
  userName: string;
  alunos: any[];
  metasAutonomia: any[];
  recadosIniciais: any[];
  onNotify?: (msg: string) => void;
}

const HUMOR_OPCOES = [
  { id: "feliz", label: "😊 Feliz / Tranquilo(a)" },
  { id: "focado", label: "✨ Focado(a)" },
  { id: "cansado", label: "😴 Cansado(a)" },
  { id: "agitado", label: "⚡ Agitado(a)" },
  { id: "sensivel", label: "🌧️ Sensível / Precisou de pausa" },
];

export function CuidadorAteView({
  userId,
  userName,
  alunos,
  metasAutonomia,
  recadosIniciais,
  onNotify,
}: CuidadorAteViewProps) {
  const router = useRouter();
  const [alunoId, setAlunoId] = useState(alunos[0]?.id || "");
  const [recados, setRecados] = useState<any[]>(recadosIniciais || []);
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({
    periodo: "Tarde",
    humor: "feliz",
    recado: "",
  });

  const alunoAtual = alunos.find((a) => a.id === alunoId) || alunos[0] || null;
  const recadosDoAluno = recados.filter((r) => r.aluno_id === alunoAtual?.id);

  async function enviarRecadoAosPais(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual?.id || !form.recado.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("recados_cuidador_pais")
        .insert({
          aluno_id: alunoAtual.id,
          cuidador_id: userId || null,
          cuidador_nome: userName || "Cuidador / ATE",
          periodo: form.periodo,
          humor: form.humor,
          recado: form.recado.trim(),
          lido_pelos_pais: false,
        })
        .select("*")
        .single();

      if (error) {
        onNotify?.("Erro ao enviar recado: " + error.message);
        return;
      }
      if (data) setRecados((prev) => [data, ...prev]);
      setForm({ periodo: "Tarde", humor: "feliz", recado: "" });
      onNotify?.("Recado enviado para o Pai, Mãe ou Responsável!");
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Banner explicando papel do Cuidador / ATE */}
      <section className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-[#EAF2FB] p-4 shadow-2xs space-y-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1B3A36] text-white">
            <HandHelping className="h-4 w-4 text-emerald-300" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-teal-700">
              Perfil Cuidador / ATE
            </p>
            <h2 className="text-sm font-extrabold text-[#1B3A36]">
              Olá, {(userName || "Cuidador").split(" ")[0]}!
            </h2>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-600">
          <strong>Pai, Mãe e Responsáveis</strong> mantêm a ficha, laudos e medicações na plataforma. Aqui você consulta a rotina do dia e{" "}
          <strong>conta diretamente aos pais</strong> como foi o turno da criança.
        </p>
      </section>

      {/* Seletor de criança se acompanhar mais de uma */}
      {alunos.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {alunos.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAlunoId(a.id)}
              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-extrabold ${
                alunoAtual?.id === a.id
                  ? "bg-[#1B3A36] text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {a.nome.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      {alunoAtual && (
        <>
          {/* Cartão resumo rápido (somente leitura) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-[#1F3F7A]">{alunoAtual.nome}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                <Clock className="h-3 w-3" />
                Escola: {alunoAtual.horario_escolar_inicio || "07:30"}–{alunoAtual.horario_escolar_fim || "12:00"}
              </span>
            </div>
            {Array.isArray(alunoAtual.forcas_hiperfocos) && alunoAtual.forcas_hiperfocos.length > 0 && (
              <p className="text-[11px] text-slate-600">
                <strong className="text-[#1F3F7A]">Gosta muito de:</strong>{" "}
                {alunoAtual.forcas_hiperfocos.join(", ")}
              </p>
            )}
            {Array.isArray(alunoAtual.perfil_sensorial) && alunoAtual.perfil_sensorial.length > 0 && (
              <p className="text-[11px] text-slate-600">
                <strong className="text-amber-800">Cuidados sensoriais:</strong>{" "}
                {alunoAtual.perfil_sensorial.join(", ")}
              </p>
            )}
          </section>

          {/* Form: Contar aos Pais */}
          <form
            onSubmit={enviarRecadoAosPais}
            className="rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs space-y-3"
          >
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
              <MessageSquareHeart className="h-4 w-4 text-[#5A94D4]" />
              Contar aos Pais como foi hoje
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.periodo}
                onChange={(e) => setForm({ ...form, periodo: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold"
              >
                <option value="Manhã">Período: Manhã</option>
                <option value="Tarde">Período: Tarde</option>
                <option value="Noite">Período: Noite</option>
              </select>
              <select
                value={form.humor}
                onChange={(e) => setForm({ ...form, humor: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold"
              >
                {HUMOR_OPCOES.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              required
              rows={3}
              value={form.recado}
              onChange={(e) => setForm({ ...form, recado: e.target.value })}
              placeholder={`Conte para os pais como ${alunoAtual.nome.split(" ")[0]} almoçou, brincou, se cumpriu alguma rotina ou se houve algo importante...`}
              className="w-full rounded-xl border border-slate-200 p-3 text-[11.5px]"
            />

            <button
              type="submit"
              disabled={salvando}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-[11px] font-extrabold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5 text-[#E9A80B]" />
              {salvando ? "Enviando..." : "Enviar Recado para os Pais"}
            </button>
          </form>

          {/* Rotina de Autonomia (somente consulta para o Cuidador/ATE) */}
          <FamiliaAutonomiaCard
            alunoId={alunoAtual.id}
            alunoNome={alunoAtual.nome.split(" ")[0]}
            userId={userId}
            metasIniciais={metasAutonomia}
            somenteLeitura={true}
            onNotify={onNotify}
          />

          {/* Histórico de recados enviados */}
          {recadosDoAluno.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-[#5A94D4]" />
                Recados enviados aos pais ({recadosDoAluno.length})
              </h3>
              {recadosDoAluno.slice(0, 6).map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-extrabold text-[#1F3F7A]">{r.periodo}</span>
                    <span className="text-slate-400">
                      {r.criado_em ? new Date(r.criado_em).toLocaleDateString("pt-BR") : ""}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700">{r.recado}</p>
                  {r.lido_pelos_pais && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Visto pelos pais
                    </span>
                  )}
                </div>
              ))}
            </section>
          )}
        </>
      )}

      <p className="flex items-center justify-center gap-1 text-[10px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        Acesso simplificado de apoio — edição de laudos e medicações é exclusiva dos pais.
      </p>
    </div>
  );
}

/** Card compacto exibido na Visão Família para os pais lerem os recados do Cuidador / ATE */
export function RecadosCuidadorFamiliaCard({
  alunoId,
  recadosIniciais,
  onNotify,
}: {
  alunoId: string;
  recadosIniciais: any[];
  onNotify?: (msg: string) => void;
}) {
  const [recados, setRecados] = useState<any[]>(recadosIniciais || []);
  const lista = recados.filter((r) => r.aluno_id === alunoId).slice(0, 4);

  if (lista.length === 0) return null;

  async function marcarVisto(id: string) {
    setRecados((prev) => prev.map((r) => (r.id === id ? { ...r, lido_pelos_pais: true } : r)));
    const supabase = createVerticeBrowserClient();
    await supabase.from("recados_cuidador_pais").update({ lido_pelos_pais: true }).eq("id", id);
    onNotify?.("Recado do cuidador marcado como visto!");
  }

  return (
    <section className="rounded-2xl border border-teal-200 bg-teal-50/45 p-4 shadow-2xs text-xs space-y-2">
      <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1B3A36]">
        <HandHelping className="h-4 w-4 text-teal-700" />
        Recados do Cuidador / ATE ({lista.length})
      </h3>
      <div className="space-y-2">
        {lista.map((r) => (
          <div key={r.id} className="rounded-xl border border-teal-200 bg-white p-3 space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-extrabold text-[#1B3A36]">
                {r.cuidador_nome} • {r.periodo}
              </span>
              <span className="text-slate-400">
                {r.criado_em ? new Date(r.criado_em).toLocaleDateString("pt-BR") : ""}
              </span>
            </div>
            <p className="text-[11px] text-slate-700">{r.recado}</p>
            {!r.lido_pelos_pais && (
              <button
                type="button"
                onClick={() => marcarVisto(r.id)}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[10px] font-extrabold text-white"
              >
                <CheckCircle2 className="h-3 w-3" /> Confirmar leitura
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
