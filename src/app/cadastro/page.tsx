import type { Metadata } from "next";
import { VerticeLogo } from "@/components/vertice-logo";
import { CadastroPorPerfil } from "@/components/auth/cadastro-por-perfil";

export const metadata: Metadata = {
  title: "Criar conta • Vértice",
};

export default async function PaginaCadastro({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#EAF2FB] px-4 py-8 text-[#1F3F7A]">
      <div className="w-full max-w-md rounded-3xl border border-[#5A94D4]/25 bg-white p-6 shadow-md">
        <div className="mb-4 flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="sm" withSlogan className="mb-2" />
          <h1 className="text-lg font-extrabold text-[#1F3F7A]">Criar sua conta no Vértice</h1>
        </div>
        <CadastroPorPerfil codigoInicial={params?.codigo || ""} />
      </div>
    </main>
  );
}
