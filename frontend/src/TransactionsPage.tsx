import { useEffect, useState } from "react";
import { api } from "./services/api";
import {
  ArrowLeftRight,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

type Account = { id: string; name: string };
type Category = { id: string; name: string; type: string };
type Transaction = {
  id: string;
  description: string;
  amount: string | number;
  date: string;
  type: string;
  paymentMethod: string;
  status: "COMPLETED" | "PENDING";
  notes?: string | null;
  installmentGroupId?: string | null;
  account?: { id: string; name: string } | null;
  category?: { id: string; name: string } | null;
};

type TransactionsPageProps = {
  openForm: boolean;
  onCloseForm: () => void;
};

const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const paymentMethods = [
  { value: "PIX", label: "Pix" },
  { value: "DEBIT", label: "Débito" },
  { value: "CASH", label: "Dinheiro" },
  { value: "BOLETO", label: "Boleto" },
];

export default function TransactionsPage({
  openForm,
  onCloseForm,
}: TransactionsPageProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [paymentMethod, setPaymentMethod] = useState("PIX");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [editDescription, setEditDescription] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editStatus, setEditStatus] =
    useState<Transaction["status"]>("COMPLETED");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [transactionsResponse, accountsResponse, categoriesResponse] =
        await Promise.all([
          api.get("/transactions"),
          api.get("/accounts"),
          api.get("/categories"),
        ]);

      setTransactions(
        Array.isArray(transactionsResponse.data) ? transactionsResponse.data : [],
      );
      setAccounts(Array.isArray(accountsResponse.data) ? accountsResponse.data : []);
      setCategories(
        Array.isArray(categoriesResponse.data) ? categoriesResponse.data : [],
      );
    } catch (requestError: any) {
      setError(
        requestError?.response?.data?.message ||
          "Não foi possível carregar os dados. Confira se a API está funcionando.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredCategories = categories.filter(
    (category) => category.type === type,
  );
  const editCategories = categories.filter(
    (category) => category.type === editingTransaction?.type,
  );

  function resetCreateForm() {
    setDescription("");
    setAmount("");
    setCategoryId("");
    setNotes("");
  }

  function closeEditModal() {
    setEditingTransaction(null);
    setError("");
  }

  function openEditModal(transaction: Transaction) {
    setError("");
    setSuccess("");
    setEditingTransaction(transaction);
    setEditDescription(transaction.description);
    setEditAmount(String(transaction.amount));
    setEditDate(transaction.date.slice(0, 10));
    setEditCategoryId(transaction.category?.id ?? "");
    setEditNotes(transaction.notes ?? "");
    setEditStatus(transaction.status);
  }

  function isValidAmount(value: string) {
    const normalized = value.trim().replace(",", ".");
    return (
      /^\d{1,12}(\.\d{1,2})?$/.test(normalized) &&
      Number(normalized) > 0
    );
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!accountId) {
      setError("Cadastre ou selecione uma conta antes de continuar.");
      return;
    }
    if (!isValidAmount(amount)) {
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
      await loadData();
    } catch (requestError: any) {
      const message = requestError?.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(", ")
          : message || "Não foi possível salvar a transação.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingTransaction) return;

    setError("");
    setSuccess("");
    if (!editDescription.trim()) {
      setError("Informe uma descrição.");
      return;
    }
    if (!isValidAmount(editAmount)) {
      setError(
        "Informe um valor válido e maior que zero, usando até duas casas decimais.",
      );
      return;
    }

    setSaving(true);
    try {
      await api.patch(`/transactions/${editingTransaction.id}`, {
        description: editDescription.trim(),
        amount: editAmount.trim().replace(",", "."),
        date: editDate,
        categoryId: editCategoryId || null,
        notes: editNotes.trim() || null,
        status: editStatus,
      });
      const isInstallmentGroup = Boolean(editingTransaction.installmentGroupId);
      closeEditModal();
      setSuccess(
        isInstallmentGroup
          ? "Todas as parcelas foram atualizadas com sucesso!"
          : "Transação atualizada com sucesso!",
      );
      await loadData();
    } catch (requestError: any) {
      const message = requestError?.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(", ")
          : message || "Não foi possível atualizar a transação.",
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
      await loadData();
    } catch (requestError: any) {
      const message = requestError?.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(", ")
          : message || "Não foi possível excluir a transação.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="transactions-page">
      {openForm && (
        <section className="panel transaction-form-panel">
          <div className="panel-header">
            <div>
              <h2>Nova transação</h2>
              <p>Registre uma receita ou despesa na sua conta.</p>
            </div>
            <ArrowLeftRight size={22} />
          </div>

          <div className="transaction-type-switch">
            <button
              type="button"
              className={type === "EXPENSE" ? "selected expense" : ""}
              onClick={() => {
                setType("EXPENSE");
                setCategoryId("");
              }}
            >
              Despesa
            </button>
            <button
              type="button"
              className={type === "INCOME" ? "selected income" : ""}
              onClick={() => {
                setType("INCOME");
                setCategoryId("");
              }}
            >
              Receita
            </button>
          </div>

          <form className="transaction-form" onSubmit={handleCreate}>
            <label>
              Descrição *
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex.: Mercado, salário..."
                maxLength={160}
                required
              />
            </label>

            <div className="transaction-form-row">
              <label>
                Valor (R$) *
                <input
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="0,00"
                  inputMode="decimal"
                  required
                />
              </label>
              <label>
                Data *
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </label>
            </div>

            <div className="transaction-form-row">
              <label>
                Conta *
                <select
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                  required
                >
                  <option value="">Selecione uma conta</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Forma de pagamento *
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                >
                  {paymentMethods.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Categoria
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">Sem categoria</option>
                {filteredCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Observações
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Detalhes adicionais (opcional)"
                maxLength={2000}
                rows={3}
              />
            </label>

            {error && <p className="transaction-message error">{error}</p>}
            {success && <p className="transaction-message success">{success}</p>}
            <div className="transaction-form-actions">
              <button
                type="button"
                className="secondary-button transaction-cancel-button"
                onClick={onCloseForm}
              >
                Cancelar
              </button>
              <button className="primary-button transaction-submit" disabled={saving}>
                {saving ? (
                  <>
                    <LoaderCircle size={18} /> Salvando...
                  </>
                ) : (
                  <>
                    <Plus size={18} /> Salvar transação
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel transaction-list-panel">
        <div className="panel-header">
          <div>
            <h2>Transações registradas</h2>
            <p>Movimentações mais recentes da sua conta.</p>
          </div>
        </div>

        {error && !openForm && <p className="transaction-message error">{error}</p>}
        {success && !openForm && (
          <p className="transaction-message success">{success}</p>
        )}

        {loading ? (
          <p className="transaction-empty">Carregando transações...</p>
        ) : transactions.length === 0 ? (
          <p className="transaction-empty">Nenhuma transação encontrada.</p>
        ) : (
          <div className="transaction-table-wrap">
            <table className="transaction-table">
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Data</th>
                  <th>Conta</th>
                  <th>Valor</th>
                  <th aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {transactions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.description}</strong>
                      <small>{item.category?.name || "Sem categoria"}</small>
                    </td>
                    <td>
                      {new Date(item.date).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                    </td>
                    <td>{item.account?.name || "—"}</td>
                    <td
                      className={
                        item.type === "INCOME" ? "amount-income" : "amount-expense"
                      }
                    >
                      {item.type === "INCOME" ? "+" : "−"}
                      {money(Number(item.amount))}
                    </td>
                    <td>
                      <div className="transaction-actions">
                        <button
                          type="button"
                          aria-label={`Editar ${item.description}`}
                          title="Editar"
                          onClick={() => openEditModal(item)}
                          disabled={saving}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir ${item.description}`}
                          title="Excluir"
                          className="danger"
                          onClick={() => void handleDelete(item)}
                          disabled={saving}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editingTransaction && (
        <div className="transaction-modal-backdrop" role="presentation">
          <section
            className="transaction-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-transaction-title"
          >
            <div className="panel-header">
              <div>
                <h2 id="edit-transaction-title">Editar transação</h2>
                <p>
                  {editingTransaction.installmentGroupId
                    ? "As alterações serão aplicadas a todas as parcelas."
                    : "Atualize os dados que desejar."}
                </p>
              </div>
              <button
                type="button"
                className="transaction-modal-close"
                aria-label="Fechar"
                onClick={closeEditModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form className="transaction-form" onSubmit={handleEdit}>
              <label>
                Descrição *
                <input
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  maxLength={160}
                  required
                />
              </label>

              <div className="transaction-form-row">
                <label>
                  Valor (R$) *
                  <input
                    value={editAmount}
                    onChange={(event) => setEditAmount(event.target.value)}
                    inputMode="decimal"
                    required
                  />
                </label>
                <label>
                  Data *
                  <input
                    type="date"
                    value={editDate}
                    onChange={(event) => setEditDate(event.target.value)}
                    required
                  />
                </label>
              </div>

              <div className="transaction-form-row">
                <label>
                  Categoria
                  <select
                    value={editCategoryId}
                    onChange={(event) => setEditCategoryId(event.target.value)}
                  >
                    <option value="">Sem categoria</option>
                    {editCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Situação
                  <select
                    value={editStatus}
                    onChange={(event) =>
                      setEditStatus(event.target.value as Transaction["status"])
                    }
                  >
                    <option value="COMPLETED">Concluída</option>
                    <option value="PENDING">Pendente</option>
                  </select>
                </label>
              </div>

              <label>
                Observações
                <textarea
                  value={editNotes}
                  onChange={(event) => setEditNotes(event.target.value)}
                  maxLength={2000}
                  rows={3}
                />
              </label>

              {error && <p className="transaction-message error">{error}</p>}
              <div className="transaction-form-actions">
                <button
                  type="button"
                  className="secondary-button transaction-cancel-button"
                  onClick={closeEditModal}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button className="primary-button transaction-submit" disabled={saving}>
                  {saving ? (
                    <>
                      <LoaderCircle size={18} /> Salvando...
                    </>
                  ) : (
                    "Salvar alterações"
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
