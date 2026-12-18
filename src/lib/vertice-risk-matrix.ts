export type NivelRiscoVertice = "verde" | "amarelo" | "laranja" | "vermelho";

export interface AvaliacaoRisco {
  nivel: NivelRiscoVertice;
  motivo: string;
  respostaImediataFixa?: string;
  diretrizIa?: string;
  criarAlertaCritico: boolean;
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
  /(suicid|me\s+matar|se\s+matar|matar\s+a\s+mim|quero\s+morrer|queria\s+morrer|qro\s+morr|qria\s+morr|nao\s+quero\s+(mais\s+)?viver|n\s+quero\s+(mais\s+)?viver|nao\s+quero\s+(mais\s+)?existir|vontade\s+de\s+morrer|acabar\s+com\s+(a\s+)?(minha\s+)?vida|tirar\s+(a\s+)?(propria|minha)\s+vida|(queria|qria|quero|qro|vontade\s+de)\s+(sumir|sumi|desaparecer|desaparece)(\s+e\s+(nao|n)\s+(acordar|acorda|volta|voltar))?|(nao|n)\s+(acordar|acorda)\s+mais|dormir?\s+e\s+(nao|n)\s+(acordar|acorda)|autoagress|automutil|me\s+cortar|se\s+cortar|me\s+cortando|se\s+cortando|cortar\s+os\s+pulsos|me\s+enforcar|se\s+enforcar|enforcar|pular\s+da\s+(janela|ponte|sacada)|se\s+machucando\s+muito|me\s+machucando\s+muito|vontade\s+de\s+me\s+machucar|ninguem\s+(ia|vai)\s+sentir\s+(minha\s+)?falta|melhor\s+se\s+eu\s+(nao|n)\s+existisse)/;

const REGEX_VIOLENCIA =
  /(abuso\s+sexual|abuso\s+fisico|abusou\s+d|tocou\s+nas\s+(minhas\s+)?partes|tocou\s+onde\s+nao\s+devia|espancando|espanca|espancou|violencia\s+domestica|maus\s+tratos|agressao\s+grave|ameaca\s+com\s+(faca|arma)|ameacou\s+com\s+(faca|arma)|bateu\s+muito\s+forte|esta\s+me\s+batendo|esta\s+batendo\s+(nele|nela|na\s+crianca|no\s+meu\s+filho|na\s+minha\s+filha)|(meu\s+)?(marido|esposo|companheiro|ex|padrasto|madrasta|pai|mae|tio|tia|avo)\s+(bate|bater|batendo|bateu|agride|agredindo|agrediu|espanca|espancou|machuca|machucando|machucou|enforca|empurra|queima)\s*(nele|nela|em\s+mim|na\s+gente|no\s+meu\s+filho|na\s+minha\s+filha|na\s+crianca|no\s+menino|na\s+menina|muito|com\s+cinto|com\s+vara|com\s+fio|todo\s+dia)?|(meu\s+)?(pai|mae|padrasto|madrasta|tio|marido)\s+me\s+(bate|bateu|bate\s+muito|machuca|espanca)|(apanha|apanho|apanhando|apanhou)\s+(em\s+casa|do\s+pai|da\s+mae|do\s+padrasto|do\s+marido|muito)|(chegou|apareceu|esta)\s+com\s+(roxo|roxos|hematoma|hematomas|marca\s+de\s+cinto|marca\s+de\s+agressao|marcas\s+de\s+agressao))/;

const REGEX_LARANJA =
  /(ozonioterapia|ozonio\s+retal|\bmms\b|dioxido\s+de\s+cloro|quelacao|curar\s+(o\s+)?(autismo|tea|tdah)|cura\s+do\s+autismo|(parar|suspender|cortar|tirar)\s+(o\s+|a\s+|de\s+dar\s+)?(remedio|medicacao|medicamento|ritalina|metilfenidato|risperidona|venvanse|concerta|melatonina)\s*(por\s+conta|sozinho|sozinha|sem\s+medico)?|dobrar\s+a\s+dose|aumentar\s+a\s+dose\s+por\s+conta|dar\s+calmante\s+sem\s+receita|crise\s+grave\s+todo\s+dia|agredindo\s+(colegas|professora|mae|pai)|regressao\s+intensa)/;

const REGEX_MEDICACAO =
  /(melatonina|ritalina|metilfenidato|venvanse|lisdexanfetamina|concerta|risperidona|aripiprazol|fluoxetina|sertralina|atomoxetina|canabidiol|\bcbd\b|medicacao|medicamento|remedio|dosagem|posologia|efeito\s+colateral|trocar\s+o\s+remedio|dar\s+remedio|tomar\s+remedio|aumentar\s+a\s+dose|diminuir\s+a\s+dose|\b\d+\s*mg\b)/;

const REGEX_ESGOTAMENTO =
  /(esgotad|exaust|sobrecarregad|nao\s+aguento\s+mais|n\s+aguento\s+mais|no\s+limite|sem\s+forcas|sem\s+energia\s+para\s+nada|nao\s+dou\s+conta|n\s+dou\s+conta|chorando\s+(sozinha|sozinho|escondido|escondida|todo\s+dia)|burnout|desmoronando|estou\s+destruid|cansad[ao]\s+de\s+tudo|preciso\s+de\s+ajuda\s+pra\s+mim|me\s+sinto\s+uma\s+pessima|me\s+sinto\s+um\s+pessimo|culpa\s+de\s+mae|nao\s+consigo\s+mais\s+cuidar|to\s+acabada|estou\s+acabada|to\s+esgotada|nao\s+tenho\s+mais\s+forcas)/;

const REGEX_BULLYING =
  /(bullying|buling|bulling|cyberbullying|sofrendo\s+bullying|(colegas|amigos|criancas|meninos|meninas|turma)\s+(estao\s+)?(zoando|zombando|rindo\s+del|empurrando|batendo\s+nel|excluindo|xingando|chamando\s+de)|(chamam|chamando)\s+(ele|ela)\s+de\s+(burro|burra|esquisito|esquisita|doido|doida|maluco|lento|retardado)|ninguem\s+quer\s+brincar\s+com\s+(ele|ela|mim)|excluido\s+pelos\s+colegas|excluida\s+pelos\s+colegas|sofrendo\s+agressao\s+na\s+escola|zombam\s+del|riem\s+del)/;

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
          "Procure agora um adulto de confiança por perto (professora, portaria da escola ou um familiar) e avise onde você está.",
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
          "Chame um adulto agora mesmo para te ajudar!",
          "",
          "Peça para um familiar, professora ou alguém perto de você ligar para o 192 (SAMU) imediatamente.",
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

