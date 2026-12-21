"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Sparkles, UserPlus } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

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

export function ModalCadastrarEstudanteEscola({
  open,
  onClose,
  userId,
  perfil,
  isGestor,
  turmas = [],
  onCreated,
}: ModalCadastrarEstudanteEscolaProps) {
  const router = useRouter();
  const userTipo = perfil?.tipo || "professor";

  const [turmasLista, setTurmasLista] = useState<any[]>(turmas);
  const [salvando, setSalvando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const [form, setForm] = useState({
    nome: "",
    data_nascimento: "",
    rg_estudante: "",
    ra_matricula: "",
    turma_id: "",
    ano_escolar: "4º Ano - Ensino Fundamental",
    responsavel_1: "",
    responsavel_1_parentesco: "Mãe",
    responsavel_1_telefone: "",
    condicao_hipotese: "",
    possui_laudo: false,
    observacao_inicial: "",
  });

  useEffect(() => {
    if (turmas && turmas.length > 0) {
      setTurmasLista(turmas);
      return;
    }
    if (!open) return;
    let ativo = true;
    const supabase = createVerticeBrowserClient();
    supabase
      .from("escola_turmas")
      .select("id, nome, turno")
      .eq("ativa", true)
      .order("nome", { ascending: true })
      .then(({ data }) => {
        if (ativo && data) setTurmasLista(data);
      });
    return () => {
      ativo = false;
    };
  }, [open, turmas]);

  if (!open || !isGestor) return null;

  async function handleCadastrar(e: React.FormEvent) {
    e.preventDefault();
    setErroLocal(null);

    if (!form.nome.trim()) {
      setErroLocal("Informe o nome completo do estudante.");
      return;
    }
    if (!form.data_nascimento) {
      setErroLocal("Informe a data de nascimento do estudante.");
      return;
    }

    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const escolaId = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";
      const turmaSel = turmasLista.find((t) => t.id === form.turma_id);
      const anoEscolarFinal =
        form.ano_escolar.trim() || turmaSel?.nome || "Ensino Fundamental";

      const basePayload: Record<string, any> = {
        nome: form.nome.trim(),
        data_nascimento: form.data_nascimento,
        ano_escolar: anoEscolarFinal,
        turma_id: form.turma_id || null,
        escola: perfil?.escola_nome || "Unidade Escolar Vértice",
        escola_id: escolaId,
        responsavel_1: form.responsavel_1.trim() || "Família / Responsável",
        responsavel_1_parentesco: form.responsavel_1_parentesco || "Responsável Legal",
        responsavel_1_telefone: form.responsavel_1_telefone.trim() || null,
        condicao_hipotese:
          form.condicao_hipotese.trim() ||
          (form.possui_laudo
            ? "Em acompanhamento pedagógico"
            : "Em investigação pedagógica (NT MEC 04/2014)"),
        possui_laudo: form.possui_laudo,
        via_entrada: "escola",
        criado_por: userId || null,
        progresso_metas_atual: 0,
      };

      const fullPayload: Record<string, any> = {
        ...basePayload,
        rg_estudante: form.rg_estudante.trim() || null,
        ra_matricula: form.ra_matricula.trim() || null,
      };

      let { data: novoAluno, error } = await supabase
        .from("alunos")
        .insert(fullPayload)
        .select("id")
        .single();

      // Fallback automático caso o SQL 48 (colunas rg_estudante / ra_matricula) ainda não tenha sido rodado
      let docsFallbackObs = "";
      if (
        error &&
        /rg_estudante|ra_matricula|column .* does not exist|schema cache/i.test(error.message)
      ) {
        const retry = await supabase
          .from("alunos")
          .insert(basePayload)
          .select("id")
          .single();
        novoAluno = retry.data;
        error = retry.error;
        const partesDoc = [
          form.rg_estudante.trim() ? `RG: ${form.rg_estudante.trim()}` : "",
          form.ra_matricula.trim() ? `RA/Matrícula: ${form.ra_matricula.trim()}` : "",
        ].filter(Boolean);
        if (partesDoc.length > 0) {
          docsFallbackObs = `[Matrícula: ${partesDoc.join(" • ")}] `;
        }
      }

      if (error || !novoAluno) {
        setErroLocal(
          "Erro ao cadastrar estudante: " + (error?.message || "verifique as permissões.")
        );
        return;
      }

      await Promise.all([
        supabase.from("vinculos_acesso").insert({
          aluno_id: novoAluno.id,
          usuario_id: userId,
          papel_vinculo: ["diretor_escola", "coordenador_escola"].includes(userTipo)
            ? userTipo
            : "coordenador_escola",
          ativo: true,
        }),
        supabase.from("estudos_caso_aluno").insert({
          aluno_id: novoAluno.id,
          escola_id: escolaId,
          historico_escolar: `${docsFallbackObs}${form.observacao_inicial.trim()}`.trim(),
          status: "em_elaboracao",
          atualizado_por: userId,
          atualizado_por_nome: perfil?.nome_completo || "Equipe Escolar",
        }),
      ]);

      const nomeCriado = form.nome.trim();
      onCreated?.(novoAluno.id, nomeCriado);
      onClose();
      router.refresh();
      router.push(`/escola/estudantes/${novoAluno.id}`);
    } finally {
      setSalvando(false);
    }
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
                Ficha de matrícula escolar e abertura da pasta pedagógica (com ou sem laudo — NT MEC nº 04/2014).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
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
          {/* Nome + Data de Nascimento */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-slate-700">
                Nome Completo do Estudante *
              </label>
              <input
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex.: Gabriel Henrique Souza"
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

          {/* RG + RA / Matrícula + Turma */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                RG do Estudante
              </label>
              <input
                value={form.rg_estudante}
                onChange={(e) => setForm({ ...form, rg_estudante: e.target.value })}
                placeholder="Ex.: 52.345.678-9"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                RA / Nº Matrícula
              </label>
              <input
                value={form.ra_matricula}
                onChange={(e) => setForm({ ...form, ra_matricula: e.target.value })}
                placeholder="Ex.: 000123456-7/SP"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            {turmasLista.length > 0 ? (
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Turma Cadastrada
                </label>
                <select
                  value={form.turma_id}
                  onChange={(e) => {
                    const tid = e.target.value;
                    const tObj = turmasLista.find((t) => t.id === tid);
                    setForm({
                      ...form,
                      turma_id: tid,
                      ano_escolar: tObj ? `${tObj.nome}${tObj.turno ? ` (${tObj.turno})` : ""}` : form.ano_escolar,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold text-[#1B3A36]"
                >
                  <option value="">Selecionar depois...</option>
                  {turmasLista.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}{t.turno ? ` (${t.turno})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Ano / Série *
                </label>
                <input
                  required
                  value={form.ano_escolar}
                  onChange={(e) => setForm({ ...form, ano_escolar: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            )}
          </div>

          {turmasLista.length > 0 && (
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                Ano / Série Escolar *
              </label>
              <input
                required
                value={form.ano_escolar}
                onChange={(e) => setForm({ ...form, ano_escolar: e.target.value })}
                placeholder="Ex.: 4º Ano - Ensino Fundamental"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          )}

          {/* Responsável + Parentesco + Telefone */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">Responsável Legal</label>
              <input
                value={form.responsavel_1}
                onChange={(e) => setForm({ ...form, responsavel_1: e.target.value })}
                placeholder="Ex.: Fernanda Souza"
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
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              Hipótese Pedagógica / Perfil Observado (opcional)
            </label>
            <input
              value={form.condicao_hipotese}
              onChange={(e) => setForm({ ...form, condicao_hipotese: e.target.value })}
              placeholder="Ex.: TEA suporte nível 1, Dislexia, Altas Habilidades ou Em investigação"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5">
            <span className="font-bold text-[#1B3A36]">
              Família já apresentou laudo médico/clínico?
            </span>
            <input
              type="checkbox"
              checked={form.possui_laudo}
              onChange={(e) => setForm({ ...form, possui_laudo: e.target.checked })}
              className="h-4 w-4 accent-[#1B3A36]"
            />
          </label>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              Observação inicial para o Estudo de Caso
            </label>
            <textarea
              rows={2}
              value={form.observacao_inicial}
              onChange={(e) => setForm({ ...form, observacao_inicial: e.target.value })}
              placeholder="Anotações iniciais da matrícula ou acolhimento escolar (opcional)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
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
              {salvando ? "Criando Pasta..." : "Salvar & Abrir Pasta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
