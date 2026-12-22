export interface SerieEscolarOption {
  serie: string;
  etapa: string;
}

export const SERIES_ESCOLARES_PADRAO: SerieEscolarOption[] = [
  { serie: "Infantil I", etapa: "Educação Infantil" },
  { serie: "Infantil II", etapa: "Educação Infantil" },
  { serie: "Infantil III", etapa: "Educação Infantil" },
  { serie: "Infantil IV", etapa: "Educação Infantil" },
  { serie: "Infantil V", etapa: "Educação Infantil" },
  { serie: "1º Ano", etapa: "Ensino Fundamental I" },
  { serie: "2º Ano", etapa: "Ensino Fundamental I" },
  { serie: "3º Ano", etapa: "Ensino Fundamental I" },
  { serie: "4º Ano", etapa: "Ensino Fundamental I" },
  { serie: "5º Ano", etapa: "Ensino Fundamental I" },
  { serie: "6º Ano", etapa: "Ensino Fundamental II" },
  { serie: "7º Ano", etapa: "Ensino Fundamental II" },
  { serie: "8º Ano", etapa: "Ensino Fundamental II" },
  { serie: "9º Ano", etapa: "Ensino Fundamental II" },
  { serie: "1º Ano EM", etapa: "Ensino Médio" },
  { serie: "2º Ano EM", etapa: "Ensino Médio" },
  { serie: "3º Ano EM", etapa: "Ensino Médio" },
];

export const TURNOS_ESCOLARES = ["Manhã", "Tarde", "Integral", "Noite"];

export function inferirEtapaPorSerie(serie: string): string {
  const found = SERIES_ESCOLARES_PADRAO.find(
    (s) => s.serie.toLowerCase() === String(serie || "").trim().toLowerCase()
  );
  return found?.etapa || "Ensino Fundamental";
}
