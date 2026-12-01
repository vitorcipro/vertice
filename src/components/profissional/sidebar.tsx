"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  BookOpen,
  Stethoscope,
  Calendar,
  Settings,
  LogOut,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

interface SidebarProps {
  professionalName: string;
  professionalRoleLabel: string;
  validationCount?: number;
}

export function ProfissionalSidebar({
  professionalName,
  professionalRoleLabel,
  validationCount = 0,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const items = [
    { href: "/profissional/dashboard", label: "Painel Geral", icon: LayoutDashboard },
    {
      href: "/profissional/dashboard?aba=validacao",
      label: "Fila de Validação",
      icon: ClipboardCheck,
      badge: validationCount,
    },
    { href: "/profissional/criancas", label: "Crianças", icon: Users },
    { href: "/profissional/dashboard?aba=bibliotecas", label: "Bibliotecas", icon: BookOpen },
    { href: "/profissional/dashboard?aba=especialistas", label: "Especialistas", icon: Stethoscope },
    { href: "/profissional/dashboard?aba=agenda", label: "Agenda", icon: Calendar },
    { href: "/profissional/dashboard?aba=admin", label: "Administração", icon: Settings },
  ];

  async function handleSignOut() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-[#13354A] text-slate-100">
      <div>
        <div className="border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/20 font-bold text-emerald-300">
              V
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-white">Vértice</p>
              <p className="text-[11px] text-slate-300">Painel Web Clínico</p>
            </div>
          </div>
        </div>

        <nav className="space-y-1 p-3">
          {items.map((item) => {
            const Icon = item.icon;
            const isExact = pathname === item.href;
            const isSection =
              item.href === "/profissional/criancas" && pathname.startsWith("/profissional/criancas");
            const active = isExact || isSection;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-white/15 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3">
          <p className="truncate text-sm font-semibold text-white">{professionalName}</p>
          <p className="truncate text-xs text-slate-300">{professionalRoleLabel}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/15"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sair da conta
        </button>
      </div>
    </aside>
  );
}
