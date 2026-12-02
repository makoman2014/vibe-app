import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthResponse,
  type AuthTokens,
  type ForgotPasswordInput,
  type LoginInput,
  type LogoutInput,
  type RefreshInput,
  type RegisterInput,
  type ResetPasswordInput,
} from '@vibe/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { Public } from './auth.decorators';
import { AuthService } from './auth.service';

const MINUTE = 60_000;

/** Stricter per-IP limits than the global 100/min, against password guessing and spam. */
const LIMITS = {
  login: { default: { limit: 10, ttl: 15 * MINUTE } },
  register: { default: { limit: 10, ttl: 60 * MINUTE } },
  forgot: { default: { limit: 5, ttl: 60 * MINUTE } },
  reset: { default: { limit: 10, ttl: 15 * MINUTE } },
  refresh: { default: { limit: 30, ttl: MINUTE } },
};

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle(LIMITS.register)
  register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
    @Headers('user-agent') userAgent?: string,
  ): Promise<AuthResponse> {
    return this.auth.register(body, userAgent);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITS.login)
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Headers('user-agent') userAgent?: string,
  ): Promise<AuthResponse> {
    return this.auth.login(body, userAgent);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle(LIMITS.refresh)
  refresh(
    @Body(new ZodValidationPipe(refreshSchema)) body: RefreshInput,
    @Headers('user-agent') userAgent?: string,
  ): Promise<AuthTokens> {
    return this.auth.refresh(body.refreshToken, userAgent);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(LIMITS.refresh)
  async logout(@Body(new ZodValidationPipe(logoutSchema)) body: LogoutInput): Promise<void> {
    await this.auth.logout(body.refreshToken);
  }

  @Post('password/forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle(LIMITS.forgot)
  async forgot(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput,
  ): Promise<{ status: 'sent_if_exists' }> {
    await this.auth.forgotPassword(body.email);
    return { status: 'sent_if_exists' };
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(LIMITS.reset)
  async reset(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
  ): Promise<void> {
    await this.auth.resetPassword(body);
  }
}
