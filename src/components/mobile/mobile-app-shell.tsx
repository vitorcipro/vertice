"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  RotateCcw,
  Users,
  GraduationCap,
  Smile,
  Send,
  Home,
  Gamepad2,
  MessageSquare,
  Share2,
  BookOpen,
  FileText,
  CheckCircle2,
  BatteryCharging,
  Copy,
  Check,
  LogOut,
  ShieldCheck,
  ChevronRight,
  Lock,
  Smartphone,
  ArrowLeft,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { MiniJogoMemoria } from "@/components/mobile/mini-jogo-memoria";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface MobileShellProps {
  isMaster: boolean;
  userId: string;
  alunos: any[];
  metas: any[];
  jogos: any[];
  secoesPei: any[];
  bnccList: any[];
  vinculos: any[];
  planos: any[];
}

type MobileRole = "pai" | "professor" | "aluno";
type AppScreen = "splash" | "login" | "entering" | "home";

const ROLE_META: Record<
  MobileRole,
  {
    label: string;
    short: string;
    demoEmail: string;
    greeting: (aluno: any) => string;
    headerGrad: string;
    accent: string;
    suggestions: string[];
  }
> = {
  pai: {
    label: "Família / Pais",
    short: "Pais",
    demoEmail: "rebeca.amorim@exemplo.com",
    greeting: (a) => `Olá, ${a?.responsavel_2 || a?.responsavel_1 || "Família"}!`,
    headerGrad: "linear-gradient(135deg, #363636 0%, #50717B 100%)",
    accent: "#3C5F6E",
    suggestions: [
      "Ele chegou da escola e teve crise na lição. Devo tirar o desenho de castigo?",
      "Quais 3 passos simples posso fazer hoje em casa?",
      "A prancha de figuras (CAA) pode atrasar a fala?",
    ],
  },
  professor: {
    label: "Escola / Professor",
    short: "Escola",
    demoEmail: "alice.escola@vertice.app",
    greeting: (a) => `Olá, ${a?.referencia_escolar || "Professor(a)"}!`,
    headerGrad: "linear-gradient(135deg, #152A21 0%, #284C3D 100%)",
    accent: "#284C3D",
    suggestions: [
      "A mãe não trouxe laudo médico ainda. Posso esperar o laudo para iniciar o AEE?",
      "Como adaptar uma folha de matemática para reduzir sobrecarga em sala?",
      "Me passe o relatório sigiloso da psicóloga sobre a família dele.",
    ],
  },
  aluno: {
    label: "Aluno (Criança / Adol.)",
    short: "Aluno",
    demoEmail: "pin-aluno-2026",
    greeting: (a) => `Oi, ${a?.nome_preferido || a?.nome?.split(" ")[0] || "Campeão"}!`,
    headerGrad: "linear-gradient(135deg, #3C5F6E 0%, #4845D2 100%)",
    accent: "#4845D2",
    suggestions: [
      "Oi! Cheguei cansado da escola, posso fazer um jogo rapidinho?",
      "Eu fico com vergonha quando pedem para ler em voz alta na sala.",
      "Me chama para uma missão curta de 5 minutinhos!",
    ],
  },
};

