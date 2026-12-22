import { NextResponse } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextRaw = searchParams.get("next") || "/ola";
  const nextPath = nextRaw.startsWith("/") ? nextRaw : "/ola";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?erro=oauth_sem_codigo`);
  }

  try {
    const supabase = await createVerticeServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data?.user) {
      return NextResponse.redirect(`${origin}/login?erro=oauth_falhou`);
    }

    const user = data.user;

    // Garante que novos cadastros via Google tenham perfil criado em perfis_usuarios
    try {
      const { data: existPerfil } = await supabase
        .from("perfis_usuarios")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (!existPerfil) {
        const nomeGoogle =
          String(
            user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              user.email?.split("@")[0] ||
              "Usuário Vértice"
          ).trim();

        await supabase.from("perfis_usuarios").upsert(
          {
            id: user.id,
            email: user.email || null,
            nome_completo: nomeGoogle,
            tipo: "pai",
          },
          { onConflict: "id" }
        );
      }
    } catch {
      // Caso o perfil já seja criado por trigger no banco, segue normalmente
    }

    return NextResponse.redirect(`${origin}${nextPath}`);
  } catch {
    return NextResponse.redirect(`${origin}/login?erro=oauth_erro`);
  }
}
