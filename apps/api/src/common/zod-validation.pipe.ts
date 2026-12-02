import { HttpStatus, type PipeTransform } from '@nestjs/common';
import type { ZodType, ZodTypeDef } from 'zod';
import { ApiError } from './api-error';

/**
 * Validates a request body/query with a shared Zod schema from @vibe/shared, so
 * mobile, admin and api use exactly the same rules. Unknown fields are dropped
 * (or rejected when the schema is .strict()).
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T, ZodTypeDef, unknown>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const details = parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      throw new ApiError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', 'Validation failed', details);
    }
    return parsed.data;
  }
}
