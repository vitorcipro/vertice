"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Dices, UtensilsCrossed, MapPin, Sparkles } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface FamiliaMetasCasaCreatorProps {
  alunoId: string;
  familiaGrupo?: string;
  onCreated?: (novaMeta: any) => void;
  onNotify?: (msg: string) => void;
}

const PRESETS_FAMILIA = [
  {
    titulo: "Jogo de Tabuleiro: Uno, Dominó ou Memória",
    categoria: "Jogo de Tabuleiro",
    local: "Mesa da sala",
    descricao: "Partida leve de 15 minutos, combinando as regras antes e celebrando a participação de todos.",
    dica: "Definir quantas rodadas vão jogar ajuda a evitar frustração na hora de encerrar.",
  },
  {
    titulo: "Receita Fácil: Pão com Queijo Quente",
    categoria: "Receita em Casa",
    local: "Cozinha de casa",
    descricao: "Escolher o pão, colocar o queijo e acompanhar o preparo juntos, passo a passo.",
    dica: "Separar os ingredientes em potinhos e avisar sobre superfícies quentes.",
  },
  {
    titulo: "Receita Fácil: Salada de Frutas Colorida",
    categoria: "Receita em Casa",
    local: "Cozinha de casa",
    descricao: "Lavar as frutas, escolher 3 cores e montar o próprio potinho.",
    dica: "Ótimo momento para explorar texturas e cheiros sem forçar a experimentar.",
  },
  {
    titulo: "Passeio Tranquilo no Parque ou Praça",
    categoria: "Passeio",
    local: "Parque / Praça do bairro",
    descricao: "Caminhada curta com ponto de chegada combinado e observação da natureza.",
    dica: "Antecipar o trajeto antes de sair e levar água ou abafador se necessário.",
  },
  {
    titulo: "Oficina de Origami ou Desenho em Família",
    categoria: "Atividade em Casa",
    local: "Mesa da casa",
    descricao: "Dobradura simples (barquinho ou avião de papel) fazendo lado a lado.",
    dica: "Fazer uma dobra por vez sem pressa e elogiar o esforço.",
  },
];

export function FamiliaMetasCasaCreator({
  alunoId,
  familiaGrupo,
  onCreated,
  onNotify,
}: FamiliaMetasCasaCreatorProps) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({
    titulo: "",
    categoria: "Jogo de Tabuleiro",
    local_sugerido: "Em casa",
    descricao: "",
    cuidados_sensoriais: "",
  });

  async function criarMeta(payload: {
    titulo: string;
    categoria: string;
    local_sugerido: string;
    descricao: string;
    cuidados_sensoriais: string;
  }) {
    if (!alunoId || !payload.titulo.trim()) return;
    setSalvando(true);
    try {
      const supabase = createVerticeBrowserClient();
      const { data, error } = await supabase
        .from("metas_familia")
        .insert({
          familia_grupo: (familiaGrupo || "").trim() || "Família",
          aluno_id: alunoId,
          titulo: payload.titulo.trim(),
          categoria: payload.categoria,
          local_sugerido: payload.local_sugerido.trim() || "Em casa",
          descricao: payload.descricao.trim() || null,
          cuidados_sensoriais: payload.cuidados_sensoriais.trim() || null,
        })
        .select("*")
        .single();
      if (error) {
        onNotify?.("Erro ao criar meta em família: " + error.message);
        return;
      }
      if (data) onCreated?.(data);
      setForm({
        titulo: "",
        categoria: "Jogo de Tabuleiro",
        local_sugerido: "Em casa",
        descricao: "",
        cuidados_sensoriais: "",
      });
      setAberto(false);
      onNotify?.(`Meta em família "${payload.titulo}" adicionada!`);
      router.refresh();
    } finally {
      setSalvando(false);
    }
  }

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#5A94D4]/55 bg-[#EAF2FB]/45 py-2 text-[11px] font-extrabold text-[#1F3F7A] hover:bg-[#EAF2FB]"
      >
        <Plus className="h-3.5 w-3.5 text-[#5A94D4]" />
        Adicionar Meta em Família (Jogos, Receitas, Passeios ou Livre)
      </button>
    );
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-[#5A94D4]/40 bg-[#EAF2FB]/45 p-3 text-xs">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1 text-[11px] font-extrabold text-[#1F3F7A]">
          <Sparkles className="h-3.5 w-3.5 text-[#E9A80B]" />
          Nova Meta em Família
        </p>
        <button
          type="button"
          onClick={() => setAberto(false)}
          className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-extrabold uppercase text-[#5A94D4]">
          Ideias prontas (toque para adicionar):
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS_FAMILIA.map((p) => (
            <button
              key={p.titulo}
              type="button"
              disabled={salvando}
              onClick={() =>
                criarMeta({
                  titulo: p.titulo,
                  categoria: p.categoria,
                  local_sugerido: p.local,
                  descricao: p.descricao,
                  cuidados_sensoriais: p.dica,
                })
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#5A94D4]/35 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1F3F7A] hover:bg-[#EAF2FB]"
            >
              {p.categoria === "Jogo de Tabuleiro" ? (
                <Dices className="h-3 w-3 text-[#5A94D4]" />
              ) : p.categoria === "Receita em Casa" ? (
                <UtensilsCrossed className="h-3 w-3 text-amber-600" />
              ) : (
                <MapPin className="h-3 w-3 text-emerald-600" />
              )}
              {p.titulo}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          criarMeta(form);
        }}
        className="space-y-2 border-t border-[#5A94D4]/20 pt-2.5"
      >
        <p className="text-[10px] font-extrabold uppercase text-[#5A94D4]">
          Ou escreva sua própria meta (campo livre):
        </p>
        <input
          required
          value={form.titulo}
          onChange={(e) => setForm({ ...form, titulo: e.target.value })}
          placeholder="Ex.: Fazer bolo de cenoura no sábado / Jogar Banco Imobiliário"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.categoria}
            onChange={(e) => setForm({ ...form, categoria: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
          >
            <option value="Jogo de Tabuleiro">Jogo de Tabuleiro</option>
            <option value="Receita em Casa">Receita Fácil em Casa</option>
            <option value="Passeio">Passeio</option>
            <option value="Atividade em Casa">Atividade / Brincadeira</option>
          </select>
          <input
            value={form.local_sugerido}
            onChange={(e) => setForm({ ...form, local_sugerido: e.target.value })}
            placeholder="Local (ex.: Em casa)"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
          />
        </div>
        <textarea
          rows={2}
          value={form.descricao}
          onChange={(e) => setForm({ ...form, descricao: e.target.value })}
          placeholder="Como vocês pretendem fazer juntos? (opcional)"
          className="w-full rounded-xl border border-slate-200 bg-white p-2 text-[11px]"
        />
        <button
          type="submit"
          disabled={salvando}
          className="w-full cursor-pointer rounded-xl bg-[#1F3F7A] py-2 text-[11px] font-extrabold text-white"
        >
          {salvando ? "Salvando..." : "Adicionar à Lista da Família"}
        </button>
      </form>
    </div>
  );
}
