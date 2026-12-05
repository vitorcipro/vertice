"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  ListChecks,
  Baby,
  BookOpen,
  Users,
  Calendar,
  Settings,
  Search,
  Ticket,
  Sparkles,
} from "lucide-react";
import { VerticeLogo } from "@/components/vertice-logo";
import {
  UserSettingsMenu,
  type HeaderNotification,
} from "@/components/profissional/user-settings-menu";

interface QuickStudent {
  id: string;
  nome: string;
  condicao_hipotese: string;
}

interface ShellProps {
  hasMasterBar?: boolean;
  userId: string;
  userEmail: string;
  professionalName: string;
  professionalRoleLabel: string;
  professionalRegistry?: string;
  professionalPhone?: string;
  validationCount: number;
  alertCount: number;
  notifications: HeaderNotification[];
  quickStudents: QuickStudent[];
  children: React.ReactNode;
}

function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/profissional/fila-validacao")) return "Fila de Validação";
  if (pathname.startsWith("/profissional/curadoria-ia")) return "Curadoria IA";
  if (pathname.startsWith("/profissional/bibliotecas")) return "Bibliotecas";
  if (pathname.startsWith("/profissional/profissionais")) return "Profissionais";
  if (pathname.startsWith("/profissional/agenda")) return "Agenda";
  if (pathname.startsWith("/profissional/administracao")) return "Administração";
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
  hasMasterBar = false,
  userId,
  userEmail,
  professionalName,
  professionalRoleLabel,
  professionalRegistry = "",
  professionalPhone = "",
  validationCount,
  alertCount,
  notifications,
  quickStudents,
  children,
}: ShellProps) {
  const pathname = usePathname();
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [liveName, setLiveName] = useState(professionalName);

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
    { href: "/profissional/curadoria-ia", label: "Curadoria IA", icon: Sparkles },
    { href: "/profissional/bibliotecas", label: "Bibliotecas", icon: BookOpen },
    { href: "/profissional/profissionais", label: "Profissionais", icon: Users },
  { href: "/profissional/convites", label: "Convites", icon: Ticket },
    { href: "/profissional/agenda", label: "Agenda", icon: Calendar },
    { href: "/profissional/administracao", label: "Administração", icon: Settings },
  ];

  return (
    <div className="flex min-h-[calc(100vh-36px)] w-full bg-[var(--vertice-shell,#363636)] text-[var(--vertice-texto,#363636)]">
      {/* SIDEBAR FIXA À ESQUERDA (#363636) */}
      <aside className={`sticky ${hasMasterBar ? "top-9 h-[calc(100vh-36px)]" : "top-0 h-screen"} flex w-56 shrink-0 flex-col justify-between bg-[var(--vertice-shell,#363636)] text-[#F3F3F3] select-none`}>
        <div>
          {/* Logo Vértice (2x e transparente) */}
          <div className="px-2 pt-3 pb-2 text-center">
            <Link
              href="/profissional/dashboard"
              className="inline-flex items-center justify-center transition hover:opacity-95"
            >
              <VerticeLogo variant="plain" size="sm" />
            </Link>
            <p className="mt-0.5 text-[11px] font-medium tracking-wide text-[#BFBFBF]">
              Painel Web
            </p>
          </div>

          {/* Boas-vindas + Data */}
          <div className="border-y border-white/10 px-4 py-3 text-center">
            <p className="truncate text-xs font-semibold text-white">
              Olá, {liveName.split(" ").slice(0, 2).join(" ")}!
            </p>
            <p className="mt-0.5 text-[10px] text-[#B7B7B7]">{todayLabel}</p>
          </div>

          {/* Menu Principal (todas as 7 telas reais) */}
          <nav className="mt-3 flex flex-col gap-1 pr-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/profissional/dashboard"
                  ? pathname === "/profissional/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  data-nav-active={active ? "true" : "false"}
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
                        active ? "bg-[#50717B] text-white" : "bg-[#D04545] text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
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

      {/* ÁREA DIREITA: HEADER FIXO (~92px) + MIOLO ARREDONDADO */}
      <div className="flex min-w-0 flex-1 flex-col bg-[var(--vertice-shell,#363636)]">
        {/* HEADER FIXO */}
        <header
          className={`sticky ${hasMasterBar ? "top-9" : "top-0"} z-40 flex h-[92px] shrink-0 items-center justify-between gap-4 px-6 text-white`}
          style={{
            background: "linear-gradient(90deg, #363636 0%, #3E4266 55%, #4845D2 100%)",
          }}
        >
          <h1 className="shrink-0 text-2xl font-bold tracking-tight text-[#F6F6F6]">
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
                      prefetch={false}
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

          {/* Perfil + Central de Notificações (Sininho) + Configurações */}
          <UserSettingsMenu
            userId={userId}
            userEmail={userEmail}
            initialName={professionalName}
            initialRole={professionalRoleLabel}
            initialRegistry={professionalRegistry}
            initialPhone={professionalPhone}
            alertCount={alertCount}
            notifications={notifications}
            onProfileUpdated={(novoNome) => setLiveName(novoNome)}
          />
        </header>

        {/* MIOLO ARREDONDADO */}
        <main className="flex-1 overflow-y-auto rounded-tl-2xl bg-[var(--vertice-fundo,#F3F3F3)] p-5 shadow-inner transition-colors duration-200">
          {children}
        </main>
      </div>
    </div>
  );
}
