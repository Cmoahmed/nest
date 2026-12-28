import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const example = readFileSync('.env.example', 'utf8');
const secret = randomBytes(32).toString('hex');
try {
  writeFileSync('.env', example.replace(/^JWT_SECRET=\r?$/m, 'JWT_SECRET=' + secret), {
    flag: 'wx',
    mode: 0o600,
  });
  console.log('Created .env with a new local JWT secret.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Kept your existing .env unchanged.');
}
