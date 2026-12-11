"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, CheckCircle2, Lock, LogOut, Building2 } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeLogo } from "@/components/vertice-logo";
import {
  VERSAO_LGPD_ATUAL,
  VERSAO_LGPD_ROTULO,
  type TipoTermoLgpd,
} from "@/lib/vertice-termos-lgpd";

interface ModalAceiteLgpdProps {
  versaoAtual?: string;
  nomeUsuario?: string;
  tipoTermo?: TipoTermoLgpd;
}

interface SecaoTermo {
  titulo: string;
  paragrafos?: string[];
  lista?: string[];
  aposLista?: string[];
}

interface DefinicaoTermo {
  badge: string;
  titulo: string;
  subtituloHeader: string;
  introducao: string;
  secoes: SecaoTermo[];
  textoCheckbox: string;
}

const TERMOS_CONTEUDO: Record<TipoTermoLgpd, DefinicaoTermo> = {
  pais: {
    badge: "Família / Responsável Legal",
    titulo: "TERMO DE CONSENTIMENTO PARA TRATAMENTO DE DADOS DE CRIANÇAS E ADOLESCENTES",
    subtituloHeader:
      "Antes de acessar o Vértice, leia e confirme seu consentimento como responsável legal.",
    introducao:
      "Ao aceitar este Termo, você, como responsável legal, autoriza o tratamento dos dados da criança ou adolescente sob sua responsabilidade, conforme as condições abaixo:",
    secoes: [
      {
        titulo: "1. FINALIDADE E DADOS TRATADOS",
        paragrafos: [
          "Os dados cadastrados no Vértice serão tratados exclusivamente para apoiar o desenvolvimento, a inclusão escolar e o acompanhamento clínico e pedagógico da criança ou adolescente, sempre no seu melhor interesse, nos termos da Lei nº 13.709/2018 — LGPD, Art. 14.",
          "Os dados tratados incluem: dados de identificação da criança e dos responsáveis, dados de contato, informações de saúde e desenvolvimento, laudos, relatórios e pareceres, rotinas diárias, relatos de responsáveis, escola e profissionais, metas de desenvolvimento, planos de intervenção, atividades realizadas e propostas, registros de evolução, frequência e participação, interações educativas, mensagens, anexos, fotos, vídeos e áudios enviados para fins de acompanhamento, e avaliações pedagógicas e clínicas.",
          "Nenhum dado será utilizado para finalidade diversa sem novo consentimento específico.",
        ],
      },
      {
        titulo: "2. ACESSO RESTRITO E CONTROLADO",
        paragrafos: [
          "Nenhuma informação será vendida, alugada ou compartilhada com terceiros para qualquer fim comercial.",
          "O acesso ao prontuário é restrito e controlado, sendo permitido somente para:",
        ],
        lista: [
          "Você, como responsável legal;",
          "Os profissionais e educadores expressamente autorizados por você, por meio de código único de convite ou solicitação aceita.",
        ],
        aposLista: [
          "Cada ambiente dentro do Vértice possui sigilo próprio, e cada profissional visualizará apenas as informações necessárias para o atendimento vinculado a ele. Você pode vincular ou desvincular um profissional a qualquer momento.",
        ],
      },
      {
        titulo: "3. USO RESPONSÁVEL DE INTELIGÊNCIA ARTIFICIAL",
        paragrafos: [
          "O recurso Apoio IA do Vértice é uma ferramenta de apoio à organização e à análise de informações. Ele não:",
        ],
        lista: [
          "Emite diagnósticos médicos;",
          "Prescreve medicamentos;",
          "Substitui a avaliação de um profissional qualificado.",
        ],
        aposLista: [
          "O Apoio IA conta com filtros de proteção para identificar situações de risco e orientar a busca por ajuda adequada.",
          "Os dados pessoais da criança ou adolescente não são utilizados para treinar modelos públicos de Inteligência Artificial.",
        ],
      },
      {
        titulo: "4. SEUS DIREITOS COMO RESPONSÁVEL",
        paragrafos: ["A qualquer momento, você pode:"],
        lista: [
          "Consultar os dados cadastrados;",
          "Solicitar a correção de informações incorretas ou desatualizadas;",
          "Exportar os dados;",
          "Revogar este consentimento;",
          "Solicitar a exclusão dos dados, observados os prazos legais de guarda;",
          "Vincular ou desvincular profissionais e educadores.",
        ],
        aposLista: [
          "Para exercer qualquer um desses direitos, basta fazer a solicitação dentro da própria plataforma ou pelos canais oficiais do Vértice.",
        ],
      },
    ],
    textoCheckbox:
      "Li e concordo com os Termos de Uso e a Política de Privacidade do Vértice, e autorizo o tratamento dos dados da criança ou adolescente sob minha responsabilidade, nos termos descritos neste documento.",
  },

  profissional: {
    badge: "Profissional",
    titulo: "TERMO DE CONSENTIMENTO E RESPONSABILIDADE PARA PROFISSIONAIS",
    subtituloHeader:
      "Antes de começar a usar a plataforma, leia e aceite o Termo de Responsabilidade Profissional.",
    introducao:
      "Ao acessar o Vértice como profissional, você declara estar ciente e de acordo com as condições abaixo:",
    secoes: [
      {
        titulo: "1. FINALIDADE E DADOS TRATADOS",
        paragrafos: [
          "Os dados disponíveis no Vértice serão utilizados por você exclusivamente para apoiar o desenvolvimento, a inclusão escolar e o acompanhamento clínico e pedagógico da criança ou adolescente vinculado ao seu atendimento, sempre no melhor interesse da criança, nos termos da Lei nº 13.709/2018 — LGPD, Art. 14.",
          "Os dados que você poderá visualizar incluem: dados de identificação da criança e dos responsáveis, dados de contato, informações de saúde e desenvolvimento, laudos, relatórios e pareceres, rotinas diárias, relatos de responsáveis, escola e profissionais, metas de desenvolvimento, planos de intervenção, atividades realizadas e propostas, registros de evolução, frequência e participação, interações educativas, mensagens, anexos, fotos, vídeos e áudios enviados para fins de acompanhamento, e avaliações pedagógicas e clínicas.",
          "Você se compromete a não utilizar esses dados para nenhuma outra finalidade.",
        ],
      },
      {
        titulo: "2. ACESSO RESTRITO E CONTROLADO",
        paragrafos: [
          "Nenhuma informação será vendida, alugada ou compartilhada com terceiros para qualquer fim comercial.",
          "Seu acesso ao prontuário é restrito, pessoal e intransferível, liberado somente após vínculo por código único de convite ou solicitação aceita pela família.",
          "Cada ambiente dentro do Vértice possui sigilo próprio. Você visualizará apenas as informações necessárias para o atendimento ao qual está vinculado, devendo manter absoluto sigilo sobre elas, inclusive após o encerramento do vínculo.",
        ],
      },
      {
        titulo: "3. USO RESPONSÁVEL DE INTELIGÊNCIA ARTIFICIAL",
        paragrafos: [
          "O recurso Apoio IA do Vértice é uma ferramenta de apoio à organização e à análise de informações. Ele não:",
        ],
        lista: [
          "Emite diagnósticos médicos;",
          "Prescreve medicamentos;",
          "Substitui a sua avaliação profissional.",
        ],
        aposLista: [
          "O Apoio IA conta com filtros de proteção para identificar situações de risco e orientar a busca por ajuda adequada.",
          "Os dados pessoais das crianças e adolescentes não são utilizados para treinar modelos públicos de Inteligência Artificial.",
        ],
      },
      {
        titulo: "4. DIREITOS E RESPONSABILIDADES",
        paragrafos: [
          "Os direitos sobre os dados da criança ou adolescente — consultar, corrigir, exportar, revogar o consentimento e solicitar a exclusão — pertencem exclusivamente ao responsável legal, e não ao profissional.",
          "Como profissional, você pode:",
        ],
        lista: [
          "Consultar as informações necessárias para o seu atendimento;",
          "Solicitar a correção de informações que você mesmo registrou;",
          "Solicitar a exclusão da sua conta e o encerramento do seu vínculo com o prontuário.",
        ],
        aposLista: [
          "Você é responsável por todas as informações que registra na plataforma e pela guarda segura do seu acesso.",
        ],
      },
    ],
    textoCheckbox:
      "Li e concordo com os Termos de Uso e a Política de Privacidade do Vértice, e comprometo-me a cumprir as condições deste Termo como profissional.",
  },

  escola: {
    badge: "Escola / Instituição de Ensino",
    titulo: "TERMO DE ADESÃO E RESPONSABILIDADE PARA ESCOLA / INSTITUIÇÃO",
    subtituloHeader:
      "Antes de iniciar o acompanhamento escolar, leia o termo e preencha os dados da instituição.",
    introducao:
      "Ao aderir ao Vértice como Escola / Instituição de Ensino, vocês declaram estar cientes e de acordo com as condições abaixo:",
    secoes: [
      {
        titulo: "1. FINALIDADE E DADOS TRATADOS",
        paragrafos: [
          "Os dados disponíveis no Vértice serão utilizados pela instituição exclusivamente para apoiar o desenvolvimento, a inclusão escolar e o acompanhamento pedagógico da criança ou adolescente vinculado à instituição, sempre no melhor interesse da criança, nos termos da Lei nº 13.709/2018 — LGPD, Art. 14.",
          "Os dados que a instituição poderá visualizar incluem: dados de identificação da criança e dos responsáveis, dados de contato para comunicação escolar, informações de desenvolvimento e aprendizagem, relatórios e pareceres pedagógicos, rotinas escolares, relatos da escola e da família, metas de desenvolvimento, planos de intervenção pedagógica, atividades realizadas e propostas, registros de evolução, frequência e participação, interações educativas, mensagens, anexos, fotos, vídeos e áudios enviados para fins de acompanhamento escolar, e avaliações pedagógicas.",
          "A instituição terá acesso apenas à parte pedagógica / escolar. O acesso a informações clínicas só será liberado mediante autorização expressa do responsável legal.",
          "A instituição se compromete a não utilizar esses dados para nenhuma outra finalidade.",
        ],
      },
      {
        titulo: "2. ACESSO RESTRITO E CONTROLADO",
        paragrafos: [
          "Nenhuma informação será vendida, alugada ou compartilhada com terceiros para qualquer fim comercial.",
          "O acesso da instituição é restrito, controlado e institucional, liberado somente após vínculo autorizado pelo responsável legal, por meio de código único de convite ou solicitação aceita.",
          "A instituição deverá:",
        ],
        lista: [
          "Indicar um responsável pelo acesso ao Vértice;",
          "Vincular apenas os educadores e colaboradores que efetivamente atendem a criança;",
          "Desvincular imediatamente qualquer colaborador que se desligar da equipe ou deixar de atender a criança;",
          "Manter absoluto sigilo sobre as informações acessadas, inclusive após o encerramento do vínculo.",
        ],
        aposLista: [
          "Cada profissional vinculado pela escola visualizará apenas as informações necessárias para o seu atendimento.",
        ],
      },
      {
        titulo: "3. USO RESPONSÁVEL DE INTELIGÊNCIA ARTIFICIAL",
        paragrafos: [
          "O recurso Apoio IA do Vértice é uma ferramenta de apoio à organização e à análise de informações. Ele não:",
        ],
        lista: [
          "Emite diagnósticos médicos;",
          "Prescreve medicamentos;",
          "Substitui a avaliação de um profissional qualificado.",
        ],
        aposLista: [
          "O Apoio IA conta com filtros de proteção para identificar situações de risco e orientar a busca por ajuda adequada.",
          "Os dados pessoais das crianças e adolescentes não são utilizados para treinar modelos públicos de Inteligência Artificial.",
        ],
      },
      {
        titulo: "4. DIREITOS E RESPONSABILIDADES",
        paragrafos: [
          "Os direitos sobre os dados da criança ou adolescente — consultar, corrigir, exportar, revogar o consentimento e solicitar a exclusão — pertencem exclusivamente ao responsável legal, e não à instituição.",
          "Como instituição, vocês podem:",
        ],
        lista: [
          "Consultar as informações necessárias para o acompanhamento escolar;",
          "Solicitar a correção de informações registradas pela própria escola;",
          "Solicitar a exclusão da conta institucional e o encerramento do vínculo com o prontuário.",
        ],
        aposLista: [
          "A instituição é responsável por todas as informações que registra na plataforma, pela guarda segura dos seus acessos e pela conduta dos seus colaboradores vinculados.",
        ],
      },
    ],
    textoCheckbox:
      "Li e concordo com os Termos de Uso e a Política de Privacidade do Vértice, e comprometo-me a cumprir as condições deste Termo como Escola / Instituição de Ensino.",
  },
};

function formatarCnpjInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function ModalAceiteLgpd({
  versaoAtual = VERSAO_LGPD_ATUAL,
  nomeUsuario,
  tipoTermo = "pais",
}: ModalAceiteLgpdProps) {
  const router = useRouter();
  const termo = TERMOS_CONTEUDO[tipoTermo] || TERMOS_CONTEUDO.pais;

  const [aceitou, setAceitou] = useState(false);
  const [escolaNome, setEscolaNome] = useState("");
  const [escolaCnpj, setEscolaCnpj] = useState("");
  const [escolaResponsavel, setEscolaResponsavel] = useState(nomeUsuario || "");
  const [escolaCargo, setEscolaCargo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const dadosEscolaValidos =
    tipoTermo !== "escola" ||
    (escolaNome.trim().length >= 2 &&
      escolaCnpj.trim().length >= 11 &&
      escolaResponsavel.trim().length >= 2 &&
      escolaCargo.trim().length >= 2);

  const podeContinuar = aceitou && dadosEscolaValidos && !salvando;

  async function handleAceitar(e: React.FormEvent) {
    e.preventDefault();
    if (!aceitou || salvando) return;

    if (tipoTermo === "escola" && !dadosEscolaValidos) {
      setErro(
        "Preencha todos os dados da instituição (Nome da Escola, CNPJ, Responsável pelo acesso e Cargo)."
      );
      return;
    }

    setErro(null);
    setSalvando(true);

    try {
      const supabase = createVerticeBrowserClient();
      const dadosInstituicao =
        tipoTermo === "escola"
          ? {
              escola_nome: escolaNome.trim(),
              escola_cnpj: escolaCnpj.trim(),
              escola_responsavel: escolaResponsavel.trim(),
              escola_cargo: escolaCargo.trim(),
            }
          : null;

      const { data, error } = await supabase.rpc("registrar_aceite_lgpd", {
        p_versao: versaoAtual,
        p_user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        p_termo_tipo: tipoTermo,
        p_dados_instituicao: dadosInstituicao,
      });

      if (error || !data?.ok) {
        setErro(data?.erro || error?.message || "Não foi possível registrar seu aceite agora.");
        return;
      }

      router.refresh();
    } catch {
      setErro("Erro de conexão ao registrar o aceite. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleSair() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#EAF2FB] px-4 py-6 sm:py-10 text-[#1F3F7A]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lgpd-consent-title"
        className="w-full max-w-2xl rounded-3xl border border-[#5A94D4]/35 bg-white p-5 sm:p-7 shadow-xl"
      >
        <div className="mb-4 flex flex-col items-center text-center">
          <VerticeLogo variant="plain" size="sm" className="mb-2" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FB] px-3 py-1 text-[11px] font-extrabold text-[#1F3F7A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#5A94D4]" />
            {termo.badge}
          </span>
          <h1
            id="lgpd-consent-title"
            className="mt-2.5 text-base sm:text-lg font-extrabold leading-snug text-[#1F3F7A]"
          >
            {termo.titulo}
          </h1>
          <p className="mt-1 text-[11px] font-bold text-[#5A94D4]">{VERSAO_LGPD_ROTULO}</p>
          <p className="mt-1 text-xs text-[#1F3F7A]/75">
            {nomeUsuario ? `Olá, ${nomeUsuario.split(" ")[0]}! ` : ""}
            {termo.subtituloHeader}
          </p>
        </div>

        <div
          tabIndex={0}
          aria-label="Texto integral do termo"
          className="max-h-72 space-y-3.5 overflow-y-auto rounded-2xl border border-[#5A94D4]/25 bg-[#EAF2FB]/45 p-4 sm:p-5 text-xs leading-relaxed text-[#1F3F7A]/90"
        >
          <p className="font-semibold text-[#1F3F7A]">{termo.introducao}</p>

          {termo.secoes.map((sec) => (
            <section key={sec.titulo} className="space-y-2">
              <h2 className="text-xs font-extrabold tracking-wide text-[#1F3F7A]">
                {sec.titulo}
              </h2>
              {sec.paragrafos?.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {sec.lista && sec.lista.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {sec.lista.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
              {sec.aposLista?.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </section>
          ))}
        </div>

        <form onSubmit={handleAceitar} className="mt-4 space-y-3.5">
          {tipoTermo === "escola" && (
            <fieldset className="space-y-3 rounded-2xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 p-4">
              <legend className="inline-flex items-center gap-1.5 px-1 text-xs font-extrabold text-[#1F3F7A]">
                <Building2 className="h-3.5 w-3.5 text-[#5A94D4]" />
                Dados da Instituição *
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="termo-escola-nome"
                    className="mb-1 block text-[11px] font-extrabold text-[#1F3F7A]"
                  >
                    Nome da Escola *
                  </label>
                  <input
                    id="termo-escola-nome"
                    required
                    value={escolaNome}
                    onChange={(e) => setEscolaNome(e.target.value)}
                    placeholder="Ex.: E.M.E.F. Paulo Freire"
                    className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs font-semibold text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="termo-escola-cnpj"
                    className="mb-1 block text-[11px] font-extrabold text-[#1F3F7A]"
                  >
                    CNPJ *
                  </label>
                  <input
                    id="termo-escola-cnpj"
                    required
                    inputMode="numeric"
                    value={escolaCnpj}
                    onChange={(e) => setEscolaCnpj(formatarCnpjInput(e.target.value))}
                    placeholder="00.000.000/0001-00"
                    className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs font-semibold text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="termo-escola-responsavel"
                    className="mb-1 block text-[11px] font-extrabold text-[#1F3F7A]"
                  >
                    Responsável pelo acesso *
                  </label>
                  <input
                    id="termo-escola-responsavel"
                    required
                    value={escolaResponsavel}
                    onChange={(e) => setEscolaResponsavel(e.target.value)}
                    placeholder="Nome completo do responsável"
                    className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs font-semibold text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="termo-escola-cargo"
                    className="mb-1 block text-[11px] font-extrabold text-[#1F3F7A]"
                  >
                    Cargo *
                  </label>
                  <input
                    id="termo-escola-cargo"
                    required
                    value={escolaCargo}
                    onChange={(e) => setEscolaCargo(e.target.value)}
                    placeholder="Ex.: Coordenação Pedagógica / Professor AEE"
                    className="h-10 w-full rounded-xl border border-[#5A94D4]/35 bg-white px-3 text-xs font-semibold text-[#1F3F7A] outline-none focus:border-[#1F3F7A]"
                  />
                </div>
              </div>
            </fieldset>
          )}

          <label
            htmlFor="checkbox-aceite-termo"
            className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#5A94D4]/30 bg-white p-3.5 text-xs leading-relaxed"
          >
            <input
              id="checkbox-aceite-termo"
              type="checkbox"
              checked={aceitou}
              onChange={(e) => setAceitou(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1F3F7A]"
            />
            <span className="font-semibold text-[#1F3F7A]">{termo.textoCheckbox}</span>
          </label>

          {erro && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
            >
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={!podeContinuar}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-sm font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 text-[#E9A80B]" />
            {salvando ? "Registrando aceite..." : "Aceitar e continuar para o Vértice"}
          </button>

          <div className="flex items-center justify-between pt-1 text-[11px] text-[#1F3F7A]/65">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3" />
              Versão {versaoAtual} • Registro auditável
            </span>
            <button
              type="button"
              onClick={handleSair}
              className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#5A94D4] hover:underline"
            >
              <LogOut className="h-3 w-3" />
              Sair da conta
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
