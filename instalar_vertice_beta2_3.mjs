// ============================================================================
// INSTALADOR VÉRTICE — BETA 2.3 (REFINOS FINAIS: PERFIL, MOBILE, ESCOLA & ADMIN)
//
// Cobre todos os 9 itens solicitados:
//   1. Prontuário da Dra. Helena (perfil-crianca-client.tsx): unifica TODAS as
//      abas em uma única barra estilo navegador (Relatos, Atividades & Metas,
//      Jogos, Laudos, Medicações & Receitas, Logs IA e Linha do Tempo) — sem
//      aba #1 vazia nem barras duplicadas.
//   2. Lista de crianças (lista-criancas-client.tsx): botão "PEI" -> "PTI" e
//      remove etiqueta "Coordenador(a) do PEI".
//   3. App da Família (Solicitar Prof.): usa RPC limpa que exclui admins e
//      fundadores (Vitor e Luís) da lista de profissionais disponíveis.
//   4. Mobile da Escola (Profa. Camila / Diretor / AEE / Apoio): corrige
//      roteamento em src/app/mobile/page.tsx para abrir o modo Escola/Professor
//      em vez de redirecionar para o app da Família.
//   5. Administração da Escola: nova aba "3. Financeiro" reunindo as duas
//      sub-abas de cobrança (Vértice->Escola e Escola->Famílias) + visual limpo.
//   6. Painel /admin: adiciona link "Curadoria IA (RAG)" direto na sidebar.
//   7. Catálogo de Planos no /admin: remove tags técnicas dos cards, adiciona
//      "+ Novo Plano", "Arquivar/Restaurar", filtro "Ver Arquivados" e "Excluir".
//   8. Detalhe do Cliente no /admin (Dra. Helena): corrige o card "Metas &
//      Evolução" para destacar o Progresso Médio (54%) sem parecer contraditório.
//   9. Remove "(Cris / Beta Testers)" da opção Cortesia no /admin.
// ============================================================================
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
if (!fs.existsSync(path.join(root, "package.json"))) {
  console.error("ERRO: Execute este script na pasta raiz do projeto.");
  process.exit(1);
}

