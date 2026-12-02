"use client";

import { Clock, RotateCcw } from "lucide-react";
import { formatarErroIa } from "@/lib/ai-error-helper";

interface IaBusyAlertProps {
  rawError: string | null | undefined;
  onRetry?: () => void;
  retrying?: boolean;
  compact?: boolean;
}

export function IaBusyAlert({
  rawError,
  onRetry,
  retrying = false,
  compact = false,
}: IaBusyAlertProps) {
  if (!rawError) return null;
  const { titulo, mensagem } = formatarErroIa(rawError);

  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/90 bg-amber-50/90 text-[#6E5100] shadow-2xs ${
        compact ? "px-3.5 py-2.5 text-xs" : "px-4 py-3.5 text-xs sm:text-sm"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-200/75 text-[#916B00]">
          <Clock className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-[#6E5100]">{titulo}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#7D5E0A]">{mensagem}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          disabled={retrying}
          onClick={onRetry}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
          {retrying ? "Tentando..." : "Tentar novamente"}
        </button>
      )}
    </div>
  );
}
