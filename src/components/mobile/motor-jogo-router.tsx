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
  onClose,
  onCompleted,
}: {
  jogo: any;
  alunoId: string;
  alunoNome: string;
  onClose: () => void;
  onCompleted: (jogoId: string, novasFeitas: number) => void;
}) {
  const textoBusca = `${jogo?.motor_jogo || ""} ${jogo?.categoria || ""} ${
    jogo?.titulo || ""
  } ${jogo?.titulo_personalizado || ""}`.toLowerCase();

  const tituloExibicao =
    jogo?.titulo_personalizado || jogo?.titulo || "Atividade Lúdica";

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

  if (textoBusca.includes("7 erro") || textoBusca.includes("sete erro") || textoBusca.includes("erro")) {
    return (
      <MiniJogo7Erros
        titulo={tituloExibicao}
        alunoId={alunoId}
        alunoNome={alunoNome}
        onClose={onClose}
        onCompleted={() =>
          onCompleted(jogo?.id || "sete_erros", Number(jogo?.sessoes_semanais_feitas || 0) + 1)
        }
      />
    );
  }

  const jogoMemoriaNormalizado = {
    ...jogo,
    id: jogo?.id || "jogo-memoria",
    titulo_personalizado: tituloExibicao,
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
