"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ProfissionalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erro na rota do Painel Web:", error);
  }, [error]);

  return (
    <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
      <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-[#D04545]" />
      <h2 className="text-base font-bold text-[#1F3F7A]">
        Não foi possível carregar esta tela
      </h2>
      <p className="mt-1 text-xs text-[#575755]">
        {error?.message || "Houve uma oscilação na conexão com o servidor."}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Tentar novamente
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="cursor-pointer rounded-xl border border-[#D1D3CB] bg-white px-4 py-2 text-xs font-semibold text-[#363636] hover:bg-[#F3F3F3]"
        >
          Recarregar página
        </button>
      </div>
    </div>
  );
}
