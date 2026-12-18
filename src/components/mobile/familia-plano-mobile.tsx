"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Sparkles,
  ShieldCheck,
  FileText,
  Copy,
  Check,
  Plus,
  BellRing,
  KeyRound,
  X,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaPlanoMobileProps {
  userId: string;
  userName: string;
  assinaturaFamilia: any;
  lgpdAceiteEm?: string | null;
  lgpdVersao?: string | null;
  criadoEm?: string | null;
  pushAtivo: boolean;
  onAtivarPush: () => void;
  onNotify?: (msg: string) => void;
}

function fmtBRL(v: number): string {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function FamiliaPlanoMobile({
  userId,
  userName,
  assinaturaFamilia,
  lgpdAceiteEm,
  lgpdVersao,
  criadoEm,
  pushAtivo,
  onAtivarPush,
  onNotify,
}: FamiliaPlanoMobileProps) {
  const router = useRouter();
  const [modalTermo, setModalTermo] = useState(false);

  const [nomeConv, setNomeConv] = useState("");
  const [parentescoConv, setParentescoConv] = useState("Pai / Mãe");
  const [gerandoConv, setGerandoConv] = useState(false);
  const [codigoGerado, setCodigoGerado] = useState<string | null>(null);
  const [copiouCod, setCopiouCod] = useState(false);

  const [codigoResgate, setCodigoResgate] = useState("");
  const [resgatando, setResgatando] = useState(false);

  const st = assinaturaFamilia?.status || "trial";
  const diasTrial = Number(assinaturaFamilia?.dias_restantes_trial ?? 30);
  const origemConvite = assinaturaFamilia?.origem !== "direta";
  const filhosAtivos = Number(assinaturaFamilia?.filhos_ativos ?? 1);
  const filhosInclusos = Number(assinaturaFamilia?.filhos_inclusos ?? 1);
  const filhosExtras = Math.max(0, filhosAtivos - filhosInclusos);
  const valorBase = Number(assinaturaFamilia?.valor_base ?? 19.9);
  const valorExtra = Number(assinaturaFamilia?.valor_filho_extra ?? 9.9);
  const valorTotal = Number(
    assinaturaFamilia?.valor_mensal ?? valorBase + filhosExtras * valorExtra
  );
  const ehNucleoCompartilhado = Boolean(assinaturaFamilia?.eh_nucleo_compartilhado);
  const responsaveis: any[] = Array.isArray(assinaturaFamilia?.responsaveis_nucleo)
    ? assinaturaFamilia.responsaveis_nucleo
    : [];
  const convitesAtivos: any[] = Array.isArray(assinaturaFamilia?.convites_ativos)
    ? assinaturaFamilia.convites_ativos
    : [];

  async function handleGerarConviteFamiliar(e: React.FormEvent) {
    e.preventDefault();
    setGerandoConv(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_gerar_convite_familiar", {
        p_nome_convidado: nomeConv.trim(),
        p_parentesco: parentescoConv,
      });
      if (error || !data?.ok) {
        onNotify?.(error?.message || data?.error || "Não foi possível gerar o código familiar.");
        return;
      }
      setCodigoGerado(data.codigo);
      setNomeConv("");
      onNotify?.("Código familiar gerado! Envie pelo WhatsApp para o outro responsável.");
      router.refresh();
    } finally {
      setGerandoConv(false);
    }
  }

  async function handleResgatarConviteFamiliar(e: React.FormEvent) {
    e.preventDefault();
    if (!codigoResgate.trim()) return;
    setResgatando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase.rpc("vertice_resgatar_convite_familiar", {
        p_codigo: codigoResgate.trim().toUpperCase(),
      });
      if (error || !data?.ok) {
        onNotify?.(error?.message || data?.error || "Código inválido ou expirado.");
        return;
      }
      setCodigoResgate("");
      onNotify?.(
        `Núcleo familiar conectado! ${data.criancas_vinculadas || 1} criança(s) vinculada(s) sem cobrança adicional.`
      );
      router.refresh();
    } finally {
      setResgatando(false);
    }
  }

  function copiarMensagemWhats(cod: string) {
    navigator.clipboard.writeText(
      `Olá! Estou te convidando para acompanhar nossas crianças comigo no App Vértice (sem custo extra na assinatura da família).\n\n1. Crie sua conta com seu e-mail no Vértice (perfil Família)\n2. Vá na aba "Plano" e resgate o código familiar: ${cod}`
    );
    setCopiouCod(true);
    setTimeout(() => setCopiouCod(false), 2500);
    onNotify?.("Convite copiado para enviar no WhatsApp!");
  }

  void userId;

  return (
    <div className="space-y-3.5 text-xs pb-2">
      {/* 1. RESUMO DO PLANO FAMÍLIA */}
      <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
              Meu Plano Família
            </p>
            <h3 className="mt-0.5 text-base font-extrabold text-[#1F3F7A]">
              {ehNucleoCompartilhado
                ? "Núcleo Familiar Compartilhado"
                : assinaturaFamilia?.plano_nome || "Família Convidada (30d Grátis)"}
            </h3>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
              st === "ativa" || st === "cortesia"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-indigo-100 text-indigo-800"
            }`}
          >
            {ehNucleoCompartilhado
              ? "Incluso no Núcleo"
              : st === "trial"
              ? `${diasTrial}d grátis`
              : st === "cortesia"
              ? "Cortesia"
              : st}
          </span>
        </div>

        {st === "trial" && !ehNucleoCompartilhado && (
          <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] text-indigo-900">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span>
              {origemConvite
                ? `Você ganhou 30 dias grátis pelo convite do profissional (${diasTrial} dia(s) restante(s)) e mensalidade com desconto.`
                : `Você tem ${diasTrial} dia(s) grátis restantes para experimentar o App Vértice.`}
            </span>
          </div>
        )}

        {ehNucleoCompartilhado ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-emerald-900">
            Sua conta está vinculada ao <strong>Núcleo Familiar</strong> sem cobrança duplicada (R$ 0,00).
          </div>
        ) : (
          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">
                Plano base ({filhosInclusos} criança inclusa + até 3 responsáveis)
              </span>
              <strong className="text-[#1F3F7A]">{fmtBRL(valorBase)}</strong>
            </div>
            {filhosExtras > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  +{filhosExtras} criança(s) adicional(is) × {fmtBRL(valorExtra)}
                </span>
                <strong className="text-[#1F3F7A]">{fmtBRL(filhosExtras * valorExtra)}</strong>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-xs">
              <span className="font-extrabold text-[#1F3F7A]">Mensalidade Prevista</span>
              <span className="text-base font-extrabold text-[#1F3F7A]">
                {fmtBRL(valorTotal)}/mês
              </span>
            </div>
            <p className="text-[10px] text-slate-500">
              Checkout Mercado Pago (PIX / Cartão) será habilitado na liberação comercial (janela 15/01 a 29/01/2027).
            </p>
          </div>
        )}
      </section>

      {/* 2. NÚCLEO FAMILIAR (PAI + MÃE + CUIDADOR — ATÉ 3 RESPONSÁVEIS SEM CUSTO EXTRA) */}
      <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#1F3F7A]">
            <Users className="h-4 w-4 text-[#5A94D4]" />
            <h3 className="text-sm font-extrabold">Núcleo Familiar (Pai, Mãe &amp; Responsáveis)</h3>
          </div>
          <span className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-extrabold text-[#1F3F7A]">
            {Math.max(1, responsaveis.length)} / 3
          </span>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-600">
          Compartilhe o acesso das mesmas crianças entre pai, mãe e responsável legal (até 3 responsáveis, ideal para pais separados) usando e-mails separados —{" "}
          <strong>até 3 responsáveis inclusos na mesma assinatura sem custo extra</strong>.
        </p>

        {responsaveis.length > 0 && (
          <div className="space-y-1.5">
            {responsaveis.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px]"
              >
                <div>
                  <p className="font-extrabold text-[#1F3F7A]">{r.nome}</p>
                  <p className="text-[10px] text-slate-500">{r.email}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-800">
                  Vinculado
                </span>
              </div>
            ))}
          </div>
        )}

        {responsaveis.length < 3 && (
          <form onSubmit={handleGerarConviteFamiliar} className="space-y-2 rounded-xl bg-[#EAF2FB]/50 p-3">
            <p className="font-extrabold text-[#1F3F7A]">Convidar 2º / 3º Responsável</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={nomeConv}
                onChange={(e) => setNomeConv(e.target.value)}
                placeholder="Nome (ex.: Marcos)"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
              />
              <select
                value={parentescoConv}
                onChange={(e) => setParentescoConv(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
              >
                <option value="Pai">Pai</option>
                <option value="Mãe">Mãe</option>
                <option value="Avô / Avó">Avô / Avó</option>
                <option value="Responsável Legal">Responsável Legal</option>
                <option value="Cuidador / ATE (Apoio)">Cuidador / ATE (somente rotina e recados)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={gerandoConv}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5 text-[#E9A80B]" />
              {gerandoConv ? "Gerando código..." : "Gerar Código para Outro Responsável"}
            </button>
          </form>
        )}

        {(codigoGerado || convitesAtivos.length > 0) && (
          <div className="space-y-1.5">
            {(codigoGerado
              ? [{ codigo: codigoGerado, parentesco: parentescoConv }]
              : convitesAtivos
            ).map((cv: any) => (
              <div
                key={cv.codigo}
                className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2"
              >
                <div>
                  <p className="font-mono text-xs font-extrabold text-[#1F3F7A]">{cv.codigo}</p>
                  <p className="text-[10px] text-emerald-800">
                    {cv.nome_convidado ? `${cv.nome_convidado} (${cv.parentesco})` : cv.parentesco}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copiarMensagemWhats(cv.codigo)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
                >
                  {copiouCod ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiouCod ? "Copiado!" : "WhatsApp"}
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleResgatarConviteFamiliar} className="border-t border-slate-100 pt-2.5">
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <KeyRound className="h-3.5 w-3.5 text-[#5A94D4]" />
            Recebeu um código familiar (FAM-...)?
          </p>
          <div className="flex gap-2">
            <input
              value={codigoResgate}
              onChange={(e) => setCodigoResgate(e.target.value.toUpperCase())}
              placeholder="Ex.: FAM-A1B2C3"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 font-mono text-xs uppercase"
            />
            <button
              type="submit"
              disabled={resgatando || !codigoResgate.trim()}
              className="cursor-pointer rounded-xl bg-[#EAF2FB] px-3.5 py-1.5 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#5A94D4]/20 disabled:opacity-50"
            >
              {resgatando ? "..." : "Vincular"}
            </button>
          </div>
        </form>
      </section>

      {/* 3. NOTIFICAÇÕES PUSH & TERMO LGPD ACEITO */}
      <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-extrabold text-[#1F3F7A]">Notificações Push (CAA &amp; Metas)</p>
            <p className="text-[10.5px] text-slate-500">
              {pushAtivo
                ? "Ativo neste aparelho para Prancha CAA, conquistas e rotinas."
                : "Ative para receber alertas em tempo real da criança."}
            </p>
          </div>
          <button
            type="button"
            onClick={onAtivarPush}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-[10.5px] font-extrabold ${
              pushAtivo ? "bg-emerald-100 text-emerald-800" : "bg-[#1F3F7A] text-white"
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            {pushAtivo ? "Ativo" : "Ativar"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setModalTermo(true)}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#5A94D4]/35 bg-[#EAF2FB]/65 py-2.5 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
        >
          <FileText className="h-3.5 w-3.5 text-[#5A94D4]" />
          Consultar Termo LGPD &amp; Privacidade Aceito
        </button>
      </section>

      {modalTermo && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-[#1F3F7A]">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold">Termo de Consentimento LGPD</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalTermo(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-[#1F3F7A]">
              <p><strong>Responsável:</strong> {userName}</p>
              <p><strong>Entrada no Vértice:</strong> {criadoEm ? new Date(criadoEm).toLocaleDateString("pt-BR") : "Registrada"}</p>
              <p><strong>Aceite registrado em:</strong> {lgpdAceiteEm ? new Date(lgpdAceiteEm).toLocaleString("pt-BR") : "Aceito no ingresso"}</p>
              <p><strong>Versão:</strong> {lgpdVersao || "1.0-2026-12"}</p>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700">
              <p><strong>1. Proteção Integral (LGPD Art. 14):</strong> Dados tratados estritamente no melhor interesse da criança ou adolescente.</p>
              <p><strong>2. Controle Parental:</strong> Você autoriza ou revoga a visualização de cada laudo médico pela escola com a chavinha individual.</p>
              <p><strong>3. Validação Humana:</strong> Orientações da IA são educativas e nunca substituem o profissional habilitado.</p>
            </div>

            <button
              type="button"
              onClick={() => setModalTermo(false)}
              className="mt-4 w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2.5 font-extrabold text-white"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
