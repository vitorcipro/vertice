"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Receipt,
  Building2,
  FileSpreadsheet,
  Sliders,
  ShieldCheck,
  LogOut,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Plus,
  Download,
  Printer,
  Copy,
  Check,
  Search,
  MessageCircle,
  Lock,
  Cpu,
  X,
  RefreshCw,
  KeyRound,
  Calendar,
  Tag,
  FileUp,
  ExternalLink,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { uploadVerticeDocumento } from "@/lib/vertice-storage";
import { VerticeLogo } from "@/components/vertice-logo";
import { AdminLeisEticaTab } from "@/components/admin/admin-leis-etica-tab";
import { AdminClienteDetalhe } from "@/components/admin/admin-cliente-detalhe";
import { AdminFamiliasTab } from "@/components/admin/admin-familias-tab";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminDashboardProps {
  adminAtual: {
    id: string;
    email: string;
    nome_completo: string;
    cargo: string;
    nivel: "super_admin" | "colaborador";
  };
  metricasUso: any;
  clientesIniciais: any[];
  faturasIniciais: any[];
  planosIniciais: any[];
  parametrosIniciais: any;
  fornecedoresIniciais: any[];
  despesasIniciais: any[];
  telemetriaIaIniciais: any[];
  adminsIniciais: any[];
  auditLogsIniciais: any[];
  docsLegaisIniciais?: any[];
  cuponsIniciais?: any[];
  familiasIniciais?: any[];
  cuponsUsoIniciais?: any[];
}

type AbaAdmin =
  | "visao"
  | "assinaturas"
  | "faturas"
  | "custos"
  | "dre"
  | "planos"
  | "leis"
  | "auditoria";

