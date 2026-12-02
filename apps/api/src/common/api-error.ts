import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '@vibe/shared';

/** An HTTP error with an explicit API error code, e.g. 401 INVALID_CREDENTIALS. */
export class ApiError extends HttpException {
  constructor(status: HttpStatus, code: ErrorCode, message: string, details?: unknown) {
    super({ code, message, ...(details !== undefined ? { details } : {}) }, status);
  }
}
