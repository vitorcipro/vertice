export interface FriendlyAiError {
  titulo: string;
  mensagem: string;
  ocupada: boolean;
}

const BUSY_PATTERNS = [
  /503/,
  /429/,
  /high demand/i,
  /unavailable/i,
  /overloaded/i,
  /resource_exhausted/i,
  /too many requests/i,
  /rate.?limit/i,
  /quota/i,
  /ocupada/i,
  /spikes in demand/i,
  /try again later/i,
];

const NETWORK_PATTERNS = [
  /failed to fetch/i,
  /network/i,
  /timeout/i,
  /timed out/i,
  /econnreset/i,
  /etimedout/i,
  /fetch failed/i,
];

function extrairTextoBruto(raw: unknown): string {
  if (!raw) return "";
  if (typeof raw === "string") return raw.trim();
  if (raw instanceof Error) return raw.message || "";
  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.message === "string") return obj.message;
    if (typeof obj.error === "string") return obj.error;
    try {
      return JSON.stringify(raw);
    } catch {
      return "";
    }
  }
  return String(raw);
}

/**
 * Converte erros brutos da API do Gemini (503, JSON cru, high demand, 429, rede)
 * em mensagens amigáveis em português para o usuário final.
 */
export function formatarErroIa(raw: unknown): FriendlyAiError {
  const texto = extrairTextoBruto(raw);

  if (!texto || BUSY_PATTERNS.some((rx) => rx.test(texto))) {
    return {
      titulo: "A IA está ocupada no momento",
      mensagem:
        "Estamos com alta demanda agora. Aguarde alguns segundos e clique em tentar novamente.",
      ocupada: true,
    };
  }

  if (NETWORK_PATTERNS.some((rx) => rx.test(texto))) {
    return {
      titulo: "Conexão instável com a IA",
      mensagem:
        "Não foi possível concluir a resposta agora. Aguarde um instante e tente novamente.",
      ocupada: true,
    };
  }

  const pareceJsonOuTecnico =
    texto.startsWith("{") ||
    texto.includes('"error"') ||
    texto.includes("GoogleGenerativeAI") ||
    texto.includes("API key") ||
    /status["']?\s*[:=]\s*["']?[A-Z_]+/.test(texto);

  if (pareceJsonOuTecnico) {
    return {
      titulo: "A IA está ocupada no momento",
      mensagem:
        "A assistente não conseguiu responder agora. Aguarde alguns segundos e tente novamente.",
      ocupada: true,
    };
  }

  return {
    titulo: "Não foi possível enviar agora",
    mensagem: texto,
    ocupada: false,
  };
}

/**
 * Versão em string única para respostas da API (/api/agente).
 */
export function normalizarMensagemErroIa(raw: unknown): string {
  const info = formatarErroIa(raw);
  if (info.ocupada) {
    return `${info.titulo}. ${info.mensagem}`;
  }
  return info.mensagem;
}
