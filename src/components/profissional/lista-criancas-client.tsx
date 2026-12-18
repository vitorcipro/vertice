"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Plus, UserRound, FileText, X, Ticket } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";

export interface AlunoResumo {
  id: string;
  nome: string;
  data_nascimento: string;
  responsavel_1: string | null;
  responsavel_2: string | null;
  possui_laudo: boolean;
  via_entrada: string;
  condicao_hipotese: string;
  progresso_metas_atual: number;
  meta_principal_label: string | null;
  precisa_atencao?: boolean;
  nivel_risco?: string | null;
  profissional_responsavel_id?: string | null;
  arquivado?: boolean;
}

interface ProfessorOpcao {
  id: string;
  nome_completo: string;
  especialidade?: string | null;
}

type FiltroCarteira = "todos" | "progredindo" | "divergencias" | "engajamento" | "atencao";

const CONDICOES_LISTA = [
  "Em investigação",
  "TEA (Espectro Autista)",
  "TDAH",
  "Dislexia / Transtorno de Aprendizagem",
  "TOD (Transtorno Opositivo-Desafiador)",
  "Atraso de Fala / Linguagem",
  "Altas Habilidades / Superdotação",
  "Transtorno do Processamento Sensorial",
  "Outro / Perfil Funcional",
];

const COMUNICACAO_LISTA = [
  "Verbal / Fluente",
  "Verbal com apoio visual",
  "Frases curtas",
  "Gestos / CAA (Pictogramas)",
  "Não verbal em transição para CAA",
];

const INTERESSES_CHIPS = [
  "Dinossauros",
  "Espaço",
  "Futebol",
  "Música",
  "Lego / Blocos",
  "Desenho",
  "Animais",
  "Games",
  "Robótica",
  "Leitura",
];

function calcularIdade(dataNasc: string): number {
  const hoje = new Date();
  const nasc = new Date(dataNasc + "T12:00:00");
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return Math.max(0, idade);
}

