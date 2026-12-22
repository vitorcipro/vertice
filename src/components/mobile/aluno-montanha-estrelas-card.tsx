"use client";

import { useState, useMemo } from "react";
import {
  Star,
  Lock,
  Play,
  Sparkles,
  Calendar,
  Video,
  X,
  Gamepad2,
  Leaf,
} from "lucide-react";
import { falarTextoPtBr } from "@/lib/vertice-speech";

/* eslint-disable @typescript-eslint/no-explicit-any */

const PASSOS_POR_DESBLOQUEIO = 7;

// Coordenadas (x, y) dos 7 passos subindo a montanha no viewBox 0 0 320 132
const COORDS_MONTANHA = [
  { x: 34, y: 112 },
  { x: 74, y: 98 },
  { x: 118, y: 85 },
  { x: 162, y: 71 },
  { x: 204, y: 56 },
  { x: 244, y: 40 },
  { x: 278, y: 22 },
];

const NOMES_FEMININOS_SEM_A = new Set([
  "alice", "beatriz", "raquel", "ester", "esther", "yasmin", "iasmin", "ingrid",
  "lis", "liz", "isabel", "nicole", "michelle", "michele", "simone", "caroline",
  "denise", "cristiane", "clarice", "clarisse", "maite", "zoe", "chloe", "iris",
  "thais", "tais", "lais", "livia", "ines", "rute", "ruth", "helen", "ellen",
  "suelen", "suellen", "evelyn", "evelin", "karen", "jenifer", "jennifer",
  "kemilly", "emily", "emilly", "agatha", "sarah", "hannah", "debora", "deborah",
  "miriam", "mirian", "viviane", "tatiane", "juliane", "ariane", "eliane", "daiane",
  "josiane", "regiane", "fabiane", "luciane", "adriane", "alane", "maysa", "nayara",
  "mayara", "joyce", "joice", "gabrielle", "gabriele", "isabelle", "isabele",
  "emanuelle", "emanuele", "danielle", "daniele", "rafaelle", "monique",
  "dominique", "veronique", "jacqueline", "jaqueline", "aline", "celine",
  "marilene", "marlene", "irene", "selene", "helene", "milene", "diane", "liane",
  "luane", "kauane", "rayane", "thayane", "lizzie", "sophie", "sofie",
  "marie", "anne", "louise", "eloise", "eloah", "noemi", "naomi", "abigail",
]);

const NOMES_MASCULINOS_COM_A = new Set([
  "luca", "lucca", "joshua", "noah", "caua", "kaua", "yuri", "nikola", "nicola",
  "andrea", "bautista", "evangelista", "batista", "mustafa", "akira", "koba",
  "sasha", "misha", "ezra", "asa", "ira", "elisha", "isaiah", "jeremiah", "jonah", "micah",
]);

function normalizarNome(str: string): string {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Identifica automaticamente se a criança é menina ou menino:
 * 1) Verifica campos explícitos (`sexo`, `genero`), se existirem no registro.
 * 2) Infere automaticamente pelo primeiro nome em PT-BR (com dicionário de exceções).
 * 3) Como fallback, usa `avatar_aventureiro` salvo.
 */
export function detectarGeneroAventureiro(aluno: any): "menino" | "menina" {
  const sexoOuGenero = normalizarNome(aluno?.sexo || aluno?.genero || "");
  if (["f", "fem", "feminino", "menina", "mulher"].includes(sexoOuGenero)) {
    return "menina";
  }
  if (["m", "masc", "masculino", "menino", "homem"].includes(sexoOuGenero)) {
    return "menino";
  }

  const nomeBruto = String(aluno?.nome_preferido || aluno?.nome || "").trim();
  const primeiro = normalizarNome(nomeBruto.split(/\s+/)[0] || "");
  if (primeiro) {
    if (NOMES_FEMININOS_SEM_A.has(primeiro)) return "menina";
    if (NOMES_MASCULINOS_COM_A.has(primeiro)) return "menino";
    if (primeiro.endsWith("a") || primeiro.endsWith("ah")) return "menina";
    return "menino";
  }

  return aluno?.avatar_aventureiro === "menina" ? "menina" : "menino";
}

function extrairYoutubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

function obterTrilhaEfetiva(trilhaDesbloqueio: any[], alunoId?: string): any[] {
  const lista = (trilhaDesbloqueio || [])
    .filter((t) => t.aluno_id === alunoId && t.ativo !== false)
    .sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));

  if (lista.length > 0) return lista;

  return [
    {
      id: "padrao-1",
      ordem: 1,
      estrelas_necessarias: 0,
      tipo: "jogo",
      motor_jogo: "memoria",
      titulo: "Jogo da Memória Visual",
      descricao: "Encontre os pares no seu ritmo, sem pressa!",
    },
    {
      id: "padrao-2",
      ordem: 2,
      estrelas_necessarias: 7,
      tipo: "jogo",
      motor_jogo: "gatinho",
      titulo: "Ache o Gatinho Escondido",
      descricao: "Observe o cenário com calma e descubra onde o gatinho está.",
    },
    {
      id: "padrao-3",
      ordem: 3,
      estrelas_necessarias: 14,
      tipo: "oficina_familia",
      titulo: "Origami em Família: Barquinho de Papel",
      descricao: "Atividade sustentável com papel reaproveitado para fazer juntos.",
    },
    {
      id: "padrao-4",
      ordem: 4,
      estrelas_necessarias: 21,
      tipo: "jogo",
      motor_jogo: "mosaico",
      titulo: "Mosaico de Cores & Pintura",
      descricao: "Pinte padrões coloridos tranquilos para relaxar.",
    },
    {
      id: "padrao-5",
      ordem: 5,
      estrelas_necessarias: 28,
      tipo: "jogo",
      motor_jogo: "sete_erros",
      titulo: "Desafio das 7 Diferenças",
      descricao: "Compare as cenas e encontre as diferenças no seu ritmo.",
    },
  ];
}

function mensagemIncentivoSemCompeticao(
  faltam: number,
  totalEstrelas: number,
  proxTitulo?: string
): string {
  if (totalEstrelas === 0) {
    return "Continue tentando! Cada dia de metas dá 1 estrela para subir a montanha.";
  }
  if (faltam === 1) {
    return `Quase lá! Falta só 1 passo para liberar ${proxTitulo || "um novo jogo"}!`;
  }
  if (faltam === 2) {
    return `Quase lá! Faltam 2 passos para liberar ${proxTitulo || "um novo jogo"}!`;
  }
  if (faltam <= 4) {
    return `Está chegando! Faltam ${faltam} passos para liberar ${proxTitulo || "um novo jogo"}.`;
  }
  return `Continue tentando! Faltam ${faltam} passos para liberar ${proxTitulo || "um novo jogo"}.`;
}

/* ============================================================================
 * COMPONENTE 1 — TRILHA DA MONTANHA NO TOPO (DENTRO DO HEADER DO ALUNO)
 * ============================================================================ */
