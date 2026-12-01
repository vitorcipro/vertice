import Link from "next/link";

export function Screen({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col bg-background px-5 py-8 text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <Link
          href="/"
          className="mb-8 inline-flex w-fit rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Voltar
        </Link>
        <header className="mb-8">
          <p className="text-xs font-semibold tracking-[0.22em] text-primary">
            VÉRTICE
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="mt-2 text-base leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </header>
        {children}
      </div>
    </main>
  );
}
