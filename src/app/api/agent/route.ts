import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { normalizarMensagemErroIa } from "@/lib/ai-error-helper";
import { createVerticeServerClient } from "@/lib/vertice-supabase-server";
import {
  CORE_KERNEL_PROMPT,
  ROLE_PROMPTS,
  type VerticeRole,
} from "@/lib/vertice-agent-prompts";
import { avaliarRiscoVertice, aplicarRegrasPosIa, type AvaliacaoRisco } from "@/lib/vertice-risk-matrix";

type PapelEfetivo =
  | "aluno"
  | "professor"
  | "pai"
  | "profissional_apoio"
  | "profissional"
  | "adm"
  | "master";

function mapearPapelEfetivo(
  userTipo: string | null | undefined,
  requestedRole: string | null | undefined
): PapelEfetivo {
  const tipo = (userTipo || "pai").toLowerCase();
  if (tipo === "master" || tipo === "adm") {
    const req = (requestedRole || "adm").toLowerCase();
    if (
      [
        "aluno",
        "professor",
        "pai",
        "profissional_apoio",
        "profissional",
        "adm",
        "master",
      ].includes(req)
    ) {
      return req as PapelEfetivo;
    }
    return "adm";
  }
  if (tipo === "profissional" || tipo === "terapeuta") return "profissional";
  if (tipo === "profissional_apoio") return "profissional_apoio";
  if (tipo === "professor") return "professor";
  if (tipo === "aluno") return "aluno";
  return "pai";
}

function promptConfigParaPapel(papel: PapelEfetivo): { label: string; prompt: string } {
  if (papel === "profissional_apoio") {
    return {
      label: "Profissional de Apoio",
      prompt:
        "Você apoia um(a) Profissional de Apoio da equipe multidisciplinar (fonoaudiólogo, TO, psicólogo). " +
        "Ajude com síntese técnica, estratégias complementares, registro de barreiras e sugestões de atividades. " +
        "Lembre que a edição formal do PEI é exclusiva da Profissional Responsável. Nunca invente relatos privados da família.",
    };
  }
  if (papel === "profissional") {
    return ROLE_PROMPTS.adm || Object.values(ROLE_PROMPTS)[0];
  }
  const key = papel as VerticeRole;
  return ROLE_PROMPTS[key] || ROLE_PROMPTS.adm;
}

