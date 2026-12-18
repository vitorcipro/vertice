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

export function formatarSegredoAluno(modo: ModoSenhaAluno, valor: string): string {
  const clean = valor.trim();
  if (modo === "figuras") return `VrtFig26#${clean}`;
  if (modo === "pin") return `VrtPin26#${clean}`;
  return clean;
}

export function ehPerfilEscola(tipo?: string | null): boolean {
  return (
    tipo === "diretor_escola" ||
    tipo === "coordenador_escola" ||
    tipo === "professor_aee" ||
    tipo === "professor" ||
    tipo === "apoio_escolar"
  );
}

export function ehGestorOuAeeEscola(tipo?: string | null): boolean {
  return (
    tipo === "master" ||
    tipo === "adm" ||
    tipo === "diretor_escola" ||
    tipo === "coordenador_escola" ||
    tipo === "professor_aee"
  );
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
    tipo === "terapeuta" ||
    ehPerfilEscola(tipo)
  );
}

export function rotaPrincipalPorTipo(tipo?: string | null): string {
  if (ehPerfilEscola(tipo)) return "/escola/dashboard";
  if (ehAcessoPainelWeb(tipo)) return "/profissional/dashboard";
  return "/mobile";
}

export function nomePapelLegivel(tipo?: string | null): string {
  switch (tipo) {
    case "master":
    case "adm":
      return "Administrador Master";
    case "diretor_escola":
      return "Diretor(a) Escolar";
    case "coordenador_escola":
      return "Coordenador(a) Pedagógico(a)";
    case "professor_aee":
      return "Professor(a) do AEE (Sala de Recursos)";
    case "professor":
      return "Professor(a)";
    case "apoio_escolar":
      return "Profissional de Apoio Escolar (AT / Mediador)";
    case "profissional":
    case "profissional_apoio":
    case "terapeuta":
      return "Especialista / Equipe Clínica";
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
  return esp ? `${esp} • Equipe Clínica` : "Equipe Clínica Externa";
}
