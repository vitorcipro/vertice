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
  Stethoscope,
  KeyRound,
  Delete,
  Ticket,
  Bell,
  BellRing,
  RotateCcw,
  Volume2,
  Palette,
  MessageSquareHeart,
  ThumbsDown,
  BookMarked,
  CreditCard,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeAvatar, uploadVerticeDocumento } from "@/lib/vertice-storage";
import { VerticeLogo } from "@/components/vertice-logo";
import { MiniJogoMemoria } from "@/components/mobile/mini-jogo-memoria";
import { MotorJogoRouter } from "@/components/mobile/motor-jogo-router";
import { IaBusyAlert } from "@/components/ia-busy-alert";
import { VerticeMarkdown } from "@/components/vertice-markdown";
import { PranchaCaa } from "@/components/mobile/prancha-caa";
import { CodigoVinculoFamilia } from "@/components/mobile/codigo-vinculo-familia";
import { TrilhasMicrolicoes } from "@/components/mobile/trilhas-microlicoes";
import { AnexoMidiaRelato } from "@/components/mobile/anexo-midia-relato";
import { LaudosMobileCard } from "@/components/mobile/laudos-mobile-card";
import { FamiliaContaCard } from "@/components/mobile/familia-conta-card";
import { ProfissionalAcoesMobile } from "@/components/mobile/profissional-acoes-mobile";
import { TerapeutaTrilhaCard } from "@/components/mobile/terapeuta-trilha-card";
import { FamiliaAlertasPush } from "@/components/mobile/familia-alertas-push";
import { FamiliaOnboardingBanner } from "@/components/mobile/familia-onboarding-banner";
import { FamiliaAutonomiaCard } from "@/components/mobile/familia-autonomia-card";
import { FamiliaMetasCasaCreator } from "@/components/mobile/familia-metas-casa-card";
import { FamiliaMedicacaoCard } from "@/components/mobile/familia-medicacao-card";
import { FamiliaDadosResponsavelCard } from "@/components/mobile/familia-dados-responsavel-card";
import { CuidadorAteView, RecadosCuidadorFamiliaCard } from "@/components/mobile/cuidador-ate-view";
import { AlunoEmocoesCard } from "@/components/mobile/aluno-emocoes-card";
import { AlunoMontanhaEstrelasCard, AlunoMontanhaTopo } from "@/components/mobile/aluno-montanha-estrelas-card";
import { AlunoAmigoVozCard } from "@/components/mobile/aluno-amigo-voz-card";
import { FamiliaControlesAlunoCard } from "@/components/mobile/familia-controles-aluno-card";
import { FamiliaPeiCard } from "@/components/mobile/familia-pei-card";
import { FamiliaPlanoMobile } from "@/components/mobile/familia-plano-mobile";
import { ProfissionalPlanoMobile } from "@/components/mobile/profissional-plano-mobile";
import { falarTextoPtBr } from "@/lib/vertice-speech";
import { FIGURAS_SENHA_ALUNO, formatarSegredoAluno, type ModoSenhaAluno } from "@/lib/vertice-auth-helpers";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface MobileShellProps {
  isMaster: boolean;
  userId: string;
  userEmail: string;
  userName: string;
  userTipo?: string;
  userEspecialidade?: string;
  perfilCompleto?: any;
  initialRole: "pai" | "professor" | "aluno" | "profissional" | "cuidador";
  metasAutonomia?: any[];
  medicamentosRelatos?: any[];
  lembretesPush?: any[];
  recadosCuidador?: any[];
  estrelasDiarias?: any[];
  trilhaDesbloqueio?: any[];
  peisEscolares?: any[];
  alunos: any[];
  jogosAtribuidos: any[];
  metas: any[];
  relatos: any[];
  atividadesBncc: any[];
  bibliotecaJogos: any[];
  bibliotecaAtividades: any[];
  metasFamilia: any[];
  vinculosUsuario?: Array<{ aluno_id: string; papel_vinculo: string }>;
  relatoriosEspecialistas?: any[];
  medicamentosAlunos?: any[];
  alertasCriticos?: any[];
  indicacoesApoio?: any[];
  rotinasFamiliares?: any[];
  microlicoes?: any[];
  microlicoesInteracoes?: any[];
  laudosAlunos?: any[];
  isPlanoGratuitoProf?: boolean;
  assinaturaFamilia?: any;
  lgpdAceiteEm?: string | null;
  lgpdVersao?: string | null;
  criadoEmUsuario?: string | null;
  licencaProfStatus?: any;
  faturasProf?: any[];
  notificacoesFamilia?: any[];
}

const TEMAS_ALUNO: Record<
  string,
  { label: string; emoji: string; headerGrad: string; bgClass: string; desc: string }
> = {
  calmo_neutro: {
    label: "Calmo Neutro",
    emoji: "☁️",
    headerGrad: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
    bgClass: "bg-[#EAF2FB]",
    desc: "Azul suave oficial",
  },
  espaco: {
    label: "Espaço",
    emoji: "🪐",
    headerGrad: "linear-gradient(135deg, #1E2952 0%, #5B5EA6 100%)",
    bgClass: "bg-[#EEF0FA]",
    desc: "Estrelas tranquilas",
  },
  dinossauros: {
    label: "Dinossauros",
    emoji: "🦕",
    headerGrad: "linear-gradient(135deg, #284C3D 0%, #568C73 100%)",
    bgClass: "bg-[#EDF6F1]",
    desc: "Verde folha suave",
  },
  futebol: {
    label: "Futebol",
    emoji: "⚽",
    headerGrad: "linear-gradient(135deg, #1F4E5F 0%, #3E8E7E 100%)",
    bgClass: "bg-[#ECF6F4]",
    desc: "Campo calmo",
  },
  natureza: {
    label: "Natureza",
    emoji: "🌿",
    headerGrad: "linear-gradient(135deg, #2C5E4F 0%, #6DA38E 100%)",
    bgClass: "bg-[#EFF7F3]",
    desc: "Folhas e brisa",
  },
};

