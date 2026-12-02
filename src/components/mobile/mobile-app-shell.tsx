"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  GraduationCap,
  Smile,
  Gamepad2,
  Sparkles,
  Send,
  Play,
  BatteryCharging,
  BatteryMedium,
  BatteryLow,
  Star,
  CheckCircle2,
  BookOpen,
  HeartHandshake,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Award,
  ArrowLeft,
  Medal,
  ChevronDown,
  Camera,
  FileUp,
  AlertTriangle,
  UserCheck,
  ThumbsUp,
  HandHelping,
  Compass,
  MapPin,
  X,
  FileText,
  ClipboardList,
  ShieldAlert,
  Lock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeAvatar, uploadVerticeDocumento } from "@/lib/vertice-storage";
import { VerticeLogo } from "@/components/vertice-logo";
import { MiniJogoMemoria } from "@/components/mobile/mini-jogo-memoria";
import { IaBusyAlert } from "@/components/ia-busy-alert";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface MobileShellProps {
  isMaster: boolean;
  userId: string;
  userEmail: string;
  userName: string;
  initialRole: "pai" | "professor" | "aluno";
  alunos: any[];
  jogosAtribuidos: any[];
  metas: any[];
  relatos: any[];
  atividadesBncc: any[];
  bibliotecaJogos: any[];
  bibliotecaAtividades: any[];
  metasFamilia: any[];
}

function calcularIdadeTexto(dataNascimento?: string | null, anoEscolar?: string | null): string {
  if (dataNascimento) {
    const nasc = new Date(dataNascimento);
    if (!Number.isNaN(nasc.getTime())) {
      const hoje = new Date();
      let idade = hoje.getFullYear() - nasc.getFullYear();
      const m = hoje.getMonth() - nasc.getMonth();
      if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) {
        idade--;
      }
      if (idade >= 2 && idade <= 21) {
        return `${idade} anos`;
      }
    }
  }
  const anoStr = (anoEscolar || "").toLowerCase();
  if (anoStr.includes("1º")) return "7 anos";
  if (anoStr.includes("2º")) return "8 anos";
  if (anoStr.includes("3º")) return "9 anos";
  if (anoStr.includes("4º")) return "9 anos";
  if (anoStr.includes("5º")) return "10 anos";
  if (anoStr.includes("6º")) return "12 anos";
  if (anoStr.includes("7º")) return "13 anos";
  if (anoStr.includes("8º")) return "14 anos";
  if (anoStr.includes("9º")) return "14 anos";
  return "Explorador";
}

function extrairGrupoFamilia(aluno: any): string {
  if (!aluno) return "Minha Família";
  if (aluno.familia_grupo && String(aluno.familia_grupo).trim()) {
    return String(aluno.familia_grupo).trim();
  }
  if (aluno.nome && aluno.nome.toLowerCase().includes("amorim")) {
    return "Família Amorim Silveira";
  }
  if (aluno.responsavel_1 && String(aluno.responsavel_1).trim()) {
    return `Família (${String(aluno.responsavel_1).split(" ")[0]})`;
  }
  const partes = (aluno.nome || "").trim().split(/\s+/);
  const sobrenome = partes.length > 1 ? partes[partes.length - 1] : partes[0] || "Vértice";
  return `Família ${sobrenome}`;
}

function iniciaisNome(nome: string): string {
  const parts = (nome || "V").trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase();
}

function calcularConquistasAluno(missoes: any[]) {
  const totalMeta = missoes.reduce((acc, m) => acc + Math.max(1, Number(m.sessoes_semanais_meta || 1)), 0);
  const totalFeitas = missoes.reduce((acc, m) => acc + Number(m.sessoes_semanais_feitas || 0), 0);
  const feitasNoAlvo = missoes.reduce(
    (acc, m) =>
      acc + Math.min(Number(m.sessoes_semanais_feitas || 0), Math.max(1, Number(m.sessoes_semanais_meta || 1))),
    0
  );

  // Calcula de 0 a 5 estrelas com base nas metas da semana
  const estrelas =
    totalMeta > 0 ? Math.min(5, Math.max(0, Math.round((feitasNoAlvo / totalMeta) * 5))) : Math.min(5, totalFeitas);

  if (estrelas >= 5) {
    return {
      estrelas: 5,
      totalFeitas,
      medalha: "Medalha de Ouro",
      corMedalha: "#E9A80B",
      incentivo: "Uau! Você brilhou e completou todas as 5 estrelas da semana!",
    };
  }
  if (estrelas >= 3) {
    const faltam = 5 - estrelas;
    return {
      estrelas,
      totalFeitas,
      medalha: "Medalha de Prata",
      corMedalha: "#5A94D4",
      incentivo:
        faltam === 1
          ? "Incrível! Falta só 1 estrelinha para conquistar a Medalha de Ouro!"
          : `Muito bem! Faltam só ${faltam} estrelinhas para a Medalha de Ouro!`,
    };
  }
  if (estrelas >= 2) {
    return {
      estrelas,
      totalFeitas,
      medalha: "Medalha de Bronze",
      corMedalha: "#A99BE8",
      incentivo: "Ótimo começo! Mais 1 estrelinha e você conquista a Medalha de Prata!",
    };
  }
  return {
    estrelas,
    totalFeitas,
    medalha: "Explorador Vértice",
    corMedalha: "#5A94D4",
    incentivo: "Complete sua primeira missão no seu ritmo para ganhar a Medalha de Bronze!",
  };
}


function extrairChipsRestricao(restricoes: string[], usaCaa?: boolean): string[] {
  const chips: string[] = [];
  if (usaCaa) chips.push("Usa CAA");
  for (const r of restricoes) {
    const low = r.toLowerCase();
    if (low.includes("ruído") || low.includes("barulho") || low.includes("som")) {
      if (!chips.includes("Ruído alto")) chips.push("Ruído alto");
    } else if (low.includes("luz") || low.includes("visual") || low.includes("reflexo")) {
      if (!chips.includes("Luz forte")) chips.push("Luz forte");
    } else if (low.includes("públic") || low.includes("frente da turma") || low.includes("colegas")) {
      if (!chips.includes("Sem exposição pública")) chips.push("Sem exposição pública");
    } else if (low.includes("leitura em voz alta")) {
      if (!chips.includes("Sem leitura forçada")) chips.push("Sem leitura forçada");
    } else if (low.includes("textura") || low.includes("tátil") || low.includes("aliment")) {
      if (!chips.includes("Sensorial tátil/alim.")) chips.push("Sensorial tátil/alim.");
    } else if (low.includes("transiç") || low.includes("trocas bruscas") || low.includes("mudanças")) {
      if (!chips.includes("Antecipar trocas")) chips.push("Antecipar trocas");
    } else if (low.includes("cópia") || low.includes("enunciado") || low.includes("instruções")) {
      if (!chips.includes("Adaptar enunciados")) chips.push("Adaptar enunciados");
    }
  }
  if (chips.length === 0 && restricoes.length > 0) {
    chips.push(`${restricoes.length} restrição(ões)`);
  }
  return chips.slice(0, 3);
}

function obterGuiaAeeAluno(aluno: any) {
  const restricoesDb: string[] = Array.isArray(aluno?.restricoes_escola)
    ? aluno.restricoes_escola.filter(Boolean)
    : [];
  const indicacoesDb: string[] = Array.isArray(aluno?.indicacoes_aee)
    ? aluno.indicacoes_aee.filter(Boolean)
    : [];
  const planoDb: string = (aluno?.plano_acolhimento_escola || "").trim();

  // Fallback funcional automático (LGPD: nunca exibe diagnóstico!) caso um aluno novo ainda não tenha campos preenchidos
  const restricoes: string[] = [...restricoesDb];
  if (restricoes.length === 0) {
    if (aluno?.usa_caa) {
      restricoes.push("Não forçar fala oral sob estresse — respeitar comunicação por CAA.");
    }
    if (aluno?.perfil_sensorial) {
      const psStr =
        typeof aluno.perfil_sensorial === "string"
          ? aluno.perfil_sensorial
          : JSON.stringify(aluno.perfil_sensorial);
      if (psStr && psStr !== "{}" && psStr !== "null") {
        restricoes.push("Atenção ao conforto sensorial em sala (evitar excesso de ruído, luz forte ou trocas bruscas).");
      }
    }
    if (restricoes.length === 0) {
      restricoes.push("Evitar mudanças bruscas de rotina sem aviso prévio ou correções em voz alta diante da turma.");
    }
  }

  const indicacoes: string[] = [...indicacoesDb];
  if (indicacoes.length === 0) {
    if (aluno?.usa_caa) {
      indicacoes.push("Manter prancha ou tablet de Comunicação Aumentativa (CAA) acessível em todas as aulas.");
    }
    indicacoes.push("Apresentar atividades em blocos curtos com palavras-chave destacadas e tempo flexível (DUA).");
    indicacoes.push("Combinar um sinal discreto para pausas curtas de autorregulação quando necessário.");
  }

  const planoAcolhimento =
    planoDb ||
    "Em caso de sobrecarga ou crise, reduzir estímulos (voz baixa e menos cobrança verbal), oferecer 5 minutos em espaço calmo e retomar apenas quando o aluno sinalizar estar pronto.";

  const chips = extrairChipsRestricao(restricoes, Boolean(aluno?.usa_caa));

  return {
    restricoes,
    indicacoes,
    planoAcolhimento,
    chips,
    resumoPrincipal: indicacoes[0] || "Ver adaptações DUA e orientações de AEE.",
  };
}

