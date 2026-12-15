"use client";

import { useState, useEffect, useMemo } from "react";
import {
  BellRing,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Clock,
  Volume2,
  Check,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaAlertasPushProps {
  userId: string;
  alunoId: string;
  alunoNome: string;
  notificacoesIniciais: any[];
  metasAluno: any[];
  rotinasAluno: any[];
  onNotify?: (msg: string) => void;
}

export function FamiliaAlertasPush({
  userId,
  alunoId,
  alunoNome,
  notificacoesIniciais,
  metasAluno,
  rotinasAluno,
  onNotify,
}: FamiliaAlertasPushProps) {
  const [pushAtivo, setPushAtivo] = useState(false);
  const [notifs, setNotifs] = useState<any[]>(notificacoesIniciais || []);
  const [expandido, setExpandido] = useState(true);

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
              new Notification(`Vértice • ${nova.titulo || "Aviso da criança"}`, {
                body: nova.mensagem || `Nova atualização de ${alunoNome}.`,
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
  }, [alunoId, alunoNome]);

  async function ativarPushFamilia() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      onNotify?.("Seu navegador não suporta notificações Push.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setPushAtivo(true);
      try {
        const supabase = createVerticeBrowserClient();
        await supabase.from("push_subscriptions").upsert(
          {
            usuario_id: userId,
            endpoint: `pwa-familia://${userId}`,
          },
          { onConflict: "usuario_id,endpoint" }
        );
        new Notification("Vértice Família • Avisos Ativos", {
          body: `Você receberá alertas imediatos de Prancha CAA, metas concluídas e rotinas de ${alunoNome}.`,
        });
      } catch {
        // ignora erro secundário
      }
      onNotify?.("Push da Família ativado neste aparelho!");
    } else {
      onNotify?.("Permissão de notificação bloqueada no navegador.");
    }
  }

  async function marcarLida(id: string) {
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, lida: true } : n)));
    try {
      const supabase = createVerticeBrowserClient();
      await supabase.from("notificacoes_familia").update({ lida: true }).eq("id", id);
    } catch {
      // ignora
    }
  }

  const itensAtivos = useMemo(() => {
    const doAluno = notifs.filter((n) => n.aluno_id === alunoId && !n.lida);

    const rotinasPendentesHoje = (rotinasAluno || []).filter(
      (r) => r.aluno_id === alunoId && !r.concluida_hoje && r.ativo !== false
    );
    const metasBaixas = (metasAluno || []).filter(
      (m) => m.aluno_id === alunoId && Number(m.progresso_percentual || 0) < 40
    );

    const extras: any[] = [];
    if (rotinasPendentesHoje.length > 0 && !doAluno.some((x) => x.tipo === "meta_atraso")) {
      extras.push({
        id: `auto-rotina-${alunoId}`,
        tipo: "rotina_lembrete",
        titulo: `${rotinasPendentesHoje.length} rotina(s) aguardando hoje`,
        mensagem: `Lembrete gentil: "${rotinasPendentesHoje[0].titulo || "Rotina diária"}" ainda pode ser feita hoje com ${alunoNome}.`,
        auto: true,
      });
    } else if (metasBaixas.length > 0 && doAluno.length === 0) {
      extras.push({
        id: `auto-meta-${alunoId}`,
        tipo: "meta_atraso",
        titulo: "Meta em andamento precisa de reforço",
        mensagem: `"${metasBaixas[0].habilidade}" está em ${metasBaixas[0].progresso_percentual || 0}%. Que tal praticar 10 min hoje?`,
        auto: true,
      });
    }

    return [...doAluno, ...extras].slice(0, 4);
  }, [notifs, alunoId, rotinasAluno, metasAluno, alunoNome]);

  return (
    <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-3.5 text-xs shadow-2xs space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpandido((v) => !v)}
          className="flex cursor-pointer items-center gap-1.5 text-left text-[#1F3F7A]"
        >
          <BellRing className="h-4 w-4 text-[#5A94D4]" />
          <span className="font-extrabold">
            Alertas CAA &amp; Metas ({itensAtivos.length})
          </span>
        </button>

        <button
          type="button"
          onClick={ativarPushFamilia}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold ${
            pushAtivo
              ? "bg-emerald-100 text-emerald-800"
              : "bg-[#1F3F7A] text-white"
          }`}
        >
          <BellRing className="h-3 w-3" />
          {pushAtivo ? "Push Ativo" : "Ativar Push"}
        </button>
      </div>

      {!pushAtivo && (
        <p className="rounded-xl bg-[#EAF2FB]/65 px-3 py-2 text-[10.5px] leading-relaxed text-[#1F3F7A]">
          Ative o <strong>Push</strong> para receber na hora quando {alunoNome} usar a{" "}
          <strong>Prancha CAA</strong> (ex.: dor, ajuda, pausa), concluir uma meta ou precisar de reforço na rotina.
        </p>
      )}

      {expandido && itensAtivos.length > 0 && (
        <div className="space-y-2">
          {itensAtivos.map((item) => {
            const isCaa = item.tipo === "caa_urgente" || item.tipo === "caa_pedido";
            const isConquista = item.tipo === "meta_concluida" || item.tipo === "jogo_concluido";
            return (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 ${
                  item.tipo === "caa_urgente"
                    ? "border-rose-300 bg-rose-50/75"
                    : isCaa
                    ? "border-amber-300 bg-amber-50/70"
                    : isConquista
                    ? "border-emerald-200 bg-emerald-50/65"
                    : "border-[#5A94D4]/25 bg-[#EAF2FB]/45"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 font-extrabold text-[#1F3F7A]">
                    {item.tipo === "caa_urgente" ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                    ) : isCaa ? (
                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                    ) : isConquista ? (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#5A94D4]" />
                    )}
                    <span className="truncate">{item.titulo}</span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-700">
                    {item.mensagem}
                  </p>
                </div>

                {!item.auto && (
                  <button
                    type="button"
                    onClick={() => marcarLida(item.id)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-[#1F3F7A] hover:bg-slate-50"
                    title="Marcar como visto"
                  >
                    <Check className="h-3 w-3 text-emerald-600" />
                    Visto
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {expandido && itensAtivos.length === 0 && (
        <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50/60 px-3 py-2 text-[11px] font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Tudo em dia por aqui! Você será avisado(a) assim que houver novidade.
        </p>
      )}
    </section>
  );
}
