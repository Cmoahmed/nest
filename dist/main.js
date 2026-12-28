import 'reflect-metadata';
import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createApp } from './app.js';
try {
    const app = await createApp();
    app.useLogger(new ConsoleLogger({ logLevels: ['warn', 'error'] }));
    app.enableShutdownHooks();
    const port = app.get(ConfigService).getOrThrow('PORT');
    await app.listen(port, '127.0.0.1');
    console.log('API ready at http://127.0.0.1:' + port + '/api/health');
}
catch (error) {
    if (error instanceof Error && error.message.startsWith('Check these .env settings')) {
        console.error(error.message);
    }
    else if (error instanceof Error && 'code' in error &&
        (error.code === 'EADDRINUSE' || error.code === 'EACCES')) {
        console.error('PORT is unavailable. Check the port in .env and the Postman baseUrl.');
    }
    else {
        console.error('Startup failed. Check the MongoDB service, MONGODB_URI and project setup.');
    }
    process.exit(1);
}
