import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { isNil, isEmpty } from 'lodash';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { UserService } from './user/user.service';
import mongoose from 'mongoose';
// import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger();

  constructor(private userService: UserService) {}
  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const headers = request.headers;
    this.logger.warn(
      `[${request.method}] ${request.url} - userId:${
        headers?.userid
      } - params:${Object.keys(request.params).map(
        (key) => `${key}: ${request.params[key]}`,
      )} - body: ${Object.keys(request.body).map(
        (key) => `${key}: ${request.body[key]}`,
      )}`,
    );
    if (
      !isNil(headers?.userid) &&
      !isEmpty(headers?.userid) &&
      mongoose.isValidObjectId(headers?.userid)
    ) {
      await this.userService.updateIsOnline(headers?.userid, true);
    }

    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startedAt;
          if (duration >= 5000) {
            this.logger.warn(
              `[SLOW] [${request.method}] ${request.url} - ${duration}ms - userId:${headers?.userid}`,
            );
          }
        },
        error: (error) => {
          const duration = Date.now() - startedAt;
          this.logger.error(
            `[ERROR] [${request.method}] ${request.url} - ${duration}ms - userId:${headers?.userid} - ${
              error?.message ?? error
            }`,
          );
        },
      }),
    );
  }
}