const MODOS_INTERFACE_ALUNO = [
  { id: "caa_pictogramas", label: "Modo CAA", desc: "Prancha visual com voz" },
  { id: "visual_guiado", label: "Visual Guiado", desc: "Ícones + áudio suave" },
  { id: "explorador", label: "Explorador", desc: "Pré-adolescentes" },
] as const;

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
  userTipo = "pai",
  userEspecialidade = "",
  initialRole,
  alunos,
  jogosAtribuidos,
  metas,
  relatos,
  atividadesBncc,
  bibliotecaJogos,
  bibliotecaAtividades,
  metasFamilia,
  vinculosUsuario = [],
  relatoriosEspecialistas = [],
  alertasCriticos = [],
  indicacoesApoio = [],
  rotinasFamiliares = [],
  microlicoes = [],
  microlicoesInteracoes = [],
  medicamentosAlunos = [],
  laudosAlunos = [],
  perfilCompleto = null,
  metasAutonomia = [],
  medicamentosRelatos = [],
  lembretesPush = [],
  recadosCuidador = [],
  estrelasDiarias = [],
  trilhaDesbloqueio = [],
  peisEscolares = [],
  isPlanoGratuitoProf = false,
  assinaturaFamilia = null,
  lgpdAceiteEm = null,
  lgpdVersao = null,
  criadoEmUsuario = null,
  licencaProfStatus = null,
  faturasProf = [],
  notificacoesFamilia = [],
}: MobileShellProps) {
  const router = useRouter();
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const cameraBnccRef = useRef<HTMLInputElement>(null);
  const pdfBnccRef = useRef<HTMLInputElement>(null);

  // Navegação e estados base
  const [screen, setScreen] = useState<"splash" | "login" | "app">("app");
  const [role, setRole] = useState<"pai" | "professor" | "aluno" | "profissional" | "cuidador">(initialRole);
  const [modoAlunoTravadoPais, setModoAlunoTravadoPais] = useState(false);
  const [modalPinSaida, setModalPinSaida] = useState(false);
  const [pinSaidaDigitado, setPinSaidaDigitado] = useState("");
  const [erroPinSaida, setErroPinSaida] = useState<string | null>(null);
  const [pinSaidaBloqueado, setPinSaidaBloqueado] = useState(false);
  const [verificandoPinSaida, setVerificandoPinSaida] = useState(false);
  const [modalTrocarPinPais, setModalTrocarPinPais] = useState(false);
  const [pinObrigatorioModoAluno, setPinObrigatorioModoAluno] = useState(false);
  const [pinAtualPais, setPinAtualPais] = useState("");
  const [erroPinPais, setErroPinPais] = useState<string | null>(null);
  const [salvandoPinPais, setSalvandoPinPais] = useState(false);

  // Configuração da modalidade de senha do Aluno (Figuras / PIN / Senha texto)
  const [modalConfigSenhaAluno, setModalConfigSenhaAluno] = useState(false);
  const [novaModSenha, setNovaModSenha] = useState<ModoSenhaAluno>("figuras");
  const [novasFiguras, setNovasFiguras] = useState<string[]>([]);
  const [novoPinAluno, setNovoPinAluno] = useState("");
  const [novaSenhaTexto, setNovaSenhaTexto] = useState("");
  const [novoPinPais, setNovoPinPais] = useState("");
  const [salvandoSenhaAluno, setSalvandoSenhaAluno] = useState(false);
  const [erroSenhaAluno, setErroSenhaAluno] = useState<string | null>(null);

  // Estados Visão Mobile Profissional / Apoio
  const [profTab, setProfTab] = useState<"pacientes" | "alertas" | "parecer" | "ia" | "plano">("pacientes");
  const [alertasLocais, setAlertasLocais] = useState<any[]>(alertasCriticos);
  const [indicacoesLocais, setIndicacoesLocais] = useState<any[]>(indicacoesApoio);
  const [pushAtivo, setPushAtivo] = useState(false);
  const [profFichaAberto, setProfFichaAberto] = useState(false);
  const [profFichaSubTab, setProfFichaSubTab] = useState<"perfil" | "metas" | "bncc">("perfil");
  const [profRelatoRapido, setProfRelatoRapido] = useState("");
  const [salvandoProfRelato, setSalvandoProfRelato] = useState(false);
  const [relatoriosLocais, setRelatoriosLocais] = useState<any[]>(relatoriosEspecialistas);
  const [profTituloParecer, setProfTituloParecer] = useState("");
  const [profTextoParecer, setProfTextoParecer] = useState("");
  const [profArquivoParecer, setProfArquivoParecer] = useState<File | null>(null);
  const profPdfRef = useRef<HTMLInputElement>(null);
  const [alunosLocais, setAlunosLocais] = useState<any[]>(alunos);
  const [selectedAlunoId, setSelectedAlunoId] = useState<string>(
    alunos.find((a) => a.nome.includes("Lucas"))?.id || alunos[0]?.id || ""
  );

  // Abas por perfil
  const [alunoTab, setAlunoTab] = useState<"missoes" | "caa" | "jogos" | "ia">("missoes");
  const [modalTemaAluno, setModalTemaAluno] = useState(false);
  const [relatoFotoUrl, setRelatoFotoUrl] = useState<string | null>(null);
  const [relatoAudioUrl, setRelatoAudioUrl] = useState<string | null>(null);
  const [passeioFotoUrl, setPasseioFotoUrl] = useState<string | null>(null);
  const [passeioAudioUrl, setPasseioAudioUrl] = useState<string | null>(null);
  const [escolaFotoUrl, setEscolaFotoUrl] = useState<string | null>(null);
  const [escolaAudioUrl, setEscolaAudioUrl] = useState<string | null>(null);
  const [profRelatoFotoUrl, setProfRelatoFotoUrl] = useState<string | null>(null);
  const [profRelatoAudioUrl, setProfRelatoAudioUrl] = useState<string | null>(null);
  const [paiTab, setPaiTab] = useState<"hoje" | "relatar" | "trilhas" | "ia" | "plano">("hoje");
  const [escolaTab, setEscolaTab] = useState<"alunos" | "bncc" | "trilhas" | "ia">("alunos");
  const [alunoJogosSubTab, setAlunoJogosSubTab] = useState<"jogos" | "historias">("jogos");
  const [feedbacksDados, setFeedbacksDados] = useState<Record<number, "funcionou" | "nao_funcionou">>({});

  // Estados Aluno (Bateria + Jogo)
  const [estrelasLocais, setEstrelasLocais] = useState<any[]>(estrelasDiarias);
  const [retornosMetaHoje, setRetornosMetaHoje] = useState<Record<string, string>>({});

  async function registrarRetornoMetaFamilia(meta: any, statusRetorno: "fizemos" | "nao_conseguimos") {
    if (!alunoAtual?.id || !meta?.id) return;
    setRetornosMetaHoje((prev) => ({ ...prev, [meta.id]: statusRetorno }));
    const supabase = createVerticeBrowserClient();
    const tituloMeta = meta.habilidade || meta.titulo || "Meta do plano";
    const textoDesc =
      statusRetorno === "fizemos"
        ? "Meta concluida hoje em casa: " + tituloMeta + (meta.atividade_nome ? " (" + meta.atividade_nome + ")" : "")
        : "Nao conseguimos realizar hoje em casa: " + tituloMeta + (meta.atividade_nome ? " (" + meta.atividade_nome + ")" : "");
    const freq = Math.max(1, Number(meta.meta_semanal_familia || 5));
    const passo = Math.max(10, Math.round(100 / freq));
    const novoPct = statusRetorno === "fizemos" ? Math.min(100, Number(meta.progresso_percentual || 0) + passo) : Number(meta.progresso_percentual || 0);
    await Promise.all([
      supabase.from("metas_plano_retornos_familia").insert({
        meta_id: meta.id,
        aluno_id: alunoAtual.id,
        usuario_id: userId || null,
        usuario_nome: userName || "Familia",
        status: statusRetorno,
      }),
      supabase.from("registros_evolucao").insert({
        aluno_id: alunoAtual.id,
        autor_nome: userName || "Familia",
        origem: "familia",
        descricao: textoDesc,
        sentimento: statusRetorno === "fizemos" ? "positivo" : "neutro",
        nivel_risco: "verde",
      }),
      statusRetorno === "fizemos"
        ? supabase.from("metas_plano").update({ progresso_percentual: novoPct }).eq("id", meta.id)
        : Promise.resolve(),
    ]);
    notify(statusRetorno === "fizemos" ? "Otimo! Registro enviado para a profissional!" : "Tudo bem, sem culpa! Avisamos a profissional para ajustar o ritmo.");
    router.refresh();
  }
  const [alunoOverrides, setAlunoOverrides] = useState<Record<string, any>>({});
  const [bateriaNivel, setBateriaNivel] = useState<"cheia" | "metade" | "baixa" | null>(null);
  const [bateriaFeedback, setBateriaFeedback] = useState<string | null>(null);
  const [jogoAtivo, setJogoAtivo] = useState<any | null>(null);
  const [jogosLocais, setJogosLocais] = useState<any[]>(jogosAtribuidos);

  // Estados Escola (Acordeão de alunos + status rápido do dia + Sheet de relato + Upload BNCC)
  const [escolaAlunoExpandidoId, setEscolaAlunoExpandidoId] = useState<string | null>(
    alunos[0]?.id || null
  );
  const [escolaCheckinsHoje, setEscolaCheckinsHoje] = useState<Record<string, string[]>>(() => {
    const hojeKey = new Date().toLocaleDateString("pt-BR");
    const inicial: Record<string, string[]> = {};
    for (const r of relatos || []) {
      if (!r?.aluno_id) continue;
      const orig = String(r.origem || "").toLowerCase();
      if (orig !== "escola" && orig !== "professor" && orig !== "aee") continue;
      const dataRel = r.ocorrido_em
        ? new Date(r.ocorrido_em).toLocaleDateString("pt-BR")
        : "";
      if (dataRel !== hojeKey) continue;
      const desc = String(r.descricao || "");
      const list = inicial[r.aluno_id] || [];
      const addTag = (t: string) => {
        if (!list.includes(t)) list.push(t);
      };
      if (/presen[çc]a confirmada|presente/i.test(desc)) addTag("Presente");
      if (/comportou bem/i.test(desc)) addTag("Comportou bem");
      if (r.sentimento === "alerta" || /crise/i.test(desc)) addTag("Crise registrada");
      else if (/precisou de apoio|apoio/i.test(desc)) addTag("Apoio registrado");
      if (list.length > 0) inicial[r.aluno_id] = list;
    }
    return inicial;
  });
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
  const [rotinasLocais, setRotinasLocais] = useState<any[]>(rotinasFamiliares);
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
  const [chatHistory, setChatHistory] = useState<Array<{ id?: string; from: "user" | "ia"; text: string; riskLevel?: string }>>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [loadingIa, setLoadingIa] = useState(false);
  const [erroIa, setErroIa] = useState<string | null>(null);
  const [ultimaMensagemErro, setUltimaMensagemErro] = useState<string>("");
  const chatEndRef = useRef<HTMLDivElement>(null);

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
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushAtivo(Notification.permission === "granted");
    }
  }, []);

  const alunoAtual = useMemo(
    () => alunosLocais.find((a) => a.id === selectedAlunoId) || alunosLocais[0] || null,
    [alunosLocais, selectedAlunoId]
  );
  const alunoAtualEfetivo = alunoAtual ? { ...alunoAtual, ...(alunoOverrides[alunoAtual.id] || {}) } : null;
  const totalEstrelasAlunoAtual = estrelasLocais.filter((e) => e.aluno_id === alunoAtual?.id).length;


  useEffect(() => {
    if (!alunoAtual?.id) return;
    let cancelado = false;
    const papelEfetivo =
      role === "profissional"
        ? userTipo === "profissional_apoio"
          ? "profissional_apoio"
          : "profissional"
        : role;

    if (role === "profissional" && (isPlanoGratuitoProf || papelProfissionalNoAluno(alunoAtual) === "apoio")) {
      setChatHistory([]);
      return;
    }
    setCarregandoHistorico(true);
    fetch(`/api/agent?alunoId=${encodeURIComponent(alunoAtual.id)}&papel=${encodeURIComponent(papelEfetivo)}`)
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((data) => {
        if (!cancelado && Array.isArray(data.messages)) {
          const mapped = data.messages.map((m: any) => ({
            id: m.id,
            from: m.from === "user" ? "user" : "ia",
            text: m.text || "",
            riskLevel: m.riskLevel || "verde",
          }));
          setChatHistory(mapped);
          const fbsRestaurados: Record<number, "funcionou" | "nao_funcionou"> = {};
          data.messages.forEach((m: any, i: number) => {
            if (m.feedback === "funcionou" || m.feedback === "nao_funcionou") {
              fbsRestaurados[i] = m.feedback;
            }
          });
          setFeedbacksDados(fbsRestaurados);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelado) setCarregandoHistorico(false);
      });

    return () => {
      cancelado = true;
    };
  }, [alunoAtual?.id, role, userTipo]);

  useEffect(() => {
    if (screen !== "splash") return;
    const t = setTimeout(() => setScreen("login"), 2400);
    return () => clearTimeout(t);
  }, [screen]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory.length, loadingIa]);
  function notify(msg: string) {


    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  }


  // Detectar irmãos automaticamente (mesma familia_grupo ou mesmo responsável)
  const temaAlunoKey = (alunoAtual?.tema_visual_aluno && TEMAS_ALUNO[alunoAtual.tema_visual_aluno])
    ? alunoAtual.tema_visual_aluno
    : "calmo_neutro";
  const temaAlunoAtivo = TEMAS_ALUNO[temaAlunoKey] || TEMAS_ALUNO.calmo_neutro;
  const modoInterfaceAtivo: "caa_pictogramas" | "visual_guiado" | "explorador" =
    alunoAtual?.modo_interface_aluno === "caa_pictogramas" || alunoAtual?.usa_caa
      ? "caa_pictogramas"
      : alunoAtual?.modo_interface_aluno === "explorador"
      ? "explorador"
      : "visual_guiado";

  async function handleSalvarPersonalizacaoAluno(novoModo?: string, novoTema?: string) {
    if (!alunoAtual?.id) return;
    setAlunosLocais((prev) =>
      prev.map((a) =>
        a.id === alunoAtual.id
          ? {
              ...a,
              modo_interface_aluno: novoModo || a.modo_interface_aluno,
              tema_visual_aluno: novoTema || a.tema_visual_aluno,
            }
          : a
      )
    );
    if (novoModo === "caa_pictogramas") {
      setAlunoTab("caa");
    }
    try {
      const supabase = createVerticeBrowserClient();
      await supabase.rpc("atualizar_preferencias_aluno_mobile", {
        p_aluno_id: alunoAtual.id,
        p_modo_interface: novoModo || null,
        p_tema_visual: novoTema || null,
      });
      notify("Aparência do seu espaço atualizada!");
    } catch {}
  }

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
        sentimento: "atencao",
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
      sentimento: humor === "alerta" ? "crise" : humor,
      nivel_risco: humor === "alerta" ? "laranja" : "amarelo",
      anexo_foto_url: escolaFotoUrl,
      anexo_audio_url: escolaAudioUrl,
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
      setEscolaFotoUrl(null);
      setEscolaAudioUrl(null);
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
    const { error: upErr } = await supabase.rpc("atualizar_foto_aluno", {
      p_aluno_id: alunoAtual.id,
      p_foto_url: publicUrl,
    });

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


  async function handleToggleRotinaOpcional(rot: any) {
    const proxAtiva = !rot.ativa;
    setRotinasLocais((prev) =>
      prev.map((r) => (r.id === rot.id ? { ...r, ativa: proxAtiva } : r))
    );
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("rotinas_familiares")
      .update({ ativa: proxAtiva, atualizado_em: new Date().toISOString() })
      .eq("id", rot.id);
    notify(
      proxAtiva
        ? "Rotina ativada no quadro da casa!"
        : "Rotina pausada sem problemas — tudo bem adaptar ao ritmo de vocês."
    );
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
      anexo_foto_url: passeioFotoUrl,
      anexo_audio_url: passeioAudioUrl,
    }));

    const { data: insertedRows, error } = await supabase
      .from("registros_evolucao")
      .insert(registrosPayload)
      .select("id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em, anexo_foto_url, anexo_audio_url");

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
      setPasseioFotoUrl(null);
      setPasseioAudioUrl(null);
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
        sentimento: relatoHumor === "alerta" ? "atencao" : relatoHumor,
        nivel_risco: relatoHumor === "alerta" ? "amarelo" : "verde",
        anexo_foto_url: relatoFotoUrl,
        anexo_audio_url: relatoAudioUrl,
      })
      .select("id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em, anexo_foto_url, anexo_audio_url")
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
      setRelatoFotoUrl(null);
      setRelatoAudioUrl(null);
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
  async function handleFeedbackIa(
    idx: number,
    avaliacao: "funcionou" | "nao_funcionou"
  ) {
    const item = chatHistory[idx];
    if (!item || item.from !== "ia" || !item.text || !userId) return;
    if (feedbacksDados[idx] === avaliacao) return;

    const perguntaAnterior =
      idx > 0 && chatHistory[idx - 1]?.from === "user" ? chatHistory[idx - 1].text : "";
    const papelEfetivo =
      role === "profissional"
        ? userTipo === "profissional_apoio"
          ? "profissional_apoio"
          : "profissional"
        : role;

    setFeedbacksDados((prev) => ({ ...prev, [idx]: avaliacao }));

    try {
      const supabase = createVerticeBrowserClient();
      await supabase.from("ia_feedbacks").insert({
        mensagem_id: item.id || null,
        usuario_id: userId,
        aluno_id: alunoAtual?.id || null,
        papel: papelEfetivo,
        pergunta_usuario: perguntaAnterior || null,
        resposta_ia: item.text,
        avaliacao,
        status_curadoria: "pendente",
      });

      // Alimenta Camada 1 (Memória Viva desta criança) para a IA aprender com o retorno prático
      if (alunoAtual?.id) {
        const resumoCurto = perguntaAnterior
          ? `Sobre "${perguntaAnterior.slice(0, 80)}": orientação ${
              avaliacao === "funcionou" ? "funcionou na prática" : "não ajudou bem"
            } (${item.text.replace(/\*\*/g, "").slice(0, 110)}...)`
          : `Orientação IA avaliada como ${avaliacao === "funcionou" ? "útil" : "pouco útil"}: ${item.text
              .replace(/\*\*/g, "")
              .slice(0, 120)}`;
        await supabase.from("ia_memoria_crianca").insert({
          aluno_id: alunoAtual.id,
          tipo: avaliacao,
          resumo: resumoCurto,
          origem: "feedback_ia",
          visivel_escola: papelEfetivo === "professor",
          criado_por: userId,
        });
      }

      notify(
        avaliacao === "funcionou"
          ? "Obrigado! A IA memorizou o que funcionou para vocês."
          : "Retorno salvo! Vamos melhorar e avisar a profissional na curadoria."
      );
    } catch {
      notify("Feedback registrado!");
    }
  }

  async function limparConversaIa() {
    if (!alunoAtual?.id) return;
    const papelEfetivo =
      role === "profissional"
        ? userTipo === "profissional_apoio"
          ? "profissional_apoio"
          : "profissional"
        : role;
    setChatHistory([]);
    try {
      await fetch(
        `/api/agent?alunoId=${encodeURIComponent(alunoAtual.id)}&papel=${encodeURIComponent(papelEfetivo)}`,
        { method: "DELETE" }
      );
      notify("Nova conversa iniciada!");
    } catch {}
  }

  async function enviarPerguntaIa(textoPergunta: string) {
    const q = textoPergunta.trim();
    if (!q || !alunoAtual || loadingIa) return;

    const papelEfetivo =
      role === "profissional"
        ? userTipo === "profissional_apoio"
          ? "profissional_apoio"
          : "profissional"
        : role;

    setUltimaMensagemErro(q);
    setErroIa(null);
    setChatHistory((prev) => [
      ...prev,
      { from: "user", text: q },
      { from: "ia", text: "", riskLevel: "verde" },
    ]);
    setChatMsg("");
    setLoadingIa(true);

    if (role === "profissional" && (isPlanoGratuitoProf || (alunoAtual && papelProfissionalNoAluno(alunoAtual) === "apoio"))) {
      notify("Assistente IA disponível apenas no Plano Coordenador.");
      setLoadingIa(false);
      return;
    }
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alunoId: alunoAtual.id,
          studentId: alunoAtual.id,
          papel: papelEfetivo,
          role: papelEfetivo,
          mensagem: q,
          message: q,
          stream: true,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setChatHistory((prev) => prev.slice(0, -1));
        setErroIa(errData?.error || "503 high demand");
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("ndjson") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let acumulado = "";
        let riscoDetectado = "verde";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trim = line.trim();
            if (!trim) continue;
            try {
              const ev = JSON.parse(trim);
              if (ev.type === "meta" && ev.riskLevel) {
                riscoDetectado = ev.riskLevel;
              } else if (ev.type === "delta" && ev.text) {
                acumulado += ev.text;
                setChatHistory((prev) => {
                  const next = [...prev];
                  next[next.length - 1] = {
                    from: "ia",
                    text: acumulado,
                    riskLevel: riscoDetectado,
                  };
                  return next;
                });
              } else if (ev.type === "done" && ev.iaMessageId) {
                setChatHistory((prev) => {
                  const next = [...prev];
                  if (next.length > 0) {
                    next[next.length - 1] = { ...next[next.length - 1], id: ev.iaMessageId };
                  }
                  return next;
                });
              } else if (ev.type === "error") {
                setChatHistory((prev) => prev.slice(0, -1));
                setErroIa(ev.error || "503 high demand");
              }
            } catch {}
          }
        }
      } else {
        const data = await res.json();
        if (data?.error) {
          setChatHistory((prev) => prev.slice(0, -1));
          setErroIa(data.error);
        } else {
          setChatHistory((prev) => {
            const next = [...prev];
            next[next.length - 1] = {
              from: "ia",
              text: data.resposta || data.reply || "Prontinho! Como posso ajudar mais?",
              riskLevel: data.riskLevel || "verde",
            };
            return next;
          });
        }
      }
    } catch (err: any) {
      setChatHistory((prev) => prev.slice(0, -1));
      setErroIa(err?.message || "503 high demand");
    } finally {
      setLoadingIa(false);
    }
  }

  async function handleAtivarPush() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      notify("Seu navegador não suporta notificações Push.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setPushAtivo(true);
      try {
        const supabase = createVerticeBrowserClient();
        await supabase.from("push_subscriptions").upsert(
          {
            usuario_id: userId,
            endpoint: `pwa-local://${userId}`,
            dispositivo_label: navigator.userAgent.slice(0, 80),
            ativo: true,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: "usuario_id,endpoint" }
        );
        new Notification("Vértice • Alertas Críticos Ativos", {
          body: "Você receberá avisos imediatos quando houver alerta laranja ou vermelho na sua carteira.",
        });
      } catch {}
      notify("Notificações Push ativadas com sucesso!");
    } else {
      notify("Permissão de notificação bloqueada no navegador.");
    }
  }

  async function handleAtualizarAlerta(alertaId: string, novoStatus: "ciente" | "resolvido") {
    setAlertasLocais((prev) =>
      novoStatus === "resolvido"
        ? prev.filter((a) => a.id !== alertaId)
        : prev.map((a) => (a.id === alertaId ? { ...a, status: novoStatus } : a))
    );
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("alertas_criticos_ia")
      .update({
        status: novoStatus,
        resolvido_por: userId,
        resolvido_em: novoStatus === "resolvido" ? new Date().toISOString() : null,
      })
      .eq("id", alertaId);
    notify(novoStatus === "resolvido" ? "Alerta marcado como resolvido!" : "Ciência registrada!");
  }

  async function handleAvaliarIndicacao(ind: any, decisao: "aceita_tempo_livre" | "recusada") {
    setIndicacoesLocais((prev) => prev.filter((i) => i.id !== ind.id));
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("indicacoes_apoio")
      .update({
        status: decisao,
        avaliado_por: userId,
        avaliado_em: new Date().toISOString(),
      })
      .eq("id", ind.id);
    notify(
      decisao === "aceita_tempo_livre"
        ? `Indicação "${ind.titulo}" aprovada como Tempo Livre!`
        : "Indicação dispensada."
    );
  }

  async function handleValidarBnccMobile(bnccId: string, novoStatus: "adequada" | "precisa_ajuste") {
    setBnccLocais((prev) =>
      prev.map((b) => (b.id === bnccId ? { ...b, status_auditoria: novoStatus } : b))
    );
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("atividades_bncc")
      .update({ status_auditoria: novoStatus })
      .eq("id", bnccId);
    if (!error) {
      notify(
        novoStatus === "adequada"
          ? "Atividade BNCC validada como adequada!"
          : "Marcada para ajuste pedagógico."
      );
      router.refresh();
    }
  }

  async function handleSalvarRelatoProfMobile(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual || !profRelatoRapido.trim()) return;
    setSalvandoProfRelato(true);
    try {
      const supabase = createVerticeBrowserClient();
      const papelLbl = papelProfissionalNoAluno(alunoAtual) === "apoio" ? "Apoio" : "Responsável";
      const { data: inserted, error } = await supabase
        .from("registros_evolucao")
        .insert({
          aluno_id: alunoAtual.id,
          autor_id: userId,
          autor_nome: `${userName} (${papelLbl})`,
          origem: "profissional",
          descricao: profRelatoRapido.trim(),
          sentimento: "positivo",
          nivel_risco: "verde",
          anexo_foto_url: profRelatoFotoUrl,
          anexo_audio_url: profRelatoAudioUrl,
        })
        .select("id, aluno_id, autor_nome, origem, descricao, sentimento, ocorrido_em, anexo_foto_url, anexo_audio_url")
        .single();
      if (!error) {
        if (inserted) setRelatosLocais((prev) => [inserted, ...prev]);
        setProfRelatoRapido("");
        setProfRelatoFotoUrl(null);
        setProfRelatoAudioUrl(null);
        notify("Relato salvo no prontuário!");
        router.refresh();
      }
    } finally {
      setSalvandoProfRelato(false);
    }
  }

  function papelProfissionalNoAluno(al: any): "responsavel" | "apoio" {
    if (isMaster || al?.profissional_responsavel_id === userId) return "responsavel";
    const vinc = vinculosUsuario.find((v) => v.aluno_id === al?.id);
    if (vinc?.papel_vinculo === "profissional_responsavel") return "responsavel";
    return "apoio";
  }

  async function handleConfirmarPinSaida(pinDigitado: string) {
    if (!alunoAtual || verificandoPinSaida) return;
    if (pinSaidaBloqueado) {
      setErroPinSaida("Bloqueado após 5 tentativas incorretas. Aguarde 15 minutos para tentar novamente.");
      setPinSaidaDigitado("");
      return;
    }

    setVerificandoPinSaida(true);
    setErroPinSaida(null);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("verificar_pin_saida_pais", {
        p_aluno_id: alunoAtual.id,
        p_pin: pinDigitado,
      });

      if (error) {
        setErroPinSaida("Não foi possível verificar o PIN agora. Tente novamente.");
        setPinSaidaDigitado("");
        return;
      }

      if (data?.bloqueado) {
        setPinSaidaBloqueado(true);
        setErroPinSaida(
          data.erro || "Bloqueado após 5 tentativas incorretas. Aguarde 15 minutos para tentar novamente."
        );
        setPinSaidaDigitado("");
        return;
      }

      if (data?.ok) {
        setPinSaidaBloqueado(false);
        setModoAlunoTravadoPais(false);
        setModalPinSaida(false);
        setPinSaidaDigitado("");
        setErroPinSaida(null);
        setRole("pai");
        setJogoAtivo(null);
        notify("Voltando para o Espaço da Família!");
      } else {
        setErroPinSaida(data?.erro || "PIN incorreto. Tente novamente.");
        setPinSaidaDigitado("");
      }
    } finally {
      setVerificandoPinSaida(false);
    }
  }

  async function handleSalvarPinPais(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual || salvandoPinPais) return;
    setErroPinPais(null);

    const precisaAtual = alunoAtual.pin_saida_pais === "__PERSONALIZADO__";
    if (precisaAtual && pinAtualPais.trim().length !== 4) {
      setErroPinPais("Digite o PIN atual de 4 números da família.");
      return;
    }
    if (novoPinPais.trim().length !== 4) {
      setErroPinPais("O novo PIN deve conter exatamente 4 números.");
      return;
    }
    if (["2026", "0000", "1234", "1111"].includes(novoPinPais.trim())) {
      setErroPinPais("Escolha um PIN pessoal seguro (evite 2026, 1234 ou números repetidos).");
      return;
    }

    setSalvandoPinPais(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("atualizar_pin_saida_pais", {
        p_aluno_id: alunoAtual.id,
        p_pin_atual: precisaAtual ? pinAtualPais.trim() : "",
        p_novo_pin: novoPinPais.trim(),
      });

      if (error || !data?.ok) {
        setErroPinPais(data?.erro || error?.message || "Não foi possível salvar o PIN agora.");
        return;
      }

      setAlunosLocais((prev) =>
        prev.map((a) =>
          a.id === alunoAtual.id ? { ...a, pin_saida_pais: "__PERSONALIZADO__" } : a
        )
      );
      setPinAtualPais("");
      setNovoPinPais("");
      setErroPinPais(null);
      setPinSaidaBloqueado(false);
      const entrarDepois = pinObrigatorioModoAluno;
      setPinObrigatorioModoAluno(false);
      setModalTrocarPinPais(false);

      if (entrarDepois) {
        setModoAlunoTravadoPais(true);
        setRole("aluno");
        setAlunoTab("missoes");
        setJogoAtivo(null);
        notify("PIN pessoal salvo! Modo Aluno ativado com trava de segurança.");
      } else {
        notify("PIN da família atualizado com sucesso!");
      }
      router.refresh();
    } finally {
      setSalvandoPinPais(false);
    }
  }

  async function handleSalvarConfigSenhaAluno(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual) return;
    setErroSenhaAluno(null);

    let valorBruto = "";
    if (novaModSenha === "figuras") {
      if (novasFiguras.length < 4) {
        setErroSenhaAluno("Escolha 4 figuras para formar a senha.");
        return;
      }
      valorBruto = novasFiguras.join("-");
    } else if (novaModSenha === "pin") {
      if (novoPinAluno.length !== 4) {
        setErroSenhaAluno("Digite exatamente 4 números para o PIN do aluno.");
        return;
      }
      valorBruto = novoPinAluno;
    } else {
      const cleanTxt = novaSenhaTexto.trim();
      if (cleanTxt.length < 6 || !/[a-zA-Z]/.test(cleanTxt) || !/[0-9]/.test(cleanTxt)) {
        setErroSenhaAluno(
          "A senha precisa ter pelo menos 8 caracteres, misturando letras e números (ex.: Lucas2026)."
        );
        return;
      }
      valorBruto = cleanTxt;
    }

    

    setSalvandoSenhaAluno(true);

    try {
      const supabase = createVerticeBrowserClient();
      const segredoFormatado = formatarSegredoAluno(novaModSenha, valorBruto);

      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        "definir_senha_aluno_completa",
        {
          p_aluno_id: alunoAtual.id,
          p_modo_senha: novaModSenha,
          p_segredo_formatado: segredoFormatado,
          p_pin_saida: null,
        }
      );

      if (rpcErr || !rpcData?.ok) {
        setErroSenhaAluno(
          rpcData?.erro ||
            "Não foi possível salvar a nova senha agora. Confira os campos e tente novamente."
        );
        setSalvandoSenhaAluno(false);
        return;
      }

      setAlunosLocais((prev) =>
        prev.map((a) =>
          a.id === alunoAtual.id
            ? {
                ...a,
                modo_senha_aluno: novaModSenha,
                pin_saida_pais:
                  userTipo !== "aluno" && novoPinPais.trim().length === 4
                    ? novoPinPais.trim()
                    : a.pin_saida_pais,
              }
            : a
        )
      );
      setModalConfigSenhaAluno(false);
      setNovasFiguras([]);
      setNovoPinAluno("");
      setNovaSenhaTexto("");
      setErroSenhaAluno(null);
      notify("Nova senha salva com sucesso! Já vale no próximo login.");
      router.refresh();
    } catch {
      setErroSenhaAluno("Erro de conexão ao salvar a senha. Tente novamente.");
    } finally {
      setSalvandoSenhaAluno(false);
    }
  }

  async function handleSalvarParecerMobile(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoAtual || !profTituloParecer.trim() || !profTextoParecer.trim()) return;
    setEnviandoArquivo(true);
    try {
      let urlAnexo: string | null = null;
      if (profArquivoParecer) {
        const { secureUrl, error: upErr } = await uploadVerticeDocumento(
          "pareceres",
          alunoAtual.id,
          profArquivoParecer
        );
        if (upErr) {
          alert("Erro ao enviar anexo: " + upErr);
          setEnviandoArquivo(false);
          return;
        }
        urlAnexo = secureUrl || null;
      }

      const supabase = createVerticeBrowserClient();
      const { data: inserted, error } = await supabase
        .from("relatorios_especialistas")
        .insert({
          aluno_id: alunoAtual.id,
          especialista_id: null,
          especialista_nome: userName,
          especialidade: userEspecialidade || "Profissional Vértice",
          titulo: profTituloParecer.trim(),
          resumo_clinico: profTextoParecer.trim(),
          data_relatorio: new Date().toISOString().slice(0, 10),
          revisado_pelo_responsavel: papelProfissionalNoAluno(alunoAtual) === "responsavel",
          url_anexo: urlAnexo,
        })
        .select()
        .single();

      if (error) {
        alert("Erro ao salvar parecer: " + error.message);
      } else {
        await supabase.from("timeline_registros").insert({
          aluno_id: alunoAtual.id,
          ator_id: userId,
          ator_nome: `${userName} (${papelProfissionalNoAluno(alunoAtual) === "apoio" ? "Apoio" : "Responsável"})`,
          ambiente: "clinica",
          tipo_evento: "parecer_mobile",
          descricao: `Parecer mobile: ${profTituloParecer.trim()}`,
        });
        if (inserted) setRelatoriosLocais((prev) => [inserted, ...prev]);
        setProfTituloParecer("");
        setProfTextoParecer("");
        setProfArquivoParecer(null);
        notify("Parecer e anexo salvos com segurança (LGPD)!");
        router.refresh();
      }
    } finally {
      setEnviandoArquivo(false);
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
    <div className={isMaster ? "min-h-dvh bg-[#152033] text-[#1F3F7A] flex flex-col items-center justify-center p-0 sm:p-4" : "fixed inset-0 h-dvh w-full overflow-hidden overscroll-none bg-[#EAF2FB] text-[#1F3F7A] flex flex-col items-center justify-center p-0 sm:p-4"}>
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-2xl bg-[#1F3F7A] px-4 py-3 text-xs font-bold text-white shadow-xl">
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
        ref={profPdfRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => {
          setProfArquivoParecer(e.target.files?.[0] || null);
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

      <div className={isMaster ? "flex w-full max-w-5xl flex-col items-center justify-center gap-6 lg:flex-row lg:items-start" : "flex h-full min-h-0 w-full max-w-2xl flex-col items-center justify-center"}>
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
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: "pai", label: "Pais", icon: Users },
                    { id: "professor", label: "Escola", icon: GraduationCap },
                    { id: "aluno", label: "Aluno", icon: Smile },
                    { id: "profissional", label: "Prof.", icon: Stethoscope },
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
        <div className={isMaster ? "relative flex h-dvh min-h-0 w-full max-w-2xl flex-col overflow-hidden bg-[#EAF2FB] sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-[#5A94D4]/25 sm:shadow-xl" : "relative flex h-full min-h-0 w-full max-w-2xl flex-col overflow-hidden bg-[#EAF2FB] sm:rounded-3xl sm:border sm:border-[#5A94D4]/25 sm:shadow-xl"}>
          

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
                  <VerticeLogo variant="plain" size="lg" />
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
                  { id: "pai", title: familiaAtualNome, desc: "Pai, mãe e responsáveis — metas, laudos e autonomia" },
                  { id: "cuidador", title: "Cuidador / ATE", desc: "Rotina do dia e recados para os pais" },
                  { id: "professor", title: "Escola / Professor (AEE)", desc: "Lista de alunos, check-in rápido e provas BNCC" },
                  { id: "aluno", title: `Espaço de ${primeiroNomeAluno}`, desc: "Emoções, montanha, estrelas, jogos e amigo" },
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
              <div className="space-y-2 text-center">
                <Link
                  href="/anamnese"
                  className="inline-block text-[11px] font-extrabold text-[#5A94D4] hover:underline"
                >
                  Fazer Anamnese Inicial / Triagem Funcional →
                </Link>
                <p className="text-[10px] font-semibold text-[#1F3F7A]/70">
                  Conectado como {userEmail} • Proteção LGPD Art. 14
                </p>
              </div>
            </div>
          )}

          {/* ==================================================================
              APP PRINCIPAL (ALUNO | ESCOLA | PAIS)
             ================================================================== */}
          {screen === "app" && (
            <>
              {role === "aluno" && jogoAtivo ? (
                <MotorJogoRouter
                  jogo={jogoAtivo}
                  alunoId={alunoAtual?.id || ""}
                  alunoNome={primeiroNomeAluno}
                  temaVisual={alunoAtualEfetivo?.tema_visual_aluno || alunoAtual?.tema_visual_aluno}
                  hiperfocos={alunoAtualEfetivo?.forcas_hiperfocos || alunoAtual?.forcas_hiperfocos}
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
                    <div className={`flex flex-1 flex-col overflow-hidden ${temaAlunoAtivo.bgClass}`}>
                      {/* HEADER ACOLHEDOR: TEMA SUAVE + IDADE + INTERESSES (ZERO DIAGNÓSTICO) */}
                      <header
                        className="shrink-0 px-5 pt-3 pb-4 text-white"
                        style={{
                          background: temaAlunoAtivo.headerGrad,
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

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setModalTemaAluno((o) => !o)}
                              title="Escolher tema suave e modo de tela"
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                            >
                              <Palette className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setNovaModSenha((alunoAtual?.modo_senha_aluno as ModoSenhaAluno) || "figuras");
                                setNovoPinPais("");
                                setModalConfigSenhaAluno(true);
                              }}
                              title="Minha senha (Figuras / PIN)"
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (modoAlunoTravadoPais) {
                                  setPinSaidaDigitado("");
                                  setErroPinSaida(null);
                                  setModalPinSaida(true);
                                } else if (isMaster) {
                                  setScreen("login");
                                } else {
                                  handleSignOut();
                                }
                              }}
                              title={modoAlunoTravadoPais ? "Sair do Modo Aluno (PIN dos Pais)" : "Sair"}
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                            >
                              {modoAlunoTravadoPais ? (
                                <Lock className="h-4 w-4 text-[#E9A80B]" />
                              ) : (
                                <LogOut className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Sub-card acolhedor: Ano + Idade + Interesses Favoritos */}
                        <div className="mt-3 rounded-2xl border border-white/20 bg-white/15 px-3.5 py-2.5 backdrop-blur-xs">
                          <p className="text-xs font-extrabold text-white">
                            {alunoAtual?.ano_escolar ? `${alunoAtual.ano_escolar} • ` : ""}
                            {idadeTextoAluno}
                            {faixaInteressesAluno ? ` • ${faixaInteressesAluno}` : ""}
                          </p>

                          {/* Trilha da Montanha direto no topo (detecção automática menino/menina) */}
                          {alunoAtualEfetivo && (
                            <AlunoMontanhaTopo
                              aluno={alunoAtualEfetivo}
                              estrelasDiarias={estrelasLocais}
                              trilhaDesbloqueio={trilhaDesbloqueio}
                            />
                          )}
                        </div>
                      </header>

                      {/* MIOLO DO ALUNO */}
                      <main className="vertice-scroll flex-1 min-h-0 overscroll-contain space-y-4 overflow-y-auto px-4 py-4">
                        {/* PAINEL DE PERSONALIZAÇÃO SENSORIAL (5 TEMAS SUAVES + 3 MODOS) */}
                        {modalTemaAluno && (
                          <section className="rounded-2xl border-2 border-[#5A94D4]/45 bg-white p-3.5 text-xs shadow-sm space-y-3">
                            <div className="flex items-center justify-between">
                              <p className="font-extrabold text-[#1F3F7A]">Deixe do seu jeito (Conforto Sensorial)</p>
                              <button
                                type="button"
                                onClick={() => setModalTemaAluno(false)}
                                className="cursor-pointer rounded-full p-1 text-[#1F3F7A]/60 hover:bg-[#EAF2FB]"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-[#5A94D4]">Tema suave:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {Object.entries(TEMAS_ALUNO).map(([k, t]) => (
                                  <button
                                    key={k}
                                    type="button"
                                    onClick={() => handleSalvarPersonalizacaoAluno(undefined, k)}
                                    className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                                      temaAlunoKey === k
                                        ? "bg-[#1F3F7A] text-white"
                                        : "border border-[#5A94D4]/25 bg-[#EAF2FB]/50 text-[#1F3F7A]"
                                    }`}
                                  >
                                    {t.emoji} {t.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-[#5A94D4]">Modo da tela:</p>
                              <div className="grid grid-cols-3 gap-1.5">
                                {MODOS_INTERFACE_ALUNO.map((md) => (
                                  <button
                                    key={md.id}
                                    type="button"
                                    onClick={() => handleSalvarPersonalizacaoAluno(md.id, undefined)}
                                    className={`cursor-pointer rounded-xl p-2 text-center text-[10px] font-extrabold transition ${
                                      modoInterfaceAtivo === md.id
                                        ? "bg-[#1F3F7A] text-white"
                                        : "border border-[#5A94D4]/25 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                                    }`}
                                  >
                                    {md.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </section>
                        )}

                        {alunoTab === "caa" && alunoAtual && Boolean(alunoAtualEfetivo?.caa_ativa_aluno) && (
                          <PranchaCaa
                            alunoId={alunoAtual.id}
                            alunoNome={primeiroNomeAluno}
                            horarioEscolarInicio={alunoAtualEfetivo?.horario_escolar_inicio || "07:30"}
                            horarioEscolarFim={alunoAtualEfetivo?.horario_escolar_fim || "12:00"}
                            onAvisoRegistrado={(msg) => notify(msg)}
                          />
                        )}

                        {alunoTab === "missoes" && (
                          <>
                            {/* BARRINHA COM OS 3 BOTÕES DA BATERIA */}
                            {/* 1. SUAS EMOÇÕES (EMOJIS DO CELULAR — ITEM 12) */}
                            {alunoAtualEfetivo && (
                              <AlunoEmocoesCard
                                alunoId={alunoAtualEfetivo.id}
                                alunoNome={primeiroNomeAluno}
                                onNotify={notify}
                              />
                            )}

                            {/* 2. AJUDANTE IA (SOMENTE SE AUTORIZADO PELOS PAIS — LGPD ART. 14) */}
                            {alunoAtualEfetivo && (
                              <AlunoAmigoVozCard
                                aluno={alunoAtualEfetivo}
                                metasAutonomia={metasAutonomia}
                                metasAluno={metas}
                                jogoDoDia={jogosLocais.find((j) => j.aluno_id === alunoAtualEfetivo.id) || null}
                                totalEstrelas={totalEstrelasAlunoAtual}
                                onAbrirJogoDoDia={(jg) => {
                                  const match = jogosLocais.find((j) => j.aluno_id === alunoAtualEfetivo.id) || jg;
                                  setJogoAtivo(match);
                                }}
                                onNotify={notify}
                              />
                            )}

                            {metasDoAluno.length > 0 && (
                              <section className="rounded-2xl border-2 border-[#5A94D4]/30 bg-white p-3.5 shadow-2xs space-y-2">
                                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                  🎯 Minha Missão de Hoje
                                </p>
                                {metasDoAluno.slice(0, 3).map((mt: any) => (
                                  <div key={mt.id} className="rounded-xl bg-[#EAF2FB]/65 px-3 py-2 text-xs">
                                    <p className="font-extrabold text-[#1F3F7A]">{mt.habilidade || mt.titulo}</p>
                                    {mt.atividade_nome && (
                                      <p className="mt-0.5 text-[11px] text-[#1F3F7A]/80">{mt.atividade_nome}</p>
                                    )}
                                  </div>
                                ))}
                              </section>
                            )}

                            {/* 3. AVENTUREIRO NA MONTANHA + CALENDÁRIO + TRILHA 7 ESTRELAS (ITENS 13-17) */}
                            {alunoAtualEfetivo && (
                              <AlunoMontanhaEstrelasCard
                                aluno={alunoAtualEfetivo}
                                estrelasDiarias={estrelasLocais}
                                trilhaDesbloqueio={trilhaDesbloqueio}
                                onAbrirItemDesbloqueado={(item) => {
                                  const jgExistente = jogosLocais.find((j) => j.aluno_id === alunoAtualEfetivo.id);
                                  setJogoAtivo({
                                    ...(jgExistente || {}),
                                    id: jgExistente?.id || item.id,
                                    titulo: item.titulo,
                                    motor_jogo: item.motor_jogo || 'memoria',
                                  });
                                }}
                                onNotify={notify}
                              />
                            )}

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

                                      <div className="mt-2 flex items-start justify-between gap-2">
                                        <h4 className="text-base font-extrabold text-[#1F3F7A]">
                                          {m.titulo_personalizado}
                                        </h4>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            falarTextoPtBr(
                                              `${m.titulo_personalizado}. ${m.descricao_cognitiva || "Vamos começar no seu ritmo!"}`
                                            )
                                          }
                                          className="shrink-0 cursor-pointer rounded-lg bg-[#EAF2FB] p-1.5 text-[#5A94D4] hover:bg-[#1F3F7A] hover:text-white"
                                          title="Ouvir missão"
                                        >
                                          <Volume2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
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
                            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-1 text-xs shadow-2xs">
                              <button
                                type="button"
                                onClick={() => setAlunoJogosSubTab("jogos")}
                                className={`cursor-pointer rounded-xl py-2 font-extrabold transition ${
                                  alunoJogosSubTab === "jogos"
                                    ? "bg-[#1F3F7A] text-white"
                                    : "text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                                }`}
                              >
                                🎮 Jogos Livres
                              </button>
                              <button
                                type="button"
                                onClick={() => setAlunoJogosSubTab("historias")}
                                className={`cursor-pointer rounded-xl py-2 font-extrabold transition ${
                                  alunoJogosSubTab === "historias"
                                    ? "bg-[#1F3F7A] text-white"
                                    : "text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                                }`}
                              >
                                📖 Histórias Calmas
                              </button>
                            </div>

                            {alunoJogosSubTab === "historias" ? (
                              <TrilhasMicrolicoes
                                role="aluno"
                                userId={userId}
                                aluno={alunoAtual}
                                microlicoes={microlicoes}
                                interacoesIniciais={microlicoesInteracoes}
                                onNotify={notify}
                              />
                            ) : (
                            <>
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
                                      aria-label={`Jogar ${bj.titulo} sem compromisso`}
                                      className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#1F3F7A]/25 bg-[#EAF2FB] px-3 py-2.5 text-xs font-extrabold text-[#1F3F7A]"
                                    >
                                      <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                                      <span className="truncate">Jogar: {bj.titulo}</span>
                                    </button>
                                  )}
                                </div>
                              ))}
                            </section>
                            </>
                            )}
                          </div>
                        )}

                        {alunoTab === "ia" && Boolean(alunoAtualEfetivo?.ia_amigo_conversa_ativa) && (
                          <div className="flex h-full min-h-0 flex-col gap-2"><div className="vertice-scroll flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-0.5">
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
                            {carregandoHistorico && chatHistory.length === 0 && (
                              <p className="py-2 text-center text-[11px] font-semibold text-[#5A94D4]">
                                Carregando conversa anterior...
                              </p>
                            )}
                            {chatHistory.length > 0 && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={limparConversaIa}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#1F3F7A]/70 hover:text-[#1F3F7A]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Nova conversa
                                </button>
                              </div>
                            )}
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user" ? "ml-6 bg-[#1F3F7A] font-semibold text-white" : (role as string) !== "profissional" ? "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]" : item.riskLevel === "vermelho"
                                    ? "mr-2 border-2 border-red-400 bg-red-50 text-[#1F3F7A]"
                                    : item.riskLevel === "laranja"
                                    ? "mr-2 border-2 border-orange-300 bg-orange-50/80 text-[#1F3F7A]"
                                    : item.riskLevel === "amarelo"
                                    ? "mr-2 border border-amber-300 bg-amber-50/70 text-[#1F3F7A]"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {(role as string) === "profissional" && item.from === "ia" && item.riskLevel && item.riskLevel !== "verde" && (
                                  <span
                                    className={`mb-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                      item.riskLevel === "vermelho"
                                        ? "bg-red-600 text-white"
                                        : item.riskLevel === "laranja"
                                        ? "bg-orange-500 text-white"
                                        : "bg-amber-400 text-[#1F3F7A]"
                                    }`}
                                  >
                                    {item.riskLevel === "vermelho"
                                      ? "Alerta Prioritário • Proteção"
                                      : item.riskLevel === "laranja"
                                      ? "Atenção • Baseado em Evidência"
                                      : "Alinhar com a Profissional"}
                                  </span>
                                )}
                                {item.from === "user" ? (
                                  item.text
                                ) : item.text ? (
                                  <div>
                                    <VerticeMarkdown content={item.text} />
                                    {(role as string) === "aluno" ? (
                                      <button
                                        type="button"
                                        onClick={() => falarTextoPtBr(item.text)}
                                        className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
                                      >
                                        <Volume2 className="h-3 w-3 text-[#5A94D4]" />
                                        Ouvir resposta
                                      </button>
                                    ) : (
                                      !loadingIa && (
                                        <div className="mt-2 flex items-center gap-1.5 border-t border-[#EAF2FB] pt-2">
                                          <span className="text-[9px] font-bold text-[#1F3F7A]/55">
                                            Funcionou?
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "funcionou"
                                                ? "bg-emerald-600 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-emerald-100"
                                            }`}
                                          >
                                            <ThumbsUp className="h-2.5 w-2.5" />
                                            Sim
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "nao_funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "nao_funcionou"
                                                ? "bg-amber-500 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-amber-100"
                                            }`}
                                          >
                                            <ThumbsDown className="h-2.5 w-2.5" />
                                            Não
                                          </button>
                                        </div>
                                      )
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5A94D4]">
                                    Escrevendo resposta...
                                  </span>
                                )}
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
                            <div ref={chatEndRef} /></div><form
                              onSubmit={(e) => {
                                e.preventDefault();
                                enviarPerguntaIa(chatMsg);
                              }}
                              className="flex shrink-0 gap-2 pt-2"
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

                      {/* BARRA INFERIOR ALUNO: MISSÕES | CAA | JOGOS | AJUDANTE IA */}
                      <nav className="flex min-h-16 shrink-0 justify-around items-center border-t border-[#5A94D4]/20 bg-white px-1 pb-[env(safe-area-inset-bottom)]">
                        {[
                          { id: "missoes", label: "Missões", icon: Star },
                          { id: "caa", label: "Falar CAA", icon: MessageSquareHeart },
                          { id: "jogos", label: "Jogos", icon: Gamepad2 },
                          { id: "ia", label: "Ajudante", icon: Sparkles },
                        ].filter((t) => {
                              if (t.id === "caa" && !alunoAtualEfetivo?.caa_ativa_aluno) return false;
                              const lbl = String((t as any).label || "");
                              const ehAbaIa = t.id === "ia" || t.id === "ajudante" || t.id === "ajuda" || /ajudante|ia\b/i.test(lbl);
                              if (ehAbaIa && !alunoAtualEfetivo?.ia_amigo_conversa_ativa) return false;
                              return true;
                            }).map((tab) => {
                          const Icon = tab.icon;
                          const active = alunoTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setAlunoTab(tab.id as typeof alunoTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-extrabold ${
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
                    <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-[#EAF2FB]">
                      <header
                        className="shrink-0 px-5 pt-3 pb-4 text-white"
                        style={{
                          background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                              Portal da Escola • {userTipo === "coordenador_escola" ? "Coordenação Pedagógica" : userTipo === "diretor_escola" ? "Direção Escolar" : userTipo === "professor_aee" ? "Professor(a) AEE" : userTipo === "apoio_escolar" ? "Apoio Escolar" : "Professor(a)"}
                            </p>
                            <h2 className="mt-0.5 text-lg font-extrabold text-white">
                              Minha Turma Vértice ({alunosLocais.length})
                            </h2>
                          </div>
                          <button
                            type="button"
                            title="Sair da conta"
                            aria-label="Sair da conta"
                            onClick={() => (isMaster ? setScreen("login") : handleSignOut())}
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                          >
                            <LogOut className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#EAF2FB]">
                          Toque em um aluno para marcar presença, rotina do dia ou enviar atividade BNCC.
                        </p>
                      </header>

                      <main className="vertice-scroll flex-1 min-h-0 overscroll-contain space-y-3 overflow-y-auto px-4 py-4">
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
                                                                            
                            <LaudosMobileCard
                                        mode="professor"
                                        alunoId={al.id}
                                        alunoNome={al.nome}
                                        userId={userId}
                                        laudos={laudosAlunos}
                                        podeUsarIa={false}
                                        onNotify={notify}
                                      />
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
                                      <Link
                                        href={`/anamnese?modo=professor&aluno=${encodeURIComponent(al.id)}&nome=${encodeURIComponent(al.nome)}&origem=professor`}
                                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-white py-2 text-[11px] font-extrabold text-[#1F3F7A] transition hover:bg-[#EAF2FB]"
                                      >
                                        <ClipboardList className="h-3.5 w-3.5 text-[#5A94D4]" />
                                        Responder Triagem Escolar (5 perguntas)
                                      </Link>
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

                        {/* ABA TRILHAS ESCOLA: MICRO-LIÇÕES DUA, SINAIS & LIVROS */}
                        {escolaTab === "trilhas" && (
                          <TrilhasMicrolicoes
                            role="professor"
                            userId={userId}
                            aluno={alunoAtual}
                            microlicoes={microlicoes}
                            interacoesIniciais={microlicoesInteracoes}
                            onNotify={notify}
                          />
                        )}

                        {/* ABA 3 ESCOLA: APOIO IA DUA */}
                        {escolaTab === "ia" && (
                          <div className="flex h-full min-h-0 flex-col gap-2"><div className="vertice-scroll flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-0.5">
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
                            {carregandoHistorico && chatHistory.length === 0 && (
                              <p className="py-2 text-center text-[11px] font-semibold text-[#5A94D4]">
                                Carregando conversa anterior...
                              </p>
                            )}
                            {chatHistory.length > 0 && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={limparConversaIa}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#1F3F7A]/70 hover:text-[#1F3F7A]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Nova conversa
                                </button>
                              </div>
                            )}
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user" ? "ml-6 bg-[#1F3F7A] font-semibold text-white" : (role as string) !== "profissional" ? "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]" : item.riskLevel === "vermelho"
                                    ? "mr-2 border-2 border-red-400 bg-red-50 text-[#1F3F7A]"
                                    : item.riskLevel === "laranja"
                                    ? "mr-2 border-2 border-orange-300 bg-orange-50/80 text-[#1F3F7A]"
                                    : item.riskLevel === "amarelo"
                                    ? "mr-2 border border-amber-300 bg-amber-50/70 text-[#1F3F7A]"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {(role as string) === "profissional" && item.from === "ia" && item.riskLevel && item.riskLevel !== "verde" && (
                                  <span
                                    className={`mb-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                      item.riskLevel === "vermelho"
                                        ? "bg-red-600 text-white"
                                        : item.riskLevel === "laranja"
                                        ? "bg-orange-500 text-white"
                                        : "bg-amber-400 text-[#1F3F7A]"
                                    }`}
                                  >
                                    {item.riskLevel === "vermelho"
                                      ? "Alerta Prioritário • Proteção"
                                      : item.riskLevel === "laranja"
                                      ? "Atenção • Baseado em Evidência"
                                      : "Alinhar com a Profissional"}
                                  </span>
                                )}
                                {item.from === "user" ? (
                                  item.text
                                ) : item.text ? (
                                  <div>
                                    <VerticeMarkdown content={item.text} />
                                    {(role as string) === "aluno" ? (
                                      <button
                                        type="button"
                                        onClick={() => falarTextoPtBr(item.text)}
                                        className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
                                      >
                                        <Volume2 className="h-3 w-3 text-[#5A94D4]" />
                                        Ouvir resposta
                                      </button>
                                    ) : (
                                      !loadingIa && (
                                        <div className="mt-2 flex items-center gap-1.5 border-t border-[#EAF2FB] pt-2">
                                          <span className="text-[9px] font-bold text-[#1F3F7A]/55">
                                            Funcionou?
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "funcionou"
                                                ? "bg-emerald-600 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-emerald-100"
                                            }`}
                                          >
                                            <ThumbsUp className="h-2.5 w-2.5" />
                                            Sim
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "nao_funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "nao_funcionou"
                                                ? "bg-amber-500 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-amber-100"
                                            }`}
                                          >
                                            <ThumbsDown className="h-2.5 w-2.5" />
                                            Não
                                          </button>
                                        </div>
                                      )
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5A94D4]">
                                    Escrevendo resposta...
                                  </span>
                                )}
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
                            <div ref={chatEndRef} /></div><form
                              onSubmit={(e) => {
                                e.preventDefault();
                                enviarPerguntaIa(chatMsg);
                              }}
                              className="flex shrink-0 gap-2 pt-2"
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
                              <AnexoMidiaRelato
                                alunoId={escolaSheetRelato.aluno.id}
                                fotoUrl={escolaFotoUrl}
                                audioUrl={escolaAudioUrl}
                                onChangeFoto={setEscolaFotoUrl}
                                onChangeAudio={setEscolaAudioUrl}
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
                                          <p className="font-extrabold">{mt.habilidade || mt.titulo}</p>
                                          {mt.descricao && (
                                            <p className="mt-0.5 text-[10px] text-[#1F3F7A]/75">
                                              {mt.atividade_nome || mt.descricao}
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

                      {/* BARRA INFERIOR ESCOLA: ALUNOS | BNCC | TRILHAS | APOIO IA */}
                      <nav className="grid min-h-16 shrink-0 grid-cols-4 border-t border-[#5A94D4]/20 bg-white px-1 pb-[env(safe-area-inset-bottom)]">
                        {[
                          { id: "alunos", label: "Alunos", icon: Users },
                          { id: "bncc", label: "BNCC", icon: BookOpen },
                          { id: "trilhas", label: "Trilhas", icon: BookMarked },
                          { id: "ia", label: "Apoio IA", icon: Sparkles },
                        ].map((tab) => {
                          const Icon = tab.icon;
                          const active = escolaTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setEscolaTab(tab.id as typeof escolaTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-extrabold ${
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

                  {/* VISÃO CUIDADOR / ATE (ROTINA + RECADOS PARA OS PAIS) */}
                        {role === "cuidador" && (
                          <CuidadorAteView
                            userId={userId}
                            userName={userName}
                            alunos={alunos}
                            metasAutonomia={metasAutonomia}
                            recadosIniciais={recadosCuidador}
                            onNotify={notify}
                          />
                        )}

                        {/* ==========================================================
                      VISÃO 3 — PAIS / FAMÍLIA (IRMÃOS + FOTO + METAS EM FAMÍLIA)
                     ========================================================== */}
                  {role === "pai" && (
                    <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-[#EAF2FB]">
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

                      <main className="vertice-scroll flex-1 min-h-0 overscroll-contain space-y-3.5 overflow-y-auto px-4 py-4">
                        {/* ====================================================
                            ABA 1 PAIS: FAMÍLIA & METAS (LIMPA E ENXUTA)
                           ==================================================== */}
                        {paiTab === "hoje" && (
                          <>
                            {!alunoAtual && (
                              <div className="space-y-3 rounded-2xl border-2 border-[#5A94D4]/35 bg-white p-5 text-center text-xs shadow-xs">
                                <p className="text-sm font-extrabold text-[#1F3F7A]">
                                  Cadastre sua criança para começar!
                                </p>
                                <p className="text-[11px] text-[#1F3F7A]/75">
                                  Preencha a ficha rápida, responda a Anamnese da Família e faça o check-in lúdico com ela.
                                </p>
                                <Link
                                  href="/cadastrar-crianca"
                                  className="flex h-11 w-full items-center justify-center rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white"
                                >
                                  + Cadastrar minha criança (Ficha + Anamnese)
                                </Link>
                                <Link
                                  href="/convite"
                                  className="flex h-10 w-full items-center justify-center rounded-xl border border-dashed border-[#5A94D4]/50 bg-[#EAF2FB]/40 text-xs font-bold text-[#1F3F7A]"
                                >
                                  Resgatar código de convite
                                </Link>
                              </div>
                            )}

                            {/* Atalho Modo Aluno (com trava de saída PIN) + Convite */}
                            {alunoAtual && (
                              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#5A94D4]/30 bg-white px-3.5 py-2.5 text-xs shadow-2xs">
                                <div className="min-w-0">
                                  <p className="truncate font-extrabold text-[#1F3F7A]">
                                    Entregar celular para {primeiroNomeAluno}?
                                  </p>
                                  <p className="text-[10px] text-[#1F3F7A]/70">
                                    Abre no Modo Aluno com trava de PIN para sair.
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    title="Alterar PIN da família"
                                    aria-label="Alterar PIN da família"
                                    onClick={() => {
                                      setPinAtualPais("");
                                      setNovoPinPais("");
                                      setErroPinPais(null);
                                      setPinObrigatorioModoAluno(false);
                                      setModalTrocarPinPais(true);
                                    }}
                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB] text-[#1F3F7A] hover:bg-white"
                                  >
                                    <KeyRound className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const pinAindaPadrao =
                                        !alunoAtual.pin_saida_pais ||
                                        alunoAtual.pin_saida_pais === "2026" ||
                                        alunoAtual.pin_saida_pais === "__PADRAO__";
                                      if (pinAindaPadrao) {
                                        setPinAtualPais("");
                                        setNovoPinPais("");
                                        setErroPinPais(null);
                                        setPinObrigatorioModoAluno(true);
                                        setModalTrocarPinPais(true);
                                        return;
                                      }
                                      setModoAlunoTravadoPais(true);
                                      setPinSaidaBloqueado(false);
                                      setRole("aluno");
                                      setAlunoTab("missoes");
                                      setJogoAtivo(null);
                                      notify("Modo Aluno ativado! Use o cadeado no topo para voltar ao espaço da família.");
                                    }}
                                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#5A94D4] px-3 py-2 text-[10px] font-extrabold text-white shadow-2xs"
                                  >
                                    <Smile className="h-3.5 w-3.5" />
                                    Modo Aluno
                                  </button>
                                </div>
                              </div>
                            )}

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

                            {alunoAtual && (
                              <CodigoVinculoFamilia
                                alunoId={alunoAtual.id}
                                alunoNome={primeiroNomeAluno}
                                profissionalAtualId={alunoAtual.profissional_responsavel_id}
                                onNotify={notify}
                              />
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
                                  Plano Individual
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#1F3F7A]/70">
                                Jogos de tabuleiro, receitas fáceis, passeios e vivências em casa. Toque no card para ver a dica sensorial.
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
                                      <p className="font-extrabold text-[#1F3F7A]">{m.habilidade || m.titulo}</p>
                                      {(m.atividade_nome || m.descricao) && (
                                        <p className="mt-0.5 text-[11px] text-[#1F3F7A]/85">
                                          <strong>Atividade:</strong> {m.atividade_nome || m.descricao}
                                        </p>
                                      )}
                                      <p className="mt-1 text-[10px] font-bold text-[#5A94D4]">
                                        {m.meta_semanal_familia ? String(m.meta_semanal_familia) + "x por semana em casa" : "No ritmo da família"}
                                        {m.duracao_sessao_min ? " • " + String(m.duracao_sessao_min) + " min" : ""}
                                      </p>
                                      <div className="mt-2 flex gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => registrarRetornoMetaFamilia(m, "fizemos")}
                                          className={"flex-1 cursor-pointer rounded-lg py-1.5 text-[10.5px] font-extrabold transition " + (retornosMetaHoje[m.id] === "fizemos" ? "bg-emerald-600 text-white" : "border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50")}
                                        >
                                          ✓ Fizemos hoje
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => registrarRetornoMetaFamilia(m, "nao_conseguimos")}
                                          className={"flex-1 cursor-pointer rounded-lg py-1.5 text-[10.5px] font-extrabold transition " + (retornosMetaHoje[m.id] === "nao_conseguimos" ? "bg-amber-600 text-white" : "border border-amber-300 bg-white text-amber-900 hover:bg-amber-50")}
                                        >
                                          Não conseguimos
                                        </button>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </section>

                            {/* ROTINAS OPCIONAIS DA CASA (SUGERIDAS NO PEI — PAIS LIGAM/DESLIGAM SEM CULPA) */}
                            {(() => {
                              const rotinasAl = rotinasLocais.filter((r) => r.aluno_id === alunoAtual?.id);
                              if (rotinasAl.length === 0) return null;
                              return (
                                <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                      Rotinas da Casa (Opcional)
                                    </h3>
                                    <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[9px] font-bold text-[#1F3F7A]">
                                      No seu ritmo
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[10px] text-[#1F3F7A]/70">
                                    Sugestões leves para o dia a dia. Você pode pausar qualquer item sem culpa!
                                  </p>
                                  <div className="mt-2.5 space-y-2">
                                    {rotinasAl.map((rot) => (
                                      <div
                                        key={rot.id}
                                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                                          rot.ativa
                                            ? "border-[#5A94D4]/25 bg-[#EAF2FB]/45"
                                            : "border-slate-200 bg-slate-50 opacity-65"
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <p className="font-extrabold text-[#1F3F7A]">{rot.titulo}</p>
                                          <p className="text-[10px] text-[#1F3F7A]/70">
                                            {rot.periodo_dia}
                                            {rot.horario_sugerido ? ` • ${rot.horario_sugerido}` : ""}
                                          </p>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => handleToggleRotinaOpcional(rot)}
                                          className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                                            rot.ativa
                                              ? "bg-[#1F3F7A] text-white"
                                              : "border border-[#5A94D4]/30 bg-white text-[#1F3F7A]"
                                          }`}
                                        >
                                          {rot.ativa ? "Ativa" : "Pausada"}
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </section>
                              );
                            })()}

                            {alunoAtual && (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                  href={`/anamnese?modo=pais&aluno=${encodeURIComponent(alunoAtual.id)}&nome=${encodeURIComponent(alunoAtual.nome)}&fluxo=familia&origem=pai`}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#5A94D4]/35 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                                >
                                  <ClipboardList className="h-3.5 w-3.5 text-[#5A94D4]" />
                                  Responder Anamnese
                                </Link>
                                <Link
                                  href="/cadastrar-crianca"
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#5A94D4]/35 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                                >
                                  + Cadastrar outro(a) filho(a)
                                </Link>
                              </div>
                            )}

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
                                  Registre na aba <strong>Linha do Tempo</strong> para ciência da profissional.
                                </p>
                              </div>
                              <span className="shrink-0 rounded-xl bg-[#EAF2FB] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                Registrar →
                              </span>
                            </button>
                          
                            {alunoAtual && (
                              <FamiliaAutonomiaCard
                                alunoId={alunoAtual.id}
                                alunoNome={primeiroNomeAluno}
                                userId={userId}
                                metasIniciais={metasAutonomia}
                                onNotify={notify}
                              />
                            )}
                            {alunoAtualEfetivo && (
                              <FamiliaControlesAlunoCard
                                aluno={alunoAtualEfetivo}
                                estrelasDiarias={estrelasLocais}
                                metasAluno={metas}
                                metasFamilia={metasFamLocais}
                                metasAutonomia={metasAutonomia}
                                modo="estrela"
                                onEstrelaAlterada={(novas) => setEstrelasLocais(novas)}
                                onAlunoAtualizado={(patch) =>
                                  setAlunoOverrides((prev) => ({
                                    ...prev,
                                    [alunoAtualEfetivo.id]: {
                                      ...(prev[alunoAtualEfetivo.id] || {}),
                                      ...patch,
                                    },
                                  }))
                                }
                                onNotify={notify}
                              />
                            )}
                            {alunoAtual && (
                              <FamiliaMedicacaoCard
                                alunoId={alunoAtual.id}
                                alunoNome={primeiroNomeAluno}
                                userId={userId}
                                userName={userName}
                                medicamentosIniciais={medicamentosAlunos}
                                relatosIniciais={medicamentosRelatos}
                                onNotify={notify}
                              />
                            )}
                            {alunoAtual && (
                              <LaudosMobileCard
                                mode="pai"
                                alunoId={alunoAtual.id}
                                alunoNome={alunoAtual.nome}
                                userId={userId}
                                laudos={laudosAlunos}
                                podeUsarIa={false}
                                onNotify={notify}
                              />
                            )}
                            {alunoAtual && (
                              <FamiliaAlertasPush
                                userId={userId}
                                alunoId={alunoAtual.id}
                                alunoNome={primeiroNomeAluno}
                                userName={userName}
                                notificacoesIniciais={notificacoesFamilia}
                                lembretesIniciais={lembretesPush}
                                metasAluno={metas}
                                rotinasAluno={rotinasLocais}
                                onNotify={notify}
                              />
                            )}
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
                                {alunoAtual && (
                                  <AnexoMidiaRelato
                                    alunoId={alunoAtual.id}
                                    fotoUrl={relatoFotoUrl}
                                    audioUrl={relatoAudioUrl}
                                    onChangeFoto={setRelatoFotoUrl}
                                    onChangeAudio={setRelatoAudioUrl}
                                  />
                                )}
                                <button
                                  type="submit"
                                  disabled={salvandoRelato}
                                  className="w-full cursor-pointer rounded-2xl bg-[#1F3F7A] py-3 text-xs font-extrabold text-white"
                                >
                                  {salvandoRelato ? "Enviando..." : "Enviar Relato para a Profissional"}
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
                                {alunoAtual && (
                                  <AnexoMidiaRelato
                                    alunoId={alunoAtual.id}
                                    fotoUrl={passeioFotoUrl}
                                    audioUrl={passeioAudioUrl}
                                    onChangeFoto={setPasseioFotoUrl}
                                    onChangeAudio={setPasseioAudioUrl}
                                  />
                                )}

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
                                Linha do Tempo — {primeiroNomeAluno} ({relatosDoAluno.length})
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
                                      {(r.anexo_foto_url || r.anexo_audio_url) && (
                                        <div className="mt-2 space-y-1.5">
                                          {r.anexo_foto_url && (
                                            <a
                                              href={r.anexo_foto_url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="block"
                                            >
                                              <img
                                                src={r.anexo_foto_url}
                                                alt="Anexo do relato"
                                                className="max-h-36 rounded-xl border border-[#5A94D4]/25 object-cover"
                                              />
                                            </a>
                                          )}
                                          {r.anexo_audio_url && (
                                            <audio controls src={r.anexo_audio_url} className="h-8 w-full" />
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>
                            </section>
                          </div>
                        )}

                        {/* ====================================================
                            ABA TRILHAS PAIS: MICRO-LIÇÕES, SINAIS & LIVROS
                           ==================================================== */}
                        {paiTab === "trilhas" && (
                          <TrilhasMicrolicoes
                            role="pai"
                            userId={userId}
                            aluno={alunoAtual}
                            microlicoes={microlicoes}
                            interacoesIniciais={microlicoesInteracoes}
                            onNotify={notify}
                          />
                        )}

                        {/* ====================================================
                            ABA 3 PAIS: APOIO IA
                           ==================================================== */}
                        {paiTab === "ia" && (
                          <div className="flex h-full min-h-0 flex-col gap-2"><div className="vertice-scroll flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-0.5">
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
                            {carregandoHistorico && chatHistory.length === 0 && (
                              <p className="py-2 text-center text-[11px] font-semibold text-[#5A94D4]">
                                Carregando conversa anterior...
                              </p>
                            )}
                            {chatHistory.length > 0 && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={limparConversaIa}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#1F3F7A]/70 hover:text-[#1F3F7A]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Nova conversa
                                </button>
                              </div>
                            )}
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user" ? "ml-6 bg-[#1F3F7A] font-semibold text-white" : (role as string) !== "profissional" ? "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]" : item.riskLevel === "vermelho"
                                    ? "mr-2 border-2 border-red-400 bg-red-50 text-[#1F3F7A]"
                                    : item.riskLevel === "laranja"
                                    ? "mr-2 border-2 border-orange-300 bg-orange-50/80 text-[#1F3F7A]"
                                    : item.riskLevel === "amarelo"
                                    ? "mr-2 border border-amber-300 bg-amber-50/70 text-[#1F3F7A]"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {(role as string) === "profissional" && item.from === "ia" && item.riskLevel && item.riskLevel !== "verde" && (
                                  <span
                                    className={`mb-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                      item.riskLevel === "vermelho"
                                        ? "bg-red-600 text-white"
                                        : item.riskLevel === "laranja"
                                        ? "bg-orange-500 text-white"
                                        : "bg-amber-400 text-[#1F3F7A]"
                                    }`}
                                  >
                                    {item.riskLevel === "vermelho"
                                      ? "Alerta Prioritário • Proteção"
                                      : item.riskLevel === "laranja"
                                      ? "Atenção • Baseado em Evidência"
                                      : "Alinhar com a Profissional"}
                                  </span>
                                )}
                                {item.from === "user" ? (
                                  item.text
                                ) : item.text ? (
                                  <div>
                                    <VerticeMarkdown content={item.text} />
                                    {(role as string) === "aluno" ? (
                                      <button
                                        type="button"
                                        onClick={() => falarTextoPtBr(item.text)}
                                        className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
                                      >
                                        <Volume2 className="h-3 w-3 text-[#5A94D4]" />
                                        Ouvir resposta
                                      </button>
                                    ) : (
                                      !loadingIa && (
                                        <div className="mt-2 flex items-center gap-1.5 border-t border-[#EAF2FB] pt-2">
                                          <span className="text-[9px] font-bold text-[#1F3F7A]/55">
                                            Funcionou?
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "funcionou"
                                                ? "bg-emerald-600 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-emerald-100"
                                            }`}
                                          >
                                            <ThumbsUp className="h-2.5 w-2.5" />
                                            Sim
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "nao_funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "nao_funcionou"
                                                ? "bg-amber-500 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-amber-100"
                                            }`}
                                          >
                                            <ThumbsDown className="h-2.5 w-2.5" />
                                            Não
                                          </button>
                                        </div>
                                      )
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5A94D4]">
                                    Escrevendo resposta...
                                  </span>
                                )}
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
                            <div ref={chatEndRef} /></div><form
                              onSubmit={(e) => {
                                e.preventDefault();
                                enviarPerguntaIa(chatMsg);
                              }}
                              className="flex shrink-0 gap-2 pt-2"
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
                      
                        {paiTab === "plano" && (
                          <div className="space-y-4">
                          {alunoAtualEfetivo && (
                            <FamiliaPeiCard
                              aluno={alunoAtualEfetivo}
                              pei={(peisEscolares || []).find((p: any) => p.aluno_id === alunoAtualEfetivo.id) || null}
                              nomeResponsavel={userName}
                              onNotify={notify}
                            />
                          )}
                          {alunoAtualEfetivo && (
                              <FamiliaControlesAlunoCard
                                aluno={alunoAtualEfetivo}
                                estrelasDiarias={estrelasLocais}
                                modo="autorizacoes"
                                onEstrelaAlterada={(novas) => setEstrelasLocais(novas)}
                                onAlunoAtualizado={(patch) =>
                                  setAlunoOverrides((prev) => ({
                                    ...prev,
                                    [alunoAtualEfetivo.id]: {
                                      ...(prev[alunoAtualEfetivo.id] || {}),
                                      ...patch,
                                    },
                                  }))
                                }
                                onNotify={notify}
                              />
                            )}
                            <FamiliaDadosResponsavelCard
                              userId={userId}
                              userEmail={userEmail}
                              perfilCompleto={perfilCompleto}
                              alunoAtual={alunoAtual}
                              onNotify={notify}
                            />
                            <FamiliaPlanoMobile
                            userId={userId}
                            userName={userName}
                            assinaturaFamilia={assinaturaFamilia}
                            lgpdAceiteEm={lgpdAceiteEm}
                            lgpdVersao={lgpdVersao}
                            criadoEm={criadoEmUsuario}
                            pushAtivo={pushAtivo}
                            onAtivarPush={handleAtivarPush}
                            onNotify={notify}
                          />
                                                  </div>
                        )}

                      </main>

                      {/* BARRA INFERIOR PAIS: METAS | LINHA DO TEMPO | TRILHAS | APOIO IA */}
                      <nav className="grid min-h-16 shrink-0 grid-cols-5 border-t border-[#5A94D4]/20 bg-white px-1 pb-[env(safe-area-inset-bottom)]">
                        {[
                          { id: "hoje", label: "Metas", icon: HeartHandshake },
                          { id: "relatar", label: "Linha", icon: BookOpen },
                          { id: "trilhas", label: "Trilhas", icon: BookMarked },
                          { id: "ia", label: "Apoio IA", icon: Sparkles },
                          { id: "plano", label: "Plano", icon: CreditCard }
                        ].map((tab) => {
                          const Icon = tab.icon;
                          const active = paiTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setPaiTab(tab.id as typeof paiTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-extrabold ${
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
                      VISÃO 4 — PROFISSIONAL & PROFISSIONAL DE APOIO (MOBILE)
                     ========================================================== */}
                  {role === "profissional" && (
                    <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-[#EAF2FB]">
                      <header
                        className="shrink-0 px-5 pt-3 pb-4 text-white"
                        style={{
                          background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                              App Profissional Vértice
                            </p>
                            <h2 className="mt-0.5 text-lg font-extrabold text-white">
                              Olá, {userName.split(" ").slice(0, 2).join(" ")}
                            </h2>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Link
                              href="/convite"
                              title="Resgatar código de convite"
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                            >
                              <Ticket className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => (isMaster ? setScreen("login") : handleSignOut())}
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white"
                            >
                              <LogOut className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#EAF2FB]">
                          {alunosLocais.length}{" "}
                          {alunosLocais.length === 1 ? "criança vinculada" : "crianças vinculadas"} ao seu acesso LGPD.
                        </p>
                      </header>

                      <main className="vertice-scroll flex-1 min-h-0 overscroll-contain space-y-3 overflow-y-auto px-4 py-4">
                        {profTab === "pacientes" && (
                          profFichaAberto && alunoAtual ? (
                            (() => {
                              const ehApoioAtual = isPlanoGratuitoProf || papelProfissionalNoAluno(alunoAtual) === "apoio";
                              const metasAl = metas.filter((m) => m.aluno_id === alunoAtual.id);
                              const bnccAl = bnccLocais.filter((b) => b.aluno_id === alunoAtual.id);
                              const sensorialAl: string[] = Array.isArray(alunoAtual.perfil_sensorial)
                                ? alunoAtual.perfil_sensorial.filter(Boolean)
                                : [];
                              const barreirasAl: string[] = Array.isArray(alunoAtual.barreiras_conhecidas)
                                ? alunoAtual.barreiras_conhecidas.filter(Boolean)
                                : [];
                              const hiperfocosAl: string[] = Array.isArray(alunoAtual.forcas_hiperfocos)
                                ? alunoAtual.forcas_hiperfocos.filter(Boolean)
                                : [];

                              return (
                                <div className="space-y-3 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setProfFichaAberto(false)}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-extrabold text-[#1F3F7A] shadow-2xs"
                                    >
                                      <ArrowLeft className="h-3.5 w-3.5" />
                                      Voltar
                                    </button>
                                    <span
                                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                        ehApoioAtual
                                          ? "bg-[#A99BE8]/35 text-[#1F3F7A]"
                                          : "bg-white text-[#5A94D4]"
                                      }`}
                                    >
                                      {ehApoioAtual ? "Convidado • Plano Gratuito" : "Coordenador • Mobile"}
                                    </span>
                                  </div>

                                  {/* Cartão de Identidade da Criança */}
                                  <div className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs">
                                    <div className="flex items-center gap-3">
                                      {alunoAtual.foto_url ? (
                                        <img
                                          src={alunoAtual.foto_url}
                                          alt={alunoAtual.nome}
                                          className="h-12 w-12 rounded-full border border-[#5A94D4]/30 object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1F3F7A] text-sm font-extrabold text-white">
                                          {iniciaisNome(alunoAtual.nome)}
                                        </div>
                                      )}
                                      <div className="min-w-0 flex-1">
                                        <h3 className="truncate text-sm font-extrabold text-[#1F3F7A]">
                                          {alunoAtual.nome}
                                        </h3>
                                        <p className="text-[11px] font-semibold text-[#1F3F7A]/70">
                                          {alunoAtual.ano_escolar || "Turma"} •{" "}
                                          {calcularIdadeTexto(alunoAtual.data_nascimento, alunoAtual.ano_escolar)}
                                          {alunoAtual.escola ? ` • ${alunoAtual.escola}` : ""}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="mt-3">
                                      <div className="flex items-center justify-between text-[10px] font-bold text-[#5A94D4]">
                                        <span>Progresso Geral das Metas</span>
                                        <span className="text-[#1F3F7A]">
                                          {Math.round(Number(alunoAtual.progresso_metas_atual || 0))}%
                                        </span>
                                      </div>
                                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#EAF2FB]">
                                        <div
                                          className="h-full rounded-full bg-[#5A94D4]"
                                          style={{
                                            width: `${Math.min(100, Math.round(Number(alunoAtual.progresso_metas_atual || 0)))}%`,
                                          }}
                                        />
                                      </div>
                                    </div>

                                    <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-[#EAF2FB]/70 px-2.5 py-1.5 text-[10px] font-semibold text-[#1F3F7A]/80">
                                      <Lock className="h-3 w-3 shrink-0 text-[#5A94D4]" />
                                      <span>Edição do PEI Bimestral é feita exclusivamente no Painel Web.</span>
                                    </p>
                                  </div>

                                  {/* Sub-abas da Ficha Mobile: Perfil | Metas | Validar BNCC */}
                                  <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[#5A94D4]/25 bg-white p-1">
                                    {[
                                      { id: "perfil", label: "Ficha" },
                                      { id: "metas", label: `Metas (${metasAl.length})` },
                                      { id: "bncc", label: `BNCC (${bnccAl.length})` },
                                    ].map((st) => (
                                      <button
                                        key={st.id}
                                        type="button"
                                        onClick={() => setProfFichaSubTab(st.id as typeof profFichaSubTab)}
                                        className={`cursor-pointer rounded-xl py-2 text-[11px] font-extrabold transition ${
                                          profFichaSubTab === st.id
                                            ? "bg-[#1F3F7A] text-white"
                                            : "text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                                        }`}
                                      >
                                        {st.label}
                                      </button>
                                    ))}
                                  </div>

                                  {profFichaSubTab === "perfil" && (
                                    <div className="space-y-2.5">
                                      <div className="grid grid-cols-2 gap-2">
                                        <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-3">
                                          <p className="text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                            Hipótese / Condição
                                          </p>
                                          <p className="mt-0.5 text-[11px] font-extrabold text-[#1F3F7A]">
                                            {alunoAtual.condicao_hipotese || "Em acompanhamento"}
                                          </p>
                                        </div>
                                        <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-3">
                                          <p className="text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                            Comunicação
                                          </p>
                                          <p className="mt-0.5 text-[11px] font-extrabold text-[#1F3F7A]">
                                            {alunoAtual.comunicacao_canal || "Verbal"}
                                            {alunoAtual.usa_caa ? " • CAA" : ""}
                                          </p>
                                        </div>
                                      </div>

                                      {(() => {
                                        const medsAtivosAl = (medicamentosAlunos || []).filter(
                                          (m: any) => m.aluno_id === alunoAtual.id && m.ativo !== false
                                        );
                                        if (medsAtivosAl.length > 0) {
                                          return (
                                            <div className="rounded-2xl border-2 border-[#E9A80B]/55 bg-amber-50/45 p-3 space-y-2">
                                              <p className="text-[9px] font-extrabold uppercase text-[#1F3F7A]">
                                                Medicação em Uso ({medsAtivosAl.length})
                                              </p>
                                              {medsAtivosAl.map((m: any) => (
                                                <div
                                                  key={m.id}
                                                  className="rounded-xl border border-[#5A94D4]/25 bg-white p-2.5 text-[11px] text-[#1F3F7A]"
                                                >
                                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                                    <span className="font-extrabold">
                                                      {m.nome_medicamento} ({m.dosagem})
                                                    </span>
                                                    {m.via_administracao && (
                                                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                                                        {m.via_administracao}
                                                      </span>
                                                    )}
                                                  </div>
                                                  <p className="mt-1 text-[10.5px]">
                                                    <strong>Posologia:</strong> {m.posologia_horarios}
                                                  </p>
                                                  {m.cuidados_alertas && (
                                                    <p className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-[10px] text-amber-950">
                                                      <strong>Cuidados:</strong> {m.cuidados_alertas}
                                                    </p>
                                                  )}
                                                  {m.receita_url && (
                                                    <a
                                                      href={m.receita_url}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-800"
                                                    >
                                                      <FileText className="h-3 w-3" />
                                                      Abrir Receita (PDF/Foto)
                                                    </a>
                                                  )}
                                                </div>
                                              ))}
                                            </div>
                                          );
                                        }
                                        if (alunoAtual.medicacao_cuidados) {
                                          return (
                                            <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-3">
                                              <p className="text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                                Medicação &amp; Cuidados
                                              </p>
                                              <p className="mt-0.5 text-[11px] text-[#1F3F7A]">
                                                {alunoAtual.medicacao_cuidados}
                                              </p>
                                            </div>
                                          );
                                        }
                                        return null;
                                      })()}
                                      <LaudosMobileCard
                                        mode="profissional"
                                        alunoId={alunoAtual.id}
                                        alunoNome={alunoAtual.nome}
                                        userId={userId}
                                        laudos={laudosAlunos}
                                        podeUsarIa={!ehApoioAtual}
                                        onNotify={notify}
                                      />
                                      <ProfissionalAcoesMobile
                                        alunoId={alunoAtual.id}
                                        alunoNome={alunoAtual.nome}
                                        userId={userId}
                                        userName={userName}
                                        ehPlanoGratuitoOuApoio={ehApoioAtual}
                                        bibliotecaJogos={bibliotecaJogos}
                                        onNotify={notify}
                                      />
                                      <TerapeutaTrilhaCard
                                        alunoId={alunoAtual.id}
                                        alunoNome={alunoAtual.nome}
                                        trilhaInicial={trilhaDesbloqueio}
                                        compacto={true}
                                        onNotify={notify}
                                      />


                                      {barreirasAl.length > 0 && (
                                        <div className="rounded-2xl border border-[#E9A80B]/40 bg-white p-3">
                                          <p className="text-[9px] font-extrabold uppercase text-[#E9A80B]">
                                            Barreiras Conhecidas
                                          </p>
                                          <div className="mt-1.5 flex flex-wrap gap-1">
                                            {barreirasAl.map((b, i) => (
                                              <span
                                                key={i}
                                                className="rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#1F3F7A]"
                                              >
                                                {b}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {sensorialAl.length > 0 && (
                                        <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-3">
                                          <p className="text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                            Perfil Sensorial
                                          </p>
                                          <p className="mt-1 text-[11px] text-[#1F3F7A]/85">
                                            {sensorialAl.join(" • ")}
                                          </p>
                                        </div>
                                      )}

                                      {hiperfocosAl.length > 0 && (
                                        <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-3">
                                          <p className="text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                            Forças &amp; Hiperfocos
                                          </p>
                                          <div className="mt-1.5 flex flex-wrap gap-1">
                                            {hiperfocosAl.map((h, i) => (
                                              <span
                                                key={i}
                                                className="rounded-lg bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-bold text-[#1F3F7A]"
                                              >
                                                ★ {h}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      <div className="flex gap-2 pt-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setProfFichaAberto(false);
                                            setProfTab("parecer");
                                          }}
                                          className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#1F3F7A] py-2.5 text-[11px] font-extrabold text-white"
                                        >
                                          <FileUp className="h-3.5 w-3.5" />
                                          Inserir Parecer / PDF
                                        </button>
                                        {!ehApoioAtual && (<button
                                          type="button"
                                          onClick={() => {
                                            setProfFichaAberto(false);
                                            setProfTab("ia");
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#5A94D4]/40 bg-white px-3.5 py-2.5 text-[11px] font-extrabold text-[#1F3F7A]"
                                        >
                                          <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
                                          IA
                                        </button>)}
                                      </div>
                                    </div>
                                  )}

                                  {profFichaSubTab === "metas" && (
                                    <div className="space-y-3">
                                      {metasAl.length === 0 ? (
                                        <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-4 text-center text-[11px] text-[#1F3F7A]/70">
                                          Nenhuma meta ativa cadastrada ainda.
                                        </div>
                                      ) : (
                                        metasAl.map((mt) => {
                                          const pct = Math.min(100, Math.round(Number(mt.progresso_percentual || 0)));
                                          return (
                                            <div
                                              key={mt.id}
                                              className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs"
                                            >
                                              <div className="flex items-center justify-between gap-2">
                                                <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#5A94D4]">
                                                  {mt.ambiente || "ambos"}
                                                </span>
                                                <span className="text-[11px] font-extrabold text-[#1F3F7A]">
                                                  {pct}%
                                                </span>
                                              </div>
                                              <p className="mt-1 font-extrabold text-[#1F3F7A]">
                                                {mt.habilidade || mt.titulo}
                                              </p>
                                              {mt.atividade_nome && (
                                                <p className="mt-0.5 text-[10px] text-[#1F3F7A]/75">
                                                  Atividade: {mt.atividade_nome}
                                                </p>
                                              )}
                                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAF2FB]">
                                                <div
                                                  className="h-full rounded-full bg-[#5A94D4]"
                                                  style={{ width: `${pct}%` }}
                                                />
                                              </div>
                                            </div>
                                          );
                                        })
                                      )}

                                      <form
                                        onSubmit={handleSalvarRelatoProfMobile}
                                        className="space-y-2 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5"
                                      >
                                        <p className="text-[11px] font-extrabold text-[#1F3F7A]">
                                          Registrar Relato Rápido de Sessão
                                        </p>
                                        <textarea
                                          required
                                          rows={2}
                                          value={profRelatoRapido}
                                          onChange={(e) => setProfRelatoRapido(e.target.value)}
                                          placeholder="Resumo rápido do atendimento ou observação..."
                                          className="w-full rounded-xl border border-[#5A94D4]/30 p-2.5 text-[11px] text-[#1F3F7A]"
                                        />
                                        <AnexoMidiaRelato
                                          alunoId={alunoAtual.id}
                                          fotoUrl={profRelatoFotoUrl}
                                          audioUrl={profRelatoAudioUrl}
                                          onChangeFoto={setProfRelatoFotoUrl}
                                          onChangeAudio={setProfRelatoAudioUrl}
                                        />
                                        <button
                                          type="submit"
                                          disabled={salvandoProfRelato}
                                          className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white"
                                        >
                                          {salvandoProfRelato ? "Salvando..." : "Salvar Relato"}
                                        </button>
                                      </form>
                                    </div>
                                  )}

                                  {profFichaSubTab === "bncc" && (
                                    <div className="space-y-2.5">
                                      {bnccAl.length === 0 ? (
                                        <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-4 text-center text-[11px] text-[#1F3F7A]/70">
                                          Nenhuma atividade BNCC enviada pela escola ainda.
                                        </div>
                                      ) : (
                                        bnccAl.map((b) => (
                                          <div
                                            key={b.id}
                                            className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs"
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="rounded-md bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                                                {b.materia}
                                              </span>
                                              <span
                                                className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                                  b.status_auditoria === "adequada" || b.status_auditoria === "aprovada"
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : b.status_auditoria === "precisa_ajuste"
                                                    ? "bg-amber-100 text-amber-900"
                                                    : "bg-[#EAF2FB] text-[#5A94D4]"
                                                }`}
                                              >
                                                {b.status_auditoria}
                                              </span>
                                            </div>
                                            <p className="mt-1 font-extrabold text-[#1F3F7A]">{b.titulo}</p>
                                            {b.notas_adaptacao_ia && (
                                              <p className="mt-1 text-[10px] text-[#1F3F7A]/80">
                                                {b.notas_adaptacao_ia}
                                              </p>
                                            )}
                                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                              {b.url_original && (
                                                <a
                                                  href={b.url_original}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1.5 text-[10px] font-extrabold text-[#1F3F7A]"
                                                >
                                                  <FileText className="h-3 w-3 text-[#5A94D4]" />
                                                  Anexo
                                                </a>
                                              )}
                                              {!ehApoioAtual && (
                                                <>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleValidarBnccMobile(b.id, "adequada")}
                                                    className="flex-1 cursor-pointer rounded-lg bg-[#1F3F7A] py-1.5 text-[10px] font-extrabold text-white"
                                                  >
                                                    ✓ Validar (Adequada)
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleValidarBnccMobile(b.id, "precisa_ajuste")}
                                                    className="cursor-pointer rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-900"
                                                  >
                                                    Ajuste
                                                  </button>
                                                </>
                                              )}
                                            </div>
                                          </div>
                                        ))
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })()
                          ) : (
                            <div className="space-y-3">
                              {alunosLocais.length === 0 ? (
                                <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-5 text-center text-xs text-[#1F3F7A]/80">
                                  Nenhuma criança vinculada ainda. Toque no ícone de convite acima para ativar um código!
                                </div>
                              ) : (
                                alunosLocais.map((al) => {
                                  const papel = papelProfissionalNoAluno(al);
                                  const ehApoio = isPlanoGratuitoProf || papel === "apoio";
                                  const pct = Math.min(100, Math.round(Number(al.progresso_metas_atual || 0)));
                                  const qtdMetas = metas.filter((m) => m.aluno_id === al.id).length;
                                  const qtdBnccPend = bnccLocais.filter(
                                    (b) => b.aluno_id === al.id && b.status_auditoria === "pendente_revisao"
                                  ).length;

                                  return (
                                    <div
                                      key={al.id}
                                      className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs transition hover:border-[#1F3F7A]"
                                    >
                                      <div className="flex items-center justify-between gap-2.5">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                          {al.foto_url ? (
                                            <img
                                              src={al.foto_url}
                                              alt={al.nome}
                                              className="h-10 w-10 shrink-0 rounded-full border border-[#5A94D4]/30 object-cover"
                                            />
                                          ) : (
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1F3F7A] text-xs font-extrabold text-white">
                                              {iniciaisNome(al.nome)}
                                            </div>
                                          )}
                                          <div className="min-w-0">
                                            <p className="truncate text-sm font-extrabold text-[#1F3F7A]">
                                              {al.nome}
                                            </p>
                                            <p className="text-[11px] font-medium text-[#1F3F7A]/70">
                                              {al.ano_escolar || "Turma"} •{" "}
                                              {calcularIdadeTexto(al.data_nascimento, al.ano_escolar)}
                                            </p>
                                          </div>
                                        </div>
                                        <span
                                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                            ehApoio
                                              ? "bg-[#A99BE8]/30 text-[#1F3F7A]"
                                              : "bg-[#EAF2FB] text-[#5A94D4]"
                                          }`}
                                        >
                                          {ehApoio ? "Convidado" : "Coordenador"}
                                        </span>
                                      </div>

                                      {/* Mini barra de progresso + indicadores */}
                                      <div className="mt-2.5 flex items-center gap-2">
                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EAF2FB]">
                                          <div
                                            className="h-full rounded-full bg-[#5A94D4]"
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                        <span className="text-[10px] font-extrabold text-[#1F3F7A]">
                                          {pct}%
                                        </span>
                                        <span className="text-[10px] font-semibold text-[#5A94D4]">
                                          • {qtdMetas} {qtdMetas === 1 ? "meta" : "metas"}
                                        </span>
                                        {qtdBnccPend > 0 && !ehApoio && (
                                          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-900">
                                            {qtdBnccPend} BNCC
                                          </span>
                                        )}
                                      </div>

                                      <div className="mt-3 grid grid-cols-3 gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedAlunoId(al.id);
                                            setProfFichaSubTab("perfil");
                                            setProfFichaAberto(true);
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#1F3F7A] py-2 text-[10px] font-extrabold text-white"
                                        >
                                          <ClipboardList className="h-3.5 w-3.5" />
                                          Ficha
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedAlunoId(al.id);
                                            setProfFichaAberto(false);
                                            setProfTab("parecer");
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB] py-2 text-[10px] font-extrabold text-[#1F3F7A]"
                                        >
                                          <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
                                          Parecer
                                        </button>
                                        {!ehApoio && (<button
                                          type="button"
                                          onClick={() => {
                                            setSelectedAlunoId(al.id);
                                            setProfFichaAberto(false);
                                            setChatHistory([]);
                                            setProfTab("ia");
                                          }}
                                          className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#1F3F7A]/20 bg-white py-2 text-[10px] font-extrabold text-[#1F3F7A]"
                                        >
                                          <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
                                          IA
                                        </button>)}
                                      </div>
                                      <Link
                                        href={`/anamnese?modo=professor&aluno=${encodeURIComponent(al.id)}&nome=${encodeURIComponent(al.nome)}&origem=${encodeURIComponent(userTipo === "profissional_apoio" ? "profissional_apoio" : "profissional")}`}
                                        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/45 py-1.5 text-[10px] font-extrabold text-[#1F3F7A] transition hover:bg-[#EAF2FB]"
                                      >
                                        <ClipboardList className="h-3 w-3 text-[#5A94D4]" />
                                        Responder Triagem / Observações
                                      </Link>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )
                        )}

                        {profTab === "alertas" && (
                          <div className="space-y-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#5A94D4]/30 bg-white p-3.5 shadow-2xs">
                              <div>
                                <p className="font-extrabold text-[#1F3F7A]">
                                  Notificações Push (PWA)
                                </p>
                                <p className="text-[10px] text-[#1F3F7A]/70">
                                  {pushAtivo
                                    ? "Ativo neste dispositivo para alertas laranja/vermelho."
                                    : "Ative para receber avisos críticos em tempo real."}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleAtivarPush}
                                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-extrabold ${
                                  pushAtivo
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-[#1F3F7A] text-white"
                                }`}
                              >
                                <BellRing className="h-3.5 w-3.5" />
                                {pushAtivo ? "Ativo" : "Ativar Push"}
                              </button>
                            </div>

                            <section className="space-y-2">
                              <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                Radar de Risco IA ({alertasLocais.length})
                              </h3>
                              {alertasLocais.length === 0 ? (
                                <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-4 text-center text-[11px] text-[#1F3F7A]/70">
                                  Nenhum alerta crítico pendente no momento. Tudo sob controle!
                                </div>
                              ) : (
                                alertasLocais.map((al) => (
                                  <div
                                    key={al.id}
                                    className={`rounded-2xl border-2 bg-white p-3.5 shadow-2xs ${
                                      al.nivel_risco === "vermelho"
                                        ? "border-red-400"
                                        : al.nivel_risco === "laranja"
                                        ? "border-orange-300"
                                        : "border-amber-300"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                          al.nivel_risco === "vermelho"
                                            ? "bg-red-600 text-white"
                                            : al.nivel_risco === "laranja"
                                            ? "bg-orange-500 text-white"
                                            : "bg-amber-400 text-[#1F3F7A]"
                                        }`}
                                      >
                                        {al.nivel_risco} • {al.origem_papel}
                                      </span>
                                      <span className="text-[10px] font-semibold text-[#1F3F7A]/60">
                                        {al.origem_nome}
                                      </span>
                                    </div>
                                    <p className="mt-1.5 font-extrabold text-[#1F3F7A]">
                                      &ldquo;{al.mensagem_usuario}&rdquo;
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-[#1F3F7A]/75">
                                      Gatilho: {al.motivo_gatilho}
                                    </p>
                                    <div className="mt-2.5 flex gap-2">
                                      {al.status === "pendente" && (
                                        <button
                                          type="button"
                                          onClick={() => handleAtualizarAlerta(al.id, "ciente")}
                                          className="flex-1 cursor-pointer rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB] py-1.5 text-[10px] font-extrabold text-[#1F3F7A]"
                                        >
                                          Dar Ciência
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleAtualizarAlerta(al.id, "resolvido")}
                                        className="flex-1 cursor-pointer rounded-xl bg-[#1F3F7A] py-1.5 text-[10px] font-extrabold text-white"
                                      >
                                        Resolver
                                      </button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </section>

                            {userTipo !== "profissional_apoio" && (
                              <section className="space-y-2">
                                <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                  Indicações da Equipe de Apoio ({indicacoesLocais.length})
                                </h3>
                                {indicacoesLocais.length === 0 ? (
                                  <div className="rounded-2xl border border-[#5A94D4]/20 bg-white p-4 text-center text-[11px] text-[#1F3F7A]/70">
                                    Nenhuma indicação de jogo/atividade pendente.
                                  </div>
                                ) : (
                                  indicacoesLocais.map((ind) => (
                                    <div
                                      key={ind.id}
                                      className="rounded-2xl border border-[#A99BE8]/50 bg-white p-3.5 shadow-2xs"
                                    >
                                      <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">
                                        {ind.tipo_item} • {ind.indicado_por_nome}
                                      </p>
                                      <p className="mt-0.5 font-extrabold text-[#1F3F7A]">{ind.titulo}</p>
                                      <p className="mt-1 text-[11px] text-[#1F3F7A]/80">
                                        {ind.justificativa}
                                      </p>
                                      <div className="mt-2.5 flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleAvaliarIndicacao(ind, "aceita_tempo_livre")}
                                          className="flex-1 cursor-pointer rounded-xl bg-[#1F3F7A] py-1.5 text-[10px] font-extrabold text-white"
                                        >
                                          Liberar Tempo Livre
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleAvaliarIndicacao(ind, "recusada")}
                                          className="cursor-pointer rounded-xl border border-[#5A94D4]/30 px-3 py-1.5 text-[10px] font-bold text-[#1F3F7A]"
                                        >
                                          Dispensar
                                        </button>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </section>
                            )}
                          </div>
                        )}

                        {profTab === "parecer" && alunoAtual && (
                          <div className="space-y-3.5">
                            <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 text-xs">
                              <label className="mb-1 block text-[10px] font-extrabold uppercase text-[#5A94D4]">
                                Paciente selecionado
                              </label>
                              <select
                                value={selectedAlunoId}
                                onChange={(e) => setSelectedAlunoId(e.target.value)}
                                className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/50 px-3 py-2 text-xs font-extrabold text-[#1F3F7A]"
                              >
                                {alunosLocais.map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.nome} ({papelProfissionalNoAluno(a) === "apoio" ? "Apoio" : "Responsável"})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <form
                              onSubmit={handleSalvarParecerMobile}
                              className="space-y-3 rounded-2xl border border-[#5A94D4]/30 bg-white p-4 text-xs shadow-2xs"
                            >
                              <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                                Novo Parecer / Ata — {primeiroNomeAluno}
                              </h3>
                              <input
                                required
                                value={profTituloParecer}
                                onChange={(e) => setProfTituloParecer(e.target.value)}
                                placeholder="Título (ex.: Parecer Fonoaudiologia)"
                                className="w-full rounded-xl border border-[#5A94D4]/35 px-3 py-2 text-xs text-[#1F3F7A]"
                              />
                              <textarea
                                required
                                rows={3}
                                value={profTextoParecer}
                                onChange={(e) => setProfTextoParecer(e.target.value)}
                                placeholder="Resumo da sessão ou recomendação técnica..."
                                className="w-full rounded-xl border border-[#5A94D4]/35 p-3 text-xs text-[#1F3F7A]"
                              />
                              <button
                                type="button"
                                onClick={() => profPdfRef.current?.click()}
                                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB] py-2 font-extrabold text-[#1F3F7A]"
                              >
                                <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
                                {profArquivoParecer ? profArquivoParecer.name : "Anexar PDF ou Foto (LGPD)"}
                              </button>
                              <button
                                type="submit"
                                disabled={enviandoArquivo}
                                className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-extrabold text-white"
                              >
                                {enviandoArquivo ? "Enviando..." : "Salvar Parecer"}
                              </button>
                            </form>

                            <section className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 text-xs">
                              <h4 className="text-[11px] font-extrabold uppercase text-[#5A94D4]">
                                Pareceres recentes de {primeiroNomeAluno}
                              </h4>
                              <div className="mt-2 space-y-2">
                                {relatoriosLocais
                                  .filter((r) => r.aluno_id === alunoAtual.id)
                                  .slice(0, 6)
                                  .map((r) => (
                                    <div
                                      key={r.id}
                                      className="rounded-xl border border-[#5A94D4]/20 bg-[#EAF2FB]/45 p-2.5"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-extrabold text-[#1F3F7A]">
                                          {r.especialista_nome || r.profissional_nome}
                                        </span>
                                        {r.url_anexo && (
                                          <a
                                            href={r.url_anexo}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#5A94D4] hover:underline"
                                          >
                                            <FileText className="h-3 w-3" />
                                            PDF
                                          </a>
                                        )}
                                      </div>
                                      <p className="mt-1 text-[11px] text-[#1F3F7A]/85">{r.resumo_clinico || r.resumo}</p>
                                    </div>
                                  ))}
                              </div>
                            </section>
                          </div>
                        )}

                        {profTab === "ia" && (
                          (isPlanoGratuitoProf || (alunoAtual && papelProfissionalNoAluno(alunoAtual) === "apoio")) ? (
                            <div className="rounded-2xl border border-[#A99BE8]/50 bg-white p-5 text-center text-xs shadow-2xs space-y-2.5">
                              <Lock className="mx-auto h-7 w-7 text-[#5A94D4]" />
                              <p className="text-sm font-extrabold text-[#1F3F7A]">
                                Assistente IA exclusivo do Plano Coordenador
                              </p>
                              <p className="leading-relaxed text-slate-600">
                                No <strong>Plano Gratuito (Convidado)</strong> você pode consultar fichas, enviar pareceres, subir laudos, registrar relatos e indicar jogos da base. O uso de Inteligência Artificial fica disponível ao iniciar o <strong>Trial de 7 dias</strong> como Coordenador.
                              </p>
                            </div>
                          ) : (
                          <div className="flex min-h-[calc(100%-8px)] flex-col justify-between gap-3">
                            <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-4 text-xs shadow-2xs space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-extrabold text-[#1F3F7A]">
                                  Assistente Profissional — {primeiroNomeAluno}
                                </p>
                              </div>
                              <p className="text-[11px] text-[#1F3F7A]/70">
                                Tire dúvidas rápidas de manejo e síntese do acompanhamento.
                              </p>
                              {alunosLocais.filter((al) => papelProfissionalNoAluno(al) !== "apoio").length > 1 && (
                                <div className="pt-1">
                                  <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                                    Selecionar Criança (Coordenação):
                                  </label>
                                  <select
                                    value={alunoAtual?.id || ""}
                                    onChange={(e) => {
                                      setSelectedAlunoId(e.target.value);
                                      setChatHistory([]);
                                    }}
                                    className="w-full rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB]/45 px-3 py-2 text-xs font-extrabold text-[#1F3F7A]"
                                  >
                                    {alunosLocais
                                      .filter((al) => papelProfissionalNoAluno(al) !== "apoio")
                                      .map((al) => (
                                        <option key={al.id} value={al.id}>
                                          {al.nome}
                                        </option>
                                      ))}
                                  </select>
                                </div>
                              )}
                            </div>
                            {carregandoHistorico && chatHistory.length === 0 && (
                              <p className="py-2 text-center text-[11px] font-semibold text-[#5A94D4]">
                                Carregando conversa anterior...
                              </p>
                            )}
                            {chatHistory.length > 0 && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={limparConversaIa}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#1F3F7A]/70 hover:text-[#1F3F7A]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Nova conversa
                                </button>
                              </div>
                            )}
                            {chatHistory.map((item, idx) => (
                              <div
                                key={idx}
                                className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                                  item.from === "user" ? "ml-6 bg-[#1F3F7A] font-semibold text-white" : (role as string) !== "profissional" ? "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]" : item.riskLevel === "vermelho"
                                    ? "mr-2 border-2 border-red-400 bg-red-50 text-[#1F3F7A]"
                                    : item.riskLevel === "laranja"
                                    ? "mr-2 border-2 border-orange-300 bg-orange-50/80 text-[#1F3F7A]"
                                    : item.riskLevel === "amarelo"
                                    ? "mr-2 border border-amber-300 bg-amber-50/70 text-[#1F3F7A]"
                                    : "mr-4 border border-[#5A94D4]/25 bg-white text-[#1F3F7A]"
                                }`}
                              >
                                {(role as string) === "profissional" && item.from === "ia" && item.riskLevel && item.riskLevel !== "verde" && (
                                  <span
                                    className={`mb-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                      item.riskLevel === "vermelho"
                                        ? "bg-red-600 text-white"
                                        : item.riskLevel === "laranja"
                                        ? "bg-orange-500 text-white"
                                        : "bg-amber-400 text-[#1F3F7A]"
                                    }`}
                                  >
                                    {item.riskLevel === "vermelho"
                                      ? "Alerta Prioritário • Proteção"
                                      : item.riskLevel === "laranja"
                                      ? "Atenção • Baseado em Evidência"
                                      : "Alinhar com a Profissional"}
                                  </span>
                                )}
                                {item.from === "user" ? (
                                  item.text
                                ) : item.text ? (
                                  <div>
                                    <VerticeMarkdown content={item.text} />
                                    {(role as string) === "aluno" ? (
                                      <button
                                        type="button"
                                        onClick={() => falarTextoPtBr(item.text)}
                                        className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2 py-1 text-[10px] font-extrabold text-[#1F3F7A]"
                                      >
                                        <Volume2 className="h-3 w-3 text-[#5A94D4]" />
                                        Ouvir resposta
                                      </button>
                                    ) : (
                                      !loadingIa && (
                                        <div className="mt-2 flex items-center gap-1.5 border-t border-[#EAF2FB] pt-2">
                                          <span className="text-[9px] font-bold text-[#1F3F7A]/55">
                                            Funcionou?
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "funcionou"
                                                ? "bg-emerald-600 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-emerald-100"
                                            }`}
                                          >
                                            <ThumbsUp className="h-2.5 w-2.5" />
                                            Sim
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleFeedbackIa(idx, "nao_funcionou")}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                              feedbacksDados[idx] === "nao_funcionou"
                                                ? "bg-amber-500 text-white"
                                                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-amber-100"
                                            }`}
                                          >
                                            <ThumbsDown className="h-2.5 w-2.5" />
                                            Não
                                          </button>
                                        </div>
                                      )
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5A94D4]">
                                    Escrevendo resposta...
                                  </span>
                                )}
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
                            <form onSubmit={(e) => { e.preventDefault(); enviarPerguntaIa(chatMsg); }} className="sticky bottom-0 z-10 flex shrink-0 gap-2 bg-[#EAF2FB]/95 py-1.5 backdrop-blur-xs"
                            >
                              <input
                                value={chatMsg}
                                onChange={(e) => setChatMsg(e.target.value)}
                                placeholder="Pergunte sobre o acompanhamento..."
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
                        )
                        )}
                      
                        {profTab === "plano" && (
                          <ProfissionalPlanoMobile
                            userName={userName}
                            isPlanoGratuitoProf={isPlanoGratuitoProf}
                            licencaStatus={licencaProfStatus}
                            faturasProf={faturasProf}
                            lgpdAceiteEm={lgpdAceiteEm}
                            lgpdVersao={lgpdVersao}
                            criadoEm={criadoEmUsuario}
                          />
                        )}

                      </main>

                      <nav className={`grid min-h-16 shrink-0 ${isPlanoGratuitoProf ? "grid-cols-4" : "grid-cols-5"} border-t border-[#5A94D4]/20 bg-white px-1 pb-[env(safe-area-inset-bottom)]`}>
                        {[
                          { id: "pacientes", label: "Crianças", icon: Users, badge: 0 },
                          {
                            id: "alertas",
                            label: "Alertas",
                            icon: Bell,
                            badge: alertasLocais.length + (userTipo !== "profissional_apoio" ? indicacoesLocais.length : 0),
                          },
                          { id: "parecer", label: "Parecer", icon: FileText, badge: 0 },
                          { id: "ia", label: "Apoio IA", icon: Sparkles, badge: 0 },
                          { id: "plano", label: "Plano", icon: CreditCard, badge: 0 }
                        ].filter((t) => !(isPlanoGratuitoProf && t.id === "ia")).map((tab) => {
                          const Icon = tab.icon;
                          const active = profTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setProfTab(tab.id as typeof profTab)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-extrabold ${
                                active ? "text-[#1F3F7A]" : "text-[#1F3F7A]/55"
                              }`}
                            >
                              <div
                                className={`flex h-7 w-11 items-center justify-center rounded-full ${
                                  active ? "bg-[#EAF2FB] text-[#5A94D4]" : ""
                                }`}
                              >
                                <div className="relative">
                                  <Icon className="h-4 w-4" />
                                  {tab.badge > 0 && (
                                    <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-extrabold text-white">
                                      {tab.badge}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>
                  )}

                  {modalTrocarPinPais && alunoAtual && role === "pai" && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-label="Configurar PIN da família"
                      className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
                    >
                      <div className="w-full rounded-3xl bg-white p-5 shadow-2xl">
                        <div className="mb-2 flex items-center justify-between">
                          <h4 className="text-sm font-extrabold text-[#1F3F7A]">
                            {pinObrigatorioModoAluno
                              ? "Crie o PIN da Família (1º uso)"
                              : "Alterar PIN da Família"}
                          </h4>
                          <button
                            type="button"
                            aria-label="Fechar janela"
                            onClick={() => {
                              setModalTrocarPinPais(false);
                              setPinObrigatorioModoAluno(false);
                            }}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#EAF2FB] text-[#1F3F7A]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="text-[11px] leading-snug text-[#1F3F7A]/75">
                          {pinObrigatorioModoAluno
                            ? "Antes de entregar o celular no Modo Aluno, defina um PIN pessoal de 4 dígitos (diferente do padrão) para impedir que a criança saia sem autorização."
                            : "Este PIN protege a saída do Modo Aluno. Nunca é exibido no espaço da criança."}
                        </p>

                        <form onSubmit={handleSalvarPinPais} className="mt-3 space-y-2.5 text-xs">
                          {alunoAtual.pin_saida_pais === "__PERSONALIZADO__" && (
                            <div>
                              <label className="mb-1 block text-[11px] font-extrabold text-[#1F3F7A]">
                                PIN atual da família (4 dígitos):
                              </label>
                              <input
                                type="password"
                                inputMode="numeric"
                                autoComplete="off"
                                maxLength={4}
                                required
                                value={pinAtualPais}
                                onChange={(e) =>
                                  setPinAtualPais(e.target.value.replace(/\D/g, "").slice(0, 4))
                                }
                                placeholder="••••"
                                className="h-10 w-full rounded-xl border border-[#5A94D4]/40 px-3 text-center font-mono text-base font-extrabold tracking-widest text-[#1F3F7A]"
                              />
                            </div>
                          )}

                          <div>
                            <label className="mb-1 block text-[11px] font-extrabold text-[#1F3F7A]">
                              Novo PIN pessoal (4 números):
                            </label>
                            <input
                              type="password"
                              inputMode="numeric"
                              autoComplete="new-password"
                              maxLength={4}
                              required
                              value={novoPinPais}
                              onChange={(e) =>
                                setNovoPinPais(e.target.value.replace(/\D/g, "").slice(0, 4))
                              }
                              placeholder="••••"
                              className="h-10 w-full rounded-xl border border-[#5A94D4]/40 px-3 text-center font-mono text-base font-extrabold tracking-widest text-[#1F3F7A]"
                            />
                          </div>

                          {erroPinPais && (
                            <p
                              role="alert"
                              className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700"
                            >
                              {erroPinPais}
                            </p>
                          )}

                          <button
                            type="submit"
                            disabled={salvandoPinPais || novoPinPais.length !== 4}
                            className="h-10 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white disabled:opacity-60"
                          >
                            {salvandoPinPais
                              ? "Salvando PIN..."
                              : pinObrigatorioModoAluno
                              ? "Salvar PIN e entrar no Modo Aluno"
                              : "Salvar novo PIN da família"}
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                  {/* ==========================================================
                      MODAL TRAVA DE SAÍDA DO MODO ALUNO (PIN DOS PAIS)
                     ========================================================== */}
                  {modalPinSaida && (
                    <div role="dialog" aria-modal="true" aria-label="PIN dos pais para sair" className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
                      <div className="w-full rounded-3xl bg-white p-5 text-center shadow-2xl">
                        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF2FB] text-[#1F3F7A]">
                          <Lock className="h-5 w-5" />
                        </div>
                        <h4 className="text-sm font-extrabold text-[#1F3F7A]">
                          Sair do Modo Aluno
                        </h4>
                        <p className="mt-0.5 text-[11px] text-[#1F3F7A]/75">
                          Digite o PIN dos pais (4 dígitos) para voltar ao painel da família.
                        </p>

                        {erroPinSaida && (
                          <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800">
                            {erroPinSaida}
                          </p>
                        )}

                        <div className="my-3 flex justify-center gap-2">
                          {[0, 1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#5A94D4]/40 bg-[#EAF2FB]/40 text-lg font-extrabold text-[#1F3F7A]"
                            >
                              {pinSaidaDigitado[i] ? "●" : ""}
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "cancel", "0", "del"].map(
                            (k, idx) =>
                              k === "cancel" ? (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setModalPinSaida(false)}
                                  className="h-10 cursor-pointer rounded-xl bg-[#EAF2FB] text-[11px] font-bold text-[#1F3F7A]"
                                >
                                  Voltar
                                </button>
                              ) : k === "del" ? (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setPinSaidaDigitado((p) => p.slice(0, -1))}
                                  className="flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]"
                                >
                                  <Delete className="h-4 w-4" />
                                </button>
                              ) : (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    if (pinSaidaBloqueado || verificandoPinSaida) {
                                      setErroPinSaida("Bloqueado após 5 tentativas incorretas. Aguarde 15 minutos para tentar novamente.");
                                      return;
                                    }
                                    const next = (pinSaidaDigitado + k).slice(0, 4);
                                    setPinSaidaDigitado(next);
                                    if (next.length === 4) {
                                      handleConfirmarPinSaida(next);
                                    }
                                  }}
                                  className="h-10 cursor-pointer rounded-xl border border-[#5A94D4]/30 bg-white text-sm font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
                                >
                                  {k}
                                </button>
                              )
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ==========================================================
                      MODAL CONFIGURAR MINHA SENHA DO ALUNO (FIGURAS / PIN / TEXTO)
                     ========================================================== */}
                  {modalConfigSenhaAluno && alunoAtual && (
                    <div role="dialog" aria-modal="true" className="absolute inset-0 z-40 flex items-end bg-black/55 p-3">
                      <div className="max-h-[88%] w-full overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
                        <div className="mb-3 flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-extrabold text-[#1F3F7A]">
                              Escolher Minha Senha
                            </h4>
                            <p className="text-[11px] text-[#1F3F7A]/70">
                              Apelido para login próprio:{" "}
                              <strong>{alunoAtual.codigo_acesso_aluno || primeiroNomeAluno.toLowerCase()}</strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setModalConfigSenhaAluno(false)}
                            className="cursor-pointer rounded-full p-1 text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <form onSubmit={handleSalvarConfigSenhaAluno} className="space-y-3 text-xs">
                          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#EAF2FB] p-1">
                            {[
                              { id: "figuras", label: "4 Figuras" },
                              { id: "pin", label: "PIN 4 nº" },
                              { id: "texto", label: "Senha" },
                            ].map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setNovaModSenha(opt.id as ModoSenhaAluno)}
                                className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-extrabold ${
                                  novaModSenha === opt.id
                                    ? "bg-[#1F3F7A] text-white"
                                    : "text-[#1F3F7A]"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          {novaModSenha === "figuras" && (
                            <div className="space-y-2">
                              <p className="text-[11px] font-bold text-[#1F3F7A]">
                                Escolha 4 figuras na ordem ({novasFiguras.length}/4):
                              </p>
                              <div className="flex items-center justify-center gap-1.5">
                                {[0, 1, 2, 3].map((slot) => {
                                  const f = FIGURAS_SENHA_ALUNO.find(
                                    (x) => x.id === novasFiguras[slot]
                                  );
                                  return (
                                    <div
                                      key={slot}
                                      className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#5A94D4]/40 bg-[#EAF2FB]/40 text-xl"
                                    >
                                      {f ? f.emoji : ""}
                                    </div>
                                  );
                                })}
                                {novasFiguras.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setNovasFiguras((p) => p.slice(0, -1))}
                                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]"
                                  >
                                    <Delete className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="grid grid-cols-4 gap-1.5">
                                {FIGURAS_SENHA_ALUNO.map((fig) => (
                                  <button
                                    key={fig.id}
                                    type="button"
                                    onClick={() => {
                                      if (novasFiguras.length < 4) {
                                        setNovasFiguras((p) => [...p, fig.id]);
                                      }
                                    }}
                                    className="flex cursor-pointer flex-col items-center rounded-xl border border-[#5A94D4]/25 bg-white py-1.5 hover:bg-[#EAF2FB]"
                                  >
                                    <span className="text-xl">{fig.emoji}</span>
                                    <span className="text-[9px] font-bold text-[#1F3F7A]">
                                      {fig.label}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {novaModSenha === "pin" && (
                            <div>
                              <label className="mb-1 block font-bold text-[#1F3F7A]">
                                Novo PIN de 4 números:
                              </label>
                              <input
                                type="tel"
                                maxLength={4}
                                value={novoPinAluno}
                                onChange={(e) =>
                                  setNovoPinAluno(e.target.value.replace(/\D/g, "").slice(0, 4))
                                }
                                placeholder="Ex.: 1234"
                                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 px-3 text-center text-base font-extrabold tracking-widest text-[#1F3F7A]"
                              />
                            </div>
                          )}

                          {novaModSenha === "texto" && (
                            <div>
                              <label className="mb-1 block font-bold text-[#1F3F7A]">
                                Nova senha (mínimo 8 caracteres):
                              </label>
                              <input
                                type="text"
                                minLength={8}
                                value={novaSenhaTexto}
                                onChange={(e) => setNovaSenhaTexto(e.target.value)}
                                placeholder="Digite a nova senha"
                                className="h-10 w-full rounded-xl border border-[#5A94D4]/35 px-3 text-xs text-[#1F3F7A]"
                              />
                            </div>
                          )}

                          

                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setModalConfigSenhaAluno(false);
                                setErroSenhaAluno(null);
                              }}
                              className="flex-1 cursor-pointer rounded-xl border border-[#5A94D4]/30 py-2 font-bold text-[#1F3F7A]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={salvandoSenhaAluno}
                              className="flex-1 cursor-pointer rounded-xl bg-[#1F3F7A] py-2 font-extrabold text-white disabled:opacity-60"
                            >
                              {salvandoSenhaAluno ? "Salvando..." : "Salvar Senha"}
                            </button>
                          </div>

                          {erroSenhaAluno && (
                            <p
                              role="alert"
                              className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-center text-[11px] font-bold text-red-700"
                            >
                              {erroSenhaAluno}
                            </p>
                          )}
                        </form>
                      </div>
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
