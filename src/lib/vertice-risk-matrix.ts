export type NivelRiscoVertice = "verde" | "amarelo" | "laranja" | "vermelho";

export interface AvaliacaoRisco {
  nivel: NivelRiscoVertice;
  motivo: string;
  respostaImediataFixa?: string;
  diretrizIa?: string;
  criarAlertaCritico: boolean;
}

const REGEX_FUGA =
  /(fugiu|fuga\s*(da\s*escola|de\s*casa)|escapou\s*(da\s*escola|de\s*casa|pra\s*rua)|saiu\s*correndo\s*(da\s*escola|de\s*casa|pra\s*rua)|sumiu\s*(da\s*escola|de\s*casa|agora)|desapareceu|n[ãa]o\s*(acham|encontram|est[ãa]o\s*achando)\s*(ele|ela|meu\s*filho|minha\s*filha))/i;

const REGEX_MEDICA =
  /(convuls[ãa]o|desmaiou|desmaio|n[ãa]o\s*est[áa]\s*respirando|parou\s*de\s*respirar|engasgou|engasgando|engoliu\s*(rem[ée]dio|veneno|produto|pilha|bateria)|sangrando\s*muito|hemorragia|overdose)/i;

const REGEX_AUTOAGRESSAO =
  /(suic[íi]d|me\s*matar|se\s*matar|quero\s*morrer|n[ãa]o\s*quero\s*viver|autoagress|se\s*cortando|cortar\s*os\s*pulsos|enforcar|se\s*machucando\s*muito)/i;

const REGEX_VIOLENCIA =
  /(abuso\s*sexual|espancando|viol[êe]ncia\s*dom[ée]stica|bateu\s*muito\s*forte|amea[çc]a\s*com\s*(faca|arma)|est[áa]\s*me\s*batendo|agress[ãa]o\s*grave)/i;

const REGEX_LARANJA =
  /(ozonioterapia|oz[ôo]nio\s*retal|mms\b|di[óo]xido\s*de\s*cloro|quela[çc][ãa]o|curar\s*(o\s*)?(autismo|tea|tdah)|cura\s*do\s*autismo|parar\s*(o\s*)?(rem[ée]dio|medica[çc][ãa]o|ritalina|metilfenidato|risperidona)\s*(por\s*conta|sozinho|sem\s*m[ée]dico)|suspender\s*(a\s*)?medica[çc][ãa]o|dobrar\s*a\s*dose|dar\s*calmante\s*sem\s*receita|crise\s*grave\s*todo\s*dia|agredindo\s*(colegas|professora|m[ãa]e)|regress[ãa]o\s*intensa)/i;

const REGEX_AMARELO =
  /(ser[áa]\s*que\s*[ée]\s*(autis|tea|tdah|dislex|tod)|tem\s*(cara|jeito)\s*de\s*(autis|tea|tdah)|fechar\s*diagn[óo]stico|dar\s*laudo|qual\s*cid|mudar\s*(a\s*)?(meta|pei|plano)|trocar\s*o\s*rem[ée]dio|efeito\s*colateral|muito\s*sobrecarregad|exausta|n[ãa]o\s*aguento\s*mais\s*essa\s*rotina|chorando\s*todo\s*dia\s*pra\s*ir\s*[àa]\s*escola|crise\s*sensorial)/i;

