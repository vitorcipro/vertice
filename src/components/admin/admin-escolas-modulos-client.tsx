"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Save,
  CheckCircle2,
  Receipt,
  Sparkles,
  ShieldCheck,
  Users,
  ArrowLeft,
  SlidersHorizontal,
  X,
  FileText,
  Upload,
  ExternalLink,
  Scale,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { resolverModulosEscola, formatarReais } from "@/lib/escola-modulos";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminEscolasModulosProps {
  userId: string;
  escolasIniciais: any[];
  alunosAtivos: any[];
  licencasMesAtual: any[];
  competenciaAtual: string;
}

export function AdminEscolasModulosClient({
  userId,
  escolasIniciais,
  alunosAtivos,
  licencasMesAtual,
  competenciaAtual,
}: AdminEscolasModulosProps) {
  const router = useRouter();
  const [escolas, setEscolas] = useState<any[]>(escolasIniciais);
  const [escolaSelId, setEscolaSelId] = useState<string>(escolasIniciais[0]?.id || "");
  const [abaDetalhe, setAbaDetalhe] = useState<"modulos" | "juridico">("modulos");
  const [salvando, setSalvando] = useState(false);
  const [enviandoDoc, setEnviandoDoc] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalNovaEscola, setModalNovaEscola] = useState(false);

  const [novaEscolaForm, setNovaEscolaForm] = useState({
    nome: "",
    razao_social: "",
    cnpj: "",
    codigo_inep: "",
    cidade: "Jundiaí",
    uf: "SP",
    mantenedor_nome: "",
    diretor_nome: "",
    email_contato: "",
    telefone: "",
    ato_autorizacao_numero: "",
    tipo_gestao: "privada" as "privada" | "publica",
    regime_letivo: "bimestral" as "bimestral" | "trimestral" | "semestral",
    modelo_cobranca: "por_aluno" as "por_aluno" | "pacote_fechado",
    limite_licencas_regulares: "100",
    limite_licencas_pei: "30",
    modulo_pei_ativo: true,
    modulo_infantil_ativo: true,
    valor_por_aluno_regular: "15.00",
    valor_adicional_aluno_pei: "35.00",
    valor_pacote_mensal: "0.00",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  const escolaAtual = useMemo(
    () => escolas.find((e) => e.id === escolaSelId) || escolas[0] || null,
    [escolas, escolaSelId]
  );

  function calcularConsumoEscola(escola: any) {
    const cfg = resolverModulosEscola(escola);
    const alEsc = alunosAtivos.filter((a) => String(a.escola_id || "") === String(escola.id));
    const licEsc = licencasMesAtual.filter((l) => String(l.escola_id || "") === String(escola.id));

    const regSet = new Set<string>([
      ...alEsc.map((a) => String(a.id)),
      ...licEsc.filter((l) => l.tipo_licenca === "regular").map((l) => String(l.aluno_id)),
    ]);
    const peiSet = new Set<string>([
      ...alEsc.filter((a) => Boolean(a.precisa_pei)).map((a) => String(a.id)),
      ...licEsc.filter((l) => l.tipo_licenca === "pei").map((l) => String(l.aluno_id)),
    ]);

    const qtdRegular = regSet.size;
    const qtdPei = cfg.moduloPeiAtivo ? peiSet.size : 0;
    const subtotalRegular =
      cfg.modeloCobranca === "pacote_fechado"
        ? cfg.valorPacoteMensal
        : qtdRegular * cfg.valorPorAlunoRegular;
    const subtotalPei = qtdPei * cfg.valorAdicionalAlunoPei;
    const totalPrevisto = subtotalRegular + subtotalPei;

    return {
      cfg,
      qtdRegular,
      qtdPei,
      subtotalRegular,
      subtotalPei,
      totalPrevisto,
    };
  }

  function atualizarCampoLocal(escolaId: string, patch: Record<string, any>) {
    setEscolas((prev) => prev.map((e) => (e.id === escolaId ? { ...e, ...patch } : e)));
  }

  async function salvarConfiguracaoEscola(escola: any) {
    setSalvando(true);
    try {
      const ehPublica = escola.tipo_gestao === "publica";
      const payload: Record<string, any> = {
        nome: String(escola.nome || "").trim(),
        razao_social: String(escola.razao_social || "").trim() || null,
        cnpj: String(escola.cnpj || "").trim() || null,
        codigo_inep: String(escola.codigo_inep || "").trim() || null,
        inscricao_municipal: String(escola.inscricao_municipal || "").trim() || null,
        cep: String(escola.cep || "").trim() || null,
        endereco: String(escola.endereco || "").trim() || null,
        numero: String(escola.numero || "").trim() || null,
        bairro: String(escola.bairro || "").trim() || null,
        cidade: String(escola.cidade || "").trim() || null,
        uf: String(escola.uf || "SP").trim().toUpperCase().slice(0, 2),
        telefone: String(escola.telefone || "").trim() || null,
        email_contato: String(escola.email_contato || "").trim() || null,
        mantenedor_nome: String(escola.mantenedor_nome || "").trim() || null,
        mantenedor_cpf: String(escola.mantenedor_cpf || "").trim() || null,
        mantenedor_email: String(escola.mantenedor_email || "").trim() || null,
        mantenedor_telefone: String(escola.mantenedor_telefone || "").trim() || null,
        diretor_nome: String(escola.diretor_nome || "").trim() || null,
        coordenador_nome: String(escola.coordenador_nome || "").trim() || null,
        ato_autorizacao_numero: String(escola.ato_autorizacao_numero || "").trim() || null,
        ato_autorizacao_orgao: String(escola.ato_autorizacao_orgao || "").trim() || null,
        ato_autorizacao_data: escola.ato_autorizacao_data || null,
        alvara_funcionamento_url: escola.alvara_funcionamento_url || null,
        portaria_autorizacao_url: escola.portaria_autorizacao_url || null,
        regimento_escolar_url: escola.regimento_escolar_url || null,
        rede: ehPublica ? "publica" : "privada",
        tipo_gestao: ehPublica ? "publica" : "privada",
        regime_letivo: escola.regime_letivo || "bimestral",
        modelo_cobranca: escola.modelo_cobranca === "pacote_fechado" ? "pacote_fechado" : "por_aluno",
        modulo_particular_ativo: !ehPublica,
        modulo_publica_ativo: ehPublica,
        modulo_pei_ativo: Boolean(escola.modulo_pei_ativo),
        modulo_infantil_ativo: escola.modulo_infantil_ativo !== false,
        modulo_fund1_ativo: escola.modulo_fund1_ativo !== false,
        modulo_fund2_ativo: escola.modulo_fund2_ativo !== false,
        modulo_medio_ativo: escola.modulo_medio_ativo !== false,
        modulo_tecnico_ativo: Boolean(escola.modulo_tecnico_ativo),
        limite_licencas_regulares: Math.max(0, Number(escola.limite_licencas_regulares ?? 100)),
        limite_licencas_pei: Math.max(0, Number(escola.limite_licencas_pei ?? 30)),
        valor_por_aluno_regular: Math.max(0, Number(escola.valor_por_aluno_regular ?? 15)),
        valor_adicional_aluno_pei: Math.max(0, Number(escola.valor_adicional_aluno_pei ?? 35)),
        valor_pacote_mensal: Math.max(0, Number(escola.valor_pacote_mensal ?? 0)),
        status_assinatura: escola.status_assinatura || "ativa",
      };

      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escolas_instituicoes")
        .update(payload)
        .eq("id", escola.id);

      if (error) {
        alert("Erro ao salvar dados e módulos da escola: " + error.message);
        return;
      }

      atualizarCampoLocal(escola.id, payload);
      notify(`Cadastro jurídico, pacote de licenças e módulos de "${payload.nome}" salvos!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function subirDocumentoLegal(
    escolaId: string,
    campo: "alvara_funcionamento_url" | "portaria_autorizacao_url" | "regimento_escolar_url",
    file: File | null
  ) {
    if (!file) return;
    setEnviandoDoc(campo);
    try {
      const { secureUrl, error: upErr } = await uploadVerticeDocumento("institucional", escolaId, file);
      if (upErr || !secureUrl) {
        alert("Erro ao enviar documento: " + (upErr || "tente novamente."));
        return;
      }
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escolas_instituicoes")
        .update({ [campo]: secureUrl })
        .eq("id", escolaId);
      if (error) {
        alert("Erro ao vincular documento: " + error.message);
        return;
      }
      atualizarCampoLocal(escolaId, { [campo]: secureUrl });
      notify("Documento legal arquivado com sucesso!");
      router.refresh();
    } finally {
      setEnviandoDoc(null);
    }
  }

  async function criarNovaEscola(e: React.FormEvent) {
    e.preventDefault();
    if (!novaEscolaForm.nome.trim()) return;
    setSalvando(true);
    try {
      const ehPublica = novaEscolaForm.tipo_gestao === "publica";
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escolas_instituicoes")
        .insert({
          nome: novaEscolaForm.nome.trim(),
          razao_social: novaEscolaForm.razao_social.trim() || novaEscolaForm.nome.trim(),
          cnpj: novaEscolaForm.cnpj.trim() || null,
          codigo_inep: novaEscolaForm.codigo_inep.trim() || null,
          cidade: novaEscolaForm.cidade.trim() || null,
          uf: novaEscolaForm.uf.trim().toUpperCase().slice(0, 2) || "SP",
          mantenedor_nome: novaEscolaForm.mantenedor_nome.trim() || null,
          diretor_nome: novaEscolaForm.diretor_nome.trim() || null,
          email_contato: novaEscolaForm.email_contato.trim() || null,
          telefone: novaEscolaForm.telefone.trim() || null,
          ato_autorizacao_numero: novaEscolaForm.ato_autorizacao_numero.trim() || null,
          rede: ehPublica ? "publica" : "privada",
          tipo_gestao: ehPublica ? "publica" : "privada",
          regime_letivo: novaEscolaForm.regime_letivo,
          modelo_cobranca: novaEscolaForm.modelo_cobranca,
          modulo_particular_ativo: !ehPublica,
          modulo_publica_ativo: ehPublica,
          modulo_pei_ativo: novaEscolaForm.modulo_pei_ativo,
          modulo_infantil_ativo: novaEscolaForm.modulo_infantil_ativo,
          modulo_fund1_ativo: true,
          modulo_fund2_ativo: true,
          modulo_medio_ativo: true,
          modulo_tecnico_ativo: false,
          limite_licencas_regulares: Math.max(0, Number(novaEscolaForm.limite_licencas_regulares || 100)),
          limite_licencas_pei: Math.max(0, Number(novaEscolaForm.limite_licencas_pei || 30)),
          valor_por_aluno_regular: Number(novaEscolaForm.valor_por_aluno_regular || 15),
          valor_adicional_aluno_pei: Number(novaEscolaForm.valor_adicional_aluno_pei || 35),
          valor_pacote_mensal: Number(novaEscolaForm.valor_pacote_mensal || 0),
          status_assinatura: "ativa",
          criado_por: userId || null,
        })
        .select("*")
        .single();

      if (error || !data) {
        alert("Erro ao cadastrar nova escola: " + (error?.message || "tente novamente."));
        return;
      }

      setEscolas((prev) => [...prev, data]);
      setEscolaSelId(data.id);
      setModalNovaEscola(false);
      notify(`Escola "${data.nome}" cadastrada com ${data.limite_licencas_regulares} licenças!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  async function gerarFaturaMensalEscola(escola: any) {
    const c = calcularConsumoEscola(escola);
    if (c.totalPrevisto <= 0) {
      alert("Não há valor a faturar para esta escola nesta competência.");
      return;
    }
    setSalvando(true);
    try {
      const [ano, mes] = competenciaAtual.split("-");
      const compBr = `${mes}/${ano}`;
      const vencimento = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      const desc =
        c.cfg.modeloCobranca === "pacote_fechado"
          ? `Pacote Vértice (${escola.nome}) — até ${c.cfg.limiteLicencasRegulares} alunos (${formatarReais(
              c.subtotalRegular
            )})${c.qtdPei > 0 ? ` + ${c.qtdPei} PEI (${formatarReais(c.subtotalPei)})` : ""}`
          : `Licença Vértice (${escola.nome}) — ${c.qtdRegular} aluno(s) base (${formatarReais(
              c.subtotalRegular
            )})${c.qtdPei > 0 ? ` + ${c.qtdPei} módulo(s) PEI (${formatarReais(c.subtotalPei)})` : ""}`;

      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("faturas_saas").insert({
        usuario_id: userId,
        competencia: compBr,
        descricao: desc,
        valor_bruto: c.totalPrevisto,
        desconto: 0,
        valor_liquido: c.totalPrevisto,
        status: "pendente",
        vencimento,
      });

      if (error) {
        alert("Erro ao gerar fatura SaaS: " + error.message);
        return;
      }

      notify(`Fatura ${compBr} gerada (${formatarReais(c.totalPrevisto)}) para ${escola.nome}!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  const consumoAtual = escolaAtual ? calcularConsumoEscola(escolaAtual) : null;
  const pctLicReg =
    consumoAtual && consumoAtual.cfg.limiteLicencasRegulares > 0
      ? Math.min(
          100,
          Math.round((consumoAtual.qtdRegular / consumoAtual.cfg.limiteLicencasRegulares) * 100)
        )
      : 0;

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho Master SaaS */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-extrabold text-[#1F3F7A] hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao Admin
          </Link>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
              Administração Vértice (Master SaaS)
            </p>
            <h1 className="text-lg font-extrabold text-[#1F3F7A]">
              Escolas Contratantes, Documentação Legal, Módulos &amp; Pacotes ({escolas.length})
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/escola/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100"
          >
            <Building2 className="h-3.5 w-3.5" /> Ir ao Painel Escola
          </Link>
          <button
            type="button"
            onClick={() => setModalNovaEscola(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5 text-[#E9A80B]" /> Nova Escola
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Lista Lateral de Escolas */}
        <aside className="space-y-2.5 lg:col-span-4">
          {escolas.map((esc) => {
            const c = calcularConsumoEscola(esc);
            const ativa = escolaAtual?.id === esc.id;
            return (
              <button
                key={esc.id}
                type="button"
                onClick={() => setEscolaSelId(esc.id)}
                className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition ${
                  ativa
                    ? "border-[#1F3F7A] bg-[#EAF2FB]/60 shadow-xs"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#1F3F7A]">{esc.nome}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {esc.cidade || "Cidade"} / {esc.uf || "SP"} •{" "}
                      {c.cfg.tipoGestao === "publica" ? "Escola Pública" : "Escola Particular"}
                    </p>
                    {esc.cnpj && (
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                        CNPJ: {esc.cnpj} {esc.codigo_inep ? `• INEP: ${esc.codigo_inep}` : ""}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      c.cfg.statusAssinatura === "ativa"
                        ? "bg-emerald-100 text-emerald-800"
                        : c.cfg.statusAssinatura === "trial"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {c.cfg.statusAssinatura}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-extrabold">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                    {c.qtdRegular} / {c.cfg.limiteLicencasRegulares || "∞"} licenças
                  </span>
                  {c.cfg.moduloPeiAtivo ? (
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-indigo-800">
                      PEI ON ({c.qtdPei}/{c.cfg.limiteLicencasPei || "∞"})
                    </span>
                  ) : (
                    <span className="rounded-md bg-slate-200 px-2 py-0.5 text-slate-500">
                      PEI OFF
                    </span>
                  )}
                  <span className="ml-auto font-extrabold text-emerald-800">
                    {formatarReais(c.totalPrevisto)}/mês
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Painel de Configuração da Escola Selecionada */}
        {escolaAtual && consumoAtual && (
          <section className="space-y-4 lg:col-span-8">
            {/* Abas internas: Módulos & Pacotes | Cadastro Jurídico & Documentação Legal */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 font-extrabold shadow-2xs">
                <button
                  type="button"
                  onClick={() => setAbaDetalhe("modulos")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 transition ${
                    abaDetalhe === "modulos"
                      ? "bg-[#1F3F7A] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  1. Módulos &amp; Pacote de Licenças
                </button>
                <button
                  type="button"
                  onClick={() => setAbaDetalhe("juridico")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 transition ${
                    abaDetalhe === "juridico"
                      ? "bg-[#1F3F7A] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Scale className="h-3.5 w-3.5" />
                  2. Cadastro Jurídico, Responsáveis &amp; Docs Legais
                </button>
              </div>

              <button
                type="button"
                disabled={salvando}
                onClick={() => salvarConfiguracaoEscola(escolaAtual)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-5 py-2.5 font-extrabold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 text-[#E9A80B]" />
                {salvando ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>

            {abaDetalhe === "modulos" && (
              <>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-5">
                  {/* 1. Pacote & Limite de Licenças */}
                  <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-[#1B3A36]">
                          1. Pacote &amp; Limite de Licenças da Assinatura
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Defina quantos estudantes a escola pode matricular (ex.: 100, 500, 1.000+). Use 0 para ilimitado.
                        </p>
                      </div>
                      <select
                        value={escolaAtual.modelo_cobranca || "por_aluno"}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { modelo_cobranca: e.target.value })
                        }
                        className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-extrabold text-[#1B3A36]"
                      >
                        <option value="por_aluno">Cobrança por Aluno Ativo</option>
                        <option value="pacote_fechado">Pacote Fechado (Valor Fixo Mensal)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block font-bold text-slate-700">
                          Limite Licenças Base *
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100000"
                          value={escolaAtual.limite_licencas_regulares ?? 100}
                          onChange={(e) =>
                            atualizarCampoLocal(escolaAtual.id, {
                              limite_licencas_regulares: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-[#1B3A36]"
                        />
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          Uso atual: <strong>{consumoAtual.qtdRegular}</strong> ({pctLicReg}%)
                        </p>
                      </div>

                      <div>
                        <label className="mb-1 block font-bold text-slate-700">
                          Limite Licenças PEI
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100000"
                          disabled={escolaAtual.modulo_pei_ativo === false}
                          value={escolaAtual.limite_licencas_pei ?? 30}
                          onChange={(e) =>
                            atualizarCampoLocal(escolaAtual.id, {
                              limite_licencas_pei: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-[#1F3F7A] disabled:opacity-50"
                        />
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          PEI ativos: <strong>{consumoAtual.qtdPei}</strong>
                        </p>
                      </div>

                      {escolaAtual.modelo_cobranca === "pacote_fechado" ? (
                        <div>
                          <label className="mb-1 block font-bold text-slate-700">
                            Valor Fixo do Pacote (R$/mês)
                          </label>
                          <input
                            type="number"
                            step="10"
                            min="0"
                            value={escolaAtual.valor_pacote_mensal ?? 0}
                            onChange={(e) =>
                              atualizarCampoLocal(escolaAtual.id, {
                                valor_pacote_mensal: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-emerald-800"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="mb-1 block font-bold text-slate-700">
                            R$ / Aluno Regular
                          </label>
                          <input
                            type="number"
                            step="0.50"
                            min="0"
                            value={escolaAtual.valor_por_aluno_regular ?? 15}
                            onChange={(e) =>
                              atualizarCampoLocal(escolaAtual.id, {
                                valor_por_aluno_regular: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-emerald-800"
                          />
                        </div>
                      )}

                      <div>
                        <label className="mb-1 block font-bold text-slate-700">
                          R$ Adicional / Aluno PEI
                        </label>
                        <input
                          type="number"
                          step="0.50"
                          min="0"
                          disabled={escolaAtual.modulo_pei_ativo === false}
                          value={escolaAtual.valor_adicional_aluno_pei ?? 35}
                          onChange={(e) =>
                            atualizarCampoLocal(escolaAtual.id, {
                              valor_adicional_aluno_pei: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-[#1F3F7A] disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {/* Barra de consumo do pacote */}
                    {consumoAtual.cfg.limiteLicencasRegulares > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[10.5px] font-bold text-slate-600">
                          <span>
                            Ocupação do Pacote: {consumoAtual.qtdRegular} de{" "}
                            {consumoAtual.cfg.limiteLicencasRegulares} licenças de estudantes
                          </span>
                          <span>{pctLicReg}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${
                              pctLicReg >= 90 ? "bg-rose-500" : "bg-[#2D6A4F]"
                            }`}
                            style={{ width: `${pctLicReg}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. Chave Principal: Escola Particular vs Escola Pública */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold text-[#1F3F7A]">
                        2. Módulo de Gestão &amp; Status da Assinatura
                      </p>
                      <select
                        value={escolaAtual.status_assinatura || "ativa"}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { status_assinatura: e.target.value })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                      >
                        <option value="ativa">Status: Ativa</option>
                        <option value="trial">Status: Trial / Piloto</option>
                        <option value="suspensa">Status: Suspensa</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() =>
                          atualizarCampoLocal(escolaAtual.id, {
                            tipo_gestao: "privada",
                            rede: "privada",
                            modulo_particular_ativo: true,
                            modulo_publica_ativo: false,
                          })
                        }
                        className={`cursor-pointer rounded-xl border-2 p-3 text-left transition ${
                          consumoAtual.cfg.tipoGestao === "privada"
                            ? "border-[#1B3A36] bg-emerald-50/70"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <p className="font-extrabold text-[#1B3A36]">Módulo Escola Particular</p>
                        <p className="mt-0.5 text-[10.5px] text-slate-600">
                          Libera Mensalidades e Alunos (Boleto/Pix + Informe IR), Contrato Digital de Matrícula e Rematrícula.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          atualizarCampoLocal(escolaAtual.id, {
                            tipo_gestao: "publica",
                            rede: "publica",
                            modulo_particular_ativo: false,
                            modulo_publica_ativo: true,
                          })
                        }
                        className={`cursor-pointer rounded-xl border-2 p-3 text-left transition ${
                          consumoAtual.cfg.tipoGestao === "publica"
                            ? "border-[#1F3F7A] bg-[#EAF2FB]/80"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <p className="font-extrabold text-[#1F3F7A]">Módulo Escola Pública</p>
                        <p className="mt-0.5 text-[10.5px] text-slate-600">
                          Oculta cobrança/mensalidades; destaca Merenda, Transporte Escolar e Atestados para Benefícios Sociais.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* 3. Níveis de Ensino & Regime Letivo */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold text-[#1F3F7A]">
                        3. Níveis de Ensino &amp; Regime Letivo
                      </p>
                      <select
                        value={escolaAtual.regime_letivo || "bimestral"}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { regime_letivo: e.target.value })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-[#1F3F7A]"
                      >
                        <option value="bimestral">Regime Bimestral (4 bimestres)</option>
                        <option value="trimestral">Regime Trimestral (3 trimestres)</option>
                        <option value="semestral">Regime Semestral (2 semestres)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {[
                        { key: "modulo_infantil_ativo", label: "Ed. Infantil", sub: "Diário + Parecer" },
                        { key: "modulo_fund1_ativo", label: "Fund. I", sub: "1º ao 5º Ano" },
                        { key: "modulo_fund2_ativo", label: "Fund. II", sub: "6º ao 9º Ano" },
                        { key: "modulo_medio_ativo", label: "Ensino Médio", sub: "1ª a 3ª Série" },
                        { key: "modulo_tecnico_ativo", label: "Técnico", sub: "Menções/Estágio" },
                      ].map((nv) => (
                        <label
                          key={nv.key}
                          className={`flex cursor-pointer flex-col justify-between rounded-xl border p-2.5 transition ${
                            escolaAtual[nv.key]
                              ? "border-emerald-300 bg-white"
                              : "border-slate-200 bg-slate-100/70 opacity-75"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-extrabold text-[#1B3A36]">{nv.label}</span>
                            <input
                              type="checkbox"
                              checked={Boolean(escolaAtual[nv.key])}
                              onChange={(e) =>
                                atualizarCampoLocal(escolaAtual.id, { [nv.key]: e.target.checked })
                              }
                              className="h-4 w-4 accent-[#1B3A36]"
                            />
                          </div>
                          <span className="mt-1 text-[10px] text-slate-500">{nv.sub}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 4. Add-on Módulo Inclusão & PEI */}
                  <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/50 p-4">
                    <label className="flex cursor-pointer items-start justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
                          <Sparkles className="h-4 w-4 text-indigo-700" />
                          4. Módulo Inclusão &amp; PEI (Add-on por Estudante Ativado)
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          Habilita a caixinha &ldquo;Precisa de PEI&rdquo; dentro da pasta dos alunos e vincula cada ativação à fatura auditada.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={escolaAtual.modulo_pei_ativo !== false}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { modulo_pei_ativo: e.target.checked })
                        }
                        className="mt-1 h-5 w-5 accent-[#1F3F7A]"
                      />
                    </label>
                  </div>
                </div>

                {/* Resumo Auditado de Licenças + Gerar Fatura */}
                <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                        <Receipt className="h-4 w-4 text-[#2D6A4F]" />
                        Auditoria de Licenças &amp; Faturamento ({competenciaAtual})
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Contabilização anti-burla: qualquer aluno ou módulo PEI ativado nesta competência entra na apuração mensal.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => gerarFaturaMensalEscola(escolaAtual)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      Gerar Fatura do Mês ({formatarReais(consumoAtual.totalPrevisto)})
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500">
                        <Users className="h-3.5 w-3.5 text-emerald-700" /> Licenças Base
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-[#1B3A36]">
                        {consumoAtual.qtdRegular} / {consumoAtual.cfg.limiteLicencasRegulares || "∞"}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {consumoAtual.cfg.modeloCobranca === "pacote_fechado"
                          ? `Pacote fixo: `
                          : `× ${formatarReais(consumoAtual.cfg.valorPorAlunoRegular)} = `}
                        <strong>{formatarReais(consumoAtual.subtotalRegular)}</strong>
                      </p>
                    </div>

                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                      <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-indigo-700">
                        <ShieldCheck className="h-3.5 w-3.5" /> Add-on Módulo PEI
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-[#1F3F7A]">
                        {consumoAtual.qtdPei} / {consumoAtual.cfg.limiteLicencasPei || "∞"}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        × {formatarReais(consumoAtual.cfg.valorAdicionalAlunoPei)} ={" "}
                        <strong>{formatarReais(consumoAtual.subtotalPei)}</strong>
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5">
                      <p className="text-[10px] font-extrabold uppercase text-emerald-800">
                        Total Previsto no Mês
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-emerald-900">
                        {formatarReais(consumoAtual.totalPrevisto)}
                      </p>
                      <p className="text-[10.5px] text-emerald-800">
                        Aparece em &ldquo;Seu Plano Vértice&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ================================================================= */}
            {/* ABA 2: CADASTRO JURÍDICO, RESPONSÁVEIS & DOCUMENTAÇÃO LEGAL       */}
            {/* ================================================================= */}
            {abaDetalhe === "juridico" && (
              <div className="space-y-4">
                {/* Identificação Jurídica e MEC/INEP */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3.5">
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A] border-b border-slate-100 pb-2.5">
                    <Building2 className="h-4 w-4 text-[#5A94D4]" />
                    Identificação Jurídica, Registro INEP/MEC &amp; Endereço
                  </h3>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Nome Fantasia *</label>
                      <input
                        value={escolaAtual.nome || ""}
                        onChange={(e) => atualizarCampoLocal(escolaAtual.id, { nome: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Razão Social / Mantenedora</label>
                      <input
                        value={escolaAtual.razao_social || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { razao_social: e.target.value })
                        }
                        placeholder="Ex.: Instituto Educacional Horizonte Ltda"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">CNPJ *</label>
                      <input
                        value={escolaAtual.cnpj || ""}
                        onChange={(e) => atualizarCampoLocal(escolaAtual.id, { cnpj: e.target.value })}
                        placeholder="00.000.000/0001-00"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Código INEP / MEC</label>
                      <input
                        value={escolaAtual.codigo_inep || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { codigo_inep: e.target.value })
                        }
                        placeholder="8 dígitos (ex.: 35123456)"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Inscrição Municipal</label>
                      <input
                        value={escolaAtual.inscricao_municipal || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { inscricao_municipal: e.target.value })
                        }
                        placeholder="Número da Inscrição"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">CEP</label>
                      <input
                        value={escolaAtual.cep || ""}
                        onChange={(e) => atualizarCampoLocal(escolaAtual.id, { cep: e.target.value })}
                        placeholder="13200-000"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="mb-1 block font-bold text-slate-700">Logradouro / Endereço</label>
                      <input
                        value={escolaAtual.endereco || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { endereco: e.target.value })
                        }
                        placeholder="Rua / Avenida"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Número</label>
                      <input
                        value={escolaAtual.numero || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { numero: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Bairro</label>
                      <input
                        value={escolaAtual.bairro || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { bairro: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Cidade</label>
                      <input
                        value={escolaAtual.cidade || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { cidade: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">UF (usada no RA)</label>
                      <input
                        maxLength={2}
                        value={escolaAtual.uf || "SP"}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { uf: e.target.value.toUpperCase() })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold uppercase"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Telefone Institucional</label>
                      <input
                        value={escolaAtual.telefone || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { telefone: e.target.value })
                        }
                        placeholder="(11) 4521-0000"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">E-mail Secretaria</label>
                      <input
                        type="email"
                        value={escolaAtual.email_contato || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { email_contato: e.target.value })
                        }
                        placeholder="secretaria@escola.com.br"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>
                </div>

                {/* Responsáveis Legais & Gestão */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3.5">
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A] border-b border-slate-100 pb-2.5">
                    <Users className="h-4 w-4 text-[#5A94D4]" />
                    Responsável Legal / Mantenedor &amp; Equipe Gestora
                  </h3>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div className="md:col-span-2">
                      <label className="mb-1 block font-bold text-slate-700">
                        Nome do Representante Legal / Mantenedor
                      </label>
                      <input
                        value={escolaAtual.mantenedor_nome || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { mantenedor_nome: e.target.value })
                        }
                        placeholder="Nome completo do responsável contratual"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">CPF do Mantenedor</label>
                      <input
                        value={escolaAtual.mantenedor_cpf || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { mantenedor_cpf: e.target.value })
                        }
                        placeholder="000.000.000-00"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Tel. Mantenedor</label>
                      <input
                        value={escolaAtual.mantenedor_telefone || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, {
                            mantenedor_telefone: e.target.value,
                          })
                        }
                        placeholder="(11) 99999-9999"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">E-mail Mantenedor</label>
                      <input
                        type="email"
                        value={escolaAtual.mantenedor_email || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { mantenedor_email: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Diretor(a) Escolar</label>
                      <input
                        value={escolaAtual.diretor_nome || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { diretor_nome: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Coordenador(a) Pedagógico(a)</label>
                      <input
                        value={escolaAtual.coordenador_nome || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, { coordenador_nome: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>
                </div>

                {/* Autorização de Funcionamento & Documentação Legal (Uploads PDF) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3.5">
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1F3F7A] border-b border-slate-100 pb-2.5">
                    <FileText className="h-4 w-4 text-[#5A94D4]" />
                    Autorização de Funcionamento &amp; Documentação Legal da Escola
                  </h3>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">
                        Nº Portaria / Ato de Autorização
                      </label>
                      <input
                        value={escolaAtual.ato_autorizacao_numero || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, {
                            ato_autorizacao_numero: e.target.value,
                          })
                        }
                        placeholder="Ex.: Portaria DE-Jundiaí nº 45/2021"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Órgão Expedidor</label>
                      <input
                        value={escolaAtual.ato_autorizacao_orgao || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, {
                            ato_autorizacao_orgao: e.target.value,
                          })
                        }
                        placeholder="Ex.: Secretaria Estadual de Educação / SME"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Data da Publicação (D.O.)</label>
                      <input
                        type="date"
                        value={escolaAtual.ato_autorizacao_data || ""}
                        onChange={(e) =>
                          atualizarCampoLocal(escolaAtual.id, {
                            ato_autorizacao_data: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  {/* Uploads de PDFs Legais */}
                  <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-3">
                    {[
                      {
                        campo: "portaria_autorizacao_url" as const,
                        label: "Portaria de Autorização (PDF)",
                      },
                      {
                        campo: "alvara_funcionamento_url" as const,
                        label: "Alvará de Funcionamento / AVCB",
                      },
                      {
                        campo: "regimento_escolar_url" as const,
                        label: "Regimento Escolar / PPP (PDF)",
                      },
                    ].map((doc) => {
                      const url = escolaAtual[doc.campo];
                      const carregando = enviandoDoc === doc.campo;
                      return (
                        <div
                          key={doc.campo}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                        >
                          <p className="font-extrabold text-[#1B3A36]">{doc.label}</p>
                          <div className="flex items-center gap-1.5">
                            <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 bg-white px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1B3A36] hover:bg-emerald-50">
                              <Upload className="h-3.5 w-3.5 text-[#2D6A4F]" />
                              {carregando ? "Enviando..." : url ? "Substituir PDF" : "Subir PDF"}
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                disabled={Boolean(enviandoDoc)}
                                onChange={(e) =>
                                  subirDocumentoLegal(
                                    escolaAtual.id,
                                    doc.campo,
                                    e.target.files?.[0] || null
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            {url && (
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FB] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#1F3F7A]"
                              >
                                <ExternalLink className="h-3 w-3" /> Ver
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Modal Nova Escola Contratante */}
      {modalNovaEscola && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                Cadastrar Nova Escola Contratante
              </h3>
              <button
                type="button"
                onClick={() => setModalNovaEscola(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={criarNovaEscola} className="space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Nome Fantasia *</label>
                  <input
                    required
                    value={novaEscolaForm.nome}
                    onChange={(e) => setNovaEscolaForm({ ...novaEscolaForm, nome: e.target.value })}
                    placeholder="Ex.: Colégio Novo Futuro / EMEF Paulo Freire"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Razão Social</label>
                  <input
                    value={novaEscolaForm.razao_social}
                    onChange={(e) =>
                      setNovaEscolaForm({ ...novaEscolaForm, razao_social: e.target.value })
                    }
                    placeholder="Razão Social / Mantenedora"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <input
                  value={novaEscolaForm.cnpj}
                  onChange={(e) => setNovaEscolaForm({ ...novaEscolaForm, cnpj: e.target.value })}
                  placeholder="CNPJ *"
                  className="rounded-xl border border-slate-200 px-3 py-2 font-mono"
                />
                <input
                  value={novaEscolaForm.codigo_inep}
                  onChange={(e) =>
                    setNovaEscolaForm({ ...novaEscolaForm, codigo_inep: e.target.value })
                  }
                  placeholder="Cód. INEP"
                  className="rounded-xl border border-slate-200 px-3 py-2 font-mono"
                />
                <input
                  value={novaEscolaForm.cidade}
                  onChange={(e) => setNovaEscolaForm({ ...novaEscolaForm, cidade: e.target.value })}
                  placeholder="Cidade"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  maxLength={2}
                  value={novaEscolaForm.uf}
                  onChange={(e) =>
                    setNovaEscolaForm({ ...novaEscolaForm, uf: e.target.value.toUpperCase() })
                  }
                  placeholder="UF"
                  className="rounded-xl border border-slate-200 px-3 py-2 font-bold uppercase"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  value={novaEscolaForm.mantenedor_nome}
                  onChange={(e) =>
                    setNovaEscolaForm({ ...novaEscolaForm, mantenedor_nome: e.target.value })
                  }
                  placeholder="Responsável Legal / Mantenedor"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  value={novaEscolaForm.diretor_nome}
                  onChange={(e) =>
                    setNovaEscolaForm({ ...novaEscolaForm, diretor_nome: e.target.value })
                  }
                  placeholder="Diretor(a) Escolar"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  value={novaEscolaForm.ato_autorizacao_numero}
                  onChange={(e) =>
                    setNovaEscolaForm({ ...novaEscolaForm, ato_autorizacao_numero: e.target.value })
                  }
                  placeholder="Portaria / Autorização"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Módulo de Gestão</label>
                  <select
                    value={novaEscolaForm.tipo_gestao}
                    onChange={(e) =>
                      setNovaEscolaForm({
                        ...novaEscolaForm,
                        tipo_gestao: e.target.value as "privada" | "publica",
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                  >
                    <option value="privada">Escola Particular</option>
                    <option value="publica">Escola Pública</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Pacote Licenças Base</label>
                  <input
                    type="number"
                    min="0"
                    value={novaEscolaForm.limite_licencas_regulares}
                    onChange={(e) =>
                      setNovaEscolaForm({
                        ...novaEscolaForm,
                        limite_licencas_regulares: e.target.value,
                      })
                    }
                    placeholder="Ex.: 1000"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Pacote Licenças PEI</label>
                  <input
                    type="number"
                    min="0"
                    value={novaEscolaForm.limite_licencas_pei}
                    onChange={(e) =>
                      setNovaEscolaForm({ ...novaEscolaForm, limite_licencas_pei: e.target.value })
                    }
                    placeholder="Ex.: 150"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <span className="font-bold text-slate-700">Educação Infantil</span>
                  <input
                    type="checkbox"
                    checked={novaEscolaForm.modulo_infantil_ativo}
                    onChange={(e) =>
                      setNovaEscolaForm({
                        ...novaEscolaForm,
                        modulo_infantil_ativo: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#1B3A36]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2">
                  <span className="font-bold text-[#1F3F7A]">Módulo PEI (Add-on)</span>
                  <input
                    type="checkbox"
                    checked={novaEscolaForm.modulo_pei_ativo}
                    onChange={(e) =>
                      setNovaEscolaForm({
                        ...novaEscolaForm,
                        modulo_pei_ativo: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#1F3F7A]"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovaEscola(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white"
                >
                  {salvando ? "Criando..." : "Criar Escola"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