const files = {
  "src/components/escola/escola-administracao-client.tsx": "\"use client\";\n\nimport { useState } from \"react\";\nimport { useRouter } from \"next/navigation\";\nimport {\n  Building2,\n  ShieldCheck,\n  Receipt,\n  Wallet,\n  CheckCircle2,\n  ExternalLink,\n  Plus,\n  DollarSign,\n} from \"lucide-react\";\nimport { createVerticeBrowserClient } from \"@/lib/vertice-supabase-browser\";\n\n/* eslint-disable @typescript-eslint/no-explicit-any */\ninterface EscolaAdminProps {\n  perfil: any;\n  escolaInicial: any;\n  alunos: any[];\n  planoEscola: any;\n  faturasVertice: any[];\n  cobrancasFamiliaIniciais: any[];\n}\n\nconst LEIS_E_DIRETRIZES = [\n  {\n    titulo: \"Resolução CNE/CP nº 1/2026 (D.O.U. 12/11/2026) — IA na Educação\",\n    resumo:\n      \"Proteção por etapa escolar (Ed. Infantil e 1º–5º ano sem IA conversacional autônoma), regência humana obrigatória em avaliações e proibição de pontuação social, vigilância biométrica e inferência emocional.\",\n    url: \"https://www.gov.br/mec/pt-br\",\n  },\n  {\n    titulo: \"Parecer CNE/CP nº 50/2023 & Decretos nº 12.686/2025 e nº 12.773/2025\",\n    resumo:\n      \"Obrigatoriedade do Estudo de Caso pedagógico, PAEE (Sala de Recursos/AEE) e PEI coletivo com atualização contínua integrados ao PPP da escola.\",\n    url: \"http://portal.mec.gov.br\",\n  },\n  {\n    titulo: \"Nota Técnica MEC/SECADI nº 04/2014\",\n    resumo:\n      \"Garante que a oferta de AEE, Estudo de Caso e PEI tem caráter pedagógico e NÃO está condicionada à apresentação prévia de laudo médico.\",\n    url: \"http://portal.mec.gov.br\",\n  },\n  {\n    titulo: \"Lei Brasileira de Inclusão (LBI — Lei nº 13.146/2015) & Lei Berenice Piana (nº 12.764/2012)\",\n    resumo:\n      \"Assegura sistema educacional inclusivo em todos os níveis, adaptações razoáveis, tecnologia assistiva e vedação absoluta de recusa de matrícula ou cobrança adicional em razão da deficiência.\",\n    url: \"https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm\",\n  },\n  {\n    titulo: \"LGPD — Lei nº 13.709/2018 (Art. 14 — Proteção de Crianças e Adolescentes)\",\n    resumo:\n      \"Compartilhamento de dados sensíveis, laudos clínicos e imagens de menores depende de consentimento específico dos pais/responsáveis legais, com trilha de auditoria.\",\n    url: \"https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm\",\n  },\n];\n\nexport function EscolaAdministracaoClient({\n  perfil,\n  escolaInicial,\n  alunos,\n  planoEscola,\n  faturasVertice,\n  cobrancasFamiliaIniciais,\n}: EscolaAdminProps) {\n  const router = useRouter();\n  const userTipo = perfil?.tipo || \"professor\";\n  const podeEditar = [\"master\", \"adm\", \"diretor_escola\", \"coordenador_escola\"].includes(userTipo);\n  const escolaId = escolaInicial?.id || perfil?.escola_id || \"22222222-2222-2222-2222-222222222201\";\n\n  const [aba, setAba] = useState<\"dados\" | \"diretrizes\" | \"financeiro\">(\"dados\");\n  const [subFinanceiro, setSubFinanceiro] = useState<\"vertice\" | \"familias\">(\"vertice\");\n  const [salvando, setSalvando] = useState(false);\n  const [toast, setToast] = useState<string | null>(null);\n\n  const [escolaForm, setEscolaForm] = useState({\n    nome: escolaInicial?.nome || perfil?.escola_nome || \"Colégio Horizonte Inclusivo\",\n    rede: escolaInicial?.rede || \"privada\",\n    cnpj: escolaInicial?.cnpj || \"\",\n    cidade: escolaInicial?.cidade || \"Jundiaí\",\n    uf: escolaInicial?.uf || \"SP\",\n    endereco: escolaInicial?.endereco || \"\",\n    telefone: escolaInicial?.telefone || \"\",\n    email_contato: escolaInicial?.email_contato || \"\",\n    diretor_nome: escolaInicial?.diretor_nome || \"\",\n  });\n\n  const [cobrancasFam, setCobrancasFam] = useState<any[]>(cobrancasFamiliaIniciais);\n  const [novaCob, setNovaCob] = useState({\n    aluno_id: alunos[0]?.id || \"\",\n    competencia: \"12/2026\",\n    descricao: \"Repasse Plataforma Vértice — Acompanhamento Inclusivo\",\n    valor: \"29.90\",\n    vencimento: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),\n  });\n\n  function notify(msg: string) {\n    setToast(msg);\n    setTimeout(() => setToast(null), 3500);\n  }\n\n  async function salvarDadosEscola(e: React.FormEvent) {\n    e.preventDefault();\n    if (!podeEditar) return;\n    setSalvando(true);\n    try {\n      const supabase = createVerticeBrowserClient();\n      const { error } = await supabase\n        .from(\"escolas_instituicoes\")\n        .update(escolaForm)\n        .eq(\"id\", escolaId);\n      if (error) alert(error.message);\n      else {\n        notify(\"Dados institucionais da escola atualizados!\");\n        router.refresh();\n      }\n    } finally {\n      setSalvando(false);\n    }\n  }\n\n  async function lancarCobrancaFamilia(e: React.FormEvent) {\n    e.preventDefault();\n    if (!podeEditar || !novaCob.aluno_id) return;\n    const al = alunos.find((a) => a.id === novaCob.aluno_id);\n    setSalvando(true);\n    try {\n      const supabase = createVerticeBrowserClient();\n      const { data, error } = await supabase\n        .from(\"escola_cobrancas_familia\")\n        .insert({\n          escola_id: escolaId,\n          aluno_id: novaCob.aluno_id,\n          responsavel_nome: al?.responsavel_1 || \"Família\",\n          competencia: novaCob.competencia.trim() || \"12/2026\",\n          descricao: novaCob.descricao.trim(),\n          valor: Number(String(novaCob.valor).replace(\",\", \".\")) || 29.9,\n          vencimento: novaCob.vencimento,\n          status: \"pendente\",\n        })\n        .select(\"*\")\n        .single();\n      if (error) alert(error.message);\n      else if (data) {\n        setCobrancasFam((prev) => [data, ...prev]);\n        notify(\"Cobrança para a família registrada!\");\n      }\n    } finally {\n      setSalvando(false);\n    }\n  }\n\n  async function atualizarStatusCobrancaFam(id: string, novoStatus: \"pago\" | \"pendente\" | \"isento\") {\n    if (!podeEditar) return;\n    setCobrancasFam((prev) =>\n      prev.map((c) => (c.id === id ? { ...c, status: novoStatus } : c))\n    );\n    const supabase = createVerticeBrowserClient();\n    await supabase\n      .from(\"escola_cobrancas_familia\")\n      .update({\n        status: novoStatus,\n        pago_em: novoStatus === \"pago\" ? new Date().toISOString() : null,\n      })\n      .eq(\"id\", id);\n    notify(`Status atualizado para ${novoStatus.toUpperCase()}!`);\n  }\n\n  const alunoMap = new Map(alunos.map((a) => [a.id, a]));\n  const valorBaseVertice = Number(\n    planoEscola?.valor_mensal_base || escolaInicial?.valor_mensal_vertice || 490\n  );\n  const licencasInclusas = Number(\n    planoEscola?.licencas_inclusas || escolaInicial?.licencas_inclusas || 25\n  );\n  const valorExtra = Number(planoEscola?.valor_licenca_extra || 12);\n  const excedente = Math.max(0, alunos.length - licencasInclusas);\n  const totalEstimadoVertice = valorBaseVertice + excedente * valorExtra;\n\n  const totalPagoFam = cobrancasFam\n    .filter((c) => c.status === \"pago\")\n    .reduce((acc, c) => acc + Number(c.valor || 0), 0);\n  const totalPendFam = cobrancasFam\n    .filter((c) => c.status === \"pendente\" || c.status === \"atrasado\")\n    .reduce((acc, c) => acc + Number(c.valor || 0), 0);\n\n  return (\n    <div className=\"mx-auto max-w-[1340px] space-y-5 text-xs\">\n      {toast && (\n        <div className=\"fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl\">\n          <CheckCircle2 className=\"h-4 w-4\" />\n          {toast}\n        </div>\n      )}\n\n      {/* Abas principais (3 abas limpas: Dados | Diretrizes | Financeiro) */}\n      <div className=\"flex flex-wrap gap-1.5 border-b border-slate-300\">\n        {[\n          { id: \"dados\", label: \"1. Dados da Escola\", icon: Building2 },\n          { id: \"diretrizes\", label: \"2. Diretrizes & Leis Vértice\", icon: ShieldCheck },\n          { id: \"financeiro\", label: \"3. Financeiro\", icon: DollarSign },\n        ].map((t) => {\n          const Icon = t.icon;\n          const active = aba === t.id;\n          return (\n            <button\n              key={t.id}\n              type=\"button\"\n              onClick={() => setAba(t.id as typeof aba)}\n              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${\n                active\n                  ? \"border-slate-300 bg-white text-[#1B3A36] shadow-2xs\"\n                  : \"border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70\"\n              }`}\n            >\n              <Icon className=\"h-3.5 w-3.5 text-[#2D6A4F]\" />\n              {t.label}\n            </button>\n          );\n        })}\n      </div>\n\n      {/* ABA 1: DADOS DA ESCOLA */}\n      {aba === \"dados\" && (\n        <form\n          onSubmit={salvarDadosEscola}\n          className=\"space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs\"\n        >\n          <div className=\"flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3\">\n            <div>\n              <h2 className=\"text-base font-extrabold text-[#1B3A36]\">\n                Dados Institucionais da Unidade Escolar\n              </h2>\n              <p className=\"text-[11px] text-slate-500\">\n                Cabeçalho exibido nos documentos oficiais (Estudo de Caso, PAEE, PEI e comunicados às famílias).\n              </p>\n            </div>\n            <span className=\"rounded-full bg-emerald-50 px-3 py-1 text-[10.5px] font-extrabold text-emerald-800 border border-emerald-200\">\n              {escolaForm.cidade}/{escolaForm.uf}\n            </span>\n          </div>\n\n          <div className=\"grid grid-cols-1 gap-3.5 sm:grid-cols-3\">\n            <div className=\"sm:col-span-2\">\n              <label className=\"mb-1 block font-bold text-slate-700\">Nome da Escola *</label>\n              <input\n                required\n                disabled={!podeEditar}\n                value={escolaForm.nome}\n                onChange={(e) => setEscolaForm({ ...escolaForm, nome: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white focus:border-[#1B3A36] outline-none\"\n              />\n            </div>\n            <div>\n              <label className=\"mb-1 block font-bold text-slate-700\">Rede</label>\n              <select\n                disabled={!podeEditar}\n                value={escolaForm.rede}\n                onChange={(e) => setEscolaForm({ ...escolaForm, rede: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold\"\n              >\n                <option value=\"privada\">Rede Privada</option>\n                <option value=\"publica\">Rede Pública</option>\n                <option value=\"filantropica\">Filantrópica / Comunitária</option>\n              </select>\n            </div>\n          </div>\n\n          <div className=\"grid grid-cols-1 gap-3.5 sm:grid-cols-3\">\n            <div>\n              <label className=\"mb-1 block font-bold text-slate-700\">CNPJ</label>\n              <input\n                disabled={!podeEditar}\n                value={escolaForm.cnpj}\n                onChange={(e) => setEscolaForm({ ...escolaForm, cnpj: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n            <div>\n              <label className=\"mb-1 block font-bold text-slate-700\">Diretor(a) / Responsável</label>\n              <input\n                disabled={!podeEditar}\n                value={escolaForm.diretor_nome}\n                onChange={(e) => setEscolaForm({ ...escolaForm, diretor_nome: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n            <div>\n              <label className=\"mb-1 block font-bold text-slate-700\">Telefone</label>\n              <input\n                disabled={!podeEditar}\n                value={escolaForm.telefone}\n                onChange={(e) => setEscolaForm({ ...escolaForm, telefone: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n          </div>\n\n          <div className=\"grid grid-cols-1 gap-3.5 sm:grid-cols-4\">\n            <div className=\"sm:col-span-2\">\n              <label className=\"mb-1 block font-bold text-slate-700\">Endereço Completo</label>\n              <input\n                disabled={!podeEditar}\n                value={escolaForm.endereco}\n                onChange={(e) => setEscolaForm({ ...escolaForm, endereco: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n            <div>\n              <label className=\"mb-1 block font-bold text-slate-700\">Cidade</label>\n              <input\n                disabled={!podeEditar}\n                value={escolaForm.cidade}\n                onChange={(e) => setEscolaForm({ ...escolaForm, cidade: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n            <div>\n              <label className=\"mb-1 block font-bold text-slate-700\">UF</label>\n              <input\n                disabled={!podeEditar}\n                value={escolaForm.uf}\n                onChange={(e) => setEscolaForm({ ...escolaForm, uf: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n          </div>\n\n          <div className=\"flex flex-wrap items-end justify-between gap-3 pt-1\">\n            <div className=\"w-full max-w-md\">\n              <label className=\"mb-1 block font-bold text-slate-700\">\n                E-mail Institucional / Coordenação\n              </label>\n              <input\n                type=\"email\"\n                disabled={!podeEditar}\n                value={escolaForm.email_contato}\n                onChange={(e) => setEscolaForm({ ...escolaForm, email_contato: e.target.value })}\n                className=\"w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 focus:bg-white outline-none\"\n              />\n            </div>\n\n            {podeEditar && (\n              <button\n                type=\"submit\"\n                disabled={salvando}\n                className=\"cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2.5 font-extrabold text-white shadow-xs hover:opacity-95\"\n              >\n                {salvando ? \"Salvando...\" : \"Salvar Dados da Escola\"}\n              </button>\n            )}\n          </div>\n        </form>\n      )}\n\n      {/* ABA 2: DIRETRIZES & LEIS VÉRTICE */}\n      {aba === \"diretrizes\" && (\n        <section className=\"space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs\">\n          <div className=\"border-b border-slate-100 pb-3\">\n            <h2 className=\"text-base font-extrabold text-[#1B3A36]\">\n              Diretrizes Éticas, Governança IA &amp; Marco Legal Vértice\n            </h2>\n            <p className=\"text-[11px] text-slate-500\">\n              Legislação vigente de inclusão escolar, IA na educação e proteção de dados de menores.\n            </p>\n          </div>\n          <div className=\"space-y-2.5\">\n            {LEIS_E_DIRETRIZES.map((lei) => (\n              <div\n                key={lei.titulo}\n                className=\"flex flex-wrap items-start justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-4\"\n              >\n                <div className=\"max-w-3xl space-y-1\">\n                  <p className=\"font-extrabold text-[#1B3A36]\">{lei.titulo}</p>\n                  <p className=\"text-[11px] leading-relaxed text-slate-600\">{lei.resumo}</p>\n                </div>\n                <a\n                  href={lei.url}\n                  target=\"_blank\"\n                  rel=\"noopener noreferrer\"\n                  className=\"inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1B3A36] px-3 py-1.5 text-[11px] font-extrabold text-white hover:opacity-95\"\n                >\n                  Consultar <ExternalLink className=\"h-3 w-3\" />\n                </a>\n              </div>\n            ))}\n          </div>\n        </section>\n      )}\n\n      {/* ABA 3: FINANCEIRO (COM AS DUAS SUB-ABAS DE COBRANÇA DENTRO) */}\n      {aba === \"financeiro\" && (\n        <div className=\"space-y-4\">\n          <div className=\"inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs\">\n            <button\n              type=\"button\"\n              onClick={() => setSubFinanceiro(\"vertice\")}\n              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-extrabold transition ${\n                subFinanceiro === \"vertice\"\n                  ? \"bg-[#1B3A36] text-white shadow-2xs\"\n                  : \"text-slate-600 hover:bg-slate-100\"\n              }`}\n            >\n              <Receipt className=\"h-3.5 w-3.5\" />\n              Cobrança Vértice → Escola\n            </button>\n            <button\n              type=\"button\"\n              onClick={() => setSubFinanceiro(\"familias\")}\n              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-extrabold transition ${\n                subFinanceiro === \"familias\"\n                  ? \"bg-[#1B3A36] text-white shadow-2xs\"\n                  : \"text-slate-600 hover:bg-slate-100\"\n              }`}\n            >\n              <Wallet className=\"h-3.5 w-3.5\" />\n              Cobrança Escola → Famílias ({cobrancasFam.length})\n            </button>\n          </div>\n\n          {subFinanceiro === \"vertice\" && (\n            <div className=\"space-y-4\">\n              <div className=\"grid grid-cols-1 gap-4 sm:grid-cols-3\">\n                <div className=\"rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xs\">\n                  <p className=\"text-[10.5px] font-bold uppercase text-slate-400\">Plano Contratado</p>\n                  <p className=\"mt-1 text-lg font-extrabold text-[#1B3A36]\">\n                    {planoEscola?.nome || \"Plano Escola Institucional\"}\n                  </p>\n                  <p className=\"mt-1 text-[11px] text-slate-500\">\n                    Equipe escolar ilimitada (Direção, Coordenação, AEE, Professores e Apoio)\n                  </p>\n                </div>\n                <div className=\"rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs\">\n                  <p className=\"text-[10.5px] font-bold uppercase text-slate-400\">\n                    Estudantes Inclusivos Ativos\n                  </p>\n                  <p className=\"mt-1 text-2xl font-extrabold text-[#1F3F7A]\">\n                    {alunos.length} / {licencasInclusas}\n                  </p>\n                  <p className=\"mt-1 text-[11px] text-slate-500\">\n                    Adicional por estudante extra: R$ {valorExtra.toFixed(2).replace(\".\", \",\")}\n                  </p>\n                </div>\n                <div className=\"rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs\">\n                  <p className=\"text-[10.5px] font-bold uppercase text-slate-400\">\n                    Mensalidade Vértice → Escola\n                  </p>\n                  <p className=\"mt-1 text-2xl font-extrabold text-emerald-800\">\n                    R$ {totalEstimadoVertice.toFixed(2).replace(\".\", \",\")}\n                  </p>\n                  <p className=\"mt-1 text-[11px] text-slate-500\">\n                    Vencimento todo dia {escolaInicial?.dia_vencimento || 10}\n                  </p>\n                </div>\n              </div>\n\n              <section className=\"rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3\">\n                <h3 className=\"text-sm font-extrabold text-[#1B3A36]\">\n                  Histórico de Faturas (Vértice → Escola)\n                </h3>\n                {faturasVertice.length === 0 ? (\n                  <div className=\"rounded-xl bg-emerald-50/50 p-5 text-center text-slate-600\">\n                    Nenhuma fatura em aberto no momento — período demonstrativo/implantação ativo.\n                  </div>\n                ) : (\n                  <div className=\"overflow-x-auto rounded-xl border border-slate-200\">\n                    <table className=\"w-full text-left\">\n                      <thead className=\"border-b border-slate-200 bg-slate-50 uppercase text-slate-500\">\n                        <tr>\n                          <th className=\"px-3.5 py-2.5\">Competência</th>\n                          <th className=\"px-3.5 py-2.5\">Descrição</th>\n                          <th className=\"px-3.5 py-2.5\">Valor</th>\n                          <th className=\"px-3.5 py-2.5\">Status</th>\n                        </tr>\n                      </thead>\n                      <tbody className=\"divide-y divide-slate-100\">\n                        {faturasVertice.map((f) => (\n                          <tr key={f.id}>\n                            <td className=\"px-3.5 py-2.5 font-bold\">{f.competencia}</td>\n                            <td className=\"px-3.5 py-2.5\">{f.descricao}</td>\n                            <td className=\"px-3.5 py-2.5 font-extrabold\">\n                              R$ {Number(f.valor_liquido || 0).toFixed(2).replace(\".\", \",\")}\n                            </td>\n                            <td className=\"px-3.5 py-2.5 uppercase font-bold\">{f.status}</td>\n                          </tr>\n                        ))}\n                      </tbody>\n                    </table>\n                  </div>\n                )}\n              </section>\n            </div>\n          )}\n\n          {subFinanceiro === \"familias\" && (\n            <div className=\"space-y-4\">\n              <div className=\"grid grid-cols-1 gap-4 sm:grid-cols-3\">\n                <div className=\"rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs\">\n                  <p className=\"text-[10.5px] font-bold uppercase text-slate-400\">\n                    Recebido das Famílias\n                  </p>\n                  <p className=\"mt-1 text-2xl font-extrabold text-emerald-700\">\n                    R$ {totalPagoFam.toFixed(2).replace(\".\", \",\")}\n                  </p>\n                </div>\n                <div className=\"rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs\">\n                  <p className=\"text-[10.5px] font-bold uppercase text-slate-400\">\n                    Em Aberto / Pendente\n                  </p>\n                  <p className=\"mt-1 text-2xl font-extrabold text-amber-800\">\n                    R$ {totalPendFam.toFixed(2).replace(\".\", \",\")}\n                  </p>\n                </div>\n                <div className=\"rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs\">\n                  <p className=\"text-[10.5px] font-bold uppercase text-slate-400\">Nota Legal (LBI)</p>\n                  <p className=\"mt-1 text-[11px] leading-relaxed text-slate-600\">\n                    A escola não pode cobrar taxa extra obrigatória por deficiência. Use esta aba apenas para gestão opcional de repasse do App Família.\n                  </p>\n                </div>\n              </div>\n\n              <div className=\"grid grid-cols-1 gap-5 lg:grid-cols-3\">\n                {podeEditar && (\n                  <form\n                    onSubmit={lancarCobrancaFamilia}\n                    className=\"space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs\"\n                  >\n                    <h3 className=\"flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]\">\n                      <Plus className=\"h-4 w-4 text-[#2D6A4F]\" />\n                      Lançar Cobrança / Repasse p/ Família\n                    </h3>\n\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Estudante / Família *</label>\n                      <select\n                        required\n                        value={novaCob.aluno_id}\n                        onChange={(e) => setNovaCob({ ...novaCob, aluno_id: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold\"\n                      >\n                        {alunos.map((a) => (\n                          <option key={a.id} value={a.id}>\n                            {a.nome} — {a.responsavel_1 || \"Família\"}\n                          </option>\n                        ))}\n                      </select>\n                    </div>\n\n                    <div className=\"grid grid-cols-2 gap-2\">\n                      <div>\n                        <label className=\"mb-1 block font-bold text-slate-700\">Competência</label>\n                        <input\n                          value={novaCob.competencia}\n                          onChange={(e) => setNovaCob({ ...novaCob, competencia: e.target.value })}\n                          className=\"w-full rounded-xl border border-slate-200 px-3 py-2\"\n                        />\n                      </div>\n                      <div>\n                        <label className=\"mb-1 block font-bold text-slate-700\">Valor (R$)</label>\n                        <input\n                          value={novaCob.valor}\n                          onChange={(e) => setNovaCob({ ...novaCob, valor: e.target.value })}\n                          className=\"w-full rounded-xl border border-slate-200 px-3 py-2\"\n                        />\n                      </div>\n                    </div>\n\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Vencimento</label>\n                      <input\n                        type=\"date\"\n                        value={novaCob.vencimento}\n                        onChange={(e) => setNovaCob({ ...novaCob, vencimento: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 px-3 py-2\"\n                      />\n                    </div>\n\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Descrição</label>\n                      <input\n                        value={novaCob.descricao}\n                        onChange={(e) => setNovaCob({ ...novaCob, descricao: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 px-3 py-2\"\n                      />\n                    </div>\n\n                    <button\n                      type=\"submit\"\n                      disabled={salvando}\n                      className=\"w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white\"\n                    >\n                      {salvando ? \"Lançando...\" : \"Registrar Cobrança\"}\n                    </button>\n                  </form>\n                )}\n\n                <section className=\"rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2 space-y-3\">\n                  <h3 className=\"text-sm font-extrabold text-[#1B3A36]\">\n                    Lançamentos Escola → Famílias ({cobrancasFam.length})\n                  </h3>\n                  <div className=\"overflow-x-auto rounded-xl border border-slate-200\">\n                    <table className=\"w-full text-left\">\n                      <thead className=\"border-b border-slate-200 bg-slate-50 uppercase text-slate-500\">\n                        <tr>\n                          <th className=\"px-3.5 py-2.5\">Estudante / Família</th>\n                          <th className=\"px-3.5 py-2.5\">Comp.</th>\n                          <th className=\"px-3.5 py-2.5\">Valor</th>\n                          <th className=\"px-3.5 py-2.5\">Status</th>\n                          {podeEditar && <th className=\"px-3.5 py-2.5 text-right\">Baixa</th>}\n                        </tr>\n                      </thead>\n                      <tbody className=\"divide-y divide-slate-100\">\n                        {cobrancasFam.length === 0 ? (\n                          <tr>\n                            <td colSpan={5} className=\"px-3.5 py-6 text-center text-slate-400\">\n                              Nenhuma cobrança lançada para famílias.\n                            </td>\n                          </tr>\n                        ) : (\n                          cobrancasFam.map((c) => {\n                            const al = alunoMap.get(c.aluno_id);\n                            return (\n                              <tr key={c.id} className=\"hover:bg-slate-50/70\">\n                                <td className=\"px-3.5 py-2.5\">\n                                  <p className=\"font-extrabold text-[#1B3A36]\">\n                                    {al?.nome || \"Estudante\"}\n                                  </p>\n                                  <p className=\"text-[10.5px] text-slate-500\">\n                                    {c.responsavel_nome}\n                                    {al?.responsavel_1_parentesco\n                                      ? ` (${al.responsavel_1_parentesco})`\n                                      : \"\"}\n                                  </p>\n                                </td>\n                                <td className=\"px-3.5 py-2.5 font-semibold\">{c.competencia}</td>\n                                <td className=\"px-3.5 py-2.5 font-extrabold text-[#1B3A36]\">\n                                  R$ {Number(c.valor || 0).toFixed(2).replace(\".\", \",\")}\n                                </td>\n                                <td className=\"px-3.5 py-2.5\">\n                                  <span\n                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${\n                                      c.status === \"pago\"\n                                        ? \"bg-emerald-100 text-emerald-800\"\n                                        : c.status === \"isento\"\n                                        ? \"bg-slate-200 text-slate-700\"\n                                        : \"bg-amber-100 text-amber-900\"\n                                    }`}\n                                  >\n                                    {c.status}\n                                  </span>\n                                </td>\n                                {podeEditar && (\n                                  <td className=\"px-3.5 py-2.5 text-right space-x-1\">\n                                    {c.status !== \"pago\" && (\n                                      <button\n                                        type=\"button\"\n                                        onClick={() => atualizarStatusCobrancaFam(c.id, \"pago\")}\n                                        className=\"cursor-pointer rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white\"\n                                      >\n                                        Marcar Pago\n                                      </button>\n                                    )}\n                                    {c.status !== \"isento\" && (\n                                      <button\n                                        type=\"button\"\n                                        onClick={() => atualizarStatusCobrancaFam(c.id, \"isento\")}\n                                        className=\"cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600\"\n                                      >\n                                        Isentar\n                                      </button>\n                                    )}\n                                  </td>\n                                )}\n                              </tr>\n                            );\n                          })\n                        )}\n                      </tbody>\n                    </table>\n                  </div>\n                </section>\n              </div>\n            </div>\n          )}\n        </div>\n      )}\n    </div>\n  );\n}\n"
};
const S = {
  "oldMobMetaArr": "  const metaTipoMobSeguro = [\n    \"pai\",\n    \"professor\",\n    \"profissional\",\n    \"profissional_apoio\",\n    \"terapeuta\",\n    \"aluno\",\n  ].includes(metaTipoMob)",
  "newMobMetaArr": "  const metaTipoMobSeguro = [\n    \"pai\",\n    \"diretor_escola\",\n    \"coordenador_escola\",\n    \"professor_aee\",\n    \"professor\",\n    \"apoio_escolar\",\n    \"profissional\",\n    \"profissional_apoio\",\n    \"terapeuta\",\n    \"aluno\",\n  ].includes(metaTipoMob)",
  "oldMobInitRole": "  const initialRole: \"pai\" | \"professor\" | \"aluno\" | \"profissional\" =\n    userTipo === \"aluno\"\n      ? \"aluno\"\n      : userTipo === \"professor\"\n      ? \"professor\"\n      : userTipo === \"profissional\" || userTipo === \"profissional_apoio\" || userTipo === \"terapeuta\"\n      ? \"profissional\"\n      : \"pai\";",
  "newMobInitRole": "  const initialRole: \"pai\" | \"professor\" | \"aluno\" | \"profissional\" =\n    userTipo === \"aluno\"\n      ? \"aluno\"\n      : [\"diretor_escola\", \"coordenador_escola\", \"professor_aee\", \"professor\", \"apoio_escolar\"].includes(userTipo)\n      ? \"professor\"\n      : userTipo === \"profissional\" || userTipo === \"profissional_apoio\" || userTipo === \"terapeuta\"\n      ? \"profissional\"\n      : \"pai\";",
  "oldMobAlunosOrder": ".order(\"nome\", { ascending: true }),\n    supabase\n      .from(\"jogos_atribuidos\")",
  "newMobAlunosOrder": ".eq(\"arquivado\", false)\n      .order(\"nome\", { ascending: true }),\n    supabase\n      .from(\"jogos_atribuidos\")",
  "oldCodVincRpc": "supabase.rpc(\"listar_profissionais_responsaveis\"),",
  "newCodVincRpc": "supabase.rpc(\"vertice_listar_profissionais_catalogo\"),",
  "oldCodVincLabel": "Escolher Profissional Responsável",
  "newCodVincLabel": "Escolher Profissional Clínico",
  "oldListaCoord": "{isCoord ? \"Coordenador(a) do PEI\" : espLabel}",
  "newListaCoord": "{isCoord ? \"Acompanhamento Clínico\" : espLabel}",
  "oldAdminCoord": "if (p === \"profissional\" || p === \"profissional_responsavel\") return \"Coordenador(a) do PEI\";",
  "newAdminCoord": "if (p === \"profissional\" || p === \"profissional_responsavel\") return \"Profissional Clínico\";",
  "oldPlanoCoord": "como Coordenador(a) do PEI.",
  "newPlanoCoord": "no seu Consultório / Clínica (PTI).",
  "oldClienteKpi": "              <p className=\"mt-1 text-2xl font-extrabold text-emerald-800\">\n                {m.cumpridas_80_mais ?? 0} / {m.total_estipuladas ?? 0}{\" \"}\n                <span className=\"text-sm font-bold\">({taxaMetas}%)</span>\n              </p>\n              <p className=\"mt-1 text-[11px] text-emerald-800\">\n                Progresso médio dos alunos: <strong>{m.progresso_medio_alunos ?? 0}%</strong>\n              </p>",
  "newClienteKpi": "              <p className=\"mt-1 text-2xl font-extrabold text-emerald-800\">\n                {m.progresso_medio_alunos ?? 0}%{\" \"}\n                <span className=\"text-xs font-bold text-emerald-700\">progresso médio</span>\n              </p>\n              <p className=\"mt-1 text-[11px] text-emerald-800\">\n                <strong>{m.cumpridas_80_mais ?? 0}</strong> de <strong>{m.total_estipuladas ?? 0}</strong> metas concluídas (≥80%) • {taxaMetas}% concl.\n              </p>",
  "oldCortesiaOpt": "<option value=\"cortesia\">Cortesia (Cris / Beta Testers)</option>",
  "newCortesiaOpt": "<option value=\"cortesia\">Cortesia</option>",
  "oldAnualOpt": "<option value=\"anual\">1 Ano Grátis (Beta Tester)</option>",
  "newAnualOpt": "<option value=\"anual\">1 Ano Grátis</option>",
  "oldMotivoPh": "placeholder=\"Motivo (ex.: Parceira fundadora Cris / Beta tester)\"",
  "newMotivoPh": "placeholder=\"Motivo da cortesia (ex.: Parceria institucional / Piloto)\"",
  "oldAdminSidebarNavEnd": "            })}\n          </nav>\n        </div>",
  "newAdminSidebarNavEnd": "            })}\n            <a\n              href=\"/admin/curadoria-ia\"\n              className=\"mt-2 flex items-center justify-between rounded-r-xl border border-amber-400/35 bg-amber-400/15 py-2.5 pl-5 pr-3 text-left text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25\"\n            >\n              <span>✨ Curadoria IA (RAG)</span>\n              <span className=\"rounded-md bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold text-[#1F3F7A]\">\n                CNE\n              </span>\n            </a>\n          </nav>\n        </div>",
  "oldAdminStateAnchor": "  const [salvando, setSalvando] = useState(false);",
  "newAdminStateAnchor": "  const [salvando, setSalvando] = useState(false);\n  const [mostrarArquivadosPlanos, setMostrarArquivadosPlanos] = useState(false);\n  const [modalNovoPlano, setModalNovoPlano] = useState(false);\n  const [novoPlanoForm, setNovoPlanoForm] = useState({\n    nome: \"\",\n    valor_mensal_base: \"97\",\n    licencas_inclusas: \"5\",\n    valor_licenca_extra: \"14.90\",\n    dias_trial: \"7\",\n    visivel_venda: true,\n  });",
  "oldAdminSairFn": "  async function handleSair() {",
  "newAdminSairFn": "  async function criarNovoPlano(e: React.FormEvent) {\n    e.preventDefault();\n    if (!isSuper || !novoPlanoForm.nome.trim()) return;\n    setSalvando(true);\n    try {\n      const slug = novoPlanoForm.nome\n        .normalize(\"NFD\")\n        .replace(/[\\u0300-\\u036f]/g, \"\")\n        .toLowerCase()\n        .replace(/[^a-z0-9]+/g, \"_\")\n        .replace(/^_|_$/g, \"\")\n        .slice(0, 32);\n      const codigoAuto = `${slug || \"plano\"}_${Date.now().toString().slice(-4)}`;\n      const supabase = createVerticeBrowserClient();\n      const { data, error } = await supabase\n        .from(\"planos_saas\")\n        .insert({\n          codigo: codigoAuto,\n          nome: novoPlanoForm.nome.trim(),\n          valor_mensal_base: Number(String(novoPlanoForm.valor_mensal_base).replace(\",\", \".\")) || 0,\n          licencas_inclusas: Number(novoPlanoForm.licencas_inclusas) || 0,\n          valor_licenca_extra: Number(String(novoPlanoForm.valor_licenca_extra).replace(\",\", \".\")) || 0,\n          dias_trial: Number(novoPlanoForm.dias_trial) || 0,\n          visivel_venda: Boolean(novoPlanoForm.visivel_venda),\n          arquivado: false,\n        })\n        .select(\"*\")\n        .single();\n      if (error) {\n        alert(\"Erro ao criar plano: \" + error.message);\n        return;\n      }\n      if (data) setPlanos((prev) => [...prev, data]);\n      setModalNovoPlano(false);\n      setNovoPlanoForm({\n        nome: \"\",\n        valor_mensal_base: \"97\",\n        licencas_inclusas: \"5\",\n        valor_licenca_extra: \"14.90\",\n        dias_trial: \"7\",\n        visivel_venda: true,\n      });\n      setToast(\"Novo plano adicionado ao catálogo!\");\n      setTimeout(() => setToast(null), 3500);\n    } finally {\n      setSalvando(false);\n    }\n  }\n\n  async function alternarArquivarPlano(pl: any) {\n    if (!isSuper) return;\n    const novoArq = !Boolean(pl.arquivado);\n    const novaVis = novoArq ? false : pl.visivel_venda;\n    setPlanos((prev) =>\n      prev.map((x) => (x.id === pl.id ? { ...x, arquivado: novoArq, visivel_venda: novaVis } : x))\n    );\n    const supabase = createVerticeBrowserClient();\n    const { error } = await supabase\n      .from(\"planos_saas\")\n      .update({ arquivado: novoArq, visivel_venda: novaVis })\n      .eq(\"id\", pl.id);\n    if (error) {\n      alert(\"Erro ao arquivar/restaurar plano: \" + error.message);\n    } else {\n      setToast(novoArq ? \"Plano arquivado e ocultado do catálogo ativo.\" : \"Plano restaurado!\");\n      setTimeout(() => setToast(null), 3000);\n    }\n  }\n\n  async function excluirPlano(pl: any) {\n    if (!isSuper) return;\n    if (!confirm(`Excluir permanentemente o plano \"${pl.nome}\"? Se houver clientes vinculados, prefira Arquivar.`)) {\n      return;\n    }\n    const supabase = createVerticeBrowserClient();\n    const { error } = await supabase.from(\"planos_saas\").delete().eq(\"id\", pl.id);\n    if (error) {\n      alert(\"Não foi possível excluir (pode haver assinaturas vinculadas). Use 'Arquivar': \" + error.message);\n      return;\n    }\n    setPlanos((prev) => prev.filter((x) => x.id !== pl.id));\n    setToast(\"Plano excluído do catálogo.\");\n    setTimeout(() => setToast(null), 3000);\n  }\n\n  async function handleSair() {",
  "oldAdminPlanosHeader": "              {/* Planos */}\n              <section className=\"space-y-3\">\n                <h2 className=\"text-sm font-extrabold text-[#1F3F7A]\">\n                  Catálogo de Planos &amp; Preços\n                </h2>\n                <div className=\"grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4\">\n                  {planos.map((pl) => {",
  "newAdminPlanosHeader": "              {/* Planos */}\n              <section className=\"space-y-3\">\n                <div className=\"flex flex-wrap items-center justify-between gap-2\">\n                  <div>\n                    <h2 className=\"text-sm font-extrabold text-[#1F3F7A]\">\n                      Catálogo de Planos &amp; Preços\n                    </h2>\n                    <p className=\"text-[11px] text-slate-500\">\n                      Crie, edite, pause vendas ou arquive planos antigos sem poluir a lista ativa.\n                    </p>\n                  </div>\n                  <div className=\"flex flex-wrap items-center gap-2\">\n                    <button\n                      type=\"button\"\n                      onClick={() => setMostrarArquivadosPlanos((v) => !v)}\n                      className=\"cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50\"\n                    >\n                      {mostrarArquivadosPlanos\n                        ? \"Ocultar Arquivados\"\n                        : `Ver Arquivados (${planos.filter((x) => Boolean(x.arquivado)).length})`}\n                    </button>\n                    {isSuper && (\n                      <button\n                        type=\"button\"\n                        onClick={() => setModalNovoPlano(true)}\n                        className=\"cursor-pointer rounded-xl bg-[#1F3F7A] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:opacity-95\"\n                      >\n                        + Novo Plano\n                      </button>\n                    )}\n                  </div>\n                </div>\n\n                {modalNovoPlano && isSuper && (\n                  <form\n                    onSubmit={criarNovoPlano}\n                    className=\"grid grid-cols-1 gap-3 rounded-2xl border-2 border-[#5A94D4]/45 bg-[#EAF2FB]/45 p-4 text-xs sm:grid-cols-6\"\n                  >\n                    <div className=\"sm:col-span-2\">\n                      <label className=\"mb-1 block font-bold text-[#1F3F7A]\">Nome do Plano *</label>\n                      <input\n                        required\n                        value={novoPlanoForm.nome}\n                        onChange={(e) => setNovoPlanoForm({ ...novoPlanoForm, nome: e.target.value })}\n                        placeholder=\"Ex.: Clínica Pro (até 25 pacientes)\"\n                        className=\"w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Mensal (R$)</label>\n                      <input\n                        type=\"number\"\n                        step=\"0.01\"\n                        value={novoPlanoForm.valor_mensal_base}\n                        onChange={(e) => setNovoPlanoForm({ ...novoPlanoForm, valor_mensal_base: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Licenças</label>\n                      <input\n                        type=\"number\"\n                        value={novoPlanoForm.licencas_inclusas}\n                        onChange={(e) => setNovoPlanoForm({ ...novoPlanoForm, licencas_inclusas: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Extra (R$)</label>\n                      <input\n                        type=\"number\"\n                        step=\"0.01\"\n                        value={novoPlanoForm.valor_licenca_extra}\n                        onChange={(e) => setNovoPlanoForm({ ...novoPlanoForm, valor_licenca_extra: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2\"\n                      />\n                    </div>\n                    <div>\n                      <label className=\"mb-1 block font-bold text-slate-700\">Trial (dias)</label>\n                      <input\n                        type=\"number\"\n                        value={novoPlanoForm.dias_trial}\n                        onChange={(e) => setNovoPlanoForm({ ...novoPlanoForm, dias_trial: e.target.value })}\n                        className=\"w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2\"\n                      />\n                    </div>\n                    <div className=\"flex items-center justify-between gap-2 sm:col-span-6\">\n                      <label className=\"flex items-center gap-1.5 font-bold text-[#1F3F7A]\">\n                        <input\n                          type=\"checkbox\"\n                          checked={novoPlanoForm.visivel_venda}\n                          onChange={(e) => setNovoPlanoForm({ ...novoPlanoForm, visivel_venda: e.target.checked })}\n                          className=\"accent-[#1F3F7A]\"\n                        />\n                        Visível para venda imediatamente\n                      </label>\n                      <div className=\"flex gap-2\">\n                        <button\n                          type=\"button\"\n                          onClick={() => setModalNovoPlano(false)}\n                          className=\"cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 font-bold text-slate-600\"\n                        >\n                          Cancelar\n                        </button>\n                        <button\n                          type=\"submit\"\n                          disabled={salvando}\n                          className=\"cursor-pointer rounded-xl bg-[#1F3F7A] px-4 py-1.5 font-extrabold text-white\"\n                        >\n                          {salvando ? \"Salvando...\" : \"Criar Plano\"}\n                        </button>\n                      </div>\n                    </div>\n                  </form>\n                )}\n\n                <div className=\"grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4\">\n                  {planos\n                    .filter((pl) => (mostrarArquivadosPlanos ? true : !Boolean(pl.arquivado)))\n                    .map((pl) => {",
  "oldAdminPlanoTag": "                        <span className=\"rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]\">\n                          {pl.codigo}\n                        </span>",
  "newAdminPlanoTag": "                        <span\n                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${\n                            pl.arquivado\n                              ? \"bg-slate-200 text-slate-600\"\n                              : pl.visivel_venda\n                              ? \"bg-emerald-100 text-emerald-800\"\n                              : \"bg-amber-100 text-amber-900\"\n                          }`}\n                        >\n                          {pl.arquivado ? \"Arquivado\" : pl.visivel_venda ? \"Ativo p/ Venda\" : \"Pausado\"}\n                        </span>"
};

