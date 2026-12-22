"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Sparkles,
  UserPlus,
  FileText,
  Upload,
  Mail,
  CheckCircle2,
  ClipboardList,
  Copy,
  Check,
  ExternalLink,
  IdCard,
  Loader2,
  Layers,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { formatarNomeProprioPtBr } from "@/lib/vertice-name-format";
import {
  SERIES_ESCOLARES_PADRAO,
  TURNOS_ESCOLARES,
  inferirEtapaPorSerie,
} from "@/lib/escola-series";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ModalCadastrarEstudanteEscolaProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  perfil: any;
  isGestor: boolean;
  turmas?: any[];
  onCreated?: (novoAlunoId: string, nome: string) => void;
}

function iniciaisFallback(nomeEscola: string): string {
  const stop = new Set(["DE", "DA", "DO", "DOS", "DAS", "E", "EM", "A", "O"]);
  const words = String(nomeEscola || "Vertice Escolar")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, " ")
    .trim()
    .split(/\s+/);
  let res = "";
  for (const w of words) {
    if (w && !stop.has(w)) {
      res += w[0];
      if (res.length >= 4) break;
    }
  }
  return res.length >= 2 ? res : "VRT";
}

export function ModalCadastrarEstudanteEscola({
  open,
  onClose,
  userId,
  perfil,
  isGestor,
  onCreated,
}: ModalCadastrarEstudanteEscolaProps) {
  const router = useRouter();
  const userTipo = perfil?.tipo || "professor";
  const escolaIdPadrao = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";
  const escolaNomePadrao =
    perfil?.escola_nome ||
    perfil?.lgpd_dados_instituicao?.escola_nome ||
    "Unidade Escolar Vértice";

  const [raPreTicket, setRaPreTicket] = useState<string>("");
  const [carregandoRa, setCarregandoRa] = useState(false);
  const [limiteTurmaEscola, setLimiteTurmaEscola] = useState<number>(32);

  const [salvando, setSalvando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const [arquivoLaudo, setArquivoLaudo] = useState<File | null>(null);
  const [arquivoContrato, setArquivoContrato] = useState<File | null>(null);

  const [criadoResumo, setCriadoResumo] = useState<{
    alunoId: string;
    nome: string;
    ra: string;
    turmaAlocada?: string;
    turmaCriadaAgora?: boolean;
    linkContrato?: string;
    emailResp?: string;
  } | null>(null);
  const [copiado, setCopiado] = useState(false);

  const [form, setForm] = useState({
    nome: "",
    data_nascimento: "",
    rg_estudante: "",
    serie_desejada: "",
    turno_desejado: "Manhã",
    responsavel_1: "",
    responsavel_1_parentesco: "Mãe",
    responsavel_1_telefone: "",
    responsavel_1_email: "",
    modo_contrato: "nenhum" as "nenhum" | "pdf_assinado" | "enviar_assinatura",
    precisa_pei: false,
    condicao_hipotese: "",
    possui_laudo: false,
    observacao_inicial: "",
  });

  // Carrega pré-ticket de RA e o limite configurado de alunos por turma
  useEffect(() => {
    if (!open) return;
    let ativo = true;
    setCarregandoRa(true);
    const supabase = createVerticeBrowserClient();
    const anoAtual = String(new Date().getFullYear());

    Promise.all([
      supabase.rpc("vertice_proximo_ra_escola", {
        p_escola_id: escolaIdPadrao,
        p_escola_nome: escolaNomePadrao,
        p_uf: "SP",
        p_ano: anoAtual,
      }),
      supabase
        .from("escola_config_turmas")
        .select("limite_alunos_por_turma")
        .eq("escola_id", escolaIdPadrao)
        .maybeSingle(),
    ]).then(([raRes, cfgRes]) => {
      if (!ativo) return;
      if (!raRes.error && typeof raRes.data === "string" && raRes.data.trim()) {
        setRaPreTicket(raRes.data.trim());
      } else {
        const ini = iniciaisFallback(escolaNomePadrao);
        setRaPreTicket(`${ini}-${anoAtual}-0001/SP`);
      }
      if (cfgRes.data?.limite_alunos_por_turma) {
        setLimiteTurmaEscola(Number(cfgRes.data.limite_alunos_por_turma));
      }
      setCarregandoRa(false);
    });

    return () => {
      ativo = false;
    };
  }, [open, escolaIdPadrao, escolaNomePadrao]);

  if (!open || !isGestor) return null;

  function fecharTudo() {
    setCriadoResumo(null);
    setErroLocal(null);
    onClose();
  }

  async function handleCadastrar(e: React.FormEvent) {
    e.preventDefault();
    setErroLocal(null);

    const nomePadronizado = formatarNomeProprioPtBr(form.nome);
    const respPadronizado = formatarNomeProprioPtBr(form.responsavel_1);

    if (!nomePadronizado) {
      setErroLocal("Informe o nome completo do estudante.");
      return;
    }
    if (!form.data_nascimento) {
      setErroLocal("Informe a data de nascimento do estudante.");
      return;
    }
    if (form.modo_contrato === "pdf_assinado" && !arquivoContrato) {
      setErroLocal("Selecione o arquivo PDF do contrato assinado ou troque a opção de contrato.");
      return;
    }

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();

      // 1. Se a coordenação selecionou Série/Ano, aloca (ou cria A -> B -> C -> D -> E) automaticamente!
      let turmaIdAlocada: string | null = null;
      let anoEscolarFinal: string | null = null;
      let turmaCriadaAgora = false;

      if (form.serie_desejada) {
        const etapa = inferirEtapaPorSerie(form.serie_desejada);
        const { data: turmaAuto, error: turmaErr } = await supabase.rpc(
          "vertice_alocar_turma_automatica",
          {
            p_escola_id: escolaIdPadrao,
            p_serie: form.serie_desejada,
            p_etapa: etapa,
            p_turno: form.turno_desejado || "Manhã",
            p_ano_letivo: new Date().getFullYear(),
          }
        );

        if (turmaErr) {
          setErroLocal("Erro na alocação automática de turma: " + turmaErr.message);
          return;
        }

        const tRow = Array.isArray(turmaAuto) ? turmaAuto[0] : turmaAuto;
        if (tRow?.turma_id) {
          turmaIdAlocada = tRow.turma_id;
          anoEscolarFinal = `${tRow.turma_nome} (${tRow.turno || form.turno_desejado})`;
          turmaCriadaAgora = Boolean(tRow.criada_agora);
        }
      }

      const temLaudo = form.precisa_pei && form.possui_laudo;

      const basePayload: Record<string, any> = {
        nome: nomePadronizado,
        data_nascimento: form.data_nascimento,
        ano_escolar: anoEscolarFinal,
        turma_id: turmaIdAlocada,
        escola: escolaNomePadrao,
        escola_id: escolaIdPadrao,
        estado: "SP",
        responsavel_1: respPadronizado || "Família / Responsável",
        responsavel_1_parentesco: form.responsavel_1_parentesco || "Responsável Legal",
        responsavel_1_telefone: form.responsavel_1_telefone.trim() || null,
        responsavel_1_email: form.responsavel_1_email.trim() || null,
        condicao_hipotese: form.precisa_pei
          ? form.condicao_hipotese.trim() ||
            (temLaudo
              ? "Em acompanhamento pedagógico (PEI)"
              : "Em investigação pedagógica (NT MEC 04/2014)")
          : "Ensino Regular",
        possui_laudo: temLaudo,
        via_entrada: temLaudo ? "via_b_com_laudo" : "via_a_sem_laudo",
        criado_por: userId || null,
        progresso_metas_atual: 0,
      };

      const fullPayload: Record<string, any> = {
        ...basePayload,
        rg_estudante: form.rg_estudante.trim() || null,
        ra_matricula: raPreTicket || null,
        precisa_pei: form.precisa_pei,
      };

      let { data: novoAluno, error } = await supabase
        .from("alunos")
        .insert(fullPayload)
        .select("id, ra_matricula")
        .single();

      if (
        error &&
        /rg_estudante|ra_matricula|precisa_pei|column .* does not exist|schema cache/i.test(
          error.message
        )
      ) {
        const retry = await supabase
          .from("alunos")
          .insert(basePayload)
          .select("id")
          .single();
        novoAluno = retry.data ? { id: retry.data.id, ra_matricula: raPreTicket || null } : null;
        error = retry.error;
      }

      if (error || !novoAluno) {
        setErroLocal(
          "Erro ao cadastrar estudante: " + (error?.message || "verifique as permissões.")
        );
        return;
      }

      const raDefinitivo = novoAluno.ra_matricula || raPreTicket || "Registrado";

      if (temLaudo && arquivoLaudo) {
        try {
          const { secureUrl } = await uploadVerticeDocumento(
            "institucional",
            novoAluno.id,
            arquivoLaudo
          );
          if (secureUrl) {
            await supabase
              .from("alunos")
              .update({ url_laudo: secureUrl })
              .eq("id", novoAluno.id);
          }
        } catch {
          // segue sem travar
        }
      }

      const tasks: Array<PromiseLike<any>> = [
        supabase.from("vinculos_acesso").insert({
          aluno_id: novoAluno.id,
          usuario_id: userId,
          papel_vinculo: ["diretor_escola", "coordenador_escola"].includes(userTipo)
            ? userTipo
            : "coordenador_escola",
          ativo: true,
        }),
      ];

      if (form.precisa_pei) {
        tasks.push(
          supabase.from("estudos_caso_aluno").insert({
            aluno_id: novoAluno.id,
            escola_id: escolaIdPadrao,
            historico_escolar: form.observacao_inicial.trim() || "",
            status: "em_elaboracao",
            atualizado_por: userId,
            atualizado_por_nome: perfil?.nome_completo || "Equipe Escolar",
          })
        );
      }

      await Promise.all(tasks);

      let linkContratoGerado: string | undefined;
      if (form.modo_contrato !== "nenhum") {
        let contratoPdfUrl: string | null = null;
        if (arquivoContrato) {
          try {
            const { secureUrl } = await uploadVerticeDocumento(
              "institucional",
              novoAluno.id,
              arquivoContrato
            );
            if (secureUrl) contratoPdfUrl = secureUrl;
          } catch {
            // segue
          }
        }

        const ehPdfAssinado = form.modo_contrato === "pdf_assinado";
        const { data: contratoRow } = await supabase
          .from("contratos_matricula_escola")
          .insert({
            aluno_id: novoAluno.id,
            escola_id: escolaIdPadrao,
            escola_nome: escolaNomePadrao,
            arquivo_pdf_url: contratoPdfUrl,
            responsavel_nome: respPadronizado || "Responsável Legal",
            responsavel_email: form.responsavel_1_email.trim() || null,
            status: ehPdfAssinado ? "pdf_anexado" : "pendente_assinatura",
            enviado_em: ehPdfAssinado ? null : new Date().toISOString(),
            assinado_em: ehPdfAssinado ? new Date().toISOString() : null,
            assinado_por_nome: ehPdfAssinado
              ? respPadronizado || "Contrato físico assinado"
              : null,
            criado_por: userId || null,
          })
          .select("token_assinatura")
          .single();

        if (!ehPdfAssinado && contratoRow?.token_assinatura && typeof window !== "undefined") {
          linkContratoGerado = `${window.location.origin}/contrato-matricula/${contratoRow.token_assinatura}`;
        }
      }

      onCreated?.(novoAluno.id, nomePadronizado);
      router.refresh();

      if (linkContratoGerado || turmaCriadaAgora) {
        setCriadoResumo({
          alunoId: novoAluno.id,
          nome: nomePadronizado,
          ra: raDefinitivo,
          turmaAlocada: anoEscolarFinal || undefined,
          turmaCriadaAgora,
          linkContrato: linkContratoGerado,
          emailResp: form.responsavel_1_email.trim(),
        });
        return;
      }

      onClose();
      router.push(`/escola/estudantes/${novoAluno.id}`);
    } finally {
      setSalvando(false);
    }
  }

  if (criadoResumo) {
    const assuntoMail = encodeURIComponent(
      `Contrato de Matrícula — ${criadoResumo.nome} (${escolaNomePadrao})`
    );
    const corpoMail = encodeURIComponent(
      `Olá!\n\nA matrícula de ${criadoResumo.nome} (RA: ${criadoResumo.ra}) foi registrada.\n` +
        `Acesse o link abaixo para ler e assinar dando ciência ao Contrato de Matrícula:\n\n` +
        `${criadoResumo.linkContrato || ""}\n\n` +
        `A data e hora da sua assinatura ficarão arquivadas automaticamente na pasta do estudante.\n\nAtenciosamente,\n${escolaNomePadrao}`
    );

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 text-xs shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              <div>
                <h3 className="text-base font-extrabold text-[#1B3A36]">
                  Estudante matriculado com sucesso!
                </h3>
                <p className="text-[11px] text-slate-500">
                  {criadoResumo.nome} • RA permanente: <strong>{criadoResumo.ra}</strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = `/escola/estudantes/${criadoResumo.alunoId}`;
                fecharTudo();
                router.push(target);
              }}
              className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {criadoResumo.turmaAlocada && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-[#1F3F7A]">
              <p className="flex items-center gap-1.5 font-extrabold">
                <Layers className="h-4 w-4 text-indigo-700" />
                {criadoResumo.turmaCriadaAgora
                  ? `Nova turma aberta automaticamente: ${criadoResumo.turmaAlocada}`
                  : `Alocado automaticamente em: ${criadoResumo.turmaAlocada}`}
              </p>
              {criadoResumo.turmaCriadaAgora && (
                <p className="mt-0.5 text-[10.5px] text-slate-600">
                  A capacidade configurada ({limiteTurmaEscola} alunos/turma) foi respeitada e a próxima letra da série foi criada.
                </p>
              )}
            </div>
          )}

          {criadoResumo.linkContrato && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2.5">
              <p className="font-extrabold text-[#1B3A36]">
                Link de Ciência &amp; Assinatura do Contrato de Matrícula:
              </p>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <span className="flex-1 truncate font-mono text-[11px] text-[#1F3F7A]">
                  {criadoResumo.linkContrato}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (criadoResumo.linkContrato) {
                      navigator.clipboard?.writeText(criadoResumo.linkContrato);
                      setCopiado(true);
                      setTimeout(() => setCopiado(false), 2500);
                    }
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
                >
                  {copiado ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiado ? "Copiado!" : "Copiar"}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`mailto:${criadoResumo.emailResp || ""}?subject=${assuntoMail}&body=${corpoMail}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3 py-2 font-extrabold text-white hover:opacity-95"
                >
                  <Mail className="h-3.5 w-3.5 text-[#E9A80B]" />
                  Enviar por E-mail aos Pais
                </a>
                <a
                  href={criadoResumo.linkContrato}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1B3A36] hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Testar link
                </a>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                const target = `/escola/estudantes/${criadoResumo.alunoId}`;
                fecharTudo();
                router.push(target);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white"
            >
              Abrir Pasta do Estudante →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 text-xs shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#1B3A36]">
              <UserPlus className="h-4 w-4 text-[#2D6A4F]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#1B3A36]">
                Cadastrar Estudante na Escola
              </h3>
              <p className="text-[11px] text-slate-500">
                RA permanente e divisão automática de turmas (A → B → C → D → E até {limiteTurmaEscola} alunos/turma).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fecharTudo}
            className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {erroLocal && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[11.5px] font-bold text-rose-800">
            {erroLocal}
          </div>
        )}

        <form onSubmit={handleCadastrar} className="space-y-3.5">
          {/* 1. IDENTIFICAÇÃO E MATRÍCULA */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-700">
                Nome Completo do Estudante *
              </label>
              <input
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                onBlur={() => setForm((f) => ({ ...f, nome: formatarNomeProprioPtBr(f.nome) }))}
                placeholder="Ex.: Gabriel Henrique de Souza"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Data de Nascimento *
              </label>
              <input
                required
                type="date"
                value={form.data_nascimento}
                onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#1B3A36]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">RG do Estudante</label>
              <input
                value={form.rg_estudante}
                onChange={(e) => setForm({ ...form, rg_estudante: e.target.value })}
                placeholder="Ex.: 52.345.678-9"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                RA / Registro Escolar (Pré-ticket)
              </label>
              <div
                title="Pré-ticket permanente gerado automaticamente (Iniciais da Escola + Ano + Sequencial + UF)"
                className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50/70 px-3 py-2 font-mono text-[11px] font-extrabold text-[#1B3A36]"
              >
                {carregandoRa ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" />
                    <span className="font-sans text-[10.5px] font-bold text-emerald-800">
                      Gerando RA...
                    </span>
                  </>
                ) : (
                  <>
                    <IdCard className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
                    <span className="truncate">{raPreTicket}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 2. ENTUMACAO AUTOMATICA POR CAPACIDADE (A -> B -> C -> D -> E) */}
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-3 space-y-2">
            <p className="flex items-center gap-1.5 font-extrabold text-[#1B3A36]">
              <Layers className="h-3.5 w-3.5 text-[#2D6A4F]" />
              Enturmação Automática (limite: {limiteTurmaEscola} alunos/turma)
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                  Série / Ano Escolar
                </label>
                <select
                  value={form.serie_desejada}
                  onChange={(e) => setForm({ ...form, serie_desejada: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold text-[#1B3A36]"
                >
                  <option value="">Sem turma (alocar depois)</option>
                  {SERIES_ESCOLARES_PADRAO.map((s) => (
                    <option key={s.serie} value={s.serie}>
                      {s.serie} — {s.etapa}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10.5px] font-bold text-slate-600">
                  Turno
                </label>
                <select
                  disabled={!form.serie_desejada}
                  value={form.turno_desejado}
                  onChange={(e) => setForm({ ...form, turno_desejado: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold text-[#1B3A36] disabled:opacity-50"
                >
                  {TURNOS_ESCOLARES.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {form.serie_desejada && (
              <p className="text-[10.5px] font-semibold text-emerald-900">
                Ao salvar, o sistema aloca automaticamente na primeira turma livre de{" "}
                <strong>
                  {form.serie_desejada} ({form.turno_desejado})
                </strong>{" "}
                ou cria a próxima letra (A → B → C → D → E) se já tiver {limiteTurmaEscola} estudantes.
              </p>
            )}
          </div>

          {/* 3. DADOS DO RESPONSÁVEL */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">Responsável Legal</label>
              <input
                value={form.responsavel_1}
                onChange={(e) => setForm({ ...form, responsavel_1: e.target.value })}
                onBlur={() =>
                  setForm((f) => ({
                    ...f,
                    responsavel_1: formatarNomeProprioPtBr(f.responsavel_1),
                  }))
                }
                placeholder="Ex.: Fernanda de Souza"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Parentesco</label>
              <select
                value={form.responsavel_1_parentesco}
                onChange={(e) =>
                  setForm({ ...form, responsavel_1_parentesco: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
              >
                <option value="Mãe">Mãe</option>
                <option value="Pai">Pai</option>
                <option value="Avó / Avô">Avó / Avô</option>
                <option value="Responsável Legal">Responsável Legal</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Telefone / WhatsApp</label>
              <input
                value={form.responsavel_1_telefone}
                onChange={(e) => setForm({ ...form, responsavel_1_telefone: e.target.value })}
                placeholder="(11) 99999-9999"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                E-mail do Responsável (para contrato)
              </label>
              <input
                type="email"
                value={form.responsavel_1_email}
                onChange={(e) => setForm({ ...form, responsavel_1_email: e.target.value })}
                placeholder="responsavel@email.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          {/* 4. CONTRATO DE MATRÍCULA */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 space-y-2.5">
            <p className="flex items-center gap-1.5 font-extrabold text-[#1B3A36]">
              <FileText className="h-4 w-4 text-[#2D6A4F]" />
              Contrato de Matrícula Escolar
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { id: "nenhum", label: "Anexar / enviar depois" },
                { id: "pdf_assinado", label: "Subir PDF já assinado" },
                { id: "enviar_assinatura", label: "Enviar p/ ciência & assinatura" },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      modo_contrato: op.id as "nenhum" | "pdf_assinado" | "enviar_assinatura",
                    })
                  }
                  className={`cursor-pointer rounded-xl border px-2.5 py-2 text-center text-[10.5px] font-extrabold transition ${
                    form.modo_contrato === op.id
                      ? "border-[#1B3A36] bg-[#1B3A36] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            {form.modo_contrato === "pdf_assinado" && (
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Upload className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
                  <span className="truncate font-semibold text-slate-700">
                    {arquivoContrato
                      ? arquivoContrato.name
                      : "Selecionar PDF do contrato assinado..."}
                  </span>
                </div>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => setArquivoContrato(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
                  Escolher PDF
                </span>
              </label>
            )}

            {form.modo_contrato === "enviar_assinatura" && (
              <div className="space-y-2 rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/45 p-2.5">
                <p className="text-[10.5px] text-[#1F3F7A] font-semibold">
                  Ao salvar, geraremos um link exclusivo para o responsável ler e assinar dando ciência (arquivando data e hora automaticamente). Se quiser, anexe também o PDF do contrato abaixo (opcional):
                </p>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-[#5A94D4] bg-white px-3 py-2">
                  <span className="truncate text-[10.5px] font-semibold text-slate-600">
                    {arquivoContrato
                      ? `PDF anexado: ${arquivoContrato.name}`
                      : "Anexar PDF do contrato para leitura dos pais (opcional)"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setArquivoContrato(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <span className="shrink-0 rounded-md bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                    PDF
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 5. CHECKBOX INCLUSÃO / PEI */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/45 p-3.5 space-y-3">
            <label className="flex cursor-pointer items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                <div>
                  <p className="font-extrabold text-[#1F3F7A]">
                    Estudante precisa de PEI, Estudo de Caso ou AEE?
                  </p>
                  <p className="text-[10.5px] text-slate-600">
                    Marque somente se houver necessidade de acompanhamento inclusivo. Você também pode ativar depois dentro da pasta do estudante.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.precisa_pei}
                onChange={(e) => setForm({ ...form, precisa_pei: e.target.checked })}
                className="mt-1 h-4 w-4 shrink-0 accent-[#1F3F7A]"
              />
            </label>

            {form.precisa_pei && (
              <div className="space-y-3 border-t border-indigo-200/70 pt-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Hipótese Pedagógica / Perfil Observado (opcional)
                  </label>
                  <input
                    value={form.condicao_hipotese}
                    onChange={(e) => setForm({ ...form, condicao_hipotese: e.target.value })}
                    placeholder="Ex.: TEA suporte nível 1, Dislexia, Altas Habilidades ou Em investigação"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2">
                    <span className="font-bold text-[#1B3A36]">
                      Família já apresentou laudo médico/clínico?
                    </span>
                    <input
                      type="checkbox"
                      checked={form.possui_laudo}
                      onChange={(e) => {
                        setForm({ ...form, possui_laudo: e.target.checked });
                        if (!e.target.checked) setArquivoLaudo(null);
                      }}
                      className="h-4 w-4 accent-[#1B3A36]"
                    />
                  </label>

                  {form.possui_laudo && (
                    <div className="space-y-1.5 border-t border-slate-100 pt-2">
                      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/40 px-3 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Upload className="h-4 w-4 shrink-0 text-emerald-700" />
                          <span className="truncate font-semibold text-slate-700">
                            {arquivoLaudo
                              ? arquivoLaudo.name
                              : "Anexar cópia do laudo (PDF ou Foto — opcional)"}
                          </span>
                        </div>
                        <input
                          type="file"
                          accept="application/pdf,image/*"
                          onChange={(e) => setArquivoLaudo(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                        <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          Selecionar
                        </span>
                      </label>
                      <p className="text-[10px] text-slate-500">
                        Não é obrigatório anexar arquivo — se a família apenas apresentou o laudo para conferência sem deixar cópia na escola, pode deixar em branco.
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Observação inicial para o Estudo de Caso
                  </label>
                  <textarea
                    rows={2}
                    value={form.observacao_inicial}
                    onChange={(e) => setForm({ ...form, observacao_inicial: e.target.value })}
                    placeholder="Anotações iniciais da matrícula ou acolhimento escolar (opcional)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={fecharTudo}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              {salvando ? "Salvando Matrícula..." : "Salvar & Abrir Pasta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
