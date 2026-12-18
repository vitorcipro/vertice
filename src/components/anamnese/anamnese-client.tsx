"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  Smile,
  Sparkles,
  Volume2,
  CheckCircle2,
  MapPin,
  Globe,
  ArrowLeft,
  ArrowRight,
  Stethoscope,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { falarTextoPtBr } from "@/lib/vertice-speech";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ProfIndicacao {
  id: string;
  nome_completo: string;
  especialidade: string;
  cidade: string;
  bairro?: string | null;
  atende_online: boolean;
  bio_curta: string;
}

const MOTIVOS_BUSCA = [
  "Foco / agitação",
  "Leitura / escrita",
  "Fala / comunicação",
  "Socialização",
  "Crises sensoriais",
  "Rotina em casa",
];

const GATILHOS_SENSORIAIS = [
  "Barulho alto",
  "Luz forte",
  "Texturas / roupas",
  "Cheiros fortes",
  "Lugares cheios",
  "Mudanças sem aviso",
];

const INTERESSES_SUGERIDOS = [
  "Jogos",
  "Esportes",
  "Desenhos",
  "Animais",
  "Música",
  "Robótica / Lego",
  "Livros",
  "Dinossauros / Espaço",
];

const BARREIRAS_ESCOLA = [
  "Leitura",
  "Escrita / cópia longa",
  "Compreensão de enunciados",
  "Tempo de prova",
  "Transições de aula",
];

