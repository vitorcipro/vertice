"use client";

export interface FalarOpcoes {
  style?: "historia" | "caa" | "padrao";
  voice?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

const audioCache = new Map<string, string>();
let currentAudio: HTMLAudioElement | null = null;
let currentSeq = 0;

function limparParaFala(texto: string): string {
  return (texto || "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/[*#_`>~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\bex\.\s*:/gi, "por exemplo: ")
    .replace(/\bex\s*:/gi, "por exemplo: ")
    .replace(/\bex\.\s+/gi, "por exemplo, ")
    .replace(/\bEX\b/g, "exemplo")
    .replace(/\bobs\.\s*:/gi, "observação: ")
    .replace(/\bp\/\s*/gi, "para ")
    .replace(/\n+/g, ". ")
    .replace(/\s+/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
}

export function pararFala(): void {
  currentSeq++;
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

function escolherMelhorVozNavegador(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const ptVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("pt"));
  if (ptVoices.length === 0) return null;

  const prioridades = [
    /google\s+portugu[êe]s\s+do\s+brasil/i,
    /francisca.*natural/i,
    /thalita.*natural/i,
    /natural/i,
    /online/i,
    /luciana/i,
    /google/i,
    /pt-br/i,
  ];

  for (const rx of prioridades) {
    const found = ptVoices.find((v) => rx.test(v.name) || rx.test(v.lang));
    if (found) return found;
  }
  return ptVoices[0];
}

function falarFallbackNavegador(clean: string, opts?: FalarOpcoes) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts?.onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "pt-BR";
    utter.rate = 0.88;
    utter.pitch = 1.0;

    const best = escolherMelhorVozNavegador();
    if (best) utter.voice = best;

    utter.onstart = () => opts?.onStart?.();
    utter.onend = () => opts?.onEnd?.();
    utter.onerror = () => {
      opts?.onError?.();
      opts?.onEnd?.();
    };
    window.speechSynthesis.speak(utter);
  } catch {
    opts?.onEnd?.();
  }
}

export async function falarTextoPtBr(
  texto: string,
  rateOrOptions?: number | FalarOpcoes
): Promise<void> {
  if (typeof window === "undefined") return;
  const opts: FalarOpcoes | undefined =
    typeof rateOrOptions === "object" ? rateOrOptions : undefined;

  const clean = limparParaFala(texto);
  if (!clean) {
    opts?.onEnd?.();
    return;
  }

  pararFala();
  const mySeq = currentSeq;

  const style = opts?.style || (clean.length <= 60 ? "caa" : "historia");
  const voice = opts?.voice || "Aoede";
  const cacheKey = `${voice}|${style}|${clean}`;

  try {
    let blobUrl = audioCache.get(cacheKey);

    if (!blobUrl) {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, style, voice }),
      });

      if (mySeq !== currentSeq) return;

      const ctype = (res.headers.get("content-type") || "").toLowerCase();
      if (!res.ok || !ctype.includes("audio")) {
        falarFallbackNavegador(clean, opts);
        return;
      }

      const blob = await res.blob();
      if (mySeq !== currentSeq) return;

      blobUrl = URL.createObjectURL(blob);
      audioCache.set(cacheKey, blobUrl);
    }

    if (mySeq !== currentSeq) return;

    const audio = new Audio(blobUrl);
    audio.playbackRate = 0.94;
    currentAudio = audio;
    audio.onplay = () => opts?.onStart?.();
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      opts?.onEnd?.();
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      falarFallbackNavegador(clean, opts);
    };

    await audio.play();
  } catch {
    if (mySeq === currentSeq) {
      falarFallbackNavegador(clean, opts);
    }
  }
}
