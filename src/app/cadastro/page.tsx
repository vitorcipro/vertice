import type { Metadata } from "next";
import { CadastroForm } from "@/components/auth/cadastro-form";
import { Screen } from "@/components/screen";
import { VerticeLogo } from "@/components/vertice-logo";

export const metadata: Metadata = {
  title: "Cadastro",
};

export default function PaginaCadastro() {
  return (
    <Screen
      title="Criar conta"
      description="Comece o plano da sua família. Os dados do menor só são tratados com o seu consentimento."
    ><div className="mb-4 flex justify-center">
    <VerticeLogo variant="plain" size="md" withSlogan />
  </div>
      <CadastroForm />
    </Screen>
  );
}
