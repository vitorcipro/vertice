"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ShieldCheck,
  Receipt,
  Wallet,
  CheckCircle2,
  ExternalLink,
  Plus,
  DollarSign,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaAdminProps {
  perfil: any;
  escolaInicial: any;
  alunos: any[];
  planoEscola: any;
  faturasVertice: any[];
  cobrancasFamiliaIniciais: any[];
}

const LEIS_E_DIRETRIZES = [
  {
    titulo: "Resolução CNE/CP nº 1/2026 (D.O.U. 12/11/2026) — IA na Educação",
    resumo:
      "Proteção por etapa escolar (Ed. Infantil e 1º–5º ano sem IA conversacional autônoma), regência humana obrigatória em avaliações e proibição de pontuação social, vigilância biométrica e inferência emocional.",
    url: "https://www.gov.br/mec/pt-br",
  },
  {
    titulo: "Parecer CNE/CP nº 50/2023 & Decretos nº 12.686/2025 e nº 12.773/2025",
    resumo:
      "Obrigatoriedade do Estudo de Caso pedagógico, PAEE (Sala de Recursos/AEE) e PEI coletivo com atualização contínua integrados ao PPP da escola.",
    url: "http://portal.mec.gov.br",
  },
  {
    titulo: "Nota Técnica MEC/SECADI nº 04/2014",
    resumo:
      "Garante que a oferta de AEE, Estudo de Caso e PEI tem caráter pedagógico e NÃO está condicionada à apresentação prévia de laudo médico.",
    url: "http://portal.mec.gov.br",
  },
  {
    titulo: "Lei Brasileira de Inclusão (LBI — Lei nº 13.146/2015) & Lei Berenice Piana (nº 12.764/2012)",
    resumo:
      "Assegura sistema educacional inclusivo em todos os níveis, adaptações razoáveis, tecnologia assistiva e vedação absoluta de recusa de matrícula ou cobrança adicional em razão da deficiência.",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm",
  },
  {
    titulo: "LGPD — Lei nº 13.709/2018 (Art. 14 — Proteção de Crianças e Adolescentes)",
    resumo:
      "Compartilhamento de dados sensíveis, laudos clínicos e imagens de menores depende de consentimento específico dos pais/responsáveis legais, com trilha de auditoria.",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
  },
];

