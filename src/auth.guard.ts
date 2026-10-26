import {
  CanActivate, ExecutionContext, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const header = req.headers.authorization as string | undefined;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token Bearer obrigatório.');
    }
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(
        header.slice(7), { secret: process.env.JWT_SECRET },
      );
      if (!payload.sub) throw new Error('Missing subject');
      req.user = { id: payload.sub };
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }
  }
}
