
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  NotFoundException,
  BadRequestException,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  InvoiceStatus,
  PaymentMethod,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './auth.guard';

const payInvoiceSchema = z.object({
  accountId: z.string().uuid(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.PIX),
});

@Controller('invoices')
@UseGuards(AuthGuard)
export class InvoicesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Req() req: any) {
    return this.prisma.invoice.findMany({
      where: {
        creditCard: {
          userId: req.user.id,
          isArchived: false,
        },
      },
      include: {
        creditCard: {
          select: { id: true, name: true, brand: true },
        },
      },
      orderBy: [
        { dueDate: 'asc' },
        { referenceYear: 'asc' },
        { referenceMonth: 'asc' },
      ],
    });
  }

  @Get(':id')
  async findOne(@Req() req: any, @Param('id') id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: {
        id,
        creditCard: { userId: req.user.id },
      },
      include: {
        creditCard: {
          select: { id: true, name: true, brand: true },
        },
        transactions: {
          where: { deletedAt: null },
          orderBy: { date: 'asc' },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException('Fatura não encontrada.');
    }

    return invoice;
  }

  @Post(':id/pay')
  async pay(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const data = payInvoiceSchema.parse(body);

    return this.prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: {
          id,
          creditCard: {
            userId: req.user.id,
            isArchived: false,
          },
        },
      });

      if (!invoice) {
        throw new NotFoundException('Fatura não encontrada.');
      }

      if (invoice.status === InvoiceStatus.PAID) {
        throw new BadRequestException('Esta fatura já foi paga.');
      }

      const amount = invoice.totalAmount.minus(invoice.paidAmount);

      if (amount.lessThanOrEqualTo(0)) {
        throw new BadRequestException(
          'O valor pendente da fatura deve ser maior que zero.',
        );
      }

      const account = await tx.account.findFirst({
        where: {
          id: data.accountId,
          userId: req.user.id,
          isArchived: false,
        },
      });

      if (!account) {
        throw new NotFoundException(
          'Conta bancária não encontrada ou arquivada.',
        );
      }

      if (account.currentBalance.lessThan(amount)) {
        throw new BadRequestException(
          'Saldo insuficiente para pagar esta fatura.',
        );
      }

      // Evita que duas solicitações paguem a mesma fatura.
      const updatedCount = await tx.invoice.updateMany({
        where: {
          id: invoice.id,
          status: { not: InvoiceStatus.PAID },
        },
        data: {
          status: InvoiceStatus.PAID,
          paidAmount: invoice.totalAmount,
          paidAt: new Date(),
          paidFromAccountId: account.id,
        },
      });

      if (updatedCount.count !== 1) {
        throw new BadRequestException(
          'Esta fatura já foi paga ou não pode ser atualizada.',
        );
      }

      await tx.account.update({
        where: { id: account.id },
        data: {
          currentBalance: { decrement: amount },
        },
      });

      const paymentTransaction = await tx.transaction.create({
        data: {
          userId: req.user.id,
          description: `Pagamento da fatura ${invoice.referenceMonth}/${invoice.referenceYear}`,
          amount,
          date: new Date(),
          type: TransactionType.INVOICE_PAYMENT,
          paymentMethod: data.paymentMethod,
          status: TransactionStatus.COMPLETED,
          accountId: account.id,
          invoiceId: invoice.id,
        },
      });

      const updatedInvoice = await tx.invoice.findUnique({
        where: { id: invoice.id },
        include: {
          creditCard: {
            select: { id: true, name: true, brand: true },
          },
        },
      });

      return {
        message: 'Fatura paga com sucesso.',
        invoice: updatedInvoice,
        transaction: paymentTransaction,
      };
    });
  }
}
