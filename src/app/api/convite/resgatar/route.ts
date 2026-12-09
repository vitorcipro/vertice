import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

function extrairIpHash(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const realIp = request.headers.get("x-real-ip") || "";
  const ip = (fwd.split(",")[0] || realIp || "unknown").trim();
  const salt =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "vertice-salt";
  return crypto.createHash("sha256").update(`${ip}:${salt}`).digest("hex").slice(0, 48);
}

export async function POST(request: Request) {
  try {
    const supabase = await createVerticeServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, erro: "Sessão expirada. Faça login antes de ativar o código." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const codigo = String(body?.codigo || "").trim().toUpperCase();
    const papelRaw = String(body?.papelDesejado || "").trim().toLowerCase();
    const papelDesejado = ["profissional_responsavel", "profissional_apoio", "professor"].includes(
      papelRaw
    )
      ? papelRaw
      : null;

    if (!codigo) {
      return NextResponse.json(
        { ok: false, erro: "Digite o código de convite recebido." },
        { status: 400 }
      );
    }

    const ipHash = extrairIpHash(request);

    const { data, error } = await supabase.rpc("resgatar_convite_com_rate_limit", {
      p_codigo: codigo,
      p_ip_hash: ipHash,
      p_papel_desejado: papelDesejado,
    });

    if (error) {
      console.error("Erro RPC resgatar_convite_com_rate_limit:", error);
      return NextResponse.json(
        { ok: false, erro: "Não foi possível validar o código agora. Tente novamente." },
        { status: 500 }
      );
    }

    if (data?.bloqueado) {
      return NextResponse.json(
        {
          ok: false,
          bloqueado: true,
          minutos_restantes: data.minutos_restantes ?? 15,
          erro:
            data.erro ||
            "Muitas tentativas incorretas. Por segurança, o resgate foi bloqueado por 15 minutos.",
        },
        { status: 429 }
      );
    }

    if (!data?.ok) {
      return NextResponse.json(
        {
          ok: false,
          bloqueado: false,
          tentativas: data?.tentativas,
          erro: data?.erro || "Código inválido ou já utilizado.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      aluno_id: data.aluno_id,
      aluno_nome: data.aluno_nome,
      papel_vinculo: data.papel_vinculo || data.papel,
    });
  } catch (err) {
    console.error("Erro em /api/convite/resgatar:", err);
    return NextResponse.json(
      { ok: false, erro: "Erro inesperado ao validar o código." },
      { status: 500 }
    );
  }
}
