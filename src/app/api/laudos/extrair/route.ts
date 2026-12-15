import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createVerticeServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY não configurada no ambiente." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const alunoNome = String(formData.get("alunoNome") || "a criança");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Envie um arquivo PDF ou imagem do laudo." },
        { status: 400 }
      );
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "O arquivo excede o limite de 15 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");

    const ai = new GoogleGenAI({ apiKey });
    const prompt =
      `Você é um assistente clínico-pedagógico da plataforma Vértice analisando um documento/laudo médico ou avaliação de ${alunoNome}.\n` +
      `Leia o arquivo anexado com atenção e retorne APENAS um objeto JSON válido (sem markdown, sem crases) com exatamente estas chaves:\n` +
      `{\n` +
      `  "titulo": "título curto do documento (ex.: Laudo Neuropediátrico, Avaliação Neuropsicológica)",\n` +
      `  "cid_codigo": "código(s) CID-10 ou CID-11 se aparecerem no documento, ou string vazia",\n` +
      `  "diagnostico_resumo": "hipótese diagnóstica ou conclusão principal em 1 frase curta",\n` +
      `  "medico_emissor": "nome do médico ou especialista emissor, ou string vazia",\n` +
      `  "crm_emissor": "CRM/CRP/CRFa se constar no documento, ou string vazia",\n` +
      `  "data_emissao": "YYYY-MM-DD se constar no documento, ou string vazia",\n` +
      `  "resumo_ia": "síntese clínica objetiva em 3 a 4 linhas para a equipe multidisciplinar",\n` +
      `  "recomendacoes_pedagogicas": "adaptações escolares, DUA e cuidados práticos citados ou sugeridos pelo documento (sem expor CID)"\n` +
      `}\n` +
      `Regra: nunca invente dados que não estejam no documento. Se algum campo não aparecer, devolva string vazia "".`;

    const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];
    let rawText = "";
    let lastError: unknown = null;

    for (const model of models) {
      try {
        const resp = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: base64 } },
              ],
            },
          ],
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        });
        rawText = resp.text || "";
        if (rawText) {
          try {
            const um = (resp as any)?.usageMetadata;
            const tIn = Number(um?.promptTokenCount || 1500);
            const tOut = Number(um?.candidatesTokenCount || 400);
            const costUsd = (tIn / 1_000_000) * 0.3 + (tOut / 1_000_000) * 2.5;
            await supabase.from("telemetria_uso_ia").insert({
              usuario_id: user.id,
              origem: "laudo_extrair",
              modelo: model,
              tokens_input: tIn,
              tokens_output: tOut,
              custo_estimado_usd: costUsd,
            });
          } catch {
            // telemetria opcional
          }
          break;
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (!rawText) {
      throw lastError || new Error("Não foi possível ler o documento com a IA.");
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: Record<string, string> = {};
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = { resumo_ia: cleaned.slice(0, 800) };
    }

    return NextResponse.json({
      titulo: parsed.titulo || "",
      cid_codigo: parsed.cid_codigo || "",
      diagnostico_resumo: parsed.diagnostico_resumo || "",
      medico_emissor: parsed.medico_emissor || "",
      crm_emissor: parsed.crm_emissor || "",
      data_emissao: /^\d{4}-\d{2}-\d{2}$/.test(parsed.data_emissao || "")
        ? parsed.data_emissao
        : "",
      resumo_ia: parsed.resumo_ia || "",
      recomendacoes_pedagogicas: parsed.recomendacoes_pedagogicas || "",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erro ao processar laudo com IA.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
