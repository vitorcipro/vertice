"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  Pencil,
  Play,
  Send,
  X,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { falarTextoPtBr } from "@/lib/vertice-speech";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AlunoAmigoVozProps {
  aluno: any;
  metasAutonomia: any[];
  metasAluno: any[];
  jogoDoDia: any | null;
  totalEstrelas: number;
  onAbrirJogoDoDia?: (jogo: any) => void;
  onNotify?: (msg: string) => void;
}

const AVATARES_ORIGINAIS = [
  { id: "robo", emoji: "🤖", label: "Robozinho" },
  { id: "coruja", emoji: "🦉", label: "Corujinha" },
  { id: "nuvem", emoji: "☁️", label: "Nuvenzinha" },
  { id: "estrela", emoji: "🌟", label: "Estrelinha" },
  { id: "dino", emoji: "🦕", label: "Dinossaurinho" },
];

export function AlunoAmigoVozCard({
  aluno,
  metasAutonomia,
  metasAluno,
  jogoDoDia,
  totalEstrelas,
  onAbrirJogoDoDia,
  onNotify,
}: AlunoAmigoVozProps) {
  const primeiroNome = (aluno?.nome_preferido || aluno?.nome || "Explorador").split(" ")[0];
  // Respeita estritamente as chaves configuradas pelos pais!
  const conversaAtiva = Boolean(aluno?.ia_amigo_conversa_ativa);
  const vozAtiva = Boolean(aluno?.ia_voz_aluno_ativa);

  const [amigoNome, setAmigoNome] = useState<string>(aluno?.amigo_ia_nome || "Lumi");
  const [amigoAvatar, setAmigoAvatar] = useState<string>(aluno?.amigo_ia_avatar || "robo");
  const [editandoAmigo, setEditandoAmigo] = useState(false);
  const [nomeTemp, setNomeTemp] = useState(amigoNome);
  const [avatarTemp, setAvatarTemp] = useState(amigoAvatar);
  const [salvandoAmigo, setSalvandoAmigo] = useState(false);

  const [ouvindo, setOuvindo] = useState(false);
  const [falaReconhecida, setFalaReconhecida] = useState<string | null>(null);
  const [respostaAmigo, setRespostaAmigo] = useState<string>(
    `Oi, ${primeiroNome}! Eu sou ${aluno?.amigo_ia_nome || "Lumi"}. Toque em um botão abaixo para ver sua meta de hoje ou o jogo do dia!`
  );
  const [perguntouAbrirJogo, setPerguntouAbrirJogo] = useState(false);

  const [msgConversa, setMsgConversa] = useState("");
  const [enviandoChat, setEnviandoChat] = useState(false);

  useEffect(() => {
    const nm = aluno?.amigo_ia_nome || "Lumi";
    const av = aluno?.amigo_ia_avatar || "robo";
    setAmigoNome(nm);
    setAmigoAvatar(av);
    setNomeTemp(nm);
    setAvatarTemp(av);
    setFalaReconhecida(null);
    setPerguntouAbrirJogo(false);
    setRespostaAmigo(
      `Oi, ${primeiroNome}! Eu sou ${nm}. ${
        vozAtiva
          ? "Toque no microfone grande para perguntar sua meta de hoje ou o jogo do dia!"
          : "Toque em um botão abaixo para ver sua meta de hoje ou o jogo do dia!"
      }`
    );
  }, [aluno?.id, aluno?.amigo_ia_nome, aluno?.amigo_ia_avatar, primeiroNome, vozAtiva]);

  const avatarObj =
    AVATARES_ORIGINAIS.find((a) => a.id === amigoAvatar) || AVATARES_ORIGINAIS[0];

  const hojeIso = new Date().toISOString().slice(0, 10);
  const metaDoDiaTexto = useMemo(() => {
    const pendenteAuto = (metasAutonomia || []).find(
      (m) => m.aluno_id === aluno?.id && m.ativa !== false && m.concluida_hoje_em !== hojeIso
    );
    if (pendenteAuto) return pendenteAuto.titulo;
    const primeiraMeta = (metasAluno || []).find((m) => m.aluno_id === aluno?.id);
    if (primeiraMeta) return primeiraMeta.atividade_nome || primeiraMeta.habilidade;
    return "cuidar da sua rotina de autonomia com calma";
  }, [metasAutonomia, metasAluno, aluno?.id, hojeIso]);

  async function enviarParaAgenteSeguro(texto: string) {
    setFalaReconhecida(texto);
    setPerguntouAbrirJogo(false);
    setEnviandoChat(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: texto,
          studentId: aluno?.id || null,
          role: "aluno",
          userName: aluno?.nome || primeiroNome,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const resp =
          data?.reply ||
          data?.resposta ||
          `Oi, ${primeiroNome}! Se você estiver precisando de ajuda agora, fale com um adulto de confiança que está com você.`;
        setRespostaAmigo(resp);
        if (vozAtiva) falarTextoPtBr(resp);
        return;
      }
      // Fallback seguro: NUNCA devolve frase de rotina se o servidor falhou
      const respSegura =
        `Ei, ${primeiroNome}, não consegui responder agora. Se você não estiver se sentindo bem ou precisar de ajuda, fale agora com um adulto de confiança que está com você!`;
      setRespostaAmigo(respSegura);
      if (vozAtiva) falarTextoPtBr(respSegura);
    } catch {
      const respSegura =
        `Ei, ${primeiroNome}, estou sem conexão agora. Se você precisar de ajuda ou estiver chateado(a), fale agora com um adulto de confiança que está com você!`;
      setRespostaAmigo(respSegura);
      if (vozAtiva) falarTextoPtBr(respSegura);
    } finally {
      setEnviandoChat(false);
    }
  }

  function responderComandoRapido(comandoRaw: string) {
    const q = comandoRaw.toLowerCase();
    setFalaReconhecida(comandoRaw);
    setPerguntouAbrirJogo(false);

    if (q.includes("jogo") || q.includes("brincar") || q.includes("jogar")) {
      const tituloJogo = jogoDoDia?.titulo || "Jogo da Memória Visual";
      const resp = `Oi, ${primeiroNome}! O jogo do dia liberado para você é "${tituloJogo}". Posso abrir ele agora para você jogar?`;
      setRespostaAmigo(resp);
      setPerguntouAbrirJogo(true);
      if (vozAtiva) falarTextoPtBr(resp);
      return;
    }

    if (q.includes("estrela") || q.includes("montanha") || q.includes("passo")) {
      const faltam = 7 - (totalEstrelas % 7 || 0);
      const resp = `Você já juntou ${totalEstrelas} ${
        totalEstrelas === 1 ? "estrela" : "estrelas"
      }! Faltam ${faltam} ${faltam === 1 ? "passo" : "passos"} na montanha para liberar uma nova surpresa. Continue tentando!`;
      setRespostaAmigo(resp);
      if (vozAtiva) falarTextoPtBr(resp);
      return;
    }

    if (q.includes("meta")) {
      const resp = `${primeiroNome}, a sua meta de hoje é: ${metaDoDiaTexto}. Você consegue, um passo de cada vez!`;
      setRespostaAmigo(resp);
      if (vozAtiva) falarTextoPtBr(resp);
      return;
    }

    // Qualquer fala livre reconhecida no microfone passa pelo /api/agent + Radar de Risco!
    void enviarParaAgenteSeguro(comandoRaw);
  }

  function iniciarMicrofone() {
    if (!vozAtiva) return;
    if (typeof window === "undefined") return;
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SR) {
      falarTextoPtBr(
        `Oi ${primeiroNome}! Toque em um dos botões abaixo para ouvir sua meta de hoje ou o jogo do dia.`
      );
      onNotify?.("Use os botões rápidos abaixo para perguntar por voz!");
      return;
    }

    try {
      const rec = new SR();
      rec.lang = "pt-BR";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setOuvindo(true);

      rec.onresult = (event: any) => {
        const transcricao = event?.results?.[0]?.[0]?.transcript || "";
        setOuvindo(false);
        if (transcricao) responderComandoRapido(transcricao);
      };
      rec.onerror = () => {
        setOuvindo(false);
        onNotify?.("Não consegui ouvir agora. Tente falar pertinho ou toque em um botão abaixo.");
      };
      rec.onend = () => setOuvindo(false);
      rec.start();
    } catch {
      setOuvindo(false);
    }
  }

  async function salvarMeuAmigo(e: React.FormEvent) {
    e.preventDefault();
    const limpo = nomeTemp.trim() || "Lumi";
    setSalvandoAmigo(true);
    try {
      setAmigoNome(limpo);
      setAmigoAvatar(avatarTemp);
      if (aluno?.id) {
        const supabase = createVerticeBrowserClient();
        await supabase
          .from("alunos")
          .update({ amigo_ia_nome: limpo, amigo_ia_avatar: avatarTemp })
          .eq("id", aluno.id);
      }
      const saudacao = `Eba! Agora eu me chamo ${limpo}! Vou te ajudar nas suas metas e jogos, ${primeiroNome}!`;
      setRespostaAmigo(saudacao);
      if (vozAtiva) falarTextoPtBr(saudacao);
      setEditandoAmigo(false);
      onNotify?.(`Seu amigo agora se chama ${limpo}!`);
    } finally {
      setSalvandoAmigo(false);
    }
  }

  async function enviarMensagemAmigo(e: React.FormEvent) {
    e.preventDefault();
    if (!conversaAtiva || !msgConversa.trim()) return;
    const texto = msgConversa.trim();
    setMsgConversa("");
    await enviarParaAgenteSeguro(texto);
  }

  // Se os pais desligaram tanto o Ajudante IA quanto o Microfone, não exibe conversa nem voz
  if (!conversaAtiva && !vozAtiva) {
    return null;
  }

  return (
    <section className="rounded-2xl border-2 border-[#A99BE8]/65 bg-gradient-to-br from-[#F7F4FF] via-white to-[#EAF2FB] p-4 shadow-2xs space-y-3">
      {/* Cabeçalho do Amigo */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#A99BE8] bg-white text-2xl shadow-2xs">
            {avatarObj.emoji}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
              Seu Amigo no App
            </p>
            <h3 className="text-sm font-extrabold text-[#1F3F7A]">{amigoNome}</h3>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {vozAtiva && (
            <button
              type="button"
              onClick={() => falarTextoPtBr(respostaAmigo)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#EAF2FB] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
            >
              <Volume2 className="h-3.5 w-3.5" /> Ouvir
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setNomeTemp(amigoNome);
              setAvatarTemp(amigoAvatar);
              setEditandoAmigo((v) => !v);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#A99BE8]/60 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
          >
            {editandoAmigo ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3 w-3" />}
            {editandoAmigo ? "Fechar" : "Dar nome"}
          </button>
        </div>
      </div>

      {/* Personalizar Amigo */}
      {editandoAmigo && (
        <form
          onSubmit={salvarMeuAmigo}
          className="space-y-2.5 rounded-xl border border-[#A99BE8]/50 bg-white p-3 text-xs"
        >
          <p className="font-extrabold text-[#1F3F7A]">
            Crie o seu próprio amigo (escolha um rostinho e dê um nome):
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {AVATARES_ORIGINAIS.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => setAvatarTemp(av.id)}
                className={`flex cursor-pointer flex-col items-center rounded-xl border-2 py-2 transition ${
                  avatarTemp === av.id
                    ? "border-[#1F3F7A] bg-[#EAF2FB]"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <span className="text-xl">{av.emoji}</span>
                <span className="mt-0.5 text-[9px] font-bold text-slate-600">{av.label}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              required
              maxLength={24}
              value={nomeTemp}
              onChange={(e) => setNomeTemp(e.target.value)}
              placeholder="Nome inventado por você (ex.: Lumi, Pipoca, Tico)"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1F3F7A]"
            />
            <button
              type="submit"
              disabled={salvandoAmigo}
              className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-extrabold text-white"
            >
              Salvar
            </button>
          </div>
        </form>
      )}

      {/* Balão de fala do Amigo */}
      <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3 text-xs leading-relaxed text-[#1F3F7A]">
        {falaReconhecida && (
          <p className="mb-1 text-[10px] font-bold text-[#5A94D4]">
            Você perguntou: &ldquo;{falaReconhecida}&rdquo;
          </p>
        )}
        <p className="whitespace-pre-line font-semibold">
          {enviandoChat ? `${amigoNome} está pensando com carinho...` : respostaAmigo}
        </p>

        {perguntouAbrirJogo && (
          <button
            type="button"
            onClick={() => {
              setPerguntouAbrirJogo(false);
              onAbrirJogoDoDia?.(
                jogoDoDia || {
                  id: "jogo-dia-memoria",
                  titulo: "Jogo da Memória Visual",
                  motor_jogo: "memoria",
                }
              );
            }}
            className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
          >
            <Play className="h-4 w-4" />
            Sim, pode abrir o jogo agora!
          </button>
        )}
      </div>

      {/* BOTÃO GRANDE DE MICROFONE (SOMENTE SE VOZ ATIVA PELOS PAIS) */}
      {vozAtiva && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={iniciarMicrofone}
            className={`flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl py-4 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] ${
              ouvindo
                ? "animate-pulse bg-rose-600"
                : "bg-gradient-to-r from-[#1F3F7A] to-[#5A94D4] hover:opacity-95"
            }`}
          >
            {ouvindo ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6 text-[#E9A80B]" />}
            {ouvindo ? "Estou te ouvindo... pode falar!" : `Falar com ${amigoNome}`}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => responderComandoRapido("Qual é a minha meta hoje?")}
              className="cursor-pointer rounded-xl border border-[#5A94D4]/35 bg-white px-3 py-2 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
            >
              🎯 Qual é minha meta hoje?
            </button>
            <button
              type="button"
              onClick={() => responderComandoRapido("Qual é o jogo do dia?")}
              className="cursor-pointer rounded-xl border border-[#5A94D4]/35 bg-white px-3 py-2 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
            >
              🎮 Jogo do dia
            </button>
          </div>
        </div>
      )}

      {/* CONVERSA LIVRE (SOMENTE SE AUTORIZADA PELOS PAIS EM `ia_amigo_conversa_ativa`) */}
      {conversaAtiva && (
        <form onSubmit={enviarMensagemAmigo} className="flex gap-1.5 pt-1">
          <input
            value={msgConversa}
            onChange={(e) => setMsgConversa(e.target.value)}
            placeholder={`Converse com ${amigoNome}...`}
            className="flex-1 rounded-xl border border-[#A99BE8]/60 bg-white px-3 py-2 text-xs text-[#1F3F7A]"
          />
          <button
            type="submit"
            disabled={enviandoChat || !msgConversa.trim()}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#1F3F7A] px-3.5 text-white disabled:opacity-50"
          >
            <Send className="h-4 w-4 text-[#E9A80B]" />
          </button>
        </form>
      )}
    </section>
  );
}
