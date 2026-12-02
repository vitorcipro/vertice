"use client";
import { IaBusyAlert } from "@/components/ia-busy-alert";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import type { VerticeRole } from "@/lib/vertice-agent-prompts";

interface StudentOption {
  id: string;
  nome: string;
  condicao_hipotese: string;
}

interface Props {
  role: VerticeRole;
  title: string;
  subtitle: string;
  placeholder: string;
  suggestions: string[];
  students: StudentOption[];
  accentBg: string;
}

export function RoleAgentSandbox({
  role,
  title,
  subtitle,
  placeholder,
  suggestions,
  students,
  accentBg,
}: Props) {
  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [risk, setRisk] = useState<string>("verde");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ultimaMensagemErro, setUltimaMensagemErro] = useState<string>("");
  
  async function sendQuestion(qText?: string) {
    const q = (qText ?? message).trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    setReply(null);
    try {
      if (q) setUltimaMensagemErro(String(q));
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: studentId || null,
          role,
          message: q,
          userName: `Simulação ${title}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Erro ao chamar o Agente IA.");
      else {
        setReply(data.reply);
        setRisk(data.riskLevel || "verde");
        if (!qText) setMessage("");
      }
    } catch {
      setError("Erro de rede ao conectar em /api/agent.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className={`mb-6 rounded-2xl p-6 text-white shadow-sm ${accentBg}`}>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase opacity-90">
          <Sparkles className="h-4 w-4" />
          <span>Interface de Simulação • Papel IA: {role}</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-sm opacity-90">{subtitle}</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Criança / Adolescente em simulação:
          </label>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome} ({s.condicao_hipotese})
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {suggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => sendQuestion(sug)}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-200"
            >
              {sug}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#1B4965]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4965] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14374C] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Enviar
          </button>
        </form>

        {loading && <p className="mt-4 text-xs text-slate-500">Agente Vértice pensando...</p>}
        {error && (
        <IaBusyAlert
          rawError={error}
          retrying={loading}
          onRetry={() => { const q = ultimaMensagemErro || message; if (q) sendQuestion(q); }}
        />
      )}
        {reply && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
            <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-1 text-[11px] font-bold uppercase text-slate-500">
              <span>Resposta do Agente Vértice</span>
              <span>Radar de Risco: {risk}</span>
            </div>
            {reply}
          </div>
        )}
      </div>
    </div>
  );
}
