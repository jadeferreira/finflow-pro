import { Body, Controller, Get, Post, Req, UseGuards, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './auth.guard';

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  brand: z.enum(['visa','mastercard','elo','amex','other']).optional(),
  creditLimit: z.string().regex(/^\d{1,12}([.]\d{1,2})?$/),
  closingDay: z.number().int().min(1).max(31),
  dueDay: z.number().int().min(1).max(31),
  defaultAccountId: z.string().uuid(),
});

@Controller('cards')
@UseGuards(AuthGuard)
export class CardsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Req() req: any) {
    return this.prisma.creditCard.findMany({
      where: { userId: req.user.id, isArchived: false },
      select: {
        id: true, name: true, brand: true, creditLimit: true,
        closingDay: true, dueDay: true, defaultAccountId: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post()
  async create(@Req() req: any, @Body() body: unknown) {
    const data = schema.parse(body);
    const account = await this.prisma.account.findFirst({
      where: { id: data.defaultAccountId, userId: req.user.id, isArchived: false },
      select: { id: true },
    });
    if (!account) throw new NotFoundException('Conta de pagamento não encontrada.');
    const limit = new Prisma.Decimal(data.creditLimit);
    if (limit.lte(0)) throw new BadRequestException('O limite deve ser maior que zero.');
    return this.prisma.creditCard.create({
      data: {
        userId: req.user.id, name: data.name, brand: data.brand,
        creditLimit: limit, closingDay: data.closingDay,
        dueDay: data.dueDay, defaultAccountId: data.defaultAccountId,
      },
      select: {
        id: true, name: true, brand: true, creditLimit: true,
        closingDay: true, dueDay: true, defaultAccountId: true,
      },
    });
  }
}
