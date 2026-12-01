import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PaginaInicial() {
  return (
    <main className="flex min-h-dvh flex-col bg-background px-5 py-12 text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          className="mb-6 size-11 text-primary"
        >
          <path
            d="M16 4.5 27.5 26.5h-23Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M16 14.5v12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>

        <h1 className="text-[2rem] leading-none font-semibold tracking-[0.16em] text-foreground">
          VÉRTICE
        </h1>
        <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted-foreground">
          Plano individualizado conectando família, escola e especialistas
        </p>

        <div className="mt-10 flex flex-col gap-3">
          <Button asChild size="lg" className="h-12 w-full text-base">
            <Link href="/cadastro">Começar agora</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-12 w-full bg-card text-base"
          >
            <Link href="/login">Entrar</Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="h-12 w-full text-base text-primary"
          >
            <Link href="/convite">Fui convidado</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
