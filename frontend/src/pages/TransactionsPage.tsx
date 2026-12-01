import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeftRight,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { TransactionEditDialog } from "@/components/transactions/TransactionEditDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/services/api";
import type {
  AccountSummary,
  Category,
  CategoryType,
  PaymentMethod,
  Transaction,
} from "@/types/finance";
import { getApiErrorMessage } from "@/utils/error";
import {
  formatCurrency,
  formatDateUtc,
  getTodayInputDate,
  isValidTransactionAmount,
} from "@/utils/format";

const NO_CATEGORY_VALUE = "__none__";

const PAYMENT_METHODS: Array<{
  value: Exclude<PaymentMethod, "CREDIT_CARD">;
  label: string;
}> = [
  { value: "PIX", label: "Pix" },
  { value: "DEBIT", label: "Débito" },
  { value: "CASH", label: "Dinheiro" },
  { value: "BOLETO", label: "Boleto" },
];

type TransactionsPageProps = {
  openForm: boolean;
  onCloseForm: () => void;
  onTransactionsChanged?: () => void;
};

export function TransactionsPage({
  openForm,
  onCloseForm,
  onTransactionsChanged,
}: TransactionsPageProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [type, setType] = useState<CategoryType>("EXPENSE");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayInputDate);
  const [paymentMethod, setPaymentMethod] =
    useState<Exclude<PaymentMethod, "CREDIT_CARD">>("PIX");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  const fetchAllData = useCallback(async () => {
    const [transactionsResponse, accountsResponse, categoriesResponse] =
      await Promise.all([
        api.get("/transactions"),
        api.get("/accounts"),
        api.get("/categories"),
      ]);

    return {
      transactions: Array.isArray(transactionsResponse.data)
        ? (transactionsResponse.data as Transaction[])
        : [],
      accounts: Array.isArray(accountsResponse.data)
        ? (accountsResponse.data as AccountSummary[])
        : [],
      categories: Array.isArray(categoriesResponse.data)
        ? (categoriesResponse.data as Category[])
        : [],
    };
  }, []);

  const reloadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchAllData();
      setTransactions(data.transactions);
      setAccounts(data.accounts);
      setCategories(data.categories);
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          "Não foi possível carregar os dados. Confira se a API está funcionando.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [fetchAllData]);

  useEffect(() => {
    let cancelled = false;

    fetchAllData()
      .then((data) => {
        if (cancelled) return;
        setTransactions(data.transactions);
        setAccounts(data.accounts);
        setCategories(data.categories);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(
            requestError,
            "Não foi possível carregar os dados. Confira se a API está funcionando.",
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchAllData]);

  const filteredCategories = categories.filter(
    (category) => category.type === type,
  );

  function resetCreateForm() {
    setDescription("");
    setAmount("");
    setCategoryId("");
    setNotes("");
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!accountId) {
      setError("Cadastre ou selecione uma conta antes de continuar.");
      return;
    }

    if (!isValidTransactionAmount(amount)) {
      setError(
        "Informe um valor válido e maior que zero, usando até duas casas decimais.",
      );
      return;
    }

    setSaving(true);
    try {
      await api.post("/transactions", {
        description: description.trim(),
        amount: amount.trim().replace(",", "."),
        date,
        type,
        paymentMethod,
        status: "COMPLETED",
        accountId,
        ...(categoryId ? { categoryId } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        installments: 1,
      });

      resetCreateForm();
      setSuccess("Transação registrada com sucesso!");
      onCloseForm();
      await reloadData();
      onTransactionsChanged?.();
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          "Não foi possível salvar a transação.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(transaction: Transaction) {
    const groupMessage = transaction.installmentGroupId
      ? " Esta ação excluirá todas as parcelas desse grupo."
      : "";
    if (!window.confirm(`Excluir "${transaction.description}"?${groupMessage}`)) {
      return;
    }

    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.delete(`/transactions/${transaction.id}`);
      setSuccess(
        transaction.installmentGroupId
          ? "Grupo de parcelas excluído com sucesso!"
          : "Transação excluída com sucesso!",
      );
      await reloadData();
      onTransactionsChanged?.();
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          "Não foi possível excluir a transação.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6">
      {openForm && (
        <Card className="p-2">
          <CardHeader>
            <CardTitle className="font-heading text-base font-bold text-[#1c302e]">
              Nova transação
            </CardTitle>
            <CardDescription>
              Registre uma receita ou despesa na sua conta.
            </CardDescription>
            <CardAction>
              <ArrowLeftRight size={20} className="text-muted-foreground" />
            </CardAction>
          </CardHeader>

          <CardContent className="grid gap-5">
            <Tabs
              value={type}
              onValueChange={(value) => {
                setType(value as CategoryType);
                setCategoryId("");
              }}
            >
              <TabsList className="grid h-10 w-full grid-cols-2">
                <TabsTrigger
                  value="EXPENSE"
                  className="data-[state=active]:text-[#c2413b]"
                >
                  Despesa
                </TabsTrigger>
                <TabsTrigger
                  value="INCOME"
                  className="data-[state=active]:text-[#16835d]"
                >
                  Receita
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <form className="grid gap-4" onSubmit={handleCreate}>
              <div className="grid gap-2">
                <Label htmlFor="tx-description">Descrição *</Label>
                <Input
                  id="tx-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Ex.: Mercado, salário..."
                  maxLength={160}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="tx-amount">Valor (R$) *</Label>
                  <Input
                    id="tx-amount"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="0,00"
                    inputMode="decimal"
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="tx-date">Data *</Label>
                  <Input
                    id="tx-date"
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Conta *</Label>
                  <Select value={accountId} onValueChange={setAccountId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione uma conta" />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>Forma de pagamento *</Label>
                  <Select
                    value={paymentMethod}
                    onValueChange={(value) =>
                      setPaymentMethod(
                        value as Exclude<PaymentMethod, "CREDIT_CARD">,
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione a forma" />
                    </SelectTrigger>
                    <SelectContent position="popper">
                      {PAYMENT_METHODS.map((method) => (
                        <SelectItem key={method.value} value={method.value}>
                          {method.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Categoria</Label>
                <Select
                  value={categoryId || NO_CATEGORY_VALUE}
                  onValueChange={(value) =>
                    setCategoryId(value === NO_CATEGORY_VALUE ? "" : value)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Sem categoria" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value={NO_CATEGORY_VALUE}>
                      Sem categoria
                    </SelectItem>
                    {filteredCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="tx-notes">Observações</Label>
                <Textarea
                  id="tx-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Detalhes adicionais (opcional)"
                  maxLength={2000}
                  rows={3}
                />
              </div>

              {error && (
                <p
                  className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  role="alert"
                >
                  {error}
                </p>
              )}
              {success && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-[#16835d]">
                  {success}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCloseForm}
                  disabled={saving}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <LoaderCircle className="animate-spin" /> Salvando...
                    </>
                  ) : (
                    <>
                      <Plus /> Salvar transação
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="p-2">
        <CardHeader>
          <CardTitle className="font-heading text-base font-bold text-[#1c302e]">
            Transações registradas
          </CardTitle>
          <CardDescription>
            Movimentações mais recentes da sua conta.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4">
          {error && !openForm && (
            <p
              className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
          {success && !openForm && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-[#16835d]">
              {success}
            </p>
          )}

          {loading ? (
            <p className="py-5 text-sm text-muted-foreground">
              Carregando transações...
            </p>
          ) : transactions.length === 0 ? (
            <p className="py-5 text-sm text-muted-foreground">
              Nenhuma transação encontrada.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Conta</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead className="text-right" aria-label="Ações" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((item) => {
                  const isIncome = item.type === "INCOME";
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-normal">
                        <div className="font-semibold text-[#1c302e]">
                          {item.description}
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {item.category?.name || "Sem categoria"}
                        </div>
                      </TableCell>
                      <TableCell>{formatDateUtc(item.date)}</TableCell>
                      <TableCell>{item.account?.name || "—"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === "COMPLETED" ? "secondary" : "outline"
                          }
                        >
                          {item.status === "COMPLETED"
                            ? "Concluída"
                            : "Pendente"}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={
                          isIncome
                            ? "font-semibold text-[#16835d]"
                            : "font-semibold text-[#c2413b]"
                        }
                      >
                        {isIncome ? "+" : "−"} {formatCurrency(Number(item.amount))}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Editar ${item.description}`}
                            title="Editar"
                            onClick={() => {
                              setError("");
                              setSuccess("");
                              setEditingTransaction(item);
                            }}
                            disabled={saving}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            aria-label={`Excluir ${item.description}`}
                            title="Excluir"
                            onClick={() => void handleDelete(item)}
                            disabled={saving}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <TransactionEditDialog
        transaction={editingTransaction}
        categories={categories}
        onClose={() => setEditingTransaction(null)}
        onSaved={async (message) => {
          setEditingTransaction(null);
          setSuccess(message);
          await reloadData();
          onTransactionsChanged?.();
        }}
      />
    </div>
  );
}
