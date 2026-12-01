"use client";

import { useState, useEffect } from "react";
import { Sparkles, RotateCcw, CheckCircle2 } from "lucide-react";

interface MiniJogoProps {
  titulo: string;
  tema: string;
  onConcluir: () => void;
  onFechar: () => void;
}

const TEMA_CARDS: Record<string, string[]> = {
  dinossauros: ["🦕", "🦖", "🌋", "🥚"],
  trens: ["🚂", "🚃", "🚉", "🎵"],
  futebol: ["⚽", "🥅", "🏆", "👟"],
  minecraft: ["⛏️", "🧱", "🌲", "💎"],
  astronomia: ["🪐", "🌙", "⭐", "🚀"],
  fotografia: ["📷", "☕", "🎨", "🌻"],
};

function getIconsForTheme(tema: string): string[] {
  const key = Object.keys(TEMA_CARDS).find((k) =>
    (tema || "").toLowerCase().includes(k)
  );
  return key ? TEMA_CARDS[key] : ["🦕", "🚂", "⭐", "🎨"];
}

interface CardItem {
  uid: number;
  icon: string;
  virada: boolean;
  combinada: boolean;
}

function criarBaralho(tema: string): CardItem[] {
  const icons = getIconsForTheme(tema);
  const pares = [...icons, ...icons];
  // Embaralhamento simples
  for (let i = pares.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pares[i], pares[j]] = [pares[j], pares[i]];
  }
  return pares.map((icon, idx) => ({
    uid: idx,
    icon,
    virada: false,
    combinada: false,
  }));
}

export function MiniJogoMemoria({
  titulo,
  tema,
  onConcluir,
  onFechar,
}: MiniJogoProps) {
  const [cartas, setCartas] = useState<CardItem[]>(() => criarBaralho(tema));
  const [selecionadas, setSelecionadas] = useState<number[]>([]);
  const [travado, setTravado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [dicaMsg, setDicaMsg] = useState("Toque em duas cartas para encontrar os pares!");

  const venceu = cartas.length > 0 && cartas.every((c) => c.combinada);

  useEffect(() => {
    if (venceu) return;
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [venceu]);

  function clicarCarta(uid: number) {
    if (travado || venceu) return;
    const carta = cartas.find((c) => c.uid === uid);
    if (!carta || carta.virada || carta.combinada) return;

    const novas = cartas.map((c) => (c.uid === uid ? { ...c, virada: true } : c));
    const proxSel = [...selecionadas, uid];
    setCartas(novas);
    setSelecionadas(proxSel);

    if (proxSel.length === 2) {
      setTravado(true);
      const [id1, id2] = proxSel;
      const c1 = novas.find((c) => c.uid === id1)!;
      const c2 = novas.find((c) => c.uid === id2)!;

      if (c1.icon === c2.icon) {
        setTimeout(() => {
          setCartas((prev) =>
            prev.map((c) =>
              c.uid === id1 || c.uid === id2 ? { ...c, combinada: true } : c
            )
          );
          setSelecionadas([]);
          setTravado(false);
          setDicaMsg("Muito bem! Você encontrou um par! 🌟");
        }, 350);
      } else {
        setTimeout(() => {
          setCartas((prev) =>
            prev.map((c) =>
              c.uid === id1 || c.uid === id2 ? { ...c, virada: false } : c
            )
          );
          setSelecionadas([]);
          setTravado(false);
          setDicaMsg("Quase! Tente lembrar onde estava a outra figura.");
        }, 750);
      }
    }
  }

  function reiniciar() {
    setCartas(criarBaralho(tema));
    setSelecionadas([]);
    setTravado(false);
    setSegundos(0);
    setDicaMsg("Vamos tentar de novo, sem pressa!");
  }

  const mm = String(Math.floor(segundos / 60)).padStart(2, "0");
  const ss = String(segundos % 60).padStart(2, "0");

  return (
    <div className="vertice-slide-up flex h-full flex-col justify-between rounded-2xl bg-[#FDFBF7] p-4 text-[#363636]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onFechar}
            className="rounded-lg border border-[#D1D1D1] bg-white px-2.5 py-1 text-xs font-semibold text-[#575755]"
          >
            ← Sair
          </button>
          <span className="rounded-full bg-[#E7F7F0] px-2.5 py-1 font-mono text-[11px] font-bold text-[#284C3D]">
            {mm}:{ss} • Sem pressa
          </span>
        </div>

        <h3 className="text-center text-sm font-bold text-[#152A21]">{titulo}</h3>
        <p className="mt-1 text-center text-[11px] text-[#575755]">{dicaMsg}</p>

        {/* Grade limpa 4x2 (8 cartas = 4 pares, contraste suave, zero som de erro) */}
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {cartas.map((c) => {
            const aberta = c.virada || c.combinada;
            return (
              <button
                key={c.uid}
                type="button"
                onClick={() => clicarCarta(c.uid)}
                className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-2xl shadow-xs transition-all duration-200 ${
                  c.combinada
                    ? "border-[#6BC65F] bg-[#E7F7F0] scale-95"
                    : aberta
                    ? "border-[#3C5F6E] bg-white"
                    : "border-[#D1D3CB] bg-[#3C5F6E] text-white hover:opacity-95"
                }`}
              >
                {aberta ? c.icon : "?"}
              </button>
            );
          })}
        </div>
      </div>

      {venceu ? (
        <div className="vertice-fade-in mt-4 rounded-2xl border border-[#6BC65F] bg-[#E7F7F0] p-4 text-center">
          <div className="mx-auto mb-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#3A9F33] text-white">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="text-sm font-bold text-[#152A21]">Parabéns! Missão concluída!</p>
          <p className="mt-0.5 text-[11px] text-[#284C3D]">
            Você completou os 4 pares com calma e foco.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={reiniciar}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#284C3D]/30 bg-white py-2 text-xs font-semibold text-[#284C3D]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Jogar de novo
            </button>
            <button
              type="button"
              onClick={onConcluir}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#284C3D] py-2 text-xs font-bold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Salvar Sessão
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-[#F3F3F3] px-3 py-2 text-center text-[10px] text-[#575755]">
          Modo Calibrado Vértice: fundo creme suave • som desligado • sem penalidade por erro
        </div>
      )}
    </div>
  );
}
