"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FeedbackMessage } from "@/components/feedback-message";
import { mensagemErroAuth } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";

const campoClasse = "h-12 bg-card px-3.5 text-base md:text-base";

export function CadastroForm() {
  const router = useRouter();
  const [aceitouLgpd, setAceitouLgpd] = useState(false);
  const [lgpdInvalido, setLgpdInvalido] = useState(false);
  const [mensagem, setMensagem] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensagem(null);

    const dados = new FormData(event.currentTarget);
    const nomeCompleto = String(dados.get("nome_completo") ?? "").trim();
    const email = String(dados.get("email") ?? "").trim();
    const whatsapp = String(dados.get("whatsapp") ?? "").trim();
    const senha = String(dados.get("senha") ?? "");

    if (nomeCompleto.length < 3) {
      setMensagem({ type: "error", text: "Informe seu nome completo." });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMensagem({ type: "error", text: "Informe um e-mail válido." });
      return;
    }

    if (whatsapp.length < 8) {
      setMensagem({
        type: "error",
        text: "Informe um WhatsApp ou Telegram para contato.",
      });
      return;
    }

    if (senha.length < 6) {
      setMensagem({
        type: "error",
        text: "A senha precisa ter pelo menos 6 caracteres.",
      });
      return;
    }

    if (!aceitouLgpd) {
      setLgpdInvalido(true);
      setMensagem({
        type: "error",
        text: "Para criar a conta, aceite os termos e a autorização de tratamento dos dados.",
      });
      return;
    }

    setEnviando(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: {
          data: {
            nome_completo: nomeCompleto,
            whatsapp,
          },
        },
      });

      if (error) {
        setMensagem({ type: "error", text: mensagemErroAuth(error.message) });
        return;
      }

      if (!data.user) {
        setMensagem({
          type: "error",
          text: "Não foi possível criar a conta. Tente novamente.",
        });
        return;
      }

      if (data.user.identities && data.user.identities.length === 0) {
        setMensagem({
          type: "error",
          text: "Já existe uma conta com este e-mail. Entre ou recupere a senha.",
        });
        return;
      }

      const { error: erroPerfil } = await supabase
        .from("perfis_usuarios")
        .insert({
          id: data.user.id,
          nome_completo: nomeCompleto,
          email,
          whatsapp,
          tipo: "pai",
          aceitou_lgpd: true,
          data_aceite_lgpd: new Date().toISOString(),
        });

      if (erroPerfil) {
        setMensagem({
          type: "error",
          text: data.session
            ? mensagemErroAuth(erroPerfil.message)
            : "Conta criada, mas o perfil não foi salvo porque a sessão ainda não está ativa. Confirme o e-mail ou desative a confirmação de e-mail no Supabase para concluir o cadastro.",
        });
        return;
      }

      if (!data.session) {
        setMensagem({
          type: "success",
          text: "Conta criada e perfil salvo. Confirme o e-mail que enviamos e depois entre na sua conta.",
        });
        return;
      }

      router.push("/home");
      router.refresh();
    } catch (error) {
      setMensagem({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível criar a conta. Tente novamente.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Card>
      <CardContent>
        <form className="flex flex-col gap-5" noValidate onSubmit={aoEnviar}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="nome_completo">Nome completo</Label>
            <Input
              id="nome_completo"
              name="nome_completo"
              autoComplete="name"
              className={campoClasse}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              className={campoClasse}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="whatsapp">WhatsApp/Telegram</Label>
            <Input
              id="whatsapp"
              name="whatsapp"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="(11) 99999-9999"
              className={campoClasse}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="senha">Senha</Label>
            <Input
              id="senha"
              name="senha"
              type="password"
              autoComplete="new-password"
              minLength={6}
              className={campoClasse}
              required
            />
          </div>

          <div className="flex items-start gap-3">
  <input
    id="aceite-lgpd"
    type="checkbox"
    checked={aceitouLgpd}
    aria-required="true"
    aria-invalid={lgpdInvalido}
    onChange={(e) => {
      const marcado = e.target.checked;
      setAceitouLgpd(marcado);
      if (marcado) setLgpdInvalido(false);
    }}
    className="mt-0.5 size-5 shrink-0 cursor-pointer rounded border border-slate-400 accent-slate-800"
  />
  <Label
    htmlFor="aceite-lgpd"
    className="cursor-pointer text-sm leading-snug font-normal"
  >
    Li e aceito os Termos de Uso e autorizo o tratamento dos dados do
    menor conforme a LGPD.
  </Label>
</div>

          {mensagem ? (
            <FeedbackMessage type={mensagem.type}>
              {mensagem.text}
            </FeedbackMessage>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base"
            disabled={enviando}
          >
            {enviando ? "Criando conta..." : "Criar conta"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          Já tem conta?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Entrar
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
