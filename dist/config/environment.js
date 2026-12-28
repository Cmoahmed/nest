import { mongo } from 'mongoose';
import { z } from 'zod';
function isDatabaseUri(uri) {
    const match = /^mongodb(?:\+srv)?:\/\/[^\s/?#]+\/([^\s/?#]+)(?:\?[^\s#]*)?$/.exec(uri);
    if (!match)
        return false;
    try {
        const name = decodeURIComponent(match[1]);
        if (Buffer.byteLength(name) >= 64 || /[\s\x00/\\."$*<>:|?]/.test(name))
            return false;
        // The driver parses hosts, ports and options without opening a connection.
        return new mongo.MongoClient(uri).options.dbName === name;
    }
    catch {
        return false;
    }
}
const positiveInt = z.union([z.number(), z.string().regex(/^\d+$/)])
    .pipe(z.coerce.number().int().positive());
const port = positiveInt.refine(value => value <= 65535);
const env = z.object({
    PORT: port,
    MONGODB_URI: z.string().trim().refine(isDatabaseUri),
    JWT_SECRET: z.string().trim().min(32),
    JWT_TTL_SECONDS: positiveInt,
    CACHE_TTL_MS: positiveInt,
    MAIL_ENABLED: z.enum(['true', 'false']).transform(v => v === 'true'),
    SMTP_HOST: z.enum(['127.0.0.1', 'localhost']),
    SMTP_PORT: port,
});
export function validateEnvironment(values) {
    const parsed = env.safeParse(values);
    if (!parsed.success) {
        const fields = parsed.error.issues.map(issue => issue.path.join('.'));
        throw new Error('Check these .env settings: ' + fields.join(', '));
    }
    return parsed.data;
}
