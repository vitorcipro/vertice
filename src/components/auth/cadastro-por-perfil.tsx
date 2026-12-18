"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  GraduationCap,
  Stethoscope,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  Ticket,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { mensagemErroAuth } from "@/lib/auth-errors";

type PerfilCadastro = "pai" | "diretor_escola" | "coordenador_escola" | "professor_aee" | "professor" | "apoio_escolar" | "profissional_apoio" | "profissional";

const OPCOES_PERFIL: Array<{
  id: PerfilCadastro;
  titulo: string;
  subtitulo: string;
  ambiente: string;
  icon: typeof Users;
}> = [
  {
    id: "pai",
    titulo: "Família / Pais",
    subtitulo: "Acompanhe seus filhos, rotinas em casa e registre passeios.",
    ambiente: "App Mobile",
    icon: Users,
  },
  {
    id: "diretor_escola",
    titulo: "Escola — Diretor(a) Escolar",
    subtitulo: "Direção da unidade escolar, gestão de turmas, equipe e acompanhamento institucional.",
    ambiente: "Painel Web Escola + Mobile",
    icon: GraduationCap,
  },
  {
    id: "coordenador_escola",
    titulo: "Escola — Coordenador(a) Pedagógico(a)",
    subtitulo: "Gestão escolar, equipe, Estudo de Caso, PAEE e homologação do PEI.",
    ambiente: "Painel Web Escola + Mobile",
    icon: GraduationCap,
  },
  {
    id: "professor_aee",
    titulo: "Escola — Professor(a) do AEE",
    subtitulo: "Sala de Recursos: Estudo de Caso, PAEE, programas pré-acadêmicos e PEI.",
    ambiente: "Painel Web Escola + Mobile",
    icon: GraduationCap,
  },
  {
    id: "professor",
    titulo: "Escola — Professor(a)",
    subtitulo: "Sala comum: co-elaboração do PEI, adaptações BNCC/DUA e check-in diário.",
    ambiente: "Painel Web Escola + Mobile",
    icon: GraduationCap,
  },
  {
    id: "apoio_escolar",
    titulo: "Escola — Profissional de Apoio Escolar (AT)",
    subtitulo: "Resumo rápido do aluno, execução de programas pré-acadêmicos e diário.",
    ambiente: "Painel Web Enxuto + Mobile",
    icon: GraduationCap,
  },
  {
    id: "profissional",
    titulo: "Profissional",
    subtitulo:
      "Psicopedagogo, Fono, TO, Psicólogo, Médico ou Especialista: coordene PEIs ou atue em equipe multidisciplinar.",
    ambiente: "Painel Web + App Mobile",
    icon: Stethoscope,
  },
];