for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.join(root, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
  console.log("✔ Criado/Atualizado:", relPath);
}

const BT = String.fromCharCode(96);

function replaceFlexible(source, target, replacement, all = false) {
  if (source.includes(target)) {
    return {
      text: all ? source.split(target).join(replacement) : source.replace(target, replacement),
      ok: true,
    };
  }
  const targetCrlf = target.replace(/\n/g, "\r\n");
  if (source.includes(targetCrlf)) {
    const replCrlf = replacement.replace(/\n/g, "\r\n");
    return {
      text: all ? source.split(targetCrlf).join(replCrlf) : source.replace(targetCrlf, replCrlf),
      ok: true,
    };
  }
  return { text: source, ok: false };
}

function patchFile(relPath, pairs) {
  const fullPath = path.join(root, relPath);
  if (!fs.existsSync(fullPath)) return;
  let txt = fs.readFileSync(fullPath, "utf8");
  let ch = 0;
  for (const item of pairs) {
    const [o, n, all, skipIf] = item;
    if (skipIf && txt.includes(skipIf)) continue;
    const r = replaceFlexible(txt, o, n, Boolean(all));
    if (r.ok) {
      txt = r.text;
      ch++;
    }
  }
  fs.writeFileSync(fullPath, txt, "utf8");
  console.log("✔ Patch aplicado:", relPath, "(" + ch + " blocos)");
}