export function ListaCriancasClient({
  alunos,
  criadorId,
  usuarioTipo = "profissional",
  usuarioEspecialidade = null,
  papelPorAluno = {},
  licencaStatus = null,
  filtroInicial = "todos",
  alunosComDivergenciaIds = [],
  engajamentoPorAluno = {},
  professoresDisponiveis = [],
}: {
  alunos: AlunoResumo[];
  criadorId: string;
  usuarioTipo?: string;
  usuarioEspecialidade?: string | null;
  papelPorAluno?: Record<string, string>;
  licencaStatus?: any;
  filtroInicial?: string;
  alunosComDivergenciaIds?: string[];
  engajamentoPorAluno?: Record<string, number>;
  professoresDisponiveis?: ProfessorOpcao[];
}) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroCarteira>(
    (["todos", "progredindo", "divergencias", "engajamento", "atencao"].includes(filtroInicial)
      ? filtroInicial
      : "todos") as FiltroCarteira
  );
  const [modalAberto, setModalAberto] = useState(false);
  const [modalLimiteAberto, setModalLimiteAberto] = useState(false);
  const [modalTrialAberto, setModalTrialAberto] = useState(false);
  const [verArquivados, setVerArquivados] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [arquivoLaudoNovo, setArquivoLaudoNovo] = useState<File | null>(null);
  const [laudoMedicoNome, setLaudoMedicoNome] = useState("");
  const [laudoCidNovo, setLaudoCidNovo] = useState("");

  const [form, setForm] = useState({
    nome: "",
    data_nascimento: "2019-05-10",
    // Emergência estruturada
    telefone_emergencia: "",
    contato_emergencia_nome: "",
    contato_emergencia_parentesco: "Mãe",
    // Responsável 1
    responsavel_1: "",
    responsavel_1_parentesco: "Mãe",
    responsavel_1_email: "",
    responsavel_1_telefone: "",
    // Responsável 2
    responsavel_2: "",
    responsavel_2_parentesco: "Pai",
    responsavel_2_email: "",
    responsavel_2_telefone: "",
    // Escola e Professor
    escola: "",
    ano_escolar: "",
    professor_selecao: "",
    // Perfil funcional
    possui_laudo: false,
    condicao_hipotese: "Em investigação",
    comunicacao_canal: "Verbal / Fluente",
    usa_caa: false,
    interesses_chips: [] as string[],
    forcas_extra: "",
  });

  const divSet = useMemo(() => new Set(alunosComDivergenciaIds), [alunosComDivergenciaIds]);

  const filtrados = useMemo(() => {
    return alunos
      .filter((a) => {
        const matchTexto =
          a.nome.toLowerCase().includes(busca.toLowerCase()) ||
          (a.condicao_hipotese || "").toLowerCase().includes(busca.toLowerCase());
        if (!matchTexto) return false;

        if (filtro === "progredindo") return Number(a.progresso_metas_atual || 0) >= 40;
        if (filtro === "divergencias") return divSet.has(a.id);
        if (filtro === "atencao") {
          return (
            Boolean(a.precisa_atencao) ||
            Number(a.progresso_metas_atual || 0) < 40 ||
            a.nivel_risco === "laranja" ||
            a.nivel_risco === "vermelho"
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (filtro === "engajamento") {
          return (engajamentoPorAluno[b.id] || 0) - (engajamentoPorAluno[a.id] || 0);
        }
        return a.nome.localeCompare(b.nome);
      });
  }, [alunos, busca, filtro, divSet, engajamentoPorAluno]);

  function toggleInteresse(item: string) {
    setForm((prev) => ({
      ...prev,
      interesses_chips: prev.interesses_chips.includes(item)
        ? prev.interesses_chips.filter((x) => x !== item)
        : [...prev.interesses_chips, item],
    }));
  }

  async function handleCriarAluno(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nome.trim() || !form.data_nascimento) return;
    setSalvando(true);
    setErro(null);

    try {
      const supabase = createVerticeBrowserClient();

      // Trial de 7 dias sob demanda: dispara automaticamente ao cadastrar a 1ª criança!
      if (licencaStatus?.dispara_trial_ao_adicionar) {
        await supabase.rpc("vertice_ativar_trial_sob_demanda");
      }

      const idade = calcularIdade(form.data_nascimento);
      const extras = form.forcas_extra
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const forcasArr = Array.from(new Set([...form.interesses_chips, ...extras]));

      const usaCaaEfetivo = form.usa_caa || form.comunicacao_canal.includes("CAA");
      const modoInterface = usaCaaEfetivo
        ? "caa_pictogramas"
        : idade >= 12
        ? "explorador"
        : "visual_guiado";

      const querConvidarProfessor = form.professor_selecao === "__convidar__";
      const professorId =
        form.professor_selecao && !querConvidarProfessor ? form.professor_selecao : null;

      const { data, error } = await supabase
        .from("alunos")
        .insert({
          nome: form.nome.trim(),
          nome_preferido: form.nome.trim().split(" ")[0],
          data_nascimento: form.data_nascimento,
          responsavel_1: form.responsavel_1.trim() || null,
          responsavel_1_parentesco: form.responsavel_1_parentesco || null,
          responsavel_1_email: form.responsavel_1_email.trim() || null,
          responsavel_1_telefone: form.responsavel_1_telefone.trim() || null,
          responsavel_2: form.responsavel_2.trim() || null,
          responsavel_2_parentesco: form.responsavel_2 ? form.responsavel_2_parentesco : null,
          responsavel_2_email: form.responsavel_2_email.trim() || null,
          responsavel_2_telefone: form.responsavel_2_telefone.trim() || null,
          telefone_emergencia: form.telefone_emergencia.trim() || null,
          contato_emergencia_nome: form.contato_emergencia_nome.trim() || null,
          contato_emergencia_parentesco: form.contato_emergencia_parentesco || null,
          escola: form.escola.trim() || null,
          ano_escolar: form.ano_escolar.trim() || null,
          professor_referencia_id: professorId,
          possui_laudo: form.possui_laudo,
          via_entrada: form.possui_laudo ? "via_b_com_laudo" : "via_a_sem_laudo",
          perfil_funcional: form.possui_laudo
            ? `Via B — ${form.condicao_hipotese || "Com laudo"}`
            : "Via A — Perfil Funcional (Sem laudo)",
          condicao_hipotese: form.condicao_hipotese,
          comunicacao_canal: form.comunicacao_canal,
          usa_caa: usaCaaEfetivo,
          modo_interface_aluno: modoInterface,
          forcas_hiperfocos: forcasArr,
          modo_ia_aluno: idade >= 12 ? "adolescente_12_17" : "crianca_6_11",
          criado_por: criadorId,
          profissional_responsavel_id: criadorId,
        })
        .select("id")
        .single();

      if (error) {
        setErro(error.message);
      } else {
        // Se anexou arquivo de laudo no cadastro, faz upload e registra em laudos_aluno
        if (data?.id && form.possui_laudo && arquivoLaudoNovo) {
          try {
            const up = await uploadVerticeDocumento("laudos", data.id, arquivoLaudoNovo);
            if (up.secureUrl) {
              await supabase.from("alunos").update({ url_laudo: up.secureUrl }).eq("id", data.id);
              await supabase.from("laudos_aluno").insert({
                aluno_id: data.id,
                titulo: "Laudo Médico",
                tipo_documento: "laudo_medico",
                cid_codigo: laudoCidNovo.trim() || null,
                diagnostico_resumo: form.condicao_hipotese || null,
                medico_emissor: laudoMedicoNome.trim() || null,
                arquivo_url: up.secureUrl,
                arquivo_nome: arquivoLaudoNovo.name,
                compartilhar_escola: false,
                ativo: true,
                criado_por: criadorId || null,
              });
            }
          } catch {
            // fallback silencioso
          }
        }

        // Se escolheu um professor já existente na plataforma, já cria vínculo de acesso!
        if (data?.id && professorId) {
          try {
            await supabase.from("vinculos_acesso").insert({
              usuario_id: professorId,
              aluno_id: data.id,
              papel_vinculo: "professor",
              ativo: true,
            });
          } catch {}
        }

        setModalAberto(false);
        router.refresh();
        if (data?.id) {
          if (querConvidarProfessor) {
            router.push(`/profissional/convites?aluno=${data.id}&papel=professor`);
          } else {
            router.push(`/profissional/criancas/${data.id}`);
          }
        }
      }
    } catch {
      setErro("Erro inesperado ao cadastrar criança.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--vertice-fundo,#F5F7FA)] p-6 text-[var(--vertice-texto,#1E293B)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--vertice-primaria,#1B4965)]">
            Crianças e Adolescentes ({filtrados.length})
          </h1>
          <p className="text-sm text-slate-500">
            Clique no nome para abrir o Perfil Completo, Linha do Tempo, Jogos, Metas M- ou o PEI Bimestral.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar criança ou perfil..."
              className="w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--vertice-primaria,#1B4965)]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const bloqueado =
                licencaStatus &&
                !licencaStatus.is_master &&
                !licencaStatus.pode_adicionar_aluno &&
                !licencaStatus.dispara_trial_ao_adicionar;
              if (bloqueado) {
                setModalLimiteAberto(true);
              } else if (licencaStatus?.dispara_trial_ao_adicionar) {
                setModalTrialAberto(true);
              } else {
                setModalAberto(true);
              }
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--vertice-primaria,#1B4965)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Adicionar Criança
          </button>
        </div>
      </div>

      {/* Chips de Filtro vindos dos Cards da Dash */}
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { id: "todos", label: `Todas (${alunos.length})` },
          {
            id: "progredindo",
            label: `Progrediram ≥ 40% (${alunos.filter((a) => Number(a.progresso_metas_atual || 0) >= 40).length})`,
          },
          { id: "divergencias", label: `Com Divergências (${divSet.size})` },
          { id: "engajamento", label: "Ordenar por Engajamento" },
          {
            id: "atencao",
            label: `Precisam de Atenção (${
              alunos.filter(
                (a) =>
                  Boolean(a.precisa_atencao) ||
                  Number(a.progresso_metas_atual || 0) < 40 ||
                  a.nivel_risco === "laranja" ||
                  a.nivel_risco === "vermelho"
              ).length
            })`,
          },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFiltro(chip.id as FiltroCarteira)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filtro === chip.id
                ? "bg-[#1F3F7A] text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-[#EAF2FB]"
            }`}
          >
            {chip.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setVerArquivados((v) => !v)}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            verArquivados
              ? "bg-amber-700 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          {verArquivados
            ? `Mostrando Arquivados (${alunos.filter((a) => a.arquivado).length})`
            : `Arquivados (${alunos.filter((a) => a.arquivado).length})`}
        </button>
      </div>

      {/* Barra discreta de Licenças / Trial */}
      {licencaStatus && !licencaStatus.is_master && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/65 px-4 py-2.5 text-xs text-[#1F3F7A]">
          <div>
            <strong>{licencaStatus.plano_nome}</strong>:{" "}
            {licencaStatus.dispara_trial_ao_adicionar ? (
              <span>
                Você atua gratuitamente na equipe multidisciplinar. Ao cadastrar sua 1ª criança, seus{" "}
                <strong>7 dias de teste grátis (5 licenças)</strong> serão ativados automaticamente.
              </span>
            ) : (
              <span>
                <strong>
                  {licencaStatus.alunos_ativos} / {licencaStatus.licencas_contratadas}
                </strong>{" "}
                licenças em uso
                {licencaStatus.status === "trial"
                  ? ` • Trial: ${licencaStatus.dias_restantes_trial} dia(s) restante(s)`
                  : ""}
              </span>
            )}
          </div>
          <Link
            href="/profissional/administracao?aba=plano"
            className="font-extrabold text-[#1F3F7A] underline"
          >
            Gerenciar Plano &amp; Licenças →
          </Link>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Idade</th>
              <th className="px-4 py-3">Responsável Direto</th>
              <th className="px-4 py-3">Entrada / Laudo</th>
              <th className="px-4 py-3">Perfil</th>
              <th className="px-4 py-3">Metas M- / Engaj.</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                  Nenhuma criança encontrada neste filtro.
                </td>
              </tr>
            ) : (
              filtrados.map((a) => (
                <tr key={a.id} className="transition hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <Link
                      href={`/profissional/criancas/${a.id}`}
                      className="font-semibold text-[var(--vertice-primaria,#1B4965)] hover:underline"
                    >
                      {a.nome}
                    </Link>
                    {usuarioTipo !== "master" && usuarioTipo !== "adm" && (() => {
                      const isCoord =
                        a.profissional_responsavel_id === criadorId ||
                        papelPorAluno[a.id] === "profissional_responsavel";
                      const espLabel = usuarioEspecialidade?.trim()
                        ? `${usuarioEspecialidade.trim()} • Equipe`
                        : "Equipe Multidisciplinar";
                      return (
                        <div className="mt-1">
                          <span
                            title={
                              isCoord
                                ? "Você coordena o PEI desta criança"
                                : "Você atua na equipe multidisciplinar (consulta ao PEI + pareceres)"
                            }
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isCoord
                                ? "bg-[#EAF2FB] text-[#1F3F7A]"
                                : "bg-[#A99BE8]/30 text-[#1F3F7A]"
                            }`}
                          >
                            {isCoord ? "Acompanhamento Clínico" : espLabel}
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{calcularIdade(a.data_nascimento)} anos</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(a.data_nascimento + "T12:00:00").toLocaleDateString("pt-BR")}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {a.responsavel_2 || a.responsavel_1 || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        a.possui_laudo
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {a.possui_laudo ? "Via B • Com Laudo" : "Via A • Funcional"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{a.condicao_hipotese}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[var(--vertice-primaria,#1B4965)]"
                          style={{
                            width: `${Math.min(100, Number(a.progresso_metas_atual || 0))}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700">
                        {Math.round(Number(a.progresso_metas_atual || 0))}%
                      </span>
                    </div>
                    {typeof engajamentoPorAluno[a.id] === "number" && (
                      <span className="text-[10px] font-semibold text-slate-500">
                        Engajamento semana: {engajamentoPorAluno[a.id]}%
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/profissional/criancas/${a.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <UserRound className="h-3.5 w-3.5" />
                        Perfil
                      </Link>
                      <Link
                        href={`/profissional/criancas/${a.id}/pei`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--vertice-primaria,#1B4965)] px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        PTI
                      </Link>
                      {(a.profissional_responsavel_id === criadorId || usuarioTipo === "master") && (
                        <button
                          type="button"
                          onClick={async () => {
                            const novoArq = !a.arquivado;
                            const msg = novoArq
                              ? `Arquivar ${a.nome}? O prontuário continua salvo em modo consulta pela LGPD e a licença fica livre.`
                              : `Reativar ${a.nome} na sua carteira ativa?`;
                            if (!confirm(msg)) return;
                            const supa = createVerticeBrowserClient();
                            await supa
                              .from("alunos")
                              .update({
                                arquivado: novoArq,
                                arquivado_em: novoArq ? new Date().toISOString() : null,
                              })
                              .eq("id", a.id);
                            router.refresh();
                          }}
                          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                          title={a.arquivado ? "Reativar criança" : "Arquivar para liberar licença"}
                        >
                          {a.arquivado ? "Reativar" : "Arquivar"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ====================================================================
          MODAL CADASTRO ESTRUTURADO DE NOVA CRIANÇA (ITEM 16)
         ==================================================================== */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--vertice-primaria,#1B4965)]">
                  Cadastrar Nova Criança / Adolescente
                </h2>
                <p className="text-xs text-slate-500">
                  Cadastro estruturado — entrada Via A (sem exigir laudo médico — NT 04/2014).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCriarAluno} className="space-y-4 text-xs">
              {/* 1. Identificação & Emergência */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <p className="font-extrabold uppercase tracking-wide text-[#1B4965]">
                  1. Identificação &amp; Contato de Emergência
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-600">Nome completo *</label>
                    <input
                      required
                      value={form.nome}
                      onChange={(e) => setForm({ ...form, nome: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      placeholder="Ex.: Mariana Oliveira"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Nascimento *</label>
                    <input
                      required
                      type="date"
                      value={form.data_nascimento}
                      onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Tel. Emergência</label>
                    <input
                      value={form.telefone_emergencia}
                      onChange={(e) => setForm({ ...form, telefone_emergencia: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Quem atende (Nome)</label>
                    <input
                      value={form.contato_emergencia_nome}
                      onChange={(e) => setForm({ ...form, contato_emergencia_nome: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                      placeholder="Ex.: Carla Oliveira"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">Parentesco</label>
                    <select
                      value={form.contato_emergencia_parentesco}
                      onChange={(e) => setForm({ ...form, contato_emergencia_parentesco: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                    >
                      {["Mãe", "Pai", "Avó / Avô", "Tio(a)", "Responsável Legal", "Outro"].map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Responsáveis 1 e 2 */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <p className="font-extrabold uppercase tracking-wide text-[#1B4965]">
                  2. Responsáveis Familiares
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <input
                    value={form.responsavel_1}
                    onChange={(e) => setForm({ ...form, responsavel_1: e.target.value })}
                    placeholder="Responsável 1 (Nome)"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                  <select
                    value={form.responsavel_1_parentesco}
                    onChange={(e) => setForm({ ...form, responsavel_1_parentesco: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                  >
                    {["Mãe", "Pai", "Avó / Avô", "Responsável Legal"].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <input
                    value={form.responsavel_1_telefone}
                    onChange={(e) => setForm({ ...form, responsavel_1_telefone: e.target.value })}
                    placeholder="Telefone Resp. 1"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                  <input
                    type="email"
                    value={form.responsavel_1_email}
                    onChange={(e) => setForm({ ...form, responsavel_1_email: e.target.value })}
                    placeholder="E-mail Resp. 1 (opcional)"
                    className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 border-t border-slate-200 pt-2.5 sm:grid-cols-4">
                  <input
                    value={form.responsavel_2}
                    onChange={(e) => setForm({ ...form, responsavel_2: e.target.value })}
                    placeholder="Responsável 2 (opcional)"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                  <select
                    value={form.responsavel_2_parentesco}
                    onChange={(e) => setForm({ ...form, responsavel_2_parentesco: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                  >
                    {["Pai", "Mãe", "Avó / Avô", "Responsável Legal"].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <input
                    value={form.responsavel_2_telefone}
                    onChange={(e) => setForm({ ...form, responsavel_2_telefone: e.target.value })}
                    placeholder="Telefone Resp. 2"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                </div>
              </div>

              {/* 3. Escola & Professor */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <p className="font-extrabold uppercase tracking-wide text-[#1B4965]">
                  3. Escola &amp; Professor(a) de Referência
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    value={form.escola}
                    onChange={(e) => setForm({ ...form, escola: e.target.value })}
                    placeholder="Escola atual"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                  <input
                    value={form.ano_escolar}
                    onChange={(e) => setForm({ ...form, ano_escolar: e.target.value })}
                    placeholder="Ano / Série (ex.: 2º ano)"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Professor(a) na plataforma
                  </label>
                  <select
                    value={form.professor_selecao}
                    onChange={(e) => setForm({ ...form, professor_selecao: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="">Definir depois</option>
                    {professoresDisponiveis.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.nome_completo} ({pr.especialidade || "Professor"})
                      </option>
                    ))}
                    <option value="__convidar__">
                      + Professor ainda não está no Vértice → Gerar código de convite
                    </option>
                  </select>
                  {form.professor_selecao === "__convidar__" && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#1F3F7A]">
                      <Ticket className="h-3.5 w-3.5 text-[#5A94D4]" />
                      Ao salvar, abriremos a tela de Convites Únicos pronta para o professor!
                    </p>
                  )}
                </div>
              </div>

              {/* 4. Perfil Funcional, Comunicação e Interesses */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <p className="font-extrabold uppercase tracking-wide text-[#1B4965]">
                  4. Perfil Funcional, Comunicação &amp; Interesses
                </p>

                <div className="flex flex-wrap gap-4">
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.possui_laudo}
                      onChange={(e) => {
                        setForm({ ...form, possui_laudo: e.target.checked });
                        if (!e.target.checked) setArquivoLaudoNovo(null);
                      }}
                      className="h-4 w-4 rounded accent-[#1B4965]"
                    />
                    Possui laudo médico anexado? (Via B)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.usa_caa}
                      onChange={(e) => setForm({ ...form, usa_caa: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#1B4965]"
                    />
                    Ativar Prancha Visual CAA no App do Aluno
                  </label>
                </div>
                {form.possui_laudo && (
                  <div className="rounded-xl border border-dashed border-[#5A94D4]/60 bg-[#EAF2FB]/45 p-3 space-y-2">
                    <p className="text-[11px] font-extrabold text-[#1F3F7A]">Anexar Laudo Médico (PDF ou Foto — opcional agora, você também pode anexar depois na ficha)</p>
                    <input type="file" accept="application/pdf,image/*" onChange={(e) => setArquivoLaudoNovo(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1F3F7A] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:opacity-90" />
                    {arquivoLaudoNovo && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                        <input value={laudoMedicoNome} onChange={(e) => setLaudoMedicoNome(e.target.value)} placeholder="Médico emissor / CRM (opcional)" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                        <input value={laudoCidNovo} onChange={(e) => setLaudoCidNovo(e.target.value)} placeholder="CID (opcional, ex.: F90.0)" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">
                      Condição / Hipótese (Lista)
                    </label>
                    <select
                      value={form.condicao_hipotese}
                      onChange={(e) => setForm({ ...form, condicao_hipotese: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold"
                    >
                      {CONDICOES_LISTA.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-600">
                      Comunicação (Lista fechada)
                    </label>
                    <select
                      value={form.comunicacao_canal}
                      onChange={(e) => setForm({ ...form, comunicacao_canal: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold"
                    >
                      {COMUNICACAO_LISTA.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-slate-600">
                    Interesses e Hiperfocos Sugeridos (toque para selecionar)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {INTERESSES_CHIPS.map((it) => (
                      <button
                        key={it}
                        type="button"
                        onClick={() => toggleInteresse(it)}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          form.interesses_chips.includes(it)
                            ? "bg-[#1F3F7A] text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:bg-[#EAF2FB]"
                        }`}
                      >
                        {form.interesses_chips.includes(it) ? "★ " : "+ "}
                        {it}
                      </button>
                    ))}
                  </div>
                  <input
                    value={form.forcas_extra}
                    onChange={(e) => setForm({ ...form, forcas_extra: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5"
                    placeholder="Outros interesses (separados por vírgula)..."
                  />
                </div>
              </div>

              {erro && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{erro}</div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[var(--vertice-primaria,#1B4965)] px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {salvando
                    ? "Salvando..."
                    : form.professor_selecao === "__convidar__"
                    ? "Cadastrar e Gerar Convite do Professor"
                    : "Cadastrar e Abrir Perfil"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