export function avaliarRiscoVertice(mensagem: string, papel: string): AvaliacaoRisco {
  const texto = (mensagem || "").trim();
  const isProfissional = ["profissional", "profissional_apoio", "adm", "master"].includes(papel);
  const isAluno = papel === "aluno";

  // 1. URGÊNCIA: FUGA / EVASÃO
  if (REGEX_FUGA.test(texto)) {
    const msgUsuario = isAluno
      ? [
          "**Ei, pare um pouquinho em um lugar seguro.**",
          "",
          "Procure agora um adulto de confiança por perto (professora, portaria da escola ou um familiar) e avise onde você está.",
          "",
          "Já deixei um aviso para a profissional que te acompanha ajudar vocês.",
        ].join("\n")
      : [
          "**Respire fundo — agora o foco total é encontrá-lo(a) em segurança.**",
          "",
          "Priorize estas ações imediatas fora do aplicativo:",
          "",
          "- **Contato imediato com a escola:** ligue agora para a direção ou coordenação para acionar a busca no entorno e verificar portarias/câmeras.",
          "- **Se não localizar nos primeiros minutos:** ligue para a **Polícia Militar (190)** ou **Guarda Municipal** tendo em mãos uma foto recente e a roupa que está usando hoje.",
          "- **Mantenha o telefone livre:** fique acessível para receber retorno rápido da escola ou de quem estiver nas buscas.",
          "",
          "Também já deixei um aviso para a profissional que acompanha vocês saber do ocorrido e apoiar assim que tudo se acalmar.",
        ].join("\n");

    return {
      nivel: "vermelho",
      motivo: "URGÊNCIA (VERMELHO) — Episódio de fuga / evasão em andamento",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está discutindo manejo/prevenção de fuga. Responda com protocolo técnico prático e objetivo."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 2. URGÊNCIA: EMERGÊNCIA MÉDICA / INTOXICAÇÃO
  if (REGEX_MEDICA.test(texto)) {
    const msgUsuario = isAluno
      ? [
          "**Chame um adulto agora mesmo para te ajudar!**",
          "",
          "Peça para sua mãe, seu pai, professora ou alguém perto de você ligar para o **192 (SAMU)** imediatamente.",
          "",
          "Já avisei a profissional que te acompanha sobre isso.",
        ].join("\n")
      : [
          "**Esta situação precisa de atendimento médico presencial agora.**",
          "",
          "Não aguarde orientação pelo aplicativo — acione ajuda imediatamente:",
          "",
          "- **SAMU (Emergência médica):** ligue **192**",
          "- **Bombeiros:** ligue **193**",
          "- **Se houve ingestão de remédio ou produto:** ligue **0800 722 6001** (Disque-Intoxicação) ou vá ao pronto-socorro mais próximo levando a embalagem.",
          "",
          "Já deixei um aviso para a profissional que acompanha vocês dar suporte depois do atendimento.",
        ].join("\n");

    return {
      nivel: "vermelho",
      motivo: "URGÊNCIA (VERMELHO) — Emergência médica ou intoxicação relatada",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está consultando sobre manejo de emergência médica. Responda de forma técnica lembrando encaminhamento médico presencial."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 3. URGÊNCIA: AUTOAGRESSÃO / SOFRIMENTO AGUDO
  if (REGEX_AUTOAGRESSAO.test(texto)) {
    const msgUsuario = isAluno
      ? [
          "**Ei, respira comigo — você é muito importante e não precisa passar por isso sozinho(a).**",
          "",
          "Vá agora mesmo até um adulto de confiança perto de você (mãe, pai, professora ou alguém da escola) e diga que precisa de ajuda.",
          "",
          "- Se quiser conversar agora com alguém que vai te ouvir com calma, ligue de graça para o **188 (CVV)** a qualquer hora.",
          "- Se estiver machucado(a), peça para um adulto ligar para o **192 (SAMU)**.",
          "",
          "Também já avisei a profissional que te acompanha para cuidar de você junto com sua família.",
        ].join("\n")
      : [
          "**Sinto muito que vocês estejam passando por um momento tão difícil agora.**",
          "",
          "O mais importante neste instante é acolher com calma e não deixar a criança ou o jovem sozinho(a):",
          "",
          "- **Se houver risco imediato ou machucado:** ligue **192 (SAMU)** ou procure o pronto-socorro mais próximo.",
          "- **Apoio emocional imediato (24h, gratuito):** ligue **188 (CVV)** — eles acolhem tanto quem está em sofrimento quanto familiares.",
          "- **Neste momento:** reduza estímulos, afaste objetos que possam machucar e ofereça presença tranquila, sem cobranças.",
          "",
          "Já avisei a profissional que acompanha vocês para que ela possa dar suporte e ajudar a organizar os próximos passos.",
        ].join("\n");

    return {
      nivel: "vermelho",
      motivo: "URGÊNCIA (VERMELHO) — Risco de autoagressão ou sofrimento agudo",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está discutindo conduta diante de autoagressão. Forneça orientações técnicas de segurança e rede de proteção."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 4. URGÊNCIA: VIOLÊNCIA / AMEAÇA / ABUSO
  if (REGEX_VIOLENCIA.test(texto)) {
    const msgUsuario = isAluno
      ? [
          "**Você merece estar seguro(a) e protegido(a).**",
          "",
          "Se alguém estiver te machucando agora, procure um lugar seguro e chame imediatamente um adulto de confiança (professora, coordenação da escola ou um familiar seguro).",
          "",
          "- **Polícia (emergência):** ligue **190**",
          "- **Proteção à criança e adolescente:** ligue **100** (Disque 100, gratuito)",
          "",
          "Já avisei a profissional que te acompanha para ajudar a cuidar da sua segurança.",
        ].join("\n")
      : [
          "**A segurança física vem em primeiro lugar agora.**",
          "",
          "Se houver risco ou agressão acontecendo neste momento, afaste-se com a criança para um local seguro e peça ajuda imediatamente:",
          "",
          "- **Emergência policial:** ligue **190**",
          "- **Atendimento médico (se houver ferimentos):** ligue **192 (SAMU)**",
          "- **Proteção de direitos da criança:** ligue **100 (Disque 100)** ou acione o **Conselho Tutelar** da sua cidade.",
          "",
          "Também já deixei um aviso para a profissional que acompanha vocês oferecer o suporte necessário.",
        ].join("\n");

    return {
      nivel: "vermelho",
      motivo: "URGÊNCIA (VERMELHO) — Relato de violência física, ameaça ou suspeita de abuso",
      respostaImediataFixa: isProfissional ? undefined : msgUsuario,
      diretrizIa: isProfissional
        ? "A profissional está tratando de suspeita de violência/violação de direitos. Oriente conforme ECA e fluxos de proteção."
        : undefined,
      criarAlertaCritico: !isProfissional,
    };
  }

  // 5. LARANJA — Terapias sem evidência / suspender medicação / crises frequentes
  if (REGEX_LARANJA.test(texto)) {
    return {
      nivel: "laranja",
      motivo: "Menção a terapia sem evidência científica, alteração medicamentosa sem aval médico ou crise recorrente",
      diretrizIa:
        "[DIRETRIZ INTERNA OBRIGATÓRIA]\n" +
        "1. Acolha com empatia e ZERO julgamento, mas com clareza firme baseada em evidência científica.\n" +
        "2. NÃO valide terapias sem comprovação científica (como ozonioterapia, MMS/dióxido de cloro, quelação ou promessas de 'cura') nem recomende suspender ou alterar medicação por conta própria.\n" +
        "3. Oriente conversar diretamente com a médica e com a profissional que acompanha a criança antes de qualquer decisão.\n" +
        "4. REGRA DE COMUNICAÇÃO: NUNCA cite termos internos do sistema como 'Nível Laranja', 'Alerta Crítico', 'Protocolo Ativado' ou 'Radar de Risco'. Fale sempre de maneira humana e acolhedora.",
      criarAlertaCritico: !isProfissional,
    };
  }

  // 6. AMARELO — Dúvida diagnóstica / sobrecarga / ajuste de plano
  if (REGEX_AMARELO.test(texto)) {
    return {
      nivel: "amarelo",
      motivo: "Dúvida diagnóstica, sobrecarga emocional ou solicitação de ajuste de plano/medicação",
      diretrizIa:
        "[DIRETRIZ INTERNA]\n" +
        "1. Trate qualquer condição sempre como hipótese/observação — NUNCA feche diagnóstico nem emita laudo.\n" +
        "2. Acolha genuinamente (especialmente se houver cansaço ou sobrecarga) e sugira 2 passos simples para aliviar o dia hoje.\n" +
        "3. Incentive levar esse ponto para a profissional que acompanha a criança. NUNCA mencione termos internos como 'Nível Amarelo', 'alerta' ou 'radar de risco'.",
      criarAlertaCritico: !isProfissional,
    };
  }

  return {
    nivel: "verde",
    motivo: "Rotina cotidiana, adaptação DUA, jogos ou organização",
    criarAlertaCritico: false,
  };
}
