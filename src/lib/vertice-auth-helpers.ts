export type ModoSenhaAluno = "figuras" | "pin" | "texto";

export interface FiguraSenha {
  id: string;
  emoji: string;
  label: string;
}

export const FIGURAS_SENHA_ALUNO: FiguraSenha[] = [
  { id: "dino", emoji: "🦖", label: "Dino" },
  { id: "foguete", emoji: "🚀", label: "Foguete" },
  { id: "bola", emoji: "⚽", label: "Bola" },
  { id: "estrela", emoji: "⭐", label: "Estrela" },
  { id: "violao", emoji: "🎸", label: "Música" },
  { id: "borboleta", emoji: "🦋", label: "Borboleta" },
  { id: "trem", emoji: "🚂", label: "Trem" },
  { id: "arcoiris", emoji: "🌈", label: "Arco-Íris" },
];

/**
 * Converte a senha escolhida pelo aluno (figuras, PIN ou texto) para o formato
 * aceito pelo Supabase Auth (maiúsculas, minúsculas, números e símbolo).
 */
export function formatarSegredoAluno(modo: ModoSenhaAluno, valor: string): string {
  const clean = valor.trim();
  if (modo === "figuras") {
    return `VrtFig26#${clean}`;
  }
  if (modo === "pin") {
    return `VrtPin26#${clean}`;
  }
  return clean;
}

export function ehProfissionalApoio(tipo?: string | null): boolean {
  return tipo === "profissional_apoio";
}

export function ehAcessoPainelWeb(tipo?: string | null): boolean {
  return (
    tipo === "master" ||
    tipo === "adm" ||
    tipo === "profissional" ||
    tipo === "profissional_apoio" ||
    tipo === "terapeuta"
  );
}

export function rotaPrincipalPorTipo(tipo?: string | null): string {
  return ehAcessoPainelWeb(tipo) ? "/profissional/dashboard" : "/mobile";
}

export function nomePapelLegivel(tipo?: string | null): string {
  switch (tipo) {
    case "master":
    case "adm":
      return "Administrador Master";
    case "profissional":
    case "profissional_apoio":
    case "terapeuta":
      return "Profissional";
    case "professor":
      return "Professor / Escola (AEE)";
    case "pai":
      return "Família / Responsável";
    case "aluno":
      return "Aluno Vértice";
    default:
      return "Usuário Vértice";
  }
}

export function rotuloEquipePorEspecialidade(especialidade?: string | null): string {
  const esp = (especialidade || "").trim();
  return esp ? `${esp} • Equipe` : "Equipe Multidisciplinar";
}
