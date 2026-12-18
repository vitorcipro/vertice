"use client";

import { useState, useEffect } from "react";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Calendar,
  ShieldCheck,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaAlertasPushProps {
  userId: string;
  userName?: string;
  alunoId: string;
  alunoNome: string;
  notificacoesIniciais: any[];
  lembretesIniciais?: any[];
  metasAluno?: any[];
  rotinasAluno?: any[];
  onNotify?: (msg: string) => void;
}

const TIPO_LABEL: Record<string, { label: string; cls: string }> = {
  passeio: { label: "Passeio", cls: "bg-emerald-100 text-emerald-800" },
  prova: { label: "Prova", cls: "bg-indigo-100 text-indigo-800" },
  consulta: { label: "Consulta", cls: "bg-sky-100 text-sky-900" },
  terapia: { label: "Terapia", cls: "bg-purple-100 text-purple-900" },
};

export function FamiliaAlertasPush({
  userId,
  userName = "Responsável",
  alunoId,
  alunoNome,
  notificacoesIniciais,
  lembretesIniciais = [],
  onNotify,
}: FamiliaAlertasPushProps) {
  const [pushAtivo, setPushAtivo] = useState(false);
  const [notifs, setNotifs] = useState<any[]>(notificacoesIniciais || []);
  const [marcandoTodas, setMarcandoTodas] = useState(false);

  const respPrimeiroNome = (userName || "Responsável").split(" ")[0];
  const criancaPrimeiroNome = (alunoNome || "seu filho").split(" ")[0];

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushAtivo(Notification.permission === "granted");
    }
  }, []);

  useEffect(() => {
    if (!alunoId) return;
    const supabase = createVerticeBrowserClient();
    const channel = supabase
      .channel(`notif-familia-${alunoId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notificacoes_familia",
          filter: `aluno_id=eq.${alunoId}`,
        },
        (payload) => {
          const nova = payload.new as any;
          if (!nova?.id) return;
          setNotifs((prev) => (prev.some((x) => x.id === nova.id) ? prev : [nova, ...prev]));

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            try {
              const corpo = nova.mensagem
                ? `${respPrimeiroNome}, ${nova.mensagem}`
                : `${respPrimeiroNome}, nova atualização sobre ${criancaPrimeiroNome}.`;
              new Notification(`Vértice • ${nova.titulo || criancaPrimeiroNome}`, {
                body: corpo,
              });
            } catch {
              // fallback silencioso
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [alunoId, criancaPrimeiroNome, respPrimeiroNome]);

  async function ativarPushCelular() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      onNotify?.("Este navegador não suporta notificações Push.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setPushAtivo(true);
      try {
        const supabase = createVerticeBrowserClient();
        await supabase.from("push_subscriptions").upsert(
          { usuario_id: userId, endpoint: `pwa-familia://${userId}` },
          { onConflict: "usuario_id,endpoint" }
        );
        new Notification("Vértice • Notificações Ativas", {
          body: `${respPrimeiroNome}, você receberá avisos de provas, passeios, consultas, terapias e conquistas de ${criancaPrimeiroNome}.`,
        });
      } catch {
        // ignora erro secundário
      }
      onNotify?.("Notificações ativadas neste aparelho!");
    } else {
      onNotify?.("Permissão de notificação bloqueada no navegador.");
    }
  }

  async function marcarNotifLida(id: string) {
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, lida: true } : n)));
    const supabase = createVerticeBrowserClient();
    await supabase.from("notificacoes_familia").update({ lida: true }).eq("id", id);
  }

  async function marcarTodasComoLidas() {
    const ids = notifsAluno.map((n) => n.id);
    if (ids.length === 0) return;
    setMarcandoTodas(true);
    setNotifs((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, lida: true } : n)));
    try {
      const supabase = createVerticeBrowserClient();
      await supabase.from("notificacoes_familia").update({ lida: true }).in("id", ids);
      onNotify?.("Todas as notificações foram marcadas como lidas.");
    } finally {
      setMarcandoTodas(false);
    }
  }

  const hojeIso = new Date().toISOString().slice(0, 10);
  const notifsAluno = notifs.filter((n) => n.aluno_id === alunoId && !n.lida).slice(0, 8);
  const proximosEventos = (lembretesIniciais || [])
    .filter(
      (l) =>
        l.aluno_id === alunoId &&
        l.ativo !== false &&
        (!l.data_evento || String(l.data_evento) >= hojeIso)
    )
    .slice(0, 4);

  const totalAtivos = notifsAluno.length + proximosEventos.length;

  return (
    <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs text-xs space-y-3">
      {/* Cabeçalho limpo */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {totalAtivos > 0 ? (
              <BellRing className="h-4 w-4 shrink-0 text-[#5A94D4]" />
            ) : (
              <Bell className="h-4 w-4 shrink-0 text-slate-400" />
            )}
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
              Notificações
            </h3>
            {totalAtivos > 0 && (
              <span className="rounded-full bg-[#1F3F7A] px-2 py-0.5 text-[10px] font-extrabold text-white">
                {totalAtivos}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            Provas, passeios, consultas, terapias e novidades de {criancaPrimeiroNome}.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!pushAtivo ? (
            <button
              type="button"
              onClick={ativarPushCelular}
              className="cursor-pointer rounded-xl border border-[#5A94D4]/45 bg-[#EAF2FB] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20 transition"
            >
              Ativar no celular
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700">
              <Check className="h-3 w-3" />
              Push ativo
            </span>
          )}
        </div>
      </div>

      {/* Próximos eventos automáticos (escola / agenda) */}
      {proximosEventos.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
            Próximos lembretes automáticos
          </p>
          {proximosEventos.map((ev) => {
            const badge = TIPO_LABEL[ev.tipo] || {
              label: "Agenda",
              cls: "bg-slate-100 text-slate-700",
            };
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/40 p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${badge.cls}`}>
                    {badge.label}
                  </span>
                  {ev.data_evento && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600">
                      <Calendar className="h-3 w-3 text-[#5A94D4]" />
                      {new Date(ev.data_evento + "T12:00:00").toLocaleDateString("pt-BR")}
                      {ev.horario ? ` • ${ev.horario}` : ""}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[#1F3F7A] leading-snug">
                  {ev.mensagem_personalizada || ev.titulo}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Notificações recentes recebidas */}
      {notifsAluno.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">
              Recebidas recentemente ({notifsAluno.length})
            </p>
            {notifsAluno.length > 1 && (
              <button
                type="button"
                disabled={marcandoTodas}
                onClick={marcarTodasComoLidas}
                className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-extrabold text-[#5A94D4] hover:text-[#1F3F7A]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Marcar todas como lidas
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {notifsAluno.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/45 p-3 text-[11px]"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-[#1F3F7A] leading-snug">{n.titulo}</p>
                  <p className="mt-0.5 text-slate-600 leading-snug">{n.mensagem}</p>
                </div>
                <button
                  type="button"
                  onClick={() => marcarNotifLida(n.id)}
                  title="Marcar como lida"
                  className="mt-0.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 transition"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        proximosEventos.length === 0 && (
          <div className="rounded-xl bg-slate-50 p-3.5 text-center text-[11px] text-slate-500">
            Tudo em dia! Quando houver novos avisos da escola, clínica ou conquistas de{" "}
            <strong>{criancaPrimeiroNome}</strong>, eles aparecerão aqui.
          </div>
        )
      )}

      <p className="flex items-center gap-1.5 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        Avisos automáticos da Escola, Clínica e conquistas — não enviamos alertas de dose de remédio.
      </p>
    </section>
  );
}
