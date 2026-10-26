import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from './prisma.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AccountsController } from './accounts.controller';
import { CardsController } from './cards.controller';
import { TransactionsController } from './transactions.controller';
import { InvoicesController } from './invoices.controller';
import { CategoriesController } from './categories.controller';
import { SummaryController } from './summary.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({}),
  ],
  controllers: [
    AuthController,
    AccountsController,
    CardsController,
    TransactionsController,
    InvoicesController,
    CategoriesController,
    SummaryController,
  ],
  providers: [PrismaService, AuthService],
})
export class AppModule {}
