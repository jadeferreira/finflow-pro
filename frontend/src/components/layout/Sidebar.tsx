import {
  ArrowUpRight,
  CircleHelp,
  LogOut,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  NAVIGATION_ITEMS,
  type PageKey,
} from "@/components/layout/navigation";
import type { AuthUser } from "@/types/finance";
import { getUserInitials } from "@/utils/format";

type SidebarProps = {
  activePage: PageKey;
  menuOpen: boolean;
  transactionCount: number;
  currentUser: AuthUser | null;
  onSelectPage: (page: PageKey) => void;
  onCloseMenu: () => void;
  onLogout: () => void;
};

export function Sidebar({
  activePage,
  menuOpen,
  transactionCount,
  currentUser,
  onSelectPage,
  onCloseMenu,
  onLogout,
}: SidebarProps) {
  return (
    <>
      {menuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Fechar menu"
          onClick={onCloseMenu}
        />
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Wallet size={23} strokeWidth={2.2} />
          </div>

          <span>
            finflow<span className="brand-dot">.</span>
          </span>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="mobile-close"
            aria-label="Fechar menu"
            onClick={onCloseMenu}
          >
            <X size={20} />
          </Button>
        </div>

        <div className="workspace-label">MENU PRINCIPAL</div>

        <nav className="nav-list" aria-label="Navegação principal">
          {NAVIGATION_ITEMS.map(({ label, icon: Icon }) => {
            const isActive = activePage === label;
            return (
              <Button
                key={label}
                type="button"
                variant="ghost"
                className={`nav-item h-auto justify-start ${isActive ? "active" : ""}`}
                onClick={() => onSelectPage(label)}
              >
                <Icon size={19} />
                <span>{label}</span>
                {label === "Transações" && (
                  <Badge
                    variant="secondary"
                    className="nav-count ml-auto border-0"
                  >
                    {transactionCount}
                  </Badge>
                )}
              </Button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={19} />
            </div>

            <strong>Precisa de ajuda?</strong>
            <p>Estamos aqui para ajudar você a organizar suas finanças.</p>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full justify-between"
              onClick={() => window.alert("Central de ajuda em breve.")}
            >
              <span>Acessar suporte</span>
              <ArrowUpRight size={15} />
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            className={`nav-item h-auto justify-start ${activePage === "Configurações" ? "active" : ""}`}
            onClick={() => onSelectPage("Configurações")}
          >
            <Settings size={19} />
            <span>Configurações</span>
          </Button>

          <div className="profile">
            <div className="avatar">{getUserInitials(currentUser?.name)}</div>

            <div className="profile-info">
              <strong>{currentUser?.name ?? "Minha conta"}</strong>
              <span>Conta pessoal</span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="xs"
              className="ml-auto gap-1"
              onClick={onLogout}
              title="Sair da conta"
              aria-label="Sair da conta"
            >
              <LogOut size={13} />
              Sair
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
