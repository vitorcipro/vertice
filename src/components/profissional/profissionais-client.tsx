"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Stethoscope,
  UserPlus,
  Pencil,
  Phone,
  Mail,
  Building2,
  X,
  CheckCircle2,
  Trash2,
  ShieldCheck,
  GraduationCap,
  MapPin,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ProfissionaisProps {
  profissionais: any[];
  vinculos: any[];
  alunos: any[];
  escolasParceiras?: any[];
  usuarioAtualId: string;
  ehGestorClinica?: boolean;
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
  "Outra Especialidade",
];

const TAG_ESCOLAS_VERTICE = "__ESCOLAS_VERTICE__";

function formatarRede(rede?: string | null): string {
  const r = String(rede || "").toLowerCase();
  if (r === "privada") return "Rede Privada";
  if (r === "publica") return "Rede Pública";
  if (r === "filantropica") return "Filantrópica / Comunitária";
  return rede || "Instituição de Ensino";
}

export function ProfissionaisClient({
  profissionais,
  vinculos,
  alunos,
  escolasParceiras = [],
  usuarioAtualId,
  ehGestorClinica = false,
}: ProfissionaisProps) {
  void usuarioAtualId;
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [filtroEsp, setFiltroEsp] = useState("Todas");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [modalProf, setModalProf] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [profParaVincular, setProfParaVincular] = useState<any | null>(null);

  const [profForm, setProfForm] = useState({
    nome: "",
    especialidade: "Psicólogo(a)",
    registro_conselho: "",
    telefone: "",
    email: "",
    clinica_local: "",
    observacoes: "",
  });

  const [vincForm, setVincForm] = useState({
    aluno_id: alunos[0]?.id || "",
    frequencia: "1x/semana",
    foco_atuacao: "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const alunoMap = useMemo(() => new Map(alunos.map((a) => [a.id, a])), [alunos]);
  const vendoEscolas = filtroEsp === TAG_ESCOLAS_VERTICE;

  const especialidadesUnicas = useMemo(() => {
    const s = new Set<string>();
    profissionais.forEach((p) => {
      if (p.especialidade) s.add(p.especialidade);
    });
    return ["Todas", ...Array.from(s)];
  }, [profissionais]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return profissionais.filter((p) => {
      const okEsp = filtroEsp === "Todas" || p.especialidade === filtroEsp;
      const okQ =
        !q ||
        String(p.nome || "").toLowerCase().includes(q) ||
        String(p.especialidade || "").toLowerCase().includes(q) ||
        String(p.clinica_local || "").toLowerCase().includes(q) ||
        String(p.registro_conselho || "").toLowerCase().includes(q);
      return okEsp && okQ;
    });
  }, [profissionais, busca, filtroEsp]);

  const escolasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return escolasParceiras.filter((e) => {
      if (!q) return true;
      return (
        String(e.nome || "").toLowerCase().includes(q) ||
        String(e.cidade || "").toLowerCase().includes(q) ||
        String(e.uf || "").toLowerCase().includes(q) ||
        String(e.diretor_nome || "").toLowerCase().includes(q) ||
        String(e.rede || "").toLowerCase().includes(q)
      );
    });
  }, [escolasParceiras, busca]);

  function abrirNovoProfissional() {
    if (!ehGestorClinica) return;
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
    if (!ehGestorClinica) return;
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

  async function salvarProfissional(e: React.FormEvent) {
    e.preventDefault();
    if (!ehGestorClinica || !profForm.nome.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const payload = {
        nome: profForm.nome.trim(),
        especialidade: profForm.especialidade,
        registro_conselho: profForm.registro_conselho.trim() || null,
        telefone: profForm.telefone.trim() || null,
        email: profForm.email.trim() || null,
        clinica_local: profForm.clinica_local.trim() || null,
        observacoes: profForm.observacoes.trim() || null,
        ativo: true,
      };
      if (editandoId) {
        const { error } = await supabase
          .from("profissionais_parceiros")
          .update(payload)
          .eq("id", editandoId);
        if (error) alert(error.message);
        else {
          setModalProf(false);
          notify("Profissional da clínica atualizado!");
          router.refresh();
        }
      } else {
        const { error } = await supabase.from("profissionais_parceiros").insert(payload);
        if (error) alert(error.message);
        else {
          setModalProf(false);
          notify("Profissional cadastrado na clínica!");
          router.refresh();
        }
      }
    } finally {
      setSalvando(false);
    }
  }

  async function vincularAluno(e: React.FormEvent) {
    e.preventDefault();
    if (!ehGestorClinica || !profParaVincular || !vincForm.aluno_id) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { error } = await supabase.from("aluno_profissionais").insert({
        aluno_id: vincForm.aluno_id,
        profissional_id: profParaVincular.id,
        frequencia: vincForm.frequencia.trim() || "1x/semana",
        foco_atuacao: vincForm.foco_atuacao.trim() || null,
        ativo: true,
      });
      if (error) alert(error.message);
      else {
        setProfParaVincular(null);
        setVincForm({ aluno_id: alunos[0]?.id || "", frequencia: "1x/semana", foco_atuacao: "" });
        notify("Especialista vinculado! Acesso liberado automaticamente no painel dele.");
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function removerVinculo(vincId: string) {
    if (!ehGestorClinica) return;
    const supabase = createVerticeBrowserClient();
    await supabase.from("aluno_profissionais").update({ ativo: false }).eq("id", vincId);
    notify("Vínculo removido.");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#1F3F7A]">
            {vendoEscolas
              ? `Escolas que Usam Vértice (${escolasFiltradas.length})`
              : `Rede de Especialistas Vértice (${filtrados.length})`}
          </h1>
          <p className="text-xs text-slate-500">
            {vendoEscolas
              ? "Instituições de ensino parceiras que utilizam a plataforma Vértice para Estudo de Caso, PAEE e PEI inclusivo."
              : ehGestorClinica
              ? "Gerencie os especialistas da sua clínica, vincule crianças e consulte escolas e profissionais da rede Vértice."
              : "Base de especialistas e escolas cadastrados na Vértice para consulta e indicação às famílias."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder={
                vendoEscolas
                  ? "Buscar escola, cidade, rede..."
                  : "Buscar nome, especialidade, clínica..."
              }
              className="w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
            />
          </div>

          {ehGestorClinica && !vendoEscolas && (
            <button
              type="button"
              onClick={abrirNovoProfissional}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 font-extrabold text-white shadow-xs hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              Adicionar Profissional
            </button>
          )}
        </div>
      </div>

      {!ehGestorClinica && !vendoEscolas && (
        <div className="flex items-center gap-2 rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/60 px-4 py-2.5 text-[11px] text-[#1F3F7A]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#5A94D4]" />
          <span>
            <strong>Modo Diretório (Profissional Autônomo):</strong> esta lista exibe os especialistas cadastrados na Vértice para referência e indicação. Para registrar pareceres, abra o prontuário da criança (onde a família controla a visibilidade).
          </span>
        </div>
      )}

      {/* Filtros por Especialidade + Tag "Escolas que Usam Vértice" */}
      <div className="flex flex-wrap items-center gap-1.5">
        {especialidadesUnicas.map((esp) => (
          <button
            key={esp}
            type="button"
            onClick={() => setFiltroEsp(esp)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filtroEsp === esp
                ? "bg-[#1F3F7A] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {esp}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setFiltroEsp(TAG_ESCOLAS_VERTICE)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
            vendoEscolas
              ? "bg-[#1B3A36] text-white shadow-xs"
              : "border border-emerald-300 bg-emerald-50 text-[#1B3A36] hover:bg-emerald-100"
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          Escolas que Usam Vértice ({escolasParceiras.length})
        </button>
      </div>

      {/* VISUALIZAÇÃO A: ESCOLAS QUE USAM VÉRTICE */}
      {vendoEscolas ? (
        <div className="overflow-x-auto rounded-2xl border border-emerald-200 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-emerald-100 bg-emerald-50/70 uppercase text-[#1B3A36]">
              <tr>
                <th className="px-4 py-3">Instituição Escolar</th>
                <th className="px-4 py-3">Rede</th>
                <th className="px-4 py-3">Localização</th>
                <th className="px-4 py-3">Contato &amp; Coordenação</th>
                <th className="px-4 py-3 text-right">Integração</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {escolasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Nenhuma escola encontrada neste filtro.
                  </td>
                </tr>
              ) : (
                escolasFiltradas.map((esc) => (
                  <tr key={esc.id} className="hover:bg-emerald-50/30">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#1B3A36]">
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-[#1B3A36]">{esc.nome}</p>
                          {esc.diretor_nome && (
                            <p className="text-[11px] text-slate-500">
                              Gestão: {esc.diretor_nome}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-[#1B3A36]">
                        {formatarRede(esc.rede)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top space-y-0.5 text-[11px] text-slate-600">
                      <p className="flex items-center gap-1 font-semibold text-slate-700">
                        <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                        {esc.cidade || "Cidade"}
                        {esc.uf ? `/${esc.uf}` : ""}
                      </p>
                      {esc.endereco && <p className="text-slate-500">{esc.endereco}</p>}
                    </td>
                    <td className="px-4 py-3.5 align-top space-y-1 text-[11px] text-slate-600">
                      {esc.telefone && (
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {esc.telefone}
                        </p>
                      )}
                      {esc.email_contato && (
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {esc.email_contato}
                        </p>
                      )}
                      {!esc.telefone && !esc.email_contato && (
                        <span className="text-slate-400">Contato via coordenação</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        Escola Parceira Vértice
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* VISUALIZAÇÃO B: REDE DE ESPECIALISTAS */
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Profissional</th>
                <th className="px-4 py-3">Especialidade</th>
                <th className="px-4 py-3">Contato &amp; Clínica</th>
                {ehGestorClinica && <th className="px-4 py-3">Crianças Vinculadas</th>}
                {ehGestorClinica && <th className="px-4 py-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={ehGestorClinica ? 5 : 3} className="px-4 py-8 text-center text-slate-400">
                    Nenhum especialista encontrado neste filtro.
                  </td>
                </tr>
              ) : (
                filtrados.map((p) => {
                  const vincsProf = vinculos.filter(
                    (v) => v.profissional_id === p.id && alunoMap.has(v.aluno_id)
                  );
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-[#1F3F7A]">
                            <Stethoscope className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-extrabold text-[#1F3F7A]">{p.nome}</p>
                            {p.registro_conselho && (
                              <p className="text-[10.5px] font-semibold text-slate-500">
                                {p.registro_conselho}
                              </p>
                            )}
                            {p.observacoes && (
                              <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">
                                {p.observacoes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="inline-block rounded-full bg-[#EAF2FB] px-2.5 py-1 text-[11px] font-extrabold text-[#1F3F7A]">
                          {p.especialidade}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top space-y-1 text-[11px] text-slate-600">
                        {p.clinica_local && (
                          <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            {p.clinica_local}
                          </p>
                        )}
                        {p.telefone && (
                          <p className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {p.telefone}
                          </p>
                        )}
                        {p.email && (
                          <p className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {p.email}
                          </p>
                        )}
                      </td>

                      {ehGestorClinica && (
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap gap-1.5">
                            {vincsProf.length === 0 ? (
                              <span className="text-[11px] text-slate-400">Sem vínculo ativo</span>
                            ) : (
                              vincsProf.map((v) => (
                                <span
                                  key={v.id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-[#1F3F7A]"
                                >
                                  {alunoMap.get(v.aluno_id)?.nome}
                                  {v.frequencia ? ` (${v.frequencia})` : ""}
                                  <button
                                    type="button"
                                    onClick={() => removerVinculo(v.id)}
                                    className="ml-0.5 cursor-pointer text-slate-400 hover:text-rose-600"
                                    title="Remover vínculo"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                      )}

                      {ehGestorClinica && (
                        <td className="px-4 py-3.5 align-top text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setProfParaVincular(p)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1B3A36] px-3 py-1.5 text-[11px] font-extrabold text-white hover:opacity-95"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Vincular Aluno
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirEditarProfissional(p)}
                              className="cursor-pointer rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                              title="Editar cadastro da clínica"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Adicionar/Editar Profissional (exclusivo para Gestor de Clínica) */}
      {ehGestorClinica && modalProf && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                {editandoId ? "Editar Profissional da Clínica" : "Adicionar Profissional à Clínica"}
              </h3>
              <button
                type="button"
                onClick={() => setModalProf(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={salvarProfissional} className="space-y-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Nome Completo *</label>
                <input
                  required
                  value={profForm.nome}
                  onChange={(e) => setProfForm({ ...profForm, nome: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Especialidade *</label>
                  <select
                    value={profForm.especialidade}
                    onChange={(e) => setProfForm({ ...profForm, especialidade: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    {ESPECIALIDADES.map((esp) => (
                      <option key={esp} value={esp}>
                        {esp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Conselho / Registro</label>
                  <input
                    value={profForm.registro_conselho}
                    onChange={(e) => setProfForm({ ...profForm, registro_conselho: e.target.value })}
                    placeholder="Ex.: CRP 06/12345"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={profForm.telefone}
                  onChange={(e) => setProfForm({ ...profForm, telefone: e.target.value })}
                  placeholder="Telefone / WhatsApp"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  type="email"
                  value={profForm.email}
                  onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                  placeholder="E-mail profissional"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <input
                value={profForm.clinica_local}
                onChange={(e) => setProfForm({ ...profForm, clinica_local: e.target.value })}
                placeholder="Clínica / Consultório / Cidade"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <textarea
                rows={2}
                value={profForm.observacoes}
                onChange={(e) => setProfForm({ ...profForm, observacoes: e.target.value })}
                placeholder="Áreas de atuação e observações..."
                className="w-full rounded-xl border border-slate-200 p-2.5"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalProf(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Vincular Aluno (exclusivo para Gestor de Clínica) */}
      {ehGestorClinica && profParaVincular && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1F3F7A]">
                Vincular Criança a {profParaVincular.nome}
              </h3>
              <button
                type="button"
                onClick={() => setProfParaVincular(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={vincularAluno} className="space-y-3">
              <select
                required
                value={vincForm.aluno_id}
                onChange={(e) => setVincForm({ ...vincForm, aluno_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
              >
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} ({a.ano_escolar || "Série"})
                  </option>
                ))}
              </select>
              <input
                value={vincForm.frequencia}
                onChange={(e) => setVincForm({ ...vincForm, frequencia: e.target.value })}
                placeholder="Frequência (ex.: 1x/semana)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                value={vincForm.foco_atuacao}
                onChange={(e) => setVincForm({ ...vincForm, foco_atuacao: e.target.value })}
                placeholder="Foco do acompanhamento (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfParaVincular(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white"
                >
                  {salvando ? "Vinculando..." : "Confirmar Vínculo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