export function MobileAppShell({
  isMaster,
  userId,
  userEmail,
  userName,
  initialRole,
  alunos,
  jogosAtribuidos,
  metas,
  relatos,
  atividadesBncc,
  bibliotecaJogos,
  bibliotecaAtividades,
  metasFamilia,
}: MobileShellProps) {
  const router = useRouter();
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const cameraBnccRef = useRef<HTMLInputElement>(null);
  const pdfBnccRef = useRef<HTMLInputElement>(null);

  // Navegação e estados base
  const [screen, setScreen] = useState<"splash" | "login" | "app">("app");
  const [role, setRole] = useState<"pai" | "professor" | "aluno">(initialRole);
  const [alunosLocais, setAlunosLocais] = useState<any[]>(alunos);
  const [selectedAlunoId, setSelectedAlunoId] = useState<string>(
    alunos.find((a) => a.nome.includes("Lucas"))?.id || alunos[0]?.id || ""
  );

  // Abas por perfil
  const [alunoTab, setAlunoTab] = useState<"missoes" | "jogos" | "ia">("missoes");
  const [paiTab, setPaiTab] = useState<"hoje" | "relatar" | "ia">("hoje");
  const [escolaTab, setEscolaTab] = useState<"alunos" | "bncc" | "ia">("alunos");

  // Estados Aluno (Bateria + Jogo)
  const [bateriaNivel, setBateriaNivel] = useState<"cheia" | "metade" | "baixa" | null>(null);
  const [bateriaFeedback, setBateriaFeedback] = useState<string | null>(null);
  const [jogoAtivo, setJogoAtivo] = useState<any | null>(null);
  const [jogosLocais, setJogosLocais] = useState<any[]>(jogosAtribuidos);

  // Estados Escola (Acordeão de alunos + status rápido do dia + Sheet de relato + Upload BNCC)
  const [escolaAlunoExpandidoId, setEscolaAlunoExpandidoId] = useState<string | null>(
    alunos[0]?.id || null
  );
  const [escolaCheckinsHoje, setEscolaCheckinsHoje] = useState<Record<string, string[]>>({});
  const [escolaSheetRelato, setEscolaSheetRelato] = useState<{
    aluno: any;
    humor: "positivo" | "neutro" | "alerta";
    prefixo: string;
    titulo: string;
  } | null>(null);
  const [escolaRelatoTexto, setEscolaRelatoTexto] = useState("");
  const [escolaSheetAeeAluno, setEscolaSheetAeeAluno] = useState<any | null>(null);
  const [bnccLocais, setBnccLocais] = useState<any[]>(atividadesBncc);
  const [bnccMateria, setBnccMateria] = useState("Português");
  const [bnccTitulo, setBnccTitulo] = useState("");
  const [enviandoArquivo, setEnviandoArquivo] = useState(false);

  // Estados Família (Metas em Família compactas + Registros proativos & histórico)
  const [metasFamLocais, setMetasFamLocais] = useState<any[]>(metasFamilia);
  const [metaFamExpandidaId, setMetaFamExpandidaId] = useState<string | null>(null);
  const [relatosLocais, setRelatosLocais] = useState<any[]>(relatos);
  const [modoRegistroPais, setModoRegistroPais] = useState<"relato" | "atividade">("relato");

  // Formulário Relato do Dia (Pais)
  const [relatoTexto, setRelatoTexto] = useState("");
  const [relatoHumor, setRelatoHumor] = useState<"positivo" | "neutro" | "alerta">("positivo");

  // Formulário Passeio / Atividade Proativa (para ciência da profissional — não cria meta!)
  const [ativProativa, setAtivProativa] = useState({
    titulo: "",
    tipo: "Passeio ao Ar Livre",
    local: "",
    comoFoi: "",
    paraTodosIrmaos: true,
  });
  const [salvandoRelato, setSalvandoRelato] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Chat IA Mobile
  const [chatMsg, setChatMsg] = useState("");
  const [chatHistory, setChatHistory] = useState<Array<{ from: "user" | "ia"; text: string }>>([]);
  const [loadingIa, setLoadingIa] = useState(false);
  const [erroIa, setErroIa] = useState<string | null>(null);
  const [ultimaMensagemErro, setUltimaMensagemErro] = useState<string>("");

  useEffect(() => {
    setAlunosLocais(alunos);
  }, [alunos]);
  useEffect(() => {
    setJogosLocais(jogosAtribuidos);
  }, [jogosAtribuidos]);
  useEffect(() => {
    setBnccLocais(atividadesBncc);
  }, [atividadesBncc]);
  useEffect(() => {
    setMetasFamLocais(metasFamilia);
  }, [metasFamilia]);
  useEffect(() => {
    setRelatosLocais(relatos);
  }, [relatos]);

  useEffect(() => {
    if (screen !== "splash") return;
    const t = setTimeout(() => setScreen("login"), 2400);
    return () => clearTimeout(t);
  }, [screen]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  }

  const alunoAtual = useMemo(
    () => alunosLocais.find((a) => a.id === selectedAlunoId) || alunosLocais[0] || null,
    [alunosLocais, selectedAlunoId]
  );

  // Detectar irmãos automaticamente (mesma familia_grupo ou mesmo responsável)
  const familiaAtualNome = useMemo(() => extrairGrupoFamilia(alunoAtual), [alunoAtual]);

  const irmaosDaFamilia = useMemo(() => {
    if (!alunoAtual) return [];
    return alunosLocais.filter((a) => {
      if (a.id === alunoAtual.id) return true;
      if (extrairGrupoFamilia(a).toLowerCase() === familiaAtualNome.toLowerCase()) return true;
      if (
        alunoAtual.responsavel_1 &&
        a.responsavel_1 &&
        alunoAtual.responsavel_1.trim().toLowerCase() === a.responsavel_1.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    });
  }, [alunosLocais, alunoAtual, familiaAtualNome]);

  const metasDaFamiliaAtual = useMemo(() => {
    return metasFamLocais.filter(
      (mf) => (mf.familia_grupo || "").toLowerCase() === familiaAtualNome.toLowerCase()
    );
  }, [metasFamLocais, familiaAtualNome]);

  const primeiroNomeAluno = useMemo(() => {
    if (!alunoAtual) return "Explorador";
    const base = alunoAtual.nome_preferido || alunoAtual.nome || "Explorador";
    return base.trim().split(/\s+/)[0];
  }, [alunoAtual]);

  const idadeTextoAluno = useMemo(
    () => calcularIdadeTexto(alunoAtual?.data_nascimento, alunoAtual?.ano_escolar),
    [alunoAtual]
  );

  const faixaInteressesAluno = useMemo(() => {
    const hiperfocos: string[] = Array.isArray(alunoAtual?.forcas_hiperfocos)
      ? alunoAtual.forcas_hiperfocos.filter(Boolean)
      : [];
    if (hiperfocos.length === 0) return "";
    if (hiperfocos.length === 1) return `Fã de ${hiperfocos[0]}`;
    return `Fã de ${hiperfocos[0]} e ${hiperfocos[1]}`;
  }, [alunoAtual]);

  // Jogos do Aluno (Missões vs Tempo Livre)
  const jogosDoAluno = useMemo(
    () => jogosLocais.filter((j) => j.aluno_id === alunoAtual?.id),
    [jogosLocais, alunoAtual?.id]
  );

  const missoesAluno = useMemo(
    () => jogosDoAluno.filter((j) => (j.modo_uso || "meta") === "meta"),
    [jogosDoAluno]
  );

  const tempoLivreAtribuidos = useMemo(
    () => jogosDoAluno.filter((j) => j.modo_uso === "tempo_livre"),
    [jogosDoAluno]
  );

  const conquistasAluno = useMemo(
    () => calcularConquistasAluno(missoesAluno),
    [missoesAluno]
  );

  const catalogoTempoLivreValidado = useMemo(() => {
    if (!alunoAtual) return { jogos: [], atividades: [] };
    const interesses = (alunoAtual.forcas_hiperfocos || []).map((s: string) => s.toLowerCase());
    const jaAtribuidosBibIds = new Set(
      jogosDoAluno.map((j) => j.jogo_biblioteca_id).filter(Boolean)
    );

    const jogosLivres = bibliotecaJogos
      .filter((bj) => !jaAtribuidosBibIds.has(bj.id))
      .map((bj) => {
        const texto = `${bj.titulo} ${bj.categoria} ${bj.descricao || ""}`.toLowerCase();
        const matchInteresse = interesses.some((tag: string) => tag && texto.includes(tag));
        return { ...bj, matchInteresse };
      })
      .sort((a, b) => Number(b.matchInteresse) - Number(a.matchInteresse))
      .slice(0, 6);

    const atividadesLivres = bibliotecaAtividades.slice(0, 4);
    return { jogos: jogosLivres, atividades: atividadesLivres };
  }, [alunoAtual, jogosDoAluno, bibliotecaJogos, bibliotecaAtividades]);

  const metasDoAluno = useMemo(
    () => metas.filter((m) => m.aluno_id === alunoAtual?.id),
    [metas, alunoAtual?.id]
  );

  const relatosDoAluno = useMemo(
    () => relatosLocais.filter((r) => r.aluno_id === alunoAtual?.id),
    [relatosLocais, alunoAtual?.id]
  );

  const bnccDoAluno = useMemo(
    () => bnccLocais.filter((b) => b.aluno_id === alunoAtual?.id),
    [bnccLocais, alunoAtual?.id]
  );

  // ============================================================================
  // HANDLERS — ALUNO (BATERIA)
  // ============================================================================
  async function handleRegistrarBateria(nivel: "cheia" | "metade" | "baixa") {
    setBateriaNivel(nivel);
    const textos = {
      cheia: {
        msg: "Bateria cheia! Que tal escolher uma missão ou jogo favorito?",
        log: "Bateria de energia: CHEIA (disposto e pronto para atividades).",
        sentimento: "positivo",
      },
      metade: {
        msg: "Bateria na metade — vamos no seu ritmo, sem pressa!",
        log: "Bateria de energia: METADE (ritmo moderado).",
        sentimento: "neutro",
      },
      baixa: {
        msg: "Bateria baixa! Tudo bem fazer uma pausa tranquila ou jogar algo bem calmo.",
        log: "Bateria de energia: BAIXA (precisando de pausa e acolhimento).",
        sentimento: "alerta",
      },
    }[nivel];

    setBateriaFeedback(textos.msg);

    if (!alunoAtual) return;
    try {
      const supabase = createVerticeBrowserClient();
      await supabase.from("registros_evolucao").insert({
        aluno_id: alunoAtual.id,
        autor_nome: `${primeiroNomeAluno} (App Aluno)`,
        origem: "aluno",
        descricao: textos.log,
        sentimento: textos.sentimento,
        nivel_risco: nivel === "baixa" ? "amarelo" : "verde",
      });
      await supabase.from("timeline_registros").insert({
        aluno_id: alunoAtual.id,
        ator_nome: primeiroNomeAluno,
        ambiente: "aluno",
        tipo_evento: "checkin_bateria",
        descricao: textos.log,
      });
    } catch {}
  }

  // ============================================================================
  // HANDLERS — ESCOLA (CHECK-IN 1 TOQUE + RELATO CRISE/APOIO + UPLOAD PDF/FOTO)
  // ============================================================================
  async function handleCheckinRapidoEscola(
    aluno: any,
    tag: "Presente" | "Comportou bem",
    descricao: string
  ) {
    setEscolaCheckinsHoje((prev) => {
      const curr = prev[aluno.id] || [];
      if (curr.includes(tag)) return prev;
      return { ...prev, [aluno.id]: [...curr, tag] };
    });

    try {
      const supabase = createVerticeBrowserClient();
      await supabase.from("registros_evolucao").insert({
        aluno_id: aluno.id,
        autor_id: userId || null,
        autor_nome: `${userName} (Escola)`,
        origem: "escola",
        descricao,
        sentimento: "positivo",
        nivel_risco: "verde",
      });
      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: userId || null,
        ator_nome: `${userName} (Escola)`,
        ambiente: "escola",
        tipo_evento: tag === "Presente" ? "presenca_escolar" : "relato_diario",
        descricao,
      });
      notify(`${tag} registrado para ${aluno.nome.split(" ")[0]}!`);
    } catch {
      notify(`${tag} marcado!`);
    }
  }

  async function handleSalvarRelatoEscolaSheet(e: React.FormEvent) {
    e.preventDefault();
    if (!escolaSheetRelato || !escolaRelatoTexto.trim()) return;
    setSalvandoRelato(true);
    const supabase = createVerticeBrowserClient();
    const { aluno, humor, prefixo } = escolaSheetRelato;
    const textoFinal = `${prefixo} ${escolaRelatoTexto.trim()}`;

    const { error } = await supabase.from("registros_evolucao").insert({
      aluno_id: aluno.id,
      autor_id: userId || null,
      autor_nome: `${userName} (Escola)`,
      origem: "escola",
      descricao: textoFinal,
      sentimento: humor,
      nivel_risco: humor === "alerta" ? "laranja" : "amarelo",
    });

    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: aluno.id,
        ator_id: userId || null,
        ator_nome: `${userName} (Escola)`,
        ambiente: "escola",
        tipo_evento: humor === "alerta" ? "crise_escolar" : "apoio_escolar",
        descricao: textoFinal,
      });

      setEscolaCheckinsHoje((prev) => ({
        ...prev,
        [aluno.id]: [...(prev[aluno.id] || []), humor === "alerta" ? "Crise registrada" : "Apoio registrado"],
      }));
      setEscolaRelatoTexto("");
      setEscolaSheetRelato(null);
      notify(`Relato salvo e enviado para a Dra. Helena!`);
      router.refresh();
    } else {
      alert("Erro ao salvar relato: " + error.message);
    }
    setSalvandoRelato(false);
  }

  async function handleUploadBnccArquivo(file: File | undefined) {
    if (!file || !alunoAtual) return;
    setEnviandoArquivo(true);

    const { secureUrl, error: upError } = await uploadVerticeDocumento(
      "atividades",
      alunoAtual.id,
      file
    );

    if (upError || !secureUrl) {
      setEnviandoArquivo(false);
      alert(upError || "Não foi possível enviar o arquivo.");
      return;
    }

    const tituloFinal =
      bnccTitulo.trim() || file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");

    const supabase = createVerticeBrowserClient();
    const { data: inserted, error: dbErr } = await supabase
      .from("atividades_bncc")
      .insert({
        aluno_id: alunoAtual.id,
        enviado_por: userId || null,
        materia: bnccMateria,
        escopo: "Enviado pela Escola (App Mobile)",
        titulo: tituloFinal,
        objetivo_pedagogico: `Arquivo anexado pela escola (${file.name}) aguardando auditoria DUA.`,
        url_original: secureUrl,
        status_auditoria: "pendente_revisao",
      })
      .select()
      .single();

    if (!dbErr) {
      await supabase.from("timeline_registros").insert({
        aluno_id: alunoAtual.id,
        ator_id: userId || null,
        ator_nome: `${userName} (Escola)`,
        ambiente: "escola",
        tipo_evento: "atividade_enviada",
        descricao: `Enviou atividade/prova de ${bnccMateria} (${file.name}) para adaptação DUA.`,
      });
      if (inserted) {
        setBnccLocais((prev) => [inserted, ...prev]);
      }
      setBnccTitulo("");
      notify("Arquivo enviado com segurança (LGPD) para a Dra. Helena!");
      router.refresh();
    } else {
      alert("Arquivo enviado, mas houve erro ao registrar na tabela BNCC: " + dbErr.message);
    }
    setEnviandoArquivo(false);
  }

  // ============================================================================
  // HANDLERS — FAMÍLIA (UPLOAD FOTO CRIANÇA + METAS EM FAMÍLIA + RELATO)
  // ============================================================================
  async function handleUploadFotoCrianca(file: File | undefined) {
    if (!file || !alunoAtual) return;
    setEnviandoArquivo(true);
    const { publicUrl, error } = await uploadVerticeAvatar("alunos", alunoAtual.id, file);
    if (error || !publicUrl) {
      setEnviandoArquivo(false);
      alert(error || "Erro ao enviar foto.");
      return;
    }

    const supabase = createVerticeBrowserClient();
    const { error: upErr } = await supabase
      .from("alunos")
      .update({ foto_url: publicUrl })
      .eq("id", alunoAtual.id);

    setEnviandoArquivo(false);
    if (!upErr) {
      setAlunosLocais((prev) =>
        prev.map((a) => (a.id === alunoAtual.id ? { ...a, foto_url: publicUrl } : a))
      );
      notify(`Foto de ${primeiroNomeAluno} atualizada!`);
      router.refresh();
    } else {
      alert("Erro ao salvar foto no banco: " + upErr.message);
    }
  }

  async function handleToggleMetaFamilia(mf: any) {
    const novoStatus = mf.status === "concluida" ? "pendente" : "concluida";
    setMetasFamLocais((prev) =>
      prev.map((item) => (item.id === mf.id ? { ...item, status: novoStatus } : item))
    );

    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("metas_familia")
      .update({
        status: novoStatus,
        concluida_em: novoStatus === "concluida" ? new Date().toISOString() : null,
      })
      .eq("id", mf.id);

    if (!error && novoStatus === "concluida") {
      // Registra na timeline de todos os irmãos da família!
      const inserts = irmaosDaFamilia.map((irmao) => ({
        aluno_id: irmao.id,
        ator_id: userId || null,
        ator_nome: `${userName} (${familiaAtualNome})`,
        ambiente: "familia",
        tipo_evento: "meta_familia_concluida",
        descricao: `Meta em família realizada juntos: "${mf.titulo}"!`,
      }));
      if (inserts.length > 0) {
        await supabase.from("timeline_registros").insert(inserts);
      }
      notify(`Que legal! "${mf.titulo}" marcada como realizada em família!`);
    }
  }

  async function handleSalvarAtividadeProativaPais(e: React.FormEvent) {
    e.preventDefault();
    if (!ativProativa.titulo.trim() || !alunoAtual) return;
    setSalvandoRelato(true);
    const supabase = createVerticeBrowserClient();
    const autorLabel = `${userName} (${familiaAtualNome})`;

    const alvos =
      ativProativa.paraTodosIrmaos && irmaosDaFamilia.length > 1
        ? irmaosDaFamilia
        : [alunoAtual];

    const detalhes = [
      `[${ativProativa.tipo}] ${ativProativa.titulo.trim()}`,
      ativProativa.local.trim() ? `Local: ${ativProativa.local.trim()}` : "",
      ativProativa.comoFoi.trim() ? `Como foi: ${ativProativa.comoFoi.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" • ");

    const registrosPayload = alvos.map((al) => ({
      aluno_id: al.id,
      autor_id: userId || null,
      autor_nome: autorLabel,
      origem: "familia",
      descricao: detalhes,
      sentimento: "positivo",
      nivel_risco: "verde",
    }));

    const { data: insertedRows, error } = await supabase
      .from("registros_evolucao")
      .insert(registrosPayload)
      .select("id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em");

    if (!error) {
      await supabase.from("timeline_registros").insert(
        alvos.map((al) => ({
          aluno_id: al.id,
          ator_id: userId || null,
          ator_nome: autorLabel,
          ambiente: "familia",
          tipo_evento: "atividade_familia_proativa",
          descricao: detalhes,
        }))
      );

      if (insertedRows && insertedRows.length > 0) {
        setRelatosLocais((prev) => [...insertedRows, ...prev]);
      }

      setAtivProativa({
        titulo: "",
        tipo: "Passeio ao Ar Livre",
        local: "",
        comoFoi: "",
        paraTodosIrmaos: true,
      });
      notify("Passeio / atividade registrado para ciência da Dra. Helena!");
      router.refresh();
    } else {
      alert("Erro ao registrar atividade: " + error.message);
    }
    setSalvandoRelato(false);
  }

  async function handleSalvarRelatoPais(e: React.FormEvent) {
    e.preventDefault();
    if (!relatoTexto.trim() || !alunoAtual) return;
    setSalvandoRelato(true);
    const supabase = createVerticeBrowserClient();
    const autorLabel = `${userName} (${familiaAtualNome})`;

    const { data: inserted, error } = await supabase
      .from("registros_evolucao")
      .insert({
        aluno_id: alunoAtual.id,
        autor_id: userId || null,
        autor_nome: autorLabel,
        origem: "familia",
        descricao: relatoTexto.trim(),
        sentimento: relatoHumor,
        nivel_risco: relatoHumor === "alerta" ? "amarelo" : "verde",
      })
      .select("id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em")
      .single();

    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: alunoAtual.id,
        ator_id: userId || null,
        ator_nome: autorLabel,
        ambiente: "familia",
        tipo_evento: "relato_diario",
        descricao: relatoTexto.trim(),
      });
      if (inserted) {
        setRelatosLocais((prev) => [inserted, ...prev]);
      }
      setRelatoTexto("");
      notify(`Registro de ${primeiroNomeAluno} enviado para a Dra. Helena!`);
      router.refresh();
    } else {
      alert("Erro ao enviar registro: " + error.message);
    }
    setSalvandoRelato(false);
  }

  // ============================================================================
  // CHAT IA (COM IaBusyAlert)
  // ============================================================================
  async function enviarPerguntaIa(textoPergunta: string) {
    const q = textoPergunta.trim();
    if (!q || !alunoAtual || loadingIa) return;

    setUltimaMensagemErro(q);
    setErroIa(null);
    setChatHistory((prev) => [...prev, { from: "user", text: q }]);
    setChatMsg("");
    setLoadingIa(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alunoId: alunoAtual.id,
          studentId: alunoAtual.id,
          papel: role,
          role,
          mensagem: q,
          message: q,
        }),
      });
      const data = await res.json();
      if (!res.ok || data?.error) {
        setErroIa(data?.error || "503 high demand");
      } else {
        setChatHistory((prev) => [
          ...prev,
          { from: "ia", text: data.resposta || data.reply || "Prontinho! Como posso ajudar mais?" },
        ]);
      }
    } catch (err: any) {
      setErroIa(err?.message || "503 high demand");
    } finally {
      setLoadingIa(false);
    }
  }

  async function handleSignOut() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const sugestoesChat = useMemo(() => {
    if (role === "aluno") {
      const tema = (alunoAtual?.forcas_hiperfocos && alunoAtual.forcas_hiperfocos[0]) || "jogos";
      return [
        `Oi! Hoje estou meio cansado da escola, posso fazer um jogo rapidinho?`,
        `Qual desafio de ${tema} eu posso fazer em 5 minutinhos?`,
        `Me ajuda a organizar minha tarefa sem pressa?`,
      ];
    }
    if (role === "professor") {
      return [
        `Como adaptar a atividade de hoje para ${primeiroNomeAluno} sem sobrecarga?`,
        `Quais combinados visuais funcionam melhor nas transições de aula?`,
      ];
    }
    return [
      `Quais 3 passos simples posso fazer hoje em casa após a escola?`,
      `Como organizar um passeio ao parque ou zoológico sem sobrecarga sensorial?`,
    ];
  }, [role, alunoAtual, primeiroNomeAluno]);

  return (
    <div className="min-h-screen bg-[#152033] text-[#1F3F7A] flex flex-col items-center justify-center p-3 sm:p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1F3F7A] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#E9A80B]" />
          {toast}
        </div>
      )}

      {/* Inputs ocultos de arquivo (Foto Criança + Câmera BNCC + PDF BNCC) */}
      <input
        ref={fotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadFotoCrianca(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraBnccRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleUploadBnccArquivo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={pdfBnccRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadBnccArquivo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="flex w-full max-w-5xl flex-col items-center justify-center gap-6 lg:flex-row lg:items-start">
        {/* PAINEL LATERAL DO SIMULADOR (MASTER / PROFISSIONAL) */}
        {isMaster && (
          <aside className="w-full max-w-[395px] rounded-3xl border border-[#5A94D4]/30 bg-[#1B2840] p-5 text-white shadow-xl lg:w-80 shrink-0">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <span className="inline-block rounded-full bg-[#5A94D4]/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]">
                  Simulador Mobile • Paleta Oficial
                </span>
                <h2 className="mt-1 text-base font-extrabold text-white">App Vértice (PWA)</h2>
              </div>
              <Link
                href="/profissional/dashboard"
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-[#EAF2FB] hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Painel Web
              </Link>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/70">
                  1. Perfil do Aplicativo Mobile
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "pai", label: "Pais", icon: Users },
                    { id: "professor", label: "Escola", icon: GraduationCap },
                    { id: "aluno", label: "Aluno", icon: Smile },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = role === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setRole(item.id as typeof role);
                          setJogoAtivo(null);
                          setChatHistory([]);
                          setErroIa(null);
                          setScreen("app");
                        }}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl py-2.5 font-bold transition ${
                          active
                            ? "bg-[#5A94D4] text-white shadow-md ring-2 ring-[#EAF2FB]"
                            : "bg-white/10 text-[#EAF2FB]/80 hover:bg-white/15"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/70">
                  2. Criança / Família em Simulação
                </p>
                <select
                  value={selectedAlunoId}
                  onChange={(e) => {
                    setSelectedAlunoId(e.target.value);
                    setEscolaAlunoExpandidoId(e.target.value);
                    setJogoAtivo(null);
                    setBateriaNivel(null);
                    setBateriaFeedback(null);
                    setChatHistory([]);
                    setErroIa(null);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#121C2E] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#5A94D4]"
                >
                  {alunosLocais.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome} ({calcularIdadeTexto(a.data_nascimento, a.ano_escolar)})
                    </option>
                  ))}
                </select>
                {irmaosDaFamilia.length > 1 && (
                  <p className="mt-1.5 text-[10px] text-[#E9A80B]">
                    ★ {familiaAtualNome}: {irmaosDaFamilia.length} irmãos vinculados (aparecem juntos na aba Pais!).
                  </p>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/70">
                  3. Fluxo de Entrada
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScreen("splash")}
                    className="cursor-pointer rounded-xl bg-white/10 py-2 font-bold text-[#EAF2FB] hover:bg-white/20"
                  >
                    Ver Splash
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen("login")}
                    className="cursor-pointer rounded-xl bg-white/10 py-2 font-bold text-[#EAF2FB] hover:bg-white/20"
                  >
                    Tela Login
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* ====================================================================
            MOLDURA DO CELULAR (395px x 812px) — PALETA OFICIAL DA MARCA
           ==================================================================== */}
        <div className="relative flex h-[812px] w-full max-w-[395px] flex-col overflow-hidden rounded-[44px] border-[10px] border-[#0E1522] bg-[#EAF2FB] shadow-2xl">
          {/* Status Bar */}
          <div
            className={`flex h-9 shrink-0 items-center justify-between px-6 text-[11px] font-bold ${
              screen === "splash" || screen === "login"
                ? "bg-[#EAF2FB] text-[#1F3F7A]"
                : "bg-[#1F3F7A] text-white"
            }`}
          >
            <span>14:58</span>
            <div className="h-4 w-24 rounded-full bg-black/80" />
            <span>5G • 94%</span>
          </div>

          {/* ==================================================================
              SPLASH SCREEN
             ================================================================== */}
          {screen === "splash" && (
            <div
              className="relative flex flex-1 flex-col items-center justify-between px-6 py-12 text-[#1F3F7A]"
              style={{
                background: "linear-gradient(180deg, #EAF2FB 0%, #FFFFFF 55%, #EAF2FB 100%)",
              }}
            >
              <div className="flex w-full justify-end">
                <button
                  type="button"
                  onClick={() => setScreen("login")}
                  className="cursor-pointer rounded-full border border-[#5A94D4]/30 bg-white/90 px-3 py-1 text-[11px] font-bold text-[#1F3F7A]"
                >
                  Pular →
                </button>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="vertice-pulse-soft mb-3">
                  <VerticeLogo variant="plain" size="md" withSlogan />
                </div>
                <p className="mt-1 max-w-[260px] text-xs font-semibold leading-relaxed text-[#1F3F7A]">
                  Plano individualizado conectando família, escola, especialistas e o protagonismo da criança.
                </p>
              </div>
              <div className="w-full space-y-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#5A94D4]/20">
                  <div
                    className="vertice-splash-bar h-full rounded-full"
                    style={{
                      background: "linear-gradient(90deg, #5A94D4 0%, #A99BE8 75%, #E9A80B 100%)",
                    }}
                  />
                </div>
                <p className="text-center text-[10px] font-bold tracking-wide text-[#1F3F7A]/75">
                  Preparando ambiente seguro • LGPD Art. 14
                </p>
              </div>
            </div>
          )}

          {/* ==================================================================
              LOGIN MOBILE
             ================================================================== */}
          {screen === "login" && (
            <div className="flex flex-1 flex-col justify-between bg-[#EAF2FB] px-6 py-8 text-[#1F3F7A]">
              <div className="flex flex-col items-center text-center">
                <VerticeLogo variant="plain" size="md" className="mb-1" />
                <h2 className="text-lg font-extrabold text-[#1F3F7A]">Acesse sua conta</h2>
                <p className="mt-1 text-xs font-medium text-[#1F3F7A]/80">
                  Escolha seu perfil para entrar no aplicativo Vértice.
                </p>
              </div>
              <div className="space-y-3 rounded-3xl border border-[#5A94D4]/25 bg-white p-5 shadow-sm">
                {[
                  { id: "pai", title: familiaAtualNome, desc: "Filhos, metas em família e rotina em casa" },
                  { id: "professor", title: "Escola / Professor (AEE)", desc: "Lista de alunos, check-in rápido e provas BNCC" },
                  { id: "aluno", title: `Espaço de ${primeiroNomeAluno}`, desc: "Estrelas, medalhas, jogos e ajudante" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setRole(opt.id as typeof role);
                      setScreen("app");
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/60 p-3.5 text-left transition hover:border-[#1F3F7A] hover:bg-[#EAF2FB]"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-[#1F3F7A]">{opt.title}</p>
                      <p className="text-[11px] text-[#1F3F7A]/75">{opt.desc}</p>
                    </div>
                    <span className="rounded-xl bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white">
                      Entrar
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-center text-[10px] font-semibold text-[#1F3F7A]/70">
                Conectado como {userEmail} • Proteção LGPD Art. 14
              </p>
            </div>
          )}

          {/* ==================================================================
              APP PRINCIPAL (ALUNO | ESCOLA | PAIS)
             ================================================================== */}
          {screen === "app" && (
            <>
              {role === "aluno" && jogoAtivo ? (
                <MiniJogoMemoria
                  jogo={jogoAtivo}
                  alunoId={alunoAtual?.id || ""}
                  alunoNome={primeiroNomeAluno}
                  onClose={() => setJogoAtivo(null)}
                  onCompleted={(jogoId, novasFeitas) => {
                    setJogosLocais((prev) =>
                      prev.map((j) =>
                        j.id === jogoId ? { ...j, sessoes_semanais_feitas: novasFeitas } : j
                      )
                    );
                  }}
                />
              ) : (
                <>
                  {/* ==========================================================
                      VISÃO 1 — ALUNO (5 ESTRELAS + MEDALHAS + BATERIA + JOGOS)
                     ========================================================== */}
                  {role === "aluno" && (
                    <div className="flex flex-1 flex-col overflow-hidden bg-[#EAF2FB]">
                      {/* HEADER ACOLHEDOR: IDADE + INTERESSES (ZERO DIAGNÓSTICO) */}
                      <header
                        className="shrink-0 px-5 pt-3 pb-4 text-white"
                        style={{
                          background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {alunoAtual?.foto_url ? (
                              <img
                                src={alunoAtual.foto_url}
                                alt={primeiroNomeAluno}
                                className="h-11 w-11 rounded-full border-2 border-white/60 object-cover shadow-xs"
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/40 bg-white/20 text-sm font-extrabold text-white">
                                {iniciaisNome(primeiroNomeAluno)}
                              </div>
                            )}
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                                Vértice • Meu Espaço
                              </p>
                              <h2 className="text-lg font-extrabold leading-tight text-white">
                                Oi, {primeiroNomeAluno}!
                              </h2>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => (isMaster ? setScreen("login") : handleSignOut())}
                            title="Sair / Trocar perfil"
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                          >
                            <LogOut className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Sub-card acolhedor: Ano + Idade + Interesses Favoritos */}
                        <div className="mt-3 rounded-2xl border border-white/20 bg-white/15 px-3.5 py-2.5 backdrop-blur-xs">
                          <p className="text-xs font-extrabold text-white">
                            {alunoAtual?.ano_escolar ? `${alunoAtual.ano_escolar} • ` : ""}
                            {idadeTextoAluno}
                            {faixaInteressesAluno ? ` • ${faixaInteressesAluno}` : ""}
                          </p>

                          {/* 5 Estrelas visuais + Medalha + Contador de Conquistas */}
                          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-[#1F3F7A] shadow-2xs">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((num) => {
                                const filled = num <= conquistasAluno.estrelas;
                                return (
                                  <Star
                                    key={num}
                                    className={`h-4 w-4 transition ${
                                      filled
                                        ? "fill-[#E9A80B] text-[#E9A80B] scale-105"
                                        : "fill-[#EAF2FB] text-[#5A94D4]/40"
                                    }`}
                                  />
                                );
                              })}
                              <span className="ml-1 text-[11px] font-extrabold text-[#1F3F7A]">
                                {conquistasAluno.estrelas}/5
                              </span>
                            </div>

                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                              <Medal
                                className="h-3.5 w-3.5"
                                style={{ color: conquistasAluno.corMedalha }}
                              />
                              {conquistasAluno.medalha}
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-[#EAF2FB]">
                            <span className="leading-snug">{conquistasAluno.incentivo}</span>
                            <span className="ml-2 shrink-0 rounded-full bg-white/20 px-2 py-0.5 font-extrabold text-white">
                              {conquistasAluno.totalFeitas}{" "}
                              {conquistasAluno.totalFeitas === 1 ? "conquista" : "conquistas"}
                            </span>
                          </div>
                        </div>
                      </header>

                      {/* MIOLO DO ALUNO */}
                      <main className="vertice-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4">
                        {alunoTab === "missoes" && (
                          <>
                            {/* BARRINHA COM OS 3 BOTÕES DA BATERIA */}
                            <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-3.5 shadow-2xs">
                              <div className="mb-2 flex items-center justify-between">
                                <p className="text-xs font-extrabold text-[#1F3F7A]">
                                  Como está sua bateria agora?
                                </p>
                                <span className="text-[10px] font-bold text-[#5A94D4]">
                                  Toque para avisar
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                {[
                                  { id: "cheia", label: "Cheia", sub: "Com energia", icon: BatteryCharging, accent: "#5A94D4" },
                                  { id: "metade", label: "Metade", sub: "Sem pressa", icon: BatteryMedium, accent: "#A99BE8" },
                                  { id: "baixa", label: "Baixa", sub: "Pausa calma", icon: BatteryLow, accent: "#E9A80B" },
                                ].map((b) => {
                                  const Icon = b.icon;
                                  const selected = bateriaNivel === b.id;
                                  return (
                                    <button
                                      key={b.id}
                                      type="button"
                                      onClick={() => handleRegistrarBateria(b.id as "cheia" | "metade" | "baixa")}
                                      className={`flex cursor-pointer flex-col items-center rounded-xl border-2 px-2 py-2 text-center transition active:scale-95 ${
                                        selected
                                          ? "border-[#1F3F7A] bg-[#EAF2FB] shadow-2xs"
                                          : "border-[#5A94D4]/20 bg-[#EAF2FB]/40 hover:bg-[#EAF2FB]"
                                      }`}
                                    >
                                      <Icon className="h-5 w-5" style={{ color: selected ? "#1F3F7A" : b.accent }} />
                                      <span className="mt-1 text-xs font-extrabold text-[#1F3F7A]">{b.label}</span>
                                      <span className="text-[10px] font-medium text-[#1F3F7A]/70">{b.sub}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              {bateriaFeedback && (
                                <p className="mt-2.5 rounded-xl border border-[#A99BE8]/40 bg-[#EAF2FB] px-3 py-2 text-[11px] font-bold text-[#1F3F7A]">
                                  {bateriaFeedback}
                                </p>
                              )}
                            </section>

                            {/* CONVITE DO AJUDANTE */}
                            <section className="rounded-2xl border border-[#A99BE8]/60 bg-white p-4 shadow-2xs">
                              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F3F7A]">
                                <Sparkles className="h-4 w-4 text-[#E9A80B]" />
                                <span>Convite do seu Ajudante Vértice</span>
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-[#1F3F7A]/85">
                                Oi, {primeiroNomeAluno}! Que tal 5 minutinhos de brincadeira de{" "}
                                <strong>
                                  {(alunoAtual?.forcas_hiperfocos && alunoAtual.forcas_hiperfocos[0]) || "descobertas"}
                                </strong>
                                ? Sem barulho alto e sem pressa!
                              </p>
                            </section>

                            {/* MINHAS MISSÕES DA SEMANA */}
                            <section className="space-y-3">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                                  Minhas Missões da Semana
                                </h3>
                                <span className="text-[11px] font-bold text-[#5A94D4]">
                                  {missoesAluno.length} {missoesAluno.length === 1 ? "missão" : "missões"}
                                </span>
                              </div>

                              {missoesAluno.length === 0 ? (
                                <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-5 text-center text-xs text-[#1F3F7A]/80">
                                  Nenhuma missão obrigatória hoje! Explore a aba <strong>Jogos</strong> aqui embaixo!
                                </div>
                              ) : (
                                missoesAluno.map((m) => {
                                  const meta = Math.max(1, Number(m.sessoes_semanais_meta || 1));
                                  const feitasRaw = Number(m.sessoes_semanais_feitas || 0);
                                  const concluida = feitasRaw >= meta;
                                  const bonus = Math.max(0, feitasRaw - meta);
                                  const feitasExibidas = Math.min(feitasRaw, meta);

                                  return (
                                    <div
                                      key={m.id}
                                      className={`rounded-2xl border-2 bg-white p-4 shadow-2xs transition ${
                                        concluida ? "border-[#E9A80B]/70" : "border-[#5A94D4]/25"
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[11px] font-bold text-[#1F3F7A]">
                                          {m.duracao_minutos || 5} min
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                          {bonus > 0 && (
                                            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#E9A80B] bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                              <Star className="h-3 w-3 fill-[#E9A80B] text-[#E9A80B]" />
                                              +{bonus} bônus
                                            </span>
                                          )}
                                          <span className="text-xs font-extrabold text-[#1F3F7A]">
                                            {concluida
                                              ? `✓ ${feitasExibidas}/${meta} concluídas`
                                              : `${feitasExibidas}/${meta} feitas`}
                                          </span>
                                        </div>
                                      </div>

                                      <h4 className="mt-2 text-base font-extrabold text-[#1F3F7A]">
                                        {m.titulo_personalizado}
                                      </h4>
                                      {m.descricao_cognitiva && (
                                        <p className="mt-1 text-xs text-[#1F3F7A]/75">{m.descricao_cognitiva}</p>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => setJogoAtivo(m)}
                                        className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold transition active:scale-[0.98] ${
                                          concluida
                                            ? "border-2 border-[#1F3F7A] bg-[#EAF2FB] text-[#1F3F7A] hover:bg-white"
                                            : "bg-[#1F3F7A] text-white shadow-xs hover:opacity-95"
                                        }`}
                                      >
                                        <Play className="h-3.5 w-3.5 fill-current" />
                                        {concluida ? "Jogar de novo (Bônus)" : "Começar Agora"}
                                      </button>
                                    </div>
                                  );
                                })
                              )}
                            </section>
                          </>
                        )}

                        {alunoTab === "jogos" && (
                          <div className="space-y-4">
                            <section className="rounded-2xl border border-[#A99BE8]/60 bg-white p-4 shadow-2xs">
                              <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-[#5A94D4]">
                                  <Award className="h-4 w-4" />
                                </div>
                                <div>
                                  <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                                    Jogos &amp; Atividades Livres
                                  </h3>
                                  <p className="text-[11px] text-[#1F3F7A]/75">
                                    Validados pela Dra. Helena para você passar o tempo e treinar suas habilidades!
                                  </p>
                                </div>
                              </div>
                            </section>

                            {tempoLivreAtribuidos.length > 0 && (
                              <section className="space-y-2.5">
                                <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                  Liberados para você ({tempoLivreAtribuidos.length})
                                </h4>
                                {tempoLivreAtribuidos.map((j) => {
                                  const urlExt = j.config_calibragem?.url_externa;
                                  return (
                                    <div key={j.id} className="rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                          <ShieldCheck className="h-3 w-3 text-[#5A94D4]" />
                                          Validado • Tempo Livre
                                        </span>
                                        <span className="text-[11px] font-bold text-[#1F3F7A]/70">
                                          ~{j.duracao_minutos || 5} min
                                        </span>
                                      </div>
                                      <h5 className="mt-2 text-sm font-extrabold text-[#1F3F7A]">{j.titulo_personalizado}</h5>
                                      {j.descricao_cognitiva && (
                                        <p className="mt-1 rounded-xl bg-[#EAF2FB]/70 px-3 py-1.5 text-[11px] font-semibold text-[#1F3F7A]">
                                          Estimula: {j.descricao_cognitiva}
                                        </p>
                                      )}
                                      {urlExt ? (
                                        <a
                                          href={urlExt}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#1F3F7A] py-2.5 text-xs font-extrabold text-white"
                                        >
                                          Abrir Jogo Interativo
                                          <ExternalLink className="h-3.5 w-3.5" />
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setJogoAtivo(j)}
                                          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#1F3F7A] py-2.5 text-xs font-extrabold text-white"
                                        >
                                          <Play className="h-3.5 w-3.5 fill-current" />
                                          Brincar Agora
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </section>
                            )}

                            <section className="space-y-2.5">
                              <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                Passar o Tempo &amp; Explorar ({catalogoTempoLivreValidado.jogos.length})
                              </h4>
                              {catalogoTempoLivreValidado.jogos.map((bj: any) => (
                                <div key={bj.id} className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="rounded-full bg-[#A99BE8]/25 px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                      {bj.categoria}
                                    </span>
                                    {bj.matchInteresse && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                        <Star className="h-3 w-3 fill-[#E9A80B] text-[#E9A80B]" />
                                        Combina com você
                                      </span>
                                    )}
                                  </div>
                                  <h5 className="mt-1.5 text-sm font-extrabold text-[#1F3F7A]">{bj.titulo}</h5>
                                  {bj.funcoes_cognitivas && (
                                    <p className="mt-1 text-[11px] font-semibold text-[#1F3F7A]/80">
                                      <strong>Competência:</strong> {bj.funcoes_cognitivas}
                                    </p>
                                  )}
                                  {bj.url_externa ? (
                                    <a
                                      href={bj.url_externa}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#1F3F7A]/25 bg-[#EAF2FB] py-2.5 text-xs font-extrabold text-[#1F3F7A]"
                                    >
                                      Abrir Atividade ({bj.provedor || "Externo"})
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setJogoAtivo({
                                          id: `cat-${bj.id}`,
                                          titulo_personalizado: bj.titulo,
                                          descricao_cognitiva: bj.funcoes_cognitivas || bj.descricao,
                                          sessoes_semanais_meta: 1,
                                          sessoes_semanais_feitas: 0,
                                          modo_uso: "tempo_livre",
                                          config_calibragem: {
                                            tema: (alunoAtual?.forcas_hiperfocos && alunoAtual.forcas_hiperfocos[0]) || bj.titulo,
                                          },
                                        })
                                      }
                                      className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#1F3F7A]/25 bg-[#EAF2FB] py-2.5 text-xs font-extrabold text-[#1F3F7A]"
                                    >
                                      <Play className="h-3.5 w-3.5 fill-current" />
                                      Jogar sem compromisso
                                    </button>
                                  )}
                                </div>
                              ))}
                            </section>
                          </div>
                        )}

                        {alunoTab === "ia" && (
                          <div className="space-y-3">
                            <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                              <p className="text-xs font-extrabold text-[#1F3F7A]">Conversar com seu Ajudante Vértice</p>
                              <div className="mt-2.5 flex flex-col gap-1.5">
                                {sugestoesChat.map((sug) => (
                                  <button
                                    key={sug}
                                    type="button"
                                    onClick={() => enviarPerguntaIa(sug)}
                                    className="cursor-pointer rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/70 px-3 py-2 text-left text-[11px] font-semibold text-[#1F3F7A]"
                                  >
                                    {sug}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user"
                                    ? "ml-6 bg-[#1F3F7A] font-semibold text-white"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {item.text}
                              </div>
                            ))}
                            {erroIa && (
                              <IaBusyAlert
                                compact
                                rawError={erroIa}
                                retrying={loadingIa}
                                onRetry={() => {
                                  if (ultimaMensagemErro) enviarPerguntaIa(ultimaMensagemErro);
                                }}
                              />
                            )}
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                enviarPerguntaIa(chatMsg);
                              }}
                              className="flex gap-2"
                            >
                              <input
                                value={chatMsg}
                                onChange={(e) => setChatMsg(e.target.value)}
                                placeholder="Escreva aqui..."
                                className="flex-1 rounded-2xl border border-[#5A94D4]/35 bg-white px-3.5 py-2.5 text-xs text-[#1F3F7A]"
                              />
                              <button
                                type="submit"
                                disabled={loadingIa}
                                className="cursor-pointer rounded-2xl bg-[#1F3F7A] px-4 py-2.5 text-xs font-extrabold text-white"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          </div>
                        )}
                      </main>

                      {/* BARRA INFERIOR ALUNO: MISSÕES | JOGOS | AJUDANTE IA */}
                      <nav className="grid h-16 shrink-0 grid-cols-3 border-t border-[#5A94D4]/20 bg-white px-2">
                        {[
                          { id: "missoes", label: "Missões", icon: Star },
                          { id: "jogos", label: "Jogos", icon: Gamepad2 },
                          { id: "ia", label: "Ajudante IA", icon: Sparkles },
                        ].map((tab) => {
                          const Icon = tab.icon;
                          const active = alunoTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setAlunoTab(tab.id as typeof alunoTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-extrabold ${
                                active ? "text-[#1F3F7A]" : "text-[#1F3F7A]/55"
                              }`}
                            >
                              <div
                                className={`flex h-7 w-11 items-center justify-center rounded-full ${
                                  active ? "bg-[#EAF2FB] text-[#5A94D4]" : ""
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  )}

                  {/* ==========================================================
                      VISÃO 2 — ESCOLA / PROFESSOR (LISTA EXPANSÍVEL + CHECK-IN + UPLOAD PDF/FOTO)
                     ========================================================== */}
                  {role === "professor" && (
                    <div className="relative flex flex-1 flex-col overflow-hidden bg-[#EAF2FB]">
                      <header
                        className="shrink-0 px-5 pt-3 pb-4 text-white"
                        style={{
                          background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                              Portal da Escola • Professor / AEE
                            </p>
                            <h2 className="mt-0.5 text-lg font-extrabold text-white">
                              Minha Turma Vértice ({alunosLocais.length})
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => (isMaster ? setScreen("login") : handleSignOut())}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white"
                          >
                            <LogOut className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#EAF2FB]">
                          Toque em um aluno para marcar presença, rotina do dia ou enviar atividade BNCC.
                        </p>
                      </header>

                      <main className="vertice-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
                        {/* ABA 1 ESCOLA: LISTA EXPANSÍVEL DE ALUNOS DO PROFESSOR */}
                        {escolaTab === "alunos" && (
                          <div className="space-y-2.5">
                            {alunosLocais.map((al) => {
                              const aberto = escolaAlunoExpandidoId === al.id;
                              const tagsHoje = escolaCheckinsHoje[al.id] || [];
                              const idade = calcularIdadeTexto(al.data_nascimento, al.ano_escolar);
                              const guiaAee = obterGuiaAeeAluno(al);

                              return (
                                <div
                                  key={al.id}
                                  className={`overflow-hidden rounded-2xl border-2 bg-white shadow-2xs transition ${
                                    aberto ? "border-[#5A94D4]" : "border-[#5A94D4]/20"
                                  }`}
                                >
                                  {/* Cabeçalho clicável da caixinha do aluno */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAlunoId(al.id);
                                      setEscolaAlunoExpandidoId(aberto ? null : al.id);
                                    }}
                                    className="flex w-full cursor-pointer items-center justify-between gap-2.5 p-3.5 text-left"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      {al.foto_url ? (
                                        <img
                                          src={al.foto_url}
                                          alt={al.nome}
                                          className="h-10 w-10 shrink-0 rounded-full object-cover border border-[#5A94D4]/30"
                                        />
                                      ) : (
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-xs font-extrabold text-[#1F3F7A]">
                                          {iniciaisNome(al.nome)}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-extrabold text-[#1F3F7A]">
                                          {al.nome}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <p className="text-[11px] font-medium text-[#1F3F7A]/70">
                                            {al.ano_escolar || "Turma"} • {idade}
                                          </p>
                                          {al.usa_caa && (
                                            <span className="rounded-full bg-[#A99BE8]/30 px-1.5 py-0.5 text-[9px] font-extrabold text-[#1F3F7A]">
                                              CAA
                                            </span>
                                          )}
                                          <span className="rounded-full bg-[#EAF2FB] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1F3F7A]">
                                            Guia AEE
                                          </span>
                                        </div>
                                        {tagsHoje.length > 0 && (
                                          <div className="mt-1 flex flex-wrap gap-1">
                                            {tagsHoje.map((tg) => (
                                              <span
                                                key={tg}
                                                className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[9px] font-extrabold text-[#1F3F7A]"
                                              >
                                                ✓ {tg}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <ChevronDown
                                      className={`h-4 w-4 shrink-0 text-[#5A94D4] transition-transform ${
                                        aberto ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>

                                  {/* Conteúdo expandido da caixinha do aluno */}
                                  {aberto && (
                                    <div className="border-t border-[#EAF2FB] bg-[#EAF2FB]/45 p-3.5 space-y-3">
                                      {/* CAMADA 1: RESUMO GLANCEABLE DE RESTRIÇÕES & AEE (TOCA PARA ABRIR FICHA COMPLETA) */}
                                      <button
                                        type="button"
                                        onClick={() => setEscolaSheetAeeAluno(al)}
                                        className="w-full cursor-pointer rounded-xl border border-[#A99BE8]/65 bg-white p-3 text-left shadow-2xs transition hover:border-[#1F3F7A] active:scale-[0.99]"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                            <ClipboardList className="h-3.5 w-3.5 text-[#5A94D4]" />
                                            Restrições &amp; Guia AEE
                                          </span>
                                          <span className="text-[10px] font-extrabold text-[#5A94D4]">
                                            Ver ficha →
                                          </span>
                                        </div>

                                        {/* Pílulas rápidas de atenção (máx 3) */}
                                        <div className="mt-1.5 flex flex-wrap gap-1">
                                          {guiaAee.chips.map((chip) => (
                                            <span
                                              key={chip}
                                              className="inline-flex items-center gap-1 rounded-full border border-[#E9A80B]/60 bg-[#EAF2FB]/70 px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]"
                                            >
                                              <span className="h-1.5 w-1.5 rounded-full bg-[#E9A80B]" />
                                              {chip}
                                            </span>
                                          ))}
                                        </div>

                                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-[#1F3F7A]/80">
                                          <strong>AEE:</strong> {guiaAee.resumoPrincipal}
                                        </p>
                                      </button>

                                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                        Registro Rápido de Hoje
                                      </p>

                                      <div className="grid grid-cols-2 gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCheckinRapidoEscola(
                                              al,
                                              "Presente",
                                              `Presença confirmada na escola hoje (${new Date().toLocaleDateString("pt-BR")}).`
                                            )
                                          }
                                          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/30 bg-white px-2.5 py-2.5 text-[11px] font-extrabold text-[#1F3F7A] transition hover:bg-[#EAF2FB] active:scale-95"
                                        >
                                          <UserCheck className="h-4 w-4 text-[#5A94D4]" />
                                          Veio hoje
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCheckinRapidoEscola(
                                              al,
                                              "Comportou bem",
                                              "Dia escolar tranquilo: boa participação e colaboração nas atividades em sala."
                                            )
                                          }
                                          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/30 bg-white px-2.5 py-2.5 text-[11px] font-extrabold text-[#1F3F7A] transition hover:bg-[#EAF2FB] active:scale-95"
                                        >
                                          <ThumbsUp className="h-4 w-4 text-[#5A94D4]" />
                                          Comportou bem
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEscolaRelatoTexto("");
                                            setEscolaSheetRelato({
                                              aluno: al,
                                              humor: "neutro",
                                              prefixo: "[Apoio em sala]",
                                              titulo: `Apoio em sala — ${al.nome.split(" ")[0]}`,
                                            });
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#A99BE8]/60 bg-white px-2.5 py-2.5 text-[11px] font-extrabold text-[#1F3F7A] transition hover:bg-[#A99BE8]/15 active:scale-95"
                                        >
                                          <HandHelping className="h-4 w-4 text-[#A99BE8]" />
                                          Precisou apoio
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEscolaRelatoTexto("");
                                            setEscolaSheetRelato({
                                              aluno: al,
                                              humor: "alerta",
                                              prefixo: "[Crise / Ocorrência escolar]",
                                              titulo: `Relatar Crise — ${al.nome.split(" ")[0]}`,
                                            });
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E9A80B]/70 bg-white px-2.5 py-2.5 text-[11px] font-extrabold text-[#1F3F7A] transition hover:bg-amber-50 active:scale-95"
                                        >
                                          <AlertTriangle className="h-4 w-4 text-[#E9A80B]" />
                                          Teve crise
                                        </button>
                                      </div>

                                      {/* Atalhos diretos para BNCC/PDF e Apoio IA desse aluno */}
                                      <div className="flex gap-2 pt-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedAlunoId(al.id);
                                            setEscolaTab("bncc");
                                          }}
                                          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white"
                                        >
                                          <FileUp className="h-3.5 w-3.5" />
                                          BNCC / Enviar PDF
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedAlunoId(al.id);
                                            setChatHistory([]);
                                            setEscolaTab("ia");
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#1F3F7A]/25 bg-white px-3 py-2 text-[11px] font-extrabold text-[#1F3F7A]"
                                        >
                                          <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
                                          IA
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* ABA 2 ESCOLA: BNCC / ADAPTAÇÕES DUA + ENVIAR PDF OU TIRAR FOTO */}
                        {escolaTab === "bncc" && (
                          <div className="space-y-3.5">
                            {/* Seletor rápido de qual aluno está enviando + atalho Guia AEE */}
                            <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <label className="block text-[10px] font-extrabold uppercase text-[#5A94D4]">
                                  Aluno selecionado
                                </label>
                                {alunoAtual && (
                                  <button
                                    type="button"
                                    onClick={() => setEscolaSheetAeeAluno(alunoAtual)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4] hover:text-white"
                                  >
                                    <ClipboardList className="h-3 w-3" />
                                    Ver Guia AEE
                                  </button>
                                )}
                              </div>
                              <select
                                value={selectedAlunoId}
                                onChange={(e) => setSelectedAlunoId(e.target.value)}
                                className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/50 px-3 py-2 text-xs font-extrabold text-[#1F3F7A]"
                              >
                                {alunosLocais.map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.nome} ({a.ano_escolar})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Card Enviar PDF ou Tirar Foto (Atividade / Prova BNCC) */}
                            <section className="rounded-2xl border-2 border-[#5A94D4]/40 bg-white p-4 shadow-2xs space-y-3">
                              <div>
                                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                  Enviar Atividade ou Prova (BNCC)
                                </h3>
                                <p className="mt-0.5 text-[11px] text-[#1F3F7A]/75">
                                  Tire uma foto da folha ou anexe o PDF para adaptação DUA e arquivamento seguro.
                                </p>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={bnccMateria}
                                  onChange={(e) => setBnccMateria(e.target.value)}
                                  className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/40 px-2.5 py-2 text-xs font-bold text-[#1F3F7A]"
                                >
                                  {["Português", "Matemática", "História", "Ciências", "Geografia", "Artes", "Prova Bimestral"].map((m) => (
                                    <option key={m}>{m}</option>
                                  ))}
                                </select>
                                <input
                                  value={bnccTitulo}
                                  onChange={(e) => setBnccTitulo(e.target.value)}
                                  placeholder="Título (opcional)"
                                  className="rounded-xl border border-[#5A94D4]/30 px-2.5 py-2 text-xs text-[#1F3F7A]"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  disabled={enviandoArquivo}
                                  onClick={() => cameraBnccRef.current?.click()}
                                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-xs font-extrabold text-white transition hover:opacity-95 disabled:opacity-60"
                                >
                                  <Camera className="h-4 w-4" />
                                  {enviandoArquivo ? "Enviando..." : "Tirar Foto"}
                                </button>
                                <button
                                  type="button"
                                  disabled={enviandoArquivo}
                                  onClick={() => pdfBnccRef.current?.click()}
                                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#1F3F7A] bg-[#EAF2FB] py-2.5 text-xs font-extrabold text-[#1F3F7A] transition hover:bg-white disabled:opacity-60"
                                >
                                  <FileUp className="h-4 w-4" />
                                  Enviar PDF
                                </button>
                              </div>
                            </section>

                            {/* Lista de Atividades & Adaptações DUA do aluno */}
                            <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                Atividades &amp; Adaptações DUA ({bnccDoAluno.length})
                              </h3>
                              <div className="mt-2.5 space-y-2.5">
                                {bnccDoAluno.length === 0 ? (
                                  <p className="text-xs text-[#1F3F7A]/70">
                                    Nenhuma atividade enviada ainda para {primeiroNomeAluno}.
                                  </p>
                                ) : (
                                  bnccDoAluno.slice(0, 6).map((b) => (
                                    <div key={b.id} className="rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/60 p-3 text-xs">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                          {b.materia}
                                        </span>
                                        {b.url_original && (
                                          <a
                                            href={b.url_original}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#1F3F7A] hover:underline"
                                          >
                                            <FileText className="h-3 w-3 text-[#5A94D4]" />
                                            Abrir anexo
                                          </a>
                                        )}
                                      </div>
                                      <p className="mt-1 font-extrabold text-[#1F3F7A]">{b.titulo}</p>
                                      {b.notas_adaptacao_ia && (
                                        <p className="mt-1 text-[11px] text-[#1F3F7A]/80">{b.notas_adaptacao_ia}</p>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>
                            </section>
                          </div>
                        )}

                        {/* ABA 3 ESCOLA: APOIO IA DUA */}
                        {escolaTab === "ia" && (
                          <div className="space-y-3">
                            <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                              <p className="text-xs font-extrabold text-[#1F3F7A]">
                                Apoio Pedagógico DUA — {primeiroNomeAluno}
                              </p>
                              <div className="mt-2.5 flex flex-col gap-1.5">
                                {sugestoesChat.map((sug) => (
                                  <button
                                    key={sug}
                                    type="button"
                                    onClick={() => enviarPerguntaIa(sug)}
                                    className="cursor-pointer rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/70 px-3 py-2 text-left text-[11px] font-semibold text-[#1F3F7A]"
                                  >
                                    {sug}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user"
                                    ? "ml-6 bg-[#1F3F7A] font-semibold text-white"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {item.text}
                              </div>
                            ))}
                            {erroIa && (
                              <IaBusyAlert
                                compact
                                rawError={erroIa}
                                retrying={loadingIa}
                                onRetry={() => {
                                  if (ultimaMensagemErro) enviarPerguntaIa(ultimaMensagemErro);
                                }}
                              />
                            )}
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                enviarPerguntaIa(chatMsg);
                              }}
                              className="flex gap-2"
                            >
                              <input
                                value={chatMsg}
                                onChange={(e) => setChatMsg(e.target.value)}
                                placeholder="Pergunte sobre adaptação em sala..."
                                className="flex-1 rounded-2xl border border-[#5A94D4]/35 bg-white px-3.5 py-2.5 text-xs text-[#1F3F7A]"
                              />
                              <button
                                type="submit"
                                disabled={loadingIa}
                                className="cursor-pointer rounded-2xl bg-[#1F3F7A] px-4 py-2.5 text-xs font-extrabold text-white"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          </div>
                        )}
                      </main>

                      {/* SHEET INTERNO: RELATO DE CRISE OU APOIO (ABERTO PELO BOTÃO DA CAIXINHA DO ALUNO) */}
                      {escolaSheetRelato && (
                        <div className="absolute inset-0 z-30 flex items-end bg-black/45 p-3">
                          <div className="w-full rounded-3xl bg-white p-5 shadow-2xl">
                            <div className="mb-3 flex items-center justify-between">
                              <h4 className="text-sm font-extrabold text-[#1F3F7A]">
                                {escolaSheetRelato.titulo}
                              </h4>
                              <button
                                type="button"
                                onClick={() => setEscolaSheetRelato(null)}
                                className="cursor-pointer rounded-full p-1 text-[#1F3F7A]/60 hover:bg-[#EAF2FB]"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <form onSubmit={handleSalvarRelatoEscolaSheet} className="space-y-3 text-xs">
                              <p className="text-[11px] text-[#1F3F7A]/75">
                                Descreva rapidamente o que aconteceu antes e o que ajudou (chega direto no prontuário da Dra. Helena):
                              </p>
                              <textarea
                                required
                                rows={4}
                                value={escolaRelatoTexto}
                                onChange={(e) => setEscolaRelatoTexto(e.target.value)}
                                placeholder="Ex.: Barulho alto na troca de aula; oferecemos pausa no canto calmo e conseguiu retornar em 10 minutos."
                                className="w-full rounded-2xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEscolaSheetRelato(null)}
                                  className="flex-1 cursor-pointer rounded-xl border border-[#5A94D4]/30 py-2.5 font-bold text-[#1F3F7A]"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="submit"
                                  disabled={salvandoRelato}
                                  className="flex-1 cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-extrabold text-white"
                                >
                                  {salvandoRelato ? "Enviando..." : "Salvar Relato"}
                                </button>
                              </div>
                            </form>
                          </div>
                        </div>
                      )}

                      {/* SHEET INTERNO 2: GUIA RÁPIDO AEE & RESTRIÇÕES DO ALUNO (LGPD ART. 14) */}
                      {escolaSheetAeeAluno && (() => {
                        const guia = obterGuiaAeeAluno(escolaSheetAeeAluno);
                        const metasEscola = metas.filter(
                          (mt) =>
                            mt.aluno_id === escolaSheetAeeAluno.id &&
                            (!mt.ambiente || mt.ambiente === "escola" || mt.ambiente === "ambos")
                        );
                        const metasFallback =
                          metasEscola.length > 0
                            ? metasEscola
                            : metas.filter((mt) => mt.aluno_id === escolaSheetAeeAluno.id).slice(0, 3);

                        return (
                          <div className="absolute inset-0 z-30 flex items-end bg-black/50 p-2.5">
                            <div className="flex max-h-[84%] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
                              {/* Cabeçalho fixo do Sheet */}
                              <div className="flex items-center justify-between border-b border-[#EAF2FB] bg-[#EAF2FB]/80 px-5 py-3.5">
                                <div className="min-w-0">
                                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
                                    Guia Rápido em Sala • AEE / DUA
                                  </p>
                                  <h4 className="truncate text-sm font-extrabold text-[#1F3F7A]">
                                    {escolaSheetAeeAluno.nome}
                                  </h4>
                                  <p className="text-[11px] font-semibold text-[#1F3F7A]/75">
                                    {escolaSheetAeeAluno.ano_escolar || "Turma"} •{" "}
                                    {calcularIdadeTexto(
                                      escolaSheetAeeAluno.data_nascimento,
                                      escolaSheetAeeAluno.ano_escolar
                                    )}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setEscolaSheetAeeAluno(null)}
                                  className="cursor-pointer rounded-full bg-white p-1.5 text-[#1F3F7A] shadow-2xs hover:bg-[#5A94D4] hover:text-white"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>

                              {/* Corpo rolável */}
                              <div className="vertice-scroll flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
                                {/* 1. RESTRIÇÕES & GATILHOS (O QUE EVITAR) */}
                                <section className="rounded-2xl border-2 border-[#E9A80B]/60 bg-white p-3.5">
                                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                    <ShieldAlert className="h-4 w-4 text-[#E9A80B]" />
                                    Restrições &amp; O que Evitar em Sala
                                  </div>
                                  <ul className="space-y-1.5">
                                    {guia.restricoes.map((item, idx) => (
                                      <li
                                        key={idx}
                                        className="flex items-start gap-2 rounded-xl bg-[#EAF2FB]/55 px-2.5 py-2 text-[11px] font-semibold leading-snug text-[#1F3F7A]"
                                      >
                                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E9A80B]" />
                                        <span>{item}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </section>

                                {/* 2. INDICAÇÕES DE AEE & ADAPTAÇÕES DUA */}
                                <section className="rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB]/60 p-3.5">
                                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                    <CheckCircle2 className="h-4 w-4 text-[#5A94D4]" />
                                    Indicações de AEE &amp; Adaptações DUA
                                  </div>
                                  <ul className="space-y-1.5">
                                    {guia.indicacoes.map((ind, idx) => (
                                      <li
                                        key={idx}
                                        className="flex items-start gap-2 rounded-xl bg-white px-2.5 py-2 text-[11px] font-semibold leading-snug text-[#1F3F7A] shadow-2xs"
                                      >
                                        <span className="mt-0.5 text-[#5A94D4] font-extrabold">✓</span>
                                        <span>{ind}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </section>

                                {/* 3. PLANO DE ACOLHIMENTO EM CRISE / SOBRECARGA */}
                                <section className="rounded-2xl border border-[#A99BE8]/70 bg-white p-3.5">
                                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                    <HeartHandshake className="h-4 w-4 text-[#A99BE8]" />
                                    Se houver sobrecarga ou crise
                                  </div>
                                  <p className="text-[11px] leading-relaxed font-medium text-[#1F3F7A]/85">
                                    {guia.planoAcolhimento}
                                  </p>
                                </section>

                                {/* 4. METAS ATIVAS NA ESCOLA */}
                                {metasFallback.length > 0 && (
                                  <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5">
                                    <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                      Metas Pedagógicas Ativas ({metasFallback.length})
                                    </p>
                                    <div className="space-y-1.5">
                                      {metasFallback.map((mt: any) => (
                                        <div
                                          key={mt.id}
                                          className="rounded-xl bg-[#EAF2FB]/60 px-3 py-2 text-[11px] text-[#1F3F7A]"
                                        >
                                          <p className="font-extrabold">{mt.titulo}</p>
                                          {mt.descricao && (
                                            <p className="mt-0.5 text-[10px] text-[#1F3F7A]/75">
                                              {mt.descricao}
                                            </p>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </section>
                                )}

                                {/* Selo de proteção LGPD Art. 14 */}
                                <div className="flex items-start gap-2 rounded-xl bg-[#EAF2FB] px-3 py-2 text-[10px] font-semibold text-[#1F3F7A]/80">
                                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5A94D4]" />
                                  <span>
                                    LGPD Art. 14: exibindo apenas barreiras funcionais e adaptações de AEE validadas pela profissional responsável (sem dados clínicos sigilosos).
                                  </span>
                                </div>
                              </div>

                              {/* Rodapé do Sheet */}
                              <div className="flex gap-2 border-t border-[#EAF2FB] bg-white px-4 py-3 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const al = escolaSheetAeeAluno;
                                    setEscolaSheetAeeAluno(null);
                                    setSelectedAlunoId(al.id);
                                    setChatHistory([]);
                                    setEscolaTab("ia");
                                  }}
                                  className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#1F3F7A]/25 bg-[#EAF2FB] py-2.5 font-extrabold text-[#1F3F7A]"
                                >
                                  <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
                                  Tirar dúvida com IA
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEscolaSheetAeeAluno(null)}
                                  className="flex-1 cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-extrabold text-white"
                                >
                                  Entendi
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* BARRA INFERIOR ESCOLA: MEUS ALUNOS | BNCC & PROVAS | APOIO IA */}
                      <nav className="grid h-16 shrink-0 grid-cols-3 border-t border-[#5A94D4]/20 bg-white px-2">
                        {[
                          { id: "alunos", label: "Meus Alunos", icon: Users },
                          { id: "bncc", label: "BNCC & PDFs", icon: BookOpen },
                          { id: "ia", label: "Apoio IA", icon: Sparkles },
                        ].map((tab) => {
                          const Icon = tab.icon;
                          const active = escolaTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setEscolaTab(tab.id as typeof escolaTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-extrabold ${
                                active ? "text-[#1F3F7A]" : "text-[#1F3F7A]/55"
                              }`}
                            >
                              <div
                                className={`flex h-7 w-11 items-center justify-center rounded-full ${
                                  active ? "bg-[#EAF2FB] text-[#5A94D4]" : ""
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  )}

                  {/* ==========================================================
                      VISÃO 3 — PAIS / FAMÍLIA (IRMÃOS + FOTO + METAS EM FAMÍLIA)
                     ========================================================== */}
                  {role === "pai" && (
                    <div className="relative flex flex-1 flex-col overflow-hidden bg-[#EAF2FB]">
                      <header
                        className="shrink-0 px-5 pt-3 pb-4 text-white"
                        style={{
                          background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                              Espaço da Família
                            </p>
                            <h2 className="mt-0.5 text-lg font-extrabold text-white">
                              {familiaAtualNome}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => (isMaster ? setScreen("login") : handleSignOut())}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white"
                          >
                            <LogOut className="h-4 w-4" />
                          </button>
                        </div>

                        {/* SELETOR NATIVO DE IRMÃOS (QUANDO A FAMÍLIA TEM 2+ FILHOS COM A MESMA PROFISSIONAL) */}
                        {irmaosDaFamilia.length > 1 ? (
                          <div className="mt-3">
                            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                              Seus filhos acompanhados ({irmaosDaFamilia.length}):
                            </p>
                            <div className="flex gap-2 overflow-x-auto pb-0.5">
                              {irmaosDaFamilia.map((irmao) => {
                                const ativo = irmao.id === alunoAtual?.id;
                                const pNome = (irmao.nome_preferido || irmao.nome).split(" ")[0];
                                return (
                                  <button
                                    key={irmao.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedAlunoId(irmao.id);
                                      setChatHistory([]);
                                    }}
                                    className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-3 py-1.5 text-left text-xs font-extrabold transition ${
                                      ativo
                                        ? "bg-white text-[#1F3F7A] shadow-sm"
                                        : "border border-white/25 bg-white/15 text-white hover:bg-white/25"
                                    }`}
                                  >
                                    {irmao.foto_url ? (
                                      <img
                                        src={irmao.foto_url}
                                        alt={pNome}
                                        className="h-6 w-6 rounded-full object-cover"
                                      />
                                    ) : (
                                      <span
                                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold ${
                                          ativo ? "bg-[#EAF2FB] text-[#1F3F7A]" : "bg-white/20 text-white"
                                        }`}
                                      >
                                        {iniciaisNome(pNome)}
                                      </span>
                                    )}
                                    <span>
                                      {pNome}{" "}
                                      <span className="font-semibold opacity-75">
                                        ({calcularIdadeTexto(irmao.data_nascimento, irmao.ano_escolar)})
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/20 bg-white/15 px-3.5 py-2 text-xs">
                            <div className="flex items-center gap-2.5">
                              {alunoAtual?.foto_url ? (
                                <img
                                  src={alunoAtual.foto_url}
                                  alt={primeiroNomeAluno}
                                  className="h-8 w-8 rounded-full object-cover border border-white/50"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-extrabold">
                                  {iniciaisNome(primeiroNomeAluno)}
                                </div>
                              )}
                              <div>
                                <p className="font-extrabold text-white">{primeiroNomeAluno}</p>
                                <p className="text-[11px] text-[#EAF2FB]">
                                  {alunoAtual?.ano_escolar || "Plano Ativo"} • {idadeTextoAluno}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={enviandoArquivo}
                              onClick={() => fotoInputRef.current?.click()}
                              title="Alterar foto da criança"
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/30"
                            >
                              <Camera className="h-3 w-3" />
                              Foto
                            </button>
                          </div>
                        )}
                      </header>

                      <main className="vertice-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
                        {/* ====================================================
                            ABA 1 PAIS: FAMÍLIA & METAS (LIMPA E ENXUTA)
                           ==================================================== */}
                        {paiTab === "hoje" && (
                          <>
                            {/* Cartão rápido do filho selecionado + botão Foto (quando há irmãos) */}
                            {irmaosDaFamilia.length > 1 && alunoAtual && (
                              <div className="flex items-center justify-between rounded-2xl border border-[#5A94D4]/25 bg-white px-3.5 py-2.5 text-xs shadow-2xs">
                                <div>
                                  <p className="font-extrabold text-[#1F3F7A]">
                                    {alunoAtual.nome}
                                  </p>
                                  <p className="text-[11px] text-[#1F3F7A]/70">
                                    {alunoAtual.ano_escolar} • {idadeTextoAluno} • {metasDoAluno.length}{" "}
                                    {metasDoAluno.length === 1 ? "meta" : "metas"}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={enviandoArquivo}
                                  onClick={() => fotoInputRef.current?.click()}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1F3F7A]"
                                >
                                  <Camera className="h-3 w-3 text-[#5A94D4]" />
                                  Foto
                                </button>
                              </div>
                            )}

                            {/* METAS EM FAMÍLIA (DEFINIDAS PELA PROFISSIONAL — CARDS COMPACTOS E EXPANSÍVEIS) */}
                            <section className="rounded-2xl border border-[#A99BE8]/65 bg-white p-4 shadow-2xs">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <Compass className="h-4 w-4 text-[#5A94D4]" />
                                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#1F3F7A]">
                                    Metas em Família ({metasDaFamiliaAtual.length})
                                  </h3>
                                </div>
                                <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[9px] font-extrabold text-[#5A94D4]">
                                  Plano Clínico
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#1F3F7A]/70">
                                Vivências sugeridas pela profissional. Toque no card para ver a dica sensorial.
                              </p>

                              <div className="mt-3 space-y-2">
                                {metasDaFamiliaAtual.length === 0 ? (
                                  <p className="rounded-xl bg-[#EAF2FB]/60 p-3 text-center text-[11px] text-[#1F3F7A]/75">
                                    Nenhuma meta em família estipulada no momento.
                                  </p>
                                ) : (
                                  metasDaFamiliaAtual.map((mf) => {
                                    const feita = mf.status === "concluida";
                                    const expandida = metaFamExpandidaId === mf.id;
                                    return (
                                      <div
                                        key={mf.id}
                                        className={`rounded-xl border p-3 text-xs transition ${
                                          feita
                                            ? "border-[#E9A80B]/70 bg-[#EAF2FB]/30"
                                            : "border-[#5A94D4]/25 bg-[#EAF2FB]/55"
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setMetaFamExpandidaId(expandida ? null : mf.id)
                                            }
                                            className="min-w-0 flex-1 cursor-pointer text-left"
                                          >
                                            <div className="flex items-center gap-1.5">
                                              <span className="inline-block rounded-md bg-white px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                                {mf.categoria || "Passeio"}
                                              </span>
                                              {mf.local_sugerido && (
                                                <span className="inline-flex items-center gap-0.5 truncate text-[10px] font-semibold text-[#1F3F7A]/70">
                                                  <MapPin className="h-2.5 w-2.5 shrink-0 text-[#5A94D4]" />
                                                  {mf.local_sugerido}
                                                </span>
                                              )}
                                            </div>
                                            <p className="mt-1 font-extrabold text-[#1F3F7A] leading-snug">
                                              {mf.titulo}
                                            </p>
                                            <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#5A94D4]">
                                              {expandida ? "Ocultar detalhes" : "Ver detalhes e dica"}
                                              <ChevronDown
                                                className={`h-3 w-3 transition-transform ${
                                                  expandida ? "rotate-180" : ""
                                                }`}
                                              />
                                            </span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => handleToggleMetaFamilia(mf)}
                                            className={`shrink-0 cursor-pointer rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold transition ${
                                              feita
                                                ? "border border-[#E9A80B] bg-white text-[#1F3F7A]"
                                                : "bg-[#1F3F7A] text-white"
                                            }`}
                                          >
                                            {feita ? "✓ Feito!" : "Fizemos!"}
                                          </button>
                                        </div>

                                        {expandida && (
                                          <div className="mt-2.5 space-y-1.5 border-t border-[#5A94D4]/20 pt-2">
                                            {mf.descricao && (
                                              <p className="text-[11px] leading-snug text-[#1F3F7A]/85">
                                                {mf.descricao}
                                              </p>
                                            )}
                                            {mf.cuidados_sensoriais && (
                                              <p className="rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-semibold text-[#1F3F7A]">
                                                <strong>Dica sensorial:</strong> {mf.cuidados_sensoriais}
                                              </p>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </section>

                            {/* METAS INDIVIDUAIS DO FILHO SELECIONADO */}
                            <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                Metas de {primeiroNomeAluno} em Casa ({metasDoAluno.length})
                              </h3>
                              <div className="mt-2.5 space-y-2">
                                {metasDoAluno.length === 0 ? (
                                  <p className="text-xs text-[#1F3F7A]/70">
                                    Nenhuma meta individual cadastrada ainda.
                                  </p>
                                ) : (
                                  metasDoAluno.slice(0, 4).map((m) => (
                                    <div
                                      key={m.id}
                                      className="rounded-xl border border-[#5A94D4]/20 bg-[#EAF2FB]/60 p-3 text-xs"
                                    >
                                      <p className="font-extrabold text-[#1F3F7A]">{m.titulo}</p>
                                      {m.descricao && (
                                        <p className="mt-0.5 text-[11px] text-[#1F3F7A]/80">
                                          {m.descricao}
                                        </p>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>
                            </section>

                            {/* Atalho discreto para registrar passeio/dia */}
                            <button
                              type="button"
                              onClick={() => {
                                setModoRegistroPais("atividade");
                                setPaiTab("relatar");
                              }}
                              className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-dashed border-[#5A94D4]/50 bg-white/80 px-4 py-3 text-left text-xs transition hover:bg-white"
                            >
                              <div>
                                <p className="font-extrabold text-[#1F3F7A]">
                                  Fizeram um passeio ou atividade juntos?
                                </p>
                                <p className="text-[11px] text-[#1F3F7A]/75">
                                  Registre na aba <strong>Registros</strong> para ciência da profissional.
                                </p>
                              </div>
                              <span className="shrink-0 rounded-xl bg-[#EAF2FB] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                Registrar →
                              </span>
                            </button>
                          </>
                        )}

                        {/* ====================================================
                            ABA 2 PAIS: REGISTROS (DIA A DIA + PASSEIO PROATIVO + HISTÓRICO)
                           ==================================================== */}
                        {paiTab === "relatar" && (
                          <div className="space-y-4">
                            {/* Seletor: Relato do Dia | Passeio / Atividade */}
                            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-1.5 text-xs shadow-2xs">
                              <button
                                type="button"
                                onClick={() => setModoRegistroPais("relato")}
                                className={`cursor-pointer rounded-xl py-2 font-extrabold transition ${
                                  modoRegistroPais === "relato"
                                    ? "bg-[#1F3F7A] text-white shadow-2xs"
                                    : "text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                                }`}
                              >
                                Relato do Dia
                              </button>
                              <button
                                type="button"
                                onClick={() => setModoRegistroPais("atividade")}
                                className={`cursor-pointer rounded-xl py-2 font-extrabold transition ${
                                  modoRegistroPais === "atividade"
                                    ? "bg-[#5A94D4] text-white shadow-2xs"
                                    : "text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                                }`}
                              >
                                Passeio / Atividade
                              </button>
                            </div>

                            {modoRegistroPais === "relato" ? (
                              <form
                                onSubmit={handleSalvarRelatoPais}
                                className="space-y-3 rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs text-xs"
                              >
                                <div>
                                  <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                                    Como foi hoje com {primeiroNomeAluno}?
                                  </h3>
                                  <p className="mt-0.5 text-[11px] text-[#1F3F7A]/70">
                                    Compartilhe a rotina de casa para ciência da Dra. Helena.
                                  </p>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  {[
                                    { id: "positivo", label: "Dia tranquilo" },
                                    { id: "neutro", label: "Com apoio" },
                                    { id: "alerta", label: "Dia difícil" },
                                  ].map((h) => (
                                    <button
                                      key={h.id}
                                      type="button"
                                      onClick={() => setRelatoHumor(h.id as typeof relatoHumor)}
                                      className={`cursor-pointer rounded-xl py-2 font-extrabold transition ${
                                        relatoHumor === h.id
                                          ? "bg-[#1F3F7A] text-white"
                                          : "bg-[#EAF2FB] text-[#1F3F7A]"
                                      }`}
                                    >
                                      {h.label}
                                    </button>
                                  ))}
                                </div>
                                <textarea
                                  required
                                  rows={3}
                                  value={relatoTexto}
                                  onChange={(e) => setRelatoTexto(e.target.value)}
                                  placeholder="Ex.: Chegou cansado da escola, fizemos 20 min de pausa silenciosa e depois brincou super bem..."
                                  className="w-full rounded-2xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                                />
                                <button
                                  type="submit"
                                  disabled={salvandoRelato}
                                  className="w-full cursor-pointer rounded-2xl bg-[#1F3F7A] py-3 text-xs font-extrabold text-white"
                                >
                                  {salvandoRelato ? "Enviando..." : "Enviar Relato para Clínica"}
                                </button>
                              </form>
                            ) : (
                              <form
                                onSubmit={handleSalvarAtividadeProativaPais}
                                className="space-y-3 rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs text-xs"
                              >
                                <div>
                                  <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                                    Registrar Passeio ou Atividade Feita
                                  </h3>
                                  <p className="mt-0.5 text-[11px] text-[#1F3F7A]/75">
                                    Conte de forma proativa o que fizeram juntos — vai direto para o histórico da profissional acompanhar a evolução.
                                  </p>
                                </div>

                                <input
                                  required
                                  value={ativProativa.titulo}
                                  onChange={(e) =>
                                    setAtivProativa({ ...ativProativa, titulo: e.target.value })
                                  }
                                  placeholder="Ex.: Passeio no parque / Ida ao zoológico / Jogo de tabuleiro"
                                  className="w-full rounded-xl border border-[#5A94D4]/35 px-3 py-2 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                                />

                                <div className="grid grid-cols-2 gap-2">
                                  <select
                                    value={ativProativa.tipo}
                                    onChange={(e) =>
                                      setAtivProativa({ ...ativProativa, tipo: e.target.value })
                                    }
                                    className="rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 px-2.5 py-2 text-xs font-bold text-[#1F3F7A]"
                                  >
                                    <option>Passeio ao Ar Livre</option>
                                    <option>Passeio Cultural / Zoo</option>
                                    <option>Atividade em Casa</option>
                                    <option>Autonomia / Compras</option>
                                    <option>Esporte / Movimento</option>
                                  </select>
                                  <input
                                    value={ativProativa.local}
                                    onChange={(e) =>
                                      setAtivProativa({ ...ativProativa, local: e.target.value })
                                    }
                                    placeholder="Local (opcional)"
                                    className="rounded-xl border border-[#5A94D4]/35 px-2.5 py-2 text-xs text-[#1F3F7A]"
                                  />
                                </div>

                                <textarea
                                  rows={3}
                                  value={ativProativa.comoFoi}
                                  onChange={(e) =>
                                    setAtivProativa({ ...ativProativa, comoFoi: e.target.value })
                                  }
                                  placeholder="Como foi a reação, o que funcionou bem ou o que precisou de apoio?"
                                  className="w-full rounded-xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                                />

                                {irmaosDaFamilia.length > 1 && (
                                  <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#EAF2FB]/70 px-3 py-2 text-[11px] font-bold text-[#1F3F7A]">
                                    <input
                                      type="checkbox"
                                      checked={ativProativa.paraTodosIrmaos}
                                      onChange={(e) =>
                                        setAtivProativa({
                                          ...ativProativa,
                                          paraTodosIrmaos: e.target.checked,
                                        })
                                      }
                                      className="h-3.5 w-3.5 accent-[#1F3F7A]"
                                    />
                                    <span>
                                      Registrar para todos os irmãos ({irmaosDaFamilia.map((i) => (i.nome_preferido || i.nome).split(" ")[0]).join(" e ")})
                                    </span>
                                  </label>
                                )}

                                <button
                                  type="submit"
                                  disabled={salvandoRelato}
                                  className="w-full cursor-pointer rounded-2xl bg-[#1F3F7A] py-3 text-xs font-extrabold text-white"
                                >
                                  {salvandoRelato ? "Enviando..." : "Registrar para Ciência da Profissional"}
                                </button>
                              </form>
                            )}

                            {/* HISTÓRICO DE REGISTROS (MOVIDO DA TELA INICIAL PARA CÁ!) */}
                            <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                Histórico de Registros — {primeiroNomeAluno} ({relatosDoAluno.length})
                              </h3>
                              <div className="mt-2.5 space-y-2">
                                {relatosDoAluno.length === 0 ? (
                                  <p className="text-xs text-[#1F3F7A]/70">
                                    Nenhum registro enviado ainda.
                                  </p>
                                ) : (
                                  relatosDoAluno.slice(0, 8).map((r) => (
                                    <div
                                      key={r.id}
                                      className="rounded-xl border border-[#A99BE8]/35 bg-[#EAF2FB]/35 p-3 text-xs"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-extrabold text-[#1F3F7A]">
                                          {r.autor_nome}
                                        </p>
                                        {r.ocorrido_em && (
                                          <span className="text-[10px] font-semibold text-[#1F3F7A]/60">
                                            {new Date(r.ocorrido_em).toLocaleDateString("pt-BR")}
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-1 text-[11px] leading-snug text-[#1F3F7A]/85">
                                        {r.descricao}
                                      </p>
                                    </div>
                                  ))
                                )}
                              </div>
                            </section>
                          </div>
                        )}

                        {/* ====================================================
                            ABA 3 PAIS: APOIO IA
                           ==================================================== */}
                        {paiTab === "ia" && (
                          <div className="space-y-3">
                            <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                              <p className="text-xs font-extrabold text-[#1F3F7A]">
                                Orientação IA para {familiaAtualNome} ({primeiroNomeAluno})
                              </p>
                              <div className="mt-2.5 flex flex-col gap-1.5">
                                {sugestoesChat.map((sug) => (
                                  <button
                                    key={sug}
                                    type="button"
                                    onClick={() => enviarPerguntaIa(sug)}
                                    className="cursor-pointer rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/70 px-3 py-2 text-left text-[11px] font-semibold text-[#1F3F7A]"
                                  >
                                    {sug}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user"
                                    ? "ml-6 bg-[#1F3F7A] font-semibold text-white"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {item.text}
                              </div>
                            ))}
                            {erroIa && (
                              <IaBusyAlert
                                compact
                                rawError={erroIa}
                                retrying={loadingIa}
                                onRetry={() => {
                                  if (ultimaMensagemErro) enviarPerguntaIa(ultimaMensagemErro);
                                }}
                              />
                            )}
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                enviarPerguntaIa(chatMsg);
                              }}
                              className="flex gap-2"
                            >
                              <input
                                value={chatMsg}
                                onChange={(e) => setChatMsg(e.target.value)}
                                placeholder="Pergunte sobre rotina em casa..."
                                className="flex-1 rounded-2xl border border-[#5A94D4]/35 bg-white px-3.5 py-2.5 text-xs text-[#1F3F7A]"
                              />
                              <button
                                type="submit"
                                disabled={loadingIa}
                                className="cursor-pointer rounded-2xl bg-[#1F3F7A] px-4 py-2.5 text-xs font-extrabold text-white"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          </div>
                        )}
                      </main>

                      {/* BARRA INFERIOR PAIS: FAMÍLIA & METAS | REGISTROS | APOIO IA */}
                      <nav className="grid h-16 shrink-0 grid-cols-3 border-t border-[#5A94D4]/20 bg-white px-2">
                        {[
                          { id: "hoje", label: "Metas", icon: HeartHandshake },
                          { id: "relatar", label: "Registros", icon: BookOpen },
                          { id: "ia", label: "Apoio IA", icon: Sparkles },
                        ].map((tab) => {
                          const Icon = tab.icon;
                          const active = paiTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setPaiTab(tab.id as typeof paiTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-extrabold ${
                                active ? "text-[#1F3F7A]" : "text-[#1F3F7A]/55"
                              }`}
                            >
                              <div
                                className={`flex h-7 w-11 items-center justify-center rounded-full ${
                                  active ? "bg-[#EAF2FB] text-[#5A94D4]" : ""
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </div>
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
