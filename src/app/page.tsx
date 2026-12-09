import Link from "next/link";
import { Button } from "@/components/ui/button";
import { VerticeLogo } from "@/components/vertice-logo";

export default function PaginaInicial() {
  return (
    <main className="flex min-h-dvh flex-col bg-[#EAF2FB] px-5 py-12 text-[#1F3F7A]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
      <VerticeLogo variant="plain" size="lg" withSlogan className="mb-3" />
        <h1 className="sr-only">Vértice</h1>

        <p className="mt-2 max-w-sm text-base leading-relaxed font-medium text-[#1F3F7A]/85">
          Plano individualizado conectando família, escola e especialistas
        </p>

        <div className="mt-10 flex w-full flex-col gap-3">
          <Button
            asChild
            size="lg"
            className="h-12 w-full rounded-xl bg-[#1F3F7A] text-base font-bold text-white hover:bg-[#1F3F7A]/90"
          >
            <Link href="/cadastro">Começar agora</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-12 w-full rounded-xl border-[#5A94D4]/40 bg-white text-base font-bold text-[#1F3F7A] hover:bg-white/80"
          >
            <Link href="/login">Entrar</Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="h-12 w-full rounded-xl text-base font-bold text-[#1F3F7A] hover:bg-[#5A94D4]/15"
          >
            <Link href="/convite">Fui convidado</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}