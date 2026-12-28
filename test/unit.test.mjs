import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { model } from 'mongoose';
import { validateEnvironment } from '../dist/config/environment.js';
import { SignupDto, renameSchema } from '../dist/auth/auth.dto.js';
import { UserSchema } from '../dist/users/user.schema.js';
import { SecurityService } from '../dist/auth/security.service.js';
import { AuthService } from '../dist/auth/auth.service.js';
import { MatchesPasswordConstraint } from '../dist/auth/matches-password.js';

const settings = {
  ...parseEnv(readFileSync('.env.example', 'utf8')),
  MONGODB_URI: 'mongodb://127.0.0.1:27017/nest_test',
  JWT_SECRET: randomBytes(32).toString('hex'),
};

test('configuration parses numbers and the false string', () => {
  const env = validateEnvironment({ ...settings, PORT: '3100', MAIL_ENABLED: 'false' });
  assert.equal(env.PORT, 3100);
  assert.equal(env.MAIL_ENABLED, false);
  assert.equal(env.SMTP_PORT, 1025);
  assert.equal(env.JWT_TTL_SECONDS, 3600);
  assert.equal(env.CACHE_TTL_MS, 60000);
  assert.equal(validateEnvironment({ ...settings, MAIL_ENABLED: 'true' }).MAIL_ENABLED, true);
});

test('every missing setting is reported by name', () => {
  for (const key of Object.keys(settings)) {
    assert.throws(() => validateEnvironment({ ...settings, [key]: undefined }), new RegExp(key));
  }
});

test('reject invalid database names, ports, TTLs, secrets and mail options', () => {
  for (const [key, value] of [
    ['MONGODB_URI', undefined],
    ['MONGODB_URI', 'mongodb://127.0.0.1:27017/'],
    ['MONGODB_URI', 'https://example.test/db'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:0/test'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:27017/bad%20name'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:27017/..'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:27017/' + 'a'.repeat(64)],
    ['PORT', 70000],
    ['PORT', '0'],
    ['JWT_TTL_SECONDS', '-1'],
    ['CACHE_TTL_MS', '0'],
    ['JWT_SECRET', 'short'],
    ['MAIL_ENABLED', 'maybe'],
    ['SMTP_PORT', '65536'],
    ['SMTP_HOST', 'mail.example.test'],
  ]) {
    assert.throws(() => validateEnvironment({ ...settings, [key]: value }), new RegExp(key));
  }
});

test('configuration errors never include the connection string or secret', () => {
  const bad = { ...settings, MONGODB_URI: 'bad://private-value', JWT_SECRET: 'private-key' };
  assert.throws(() => validateEnvironment(bad), error => {
    assert.doesNotMatch(error.message, /private/);
    return true;
  });
});

test('DTO and Zod count normalized names and preserve password spaces', async () => {
  const name = '  Mona' + ' '.repeat(70) + 'Ali  ';
  const password = '  abcdef  ';
  const dto = plainToInstance(SignupDto, {
    name, email: ' MONA@EXAMPLE.TEST ', password, confirmPassword: password,
  });
  assert.deepEqual(await validate(dto), []);
  assert.equal(dto.password, password);
  assert.equal(dto.name, 'Mona Ali');
  assert.equal(dto.email, 'mona@example.test');
  assert.deepEqual(renameSchema.parse({ name }), { name: 'Mona Ali' });
  for (const invalid of [' A ', 'a'.repeat(61), 123, null]) {
    assert.equal(renameSchema.safeParse({ name: invalid }).success, false);
    assert.ok((await validate(plainToInstance(SignupDto, { ...dto, name: invalid }))).length);
  }
});

test('the schema hook cleans up names even outside HTTP', async () => {
  const User = model('HookTest', UserSchema);
  const user = new User({ name: ' Mona     Ali ', email: 'a@example.test', passwordHash: 'fixture' });
  await user.validate();
  assert.equal(user.name, 'Mona Ali');
});

test('confirmation must match a string password', () => {
  const rule = new MatchesPasswordConstraint();
  const input = { object: { password: 'example-password' } };
  assert.equal(rule.validate('example-password', input), true);
  assert.equal(rule.validate('different', input), false);
  assert.equal(rule.validate(undefined, { object: {} }), false);
});

test('hashing uses salt and password verification rejects a wrong password', async () => {
  const service = new SecurityService();
  const password = randomBytes(16).toString('hex');
  const hash = await service.hashPassword(password);
  assert.match(hash, /^\$argon2id\$/);
  assert.notEqual(hash, await service.hashPassword(password));
  assert.equal(await service.matchesPassword(hash, password), true);
  assert.equal(await service.matchesPassword(hash, 'different'), false);
});

test('profile cache avoids a second read, supports refresh and clears after a rename', async () => {
  let reads = 0;
  const user = { _id: 'abc', name: 'Mona Ali', email: 'mona@example.test', passwordHash: 'private' };
  const users = {
    findById() { reads++; return user; },
    rename(_id, name) { user.name = name; return user; },
  };
  const cache = new Map();
  const auth = new AuthService(users, null, null, null, {
    get: key => cache.get(key),
    set: (key, value) => cache.set(key, value),
    del: key => cache.delete(key),
  });
  await auth.me('abc', false);
  assert.deepEqual(Object.keys(cache.get('profile:abc')).sort(), ['email', 'id', 'name']);
  await auth.me('abc', false);
  assert.equal(reads, 1);
  await auth.me('abc', true);
  assert.equal(reads, 2);
  await auth.rename('abc', 'Mona Adel');
  assert.equal(cache.size, 0);
  assert.equal((await auth.me('abc', false)).name, 'Mona Adel');
  assert.equal(reads, 3);
});
