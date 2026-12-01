import {
  ArrowLeftRight,
  ChartNoAxesCombined,
  CreditCard,
  LayoutDashboard,
  Tags,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type PageKey =
  | "Visão geral"
  | "Transações"
  | "Contas"
  | "Cartões"
  | "Categorias"
  | "Relatórios"
  | "Configurações";

export type NavigationItem = {
  label: Exclude<PageKey, "Configurações">;
  icon: LucideIcon;
};

export const NAVIGATION_ITEMS: NavigationItem[] = [
  { label: "Visão geral", icon: LayoutDashboard },
  { label: "Transações", icon: ArrowLeftRight },
  { label: "Contas", icon: Wallet },
  { label: "Cartões", icon: CreditCard },
  { label: "Categorias", icon: Tags },
  { label: "Relatórios", icon: ChartNoAxesCombined },
];

export const PAGE_TITLES: Record<PageKey, string> = {
  "Visão geral": "Visão geral",
  Transações: "Transações",
  Contas: "Minhas contas",
  Cartões: "Meus cartões",
  Categorias: "Categorias",
  Relatórios: "Relatórios financeiros",
  Configurações: "Configurações",
};
