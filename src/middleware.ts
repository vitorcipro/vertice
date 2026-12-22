import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/redefinir-senha",
  "/convite",
  "/contrato-matricula",
  "/anamnese",
];

const SCHOOL_ROLES = [
  "diretor_escola",
  "coordenador_escola",
  "professor_aee",
  "professor",
  "apoio_escolar",
];

const CLINICAL_ROLES = [
  "profissional",
  "profissional_apoio",
  "terapeuta",
];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return true;
  }
  return false;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) {
    return response;
  }

  // Evita sobrecarga de auth/DB em prefetches automáticos de router do Next.js
  if (
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch"
  ) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Usa getUser() (recomendação oficial @supabase/ssr) para evitar sessão stale e warnings
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAdminMeta = user.user_metadata?.admin_saas === true;

  if (pathname.startsWith("/admin")) {
    if (isAdminMeta) return response;
    const { data: admRpc } = await supabase.rpc("vertice_meu_perfil_admin");
    if (!admRpc) {
      const olaUrl = request.nextUrl.clone();
      olaUrl.pathname = "/ola";
      olaUrl.search = "";
      return NextResponse.redirect(olaUrl);
    }
    return response;
  }

  if (
    isAdminMeta &&
    (pathname.startsWith("/profissional") ||
      pathname.startsWith("/mobile") ||
      pathname.startsWith("/aluno") ||
      pathname.startsWith("/escola") ||
      pathname.startsWith("/familia"))
  ) {
    const adminUrl = request.nextUrl.clone();
    adminUrl.pathname = "/admin";
    adminUrl.search = "";
    return NextResponse.redirect(adminUrl);
  }

  if (
    pathname.startsWith("/profissional") ||
    pathname.startsWith("/escola") ||
    pathname.startsWith("/aluno") ||
    pathname.startsWith("/familia")
  ) {
    let tipo = (user.user_metadata?.tipo as string | undefined) || "";
    if (!tipo) {
      const { data: perfil } = await supabase
        .from("perfis_usuarios")
        .select("tipo")
        .eq("id", user.id)
        .maybeSingle();
      tipo = perfil?.tipo || "pai";
    }

    const isMaster = tipo === "master" || tipo === "adm";
    const isSchool = isMaster || SCHOOL_ROLES.includes(tipo);
    const isClinical = isMaster || CLINICAL_ROLES.includes(tipo);

    if (pathname.startsWith("/escola") && !isSchool) {
      const dest = request.nextUrl.clone();
      dest.pathname = isClinical ? "/profissional/dashboard" : "/mobile";
      dest.search = "";
      return NextResponse.redirect(dest);
    }

    if (pathname.startsWith("/profissional") && !isClinical) {
      const dest = request.nextUrl.clone();
      dest.pathname = isSchool ? "/escola/dashboard" : "/mobile";
      dest.search = "";
      return NextResponse.redirect(dest);
    }

    if (!isMaster && (pathname.startsWith("/aluno") || pathname.startsWith("/familia"))) {
      const mobileUrl = request.nextUrl.clone();
      mobileUrl.pathname = "/mobile";
      mobileUrl.search = "";
      return NextResponse.redirect(mobileUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
