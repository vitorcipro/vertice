"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

const CONDICOES_LISTA = [
  "Em investigação",
  "TEA (Espectro Autista)",
  "TDAH",
  "Dislexia / Transtorno de Aprendizagem",
  "TOD (Transtorno Opositivo-Desafiador)",
  "Atraso de Fala / Linguagem",
  "Altas Habilidades / Superdotação",
  "Transtorno do Processamento Sensorial",
  "Outro / Perfil Funcional",
];

const COMUNICACAO_LISTA = [
  "Verbal / Fluente",
  "Verbal com apoio visual",
  "Frases curtas",
  "Gestos / CAA (Pictogramas)",
  "Não verbal em transição para CAA",
];

const INTERESSES_CHIPS = [
  "Dinossauros",
  "Espaço",
  "Futebol",
  "Música",
  "Lego / Blocos",
  "Desenho",
  "Animais",
  "Games",
  "Robótica",
  "Leitura",
];

export function CadastrarCriancaClient({
  responsavelNomeInicial,
}: {
  responsavelNomeInicial: string;
}) {
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    nome: "",
    nome_preferido: "",
    data_nascimento: "2019-05-10",
    escola: "",
    ano_escolar: "",
    responsavel_parentesco: "Mãe",
    telefone_emergencia: "",
    contato_emergencia_nome: responsavelNomeInicial,
    contato_emergencia_parentesco: "Mãe",
    possui_laudo: false,
    condicao_hipotese: "Em investigação",
    comunicacao_canal: "Verbal / Fluente",
    usa_caa: false,
    interesses: [] as string[],
    interesses_extra: "",
  });

  function toggleInteresse(item: string) {
    setForm((prev) => ({
      ...prev,
      interesses: prev.interesses.includes(item)
        ? prev.interesses.filter((x) => x !== item)
        : [...prev.interesses, item],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nome.trim() || !form.data_nascimento) return;
    setSalvando(true);
    setErro(null);

    try {
      const supabase = createVerticeBrowserClient();
      const extras = form.interesses_extra
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const forcas = Array.from(new Set([...form.interesses, ...extras]));

      const { data, error } = await supabase.rpc("cadastrar_crianca_familia", {
        p_nome: form.nome.trim(),
        p_nome_preferido: form.nome_preferido.trim() || null,
        p_data_nascimento: form.data_nascimento,
        p_escola: form.escola.trim() || null,
        p_ano_escolar: form.ano_escolar.trim() || null,
        p_condicao_hipotese: form.condicao_hipotese,
        p_possui_laudo: form.possui_laudo,
        p_comunicacao_canal: form.comunicacao_canal,
        p_usa_caa: form.usa_caa || form.comunicacao_canal.includes("CAA"),
        p_forcas_hiperfocos: forcas,
        p_telefone_emergencia: form.telefone_emergencia.trim() || null,
        p_contato_emergencia_nome: form.contato_emergencia_nome.trim() || null,
        p_contato_emergencia_parentesco: form.contato_emergencia_parentesco,
        p_responsavel_parentesco: form.responsavel_parentesco,
      });

      if (error || !data?.ok) {
        setErro(
          data?.erro ||
            error?.message ||
            "Não foi possível cadastrar a criança agora. Tente novamente."
        );
        setSalvando(false);
        return;
      }

      const qs = new URLSearchParams({
        modo: "pais",
        fluxo: "familia",
        aluno: String(data.aluno_id),
        nome: String(data.nome_preferido || form.nome.trim().split(" ")[0]),
        idade: String(data.idade || ""),
        ano: form.ano_escolar.trim(),
      });

      router.push(`/anamnese?${qs.toString()}`);
      router.refresh();
    } catch {
      setErro("Falha de conexão ao salvar os dados da criança.");
      setSalvando(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#152033] text-[#1F3F7A] sm:p-6">
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#EAF2FB] sm:h-[812px] sm:max-w-[395px] sm:rounded-[44px] sm:border-[10px] sm:border-[#0E1522] sm:shadow-2xl">
        {/* Status bar no simulador desktop */}
        <div className="hidden h-9 shrink-0 items-center justify-between bg-[#1F3F7A] px-6 text-[11px] font-bold text-white sm:flex">
          <span>14:58</span>
          <div className="h-4 w-24 rounded-full bg-black/80" />
          <span>5G • 94%</span>
        </div>

        {/* Cabeçalho nativo do App da Família */}
        <header
          className="shrink-0 px-5 pt-3 pb-4 text-white"
          style={{
            background: "linear-gradient(135deg, #1F3F7A 0%, #5A94D4 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Link
                href="/mobile"
                title="Voltar para o App da Família"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAF2FB]/85">
                  Espaço da Família • Passo 1 de 3
                </p>
                <h1 className="text-base font-extrabold leading-tight text-white">
                  Cadastrar Minha Criança
                </h1>
              </div>
            </div>
          </div>

          {/* Barra compacta dos 3 passos */}
          <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] font-extrabold">
            <div className="rounded-xl bg-white py-1.5 text-[#1F3F7A] shadow-2xs">
              1. Ficha
            </div>
            <div className="rounded-xl bg-white/15 py-1.5 text-white/80">
              2. Família
            </div>
            <div className="rounded-xl bg-white/15 py-1.5 text-white/80">
              3. Criança
            </div>
          </div>
        </header>

        {/* Formulário rolável dentro do App */}
        <form
          id="form-cadastrar-crianca"
          onSubmit={handleSubmit}
          className="vertice-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-4 text-xs"
        >
          {/* Bloco 1: Quem é a criança */}
          <section className="space-y-2.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
              1. Dados da Criança
            </p>
            <div>
              <label className="mb-1 block font-bold text-[#1F3F7A]">Nome completo *</label>
              <input
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex.: Miguel Oliveira Santos"
                className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-[#1F3F7A]">Apelido / Preferido</label>
                <input
                  value={form.nome_preferido}
                  onChange={(e) => setForm({ ...form, nome_preferido: e.target.value })}
                  placeholder="Ex.: Leo, Duda..."
                  className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#1F3F7A]">Nascimento *</label>
                <input
                  required
                  type="date"
                  value={form.data_nascimento}
                  onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })}
                  className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-2.5 py-2 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-[#1F3F7A]">Escola (opcional)</label>
                <input
                  value={form.escola}
                  onChange={(e) => setForm({ ...form, escola: e.target.value })}
                  placeholder="Nome da escola"
                  className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#1F3F7A]">Ano / Série</label>
                <input
                  value={form.ano_escolar}
                  onChange={(e) => setForm({ ...form, ano_escolar: e.target.value })}
                  placeholder="Ex.: 1º ano"
                  className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs text-[#1F3F7A] outline-none focus:border-[#1F3F7A] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* Bloco 2: Vínculo e Emergência */}
          <section className="space-y-2.5 rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
              2. Seu Vínculo &amp; Emergência
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-bold text-[#1F3F7A]">Parentesco</label>
                <select
                  value={form.responsavel_parentesco}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      responsavel_parentesco: e.target.value,
                      contato_emergencia_parentesco: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-2.5 py-2 text-xs font-semibold text-[#1F3F7A]"
                >
                  {["Mãe", "Pai", "Avó / Avô", "Tio(a)", "Responsável Legal"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#1F3F7A]">Tel. Emergência</label>
                <input
                  value={form.telefone_emergencia}
                  onChange={(e) => setForm({ ...form, telefone_emergencia: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-2.5 py-2 text-xs text-[#1F3F7A]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#1F3F7A]">Quem atende nesse número</label>
              <input
                value={form.contato_emergencia_nome}
                onChange={(e) => setForm({ ...form, contato_emergencia_nome: e.target.value })}
                placeholder="Nome do responsável"
                className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs text-[#1F3F7A]"
              />
            </div>
          </section>

          {/* Bloco 3: Comunicação, Perfil e Interesses */}
          <section className="space-y-3 rounded-2xl border border-[#5A94D4]/25 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5A94D4]">
              3. Comunicação &amp; Interesses
            </p>

            <div>
              <label className="mb-1 block font-bold text-[#1F3F7A]">Situação / Hipótese</label>
              <select
                value={form.condicao_hipotese}
                onChange={(e) => setForm({ ...form, condicao_hipotese: e.target.value })}
                className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs font-semibold text-[#1F3F7A]"
              >
                {CONDICOES_LISTA.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-[#1F3F7A]">Como se comunica hoje?</label>
              <select
                value={form.comunicacao_canal}
                onChange={(e) => setForm({ ...form, comunicacao_canal: e.target.value })}
                className="w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs font-semibold text-[#1F3F7A]"
              >
                {COMUNICACAO_LISTA.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 rounded-xl bg-[#EAF2FB]/55 p-3">
              <label className="flex cursor-pointer items-center gap-2 font-bold text-[#1F3F7A]">
                <input
                  type="checkbox"
                  checked={form.possui_laudo}
                  onChange={(e) => setForm({ ...form, possui_laudo: e.target.checked })}
                  className="h-4 w-4 accent-[#1F3F7A]"
                />
                Já possui laudo médico (opcional)
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-bold text-[#1F3F7A]">
                <input
                  type="checkbox"
                  checked={form.usa_caa}
                  onChange={(e) => setForm({ ...form, usa_caa: e.target.checked })}
                  className="h-4 w-4 accent-[#1F3F7A]"
                />
                Ativar Prancha Visual CAA com voz
              </label>
            </div>

            <div>
              <label className="mb-1.5 block font-bold text-[#1F3F7A]">
                O que faz os olhos dela brilharem?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {INTERESSES_CHIPS.map((it) => (
                  <button
                    key={it}
                    type="button"
                    onClick={() => toggleInteresse(it)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      form.interesses.includes(it)
                        ? "bg-[#1F3F7A] text-white"
                        : "border border-[#5A94D4]/30 bg-[#EAF2FB]/40 text-[#1F3F7A]"
                    }`}
                  >
                    {form.interesses.includes(it) ? "★ " : "+ "}
                    {it}
                  </button>
                ))}
              </div>
              <input
                value={form.interesses_extra}
                onChange={(e) => setForm({ ...form, interesses_extra: e.target.value })}
                placeholder="Outros interesses (separados por vírgula)..."
                className="mt-2 w-full rounded-xl border border-[#5A94D4]/30 bg-[#EAF2FB]/35 px-3 py-2 text-xs text-[#1F3F7A]"
              />
            </div>
          </section>

          <div className="flex items-start gap-2 rounded-2xl border border-[#5A94D4]/25 bg-white/85 px-3.5 py-2.5 text-[10px] font-semibold text-[#1F3F7A]/80">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5A94D4]" />
            <span>
              Na próxima tela faremos a <strong>Anamnese da Família</strong> (10 perguntas) e depois 4 perguntinhas rápidas com a criança.
            </span>
          </div>

          {erro && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-700">
              {erro}
            </div>
          )}
        </form>

        {/* Rodapé fixo do App */}
        <footer className="shrink-0 border-t border-[#5A94D4]/20 bg-white p-3.5">
          <button
            type="submit"
            form="form-cadastrar-crianca"
            disabled={salvando}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#1F3F7A] text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-[#E9A80B]" />
            <span>
              {salvando ? "Salvando ficha..." : "Salvar e Ir para Anamnese"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </footer>
      </div>
    </div>
  );
}
