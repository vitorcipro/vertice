import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";
export const maxDuration = 30;

interface CacheEntry {
  bytes: Uint8Array;
  contentType: string;
  ts: number;
}

const TTS_CACHE = new Map<string, CacheEntry>();
const MAX_CACHE_ITEMS = 80;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function limparTextoParaFala(raw: string): string {
  return (raw || "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/[*#_`>~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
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

function criarCabecalhoWav(
  pcmLength: number,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Uint8Array {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, pcmLength, true);

  return new Uint8Array(header);
}

function extrairSampleRate(mimeType: string): number {
  const m = mimeType.match(/rate=(\d+)/i);
  if (m && m[1]) {
    const parsed = Number(m[1]);
    if (parsed >= 8000 && parsed <= 48000) return parsed;
  }
  return 24000;
}

function salvarNoCache(key: string, bytes: Uint8Array, contentType: string) {
  if (TTS_CACHE.size >= MAX_CACHE_ITEMS) {
    const oldestKey = TTS_CACHE.keys().next().value;
    if (oldestKey) TTS_CACHE.delete(oldestKey);
  }
  TTS_CACHE.set(key, { bytes, contentType, ts: Date.now() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawText = String(body?.text || "").slice(0, 1600);
    const style = String(body?.style || "padrao");
    const cleanText = limparTextoParaFala(rawText);

    if (!cleanText) {
      return NextResponse.json({ fallback: "browser", reason: "empty" }, { status: 200 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ fallback: "browser", reason: "no_key" }, { status: 200 });
    }

    const voiceName = String(body?.voice || "Aoede");
    const cacheKey = `${voiceName}|${style}|${cleanText}`;
    const cached = TTS_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return new Response(new Uint8Array(cached.bytes), {
        status: 200,
        headers: {
          "Content-Type": cached.contentType,
          "Cache-Control": "private, max-age=3600",
          "X-TTS-Source": "cache",
        },
      });
    }

    const prompt =
      style === "caa"
        ? `Fale em português brasileiro de forma bem pausada, calma, gentil e clara, sem pressa: ${cleanText}`
        : `Leia o texto a seguir em português brasileiro com ritmo mais lento, voz calorosa, acolhedora e pausas naturais entre frases, como uma educadora gentil falando com uma criança: ${cleanText}`;

    const ai = new GoogleGenAI({ apiKey });
    const modelName = "gemini-2.5-flash-preview-tts";

    let audioBase64 = "";
    let audioMime = "audio/L16;codec=pcm;rate=24000";

    try {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 7000);
      try {
        const res = await ai.models.generateContent({
          model: modelName,
          contents: [{ parts: [{ text: prompt }] }],
          config: {
            abortSignal: ac.signal,
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        });

        const parts = res.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (p.inlineData?.data) {
            audioBase64 = p.inlineData.data;
            audioMime = p.inlineData.mimeType || audioMime;
            break;
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return NextResponse.json({ fallback: "browser", text: cleanText }, { status: 200 });
    }

    if (!audioBase64) {
      return NextResponse.json({ fallback: "browser", text: cleanText }, { status: 200 });
    }

    const rawBytes = Buffer.from(audioBase64, "base64");
    const mimeLower = audioMime.toLowerCase();

    if (mimeLower.includes("pcm") || mimeLower.includes("l16") || !mimeLower.includes("audio/")) {
      const sampleRate = extrairSampleRate(audioMime);
      const header = criarCabecalhoWav(rawBytes.length, sampleRate, 1, 16);
      const wavBuffer = new Uint8Array(header.length + rawBytes.length);
      wavBuffer.set(header, 0);
      wavBuffer.set(rawBytes, header.length);

      salvarNoCache(cacheKey, wavBuffer, "audio/wav");

      return new Response(wavBuffer, {
        status: 200,
        headers: {
          "Content-Type": "audio/wav",
          "Cache-Control": "private, max-age=3600",
          "X-TTS-Source": "gemini",
        },
      });
    }

    const finalBytes = new Uint8Array(rawBytes);
    salvarNoCache(cacheKey, finalBytes, audioMime);

    return new Response(finalBytes, {
      status: 200,
      headers: {
        "Content-Type": audioMime,
        "Cache-Control": "private, max-age=3600",
        "X-TTS-Source": "gemini",
      },
    });
  } catch {
    return NextResponse.json({ fallback: "browser" }, { status: 200 });
  }
}
