import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from './error-codes';

export class BusinessException extends HttpException {
  constructor(code: ErrorCode, status: HttpStatus, extraInfo?: Record<string, unknown>) {
    super({ errorCode: code, extraInfo }, status);
  }
}