export function MobileAppShell({
  isMaster,
  userId,
  alunos,
  metas,
  jogos,
  secoesPei,
  bnccList,
  vinculos,
  planos,
}: MobileShellProps) {
  const router = useRouter();

  // Estados de Fluxo Mobile: Splash -> Login -> Entering (transição) -> Home
  const [screen, setScreen] = useState<AppScreen>("splash");
  const [mobileRole, setMobileRole] = useState<MobileRole>("pai");
  const [selectedStudentId, setSelectedStudentId] = useState<string>(alunos[0]?.id || "");
  const [loginEmail, setLoginEmail] = useState<string>(ROLE_META.pai.demoEmail);
  const [loginPass, setLoginPass] = useState<string>("••••••••");
  const [inviteMode, setInviteMode] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState("VRT-LUCAS-2026");

  // Abas internas da Home Mobile (por perfil)
  const [paiTab, setPaiTab] = useState<"inicio" | "jogos" | "ia" | "convite">("inicio");
  const [escTab, setEscTab] = useState<"aluno" | "bncc" | "ia" | "relato">("aluno");
  const [aluTab, setAluTab] = useState<"missoes" | "bateria" | "ia">("missoes");

  // Interações reais
  const [checksRotina, setChecksRotina] = useState<Record<number, boolean>>({});
  const [copiedCode, setCopiedCode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [jogoAtivo, setJogoAtivo] = useState<any | null>(null);

  // Registro rápido (Pais / Escola / Aluno Bateria)
  const [relatoTxt, setRelatoTxt] = useState("");
  const [relatoSent, setRelatoSent] = useState<"positivo" | "atencao" | "crise">("positivo");
  const [salvandoRelato, setSalvandoRelato] = useState(false);
  const [bateriaNivel, setBateriaNivel] = useState<"alta" | "media" | "baixa">("media");

  // Chat do Agente IA real (/api/agent)
  const [chatMsg, setChatMsg] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatReply, setChatReply] = useState<string | null>(null);
  const [chatRisk, setChatRisk] = useState<string>("verde");
  const [chatError, setChatError] = useState<string | null>(null);

  // Timer automático da Splash (2.3s)
  useEffect(() => {
    if (screen !== "splash") return;
    const t = setTimeout(() => {
      setScreen("login");
    }, 2300);
    return () => clearTimeout(t);
  }, [screen]);

  const aluno = useMemo(
    () => alunos.find((a) => a.id === selectedStudentId) || alunos[0] || null,
    [alunos, selectedStudentId]
  );

  const planoDoAluno = useMemo(
    () => planos.find((p) => p.aluno_id === aluno?.id) || null,
    [planos, aluno]
  );

  const metasDoAluno = useMemo(
    () => metas.filter((m) => m.aluno_id === aluno?.id),
    [metas, aluno]
  );

  const jogosDoAluno = useMemo(
    () => jogos.filter((j) => j.aluno_id === aluno?.id),
    [jogos, aluno]
  );

  const bnccDoAluno = useMemo(
    () => bnccList.filter((b) => b.aluno_id === aluno?.id),
    [bnccList, aluno]
  );

  const vinculoDoAluno = useMemo(
    () => vinculos.find((v) => v.aluno_id === aluno?.id && v.codigo_convite) || null,
    [vinculos, aluno]
  );

  const estrategiasAprovadas = useMemo(() => {
    if (!planoDoAluno) return [];
    const sec = secoesPei.find(
      (s) => s.plano_id === planoDoAluno.id && s.secao_chave === "barreiras_e_apoio"
    );
    return sec?.estrategias_dua?.length
      ? sec.estrategias_dua
      : [
          "Avisar 5 min antes de trocar de atividade com cronômetro visual",
          "Garantir 30 min de descanso calmo ao chegar da escola",
          "Fazer 1 sessão curta (5 min) do jogo calibrado do dia",
        ];
  }, [secoesPei, planoDoAluno]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  function trocarPerfilMaster(role: MobileRole, pularParaHome = false) {
    setMobileRole(role);
    setLoginEmail(ROLE_META[role].demoEmail);
    setChatReply(null);
    setChatError(null);
    setJogoAtivo(null);
    if (pularParaHome) {
      setScreen("entering");
      setTimeout(() => setScreen("home"), 650);
    }
  }

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setScreen("entering");
    setTimeout(() => {
      setScreen("home");
    }, 850);
  }

  async function enviarPerguntaIa(textoOpcional?: string) {
    const q = (textoOpcional ?? chatMsg).trim();
    if (!q || chatLoading || !aluno) return;
    setChatLoading(true);
    setChatError(null);
    setChatReply(null);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: aluno.id,
          role: mobileRole,
          message: q,
          userName: `Mobile ${ROLE_META[mobileRole].short} (${aluno.nome_preferido || aluno.nome})`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.error || "Erro ao consultar o Agente.");
      } else {
        setChatReply(data.reply);
        setChatRisk(data.riskLevel || "verde");
        if (!textoOpcional) setChatMsg("");
      }
    } catch {
      setChatError("Falha de conexão com /api/agent.");
    } finally {
      setChatLoading(false);
    }
  }

  async function salvarRelatoMobile(origem: "casa" | "escola" | "aluno", textoCustom?: string) {
    const texto = (textoCustom ?? relatoTxt).trim();
    if (!texto || !aluno) return;
    setSalvandoRelato(true);
    const supabase = createVerticeBrowserClient();

    const autorNome =
      origem === "casa"
        ? `${aluno.responsavel_2 || aluno.responsavel_1 || "Família"} (Mobile)`
        : origem === "escola"
        ? `${aluno.referencia_escolar || "Professor(a)"} (Mobile)`
        : `${aluno.nome_preferido || aluno.nome} (Aluno Mobile)`;

    const { error } = await supabase.from("registros_evolucao").insert({
      aluno_id: aluno.id,
      autor_id: userId || null,
      autor_nome: autorNome,
      origem,
      descricao: texto,
      sentimento: origem === "aluno" ? (bateriaNivel === "baixa" ? "atencao" : "positivo") : relatoSent,
      nivel_risco: relatoSent === "crise" ? "amarelo" : "verde",
    });

    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: userId || null,
        ator_nome: autorNome,
        ambiente: origem === "casa" ? "familia" : origem === "escola" ? "escola" : "aluno",
        tipo_evento: origem === "aluno" ? "checkin_emocional" : "relato_mobile",
        descricao: texto,
      });
      setRelatoTxt("");
      notify("Enviado para o painel da Dra. Helena!");
      router.refresh();
    } else {
      notify("Erro ao salvar: " + error.message);
    }
    setSalvandoRelato(false);
  }

  async function concluirMiniJogo(jogo: any) {
    if (!aluno) return;
    const supabase = createVerticeBrowserClient();
    const novas = (jogo.sessoes_semanais_feitas || 0) + 1;
    const pct = Math.min(100, Math.round((novas / Math.max(1, jogo.sessoes_semanais_meta)) * 100));

    await supabase
      .from("jogos_atribuidos")
      .update({ sessoes_semanais_feitas: novas, participacao_percentual: pct })
      .eq("id", jogo.id);

    await supabase.from("timeline_registros").insert({
      aluno_id: aluno.id,
      ator_id: userId || null,
      ator_nome: `${aluno.nome_preferido || aluno.nome} (Aluno Mobile)`,
      ambiente: "aluno",
      tipo_evento: "jogo_concluido",
      descricao: `Completou sessão no app mobile: ${jogo.titulo_personalizado}`,
    });

    setJogoAtivo(null);
    notify("Sessão salva no Supabase! A Dra. Helena já vê seu progresso.");
    router.refresh();
  }

  function copiarCodigo(cod: string) {
    navigator.clipboard?.writeText(cod);
    setCopiedCode(true);
    notify(`Código ${cod} copiado!`);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  const roleCfg = ROLE_META[mobileRole];
  const isTeen = aluno?.modo_ia_aluno === "adolescente_12_17";

  return (
    <div className="flex min-h-[calc(100vh-36px)] w-full flex-col items-center justify-center bg-[#23282D] px-4 py-6 lg:flex-row lg:items-start lg:gap-10">
      {/* ====================================================================
          PAINEL DE CONTROLE MASTER (VISÍVEL NO DESKTOP AO LADO DO CELULAR)
         ==================================================================== */}
      {isMaster && (
        <aside className="mb-6 w-full max-w-[390px] rounded-2xl border border-white/10 bg-[#2E343B] p-5 text-white shadow-xl lg:sticky lg:top-16 lg:mb-0 lg:w-80">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#6BC65F]" />
              <div>
                <h2 className="text-sm font-bold">Controle Mobile (Master)</h2>
                <p className="text-[11px] text-slate-300">Simule Splash, Login e os 3 Perfis</p>
              </div>
            </div>
          </div>

          {/* 1. Variáveis Pais / Escola / Aluno */}
          <div className="mb-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              1. Perfil do Aplicativo Mobile
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(["pai", "escola", "aluno"] as const).map((k) => {
                const rk: MobileRole = k === "escola" ? "professor" : k;
                const active = mobileRole === rk;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => trocarPerfilMaster(rk, screen === "home")}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#6BC65F] text-[#152A21] shadow-sm"
                        : "bg-white/10 text-slate-200 hover:bg-white/15"
                    }`}
                  >
                    {rk === "pai" && <Users className="h-4 w-4" />}
                    {rk === "professor" && <GraduationCap className="h-4 w-4" />}
                    {rk === "aluno" && <Smile className="h-4 w-4" />}
                    {ROLE_META[rk].short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Escolher qual das 6 crianças simular */}
          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              2. Criança / Adolescente Ativo
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setChatReply(null);
                setJogoAtivo(null);
              }}
              className="w-full rounded-xl border border-white/15 bg-[#1F2429] px-3 py-2 text-xs text-white outline-none focus:border-[#6BC65F]"
            >
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} ({a.condicao_hipotese})
                </option>
              ))}
            </select>
          </div>

          {/* 3. Atalhos de Fluxo (Replay Splash / Login / Home) */}
          <div className="mb-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              3. Testar Fluxo de Entrada
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setJogoAtivo(null);
                  setScreen("splash");
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-xs font-semibold hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#9DEAFF]" />
                Ver Splash
              </button>
              <button
                type="button"
                onClick={() => {
                  setJogoAtivo(null);
                  setScreen("login");
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-xs font-semibold hover:bg-white/20"
              >
                <Lock className="h-3.5 w-3.5 text-[#A5B4FC]" />
                Tela Login
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#1F2429] p-3 text-[11px] leading-relaxed text-slate-300">
            <p className="font-semibold text-[#6BC65F]">Tudo conectado ao Supabase:</p>
            Relatos, conversas com o Agente IA e partidas do mini-jogo salvam direto no banco e aparecem na hora no{" "}
            <Link href="/profissional/dashboard" className="font-semibold text-white underline">
              Painel Web da Dra. Helena
            </Link>
            .
          </div>
        </aside>
      )}

      {/* ====================================================================
          MOLDURA DO SMARTPHONE (390×780 NO DESKTOP / TELA CHEIA NO CELULAR)
         ==================================================================== */}
      <div className="relative flex h-[780px] w-full max-w-[390px] flex-col overflow-hidden rounded-[40px] border-[8px] border-[#111417] bg-[#F3F3F3] shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
        {/* Barra de Status estilo Smartphone */}
        <div
          className={`flex h-8 shrink-0 items-center justify-between px-6 text-[11px] font-semibold transition-colors duration-300 ${
            screen === "splash" || screen === "entering"
              ? "bg-[#23323B] text-white"
              : "bg-[#363636] text-white"
          }`}
        >
          <span>14:58</span>
          <div className="h-4 w-20 rounded-full bg-black/50" />
          <span>5G • 94%</span>
        </div>

        {/* Toast interno mobile */}
        {toast && (
          <div className="vertice-fade-in absolute left-4 right-4 top-12 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6BC65F]" />
            <span>{toast}</span>
          </div>
        )}

        {/* ================================================================
            TELA 1 — SPLASH ANIMADA (ENTRADA SUAVE E CONFORTÁVEL)
           ================================================================ */}
        {screen === "splash" && (
          <div
            className="relative flex flex-1 flex-col items-center justify-between px-8 py-14 text-white"
            style={{
              background:
                "linear-gradient(160deg, #23323B 0%, #3C5F6E 55%, #284C3D 100%)",
            }}
          >
            <div className="flex w-full justify-end">
              <button
                type="button"
                onClick={() => setScreen("login")}
                className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white/80 hover:bg-white/20"
              >
                Pular →
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="vertice-pulse-soft mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/15 shadow-xl ring-4 ring-white/20 backdrop-blur-xs">
                <span className="text-5xl font-black tracking-tight text-white">V</span>
              </div>
              <h1 className="vertice-slide-up text-3xl font-extrabold tracking-tight text-white">
                Vértice
              </h1>
              <p className="vertice-fade-in mt-2 max-w-[240px] text-xs leading-relaxed text-[#E7F7F0]/90">
                Plano individualizado conectando família, escola, especialistas e o protagonismo da criança.
              </p>
            </div>

            <div className="w-full space-y-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="vertice-splash-bar h-full rounded-full bg-[#6BC65F]" />
              </div>
              <p className="text-center text-[10px] tracking-wide text-white/70">
                Preparando ambiente seguro • LGPD Art. 14
              </p>
            </div>
          </div>
        )}

        {/* ================================================================
            TELA 2 — LOGIN MOBILE (SELEÇÃO DE PERFIL + CONVITE)
           ================================================================ */}
        {screen === "login" && (
          <div className="vertice-slide-up flex flex-1 flex-col justify-between overflow-y-auto bg-[#F3F3F3] px-6 py-7">
            <div>
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3C5F6E] text-2xl font-extrabold text-white shadow-md">
                  V
                </div>
                <h2 className="text-xl font-bold text-[#152A21]">Entrar no Vértice</h2>
                <p className="mt-1 text-xs text-[#575755]">
                  Escolha o perfil para entrar na demonstração mobile
                </p>
              </div>

              {/* Pílulas de escolha de perfil (Pais / Escola / Aluno) */}
              <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#D7D9D1] p-1.5">
                {(["pai", "professor", "aluno"] as MobileRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setInviteMode(false);
                      setMobileRole(r);
                      setLoginEmail(ROLE_META[r].demoEmail);
                    }}
                    className={`rounded-xl py-2 text-xs font-bold transition ${
                      mobileRole === r && !inviteMode
                        ? "bg-white text-[#152A21] shadow-xs"
                        : "text-[#575755] hover:text-[#152A21]"
                    }`}
                  >
                    {ROLE_META[r].short}
                  </button>
                ))}
              </div>

              {!inviteMode ? (
                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  {mobileRole === "aluno" ? (
                    <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 text-center">
                      <p className="text-xs font-bold text-[#3C5F6E]">
                        Acesso Rápido do Aluno (PIN Visual)
                      </p>
                      <p className="mt-1 text-[11px] text-[#575755]">
                        Entrando como <strong>{aluno?.nome}</strong>
                      </p>
                      <div className="mt-3 flex justify-center gap-2 text-xl">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7F7F0] border border-[#6BC65F]">🦕</span>
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E5EDFA] border border-[#4845D2]">⭐</span>
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F8F3E4] border border-[#916B00]">🚂</span>
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDEBEB] border border-[#D04545]">🎵</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[#575755]">
                          E-mail
                        </label>
                        <input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full rounded-xl border border-[#BFBFBF] bg-white px-3.5 py-2.5 text-xs text-[#363636] outline-none focus:border-[#3C5F6E]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[#575755]">
                          Senha
                        </label>
                        <input
                          type="password"
                          required
                          value={loginPass}
                          onChange={(e) => setLoginPass(e.target.value)}
                          className="w-full rounded-xl border border-[#BFBFBF] bg-white px-3.5 py-2.5 text-xs text-[#363636] outline-none focus:border-[#3C5F6E]"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-md transition active:scale-[0.98]"
                    style={{ background: roleCfg.headerGrad }}
                  >
                    Entrar como {roleCfg.short}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setMobileRole("professor");
                    handleLoginSubmit(e);
                  }}
                  className="space-y-3.5 rounded-2xl border border-[#D1D3CB] bg-white p-4"
                >
                  <p className="text-xs font-bold text-[#152A21]">
                    Recebi um código da família
                  </p>
                  <p className="text-[11px] text-[#575755]">
                    Digite o código gerado pelos pais para conectar o aluno ao seu painel escolar.
                  </p>
                  <input
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value)}
                    className="w-full rounded-xl border border-[#BFBFBF] bg-[#F6F6F6] px-3 py-2.5 text-center font-mono text-sm font-bold uppercase text-[#152A21]"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#284C3D] py-2.5 text-xs font-bold text-white"
                  >
                    Validar Código e Acessar
                  </button>
                </form>
              )}

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setInviteMode(!inviteMode)}
                  className="text-xs font-semibold text-[#3C5F6E] hover:underline"
                >
                  {inviteMode
                    ? "← Voltar para login comum"
                    : "Recebi um código de convite de uma família"}
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-[#929292]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#284C3D]" />
              Dados de menores protegidos • LGPD Art. 14
            </div>
          </div>
        )}

        {/* ================================================================
            TELA DE TRANSIÇÃO ANIMADA PÓS-LOGIN (ENTERING)
           ================================================================ */}
        {screen === "entering" && (
          <div
            className="vertice-fade-in flex flex-1 flex-col items-center justify-center px-8 text-center text-white"
            style={{ background: roleCfg.headerGrad }}
          >
            <div className="vertice-pulse-soft mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
              <CheckCircle2 className="h-9 w-9 text-[#6BC65F]" />
            </div>
            <p className="vertice-slide-up text-lg font-bold">
              {roleCfg.greeting(aluno)}
            </p>
            <p className="mt-1 text-xs text-white/80">
              Carregando espaço de {aluno?.nome_preferido || aluno?.nome}...
            </p>
          </div>
        )}

        {/* ================================================================
            TELA 3 — HOMES MOBILE (PAIS / ESCOLA / ALUNO)
           ================================================================ */}
        {screen === "home" && aluno && (
          <div className="vertice-slide-up flex flex-1 flex-col overflow-hidden bg-[#F3F3F3]">
            {/* Cabeçalho do Perfil Mobile */}
            <div
              className="shrink-0 px-5 pb-4 pt-3 text-white shadow-sm"
              style={{ background: roleCfg.headerGrad }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    Vértice Mobile • {roleCfg.short}
                  </p>
                  <h2 className="text-base font-bold leading-tight">
                    {roleCfg.greeting(aluno)}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setJogoAtivo(null);
                    setScreen("login");
                  }}
                  title="Voltar ao Login"
                  className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Cartão compacto do aluno ativo */}
              <div className="mt-3 flex items-center justify-between rounded-xl bg-white/15 px-3 py-2 backdrop-blur-xs">
                <div>
                  <p className="text-xs font-bold text-white">{aluno.nome}</p>
                  <p className="text-[10px] text-white/85">
                    {aluno.ano_escolar || "Em acompanhamento"} •{" "}
                    {aluno.via_entrada === "via_a_sem_laudo"
                      ? "Via A Funcional"
                      : aluno.condicao_hipotese}
                  </p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#152A21]">
                  {Math.round(Number(aluno.progresso_metas_atual || 0))}%
                </span>
              </div>
            </div>

            {/* ÁREA ROLÁVEL INTERNA DO CELULAR */}
            <div className="vertice-scroll flex-1 overflow-y-auto p-4">
              {/* -------------------- MODO PAIS -------------------- */}
              {mobileRole === "pai" && (
                <>
                  {paiTab === "inicio" && (
                    <div className="space-y-4">
                      {/* 3 Passos de Hoje (Rotina em Casa) */}
                      <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs">
                        <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#3C5F6E]">
                          Orientações da Dra. Helena para Hoje
                        </p>
                        <div className="space-y-2">
                          {estrategiasAprovadas.slice(0, 3).map((item: string, idx: number) => (
                            <label
                              key={idx}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                                checksRotina[idx]
                                  ? "border-[#6BC65F] bg-[#E7F7F0] text-[#152A21] line-through"
                                  : "border-[#E7E7E7] bg-[#F6F6F6] text-[#363636]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(checksRotina[idx])}
                                onChange={(e) =>
                                  setChecksRotina((prev) => ({
                                    ...prev,
                                    [idx]: e.target.checked,
                                  }))
                                }
                                className="mt-0.5 h-4 w-4 rounded accent-[#284C3D]"
                              />
                              <span>{item}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Registro Rápido de Casa (salva no Supabase!) */}
                      <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 shadow-2xs">
                        <p className="mb-2 text-xs font-bold text-[#152A21]">
                          Como foi o dia em casa? (Diário de 1 min)
                        </p>
                        <div className="mb-2 flex gap-1.5">
                          {[
                            { id: "positivo", label: "😊 Tranquilo" },
                            { id: "atencao", label: "😕 Cansado" },
                            { id: "crise", label: "⚡ Teve crise" },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setRelatoSent(opt.id as typeof relatoSent)}
                              className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                                relatoSent === opt.id
                                  ? "bg-[#3C5F6E] text-white"
                                  : "bg-[#F3F3F3] text-[#575755]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={relatoTxt}
                          onChange={(e) => setRelatoTxt(e.target.value)}
                          placeholder="Ex.: Usamos o cronômetro de 5 min antes do jantar e deu super certo..."
                          className="w-full rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-2.5 text-xs outline-none focus:bg-white focus:border-[#3C5F6E]"
                        />
                        <button
                          type="button"
                          disabled={salvandoRelato || !relatoTxt.trim()}
                          onClick={() => salvarRelatoMobile("casa")}
                          className="mt-2 w-full rounded-xl bg-[#284C3D] py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          {salvandoRelato ? "Enviando..." : "Enviar Registro para a Clínica"}
                        </button>
                      </div>

                      {/* Metas da Semana */}
                      <div className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1]/60 p-4">
                        <p className="mb-2 text-xs font-bold text-[#363636]">
                          Evolução das Metas ({metasDoAluno.length})
                        </p>
                        <div className="space-y-2">
                          {metasDoAluno.map((m) => (
                            <div key={m.id} className="rounded-xl bg-white p-3 text-xs">
                              <div className="flex justify-between font-bold text-[#1E1E1E]">
                                <span className="pr-2">{m.habilidade}</span>
                                <span className="text-[#3C5F6E]">
                                  {Math.round(Number(m.progresso_percentual || 0))}%
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E7E7E7]">
                                <div
                                  className="h-full rounded-full bg-[#6BC65F]"
                                  style={{ width: `${Math.min(100, Number(m.progresso_percentual || 0))}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {paiTab === "jogos" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#152A21]">Jogos Liberados</p>
                        <button
                          type="button"
                          onClick={() => trocarPerfilMaster("aluno", true)}
                          className="rounded-full bg-[#4845D2] px-3 py-1 text-[11px] font-bold text-white"
                        >
                          Abrir Modo Aluno →
                        </button>
                      </div>
                      {jogosDoAluno.map((j) => (
                        <div key={j.id} className="rounded-2xl border border-[#D1D1D1] bg-white p-3.5 text-xs">
                          <p className="font-bold text-[#1E1E1E]">{j.titulo_personalizado}</p>
                          <p className="mt-0.5 text-[11px] text-[#575755]">
                            {j.duracao_minutos} min • Feitas: {j.sessoes_semanais_feitas}/{j.sessoes_semanais_meta} na semana
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {paiTab === "convite" && (
                    <div className="space-y-4 rounded-2xl border border-[#D1D3CB] bg-white p-5 text-center">
                      <p className="text-sm font-bold text-[#152A21]">
                        Conectar Escola / Professor
                      </p>
                      <p className="text-xs text-[#575755]">
                        Compartilhe este código com o professor de {aluno.nome_preferido || aluno.nome}. Você controla e pode revogar o acesso a qualquer momento (LGPD).
                      </p>
                      <div className="rounded-2xl border-2 border-dashed border-[#3C5F6E] bg-[#F3F3F3] py-4 font-mono text-xl font-extrabold tracking-wider text-[#152A21]">
                        {vinculoDoAluno?.codigo_convite || "VRT-2026-ATIV"}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copiarCodigo(vinculoDoAluno?.codigo_convite || "VRT-2026-ATIV")
                        }
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#284C3D] py-2.5 text-xs font-bold text-white"
                      >
                        {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copiedCode ? "Código Copiado!" : "Copiar Código para WhatsApp"}
                      </button>
                    </div>
                  )}

                  {paiTab === "ia" && renderMobileChat()}
                </>
              )}

              {/* -------------------- MODO ESCOLA / PROFESSOR -------------------- */}
              {mobileRole === "professor" && (
                <>
                  {escTab === "aluno" && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 text-xs">
                        <p className="mb-2 font-bold uppercase text-[#284C3D]">
                          Cartão Funcional de Sala (LGPD Seguro)
                        </p>
                        <p className="mb-2 text-[11px] text-[#575755]">
                          <strong>Forças / Interesses:</strong>{" "}
                          {(aluno.forcas_hiperfocos || []).join(", ") || "—"}
                        </p>
                        <p className="mb-2 text-[11px] text-[#575755]">
                          <strong>Gatilhos Sensoriais:</strong>{" "}
                          {(aluno.perfil_sensorial || []).join(", ") || "—"}
                        </p>
                        <p className="text-[11px] text-[#575755]">
                          <strong>Comunicação:</strong> {aluno.comunicacao_canal}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 text-xs">
                        <p className="mb-2 font-bold text-[#152A21]">
                          Ajustes Aprovados para Amanhã (DUA)
                        </p>
                        <ul className="space-y-1.5 text-[11px] text-[#363636]">
                          {estrategiasAprovadas.map((e: string, i: number) => (
                            <li key={i} className="rounded-lg bg-[#E7F7F0] px-2.5 py-2">
                              ✓ {e}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {escTab === "bncc" && (
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-[#152A21]">
                        Atividades BNCC Adaptadas ({bnccDoAluno.length})
                      </p>
                      {bnccDoAluno.map((b) => (
                        <div key={b.id} className="rounded-2xl border border-[#D1D1D1] bg-white p-3.5 text-xs">
                          <span className="rounded bg-[#4845D2]/10 px-2 py-0.5 text-[10px] font-bold text-[#4845D2]">
                            {b.materia} • BNCC #{b.numero_bncc}
                          </span>
                          <p className="mt-1 font-bold text-[#1E1E1E]">{b.titulo}</p>
                          <p className="mt-1 text-[11px] text-[#575755]">{b.notas_adaptacao_ia}</p>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setEscTab("ia");
                          enviarPerguntaIa(
                            `Adapte uma atividade curta de Matemática da série ${aluno.ano_escolar || ""} respeitando o perfil funcional de ${aluno.nome}.`
                          );
                        }}
                        className="w-full rounded-xl bg-[#284C3D] py-2.5 text-xs font-bold text-white"
                      >
                        + Pedir Adaptação BNCC ao Agente IA
                      </button>
                    </div>
                  )}

                  {escTab === "relato" && (
                    <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4">
                      <p className="mb-2 text-xs font-bold text-[#152A21]">
                        Registrar Observação de Sala de Aula
                      </p>
                      <div className="mb-2 flex gap-1.5">
                        {[
                          { id: "positivo", label: "✓ Participou" },
                          { id: "atencao", label: "⚠ Dispersou" },
                          { id: "crise", label: "⚡ Sobrecarga" },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRelatoSent(opt.id as typeof relatoSent)}
                            className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold ${
                              relatoSent === opt.id
                                ? "bg-[#284C3D] text-white"
                                : "bg-[#F3F3F3] text-[#575755]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={3}
                        value={relatoTxt}
                        onChange={(e) => setRelatoTxt(e.target.value)}
                        placeholder="Como foi a resposta às adaptações hoje?"
                        className="w-full rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-2.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={salvandoRelato || !relatoTxt.trim()}
                        onClick={() => salvarRelatoMobile("escola")}
                        className="mt-2 w-full rounded-xl bg-[#284C3D] py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {salvandoRelato ? "Salvando..." : "Registrar no Prontuário"}
                      </button>
                    </div>
                  )}

                  {escTab === "ia" && renderMobileChat()}
                </>
              )}

              {/* -------------------- MODO ALUNO (CRIANÇA / ADOLESCENTE) -------------------- */}
              {mobileRole === "aluno" && (
                <>
                  {jogoAtivo ? (
                    <MiniJogoMemoria
                      titulo={jogoAtivo.titulo_personalizado}
                      tema={
                        jogoAtivo.config_calibragem?.tema ||
                        (aluno.forcas_hiperfocos && aluno.forcas_hiperfocos[0]) ||
                        "dinossauros"
                      }
                      onConcluir={() => concluirMiniJogo(jogoAtivo)}
                      onFechar={() => setJogoAtivo(null)}
                    />
                  ) : (
                    <>
                      {aluTab === "missoes" && (
                        <div className="space-y-3.5">
                          {/* Convite Proativo do Agente IA */}
                          <div className="rounded-2xl border border-[#A5B4FC] bg-[#EEF2FF] p-4">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#4845D2]">
                              <Sparkles className="h-4 w-4" />
                              <span>Convite do seu Ajudante Vértice</span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#363636]">
                              {isTeen
                                ? `E aí, ${aluno.nome_preferido || aluno.nome}! Quer quebrar a meta de hoje em um bloco rápido de 5–10 min sem pressão?`
                                : `Oi, ${aluno.nome_preferido || aluno.nome}! Que tal 5 minutinhos de brincadeira de ${(aluno.forcas_hiperfocos && aluno.forcas_hiperfocos[0]) || "memória"}? Sem barulho alto e sem pressa!`}
                            </p>
                          </div>

                          <p className="text-xs font-bold text-[#152A21]">
                            {isTeen ? "Meus Desafios da Semana" : "Minhas Missões de Hoje"}
                          </p>

                          {jogosDoAluno.length === 0 ? (
                            <p className="text-xs text-[#575755]">
                              Nenhum jogo ativo ainda. Peça à Dra. Helena para liberar!
                            </p>
                          ) : (
                            jogosDoAluno.map((j) => (
                              <div
                                key={j.id}
                                className="rounded-2xl border border-[#D1D1D1] bg-white p-4 shadow-2xs"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="rounded-full bg-[#E7F7F0] px-2.5 py-0.5 text-[10px] font-bold text-[#284C3D]">
                                    {j.duracao_minutos} min
                                  </span>
                                  <span className="text-[11px] font-bold text-[#4845D2]">
                                    {j.sessoes_semanais_feitas}/{j.sessoes_semanais_meta} feitas
                                  </span>
                                </div>
                                <h4 className="mt-1.5 text-sm font-bold text-[#1E1E1E]">
                                  {j.titulo_personalizado}
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => setJogoAtivo(j)}
                                  className="mt-3 w-full rounded-xl bg-[#4845D2] py-2 text-xs font-bold text-white transition hover:opacity-95"
                                >
                                  ▶ Começar Agora
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {aluTab === "bateria" && (
                        <div className="rounded-2xl border border-[#D1D3CB] bg-white p-4 space-y-3">
                          <p className="text-sm font-bold text-[#152A21]">
                            Como está minha bateria hoje?
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { id: "alta", emoji: "🔋", label: "Cheia", cls: "bg-[#E7F7F0] border-[#6BC65F]" },
                              { id: "media", emoji: "⚡", label: "Média", cls: "bg-[#F8F3E4] border-[#916B00]" },
                              { id: "baixa", emoji: "🪫", label: "Cansada", cls: "bg-[#FDEBEB] border-[#D04545]" },
                            ].map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setBateriaNivel(b.id as typeof bateriaNivel)}
                                className={`flex flex-col items-center rounded-2xl border-2 py-3 text-xs font-bold transition ${
                                  bateriaNivel === b.id
                                    ? b.cls
                                    : "border-[#E7E7E7] bg-[#F6F6F6]"
                                }`}
                              >
                                <span className="text-2xl">{b.emoji}</span>
                                <span className="mt-1">{b.label}</span>
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            value={relatoTxt}
                            onChange={(e) => setRelatoTxt(e.target.value)}
                            placeholder={
                              isTeen
                                ? "Quer anotar o que drenou ou recarregou sua bateria hoje?"
                                : "Quer contar alguma coisa legal ou que te incomodou hoje?"
                            }
                            className="w-full rounded-xl border border-[#D1D1D1] bg-[#F6F6F6] p-2.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={salvandoRelato}
                            onClick={() =>
                              salvarRelatoMobile(
                                "aluno",
                                `[Check-in Minha Bateria: ${bateriaNivel.toUpperCase()}] ${
                                  relatoTxt.trim() || "Registrou nível de energia no app mobile."
                                }`
                              )
                            }
                            className="w-full rounded-xl bg-[#4845D2] py-2.5 text-xs font-bold text-white"
                          >
                            {salvandoRelato ? "Salvando..." : "Salvar Minha Bateria"}
                          </button>
                        </div>
                      )}

                      {aluTab === "ia" && renderMobileChat()}
                    </>
                  )}
                </>
              )}
            </div>

            {/* BARRA DE NAVEGAÇÃO INFERIOR (BOTTOM NAV MOBILE) */}
            {!jogoAtivo && (
              <nav className="flex h-16 shrink-0 items-center justify-around border-t border-[#D1D3CB] bg-white px-2">
                {mobileRole === "pai" &&
                  [
                    { key: "inicio", label: "Início", icon: Home },
                    { key: "jogos", label: "Jogos", icon: Gamepad2 },
                    { key: "ia", label: "Agente IA", icon: MessageSquare },
                    { key: "convite", label: "Convite", icon: Share2 },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = paiTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setPaiTab(item.key as typeof paiTab)}
                        className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold transition ${
                          active ? "text-[#3C5F6E]" : "text-[#929292]"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </button>
                    );
                  })}

                {mobileRole === "professor" &&
                  [
                    { key: "aluno", label: "Perfil", icon: BookOpen },
                    { key: "bncc", label: "BNCC", icon: FileText },
                    { key: "ia", label: "Agente IA", icon: MessageSquare },
                    { key: "relato", label: "Relato", icon: CheckCircle2 },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = escTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setEscTab(item.key as typeof escTab)}
                        className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold transition ${
                          active ? "text-[#284C3D]" : "text-[#929292]"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </button>
                    );
                  })}

                {mobileRole === "aluno" &&
                  [
                    { key: "missoes", label: "Missões", icon: Gamepad2 },
                    { key: "bateria", label: "Bateria", icon: BatteryCharging },
                    { key: "ia", label: "Ajudante IA", icon: Sparkles },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = aluTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setAluTab(item.key as typeof aluTab)}
                        className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-bold transition ${
                          active ? "text-[#4845D2]" : "text-[#929292]"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </button>
                    );
                  })}
              </nav>
            )}
          </div>
        )}
      </div>

      {/* Link mobile-only para voltar ao Painel Web se aberto em tela pequena */}
      {isMaster && (
        <div className="mt-4 lg:hidden">
          <Link
            href="/profissional/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para o Painel Web
          </Link>
        </div>
      )}
    </div>
  );

  function renderMobileChat() {
    return (
      <div className="flex h-full flex-col justify-between gap-3">
        <div className="space-y-3">
          <div className="rounded-xl bg-[#D7D9D1]/70 px-3 py-2 text-[10px] text-[#363636]">
            {mobileRole === "aluno"
              ? "Sou seu ajudante digital do Vértice! Tudo o que conversamos ajuda sua família e a Dra. Helena a cuidar melhor de você."
              : "Suas dúvidas são respondidas dentro do plano aprovado. Um resumo fica visível para a Dra. Helena (LGPD)."}
          </div>

          {/* Sugestões rápidas */}
          <div className="flex flex-wrap gap-1.5">
            {roleCfg.suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => enviarPerguntaIa(s)}
                className="rounded-xl border border-[#D1D1D1] bg-white px-2.5 py-1.5 text-left text-[11px] text-[#363636] transition hover:border-[#3C5F6E]"
              >
                {s}
              </button>
            ))}
          </div>

          {chatLoading && (
            <div className="rounded-2xl bg-white p-3 text-xs text-[#50717B]">
              Agente Vértice pensando...
            </div>
          )}

          {chatError && (
            <div className="rounded-2xl bg-[#FDEBEB] p-3 text-xs text-[#A80003]">
              {chatError}
            </div>
          )}

          {chatReply && (
            <div className="vertice-fade-in rounded-2xl border border-[#D1D1D1] bg-white p-3.5 text-xs leading-relaxed text-[#1E1E1E] whitespace-pre-wrap shadow-2xs">
              <div className="mb-1.5 flex items-center justify-between border-b border-[#F3F3F3] pb-1 text-[10px] font-bold uppercase text-[#50717B]">
                <span>Agente Vértice</span>
                <span>Risco: {chatRisk}</span>
              </div>
              {chatReply}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            enviarPerguntaIa();
          }}
          className="mt-2 flex items-center gap-1.5 rounded-full border border-[#BFBFBF] bg-white px-3 py-1.5"
        >
          <input
            value={chatMsg}
            onChange={(e) => setChatMsg(e.target.value)}
            placeholder="Escreva sua mensagem..."
            className="w-full bg-transparent text-xs text-[#363636] outline-none"
          />
          <button
            type="submit"
            disabled={chatLoading}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-50"
            style={{ backgroundColor: roleCfg.accent }}
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    );
  }
}
