"use client";

import { MiniJogoMemoria } from "@/components/mobile/mini-jogo-memoria";
import { MiniJogoMosaico } from "@/components/mobile/mini-jogo-mosaico";
import { MiniJogoGatinho } from "@/components/mobile/mini-jogo-gatinho";
import { MiniJogo7Erros } from "@/components/mobile/mini-jogo-7-erros";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function MotorJogoRouter({
  jogo,
  alunoId,
  alunoNome,
  temaVisual,
  hiperfocos,
  onClose,
  onCompleted,
}: {
  jogo: any;
  alunoId: string;
  alunoNome: string;
  temaVisual?: string | null;
  hiperfocos?: string[] | null;
  onClose: () => void;
  onCompleted: (jogoId: string, novasFeitas: number) => void;
}) {
  const textoBusca = `${jogo?.motor_jogo || ""} ${jogo?.categoria || ""} ${
    jogo?.titulo || ""
  } ${jogo?.titulo_personalizado || ""}`.toLowerCase();

  const tituloBruto =
    jogo?.titulo_personalizado || jogo?.titulo || "Atividade Lúdica";
  const tituloExibicao = tituloBruto
    .replace(/7\s+Erros/gi, "7 Diferenças")
    .replace(/Sete\s+Erros/gi, "7 Diferenças");

  if (textoBusca.includes("mosaico") || textoBusca.includes("pintar") || textoBusca.includes("cor")) {
    return (
      <MiniJogoMosaico
        titulo={tituloExibicao}
        alunoId={alunoId}
        alunoNome={alunoNome}
        onClose={onClose}
        onCompleted={() =>
          onCompleted(jogo?.id || "mosaico", Number(jogo?.sessoes_semanais_feitas || 0) + 1)
        }
      />
    );
  }

  if (textoBusca.includes("gatinho") || textoBusca.includes("gato") || textoBusca.includes("escond")) {
    return (
      <MiniJogoGatinho
        titulo={tituloExibicao}
        alunoId={alunoId}
        alunoNome={alunoNome}
        onClose={onClose}
        onCompleted={() =>
          onCompleted(jogo?.id || "gatinho", Number(jogo?.sessoes_semanais_feitas || 0) + 1)
        }
      />
    );
  }

  if (
    textoBusca.includes("diferen") ||
    textoBusca.includes("7 erro") ||
    textoBusca.includes("sete erro") ||
    textoBusca.includes("sete_erros") ||
    textoBusca.includes("erro")
  ) {
    return (
      <MiniJogo7Erros
        titulo={tituloExibicao.includes("7") ? tituloExibicao : "Desafio das 7 Diferenças"}
        alunoId={alunoId}
        alunoNome={alunoNome}
        onClose={onClose}
        onCompleted={() =>
          onCompleted(jogo?.id || "sete_erros", Number(jogo?.sessoes_semanais_feitas || 0) + 1)
        }
      />
    );
  }

  const temaComposto = [
    jogo?.config_calibragem?.tema,
    temaVisual,
    ...(Array.isArray(hiperfocos) ? hiperfocos : []),
    jogo?.mecanica_label,
  ]
    .filter(Boolean)
    .join(" ");

  const jogoMemoriaNormalizado = {
    ...jogo,
    id: jogo?.id || "jogo-memoria",
    titulo_personalizado:
      temaVisual === "dinossauros" && !tituloExibicao.toLowerCase().includes("dino")
        ? `${tituloExibicao} — Dinossauros`
        : temaVisual === "espaco" && !tituloExibicao.toLowerCase().includes("espaç")
        ? `${tituloExibicao} — Espaço`
        : temaVisual === "futebol" && !tituloExibicao.toLowerCase().includes("futebol")
        ? `${tituloExibicao} — Futebol`
        : tituloExibicao,
    mecanica_label: temaComposto || jogo?.mecanica_label,
    config_calibragem: {
      ...(jogo?.config_calibragem || {}),
      tema: temaVisual || jogo?.config_calibragem?.tema || undefined,
    },
  };

  return (
    <MiniJogoMemoria
      jogo={jogoMemoriaNormalizado}
      alunoId={alunoId}
      alunoNome={alunoNome}
      onClose={onClose}
      onCompleted={onCompleted}
    />
  );
}
