import {
  BadRequestException,
  Body,
  Controller,
  Get,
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
import { z } from "zod";
import { PrismaService } from "./prisma.service";
import { randomUUID } from "node:crypto";
import { AuthGuard } from "./auth.guard";

const schema = z.object({
  description: z.string().trim().min(1).max(160),
  amount: z.string().regex(/^\d{1,12}([.]\d{1,2})?$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.nativeEnum(TransactionType),
  paymentMethod: z.nativeEnum(PaymentMethod),
  status: z.nativeEnum(TransactionStatus).default("COMPLETED"),
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  destinationAccountId: z.string().uuid().optional(),
  creditCardId: z.string().uuid().optional(),
  installments: z.number().int().min(1).max(48).default(1),
  notes: z.string().max(2000).optional(),
});

@Controller("transactions")
@UseGuards(AuthGuard)
export class TransactionsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(
    @Req() req: any,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query('categoryId') categoryId?: string,
    @Query('type') type?: TransactionType,
  ) {
    const start = from ? this.parseDate(from) : undefined;
    const end = to ? this.parseDate(to) : undefined;
    if (start && end && start > end)
      throw new BadRequestException("Período inválido.");
    return this.prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        deletedAt: null,
        ...(categoryId ? { categoryId } : {}),
        ...(type ? { type } : {}),
        ...(start || end
          ? {
              date: {
                ...(start ? { gte: start } : {}),
                ...(end ? { lte: end } : {}),
              },
            }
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
    const input = schema.parse(body);
    const amount = new Prisma.Decimal(input.amount);
    if (amount.lte(0))
      throw new BadRequestException("Valor deve ser maior que zero.");
    const date = this.parseDate(input.date);
    const userId = req.user.id;

    if (input.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: {
          id: input.categoryId,
          userId,
          type: input.type === TransactionType.INCOME ? "INCOME" : "EXPENSE",
        },
      });

      if (
        !category ||
        (input.type !== TransactionType.INCOME &&
          input.type !== TransactionType.EXPENSE)
      ) {
        throw new BadRequestException(
          "Categoria inválida para este tipo de transação.",
        );
      }
    }

    if (input.paymentMethod === PaymentMethod.CREDIT_CARD) {
      if (
        input.type !== TransactionType.EXPENSE ||
        !input.creditCardId ||
        input.accountId
      ) {
        throw new BadRequestException(
          "Compra no crédito exige despesa, cartão cadastrado e nenhuma conta debitada.",
        );
      }
      return this.prisma.$transaction(
        async (tx) => {
          const card = await tx.creditCard.findFirst({
            where: { id: input.creditCardId, userId, isArchived: false },
          });
          if (!card) throw new BadRequestException("Cartão não encontrado.");
          const totalCents = amount.mul(100).toDecimalPlaces(0).toNumber();
          if (totalCents < input.installments)
            throw new BadRequestException(
              "Valor insuficiente para o número de parcelas.",
            );
          const base = Math.floor(totalCents / input.installments);
          const remainder = totalCents - base * input.installments;
          const groupId = input.installments > 1 ? randomUUID() : null;
          const created = [];
          for (let i = 0; i < input.installments; i++) {
            const installmentCents = base + (i < remainder ? 1 : 0);
            const installmentAmount = new Prisma.Decimal(
              `${Math.floor(installmentCents / 100)}.${String(installmentCents % 100).padStart(2, "0")}`,
            );
            const installmentDate = new Date(
              Date.UTC(
                date.getUTCFullYear(),
                date.getUTCMonth() + i,
                date.getUTCDate(),
              ),
            );
            const closingDay = Math.min(
              card.closingDay,
              new Date(
                Date.UTC(
                  installmentDate.getUTCFullYear(),
                  installmentDate.getUTCMonth() + 1,
                  0,
                ),
              ).getUTCDate(),
            );
            const closeMonth =
              installmentDate.getUTCDate() <= closingDay
                ? installmentDate
                : new Date(
                    Date.UTC(
                      installmentDate.getUTCFullYear(),
                      installmentDate.getUTCMonth() + 1,
                      1,
                    ),
                  );
            const dueYear =
              card.dueDay > card.closingDay
                ? closeMonth.getUTCFullYear()
                : new Date(
                    Date.UTC(
                      closeMonth.getUTCFullYear(),
                      closeMonth.getUTCMonth() + 1,
                      1,
                    ),
                  ).getUTCFullYear();
            const dueMonth =
              card.dueDay > card.closingDay
                ? closeMonth.getUTCMonth() + 1
                : closeMonth.getUTCMonth() + 2 > 12
                  ? 1
                  : closeMonth.getUTCMonth() + 2;
            const monthLast = new Date(
              Date.UTC(dueYear, dueMonth, 0),
            ).getUTCDate();
            const dueDate = new Date(
              Date.UTC(dueYear, dueMonth - 1, Math.min(card.dueDay, monthLast)),
            );
            const closeDate = new Date(
              Date.UTC(
                closeMonth.getUTCFullYear(),
                closeMonth.getUTCMonth(),
                closingDay,
              ),
            );
            const previousClosing = new Date(
              Date.UTC(
                closeMonth.getUTCFullYear(),
                closeMonth.getUTCMonth() - 1,
                Math.min(
                  card.closingDay,
                  new Date(
                    Date.UTC(
                      closeMonth.getUTCFullYear(),
                      closeMonth.getUTCMonth(),
                      0,
                    ),
                  ).getUTCDate(),
                ),
              ),
            );
            const openingDate = new Date(previousClosing.getTime() + 86400000);
            const invoice = await tx.invoice.upsert({
              where: {
                creditCardId_referenceYear_referenceMonth: {
                  creditCardId: card.id,
                  referenceYear: dueYear,
                  referenceMonth: dueMonth,
                },
              },
              update: {},
              create: {
                creditCardId: card.id,
                referenceYear: dueYear,
                referenceMonth: dueMonth,
                openingDate,
                closingDate: closeDate,
                dueDate,
              },
            });
            if (invoice.status === InvoiceStatus.PAID)
              throw new BadRequestException(
                "Não é possível lançar compra em fatura paga.",
              );
            const transaction = await tx.transaction.create({
              data: {
                categoryId: input.categoryId,
                userId,
                description:
                  input.installments > 1
                    ? `${input.description} (${i + 1}/${input.installments})`
                    : input.description,
                amount: installmentAmount,
                date: installmentDate,
                type: TransactionType.EXPENSE,
                paymentMethod: PaymentMethod.CREDIT_CARD,
                status: input.status,
                creditCardId: card.id,
                invoiceId: invoice.id,
                notes: input.notes,
                installmentNumber: input.installments > 1 ? i + 1 : null,
                totalInstallments:
                  input.installments > 1 ? input.installments : null,
                installmentGroupId: groupId,
              },
            });
            const sum = await tx.transaction.aggregate({
              where: {
                invoiceId: invoice.id,
                type: TransactionType.EXPENSE,
                paymentMethod: PaymentMethod.CREDIT_CARD,
                status: "COMPLETED",
                deletedAt: null,
              },
              _sum: { amount: true },
            });
            await tx.invoice.update({
              where: { id: invoice.id },
              data: { totalAmount: sum._sum.amount ?? new Prisma.Decimal(0) },
            });
            created.push(transaction);
          }
          return input.installments === 1 ? created[0] : created;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    }

    if (input.type === TransactionType.INVOICE_PAYMENT) {
      throw new BadRequestException(
        "O pagamento de fatura será habilitado na próxima etapa.",
      );
    }

    if (
      input.type === TransactionType.TRANSFER &&
      (!input.accountId ||
        !input.destinationAccountId ||
        input.accountId === input.destinationAccountId)
    ) {
      throw new BadRequestException(
        "Transferência exige contas de origem e destino diferentes.",
      );
    }
    if (input.type !== TransactionType.TRANSFER && !input.accountId) {
      throw new BadRequestException("Selecione uma conta.");
    }
    if (input.creditCardId)
      throw new BadRequestException(
        "Só informe cartão para compras no crédito.",
      );

    return this.prisma.$transaction(
      async (tx) => {
        const accountIds = [input.accountId, input.destinationAccountId].filter(
          Boolean,
        ) as string[];
        if (accountIds.length) {
          const accounts = await tx.account.findMany({
            where: { id: { in: accountIds }, userId, isArchived: false },
            select: { id: true },
          });
          if (accounts.length !== new Set(accountIds).size)
            throw new BadRequestException("Conta não encontrada.");
        }
        const transaction = await tx.transaction.create({
          data: {
            categoryId: input.categoryId,
            userId,
            description: input.description,
            amount,
            date,
            type: input.type,
            paymentMethod: input.paymentMethod,
            status: input.status,
            accountId: input.accountId,
            destinationAccountId: input.destinationAccountId,
            notes: input.notes,
          },
        });
        if (transaction.status === "COMPLETED") {
          const signed = transaction.type === "INCOME" ? amount : amount.neg();
          if (
            transaction.type === "INCOME" ||
            transaction.type === "EXPENSE" ||
            transaction.type === "INVESTMENT"
          ) {
            await tx.account.update({
              where: { id: input.accountId! },
              data: { currentBalance: { increment: signed } },
            });
          } else if (transaction.type === "TRANSFER") {
            await tx.account.update({
              where: { id: input.accountId! },
              data: { currentBalance: { decrement: amount } },
            });
            await tx.account.update({
              where: { id: input.destinationAccountId! },
              data: { currentBalance: { increment: amount } },
            });
          }
        }
        return transaction;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private parseDate(value: string) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException("Data inválida; use AAAA-MM-DD.");
    }
    return date;
  }
}
