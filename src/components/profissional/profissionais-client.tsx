"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Stethoscope,
  UserPlus,
  FilePlus2,
  Pencil,
  Phone,
  Mail,
  Building2,
  X,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ProfissionaisProps {
  profissionais: any[];
  vinculos: any[];
  alunos: any[];
  relatorios: any[];
  usuarioAtualId: string;
  isPlanoGratuito?: boolean;
}

const ESPECIALIDADES = [
  "Psicólogo(a)",
  "Psiquiatra Infantil",
  "Neuropediatra",
  "Fonoaudiólogo(a)",
  "Terapeuta Ocupacional",
  "Psicopedagogo(a)",
  "Neuropsicólogo(a)",
  "Nutricionista",
  "Fisioterapeuta",
  "Acompanhante Terapêutico (AT)",
  "Outra Especialidade",
];

export function ProfissionaisClient({
  profissionais,
  vinculos,
  alunos,
  relatorios,
  usuarioAtualId,
  isPlanoGratuito = false,
}: ProfissionaisProps) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [filtroEsp, setFiltroEsp] = useState("Todas");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modais
  const [modalProf, setModalProf] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [profParaVincular, setProfParaVincular] = useState<any | null>(null);
  const [profParaParecer, setProfParaParecer] = useState<any | null>(null);

  // Form Profissional
  const [profForm, setProfForm] = useState({
    nome: "",
    especialidade: "Psicólogo(a)",
    registro_conselho: "",
    telefone: "",
    email: "",
    clinica_local: "",
    observacoes: "",
  });

  // Form Vínculo com Aluno
  const [vincForm, setVincForm] = useState({
    aluno_id: alunos[0]?.id || "",
    frequencia: "1x/semana",
    foco_atuacao: "",
  });

  // Form Parecer Clínico
  const [parecerForm, setParecerForm] = useState({
    aluno_id: alunos[0]?.id || "",
    titulo: "",
    resumo_clinico: "",
    orientacoes_sessao: "",
    data_relatorio: new Date().toISOString().slice(0, 10),
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const alunosMap = useMemo(
    () => new Map(alunos.map((a) => [a.id, a])),
    [alunos]
  );

  const especialidadesDisponiveis = useMemo(() => {
    const set = new Set<string>(["Todas"]);
    profissionais.forEach((p) => {
      if (p.especialidade) set.add(p.especialidade);
    });
    return Array.from(set);
  }, [profissionais]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return profissionais.filter((p) => {
      if (filtroEsp !== "Todas" && p.especialidade !== filtroEsp) return false;
      if (!q) return true;
      return (
        (p.nome || "").toLowerCase().includes(q) ||
        (p.especialidade || "").toLowerCase().includes(q) ||
        (p.clinica_local || "").toLowerCase().includes(q) ||
        (p.registro_conselho || "").toLowerCase().includes(q)
      );
    });
  }, [profissionais, busca, filtroEsp]);

  function abrirNovoProfissional() {
    setEditandoId(null);
    setProfForm({
      nome: "",
      especialidade: "Psicólogo(a)",
      registro_conselho: "",
      telefone: "",
      email: "",
      clinica_local: "",
      observacoes: "",
    });
    setModalProf(true);
  }

  function abrirEditarProfissional(p: any) {
    setEditandoId(p.id);
    setProfForm({
      nome: p.nome || "",
      especialidade: p.especialidade || "Psicólogo(a)",
      registro_conselho: p.registro_conselho || "",
      telefone: p.telefone || "",
      email: p.email || "",
      clinica_local: p.clinica_local || "",
      observacoes: p.observacoes || "",
    });
    setModalProf(true);
  }

  async function handleSalvarProfissional(e: React.FormEvent) {
    e.preventDefault();
    if (!profForm.nome.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const payload = {
      nome: profForm.nome.trim(),
      especialidade: profForm.especialidade.trim(),
      registro_conselho: profForm.registro_conselho.trim() || null,
      telefone: profForm.telefone.trim() || null,
      email: profForm.email.trim() || null,
      clinica_local: profForm.clinica_local.trim() || null,
      observacoes: profForm.observacoes.trim() || null,
    };

    const { error } = editandoId
      ? await supabase.from("profissionais_parceiros").update(payload).eq("id", editandoId)
      : await supabase
          .from("profissionais_parceiros")
          .insert({ ...payload, criado_por: usuarioAtualId || null, ativo: true });

    setSalvando(false);
    if (error) {
      alert("Erro ao salvar profissional: " + error.message);
    } else {
      setModalProf(false);
      notify(editandoId ? "Dados do profissional atualizados!" : "Profissional parceiro cadastrado!");
      router.refresh();
    }
  }

  async function handleVincularAluno(e: React.FormEvent) {
    e.preventDefault();
    if (!profParaVincular || !vincForm.aluno_id) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const alunoObj = alunosMap.get(vincForm.aluno_id);

    const { error } = await supabase.from("aluno_profissionais").upsert(
      {
        aluno_id: vincForm.aluno_id,
        profissional_id: profParaVincular.id,
        frequencia: vincForm.frequencia.trim() || "1x/semana",
        foco_atuacao: vincForm.foco_atuacao.trim() || null,
        ativo: true,
      },
      { onConflict: "aluno_id,profissional_id" }
    );

    if (!error) {
      await supabase.from("timeline_registros").insert({
        aluno_id: vincForm.aluno_id,
        ator_id: usuarioAtualId || null,
        ator_nome: "Dra. Helena Vasconcelos",
        ambiente: "especialista",
        tipo_evento: "especialista_vinculado",
        descricao: `Profissional ${profParaVincular.nome} (${profParaVincular.especialidade}) vinculado à rede terapêutica (${vincForm.frequencia}).`,
      });
      setVincForm({ ...vincForm, foco_atuacao: "" });
      setProfParaVincular(null);
      notify(`${profParaVincular.nome} vinculado(a) a ${alunoObj?.nome || "aluno"}!`);
      router.refresh();
    } else {
      alert("Erro ao vincular profissional: " + error.message);
    }
    setSalvando(false);
  }

  async function handleDesvincular(vinculoId: string, profNome: string, alunoNome: string) {
    if (!confirm(`Remover o vínculo de ${profNome} com ${alunoNome}?`)) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("aluno_profissionais")
      .delete()
      .eq("id", vinculoId);
    if (!error) {
      notify(`Vínculo com ${alunoNome} removido.`);
      router.refresh();
    }
  }

  async function handleSalvarParecer(e: React.FormEvent) {
    e.preventDefault();
    if (!profParaParecer || !parecerForm.aluno_id || !parecerForm.titulo.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const alunoObj = alunosMap.get(parecerForm.aluno_id);

    const { error } = await supabase.from("relatorios_especialistas").insert({
      aluno_id: parecerForm.aluno_id,
      especialista_nome: profParaParecer.nome,
      especialidade: profParaParecer.especialidade,
      titulo: parecerForm.titulo.trim(),
      resumo_clinico: parecerForm.resumo_clinico.trim(),
      orientacoes_sessao: parecerForm.orientacoes_sessao.trim() || null,
      data_relatorio: parecerForm.data_relatorio,
    });

    if (!error) {
      // Garante vínculo automático se ainda não existir
      await supabase.from("aluno_profissionais").upsert(
        {
          aluno_id: parecerForm.aluno_id,
          profissional_id: profParaParecer.id,
          frequencia: "Acompanhamento",
          ativo: true,
        },
        { onConflict: "aluno_id,profissional_id" }
      );

      await supabase.from("timeline_registros").insert({
        aluno_id: parecerForm.aluno_id,
        ator_id: usuarioAtualId || null,
        ator_nome: `${profParaParecer.nome} (${profParaParecer.especialidade})`,
        ambiente: "especialista",
        tipo_evento: "relatorio_especialista",
        descricao: `Parecer anexado: ${parecerForm.titulo.trim()}`,
      });

      setParecerForm({
        aluno_id: alunos[0]?.id || "",
        titulo: "",
        resumo_clinico: "",
        orientacoes_sessao: "",
        data_relatorio: new Date().toISOString().slice(0, 10),
      });
      setProfParaParecer(null);
      notify(`Parecer salvo no prontuário de ${alunoObj?.nome}!`);
      router.refresh();
    } else {
      alert("Erro ao salvar parecer: " + error.message);
    }
    setSalvando(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* Cabeçalho + Busca + Botão Cadastrar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1F3F7A]">
            Rede de Profissionais Parceiros ({filtrados.length})
          </h2>
          <p className="text-xs text-[#575755]">
            Cadastre psicólogos, psiquiatras, neuropediatras, fonos e TOs parceiros, vincule aos alunos e registre pareceres.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#929292]" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar nome, especialidade, clínica..."
              className="w-64 rounded-xl border border-[#D1D3CB] bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#1F3F7A]"
            />
          </div>
          <button
            type="button"
            onClick={abrirNovoProfissional}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Adicionar Profissional
          </button>
        </div>
      </div>

      {/* Pílulas de filtro por especialidade */}
      <div className="flex flex-wrap gap-1.5">
        {especialidadesDisponiveis.map((esp) => (
          <button
            key={esp}
            type="button"
            onClick={() => setFiltroEsp(esp)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filtroEsp === esp
                ? "bg-[#3C5F6E] text-white"
                : "border border-[#D1D3CB] bg-white text-[#575755] hover:bg-[#EAF2FB]"
            }`}
          >
            {esp}
          </button>
        ))}
      </div>

      {/* Tabela simples e funcional (mesmo padrão da Lista de Crianças) */}
      <div className="overflow-x-auto rounded-2xl border border-[#D1D3CB] bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E7E7E7] bg-[#F6F6F6] text-xs uppercase text-[#575755]">
            <tr>
              <th className="px-4 py-3">Profissional</th>
              <th className="px-4 py-3">Especialidade</th>
              <th className="px-4 py-3">Contato &amp; Clínica</th>
              <th className="px-4 py-3">Crianças Vinculadas</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F3F3]">
            {filtrados.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#929292]">
                  Nenhum profissional parceiro encontrado. Clique em <strong>+ Adicionar Profissional</strong> para cadastrar.
                </td>
              </tr>
            ) : (
              filtrados.map((p) => {
                const vincsDoProf = vinculos.filter((v) => v.profissional_id === p.id);
                const qtdRel = relatorios.filter(
                  (r) => (r.especialista_nome || "").toLowerCase() === (p.nome || "").toLowerCase()
                ).length;

                return (
                  <tr key={p.id} className="transition hover:bg-[#F6F6F6]/70">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-[#1F3F7A]">
                          <Stethoscope className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-[#1F3F7A]">{p.nome}</p>
                          <p className="text-[11px] text-[#575755]">
                            {p.registro_conselho || "Conselho não informado"} • {qtdRel} parecer(es)
                          </p>
                          {p.observacoes && (
                            <p className="mt-1 max-w-xs text-[11px] text-[#929292] line-clamp-2">
                              {p.observacoes}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-block rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-xs font-bold text-[#1F3F7A]">
                        {p.especialidade}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs text-[#575755] space-y-1">
                      {p.clinica_local && (
                        <p className="flex items-center gap-1.5 font-semibold text-[#363636]">
                          <Building2 className="h-3.5 w-3.5 text-[#50717B]" />
                          {p.clinica_local}
                        </p>
                      )}
                      {p.telefone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#929292]" />
                          {p.telefone}
                        </p>
                      )}
                      {p.email && (
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-[#929292]" />
                          {p.email}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      {vincsDoProf.length === 0 ? (
                        <span className="text-xs text-[#929292]">Nenhum aluno vinculado</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {vincsDoProf.map((v) => {
                            const alu = alunosMap.get(v.aluno_id);
                            if (!alu) return null;
                            return (
                              <div
                                key={v.id}
                                className="inline-flex items-center gap-1 rounded-full border border-[#D1D3CB] bg-[#F6F6F6] py-0.5 pl-2.5 pr-1.5 text-[11px]"
                              >
                                <Link
                                  href={`/profissional/criancas/${alu.id}`}
                                  className="font-semibold text-[#152A21] hover:underline"
                                  title={v.foco_atuacao || v.frequencia}
                                >
                                  {alu.nome.split(" ").slice(0, 2).join(" ")}
                                  <span className="ml-1 font-normal text-[#575755]">
                                    ({v.frequencia})
                                  </span>
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleDesvincular(v.id, p.nome, alu.nome)}
                                  title="Desvincular aluno"
                                  className="rounded-full p-0.5 text-[#929292] hover:bg-rose-100 hover:text-[#D04545]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfParaVincular(p);
                            setVincForm({
                              aluno_id: alunos[0]?.id || "",
                              frequencia: "1x/semana",
                              foco_atuacao: "",
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#284C3D] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Vincular Aluno
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfParaParecer(p);
                            setParecerForm({
                              aluno_id: vincsDoProf[0]?.aluno_id || alunos[0]?.id || "",
                              titulo: "",
                              resumo_clinico: "",
                              orientacoes_sessao: "",
                              data_relatorio: new Date().toISOString().slice(0, 10),
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#3C5F6E] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3C5F6E] transition hover:bg-[#EAF2FB]"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />
                          Parecer
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirEditarProfissional(p)}
                          title="Editar dados"
                          className="inline-flex items-center rounded-lg border border-[#D1D1D1] bg-white p-1.5 text-[#575755] hover:bg-[#F3F3F3]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ================= MODAL 1: CADASTRAR / EDITAR PROFISSIONAL ================= */}
      {modalProf && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1F3F7A]">
                  {editandoId ? "Editar Profissional Parceiro" : "Cadastrar Profissional Parceiro"}
                </h3>
                <p className="text-xs text-[#575755]">
                  Psicólogos, psiquiatras, neuropediatras, fonos, TOs e demais especialistas da rede.
                </p>
              </div>
              <button type="button" onClick={() => setModalProf(false)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>

            <form onSubmit={handleSalvarProfissional} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Nome completo *</label>
                <input
                  required
                  value={profForm.nome}
                  onChange={(e) => setProfForm({ ...profForm, nome: e.target.value })}
                  placeholder="Ex.: Dr. Marcelo Andrade"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Especialidade *</label>
                  <select
                    value={profForm.especialidade}
                    onChange={(e) => setProfForm({ ...profForm, especialidade: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  >
                    {ESPECIALIDADES.map((esp) => (
                      <option key={esp}>{esp}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Registro (CRP/CRM/CRFa)</label>
                  <input
                    value={profForm.registro_conselho}
                    onChange={(e) => setProfForm({ ...profForm, registro_conselho: e.target.value })}
                    placeholder="Ex.: CRM-SP 123456"
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Telefone / WhatsApp</label>
                  <input
                    value={profForm.telefone}
                    onChange={(e) => setProfForm({ ...profForm, telefone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">E-mail</label>
                  <input
                    type="email"
                    value={profForm.email}
                    onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                    placeholder="profissional@clinica.com"
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Clínica / Consultório</label>
                <input
                  value={profForm.clinica_local}
                  onChange={(e) => setProfForm({ ...profForm, clinica_local: e.target.value })}
                  placeholder="Ex.: Clínica Integrada Jundiaí"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Abordagem / Observações</label>
                <textarea
                  rows={2}
                  value={profForm.observacoes}
                  onChange={(e) => setProfForm({ ...profForm, observacoes: e.target.value })}
                  placeholder="Ex.: Especialista em TEA infantil, atendimento presencial e online..."
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalProf(false)}
                  className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1F3F7A] px-5 py-2 text-sm font-bold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar Profissional"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: VINCULAR PROFISSIONAL A ALUNO ================= */}
      {profParaVincular && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#284C3D]">
                  Vincular à Rede Terapêutica
                </p>
                <h3 className="text-sm font-bold text-[#1F3F7A]">
                  {profParaVincular.nome} ({profParaVincular.especialidade})
                </h3>
              </div>
              <button type="button" onClick={() => setProfParaVincular(null)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>

            <form onSubmit={handleVincularAluno} className="space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Criança / Adolescente *</label>
                <select
                  value={vincForm.aluno_id}
                  onChange={(e) => setVincForm({ ...vincForm, aluno_id: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                >
                  {alunos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome} ({a.condicao_hipotese})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Frequência</label>
                <select
                  value={vincForm.frequencia}
                  onChange={(e) => setVincForm({ ...vincForm, frequencia: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                >
                  <option>1x/semana</option>
                  <option>2x/semana</option>
                  <option>Quinzenal</option>
                  <option>Mensal</option>
                  <option>Semestral</option>
                  <option>Avaliação / Sob demanda</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Foco da atuação (opcional)</label>
                <input
                  value={vincForm.foco_atuacao}
                  onChange={(e) => setVincForm({ ...vincForm, foco_atuacao: e.target.value })}
                  placeholder="Ex.: Integração sensorial, CAA, acompanhamento medicamentoso"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfParaVincular(null)}
                  className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#284C3D] px-5 py-2 text-sm font-bold text-white"
                >
                  {salvando ? "Vinculando..." : "Confirmar Vínculo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: REGISTRAR PARECER CLÍNICO ================= */}
      {profParaParecer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#3C5F6E]">
                  Anexar Parecer Clínico
                </p>
                <h3 className="text-sm font-bold text-[#1F3F7A]">
                  {profParaParecer.nome} • {profParaParecer.especialidade}
                </h3>
              </div>
              <button type="button" onClick={() => setProfParaParecer(null)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>

            <form onSubmit={handleSalvarParecer} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Aluno *</label>
                  <select
                    value={parecerForm.aluno_id}
                    onChange={(e) => setParecerForm({ ...parecerForm, aluno_id: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  >
                    {alunos.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Data</label>
                  <input
                    type="date"
                    value={parecerForm.data_relatorio}
                    onChange={(e) => setParecerForm({ ...parecerForm, data_relatorio: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Título do Parecer *</label>
                <input
                  required
                  value={parecerForm.titulo}
                  onChange={(e) => setParecerForm({ ...parecerForm, titulo: e.target.value })}
                  placeholder="Ex.: Evolução Mensal / Avaliação Sensorial"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Resumo clínico *</label>
                <textarea
                  required
                  rows={3}
                  value={parecerForm.resumo_clinico}
                  onChange={(e) => setParecerForm({ ...parecerForm, resumo_clinico: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Orientações para casa / escola</label>
                <textarea
                  rows={2}
                  value={parecerForm.orientacoes_sessao}
                  onChange={(e) => setParecerForm({ ...parecerForm, orientacoes_sessao: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] p-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfParaParecer(null)}
                  className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#3C5F6E] px-5 py-2 text-sm font-bold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar no Prontuário"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
