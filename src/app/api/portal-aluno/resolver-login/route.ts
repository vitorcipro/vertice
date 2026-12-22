import { NextResponse } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

// Controle leve em memória contra força bruta por identificador (complementa rate-limit do Supabase Auth)
const TENTATIVAS_MEM = new Map<string, { count: number; resetAt: number }>();
const MAX_TENTATIVAS = 6;
const JANELA_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const identificador = String(body?.identificador || "").trim();
    const registrarFalha = Boolean(body?.registrarFalha);
    const limparFalhas = Boolean(body?.limparFalhas);

    if (!identificador) {
      return NextResponse.json(
        { ok: false, erro: "Informe seu RA, CPF ou e-mail." },
        { status: 400 }
      );
    }

    const chave = identificador.toLowerCase();
    const agora = Date.now();
    const cur = TENTATIVAS_MEM.get(chave);

    if (limparFalhas) {
      TENTATIVAS_MEM.delete(chave);
      return NextResponse.json({ ok: true });
    }

    if (registrarFalha) {
      const novoCount = cur && cur.resetAt > agora ? cur.count + 1 : 1;
      TENTATIVAS_MEM.set(chave, {
        count: novoCount,
        resetAt: cur && cur.resetAt > agora ? cur.resetAt : agora + JANELA_MS,
      });
      const restantes = Math.max(0, MAX_TENTATIVAS - novoCount);
      return NextResponse.json({
        ok: false,
        bloqueado: novoCount >= MAX_TENTATIVAS,
        restantes,
        erro:
          novoCount >= MAX_TENTATIVAS
            ? "Muitas tentativas incorretas. Aguarde 15 minutos antes de tentar novamente."
            : `Senha incorreta. Restam ${restantes} tentativa(s).`,
      });
    }

    if (cur && cur.resetAt > agora && cur.count >= MAX_TENTATIVAS) {
      const minRest = Math.max(1, Math.ceil((cur.resetAt - agora) / 60000));
      return NextResponse.json(
        {
          ok: false,
          bloqueado: true,
          erro: `Acesso temporariamente bloqueado por segurança. Aguarde ${minRest} minuto(s).`,
        },
        { status: 429 }
      );
    }

    const supabase = await createVerticeServerClient();
    const { data, error } = await supabase.rpc("vertice_resolver_login_portal", {
      p_identificador: identificador,
    });

    if (error || !data?.ok || !data?.email) {
      return NextResponse.json(
        {
          ok: false,
          erro:
            data?.erro ||
            "RA ou CPF não encontrado. Confira os dados ou informe seu e-mail cadastrado.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      email: data.email,
      modo: data.modo || "email",
    });
  } catch {
    return NextResponse.json(
      { ok: false, erro: "Não foi possível validar o acesso agora. Tente novamente." },
      { status: 500 }
    );
  }
}
