import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  constructor(private readonly adapter: HttpAdapterHost) {}

  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const status = error instanceof HttpException ? error.getStatus() : 500;
    let message = 'Internal server error';
    // Parser errors can contain raw JSON, and Nest's 404 includes the request URL.
    if (status === 503) message = 'Database unavailable';
    else if (status === 404) message = 'Route not found';
    else if (error instanceof HttpException && status < 500) {
      message = error.cause ? 'Invalid request' : error.message;
    }
    this.adapter.httpAdapter.reply(http.getResponse(), { statusCode: status, message }, status);
  }
}
