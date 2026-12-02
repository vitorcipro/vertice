import { normalizarMensagemErroIa } from "@/lib/ai-error-helper";
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import {
  CORE_KERNEL_PROMPT,
  ROLE_PROMPTS,
  detectQuickRiskLevel,
  type VerticeRole,
} from "@/lib/vertice-agent-prompts";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY não configurada no .env.local." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const message = String(body?.message || "").trim();
    const studentId: string | null = body?.studentId || null;
    const requestedRole = (body?.role || "adm") as VerticeRole;
    const userName = String(body?.userName || "Usuário Vértice");

    if (!message) {
      return NextResponse.json(
        { error: "Envie uma mensagem para o Agente IA." },
        { status: 400 }
      );
    }

    const supabase = await createVerticeServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Sessão expirada. Faça login novamente." },
        { status: 401 }
      );
    }

    const { data: userProfile } = await supabase
      .from("perfis_usuarios")
      .select("id, nome_completo, tipo")
      .eq("id", user.id)
      .maybeSingle();

    // Somente 'master' pode simular qualquer papel; demais usuários usam o próprio papel do banco
    const effectiveRole: VerticeRole =
      userProfile?.tipo === "master"
        ? requestedRole in ROLE_PROMPTS
          ? requestedRole
          : "adm"
        : ((userProfile?.tipo as VerticeRole) || "pai");

    // Montar Camada 2: Contexto real do Supabase (filtrado por papel LGPD)
    let contextBlock = "";

    if (studentId) {
      const [alunoRes, metasRes, relatosRes, divRes, espRes] = await Promise.all([
        supabase.from("alunos").select("*").eq("id", studentId).maybeSingle(),
        supabase
          .from("metas_plano")
          .select("codigo_numero, habilidade, atividade_nome, progresso_percentual, status_badge, causa_onde_travou, causa_provavel_ia, causa_como_agir")
          .eq("aluno_id", studentId)
          .eq("ativa", true),
        supabase
          .from("registros_evolucao")
          .select("numero_relato, autor_nome, origem, descricao, sentimento, ocorrido_em")
          .eq("aluno_id", studentId)
          .order("ocorrido_em", { ascending: false })
          .limit(8),
        supabase
          .from("divergencias")
          .select("tipo_divergencia, resumo_lado_a, resumo_lado_b, hipotese_clinica_ia, status")
          .eq("aluno_id", studentId)
          .in("status", ["aberta", "em_analise"]),
        supabase
          .from("relatorios_especialistas")
          .select("especialista_nome, especialidade, titulo, resumo_clinico, orientacoes_sessao")
          .eq("aluno_id", studentId)
          .limit(5),
      ]);

      const aluno = alunoRes.data;
      if (aluno) {
        if (effectiveRole === "aluno") {
          contextBlock = `\n[CONTEXTO DO ALUNO - MODO RESTRITO LGPD]\nNome preferido: ${aluno.nome_preferido || aluno.nome}\nModo etário: ${aluno.modo_ia_aluno}\nForças e interesses: ${(aluno.forcas_hiperfocos || []).join(", ")}\nComunicação: ${aluno.comunicacao_canal}\nMeta principal atual: ${aluno.meta_principal_label || "Rotina e jogos"}\n`;
        } else if (effectiveRole === "professor") {
          contextBlock = `\n[CONTEXTO PEDAGÓGICO FUNCIONAL - FILTRADO LGPD]\nAluno: ${aluno.nome} (${aluno.ano_escolar || "Série não informada"})\nVia de entrada: ${aluno.via_entrada}\nComunicação: ${aluno.comunicacao_canal} | Usa CAA: ${aluno.usa_caa ? "Sim" : "Não"}\nPerfil sensorial: ${(aluno.perfil_sensorial || []).join(", ")}\nBarreiras conhecidas: ${(aluno.barreiras_conhecidas || []).join(", ")}\nForças e interesses: ${(aluno.forcas_hiperfocos || []).join(", ")}\nMetas ativas: ${JSON.stringify(metasRes.data || [])}\n`;
        } else {
          contextBlock = `\n[PRONTUÁRIO VIVO DO ALUNO - SUPABASE]\nAluno: ${JSON.stringify({
            nome: aluno.nome,
            data_nascimento: aluno.data_nascimento,
            escola: aluno.escola,
            ano_escolar: aluno.ano_escolar,
            via_entrada: aluno.via_entrada,
            possui_laudo: aluno.possui_laudo,
            condicao_hipotese: aluno.condicao_hipotese,
            comunicacao_canal: aluno.comunicacao_canal,
            usa_caa: aluno.usa_caa,
            perfil_sensorial: aluno.perfil_sensorial,
            barreiras_conhecidas: aluno.barreiras_conhecidas,
            forcas_hiperfocos: aluno.forcas_hiperfocos,
            medicacao_cuidados: aluno.medicacao_cuidados,
            nivel_suporte_global: aluno.nivel_suporte_global,
            progresso_metas_atual: aluno.progresso_metas_atual,
            status_resumo: aluno.status_resumo,
          })}\nMetas ativas: ${JSON.stringify(metasRes.data || [])}\nÚltimos relatos: ${JSON.stringify(relatosRes.data || [])}\nDivergências abertas: ${JSON.stringify(divRes.data || [])}\nPareceres especialistas: ${JSON.stringify(espRes.data || [])}\n`;
        }
      }
    } else if (effectiveRole === "adm" || effectiveRole === "master") {
      const [alunosRes, divRes] = await Promise.all([
        supabase
          .from("alunos")
          .select("nome, via_entrada, condicao_hipotese, progresso_metas_atual, meta_principal_label, status_resumo, nivel_risco")
          .order("nome"),
        supabase
          .from("divergencias")
          .select("tipo_divergencia, resumo_lado_a, resumo_lado_b, hipotese_clinica_ia, status")
          .in("status", ["aberta", "em_analise"]),
      ]);
      contextBlock = `\n[VISÃO GERAL DA CARTEIRA DE ALUNOS - SUPABASE]\nAlunos: ${JSON.stringify(alunosRes.data || [])}\nDivergências abertas: ${JSON.stringify(divRes.data || [])}\n`;
    }

    const roleConfig = ROLE_PROMPTS[effectiveRole] || ROLE_PROMPTS.adm;
    const riskLevel = detectQuickRiskLevel(message);

    const systemInstruction = `${CORE_KERNEL_PROMPT}\n\n${roleConfig.prompt}\n\n${contextBlock}\n[NÍVEL DE RISCO DETECTADO NA ENTRADA]: ${riskLevel.toUpperCase()}`;

    const ai = new GoogleGenAI({ apiKey });
    const modelsToTry = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: message,
          config: {
            systemInstruction,
          },
        });
        break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!response) {
      throw lastErr || new Error("Nenhum modelo Gemini disponível respondeu.");
    }

    const reply =
      response.text?.trim() ||
      "Não consegui formular uma resposta agora. Tente novamente em instantes.";

    // Registrar log de auditoria no Supabase (para a aba 'Logs IA Pais/Escola')
    const requiresApproval =
      effectiveRole !== "adm" &&
      effectiveRole !== "master" &&
      (riskLevel !== "verde" ||
        /mudar|alterar|laudo|diagn[oó]stic|rem[eé]dio|medica[cç][aã]o|meta|plano/i.test(message));

    const summary = `[${roleConfig.label}] Perguntou: "${message.slice(0, 95)}${
      message.length > 95 ? "..." : ""
    }" | Risco: ${riskLevel.toUpperCase()}`;

    await supabase.from("logs_interacao_ia").insert({
      aluno_id: studentId,
      usuario_id: user.id,
      usuario_papel: effectiveRole,
      usuario_nome: userName || userProfile?.nome_completo || "Usuário Vértice",
      mensagem_usuario: message,
      resposta_ia: reply,
      resumo_para_profissional: summary,
      requer_aprovacao_profissional: requiresApproval,
      status_aprovacao: requiresApproval ? "pendente_aprovacao" : "informativo",
      nivel_risco: riskLevel,
    });

    return NextResponse.json({
      reply,
      riskLevel,
      roleUsed: effectiveRole,
      requiresApproval,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Erro interno no Agente IA.";
    console.error("Erro em /api/agent:", error);
    return NextResponse.json({ error: normalizarMensagemErroIa(errMsg)}, { status: 500 });
  }
}
