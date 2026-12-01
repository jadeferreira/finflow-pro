import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/services/api";
import type { Category, Transaction, TransactionStatus } from "@/types/finance";
import { getApiErrorMessage } from "@/utils/error";
import { isValidTransactionAmount } from "@/utils/format";

const NO_CATEGORY_VALUE = "__none__";

type TransactionEditDialogProps = {
  transaction: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
};

type TransactionEditFormProps = {
  transaction: Transaction;
  categories: Category[];
  saving: boolean;
  onSavingChange: (saving: boolean) => void;
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
};

function TransactionEditForm({
  transaction,
  categories,
  saving,
  onSavingChange,
  onClose,
  onSaved,
}: TransactionEditFormProps) {
  const [description, setDescription] = useState(transaction.description);
  const [amount, setAmount] = useState(String(transaction.amount));
  const [date, setDate] = useState(transaction.date.slice(0, 10));
  const [categoryId, setCategoryId] = useState(transaction.category?.id ?? "");
  const [notes, setNotes] = useState(transaction.notes ?? "");
  const [status, setStatus] = useState<TransactionStatus>(transaction.status);
  const [error, setError] = useState("");

  const availableCategories = categories.filter(
    (category) => category.type === transaction.type,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!description.trim()) {
      setError("Informe uma descrição.");
      return;
    }

    if (!isValidTransactionAmount(amount)) {
      setError(
        "Informe um valor válido e maior que zero, usando até duas casas decimais.",
      );
      return;
    }

    onSavingChange(true);
    try {
      await api.patch(`/transactions/${transaction.id}`, {
        description: description.trim(),
        amount: amount.trim().replace(",", "."),
        date,
        categoryId: categoryId || null,
        notes: notes.trim() || null,
        status,
      });

      const successMessage = transaction.installmentGroupId
        ? "Todas as parcelas foram atualizadas com sucesso!"
        : "Transação atualizada com sucesso!";

      await onSaved(successMessage);
    } catch (requestError: unknown) {
      setError(
        getApiErrorMessage(
          requestError,
          "Não foi possível atualizar a transação.",
        ),
      );
    } finally {
      onSavingChange(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="edit-description">Descrição *</Label>
        <Input
          id="edit-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={160}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="edit-amount">Valor (R$) *</Label>
          <Input
            id="edit-amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            required
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="edit-date">Data *</Label>
          <Input
            id="edit-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
              <SelectItem value={NO_CATEGORY_VALUE}>Sem categoria</SelectItem>
              {availableCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label>Situação</Label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as TransactionStatus)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecione a situação" />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="COMPLETED">Concluída</SelectItem>
              <SelectItem value="PENDING">Pendente</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="edit-notes">Observações</Label>
        <Textarea
          id="edit-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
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

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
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
            "Salvar alterações"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TransactionEditDialog({
  transaction,
  categories,
  onClose,
  onSaved,
}: TransactionEditDialogProps) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog
      open={Boolean(transaction)}
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar transação</DialogTitle>
          <DialogDescription>
            {transaction?.installmentGroupId
              ? "As alterações serão aplicadas a todas as parcelas."
              : "Atualize os dados que desejar."}
          </DialogDescription>
        </DialogHeader>

        {transaction && (
          <TransactionEditForm
            key={transaction.id}
            transaction={transaction}
            categories={categories}
            saving={saving}
            onSavingChange={setSaving}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