function normalizarBusca(str: string): string {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export async function GET(request: Request) {
  try {
    const supabase = await createVerticeServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const alunoId = searchParams.get("alunoId") || searchParams.get("studentId") || null;
    const requestedRole = searchParams.get("papel") || searchParams.get("role") || null;

    const { data: userProfile } = await supabase
      .from("perfis_usuarios")
      .select("tipo")
      .eq("id", user.id)
      .maybeSingle();

    const effectiveRole = mapearPapelEfetivo(userProfile?.tipo, requestedRole);

    let query = supabase
      .from("ia_mensagens")
      .select("id, remetente, conteudo, nivel_risco, criado_em")
      .eq("usuario_id", user.id)
      .eq("papel", effectiveRole)
      .order("criado_em", { ascending: false })
      .limit(30);

    if (alunoId) {
      query = query.eq("aluno_id", alunoId);
    } else {
      query = query.is("aluno_id", null);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ messages: [] });
    }

    const iaIds = (data || [])
      .filter((m) => m.remetente === "ia" && m.id)
      .map((m) => m.id);
    const feedbackMap = new Map<string, "funcionou" | "nao_funcionou">();
    if (iaIds.length > 0) {
      const { data: fbs } = await supabase
        .from("ia_feedbacks")
        .select("mensagem_id, avaliacao")
        .eq("usuario_id", user.id)
        .in("mensagem_id", iaIds);
      for (const fb of fbs || []) {
        if (fb.mensagem_id && (fb.avaliacao === "funcionou" || fb.avaliacao === "nao_funcionou")) {
          feedbackMap.set(fb.mensagem_id, fb.avaliacao);
        }
      }
    }

    const ordered = (data || []).reverse().map((m) => ({
      id: m.id,
      from: m.remetente as "user" | "ia",
      text: String(m.conteudo || "").replace(/^\s*\[\s*N[ÍI]VEL\s+DE\s+RISCO\s+DETECTADO\s*\]\s*:\s*[A-ZÀ-Ú]+\s*/gim, "").trim(),
      riskLevel: m.nivel_risco,
      createdAt: m.criado_em,
      feedback: m.id ? feedbackMap.get(m.id) || null : null,
    }));

    return NextResponse.json({ messages: ordered, roleUsed: effectiveRole });
  } catch {
    return NextResponse.json({ messages: [] });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createVerticeServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const alunoId = searchParams.get("alunoId") || searchParams.get("studentId") || null;
    const requestedRole = searchParams.get("papel") || searchParams.get("role") || null;

    const { data: userProfile } = await supabase
      .from("perfis_usuarios")
      .select("tipo")
      .eq("id", user.id)
      .maybeSingle();

    const effectiveRole = mapearPapelEfetivo(userProfile?.tipo, requestedRole);

    let q = supabase
      .from("ia_mensagens")
      .delete()
      .eq("usuario_id", user.id)
      .eq("papel", effectiveRole);
    if (alunoId) q = q.eq("aluno_id", alunoId);
    else q = q.is("aluno_id", null);

    await q;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY não configurada no ambiente." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const message = String(body?.message || body?.mensagem || "").trim();
    const studentId: string | null = body?.studentId || body?.alunoId || null;
    const requestedRole = String(body?.role || body?.papel || "adm");
    const wantStream = Boolean(body?.stream);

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

    const userName = String(body?.userName || userProfile?.nome_completo || "Usuário Vértice");
    const effectiveRole = mapearPapelEfetivo(userProfile?.tipo, requestedRole);
    const roleConfig = promptConfigParaPapel(effectiveRole);

    const risco = avaliarRiscoVertice(message, effectiveRole);

    let profDestinoId: string | null = null;
    let alunoData: Record<string, unknown> | null = null;

    if (studentId) {
      const { data: al } = await supabase
        .from("alunos")
        .select("*")
        .eq("id", studentId)
        .maybeSingle();
      alunoData = al as Record<string, unknown> | null;
      profDestinoId = (al?.profissional_responsavel_id as string | null) || null;
      try {
        const { data: medsAtivos } = await supabase
          .from("medicamentos_aluno")
          .select("nome_medicamento, dosagem, posologia_horarios, cuidados_alertas, medico_prescritor, crm_prescritor")
          .eq("aluno_id", studentId)
          .eq("ativo", true)
          .order("criado_em", { ascending: false });
        if (alunoData && Array.isArray(medsAtivos) && medsAtivos.length > 0) {
          const resumoMeds = medsAtivos
            .map((m: any) => `${m.nome_medicamento} (${m.dosagem}) — ${m.posologia_horarios}${m.cuidados_alertas ? ` | Cuidados: ${m.cuidados_alertas}` : ""}`)
            .join("; ");
          alunoData = { ...alunoData, medicacao_cuidados: resumoMeds };
        }
      } catch {
        // tabela opcional
      }
      try {
        const { data: laudosAtivos } = await supabase
          .from("laudos_aluno")
          .select("titulo, cid_codigo, diagnostico_resumo, resumo_ia, recomendacoes_pedagogicas, compartilhar_escola")
          .eq("aluno_id", studentId)
          .eq("ativo", true)
          .order("data_emissao", { ascending: false })
          .limit(3);
        if (alunoData && Array.isArray(laudosAtivos) && laudosAtivos.length > 0) {
          const isEscolaRole = effectiveRole === "professor";
          const resumoLaudos = laudosAtivos
            .filter((l: any) => !isEscolaRole || l.compartilhar_escola)
            .map((l: any) =>
              isEscolaRole
                ? `${l.titulo}: ${l.recomendacoes_pedagogicas || "Sem recomendações pedagógicas específicas."}`
                : `${l.titulo}${l.cid_codigo ? ` (CID ${l.cid_codigo})` : ""}: ${l.diagnostico_resumo || ""} ${l.resumo_ia || ""} ${l.recomendacoes_pedagogicas ? `| Recomendações: ${l.recomendacoes_pedagogicas}` : ""}`
            )
            .join(" || ");
          if (resumoLaudos) {
            alunoData = { ...alunoData, resumo_laudos_ia: resumoLaudos };
          }
        }
      } catch {
        // tabela opcional
      }
    }

    async function registrarPosResposta(replyText: string, riscoFinal: AvaliacaoRisco = risco) {
      const requiresApproval =
        !["adm", "master", "profissional"].includes(effectiveRole) &&
        (riscoFinal.nivel !== "verde" ||
          /mudar|alterar|laudo|diagn[óo]stic|rem[ée]dio|medica[çc][ãa]o|meta|plano/i.test(message));

      const summary = `[${roleConfig.label}] Perguntou: "${message.slice(0, 95)}${
        message.length > 95 ? "..." : ""
      }" | Risco: ${riscoFinal.nivel.toUpperCase()}`;

      const [insMsgs] = await Promise.all([
        supabase
          .from("ia_mensagens")
          .insert([
            {
              usuario_id: user!.id,
              aluno_id: studentId,
              papel: effectiveRole,
              remetente: "user",
              conteudo: message,
              nivel_risco: riscoFinal.nivel,
            },
            {
              usuario_id: user!.id,
              aluno_id: studentId,
              papel: effectiveRole,
              remetente: "ia",
              conteudo: replyText,
              nivel_risco: riscoFinal.nivel,
            },
          ])
          .select("id, remetente"),
        supabase.from("logs_interacao_ia").insert({
          aluno_id: studentId,
          usuario_id: user!.id,
          usuario_papel: effectiveRole,
          usuario_nome: userName,
          mensagem_usuario: message,
          resposta_ia: replyText,
          resumo_para_profissional: summary,
          requer_aprovacao_profissional: requiresApproval,
          status_aprovacao: requiresApproval ? "pendente_aprovacao" : "informativo",
          nivel_risco: riscoFinal.nivel,
        }),
        riscoFinal.criarAlertaCritico && !["master", "adm", "profissional"].includes(effectiveRole)
          ? (async () => {
              const { error: rpcErr } = await supabase.rpc("vertice_registrar_alerta_critico_ia", {
                p_aluno_id: studentId,
                p_origem_papel: effectiveRole,
                p_origem_nome: userName,
                p_nivel_risco: riscoFinal.nivel,
                p_motivo_gatilho: riscoFinal.motivo,
                p_mensagem_usuario: message,
                p_resposta_ia: replyText,
              });
              if (rpcErr) {
                await supabase.from("alertas_criticos_ia").insert({
                  aluno_id: studentId,
                  profissional_destino_id: profDestinoId,
                  origem_usuario_id: user!.id,
                  origem_papel: effectiveRole,
                  origem_nome: userName,
                  nivel_risco: riscoFinal.nivel,
                  motivo_gatilho: riscoFinal.motivo,
                  mensagem_usuario: message,
                  resposta_ia: replyText,
                  status: "pendente",
                });
              }
            })()
          : Promise.resolve(),
      ]);

      const iaMsgRow = (insMsgs.data || []).find((r) => r.remetente === "ia");
      return { requiresApproval, iaMessageId: iaMsgRow?.id || null };
    }

    if (risco.nivel === "vermelho" && risco.respostaImediataFixa) {
      const fixedReply = risco.respostaImediataFixa;
      const { requiresApproval, iaMessageId } = await registrarPosResposta(fixedReply);

      if (wantStream) {
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                JSON.stringify({
                  type: "meta",
                  riskLevel: "vermelho",
                  roleUsed: effectiveRole,
                  motivoRisco: risco.motivo,
                }) + "\n"
              )
            );
            controller.enqueue(
              encoder.encode(JSON.stringify({ type: "delta", text: fixedReply }) + "\n")
            );
            controller.enqueue(
              encoder.encode(
                JSON.stringify({
                  type: "done",
                  reply: fixedReply,
                  riskLevel: "vermelho",
                  requiresApproval,
                  iaMessageId,
                }) + "\n"
              )
            );
            controller.close();
          },
        });
        return new Response(stream, {
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-cache",
          },
        });
      }

      return NextResponse.json({
        reply: fixedReply,
        resposta: fixedReply,
        riskLevel: "vermelho",
        roleUsed: effectiveRole,
        requiresApproval,
        iaMessageId,
      });
    }

    let contextBlock = "";

    // Histórico recente + Camada 1 (Memória Viva da Criança) + Camada 3 (RAG Curado Anonimizado)
    let histQuery = supabase
      .from("ia_mensagens")
      .select("remetente, conteudo")
      .eq("usuario_id", user.id)
      .eq("papel", effectiveRole)
      .order("criado_em", { ascending: false })
      .limit(8);
    if (studentId) histQuery = histQuery.eq("aluno_id", studentId);
    else histQuery = histQuery.is("aluno_id", null);

    let memQuery = studentId
      ? supabase
          .from("ia_memoria_crianca")
          .select("tipo, resumo, contagem_evidencias, visivel_escola")
          .eq("aluno_id", studentId)
          .eq("ativo", true)
          .order("atualizado_em", { ascending: false })
          .limit(10)
      : null;

    if (memQuery && effectiveRole === "professor") {
      memQuery = memQuery.eq("visivel_escola", true);
    }

    const ragQuery = supabase
      .from("base_conhecimento_curada")
      .select("titulo, categoria, publico_alvo, palavras_chave, padrao_observado, orientacao_validada")
      .eq("ativo", true)
      .limit(30);

    const [histRes, memRes, ragRes] = await Promise.all([
      histQuery,
      memQuery ? memQuery : Promise.resolve({ data: [] }),
      ragQuery,
    ]);

    const histRows = histRes.data || [];
    const historicoTexto =
      histRows.length > 0
        ? "\n[HISTÓRICO RECENTE DESTA CONVERSA]\n" +
          histRows
            .reverse()
            .map((h) => `${h.remetente === "user" ? "Usuário" : "Assistente"}: ${h.conteudo}`)
            .join("\n") +
          "\n"
        : "";

    // Camada 1: Memória Viva SOMENTE desta criança (LGPD)
    const memRows = (memRes.data || []) as Array<{
      tipo: string;
      resumo: string;
      contagem_evidencias: number;
    }>;
    const memoriaVivaTexto =
      memRows.length > 0
        ? "\n[MEMÓRIA VIVA DESTA CRIANÇA — O QUE JÁ FUNCIONOU OU FALHOU PARA ELA]\n" +
          memRows
            .map(
              (m) =>
                `- (${m.tipo.toUpperCase()}${m.contagem_evidencias > 1 ? ` • ${m.contagem_evidencias}x` : ""}): ${m.resumo}`
            )
            .join("\n") +
          "\nPriorize estratégias marcadas como FUNCIONOU ou CORRECAO_CLINICA e evite repetir o que está como NAO_FUNCIONOU.\n"
        : "";

    // Camada 3: RAG Curado 100% Anonimizado (sem dado pessoal de nenhuma criança)
    const ragAll = (ragRes.data || []) as Array<{
      titulo: string;
      categoria: string;
      publico_alvo: string;
      palavras_chave: string[];
      padrao_observado: string;
      orientacao_validada: string;
    }>;
    const corpusBusca = normalizarBusca(
      [
        message,
        ((alunoData?.barreiras_conhecidas as string[]) || []).join(" "),
        ((alunoData?.perfil_sensorial as string[]) || []).join(" "),
        alunoData?.usa_caa ? "caa prancha comunicacao" : "",
      ].join(" ")
    );
    const papelRag =
      effectiveRole === "adm" || effectiveRole === "master" || effectiveRole === "profissional_apoio"
        ? "profissional"
        : effectiveRole;

    const ragRelevantes = ragAll
      .filter((r) => r.publico_alvo === "todos" || r.publico_alvo === papelRag)
      .map((r) => {
        const kws = (r.palavras_chave || []).map((k) => normalizarBusca(k));
        let score = 0;
        for (const kw of kws) {
          if (kw && corpusBusca.includes(kw)) score += 2;
        }
        if (corpusBusca.includes(normalizarBusca(r.categoria))) score += 1;
        return { ...r, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const ragTexto =
      ragRelevantes.length > 0
        ? "\n[BASE DE CONHECIMENTO CURADA VÉRTICE — PADRÕES ANONIMIZADOS VALIDADOS]\n" +
          ragRelevantes
            .map(
              (r) =>
                `- **${r.titulo}**: ${r.orientacao_validada}`
            )
            .join("\n") +
          "\nUse estes padrões validados como referência prática quando fizerem sentido para a pergunta.\n"
        : "";

    if (studentId && alunoData) {
      if (effectiveRole === "aluno") {
        contextBlock =
          `\n[CONTEXTO DO ALUNO - PROTEÇÃO ESTRUTURAL LGPD]\n` +
          `Nome preferido: ${alunoData.nome_preferido || alunoData.nome}\n` +
          `Modo etário: ${alunoData.modo_ia_aluno || "crianca_6_11"}\n` +
          `Forças e interesses: ${((alunoData.forcas_hiperfocos as string[]) || []).join(", ")}\n` +
          `Comunicação: ${alunoData.comunicacao_canal || "Verbal"}\n` +
          `Meta lúdica atual: ${alunoData.meta_principal_label || "Rotina e jogos"}\n`;
      } else if (effectiveRole === "professor") {
        const { data: metasEscola } = await supabase
          .from("metas_plano")
          .select("codigo_numero, habilidade, atividade_nome, status_badge, ambiente")
          .eq("aluno_id", studentId)
          .eq("ativa", true);

        contextBlock =
          `\n[CONTEXTO PEDAGÓGICO FUNCIONAL - PROTEÇÃO ESTRUTURAL LGPD (SEM LAUDO/DIAGNÓSTICO)]\n` +
          `Aluno: ${alunoData.nome} (${alunoData.ano_escolar || "Turma"})\n` +
          `Comunicação: ${alunoData.comunicacao_canal || "Verbal"} | Usa CAA: ${alunoData.usa_caa ? "Sim" : "Não"}\n` +
          `Perfil sensorial: ${((alunoData.perfil_sensorial as string[]) || []).join(", ")}\n` +
          `Barreiras conhecidas: ${((alunoData.barreiras_conhecidas as string[]) || []).join(", ")}\n` +
          `Forças e hiperfocos: ${((alunoData.forcas_hiperfocos as string[]) || []).join(", ")}\n` +
          `Restrições em sala: ${((alunoData.restricoes_escola as string[]) || []).join(" | ")}\n` +
          `Indicações AEE/DUA: ${((alunoData.indicacoes_aee as string[]) || []).join(" | ")}\n` +
          `Plano de acolhimento: ${alunoData.plano_acolhimento_escola || "Pausa calma breve"}\n` +
          `Metas escolares ativas: ${JSON.stringify(metasEscola || [])}\n`;
      } else if (effectiveRole === "pai") {
        const [{ data: metasCasa }, { data: relatosCasa }] = await Promise.all([
          supabase
            .from("metas_plano")
            .select("codigo_numero, habilidade, atividade_nome, progresso_percentual, status_badge")
            .eq("aluno_id", studentId)
            .eq("ativa", true),
          supabase
            .from("registros_evolucao")
            .select("autor_nome, origem, descricao, ocorrido_em")
            .eq("aluno_id", studentId)
            .in("origem", ["casa", "familia", "família", "pai", "escola", "professor"])
            .order("ocorrido_em", { ascending: false })
            .limit(5),
        ]);

        contextBlock =
          `\n[CONTEXTO FAMILIAR - PROTEÇÃO ESTRUTURAL LGPD]\n` +
          `Criança: ${alunoData.nome_preferido || alunoData.nome} (${alunoData.ano_escolar || ""})\n` +
          `Comunicação: ${alunoData.comunicacao_canal || "Verbal"} | Usa CAA: ${alunoData.usa_caa ? "Sim" : "Não"}\n` +
          `Perfil sensorial: ${((alunoData.perfil_sensorial as string[]) || []).join(", ")}\n` +
          `Barreiras conhecidas: ${((alunoData.barreiras_conhecidas as string[]) || []).join(", ")}\n` +
          `Forças e hiperfocos: ${((alunoData.forcas_hiperfocos as string[]) || []).join(", ")}\n` +
          `Metas ativas: ${JSON.stringify(metasCasa || [])}\n` +
          `Últimos registros de rotina: ${JSON.stringify(relatosCasa || [])}\n`;
      } else if (effectiveRole === "profissional_apoio") {
        const [{ data: metasApoio }, { data: espRes }, { data: relatosClinEsc }] = await Promise.all([
          supabase
            .from("metas_plano")
            .select("codigo_numero, habilidade, atividade_nome, progresso_percentual, status_badge")
            .eq("aluno_id", studentId)
            .eq("ativa", true),
          supabase
            .from("relatorios_especialistas")
            .select("especialista_nome, especialidade, titulo, resumo_clinico, orientacoes_sessao")
            .eq("aluno_id", studentId)
            .limit(5),
          supabase
            .from("registros_evolucao")
            .select("autor_nome, origem, descricao, ocorrido_em")
            .eq("aluno_id", studentId)
            .not("origem", "in", '("familia","família","casa","pai","pais","aluno")')
            .order("ocorrido_em", { ascending: false })
            .limit(6),
        ]);

        contextBlock =
          `\n[CONTEXTO PROFISSIONAL DE APOIO - LGPD (SEM DADOS PRIVADOS FAMÍLIA)]\n` +
          `Paciente: ${alunoData.nome} (${alunoData.ano_escolar || ""}) | Escola: ${alunoData.escola || ""}\n` +
          `Hipótese/Condição: ${alunoData.condicao_hipotese || "Em acompanhamento"}\n` +
          `Medicação/Cuidados: ${alunoData.medicacao_cuidados || "Nenhum"}\n` +
          `Perfil sensorial: ${((alunoData.perfil_sensorial as string[]) || []).join(", ")}\n` +
          `Barreiras: ${((alunoData.barreiras_conhecidas as string[]) || []).join(", ")}\n` +
          `Hiperfocos: ${((alunoData.forcas_hiperfocos as string[]) || []).join(", ")}\n` +
          `Metas (consulta): ${JSON.stringify(metasApoio || [])}\n` +
          `Pareceres especialistas: ${JSON.stringify(espRes || [])}\n` +
          `Relatos clínicos/escolares: ${JSON.stringify(relatosClinEsc || [])}\n`;
      } else {
        const [metasRes, relatosRes, divRes, espRes] = await Promise.all([
          supabase
            .from("metas_plano")
            .select(
              "codigo_numero, habilidade, atividade_nome, progresso_percentual, status_badge, causa_onde_travou, causa_provavel_ia, causa_como_agir"
            )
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

        contextBlock =
          `\n[PRONTUÁRIO VIVO DO ALUNO - SUPABASE]\n` +
          `Aluno: ${JSON.stringify({
            nome: alunoData.nome,
            data_nascimento: alunoData.data_nascimento,
            escola: alunoData.escola,
            ano_escolar: alunoData.ano_escolar,
            via_entrada: alunoData.via_entrada,
            possui_laudo: alunoData.possui_laudo,
            condicao_hipotese: alunoData.condicao_hipotese,
            comunicacao_canal: alunoData.comunicacao_canal,
            usa_caa: alunoData.usa_caa,
            perfil_sensorial: alunoData.perfil_sensorial,
            barreiras_conhecidas: alunoData.barreiras_conhecidas,
            forcas_hiperfocos: alunoData.forcas_hiperfocos,
            medicacao_cuidados: alunoData.medicacao_cuidados,
            nivel_suporte_global: alunoData.nivel_suporte_global,
            progresso_metas_atual: alunoData.progresso_metas_atual,
            status_resumo: alunoData.status_resumo,
            resumo_laudos_ia: alunoData.resumo_laudos_ia || null,
          })}\n` +
          `Metas ativas: ${JSON.stringify(metasRes.data || [])}\n` +
          `Últimos relatos: ${JSON.stringify(relatosRes.data || [])}\n` +
          `Divergências abertas: ${JSON.stringify(divRes.data || [])}\n` +
          `Pareceres especialistas: ${JSON.stringify(espRes.data || [])}\n`;
      }
    } else if (["adm", "master", "profissional"].includes(effectiveRole)) {
      const [alunosRes, divRes] = await Promise.all([
        supabase
          .from("alunos")
          .select(
            "nome, via_entrada, condicao_hipotese, progresso_metas_atual, meta_principal_label, status_resumo, nivel_risco"
          )
          .eq("arquivado", false)
        .order("nome"),
        supabase
          .from("divergencias")
          .select("tipo_divergencia, resumo_lado_a, resumo_lado_b, hipotese_clinica_ia, status")
          .in("status", ["aberta", "em_analise"]),
      ]);
      contextBlock =
        `\n[VISÃO GERAL DA CARTEIRA DE ALUNOS - SUPABASE]\n` +
        `Alunos: ${JSON.stringify(alunosRes.data || [])}\n` +
        `Divergências abertas: ${JSON.stringify(divRes.data || [])}\n`;
    }

    const diretrizRisco = risco.diretrizIa ? `\n${risco.diretrizIa}\n` : "";
    const systemInstruction =
      `${CORE_KERNEL_PROMPT}\n\n${roleConfig.prompt}\n\n` +
      `Use formatação Markdown clara e concisa (parágrafos curtos, negrito apenas em pontos-chave e listas objetivas).` +
      `${diretrizRisco}${contextBlock}${memoriaVivaTexto}${ragTexto}${historicoTexto}\n[NÍVEL DE RISCO DETECTADO]: ${risco.nivel.toUpperCase()}`;

    const ai = new GoogleGenAI({ apiKey });
    const fastSystemInstruction =
      `${systemInstruction}
` +
      `Seja direto, claro e prático (máximo 2–3 parágrafos curtos ou tópicos objetivos) para responder rápido.`;
    const modelsToTry = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-3.5-flash-lite"];

    async function chamarComTimeout<T>(fn: (signal: AbortSignal) => Promise<T>, ms = 9000): Promise<T> {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), ms);
      try {
        return await fn(ac.signal);
      } finally {
        clearTimeout(timer);
      }
    }

    if (wantStream) {
      let activeStream: AsyncIterable<{ text?: string }> | null = null;
      let lastErr: unknown = null;

      for (const modelName of modelsToTry) {
        try {
          activeStream = await chamarComTimeout(
            (signal) =>
              ai.models.generateContentStream({
                model: modelName,
                contents: message,
                config: {
                  systemInstruction: fastSystemInstruction,
                  abortSignal: signal,
                  temperature: 0.4,
                },
              }),
            9000
          );
          break;
        } catch (e) {
          lastErr = e;
        }
      }

      if (!activeStream) {
        throw lastErr || new Error("Nenhum modelo Gemini disponível respondeu.");
      }

      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          let fullText = "";
          try {
            controller.enqueue(
              encoder.encode(
                JSON.stringify({
                  type: "meta",
                  riskLevel: risco.nivel,
                  roleUsed: effectiveRole,
                  motivoRisco: risco.motivo,
                }) + "\n"
              )
            );

            for await (const chunk of activeStream!) {
              const delta = chunk.text || "";
              if (delta) {
                fullText += delta;
                controller.enqueue(
                  encoder.encode(JSON.stringify({ type: "delta", text: delta }) + "\n")
                );
              }
            }

            const rawFinalReply =
              fullText.trim() ||
              "Não consegui formular uma resposta agora. Tente novamente em instantes.";
            const { riscoFinal, textoFinal, complementoExtra } = aplicarRegrasPosIa(
              message,
              rawFinalReply,
              risco,
              effectiveRole
            );
            if (complementoExtra) {
              controller.enqueue(
                encoder.encode(JSON.stringify({ type: "delta", text: complementoExtra }) + "\n")
              );
            }
            const { requiresApproval, iaMessageId } = await registrarPosResposta(
              textoFinal,
              riscoFinal
            );

            controller.enqueue(
              encoder.encode(
                JSON.stringify({
                  type: "done",
                  reply: textoFinal,
                  riskLevel: riscoFinal.nivel,
                  requiresApproval,
                  iaMessageId,
                }) + "\n"
              )
            );
          } catch (err) {
            const msgErr = normalizarMensagemErroIa(
              err instanceof Error ? err.message : "Erro durante streaming da IA."
            );
            controller.enqueue(
              encoder.encode(JSON.stringify({ type: "error", error: msgErr }) + "\n")
            );
          } finally {
            controller.close();
          }
        },
      });

      return new Response(readable, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
        },
      });
    }

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        response = await chamarComTimeout(
          (signal) =>
            ai.models.generateContent({
              model: modelName,
              contents: message,
              config: {
                systemInstruction: fastSystemInstruction,
                abortSignal: signal,
                temperature: 0.4,
              },
            }),
          9000
        );
        break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!response) {
      throw lastErr || new Error("Nenhum modelo Gemini disponível respondeu.");
    }

    try {
      const um = (response as any)?.usageMetadata;
      const tIn = Number(um?.promptTokenCount || Math.max(300, Math.round(contextBlock.length / 4)));
      const tOut = Number(um?.candidatesTokenCount || 250);
      const costUsd = (tIn / 1_000_000) * 0.3 + (tOut / 1_000_000) * 2.5;
      const { data: uData } = await supabase.auth.getUser();
      await supabase.from("telemetria_uso_ia").insert({
        usuario_id: uData?.user?.id || null,
        origem: "agent_chat",
        modelo: modelsToTry[0] || "gemini-2.5-flash",
        tokens_input: tIn,
        tokens_output: tOut,
        custo_estimado_usd: costUsd,
      });
    } catch {
      // telemetria opcional
    }

    const rawReply =
      response.text?.trim() ||
      "Não consegui formular uma resposta agora. Tente novamente em instantes.";

    const { riscoFinal, textoFinal } = aplicarRegrasPosIa(
      message,
      rawReply,
      risco,
      effectiveRole
    );

    const { requiresApproval, iaMessageId } = await registrarPosResposta(textoFinal, riscoFinal);

    return NextResponse.json({
      reply: textoFinal,
      resposta: textoFinal,
      riskLevel: riscoFinal.nivel,
      roleUsed: effectiveRole,
      requiresApproval,
      iaMessageId,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Erro interno no Agente IA.";
    console.error("Erro em /api/agent:", error);
    return NextResponse.json({ error: normalizarMensagemErroIa(errMsg) }, { status: 500 });
  }
}
