"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Plus, UserRound, FileText, X } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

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
}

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
}: {
  alunos: AlunoResumo[];
  criadorId: string;
}) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    nome: "",
    data_nascimento: "2019-05-10",
    responsavel_1: "",
    responsavel_2: "",
    telefone_emergencia: "",
    escola: "",
    ano_escolar: "",
    possui_laudo: false,
    condicao_hipotese: "Em investigação",
    comunicacao_canal: "Verbal/Fluente",
    forcas: "",
  });

  const filtrados = alunos.filter((a) =>
    a.nome.toLowerCase().includes(busca.toLowerCase()) ||
    (a.condicao_hipotese || "").toLowerCase().includes(busca.toLowerCase())
  );

  async function handleCriarAluno(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nome.trim() || !form.data_nascimento) return;
    setSalvando(true);
    setErro(null);

    try {
      const supabase = createVerticeBrowserClient();
      const idade = calcularIdade(form.data_nascimento);
      const forcasArr = form.forcas
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const { data, error } = await supabase
        .from("alunos")
        .insert({
          nome: form.nome.trim(),
          nome_preferido: form.nome.trim().split(" ")[0],
          data_nascimento: form.data_nascimento,
          responsavel_1: form.responsavel_1.trim() || null,
          responsavel_2: form.responsavel_2.trim() || null,
          telefone_emergencia: form.telefone_emergencia.trim() || null,
          escola: form.escola.trim() || null,
          ano_escolar: form.ano_escolar.trim() || null,
          possui_laudo: form.possui_laudo,
          via_entrada: form.possui_laudo ? "via_b_com_laudo" : "via_a_sem_laudo",
          perfil_funcional: form.possui_laudo
            ? `Via B — ${form.condicao_hipotese || "Com laudo"}`
            : "Via A — Perfil Funcional (Sem laudo)",
          condicao_hipotese: form.condicao_hipotese.trim() || "Em investigação",
          comunicacao_canal: form.comunicacao_canal,
          forcas_hiperfocos: forcasArr,
          modo_ia_aluno: idade >= 12 ? "adolescente_12_17" : "crianca_6_11",
          criado_por: criadorId,
        })
        .select("id")
        .single();

      if (error) {
        setErro(error.message);
      } else {
        setModalAberto(false);
        router.refresh();
        if (data?.id) {
          router.push(`/profissional/criancas/${data.id}`);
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--vertice-primaria,#1B4965)]">
            Crianças e Adolescentes ({filtrados.length})
          </h1>
          <p className="text-sm text-slate-500">
            Clique no nome para abrir o Perfil Completo, Relatos, Jogos, Metas ou o PEI Bimestral.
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
            onClick={() => setModalAberto(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--vertice-primaria,#1B4965)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Adicionar Criança
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Idade</th>
              <th className="px-4 py-3">Responsável Direto</th>
              <th className="px-4 py-3">Entrada / Laudo</th>
              <th className="px-4 py-3">Perfil</th>
              <th className="px-4 py-3">Metas</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.map((a) => (
              <tr key={a.id} className="transition hover:bg-slate-50/80">
                <td className="px-4 py-3">
                  <Link
                    href={`/profissional/criancas/${a.id}`}
                    className="font-semibold text-[var(--vertice-primaria,#1B4965)] hover:underline"
                  >
                    {a.nome}
                  </Link>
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
                      PEI
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Adicionar Criança */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--vertice-primaria,#1B4965)]">
                  Cadastrar Nova Criança / Adolescente
                </h2>
                <p className="text-xs text-slate-500">
                  Entrada prioritária Via A (sem exigir laudo médico — NT 04/2014).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCriarAluno} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nome completo *
                  </label>
                  <input
                    required
                    value={form.nome}
                    onChange={(e) => setForm({ ...form, nome: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Ex.: Mariana Oliveira"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Data de nascimento *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.data_nascimento}
                    onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Telefone de emergência
                  </label>
                  <input
                    value={form.telefone_emergencia}
                    onChange={(e) => setForm({ ...form, telefone_emergencia: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Responsável 1
                  </label>
                  <input
                    value={form.responsavel_1}
                    onChange={(e) => setForm({ ...form, responsavel_1: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Responsável 2
                  </label>
                  <input
                    value={form.responsavel_2}
                    onChange={(e) => setForm({ ...form, responsavel_2: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Escola atual
                  </label>
                  <input
                    value={form.escola}
                    onChange={(e) => setForm({ ...form, escola: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Ano / Série
                  </label>
                  <input
                    value={form.ano_escolar}
                    onChange={(e) => setForm({ ...form, ano_escolar: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Ex.: 2º ano"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.possui_laudo}
                    onChange={(e) => setForm({ ...form, possui_laudo: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#1B4965]"
                  />
                  Possui laudo médico anexado? (Opcional — Via B)
                </label>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Condição / Hipótese
                    </label>
                    <input
                      value={form.condicao_hipotese}
                      onChange={(e) => setForm({ ...form, condicao_hipotese: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Comunicação
                    </label>
                    <input
                      value={form.comunicacao_canal}
                      onChange={(e) => setForm({ ...form, comunicacao_canal: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Forças e interesses (separados por vírgula)
                  </label>
                  <input
                    value={form.forcas}
                    onChange={(e) => setForm({ ...form, forcas: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    placeholder="Ex.: Dinossauros, Lego, Música"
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
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[var(--vertice-primaria,#1B4965)] px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {salvando ? "Salvando..." : "Cadastrar e Abrir Perfil"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
