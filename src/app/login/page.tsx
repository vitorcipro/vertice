import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { Screen } from "@/components/screen";
import { VerticeLogo } from "@/components/vertice-logo";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function PaginaLogin() {
  return (
    <Screen
      title="Entrar"
      description="Acesse o plano que conecta família, escola e especialistas."
    >
      <div className="mb-4 flex justify-center">
      <VerticeLogo variant="plain" size="lg" withSlogan className="mb-4" />
      </div>
      <LoginForm />
    </Screen>
  );
}