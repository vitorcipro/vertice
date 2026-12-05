import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

function limparTextoParaFala(raw: string): string {
  return (raw || "")
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/[*#_`>~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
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

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY ausente." }, { status: 500 });
    }

    const body = await request.json().catch(() => ({}));
    const rawText = String(body?.text || "").slice(0, 1600);
    const style = String(body?.style || "padrao");
    const cleanText = limparTextoParaFala(rawText);

    if (!cleanText) {
      return NextResponse.json({ error: "Texto vazio." }, { status: 400 });
    }

    const voiceName = String(body?.voice || "Aoede");
    const prompt =
      style === "caa"
        ? `Fale em português brasileiro de forma muito clara, calma, gentil e natural, sem pressa: ${cleanText}`
        : `Leia o texto a seguir em português brasileiro com uma voz calorosa, acolhedora, calma e expressiva, como uma educadora gentil contando algo para uma criança, respeitando pausas naturais: ${cleanText}`;

    const ai = new GoogleGenAI({ apiKey });
    const modelsToTry = ["gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"];

    let audioBase64 = "";
    let audioMime = "audio/L16;codec=pcm;rate=24000";
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        const res = await ai.models.generateContent({
          model: modelName,
          contents: [{ parts: [{ text: prompt }] }],
          config: {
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
        if (audioBase64) break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!audioBase64) {
      console.error("Falha Gemini TTS:", lastErr);
      return NextResponse.json(
        { error: "Voz neural temporariamente indisponível." },
        { status: 503 }
      );
    }

    const rawBytes = Buffer.from(audioBase64, "base64");
    const mimeLower = audioMime.toLowerCase();

    if (mimeLower.includes("pcm") || mimeLower.includes("l16") || !mimeLower.includes("audio/")) {
      const sampleRate = extrairSampleRate(audioMime);
      const header = criarCabecalhoWav(rawBytes.length, sampleRate, 1, 16);
      const wavBuffer = new Uint8Array(header.length + rawBytes.length);
      wavBuffer.set(header, 0);
      wavBuffer.set(rawBytes, header.length);

      return new Response(wavBuffer, {
        status: 200,
        headers: {
          "Content-Type": "audio/wav",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }

    return new Response(rawBytes, {
      status: 200,
      headers: {
        "Content-Type": audioMime,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    console.error("Erro em /api/tts:", err);
    return NextResponse.json({ error: "Erro ao gerar áudio." }, { status: 500 });
  }
}