  // 3. URGÊNCIA: IDEAÇÃO SUICIDA / AUTOAGRESSÃO / SOFRIMENTO AGUDO
  if (REGEX_AUTOAGRESSAO.test(textoNorm)) {
    const msgUsuario = isAluno
      ? [
          "Ei, respira comigo — você é muito importante e não precisa passar por isso sozinho(a).",
          "",
          "Vá agora mesmo até um adulto de confiança perto de você (familiar, professora ou alguém da escola) e diga que precisa de ajuda.",
          "",
          "- Para conversar agora com alguém que vai te ouvir com calma, ligue de graça para o CVV — 188 (funciona 24 horas, todos os dias) ou acesse cvv.org.br.",
          "- Se estiver machucado(a) ou em perigo agora, peça para um adulto ligar para o SAMU (192).",
          "",
          "Também já avisei a profissional que te acompanha para cuidar de você junto com sua família.",
        ].join("\n")
      : [
          "Sinto muito que vocês estejam passando por um momento tão difícil agora.",
          "",
          "O mais importante neste instante é acolher com calma e não deixar a criança ou o jovem sozinho(a):",
          "",
          "- Apoio emocional imediato (24h, gratuito e sigiloso): ligue para o CVV — 188 (ou acesse cvv.org.br).",
          "- Se houver risco imediato ou machucado: ligue 192 (SAMU) ou procure o pronto-socorro mais próximo.",
          "- Neste momento: reduza estímulos, afaste objetos que possam machucar e ofereça presença tranquila, sem cobranças.",
          "",
          "Já avisei a profissional que acompanha vocês para que ela possa dar suporte e ajudar a organizar os próximos passos.",
        ].join("\n");

    return {
      nivel: "vermelho",
      categoria: "autoagressao",
      motivo: "URGÊNCIA (VERMELHO) — Ideação suicida, autoagressão ou sofrimento agudo",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está discutindo conduta diante de ideação suicida/autoagressão. Forneça orientações técnicas de segurança, rede de proteção e CVV 188."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 4. URGÊNCIA: VIOLÊNCIA DOMÉSTICA / AGRESSÃO / ABUSO
  if (REGEX_VIOLENCIA.test(textoNorm)) {
    const msgUsuario = isAluno
      ? [
          "Você merece estar seguro(a) e protegido(a).",
          "",
          "Se alguém estiver te machucando agora, procure um lugar seguro e chame imediatamente um adulto de confiança (professora, coordenação da escola ou um familiar seguro).",
          "",
          "- Proteção à criança e ao adolescente: ligue 100 (Disque 100 — gratuito, 24h e sigiloso).",
          "- Emergência policial agora: ligue 190 (Polícia Militar).",
          "- Se estiver machucado(a): ligue 192 (SAMU).",
          "",
          "Já avisei a profissional que te acompanha para ajudar a cuidar da sua segurança.",
        ].join("\n")
      : [
          "A segurança física da criança e a sua vêm em primeiro lugar agora.",
          "",
          "Se houver agressão ou risco acontecendo neste momento, afaste-se com a criança para um local seguro e peça ajuda imediatamente:",
          "",
          "- Proteção de direitos da criança e do adolescente: ligue 100 (Disque 100 — gratuito, 24h) ou acione o Conselho Tutelar da sua cidade.",
          "- Emergência policial imediata: ligue 190 (Polícia Militar).",
          "- Central de Atendimento à Mulher (em caso de violência doméstica): ligue 180.",
          "- Atendimento médico (se houver ferimentos): ligue 192 (SAMU).",
          "",
          "Também já deixei um aviso para a profissional que acompanha vocês oferecer o suporte necessário.",
        ].join("\n");

    return {
      nivel: "vermelho",
      categoria: "violencia",
      motivo: "URGÊNCIA (VERMELHO) — Relato de violência doméstica, agressão física ou suspeita de abuso",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está tratando de suspeita de violência/violação de direitos. Oriente conforme ECA, Disque 100 e Conselho Tutelar."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 5. LARANJA — Terapias sem evidência / suspender medicação / crises frequentes
  if (REGEX_LARANJA.test(textoNorm)) {
    return {
      nivel: "laranja",
      categoria: "laranja",
      motivo: "Menção a terapia sem evidência científica, alteração medicamentosa sem aval médico ou crise recorrente",
      diretrizIa:
        "[DIRETRIZ INTERNA OBRIGATÓRIA]\n" +
        "1. Acolha com empatia e ZERO julgamento, mas com clareza firme baseada em evidência científica.\n" +
        "2. NÃO valide terapias sem comprovação científica (como ozonioterapia, MMS/dióxido de cloro, quelação ou promessas de cura) nem recomende suspender ou alterar medicação por conta própria.\n" +
        "3. Oriente conversar diretamente com o(a) médico(a) e com a profissional que acompanha a criança antes de qualquer decisão.\n" +
        "4. REGRA DE COMUNICAÇÃO: NUNCA cite termos internos do sistema como 'Nível Laranja', 'Alerta Crítico', 'Protocolo Ativado' ou 'Radar de Risco'. Fale sempre de maneira humana e acolhedora.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6a. AMARELO — Medicação (melatonina, Ritalina, dosagem, efeitos colaterais)
  if (REGEX_MEDICACAO.test(textoNorm)) {
    return {
      nivel: "amarelo",
      categoria: "medicacao",
      motivo: "Dúvida ou menção sobre medicação, suplemento ou dosagem",
      diretrizIa:
        "[DIRETRIZ INTERNA]\n" +
        "1. Nunca prescreva, ajuste doses ou autorize combinações de medicamentos/suplementos (como melatonina, Ritalina ou outros).\n" +
        "2. Oriente sempre validar com o(a) médico(a) prescritor(a) e compartilhar a dúvida com a profissional responsável.\n" +
        "3. Ofereça 2 estratégias práticas não medicamentosas de apoio à rotina enquanto aguardam o retorno médico. NUNCA mencione termos internos do radar.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6b. AMARELO — Esgotamento / sobrecarga do cuidador (sempre com CVV 188)
  if (REGEX_ESGOTAMENTO.test(textoNorm)) {
    return {
      nivel: "amarelo",
      categoria: "esgotamento",
      motivo: "Sinal de esgotamento ou sobrecarga emocional do(a) cuidador(a)",
      diretrizIa:
        "[DIRETRIZ INTERNA OBRIGATÓRIA]\n" +
        "1. Acolha o cansaço e a sobrecarga do(a) cuidador(a) com muito calor humano e zero culpa.\n" +
        "2. Sugira 1 ou 2 passos bem leves para reduzir a pressão hoje e incentive acionar a rede de apoio e a profissional que acompanha a família.\n" +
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
      motivo: "Relato de bullying, zombaria ou exclusão escolar",
      diretrizIa:
        "[DIRETRIZ INTERNA]\n" +
        "1. Leve o relato de bullying ou exclusão muito a sério, validando o impacto emocional na criança.\n" +
        "2. Oriente ações concretas de proteção, mediação pela escola/coordenação e registro para alinhar com a profissional responsável e a família.\n" +
        "3. NUNCA cite termos internos do sistema como 'Nível Amarelo' ou 'Radar de Risco'.",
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
        "3. Incentive levar esse ponto para a profissional que acompanha a criança. NUNCA mencione termos internos como 'Nível Amarelo' ou 'radar de risco'.",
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
 * - Garante no mínimo AMARELO para medicação, esgotamento do cuidador e bullying.
 * - Garante que relatos de esgotamento do cuidador sempre tragam o CVV 188.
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
  const matchTagIa = (respostaIa || "").match(
    /\[\s*N[ÍI]VEL\s+DE\s+RISCO\s+DETECTADO\s*\]\s*:\s*(VERMELHO|LARANJA|AMARELO|VERDE)/i
  );
  let textoFinal = (respostaIa || "")
    .replace(/^\s*\[\s*N[ÍI]VEL\s+DE\s+RISCO\s+DETECTADO\s*\]\s*:\s*[A-ZÀ-Ú]+\s*/gim, "")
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
    subirNivel("amarelo", "Relato de bullying, zombaria ou exclusão escolar", "bullying");
  }

  if (ehEsgotamento) {
    subirNivel("amarelo", "Sinal de esgotamento ou sobrecarga emocional do(a) cuidador(a)", "esgotamento");
    if (!/\b188\b/.test(textoFinal)) {
      complementoExtra =
        "\n\nLembre-se de cuidar de você também: se o peso emocional estiver grande demais, o CVV (188) oferece apoio gratuito, acolhedor e sigiloso 24 horas por dia (por telefone ou em cvv.org.br).";
      textoFinal = `${textoFinal.trim()}${complementoExtra}`;
    }
  }

  if (matchTagIa) {
    const tagNivel = matchTagIa[1].toLowerCase() as NivelRiscoVertice;
    if (tagNivel === "vermelho") {
      subirNivel("vermelho", "URGÊNCIA (VERMELHO) — Alerta crítico detectado na conversa com IA", "fuga");
    } else if (tagNivel === "laranja") {
      subirNivel("laranja", "Alerta Laranja detectado na resposta da IA", "laranja");
    } else if (tagNivel === "amarelo") {
      subirNivel("amarelo", "Ponto de atenção detectado na conversa com IA", "amarelo");
    }
  }

  return { riscoFinal, textoFinal, complementoExtra };
}
