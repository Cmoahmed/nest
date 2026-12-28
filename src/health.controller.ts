import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  async check() {
    const db = this.connection.db;
    if (!db || this.connection.readyState !== 1) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    try {
      await db.command({ ping: 1 }, { timeoutMS: 2000 });
      return { status: 'ok', database: 'connected' };
    } catch {
      throw new ServiceUnavailableException('Database unavailable');
    }
  }
}
