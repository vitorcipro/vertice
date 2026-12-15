export function mensagemErroAuth(message: string) {
  const texto = message.toLowerCase();

  if (texto.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos.";
  }

  if (texto.includes("email not confirmed")) {
    return "Confirme seu e-mail antes de entrar.";
  }

  if (
    texto.includes("user already registered") ||
    texto.includes("already been registered")
  ) {
    return "Já existe uma conta com este e-mail. Use 'Entrar' ou clique em 'Esqueci minha senha'.";
  }

  if (
    texto.includes("password") &&
    (texto.includes("at least") ||
      texto.includes("should contain") ||
      texto.includes("weak") ||
      texto.includes("length"))
  ) {
    const faltas: string[] = [];
    const matchMin = texto.match(/at least (\d+)/);
    if (matchMin) {
      faltas.push(`ter pelo menos ${matchMin[1]} caracteres`);
    }
    if (texto.includes("uppercase")) faltas.push("conter letra maiúscula");
    if (texto.includes("lowercase")) faltas.push("conter letra minúscula");
    if (texto.includes("digit") || texto.includes("number")) faltas.push("conter número");
    if (texto.includes("symbol") || texto.includes("special")) {
      faltas.push("conter caractere especial (ex.: ! @ # $)");
    }

    if (faltas.length > 0) {
      return `Senha fora do padrão exigido: precisa ${faltas.join(", ")}.`;
    }
    return "A senha precisa ter pelo menos 8 caracteres, misturando letras e números (e símbolo se solicitado).";
  }

  if (
    texto.includes("invalid email") ||
    texto.includes("unable to validate email")
  ) {
    return "Informe um e-mail válido.";
  }

  if (texto.includes("rate limit") || texto.includes("too many requests")) {
    return "Muitas tentativas em seguida. Aguarde um pouco e tente de novo.";
  }

  if (
    texto.includes("row-level security") ||
    texto.includes("permission denied") ||
    texto.includes("jwt")
  ) {
    return "Não há permissão para salvar o perfil. A sessão precisa estar ativa e a tabela perfis_usuarios precisa permitir essa operação.";
  }

  if (texto.includes("duplicate key")) {
    return "Este perfil já está cadastrado.";
  }

  if (texto.includes("does not exist")) {
    return "A tabela perfis_usuarios ainda não existe no Supabase.";
  }

  if (texto.includes("preencha next_public_supabase")) {
    return message;
  }

  return "Não foi possível concluir agora. Tente novamente em instantes.";
}
