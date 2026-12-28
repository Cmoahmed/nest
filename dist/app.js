import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { NodeAdapter } from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { HttpErrorFilter } from './common/http-error.filter.js';
export async function createApp() {
    const app = await NestFactory.create(AppModule, new NodeAdapter(), {
        abortOnError: false,
        logger: false,
        bodyParser: false,
    });
    app.useBodyParser('json', {
        // Nest and class-transformer silently remove some keys before the whitelist runs.
        reviver(key, value) {
            if (key === 'prototype' || Object.hasOwn(Object.prototype, key)) {
                throw new SyntaxError('Unexpected field');
            }
            return value;
        },
    });
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new HttpErrorFilter(app.get(HttpAdapterHost)));
    return app;
}