// ----------------------------------------------------------------------------
// 1. Mobile Page (Profa. Camila e toda equipe escolar entram no Modo Professor)
// ----------------------------------------------------------------------------
patchFile("src/app/mobile/page.tsx", [
  [S.oldMobMetaArr, S.newMobMetaArr, false, "coordenador_escola"],
  [S.oldMobInitRole, S.newMobInitRole, false, '"coordenador_escola"'],
  [S.oldMobAlunosOrder, S.newMobAlunosOrder, false, '.eq("arquivado", false)'],
]);

// ----------------------------------------------------------------------------
// 2. App Família: Solicitar Profissional sem Admins/Fundadores
// ----------------------------------------------------------------------------
patchFile("src/components/mobile/codigo-vinculo-familia.tsx", [
  [S.oldCodVincRpc, S.newCodVincRpc, false, "vertice_listar_profissionais_catalogo"],
  [S.oldCodVincLabel, S.newCodVincLabel, true],
]);

// ----------------------------------------------------------------------------
// 3. Lista de Crianças + Textos antigos de "Coordenador do PEI" -> "PTI"
// ----------------------------------------------------------------------------
{
  const p = path.join(root, "src/components/profissional/lista-criancas-client.tsx");
  if (fs.existsSync(p)) {
    let txt = fs.readFileSync(p, "utf8");
    let ch = 0;
    const r1 = replaceFlexible(txt, S.oldListaCoord, S.newListaCoord);
    if (r1.ok) { txt = r1.text; ch++; }

    // Troca o texto "PEI" do botão que aponta para /profissional/criancas/${a.id}/pei por "PTI"
    const idxLink = txt.indexOf("/profissional/criancas/${a.id}/pei");
    if (idxLink !== -1) {
      const linkEnd = txt.indexOf("</Link>", idxLink);
      if (linkEnd !== -1) {
        const segment = txt.slice(idxLink, linkEnd);
        const replaced = segment.replace(/\bPEI\b/g, "PTI");
        if (replaced !== segment) {
          txt = txt.slice(0, idxLink) + replaced + txt.slice(linkEnd);
          ch++;
        }
      }
    }
    fs.writeFileSync(p, txt, "utf8");
    console.log("✔ lista-criancas-client.tsx atualizado (" + ch + " blocos — PTI + sem Coordenador do PEI).");
  }
}

