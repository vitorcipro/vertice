"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Users,
  Sparkles,
  ShieldCheck,
  FileText,
  ExternalLink,
  X,
} from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface ProfissionalPlanoMobileProps {
  userName: string;
  isPlanoGratuitoProf: boolean;
  licencaStatus: any;
  faturasProf: any[];
  lgpdAceiteEm?: string | null;
  lgpdVersao?: string | null;
  criadoEm?: string | null;
}

function fmtBRL(v: number): string {
  return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function ProfissionalPlanoMobile({
  userName,
  isPlanoGratuitoProf,
  licencaStatus,
  faturasProf,
  lgpdAceiteEm,
  lgpdVersao,
  criadoEm,
}: ProfissionalPlanoMobileProps) {
  const [modalTermo, setModalTermo] = useState(false);

  const st = licencaStatus?.status || (isPlanoGratuitoProf ? "equipe_gratuita" : "ativa");
  const ativos = Number(licencaStatus?.alunos_ativos || 0);
  const contratadas = Number(licencaStatus?.licencas_contratadas || 0);
  const pct = contratadas > 0 ? Math.min(100, Math.round((ativos / contratadas) * 100)) : 0;

  return (
    <div className="space-y-3.5 text-xs pb-2">
      <section className="rounded-2xl border border-[#5A94D4]/35 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A94D4]">
              Meu Plano Vértice
            </p>
            <h3 className="mt-0.5 text-base font-extrabold text-[#1F3F7A]">
              {isPlanoGratuitoProf
                ? "Plano Gratuito (Convidado)"
                : licencaStatus?.plano_nome || "Profissional Coordenador"}
            </h3>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
              isPlanoGratuitoProf
                ? "bg-[#A99BE8]/30 text-[#1F3F7A]"
                : st === "ativa" || st === "cortesia"
                ? "bg-emerald-100 text-emerald-800"
                : st === "trial"
                ? "bg-indigo-100 text-indigo-800"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {isPlanoGratuitoProf ? "Gratuito" : st === "trial" ? `Trial ${licencaStatus?.dias_restantes_trial ?? 0}d` : st}
          </span>
        </div>

        {isPlanoGratuitoProf ? (
          <div className="space-y-2 rounded-xl border border-[#A99BE8]/45 bg-[#EAF2FB]/55 p-3">
            <p className="text-xl font-extrabold text-emerald-700">R$ 0,00 / mês</p>
            <p className="text-[11px] leading-relaxed text-[#1F3F7A]">
              Você atua gratuitamente como especialista convidado(a): consulta fichas, envia pareceres, sobe laudos, registra relatos e indica jogos da base. Para coordenar suas próprias crianças com PEI e IA, inicie o <strong>Trial de 7 dias</strong> no Painel Web.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-between font-bold text-[#1F3F7A]">
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#5A94D4]" /> Licenças Ativas
                </span>
                <span>
                  {ativos} / {contratadas}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#1F3F7A]"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-2 text-[10.5px] text-slate-500">
                Mensalidade atual prevista:{" "}
                <strong className="text-[#1F3F7A]">
                  {fmtBRL(Number(licencaStatus?.valor_mensal_atual || 0))}
                </strong>
              </p>
            </div>

            {st === "trial" && (
              <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] text-indigo-900">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span>
                  Restam <strong>{licencaStatus?.dias_restantes_trial ?? 0} dia(s)</strong> no período gratuito.
                </span>
              </div>
            )}
          </>
        )}

        <Link
          href="/profissional/administracao?aba=plano"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F3F7A] py-2.5 text-[11px] font-extrabold text-white hover:opacity-95"
        >
          <CreditCard className="h-3.5 w-3.5 text-[#E9A80B]" />
          Gerenciar Licenças &amp; Faturas no Painel Web
          <ExternalLink className="h-3 w-3" />
        </Link>
      </section>

      {!isPlanoGratuitoProf && (
        <section className="rounded-2xl border border-[#5A94D4]/30 bg-white p-4 shadow-2xs space-y-2.5">
          <h4 className="flex items-center gap-1.5 font-extrabold text-[#1F3F7A]">
            <FileText className="h-4 w-4 text-[#5A94D4]" />
            Últimas Mensalidades (Vértice)
          </h4>
          {faturasProf.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
              Nenhuma mensalidade registrada até o momento.
            </p>
          ) : (
            <div className="space-y-2">
              {faturasProf.slice(0, 5).map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[#1F3F7A]">{f.descricao}</p>
                    <p className="text-[10px] text-slate-500">
                      Comp. {f.competencia} • Venc.{" "}
                      {new Date(f.vencimento + "T12:00:00").toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-slate-800">{fmtBRL(f.valor_liquido)}</p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                        f.status === "paga"
                          ? "bg-emerald-100 text-emerald-800"
                          : f.status === "programada"
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {f.status === "programada" ? "A ser emitida" : f.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => setModalTermo(true)}
        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#5A94D4]/35 bg-white py-3 text-[11px] font-extrabold text-[#1F3F7A] shadow-2xs"
      >
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        Consultar Termo de Uso &amp; LGPD Aceito
      </button>

      {modalTermo && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold text-[#1F3F7A]">Registro de Aceite LGPD</h3>
              <button
                type="button"
                onClick={() => setModalTermo(false)}
                className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] text-[#1F3F7A]">
              <p><strong>Profissional:</strong> {userName}</p>
              <p><strong>Entrada na plataforma:</strong> {criadoEm ? new Date(criadoEm).toLocaleDateString("pt-BR") : "Registrada"}</p>
              <p><strong>Aceite registrado em:</strong> {lgpdAceiteEm ? new Date(lgpdAceiteEm).toLocaleString("pt-BR") : "Aceito no ingresso"}</p>
              <p><strong>Versão vigente:</strong> {lgpdVersao || "1.0-2026-12"}</p>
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
