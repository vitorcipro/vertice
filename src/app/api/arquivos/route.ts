import { NextRequest, NextResponse } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export async function GET(request: NextRequest) {
  const storagePath = request.nextUrl.searchParams.get("path");
  if (!storagePath || storagePath.includes("..")) {
    return NextResponse.json({ error: "Caminho de arquivo inválido." }, { status: 400 });
  }

  const supabase = await createVerticeServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Acesso restrito a usuários autenticados." }, { status: 401 });
  }

  const { data, error } = await supabase.storage
    .from("vertice-documentos")
    .createSignedUrl(storagePath, 120);

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message || "Arquivo não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.redirect(data.signedUrl);
}
