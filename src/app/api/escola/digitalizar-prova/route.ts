import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";

export const runtime = "nodejs";
export const maxDuration = 45;

function norm(s: string): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function casarAlunoPorNome(
  nomeLido: string,
  alunos: Array<{ id: string; nome: string; ra_matricula?: string | null }>
): string | null {
  const alvo = norm(nomeLido);
  if (!alvo) return null;

  // 1. Match exato por RA ou nome completo
  for (const al of alunos) {
    if (al.ra_matricula && alvo.includes(norm(al.ra_matricula))) return al.id;
    if (norm(al.nome) === alvo) return al.id;
  }

  // 2. Match por sobreposição de tokens (primeiro + sobrenome)
  const tokensAlvo = alvo.split(" ").filter((t) => t.length >= 2);
  let melhorId: string | null = null;
  let melhorScore = 0;

  for (const al of alunos) {
    const tokensAl = norm(al.nome)
      .split(" ")
      .filter((t) => t.length >= 2);
    let hits = 0;
    for (const tk of tokensAlvo) {
      if (tokensAl.includes(tk)) hits += 2;
      else if (tokensAl.some((x) => x.startsWith(tk) || tk.startsWith(x))) hits += 1;
    }
    if (hits > melhorScore) {
      melhorScore = hits;
      melhorId = al.id;
    }
  }

  return melhorScore >= 2 ? melhorId : null;
}

export async function POST(request: Request) {
  try {
    const supabase = await createVerticeServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const alunosJson = String(formData.get("alunosJson") || "[]");
    const valorMaximo = Math.max(1, Number(formData.get("valorMaximo") || 10));
    const tituloProva = String(formData.get("tituloProva") || "Avaliação Escolar");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Envie um arquivo PDF ou imagem da prova." }, { status: 400 });
    }

    let alunos: Array<{ id: string; nome: string; ra_matricula?: string | null }> = [];
    try {
      alunos = JSON.parse(alunosJson);
    } catch {
      alunos = [];
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        aluno_id_sugerido: null,
        nome_lido: "",
        nota_lida: null,
        confianca: "baixa",
        observacao_ocr: "Chave de IA não configurada — selecione o estudante e informe a nota manualmente.",
      });
    }

    const arrayBuf = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuf).toString("base64");
    const mimeType = file.type || "application/pdf";

    const listaAlunosTxt = alunos
      .map((a) => `- ID: ${a.id} | Nome: ${a.nome}${a.ra_matricula ? ` | RA: ${a.ra_matricula}` : ""}`)
      .join("\n");

    const prompt =
      `Você é um assistente de leitura (OCR) para provas escolares corrigidas em papel.\n` +
      `Prova: "${tituloProva}" (Valor máximo: ${valorMaximo}).\n` +
      `Lista oficial de estudantes desta turma:\n${listaAlunosTxt || "(lista vazia)"}\n\n` +
      `Analise a folha digitalizada anexada e extraia:\n` +
      `1) O nome do estudante (ou RA) escrito na folha.\n` +
      `2) O ID exato correspondente na lista oficial acima (ou null se não encontrar com segurança).\n` +
      `3) A nota final atribuída pelo professor na folha (número entre 0 e ${valorMaximo}, ou null se não houver nota legível).\n` +
      `4) Nível de confiança ("alta", "media" ou "baixa") e uma breve observação objetiva (máx 1 frase).\n\n` +
      `Responda APENAS com um objeto JSON válido, sem crases nem markdown:\n` +
      `{"aluno_id_sugerido": "uuid-ou-null", "nome_lido": "texto", "nota_lida": 8.5, "confianca": "alta", "observacao_ocr": "texto"}`;

    const ai = new GoogleGenAI({ apiKey });
    const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];
    let rawText = "";

    for (const modelName of models) {
      try {
        const res = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              parts: [
                { inlineData: { mimeType, data: base64Data } },
                { text: prompt },
              ],
            },
          ],
          config: { temperature: 0.1 },
        });
        rawText = (res.text || "").trim();
        if (rawText) break;
      } catch {
        // tenta próximo modelo
      }
    }

    let parsed: Record<string, any> = {};
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      parsed = {};
    }

    const nomeLido = String(parsed?.nome_lido || "").trim();
    const idValido = alunos.some((a) => a.id === parsed?.aluno_id_sugerido)
      ? parsed.aluno_id_sugerido
      : casarAlunoPorNome(nomeLido, alunos);

    let notaLida: number | null = null;
    if (parsed?.nota_lida !== null && parsed?.nota_lida !== undefined && parsed?.nota_lida !== "") {
      const n = Number(String(parsed.nota_lida).replace(",", "."));
      if (!Number.isNaN(n) && n >= 0) {
        notaLida = Math.min(valorMaximo, Math.round(n * 10) / 10);
      }
    }

    const confRaw = String(parsed?.confianca || "baixa").toLowerCase();
    const confianca =
      confRaw === "alta" || confRaw === "media" ? confRaw : idValido && notaLida !== null ? "media" : "baixa";

    return NextResponse.json({
      aluno_id_sugerido: idValido || null,
      nome_lido: nomeLido,
      nota_lida: notaLida,
      confianca,
      observacao_ocr:
        String(parsed?.observacao_ocr || "").trim() ||
        (idValido
          ? "Nome localizado na folha. Confira a nota antes de confirmar."
          : "Não foi possível confirmar o nome automaticamente — selecione o aluno na lista."),
    });
  } catch (err) {
    console.error("Erro em /api/escola/digitalizar-prova:", err);
    return NextResponse.json({
      aluno_id_sugerido: null,
      nome_lido: "",
      nota_lida: null,
      confianca: "baixa",
      observacao_ocr: "Falha na leitura automática — faça a conferência manual.",
    });
  }
}
