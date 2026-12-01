import { Bell, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_TITLES, type PageKey } from "@/components/layout/navigation";
import type { AuthUser } from "@/types/finance";
import { getUserInitials } from "@/utils/format";

type TopbarProps = {
  activePage: PageKey;
  currentUser: AuthUser | null;
  onOpenMenu: () => void;
};

export function Topbar({ activePage, currentUser, onOpenMenu }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="mobile-menu"
          aria-label="Abrir menu"
          onClick={onOpenMenu}
        >
          <Menu size={22} />
        </Button>

        <div className="breadcrumb">
          <span>FinFlow</span>
          <span className="breadcrumb-separator">/</span>
          <strong>{PAGE_TITLES[activePage] ?? activePage}</strong>
        </div>
      </div>

      <div className="topbar-actions">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="icon-button search-button"
          aria-label="Pesquisar"
        >
          <Search size={19} />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="icon-button notification-button"
          aria-label="Notificações"
        >
          <Bell size={19} />
          <span />
        </Button>

        <div className="topbar-divider" />

        <div className="topbar-avatar">{getUserInitials(currentUser?.name)}</div>
      </div>
    </header>
  );
}
