import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { Screen } from "@/components/screen";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function PaginaLogin() {
  return (
    <Screen
      title="Entrar"
      description="Acesse o plano que conecta família, escola e especialistas."
    >
      <LoginForm />
    </Screen>
  );
}