export function EscolaAdministracaoClient({
  perfil,
  escolaInicial,
  alunos,
  planoEscola,
  faturasVertice,
  cobrancasFamiliaIniciais,
}: EscolaAdminProps) {
  const router = useRouter();
  const userTipo = perfil?.tipo || "professor";
  const podeEditar = ["master", "adm", "diretor_escola", "coordenador_escola"].includes(userTipo);
  const escolaId = escolaInicial?.id || perfil?.escola_id || "22222222-2222-2222-2222-222222222201";

  const [aba, setAba] = useState<"dados" | "diretrizes" | "financeiro">("dados");
  const [subFinanceiro, setSubFinanceiro] = useState<"vertice" | "familias">("vertice");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [escolaForm, setEscolaForm] = useState({
    nome: escolaInicial?.nome || perfil?.escola_nome || "Colégio Horizonte Inclusivo",
    rede: escolaInicial?.rede || "privada",
    cnpj: escolaInicial?.cnpj || "",
    cidade: escolaInicial?.cidade || "Jundiaí",
    uf: escolaInicial?.uf || "SP",
    endereco: escolaInicial?.endereco || "",
    telefone: escolaInicial?.telefone || "",
    email_contato: escolaInicial?.email_contato || "",
    diretor_nome: escolaInicial?.diretor_nome || "",
  });

  const [cobrancasFam, setCobrancasFam] = useState<any[]>(cobrancasFamiliaIniciais);
  const [novaCob, setNovaCob] = useState({
    aluno_id: alunos[0]?.id || "",
    competencia: "12/2026",
    descricao: "Repasse Plataforma Vértice — Acompanhamento Inclusivo",
    valor: "29.90",
    vencimento: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function salvarDadosEscola(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase
        .from("escolas_instituicoes")
        .update(escolaForm)
        .eq("id", escolaId);
      if (error) alert(error.message);
      else {
        notify("Dados institucionais da escola atualizados!");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function lancarCobrancaFamilia(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar || !novaCob.aluno_id) return;
    const al = alunos.find((a) => a.id === novaCob.aluno_id);
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_cobrancas_familia")
        .insert({
          escola_id: escolaId,
          aluno_id: novaCob.aluno_id,
          responsavel_nome: al?.responsavel_1 || "Família",
          competencia: novaCob.competencia.trim() || "12/2026",
          descricao: novaCob.descricao.trim(),
          valor: Number(String(novaCob.valor).replace(",", ".")) || 29.9,
          vencimento: novaCob.vencimento,
          status: "pendente",
        })
        .select("*")
        .single();
      if (error) alert(error.message);
      else if (data) {
        setCobrancasFam((prev) => [data, ...prev]);
        notify("Cobrança para a família registrada!");
      }
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarStatusCobrancaFam(id: string, novoStatus: "pago" | "pendente" | "isento") {
    if (!podeEditar) return;
    setCobrancasFam((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: novoStatus } : c))
    );
    const supabase = createVerticeBrowserClient();
    await supabase
      .from("escola_cobrancas_familia")
      .update({
        status: novoStatus,
        pago_em: novoStatus === "pago" ? new Date().toISOString() : null,
      })
      .eq("id", id);
    notify(`Status atualizado para ${novoStatus.toUpperCase()}!`);
  }

  const alunoMap = new Map(alunos.map((a) => [a.id, a]));
  const valorBaseVertice = Number(
    planoEscola?.valor_mensal_base || escolaInicial?.valor_mensal_vertice || 490
  );
  const licencasInclusas = Number(
    planoEscola?.licencas_inclusas || escolaInicial?.licencas_inclusas || 25
  );
  const valorExtra = Number(planoEscola?.valor_licenca_extra || 12);
  const excedente = Math.max(0, alunos.length - licencasInclusas);
  const totalEstimadoVertice = valorBaseVertice + excedente * valorExtra;

  const totalPagoFam = cobrancasFam
    .filter((c) => c.status === "pago")
    .reduce((acc, c) => acc + Number(c.valor || 0), 0);
  const totalPendFam = cobrancasFam
    .filter((c) => c.status === "pendente" || c.status === "atrasado")
    .reduce((acc, c) => acc + Number(c.valor || 0), 0);

  return (
    <div className="mx-auto max-w-[1340px] space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Abas principais (3 abas limpas: Dados | Diretrizes | Financeiro) */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-300">
        {[
          { id: "dados", label: "1. Dados da Escola", icon: Building2 },
          { id: "diretrizes", label: "2. Diretrizes & Leis Vértice", icon: ShieldCheck },
          { id: "financeiro", label: "3. Financeiro", icon: DollarSign },
        ].map((t) => {
          const Icon = t.icon;
          const active = aba === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setAba(t.id as typeof aba)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
                active
                  ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
                  : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#2D6A4F]" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ABA 1: DADOS DA ESCOLA */}
      {aba === "dados" && (
        <form
          onSubmit={salvarDadosEscola}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#1B3A36]">
                Dados Institucionais da Unidade Escolar
              </h2>
              <p className="text-[11px] text-slate-500">
                Cabeçalho exibido nos documentos oficiais (Estudo de Caso, PAEE, PEI e comunicados às famílias).
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10.5px] font-extrabold text-emerald-800 border border-emerald-200">
              {escolaForm.cidade}/{escolaForm.uf}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-700">Nome da Escola *</label>
              <input
                required
                disabled={!podeEditar}
                value={escolaForm.nome}
                onChange={(e) => setEscolaForm({ ...escolaForm, nome: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white focus:border-[#1B3A36] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Rede</label>
              <select
                disabled={!podeEditar}
                value={escolaForm.rede}
                onChange={(e) => setEscolaForm({ ...escolaForm, rede: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold"
              >
                <option value="privada">Rede Privada</option>
                <option value="publica">Rede Pública</option>
                <option value="filantropica">Filantrópica / Comunitária</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">CNPJ</label>
              <input
                disabled={!podeEditar}
                value={escolaForm.cnpj}
                onChange={(e) => setEscolaForm({ ...escolaForm, cnpj: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Diretor(a) / Responsável</label>
              <input
                disabled={!podeEditar}
                value={escolaForm.diretor_nome}
                onChange={(e) => setEscolaForm({ ...escolaForm, diretor_nome: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Telefone</label>
              <input
                disabled={!podeEditar}
                value={escolaForm.telefone}
                onChange={(e) => setEscolaForm({ ...escolaForm, telefone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-700">Endereço Completo</label>
              <input
                disabled={!podeEditar}
                value={escolaForm.endereco}
                onChange={(e) => setEscolaForm({ ...escolaForm, endereco: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Cidade</label>
              <input
                disabled={!podeEditar}
                value={escolaForm.cidade}
                onChange={(e) => setEscolaForm({ ...escolaForm, cidade: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">UF</label>
              <input
                disabled={!podeEditar}
                value={escolaForm.uf}
                onChange={(e) => setEscolaForm({ ...escolaForm, uf: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
            <div className="w-full max-w-md">
              <label className="mb-1 block font-bold text-slate-700">
                E-mail Institucional / Coordenação
              </label>
              <input
                type="email"
                disabled={!podeEditar}
                value={escolaForm.email_contato}
                onChange={(e) => setEscolaForm({ ...escolaForm, email_contato: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none"
              />
            </div>

            {podeEditar && (
              <button
                type="submit"
                disabled={salvando}
                className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white shadow-xs hover:opacity-95"
              >
                {salvando ? "Salvando..." : "Salvar Dados da Escola"}
              </button>
            )}
          </div>
        </form>
      )}

      {/* ABA 2: DIRETRIZES & LEIS VÉRTICE */}
      {aba === "diretrizes" && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-[#1B3A36]">
              Diretrizes Éticas, Governança IA &amp; Marco Legal Vértice
            </h2>
            <p className="text-[11px] text-slate-500">
              Legislação vigente de inclusão escolar, IA na educação e proteção de dados de menores.
            </p>
          </div>
          <div className="space-y-2.5">
            {LEIS_E_DIRETRIZES.map((lei) => (
              <div
                key={lei.titulo}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-4"
              >
                <div className="max-w-3xl space-y-1">
                  <p className="font-extrabold text-[#1B3A36]">{lei.titulo}</p>
                  <p className="text-[11px] leading-relaxed text-slate-600">{lei.resumo}</p>
                </div>
                <a
                  href={lei.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1B3A36] px-3 py-1.5 text-[11px] font-extrabold text-white hover:opacity-95"
                >
                  Consultar <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ABA 3: FINANCEIRO (COM AS DUAS SUB-ABAS DE COBRANÇA DENTRO) */}
      {aba === "financeiro" && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setSubFinanceiro("vertice")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-extrabold transition ${
                subFinanceiro === "vertice"
                  ? "bg-[#1B3A36] text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              Cobrança Vértice → Escola
            </button>
            <button
              type="button"
              onClick={() => setSubFinanceiro("familias")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-extrabold transition ${
                subFinanceiro === "familias"
                  ? "bg-[#1B3A36] text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              Cobrança Escola → Famílias ({cobrancasFam.length})
            </button>
          </div>

          {subFinanceiro === "vertice" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs">
                  <p className="text-[10.5px] font-bold uppercase text-slate-400">Plano Contratado</p>
                  <p className="mt-1 text-lg font-extrabold text-[#1B3A36]">
                    {planoEscola?.nome || "Plano Escola Institucional"}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Equipe escolar ilimitada (Direção, Coordenação, AEE, Professores e Apoio)
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <p className="text-[10.5px] font-bold uppercase text-slate-400">
                    Estudantes Inclusivos Ativos
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#1F3F7A]">
                    {alunos.length} / {licencasInclusas}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Adicional por estudante extra: R$ {valorExtra.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <p className="text-[10.5px] font-bold uppercase text-slate-400">
                    Mensalidade Vértice → Escola
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-800">
                    R$ {totalEstimadoVertice.toFixed(2).replace(".", ",")}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Vencimento todo dia {escolaInicial?.dia_vencimento || 10}
                  </p>
                </div>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                <h3 className="text-sm font-extrabold text-[#1B3A36]">
                  Histórico de Faturas (Vértice → Escola)
                </h3>
                {faturasVertice.length === 0 ? (
                  <div className="rounded-xl bg-emerald-50/50 p-5 text-center text-slate-600">
                    Nenhuma fatura em aberto no momento — período demonstrativo/implantação ativo.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left">
                      <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                        <tr>
                          <th className="px-3.5 py-2.5">Competência</th>
                          <th className="px-3.5 py-2.5">Descrição</th>
                          <th className="px-3.5 py-2.5">Valor</th>
                          <th className="px-3.5 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {faturasVertice.map((f) => (
                          <tr key={f.id}>
                            <td className="px-3.5 py-2.5 font-bold">{f.competencia}</td>
                            <td className="px-3.5 py-2.5">{f.descricao}</td>
                            <td className="px-3.5 py-2.5 font-extrabold">
                              R$ {Number(f.valor_liquido || 0).toFixed(2).replace(".", ",")}
                            </td>
                            <td className="px-3.5 py-2.5 uppercase font-bold">{f.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {subFinanceiro === "familias" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10.5px] font-bold uppercase text-slate-400">
                    Recebido das Famílias
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                    R$ {totalPagoFam.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10.5px] font-bold uppercase text-slate-400">
                    Em Aberto / Pendente
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-800">
                    R$ {totalPendFam.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10.5px] font-bold uppercase text-slate-400">Nota Legal (LBI)</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    A escola não pode cobrar taxa extra obrigatória por deficiência. Use esta aba apenas para gestão opcional de repasse do App Família.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {podeEditar && (
                  <form
                    onSubmit={lancarCobrancaFamilia}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                  >
                    <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                      <Plus className="h-4 w-4 text-[#2D6A4F]" />
                      Lançar Cobrança / Repasse p/ Família
                    </h3>

                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Estudante / Família *</label>
                      <select
                        required
                        value={novaCob.aluno_id}
                        onChange={(e) => setNovaCob({ ...novaCob, aluno_id: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                      >
                        {alunos.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nome} — {a.responsavel_1 || "Família"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-bold text-slate-700">Competência</label>
                        <input
                          value={novaCob.competencia}
                          onChange={(e) => setNovaCob({ ...novaCob, competencia: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold text-slate-700">Valor (R$)</label>
                        <input
                          value={novaCob.valor}
                          onChange={(e) => setNovaCob({ ...novaCob, valor: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Vencimento</label>
                      <input
                        type="date"
                        value={novaCob.vencimento}
                        onChange={(e) => setNovaCob({ ...novaCob, vencimento: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-bold text-slate-700">Descrição</label>
                      <input
                        value={novaCob.descricao}
                        onChange={(e) => setNovaCob({ ...novaCob, descricao: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={salvando}
                      className="w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white"
                    >
                      {salvando ? "Lançando..." : "Registrar Cobrança"}
                    </button>
                  </form>
                )}

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2 space-y-3">
                  <h3 className="text-sm font-extrabold text-[#1B3A36]">
                    Lançamentos Escola → Famílias ({cobrancasFam.length})
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left">
                      <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                        <tr>
                          <th className="px-3.5 py-2.5">Estudante / Família</th>
                          <th className="px-3.5 py-2.5">Comp.</th>
                          <th className="px-3.5 py-2.5">Valor</th>
                          <th className="px-3.5 py-2.5">Status</th>
                          {podeEditar && <th className="px-3.5 py-2.5 text-right">Baixa</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {cobrancasFam.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-3.5 py-6 text-center text-slate-400">
                              Nenhuma cobrança lançada para famílias.
                            </td>
                          </tr>
                        ) : (
                          cobrancasFam.map((c) => {
                            const al = alunoMap.get(c.aluno_id);
                            return (
                              <tr key={c.id} className="hover:bg-slate-50/70">
                                <td className="px-3.5 py-2.5">
                                  <p className="font-extrabold text-[#1B3A36]">
                                    {al?.nome || "Estudante"}
                                  </p>
                                  <p className="text-[10.5px] text-slate-500">
                                    {c.responsavel_nome}
                                    {al?.responsavel_1_parentesco
                                      ? ` (${al.responsavel_1_parentesco})`
                                      : ""}
                                  </p>
                                </td>
                                <td className="px-3.5 py-2.5 font-semibold">{c.competencia}</td>
                                <td className="px-3.5 py-2.5 font-extrabold text-[#1B3A36]">
                                  R$ {Number(c.valor || 0).toFixed(2).replace(".", ",")}
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                      c.status === "pago"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : c.status === "isento"
                                        ? "bg-slate-200 text-slate-700"
                                        : "bg-amber-100 text-amber-900"
                                    }`}
                                  >
                                    {c.status}
                                  </span>
                                </td>
                                {podeEditar && (
                                  <td className="px-3.5 py-2.5 text-right space-x-1">
                                    {c.status !== "pago" && (
                                      <button
                                        type="button"
                                        onClick={() => atualizarStatusCobrancaFam(c.id, "pago")}
                                        className="cursor-pointer rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white"
                                      >
                                        Marcar Pago
                                      </button>
                                    )}
                                    {c.status !== "isento" && (
                                      <button
                                        type="button"
                                        onClick={() => atualizarStatusCobrancaFam(c.id, "isento")}
                                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600"
                                      >
                                        Isentar
                                      </button>
                                    )}
                                  </td>
                                )}
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