function fmtBRL(val: number): string {
  return Number(val || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function fmtDataBr(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso.includes("T") ? iso : iso + "T12:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR");
}

function gerarSenhaForteAleatoria(tamanho = 14): string {
  const maiusc = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const minusc = "abcdefghijkmnopqrstuvwxyz";
  const nums = "23456789";
  const espec = "!@#$%&*?";
  const tudo = maiusc + minusc + nums + espec;
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  const chars = [
    pick(maiusc),
    pick(maiusc),
    pick(minusc),
    pick(minusc),
    pick(nums),
    pick(nums),
    pick(espec),
    pick(espec),
  ];
  while (chars.length < tamanho) chars.push(pick(tudo));
  return chars.sort(() => Math.random() - 0.5).join("");
}

function somarMesesData(dateIso: string, offsetMeses: number): { vencimento: string; competencia: string } {
  const parts = dateIso.split("-").map((n) => parseInt(n, 10));
  const baseDate = new Date(parts[0], (parts[1] || 1) - 1 + offsetMeses, parts[2] || 10);
  const y = baseDate.getFullYear();
  const m = String(baseDate.getMonth() + 1).padStart(2, "0");
  const d = String(baseDate.getDate()).padStart(2, "0");
  return { vencimento: `${y}-${m}-${d}`, competencia: `${y}-${m}` };
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  equipe_gratuita: { label: "Equipe Gratuita", cls: "bg-[#A99BE8]/30 text-[#1F3F7A]" },
  trial: { label: "Trial 7d", cls: "bg-indigo-100 text-indigo-800" },
  ativa: { label: "Ativa", cls: "bg-emerald-100 text-emerald-800" },
  cortesia: { label: "Cortesia", cls: "bg-amber-100 text-amber-900" },
  pendente: { label: "Pendente", cls: "bg-amber-100 text-amber-900" },
  atrasada: { label: "Atrasada", cls: "bg-rose-100 text-rose-800" },
  suspensa: { label: "Suspensa", cls: "bg-rose-100 text-rose-800" },
  cancelada: { label: "Cancelada", cls: "bg-slate-200 text-slate-700" },
};

const CATEGORIAS_DESPESA: Record<string, string> = {
  infraestrutura: "Infraestrutura / Hospedagem / Banco",
  ia_api: "Inteligência Artificial (APIs)",
  marketing: "Marketing & Divulgação",
  contabilidade_juridico: "Contabilidade, Jurídico & INPI",
  suporte_dev: "Desenvolvimento & Suporte",
  impostos: "Impostos & Guias (DAS / IBS / CBS)",
  outros: "Outros Custos Operacionais",
};

export function AdminDashboardClient({
  adminAtual,
  metricasUso,
  clientesIniciais,
  faturasIniciais,
  planosIniciais,
  parametrosIniciais,
  fornecedoresIniciais,
  despesasIniciais,
  telemetriaIaIniciais,
  adminsIniciais,
  auditLogsIniciais,
  docsLegaisIniciais = [],
  cuponsIniciais = [],
  familiasIniciais = [],
  cuponsUsoIniciais = [],
}: AdminDashboardProps) {
  const router = useRouter();
  const reciboFileRef = useRef<HTMLInputElement>(null);
  const isSuper = adminAtual.nivel === "super_admin";
  const hojeIso = new Date().toISOString().slice(0, 10);

  const [aba, setAba] = useState<AbaAdmin>("visao");
  const [competencia, setCompetencia] = useState<string>(new Date().toISOString().slice(0, 7));
  const [regimeDre, setRegimeDre] = useState<"competencia" | "caixa">("competencia");
  const [toast, setToast] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mostrarArquivadosPlanos, setMostrarArquivadosPlanos] = useState(false);
  const [modalNovoPlano, setModalNovoPlano] = useState(false);
  const [novoPlanoForm, setNovoPlanoForm] = useState({
    nome: "",
    valor_mensal_base: "97",
    licencas_inclusas: "5",
    valor_licenca_extra: "14.90",
    dias_trial: "7",
    visivel_venda: true,
  });

  // Estados reativos
  const [clientes, setClientes] = useState<any[]>(clientesIniciais);
  const [clienteSelecionadoId, setClienteSelecionadoId] = useState<string | null>(null);
  const [faturas, setFaturas] = useState<any[]>(faturasIniciais);
  const [planos, setPlanos] = useState<any[]>(planosIniciais);
  const [editandoPlanoId, setEditandoPlanoId] = useState<string | null>(null);
  const [planoBackup, setPlanoBackup] = useState<any | null>(null);
  const [subAbaAssinaturas, setSubAbaAssinaturas] = useState<"profissionais" | "familias">("profissionais");
  const [cupons, setCupons] = useState<any[]>(cuponsIniciais);
  const [params, setParams] = useState<any>(
    parametrosIniciais || {
      empresa_nome: "Vértice Ltda",
      empresa_cnpj: "",
      regime_tributario: "simples_nacional",
      aliquota_simples_pct: 6,
      aliquota_cbs_pct: 0.9,
      aliquota_ibs_pct: 0.1,
      aliquota_iss_pct: 0,
      incluir_ibs_cbs_na_dre: false,
      taxa_gateway_cartao_pct: 3.99,
      taxa_gateway_pix_pct: 0.99,
      cotacao_usd_brl: 5.8,
      custo_ia_1m_input_usd: 0.3,
      custo_ia_1m_output_usd: 2.5,
      dias_carencia_inadimplencia: 7,
    }
  );
  const [fornecedores, setFornecedores] = useState<any[]>(fornecedoresIniciais);
  const [despesas, setDespesas] = useState<any[]>(despesasIniciais);
  const [admins, setAdmins] = useState<any[]>(adminsIniciais);
  const [auditLogs, setAuditLogs] = useState<any[]>(auditLogsIniciais);

  // Filtros
  const [buscaCliente, setBuscaCliente] = useState("");
  const [filtroStatusCliente, setFiltroStatusCliente] = useState("todos");
  const [filtroStatusFatura, setFiltroStatusFatura] = useState("todos");
  const [periodoFaturas, setPeriodoFaturas] = useState<"mes" | "todas">("todas");
  const [periodoDespesas, setPeriodoDespesas] = useState<"mes" | "todas">("mes");
  const [buscaAudit, setBuscaAudit] = useState("");

  // Modais
  const [modalFatura, setModalFatura] = useState(false);
  const [faturaForm, setFaturaForm] = useState({
    usuario_id: clientesIniciais[0]?.usuario_id || "",
    competencia: new Date().toISOString().slice(0, 7),
    descricao: "Mensalidade Plano Coordenador Vértice",
    valor_bruto: "97.00",
    desconto: "0.00",
    forma_pagamento: "pix",
    status: "pendente",
    vencimento: hojeIso,
  });

  const [editNfFatura, setEditNfFatura] = useState<any | null>(null);
  const [nfForm, setNfForm] = useState({ nf_status: "emitida", nf_numero: "", nf_url: "" });

  const [modalFornecedor, setModalFornecedor] = useState(false);
  const [fornForm, setFornForm] = useState({
    razao_social: "",
    nome_fantasia: "",
    cnpj_cpf: "",
    categoria: "infraestrutura",
    contato_email: "",
  });

  const [modalDespesa, setModalDespesa] = useState(false);
  const [despForm, setDespForm] = useState({
    fornecedor_id: fornecedoresIniciais[0]?.id || "",
    categoria: "infraestrutura",
    tipo_custo: "fixo",
    descricao: "",
    valor_total: "",
    parcelas: 1,
    primeiro_vencimento: hojeIso,
    status: "pendente",
    nf_numero: "",
  });

  // Modal Baixa + Recibo de Despesa
  const [baixaDespesa, setBaixaDespesa] = useState<any | null>(null);
  const [baixaDataPago, setBaixaDataPago] = useState(hojeIso);
  const [baixaArquivoRecibo, setBaixaArquivoRecibo] = useState<File | null>(null);
  const [baixaNfNum, setBaixaNfNum] = useState("");

  // Modal Novo Cupom
  const [modalCupom, setModalCupom] = useState(false);
  const [cupomForm, setCupomForm] = useState({
    codigo: "",
    descricao: "",
    tipo_desconto: "percentual" as "percentual" | "fixo",
    valor_desconto: "15",
    duracao_meses: 3,
    valido_ate: "2027-06-30",
  });

  // Modal Novo Admin / Colaborador
  const [modalNovoAdmin, setModalNovoAdmin] = useState(false);
  const [novoAdminForm, setNovoAdminForm] = useState({
    nome: "",
    email: "",
    cargo: "Colaborador Financeiro / Comercial",
    nivel: "colaborador" as "super_admin" | "colaborador",
    senha_temp: gerarSenhaForteAleatoria(14),
  });
  const [credencialCriada, setCredencialCriada] = useState<{
    nome: string;
    email: string;
    senha: string;
    nivel: string;
  } | null>(null);
  const [copiouCred, setCopiouCred] = useState(false);

  // Modal Resetar Senha de Admin
  const [resetAdminTarget, setResetAdminTarget] = useState<any | null>(null);
  const [resetAdminSenha, setResetAdminSenha] = useState(gerarSenhaForteAleatoria(14));
  const [resetAdminOk, setResetAdminOk] = useState(false);
  const [copiouResetAdm, setCopiouResetAdm] = useState(false);

  // Tecla ESC fecha TODOS os modais do Painel Admin
  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalFatura(false);
        setEditNfFatura(null);
        setModalFornecedor(false);
        setModalDespesa(false);
        setBaixaDespesa(null);
        setModalCupom(false);
        setModalNovoAdmin(false);
        setResetAdminTarget(null);
      }
    }
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4200);
  }

  async function registrarLog(
    acao: string,
    entidade: string,
    entidadeId: string | null,
    resumo: string,
    dadosAnteriores: any = null,
    dadosNovos: any = null
  ) {
    try {
      const supabase = createVerticeBrowserClient();
      const { data } = await supabase
        .from("admin_audit_logs")
        .insert({
          admin_id: adminAtual.id,
          admin_email: adminAtual.email,
          admin_nome: adminAtual.nome_completo,
          acao,
          entidade,
          entidade_id: entidadeId,
          resumo,
          dados_anteriores: dadosAnteriores,
          dados_novos: dadosNovos,
        })
        .select("*")
        .single();
      if (data) {
        setAuditLogs((prev) => [data, ...prev]);
      }
    } catch {
      // ignora
    }
  }

  const clienteById = useMemo(
    () => new Map(clientes.map((c) => [c.usuario_id, c])),
    [clientes]
  );

  // ==========================================================================
  // CÁLCULOS EXECUTIVOS & DRE (COMPETÊNCIA OU CAIXA) + DESCONTOS/CUPONS
  // ==========================================================================
  const financeiroComp = useMemo(() => {
    const faturasMes = faturas.filter((f) => f.competencia === competencia && f.status !== "cancelada");
    const pagasMes = faturasMes.filter((f) => f.status === "paga");
    const pendentesMes = faturasMes.filter((f) => f.status === "pendente" || f.status === "atrasada");

    const faturasBaseDre =
      regimeDre === "caixa"
        ? pagasMes
        : faturasMes.filter((f) => ["paga", "pendente", "atrasada"].includes(f.status));

    const receitaBrutaPotencial = faturasBaseDre.reduce((acc, f) => acc + Number(f.valor_bruto || f.valor_liquido || 0), 0);
    const totalDescontos = faturasBaseDre.reduce((acc, f) => acc + Number(f.desconto || 0), 0);
    const receitaFaturada = faturasBaseDre.reduce((acc, f) => acc + Number(f.valor_liquido || 0), 0);
    const receitaRecebidaMes = pagasMes.reduce((acc, f) => acc + Number(f.valor_liquido || 0), 0);
    const totalPendente = pendentesMes.reduce((acc, f) => acc + Number(f.valor_liquido || 0), 0);

    const taxasGateway = faturasBaseDre.reduce((acc, f) => {
      if (Number(f.taxa_gateway || 0) > 0) return acc + Number(f.taxa_gateway);
      const pct =
        f.forma_pagamento === "cartao"
          ? Number(params.taxa_gateway_cartao_pct || 3.99)
          : f.forma_pagamento === "pix"
          ? Number(params.taxa_gateway_pix_pct || 0.99)
          : 0;
      return acc + (Number(f.valor_liquido || 0) * pct) / 100;
    }, 0);

    const impSimples =
      params.regime_tributario === "simples_nacional" || params.regime_tributario === "hibrido_reforma"
        ? (receitaFaturada * Number(params.aliquota_simples_pct || 0)) / 100
        : 0;
    const impCbs = params.incluir_ibs_cbs_na_dre
      ? (receitaFaturada * Number(params.aliquota_cbs_pct || 0)) / 100
      : 0;
    const impIbs = params.incluir_ibs_cbs_na_dre
      ? (receitaFaturada * Number(params.aliquota_ibs_pct || 0)) / 100
      : 0;
    const impIss =
      params.regime_tributario === "lucro_presumido"
        ? (receitaFaturada * Number(params.aliquota_iss_pct || 0)) / 100
        : 0;
    const totalImpostos = impSimples + impCbs + impIbs + impIss;

    const receitaLiquida = receitaFaturada - taxasGateway - totalImpostos;

    const iaMes = telemetriaIaIniciais.filter((t) => String(t.criado_em || "").startsWith(competencia));
    const tokensIn = iaMes.reduce((acc, t) => acc + Number(t.tokens_input || 0), 0);
    const tokensOut = iaMes.reduce((acc, t) => acc + Number(t.tokens_output || 0), 0);
    const custoIaUsd =
      (tokensIn / 1_000_000) * Number(params.custo_ia_1m_input_usd || 0.3) +
      (tokensOut / 1_000_000) * Number(params.custo_ia_1m_output_usd || 2.5);
    const custoIaBrl = custoIaUsd * Number(params.cotacao_usd_brl || 5.8);

    const despMesTodas = despesas.filter((d) => d.competencia === competencia && d.status !== "cancelado");
    const despMesDre =
      regimeDre === "caixa" ? despMesTodas.filter((d) => d.status === "pago") : despMesTodas;

    const custosVariaveisLancados = despMesDre
      .filter((d) => d.tipo_custo === "variavel")
      .reduce((acc, d) => acc + Number(d.valor || 0), 0);
    const despesasFixas = despMesDre
      .filter((d) => d.tipo_custo === "fixo")
      .reduce((acc, d) => acc + Number(d.valor || 0), 0);

    const custosVariaveisTotal = custosVariaveisLancados + custoIaBrl;
    const margemContribuicao = receitaLiquida - custosVariaveisTotal;
    const margemContribuicaoPct =
      receitaFaturada > 0 ? (margemContribuicao / receitaFaturada) * 100 : 85;
    const resultadoLiquido = margemContribuicao - despesasFixas;
    const margemLiquidaPct =
      receitaFaturada > 0 ? (resultadoLiquido / receitaFaturada) * 100 : 0;

    const mrrPrevisto = clientes
      .filter((c) => ["ativa", "pendente", "atrasada"].includes(c.status))
      .reduce((acc, c) => acc + Number(c.valor_mensal_efetivo || 0), 0);

    const planoBaseValor =
      Number(planos.find((p) => p.codigo === "coordenador_base")?.valor_mensal_base || 97);
    const pctDeducoesUnit =
      (Number(params.taxa_gateway_cartao_pct || 3.99) +
        Number(params.aliquota_simples_pct || 6) +
        (params.incluir_ibs_cbs_na_dre
          ? Number(params.aliquota_cbs_pct || 0) + Number(params.aliquota_ibs_pct || 0)
          : 0)) /
      100;
    const margemUnitaria = Math.max(1, planoBaseValor * (1 - pctDeducoesUnit));
    const fixosTotaisMes = despMesTodas
      .filter((d) => d.tipo_custo === "fixo")
      .reduce((acc, d) => acc + Number(d.valor || 0), 0);
    const pontoEquilibrioAssinantes =
      fixosTotaisMes > 0 ? Math.ceil(fixosTotaisMes / margemUnitaria) : 0;
    const pontoEquilibrioReceita = pontoEquilibrioAssinantes * planoBaseValor;

    return {
      mrrPrevisto,
      receitaBrutaPotencial,
      totalDescontos,
      receitaFaturada,
      receitaRecebidaMes,
      totalPendente,
      qtdPendentes: pendentesMes.length,
      taxasGateway,
      impSimples,
      impCbs,
      impIbs,
      impIss,
      totalImpostos,
      receitaLiquida,
      iaChamadas: iaMes.length,
      tokensIn,
      tokensOut,
      custoIaUsd,
      custoIaBrl,
      custosVariaveisLancados,
      custosVariaveisTotal,
      margemContribuicao,
      margemContribuicaoPct,
      despesasFixas,
      resultadoLiquido,
      margemLiquidaPct,
      pontoEquilibrioAssinantes,
      pontoEquilibrioReceita,
      faturasMes,
      despMes: despMesTodas,
    };
  }, [faturas, despesas, telemetriaIaIniciais, params, clientes, planos, competencia, regimeDre]);

  // Agenda Financeira Cronológica (A Receber + A Pagar) para Visão Geral
  const agendaCronologica = useMemo(() => {
    const itens: Array<{
      id: string;
      tipo: "receber" | "pagar";
      titulo: string;
      subtitulo: string;
      vencimento: string;
      valor: number;
      status: string;
    }> = [];

    for (const f of faturas) {
      if (["pendente", "atrasada", "programada"].includes(f.status)) {
        const cli = clienteById.get(f.usuario_id);
        itens.push({
          id: "rec-" + f.id,
          tipo: "receber",
          titulo: cli?.nome_completo || "Profissional Vértice",
          subtitulo: f.descricao,
          vencimento: f.vencimento,
          valor: Number(f.valor_liquido || 0),
          status: f.status,
        });
      }
    }

    for (const d of despesas) {
      if (d.status === "pendente" && d.vencimento) {
        itens.push({
          id: "pag-" + d.id,
          tipo: "pagar",
          titulo: d.fornecedor_nome || "Fornecedor",
          subtitulo:
            d.descricao +
            (Number(d.parcela_total || 1) > 1 ? ` (Parc. ${d.parcela_numero}/${d.parcela_total})` : ""),
          vencimento: d.vencimento,
          valor: Number(d.valor || 0),
          status: d.vencimento < hojeIso ? "vencido" : "a_vencer",
        });
      }
    }

    return itens.sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento))).slice(0, 12);
  }, [faturas, despesas, clienteById, hojeIso]);

  const resumoBase = useMemo(() => {
    const pagantes = clientes.filter((c) => c.status === "ativa").length;
    const trials = clientes.filter((c) => c.status === "trial").length;
    const cortesias = clientes.filter((c) => c.status === "cortesia").length;
    const totalLicencas = clientes.reduce((acc, c) => acc + Number(c.licencas_contratadas || 0), 0);
    const totalAlunosAtivos = clientes.reduce((acc, c) => acc + Number(c.alunos_ativos || 0), 0);
    return { pagantes, trials, cortesias, totalLicencas, totalAlunosAtivos };
  }, [clientes]);

  // ==========================================================================
  // AÇÕES DE NEGÓCIO
  // ==========================================================================
  async function recarregarClientes() {
    const supabase = createVerticeBrowserClient();
    const { data } = await supabase.rpc("vertice_admin_listar_clientes");
    if (Array.isArray(data)) setClientes(data);
  }

  async function criarFaturaManual(e: React.FormEvent) {
    e.preventDefault();
    if (!faturaForm.usuario_id) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const cli = clienteById.get(faturaForm.usuario_id);
      const bruto = Number(faturaForm.valor_bruto || 0);
      const desc = Number(faturaForm.desconto || 0);
      const liquido = Math.max(0, bruto - desc);

      const { data, error } = await supabase
        .from("faturas_saas")
        .insert({
          assinatura_id: cli?.assinatura_id || null,
          usuario_id: faturaForm.usuario_id,
          competencia: faturaForm.competencia,
          descricao: faturaForm.descricao.trim() || "Mensalidade Plano Coordenador Vértice",
          valor_bruto: bruto,
          desconto: desc,
          valor_liquido: liquido,
          forma_pagamento: faturaForm.forma_pagamento,
          status: faturaForm.status,
          vencimento: faturaForm.vencimento,
          nf_status: liquido > 0 ? "pendente" : "doacao_cortesia",
        })
        .select("*")
        .single();

      if (error) {
        alert("Erro ao criar fatura: " + error.message);
        return;
      }

      if (data) setFaturas((prev) => [data, ...prev]);
      await registrarLog(
        "criar_fatura",
        "faturas_saas",
        data?.id || null,
        `Criou fatura (${faturaForm.status}) de ${fmtBRL(liquido)} (${faturaForm.competencia}) para ${cli?.nome_completo || faturaForm.usuario_id}`
      );
      setModalFatura(false);
      notify("Fatura lançada com sucesso!");
    } finally {
      setSalvando(false);
    }
  }

  async function darBaixaFatura(f: any, forma: "pix" | "cartao" | "manual") {
    const supabase = createVerticeBrowserClient();
    const pct =
      forma === "cartao"
        ? Number(params.taxa_gateway_cartao_pct || 3.99)
        : forma === "pix"
        ? Number(params.taxa_gateway_pix_pct || 0.99)
        : 0;
    const taxa = Number(((Number(f.valor_liquido || 0) * pct) / 100).toFixed(2));
    const agora = new Date().toISOString();

    const { error } = await supabase
      .from("faturas_saas")
      .update({
        status: "paga",
        forma_pagamento: forma,
        taxa_gateway: taxa,
        pago_em: agora,
        atualizado_em: agora,
      })
      .eq("id", f.id);

    if (!error) {
      setFaturas((prev) =>
        prev.map((item) =>
          item.id === f.id
            ? { ...item, status: "paga", forma_pagamento: forma, taxa_gateway: taxa, pago_em: agora }
            : item
        )
      );
      await registrarLog(
        "baixar_fatura",
        "faturas_saas",
        f.id,
        `Confirmou pagamento (${forma.toUpperCase()}) da fatura ${fmtBRL(f.valor_liquido)} (${f.competencia})`
      );
      notify("Pagamento confirmado no caixa!");
    }
  }

  async function salvarNfFatura(e: React.FormEvent) {
    e.preventDefault();
    if (!editNfFatura) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("faturas_saas")
      .update({
        nf_status: nfForm.nf_status,
        nf_numero: nfForm.nf_numero.trim() || null,
        nf_url: nfForm.nf_url.trim() || null,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", editNfFatura.id);

    if (!error) {
      setFaturas((prev) =>
        prev.map((item) =>
          item.id === editNfFatura.id
            ? { ...item, nf_status: nfForm.nf_status, nf_numero: nfForm.nf_numero, nf_url: nfForm.nf_url }
            : item
        )
      );
      await registrarLog(
        "atualizar_nfse",
        "faturas_saas",
        editNfFatura.id,
        `Atualizou NFS-e da fatura para '${nfForm.nf_status}' (Nº ${nfForm.nf_numero || "—"})`
      );
      setEditNfFatura(null);
      notify("Controle de NFS-e atualizado!");
    }
  }

  async function criarFornecedor(e: React.FormEvent) {
    e.preventDefault();
    if (!fornForm.razao_social.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("fornecedores_saas")
        .insert({
          razao_social: fornForm.razao_social.trim(),
          nome_fantasia: fornForm.nome_fantasia.trim() || null,
          cnpj_cpf: fornForm.cnpj_cpf.trim() || null,
          categoria: fornForm.categoria,
          contato_email: fornForm.contato_email.trim() || null,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao cadastrar fornecedor: " + error.message);
        return;
      }
      if (data) {
        setFornecedores((prev) => [data, ...prev]);
        setDespForm((prev) => ({ ...prev, fornecedor_id: data.id }));
      }
      await registrarLog(
        "criar_fornecedor",
        "fornecedores_saas",
        data?.id || null,
        `Cadastrou fornecedor ${fornForm.razao_social} (CNPJ/CPF: ${fornForm.cnpj_cpf || "—"})`
      );
      setModalFornecedor(false);
      setFornForm({ razao_social: "", nome_fantasia: "", cnpj_cpf: "", categoria: "infraestrutura", contato_email: "" });
      notify("Fornecedor cadastrado e disponível para lançamento de custos!");
    } finally {
      setSalvando(false);
    }
  }

  async function criarDespesaParcelada(e: React.FormEvent) {
    e.preventDefault();
    if (!despForm.fornecedor_id) {
      alert("Selecione um fornecedor cadastrado antes de lançar o custo.");
      return;
    }
    if (!despForm.descricao.trim() || !despForm.valor_total || !despForm.primeiro_vencimento) return;

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const forn = fornecedores.find((f) => f.id === despForm.fornecedor_id);
      const totalNum = Number(despForm.valor_total);
      const qtdParcelas = Math.max(1, Math.min(12, Number(despForm.parcelas || 1)));
      const valorParcela = Number((totalNum / qtdParcelas).toFixed(2));
      const grupoId = crypto.randomUUID();

      const rowsToInsert = [];
      for (let i = 0; i < qtdParcelas; i++) {
        const { vencimento, competencia: compParcela } = somarMesesData(despForm.primeiro_vencimento, i);
        const ehPrimeiraPaga = i === 0 && despForm.status === "pago";
        rowsToInsert.push({
          fornecedor_id: despForm.fornecedor_id,
          fornecedor_nome: forn ? forn.nome_fantasia || forn.razao_social : "Fornecedor",
          categoria: despForm.categoria,
          tipo_custo: despForm.tipo_custo,
          descricao:
            qtdParcelas > 1
              ? `${despForm.descricao.trim()} (${i + 1}/${qtdParcelas})`
              : despForm.descricao.trim(),
          competencia: compParcela,
          valor: valorParcela,
          vencimento,
          status: ehPrimeiraPaga ? "pago" : "pendente",
          pago_em: ehPrimeiraPaga ? new Date().toISOString() : null,
          nf_numero: despForm.nf_numero.trim() || null,
          parcela_numero: i + 1,
          parcela_total: qtdParcelas,
          grupo_parcelamento_id: qtdParcelas > 1 ? grupoId : null,
          criado_por: adminAtual.id,
        });
      }

      const { data, error } = await supabase.from("despesas_saas").insert(rowsToInsert).select("*");
      if (error) {
        alert("Erro ao lançar despesa: " + error.message);
        return;
      }

      if (Array.isArray(data)) {
        setDespesas((prev) => [...data, ...prev]);
      }

      await registrarLog(
        "lancar_despesa",
        "despesas_saas",
        data?.[0]?.id || null,
        `Lançou custo ${despForm.tipo_custo.toUpperCase()} de ${fmtBRL(totalNum)} em ${qtdParcelas}x (${despForm.descricao}) — Fornecedor: ${forn?.nome_fantasia || forn?.razao_social}`
      );

      setModalDespesa(false);
      setDespForm({
        fornecedor_id: fornecedores[0]?.id || "",
        categoria: "infraestrutura",
        tipo_custo: "fixo",
        descricao: "",
        valor_total: "",
        parcelas: 1,
        primeiro_vencimento: hojeIso,
        status: "pendente",
        nf_numero: "",
      });
      notify(
        qtdParcelas > 1
          ? `Despesa parcelada em ${qtdParcelas}x lançada nas respectivas competências!`
          : "Custo registrado com data de vencimento!"
      );
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarBaixaDespesa(e: React.FormEvent) {
    e.preventDefault();
    if (!baixaDespesa) return;
    setSalvando(true);
    try {
      let reciboUrl = baixaDespesa.recibo_url || null;
      let reciboNome = baixaDespesa.recibo_nome || null;

      if (baixaArquivoRecibo) {
        const up = await uploadVerticeDocumento("institucional", "recibos_despesas", baixaArquivoRecibo);
        if (up.error) {
          alert("Erro ao subir recibo: " + up.error);
          setSalvando(false);
          return;
        }
        reciboUrl = up.secureUrl || null;
        reciboNome = baixaArquivoRecibo.name;
      }

      const pagoIso = baixaDataPago ? `${baixaDataPago}T12:00:00.000Z` : new Date().toISOString();
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("despesas_saas")
        .update({
          status: "pago",
          pago_em: pagoIso,
          nf_numero: baixaNfNum.trim() || baixaDespesa.nf_numero || null,
          recibo_url: reciboUrl,
          recibo_nome: reciboNome,
        })
        .eq("id", baixaDespesa.id);

      if (error) {
        alert("Erro ao registrar pagamento da despesa: " + error.message);
        return;
      }

      setDespesas((prev) =>
        prev.map((d) =>
          d.id === baixaDespesa.id
            ? {
                ...d,
                status: "pago",
                pago_em: pagoIso,
                nf_numero: baixaNfNum.trim() || d.nf_numero,
                recibo_url: reciboUrl,
                recibo_nome: reciboNome,
              }
            : d
        )
      );

      await registrarLog(
        "quitar_despesa",
        "despesas_saas",
        baixaDespesa.id,
        `Quitou despesa '${baixaDespesa.descricao}' (${fmtBRL(baixaDespesa.valor)}) em ${fmtDataBr(baixaDataPago)}`
      );

      setBaixaDespesa(null);
      setBaixaArquivoRecibo(null);
      notify("Pagamento de despesa e recibo registrados!");
    } finally {
      setSalvando(false);
    }
  }

  async function salvarPlano(plano: any) {
    if (!isSuper) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const antigo = planosIniciais.find((p) => p.id === plano.id);
      const { error } = await supabase
        .from("planos_saas")
        .update({
          nome: plano.nome,
          valor_mensal_base: Number(plano.valor_mensal_base || 0),
          licencas_inclusas: Number(plano.licencas_inclusas || 0),
          valor_licenca_extra: Number(plano.valor_licenca_extra || 0),
          dias_trial: Number(plano.dias_trial || 0),
          ativo: Boolean(plano.ativo),
          visivel_venda: Boolean(plano.visivel_venda),
          atualizado_em: new Date().toISOString(),
        })
        .eq("id", plano.id);

      if (error) {
        alert("Erro ao salvar plano: " + error.message);
        return;
      }
      await registrarLog(
        "alterar_preco_plano",
        "planos_saas",
        plano.codigo,
        `Atualizou plano '${plano.nome}': base ${fmtBRL(plano.valor_mensal_base)}, ${plano.licencas_inclusas} licenças, extra ${fmtBRL(plano.valor_licenca_extra)}`,
        antigo,
        plano
      );
      notify(`Plano "${plano.nome}" atualizado!`);
    } finally {
      setSalvando(false);
    }
  }

  async function criarCupom(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuper || !cupomForm.codigo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const cod = cupomForm.codigo.trim().toUpperCase().replace(/\s+/g, "");
      const { data, error } = await supabase
        .from("cupons_saas")
        .insert({
          codigo: cod,
          descricao: cupomForm.descricao.trim() || `Cupom ${cod}`,
          tipo_desconto: cupomForm.tipo_desconto,
          valor_desconto: Number(cupomForm.valor_desconto || 0),
          duracao_meses: Number(cupomForm.duracao_meses || 3),
          valido_ate: cupomForm.valido_ate || null,
          ativo: true,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao criar cupom: " + error.message);
        return;
      }
      if (data) setCupons((prev) => [data, ...prev]);
      await registrarLog(
        "criar_cupom",
        "cupons_saas",
        data?.id || null,
        `Criou cupom promocional ${cod} (${cupomForm.tipo_desconto === "percentual" ? cupomForm.valor_desconto + "%" : fmtBRL(Number(cupomForm.valor_desconto))})`
      );
      setModalCupom(false);
      setCupomForm({ codigo: "", descricao: "", tipo_desconto: "percentual", valor_desconto: "15", duracao_meses: 3, valido_ate: "2027-06-30" });
      notify(`Cupom ${cod} criado e pronto para aplicar em assinaturas!`);
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivoCupom(cp: any) {
    if (!isSuper) return;
    const supabase = createVerticeBrowserClient();
    const novo = !cp.ativo;
    const { error } = await supabase.from("cupons_saas").update({ ativo: novo }).eq("id", cp.id);
    if (!error) {
      setCupons((prev) => prev.map((x) => (x.id === cp.id ? { ...x, ativo: novo } : x)));
      notify(`Cupom ${cp.codigo} ${novo ? "ativado" : "desativado"}.`);
    }
  }

  async function salvarParametrosFiscais(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuper) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const payload = {
        id: 1,
        empresa_nome: params.empresa_nome,
        empresa_cnpj: params.empresa_cnpj,
        regime_tributario: params.regime_tributario,
        aliquota_simples_pct: Number(params.aliquota_simples_pct || 0),
        aliquota_cbs_pct: Number(params.aliquota_cbs_pct || 0),
        aliquota_ibs_pct: Number(params.aliquota_ibs_pct || 0),
        aliquota_iss_pct: Number(params.aliquota_iss_pct || 0),
        incluir_ibs_cbs_na_dre: Boolean(params.incluir_ibs_cbs_na_dre),
        taxa_gateway_cartao_pct: Number(params.taxa_gateway_cartao_pct || 0),
        taxa_gateway_pix_pct: Number(params.taxa_gateway_pix_pct || 0),
        cotacao_usd_brl: Number(params.cotacao_usd_brl || 5.8),
        custo_ia_1m_input_usd: Number(params.custo_ia_1m_input_usd || 0.3),
        custo_ia_1m_output_usd: Number(params.custo_ia_1m_output_usd || 2.5),
        dias_carencia_inadimplencia: Number(params.dias_carencia_inadimplencia || 7),
        atualizado_em: new Date().toISOString(),
      };
      const { error } = await supabase.from("saas_parametros_fiscais").upsert(payload, { onConflict: "id" });
      if (error) {
        alert("Erro ao salvar parâmetros fiscais: " + error.message);
        return;
      }
      await registrarLog(
        "alterar_parametros_fiscais",
        "saas_parametros_fiscais",
        "1",
        `Atualizou parâmetros fiscais (${payload.regime_tributario}, Simples ${payload.aliquota_simples_pct}%, CBS ${payload.aliquota_cbs_pct}%, IBS ${payload.aliquota_ibs_pct}%)`
      );
      notify("Parâmetros fiscais e econômicos salvos!");
    } finally {
      setSalvando(false);
    }
  }

  async function criarNovoAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuper) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.rpc("vertice_admin_criar_usuario", {
        p_email: novoAdminForm.email.trim().toLowerCase(),
        p_nome: novoAdminForm.nome.trim(),
        p_cargo: novoAdminForm.cargo.trim(),
        p_nivel: novoAdminForm.nivel,
        p_senha_temp: novoAdminForm.senha_temp,
      });

      if (error) {
        alert("Erro ao criar administrador: " + error.message);
        return;
      }

      setCredencialCriada({
        nome: novoAdminForm.nome.trim(),
        email: novoAdminForm.email.trim().toLowerCase(),
        senha: novoAdminForm.senha_temp,
        nivel: novoAdminForm.nivel,
      });

      const { data: listaAdmins } = await supabase
        .from("admin_usuarios")
        .select("*")
        .order("criado_em", { ascending: true });
      if (listaAdmins) setAdmins(listaAdmins);

      const { data: logsNovos } = await supabase
        .from("admin_audit_logs")
        .select("*")
        .order("criado_em", { ascending: false })
        .limit(120);
      if (logsNovos) setAuditLogs(logsNovos);

      setNovoAdminForm({
        nome: "",
        email: "",
        cargo: "Colaborador Financeiro / Comercial",
        nivel: "colaborador",
        senha_temp: gerarSenhaForteAleatoria(14),
      });
      notify("Administrador criado! Copie a senha temporária.");
    } finally {
      setSalvando(false);
    }
  }

  async function executarResetSenhaAdmin() {
    if (!isSuper || !resetAdminTarget) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.rpc("vertice_admin_resetar_senha", {
        p_target_user_id: resetAdminTarget.id,
        p_nova_senha_temp: resetAdminSenha,
        p_eh_admin: true,
      });
      if (error) {
        alert("Erro ao resetar senha do administrador: " + error.message);
        return;
      }
      setAdmins((prev) =>
        prev.map((a) => (a.id === resetAdminTarget.id ? { ...a, precisa_trocar_senha: true } : a))
      );
      setResetAdminOk(true);
      notify("Senha do administrador resetada! Troca obrigatória ativada.");
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivoAdmin(adm: any) {
    if (!isSuper || adm.id === adminAtual.id) return;
    const supabase = createVerticeBrowserClient();
    const novoAtivo = !adm.ativo;
    const { error } = await supabase
      .from("admin_usuarios")
      .update({ ativo: novoAtivo, atualizado_em: new Date().toISOString() })
      .eq("id", adm.id);
    if (!error) {
      setAdmins((prev) => prev.map((a) => (a.id === adm.id ? { ...a, ativo: novoAtivo } : a)));
      await registrarLog(
        novoAtivo ? "reativar_admin" : "desativar_admin",
        "admin_usuarios",
        adm.id,
        `${novoAtivo ? "Reativou" : "Desativou"} acesso administrativo de ${adm.nome_completo} (${adm.email})`
      );
      notify("Status do administrador atualizado!");
    }
  }

  function exportarCsvContabilidade() {
    const linhas: string[] = [];
    linhas.push(
      `"PACOTE CONTABIL - ${params.empresa_nome} (${params.empresa_cnpj || "CNPJ em abertura"}) - Competencia ${competencia} - Regime ${regimeDre.toUpperCase()}"`
    );
    linhas.push("");
    linhas.push('"=== RESUMO DRE GERENCIAL ==="');
    linhas.push('"Linha";"Valor (BRL)"');
    linhas.push(`"(+) Receita Bruta Potencial";"${financeiroComp.receitaBrutaPotencial.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(-) Descontos Comerciais / Cupons / Cortesias";"-${financeiroComp.totalDescontos.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(=) Receita Faturada";"${financeiroComp.receitaFaturada.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(-) Taxas Gateway (Cartao/PIX)";"-${financeiroComp.taxasGateway.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(-) Impostos (${params.aliquota_simples_pct}%)";"-${financeiroComp.totalImpostos.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(=) Receita Liquida";"${financeiroComp.receitaLiquida.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(-) Custos Variaveis (incl. IA)";"-${financeiroComp.custosVariaveisTotal.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(=) Margem de Contribuicao";"${financeiroComp.margemContribuicao.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(-) Despesas Fixas";"-${financeiroComp.despesasFixas.toFixed(2).replace(".", ",")}"`);
    linhas.push(`"(=) Resultado Liquido";"${financeiroComp.resultadoLiquido.toFixed(2).replace(".", ",")}"`);

    const blob = new Blob(["\uFEFF" + linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vertice_contabilidade_${competencia}_${regimeDre}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Relatório CSV exportado para contabilidade!");
  }

  async function criarNovoPlano(e: React.FormEvent) {
    e.preventDefault();
    if (!isSuper || !novoPlanoForm.nome.trim()) return;
    setSalvando(true);
    try {
      const slug = novoPlanoForm.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .slice(0, 32);
      const codigoAuto = `${slug || "plano"}_${Date.now().toString().slice(-4)}`;
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("planos_saas")
        .insert({
          codigo: codigoAuto,
          nome: novoPlanoForm.nome.trim(),
          valor_mensal_base: Number(String(novoPlanoForm.valor_mensal_base).replace(",", ".")) || 0,
          licencas_inclusas: Number(novoPlanoForm.licencas_inclusas) || 0,
          valor_licenca_extra: Number(String(novoPlanoForm.valor_licenca_extra).replace(",", ".")) || 0,
          dias_trial: Number(novoPlanoForm.dias_trial) || 0,
          visivel_venda: Boolean(novoPlanoForm.visivel_venda),
          arquivado: false,
        })
        .select("*")
        .single();
      if (error) {
        alert("Erro ao criar plano: " + error.message);
        return;
      }
      if (data) setPlanos((prev) => [...prev, data]);
      setModalNovoPlano(false);
      setNovoPlanoForm({
        nome: "",
        valor_mensal_base: "97",
        licencas_inclusas: "5",
        valor_licenca_extra: "14.90",
        dias_trial: "7",
        visivel_venda: true,
      });
      setToast("Novo plano adicionado ao catálogo!");
      setTimeout(() => setToast(null), 3500);
    } finally {
      setSalvando(false);
    }
  }

  async function alternarArquivarPlano(pl: any) {
    if (!isSuper) return;
    const novoArq = !Boolean(pl.arquivado);
    const novaVis = novoArq ? false : pl.visivel_venda;
    setPlanos((prev) =>
      prev.map((x) => (x.id === pl.id ? { ...x, arquivado: novoArq, visivel_venda: novaVis } : x))
    );
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("planos_saas")
      .update({ arquivado: novoArq, visivel_venda: novaVis })
      .eq("id", pl.id);
    if (error) {
      alert("Erro ao arquivar/restaurar plano: " + error.message);
    } else {
      setToast(novoArq ? "Plano arquivado e ocultado do catálogo ativo." : "Plano restaurado!");
      setTimeout(() => setToast(null), 3000);
    }
  }

  async function excluirPlano(pl: any) {
    if (!isSuper) return;
    if (!confirm(`Excluir permanentemente o plano "${pl.nome}"? Se houver clientes vinculados, prefira Arquivar.`)) {
      return;
    }
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase.from("planos_saas").delete().eq("id", pl.id);
    if (error) {
      alert("Não foi possível excluir (pode haver assinaturas vinculadas). Use 'Arquivar': " + error.message);
      return;
    }
    setPlanos((prev) => prev.filter((x) => x.id !== pl.id));
    setToast("Plano excluído do catálogo.");
    setTimeout(() => setToast(null), 3000);
  }

  async function handleSair() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const navItems: Array<{ id: AbaAdmin; label: string; icon: typeof LayoutDashboard }> = [
    { id: "visao", label: "Visão Geral", icon: LayoutDashboard },
    { id: "assinaturas", label: "Assinaturas & Licenças", icon: Users },
    { id: "faturas", label: "Faturas & NFS-e", icon: Receipt },
    { id: "custos", label: "Custos, CNPJs & IA", icon: Building2 },
    { id: "dre", label: "DRE & Contabilidade", icon: FileSpreadsheet },
    { id: "planos", label: "Planos, Cupons & Fiscal", icon: Sliders },
    { id: "leis", label: "Leis, Termos & Ética", icon: FileSpreadsheet },
    { id: "auditoria", label: "Admins & Auditoria", icon: ShieldCheck },
  ];

  const pageTitle = navItems.find((n) => n.id === aba)?.label || "Painel Administrativo";

  const clientesFiltrados = clientes.filter((c) => {
    const q = buscaCliente.trim().toLowerCase();
    const okQ =
      !q ||
      String(c.nome_completo || "").toLowerCase().includes(q) ||
      String(c.email || "").toLowerCase().includes(q) ||
      String(c.especialidade || "").toLowerCase().includes(q);
    const okSt = filtroStatusCliente === "todos" || c.status === filtroStatusCliente;
    return okQ && okSt;
  });

  const faturasFiltradas = faturas.filter((f) => {
    const okComp = periodoFaturas === "todas" || f.competencia === competencia;
    const okSt = filtroStatusFatura === "todos" || f.status === filtroStatusFatura;
    return okComp && okSt;
  });

  const despesasFiltradas = despesas.filter((d) => {
    if (d.status === "cancelado") return false;
    return periodoDespesas === "todas" || d.competencia === competencia;
  });

  const logsFiltrados = auditLogs.filter((l) => {
    const q = buscaAudit.trim().toLowerCase();
    if (!q) return true;
    return (
      String(l.resumo || "").toLowerCase().includes(q) ||
      String(l.admin_email || "").toLowerCase().includes(q) ||
      String(l.acao || "").toLowerCase().includes(q)
    );
  });

  const clienteSelecionado = clienteSelecionadoId
    ? clientes.find((c) => c.usuario_id === clienteSelecionadoId) || null
    : null;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#363636] text-[#363636] print:block print:h-auto print:overflow-visible print:bg-white">
      {toast && (
        <div className="print:hidden fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* SIDEBAR ESCURA PADRÃO VÉRTICE (#363636) */}
      <aside className="print:hidden sticky top-0 flex h-screen w-60 shrink-0 flex-col justify-between bg-[#363636] text-[#F3F3F3] select-none">
        <div>
          <div className="px-3 pt-4 pb-2 text-center">
            <div className="inline-flex items-center justify-center">
              <VerticeLogo variant="plain" size="sm" />
            </div>
            <p className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-[#A99BE8]">
              Administração • Vértice Ltda
            </p>
          </div>

          <div className="border-y border-white/10 px-4 py-3 text-center">
            <p className="truncate text-xs font-bold text-white">{adminAtual.nome_completo}</p>
            <p className="mt-0.5 truncate text-[10px] text-[#BFBFBF]">{adminAtual.cargo}</p>
            <span
              className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                isSuper ? "bg-[#E9A80B] text-[#1F3F7A]" : "bg-[#5A94D4]/30 text-white"
              }`}
            >
              {isSuper ? "Super Admin" : "Colaborador"}
            </span>
          </div>

          <nav className="mt-3 flex flex-col gap-1 pr-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = aba === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAba(item.id);
                    if (item.id !== "assinaturas") setClienteSelecionadoId(null);
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-r-xl py-2.5 pl-5 pr-3 text-left text-xs font-medium transition ${
                    active
                      ? "bg-[#F3F3F3] font-bold text-[#1E1E1E] shadow-xs"
                      : "text-[#D9D9D9] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-[#1F3F7A]" : "text-[#B7B7B7]"}`} />
                  {item.label}
                </button>
              );
            })}
            <a
              href="/admin/curadoria-ia"
              className="mt-2 flex items-center justify-between rounded-r-xl border border-amber-400/35 bg-amber-400/15 py-2.5 pl-5 pr-3 text-left text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25"
            >
              <span>✨ Curadoria IA (RAG)</span>
              <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold text-[#1F3F7A]">
                CNE
              </span>
            </a>
            <a
              href="/admin/escolas"
              className="mt-1.5 flex w-full items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <span>🏫 Escolas &amp; Módulos</span>
              <span className="rounded-md bg-emerald-400 px-1.5 py-0.5 text-[9px] font-extrabold text-[#1B3A36]">
                SaaS
              </span>
            </a>
          </nav>
        </div>

        <div className="border-t border-white/10 p-3 space-y-2">
          <div className="rounded-xl bg-white/5 px-3 py-2 text-[10px] text-[#BFBFBF]">
            <p className="flex items-center gap-1 font-bold text-emerald-300">
              <Lock className="h-3 w-3" /> LGPD Blindada
            </p>
            <p className="mt-0.5">Sem acesso a prontuários, laudos ou chats de crianças.</p>
          </div>
          <button
            type="button"
            onClick={handleSair}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair do Admin
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#363636] print:block print:overflow-visible print:bg-white">
        {/* HEADER GRADIENTE */}
        <header
          className="print:hidden sticky top-0 z-40 flex h-[88px] shrink-0 items-center justify-between gap-4 px-6 text-white"
          style={{
            background: "linear-gradient(90deg, #363636 0%, #3E4266 55%, #4845D2 100%)",
          }}
        >
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#F6F6F6]">{pageTitle}</h1>
            <p className="text-[11px] text-white/75">
              {params.empresa_nome || "Vértice Ltda"}{" "}
              {params.empresa_cnpj ? `• CNPJ ${params.empresa_cnpj}` : "• Gestão Executiva Vértice"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs">
              <span className="font-semibold text-white/80">Competência:</span>
              <input
                type="month"
                value={competencia}
                onChange={(e) => setCompetencia(e.target.value)}
                className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-[#1F3F7A]"
              />
            </div>

            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-white">{adminAtual.nome_completo}</p>
              <p className="text-[10px] font-semibold text-emerald-300">{adminAtual.cargo}</p>
            </div>
          </div>
        </header>

        {/* MIOLO ARREDONDADO (QUINA FIXA) */}
        <main className="min-h-0 flex-1 overflow-y-auto rounded-tl-2xl bg-[#F3F3F3] p-6 shadow-inner print:overflow-visible print:rounded-none print:bg-white print:p-0 print:shadow-none">
          {/* ================================================================
              ABA 1: VISÃO GERAL (EXECUTIVO)
             ================================================================ */}
          {aba === "visao" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-400">MRR Previsto (Recorrente)</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">{fmtBRL(financeiroComp.mrrPrevisto)}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {resumoBase.pagantes} pagantes • {resumoBase.trials} em trial • {resumoBase.cortesias} cortesia
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-emerald-700">Recebido ({competencia})</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-800">{fmtBRL(financeiroComp.receitaRecebidaMes)}</p>
                  <p className="mt-1 text-[11px] text-emerald-700">
                    Faturado no mês: {fmtBRL(financeiroComp.receitaFaturada)}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-amber-800">Pendente / Atrasado</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-900">{fmtBRL(financeiroComp.totalPendente)}</p>
                  <p className="mt-1 text-[11px] text-amber-800">
                    {financeiroComp.qtdPendentes} fatura(s) em aberto em {competencia}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Resultado Líquido ({competencia})</p>
                  <p
                    className={`mt-1 text-2xl font-extrabold ${
                      financeiroComp.resultadoLiquido >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {fmtBRL(financeiroComp.resultadoLiquido)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Custos fixos: {fmtBRL(financeiroComp.despesasFixas)} • IA: {fmtBRL(financeiroComp.custoIaBrl)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2 text-[#1F3F7A]">
                    <TrendingUp className="h-4 w-4 text-[#5A94D4]" />
                    <h2 className="text-sm font-extrabold">Ponto de Equilíbrio (Break-even)</h2>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-[#1F3F7A]">
                    {financeiroComp.pontoEquilibrioAssinantes} assinante(s)
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Faturamento mínimo de <strong>{fmtBRL(financeiroComp.pontoEquilibrioReceita)}/mês</strong> para cobrir os custos fixos de {competencia}.
                  </p>
                </section>

                <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2 text-[#1F3F7A]">
                    <Users className="h-4 w-4 text-[#5A94D4]" />
                    <h2 className="text-sm font-extrabold">Ocupação de Licenças</h2>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-[#1F3F7A]">
                    {resumoBase.totalAlunosAtivos} / {resumoBase.totalLicencas}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Alunos reais: <strong>{metricasUso?.alunos_totais?.ativos_reais ?? 0}</strong> • Demo:{" "}
                    <strong>{metricasUso?.alunos_totais?.ativos_demo ?? 0}</strong>
                  </p>
                </section>

                <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-xs">
                  <div className="flex items-center gap-2 text-indigo-900">
                    <Cpu className="h-4 w-4 text-indigo-600" />
                    <h2 className="text-sm font-extrabold">Consumo de IA ({competencia})</h2>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-indigo-900">
                    {fmtBRL(financeiroComp.custoIaBrl)}
                  </p>
                  <p className="mt-1 text-xs text-indigo-800">
                    {financeiroComp.iaChamadas} chamadas •{" "}
                    {((financeiroComp.tokensIn + financeiroComp.tokensOut) / 1000).toFixed(1)}k tokens
                  </p>
                </section>
              </div>

              {/* AGENDA FINANCEIRA CRONOLÓGICA (A COBRAR & A PAGAR) + USUÁRIOS */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1F3F7A]">
                      <Calendar className="h-4 w-4 text-[#5A94D4]" />
                      Agenda Financeira (Ordem Cronológica)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setAba("faturas")}
                      className="cursor-pointer text-[11px] font-bold text-[#5A94D4] hover:text-[#1F3F7A]"
                    >
                      Ver faturas →
                    </button>
                  </div>

                  {agendaCronologica.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-400">
                      Nenhuma cobrança ou conta a pagar pendente no radar.
                    </p>
                  ) : (
                    <div className="vertice-scroll max-h-[250px] space-y-2 overflow-y-auto pr-1 text-xs">
                      {agendaCronologica.map((it) => {
                        const vencido = it.vencimento < hojeIso && it.status !== "programada";
                        return (
                          <div
                            key={it.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                              vencido
                                ? "border-rose-200 bg-rose-50/60"
                                : it.tipo === "receber"
                                ? "border-emerald-200/80 bg-emerald-50/30"
                                : "border-amber-200/80 bg-amber-50/40"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${
                                    it.tipo === "receber"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-900"
                                  }`}
                                >
                                  {it.tipo === "receber" ? "A Receber" : "A Pagar"}
                                </span>
                                <span className="truncate font-bold text-[#1F3F7A]">{it.titulo}</span>
                              </div>
                              <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                                Venc. {fmtDataBr(it.vencimento)} • {it.subtitulo}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 font-extrabold ${
                                it.tipo === "receber" ? "text-emerald-700" : vencido ? "text-rose-700" : "text-amber-800"
                              }`}
                            >
                              {it.tipo === "receber" ? "+" : "-"}
                              {fmtBRL(it.valor)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                      Usuários Cadastrados &amp; Ativos (Agregado LGPD)
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Perfil</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">7 dias</th>
                          <th className="px-3 py-2 text-right">30 dias</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-semibold">
                        {[
                          { k: "profissionais", label: "Profissionais" },
                          { k: "familias", label: "Famílias / Responsáveis" },
                          { k: "professores", label: "Professores / Escolas" },
                          { k: "alunos", label: "Alunos (App)" },
                        ].map((row) => (
                          <tr key={row.k}>
                            <td className="px-3 py-2.5 text-[#1F3F7A]">{row.label}</td>
                            <td className="px-3 py-2.5 text-right">{metricasUso?.usuarios_por_tipo?.[row.k] ?? 0}</td>
                            <td className="px-3 py-2.5 text-right text-emerald-700">
                              {metricasUso?.ativos_7d?.[row.k] ?? 0}
                            </td>
                            <td className="px-3 py-2.5 text-right text-indigo-700">
                              {metricasUso?.ativos_30d?.[row.k] ?? 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ================================================================
              ABA 2: ASSINATURAS & LICENÇAS (OU PERFIL ANALÍTICO PROFUNDO DO CLIENTE)
             ================================================================ */}
          {aba === "assinaturas" && (
            <div className="space-y-4">
              {!clienteSelecionado && (
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-extrabold shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setSubAbaAssinaturas("profissionais")}
                    className={`cursor-pointer rounded-lg px-4 py-1.5 transition ${
                      subAbaAssinaturas === "profissionais"
                        ? "bg-[#1F3F7A] text-white"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Profissionais ({clientes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubAbaAssinaturas("familias")}
                    className={`cursor-pointer rounded-lg px-4 py-1.5 transition ${
                      subAbaAssinaturas === "familias"
                        ? "bg-[#1F3F7A] text-white"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Famílias — 30d Convite / Direta ({familiasIniciais.length})
                  </button>
                  <a
                    href="/admin/escolas"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-50 px-4 py-1.5 text-[#1B3A36] border border-emerald-200 hover:bg-emerald-100 transition"
                  >
                    🏫 Escolas (Módulos &amp; Pacotes) →
                  </a>
                </div>
              )}

              {subAbaAssinaturas === "familias" && !clienteSelecionado ? (
                <AdminFamiliasTab
                  familiasIniciais={familiasIniciais}
                  planosFamilia={planos.filter((p) => p.tipo_alvo === "familia")}
                  cupons={cupons.filter((c) => c.ativo)}
                  onAudit={registrarLog}
                  onNotify={notify}
                />
              ) : clienteSelecionado ? (
              <AdminClienteDetalhe
                cliente={clienteSelecionado}
                planos={planos}
                cupons={cupons.filter((c) => c.ativo)}
                faturasCliente={faturas.filter((f) => f.usuario_id === clienteSelecionado.usuario_id)}
                onVoltar={() => setClienteSelecionadoId(null)}
                onAtualizado={recarregarClientes}
                onAudit={registrarLog}
                onNotify={notify}
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      value={buscaCliente}
                      onChange={(e) => setBuscaCliente(e.target.value)}
                      placeholder="Buscar profissional, e-mail ou especialidade..."
                      className="w-72 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "todos", label: `Todos (${clientes.length})` },
                      { id: "ativa", label: "Ativas" },
                      { id: "trial", label: "Trial 7d" },
                      { id: "cortesia", label: "Cortesia" },
                      { id: "equipe_gratuita", label: "Equipe Gratuita" },
                      { id: "pendente", label: "Pendentes" },
                      { id: "atrasada", label: "Atrasadas" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFiltroStatusCliente(f.id)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold ${
                          filtroStatusCliente === f.id
                            ? "bg-[#1F3F7A] text-white"
                            : "bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Profissional</th>
                        <th className="px-4 py-3">Status / Plano</th>
                        <th className="px-4 py-3">Licenças (Ativos/Contrat.)</th>
                        <th className="px-4 py-3">Mensalidade</th>
                        <th className="px-4 py-3">Último Acesso</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientesFiltrados.map((c) => {
                        const badge = STATUS_LABELS[c.status] || STATUS_LABELS.equipe_gratuita;
                        const telLimpo = String(c.telefone || "").replace(/\D/g, "");
                        return (
                          <tr key={c.usuario_id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#1F3F7A]">{c.nome_completo}</p>
                              <p className="text-[11px] text-slate-500">
                                {c.email} {c.especialidade ? `• ${c.especialidade}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>
                                {badge.label}
                              </span>
                              <p className="mt-1 text-[10px] text-slate-500">
                                {c.plano_nome || c.plano_codigo}
                                {c.cupom_codigo ? ` • Cupom ${c.cupom_codigo}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-extrabold text-[#1F3F7A]">
                                {c.alunos_ativos} / {c.licencas_contratadas}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Arquiv.: {c.alunos_arquivados} • Equipe: {c.alunos_como_equipe}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-slate-800">{fmtBRL(c.valor_mensal_efetivo)}</p>
                              <p className="text-[10px] uppercase text-slate-400">{c.forma_pagamento || "—"}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-500">
                              {c.ultimo_acesso ? fmtDataBr(c.ultimo_acesso) : "Nunca acessou"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {telLimpo.length >= 10 && (
                                  <a
                                    href={`https://wa.me/55${telLimpo}?text=${encodeURIComponent(
                                      `Olá ${c.nome_completo}, aqui é da equipe Vértice!`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                    title="Chamar no WhatsApp"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setClienteSelecionadoId(c.usuario_id)}
                                  className="cursor-pointer rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                                >
                                  Perfil &amp; Gerenciar →
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            </div>
          )}

          {/* ================================================================
              ABA 3: FATURAS & NFS-E (COM TODAS AS COMPETÊNCIAS + PROGRAMADA + ISENTA)
             ================================================================ */}
          {aba === "faturas" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setPeriodoFaturas("todas")}
                      className={`cursor-pointer rounded-lg px-3 py-1 ${
                        periodoFaturas === "todas" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
                      }`}
                    >
                      Todas as Competências
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodoFaturas("mes")}
                      className={`cursor-pointer rounded-lg px-3 py-1 ${
                        periodoFaturas === "mes" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
                      }`}
                    >
                      Apenas {competencia}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {["todos", "pendente", "paga", "programada", "isenta", "atrasada"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFiltroStatusFatura(st)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold capitalize ${
                          filtroStatusFatura === st ? "bg-[#1F3F7A] text-white" : "bg-white text-slate-600"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setModalFatura(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
                >
                  <Plus className="h-4 w-4 text-[#E9A80B]" />
                  Nova Fatura / Cobrança
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Cliente / Descrição</th>
                      <th className="px-4 py-3">Comp. / Vencimento</th>
                      <th className="px-4 py-3">Valor</th>
                      <th className="px-4 py-3">Status / Forma</th>
                      <th className="px-4 py-3">NFS-e / Contábil</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {faturasFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          Nenhuma fatura encontrada neste filtro.
                        </td>
                      </tr>
                    ) : (
                      faturasFiltradas.map((f) => {
                        const cli = clienteById.get(f.usuario_id);
                        return (
                          <tr key={f.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#1F3F7A]">{cli?.nome_completo || f.usuario_id}</p>
                              <p className="text-[11px] text-slate-500">{f.descricao}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              <span className="font-bold text-[#1F3F7A]">{f.competencia}</span> • {fmtDataBr(f.vencimento)}
                            </td>
                            <td className="px-4 py-3 font-extrabold text-slate-800">
                              {fmtBRL(f.valor_liquido)}
                              {Number(f.desconto || 0) > 0 && (
                                <span className="block text-[10px] font-semibold text-emerald-700">
                                  Desc.: -{fmtBRL(f.desconto)}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                  f.status === "paga"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : f.status === "programada"
                                    ? "bg-indigo-100 text-indigo-800"
                                    : f.status === "isenta"
                                    ? "bg-slate-200 text-slate-700"
                                    : f.status === "atrasada"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {f.status} • {f.forma_pagamento}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditNfFatura(f);
                                  setNfForm({
                                    nf_status: f.nf_status || "pendente",
                                    nf_numero: f.nf_numero || "",
                                    nf_url: f.nf_url || "",
                                  });
                                }}
                                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                                  f.nf_status === "emitida"
                                    ? "bg-emerald-50 text-emerald-800"
                                    : f.nf_status === "doacao_cortesia"
                                    ? "bg-indigo-50 text-indigo-800"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                              >
                                {f.nf_status === "emitida"
                                  ? `Emitida #${f.nf_numero || "OK"}`
                                  : f.nf_status === "doacao_cortesia"
                                  ? `NF Doação/Cortesia`
                                  : f.nf_status === "nao_aplicavel"
                                  ? "Não aplicável"
                                  : "NFS-e Pendente"}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {["pendente", "atrasada", "programada"].includes(f.status) && (
                                <div className="inline-flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => darBaixaFatura(f, "pix")}
                                    className="cursor-pointer rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                                  >
                                    Baixa PIX
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => darBaixaFatura(f, "cartao")}
                                    className="cursor-pointer rounded-lg bg-indigo-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-800"
                                  >
                                    Baixa Cartão
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================================================================
              ABA 4: CUSTOS, FORNECEDORES (CNPJS), PARCELAMENTO & RECIBOS
             ================================================================ */}
          {aba === "custos" && (
            <div className="space-y-6">
              <section className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-[#EAF2FB]/60 p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-5 w-5 text-indigo-700" />
                    <div>
                      <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                        Telemetria Real de Uso da IA (Gemini) — Competência {competencia}
                      </h2>
                      <p className="text-[11px] text-slate-600">
                        Cotação configurada: US$ 1 = R$ {Number(params.cotacao_usd_brl || 5.8).toFixed(2)}.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <div className="rounded-xl border border-indigo-100 bg-white px-3 py-2">
                      <span className="block text-[10px] text-slate-400">Chamadas IA</span>
                      <strong className="text-[#1F3F7A]">{financeiroComp.iaChamadas}</strong>
                    </div>
                    <div className="rounded-xl border border-indigo-100 bg-white px-3 py-2">
                      <span className="block text-[10px] text-slate-400">Tokens In / Out</span>
                      <strong className="text-[#1F3F7A]">
                        {(financeiroComp.tokensIn / 1000).toFixed(1)}k / {(financeiroComp.tokensOut / 1000).toFixed(1)}k
                      </strong>
                    </div>
                    <div className="rounded-xl bg-indigo-700 px-3.5 py-2 text-white">
                      <span className="block text-[10px] text-indigo-200">Custo Estimado IA</span>
                      <strong>{fmtBRL(financeiroComp.custoIaBrl)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                      Contas a Pagar &amp; Custos da Plataforma
                    </h2>
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setPeriodoDespesas("mes")}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 ${
                          periodoDespesas === "mes" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
                        }`}
                      >
                        Mês {competencia}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPeriodoDespesas("todas")}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 ${
                          periodoDespesas === "todas" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
                        }`}
                      >
                        Todas (incl. Parcelas Futuras)
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDespForm((prev) => ({
                        ...prev,
                        fornecedor_id: prev.fornecedor_id || fornecedores[0]?.id || "",
                      }));
                      setModalDespesa(true);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
                    Lançar Custo / Parcelado
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Descrição / Fornecedor</th>
                        <th className="px-3 py-2.5">Vencimento / Comp.</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">NF &amp; Recibo</th>
                        <th className="px-3 py-2.5 text-right">Valor</th>
                        <th className="px-3 py-2.5 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {despesasFiltradas.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                            Nenhuma despesa encontrada neste período.
                          </td>
                        </tr>
                      ) : (
                        despesasFiltradas.map((d) => {
                          const isPago = d.status === "pago";
                          const isVencido = !isPago && d.vencimento && d.vencimento < hojeIso;
                          return (
                            <tr key={d.id}>
                              <td className="px-3 py-2.5">
                                <p className="font-bold text-[#1F3F7A]">{d.descricao}</p>
                                <p className="text-[11px] text-slate-500">
                                  {d.fornecedor_nome || "—"} • {d.tipo_custo.toUpperCase()}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">
                                <span className="font-bold">{fmtDataBr(d.vencimento)}</span>
                                <span className="block text-[10px] text-slate-400">Comp. {d.competencia}</span>
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                    isPago
                                      ? "bg-emerald-100 text-emerald-800"
                                      : isVencido
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-amber-100 text-amber-900"
                                  }`}
                                >
                                  {isPago ? "Pago" : isVencido ? "Vencido" : "A Vencer"}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-[11px]">
                                <span className="text-slate-600">NF: {d.nf_numero || "—"}</span>
                                {d.recibo_url && (
                                  <a
                                    href={d.recibo_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ml-2 inline-flex items-center gap-0.5 font-bold text-emerald-700 hover:underline"
                                  >
                                    Recibo <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </td>
                              <td
                                className={`px-3 py-2.5 text-right font-extrabold ${
                                  isPago
                                    ? "text-emerald-700"
                                    : isVencido
                                    ? "text-rose-700"
                                    : "text-amber-800"
                                }`}
                              >
                                {fmtBRL(d.valor)}
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBaixaDespesa(d);
                                    setBaixaDataPago(d.pago_em ? String(d.pago_em).slice(0, 10) : hojeIso);
                                    setBaixaNfNum(d.nf_numero || "");
                                    setBaixaArquivoRecibo(null);
                                  }}
                                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10.5px] font-bold ${
                                    isPago
                                      ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                      : "bg-emerald-700 text-white hover:bg-emerald-800"
                                  }`}
                                >
                                  {isPago ? "Recibo / NF" : "Pagar & Recibo"}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                    Fornecedores &amp; Prestadores de Serviço (CNPJs)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModalFornecedor(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1F3F7A]/30 bg-[#EAF2FB] px-3.5 py-1.5 text-xs font-extrabold text-[#1F3F7A]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Cadastrar Fornecedor / CNPJ
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {fornecedores.map((f) => (
                    <div key={f.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <p className="font-extrabold text-[#1F3F7A]">{f.nome_fantasia || f.razao_social}</p>
                      <p className="text-[11px] text-slate-600">{f.razao_social}</p>
                      <p className="mt-1 font-mono text-[10.5px] text-slate-500">
                        CNPJ/CPF: {f.cnpj_cpf || "A informar"}
                      </p>
                      <span className="mt-1.5 inline-block rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#5A94D4]">
                        {CATEGORIAS_DESPESA[f.categoria] || f.categoria}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================================================================
              ABA 5: DRE GERENCIAL & CONTABILIDADE (TIMBRADO A4 COM LOGO + COMPETÊNCIA/CAIXA)
             ================================================================ */}
          {aba === "dre" && (
            <div className="space-y-5">
              <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-[#1F3F7A]">
                      DRE Gerencial &amp; Pacote Contábil — {competencia}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Alterne entre Regime de Competência (faturado + provisionado) e Regime de Caixa (efetivamente pago/recebido).
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setRegimeDre("competencia")}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 ${
                        regimeDre === "competencia" ? "bg-[#1F3F7A] text-white" : "text-slate-600"
                      }`}
                    >
                      Competência
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegimeDre("caixa")}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 ${
                        regimeDre === "caixa" ? "bg-emerald-700 text-white" : "text-slate-600"
                      }`}
                    >
                      Caixa (Pago/Recebido)
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportarCsvContabilidade}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Imprimir DRE Timbrada (A4)
                  </button>
                </div>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs print:border-0 print:p-2 print:shadow-none">
                {/* Cabeçalho Timbrado Executivo com Logo do Vértice */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#1F3F7A] pb-4">
                  <div className="flex items-center gap-4">
                    <VerticeLogo variant="plain" size="sm" />
                    <div>
                      <h3 className="text-base font-extrabold text-[#1F3F7A]">
                        Demonstrativo de Resultado do Exercício (DRE Gerencial)
                      </h3>
                      <p className="text-xs text-slate-600">
                        <strong>{params.empresa_nome || "Vértice Ltda"}</strong>{" "}
                        {params.empresa_cnpj ? `• CNPJ: ${params.empresa_cnpj}` : "• Gestão SaaS Vértice"}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#EAF2FB]/70 px-3.5 py-2 text-right text-xs text-[#1F3F7A]">
                    <p className="font-extrabold">Competência: {competencia}</p>
                    <p className="text-[11px]">
                      Apuração: <strong>{regimeDre === "caixa" ? "Regime de Caixa" : "Regime de Competência"}</strong>
                    </p>
                    <p className="text-[10px] text-slate-500">Tributação: {params.regime_tributario}</p>
                  </div>
                </div>

                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    <tr className="font-bold text-[#1F3F7A]">
                      <td className="py-2.5">(+) Receita Bruta Potencial de Assinaturas e Licenças</td>
                      <td className="py-2.5 text-right">{fmtBRL(financeiroComp.receitaBrutaPotencial)}</td>
                    </tr>
                    <tr className="text-xs text-slate-600">
                      <td className="py-2 pl-4">(-) Descontos Comerciais, Cupons Promocionais &amp; Cortesias</td>
                      <td className="py-2 text-right text-rose-700">-{fmtBRL(financeiroComp.totalDescontos)}</td>
                    </tr>
                    <tr className="bg-slate-50/70 font-bold text-[#1F3F7A]">
                      <td className="py-2 px-2">(=) Receita Operacional Bruta Faturada</td>
                      <td className="py-2 px-2 text-right">{fmtBRL(financeiroComp.receitaFaturada)}</td>
                    </tr>
                    <tr className="text-xs text-slate-600">
                      <td className="py-2 pl-4">(-) Taxas de Meios de Pagamento (Cartão / PIX)</td>
                      <td className="py-2 text-right text-rose-700">-{fmtBRL(financeiroComp.taxasGateway)}</td>
                    </tr>
                    <tr className="text-xs text-slate-600">
                      <td className="py-2 pl-4">
                        (-) Impostos sobre Faturamento (Simples {params.aliquota_simples_pct}%
                        {params.incluir_ibs_cbs_na_dre
                          ? ` + CBS ${params.aliquota_cbs_pct}% + IBS ${params.aliquota_ibs_pct}%`
                          : ""}
                        )
                      </td>
                      <td className="py-2 text-right text-rose-700">-{fmtBRL(financeiroComp.totalImpostos)}</td>
                    </tr>
                    <tr className="bg-slate-50 font-extrabold text-[#1F3F7A]">
                      <td className="py-2.5 px-2">(=) Receita Líquida Operacional</td>
                      <td className="py-2.5 px-2 text-right">{fmtBRL(financeiroComp.receitaLiquida)}</td>
                    </tr>
                    <tr className="text-xs text-slate-600">
                      <td className="py-2 pl-4">
                        (-) Custos Variáveis (Lançados {fmtBRL(financeiroComp.custosVariaveisLancados)} + Telemetria IA {fmtBRL(financeiroComp.custoIaBrl)})
                      </td>
                      <td className="py-2 text-right text-rose-700">-{fmtBRL(financeiroComp.custosVariaveisTotal)}</td>
                    </tr>
                    <tr className="bg-[#EAF2FB]/60 font-extrabold text-[#1F3F7A]">
                      <td className="py-2.5 px-2">
                        (=) Margem de Contribuição ({financeiroComp.margemContribuicaoPct.toFixed(1)}%)
                      </td>
                      <td className="py-2.5 px-2 text-right">{fmtBRL(financeiroComp.margemContribuicao)}</td>
                    </tr>
                    <tr className="text-xs text-slate-600">
                      <td className="py-2 pl-4">
                        (-) Despesas Fixas (Marketing, Hospedagem, Banco de Dados, Contabilidade, Suporte)
                      </td>
                      <td className="py-2 text-right text-rose-700">-{fmtBRL(financeiroComp.despesasFixas)}</td>
                    </tr>
                    <tr
                      className={`text-base font-extrabold ${
                        financeiroComp.resultadoLiquido >= 0
                          ? "bg-emerald-50 text-emerald-900"
                          : "bg-rose-50 text-rose-900"
                      }`}
                    >
                      <td className="py-3 px-2">
                        (=) Resultado Líquido do Período ({financeiroComp.margemLiquidaPct.toFixed(1)}%)
                      </td>
                      <td className="py-3 px-2 text-right">{fmtBRL(financeiroComp.resultadoLiquido)}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-400">
                  <span>Relatório Gerencial Vértice Ltda • Emitido em {new Date().toLocaleString("pt-BR")}</span>
                  <span>Responsável: {adminAtual.nome_completo}</span>
                </div>
              </section>
            </div>
          )}

          {/* ================================================================
              ABA 6: PLANOS, CUPONS PROMOCIONAIS & REFORMA TRIBUTÁRIA
             ================================================================ */}
          {aba === "planos" && (
            <div className="space-y-6">
              {!isSuper && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
                  Modo consulta: apenas <strong>Super Admins</strong> podem alterar preços, cupons e alíquotas fiscais.
                </div>
              )}

              {/* Planos */}
              <section className="space-y-3">
                <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                  Catálogo de Planos &amp; Preços
                </h2>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
                  {planos.map((pl) => {
                    const emEdicao = isSuper && editandoPlanoId === pl.id;
                    return (
                    <div
                      key={pl.id}
                      className={`space-y-3 rounded-2xl border bg-white p-4 text-xs shadow-xs transition ${
                        emEdicao ? "border-[#1F3F7A] ring-2 ring-[#5A94D4]/30" : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            pl.arquivado
                              ? "bg-slate-200 text-slate-600"
                              : pl.visivel_venda
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {pl.arquivado ? "Arquivado" : pl.visivel_venda ? "Ativo p/ Venda" : "Pausado"}
                        </span>
                        <label className="flex items-center gap-1.5 font-bold">
                          <input
                            type="checkbox"
                            disabled={!emEdicao}
                            checked={Boolean(pl.visivel_venda)}
                            onChange={(e) =>
                              setPlanos((prev) =>
                                prev.map((x) =>
                                  x.id === pl.id ? { ...x, visivel_venda: e.target.checked } : x
                                )
                              )
                            }
                            className="accent-[#1F3F7A]"
                          />
                          Visível p/ venda
                        </label>
                      </div>

                      <input
                        disabled={!emEdicao}
                        value={pl.nome}
                        onChange={(e) =>
                          setPlanos((prev) =>
                            prev.map((x) => (x.id === pl.id ? { ...x, nome: e.target.value } : x))
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 font-bold text-[#1F3F7A]"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-bold text-slate-600">Mensal Base (R$)</label>
                          <input
                            type="number"
                            step="0.01"
                            disabled={!emEdicao}
                            value={pl.valor_mensal_base}
                            onChange={(e) =>
                              setPlanos((prev) =>
                                prev.map((x) =>
                                  x.id === pl.id ? { ...x, valor_mensal_base: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold text-slate-600">Licenças Inclusas</label>
                          <input
                            type="number"
                            disabled={!emEdicao}
                            value={pl.licencas_inclusas}
                            onChange={(e) =>
                              setPlanos((prev) =>
                                prev.map((x) =>
                                  x.id === pl.id ? { ...x, licencas_inclusas: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold text-slate-600">Aluno Extra (R$)</label>
                          <input
                            type="number"
                            step="0.01"
                            disabled={!emEdicao}
                            value={pl.valor_licenca_extra}
                            onChange={(e) =>
                              setPlanos((prev) =>
                                prev.map((x) =>
                                  x.id === pl.id ? { ...x, valor_licenca_extra: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold text-slate-600">Dias de Trial</label>
                          <input
                            type="number"
                            disabled={!emEdicao}
                            value={pl.dias_trial}
                            onChange={(e) =>
                              setPlanos((prev) =>
                                prev.map((x) =>
                                  x.id === pl.id ? { ...x, dias_trial: e.target.value } : x
                                )
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5"
                          />
                        </div>
                      </div>

                      {isSuper && (
                        emEdicao ? (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (planoBackup) {
                                  setPlanos((prev) =>
                                    prev.map((x) => (x.id === planoBackup.id ? planoBackup : x))
                                  );
                                }
                                setEditandoPlanoId(null);
                                setPlanoBackup(null);
                              }}
                              className="flex-1 cursor-pointer rounded-xl border border-slate-200 py-2 font-bold text-slate-600 hover:bg-slate-50"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={salvando}
                              onClick={async () => {
                                await salvarPlano(pl);
                                setEditandoPlanoId(null);
                                setPlanoBackup(null);
                              }}
                              className="flex-1 cursor-pointer rounded-xl bg-emerald-700 py-2 font-extrabold text-white hover:bg-emerald-800"
                            >
                              Salvar Plano
                            </button>
                          </div>
                        ) : (
                          <>
                          <button
                            type="button"
                            onClick={() => {
                              setPlanoBackup({ ...pl });
                              setEditandoPlanoId(pl.id);
                            }}
                            className="w-full cursor-pointer rounded-xl border border-[#1F3F7A]/30 bg-[#EAF2FB] py-2 font-extrabold text-[#1F3F7A] hover:bg-[#1F3F7A] hover:text-white transition"
                          >
                            Editar Plano
                          </button>
                          <div className="flex gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => alternarArquivarPlano(pl)}
                              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                            >
                              {pl.arquivado ? "Restaurar" : "Arquivar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => excluirPlano(pl)}
                              className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                            >
                              Excluir
                            </button>
                          </div>
                        </>
                        )
                      )}
                    </div>
                    );
                  })}
                </div>
              </section>

              {/* CUPONS & CAMPANHAS PROMOCIONAIS */}
              <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1F3F7A]">
                      <Tag className="h-4 w-4 text-indigo-600" />
                      Cupons &amp; Campanhas Promocionais (Aplicáveis nas Assinaturas e Demonstrados na DRE)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Crie cupons em % ou R$ com prazo de validade para campanhas de lançamento ou indicações.
                    </p>
                  </div>
                  {isSuper && (
                    <button
                      type="button"
                      onClick={() => setModalCupom(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Novo Cupom
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {cupons.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex flex-col justify-between rounded-xl border border-indigo-100 bg-indigo-50/35 p-3.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-[#1F3F7A] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                            {cp.codigo}
                          </span>
                          <span className="font-extrabold text-indigo-800">
                            {cp.tipo_desconto === "percentual"
                              ? `${cp.valor_desconto}% OFF`
                              : `${fmtBRL(cp.valor_desconto)} OFF`}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-700">{cp.descricao}</p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          Duração: {cp.duracao_meses} mês(es) • Válido até: {fmtDataBr(cp.valido_ate)}
                        </p>
                        <p className="mt-0.5 text-[10px] font-bold text-indigo-700">
                          Uso único por conta •{" "}
                          {cuponsUsoIniciais.filter((u: any) => u.cupom_codigo === cp.codigo).length} resgate(s)
                        </p>
                      </div>
                      {isSuper && (
                        <div className="mt-2.5 flex justify-end border-t border-indigo-100 pt-2">
                          <button
                            type="button"
                            onClick={() => alternarAtivoCupom(cp)}
                            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10.5px] font-bold ${
                              cp.ativo
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {cp.ativo ? "Ativo (clique p/ pausar)" : "Pausado (clique p/ ativar)"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Parâmetros Fiscais + Reforma Tributária */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="mb-3 text-sm font-extrabold text-[#1F3F7A]">
                  Parâmetros Fiscais — Vértice Ltda (Simples Nacional + Reforma Tributária CBS / IBS)
                </h2>

                <form onSubmit={salvarParametrosFiscais} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Razão Social</label>
                      <input
                        disabled={!isSuper}
                        value={params.empresa_nome || ""}
                        onChange={(e) => setParams({ ...params, empresa_nome: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">CNPJ Vértice Ltda</label>
                      <input
                        disabled={!isSuper}
                        value={params.empresa_cnpj || ""}
                        onChange={(e) => setParams({ ...params, empresa_cnpj: e.target.value })}
                        placeholder="00.000.000/0001-00"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Regime Tributário</label>
                      <select
                        disabled={!isSuper}
                        value={params.regime_tributario}
                        onChange={(e) => setParams({ ...params, regime_tributario: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                      >
                        <option value="simples_nacional">Simples Nacional (DAS Unificado)</option>
                        <option value="hibrido_reforma">Transição Reforma Tributária (Simples + CBS/IBS)</option>
                        <option value="lucro_presumido">Lucro Presumido (ISS + CBS/IBS)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Simples Nacional (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.aliquota_simples_pct}
                        onChange={(e) => setParams({ ...params, aliquota_simples_pct: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-indigo-700">CBS — Federal (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.aliquota_cbs_pct}
                        onChange={(e) => setParams({ ...params, aliquota_cbs_pct: e.target.value })}
                        className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-indigo-700">IBS — Est./Mun. (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.aliquota_ibs_pct}
                        onChange={(e) => setParams({ ...params, aliquota_ibs_pct: e.target.value })}
                        className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">ISS Municipal (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.aliquota_iss_pct}
                        onChange={(e) => setParams({ ...params, aliquota_iss_pct: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                    <input
                      type="checkbox"
                      disabled={!isSuper}
                      checked={Boolean(params.incluir_ibs_cbs_na_dre)}
                      onChange={(e) => setParams({ ...params, incluir_ibs_cbs_na_dre: e.target.checked })}
                      className="h-4 w-4 accent-[#1F3F7A]"
                    />
                    <span className="font-bold text-[#1F3F7A]">
                      Destacar alíquotas de CBS e IBS diretamente nas deduções da DRE (Reforma Tributária)
                    </span>
                  </label>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Taxa Cartão MP (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.taxa_gateway_cartao_pct}
                        onChange={(e) => setParams({ ...params, taxa_gateway_cartao_pct: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Taxa PIX MP (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.taxa_gateway_pix_pct}
                        onChange={(e) => setParams({ ...params, taxa_gateway_pix_pct: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Cotação USD → BRL</label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isSuper}
                        value={params.cotacao_usd_brl}
                        onChange={(e) => setParams({ ...params, cotacao_usd_brl: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-slate-600">Carência Inadimpl. (dias)</label>
                      <input
                        type="number"
                        disabled={!isSuper}
                        value={params.dias_carencia_inadimplencia}
                        onChange={(e) => setParams({ ...params, dias_carencia_inadimplencia: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  {isSuper && (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={salvando}
                        className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white hover:opacity-95"
                      >
                        Salvar Parâmetros Fiscais
                      </button>
                    </div>
                  )}
                </form>
              </section>
            </div>
          )}

          {/* ================================================================
              ABA 7: LEIS, TERMOS & ÉTICA
             ================================================================ */}
          {aba === "leis" && (
            <AdminLeisEticaTab
              isSuper={isSuper}
              adminId={adminAtual.id}
              docsIniciais={docsLegaisIniciais}
              onAudit={registrarLog}
              onNotify={notify}
            />
          )}

          {/* ================================================================
              ABA 8: ADMINISTRADORES (COM RESETAR SENHA) & AUDITORIA IMUTÁVEL
             ================================================================ */}
          {aba === "auditoria" && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                      Equipe Administrativa — Vértice Ltda
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Novos admins ou senhas resetadas recebem senha forte temporária e exigem troca obrigatória (12+ caracteres) no próximo login.
                    </p>
                  </div>
                  {isSuper && (
                    <button
                      type="button"
                      onClick={() => {
                        setCredencialCriada(null);
                        setNovoAdminForm({
                          nome: "",
                          email: "",
                          cargo: "Colaborador Financeiro / Comercial",
                          nivel: "colaborador",
                          senha_temp: gerarSenhaForteAleatoria(14),
                        });
                        setModalNovoAdmin(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
                      Cadastrar Admin / Colaborador
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">Nome / E-mail</th>
                        <th className="px-3 py-2.5">Cargo / Nível</th>
                        <th className="px-3 py-2.5">Segurança &amp; 2FA</th>
                        <th className="px-3 py-2.5">Status</th>
                        {isSuper && <th className="px-3 py-2.5 text-right">Ações</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {admins.map((a) => (
                        <tr key={a.id}>
                          <td className="px-3 py-2.5">
                            <p className="font-bold text-[#1F3F7A]">{a.nome_completo}</p>
                            <p className="text-[11px] text-slate-500">{a.email}</p>
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                a.nivel === "super_admin"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-indigo-100 text-indigo-800"
                              }`}
                            >
                              {a.nivel === "super_admin" ? "Super Admin" : "Colaborador"}
                            </span>
                            <p className="mt-0.5 text-[10.5px] text-slate-500">{a.cargo}</p>
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-slate-600">
                            <p>{a.precisa_trocar_senha ? "Aguardando troca de senha" : "Senha 12+ definida"}</p>
                            {isSuper ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  const novoMfa = !a.mfa_obrigatorio;
                                  const supa = createVerticeBrowserClient();
                                  const { error } = await supa
                                    .from("admin_usuarios")
                                    .update({ mfa_obrigatorio: novoMfa, atualizado_em: new Date().toISOString() })
                                    .eq("id", a.id);
                                  if (!error) {
                                    setAdmins((prev) =>
                                      prev.map((x) => (x.id === a.id ? { ...x, mfa_obrigatorio: novoMfa } : x))
                                    );
                                    await registrarLog(
                                      novoMfa ? "ativar_2fa_admin" : "pausar_2fa_admin",
                                      "admin_usuarios",
                                      a.id,
                                      `${novoMfa ? "Ativou" : "Pausou"} 2FA obrigatório para ${a.nome_completo}`
                                    );
                                    notify(novoMfa ? "2FA obrigatório ativado!" : "2FA pausado para testes.");
                                  }
                                }}
                                className={`mt-1 cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                                  a.mfa_obrigatorio
                                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                    : "bg-amber-100 text-amber-900 hover:bg-amber-200"
                                }`}
                              >
                                {a.mfa_obrigatorio ? "2FA: Obrigatório" : "2FA: Pausado p/ testes"}
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-500">
                                {a.mfa_obrigatorio ? "2FA obrigatório" : "2FA pausado"}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                a.ativo ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {a.ativo ? "Ativo" : "Desativado"}
                            </span>
                          </td>
                          {isSuper && (
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResetAdminTarget(a);
                                    setResetAdminSenha(gerarSenhaForteAleatoria(14));
                                    setResetAdminOk(false);
                                    setCopiouResetAdm(false);
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                                >
                                  <KeyRound className="h-3 w-3" /> Resetar Senha
                                </button>
                                {a.id !== adminAtual.id && (
                                  <button
                                    type="button"
                                    onClick={() => alternarAtivoAdmin(a)}
                                    className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                                  >
                                    {a.ativo ? "Desativar" : "Reativar"}
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#1F3F7A]">
                      Log Imutável de Auditoria Administrativa ({logsFiltrados.length})
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Trilha permanente de alterações financeiras, acessos, preços, cupons e resets de senha.
                    </p>
                  </div>
                  <input
                    value={buscaAudit}
                    onChange={(e) => setBuscaAudit(e.target.value)}
                    placeholder="Filtrar auditoria..."
                    className="w-60 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>

                <div className="vertice-scroll max-h-[440px] space-y-2 overflow-y-auto pr-1 text-xs">
                  {logsFiltrados.length === 0 ? (
                    <p className="py-6 text-center text-slate-400">Nenhuma ação auditada ainda.</p>
                  ) : (
                    logsFiltrados.map((l) => (
                      <div key={l.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-md bg-[#1F3F7A] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            {l.acao}
                          </span>
                          <span className="text-[10.5px] text-slate-500">
                            {new Date(l.criado_em).toLocaleString("pt-BR")} •{" "}
                            <strong>{l.admin_nome || l.admin_email}</strong>
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-slate-800">{l.resumo}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* ====================================================================
          MODAIS (TODOS FECHAM COM ESC)
         ==================================================================== */}

      {/* Modal Nova Fatura */}
      {modalFatura && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">Nova Fatura / Mensalidade</h3>
              <button type="button" onClick={() => setModalFatura(false)} className="cursor-pointer p-1">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={criarFaturaManual} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Profissional *</label>
                <select
                  required
                  value={faturaForm.usuario_id}
                  onChange={(e) => setFaturaForm({ ...faturaForm, usuario_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  {clientes.map((c) => (
                    <option key={c.usuario_id} value={c.usuario_id}>
                      {c.nome_completo} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                value={faturaForm.descricao}
                onChange={(e) => setFaturaForm({ ...faturaForm, descricao: e.target.value })}
                placeholder="Descrição da cobrança *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Valor Bruto (R$) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={faturaForm.valor_bruto}
                    onChange={(e) => setFaturaForm({ ...faturaForm, valor_bruto: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Desconto / Cortesia (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={faturaForm.desconto}
                    onChange={(e) => setFaturaForm({ ...faturaForm, desconto: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Status</label>
                  <select
                    value={faturaForm.status}
                    onChange={(e) => setFaturaForm({ ...faturaForm, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                  >
                    <option value="pendente">Pendente</option>
                    <option value="programada">Programada (A emitir)</option>
                    <option value="isenta">Isenta / Cortesia (R$ 0)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Vencimento *</label>
                  <input
                    required
                    type="date"
                    value={faturaForm.vencimento}
                    onChange={(e) => setFaturaForm({ ...faturaForm, vencimento: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalFatura(false)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                  Cancelar (ESC)
                </button>
                <button type="submit" disabled={salvando} className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white">
                  Lançar Fatura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Controle NFS-e */}
      {editNfFatura && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-3 text-base font-extrabold text-[#1F3F7A]">Controle de NFS-e / Nota de Doação</h3>
            <form onSubmit={salvarNfFatura} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Status da Nota Fiscal</label>
                <select
                  value={nfForm.nf_status}
                  onChange={(e) => setNfForm({ ...nfForm, nf_status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="pendente">Pendente de emissão</option>
                  <option value="emitida">NFS-e Emitida</option>
                  <option value="doacao_cortesia">NF de Doação / Cortesia (Valor Contábil Zerado)</option>
                  <option value="nao_aplicavel">Não aplicável</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
              <input
                value={nfForm.nf_numero}
                onChange={(e) => setNfForm({ ...nfForm, nf_numero: e.target.value })}
                placeholder="Número da NFS-e (ex.: 2027/000042)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                value={nfForm.nf_url}
                onChange={(e) => setNfForm({ ...nfForm, nf_url: e.target.value })}
                placeholder="Link / URL da NFS-e (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditNfFatura(null)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                  Cancelar (ESC)
                </button>
                <button type="submit" className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white">
                  Salvar NFS-e
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Novo Fornecedor */}
      {modalFornecedor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-3 text-base font-extrabold text-[#1F3F7A]">Cadastrar Fornecedor / CNPJ</h3>
            <form onSubmit={criarFornecedor} className="space-y-3 text-xs">
              <input
                required
                value={fornForm.razao_social}
                onChange={(e) => setFornForm({ ...fornForm, razao_social: e.target.value })}
                placeholder="Razão Social *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                value={fornForm.nome_fantasia}
                onChange={(e) => setFornForm({ ...fornForm, nome_fantasia: e.target.value })}
                placeholder="Nome Fantasia (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                value={fornForm.cnpj_cpf}
                onChange={(e) => setFornForm({ ...fornForm, cnpj_cpf: e.target.value })}
                placeholder="CNPJ ou CPF"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <select
                value={fornForm.categoria}
                onChange={(e) => setFornForm({ ...fornForm, categoria: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                {Object.entries(CATEGORIAS_DESPESA).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalFornecedor(false)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                  Cancelar (ESC)
                </button>
                <button type="submit" disabled={salvando} className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white">
                  Salvar Fornecedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nova Despesa (Fornecedor Obrigatório + Vencimento + Parcelamento 1x a 12x) */}
      {modalDespesa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                Lançar Custo / Parcelamento — Vértice Ltda
              </h3>
              <button type="button" onClick={() => setModalDespesa(false)} className="cursor-pointer p-1">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={criarDespesaParcelada} className="space-y-3 text-xs">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-bold text-slate-700">Fornecedor Cadastrado (Obrigatório) *</label>
                  <button
                    type="button"
                    onClick={() => setModalFornecedor(true)}
                    className="cursor-pointer text-[11px] font-extrabold text-[#5A94D4] hover:text-[#1F3F7A]"
                  >
                    + Cadastrar novo CNPJ
                  </button>
                </div>
                <select
                  required
                  value={despForm.fornecedor_id}
                  onChange={(e) => setDespForm({ ...despForm, fornecedor_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="">Selecione um fornecedor...</option>
                  {fornecedores.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome_fantasia || f.razao_social} {f.cnpj_cpf ? `(${f.cnpj_cpf})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <input
                required
                value={despForm.descricao}
                onChange={(e) => setDespForm({ ...despForm, descricao: e.target.value })}
                placeholder="Descrição (ex.: Notebook Dell, Plano Anual Domínio, Vercel Pro) *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Categoria</label>
                  <select
                    value={despForm.categoria}
                    onChange={(e) => setDespForm({ ...despForm, categoria: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2"
                  >
                    {Object.entries(CATEGORIAS_DESPESA).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Tipo de Custo</label>
                  <select
                    value={despForm.tipo_custo}
                    onChange={(e) => setDespForm({ ...despForm, tipo_custo: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                  >
                    <option value="fixo">Custo Fixo</option>
                    <option value="variavel">Custo Variável</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">Valor Total (R$) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={despForm.valor_total}
                    onChange={(e) => setDespForm({ ...despForm, valor_total: e.target.value })}
                    placeholder="Ex.: 1200.00"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Parcelas / Rateio Mensal</label>
                  <select
                    value={despForm.parcelas}
                    onChange={(e) => setDespForm({ ...despForm, parcelas: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-bold"
                  >
                    {[1, 2, 3, 4, 5, 6, 10, 12].map((n) => (
                      <option key={n} value={n}>
                        {n === 1 ? "À vista (1x)" : `${n}x (rateado mês a mês)`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">1º Vencimento *</label>
                  <input
                    required
                    type="date"
                    value={despForm.primeiro_vencimento}
                    onChange={(e) => setDespForm({ ...despForm, primeiro_vencimento: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Nº da Nota Fiscal (NF)</label>
                  <input
                    value={despForm.nf_numero}
                    onChange={(e) => setDespForm({ ...despForm, nf_numero: e.target.value })}
                    placeholder="Opcional (ex.: NF-00412)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Situação da 1ª Parcela</label>
                <select
                  value={despForm.status}
                  onChange={(e) => setDespForm({ ...despForm, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="pendente">A Pagar (Pendente no vencimento)</option>
                  <option value="pago">Já Pago (1ª parcela quitada hoje)</option>
                </select>
              </div>

              {Number(despForm.parcelas) > 1 && Number(despForm.valor_total) > 0 && (
                <p className="rounded-xl bg-[#EAF2FB] px-3 py-2 text-[11px] font-semibold text-[#1F3F7A]">
                  Serão lançadas <strong>{despForm.parcelas} parcelas</strong> de{" "}
                  <strong>{fmtBRL(Number(despForm.valor_total) / Number(despForm.parcelas))}</strong> nas competências mensais a partir de{" "}
                  {fmtDataBr(despForm.primeiro_vencimento)}.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalDespesa(false)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                  Cancelar (ESC)
                </button>
                <button type="submit" disabled={salvando} className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white">
                  Salvar Custo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Baixa de Despesa + Upload de Recibo (separado da NF) */}
      {baixaDespesa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">Quitação &amp; Recibo de Pagamento</h3>
              <button type="button" onClick={() => setBaixaDespesa(null)} className="cursor-pointer p-1">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <p className="mb-3 rounded-xl bg-slate-50 p-3 font-bold text-[#1F3F7A]">
              {baixaDespesa.descricao} • {fmtBRL(baixaDespesa.valor)}
            </p>
            <form onSubmit={confirmarBaixaDespesa} className="space-y-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Data do Pagamento *</label>
                <input
                  required
                  type="date"
                  value={baixaDataPago}
                  onChange={(e) => setBaixaDataPago(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Número da Nota Fiscal (NF)</label>
                <input
                  value={baixaNfNum}
                  onChange={(e) => setBaixaNfNum(e.target.value)}
                  placeholder="Ex.: NF-2026/0881"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="rounded-xl border border-dashed border-[#5A94D4]/60 bg-[#EAF2FB]/45 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#1F3F7A]">Recibo / Comprovante (PDF ou Foto)</span>
                  <input
                    ref={reciboFileRef}
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => setBaixaArquivoRecibo(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    onClick={() => reciboFileRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-extrabold text-[#1F3F7A] shadow-2xs"
                  >
                    <FileUp className="h-3.5 w-3.5 text-[#5A94D4]" />
                    {baixaArquivoRecibo ? "Trocar" : "Anexar Recibo"}
                  </button>
                </div>
                {baixaArquivoRecibo && (
                  <p className="mt-1.5 font-bold text-emerald-700">Selecionado: {baixaArquivoRecibo.name}</p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBaixaDespesa(null)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                  Cancelar (ESC)
                </button>
                <button type="submit" disabled={salvando} className="cursor-pointer rounded-xl bg-emerald-700 px-5 py-2 font-extrabold text-white">
                  {salvando ? "Salvando..." : "Confirmar Pagamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Novo Cupom */}
      {modalCupom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <h3 className="mb-3 text-base font-extrabold text-[#1F3F7A]">Novo Cupom / Campanha Promocional</h3>
            <form onSubmit={criarCupom} className="space-y-3">
              <input
                required
                value={cupomForm.codigo}
                onChange={(e) => setCupomForm({ ...cupomForm, codigo: e.target.value.toUpperCase() })}
                placeholder="Código do Cupom (ex.: VOLTAASAULAS25) *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold uppercase"
              />
              <input
                required
                value={cupomForm.descricao}
                onChange={(e) => setCupomForm({ ...cupomForm, descricao: e.target.value })}
                placeholder="Descrição da campanha *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={cupomForm.tipo_desconto}
                  onChange={(e) => setCupomForm({ ...cupomForm, tipo_desconto: e.target.value as any })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                >
                  <option value="percentual">Percentual (%)</option>
                  <option value="fixo">Valor Fixo (R$)</option>
                </select>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={cupomForm.valor_desconto}
                  onChange={(e) => setCupomForm({ ...cupomForm, valor_desconto: e.target.value })}
                  placeholder="Valor"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  type="number"
                  min={1}
                  value={cupomForm.duracao_meses}
                  onChange={(e) => setCupomForm({ ...cupomForm, duracao_meses: Number(e.target.value) })}
                  placeholder="Duração (meses)"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  type="date"
                  value={cupomForm.valido_ate}
                  onChange={(e) => setCupomForm({ ...cupomForm, valido_ate: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalCupom(false)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                  Cancelar (ESC)
                </button>
                <button type="submit" disabled={salvando} className="cursor-pointer rounded-xl bg-indigo-700 px-5 py-2 font-extrabold text-white">
                  Criar Cupom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Resetar Senha de Administrador */}
      {resetAdminTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <h3 className="text-base font-extrabold text-[#1F3F7A]">
              Resetar Senha Admin — {resetAdminTarget.nome_completo}
            </h3>
            <p className="mt-1 text-slate-600">
              A nova senha temporária abaixo (14 caracteres) substitui a atual imediatamente e exige troca obrigatória no próximo login.
            </p>
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Senha Temporária (14 chars):</span>
                {!resetAdminOk && (
                  <button
                    type="button"
                    onClick={() => setResetAdminSenha(gerarSenhaForteAleatoria(14))}
                    className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#1F3F7A]"
                  >
                    <RefreshCw className="h-3 w-3" /> Gerar outra
                  </button>
                )}
              </div>
              <code className="mt-1.5 block rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-extrabold text-[#1F3F7A]">
                {resetAdminSenha}
              </code>
            </div>

            <div className="mt-5 flex justify-between gap-2">
              {resetAdminOk ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Acesso Admin Vértice — Senha Resetada\nE-mail: ${resetAdminTarget.email}\nSenha temporária: ${resetAdminSenha}\n(No próximo login será exigida nova senha pessoal de 12+ caracteres.)`
                      );
                      setCopiouResetAdm(true);
                      setTimeout(() => setCopiouResetAdm(false), 2500);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-extrabold text-white"
                  >
                    {copiouResetAdm ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiouResetAdm ? "Copiado p/ WhatsApp!" : "Copiar p/ WhatsApp"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetAdminTarget(null)}
                    className="cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white"
                  >
                    Fechar
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setResetAdminTarget(null)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                    Cancelar (ESC)
                  </button>
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={executarResetSenhaAdmin}
                    className="cursor-pointer rounded-xl bg-amber-600 px-5 py-2 font-extrabold text-white hover:bg-amber-700"
                  >
                    {salvando ? "Aplicando..." : "Confirmar Reset"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Cadastrar Novo Admin / Colaborador */}
      {modalNovoAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                Cadastrar Administrador / Colaborador
              </h3>
              <button type="button" onClick={() => setModalNovoAdmin(false)} className="cursor-pointer p-1">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            {credencialCriada ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                  <p className="font-extrabold">Conta criada com sucesso!</p>
                  <div className="mt-2 space-y-1 rounded-lg border border-emerald-200 bg-white p-3 font-mono text-[11px]">
                    <p><strong>Nome:</strong> {credencialCriada.nome}</p>
                    <p><strong>E-mail:</strong> {credencialCriada.email}</p>
                    <p><strong>Senha Temp.:</strong> {credencialCriada.senha}</p>
                  </div>
                </div>
                <div className="flex justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Acesso Admin Vértice\nE-mail: ${credencialCriada.email}\nSenha temporária: ${credencialCriada.senha}\n(No 1º login será exigida nova senha de 12+ caracteres.)`
                      );
                      setCopiouCred(true);
                      setTimeout(() => setCopiouCred(false), 2500);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EAF2FB] px-3.5 py-2 font-extrabold text-[#1F3F7A]"
                  >
                    {copiouCred ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiouCred ? "Copiado!" : "Copiar p/ WhatsApp"}
                  </button>
                  <button type="button" onClick={() => setModalNovoAdmin(false)} className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white">
                    Fechar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={criarNovoAdmin} className="space-y-3 text-xs">
                <input
                  required
                  value={novoAdminForm.nome}
                  onChange={(e) => setNovoAdminForm({ ...novoAdminForm, nome: e.target.value })}
                  placeholder="Nome Completo *"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  required
                  type="email"
                  value={novoAdminForm.email}
                  onChange={(e) => setNovoAdminForm({ ...novoAdminForm, email: e.target.value })}
                  placeholder="E-mail corporativo *"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  required
                  value={novoAdminForm.cargo}
                  onChange={(e) => setNovoAdminForm({ ...novoAdminForm, cargo: e.target.value })}
                  placeholder="Cargo"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <select
                  value={novoAdminForm.nivel}
                  onChange={(e) =>
                    setNovoAdminForm({ ...novoAdminForm, nivel: e.target.value as "super_admin" | "colaborador" })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold"
                >
                  <option value="colaborador">Colaborador (Financeiro + Comercial)</option>
                  <option value="super_admin">Super Admin (Acesso Total — Sócios)</option>
                </select>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600">Senha Aleatória Temporária (14 chars):</span>
                    <button
                      type="button"
                      onClick={() => setNovoAdminForm({ ...novoAdminForm, senha_temp: gerarSenhaForteAleatoria(14) })}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#1F3F7A]"
                    >
                      <RefreshCw className="h-3 w-3" /> Gerar outra
                    </button>
                  </div>
                  <code className="mt-1.5 block rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-extrabold text-[#1F3F7A]">
                    {novoAdminForm.senha_temp}
                  </code>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalNovoAdmin(false)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold">
                    Cancelar (ESC)
                  </button>
                  <button type="submit" disabled={salvando} className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white">
                    {salvando ? "Criando..." : "Criar Acesso Admin"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
