import { Body, Controller, Post } from '@nestjs/common';
import { z } from 'zod';
import { AuthService } from './auth.service';

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().email().max(254),
  password: z.string().min(10).max(128),
});
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
});

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}
  @Post('register')
  register(@Body() body: unknown) {
    const data = registerSchema.parse(body);
    return this.auth.register(data);
  }
  @Post('login')
  login(@Body() body: unknown) {
    const data = loginSchema.parse(body);
    return this.auth.login(data);
  }
}
