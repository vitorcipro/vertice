import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/convite",
  "/anamnese",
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

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const user = session?.user;

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (
    pathname.startsWith("/profissional") ||
    pathname.startsWith("/aluno") ||
    pathname.startsWith("/escola") ||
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
    const isResp = isMaster || tipo === "profissional" || tipo === "terapeuta";
    const isApoio = tipo === "profissional_apoio";

    if (pathname.startsWith("/profissional") && !isResp && !isApoio) {
      const mobileUrl = request.nextUrl.clone();
      mobileUrl.pathname = "/mobile";
      mobileUrl.search = "";
      return NextResponse.redirect(mobileUrl);
    }

    if (isApoio && pathname.startsWith("/profissional")) {
      const permitidoApoio =
        pathname === "/profissional/apoio" ||
        /^\/profissional\/criancas\/[^/]+\/(apoio|pei)$/.test(pathname);

      if (!permitidoApoio) {
        const apoioUrl = request.nextUrl.clone();
        apoioUrl.pathname = "/profissional/apoio";
        apoioUrl.search = "";
        return NextResponse.redirect(apoioUrl);
      }
    }

    if (
      !isMaster &&
      (pathname.startsWith("/aluno") ||
        pathname.startsWith("/escola") ||
        pathname.startsWith("/familia"))
    ) {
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
