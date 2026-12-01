import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  MoreHorizontal,
  Wallet,
} from "lucide-react";
import type { PageKey } from "@/components/layout/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FinancialSummary, Transaction } from "@/types/finance";
import { formatCurrency, formatDateUtc } from "@/utils/format";

const CHART_DATA = [
  { month: "Mai", income: 65, expense: 34 },
  { month: "Jun", income: 82, expense: 42 },
  { month: "Jul", income: 72, expense: 38 },
  { month: "Ago", income: 92, expense: 47 },
  { month: "Set", income: 76, expense: 40 },
  { month: "Out", income: 100, expense: 35 },
];

const INCOME_BARS = [28, 43, 35, 55, 42, 68, 52, 82, 62, 91, 72, 100];
const EXPENSE_BARS = [75, 48, 62, 38, 56, 31, 47, 28, 42, 22, 35, 30];

type DashboardPageProps = {
  summary: FinancialSummary;
  summaryLoading: boolean;
  summaryError: string;
  transactions: Transaction[];
  transactionsLoading: boolean;
  transactionsError: string;
  onNavigate: (page: PageKey) => void;
};

export function DashboardPage({
  summary,
  summaryLoading,
  summaryError,
  transactions,
  transactionsLoading,
  transactionsError,
  onNavigate,
}: DashboardPageProps) {
  const [period, setPeriod] = useState("Este mês");
  const isPositiveResult = summary.result >= 0;

  return (
    <>
      {summaryError && (
        <p
          className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {summaryError}
        </p>
      )}

      <section className="summary-grid">
        <article className="summary-card balance-card">
          <div className="card-heading">
            <span>Saldo total</span>
            <div className="metric-icon balance-icon">
              <Wallet size={19} />
            </div>
          </div>

          <div className="metric-value">
            {summaryLoading
              ? "Carregando..."
              : formatCurrency(summary.totalBalance)}
          </div>

          <div className="metric-foot">
            <span className="metric-note">Saldo atual das suas contas</span>
          </div>

          <div className="balance-decoration decoration-one" />
          <div className="balance-decoration decoration-two" />
        </article>

        <article className="summary-card">
          <div className="card-heading">
            <span>Receitas</span>
            <div className="metric-icon income-icon">
              <ArrowDownRight size={19} />
            </div>
          </div>

          <div className="metric-value">
            {summaryLoading
              ? "Carregando..."
              : formatCurrency(summary.totalIncome)}
          </div>

          <div className="metric-foot">
            <span className="metric-note">Total recebido no período</span>
          </div>

          <div className="mini-chart income-mini">
            {INCOME_BARS.map((height, index) => (
              <span key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
        </article>

        <article className="summary-card">
          <div className="card-heading">
            <span>Despesas</span>
            <div className="metric-icon expense-icon">
              <ArrowUpRight size={19} />
            </div>
          </div>

          <div className="metric-value">
            {summaryLoading
              ? "Carregando..."
              : formatCurrency(summary.totalExpenses)}
          </div>

          <div className="metric-foot">
            <span className="metric-note">Total gasto no período</span>
          </div>

          <div className="mini-chart expense-mini">
            {EXPENSE_BARS.map((height, index) => (
              <span key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
        </article>

        <article className="summary-card result-card">
          <div className="card-heading">
            <span>Resultado do período</span>
            <div className="metric-icon result-icon">
              <ChartNoAxesCombined size={19} />
            </div>
          </div>

          <div className="metric-value">
            {summaryLoading ? "Carregando..." : formatCurrency(summary.result)}
          </div>

          <div className="metric-foot">
            <span
              className={`result-indicator ${!isPositiveResult ? "text-[#c2413b]!" : ""}`}
            >
              {isPositiveResult ? (
                <>
                  <ArrowUpRight size={14} /> Positivo
                </>
              ) : (
                <>
                  <ArrowDownRight size={14} /> Negativo
                </>
              )}
            </span>

            <span className="metric-note">Receitas menos despesas</span>
          </div>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-header">
            <div>
              <h2>Visão financeira</h2>
              <p>Compare suas receitas e despesas</p>
            </div>

            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger size="sm" className="gap-1.5 text-xs">
                <CalendarDays size={15} className="text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                <SelectItem value="Este mês">Este mês</SelectItem>
                <SelectItem value="Últimos 6 meses">Últimos 6 meses</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot legend-income" /> Receitas
            </span>
            <span>
              <i className="legend-dot legend-expense" /> Despesas
            </span>
          </div>

          <div className="chart-area">
            <div className="chart-y-labels">
              <span>100%</span>
              <span>75%</span>
              <span>50%</span>
              <span>25%</span>
              <span>0%</span>
            </div>

            <div className="chart-plot">
              {[100, 75, 50, 25, 0].map((line) => (
                <div
                  key={line}
                  className="chart-gridline"
                  style={{ bottom: `${line}%` }}
                />
              ))}

              <div className="bar-groups">
                {CHART_DATA.map((item) => (
                  <div className="bar-group" key={item.month}>
                    <div className="bars">
                      <div
                        className="bar bar-income"
                        style={{ height: `${item.income}%` }}
                      />
                      <div
                        className="bar bar-expense"
                        style={{ height: `${item.expense}%` }}
                      />
                    </div>
                    <span className="bar-label">{item.month}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="chart-caption">
            <span>Dados ilustrativos para visualização</span>
            <span>2026</span>
          </div>
        </article>

        <article className="panel account-panel">
          <div className="panel-header">
            <div>
              <h2>Minhas contas</h2>
              <p>Resumo das suas contas</p>
            </div>

            <Button
              type="button"
              variant="link"
              size="sm"
              className="px-0 text-xs font-semibold"
              onClick={() => onNavigate("Contas")}
            >
              Ver todas <ArrowUpRight size={15} />
            </Button>
          </div>

          <div className="account-card">
            <div className="account-symbol">
              <Wallet size={20} />
            </div>

            <div className="account-description">
              <strong>Conta principal</strong>
              <span>Conta corrente</span>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Mais opções"
              onClick={() => onNavigate("Contas")}
            >
              <MoreHorizontal size={20} />
            </Button>
          </div>

          <div className="account-balance">
            <span>Saldo disponível</span>
            <strong>
              {summaryLoading
                ? "Carregando..."
                : formatCurrency(summary.totalBalance)}
            </strong>
          </div>

          <div className="account-divider" />

          <div className="account-footer">
            <span>
              <span className="account-status-dot" /> Conta ativa
            </span>

            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs font-semibold"
              onClick={() => onNavigate("Contas")}
            >
              Detalhes <ArrowUpRight size={14} />
            </Button>
          </div>
        </article>
      </section>

      <section className="panel transactions-panel">
        <div className="panel-header transaction-heading">
          <div>
            <h2>Transações recentes</h2>
            <p>Acompanhe suas últimas movimentações</p>
          </div>

          <Button
            type="button"
            variant="link"
            size="sm"
            className="px-0 text-xs font-semibold"
            onClick={() => onNavigate("Transações")}
          >
            Ver todas <ArrowUpRight size={15} />
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descrição</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactionsLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  Carregando transações...
                </TableCell>
              </TableRow>
            ) : transactionsError ? (
              <TableRow>
                <TableCell colSpan={4} className="text-destructive">
                  {transactionsError}
                </TableCell>
              </TableRow>
            ) : transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  Nenhuma transação neste mês.
                </TableCell>
              </TableRow>
            ) : (
              transactions.slice(0, 4).map((transaction) => {
                const amount = Number(transaction.amount);
                const isIncome = transaction.type === "INCOME";

                return (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      <div className="transaction-name">
                        <div
                          className={`transaction-symbol ${
                            isIncome ? "green" : "orange"
                          }`}
                        >
                          {transaction.description.charAt(0).toUpperCase()}
                        </div>
                        <strong>{transaction.description}</strong>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary">
                        {transaction.category?.name ?? "Sem categoria"}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {formatDateUtc(transaction.date)}
                    </TableCell>

                    <TableCell
                      className={
                        isIncome
                          ? "font-semibold text-[#16835d]"
                          : "font-semibold text-[#c2413b]"
                      }
                    >
                      {isIncome ? "+" : "−"} {formatCurrency(Math.abs(amount))}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <div className="transactions-footer">
          <span>
            {transactionsLoading
              ? "Carregando transações..."
              : `Exibindo ${Math.min(transactions.length, 4)} de ${transactions.length} transações do mês`}
          </span>

          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs font-semibold"
            onClick={() => onNavigate("Transações")}
          >
            Acessar transações <ArrowUpRight size={15} />
          </Button>
        </div>
      </section>
    </>
  );
}
