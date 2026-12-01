"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FeedbackMessage } from "@/components/feedback-message";
import { mensagemErroAuth } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";

export function RecuperarSenhaForm() {
  const [mensagem, setMensagem] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensagem(null);

    const dados = new FormData(event.currentTarget);
    const email = String(dados.get("email") ?? "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMensagem({ type: "error", text: "Informe um e-mail válido." });
      return;
    }

    setEnviando(true);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/login`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      if (error) {
        setMensagem({ type: "error", text: mensagemErroAuth(error.message) });
        return;
      }

      setMensagem({
        type: "success",
        text: "Se este e-mail estiver cadastrado, enviamos um link para redefinir a senha.",
      });
    } catch (error) {
      setMensagem({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível enviar o link. Tente novamente.",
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
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              className="h-12 bg-card px-3.5 text-base md:text-base"
              required
            />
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
            {enviando ? "Enviando..." : "Enviar link"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
