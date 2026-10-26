
import { useEffect, useState } from "react";
import { api } from "./services/api";
import { Plus, ArrowLeftRight, LoaderCircle } from "lucide-react";

type Account = { id: string; name: string };
type Category = { id: string; name: string; type: string };

type TransactionsPageProps = {
  openForm: boolean;
  onCloseForm: () => void;
};

export default function TransactionsPage({
  openForm,
  onCloseForm,
}: TransactionsPageProps) {

type Transaction = {
  id: string;
  description: string;
  amount: string | number;
  date: string;
  type: string;
  paymentMethod: string;
  status: string;
  account?: { name: string } | null;
  category?: { name: string } | null;
};


const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const paymentMethods = [
  { value: "PIX", label: "Pix" },
  { value: "DEBIT", label: "Débito" },
  { value: "CASH", label: "Dinheiro" },
  { value: "BOLETO", label: "Boleto" },
];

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

      setTransactions(Array.isArray(transactionsResponse.data)
        ? transactionsResponse.data : []);
      setAccounts(Array.isArray(accountsResponse.data)
        ? accountsResponse.data : []);
      setCategories(Array.isArray(categoriesResponse.data)
        ? categoriesResponse.data : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Não foi possível carregar os dados. Confira se a API está funcionando."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredCategories = categories.filter(
    (category) => category.type === type
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!accountId) {
      setError("Cadastre ou selecione uma conta antes de continuar.");
      return;
    }

    const normalizedAmount = amount.trim().replace(",", ".");

    if (!/^\d{1,12}(\.\d{1,2})?$/.test(normalizedAmount) ||
        Number(normalizedAmount) <= 0) {
      setError("Informe um valor válido e maior que zero, usando até duas casas decimais.");
      return;
    }

    setSaving(true);

    try {
      await api.post("/transactions", {
        description: description.trim(),
        amount: normalizedAmount,
        date,
        type,
        paymentMethod,
        status: "COMPLETED",
        accountId,
        ...(categoryId ? { categoryId } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        installments: 1,
      });

      setDescription("");
      setAmount("");
      setCategoryId("");
      setNotes("");
      setSuccess("Transação registrada com sucesso!");
      onCloseForm();
      await loadData();
    } catch (err: any) {
      const message = err?.response?.data?.message;
      setError(
        Array.isArray(message) ? message.join(", ") :
        message || "Não foi possível salvar a transação."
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

        <form className="transaction-form" onSubmit={handleSubmit}>
          <label>
            Descrição *
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
                onChange={(e) => setAmount(e.target.value)}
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
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="transaction-form-row">
            <label>
              Conta *
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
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
                onChange={(e) => setPaymentMethod(e.target.value)}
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
              onChange={(e) => setCategoryId(e.target.value)}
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
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes adicionais (opcional)"
              maxLength={2000}
              rows={3}
            />
          </label>

          {error && <p className="transaction-message error">{error}</p>}
          {success && <p className="transaction-message success">{success}</p>}
<button
  type="button"
  className="secondary-button"
  onClick={onCloseForm}
>
  Cancelar
</button>
          <button className="primary-button transaction-submit" disabled={saving}>
            {saving ? (
              <><LoaderCircle size={18} /> Salvando...</>
            ) : (
              <><Plus size={18} /> Salvar transação</>
            )}
          </button>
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
                </tr>
              </thead>
              <tbody>
                {transactions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.description}</strong>
                      <small>{item.category?.name || "Sem categoria"}</small>
                    </td>
                    <td>{new Date(item.date).toLocaleDateString("pt-BR", {
                      timeZone: "UTC",
                    })}</td>
                    <td>{item.account?.name || "—"}</td>
                    <td className={item.type === "INCOME" ? "amount-income" : "amount-expense"}>
                      {item.type === "INCOME" ? "+" : "−"}
                      {money(Number(item.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

