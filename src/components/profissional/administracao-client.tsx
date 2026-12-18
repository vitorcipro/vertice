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
import { MeuPlanoTab } from "@/components/profissional/meu-plano-tab";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface AdminProps {
  perfil: any;
  userId?: string;
  userEmail: string;
  alunos: any[];
  vinculos: any[];
  logsIa: any[];
  licencaStatus?: any;
  planosSaas?: any[];
  faturasSaas?: any[];
  historicoLicencas?: any[];
  docsLegais?: any[];
  abaInicial?: string;
  isPlanoGratuito?: boolean;
  criadoEmUsuario?: string | null;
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
  if (p === "profissional_apoio") return "Equipe Multidisciplinar";
  if (p === "profissional" || p === "profissional_responsavel") return "Profissional Clínico";
  if (p === "adm" || p === "master") return "Coordenação";
  return papel || "Participante";
}

export function AdministracaoClient({
  perfil,
  userId = "",
  userEmail,
  alunos,
  vinculos,
  logsIa,
  licencaStatus = null,
  planosSaas = [],
  faturasSaas = [],
  historicoLicencas = [],
  docsLegais = [],
  abaInicial = "convites",
  isPlanoGratuito = false,
  criadoEmUsuario = null,
}: AdminProps) {
  const router = useRouter();
  const initialTab = (
    isPlanoGratuito
      ? abaInicial === "clinica"
        ? "clinica"
        : "plano"
      : ["convites", "auditoria", "clinica", "plano"].includes(abaInicial)
      ? abaInicial
      : "convites"
  ) as "convites" | "auditoria" | "clinica" | "plano";
  const [aba, setAba] = useState<"convites" | "auditoria" | "clinica" | "plano">(initialTab);
  const [modalAuditoriaLog, setModalAuditoriaLog] = useState<any | null>(null);
  const [ragAdicionar, setRagAdicionar] = useState(false);
  const [ragEscopo, setRagEscopo] = useState<"crianca" | "clinica">("crianca");
  const [ragTitulo, setRagTitulo] = useState("");
  const [ragConteudo, setRagConteudo] = useState("");
  const [modalTermoAceito, setModalTermoAceito] = useState(false);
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

          {!isPlanoGratuito && aba === "convites" && (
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
          {!isPlanoGratuito && (<><button
            type="button"
            onClick={() => setAba("convites")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              aba === "convites"
                ? "bg-[#1F3F7A] text-white shadow-xs"
                : "bg-[#F6F6F6] text-[#575755] hover:bg-white"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Convites &amp; Acessos LGPD ({vinculos.filter((v) => alunosMap.has(v.aluno_id)).length})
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
          </button></>)}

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
          <button
            type="button"
            onClick={() => setAba("plano")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              aba === "plano"
                ? "bg-[#1F3F7A] text-white shadow-xs"
                : "bg-[#EAF2FB] text-[#1F3F7A] hover:bg-white"
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-[#E9A80B]" />
            Meu Plano &amp; Licenças
            {faturasSaas.some((f: any) => f.status === "pendente" || f.status === "atrasada") && (
              <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                !
              </span>
            )}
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
                vinculos.filter((v) => alunosMap.has(v.aluno_id)).map((v) => {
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
                        onClick={() => { setModalAuditoriaLog(l); setRagAdicionar(false); setRagEscopo(l.aluno_id ? "crianca" : "clinica"); setRagTitulo("Orientação IA validada"); setRagConteudo(l.resposta_ia || l.resumo_para_profissional || ""); }}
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
      {aba === "plano" && (
        <MeuPlanoTab
          usuarioId={userId || perfil?.id || ""}
          isMaster={perfil?.tipo === "master" || perfil?.tipo === "adm"}
          isPlanoGratuito={isPlanoGratuito}
          alunos={alunos}
          licencaStatus={licencaStatus}
          planos={planosSaas}
          faturas={faturasSaas}
          historicoLicencas={historicoLicencas}
        />
      )}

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

          {/* Painel de Salvaguardas Éticas, Leis (LGPD / MEC) e Termos de Uso — Gerenciado pela Vértice Ltda */}
          <div className="space-y-5">
            <section className="rounded-2xl border border-[#D1D3CB] bg-white p-6 shadow-xs">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-[#284C3D]" />
                  <h3 className="text-base font-bold text-[#152A21]">
                    Salvaguardas Éticas &amp; LGPD Ativas (Camada 0)
                  </h3>
                </div>
                <span className="rounded-full bg-[#EAF2FB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
                  Regra Institucional Vértice
                </span>
              </div>
              <p className="mb-4 text-xs text-[#575755]">
                Diretrizes estruturais mantidas pela plataforma Vértice (Vértice) para proteção de menores e governança clínica:
              </p>

              <ul className="space-y-2.5 text-xs text-[#363636]">
                {((docsLegais || []).filter((d: any) => d.tipo === "salvaguarda").length > 0
                  ? (docsLegais || []).filter((d: any) => d.tipo === "salvaguarda")
                  : [
                      {
                        id: "def1",
                        titulo: "Entrada Funcional sem Laudo (Via A)",
                        descricao:
                          "Acolhimento e adaptações imediatas sem exigir diagnóstico médico fechado (NT MEC/SECADI nº 04/2014).",
                      },
                      {
                        id: "def2",
                        titulo: "Validação Humana Obrigatória (Human-in-the-Loop)",
                        descricao:
                          "Nenhum plano PEI, meta ou alteração medicamentosa é aplicado por Pais, Escola ou IA sem sua aprovação.",
                      },
                      {
                        id: "def3",
                        titulo: "Compartimentalização LGPD (Art. 14)",
                        descricao:
                          "Professores veem apenas barreiras funcionais e adaptações DUA; prontuário clínico e notas familiares permanecem sigilosos.",
                      },
                      {
                        id: "def4",
                        titulo: "Filtro Científico & Radar de Proteção",
                        descricao:
                          "Bloqueio automático de terapias sem evidência e alerta prioritário em sinais de dor aguda, bullying ou risco.",
                      },
                    ]
                ).map((item: any) => (
                  <li
                    key={item.id || item.titulo}
                    className="rounded-xl border border-[#E7F7F0] bg-[#EAF2FB]/45 p-3"
                  >
                    <p className="flex items-center gap-1.5 font-bold text-[#1F3F7A]">
                      <Sparkles className="h-3.5 w-3.5 text-[#5A94D4]" />
                      {item.titulo}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#575755]">{item.descricao}</p>
                  </li>
                ))}
              </ul>
            </section>

            {/* Biblioteca Legal, LGPD & Termos de Uso disponíveis para leitura permanente */}
            <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-6 shadow-xs">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#1F3F7A]" />
                <h3 className="text-base font-bold text-[#1F3F7A]">
                  Leis, Normas (LGPD / MEC) &amp; Termos de Uso do Vértice
                </h3>
              </div>
              <p className="mb-4 text-xs text-[#575755]">
                Documentos de referência e termos vigentes disponíveis para consulta a qualquer momento:
              </p>

              <div className="space-y-2.5 text-xs">
                {(docsLegais || [])
                  .filter((d: any) => d.tipo !== "salvaguarda")
                  .map((doc: any) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#1F3F7A]">{doc.titulo}</span>
                          {doc.versao && (
                            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 border border-slate-200">
                              v{doc.versao}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">{doc.descricao}</p>
                      </div>
                      {doc.url_arquivo ? (
                        <a
                          href={doc.url_arquivo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                        >
                          Ler Documento →
                        </a>
                      ) : (
                        <button type="button" onClick={() => setModalTermoAceito(true)} className="shrink-0 cursor-pointer rounded-lg bg-[#1F3F7A] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-95">Ler Termo Aceito →</button>
                      )}
                    </div>
                  ))}
              </div>
            </section>
          </div>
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

      {/* MODAL AUDITORIA IA — REVISÃO + OPÇÃO DE ADICIONAR NA BASE RAG */}
      {modalAuditoriaLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1F3F7A]">
                  Auditoria de Interação IA &amp; Base RAG
                </h3>
                <p className="text-[11px] text-slate-500">
                  Revise a orientação da IA antes de dar ciência — você pode aproveitá-la na memória RAG da plataforma.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAuditoriaLog(null)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-extrabold uppercase text-slate-400">
                  Pergunta / Relato ({formatarPapelExibicao(modalAuditoriaLog.usuario_papel)})
                </p>
                <p className="mt-1 whitespace-pre-line text-slate-800">
                  {modalAuditoriaLog.mensagem_usuario || "—"}
                </p>
              </div>

              <div className="rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/45 p-3">
                <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">
                  Resposta / Orientação da IA
                </p>
                <p className="mt-1 max-h-40 overflow-y-auto whitespace-pre-line text-[#1F3F7A]">
                  {modalAuditoriaLog.resposta_ia || modalAuditoriaLog.resumo_para_profissional || "—"}
                </p>
              </div>

              {/* Opção de adicionar na Base RAG da IA */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={ragAdicionar}
                    onChange={(e) => setRagAdicionar(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#1F3F7A]"
                  />
                  <span>
                    <strong className="block text-[#1F3F7A]">
                      Adicionar esta orientação na Base RAG da IA
                    </strong>
                    <span className="text-[11px] text-slate-600">
                      Permite que o Agente Vértice utilize este aprendizado validado nas próximas interações.
                    </span>
                  </span>
                </label>

                {ragAdicionar && (
                  <div className="space-y-2.5 border-t border-indigo-200/70 pt-2.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 font-bold text-[#1F3F7A]">
                        <input
                          type="radio"
                          name="ragEscopo"
                          checked={ragEscopo === "crianca"}
                          onChange={() => setRagEscopo("crianca")}
                          className="accent-[#1F3F7A]"
                        />
                        Apenas para esta criança
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 font-bold text-[#1F3F7A]">
                        <input
                          type="radio"
                          name="ragEscopo"
                          checked={ragEscopo === "clinica"}
                          onChange={() => setRagEscopo("clinica")}
                          className="accent-[#1F3F7A]"
                        />
                        Regra geral da minha clínica (RAG)
                      </label>
                    </div>

                    <input
                      value={ragTitulo}
                      onChange={(e) => setRagTitulo(e.target.value)}
                      placeholder="Título curto da diretriz (ex.: Estratégia para leitura sem ansiedade)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={3}
                      value={ragConteudo}
                      onChange={(e) => setRagConteudo(e.target.value)}
                      placeholder="Revise ou adapte o texto que será gravado na Base RAG..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalAuditoriaLog(null)}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={salvando}
                onClick={async () => {
                  setSalvando(true);
                  try {
                    const supabase = createVerticeBrowserClient();
                    const { data, error } = await supabase.rpc("vertice_auditar_log_ia_e_rag", {
                      p_log_id: modalAuditoriaLog.id,
                      p_adicionar_rag: ragAdicionar,
                      p_escopo_rag: ragEscopo,
                      p_aluno_id: modalAuditoriaLog.aluno_id || null,
                      p_titulo: ragTitulo.trim() || "Orientação validada em auditoria IA",
                      p_conteudo: ragConteudo.trim(),
                    });
                    if (error) {
                      alert("Erro ao auditar interação: " + error.message);
                    } else {
                      notify(
                        data?.rag_salvo
                          ? "Ciência registrada e orientação adicionada à Base RAG da IA!"
                          : "Interação auditada e marcada como validada!"
                      );
                      setModalAuditoriaLog(null);
                      router.refresh();
                    }
                  } finally {
                    setSalvando(false);
                  }
                }}
                className="cursor-pointer rounded-xl bg-emerald-700 px-5 py-2 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {salvando
                  ? "Salvando..."
                  : ragAdicionar
                  ? "Confirmar Ciência + Salvar no RAG"
                  : "Confirmar Ciência"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LEITURA PERMANENTE DO TERMO DE USO & PRIVACIDADE ACEITO */}
      {modalTermoAceito && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#1F3F7A]">
                  Termos de Uso &amp; Política de Privacidade — Registro de Aceite
                </h3>
                <p className="text-[11px] text-slate-500">
                  Documento vigente na Plataforma Vértice (LGPD — Lei nº 13.709/2018, Art. 14).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalTermoAceito(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-[#1F3F7A]">
              <div>
                <span className="block text-[10px] font-bold uppercase text-emerald-700">Entrada na Plataforma</span>
                <strong className="text-xs">
                  {criadoEmUsuario
                    ? new Date(criadoEmUsuario).toLocaleDateString("pt-BR")
                    : perfil?.criado_em
                    ? new Date(perfil.criado_em).toLocaleDateString("pt-BR")
                    : "Registrada no cadastro"}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase text-emerald-700">Aceite Registrado em</span>
                <strong className="text-xs">
                  {perfil?.lgpd_aceite_em
                    ? new Date(perfil.lgpd_aceite_em).toLocaleString("pt-BR")
                    : "Aceito no ingresso"}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase text-emerald-700">Versão Vigente</span>
                <strong className="text-xs">{perfil?.lgpd_aceite_versao || "1.0-2026-12"}</strong>
              </div>
            </div>

            <div className="vertice-scroll max-h-[340px] space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-4 leading-relaxed text-slate-700">
              <p>
                <strong>1. FINALIDADE E PROTEÇÃO DE MENORES (LGPD Art. 14):</strong> O Vértice trata dados clínicos, pedagógicos e familiares estritamente no melhor interesse da criança ou adolescente, sob coordenação humana obrigatória e mediante consentimento dos responsáveis legais.
              </p>
              <p>
                <strong>2. COMPARTIMENTALIZAÇÃO DE ACESSOS:</strong> Informações sensíveis de saúde, laudos médicos e relatos familiares permanecem restritas aos perfis autorizados. Professores e escolas recebem somente barreiras funcionais, adaptações DUA e cuidados expressamente liberados.
              </p>
              <p>
                <strong>3. VALIDAÇÃO HUMANA &amp; USO DE IA:</strong> O Assistente Vértice atua exclusivamente como ferramenta de apoio à síntese e organização; nenhuma decisão clínica, meta bimestral ou prescrição é aplicada sem validação expressa de profissional habilitado.
              </p>
              <p>
                <strong>4. GUARDA LEGAL E DIREITOS DO TITULAR:</strong> Prontuários e registros de evolução podem ser arquivados em modo consulta (sem consumir licença ativa), preservando o histórico pelo prazo legal e garantindo aos responsáveis acesso, retificação ou revogação de compartilhamento a qualquer tempo.
              </p>
              <p>
                <strong>5. ATUALIZAÇÕES DE TERMOS:</strong> Sempre que houver atualização relevante destes Termos de Uso ou Política de Privacidade, a nova versão ficará disponível nesta tela e será submetida para novo aceite auditável.
              </p>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setModalTermoAceito(false)}
                className="cursor-pointer rounded-xl bg-[#1F3F7A] px-5 py-2 font-extrabold text-white"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
