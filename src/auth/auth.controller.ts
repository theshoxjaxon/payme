import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CredentialsService } from './credentials.service.js';
import {
  loginSchema,
  registerSchema,
  type LoginDto,
  type RegisterDto,
} from './auth.schemas.js';
import type { User } from '../users/user.entity.js';

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
  ) {}

  /** Ro'yxatdan o'tish: foydalanuvchi yaratadi va darhol token beradi. */
  @Public()
  @Post('register')
  async register(@Body({ schema: registerSchema }) body: RegisterDto) {
    const user = await this.credentials.register(
      body.name,
      body.email,
      body.password,
    );
    const { accessToken, expiresIn } = await this.tokens.issue(user.id, {
      method: 'password',
    });
    return { user, accessToken, expiresIn };
  }

  /** Kirish: email + parol to'g'ri bo'lsa token beradi. */
  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginDto) {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException("Email yoki parol noto'g'ri");
    const { accessToken, expiresIn } = await this.tokens.issue(user.id, {
      method: 'password',
    });
    return { user, accessToken, expiresIn };
  }

  /** Token bilan joriy foydalanuvchi. */
  @Get('me')
  @ApiBearerAuth()
  me(@CurrentUser() user: User) {
    return user;
  }
}
