import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  preferencesSchema,
  updateMeSchema,
  type MeResponse,
  type PreferencesInput,
  type UpdateMeInput,
} from '@vibe/shared';
import { CurrentUser, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { UsersService } from './users.service';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  @Get()
  getMe(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    return this.users.getMe(user.id);
  }

  @Patch()
  updateMe(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateMeSchema)) body: UpdateMeInput,
  ): Promise<MeResponse> {
    return this.users.updateMe(user.id, body);
  }

  @Delete()
  @HttpCode(HttpStatus.ACCEPTED)
  deleteMe(@CurrentUser() user: AuthUser): Promise<{ purgeAfter: string }> {
    return this.users.requestDeletion(user.id);
  }

  @Get('preferences')
  async getPreferences(@CurrentUser() user: AuthUser): Promise<MeResponse['preferences']> {
    return (await this.users.getMe(user.id)).preferences;
  }

  @Put('preferences')
  async putPreferences(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(preferencesSchema)) body: PreferencesInput,
  ): Promise<MeResponse['preferences']> {
    return (await this.users.updatePreferences(user.id, body)).preferences;
  }
}
