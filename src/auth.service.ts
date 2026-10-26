import {
  ConflictException, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(body: { name: string; email: string; password: string }) {
    const email = body.email.trim().toLowerCase();
    if (body.password.length < 10) {
      throw new UnauthorizedException('A senha deve ter pelo menos 10 caracteres.');
    }
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Este e-mail já está cadastrado.');
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await this.prisma.user.create({
      data: { name: body.name.trim(), email, passwordHash },
      select: { id: true, name: true, email: true },
    });
    return { user, accessToken: await this.jwt.signAsync(
      { sub: user.id }, { secret: process.env.JWT_SECRET, expiresIn: '2h' },
    ) };
  }

  async login(body: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: body.email.trim().toLowerCase() },
    });
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }
    return {
      user: { id: user.id, name: user.name, email: user.email },
      accessToken: await this.jwt.signAsync(
        { sub: user.id }, { secret: process.env.JWT_SECRET, expiresIn: '2h' },
      ),
    };
  }
}
