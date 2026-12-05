"use client";

import { useState, useRef } from "react";
import { Camera, Mic, Square, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

interface AnexoMidiaProps {
  alunoId: string;
  fotoUrl: string | null;
  audioUrl: string | null;
  onChangeFoto: (url: string | null) => void;
  onChangeAudio: (url: string | null) => void;
}

export function AnexoMidiaRelato({
  alunoId,
  fotoUrl,
  audioUrl,
  onChangeFoto,
  onChangeAudio,
}: AnexoMidiaProps) {
  const fotoRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [enviandoAudio, setEnviandoAudio] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [erroMidia, setErroMidia] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function handleFotoSelecionada(file: File | undefined) {
    if (!file || !alunoId) return;
    setErroMidia(null);
    setEnviandoFoto(true);
    try {
      const { secureUrl, error } = await uploadVerticeDocumento("relatos", alunoId, file);
      if (error || !secureUrl) {
        setErroMidia(error || "Não foi possível enviar a foto.");
      } else {
        onChangeFoto(secureUrl);
      }
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function iniciarGravacao() {
    setErroMidia(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErroMidia("Microfone não suportado neste navegador.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setGravando(false);
        setSegundos(0);

        const blob = new Blob(chunksRef.current, { type: mimeType || "audio/webm" });
        if (blob.size < 400) return;

        const ext = (mimeType || "audio/webm").includes("mp4") ? "m4a" : "webm";
        const audioFile = new File([blob], `relato_audio_${Date.now()}.${ext}`, {
          type: blob.type,
        });

        setEnviandoAudio(true);
        try {
          const { secureUrl, error } = await uploadVerticeDocumento("audios", alunoId, audioFile);
          if (error || !secureUrl) {
            setErroMidia(error || "Não foi possível salvar o áudio.");
          } else {
            onChangeAudio(secureUrl);
          }
        } finally {
          setEnviandoAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setGravando(true);
      setSegundos(0);
      timerRef.current = setInterval(() => {
        setSegundos((s) => s + 1);
      }, 1000);
    } catch {
      setErroMidia("Permissão de microfone negada ou indisponível.");
    }
  }

  function pararGravacao() {
    try {
      mediaRecorderRef.current?.stop();
    } catch {}
  }

  return (
    <div className="space-y-2 rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/45 p-2.5 text-[11px]">
      <input
        ref={fotoRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFotoSelecionada(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={enviandoFoto || gravando}
          onClick={() => fotoRef.current?.click()}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/35 bg-white px-2.5 py-2 font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB] disabled:opacity-50"
        >
          {enviandoFoto ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5A94D4]" />
          ) : (
            <Camera className="h-3.5 w-3.5 text-[#5A94D4]" />
          )}
          {enviandoFoto ? "Enviando foto..." : fotoUrl ? "Trocar foto" : "Anexar foto"}
        </button>

        {!gravando ? (
          <button
            type="button"
            disabled={enviandoAudio}
            onClick={iniciarGravacao}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/35 bg-white px-2.5 py-2 font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB] disabled:opacity-50"
          >
            {enviandoAudio ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5A94D4]" />
            ) : (
              <Mic className="h-3.5 w-3.5 text-[#5A94D4]" />
            )}
            {enviandoAudio ? "Salvando áudio..." : audioUrl ? "Regravar áudio" : "Gravar áudio"}
          </button>
        ) : (
          <button
            type="button"
            onClick={pararGravacao}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-2.5 py-2 font-extrabold text-white animate-pulse"
          >
            <Square className="h-3 w-3 fill-current" />
            Parar ({segundos}s)
          </button>
        )}
      </div>

      {erroMidia && (
        <p className="rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700">
          {erroMidia}
        </p>
      )}

      {fotoUrl && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 border border-[#5A94D4]/20">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={fotoUrl}
              alt="Foto anexada"
              className="h-9 w-9 rounded-lg object-cover border border-[#5A94D4]/25"
            />
            <span className="inline-flex items-center gap-1 truncate text-[10px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              Foto pronta (LGPD)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangeFoto(null)}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            title="Remover foto"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {audioUrl && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-2 border border-[#5A94D4]/20">
          <audio controls src={audioUrl} className="h-8 flex-1" />
          <button
            type="button"
            onClick={() => onChangeAudio(null)}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            title="Remover áudio"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
