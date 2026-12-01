import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Screen } from "@/components/screen";

export const metadata: Metadata = {
  title: "Convite",
};

export default function PaginaConvite() {
  return (
    <Screen
      title="Fui convidado"
      description="O acesso por convite ainda está em preparação."
    >
      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="text-base leading-relaxed text-muted-foreground">
            Em breve você poderá entrar com o código enviado pela escola ou
            pelo especialista.
          </p>
          <Button asChild variant="outline" size="lg" className="h-12 bg-card text-base">
            <Link href="/">Voltar ao início</Link>
          </Button>
        </CardContent>
      </Card>
    </Screen>
  );
}
