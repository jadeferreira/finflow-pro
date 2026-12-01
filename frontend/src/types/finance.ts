export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type TransactionType =
  | "INCOME"
  | "EXPENSE"
  | "TRANSFER"
  | "INVESTMENT"
  | "INVOICE_PAYMENT";

export type CategoryType = "INCOME" | "EXPENSE";

export type PaymentMethod =
  | "PIX"
  | "CREDIT_CARD"
  | "DEBIT"
  | "CASH"
  | "BOLETO";

export type TransactionStatus = "COMPLETED" | "PENDING";

export type AccountSummary = {
  id: string;
  name: string;
};

export type Category = {
  id: string;
  name: string;
  type: CategoryType;
};

export type Transaction = {
  id: string;
  description: string;
  amount: string | number;
  date: string;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  notes?: string | null;
  installmentGroupId?: string | null;
  account?: AccountSummary | null;
  category?: { id: string; name: string } | null;
};

export type FinancialSummary = {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  result: number;
};
