import {
  Body, Controller, Get, Post, Req, UseGuards, BadRequestException,
} from '@nestjs/common';
import { AccountType, Prisma } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './auth.guard';

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.nativeEnum(AccountType),
  initialBalance: z.string().regex(/^\d{1,12}([.]\d{1,2})?$/).default('0.00'),
});

@Controller('accounts')
@UseGuards(AuthGuard)
export class AccountsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Req() req: any) {
    return this.prisma.account.findMany({
      where: { userId: req.user.id, isArchived: false },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post()
  async create(@Req() req: any, @Body() body: unknown) {
    const data = createSchema.parse(body);
    const amount = new Prisma.Decimal(data.initialBalance);
    if (!amount.isFinite()) throw new BadRequestException('Saldo inválido.');
    return this.prisma.account.create({
      data: {
        userId: req.user.id,
        name: data.name,
        type: data.type,
        initialBalance: amount,
        currentBalance: amount,
      },
    });
  }
}
