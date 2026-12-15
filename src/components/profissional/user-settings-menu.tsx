"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Settings,
  LogOut,
  Sun,
  Moon,
  Type,
  BellRing,
  UserCog,
  KeyRound,
  ShieldCheck,
  ChevronDown,
  CheckCircle2,
  X,
  AlertTriangle,
  ListChecks,
  Calendar,
  ShieldAlert,
  Activity,
  CheckCheck,
  Clock,
} from "lucide-react";
import { createVerticeBrowserClient } from "@/lib/vertice-supabase-browser";

export interface HeaderNotification {
  id: string;
  tipo: "divergencia" | "atencao" | "validacao" | "ia_risco" | "agenda" | "administracao";
  titulo: string;
  descricao: string;
  href: string;
  badge: string;
  criadoEm?: string;
}

interface UserSettingsMenuProps {
  userId: string;
  userEmail: string;
  initialName: string;
  initialRole: string;
  initialRegistry: string;
  initialPhone: string;
  alertCount: number;
  notifications: HeaderNotification[];
  onProfileUpdated?: (name: string, role: string) => void;
}

function formatarDataHoraNotif(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const data = d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  const hora = d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  return `${data} às ${hora}`;
}

function getInitials(fullName: string): string {
  const ignore = new Set(["dr.", "dra.", "dr", "dra", "prof.", "profa.", "de", "da", "do", "dos", "das"]);
  const parts = (fullName || "V")
    .trim()
    .split(/\s+/)
    .filter((p) => !ignore.has(p.toLowerCase()));
  const usable = parts.length > 0 ? parts : (fullName || "V").trim().split(/\s+/);
  return usable
    .slice(0, 2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase();
}

export function UserSettingsMenu({
  userId,
  userEmail,
  initialName,
  initialRole,
  initialRegistry,
  initialPhone,
  notifications = [],
  onProfileUpdated,
}: UserSettingsMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<
    "todas" | "administracao" | "divergencia" | "atencao" | "validacao"
  >("todas");
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [showSeen, setShowSeen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"dados" | "seguranca">("dados");

  // Preferências locais (persistidas em localStorage)
  const [darkMode, setDarkMode] = useState(false);
  const [comfortFont, setComfortFont] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  // Dados exibidos no header
  const [displayName, setDisplayName] = useState(initialName);
  const [displayRole, setDisplayRole] = useState(initialRole);

  // Form Meus Dados
  const [formDados, setFormDados] = useState({
    nome_completo: initialName,
    especialidade: initialRole,
    registro_conselho: initialRegistry,
    telefone: initialPhone,
  });

  // Form Alterar Senha
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmaSenha, setConfirmaSenha] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [erroModal, setErroModal] = useState<string | null>(null);

  // Carregar preferências e notificações já visualizadas
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("vertice_theme");
      const savedComfort = localStorage.getItem("vertice_comfort");
      const savedAlerts = localStorage.getItem("vertice_alerts");
      const savedSeen = localStorage.getItem("vertice_seen_notifs");

      const isDark = savedTheme === "dark";
      const isComfort = savedComfort === "large";
      const isAlerts = savedAlerts !== "off";

      setDarkMode(isDark);
      setComfortFont(isComfort);
      setAlertsEnabled(isAlerts);

      if (savedSeen) {
        const parsed = JSON.parse(savedSeen);
        if (Array.isArray(parsed)) setSeenIds(parsed);
      }

      document.documentElement.setAttribute("data-vertice-theme", isDark ? "dark" : "light");
      document.documentElement.setAttribute("data-vertice-comfort", isComfort ? "large" : "normal");
    } catch {
      // Ignora em ambientes sem localStorage
    }
  }, []);

  // Fechar popovers ao clicar fora ou apertar ESC
  useEffect(() => {
    if (!menuOpen && !notifOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen, notifOpen]);

  // Fechar popovers automaticamente quando a rota mudar
  useEffect(() => {
    setNotifOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  const unreadNotifs = useMemo(() => {
    const seenSet = new Set(seenIds);
    return notifications.filter((n) => !seenSet.has(n.id));
  }, [notifications, seenIds]);

  const unreadCount = unreadNotifs.length;
  const seenCount = notifications.length - unreadCount;
  const visibleBaseNotifs = showSeen ? notifications : unreadNotifs;

  const filteredNotifs = useMemo(() => {
    const pesoTipo = (n: HeaderNotification) => {
      if (n.tipo === "ia_risco") {
        const up = `${n.badge} ${n.titulo}`.toUpperCase();
        return up.includes("VERMELHO") || up.includes("URG") ? 0 : 1;
      }
      if (n.tipo === "divergencia") return 2;
      if (n.tipo === "atencao") return 3;
      if (n.tipo === "administracao") return 4;
      return 5;
    };
    const ordered = [...visibleBaseNotifs].sort((a, b) => pesoTipo(a) - pesoTipo(b));
    if (notifFilter === "todas") return ordered;
    if (notifFilter === "administracao") {
      return ordered.filter((n) => n.tipo === "administracao");
    }
    if (notifFilter === "divergencia") {
      return ordered.filter((n) => n.tipo === "divergencia" || n.tipo === "ia_risco");
    }
    if (notifFilter === "atencao") {
      return ordered.filter((n) => n.tipo === "atencao" || n.tipo === "agenda");
    }
    return ordered.filter((n) => n.tipo === "validacao");
  }, [visibleBaseNotifs, notifFilter]);

  function markAllSeen() {
    const allIds = notifications.map((n) => n.id);
    setSeenIds(allIds);
    setShowSeen(false);
    try {
      localStorage.setItem("vertice_seen_notifs", JSON.stringify(allIds));
    } catch {}
  }

  function markOneSeen(id: string) {
    if (seenIds.includes(id)) return;
    const next = [...seenIds, id];
    setSeenIds(next);
    try {
      localStorage.setItem("vertice_seen_notifs", JSON.stringify(next));
    } catch {}
  }

  function handleOpenNotification(n: HeaderNotification) {
    markOneSeen(n.id);
    setNotifOpen(false);
    if (pathname === n.href) {
      router.refresh();
    } else {
      router.push(n.href);
    }
  }

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.setAttribute("data-vertice-theme", next ? "dark" : "light");
    try {
      localStorage.setItem("vertice_theme", next ? "dark" : "light");
    } catch {}
  }

  function toggleComfortFont() {
    const next = !comfortFont;
    setComfortFont(next);
    document.documentElement.setAttribute("data-vertice-comfort", next ? "large" : "normal");
    try {
      localStorage.setItem("vertice_comfort", next ? "large" : "normal");
    } catch {}
  }

  function toggleAlerts() {
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    try {
      localStorage.setItem("vertice_alerts", next ? "on" : "off");
    } catch {}
  }

  async function handleSignOut() {
    const supabase = createVerticeBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleSalvarDados(e: React.FormEvent) {
    e.preventDefault();
    if (!formDados.nome_completo.trim()) return;
    setSalvando(true);
    setErroModal(null);

    const supabase = createVerticeBrowserClient();
    const novoNome = formDados.nome_completo.trim();
    const novoCargo = formDados.especialidade.trim() || "Profissional Responsável";

    const { error } = await supabase
      .from("perfis_usuarios")
      .update({
        nome_completo: novoNome,
        especialidade: novoCargo,
        registro_conselho: formDados.registro_conselho.trim() || null,
        telefone: formDados.telefone.trim() || null,
      })
      .eq("id", userId);

    setSalvando(false);
    if (error) {
      setErroModal("Erro ao salvar dados: " + error.message);
    } else {
      setDisplayName(novoNome);
      setDisplayRole(novoCargo);
      onProfileUpdated?.(novoNome, novoCargo);
      setModalOpen(false);
      notify("Seus dados pessoais foram atualizados!");
      router.refresh();
    }
  }

  async function handleAlterarSenha(e: React.FormEvent) {
    e.preventDefault();
    setErroModal(null);
    if (novaSenha.length < 8) {
      setErroModal("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (novaSenha !== confirmaSenha) {
      setErroModal("A confirmação não coincide com a nova senha.");
      return;
    }

    setSalvando(true);
    const supabase = createVerticeBrowserClient();
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    setSalvando(false);

    if (error) {
      setErroModal("Erro ao alterar senha: " + error.message);
    } else {
      setNovaSenha("");
      setConfirmaSenha("");
      setModalOpen(false);
      notify("Senha atualizada com sucesso!");
    }
  }

  function renderNotifIcon(tipo: HeaderNotification["tipo"]) {
    switch (tipo) {
      case "divergencia":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-[#D04545]">
            <AlertTriangle className="h-4 w-4" />
          </div>
        );
      case "ia_risco":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <ShieldAlert className="h-4 w-4" />
          </div>
        );
      case "atencao":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#916B00]">
            <Activity className="h-4 w-4" />
          </div>
        );
      case "administracao":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <AlertTriangle className="h-4 w-4" />
          </div>
        );
      case "validacao":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-[#1F3F7A]">
            <ListChecks className="h-4 w-4" />
          </div>
        );
      case "agenda":
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E7F7F0] text-[#284C3D]">
            <Calendar className="h-4 w-4" />
          </div>
        );
    }
  }

  const initials = getInitials(displayName);
  const badgeNumber = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <div ref={containerRef} className="relative flex shrink-0 items-center gap-3.5">
      {/* Toast flutuante */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-xl bg-[#152A21] px-4 py-3 text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#6BC65F]" />
          {toast}
        </div>
      )}

      {/* Avatar ~25% maior (h-12 w-12) */}
      <button
        type="button"
        onClick={() => {
          setNotifOpen(false);
          setMenuOpen((v) => !v);
        }}
        title="Abrir configurações da conta"
        className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white/40 bg-[#284C3D] text-sm font-bold text-white shadow-md transition hover:scale-105 hover:border-white"
      >
        {initials}
      </button>

      {/* Bloco Nome, Cargo e 3 Ícones (~25% maior) */}
      <div className="hidden text-left sm:block">
        <button
          type="button"
          onClick={() => {
            setNotifOpen(false);
            setMenuOpen((v) => !v);
          }}
          className="group flex cursor-pointer items-center gap-1.5 text-left"
        >
          <div>
            <p className="text-[15px] font-bold leading-snug text-white group-hover:underline">
              {displayName}
            </p>
            <p className="text-xs leading-tight text-[#E3E5F2]">
              {displayRole}
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-white/80 transition-transform duration-200 ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Barra de ícones: Sininho (Popover Notificações) + Engrenagem (Popover Conta) + Sair */}
        <div className="mt-1.5 flex items-center gap-2 text-[#E3E5F2]">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setNotifOpen((v) => !v);
            }}
            title={`Central de Notificações (${unreadCount} não lida(s))`}
            className={`relative cursor-pointer rounded-lg p-1.5 transition hover:bg-white/15 hover:text-white ${
              notifOpen ? "bg-white/20 text-white" : ""
            }`}
          >
            <Bell className="h-[18px] w-[18px]" />
            {alertsEnabled && unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#D04545] px-1 text-[10px] font-extrabold leading-none text-white shadow-xs">
                {badgeNumber}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              setMenuOpen((v) => !v);
            }}
            title="Configurações rápidas e conta"
            className={`cursor-pointer rounded-lg p-1.5 transition hover:bg-white/15 hover:text-white ${
              menuOpen ? "bg-white/20 text-white" : ""
            }`}
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            title="Sair da conta"
            className="cursor-pointer rounded-lg p-1.5 transition hover:bg-white/15 hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {/* ====================================================================
          POPOVER 1 — CENTRAL DE NOTIFICAÇÕES (SININHO)
         ==================================================================== */}
      {notifOpen && (
        <div
          data-vertice-popover="true"
          className="absolute right-0 top-[74px] z-50 w-[370px] max-w-[92vw] overflow-hidden rounded-2xl border border-[#D1D3CB] bg-white text-[#363636] shadow-2xl"
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E7E7E7] bg-[#EAF2FB]/70 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-[#1F3F7A]">
                Central de Notificações ({visibleBaseNotifs.length})
              </p>
              <p className="text-[11px] text-[#575755]">
                {showSeen
                  ? "Exibindo todas (incluindo já lidas)."
                  : "Divergências, alertas de atenção, IA, PEIs e agenda."}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {seenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSeen((v) => !v)}
                  title={showSeen ? "Ocultar notificações já lidas" : "Ver notificações já lidas"}
                  className="cursor-pointer rounded-lg border border-[#D1D3CB] bg-white px-2 py-1 text-[10px] font-bold text-[#575755] transition hover:bg-[#EAF2FB] hover:text-[#1F3F7A]"
                >
                  {showSeen ? "Ocultar lidas" : `Ver lidas (${seenCount})`}
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllSeen}
                  title="Marcar todas como lidas e limpar lista"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#5A94D4]/30 bg-white px-2 py-1 text-[10px] font-bold text-[#1F3F7A] transition hover:bg-[#EAF2FB]"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Lidas
                </button>
              )}
            </div>
          </div>

          {/* Filtros rápidos */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#E7E7E7] bg-[#F6F6F6] px-3 py-2 text-[11px]">
            {[
              { id: "todas", label: `Todas (${visibleBaseNotifs.length})` },
              {
                id: "administracao",
                label: `Administração (${visibleBaseNotifs.filter((n) => n.tipo === "administracao").length})`,
              },
              {
                id: "divergencia",
                label: `Diverg./IA (${visibleBaseNotifs.filter((n) => n.tipo === "divergencia" || n.tipo === "ia_risco").length})`,
              },
              {
                id: "atencao",
                label: `Atenção (${visibleBaseNotifs.filter((n) => n.tipo === "atencao" || n.tipo === "agenda").length})`,
              },
              {
                id: "validacao",
                label: `PEIs (${visibleBaseNotifs.filter((n) => n.tipo === "validacao").length})`,
              },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setNotifFilter(f.id as typeof notifFilter)}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-bold transition ${
                  notifFilter === f.id
                    ? "bg-[#1F3F7A] text-white"
                    : "bg-white text-[#575755] hover:bg-[#EAF2FB]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Lista rolável de notificações */}
          <div className="vertice-scroll max-h-[360px] divide-y divide-[#F3F3F3] overflow-y-auto">
            {filteredNotifs.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[#575755]">
                <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-[#6BC65F]" />
                <p>Tudo em dia! Nenhuma notificação pendente.</p>
                {seenCount > 0 && !showSeen && (
                  <button
                    type="button"
                    onClick={() => setShowSeen(true)}
                    className="mt-2 cursor-pointer text-[11px] font-bold text-[#1F3F7A] hover:underline"
                  >
                    Ver {seenCount} notificação(ões) já lida(s)
                  </button>
                )}
              </div>
            ) : (
              filteredNotifs.map((n) => {
                const isUnread = !seenIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenNotification(n)}
                    className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition hover:bg-[#EAF2FB]/60 ${
                      isUnread ? "bg-[#EAF2FB]/25" : "opacity-65"
                    }`}
                  >
                    {renderNotifIcon(n.tipo)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block truncate rounded-md bg-[#F3F3F3] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#50717B]">
                          {n.badge}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {formatarDataHoraNotif(n.criadoEm) && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#7A7A78]">
                              <Clock className="h-2.5 w-2.5 shrink-0" />
                              {formatarDataHoraNotif(n.criadoEm)}
                            </span>
                          )}
                          {isUnread && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#D04545]" />
                          )}
                        </div>
                      </div>
                      <p className="mt-1 truncate text-xs font-bold text-[#1F3F7A]">
                        {n.titulo}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#575755]">
                        {n.descricao}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Rodapé com atalhos */}
          <div className="flex items-center justify-between border-t border-[#E7E7E7] bg-[#F6F6F6] px-4 py-2.5 text-[11px] font-bold">
            <Link
              href="/profissional/fila-validacao"
              prefetch={false}
              onClick={() => setNotifOpen(false)}
              className="text-[#1F3F7A] hover:underline"
            >
              Ir para Fila de Validação →
            </Link>
            <Link
              href="/profissional/administracao"
              prefetch={false}
              onClick={() => setNotifOpen(false)}
              className="text-[#3C5F6E] hover:underline"
            >
              Auditoria IA
            </Link>
          </div>
        </div>
      )}

      {/* ====================================================================
          POPOVER 2 — CONFIGURAÇÕES RÁPIDAS E CONTA (FOTO / ENGRENAGEM)
         ==================================================================== */}
      {menuOpen && (
        <div
          data-vertice-popover="true"
          className="absolute right-0 top-[74px] z-50 w-80 overflow-hidden rounded-2xl border border-[#D1D3CB] bg-white text-[#363636] shadow-2xl"
        >
          {/* Cabeçalho do Popover */}
          <div className="border-b border-[#E7E7E7] bg-[#EAF2FB]/70 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1F3F7A] text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#1F3F7A]">{displayName}</p>
                <p className="truncate text-[11px] font-medium text-[#575755]">{displayRole}</p>
                <p className="truncate text-[10px] text-[#929292]">{userEmail}</p>
              </div>
            </div>
          </div>

          {/* Switches Rápidos */}
          <div className="border-b border-[#E7E7E7] px-4 py-3 space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929292]">
              Preferências Rápidas
            </p>

            {/* Toggle 1: Tema Claro / Escuro */}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-1.5 text-xs transition hover:bg-[#F3F3F3]"
            >
              <span className="flex items-center gap-2 font-semibold">
                {darkMode ? (
                  <Moon className="h-4 w-4 text-[#A99BE8]" />
                ) : (
                  <Sun className="h-4 w-4 text-[#E9A80B]" />
                )}
                {darkMode ? "Tema Escuro" : "Tema Claro"}
              </span>
              <span
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  darkMode ? "bg-[#5A94D4]" : "bg-[#BFBFBF]"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    darkMode ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </span>
            </button>

            {/* Toggle 2: Conforto Visual */}
            <button
              type="button"
              onClick={toggleComfortFont}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-1.5 text-xs transition hover:bg-[#F3F3F3]"
            >
              <span className="flex items-center gap-2 font-semibold">
                <Type className="h-4 w-4 text-[#3C5F6E]" />
                Conforto Visual (Texto +)
              </span>
              <span
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  comfortFont ? "bg-[#284C3D]" : "bg-[#BFBFBF]"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    comfortFont ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </span>
            </button>

            {/* Toggle 3: Sinalizador de Alertas */}
            <button
              type="button"
              onClick={toggleAlerts}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-1.5 text-xs transition hover:bg-[#F3F3F3]"
            >
              <span className="flex items-center gap-2 font-semibold">
                <BellRing className="h-4 w-4 text-[#D04545]" />
                Sinalizador de Alertas
              </span>
              <span
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  alertsEnabled ? "bg-[#284C3D]" : "bg-[#BFBFBF]"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    alertsEnabled ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Ações da Conta */}
          <div className="p-2 space-y-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setModalTab("dados");
                setErroModal(null);
                setModalOpen(true);
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-semibold transition hover:bg-[#EAF2FB] hover:text-[#1F3F7A]"
            >
              <UserCog className="h-4 w-4 text-[#5A94D4]" />
              Editar Meus Dados (Nome, Cargo)
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setModalTab("seguranca");
                setErroModal(null);
                setModalOpen(true);
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-semibold transition hover:bg-[#EAF2FB] hover:text-[#1F3F7A]"
            >
              <KeyRound className="h-4 w-4 text-[#50717B]" />
              Alterar Minha Senha
            </button>

            <Link
              href="/profissional/administracao"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-semibold transition hover:bg-[#EAF2FB] hover:text-[#1F3F7A]"
            >
              <ShieldCheck className="h-4 w-4 text-[#284C3D]" />
              Clínica, Convites &amp; LGPD
            </Link>

            <div className="my-1 border-t border-[#E7E7E7]" />

            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-bold text-[#D04545] transition hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Sair da conta
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: MEUS DADOS PESSOAIS & SEGURANÇA (SENHA)
         ==================================================================== */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Configurações da minha conta" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 text-left text-[#363636]">
          <div
            data-vertice-modal="true"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E7E7E7] px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-[#1F3F7A]">Configurações da Minha Conta</h3>
                <p className="text-[11px] text-[#575755]">
                  Altere seus dados exibidos no painel ou atualize sua senha.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#929292] hover:bg-[#F3F3F3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-[#E7E7E7] bg-[#F6F6F6] px-6 py-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setModalTab("dados");
                  setErroModal(null);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-bold transition ${
                  modalTab === "dados"
                    ? "bg-[#1F3F7A] text-white"
                    : "text-[#575755] hover:bg-white"
                }`}
              >
                Meus Dados
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalTab("seguranca");
                  setErroModal(null);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-bold transition ${
                  modalTab === "seguranca"
                    ? "bg-[#1F3F7A] text-white"
                    : "text-[#575755] hover:bg-white"
                }`}
              >
                Segurança / Senha
              </button>
            </div>

            <div className="p-6">
              {erroModal && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-[#A80003]">
                  {erroModal}
                </div>
              )}

              {modalTab === "dados" ? (
                <form onSubmit={handleSalvarDados} className="space-y-3.5 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#363636]">
                      Nome de exibição *
                    </label>
                    <input
                      required
                      value={formDados.nome_completo}
                      onChange={(e) =>
                        setFormDados({ ...formDados, nome_completo: e.target.value })
                      }
                      placeholder="Ex.: Dra. Helena Vasconcelos"
                      className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm outline-none focus:border-[#1F3F7A]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#363636]">
                      Cargo / Especialidade *
                    </label>
                    <input
                      required
                      value={formDados.especialidade}
                      onChange={(e) =>
                        setFormDados({ ...formDados, especialidade: e.target.value })
                      }
                      placeholder="Ex.: Psicopedagoga Clínica & Psicanalista"
                      className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm outline-none focus:border-[#1F3F7A]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-bold text-[#363636]">
                        Registro (CRP/ABPp)
                      </label>
                      <input
                        value={formDados.registro_conselho}
                        onChange={(e) =>
                          setFormDados({ ...formDados, registro_conselho: e.target.value })
                        }
                        placeholder="Ex.: ABPp 1234"
                        className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm outline-none focus:border-[#1F3F7A]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#363636]">
                        Telefone / WhatsApp
                      </label>
                      <input
                        value={formDados.telefone}
                        onChange={(e) =>
                          setFormDados({ ...formDados, telefone: e.target.value })
                        }
                        placeholder="(11) 99999-9999"
                        className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm outline-none focus:border-[#1F3F7A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#363636]">E-mail de acesso</label>
                    <input
                      disabled
                      value={userEmail}
                      className="w-full rounded-xl border border-[#E7E7E7] bg-[#F6F6F6] px-3 py-2 text-sm text-[#929292]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={salvando}
                      className="rounded-xl bg-[#1F3F7A] px-5 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {salvando ? "Salvando..." : "Salvar Dados"}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleAlterarSenha} className="space-y-3.5 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#363636]">Nova senha *</label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={novaSenha}
                      onChange={(e) => setNovaSenha(e.target.value)}
                      placeholder="Mínimo de 8 caracteres"
                      className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm outline-none focus:border-[#1F3F7A]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-[#363636]">
                      Confirmar nova senha *
                    </label>
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={confirmaSenha}
                      onChange={(e) => setConfirmaSenha(e.target.value)}
                      placeholder="Repita a nova senha"
                      className="w-full rounded-xl border border-[#BFBFBF] px-3 py-2 text-sm outline-none focus:border-[#1F3F7A]"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-xl border border-[#D1D1D1] px-4 py-2 text-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={salvando}
                      className="rounded-xl bg-[#284C3D] px-5 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {salvando ? "Atualizando..." : "Atualizar Senha"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
