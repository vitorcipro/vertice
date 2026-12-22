"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Users,
  Calendar,
  Sparkles,
  Smartphone,
  LogOut,
  GraduationCap,
  Repeat,
  Settings,
  ClipboardCheck,
  FileCheck2,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";
import { VerticeLogo } from "@/components/vertice-logo";
import { nomePapelLegivel } from "@/lib/vertice-auth-helpers";

interface EscolaShellProps {
  children: React.ReactNode;
  userName: string;
  userTipo: string;
  escolaNome?: string | null;
  isMaster?: boolean;
  isGestor?: boolean;
  totalEstudantes?: number;
}

function getPageTitle(pathname: string, isGestor: boolean): string {
  if (pathname.startsWith("/escola/estudantes/")) {
    return "Pasta do Estudante";
  }
  if (pathname.startsWith("/escola/estudantes") || pathname.startsWith("/escola/equipe")) {
    return isGestor ? "Estudantes, Turmas & PEI" : "Meus Estudantes & PEI";
  }
  if (pathname.startsWith("/escola/diario")) return isGestor ? "Acompanhamento de Diários de Classe" : "Diário de Classe (Chamada, Notas & Tarefas)";
  if (pathname.startsWith("/escola/secretaria")) return "Secretaria Digital (Documentos & Protocolos)";
  if (pathname.startsWith("/escola/agenda")) return "Calendário Escolar & Reuniões";
  if (pathname.startsWith("/escola/administracao")) return "Administração & Financeiro da Escola";
  if (pathname.startsWith("/escola/home")) return "Assistente IA Pedagógico (DUA)";
  return isGestor ? "Dashboard da Escola" : "Painel do Professor";
}

export function EscolaShellLayout({
  children,
  userName,
  userTipo,
  escolaNome,
  isMaster = false,
  isGestor = false,
  totalEstudantes = 0,
}: EscolaShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    {
      href: "/escola/dashboard",
      label: isGestor ? "Dashboard Escola" : "Início",
      icon: LayoutGrid,
    },
    {
      href: "/escola/estudantes",
      label: isGestor ? "Estudantes, Turmas & PEI" : "Meus Estudantes & PEI",
      icon: Users,
      badge: totalEstudantes,
    },
    {
      href: "/escola/diario",
      label: isGestor ? "Diários (Supervisão)" : "Diário de Classe",
      icon: ClipboardCheck,
    },
    {
      href: "/escola/agenda",
      label: "Calendário & Reuniões",
      icon: Calendar,
    },
    {
      href: "/escola/home",
      label: "Assistente IA DUA",
      icon: Sparkles,
    },
    ...(isGestor
      ? [
          {
            href: "/escola/secretaria",
            label: "Secretaria Digital",
            icon: FileCheck2,
          },
          {
            href: "/escola/administracao",
            label: "Administração",
            icon: Settings,
          },
        ]
      : []),
  ];

  async function handleSair() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#1B3A36] text-[#1E293B]">
      {/* Sidebar institucional da Escola */}
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col justify-between bg-[#1B3A36] text-white select-none print:hidden">
        <div>
          <div className="px-4 pt-4 pb-2 text-center">
            <div className="inline-flex items-center justify-center rounded-2xl bg-white/95 px-3 py-1.5 shadow-2xs">
              <VerticeLogo variant="plain" size="sm" />
            </div>
            <p className="mt-2 flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              <GraduationCap className="h-3.5 w-3.5" />
              {isGestor ? "Gestão Pedagógica • Escola" : "Espaço Docente • Escola"}
            </p>
          </div>

          <div className="border-y border-white/10 px-4 py-3 text-center">
            <p className="truncate text-xs font-extrabold text-white">{userName}</p>
            <p className="mt-0.5 truncate text-[10.5px] text-emerald-200/90">
              {nomePapelLegivel(userTipo)}
            </p>
            <span className="mt-1.5 inline-block max-w-full truncate rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white/90">
              {escolaNome || "Unidade Escolar Vértice"}
            </span>
          </div>

          <nav className="mt-3 flex flex-col gap-1 pr-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/escola/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={`flex items-center justify-between rounded-r-xl py-2.5 pl-5 pr-3 text-xs font-semibold transition ${
                    active
                      ? "bg-[#F3F6F8] font-extrabold text-[#1B3A36] shadow-xs"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[#2D6A4F]" : "text-emerald-300/80"}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        active ? "bg-[#1B3A36] text-white" : "bg-white/15 text-white"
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

        <div className="space-y-2 border-t border-white/10 p-3">
          <Link
            href="/mobile"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600/85 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Modo Mobile (Sala de Aula)
          </Link>

          {isMaster && (
            <Link
              href="/portal-aluno"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[11px] font-bold text-amber-200 hover:bg-white/20"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Preview Portal do Aluno
            </Link>
          )}

          {isMaster && (
            <Link
              href="/profissional/dashboard"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[11px] font-bold text-emerald-200 hover:bg-white/20"
            >
              <Repeat className="h-3.5 w-3.5" />
              Alternar p/ Painel Clínica
            </Link>
          )}

          <button
            type="button"
            onClick={handleSair}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-xs font-bold text-white/85 hover:bg-white/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#1B3A36]">
        <header
          className="sticky top-0 z-30 flex h-[84px] shrink-0 items-center justify-between gap-4 px-6 text-white print:hidden"
          style={{
            background: "linear-gradient(90deg, #1B3A36 0%, #244F49 55%, #1F3F7A 100%)",
          }}
        >
          <div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white">
              {getPageTitle(pathname, isGestor)}
            </h1>
            
          </div>

          <div className="hidden sm:flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs">
            <span className="font-bold text-emerald-200">LGPD Art. 14</span>
            <span className="text-white/75">• {escolaNome || "Gestão Escolar"}</span>
          </div>
        </header>

        <main className="vertice-scroll min-h-0 flex-1 overflow-y-auto rounded-tl-2xl bg-[#F3F6F8] p-6 shadow-inner">
          {children}
        </main>
      </div>
    </div>
  );
}
