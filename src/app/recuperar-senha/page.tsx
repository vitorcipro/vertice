import type { Metadata } from "next";
import { RecuperarSenhaForm } from "@/components/auth/recuperar-senha-form";
import { Screen } from "@/components/screen";

export const metadata: Metadata = {
  title: "Recuperar senha",
};

export default function PaginaRecuperarSenha() {
  return (
    <Screen
      title="Recuperar senha"
      description="Enviaremos um link para você escolher uma nova senha."
    >
      <RecuperarSenhaForm />
    </Screen>
  );
}
