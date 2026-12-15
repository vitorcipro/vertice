import { Suspense } from "react";
import { RedefinirSenhaForm } from "@/components/auth/redefinir-senha-form";

export default function RedefinirSenhaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#EAF2FB] text-sm font-bold text-[#1F3F7A]">
          Carregando...
        </div>
      }
    >
      <RedefinirSenhaForm />
    </Suspense>
  );
}
