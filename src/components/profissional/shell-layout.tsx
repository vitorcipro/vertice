"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  ListChecks,
  Baby,
  BookOpen,
  Users,
  Calendar,
  Settings,
  Search,
  Bell,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface QuickStudent {
  id: string;
  nome: string;
  condicao_hipotese: string;
}

interface ShellProps {
  professionalName: string;
  professionalRoleLabel: string;
  validationCount: number;
  alertCount: number;
  quickStudents: QuickStudent[];
  children: React.ReactNode;
}

function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/profissional/fila-validacao")) return "Fila de Validação";
  if (pathname.includes("/pei")) return "PEI Bimestral";
  if (pathname.startsWith("/profissional/criancas/")) return "Perfil da Criança";
  if (pathname.startsWith("/profissional/criancas")) return "Crianças";
  return "Painel Geral";
}

function getFormattedTodayPtBr(): string {
  const d = new Date();
  const str = d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  return str.charAt(0).toUpperCase() + str.slice(1) + ".";
}

export function ProfissionalShellLayout({
  professionalName,
  professionalRoleLabel,
  validationCount,
  alertCount,
  quickStudents,
  children,
}: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const pageTitle = getPageTitle(pathname);
  const todayLabel = useMemo(() => getFormattedTodayPtBr(), []);

  const searchMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return quickStudents
      .filter(
        (s) =>
          s.nome.toLowerCase().includes(q) ||
          (s.condicao_hipotese || "").toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchTerm, quickStudents]);

  const navItems = [
    { href: "/profissional/dashboard", label: "Painel Geral", icon: LayoutGrid },
    {
      href: "/profissional/fila-validacao",
      label: "Fila de Validação",
      icon: ListChecks,
      badge: validationCount,
    },
    { href: "/profissional/criancas", label: "Crianças", icon: Baby },
    { href: "/profissional/dashboard#bibliotecas", label: "Bibliotecas", icon: BookOpen, hasArrow: true },
    { href: "/profissional/dashboard#especialistas", label: "Profissionais", icon: Users },
    { href: "/profissional/dashboard#agenda", label: "Agenda", icon: Calendar },
    { href: "/profissional/dashboard#admin", label: "Administração", icon: Settings },
  ];

  async function handleSignOut() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-[calc(100vh-36px)] w-full bg-[var(--vertice-shell,#363636)] text-[var(--vertice-texto,#363636)]">
      {/* SIDEBAR FIXA À ESQUERDA (#363636) */}
      <aside className="sticky top-9 flex h-[calc(100vh-36px)] w-56 shrink-0 flex-col justify-between bg-[var(--vertice-shell,#363636)] text-[#F3F3F3] select-none">
        <div>
          {/* Logo Vértice */}
          <div className="px-5 pt-5 pb-4 text-center">
            <Link href="/profissional/dashboard" className="inline-flex items-center justify-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4845D2] text-sm font-extrabold text-white shadow-sm">
                V
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Vértice
              </span>
            </Link>
            <p className="mt-1.5 text-[11px] font-medium tracking-wide text-[#BFBFBF]">
              Painel Web
            </p>
          </div>

          {/* Boas-vindas + Data */}
          <div className="border-y border-white/10 px-4 py-3 text-center">
            <p className="truncate text-xs font-semibold text-white">
              Olá, {professionalName.split(" ").slice(0, 2).join(" ")}!
            </p>
            <p className="mt-0.5 text-[10px] text-[#B7B7B7]">{todayLabel}</p>
          </div>

          {/* Menu Principal */}
          <nav className="mt-3 flex flex-col gap-1 pr-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isDashboard =
                item.href === "/profissional/dashboard" && pathname === "/profissional/dashboard";
              const isValidacao =
                item.href === "/profissional/fila-validacao" &&
                pathname.startsWith("/profissional/fila-validacao");
              const isCriancas =
                item.href === "/profissional/criancas" &&
                pathname.startsWith("/profissional/criancas");
              const active = isDashboard || isValidacao || isCriancas;

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`group flex items-center justify-between rounded-r-xl py-2.5 pl-5 pr-3 text-xs font-medium transition-all duration-200 ${
                    active
                      ? "bg-[#F3F3F3] font-bold text-[#1E1E1E] shadow-xs"
                      : "text-[#D9D9D9] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-[#363636]" : "text-[#B7B7B7] group-hover:text-white"
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#50717B] text-white"
                          : "bg-[#D04545] text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {item.hasArrow && (
                    <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 px-4 py-3 text-center text-[10px] text-[#939393]">
          Vértice Clínico • LGPD Ativa
        </div>
      </aside>

      {/* ÁREA DIREITA: HEADER FIXO + MIOLO CLARO ARREDONDADO */}
      <div className="flex min-w-0 flex-1 flex-col bg-[var(--vertice-shell,#363636)]">
        {/* HEADER FIXO (#363636 com degradê suave para #4845D2 igual ao Figma) */}
        <header
          className="sticky top-9 z-40 flex h-[76px] shrink-0 items-center justify-between gap-4 px-6 text-white"
          style={{
            background:
              "linear-gradient(90deg, #363636 0%, #3E4266 55%, #4845D2 100%)",
          }}
        >
          <h1 className="shrink-0 text-xl font-bold tracking-tight text-[#F6F6F6]">
            {pageTitle}
          </h1>

          {/* Busca Global de Alunos */}
          <div className="relative mx-4 w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#929292]" />
            <input
              type="text"
              value={searchTerm}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar alunos..."
              className="w-full rounded-full bg-[#F6F6F6] py-2 pl-10 pr-4 text-xs text-[#363636] placeholder-[#929292] shadow-inner outline-none transition focus:bg-white focus:ring-2 focus:ring-[#A5B4FC]"
            />
            {searchFocused && searchTerm.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-[#D1D1D1] bg-white text-[#363636] shadow-lg">
                {searchMatches.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[#929292]">
                    Nenhum aluno encontrado para &ldquo;{searchTerm}&rdquo;.
                  </p>
                ) : (
                  searchMatches.map((s) => (
                    <Link
                      key={s.id}
                      href={`/profissional/criancas/${s.id}`}
                      onClick={() => setSearchTerm("")}
                      className="flex items-center justify-between border-b border-[#F3F3F3] px-4 py-2.5 text-xs transition hover:bg-[#F3F3F3]"
                    >
                      <span className="font-semibold text-[#152A21]">{s.nome}</span>
                      <span className="text-[11px] text-[#575755]">{s.condicao_hipotese}</span>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Perfil do Profissional + Ações Rápidas */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/30 bg-[#284C3D] text-xs font-bold text-white shadow-sm">
              HV
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-bold leading-tight text-white">
                {professionalName}
              </p>
              <p className="text-[10px] leading-tight text-[#D9D9D9]">
                {professionalRoleLabel}
              </p>
              <div className="mt-1 flex items-center gap-2.5 text-[#D9D9D9]">
                <Link
                  href="/profissional/fila-validacao"
                  title={`Notificações e Fila (${alertCount})`}
                  className="relative transition hover:text-white"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {alertCount > 0 && (
                    <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#D04545]" />
                  )}
                </Link>
                <Link
                  href="/profissional/dashboard#admin"
                  title="Configurações"
                  className="transition hover:text-white"
                >
                  <Settings className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sair"
                  className="transition hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* MIOLO ARREDONDADO CLARO (IGUAL AO FIGMA) */}
        <main className="flex-1 overflow-y-auto rounded-tl-2xl bg-[var(--vertice-fundo,#F3F3F3)] p-5 shadow-inner">
          {children}
        </main>
      </div>
    </div>
  );
}
