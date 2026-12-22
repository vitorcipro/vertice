import { connection } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import { AssinarContratoClient } from "@/components/escola/assinar-contrato-client";

export default async function ContratoMatriculaPublicPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const supabase = await createVerticeServerClient();

  const { data } = await supabase.rpc("vertice_obter_contrato_matricula", {
    p_token: token,
  });

  const contrato = Array.isArray(data) ? data[0] || null : data || null;

  return (
    <main className="min-h-screen bg-[#F5F7FA] px-4 py-10">
      <AssinarContratoClient token={token} contratoInicial={contrato} />
    </main>
  );
}