patchFile("src/components/profissional/administracao-client.tsx", [
  [S.oldAdminCoord, S.newAdminCoord, false],
]);

patchFile("src/components/profissional/meu-plano-tab.tsx", [
  [S.oldPlanoCoord, S.newPlanoCoord, false],
]);

// ----------------------------------------------------------------------------
// 4. Prontuário da Dra. Helena (perfil-crianca-client.tsx):
//    Unifica tudo em uma única barra de abas estilo navegador
// ----------------------------------------------------------------------------
{
  const p = path.join(root, "src/components/profissional/perfil-crianca-client.tsx");
  if (fs.existsSync(p)) {
    let txt = fs.readFileSync(p, "utf8");
    let ch = 0;

    // 4A. Remove o state antigo abaPastaPerfil
    const stateLine = 'const [abaPastaPerfil, setAbaPastaPerfil] = useState<"acompanhamento" | "laudos" | "receitas">("acompanhamento");';
    if (txt.includes(stateLine)) {
      txt = txt.replace(stateLine, "");
      ch++;
    }

    // 4B. Expande o union type de initialAba e abaAtiva para incluir "laudos" | "receitas"
    txt = txt.replace(
      '["logs", "relatos", "atividades", "jogos", "registros"]',
      '["logs", "relatos", "atividades", "jogos", "registros", "laudos", "receitas"]'
    );
    txt = txt.replace(
      /as "logs" \| "relatos" \| "atividades" \| "jogos" \| "registros"/g,
      'as "logs" | "relatos" | "atividades" | "jogos" | "registros" | "laudos" | "receitas"'
    );
    txt = txt.replace(
      /useState<"logs" \| "relatos" \| "atividades" \| "jogos" \| "registros">/g,
      'useState<"logs" | "relatos" | "atividades" | "jogos" | "registros" | "laudos" | "receitas">'
    );

    // 4C. Extrai MedicamentosReceitaCard e LaudosMedicosCard do bloco duplicado superior e remove o bloco superior
    let medTag = "";
    let laudoTag = "";
    const topComment = "{/* Abas estilo navegador do Prontuário Clínico (Beta 1) */}";
    const idxTop = txt.indexOf(topComment);
    if (idxTop !== -1) {
      const wrapStart = txt.lastIndexOf('<div className="space-y-4">', idxTop);
      const medStart = txt.indexOf("<MedicamentosReceitaCard", idxTop);
      const laudoStart = txt.indexOf("<LaudosMedicosCard", idxTop);
      if (medStart !== -1) {
        const medEnd = txt.indexOf("/>", medStart) + 2;
        medTag = txt.slice(medStart, medEnd);
      }
      if (laudoStart !== -1) {
        const laudoEnd = txt.indexOf("/>", laudoStart) + 2;
        laudoTag = txt.slice(laudoStart, laudoEnd);
      }
      // Acha o final do wrapper <div className="space-y-4"> logo antes do Card Extra: Divergências
      const divNextMarker = "{/* Card Extra: Divergências";
      const idxNext = txt.indexOf(divNextMarker, idxTop);
      if (wrapStart !== -1 && idxNext !== -1) {
        txt = txt.slice(0, wrapStart) + txt.slice(idxNext);
        ch++;
      }
    }

    // 4D. Atualiza a barra de abas do Card 3 (BLOCO DE RESUMOS) para abas estilo navegador unificadas + injeta Laudos e Receitas
    const tabsAnchor = '{ key: "logs", label: ' + BT + 'Logs IA Pais/Escola (${logsIa.length})' + BT + ' },';
    const idxTabs = txt.indexOf(tabsAnchor);
    if (idxTabs !== -1 && medTag && laudoTag) {
      const tabsDivStart = txt.lastIndexOf("<div", idxTabs);
      const tabsDivEnd = txt.indexOf("</div>", idxTabs);
      if (tabsDivStart !== -1 && tabsDivEnd !== -1) {
        const unifiedTabs =
          '<div className="mb-4 flex flex-wrap gap-1.5 border-b border-slate-300">\n' +
          '              {[\n' +
          '                { key: "relatos", label: ' + BT + 'Relatos (${relatos.length})' + BT + ' },\n' +
          '                { key: "atividades", label: ' + BT + 'Atividades & Metas (${metas.length + bncc.length})' + BT + ' },\n' +
          '                { key: "jogos", label: ' + BT + 'Jogos (${totalJogosAba})' + BT + ' },\n' +
          '                { key: "laudos", label: ' + BT + 'Laudos (${laudosIniciais.length})' + BT + ' },\n' +
          '                { key: "receitas", label: ' + BT + 'Medicações & Receitas (${medicamentosIniciais.length})' + BT + ' },\n' +
          '                { key: "logs", label: ' + BT + 'Logs IA (${logsIa.length})' + BT + ' },\n' +
          '                { key: "registros", label: ' + BT + 'Linha do Tempo (${timeline.length})' + BT + ' },\n' +
          '              ].map((tab) => (\n' +
          '                <button\n' +
          '                  key={tab.key}\n' +
          '                  type="button"\n' +
          '                  onClick={() => setAbaAtiva(tab.key as typeof abaAtiva)}\n' +
          '                  className={' + BT + 'cursor-pointer rounded-t-xl border border-b-0 px-3.5 py-2 text-xs font-extrabold transition ${abaAtiva === tab.key ? "border-slate-300 bg-white text-[#1F3F7A] shadow-2xs" : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200/70"}' + BT + '}\n' +
          '                >\n' +
          '                  {tab.label}\n' +
          '                </button>\n' +
          '              ))}\n' +
          '            </div>\n' +
          '            {abaAtiva === "laudos" && (\n' +
          '              <div className="pt-1">\n' +
          '                ' + laudoTag + '\n' +
          '              </div>\n' +
          '            )}\n' +
          '            {abaAtiva === "receitas" && (\n' +
          '              <div className="pt-1">\n' +
          '                ' + medTag + '\n' +
          '              </div>\n' +
          '            )}';
        txt = txt.slice(0, tabsDivStart) + unifiedTabs + txt.slice(tabsDivEnd + 6);
        ch++;
      }
    }

    fs.writeFileSync(p, txt, "utf8");
    console.log("✔ perfil-crianca-client.tsx unificado (" + ch + " blocos — todas as abas juntas sem aba vazia).");
  }
}

