"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  Stethoscope,
  Users,
  GraduationCap,
  Smile,
  Smartphone,
} from "lucide-react";

interface MasterSwitcherProps {
  visible: boolean;
}

const WEB_ROUTES = [
  { href: "/profissional/dashboard", label: "Profissional", icon: Stethoscope },
  { href: "/familia/home", label: "Pais (Web)", icon: Users },
  { href: "/escola/home", label: "Escola (Web)", icon: GraduationCap },
  { href: "/aluno/home", label: "Aluno (Web)", icon: Smile },
];

export function MasterSwitcher({ visible }: MasterSwitcherProps) {
  const pathname = usePathname();
  if (!visible) return null;

  const isMobileActive = pathname.startsWith("/mobile");

  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-[#1F2429] px-4 py-1.5 text-xs text-white shadow-sm border-b border-white/10">
      <div className="flex items-center gap-2 font-semibold">
        <ShieldCheck className="h-4 w-4 text-[#6BC65F]" />
        <span className="tracking-tight">MODO MASTER (Simulação Multi-Interface)</span>
      </div>

      <nav className="flex flex-wrap items-center gap-1.5">
        {WEB_ROUTES.map((item) => {
          const Icon = item.icon;
          const active =
            !isMobileActive &&
            pathname.startsWith(item.href.split("/").slice(0, 2).join("/"));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                active
                  ? "bg-white text-[#1E1E1E] shadow-xs"
                  : "bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}

        <span className="mx-1 hidden h-4 w-px bg-white/20 sm:inline-block" />

        <Link
          href="/mobile"
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-bold transition ${
            isMobileActive
              ? "bg-[#6BC65F] text-[#152A21] shadow-sm"
              : "bg-[#4845D2] text-white hover:bg-[#5b58e0]"
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          Versão Mobile
        </Link>
      </nav>
    </div>
  );
}