export function AnamneseClient({
  modoInicial,
  usuarioId,
  usuarioNome = "Usuário Vértice",
  usuarioTipo = "",
  alunoId,
  nomeInicial = "",
  idadeInicial = "",
  anoInicial = "",
  fluxoFamilia = false,
  origemVinculo = "",
  profissionaisIniciais,
}: {
  modoInicial: "pais" | "professor" | "aluno";
  usuarioId: string | null;
  usuarioNome?: string;
  usuarioTipo?: string;
  alunoId: string | null;
  nomeInicial?: string;
  idadeInicial?: string;
  anoInicial?: string;
  fluxoFamilia?: boolean;
  origemVinculo?: string;
  profissionaisIniciais: ProfIndicacao[];
}) {
  const [modo, setModo] = useState<"pais" | "professor" | "aluno">(modoInicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    tipo: "pais" | "professor" | "aluno";
    nomeCrianca: string;
    resumo: string[];
    especialidades: string[];
    profissionais: ProfIndicacao[];
  } | null>(null);

  // Só mostra o seletor de 3 trilhas se for acesso público solto (sem fluxo/aluno/papel) ou Master
  const isMaster = usuarioTipo === "master" || usuarioTipo === "adm";
  const travarContextoApp =
    !isMaster &&
    (fluxoFamilia ||
      Boolean(alunoId) ||
      Boolean(origemVinculo) ||
      ["pai", "professor", "profissional_apoio", "aluno"].includes(usuarioTipo));

  // A. Formulário Pais / Família (10 perguntas)
  const [pais, setPais] = useState({
    nome_crianca: nomeInicial,
    idade: idadeInicial,
    ano_escolar: anoInicial,
    cidade: "",
    bairro: "",
    email_contato: "",
    telefone_contato: "",
    motivos: [] as string[],
    acompanhamento_atual: "Em investigação (sem laudo)",
    especialistas_medicacao: "",
    comunicacao: "Fala fluente",
    sensorial: [] as string[],
    sinais_crise_acalma: "",
    rotina_casa: "",
    escola_relato: "",
    interesses: [] as string[],
    prioridade_2_meses: "",
  });

  // B. Formulário Professor / Escola / Apoio (5 perguntas)
  const [prof, setProf] = useState({
    nome_crianca: nomeInicial,
    momentos_participacao: "",
    barreiras: [] as string[],
    interacao_colegas: "",
    estrategias_tentadas: "",
    possui_aee: "",
  });

  // C. Formulário Check-in Lúdico — Aluno (4 perguntas)
  const [alunoForm, setAlunoForm] = useState({
    nome_crianca: nomeInicial,
    gosta_tempo_livre: "",
    o_que_cansa_escola: "",
    o_que_ajuda_pausa: "",
    como_prefere_aprender: "Jogando",
  });

  function toggleArr(list: string[], item: string): string[] {
    return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
  }

  async function registrarNaLinhaDoTempo(ambiente: string, tipoEvento: string, descricao: string) {
    if (!alunoId || !usuarioId) return;
    try {
      const supabase = createVerticeBrowserClient();
      await supabase.from("timeline_registros").insert({
        aluno_id: alunoId,
        ator_id: usuarioId,
        ator_nome: usuarioNome,
        ambiente,
        tipo_evento: tipoEvento,
        descricao,
      });
    } catch {}
  }

  async function handleEnviarPais(e: React.FormEvent) {
    e.preventDefault();
    if (!pais.nome_crianca.trim()) return;
    setSalvando(true);
    setErro(null);

    try {
      const supabase = createVerticeBrowserClient();

      const especialidades: string[] = ["Psicopedagogia / Coordenação PEI"];
      if (pais.motivos.includes("Fala / comunicação") || pais.comunicacao.includes("CAA")) {
        especialidades.push("Fonoaudiologia");
      }
      if (pais.motivos.includes("Crises sensoriais") || pais.sensorial.length >= 2) {
        especialidades.push("Terapia Ocupacional (Integração Sensorial)");
      }
      if (pais.motivos.includes("Foco / agitação") || pais.motivos.includes("Socialização")) {
        especialidades.push("Psicologia Infantil / Neuropediatria");
      }

      const resumo = [
        `Comunicação principal: ${pais.comunicacao}${pais.comunicacao.includes("CAA") ? " (App pronto para Prancha Visual CAA)" : ""}.`,
        pais.sensorial.length > 0
          ? `Conforto sensorial: atenção especial a ${pais.sensorial.join(", ").toLowerCase()}.`
          : "Conforto sensorial: sem gatilhos graves relatados nesta triagem inicial.",
        pais.interesses.length > 0
          ? `Porta de entrada pelo engajamento: ${pais.interesses.join(", ")}.`
          : "Forças e interesses: explorar jogos lúdicos para mapear hiperfocos.",
        pais.prioridade_2_meses.trim()
          ? `Prioridade da família (2 meses): "${pais.prioridade_2_meses.trim()}".`
          : "Foco prioritário: construir previsibilidade e leveza na rotina casa–escola.",
      ];

      const { data: profsMatch } = await supabase.rpc("listar_profissionais_indicacao", {
        p_cidade: pais.cidade.trim() || null,
      });

      const profsLista: ProfIndicacao[] =
        Array.isArray(profsMatch) && profsMatch.length > 0 ? profsMatch : profissionaisIniciais;

      const { error: insErr } = await supabase.from("anamneses_iniciais").insert({
        tipo: "pais_b2c",
        usuario_id: usuarioId,
        aluno_id: alunoId,
        nome_crianca: pais.nome_crianca.trim(),
        idade_anos: pais.idade ? Number(pais.idade) : null,
        cidade: pais.cidade.trim() || null,
        bairro: pais.bairro.trim() || null,
        email_contato: pais.email_contato.trim() || null,
        telefone_contato: pais.telefone_contato.trim() || null,
        respostas_json: pais,
        pre_perfil_funcional: { resumo, especialidades },
        profissional_indicado_id: profsLista[0]?.id || null,
      });

      if (insErr) {
        setErro("Não foi possível salvar agora: " + insErr.message);
      } else {
        await registrarNaLinhaDoTempo(
          "familia",
          "anamnese_familia",
          `Anamnese inicial da família concluída para ${pais.nome_crianca.trim()}. ${resumo[0]}`
        );
        setAlunoForm((prev) => ({
          ...prev,
          nome_crianca: prev.nome_crianca || pais.nome_crianca.trim(),
        }));
        setResultado({
          tipo: "pais",
          nomeCrianca: pais.nome_crianca.trim(),
          resumo,
          especialidades,
          profissionais: profsLista,
        });
      }
    } catch {
      setErro("Erro de conexão ao gerar o Pré-Perfil Funcional.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleEnviarProfessor(e: React.FormEvent) {
    e.preventDefault();
    if (!prof.nome_crianca.trim()) return;
    setSalvando(true);
    setErro(null);

    try {
      const supabase = createVerticeBrowserClient();
      const resumo = [
        `Pontos fortes em sala: ${prof.momentos_participacao || "Participação observada em atividades guiadas."}`,
        prof.barreiras.length > 0
          ? `Barreiras curriculares DUA mapeadas: ${prof.barreiras.join(", ")}.`
          : "Sem barreiras curriculares específicas marcadas.",
        `Suporte escolar atual: ${prof.possui_aee}.`,
      ];

      if (!prof.possui_aee.trim()) {
        setErro("Selecione uma opção na pergunta 5 (Suporte de AEE na escola) antes de salvar.");
        setSalvando(false);
        return;
      }

      const { error: insErr } = await supabase.from("anamneses_iniciais").insert({
        tipo: "professor_escola",
        usuario_id: usuarioId,
        aluno_id: alunoId,
        nome_crianca: prof.nome_crianca.trim(),
        respostas_json: prof,
        pre_perfil_funcional: { resumo },
      });

      if (insErr) {
        setErro("Erro ao salvar triagem escolar: " + insErr.message);
      } else {
        await registrarNaLinhaDoTempo(
          origemVinculo.includes("apoio") ? "clinica" : "escola",
          "triagem_escola_apoio",
          `Triagem Funcional (${origemVinculo.includes("apoio") ? "Profissional de Apoio" : "Escola/Professor"}) concluída. ${resumo[1]}`
        );
        setResultado({
          tipo: "professor",
          nomeCrianca: prof.nome_crianca.trim(),
          resumo,
          especialidades: ["Adaptação Curricular DUA", "Alinhamento AEE"],
          profissionais: [],
        });
      }
    } finally {
      setSalvando(false);
    }
  }

  async function handleEnviarAluno(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro(null);

    try {
      const supabase = createVerticeBrowserClient();
      const nomeAl = alunoForm.nome_crianca.trim() || nomeInicial || "Explorador Vértice";
      const resumo = [
        `Você curte: ${alunoForm.gosta_tempo_livre || "brincar e explorar"}!`,
        `Jeito favorito de aprender: ${alunoForm.como_prefere_aprender}.`,
        `Quando precisar de pausa: ${alunoForm.o_que_ajuda_pausa || "um tempinho calmo no seu ritmo"}.`,
      ];

      const { error: insErr } = await supabase.from("anamneses_iniciais").insert({
        tipo: "aluno_ludico",
        usuario_id: usuarioId,
        aluno_id: alunoId,
        nome_crianca: nomeAl,
        respostas_json: alunoForm,
        pre_perfil_funcional: { resumo },
      });

      if (insErr) {
        setErro("Erro ao salvar seu check-in: " + insErr.message);
      } else {
        await registrarNaLinhaDoTempo(
          "aluno",
          "checkin_ludico_inicial",
          `Check-in lúdico da criança concluído! Jeito favorito de aprender: ${alunoForm.como_prefere_aprender}.`
        );
        falarTextoPtBr("Muito bem! Suas respostas foram guardadas para deixar o seu espaço com a sua cara!");
        setResultado({
          tipo: "aluno",
          nomeCrianca: nomeAl,
          resumo,
          especialidades: [],
          profissionais: [],
        });
      }
    } finally {
      setSalvando(false);
    }
  }

  const passoAtualFamilia =
    modo === "aluno" || resultado?.tipo === "aluno" ? 3 : 2;

  const isApoioOrigem =
    origemVinculo.includes("apoio") || usuarioTipo === "profissional_apoio";

  const headerEyebrow =
    modo === "aluno"
      ? `Vértice • Meu Espaço${fluxoFamilia ? " • Passo 3 de 3" : ""}`
      : modo === "professor"
      ? isApoioOrigem
        ? "Rede de Apoio • Triagem Inicial"
        : "Portal da Escola • Professor / AEE"
      : `Espaço da Família${fluxoFamilia ? " • Passo 2 de 3" : ""}`;

  const headerTitle =
    modo === "aluno"
      ? `Oi${alunoForm.nome_crianca ? `, ${alunoForm.nome_crianca.split(" ")[0]}` : ""}!`
      : modo === "professor"
      ? prof.nome_crianca
        ? `Triagem — ${prof.nome_crianca.split(" ")[0]}`
        : "Triagem Funcional"
      : pais.nome_crianca
      ? `Anamnese — ${pais.nome_crianca.split(" ")[0]}`
      : "Anamnese da Família";

  const backHref = usuarioId
    ? isApoioOrigem && alunoId
      ? `/profissional/criancas/${alunoId}/apoio`
      : "/mobile"
    : "/login";

  return (
    <div className="fixed inset-0 flex h-dvh w-full flex-col items-center justify-center overflow-hidden overscroll-none bg-[#EAF2FB] text-[#1F3F7A] p-0 sm:p-4">
      <div className="relative flex h-full min-h-0 w-full max-w-2xl flex-col overflow-hidden bg-[#EAF2FB] sm:rounded-3xl sm:border sm:border-[#5A94D4]/25 sm:shadow-xl">
        

        {/* Cabeçalho nativo do App (Pais | Escola | Aluno) */}
        <header
          className="shrink-0 px-5 pt-3 pb-4 text-white"
          style={{
            background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href={backHref}
                title="Voltar ao App"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                  {headerEyebrow}
                </p>
                <h1 className="truncate text-base font-extrabold leading-tight text-white">
                  {headerTitle}
                </h1>
              </div>
            </div>

            {modo === "aluno" && !resultado && (
              <button
                type="button"
                onClick={() =>
                  falarTextoPtBr(
                    "Oi! Responda estas quatro perguntinhas bem rápidas para deixar o aplicativo do seu jeito!"
                  )
                }
                className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white/20 px-3 text-[11px] font-extrabold text-white hover:bg-white/30"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Ouvir
              </button>
            )}
          </div>

          {/* Barra de 3 passos no fluxo guiado da Família */}
          {fluxoFamilia && (
            <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] font-extrabold">
              <div className="rounded-xl bg-emerald-400/25 py-1.5 text-emerald-100">
                ✓ 1. Ficha
              </div>
              <div
                className={`rounded-xl py-1.5 ${
                  passoAtualFamilia === 2
                    ? "bg-white text-[#1F3F7A] shadow-2xs"
                    : "bg-emerald-400/25 text-emerald-100"
                }`}
              >
                {passoAtualFamilia > 2 ? "✓ 2. Família" : "2. Família"}
              </div>
              <div
                className={`rounded-xl py-1.5 ${
                  passoAtualFamilia === 3
                    ? "bg-white text-[#1F3F7A] shadow-2xs"
                    : "bg-white/15 text-white/80"
                }`}
              >
                3. Criança
              </div>
            </div>
          )}

          {/* Resumo da criança quando já veio cadastrada da Ficha */}
          {fluxoFamilia && pais.nome_crianca && modo === "pais" && !resultado && (
            <div className="mt-2.5 flex items-center justify-between rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-[#EAF2FB]">
              <span>
                {pais.nome_crianca}
                {pais.idade ? ` • ${pais.idade} anos` : ""}
                {pais.ano_escolar ? ` • ${pais.ano_escolar}` : ""}
              </span>
              <span className="text-[10px] font-bold text-white/90">LGPD Art. 14</span>
            </div>
          )}
        </header>

        {/* Miolo rolável do App */}
        <main className="vertice-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-4 text-xs">
          {/* Seletor de 3 trilhas SOMENTE em acesso público livre ou Master */}
          {!travarContextoApp && !resultado && (
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[#5A94D4]/25 bg-white p-1 shadow-2xs">
              {[
                { id: "pais", label: "Família", icon: Users },
                { id: "professor", label: "Escola", icon: GraduationCap },
                { id: "aluno", label: "Aluno", icon: Smile },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = modo === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setModo(tab.id as typeof modo);
                      setResultado(null);
                      setErro(null);
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      active ? "bg-[#1F3F7A] text-white" : "text-[#1F3F7A]/70 hover:bg-[#EAF2FB]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* ================================================================
              RESULTADO: PRÉ-PERFIL + PASSO 3 (CRIANÇA) + INDICAÇÃO PROFISSIONAIS
             ================================================================ */}
          {resultado ? (
            <div className="space-y-3.5">
              <section className="rounded-2xl border-2 border-[#5A94D4]/40 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                    {resultado.tipo === "aluno"
                      ? "Uhuu! Seu espaço está prontinho!"
                      : resultado.tipo === "professor"
                      ? "Triagem Funcional salva!"
                      : "Pré-Perfil Funcional pronto!"}
                  </h2>
                </div>

                <div className="space-y-1.5 rounded-xl bg-[#EAF2FB]/65 p-3 text-[11px] leading-relaxed">
                  {resultado.resumo.map((linha, idx) => (
                    <p key={idx} className="font-semibold text-[#1F3F7A]">
                      • {linha}
                    </p>
                  ))}
                </div>

                {resultado.especialidades.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
                      Áreas Recomendadas
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {resultado.especialidades.map((esp) => (
                        <span
                          key={esp}
                          className="rounded-full bg-[#1F3F7A] px-2.5 py-1 text-[10px] font-bold text-white"
                        >
                          {esp}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* PASSO 3 ENCADEADO PARA A CRIANÇA */}
              {resultado.tipo === "pais" && (
                <section className="rounded-2xl border-2 border-[#E9A80B]/75 bg-amber-50/75 p-4 space-y-2.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#916B00]">
                    Passo 3 de 3 • Agora é a vez da criança!
                  </p>
                  <h3 className="text-sm font-extrabold text-[#1F3F7A]">
                    Passe o celular para {resultado.nomeCrianca.split(" ")[0] || "a criança"} responder 4 perguntinhas rápidas
                  </h3>
                  <p className="text-[11px] text-[#1F3F7A]/80">
                    Com ícones grandes e botão de ouvir em voz alta para deixar o app com a cara dela.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAlunoForm((prev) => ({
                        ...prev,
                        nome_crianca: resultado.nomeCrianca || prev.nome_crianca,
                      }));
                      setResultado(null);
                      setModo("aluno");
                    }}
                    className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1F3F7A] text-xs font-extrabold text-white shadow-xs"
                  >
                    <Smile className="h-4 w-4 text-[#E9A80B]" />
                    Chamar {resultado.nomeCrianca.split(" ")[0] || "a criança"} agora
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </section>
              )}

              {/* Profissionais indicados (para Família) */}
              {resultado.tipo === "pais" && resultado.profissionais.length > 0 && (
                <section className="space-y-2.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-[#5A94D4]" />
                    <h3 className="text-xs font-extrabold text-[#1F3F7A]">
                      Profissionais Compatíveis no Vértice
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {resultado.profissionais.map((pr) => (
                      <div
                        key={pr.id}
                        className="rounded-xl border border-[#5A94D4]/25 bg-[#EAF2FB]/40 p-3 text-[11px]"
                      >
                        <p className="font-extrabold text-[#1F3F7A]">{pr.nome_completo}</p>
                        <p className="text-[10px] font-bold text-[#5A94D4]">{pr.especialidade}</p>
                        <p className="mt-1 text-[10px] leading-snug text-[#1F3F7A]/80">
                          {pr.bio_curta}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1 text-[9px] font-bold">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[#1F3F7A]">
                            <MapPin className="h-2.5 w-2.5 text-[#5A94D4]" />
                            {pr.cidade}
                          </span>
                          {pr.atende_online && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                              <Globe className="h-2.5 w-2.5" />
                              Online
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Ação final para entrar no App */}
              <div className="space-y-2 pt-1">
                {resultado.tipo === "professor" && isApoioOrigem && alunoId ? (
                  <Link
                    href={`/profissional/criancas/${alunoId}/apoio`}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-xs font-extrabold text-white"
                  >
                    <Stethoscope className="h-4 w-4 text-[#E9A80B]" />
                    Abrir Ficha da Criança (Apoio)
                  </Link>
                ) : (
                  <Link
                    href={usuarioId ? "/mobile" : "/cadastro"}
                    className={`flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-xs font-extrabold ${
                      resultado.tipo === "pais"
                        ? "border border-[#1F3F7A]/30 bg-white text-[#1F3F7A]"
                        : "bg-[#1F3F7A] text-white"
                    }`}
                  >
                    <Sparkles className="h-4 w-4 text-[#E9A80B]" />
                    {usuarioId
                      ? resultado.tipo === "pais"
                        ? "Fazer depois e ir para o App"
                        : "Ir para o meu App Vértice"
                      : "Criar Minha Conta Gratuita"}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              {erro && (
                <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-700">
                  {erro}
                </div>
              )}

              {/* ==============================================================
                  A. ANAMNESE DA FAMÍLIA (10 PERGUNTAS — LAYOUT MOBILE NATIVO)
                 ============================================================== */}
              {modo === "pais" && (
                <form id="form-anamnese-ativo" onSubmit={handleEnviarPais} className="space-y-3">
                  {/* 1. Localização e contato (ou identificação completa se acesso direto) */}
                  {/* Onboarding: papel ativo da família */}
                  <div className="rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB]/65 p-3 text-[11px] leading-relaxed text-[#1F3F7A]">
                    <strong>Papel da Família:</strong> pai, mãe e responsáveis mantêm os dados em dia, acompanham metas de autonomia e em família e compartilham retornos com a Escola e a Psicoterapeuta.
                  </div>
                  {!fluxoFamilia && (
                    <section className="space-y-2 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                      <p className="font-extrabold text-[#1F3F7A]">1. Identificação rápida</p>
                      <input
                        required
                        value={pais.nome_crianca}
                        onChange={(e) => setPais({ ...pais, nome_crianca: e.target.value })}
                        placeholder="Nome preferido da criança *"
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={2}
                          max={21}
                          value={pais.idade}
                          onChange={(e) => setPais({ ...pais, idade: e.target.value })}
                          placeholder="Idade"
                          className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                        />
                        <input
                          value={pais.ano_escolar}
                          onChange={(e) => setPais({ ...pais, ano_escolar: e.target.value })}
                          placeholder="Ano escolar"
                          className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                        />
                      </div>
                    </section>
                  )}

                  {/* 2. Motivo principal */}
                  <section className="space-y-2 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                    <p className="font-extrabold text-[#1F3F7A]">
                      2. O que mais motivou a busca por apoio?
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {MOTIVOS_BUSCA.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPais({ ...pais, motivos: toggleArr(pais.motivos, m) })}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            pais.motivos.includes(m)
                              ? "bg-[#1F3F7A] text-white"
                              : "border border-[#5A94D4]/30 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                          }`}
                        >
                          {pais.motivos.includes(m) ? "✓ " : "+ "}
                          {m}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* 3 & 4. Acompanhamento e Comunicação */}
                  <section className="space-y-2.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        3. Situação atual &amp; especialistas/medicação
                      </label>
                      <select
                        value={pais.acompanhamento_atual}
                        onChange={(e) => setPais({ ...pais, acompanhamento_atual: e.target.value })}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2 font-semibold"
                      >
                        <option>Em investigação (sem laudo)</option>
                        <option>Hipótese de TEA / Autismo</option>
                        <option>Hipótese de TDAH</option>
                        <option>Dificuldade de leitura / Dislexia</option>
                        <option>Possui laudo médico fechado</option>
                        <option>Outro acompanhamento</option>
                      </select>
                      <input
                        value={pais.especialistas_medicacao}
                        onChange={(e) => setPais({ ...pais, especialistas_medicacao: e.target.value })}
                        placeholder="Especialistas atuais ou medicação (opcional)"
                        className="mt-2 w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        4. Como se expressa melhor hoje?
                      </label>
                      <select
                        value={pais.comunicacao}
                        onChange={(e) => setPais({ ...pais, comunicacao: e.target.value })}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2 font-semibold"
                      >
                        <option>Fala fluente</option>
                        <option>Fala com apoio visual / pistas</option>
                        <option>Frases curtas</option>
                        <option>Gestos / pictogramas / CAA</option>
                      </select>
                    </div>
                  </section>

                  {/* 5. Conforto sensorial */}
                  <section className="space-y-2 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                    <p className="font-extrabold text-[#1F3F7A]">
                      5. O que costuma gerar desconforto sensorial?
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {GATILHOS_SENSORIAIS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setPais({ ...pais, sensorial: toggleArr(pais.sensorial, g) })}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            pais.sensorial.includes(g)
                              ? "bg-[#5A94D4] text-white"
                              : "border border-[#5A94D4]/30 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                          }`}
                        >
                          {pais.sensorial.includes(g) ? "✓ " : "+ "}
                          {g}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* 6, 7, 8 */}
                  <section className="space-y-2.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        6. Sinais de sobrecarga e o que ajuda a acalmar?
                      </label>
                      <textarea
                        rows={2}
                        value={pais.sinais_crise_acalma}
                        onChange={(e) => setPais({ ...pais, sinais_crise_acalma: e.target.value })}
                        placeholder="Ex.: Tampa os ouvidos; acalma com luz baixa e água."
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        7. Rotina em casa (o que vai bem e onde há atrito)?
                      </label>
                      <textarea
                        rows={2}
                        value={pais.rotina_casa}
                        onChange={(e) => setPais({ ...pais, rotina_casa: e.target.value })}
                        placeholder="Sono, alimentação, banho, lição de casa, telas..."
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        8. Na escola (pontos positivos e barreiras)?
                      </label>
                      <textarea
                        rows={2}
                        value={pais.escola_relato}
                        onChange={(e) => setPais({ ...pais, escola_relato: e.target.value })}
                        placeholder="Ex.: Vai bem em matemática, mas cansa em cópias longas."
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>
                  </section>

                  {/* 9 & 10 */}
                  <section className="space-y-3 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                    <div className="space-y-1.5">
                      <p className="font-extrabold text-[#1F3F7A]">
                        9. Forças e interesses (hiperfocos)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {INTERESSES_SUGERIDOS.map((it) => (
                          <button
                            key={it}
                            type="button"
                            onClick={() => setPais({ ...pais, interesses: toggleArr(pais.interesses, it) })}
                            className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                              pais.interesses.includes(it)
                                ? "bg-[#E9A80B] text-[#1F3F7A]"
                                : "border border-[#5A94D4]/30 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                            }`}
                          >
                            {pais.interesses.includes(it) ? "★ " : "+ "}
                            {it}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        10. Principal desejo para os próximos 2 meses?
                      </label>
                      <textarea
                        rows={2}
                        value={pais.prioridade_2_meses}
                        onChange={(e) => setPais({ ...pais, prioridade_2_meses: e.target.value })}
                        placeholder="Ex.: Tardes mais leves depois da escola."
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>
                  </section>
                
                  {/* Localização (Cidade e Bairro) — movida para o final */}
                  <section className="space-y-2 rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 shadow-2xs">
                    <p className="font-extrabold text-[#1F3F7A]">
                      Localização (Cidade e Bairro)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Ajuda a indicar especialistas e escolas parceiras próximas a vocês.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={pais.cidade}
                        onChange={(e) => setPais({ ...pais, cidade: e.target.value })}
                        placeholder="Cidade (ex.: Jundiaí)"
                        className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                      />
                      <input
                        value={pais.bairro}
                        onChange={(e) => setPais({ ...pais, bairro: e.target.value })}
                        placeholder="Bairro"
                        className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                      />
                    </div>
                    {!usuarioId && (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="email"
                          value={pais.email_contato}
                          onChange={(e) => setPais({ ...pais, email_contato: e.target.value })}
                          placeholder="E-mail (opcional)"
                          className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                        />
                        <input
                          value={pais.telefone_contato}
                          onChange={(e) => setPais({ ...pais, telefone_contato: e.target.value })}
                          placeholder="WhatsApp (opcional)"
                          className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                        />
                      </div>
                    )}
                  </section>
</form>
              )}

              {/* ==============================================================
                  B. TRIAGEM FUNCIONAL — ESCOLA / APOIO (5 PERGUNTAS MOBILE)
                 ============================================================== */}
              {modo === "professor" && (
                <form id="form-anamnese-ativo" onSubmit={handleEnviarProfessor} className="space-y-3">
                  <section className="space-y-2.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
                    <p className="text-[11px] text-[#1F3F7A]/75">
                      Foco prático em sala de aula, acessibilidade curricular (DUA) e AEE — sem exigir laudo médico.
                    </p>
                    <div>
                      <label htmlFor="triagem-estudante" className="mb-1 block font-extrabold text-[#1F3F7A]">Estudante *</label>
                      <input
                        id="triagem-estudante"
                        required
                        value={prof.nome_crianca}
                        onChange={(e) => setProf({ ...prof, nome_crianca: e.target.value })}
                        placeholder="Nome do(a) estudante"
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2 font-bold"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        1. Em quais momentos mais participa e mostra interesse?
                      </label>
                      <textarea
                        rows={2}
                        value={prof.momentos_participacao}
                        onChange={(e) => setProf({ ...prof, momentos_participacao: e.target.value })}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-extrabold text-[#1F3F7A]">
                        2. Barreiras nas atividades curriculares:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {BARREIRAS_ESCOLA.map((b) => (
                          <button
                            key={b}
                            type="button"
                            aria-pressed={prof.barreiras.includes(b)}
                            onClick={() => setProf({ ...prof, barreiras: toggleArr(prof.barreiras, b) })}
                            className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              prof.barreiras.includes(b)
                                ? "bg-[#1F3F7A] text-white"
                                : "border border-[#5A94D4]/30 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                            }`}
                          >
                            {prof.barreiras.includes(b) ? "✓ " : "+ "}
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        3. Interação com colegas e adultos:
                      </label>
                      <textarea
                        rows={2}
                        value={prof.interacao_colegas}
                        onChange={(e) => setProf({ ...prof, interacao_colegas: e.target.value })}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        4. Estratégias já tentadas (o que funcionou ou não):
                      </label>
                      <textarea
                        rows={2}
                        value={prof.estrategias_tentadas}
                        onChange={(e) => setProf({ ...prof, estrategias_tentadas: e.target.value })}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 p-2.5"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-extrabold text-[#1F3F7A]">
                        5. Suporte de AEE na escola:
                      </label>
                      <select
                        id="triagem-possui-aee"
                        required
                        aria-label="Suporte de AEE na escola"
                        value={prof.possui_aee}
                        onChange={(e) => setProf({ ...prof, possui_aee: e.target.value })}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2 font-semibold"
                      >
                        <option value="">Selecione uma opção...</option>
                        <option value="Sim, com sala de AEE e apoio">Sim, com sala de AEE e apoio</option>
                        <option value="Sim, apenas sala de AEE (contraturno)">Sim, apenas sala de AEE (contraturno)</option>
                        <option value="Apenas mediador / estagiário em sala">Apenas mediador / estagiário em sala</option>
                        <option value="Ainda não possui suporte formal de AEE">Ainda não possui suporte formal de AEE</option>
                      </select>
                    </div>
                  </section>
                </form>
              )}

              {/* ==============================================================
                  C. CHECK-IN LÚDICO — ALUNO (4 PERGUNTAS COM ÁUDIO PT-BR)
                 ============================================================== */}
              {modo === "aluno" && (
                <form id="form-anamnese-ativo" onSubmit={handleEnviarAluno} className="space-y-3">
                  <div className="rounded-2xl border border-[#A99BE8]/55 bg-white p-3.5 shadow-2xs">
                    <label className="mb-1 block text-[11px] font-extrabold text-[#5A94D4]">
                      Como você gosta de ser chamado(a)?
                    </label>
                    <input
                      value={alunoForm.nome_crianca}
                      onChange={(e) => setAlunoForm({ ...alunoForm, nome_crianca: e.target.value })}
                      placeholder="Seu nome ou apelido"
                      className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-sm font-extrabold text-[#1F3F7A]"
                    />
                  </div>

                  {[
                    {
                      n: 1,
                      pergunta: "O que você mais gosta de fazer no tempo livre?",
                      emoji: "🎮",
                      field: "gosta_tempo_livre" as const,
                      placeholder: "Ex.: Jogar, desenhar, futebol, música...",
                    },
                    {
                      n: 2,
                      pergunta: "O que mais te cansa ou te deixa irritado na escola?",
                      emoji: "🎧",
                      field: "o_que_cansa_escola" as const,
                      placeholder: "Ex.: Muito barulho, copiar da lousa...",
                    },
                    {
                      n: 3,
                      pergunta: "Quando você precisa de uma pausa, o que te ajuda a ficar bem?",
                      emoji: "😌",
                      field: "o_que_ajuda_pausa" as const,
                      placeholder: "Ex.: Beber água, lugar calmo, respirar...",
                    },
                  ].map((q) => (
                    <div key={q.n} className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 space-y-2 shadow-2xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-extrabold text-[#1F3F7A]">
                          {q.emoji} {q.n}. {q.pergunta}
                        </span>
                        <button
                          type="button"
                          onClick={() => falarTextoPtBr(q.pergunta)}
                          className="shrink-0 cursor-pointer rounded-lg bg-[#EAF2FB] p-1.5 text-[#5A94D4]"
                          title="Ouvir pergunta"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        value={alunoForm[q.field]}
                        onChange={(e) => setAlunoForm({ ...alunoForm, [q.field]: e.target.value })}
                        placeholder={q.placeholder}
                        className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/30 px-3 py-2"
                      />
                    </div>
                  ))}

                  <div className="rounded-2xl border border-[#5A94D4]/25 bg-white p-3.5 space-y-2 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#1F3F7A]">
                        ⭐ 4. Como você prefere aprender?
                      </span>
                      <button
                        type="button"
                        onClick={() => falarTextoPtBr("Como você prefere aprender coisas novas?")}
                        className="cursor-pointer rounded-lg bg-[#EAF2FB] p-1.5 text-[#5A94D4]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: "Vendo imagens / vídeos", emoji: "🖼️" },
                        { label: "Jogando", emoji: "🕹️" },
                        { label: "Ouvindo explicação", emoji: "🎧" },
                        { label: "Fazendo na prática", emoji: "🛠️" },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            setAlunoForm({ ...alunoForm, como_prefere_aprender: opt.label });
                            falarTextoPtBr(opt.label);
                          }}
                          className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-2.5 text-center text-[11px] font-extrabold transition ${
                            alunoForm.como_prefere_aprender === opt.label
                              ? "border-[#1F3F7A] bg-[#1F3F7A] text-white"
                              : "border-[#5A94D4]/25 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                          }`}
                        >
                          <span className="text-xl">{opt.emoji}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              )}
            </>
          )}
        </main>

        {/* Rodapé fixo do App com CTA principal */}
        {!resultado && (
          <footer className="shrink-0 border-t border-[#5A94D4]/20 bg-white p-3.5">
            <button
              type="submit"
              form="form-anamnese-ativo"
              disabled={salvando}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#E9A80B]" />
              <span>
                {salvando
                  ? "Salvando..."
                  : modo === "aluno"
                  ? "Pronto! Enviar minhas respostas"
                  : modo === "professor"
                  ? "Salvar Triagem Funcional"
                  : "Concluir Anamnese e Avançar"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
