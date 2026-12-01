import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PAGE_TITLES, type PageKey } from "@/components/layout/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { Button } from "@/components/ui/button";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";
import { TransactionsPage } from "@/pages/TransactionsPage";
import { api } from "@/services/api";
import type {
  AuthUser,
  FinancialSummary,
  Transaction,
} from "@/types/finance";
import { getCurrentMonthRange } from "@/utils/format";
import "./App.css";

const EMPTY_SUMMARY: FinancialSummary = {
  totalBalance: 0,
  totalIncome: 0,
  totalExpenses: 0,
  result: 0,
};

function readStoredUser(): AuthUser | null {
  const savedUser = localStorage.getItem("finflow_user");
  if (!savedUser) return null;

  try {
    return JSON.parse(savedUser) as AuthUser;
  } catch {
    localStorage.removeItem("finflow_user");
    return null;
  }
}

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("finflow_token") ?? "",
  );
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(
    readStoredUser,
  );
  const [activePage, setActivePage] = useState<PageKey>("Visão geral");
  const [menuOpen, setMenuOpen] = useState(false);
  const [openNewTransaction, setOpenNewTransaction] = useState(false);

  const [summary, setSummary] = useState<FinancialSummary>(EMPTY_SUMMARY);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const refreshDashboard = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  function handleLogin(accessToken: string, user: AuthUser) {
    localStorage.setItem("finflow_token", accessToken);
    localStorage.setItem("finflow_user", JSON.stringify(user));
    setCurrentUser(user);
    setToken(accessToken);
  }

  function handleLogout() {
    localStorage.removeItem("finflow_token");
    localStorage.removeItem("finflow_user");
    setToken("");
    setCurrentUser(null);
  }

  function handleSelectPage(page: PageKey) {
    setActivePage(page);
    setOpenNewTransaction(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    const { startDate, endDate } = getCurrentMonthRange();

    api
      .get("/summary", { params: { startDate, endDate } })
      .then((response) => {
        if (cancelled) return;
        const data = response.data ?? {};
        const totalIncome = Number(data.totalIncome ?? 0);
        const totalExpenses = Number(data.totalExpenses ?? 0);
        setSummary({
          totalBalance: Number(data.totalBalance ?? 0),
          totalIncome,
          totalExpenses,
          result: Number(data.result ?? totalIncome - totalExpenses),
        });
        setSummaryError("");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("Erro ao carregar resumo financeiro:", error);
        setSummaryError(
          "Não foi possível carregar os dados financeiros. Tente novamente.",
        );
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false);
      });

    api
      .get("/transactions", { params: { from: startDate, to: endDate } })
      .then((response) => {
        if (cancelled) return;
        setTransactions(
          Array.isArray(response.data) ? (response.data as Transaction[]) : [],
        );
        setTransactionsError("");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("Erro ao carregar transações:", error);
        setTransactionsError("Não foi possível carregar as transações.");
      })
      .finally(() => {
        if (!cancelled) setTransactionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, refreshTick]);

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const firstName = currentUser?.name?.split(" ").filter(Boolean)[0] ?? "por aqui";

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        menuOpen={menuOpen}
        transactionCount={transactions.length}
        currentUser={currentUser}
        onSelectPage={handleSelectPage}
        onCloseMenu={() => setMenuOpen(false)}
        onLogout={handleLogout}
      />

      <main className="main-content">
        <Topbar
          activePage={activePage}
          currentUser={currentUser}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                <span className="status-dot" />
                SEU ESPAÇO FINANCEIRO
              </div>

              <h1>
                {activePage === "Visão geral"
                  ? `Bom dia, ${firstName}`
                  : PAGE_TITLES[activePage]}
              </h1>

              <p className="page-subtitle">
                {activePage === "Visão geral"
                  ? "Aqui está um resumo de como estão suas finanças."
                  : `Acompanhe e organize ${activePage.toLowerCase()} em um só lugar.`}
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              className="h-[42px] px-4 text-xs font-semibold shadow-sm"
              onClick={() => {
                setActivePage("Transações");
                setOpenNewTransaction(true);
              }}
            >
              <Plus />
              Nova transação
            </Button>
          </section>

          {activePage === "Visão geral" ? (
            <DashboardPage
              summary={summary}
              summaryLoading={summaryLoading}
              summaryError={summaryError}
              transactions={transactions}
              transactionsLoading={transactionsLoading}
              transactionsError={transactionsError}
              onNavigate={handleSelectPage}
            />
          ) : activePage === "Transações" ? (
            <TransactionsPage
              openForm={openNewTransaction}
              onCloseForm={() => setOpenNewTransaction(false)}
              onTransactionsChanged={refreshDashboard}
            />
          ) : (
            <PlaceholderPage
              title={PAGE_TITLES[activePage]}
              onBackToOverview={() => handleSelectPage("Visão geral")}
            />
          )}

          <footer className="page-footer">
            <span>© 2026 FinFlow</span>
            <span>Suas finanças, com mais clareza.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
