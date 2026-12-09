"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  ShieldCheck,
  Building2,
  Plus,
  Copy,
  Check,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  X,
  Lock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminProps {
  perfil: any;
  userEmail: string;
  alunos: any[];
  vinculos: any[];
  logsIa: any[];
}

function gerarCodigoConvite(nomeAluno: string): string {
  const prefixo = (nomeAluno || "ALUNO")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, "X");
  const sufixo = Math.floor(1000 + Math.random() * 9000);
  return `VRT-${prefixo}-${sufixo}`;
}

function formatarPapelExibicao(papel?: string | null): string {
  const p = (papel || "").toLowerCase();
  if (p === "pai") return "Família / Responsável";
  if (p === "professor") return "Escola";
  if (p === "aluno") return "Criança";
  if (p === "profissional_apoio") return "Profissional de Apoio";
  if (p === "profissional" || p === "profissional_responsavel") return "Profissional Responsável";
  if (p === "adm" || p === "master") return "Coordenação";
  return papel || "Participante";
}

export function AdministracaoClient({
  perfil,
  userEmail,
  alunos,
  vinculos,
  logsIa,
}: AdminProps) {
  const router = useRouter();
  const [aba, setAba] = useState<"convites" | "auditoria" | "clinica">("convites");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  // Modal Novo Convite LGPD
  const [modalConvite, setModalConvite] = useState(false);
  const [convForm, setConvForm] = useState({
    aluno_id: alunos[0]?.id || "",
    papel: "professor",
    relacao_label: "",
  });

  // Form Dados da Clínica / Profissional
  const [clinicaForm, setClinicaForm] = useState({
    nome_completo:
      perfil?.tipo === "master"
        ? "Dra. Helena Vasconcelos"
        : perfil?.nome_completo || "Dra. Helena Vasconcelos",
    especialidade: perfil?.especialidade || "Psicopedagoga Clínica & Psicanalista",
    registro_conselho: perfil?.registro_conselho || "ABPp / CRP-SP",
    clinica_nome: perfil?.clinica_nome || "Vértice — Núcleo de Desenvolvimento Integral",
    telefone: perfil?.telefone || "(11) 99999-0000",
  });

  // Filtro da Auditoria IA
  const [filtroAuditoria, setFiltroAuditoria] = useState<"todos" | "pendentes">("todos");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  }

  const alunosMap = useMemo(
    () => new Map(alunos.map((a) => [a.id, a])),
    [alunos]
  );

  const logsFiltrados = useMemo(() => {
    if (filtroAuditoria === "pendentes") {
      return logsIa.filter(
        (l) => l.requer_aprovacao_profissional || l.status_aprovacao === "pendente_aprovacao"
      );
    }
    return logsIa;
  }, [logsIa, filtroAuditoria]);

  const pendentesCount = useMemo(
    () =>
      logsIa.filter(
        (l) =>
          (l.requer_aprovacao_profissional || l.status_aprovacao === "pendente_aprovacao") &&
          l.status_aprovacao !== "aprovado"
      ).length,
    [logsIa]
  );

  async function copiarCodigo(id: string, cod: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cod);
      } else {
        const ta = document.createElement("textarea");
        ta.value = cod;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = cod;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {}
    }
    setCopiadoId(id);
    notify(`Código ${cod} copiado!`);
    setTimeout(() => setCopiadoId(null), 2500);
  }

  async function handleCriarConvite(e: React.FormEvent) {
    e.preventDefault();
    if (!convForm.aluno_id || !convForm.relacao_label.trim()) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const alunoObj = alunosMap.get(convForm.aluno_id);
    const codigo = gerarCodigoConvite(alunoObj?.nome || "VRT");

    const { error } = await supabase.from("vinculos").insert({
      aluno_id: convForm.aluno_id,
      papel: convForm.papel,
      relacao_label: convForm.relacao_label.trim(),
      codigo_convite: codigo,
      autorizado_lgpd: true,
      gerado_por: perfil?.id || null,
      status_convite: "ativo",
      ativo: true,
    });

    setSalvando(false);
    if (error) {
      alert("Erro ao gerar código de convite: " + error.message);
    } else {
      setConvForm({ ...convForm, relacao_label: "" });
      setModalConvite(false);
      notify(`Código ${codigo} gerado com sucesso!`);
      router.refresh();
    }
  }

  async function handleRevogarVinculo(v: any) {
    if (!confirm(`Revogar o acesso de "${v.relacao_label}" (${v.codigo_convite})?`)) return;
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("vinculos")
      .update({ ativo: false, status_convite: "revogado", autorizado_lgpd: false })
      .eq("id", v.id);

    if (!error) {
      notify("Acesso revogado conforme LGPD!");
      router.refresh();
    }
  }

  async function handleValidarLogIa(logId: string) {
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase
      .from("logs_interacao_ia")
      .update({ status_aprovacao: "aprovado", requer_aprovacao_profissional: false })
      .eq("id", logId);

    if (!error) {
      notify("Interação auditada e marcada como validada!");
      router.refresh();
    }
  }

  async function handleSalvarClinica(e: React.FormEvent) {
    e.preventDefault();
    if (!perfil?.id) return;
    setSalvando(true);
    const supabase = createVerticeBrowserClient();

    const { error } = await supabase
      .from("perfis_usuarios")
      .update({
        nome_completo: clinicaForm.nome_completo.trim(),
        especialidade: clinicaForm.especialidade.trim(),
        registro_conselho: clinicaForm.registro_conselho.trim() || null,
        clinica_nome: clinicaForm.clinica_nome.trim() || null,
        telefone: clinicaForm.telefone.trim() || null,
      })
      .eq("id", perfil.id);

    setSalvando(false);
    if (error) {
      alert("Erro ao salvar dados da clínica: " + error.message);
    } else {
      notify("Dados da clínica e governança atualizados!");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* Cabeçalho + Resumo Rápido */}
      <section className="rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#1F3F7A]">
              Administração, Governança IA &amp; LGPD
            </h2>
            <p className="text-xs text-[#575755]">
              Controle de códigos de acesso de famílias e escolas, auditoria ética do Agente IA e dados institucionais.
            </p>
          </div>

          {aba === "convites" && (
            <button
              type="button"
              onClick={() => setModalConvite(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F3F7A] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Gerar Código de Convite
            </button>
          )}
        </div>

        {/* 3 Abas */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#BFBFBF]/60 pt-4">
          <button
            type="button"
            onClick={() => setAba("convites")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              aba === "convites"
                ? "bg-[#1F3F7A] text-white shadow-xs"
                : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Convites &amp; Acessos LGPD ({vinculos.length})
          </button>

          <button
            type="button"
            onClick={() => setAba("auditoria")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              aba === "auditoria"
                ? "bg-[#3C5F6E] text-white shadow-xs"
                : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Auditoria &amp; Governança IA ({logsIa.length})
            {pendentesCount > 0 && (
              <span className="rounded-full bg-[#D04545] px-1.5 py-0.5 text-[10px] text-white">
                {pendentesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAba("clinica")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              aba === "clinica"
                ? "bg-[#284C3D] text-white shadow-xs"
                : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Dados da Clínica &amp; Regras Éticas
          </button>
        </div>
      </section>

      {/* ====================================================================
          ABA 1 — CONVITES & VÍNCULOS LGPD
         ==================================================================== */}
      {aba === "convites" && (
        <div className="overflow-x-auto rounded-2xl border border-[#D1D3CB] bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7E7E7] bg-[#F6F6F6] text-xs uppercase text-[#575755]">
              <tr>
                <th className="px-4 py-3">Criança / Adolescente</th>
                <th className="px-4 py-3">Papel</th>
                <th className="px-4 py-3">Pessoa / Instituição</th>
                <th className="px-4 py-3">Código de Convite</th>
                <th className="px-4 py-3">Status LGPD</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F3F3]">
              {vinculos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#929292]">
                    Nenhum código de convite gerado ainda. Clique em <strong>+ Gerar Código de Convite</strong>.
                  </td>
                </tr>
              ) : (
                vinculos.map((v) => {
                  const aluno = alunosMap.get(v.aluno_id);
                  const revogado = v.ativo === false || v.status_convite === "revogado";
                  return (
                    <tr key={v.id} className="hover:bg-[#F6F6F6]/70">
                      <td className="px-4 py-3 font-bold text-[#1F3F7A]">
                        {aluno ? (
                          <Link href={`/profissional/criancas/${aluno.id}`} className="hover:underline">
                            {aluno.nome}
                          </Link>
                        ) : (
                          "Aluno"
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-[#363636]">
                        {v.papel === "professor" ? "Escola / Professor" : v.papel}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#575755]">{v.relacao_label || "—"}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-lg border border-[#D1D3CB] bg-[#F6F6F6] px-2.5 py-1 font-mono text-xs font-bold text-[#152A21]">
                          {v.codigo_convite || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            revogado
                              ? "bg-[#FDEBEB] text-[#A80003]"
                              : "bg-[#E7F7F0] text-[#284C3D]"
                          }`}
                        >
                          {revogado ? "Revogado" : "Ativo • Consentido"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!revogado && v.codigo_convite && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copiarCodigo(v.id, v.codigo_convite)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#D1D1D1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#363636] hover:bg-[#EAF2FB]"
                            >
                              {copiadoId === v.id ? (
                                <Check className="h-3.5 w-3.5 text-[#284C3D]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {copiadoId === v.id ? "Copiado" : "Copiar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRevogarVinculo(v)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#D04545] hover:bg-rose-50"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Revogar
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
      )}

      {/* ====================================================================
          ABA 2 — AUDITORIA & GOVERNANÇA IA
         ==================================================================== */}
      {aba === "auditoria" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltroAuditoria("todos")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                filtroAuditoria === "todos"
                  ? "bg-[#3C5F6E] text-white"
                  : "border border-[#D1D3CB] bg-white text-[#575755]"
              }`}
            >
              Todas as Interações ({logsIa.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroAuditoria("pendentes")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                filtroAuditoria === "pendentes"
                  ? "bg-[#D04545] text-white"
                  : "border border-[#D1D3CB] bg-white text-[#575755]"
              }`}
            >
              Sinalizados / Aguardando Ciência ({pendentesCount})
            </button>
          </div>

          <div className="vertice-scroll max-h-[520px] space-y-3 overflow-y-auto rounded-2xl border border-[#D1D3CB] bg-[#D7D9D1] p-4">
            {logsFiltrados.map((l) => {
              const aluno = l.aluno_id ? alunosMap.get(l.aluno_id) : null;
              const pendente =
                (l.requer_aprovacao_profissional || l.status_aprovacao === "pendente_aprovacao") &&
                l.status_aprovacao !== "aprovado";

              return (
                <div
                  key={l.id}
                  className={`rounded-xl border p-4 text-xs ${
                    pendente
                      ? "border-amber-300 bg-amber-50/90"
                      : "border-[#D1D1D1] bg-white"
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#1F3F7A]">
                        {l.usuario_nome || formatarPapelExibicao(l.usuario_papel)}
                      </span>
                      <span className="rounded bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1F3F7A]">
                        {formatarPapelExibicao(l.usuario_papel)}
                      </span>
                      {aluno && (
                        <Link
                          href={`/profissional/criancas/${aluno.id}?aba=logs`}
                          className="font-semibold text-[#284C3D] hover:underline"
                        >
                          • {aluno.nome}
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          l.nivel_risco === "vermelho" || l.nivel_risco === "laranja"
                            ? "bg-[#D04545] text-white"
                            : l.nivel_risco === "amarelo"
                            ? "bg-amber-200 text-amber-900"
                            : "bg-[#E7F7F0] text-[#284C3D]"
                        }`}
                      >
                        Risco: {l.nivel_risco}
                      </span>
                      <span className="text-[11px] text-[#929292]">
                        {new Date(l.criado_em).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  </div>

                  <p className="font-semibold text-[#1E1E1E]">
                    Pergunta: &ldquo;{l.mensagem_usuario}&rdquo;
                  </p>
                  <p className="mt-1 text-[#575755] line-clamp-3">{l.resposta_ia}</p>

                  {pendente && (
                    <div className="mt-3 flex items-center justify-between border-t border-amber-200 pt-2.5">
                      <span className="inline-flex items-center gap-1 font-bold text-[#916B00]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Sinalizado pelo Radar de Governança para ciência da profissional
                      </span>
                      <button
                        type="button"
                        onClick={() => handleValidarLogIa(l.id)}
                        className="rounded-lg bg-[#284C3D] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
                      >
                        ✓ Dar Ciência &amp; Validar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ====================================================================
          ABA 3 — DADOS DA CLÍNICA & REGRAS ÉTICAS IMUTÁVEIS
         ==================================================================== */}
      {aba === "clinica" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#D1D3CB] bg-white p-6 shadow-xs">
            <h3 className="mb-1 text-base font-bold text-[#1F3F7A]">
              Identificação da Clínica &amp; Responsável Técnico
            </h3>
            <p className="mb-4 text-xs text-[#575755]">
              Esses dados identificam o cabeçalho de relatórios, planos PEI e encaminhamentos.
            </p>

            <form onSubmit={handleSalvarClinica} className="space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Nome da Clínica / Núcleo</label>
                <input
                  value={clinicaForm.clinica_nome}
                  onChange={(e) => setClinicaForm({ ...clinicaForm, clinica_nome: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Profissional Responsável</label>
                <input
                  value={clinicaForm.nome_completo}
                  onChange={(e) => setClinicaForm({ ...clinicaForm, nome_completo: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Formação / Especialidade</label>
                  <input
                    value={clinicaForm.especialidade}
                    onChange={(e) => setClinicaForm({ ...clinicaForm, especialidade: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Registro Profissional</label>
                  <input
                    value={clinicaForm.registro_conselho}
                    onChange={(e) => setClinicaForm({ ...clinicaForm, registro_conselho: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Telefone Institucional</label>
                  <input
                    value={clinicaForm.telefone}
                    onChange={(e) => setClinicaForm({ ...clinicaForm, telefone: e.target.value })}
                    className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#363636]">Conta Logada</label>
                  <input
                    disabled
                    value={userEmail}
                    className="w-full rounded-xl border border-[#E7E7E7] bg-[#F6F6F6] px-3 py-2 text-sm text-[#929292]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1F3F7A] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90"
                >
                  {salvando ? "Salvando..." : "Salvar Configurações da Clínica"}
                </button>
              </div>
            </form>
          </section>

          {/* Painel de Salvaguardas Éticas e LGPD (somente leitura — Camada 0 imutável) */}
          <section className="rounded-2xl border border-[#D1D3CB] bg-white p-6 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#284C3D]" />
              <h3 className="text-base font-bold text-[#152A21]">
                Salvaguardas Éticas &amp; LGPD Ativas (Camada 0)
              </h3>
            </div>
            <p className="mb-4 text-xs text-[#575755]">
              Regras estruturais blindadas no núcleo do Agente Vértice para proteção de menores e governança clínica:
            </p>

            <ul className="space-y-2.5 text-xs text-[#363636]">
              {[
                {
                  titulo: "Entrada Funcional sem Laudo (Via A)",
                  desc: "Acolhimento e adaptações imediatas sem exigir diagnóstico médico fechado (NT MEC/SECADI nº 04/2014).",
                },
                {
                  titulo: "Validação Humana Obrigatória (Human-in-the-Loop)",
                  desc: "Nenhum plano PEI, meta ou alteração medicamentosa é aplicado por Pais, Escola ou IA sem sua aprovação.",
                },
                {
                  titulo: "Compartimentalização LGPD (Art. 14)",
                  desc: "Professores veem apenas barreiras funcionais e adaptações DUA; prontuário clínico e notas familiares permanecem sigilosos.",
                },
                {
                  titulo: "Filtro Científico & Radar de Proteção",
                  desc: "Bloqueio automático de terapias sem evidência e alerta prioritário em sinais de dor aguda, bullying ou risco.",
                },
              ].map((item) => (
                <li
                  key={item.titulo}
                  className="rounded-xl border border-[#E7F7F0] bg-[#EAF2FB]/45 p-3"
                >
                  <p className="flex items-center gap-1.5 font-bold text-[#1F3F7A]">
                    <Sparkles className="h-3.5 w-3.5 text-[#5A94D4]" />
                    {item.titulo}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#575755]">{item.desc}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Modal Gerar Código de Convite */}
      {modalConvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E7E7E7] pb-3">
              <h3 className="text-base font-bold text-[#1F3F7A]">Gerar Código de Convite LGPD</h3>
              <button type="button" onClick={() => setModalConvite(false)}>
                <X className="h-5 w-5 text-[#929292]" />
              </button>
            </div>

            <form onSubmit={handleCriarConvite} className="space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#363636]">Criança / Adolescente *</label>
                <select
                  value={convForm.aluno_id}
                  onChange={(e) => setConvForm({ ...convForm, aluno_id: e.target.value })}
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
                <label className="mb-1 block font-bold text-[#363636]">Tipo de Acesso *</label>
                <select
                  value={convForm.papel}
                  onChange={(e) => setConvForm({ ...convForm, papel: e.target.value })}
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                >
                  <option value="professor">Escola / Professor (AEE)</option>
                  <option value="pai">Família / Responsável</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#363636]">Identificação (Nome / Escola) *</label>
                <input
                  required
                  value={convForm.relacao_label}
                  onChange={(e) => setConvForm({ ...convForm, relacao_label: e.target.value })}
                  placeholder="Ex.: Profa. Carla — Escola Municipal Centro"
                  className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalConvite(false)}
                  className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#1F3F7A] px-5 py-2 text-sm font-bold text-white"
                >
                  {salvando ? "Gerando..." : "Gerar Código"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
