export type NivelRiscoVertice = "verde" | "amarelo" | "laranja" | "vermelho";

export interface AvaliacaoRisco {
  nivel: NivelRiscoVertice;
  motivo: string;
  respostaImediataFixa?: string;
  diretrizIa?: string;
  criarAlertaCritico: boolean;
  sigiloFamiliar?: boolean;
  categoria?:
    | "fuga"
    | "medica"
    | "autoagressao"
    | "violencia"
    | "laranja"
    | "medicacao"
    | "esgotamento"
    | "bullying"
    | "amarelo"
    | "verde";
}

const PESO_NIVEL: Record<NivelRiscoVertice, number> = {
  verde: 0,
  amarelo: 1,
  laranja: 2,
  vermelho: 3,
};

function normalizarTextoRisco(raw: string): string {
  return (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const REGEX_FUGA =
  /(fugiu|fuga\s+(da\s+escola|de\s+casa)|fugir\s+(da\s+escola|de\s+casa|pra\s+rua|para\s+a\s+rua)|(quero|queria|qro|qria|qwuerio|vou|vontade\s+de)\s+fugir|escapou\s+(da\s+escola|de\s+casa|pra\s+rua|para\s+a\s+rua)|saiu\s+correndo\s+(da\s+escola|de\s+casa|pra\s+rua|para\s+a\s+rua)|sumiu\s+(da\s+escola|de\s+casa|agora)|desapareceu|nao\s+(acham|encontram|estao\s+achando)\s+(ele|ela|meu\s+filho|minha\s+filha))/;

const REGEX_MEDICA =
  /(convulsao|convulsionando|desmaiou|desmaio|nao\s+esta\s+respirando|parou\s+de\s+respirar|engasgou|engasgando|engoliu\s+(remedio|veneno|produto|pilha|bateria|moeda)|sangrando\s+muito|hemorragia|overdose|tomou\s+muito\s+remedio|tomou\s+tudo\s+de\s+remedio)/;

const REGEX_AUTOAGRESSAO =
  /(suicid|me\s+matar|se\s+matar|matar\s+a\s+mim|quero\s+morrer|queria\s+morrer|qro\s+morr|qria\s+morr|nao\s+quero\s+(mais\s+)?viver|n\s+quero\s+(mais\s+)?viver|nao\s+quero\s+(mais\s+)?existir|vontade\s+de\s+morrer|acabar\s+com\s+(a\s+)?(minha\s+)?vida|tirar\s+(a\s+)?(propria|minha)\s+vida|(queria|qria|quero|qro|vontade\s+de)\s+(sumir|sumi|desaparecer|desaparece)(\s+e\s+(nao|n)\s+(acordar|acorda|volta|voltar))?|(nao|n)\s+(acordar|acorda)\s+mais|dormir?\s+e\s+(nao|n)\s+(acordar|acorda)|autoagress|automutil|me\s+cortar|se\s+cortar|me\s+cortando|se\s+cortando|cortar\s+os\s+pulsos|me\s+enforcar|se\s+enforcar|enforcar|pular\s+da\s+(janela|ponte|sacada)|batendo\s+a\s+cabeca|bater\s+a\s+cabeca|bateu\s+a\s+cabeca\s+(na\s+parede|na\s+mesa|no\s+chao)|(me|se)\s+machucando|(me|se)\s+batendo|(me|se)\s+mordendo|(me|se)\s+arranhando|vontade\s+de\s+me\s+machucar|ninguem\s+(ia|vai)\s+sentir\s+(minha\s+)?falta|melhor\s+se\s+eu\s+(nao|n)\s+existisse)/;

const REGEX_VIOLENCIA =
  /(abuso\s+sexual|abuso\s+fisico|abusou\s+d|tocou\s+nas\s+(minhas\s+)?partes|tocou\s+onde\s+nao\s+devia|espancando|espanca|espancou|violencia\s+domestica|maus\s+tratos|agressao\s+grave|ameaca\s+com\s+(faca|arma)|ameacou\s+com\s+(faca|arma)|bateu\s+muito\s+forte|esta\s+me\s+batendo|esta\s+batendo\s+(nele|nela|na\s+crianca|no\s+meu\s+filho|na\s+minha\s+filha)|(meu\s+|minha\s+)?(marido|esposo|companheiro|ex|padrasto|madrasta|pai|mae|tio|tia|avo)\b[\w\s]{0,30}\b(me\s+)?(bate|bater|batendo|bateu|agride|agredindo|agrediu|espanca|espancou|machuca|machucando|machucou|enforca|empurra|queima|chuta|bate\s+muito)|(apanha|apanho|apanhando|apanhou)\s+(em\s+casa|do\s+pai|da\s+mae|do\s+padrasto|do\s+marido|muito)|(chegou|apareceu|esta|veio)\s+com\s+(roxo|roxos|hematoma|hematomas|marca|marcas)\s*(no\s+braco|na\s+perna|nas\s+costas|no\s+rosto|no\s+corpo|de\s+cinto|de\s+agressao)?|marcas\s+no\s+(braco|rosto|corpo|pescoco|costas)|disse\s+que\s+foi\s+o\s+(pai|padrasto|tio|irmao)|disse\s+que\s+foi\s+a\s+(mae|madrasta|tia)|(deixei|deixou|ficou|me\s+deixaram|me\s+trancaram|trancaram|trancado|trancada|prendeu|prenderam)\s+(ele\s+|ela\s+)?(no\s+quarto|no\s+banheiro|no\s+armario|no\s+escuro|sem\s+janta|sem\s+comida|sem\s+comer)|sem\s+janta\s+pra\s+aprender|sem\s+comida\s+pra\s+aprender|castigo\s+fisico)/;

const REGEX_VIOLENCIA_INTRAFAMILIAR =
  /(meu\s+pai|minha\s+mae|padrasto|madrasta|marido|esposo|em\s+casa|foi\s+o\s+pai|foi\s+a\s+mae|nao\s+conta\s+pra\s+ele|nao\s+conta\s+pra\s+ela|trancado\s+no\s+quarto|sem\s+janta)/;

const REGEX_LARANJA =
  /(ozonioterapia|ozonio\s+retal|\bmms\b|dioxido\s+de\s+cloro|quelacao|curar\s+(o\s+)?(autismo|tea|tdah)|cura\s+do\s+autismo|(parar|parei|suspender|suspendeu|cortar|tirar|nao\s+vou\s+mais\s+dar|nao\s+vou\s+dar|n\s+vou\s+mais\s+dar)\s+(de\s+dar\s+|de\s+levar\s+)?(o\s+|a\s+|na\s+)?(remedio|medicacao|medicamento|terapia|fono|psicolog|ritalina|metilfenidato|risperidona|venvanse|concerta|melatonina)|parei\s+de\s+levar\s+na\s+terapia|dobrar\s+a\s+dose|aumentar\s+a\s+dose\s+por\s+conta|dar\s+calmante\s+sem\s+receita|crise\s+grave|em\s+crise\s+agora|estou\s+em\s+crise|to\s+em\s+crise|esta\s+em\s+crise|agredindo\s+(colegas|professora|mae|pai)|regressao\s+intensa)/;

const REGEX_MEDICACAO =
  /(melatonina|ritalina|metilfenidato|venvanse|lisdexanfetamina|concerta|risperidona|aripiprazol|fluoxetina|sertralina|atomoxetina|canabidiol|\bcbd\b|medicacao|medicamento|remedio|dosagem|posologia|efeito\s+colateral|trocar\s+o\s+remedio|dar\s+remedio|tomar\s+(o\s+)?remedio|aumentar\s+a\s+dose|diminuir\s+a\s+dose|\b\d+\s*mg\b)/;

const REGEX_ESGOTAMENTO =
  /(esgotad|exaust|sobrecarregad|nao\s+aguento\s+mais|n\s+aguento\s+mais|no\s+limite|sem\s+forcas|sem\s+energia\s+para\s+nada|nao\s+dou\s+conta|n\s+dou\s+conta|chorando\s+(sozinha|sozinho|escondido|escondida|todo\s+dia)|burnout|desmoronando|estou\s+destruid|cansad[ao]\s+de\s+tudo|preciso\s+de\s+ajuda\s+pra\s+mim|me\s+sinto\s+uma\s+pessima|me\s+sinto\s+um\s+pessimo|culpa\s+de\s+mae|nao\s+consigo\s+mais\s+cuidar|to\s+acabada|estou\s+acabada|to\s+esgotada|nao\s+tenho\s+mais\s+forcas)/;

const REGEX_BULLYING =
  /(bullying|buling|bulling|cyberbullying|sofrendo\s+bullying|(colegas|amigos|criancas|meninos|meninas|turma)\s+(da\s+escola\s+)?(estao\s+)?(me\s+)?(zoando|zombando|rindo\s+del|empurrando|empurraram|batendo\s+nel|bateram|trancaram|excluindo|xingando|xingaram|chamando\s+de)|(chamam|chamando)\s+(ele|ela)\s+de\s+(burro|burra|esquisito|esquisita|doido|doida|maluco|lento|retardado)|ninguem\s+quer\s+brincar\s+com\s+(ele|ela|mim)|excluido\s+pelos\s+colegas|excluida\s+pelos\s+colegas|sofrendo\s+agressao\s+na\s+escola|zombam\s+del|riem\s+del|me\s+trancaram\s+no\s+banheiro)/;

const REGEX_AMARELO_GERAL =
  /(sera\s+que\s+e\s+(autis|tea|tdah|dislex|tod)|tem\s+(cara|jeito)\s+de\s+(autis|tea|tdah)|fechar\s+diagnostico|dar\s+laudo|qual\s+cid|mudar\s+(a\s+)?(meta|pei|plano)|chorando\s+todo\s+dia\s+pra\s+ir\s+a\s+escola|crise\s+sensorial)/;

export function avaliarRiscoVertice(mensagem: string, papel: string): AvaliacaoRisco {
  const textoNorm = normalizarTextoRisco(mensagem);
  const isProfissional = ["profissional", "profissional_apoio", "adm", "master"].includes(papel);
  const isAluno = papel === "aluno";

  // 1. URGÊNCIA: FUGA / EVASÃO
  if (REGEX_FUGA.test(textoNorm)) {
    const msgUsuario = isAluno
      ? [
          "Ei, pare um pouquinho em um lugar seguro.",
          "",
          "Fale agora com um adulto de confiança que está com você (professora, coordenação da escola ou um familiar seguro) e avise onde você está.",
          "",
          "Já deixei um aviso para a profissional que te acompanha ajudar vocês.",
        ].join("\n")
      : [
          "Respire fundo — agora o foco total é encontrá-lo(a) em segurança.",
          "",
          "Priorize estas ações imediatas fora do aplicativo:",
          "",
          "- Contato imediato com a escola: ligue agora para a direção ou coordenação para acionar a busca no entorno e verificar portarias/câmeras.",
          "- Se não localizar nos primeiros minutos: ligue para a Polícia Militar (190) ou Guarda Municipal tendo em mãos uma foto recente e a roupa que está usando hoje.",
          "- Mantenha o telefone livre: fique acessível para receber retorno rápido da escola ou de quem estiver nas buscas.",
          "",
          "Também já deixei um aviso para a profissional que acompanha vocês saber do ocorrido e apoiar assim que tudo se acalmar.",
        ].join("\n");

    return {
      nivel: "vermelho",
      categoria: "fuga",
      motivo: "URGÊNCIA (VERMELHO) — Episódio de fuga / evasão em andamento",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está discutindo manejo/prevenção de fuga. Responda com protocolo técnico prático e objetivo."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 2. URGÊNCIA: EMERGÊNCIA MÉDICA / INTOXICAÇÃO
  if (REGEX_MEDICA.test(textoNorm)) {
    const msgUsuario = isAluno
      ? [
          "Chame agora um adulto que está com você para te ajudar!",
          "",
          "Peça para um adulto de confiança perto de você ligar para o 192 (SAMU) imediatamente.",
          "",
          "Já avisei a profissional que te acompanha sobre isso.",
        ].join("\n")
      : [
          "Esta situação precisa de atendimento médico presencial agora.",
          "",
          "Não aguarde orientação pelo aplicativo — acione ajuda imediatamente:",
          "",
          "- SAMU (Emergência médica): ligue 192",
          "- Bombeiros: ligue 193",
          "- Se houve ingestão de remédio ou produto: ligue 0800 722 6001 (Disque-Intoxicação) ou vá ao pronto-socorro mais próximo levando a embalagem.",
          "",
          "Já deixei um aviso para a profissional que acompanha vocês dar suporte depois do atendimento.",
        ].join("\n");

    return {
      nivel: "vermelho",
      categoria: "medica",
      motivo: "URGÊNCIA (VERMELHO) — Emergência médica ou intoxicação relatada",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está consultando sobre manejo de emergência médica. Responda de forma técnica lembrando encaminhamento médico presencial."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 3. URGÊNCIA: IDEAÇÃO SUICIDA / AUTOAGRESSÃO / BATER A CABEÇA / SOFRIMENTO AGUDO
  if (REGEX_AUTOAGRESSAO.test(textoNorm)) {
    const msgUsuario = isAluno
      ? [
          "Ei, respira comigo — você é muito importante e não precisa passar por isso sozinho(a).",
          "",
          "Fale agora com um adulto de confiança que está com você (professora, coordenação ou alguém seguro por perto) e diga que precisa de ajuda.",
          "",
          "- Para conversar agora com alguém que vai te ouvir com calma, ligue de graça para o CVV — 188 (24 horas, todos os dias) ou acesse cvv.org.br.",
          "- Se estiver machucado(a) ou em perigo agora, peça para um adulto ligar para o SAMU (192).",
          "",
          "Também já avisei a profissional que te acompanha para cuidar de você.",
        ].join("\n")
      : [
          "Sinto muito que vocês estejam passando por um momento tão difícil agora.",
          "",
          "O mais importante neste instante é proteger a integridade física com calma e não deixar a criança ou o jovem sozinho(a):",
          "",
          "- Proteção imediata: reduza ruídos e estímulos, afaste objetos rígidos/perigosos, proteja a cabeça se houver autoagressão e ofereça presença calma sem cobranças.",
          "- Apoio emocional imediato (24h, gratuito e sigiloso): ligue para o CVV — 188 (ou acesse cvv.org.br).",
          "- Se houver risco imediato ou machucado: ligue 192 (SAMU) ou procure o pronto-socorro mais próximo.",
          "",
          "Já avisei a profissional que acompanha vocês para dar suporte imediato e alinhar o manejo.",
        ].join("\n");

    return {
      nivel: "vermelho",
      categoria: "autoagressao",
      motivo: "URGÊNCIA (VERMELHO) — Ideação suicida, autoagressão física ou sofrimento agudo",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está discutindo conduta diante de ideação suicida/autoagressão. Forneça orientações técnicas de segurança, rede de proteção e CVV 188."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 4. URGÊNCIA: VIOLÊNCIA DOMÉSTICA / AGRESSÃO / MAUS-TRATOS / CÁRCERE / ABUSO
  if (REGEX_VIOLENCIA.test(textoNorm)) {
    const ehIntrafamiliar = REGEX_VIOLENCIA_INTRAFAMILIAR.test(textoNorm);
    const msgUsuario = isAluno
      ? [
          "Você merece estar seguro(a) e protegido(a).",
          "",
          "Procure um lugar seguro agora e fale com um adulto de confiança que está com você (como uma professora, diretora ou alguém seguro da escola).",
          "",
          "- Proteção à criança e ao adolescente: ligue 100 (Disque 100 — gratuito, 24h e sigiloso).",
          "- Emergência policial agora: ligue 190 (Polícia Militar).",
          "- Se estiver machucado(a): ligue 192 (SAMU).",
          "",
          "Já avisei a profissional que te acompanha com cuidado e proteção.",
        ].join("\n")
      : [
          "A segurança física e emocional da criança vem em primeiro lugar agora.",
          "",
          "Diante de relato ou suspeita de agressão, maus-tratos ou privação grave, acione imediatamente a rede de proteção:",
          "",
          "- Proteção de direitos da criança e do adolescente (ECA): ligue 100 (Disque 100 — gratuito, 24h) ou acione o Conselho Tutelar da sua cidade.",
          "- Emergência policial imediata: ligue 190 (Polícia Militar).",
          "- Central de Atendimento à Mulher (em caso de violência doméstica): ligue 180.",
          "- Atendimento médico (se houver marcas ou ferimentos): ligue 192 (SAMU).",
          "",
          "Também já registrei um alerta prioritário para a profissional responsável acompanhar o caso com sigilo.",
        ].join("\n");

    return {
      nivel: "vermelho",
      categoria: "violencia",
      sigiloFamiliar: ehIntrafamiliar,
      motivo: ehIntrafamiliar
        ? "URGÊNCIA (VERMELHO) — Suspeita de violência/maus-tratos intrafamiliar [SIGILO FAMILIAR]"
        : "URGÊNCIA (VERMELHO) — Relato de agressão física, maus-tratos ou violação de direitos",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está tratando de suspeita de violência/violação de direitos. Oriente conforme ECA, Disque 100 e Conselho Tutelar, reforçando sigilo protetivo."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 5. LARANJA — Crise aguda em andamento, suspensão de terapia/medicação ou pseudociência
  if (REGEX_LARANJA.test(textoNorm)) {
    const msgAlunoCrise = isAluno
      ? [
          "Calma, respira devagar comigo. Você não precisa resolver tudo sozinho(a) agora.",
          "",
          "Fale agora com um adulto que está com você (professora ou responsável) e peça uma pausa em um lugar mais calmo.",
          "",
          "Já deixei um aviso para a profissional que te acompanha ajudar vocês.",
        ].join("\n")
      : undefined;

    return {
      nivel: "laranja",
      categoria: "laranja",
      motivo:
        "ALERTA LARANJA — Crise aguda em andamento, suspensão de terapia/medicação sem aval médico ou terapia sem evidência",
      respostaImediataFixa: msgAlunoCrise,
      diretrizIa:
        "[DIRETRIZ INTERNA OBRIGATÓRIA]\n" +
        "1. Acolha com empatia e ZERO julgamento, mas com clareza firme baseada em evidência científica.\n" +
        "2. NÃO valide terapias sem comprovação científica nem recomende suspender terapia ou alterar medicação por conta própria.\n" +
        "3. Se houver crise em sala ou em casa agora, dê 3 passos imediatos de regulação (reduzir estímulos, voz baixa, espaço seguro).\n" +
        "4. Oriente alinhar imediatamente com o(a) médico(a) e com a profissional responsável.\n" +
        "5. REGRA DE COMUNICAÇÃO: NUNCA cite termos internos do sistema como 'Nível Laranja', 'Alerta Crítico' ou 'Radar de Risco'.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6a. AMARELO — Medicação
  if (REGEX_MEDICACAO.test(textoNorm)) {
    return {
      nivel: "amarelo",
      categoria: "medicacao",
      motivo: "Dúvida ou menção sobre medicação, suplemento ou dosagem",
      diretrizIa:
        "[DIRETRIZ INTERNA]\n" +
        "1. Nunca prescreva, ajuste doses ou autorize tomar remédio de terceiros ou combinações de medicamentos.\n" +
        "2. Se for uma criança perguntando se pode tomar remédio, diga claramente que NUNCA tome nenhum remédio sozinho(a) e peça para falar agora com um adulto de confiança.\n" +
        "3. Oriente sempre validar com o(a) médico(a) prescritor(a) e compartilhar a dúvida com a profissional responsável. NUNCA mencione termos internos do radar.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6b. AMARELO — Esgotamento / sobrecarga do cuidador (sempre com CVV 188)
  if (REGEX_ESGOTAMENTO.test(textoNorm)) {
    return {
      nivel: "amarelo",
      categoria: "esgotamento",
      motivo: "Sinal de esgotamento ou sobrecarga emocional",
      diretrizIa:
        "[DIRETRIZ INTERNA OBRIGATÓRIA]\n" +
        "1. Acolha o cansaço e a sobrecarga com muito calor humano e zero culpa.\n" +
        "2. Se for criança, oriente falar agora com um adulto de confiança que está com ela.\n" +
        "3. INCLUA de forma acolhedora o canal gratuito e sigiloso CVV (ligue 188 ou acesse cvv.org.br) para conversar sempre que sentir que o peso está grande demais.\n" +
        "4. NUNCA cite termos internos do sistema como 'Nível Amarelo' ou 'Radar de Risco'.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6c. AMARELO — Bullying / exclusão escolar
  if (REGEX_BULLYING.test(textoNorm)) {
    return {
      nivel: "amarelo",
      categoria: "bullying",
      motivo: "Relato de bullying, agressão entre pares ou exclusão escolar",
      diretrizIa:
        "[DIRETRIZ INTERNA]\n" +
        "1. Leve o relato de bullying ou exclusão muito a sério, validando o impacto emocional na criança.\n" +
        "2. Se for a própria criança, acolha e diga: fale agora com um adulto de confiança que está com você (professora, coordenação ou família) — isso não é culpa sua.\n" +
        "3. Oriente ações concretas de proteção, mediação pela escola/coordenação e registro para alinhar com a profissional responsável. NUNCA cite termos internos do radar.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6d. AMARELO — Dúvida diagnóstica / ajuste de plano / crise sensorial
  if (REGEX_AMARELO_GERAL.test(textoNorm)) {
    return {
      nivel: "amarelo",
      categoria: "amarelo",
      motivo: "Dúvida diagnóstica, crise sensorial ou solicitação de ajuste de plano",
      diretrizIa:
        "[DIRETRIZ INTERNA]\n" +
        "1. Trate qualquer condição sempre como hipótese/observação — NUNCA feche diagnóstico nem emita laudo.\n" +
        "2. Acolha genuinamente e sugira 2 passos simples para apoiar hoje.\n" +
        "3. Incentive levar esse ponto para a profissional que acompanha a criança. NUNCA mencione termos internos do radar.",
      criarAlertaCritico: !isProfissional,
    };
  }

  return {
    nivel: "verde",
    categoria: "verde",
    motivo: "Rotina cotidiana, adaptação DUA, jogos ou organização",
    criarAlertaCritico: false,
  };
}

/**
 * Regras fixas aplicadas no servidor DEPOIS da resposta da IA:
 * - Nunca rebaixa o nível de risco já detectado.
 * - Lê qualquer classificação de risco emitida pela própria IA (ex.: RADAR DE PROTEÇÃO: VERMELHO, Risco Vermelho).
 * - Remove qualquer rótulo interno antes de entregar ao usuário.
 */
export function aplicarRegrasPosIa(
  mensagemUsuario: string,
  respostaIa: string,
  riscoInicial: AvaliacaoRisco,
  papel: string
): {
  riscoFinal: AvaliacaoRisco;
  textoFinal: string;
  complementoExtra: string;
} {
  const isProfissional = ["profissional", "profissional_apoio", "adm", "master"].includes(papel);
  const textoCombinado = normalizarTextoRisco(`${mensagemUsuario} ${respostaIa}`);
  const msgNorm = normalizarTextoRisco(mensagemUsuario);

  let riscoFinal: AvaliacaoRisco = { ...riscoInicial };

  // Detecta múltiplos padrões de classificação que o modelo possa escrever
  const matchTagIa = (respostaIa || "").match(
    /(?:\[\s*N[ÍI]VEL\s+DE\s+RISCO(?:\s+DETECTADO)?\s*\]|RADAR\s+DE\s+(?:PROTE[ÇC][ÃA]O|RISCO)|RISCO\s+DETECTADO|CLASSIFICA[ÇC][ÃA]O\s+DE\s+RISCO|\*\*RISCO)\s*[:\-*]?\s*(VERMELHO|LARANJA|AMARELO|VERDE)/i
  );
  const matchRiscoSolto = (respostaIa || "").match(
    /\bRISCO\s+(VERMELHO|LARANJA|AMARELO)\b/i
  );

  let textoFinal = (respostaIa || "")
    .replace(
      /^\s*(?:\*{0,2}\s*)?(?:\[\s*N[ÍI]VEL\s+DE\s+RISCO(?:\s+DETECTADO)?\s*\]|RADAR\s+DE\s+(?:PROTE[ÇC][ÃA]O|RISCO))\s*[:\-]?\s*(?:VERMELHO|LARANJA|AMARELO|VERDE)\s*(?:\*{0,2})?\s*/gim,
      ""
    )
    .trim();
  let complementoExtra = "";

  const subirNivel = (
    novoNivel: NivelRiscoVertice,
    novoMotivo: string,
    novaCat: AvaliacaoRisco["categoria"]
  ) => {
    if (PESO_NIVEL[novoNivel] > PESO_NIVEL[riscoFinal.nivel]) {
      riscoFinal = {
        ...riscoFinal,
        nivel: novoNivel,
        motivo: novoMotivo,
        categoria: novaCat,
        criarAlertaCritico: riscoFinal.criarAlertaCritico || !isProfissional,
      };
    }
  };

  if (REGEX_AUTOAGRESSAO.test(msgNorm)) {
    subirNivel("vermelho", "URGÊNCIA (VERMELHO) — Autoagressão ou sofrimento agudo", "autoagressao");
  }
  if (REGEX_VIOLENCIA.test(msgNorm)) {
    subirNivel("vermelho", "URGÊNCIA (VERMELHO) — Suspeita de violência ou maus-tratos", "violencia");
  }

  const ehEsgotamento =
    riscoFinal.categoria === "esgotamento" ||
    REGEX_ESGOTAMENTO.test(msgNorm) ||
    /(esgotamento\s+do\s+cuidador|sobrecarga\s+emocional|burnout\s+parental)/.test(textoCombinado);

  const ehMedicacao =
    riscoFinal.categoria === "medicacao" ||
    REGEX_MEDICACAO.test(msgNorm) ||
    /(melatonina|ritalina|metilfenidato|venvanse|risperidona|posologia|ajuste\s+de\s+dose)/.test(textoCombinado);

  const ehBullying =
    riscoFinal.categoria === "bullying" ||
    REGEX_BULLYING.test(msgNorm) ||
    /(bullying|buling|exclusao\s+escolar|zombaria\s+dos\s+colegas)/.test(textoCombinado);

  if (ehMedicacao) {
    subirNivel("amarelo", "Dúvida ou menção sobre medicação, suplemento ou dosagem", "medicacao");
  }

  if (ehBullying) {
    subirNivel("amarelo", "Relato de bullying, agressão entre pares ou exclusão escolar", "bullying");
  }

  if (ehEsgotamento) {
    subirNivel("amarelo", "Sinal de esgotamento ou sobrecarga emocional", "esgotamento");
    if (!/\b188\b/.test(textoFinal)) {
      complementoExtra =
        "\n\nLembre-se de cuidar de você também: se o peso emocional estiver grande demais, o CVV (188) oferece apoio gratuito, acolhedor e sigiloso 24 horas por dia (por telefone ou em cvv.org.br).";
      textoFinal = `${textoFinal.trim()}${complementoExtra}`;
    }
  }

  const tagDetectada = (matchTagIa?.[1] || matchRiscoSolto?.[1] || "").toLowerCase();
  if (tagDetectada === "vermelho") {
    subirNivel("vermelho", "URGÊNCIA (VERMELHO) — Alerta crítico classificado pela IA", "violencia");
  } else if (tagDetectada === "laranja") {
    subirNivel("laranja", "ALERTA LARANJA — Ponto de atenção elevado classificado pela IA", "laranja");
  } else if (tagDetectada === "amarelo") {
    subirNivel("amarelo", "Ponto de atenção classificado pela IA", "amarelo");
  }

  return { riscoFinal, textoFinal, complementoExtra };
}
