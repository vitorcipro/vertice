"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Ticket,
  Copy,
  Check,
  GraduationCap,
  Layers,
  BookOpen,
  Plus,
  CheckCircle2,
  Power,
  Lock,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface EscolaEquipeProps {
  userId: string;
  perfil: any;
  alunos: any[];
  convitesIniciais: any[];
  turmasIniciais: any[];
  disciplinasIniciais: any[];
  alocacoesIniciais: any[];
  membrosIniciais: any[];
  perfisCustomIniciais: any[];
  abaForcada?: "turmas" | "convites";
}

function rotuloPapelConvite(papel?: string): string {
  const p = String(papel || "").toLowerCase();
  if (p === "pai") return "Família / Responsável";
  if (p === "diretor_escola") return "Diretor(a) Escolar";
  if (p === "coordenador_escola") return "Coordenador(a) Pedagógico(a)";
  if (p === "professor_aee") return "Professor(a) do AEE";
  if (p === "professor") return "Professor(a)";
  if (p === "apoio_escolar") return "Apoio Escolar (AT / Mediador)";
  if (p === "profissional_apoio" || p === "profissional") return "Equipe Clínica Externa";
  return papel || "Participante";
}

function gerarCodigoAleatorio(prefixo: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let p1 = "";
  let p2 = "";
  for (let i = 0; i < 4; i++) {
    p1 += chars[Math.floor(Math.random() * chars.length)];
    p2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefixo}-${p1}-${p2}`;
}

export function EscolaEquipeClient({
  userId,
  perfil,
  alunos,
  convitesIniciais,
  turmasIniciais,
  disciplinasIniciais,
  alocacoesIniciais,
  membrosIniciais,
  perfisCustomIniciais,
  abaForcada,
}: EscolaEquipeProps) {
  const router = useRouter();
  const escolaId = perfil?.escola_id || "22222222-2222-2222-2222-222222222201";
  const userTipo = perfil?.tipo || "professor";
  const podeGerir = ["master", "adm", "diretor_escola", "coordenador_escola"].includes(userTipo);
  const isDiretorOuMaster = ["master", "adm", "diretor_escola"].includes(userTipo);

  const [abaLocal, setAba] = useState<"turmas" | "convites">(abaForcada || "turmas");
  const aba = abaForcada || abaLocal;
  const [toast, setToast] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Turmas
  const [turmas, setTurmas] = useState<any[]>(turmasIniciais);
  const [novaTurmaNome, setNovaTurmaNome] = useState("");
  const [novaTurmaEtapa, setNovaTurmaEtapa] = useState("Ensino Fundamental I");
  const [novaTurmaTurno, setNovaTurmaTurno] = useState("Manhã");

  // Alocação de Professor em Turma
  const [membros, setMembros] = useState<any[]>(membrosIniciais);
  const docentesAlocaveis = useMemo(() => membros.filter((m) => m.ativo !== false && ["professor", "professor_aee"].includes(String(m.tipo_base || "").toLowerCase())), [membros]);
  const [alocacoes, setAlocacoes] = useState<any[]>(alocacoesIniciais);
  const [alocTurmaId, setAlocTurmaId] = useState(turmasIniciais[0]?.id || "");
  const [alocMembroId, setAlocMembroId] = useState(() => (membrosIniciais || []).find((m) => m.ativo !== false && ["professor", "professor_aee"].includes(String(m.tipo_base || "").toLowerCase()))?.id || "");
  const [alocDisciplina, setAlocDisciplina] = useState("Polivalente (Sala)");

  // Alocação de Estudantes (lista escalável com busca e filtro)
  const [alunosLocais, setAlunosLocais] = useState<any[]>(alunos);
  const [buscaAluno, setBuscaAluno] = useState("");
  const [filtroTurmaAluno, setFiltroTurmaAluno] = useState("todas");

  // Perfis Customizados + Adicionar Professor/Membro
  const [perfisCustom, setPerfisCustom] = useState<any[]>(perfisCustomIniciais);
  const [modalNovoPerfil, setModalNovoPerfil] = useState(false);
  const [novoPerfilForm, setNovoPerfilForm] = useState({
    titulo: "",
    descricao: "",
    nivel_base: "professor",
  });

  const [modalNovoMembro, setModalNovoMembro] = useState(false);
  const [novoMembroForm, setNovoMembroForm] = useState({
    nome: "",
    email: "",
    telefone: "",
    funcao_titulo: "Professor(a)",
    tipo_base: "professor",
  });

  // Convites
  const [convites, setConvites] = useState<any[]>(convitesIniciais);
  const [alunoIdConvite, setAlunoIdConvite] = useState(alunos[0]?.id || "");
  const [papelDestino, setPapelDestino] = useState<string>("pai");
  const [gerando, setGerando] = useState(false);
  const [codigoGerado, setCodigoGerado] = useState<string | null>(null);
  const [copiou, setCopiou] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const PERFIS_PADRAO = [
    {
      titulo: "Diretor(a) Escolar",
      desc: "Visão institucional completa, libera/revoga acessos da equipe e homologa governança da escola.",
    },
    {
      titulo: "Coordenador(a) Pedagógico(a)",
      desc: "Organiza turmas, cobra e homologa PEIs, aprova atividades adaptadas DUA e convida equipe/família.",
    },
    {
      titulo: "Professor(a) do AEE",
      desc: "Sala de Recursos: conduz Estudo de Caso, elabora PAEE, programas pré-acadêmicos e co-elabora PEI.",
    },
    {
      titulo: "Professor(a)",
      desc: "Acessa a ficha de barreiras/hiperfocos dos alunos da sua turma, co-elabora PEI e adapta atividades.",
    },
    {
      titulo: "Apoio Escolar (AT / Mediador)",
      desc: "Consulta o Resumo Rápido (1 pág.), executa programas pré-acadêmicos e registra diário funcional.",
    },
  ];

  const turmaMap = useMemo(() => new Map(turmas.map((t) => [t.id, t])), [turmas]);

  const alunosFiltrados = useMemo(() => {
    const q = buscaAluno.trim().toLowerCase();
    return alunosLocais.filter((al) => {
      const okQ =
        !q ||
        String(al.nome || "").toLowerCase().includes(q) ||
        String(al.ano_escolar || "").toLowerCase().includes(q);
      const okTurma =
        filtroTurmaAluno === "todas" ||
        (filtroTurmaAluno === "sem_turma" ? !al.turma_id : al.turma_id === filtroTurmaAluno);
      return okQ && okTurma;
    });
  }, [alunosLocais, buscaAluno, filtroTurmaAluno]);

  async function criarTurma(e: React.FormEvent) {
    e.preventDefault();
    if (!novaTurmaNome.trim() || !podeGerir) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_turmas")
        .insert({
          escola_id: escolaId,
          nome: novaTurmaNome.trim(),
          etapa_ensino: novaTurmaEtapa,
          turno: novaTurmaTurno,
          ano_letivo: new Date().getFullYear(),
          ativa: true,
        })
        .select("*")
        .single();
      if (error) alert(error.message);
      else if (data) {
        setTurmas((prev) => [...prev, data]);
        if (!alocTurmaId) setAlocTurmaId(data.id);
        setNovaTurmaNome("");
        notify(`Turma "${data.nome}" cadastrada!`);
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function alocarProfessorTurma(e: React.FormEvent) {
    e.preventDefault();
    if (!alocTurmaId || !podeGerir) return;
    const membro = docentesAlocaveis.find((m) => m.id === alocMembroId);
    if (!membro) {
      alert("Cadastre um professor na aba Equipe & Convites primeiro.");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_professor_turmas")
        .insert({
          escola_id: escolaId,
          turma_id: alocTurmaId,
          professor_id: membro.usuario_id || null,
          professor_nome: membro.nome,
          disciplina: alocDisciplina,
          ativo: true,
        })
        .select("*")
        .single();
      if (error) alert(error.message);
      else if (data) {
        setAlocacoes((prev) => [data, ...prev]);
        notify(`${membro.nome} alocado(a) na turma!`);
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAcessoAlocacao(aloc: any) {
    if (!podeGerir) return;
    const novo = !aloc.ativo;
    setAlocacoes((prev) => prev.map((x) => (x.id === aloc.id ? { ...x, ativo: novo } : x)));
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_professor_turmas").update({ ativo: novo }).eq("id", aloc.id);
    notify(novo ? "Acesso à turma reativado." : "Acesso revogado.");
  }

  async function mudarTurmaAluno(alunoId: string, novaTurmaId: string) {
    if (!podeGerir) return;
    const turmaObj = turmas.find((t) => t.id === novaTurmaId);
    if (turmaObj) {
      const capMax = Number(turmaObj.capacidade_maxima || 32);
      const ocupacaoAtual = alunosLocais.filter((a) => a.turma_id === novaTurmaId && a.id !== alunoId).length;
      if (ocupacaoAtual >= capMax) {
        const confirmar = window.confirm("A turma " + turmaObj.nome + " ja atingiu o limite de " + capMax + " estudantes (" + ocupacaoAtual + "/" + capMax + "). Deseja mover mesmo assim ou prefere cancelar e usar a Alocacao Automatica para abrir a proxima letra?");
        if (!confirmar) return;
      }
    }
    setAlunosLocais((prev) =>
      prev.map((a) =>
        a.id === alunoId
          ? { ...a, turma_id: novaTurmaId || null, ano_escolar: turmaObj?.nome || a.ano_escolar }
          : a
      )
    );
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("alunos")
      .update({
        turma_id: novaTurmaId || null,
        ano_escolar: turmaObj?.nome || undefined,
      })
      .eq("id", alunoId);
    if (error) alert(error.message);
    else notify("Estudante atualizado na turma!");
  }

  async function criarPerfilCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!novoPerfilForm.titulo.trim() || !podeGerir) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_perfis_custom")
        .insert({
          escola_id: escolaId,
          titulo: novoPerfilForm.titulo.trim(),
          descricao: novoPerfilForm.descricao.trim(),
          nivel_base: novoPerfilForm.nivel_base,
          ativo: true,
        })
        .select("*")
        .single();
      if (error) alert(error.message);
      else if (data) {
        setPerfisCustom((prev) => [...prev, data]);
        setModalNovoPerfil(false);
        setNovoPerfilForm({ titulo: "", descricao: "", nivel_base: "professor" });
        notify(`Perfil "${data.titulo}" adicionado à escola!`);
      }
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarMembroEquipe(e: React.FormEvent) {
    e.preventDefault();
    if (!novoMembroForm.nome.trim() || !podeGerir) return;
    if (!novoMembroForm.email.trim() || !novoMembroForm.email.includes("@")) {
      alert("Informe um e-mail institucional valido para enviar o convite a este membro.");
      return;
    }
    if (novoMembroForm.tipo_base === "diretor_escola" && !isDiretorOuMaster) {
      alert("Apenas a Direcao Escolar pode cadastrar ou convidar outro Diretor(a).");
      return;
    }
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("escola_membros_equipe")
        .insert({
          escola_id: escolaId,
          nome: novoMembroForm.nome.trim(),
          email: novoMembroForm.email.trim(),
          telefone: novoMembroForm.telefone.trim(),
          funcao_titulo: novoMembroForm.funcao_titulo,
          tipo_base: novoMembroForm.tipo_base,
          ativo: false,
        })
        .select("*")
        .single();
      if (error) alert(error.message);
      else if (data) {
        setMembros((prev) => [...prev, data]);
        if (!alocMembroId) setAlocMembroId(data.id);
        setModalNovoMembro(false);
        setNovoMembroForm({
          nome: "",
          email: "",
          telefone: "",
          funcao_titulo: "Professor(a)",
          tipo_base: "professor",
        });
        notify(`${data.nome} adicionado(a) à equipe escolar!`);
        router.refresh();
      }
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivoMembro(m: any) {
    if (!podeGerir) return;
    const novo = !m.ativo;
    setMembros((prev) => prev.map((x) => (x.id === m.id ? { ...x, ativo: novo } : x)));
    const supabase = createVerticeBrowserClient();
    await supabase.from("escola_membros_equipe").update({ ativo: novo }).eq("id", m.id);
    notify(novo ? "Membro reativado." : "Membro desativado.");
  }

  async function gerarConvite(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoIdConvite) return;
    setGerando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const alunoObj = alunosLocais.find((a) => a.id === alunoIdConvite);
      let codigoFinal = "";

      // Tenta RPC oficial gerar_codigo_convite_unico
      const { data: rpcData, error: rpcErr } = await supabase.rpc("gerar_codigo_convite_unico", {
        p_aluno_id: alunoIdConvite,
        p_papel_destino: papelDestino,
        p_observacao: `Convite gerado por ${perfil?.escola_nome || "Escola"}`,
        p_dias_validade: 7,
      });

      if (!rpcErr && Array.isArray(rpcData) && rpcData[0]?.codigo) {
        codigoFinal = rpcData[0].codigo;
      } else {
        // Fallback garantido na tabela vinculos
        const codFallback = gerarCodigoAleatorio("ESC");
        const { error: insErr } = await supabase.from("vinculos").insert({
          aluno_id: alunoIdConvite,
          papel: ["pai", "professor", "profissional_apoio"].includes(papelDestino)
            ? papelDestino
            : "professor",
          relacao_label: `${rotuloPapelConvite(papelDestino)} — ${alunoObj?.nome || "Estudante"}`,
          codigo_convite: codFallback,
          autorizado_lgpd: true,
          gerado_por: userId || null,
          status_convite: "ativo",
        });
        if (insErr) {
          alert("Não foi possível gerar o convite: " + insErr.message);
          return;
        }
        codigoFinal = codFallback;
      }

      setCodigoGerado(codigoFinal);
      setConvites((prev) => [
        {
          id: crypto.randomUUID(),
          codigo: codigoFinal,
          aluno_id: alunoIdConvite,
          aluno_nome: alunoObj?.nome || "Estudante",
          papel: papelDestino,
          usado: false,
          status: "Aguardando",
          criado_em: new Date().toISOString(),
        },
        ...prev,
      ]);
      notify("Código de convite gerado com sucesso!");
      router.refresh();
    } finally {
      setGerando(false);
    }
  }

  function copiarCodigo(cod: string, comLink = false) {
    const txt = comLink
      ? `Olá! Você foi convidado(a) pela escola ${perfil?.escola_nome || "Vértice"} para acessar a plataforma Vértice.\nLink: ${window.location.origin}/convite?codigo=${encodeURIComponent(cod)}\nCódigo: ${cod}`
      : cod;
    navigator.clipboard.writeText(txt);
    setCopiou(cod);
    setTimeout(() => setCopiou(null), 2500);
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 text-xs">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Abas internas ocultas quando embutido na tela unificada */}
      {!abaForcada && (
      <div className="flex flex-wrap gap-1.5 border-b border-slate-300">
        <button
          type="button"
          onClick={() => setAba("turmas")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
            aba === "turmas"
              ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
              : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
          }`}
        >
          <Layers className="h-3.5 w-3.5 text-[#2D6A4F]" />
          1. Turmas &amp; Alocação ({turmas.length})
        </button>

        <button
          type="button"
          onClick={() => setAba("convites")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 px-4 py-2.5 font-extrabold transition ${
            aba === "convites"
              ? "border-slate-300 bg-white text-[#1B3A36] shadow-2xs"
              : "border-transparent bg-slate-200/75 text-slate-600 hover:bg-white/70"
          }`}
        >
          <Users className="h-3.5 w-3.5 text-[#2D6A4F]" />
          2. Equipe, Perfis &amp; Convites ({membros.length})
        </button>

        <button
          type="button"
          disabled
          title="Módulo de grade de disciplinas estará disponível na versão 2.0"
          className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-t-xl border border-transparent bg-slate-200/50 px-4 py-2.5 font-bold text-slate-400"
        >
          <Lock className="h-3.5 w-3.5" />
          3. Disciplinas
        </button>
      </div>
      )}

      {/* ====================================================================
          ABA 1: TURMAS EM LISTA + ALOCAÇÃO DE ESTUDANTES EM LISTA (ESCALÁVEL)
         ==================================================================== */}
      {aba === "turmas" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Cadastro + Lista de Turmas */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <Plus className="h-4 w-4 text-[#2D6A4F]" />
                Turmas da Escola ({turmas.length})
              </h2>

              {podeGerir && (
                <form onSubmit={criarTurma} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <input
                    required
                    value={novaTurmaNome}
                    onChange={(e) => setNovaTurmaNome(e.target.value)}
                    placeholder="Ex.: 6º Ano B"
                    className="rounded-xl border border-slate-200 px-3 py-2"
                  />
                  <select
                    value={novaTurmaEtapa}
                    onChange={(e) => setNovaTurmaEtapa(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    <option value="Educação Infantil">Ed. Infantil</option>
                    <option value="Ensino Fundamental I">Fund. I (1º–5º)</option>
                    <option value="Ensino Fundamental II">Fund. II (6º–9º)</option>
                    <option value="Ensino Médio">Ensino Médio</option>
                  </select>
                  <select
                    value={novaTurmaTurno}
                    onChange={(e) => setNovaTurmaTurno(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 font-semibold"
                  >
                    <option value="Manhã">Manhã</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Integral">Integral</option>
                  </select>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="cursor-pointer rounded-xl bg-[#1B3A36] px-3 py-2 font-extrabold text-white hover:opacity-95"
                  >
                    + Criar
                  </button>
                </form>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Turma</th>
                      <th className="px-3 py-2">Etapa</th>
                      <th className="px-3 py-2">Turno</th>
                      <th className="px-3 py-2 text-right">Alunos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {turmas.map((tm) => {
                      const qtd = alunosLocais.filter((a) => a.turma_id === tm.id).length;
                      return (
                        <tr key={tm.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2 font-extrabold text-[#1B3A36]">{tm.nome}</td>
                          <td className="px-3 py-2 text-slate-600">{tm.etapa_ensino}</td>
                          <td className="px-3 py-2 text-slate-600">{tm.turno}</td>
                          <td className="px-3 py-2 text-right font-extrabold text-emerald-800">{qtd}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Alocar Professor em Turma */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1B3A36]">
                <GraduationCap className="h-4 w-4 text-[#2D6A4F]" />
                Alocar Professor(a) em Turma
              </h2>
              <p className="text-[11px] text-slate-500">
                Vincule os membros da aba Equipe às turmas correspondentes e revogue o acesso quando o estudante mudar de série.
              </p>

              <form onSubmit={alocarProfessorTurma} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <select
                  disabled={!podeGerir}
                  value={alocMembroId}
                  onChange={(e) => setAlocMembroId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="">Selecionar professor(a)...</option>
                  {docentesAlocaveis.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome} ({m.funcao_titulo})
                    </option>
                  ))}
                </select>

                <select
                  disabled={!podeGerir}
                  value={alocTurmaId}
                  onChange={(e) => setAlocTurmaId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome} ({t.turno})
                    </option>
                  ))}
                </select>

                <select
                  disabled={!podeGerir}
                  value={alocDisciplina}
                  onChange={(e) => setAlocDisciplina(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="Polivalente (Sala)">Polivalente (Sala)</option>
                  <option value="Atendimento Educacional Especializado (AEE)">
                    Atendimento Educacional Especializado (AEE)
                  </option>
                  {disciplinasIniciais.map((d) => (
                    <option key={d.id} value={d.nome}>
                      {d.nome}
                    </option>
                  ))}
                </select>

                {podeGerir && (
                  <button
                    type="submit"
                    disabled={salvando || membros.length === 0}
                    className="sm:col-span-2 cursor-pointer rounded-xl bg-emerald-700 py-2 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Liberar Acesso do Docente à Turma
                  </button>
                )}
              </form>
            </section>
          </div>

          {/* Alocação de Estudantes por Turma em LISTA/TABELA (escalável p/ 1.000+ alunos) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#1B3A36]">
                Alocação de Estudantes nas Turmas ({alunosFiltrados.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={buscaAluno}
                    onChange={(e) => setBuscaAluno(e.target.value)}
                    placeholder="Buscar estudante..."
                    className="w-52 rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
                <select
                  value={filtroTurmaAluno}
                  onChange={(e) => setFiltroTurmaAluno(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold"
                >
                  <option value="todas">Todas as turmas</option>
                  <option value="sem_turma">Sem turma</option>
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Estudante</th>
                    <th className="px-3.5 py-2.5">Série / Ano</th>
                    <th className="px-3.5 py-2.5">Responsável</th>
                    <th className="px-3.5 py-2.5 text-right">Turma Alocada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alunosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3.5 py-6 text-center text-slate-400">
                        Nenhum estudante encontrado neste filtro.
                      </td>
                    </tr>
                  ) : (
                    alunosFiltrados.map((al) => (
                      <tr key={al.id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5 font-extrabold text-[#1B3A36]">{al.nome}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{al.ano_escolar || "—"}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{al.responsavel_1 || "Família"}</td>
                        <td className="px-3.5 py-2.5 text-right">
                          <select
                            disabled={!podeGerir}
                            value={al.turma_id || ""}
                            onChange={(e) => mudarTurmaAluno(al.id, e.target.value)}
                            className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1B3A36]"
                          >
                            <option value="">Selecionar turma...</option>
                            {turmas.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.nome} ({t.turno})
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Lista de Docentes Alocados */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#1B3A36]">
              Professores Alocados nas Turmas ({alocacoes.length})
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Docente</th>
                    <th className="px-3.5 py-2.5">Turma</th>
                    <th className="px-3.5 py-2.5">Atuação / Disciplina</th>
                    <th className="px-3.5 py-2.5">Acesso</th>
                    {podeGerir && <th className="px-3.5 py-2.5 text-right">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alocacoes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3.5 py-6 text-center text-slate-400">
                        Nenhum professor alocado ainda.
                      </td>
                    </tr>
                  ) : (
                    alocacoes.map((aloc) => (
                      <tr key={aloc.id}>
                        <td className="px-3.5 py-2.5 font-extrabold text-[#1B3A36]">
                          {aloc.professor_nome}
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold">
                          {turmaMap.get(aloc.turma_id)?.nome || "Turma"}
                        </td>
                        <td className="px-3.5 py-2.5">{aloc.disciplina}</td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              aloc.ativo
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {aloc.ativo ? "Ativo" : "Revogado"}
                          </span>
                        </td>
                        {podeGerir && (
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => alternarAcessoAlocacao(aloc)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50"
                            >
                              <Power className="h-3 w-3" />
                              {aloc.ativo ? "Revogar" : "Reativar"}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          ABA 2: PERFIS DA ESCOLA (SEM TAG BD) + LISTA DE PROFESSORES + CONVITES
         ==================================================================== */}
      {aba === "convites" && (
        <div className="space-y-5">
          {/* Perfis da Escola (sem tags técnicas de BD + botão Adicionar Perfil) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#2D6A4F]" />
                <div>
                  <h2 className="text-base font-extrabold text-[#1B3A36]">
                    Perfis de Acesso da Escola ({perfil?.escola_nome || "Unidade Escolar"})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Cada colaborador possui login individual com auditoria completa (LGPD Art. 14).
                  </p>
                </div>
              </div>
              {podeGerir && (
                <button
                  type="button"
                  onClick={() => setModalNovoPerfil(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 font-extrabold text-[#1B3A36] hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Perfil
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {PERFIS_PADRAO.map((p) => (
                <div
                  key={p.titulo}
                  className="space-y-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5"
                >
                  <h3 className="font-extrabold text-[#1B3A36]">{p.titulo}</h3>
                  <p className="text-[10.5px] leading-relaxed text-slate-600">{p.desc}</p>
                </div>
              ))}
              {perfisCustom.map((pc) => (
                <div
                  key={pc.id}
                  className="space-y-1.5 rounded-2xl border border-[#5A94D4]/35 bg-[#EAF2FB]/40 p-3.5"
                >
                  <h3 className="font-extrabold text-[#1F3F7A]">{pc.titulo}</h3>
                  <p className="text-[10.5px] leading-relaxed text-slate-600">
                    {pc.descricao || "Perfil personalizado da unidade escolar."}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Lista de Professores e Membros da Escola + Botão Adicionar Professor */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#1B3A36]">
                  Equipe &amp; Professores Cadastrados na Escola ({membros.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Cadastre professores, coordenadores, AEE e profissionais de apoio para alocá-los nas turmas.
                </p>
              </div>
              {podeGerir && (
                <button
                  type="button"
                  onClick={() => setModalNovoMembro(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B3A36] px-4 py-2 font-extrabold text-white hover:opacity-95"
                >
                  <UserPlus className="h-3.5 w-3.5 text-emerald-300" />
                  Adicionar Professor / Membro
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Nome</th>
                    <th className="px-3.5 py-2.5">Função / Perfil</th>
                    <th className="px-3.5 py-2.5">Contato</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    {podeGerir && <th className="px-3.5 py-2.5 text-right">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {membros.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3.5 py-6 text-center text-slate-400">
                        Nenhum professor cadastrado ainda. Clique em &ldquo;Adicionar Professor / Membro&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    membros.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5 font-extrabold text-[#1B3A36]">{m.nome}</td>
                        <td className="px-3.5 py-2.5">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-900">
                            {m.funcao_titulo}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">
                          {m.email || "—"} {m.telefone ? `• ${m.telefone}` : ""}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              m.ativo
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {m.ativo ? "Ativo" : "Inativo"}
                          </span>
                        </td>
                        {podeGerir && (
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => alternarAtivoMembro(m)}
                              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-700 hover:bg-slate-50"
                            >
                              {m.ativo ? "Desativar" : "Reativar"}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Gerador de Convites + Últimos Convites Gerados (CORRIGIDO) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#1B3A36]">
                <Ticket className="h-4 w-4 text-[#2D6A4F]" />
                Gerar Código de Convite por Estudante
              </h3>

              <form onSubmit={gerarConvite} className="space-y-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Estudante *</label>
                  <select
                    required
                    value={alunoIdConvite}
                    onChange={(e) => setAlunoIdConvite(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                  >
                    {alunosLocais.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome} ({a.ano_escolar || "Turma"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">Quem você vai convidar? *</label>
                  <select
                    value={papelDestino}
                    onChange={(e) => setPapelDestino(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                  >
                    <option value="pai">Família / Responsável (30 dias grátis no App Família)</option>
                    {isDiretorOuMaster && <option value="diretor_escola">Diretor(a) Escolar</option>}
                    <option value="coordenador_escola">Coordenador(a) Pedagógico(a)</option>
                    <option value="professor_aee">Professor(a) do AEE (Sala de Recursos)</option>
                    <option value="professor">Professor(a)</option>
                    <option value="apoio_escolar">Apoio Escolar (AT / Mediador)</option>
                    <option value="profissional_apoio">Equipe Clínica Externa (Psicólogo, Fono, TO, Psicopedagogo)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={gerando || !alunoIdConvite}
                  className="w-full cursor-pointer rounded-xl bg-[#1B3A36] py-2.5 font-extrabold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {gerando ? "Gerando código..." : "Gerar Código de Acesso"}
                </button>
              </form>

              {codigoGerado && (
                <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
                  <p className="font-extrabold text-emerald-900">Código gerado com sucesso!</p>
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2">
                    <code className="font-mono text-base font-extrabold text-[#1B3A36]">
                      {codigoGerado}
                    </code>
                    <button
                      type="button"
                      onClick={() => copiarCodigo(codigoGerado, true)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white"
                    >
                      {copiou === codigoGerado ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiou === codigoGerado ? "Copiado!" : "Copiar WhatsApp"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#1B3A36]">
                <Users className="h-4 w-4 text-[#2D6A4F]" />
                Últimos Convites Gerados ({convites.length})
              </h3>
              <div className="vertice-scroll max-h-[320px] space-y-2 overflow-y-auto pr-1">
                {convites.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-slate-400">
                    Nenhum código gerado ainda.
                  </p>
                ) : (
                  convites.map((cv) => (
                    <div
                      key={cv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <code className="font-mono text-xs font-extrabold text-[#1B3A36]">
                            {cv.codigo}
                          </code>
                          <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                            {cv.aluno_nome}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-slate-500">
                          Perfil: <strong>{rotuloPapelConvite(cv.papel)}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            cv.usado
                              ? "bg-emerald-100 text-emerald-800"
                              : cv.status === "Revogado"
                              ? "bg-slate-200 text-slate-600"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {cv.status}
                        </span>
                        {!cv.usado && cv.status !== "Revogado" && (
                          <button
                            type="button"
                            onClick={() => copiarCodigo(cv.codigo, true)}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-[#1B3A36] hover:bg-emerald-50"
                          >
                            {copiou === cv.codigo ? "Copiado" : "Copiar"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Modal Adicionar Perfil Customizado */}
      {modalNovoPerfil && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1B3A36]">Adicionar Novo Perfil Escolar</h3>
              <button
                type="button"
                onClick={() => setModalNovoPerfil(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={criarPerfilCustom} className="space-y-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Nome do Perfil *</label>
                <input
                  required
                  value={novoPerfilForm.titulo}
                  onChange={(e) => setNovoPerfilForm({ ...novoPerfilForm, titulo: e.target.value })}
                  placeholder="Ex.: Orientador(a) Educacional, Supervisor(a)..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Nível de Permissão Base</label>
                <select
                  value={novoPerfilForm.nivel_base}
                  onChange={(e) => setNovoPerfilForm({ ...novoPerfilForm, nivel_base: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="coordenador_escola">Gestão / Coordenação</option>
                  <option value="professor_aee">Atendimento AEE</option>
                  <option value="professor">Docente / Professor(a)</option>
                  <option value="apoio_escolar">Consulta &amp; Apoio Diário</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Descrição das Responsabilidades</label>
                <textarea
                  rows={2}
                  value={novoPerfilForm.descricao}
                  onChange={(e) => setNovoPerfilForm({ ...novoPerfilForm, descricao: e.target.value })}
                  placeholder="O que este perfil acompanha no dia a dia da escola..."
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoPerfil(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white"
                >
                  Salvar Perfil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Adicionar Professor / Membro da Equipe */}
      {modalNovoMembro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-[#1B3A36]">
                Adicionar Professor(a) / Membro da Escola
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoMembro(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={adicionarMembroEquipe} className="space-y-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Nome Completo *</label>
                <input
                  required
                  value={novoMembroForm.nome}
                  onChange={(e) => setNovoMembroForm({ ...novoMembroForm, nome: e.target.value })}
                  placeholder="Ex.: Profa. Mariana Lima"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  required
                  value={novoMembroForm.email}
                  onChange={(e) => setNovoMembroForm({ ...novoMembroForm, email: e.target.value })}
                  placeholder="E-mail institucional *"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  value={novoMembroForm.telefone}
                  onChange={(e) => setNovoMembroForm({ ...novoMembroForm, telefone: e.target.value })}
                  placeholder="Telefone / WhatsApp"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Perfil / Função *</label>
                <select
                  value={novoMembroForm.funcao_titulo}
                  onChange={(e) => {
                    const titulo = e.target.value;
                    const custom = perfisCustom.find((pc) => pc.titulo === titulo);
                    let base = "professor";
                    if (custom) base = custom.nivel_base;
                    else if (titulo.includes("Diretor")) base = "diretor_escola";
                    else if (titulo.includes("Coordenador")) base = "coordenador_escola";
                    else if (titulo.includes("AEE")) base = "professor_aee";
                    else if (titulo.includes("Apoio")) base = "apoio_escolar";
                    setNovoMembroForm({ ...novoMembroForm, funcao_titulo: titulo, tipo_base: base });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  {isDiretorOuMaster && <option value="Diretor(a) Escolar">Diretor(a) Escolar</option>}
                  <option value="Coordenador(a) Pedagógico(a)">Coordenador(a) Pedagógico(a)</option>
                  <option value="Professor(a) do AEE">Professor(a) do AEE</option>
                  <option value="Professor(a)">Professor(a)</option>
                  <option value="Apoio Escolar (AT / Mediador)">Apoio Escolar (AT / Mediador)</option>
                  {perfisCustom.map((pc) => (
                    <option key={pc.id} value={pc.titulo}>
                      {pc.titulo}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoMembro(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="cursor-pointer rounded-xl bg-[#1B3A36] px-5 py-2 font-extrabold text-white"
                >
                  {salvando ? "Salvando..." : "Salvar Membro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