// ----------------------------------------------------------------------------
// 5. Admin Detalhe do Cliente: corrige KPI Metas 0/4 vs 54% e limpa Cortesia
// ----------------------------------------------------------------------------
patchFile("src/components/admin/admin-cliente-detalhe.tsx", [
  [S.oldClienteKpi, S.newClienteKpi, false, "progresso médio</span>"],
  [S.oldCortesiaOpt, S.newCortesiaOpt, true],
  [S.oldAnualOpt, S.newAnualOpt, true],
  [S.oldMotivoPh, S.newMotivoPh, true],
]);

// ----------------------------------------------------------------------------
// 6. Admin Dashboard: Link Curadoria IA na Sidebar + Gestão Completa de Planos
// ----------------------------------------------------------------------------
{
  const p = path.join(root, "src/components/admin/admin-dashboard-client.tsx");
  if (fs.existsSync(p)) {
    let txt = fs.readFileSync(p, "utf8");
    let ch = 0;

    for (const [o, n, skipIf] of [
      [S.oldAdminSidebarNavEnd, S.newAdminSidebarNavEnd, "/admin/curadoria-ia"],
      [S.oldAdminStateAnchor, S.newAdminStateAnchor, "mostrarArquivadosPlanos"],
      [S.oldAdminSairFn, S.newAdminSairFn, "criarNovoPlano"],
      [S.oldAdminPlanosHeader, S.newAdminPlanosHeader, "mostrarArquivadosPlanos"],
      [S.oldAdminPlanoTag, S.newAdminPlanoTag, "Ativo p/ Venda"],
    ]) {
      if (skipIf && txt.includes(skipIf)) continue;
      const r = replaceFlexible(txt, o, n);
      if (r.ok) { txt = r.text; ch++; }
    }

    // Adiciona botões "Arquivar / Restaurar" e "Excluir" logo abaixo do botão "Editar Plano" no card de cada plano
    const editBtnNeedle = ">\n                            Editar Plano\n                          </button>";
    if (!txt.includes("alternarArquivarPlano(pl)")) {
      const rBtn = replaceFlexible(
        txt,
        editBtnNeedle,
        ">\n                            Editar Plano\n                          </button>\n                          <div className=\"flex gap-1.5 pt-1\">\n                            <button\n                              type=\"button\"\n                              onClick={() => alternarArquivarPlano(pl)}\n                              className=\"flex-1 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100\"\n                            >\n                              {pl.arquivado ? \"Restaurar\" : \"Arquivar\"}\n                            </button>\n                            <button\n                              type=\"button\"\n                              onClick={() => excluirPlano(pl)}\n                              className=\"cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100\"\n                            >\n                              Excluir\n                            </button>\n                          </div>"
      );
      if (rBtn.ok) {
        txt = rBtn.text;
        ch++;
      } else {
        // Fallback regex se a indentação variar ligeiramente
        const reEdit = /(Editar Plano\s*<\/button>)/;
        if (reEdit.test(txt)) {
          txt = txt.replace(
            reEdit,
            '$1\n                          <div className="flex gap-1.5 pt-1">\n                            <button type="button" onClick={() => alternarArquivarPlano(pl)} className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100">{pl.arquivado ? "Restaurar" : "Arquivar"}</button>\n                            <button type="button" onClick={() => excluirPlano(pl)} className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100">Excluir</button>\n                          </div>'
          );
          ch++;
        }
      }
    }

    fs.writeFileSync(p, txt, "utf8");
    console.log("✔ admin-dashboard-client.tsx atualizado (" + ch + " blocos — Curadoria IA + Planos completos).");
  }
}

console.log("\n=========================================================================");
console.log("SUCESSO! Vértice BETA 2.3 instalado com sucesso!");
console.log("1) Execute '44_beta2_3_filtro_profissionais_e_planos_admin.sql' no Supabase.");
console.log("2) Rode 'npm run build' e 'npm run dev'.");
console.log("=========================================================================\n");
