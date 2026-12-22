/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ModulosEscolaConfig {
  tipoGestao: "privada" | "publica";
  regimeLetivo: "bimestral" | "trimestral" | "semestral";
  modeloCobranca: "por_aluno" | "pacote_fechado";
  moduloParticularAtivo: boolean;
  moduloPublicaAtivo: boolean;
  moduloPeiAtivo: boolean;
  moduloInfantilAtivo: boolean;
  moduloFund1Ativo: boolean;
  moduloFund2Ativo: boolean;
  moduloMedioAtivo: boolean;
  moduloTecnicoAtivo: boolean;
  limiteLicencasRegulares: number;
  limiteLicencasPei: number;
  valorPorAlunoRegular: number;
  valorAdicionalAlunoPei: number;
  valorPacoteMensal: number;
  statusAssinatura: "ativa" | "trial" | "suspensa";
}

export function resolverModulosEscola(escola: any): ModulosEscolaConfig {
  const redeStr = String(escola?.tipo_gestao || escola?.rede || "privada").toLowerCase();
  const ehPublica =
    redeStr.includes("publ") ||
    escola?.modulo_publica_ativo === true ||
    escola?.modulo_particular_ativo === false;

  const regimeRaw = String(escola?.regime_letivo || "bimestral").toLowerCase();
  const regimeLetivo: "bimestral" | "trimestral" | "semestral" =
    regimeRaw === "trimestral"
      ? "trimestral"
      : regimeRaw === "semestral"
      ? "semestral"
      : "bimestral";

  const modeloRaw = String(escola?.modelo_cobranca || "por_aluno").toLowerCase();
  const modeloCobranca: "por_aluno" | "pacote_fechado" =
    modeloRaw === "pacote_fechado" ? "pacote_fechado" : "por_aluno";

  const statusRaw = String(escola?.status_assinatura || "ativa").toLowerCase();
  const statusAssinatura: "ativa" | "trial" | "suspensa" =
    statusRaw === "trial"
      ? "trial"
      : statusRaw === "suspensa"
      ? "suspensa"
      : "ativa";

  return {
    tipoGestao: ehPublica ? "publica" : "privada",
    regimeLetivo,
    modeloCobranca,
    moduloParticularAtivo: !ehPublica,
    moduloPublicaAtivo: ehPublica,
    moduloPeiAtivo: escola?.modulo_pei_ativo !== false,
    moduloInfantilAtivo: escola?.modulo_infantil_ativo !== false,
    moduloFund1Ativo: escola?.modulo_fund1_ativo !== false,
    moduloFund2Ativo: escola?.modulo_fund2_ativo !== false,
    moduloMedioAtivo: escola?.modulo_medio_ativo !== false,
    moduloTecnicoAtivo: Boolean(escola?.modulo_tecnico_ativo),
    limiteLicencasRegulares: Number(escola?.limite_licencas_regulares ?? 100),
    limiteLicencasPei: Number(escola?.limite_licencas_pei ?? 30),
    valorPorAlunoRegular: Number(escola?.valor_por_aluno_regular ?? 15),
    valorAdicionalAlunoPei: Number(escola?.valor_adicional_aluno_pei ?? 35),
    valorPacoteMensal: Number(escola?.valor_pacote_mensal ?? 0),
    statusAssinatura,
  };
}

export function formatarReais(val: number): string {
  return Number(val || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
