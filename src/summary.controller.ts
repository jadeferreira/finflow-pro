import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { TransactionStatus, TransactionType } from "@prisma/client";
import { z } from "zod";
import { AuthGuard } from "./auth.guard";
import { PrismaService } from "./prisma.service";

const periodSchema = z.object({
  startDate: z.string().date(),
  endDate: z.string().date(),
});

@Controller("summary")
@UseGuards(AuthGuard)
export class SummaryController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async getSummary(@Req() req: any, @Query() query: any) {
    const parsed = periodSchema.safeParse(query);

    if (!parsed.success) {
      throw new BadRequestException(
        "Informe startDate e endDate no formato AAAA-MM-DD.",
      );
    }

    const { startDate, endDate } = parsed.data;
    const userId = req.user.id;

    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T23:59:59.999Z`);

    if (start > end) {
      throw new BadRequestException(
        "A data inicial deve ser anterior à data final.",
      );
    }

    const [accounts, income, expenses] = await Promise.all([
      this.prisma.account.aggregate({
        where: { userId, isArchived: false },
        _sum: { currentBalance: true },
      }),

      this.prisma.transaction.aggregate({
        where: {
          userId,
          type: TransactionType.INCOME,
          status: TransactionStatus.COMPLETED,
          deletedAt: null,
          date: { gte: start, lte: end },
        },
        _sum: { amount: true },
      }),

      this.prisma.transaction.aggregate({
        where: {
          userId,
          type: TransactionType.EXPENSE,
          status: TransactionStatus.COMPLETED,
          deletedAt: null,
          date: { gte: start, lte: end },
        },
        _sum: { amount: true },
      }),
    ]);

    const totalIncome = Number(income._sum.amount ?? 0);
    const totalExpenses = Number(expenses._sum.amount ?? 0);
    const totalBalance = Number(accounts._sum.currentBalance ?? 0);

    return {
      period: { startDate, endDate },
      totalBalance,
      totalIncome,
      totalExpenses,
      result: totalIncome - totalExpenses,
    };
  }
}