export function AlunoMontanhaTopo({
  aluno,
  estrelasDiarias,
  trilhaDesbloqueio,
}: {
  aluno: any;
  estrelasDiarias: any[];
  trilhaDesbloqueio: any[];
}) {
  const avatar = useMemo(() => detectarGeneroAventureiro(aluno), [aluno]);

  const totalEstrelas = useMemo(
    () => (estrelasDiarias || []).filter((e) => e.aluno_id === aluno?.id).length,
    [estrelasDiarias, aluno?.id]
  );

  const trilhaAluno = useMemo(
    () => obterTrilhaEfetiva(trilhaDesbloqueio, aluno?.id),
    [trilhaDesbloqueio, aluno?.id]
  );

  const proximoBloqueado = trilhaAluno.find(
    (item) => totalEstrelas < Number(item.estrelas_necessarias || 0)
  );
  const estrelasAlvoProx = proximoBloqueado
    ? Number(proximoBloqueado.estrelas_necessarias || 7)
    : (Math.floor(totalEstrelas / PASSOS_POR_DESBLOQUEIO) + 1) * PASSOS_POR_DESBLOQUEIO;
  const baseCiclo = Math.max(0, estrelasAlvoProx - PASSOS_POR_DESBLOQUEIO);
  const passosNoCiclo = Math.min(
    PASSOS_POR_DESBLOQUEIO,
    Math.max(0, totalEstrelas - baseCiclo)
  );
  const faltamPassos = Math.max(1, estrelasAlvoProx - totalEstrelas);

  const coordIdx = Math.min(COORDS_MONTANHA.length - 1, Math.max(0, passosNoCiclo));
  const posAventureiro = COORDS_MONTANHA[coordIdx];

  const mensagem = mensagemIncentivoSemCompeticao(
    faltamPassos,
    totalEstrelas,
    proximoBloqueado?.titulo
  );

  return (
    <div className="mt-2.5 overflow-hidden rounded-xl border border-white/30 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-50 p-2 text-[#1F3F7A] shadow-xs">
      <svg
        viewBox="0 0 320 132"
        className="h-28 w-full"
        role="img"
        aria-label={
          avatar === "menina"
            ? "Aventureira de mochila subindo a montanha"
            : "Aventureiro de mochila subindo a montanha"
        }
      >
        {/* Sol e nuvens suaves */}
        <circle cx="40" cy="24" r="12" fill="#FDE68A" />
        <ellipse cx="115" cy="22" rx="20" ry="7" fill="#FFFFFF" opacity="0.88" />
        <ellipse cx="218" cy="18" rx="17" ry="6" fill="#FFFFFF" opacity="0.82" />

        {/* Montanhas */}
        <polygon points="0,132 95,48 190,132" fill="#B7E4C7" opacity="0.72" />
        <polygon points="90,132 278,14 320,132" fill="#52B788" />
        <polygon
          points="240,40 278,14 302,46 285,40 274,49 260,38"
          fill="#FFFFFF"
          opacity="0.94"
        />

        {/* Bandeira no topo */}
        <line x1="278" y1="14" x2="278" y2="2" stroke="#1F3F7A" strokeWidth="2.4" />
        <polygon points="278,2 298,8 278,14" fill="#E9A80B" />

        {/* Trilha pontilhada dos 7 passos */}
        <polyline
          points={COORDS_MONTANHA.map((c) => `${c.x},${c.y}`).join(" ")}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.8"
          strokeDasharray="5 4"
          strokeLinecap="round"
        />

        {/* Pontinhos dos 7 passos */}
        {COORDS_MONTANHA.map((pt, idx) => {
          const conquistado = idx < passosNoCiclo;
          return (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={conquistado ? 6 : 4.5}
              fill={conquistado ? "#E9A80B" : "#FFFFFF"}
              stroke="#1F3F7A"
              strokeWidth="1.6"
            />
          );
        })}

        {/* Aventureiro(a) com Mochila (detecção automática menino/menina) */}
        <g transform={`translate(${posAventureiro.x}, ${posAventureiro.y - 15})`}>
          <rect
            x="-11"
            y="-1"
            width="7"
            height="11"
            rx="3"
            fill="#E9A80B"
            stroke="#1F3F7A"
            strokeWidth="1.2"
          />
          <rect
            x="-5"
            y="-2"
            width="10"
            height="12"
            rx="4"
            fill={avatar === "menina" ? "#A855F7" : "#2563EB"}
          />
          <circle
            cx="0"
            cy="-9"
            r="6.5"
            fill="#FDE2C8"
            stroke="#1F3F7A"
            strokeWidth="1.2"
          />
          {avatar === "menina" ? (
            <>
              <path d="M-7,-10 C-7,-17 7,-17 7,-10" fill="#7C2D12" />
              <circle cx="-6.5" cy="-8" r="2.6" fill="#7C2D12" />
              <circle cx="6.5" cy="-8" r="2.6" fill="#7C2D12" />
            </>
          ) : (
            <path d="M-6.5,-11 C-5,-17 5,-17 6.5,-11 Z" fill="#1E293B" />
          )}
          <circle cx="-2" cy="-9" r="0.9" fill="#1F3F7A" />
          <circle cx="2" cy="-9" r="0.9" fill="#1F3F7A" />
          <path d="M-2,-6.5 Q0,-4.8 2,-6.5" fill="none" stroke="#1F3F7A" strokeWidth="1" />
        </g>
      </svg>

      <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]">
        <span className="leading-snug">{mensagem}</span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-extrabold text-amber-900">
          <Star className="h-3 w-3 fill-[#E9A80B] text-[#E9A80B]" />
          {totalEstrelas}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * COMPONENTE 2 — CALENDÁRIO MENSAL DE ESTRELAS + TRILHA COM CADEADOS (NO MIOLO)
 * ============================================================================ */
interface AlunoMontanhaEstrelasProps {
  aluno: any;
  estrelasDiarias: any[];
  trilhaDesbloqueio: any[];
  onAbrirItemDesbloqueado?: (item: any) => void;
  onNotify?: (msg: string) => void;
}

export function AlunoMontanhaEstrelasCard({
  aluno,
  estrelasDiarias,
  trilhaDesbloqueio,
  onAbrirItemDesbloqueado,
  onNotify,
}: AlunoMontanhaEstrelasProps) {
  const [mostrarCalendario, setMostrarCalendario] = useState(true);
  const [videoAberto, setVideoAberto] = useState<any | null>(null);

  const estrelasDoAluno = useMemo(
    () => (estrelasDiarias || []).filter((e) => e.aluno_id === aluno?.id),
    [estrelasDiarias, aluno?.id]
  );

  const totalEstrelas = estrelasDoAluno.length;

  const trilhaAluno = useMemo(
    () => obterTrilhaEfetiva(trilhaDesbloqueio, aluno?.id),
    [trilhaDesbloqueio, aluno?.id]
  );

  // Calendário do mês atual
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();
  const nomeMes = hoje.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const hojeDia = hoje.getDate();

  const diasComEstrelaSet = useMemo(() => {
    const s = new Set<number>();
    const prefixoMes = `${ano}-${String(mes + 1).padStart(2, "0")}-`;
    estrelasDoAluno.forEach((e) => {
      const ds = String(e.data_estrela || "");
      if (ds.startsWith(prefixoMes)) {
        const d = Number(ds.slice(8, 10));
        if (!Number.isNaN(d)) s.add(d);
      }
    });
    return s;
  }, [estrelasDoAluno, ano, mes]);

  function abrirItem(item: any) {
    const bloqueado = totalEstrelas < Number(item.estrelas_necessarias || 0);
    if (bloqueado) {
      const faltam = Number(item.estrelas_necessarias) - totalEstrelas;
      const aviso = `Ainda está trancadinho! Faltam ${faltam} ${
        faltam === 1 ? "estrela" : "estrelas"
      } para liberar ${item.titulo}. Continue tentando!`;
      falarTextoPtBr(aviso);
      onNotify?.(aviso);
      return;
    }

    if (item.tipo === "video_youtube" || item.tipo === "oficina_familia") {
      setVideoAberto(item);
      return;
    }

    onAbrirItemDesbloqueado?.(item);
  }

  return (
    <div className="space-y-4">
      {/* 1. CALENDÁRIO DO MÊS (1 ESTRELA POR DIA) */}
      <section className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs space-y-2.5">
        <button
          type="button"
          onClick={() => setMostrarCalendario((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between text-left"
        >
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-[#E9A80B]" />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                Calendário de Estrelas • {nomeMes}
              </p>
              <p className="text-[10.5px] text-slate-500">
                1 estrela por dia ao cumprir suas metas • {diasComEstrelaSet.size} neste mês
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-amber-800">
            {mostrarCalendario ? "Ocultar" : "Abrir"}
          </span>
        </button>

        {mostrarCalendario && (
          <div>
            <div className="mb-1 grid grid-cols-7 text-center text-[9.5px] font-extrabold uppercase text-slate-400">
              {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: primeiroDiaSemana }).map((_, idx) => (
                <div key={`v-${idx}`} className="h-8" />
              ))}
              {Array.from({ length: diasNoMes }).map((_, idx) => {
                const dia = idx + 1;
                const temEstrela = diasComEstrelaSet.has(dia);
                const ehHoje = dia === hojeDia;
                return (
                  <div
                    key={dia}
                    className={`flex h-8 flex-col items-center justify-center rounded-lg border text-[10px] font-extrabold ${
                      temEstrela
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : ehHoje
                        ? "border-[#5A94D4] bg-[#EAF2FB]/60 text-[#1F3F7A]"
                        : "border-slate-100 bg-slate-50/50 text-slate-400"
                    }`}
                  >
                    {temEstrela ? (
                      <span className="text-sm leading-none" title={`Dia ${dia}: estrela conquistada!`}>
                        ⭐
                      </span>
                    ) : (
                      <span>{dia}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 2. PRÓXIMOS JOGOS & CONTEÚDOS (DESBLOQUEIO AOS POUCOS COM CADEADO) */}
      <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-2.5">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
            <Sparkles className="h-4 w-4 text-[#E9A80B]" />
            Trilha de Jogos &amp; Descobertas
          </h3>
          <p className="text-[10.5px] text-slate-500">
            Novos jogos e atividades sustentáveis em família abrem aos poucos a cada 7 estrelas.
          </p>
        </div>

        <div className="space-y-2">
          {trilhaAluno.map((item) => {
            const req = Number(item.estrelas_necessarias || 0);
            const liberado = totalEstrelas >= req;
            const faltam = Math.max(0, req - totalEstrelas);
            const ehVideoOuOficina =
              item.tipo === "video_youtube" || item.tipo === "oficina_familia";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => abrirItem(item)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                  liberado
                    ? "border-emerald-300 bg-emerald-50/45 hover:bg-emerald-50"
                    : "border-slate-200 bg-slate-50/80 opacity-90 hover:bg-slate-100/80"
                }`}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      liberado
                        ? ehVideoOuOficina
                          ? "bg-emerald-700 text-white"
                          : "bg-[#1F3F7A] text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {!liberado ? (
                      <Lock className="h-4 w-4" />
                    ) : ehVideoOuOficina ? (
                      <Leaf className="h-4 w-4 text-emerald-200" />
                    ) : (
                      <Gamepad2 className="h-4 w-4 text-[#E9A80B]" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-white px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-[#1F3F7A] border border-slate-200">
                        {item.tipo === "video_youtube"
                          ? "Vídeo"
                          : item.tipo === "oficina_familia"
                          ? "Em Família"
                          : "Jogo"}
                      </span>
                      {!liberado && (
                        <span className="text-[10px] font-extrabold text-amber-800">
                          🔒 Faltam {faltam} {faltam === 1 ? "passo" : "passos"} ({req}⭐)
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-extrabold text-[#1F3F7A] leading-snug">
                      {item.titulo}
                    </p>
                    {item.descricao && (
                      <p className="mt-0.5 text-[10.5px] text-slate-600 leading-snug">
                        {item.descricao}
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[10.5px] font-extrabold ${
                    liberado
                      ? "bg-[#1F3F7A] text-white inline-flex items-center gap-1"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {liberado ? (
                    <>
                      <Play className="h-3 w-3" /> Abrir
                    </>
                  ) : (
                    "Em breve"
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Modal seguro para vídeos/oficinas desbloqueados (youtube-nocookie) */}
      {videoAberto && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-1.5 text-[#1F3F7A]">
                <Video className="h-4 w-4 text-rose-600" />
                <p className="text-xs font-extrabold">{videoAberto.titulo}</p>
              </div>
              <button
                type="button"
                onClick={() => setVideoAberto(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              {extrairYoutubeId(videoAberto.url_video) ? (
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${extrairYoutubeId(
                      videoAberto.url_video
                    )}?rel=0&modestbranding=1`}
                    title={videoAberto.titulo}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-50 p-4 text-center text-emerald-900 font-semibold">
                  Atividade para fazer em família! Prepare os materiais com calma e divirtam-se juntos.
                </div>
              )}
              {videoAberto.descricao && (
                <p className="leading-relaxed text-slate-600">{videoAberto.descricao}</p>
              )}
              <button
                type="button"
                onClick={() => setVideoAberto(null)}
                className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2 font-extrabold text-white"
              >
                Voltar para o meu espaço
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
