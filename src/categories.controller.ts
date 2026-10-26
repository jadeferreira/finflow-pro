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
  Req,
  UseGuards,
} from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { z } from 'zod';
import { AuthGuard } from './auth.guard';
import { PrismaService } from './prisma.service';

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  type: z.nativeEnum(CategoryType),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#64748b'),
  icon: z.string().trim().max(40).optional(),
});

const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().trim().max(40).nullable().optional(),
});

@Controller('categories')
@UseGuards(AuthGuard)
export class CategoriesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Req() req: any) {
    return this.prisma.category.findMany({
      where: { userId: req.user.id },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
  }

  @Post()
  async create(@Req() req: any, @Body() body: unknown) {
    const data = createCategorySchema.parse(body);

    const existing = await this.prisma.category.findFirst({
      where: {
        userId: req.user.id,
        name: { equals: data.name, mode: 'insensitive' },
        type: data.type,
      },
    });

    if (existing) {
      throw new BadRequestException(
        'Já existe uma categoria com esse nome e tipo.',
      );
    }

    return this.prisma.category.create({
      data: {
        ...data,
        userId: req.user.id,
      },
    });
  }

  @Patch(':id')
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const data = updateCategorySchema.parse(body);

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        'Informe pelo menos um campo para atualizar.',
      );
    }

    const category = await this.prisma.category.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    if (data.name) {
      const duplicate = await this.prisma.category.findFirst({
        where: {
          userId: req.user.id,
          type: category.type,
          name: { equals: data.name, mode: 'insensitive' },
          id: { not: id },
        },
      });

      if (duplicate) {
        throw new BadRequestException(
          'Já existe uma categoria com esse nome e tipo.',
        );
      }
    }

    return this.prisma.category.update({
      where: { id },
      data,
    });
  }

  @Delete(':id')
  async remove(@Req() req: any, @Param('id') id: string) {
    const category = await this.prisma.category.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    // As transações permanecem no banco, sem categoria.
    await this.prisma.category.delete({ where: { id } });

    return { message: 'Categoria excluída com sucesso.' };
  }
}