export function CadastroPorPerfil({ codigoInicial = "" }: { codigoInicial?: string }) {
  const router = useRouter();
  const [perfil, setPerfil] = useState<PerfilCadastro | null>(null);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);

  // Campos específicos por perfil
  const [telefone, setTelefone] = useState("");
  const [especialidade, setEspecialidade] = useState("");
  const [conselhoTipo, setConselhoTipo] = useState("ABPp");
  const [registro, setRegistro] = useState("");
  const [modalidadeAtendimento, setModalidadeAtendimento] = useState("presencial");
  const [tipoAtendimento, setTipoAtendimento] = useState("particular");
  const [cidade, setCidade] = useState("");
  const [escolaNome, setEscolaNome] = useState("");
  const [codigoConvite, setCodigoConvite] = useState(codigoInicial);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucessoEmail, setSucessoEmail] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!perfil) return;
    if (password.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    setErro(null);
    setLoading(true);

    try {
      const supabase = createVerticeBrowserClient();
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            nome_completo: nome.trim(),
            tipo: perfil,
          },
        },
      });

      if (signUpErr) {
        setErro(mensagemErroAuth(signUpErr.message));
        setLoading(false);
        return;
      }

      const userId = data.user?.id;
      const hasSession = Boolean(data.session);

      if (userId && hasSession) {
        const { error: perfilErr } = await supabase.from("perfis_usuarios").upsert(
          {
            id: userId,
            email: email.trim().toLowerCase(),
            nome_completo: nome.trim(),
            tipo: perfil,
            telefone: telefone.trim() || null,
            especialidade: especialidade.trim() || null,
            registro_profissional: registro.trim()
              ? `${conselhoTipo} ${registro.trim()}`.replace(new RegExp(`^${conselhoTipo}\s+${conselhoTipo}\b`, "i"), conselhoTipo)
              : null,
            registro_conselho: registro.trim()
              ? `${conselhoTipo} ${registro.trim()}`.replace(new RegExp(`^${conselhoTipo}\s+${conselhoTipo}\b`, "i"), conselhoTipo)
              : null,
            modalidade_atendimento: modalidadeAtendimento,
            tipo_atendimento: tipoAtendimento,
            cidade: cidade.trim() || null,
            escola_nome: escolaNome.trim() || null,
          },
          { onConflict: "id" }
        );
        if (perfilErr) {
          console.error("Erro ao gravar perfis_usuarios no cadastro:", perfilErr);
        }

        // Se informou código de convite único, já vincula automaticamente!
        if (codigoConvite.trim()) {
          await supabase.rpc("resgatar_codigo_convite", {
            p_codigo: codigoConvite.trim().toUpperCase(),
          });
        }

        router.push("/ola");
        router.refresh();
        return;
      }

      setSucessoEmail(
        "Conta criada! Verifique seu e-mail para confirmar o acesso e depois entre normalmente em /login."
      );
      setLoading(false);
    } catch {
      setErro("Não foi possível concluir o cadastro agora. Tente novamente.");
      setLoading(false);
    }
  }

  if (sucessoEmail) {
    return (
      <div className="space-y-4 rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB] p-5 text-center text-[#1F3F7A]">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#5A94D4]" />
        <h3 className="text-base font-extrabold">Cadastro criado!</h3>
        <p className="text-xs leading-relaxed text-[#1F3F7A]/85">{sucessoEmail}</p>
        <Link
          href="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white"
        >
          Ir para o Login
        </Link>
      </div>
    );
  }

  // PASSO 1: ESCOLHER O PERFIL
  if (!perfil) {
    return (
      <div className="space-y-3">
        <p className="text-center text-xs font-semibold text-[#1F3F7A]/80">
          Escolha o seu perfil para abrir o cadastro adequado:
        </p>

        <div className="space-y-2.5">
          {OPCOES_PERFIL.map((op) => {
            const Icon = op.icon;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => setPerfil(op.id)}
                className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border border-[#5A94D4]/30 bg-white p-3.5 text-left transition hover:border-[#1F3F7A] hover:bg-[#EAF2FB]/60"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#1F3F7A]">{op.titulo}</p>
                    <span className="shrink-0 rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#5A94D4]">
                      {op.ambiente}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#1F3F7A]/75">{op.subtitulo}</p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="pt-2 text-center text-xs text-[#1F3F7A]/75">
          Já tem conta?{" "}
          <Link href="/login" className="font-extrabold text-[#1F3F7A] hover:underline">
            Entrar agora
          </Link>
        </p>
      </div>
    );
  }

  const metaAtual = OPCOES_PERFIL.find((o) => o.id === perfil)!;

  // PASSO 2: FORMULÁRIO ESPECÍFICO DO PERFIL
  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div className="flex items-center justify-between rounded-2xl bg-[#EAF2FB] px-3.5 py-2.5">
        <div>
          <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">
            Cadastro • {metaAtual.ambiente}
          </p>
          <p className="text-sm font-extrabold text-[#1F3F7A]">{metaAtual.titulo}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPerfil(null);
            setErro(null);
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1F3F7A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Trocar
        </button>
      </div>

      {erro && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
          {erro}
        </div>
      )}

      <div className="space-y-1">
        <label className="block text-xs font-bold text-[#1F3F7A]">Nome completo</label>
        <input
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder={
            perfil === "profissional" || perfil === "profissional_apoio"
              ? "Ex.: Dra. Maria Oliveira"
              : "Seu nome completo"
          }
          className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-sm text-[#1F3F7A]"
        />
      </div>

      {/* Campos específicos por perfil */}
      {perfil === "pai" && (
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#1F3F7A]">
            WhatsApp / Telefone de contato
          </label>
          <input
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="(11) 99999-9999"
            className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-sm text-[#1F3F7A]"
          />
        </div>
      )}

      {perfil === "professor" && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1F3F7A]">Escola</label>
            <input
              required
              value={escolaNome}
              onChange={(e) => setEscolaNome(e.target.value)}
              placeholder="Nome da escola"
              className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs text-[#1F3F7A]"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1F3F7A]">Turma / AEE</label>
            <input
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value)}
              placeholder="Ex.: 4º ano / AEE"
              className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs text-[#1F3F7A]"
            />
          </div>
        </div>
      )}

      {(perfil === "profissional" || perfil === "profissional_apoio") && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1F3F7A]">Especialidade</label>
            <input
              required
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value)}
              placeholder={
                perfil === "profissional"
                  ? "Psicopedagoga, Neuroped..."
                  : "Fono, TO, Psicóloga..."
              }
              className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs text-[#1F3F7A]"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1F3F7A]">Registro (CRP/CRM...)</label>
            <input
              value={registro}
              onChange={(e) => setRegistro(e.target.value)}
              placeholder="Ex.: CRP 06/12345"
              className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs text-[#1F3F7A]"
            />
          </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#1F3F7A]">Conselho *</label>
                <select
                  value={conselhoTipo}
                  onChange={(e) => setConselhoTipo(e.target.value)}
                  className="w-full rounded-xl border border-[#5A94D4]/35 bg-white px-2.5 py-2 text-xs font-bold text-[#1F3F7A]"
                >
                  <option value="CRM">CRM (Médico)</option>
                  <option value="CRP">CRP (Psicólogo)</option>
                  <option value="CRFa">CRFa (Fono)</option>
                  <option value="CREFITO">CREFITO (TO/Fisio)</option>
                  <option value="ABPp">ABPp (Psicoped.)</option>
                  <option value="Outro">Outro</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#1F3F7A]">Modalidade</label>
                <select
                  value={modalidadeAtendimento}
                  onChange={(e) => setModalidadeAtendimento(e.target.value)}
                  className="w-full rounded-xl border border-[#5A94D4]/35 bg-white px-2.5 py-2 text-xs font-bold text-[#1F3F7A]"
                >
                  <option value="presencial">Presencial</option>
                  <option value="online">100% Online</option>
                  <option value="hibrido">Híbrido</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#1F3F7A]">Atendimento</label>
                <select
                  value={tipoAtendimento}
                  onChange={(e) => setTipoAtendimento(e.target.value)}
                  className="w-full rounded-xl border border-[#5A94D4]/35 bg-white px-2.5 py-2 text-xs font-bold text-[#1F3F7A]"
                >
                  <option value="particular">Particular</option>
                  <option value="convenio">Convênio</option>
                  <option value="ambos">Ambos</option>
                </select>
              </div>
            </div>
            <p className="rounded-xl bg-[#EAF2FB]/70 px-3 py-1.5 text-[10.5px] text-[#1F3F7A]">
              <strong>Trava legal:</strong> Receitas Médicas exigem <strong>CRM</strong>; Laudos Diagnósticos exigem <strong>CRM ou CRP</strong>. Demais especialistas atuam com Pareceres, Avaliações e PTI.
            </p>
        </div>
      )}

      {perfil === "profissional" && (
        <div className="space-y-1">
          <label className="block text-xs font-bold text-[#1F3F7A]">Cidade / Estado</label>
          <input
            value={cidade}
            onChange={(e) => setCidade(e.target.value)}
            placeholder="Ex.: Jundiaí - SP"
            className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-sm text-[#1F3F7A]"
          />
        </div>
      )}

      <div className="space-y-1">
        <label className="block text-xs font-bold text-[#1F3F7A]">E-mail</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@exemplo.com"
          className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-sm text-[#1F3F7A]"
        />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-bold text-[#1F3F7A]">Criar senha</label>
        <div className="relative">
          <input
            type={mostrarSenha ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 8 caracteres"
            className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white pr-10 pl-3 text-sm text-[#1F3F7A]"
          />
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setMostrarSenha((prev) => !prev)}
            className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
          >
            {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="text-[11px] text-[#1F3F7A]/70">
          Use pelo menos 8 caracteres, misturando letras e números (ex.: Vertice2026).
        </p>
      </div>

      {perfil !== "profissional" && (
        <div className="space-y-1 rounded-2xl border border-dashed border-[#5A94D4]/45 bg-[#EAF2FB]/50 p-3">
          <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F3F7A]">
            <Ticket className="h-3.5 w-3.5 text-[#5A94D4]" />
            Código de convite (opcional)
          </label>
          <input
            value={codigoConvite}
            onChange={(e) => setCodigoConvite(e.target.value.toUpperCase())}
            placeholder="Ex.: VRT-9K4P-2M7X"
            className="h-9 w-full rounded-xl border border-[#5A94D4]/30 bg-white px-3 font-mono text-xs font-bold uppercase text-[#1F3F7A]"
          />
          <p className="text-[10px] text-[#1F3F7A]/75">
            Se recebeu um código da Profissional Responsável, já vincula a criança automaticamente!
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="h-11 w-full cursor-pointer rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
      >
        {loading ? "Criando conta..." : "Concluir Cadastro"}
      </button>
    </form>
  );
}
