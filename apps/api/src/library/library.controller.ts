import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  collectionNameSchema,
  savesQuerySchema,
  type CollectionNameInput,
  type CollectionSummary,
  type ContentCard,
  type CursorPage,
  type SavesQuery,
} from '@vibe/shared';
import { CurrentUser, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { LibraryService } from './library.service';

const savesPipe = new ZodValidationPipe(savesQuerySchema);
const namePipe = new ZodValidationPipe(collectionNameSchema);

@ApiTags('library')
@ApiBearerAuth()
@Controller('me')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get('saves')
  saves(
    @CurrentUser() user: AuthUser,
    @Query(savesPipe) query: SavesQuery,
  ): Promise<CursorPage<ContentCard>> {
    return this.library.listSaves(user.id, query);
  }

  @Put('saves/:contentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  save(@CurrentUser() user: AuthUser, @Param('contentId') contentId: string): Promise<void> {
    return this.library.save(user.id, contentId);
  }

  @Delete('saves/:contentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  unsave(@CurrentUser() user: AuthUser, @Param('contentId') contentId: string): Promise<void> {
    return this.library.unsave(user.id, contentId);
  }

  @Get('collections')
  collections(@CurrentUser() user: AuthUser): Promise<CollectionSummary[]> {
    return this.library.listCollections(user.id);
  }

  @Post('collections')
  create(
    @CurrentUser() user: AuthUser,
    @Body(namePipe) body: CollectionNameInput,
  ): Promise<CollectionSummary> {
    return this.library.createCollection(user.id, body.name);
  }

  @Patch('collections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  rename(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(namePipe) body: CollectionNameInput,
  ): Promise<void> {
    return this.library.renameCollection(user.id, id, body.name);
  }

  @Delete('collections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this.library.deleteCollection(user.id, id);
  }

  @Get('collections/:id/items')
  items(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query(savesPipe) query: SavesQuery,
  ): Promise<CursorPage<ContentCard>> {
    return this.library.collectionItems(user.id, id, query);
  }

  @Put('collections/:id/items/:contentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  add(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('contentId') contentId: string,
  ): Promise<void> {
    return this.library.addToCollection(user.id, id, contentId);
  }

  @Delete('collections/:id/items/:contentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeItem(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('contentId') contentId: string,
  ): Promise<void> {
    return this.library.removeFromCollection(user.id, id, contentId);
  }
}
