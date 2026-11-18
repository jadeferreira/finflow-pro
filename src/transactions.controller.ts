import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  InvoiceStatus,
  PaymentMethod,
  Prisma,
  TransactionStatus,
  TransactionType,
} from "@prisma/client";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";

const transactionSchema = z.object({
  description: z.string().trim().min(1).max(160),
  amount: z.string().regex(/^\d{1,12}([.]\d{1,2})?$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.nativeEnum(TransactionType),
  paymentMethod: z.nativeEnum(PaymentMethod),
  status: z.nativeEnum(TransactionStatus).default(TransactionStatus.COMPLETED),
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  destinationAccountId: z.string().uuid().optional(),
  creditCardId: z.string().uuid().optional(),
  installments: z.number().int().min(1).max(48).default(1),
  notes: z.string().max(2000).optional(),
});

const updateTransactionSchema = transactionSchema
  .partial()
  .extend({
    accountId: z.string().uuid().nullable().optional(),
    categoryId: z.string().uuid().nullable().optional(),
    destinationAccountId: z.string().uuid().nullable().optional(),
    creditCardId: z.string().uuid().nullable().optional(),
    notes: z.string().max(2000).nullable().optional(),
  })
  .omit({ installments: true });

type TransactionInput = z.infer<typeof transactionSchema>;
type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
type TransactionClient = Prisma.TransactionClient;

@Controller("transactions")
@UseGuards(AuthGuard)
export class TransactionsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(
    @Req() req: any,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("categoryId") categoryId?: string,
    @Query("type") type?: TransactionType,
  ) {
    const start = from ? this.parseDate(from) : undefined;
    const end = to ? this.parseDate(to) : undefined;
    if (start && end && start > end) {
      throw new BadRequestException("Período inválido.");
    }

    return this.prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        deletedAt: null,
        ...(categoryId ? { categoryId } : {}),
        ...(type ? { type } : {}),
        ...(start || end
          ? { date: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } }
          : {}),
      },
      include: {
        account: { select: { id: true, name: true } },
        creditCard: { select: { id: true, name: true, brand: true } },
        invoice: true,
        category: true,
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 100,
    });
  }

  @Post()
  async create(@Req() req: any, @Body() body: unknown) {
    const input = this.parseCreate(body);
    const amount = this.parseAmount(input.amount);
    const date = this.parseDate(input.date);
    const userId = req.user.id;

    await this.validateCategory(userId, input.categoryId, input.type);

    if (input.paymentMethod === PaymentMethod.CREDIT_CARD) {
      this.validateCreditCardInput(input);
      return this.prisma.$transaction(
        async (tx) => this.createCreditCardTransactions(tx, userId, input, amount, date),
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    }

    this.validateNonCreditInput(input);
    return this.prisma.$transaction(
      async (tx) => {
        await this.validateAccounts(tx, userId, input.accountId, input.destinationAccountId);
        const transaction = await tx.transaction.create({
          data: {
            userId,
            description: input.description,
            amount,
            date,
            type: input.type,
            paymentMethod: input.paymentMethod,
            status: input.status,
            accountId: input.accountId,
            categoryId: input.categoryId,
            destinationAccountId: input.destinationAccountId,
            notes: input.notes,
          },
        });
        if (transaction.status === TransactionStatus.COMPLETED) {
          await this.applyAccountImpact(tx, transaction, 1);
        }
        return transaction;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  @Patch(":id")
  async update(@Req() req: any, @Param("id") id: string, @Body() body: unknown) {
    const input = this.parseUpdate(body);
    const userId = req.user.id;

    return this.prisma.$transaction(
      async (tx) => {
        const target = await tx.transaction.findFirst({
          where: { id, userId, deletedAt: null },
          include: { invoice: true },
        });
        if (!target) throw new NotFoundException("Transação não encontrada.");

        const transactions = await this.findAffectedTransactions(tx, target, userId);
        this.ensureEditable(transactions);

        if (target.paymentMethod === PaymentMethod.CREDIT_CARD) {
          return this.updateCreditCardTransactions(tx, userId, transactions, input);
        }
        if (transactions.length !== 1) {
          throw new BadRequestException("Grupo de transações inválido.");
        }
        return this.updateRegularTransaction(tx, userId, target, input);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  @Delete(":id")
  async remove(@Req() req: any, @Param("id") id: string) {
    const userId = req.user.id;
    return this.prisma.$transaction(
      async (tx) => {
        const target = await tx.transaction.findFirst({
          where: { id, userId, deletedAt: null },
          include: { invoice: true },
        });
        if (!target) throw new NotFoundException("Transação não encontrada.");

        const transactions = await this.findAffectedTransactions(tx, target, userId);
        this.ensureEditable(transactions);
        if (target.paymentMethod !== PaymentMethod.CREDIT_CARD && transactions.length !== 1) {
          throw new BadRequestException("Grupo de transações inválido.");
        }

        for (const transaction of transactions) {
          if (transaction.status === TransactionStatus.COMPLETED) {
            await this.applyAccountImpact(tx, transaction, -1);
          }
        }
        await tx.transaction.updateMany({
          where: { id: { in: transactions.map((transaction) => transaction.id) } },
          data: { deletedAt: new Date() },
        });
        await this.refreshInvoiceTotals(
          tx,
          transactions.flatMap((transaction) => (transaction.invoiceId ? [transaction.invoiceId] : [])),
        );

        return {
          message:
            transactions.length > 1
              ? "Grupo de parcelas excluído com sucesso."
              : "Transação excluída com sucesso.",
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private parseCreate(body: unknown): TransactionInput {
    const result = transactionSchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException({
        message: "Dados da transação inválidos.",
        errors: result.error.flatten(),
      });
    }
    return result.data;
  }

  private parseUpdate(body: unknown): UpdateTransactionInput {
    const result = updateTransactionSchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException({
        message: "Dados da transação inválidos.",
        errors: result.error.flatten(),
      });
    }
    if (Object.keys(result.data).length === 0) {
      throw new BadRequestException("Informe pelo menos um campo para atualizar.");
    }
    return result.data;
  }

  private async updateRegularTransaction(
    tx: TransactionClient,
    userId: string,
    transaction: any,
    input: UpdateTransactionInput,
  ) {
    if (input.creditCardId !== undefined || input.paymentMethod === PaymentMethod.CREDIT_CARD) {
      throw new BadRequestException("Não é possível converter uma transação existente em compra no crédito.");
    }

    const type = input.type ?? transaction.type;
    const paymentMethod = input.paymentMethod ?? transaction.paymentMethod;
    const accountId = input.accountId === undefined ? transaction.accountId : input.accountId;
    const destinationAccountId =
      input.destinationAccountId === undefined
        ? transaction.destinationAccountId
        : input.destinationAccountId;
    const categoryId = input.categoryId === undefined ? transaction.categoryId : input.categoryId;
    const amount = input.amount ? this.parseAmount(input.amount) : transaction.amount;
    const date = input.date ? this.parseDate(input.date) : transaction.date;
    const status = input.status ?? transaction.status;

    this.validateNonCreditInput({
      description: input.description ?? transaction.description,
      amount: amount.toFixed(2),
      date: date.toISOString().slice(0, 10),
      type,
      paymentMethod,
      status,
      accountId: accountId ?? undefined,
      destinationAccountId: destinationAccountId ?? undefined,
      categoryId: categoryId ?? undefined,
      creditCardId: undefined,
      installments: 1,
      notes: input.notes === undefined ? transaction.notes ?? undefined : input.notes ?? undefined,
    });
    await this.validateCategory(userId, categoryId, type);
    await this.validateAccounts(tx, userId, accountId, destinationAccountId);

    if (transaction.status === TransactionStatus.COMPLETED) {
      await this.applyAccountImpact(tx, transaction, -1);
    }
    const updated = await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        description: input.description ?? transaction.description,
        amount,
        date,
        type,
        paymentMethod,
        status,
        accountId,
        destinationAccountId,
        categoryId,
        notes: input.notes === undefined ? transaction.notes : input.notes,
      },
    });
    if (updated.status === TransactionStatus.COMPLETED) {
      await this.applyAccountImpact(tx, updated, 1);
    }
    return updated;
  }

  private async updateCreditCardTransactions(
    tx: TransactionClient,
    userId: string,
    transactions: any[],
    input: UpdateTransactionInput,
  ) {
    const first = transactions[0];
    if (
      (input.type !== undefined && input.type !== TransactionType.EXPENSE) ||
      (input.paymentMethod !== undefined && input.paymentMethod !== PaymentMethod.CREDIT_CARD) ||
      (input.creditCardId !== undefined && input.creditCardId !== first.creditCardId) ||
      input.accountId !== undefined ||
      input.destinationAccountId !== undefined
    ) {
      throw new BadRequestException(
        "Compras no crédito só permitem alterar descrição, valor, data, categoria, status e observações.",
      );
    }

    const card = await tx.creditCard.findFirst({
      where: { id: first.creditCardId, userId, isArchived: false },
    });
    if (!card) throw new BadRequestException("Cartão não encontrado.");

    const totalAmount = input.amount
      ? this.parseAmount(input.amount)
      : transactions.reduce(
          (total, transaction) => total.plus(transaction.amount),
          new Prisma.Decimal(0),
        );
    const baseDate = input.date ? this.parseDate(input.date) : transactions[0].date;
    const categoryId = input.categoryId === undefined ? first.categoryId : input.categoryId;
    await this.validateCategory(userId, categoryId, TransactionType.EXPENSE);

    const amounts = this.splitAmount(totalAmount, transactions.length);
    const invoiceIds = new Set<string>();
    for (const transaction of transactions) {
      if (transaction.invoiceId) invoiceIds.add(transaction.invoiceId);
    }

    const updated = [];
    for (const [index, transaction] of transactions.entries()) {
      const date = this.addMonthsClamped(baseDate, index);
      const invoice = await this.getOpenInvoice(tx, card, date);
      invoiceIds.add(invoice.id);
      const description = input.description ?? this.descriptionWithoutInstallmentSuffix(first.description);
      updated.push(
        await tx.transaction.update({
          where: { id: transaction.id },
          data: {
            description:
              transactions.length > 1
                ? `${description} (${index + 1}/${transactions.length})`
                : description,
            amount: amounts[index],
            date,
            categoryId,
            status: input.status ?? transaction.status,
            notes: input.notes === undefined ? transaction.notes : input.notes,
            invoiceId: invoice.id,
          },
        }),
      );
    }
    await this.refreshInvoiceTotals(tx, [...invoiceIds]);
    return updated.length === 1 ? updated[0] : updated;
  }

  private async createCreditCardTransactions(
    tx: TransactionClient,
    userId: string,
    input: TransactionInput,
    amount: Prisma.Decimal,
    date: Date,
  ) {
    const card = await tx.creditCard.findFirst({
      where: { id: input.creditCardId, userId, isArchived: false },
    });
    if (!card) throw new BadRequestException("Cartão não encontrado.");

    const amounts = this.splitAmount(amount, input.installments);
    const groupId = input.installments > 1 ? randomUUID() : null;
    const created = [];
    const invoiceIds = new Set<string>();
    for (const [index, installmentAmount] of amounts.entries()) {
      const installmentDate = this.addMonthsClamped(date, index);
      const invoice = await this.getOpenInvoice(tx, card, installmentDate);
      invoiceIds.add(invoice.id);
      created.push(
        await tx.transaction.create({
          data: {
            categoryId: input.categoryId,
            userId,
            description:
              input.installments > 1
                ? `${input.description} (${index + 1}/${input.installments})`
                : input.description,
            amount: installmentAmount,
            date: installmentDate,
            type: TransactionType.EXPENSE,
            paymentMethod: PaymentMethod.CREDIT_CARD,
            status: input.status,
            creditCardId: card.id,
            invoiceId: invoice.id,
            notes: input.notes,
            installmentNumber: input.installments > 1 ? index + 1 : null,
            totalInstallments: input.installments > 1 ? input.installments : null,
            installmentGroupId: groupId,
          },
        }),
      );
    }
    await this.refreshInvoiceTotals(tx, [...invoiceIds]);
    return input.installments === 1 ? created[0] : created;
  }

  private async findAffectedTransactions(tx: TransactionClient, target: any, userId: string) {
    if (!target.installmentGroupId) return [target];
    return tx.transaction.findMany({
      where: { userId, installmentGroupId: target.installmentGroupId, deletedAt: null },
      include: { invoice: true },
      orderBy: { installmentNumber: "asc" },
    });
  }

  private ensureEditable(transactions: any[]) {
    if (transactions.some((transaction) => transaction.type === TransactionType.INVOICE_PAYMENT)) {
      throw new BadRequestException("Pagamentos de fatura não podem ser alterados ou excluídos.");
    }
    if (transactions.some((transaction) => transaction.invoice?.status === InvoiceStatus.PAID)) {
      throw new BadRequestException("Não é possível alterar ou excluir transações de faturas pagas.");
    }
  }

  private async validateCategory(userId: string, categoryId: string | null | undefined, type: TransactionType) {
    if (!categoryId) return;
    if (type !== TransactionType.INCOME && type !== TransactionType.EXPENSE) {
      throw new BadRequestException("Categoria inválida para este tipo de transação.");
    }
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
        type: type === TransactionType.INCOME ? "INCOME" : "EXPENSE",
      },
    });
    if (!category) throw new BadRequestException("Categoria inválida para este tipo de transação.");
  }

  private validateCreditCardInput(input: TransactionInput) {
    if (
      input.type !== TransactionType.EXPENSE ||
      !input.creditCardId ||
      input.accountId ||
      input.destinationAccountId
    ) {
      throw new BadRequestException(
        "Compra no crédito exige despesa, cartão cadastrado e nenhuma conta debitada.",
      );
    }
  }

  private validateNonCreditInput(input: TransactionInput) {
    if (input.installments !== 1) {
      throw new BadRequestException("Parcelamento está disponível apenas para compras no crédito.");
    }
    if (input.type === TransactionType.INVOICE_PAYMENT) {
      throw new BadRequestException("Pagamentos de fatura são criados somente pela fatura correspondente.");
    }
    if (input.creditCardId || input.paymentMethod === PaymentMethod.CREDIT_CARD) {
      throw new BadRequestException("Só informe cartão para compras no crédito.");
    }
    if (
      input.type === TransactionType.TRANSFER &&
      (!input.accountId || !input.destinationAccountId || input.accountId === input.destinationAccountId)
    ) {
      throw new BadRequestException("Transferência exige contas de origem e destino diferentes.");
    }
    if (input.type !== TransactionType.TRANSFER && !input.accountId) {
      throw new BadRequestException("Selecione uma conta.");
    }
    if (input.type !== TransactionType.TRANSFER && input.destinationAccountId) {
      throw new BadRequestException("Conta de destino só pode ser informada em transferências.");
    }
  }

  private async validateAccounts(
    tx: TransactionClient,
    userId: string,
    accountId: string | null | undefined,
    destinationAccountId: string | null | undefined,
  ) {
    const accountIds = [accountId, destinationAccountId].filter(Boolean) as string[];
    const accounts = await tx.account.findMany({
      where: { id: { in: accountIds }, userId, isArchived: false },
      select: { id: true },
    });
    if (accounts.length !== new Set(accountIds).size) {
      throw new BadRequestException("Conta não encontrada.");
    }
  }

  private async applyAccountImpact(tx: TransactionClient, transaction: any, direction: 1 | -1) {
    const amount = new Prisma.Decimal(transaction.amount);
    if (transaction.type === TransactionType.TRANSFER) {
      if (!transaction.accountId || !transaction.destinationAccountId) return;
      await tx.account.update({
        where: { id: transaction.accountId },
        data: direction === 1 ? { currentBalance: { decrement: amount } } : { currentBalance: { increment: amount } },
      });
      await tx.account.update({
        where: { id: transaction.destinationAccountId },
        data: direction === 1 ? { currentBalance: { increment: amount } } : { currentBalance: { decrement: amount } },
      });
      return;
    }
    if (!transaction.accountId) return;
    const signed = transaction.type === TransactionType.INCOME ? amount.mul(direction) : amount.neg().mul(direction);
    await tx.account.update({
      where: { id: transaction.accountId },
      data: { currentBalance: { increment: signed } },
    });
  }

  private async getOpenInvoice(tx: TransactionClient, card: any, date: Date) {
    const dates = this.getInvoiceDates(card.closingDay, card.dueDay, date);
    const invoice = await tx.invoice.upsert({
      where: {
        creditCardId_referenceYear_referenceMonth: {
          creditCardId: card.id,
          referenceYear: dates.referenceYear,
          referenceMonth: dates.referenceMonth,
        },
      },
      update: {},
      create: { creditCardId: card.id, ...dates },
    });
    if (invoice.status !== InvoiceStatus.OPEN) {
      throw new BadRequestException("Não é possível lançar compras em uma fatura que não esteja aberta.");
    }
    return invoice;
  }

  private getInvoiceDates(closingDay: number, dueDay: number, date: Date) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const closingDayInMonth = Math.min(closingDay, this.lastDay(year, month));
    const closeMonth = date.getUTCDate() <= closingDayInMonth ? month : month + 1;
    const closeMonthStart = new Date(Date.UTC(year, closeMonth, 1));
    const closeYear = closeMonthStart.getUTCFullYear();
    const closeMonthIndex = closeMonthStart.getUTCMonth();
    const closeDate = new Date(Date.UTC(closeYear, closeMonthIndex, Math.min(closingDay, this.lastDay(closeYear, closeMonthIndex))));
    const previousMonth = new Date(Date.UTC(closeYear, closeMonthIndex - 1, 1));
    const previousClosing = new Date(Date.UTC(previousMonth.getUTCFullYear(), previousMonth.getUTCMonth(), Math.min(closingDay, this.lastDay(previousMonth.getUTCFullYear(), previousMonth.getUTCMonth()))));
    const dueMonthStart = new Date(Date.UTC(closeYear, closeMonthIndex + (dueDay > closingDay ? 0 : 1), 1));
    const dueYear = dueMonthStart.getUTCFullYear();
    const dueMonth = dueMonthStart.getUTCMonth();
    return {
      referenceYear: dueYear,
      referenceMonth: dueMonth + 1,
      openingDate: new Date(previousClosing.getTime() + 86400000),
      closingDate: closeDate,
      dueDate: new Date(Date.UTC(dueYear, dueMonth, Math.min(dueDay, this.lastDay(dueYear, dueMonth)))),
    };
  }

  private async refreshInvoiceTotals(tx: TransactionClient, invoiceIds: string[]) {
    for (const invoiceId of new Set(invoiceIds)) {
      const sum = await tx.transaction.aggregate({
        where: {
          invoiceId,
          type: TransactionType.EXPENSE,
          paymentMethod: PaymentMethod.CREDIT_CARD,
          status: TransactionStatus.COMPLETED,
          deletedAt: null,
        },
        _sum: { amount: true },
      });
      await tx.invoice.update({
        where: { id: invoiceId },
        data: { totalAmount: sum._sum.amount ?? new Prisma.Decimal(0) },
      });
    }
  }

  private splitAmount(amount: Prisma.Decimal, parts: number): Prisma.Decimal[] {
    const cents = amount.mul(100).toDecimalPlaces(0).toNumber();
    if (cents < parts) throw new BadRequestException("Valor insuficiente para o número de parcelas.");
    const base = Math.floor(cents / parts);
    const remainder = cents - base * parts;
    return Array.from({ length: parts }, (_, index) => {
      const installmentCents = base + (index < remainder ? 1 : 0);
      return new Prisma.Decimal(installmentCents).div(100);
    });
  }

  private parseAmount(value: string) {
    const amount = new Prisma.Decimal(value);
    if (!amount.isFinite() || amount.lte(0)) {
      throw new BadRequestException("Valor deve ser maior que zero.");
    }
    return amount;
  }

  private descriptionWithoutInstallmentSuffix(description: string) {
    return description.replace(/ \(\d+\/\d+\)$/, "");
  }

  private addMonthsClamped(date: Date, months: number) {
    const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
    return new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(date.getUTCDate(), this.lastDay(target.getUTCFullYear(), target.getUTCMonth()))));
  }

  private lastDay(year: number, month: number) {
    return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  }

  private parseDate(value: string) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException("Data inválida; use AAAA-MM-DD.");
    }
    return date;
  }
}
